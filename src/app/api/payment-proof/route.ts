import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb, type PaymentProof } from "@/lib/db";

const PROOFS_DIR = path.join(process.cwd(), "data", "proofs");

function ensureProofsDir() {
  if (!fs.existsSync(PROOFS_DIR)) {
    fs.mkdirSync(PROOFS_DIR, { recursive: true });
  }
}

function deleteProofFile(fileName: string | undefined) {
  if (!fileName) return;
  const safeName = path.basename(fileName);
  const fullPath = path.join(PROOFS_DIR, safeName);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // ignore cleanup error
  }
}

function computeTenantBill(db: ReturnType<typeof readDb>, tenantId: string) {
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (!tenant) return null;
  const pg = db.pgClients[0];
  const elecRate = pg?.profile?.elecRate ?? 8;
  const guestPlateRate = pg?.profile?.guestPlateRate ?? 80;
  const room = db.rooms.find((r) => r.id === tenant.roomId);
  const units = room ? Math.max(0, room.currMeter - room.prevMeter) : 0;
  const occupants = Math.max(
    1,
    db.tenants.filter((t) => t.roomId === tenant.roomId).length
  );
  const elec = Math.round((units * elecRate) / occupants);
  const guest = (tenant.guestPlates || 0) * guestPlateRate;
  const rent = tenant.monthlyRent || 0;
  const total = rent + elec + guest;

  return {
    tenant,
    pgName: pg?.name || "Qweenel PG",
    upiId: pg?.profile?.upiId || "",
    upiQrDataUrl: pg?.profile?.upiQrDataUrl || "",
    rentDueDay: pg?.profile?.rentDueDay ?? 8,
    rent,
    elec,
    guest,
    total,
  };
}

export async function GET(req: NextRequest) {
  const file = req.nextUrl.searchParams.get("file");
  if (file) {
    const safeName = path.basename(file);
    const fullPath = path.join(PROOFS_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });
    }
    const ext = path.extname(safeName).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    const buf = fs.readFileSync(fullPath);
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "no-store",
      },
    });
  }

  const listMode = req.nextUrl.searchParams.get("list");
  if (listMode === "1") {
    const db = readDb();
    const pg = db.pgClients[0];
    const tenants = db.tenants.map((t) => {
      const info = computeTenantBill(db, t.id);
      const existingProof = db.paymentProofs.find((p) => p.tenantId === t.id);
      return {
        tenantId: t.id,
        tenantName: t.name,
        roomId: t.roomId,
        roomNumber: t.roomNumber,
        bedLabel: t.bedLabel,
        billStatus: t.billStatus,
        rent: info?.rent ?? t.monthlyRent,
        elec: info?.elec ?? 0,
        guest: info?.guest ?? 0,
        total: info?.total ?? t.monthlyRent,
        existingProof: existingProof || null,
      };
    });
    return NextResponse.json({
      pgName: pg?.name || "Qweenel PG",
      upiId: pg?.profile?.upiId || "",
      upiQrDataUrl: pg?.profile?.upiQrDataUrl || "",
      rooms: db.rooms.map((r) => ({ id: r.id, number: r.number })),
      tenants,
    });
  }

  const tenantId = req.nextUrl.searchParams.get("tenantId") || "";
  const db = readDb();
  const info = computeTenantBill(db, tenantId);
  if (!info) {
    return NextResponse.json({ error: "Tenant invoice not found" }, { status: 404 });
  }

  const existingProof = db.paymentProofs.find((p) => p.tenantId === tenantId);

  return NextResponse.json({
    tenantId: info.tenant.id,
    tenantName: info.tenant.name,
    roomNumber: info.tenant.roomNumber,
    bedLabel: info.tenant.bedLabel,
    billStatus: info.tenant.billStatus,
    pgName: info.pgName,
    upiId: info.upiId,
    upiQrDataUrl: info.upiQrDataUrl,
    rentDueDay: info.rentDueDay,
    rent: info.rent,
    elec: info.elec,
    guest: info.guest,
    total: info.total,
    existingProof: existingProof || null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tenantId = String(body?.tenantId || "").trim();
    const imageDataUrl = String(body?.imageDataUrl || "").trim();
    const utrNumber = String(body?.utrNumber || "").trim();

    if (!tenantId || !imageDataUrl) {
      return NextResponse.json(
        { ok: false, error: "Tenant ID and screenshot are required." },
        { status: 400 }
      );
    }

    const match = imageDataUrl.match(
      /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i
    );
    if (!match) {
      return NextResponse.json(
        { ok: false, error: "Please upload a valid PNG, JPG, or WebP image." },
        { status: 400 }
      );
    }

    const db = readDb();
    const info = computeTenantBill(db, tenantId);
    if (!info) {
      return NextResponse.json(
        { ok: false, error: "Tenant not found." },
        { status: 404 }
      );
    }

    ensureProofsDir();

    // Delete any previous unverified screenshot for this tenant to keep storage minimal
    const oldProofs = db.paymentProofs.filter((p) => p.tenantId === tenantId);
    oldProofs.forEach((p) => deleteProofFile(p.fileName));
    db.paymentProofs = db.paymentProofs.filter((p) => p.tenantId !== tenantId);

    const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
    const fileName = `proof_${tenantId}_${Date.now()}.${ext}`;
    fs.writeFileSync(
      path.join(PROOFS_DIR, fileName),
      Buffer.from(match[2], "base64")
    );

    const proof: PaymentProof = {
      id: `pf${Date.now()}`,
      tenantId,
      tenantName: info.tenant.name,
      roomNumber: info.tenant.roomNumber,
      amount: info.total,
      utrNumber: utrNumber || undefined,
      fileName,
      uploadedAt: new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    db.paymentProofs.unshift(proof);
    writeDb(db);

    return NextResponse.json({ ok: true, proof });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to save payment screenshot." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const proofId = String(body?.proofId || "").trim();
    const decision = body?.decision === "reject" ? "reject" : "approve";

    const db = readDb();
    const proof = db.paymentProofs.find((p) => p.id === proofId);
    if (!proof) {
      return NextResponse.json(
        { ok: false, error: "Payment proof not found." },
        { status: 404 }
      );
    }

    // Immediately delete screenshot from server disk to save storage!
    deleteProofFile(proof.fileName);
    db.paymentProofs = db.paymentProofs.filter((p) => p.id !== proofId);

    if (decision === "approve") {
      const info = computeTenantBill(db, proof.tenantId);
      db.tenants = db.tenants.map((t) =>
        t.id === proof.tenantId ? { ...t, billStatus: "paid" } : t
      );
      if (info) {
        const now = new Date();
        db.paymentHistory.unshift({
          id: `pay${Date.now()}`,
          tenantId: info.tenant.id,
          tenantName: info.tenant.name,
          roomNumber: info.tenant.roomNumber,
          monthLabel: now.toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
          }),
          rentAmount: info.rent,
          elecAmount: info.elec,
          guestAmount: info.guest,
          totalAmount: info.total,
          paidAtDisplay: now.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      }
    }

    writeDb(db);
    return NextResponse.json({ ok: true, db });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to process payment proof." },
      { status: 500 }
    );
  }
}
