import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pgId = searchParams.get("pgId") || "";
  const db = readDb();
  const pg =
    (pgId ? db.pgClients.find((c) => c.id === pgId) : undefined) ||
    db.pgClients[0];
  if (!pg) {
    return NextResponse.json({ error: "PG not found" }, { status: 404 });
  }
  return NextResponse.json({
    pgId: pg.id,
    pgName: pg.name,
    rooms: db.rooms.map((r) => r.number),
    tenants: db.tenants.map((t) => ({
      id: t.id,
      name: t.name,
      phone: t.phone,
      roomNumber: t.roomNumber,
    })),
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      pgId?: string;
      tenantName?: string;
      tenantPhone?: string;
      roomNumber?: string;
      category?: string;
      description?: string;
      photoDataUrl?: string;
    };

    const db = readDb();
    const pg =
      (body.pgId ? db.pgClients.find((c) => c.id === body.pgId) : undefined) ||
      db.pgClients[0];
    if (!pg) {
      return NextResponse.json({ error: "PG not found" }, { status: 404 });
    }

    const tenantName = String(body.tenantName || "").trim();
    const tenantPhone = String(body.tenantPhone || "").trim();
    const roomNumber = String(body.roomNumber || "").trim();
    const category = String(body.category || "Other").trim();
    const description = String(body.description || "").trim();

    if (!tenantName || !roomNumber || !description) {
      return NextResponse.json(
        { error: "Name, room number, and complaint description are required." },
        { status: 400 }
      );
    }

    const record = {
      id: `cmp${Date.now()}`,
      pgId: pg.id,
      pgName: pg.name,
      tenantName,
      tenantPhone,
      roomNumber,
      category,
      description,
      photoDataUrl: String(body.photoDataUrl || "").trim() || undefined,
      status: "open" as const,
      createdAt: new Date().toISOString(),
    };

    db.complaints.unshift(record);
    writeDb(db);

    // Best-effort WhatsApp alert to PG owner
    if (pg.ownerPhone) {
      const msg = [
        `*New PG Complaint — ${pg.name}*`,
        `Tenant: *${tenantName}* (Room ${roomNumber})`,
        tenantPhone ? `Phone: ${tenantPhone}` : "",
        `Category: ${category}`,
        `Issue: ${description}`,
      ]
        .filter(Boolean)
        .join("\n");

      fetch(`${WORKER_URL}/send-dm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: pg.ownerPhone, message: msg }),
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, complaint: record });
  } catch (err) {
    return NextResponse.json(
      { error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
