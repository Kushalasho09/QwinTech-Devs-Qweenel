import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import {
  verifyAdminSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function isAuthorizedForTask(
  req: NextRequest,
  db: ReturnType<typeof readDb>,
  complaint: ReturnType<typeof readDb>["complaints"][number]
): boolean {
  const isAdmin = verifyAdminSessionToken(
    req.cookies.get("qwinbot_admin_session")?.value
  );
  if (isAdmin) return true;

  const ownerPhone = verifyOwnerSessionToken(
    req.cookies.get("qwinbot_owner_session")?.value
  );
  if (ownerPhone) {
    const ownedPg = db.pgClients.some(
      (c) =>
        c.id === complaint.pgId &&
        normalize10(c.ownerPhone) === normalize10(ownerPhone)
    );
    if (ownedPg) return true;
  }

  const providedToken =
    req.headers.get("x-task-token") ||
    req.nextUrl.searchParams.get("token") ||
    "";
  if (complaint.staffTaskToken && providedToken) {
    const a = Buffer.from(providedToken, "utf8");
    const b = Buffer.from(complaint.staffTaskToken, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  return false;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ complaintId: string }> }
) {
  const { complaintId } = await context.params;
  const db = readDb();
  const complaint = db.complaints.find((c) => c.id === complaintId);
  if (!complaint) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }
  if (!isAuthorizedForTask(req, db, complaint)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ complaint });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ complaintId: string }> }
) {
  try {
    const { complaintId } = await context.params;
    const body = (await req.json()) as {
      staffPhotoDataUrl?: string;
      staffRemarks?: string;
    };

    const db = readDb();
    const idx = db.complaints.findIndex((c) => c.id === complaintId);
    if (idx < 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    if (!isAuthorizedForTask(req, db, db.complaints[idx])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const photo = String(body.staffPhotoDataUrl || "").trim();
    const remarks = String(body.staffRemarks || "").trim();
    if (!photo && !remarks) {
      return NextResponse.json(
        { error: "Please upload a completion photo or enter remarks." },
        { status: 400 }
      );
    }

    db.complaints[idx] = {
      ...db.complaints[idx],
      staffPhotoDataUrl: photo || db.complaints[idx].staffPhotoDataUrl,
      staffRemarks: remarks || db.complaints[idx].staffRemarks,
      staffCompletedAt: new Date().toISOString(),
    };
    writeDb(db);

    return NextResponse.json({ ok: true, complaint: db.complaints[idx] });
  } catch (err) {
    return NextResponse.json(
      { error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
