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

function getAuthContext(req: NextRequest) {
  const isAdmin = verifyAdminSessionToken(
    req.cookies.get("qwinbot_admin_session")?.value
  );
  const ownerSession = verifyOwnerSessionToken(
    req.cookies.get("qwinbot_owner_session")?.value
  );
  return {
    isAdmin,
    ownerPhone: ownerSession ? normalize10(ownerSession) : null,
  };
}

export async function GET(req: NextRequest) {
  const { isAdmin, ownerPhone } = getAuthContext(req);
  if (!isAdmin && !ownerPhone) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const db = readDb();
  const ownedPgs = isAdmin
    ? db.pgClients
    : db.pgClients.filter((c) => normalize10(c.ownerPhone) === ownerPhone);
  const ownedPgIds = new Set(ownedPgs.map((c) => c.id));
  const pg = ownedPgs[0];

  const rooms = isAdmin
    ? db.rooms
    : db.rooms.filter((r) => !r.pgId || ownedPgIds.has(r.pgId));
  const tenants = isAdmin
    ? db.tenants
    : db.tenants.filter((t) => !t.pgId || ownedPgIds.has(t.pgId));

  return NextResponse.json({
    pgName: pg?.name || "Qweenel PG",
    rooms: rooms.map((r) => ({ id: r.id, number: r.number })),
    tenants: tenants.map((t) => ({
      id: t.id,
      name: t.name,
      roomId: t.roomId,
      roomNumber: t.roomNumber,
      bedLabel: t.bedLabel,
      depositAmount: t.depositAmount || 0,
      noticeStatus: t.noticeStatus || "none",
      vacatingDate: t.vacatingDate || "",
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const { isAdmin, ownerPhone } = getAuthContext(req);
    if (!isAdmin && !ownerPhone) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const tenantId = String(body?.tenantId || "").trim();
    const vacatingDate = String(body?.vacatingDate || "").trim();
    const reason = String(body?.reason || "").trim();

    if (!tenantId || !vacatingDate) {
      return NextResponse.json(
        { ok: false, error: "Select tenant and vacating date." },
        { status: 400 }
      );
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(vacatingDate) ||
      Number.isNaN(new Date(`${vacatingDate}T00:00:00Z`).getTime())
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid vacating date format (YYYY-MM-DD)." },
        { status: 400 }
      );
    }

    const db = readDb();
    const tenant = db.tenants.find((t) => t.id === tenantId);
    if (!tenant) {
      return NextResponse.json(
        { ok: false, error: "Tenant not found." },
        { status: 404 }
      );
    }

    if (!isAdmin && tenant.pgId) {
      const ownedPgIds = new Set(
        db.pgClients
          .filter((c) => normalize10(c.ownerPhone) === ownerPhone)
          .map((c) => c.id)
      );
      if (!ownedPgIds.has(tenant.pgId)) {
        return NextResponse.json(
          { ok: false, error: "Forbidden" },
          { status: 403 }
        );
      }
    }

    const noticeDate = new Date().toISOString().slice(0, 10);
    db.tenants = db.tenants.map((t) =>
      t.id === tenantId
        ? {
            ...t,
            noticeStatus: "active",
            noticeDate,
            vacatingDate,
            noticeReason: reason || undefined,
          }
        : t
    );

    writeDb(db);
    return NextResponse.json({
      ok: true,
      noticeDate,
      vacatingDate,
      tenantName: tenant.name,
      roomNumber: tenant.roomNumber,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to submit notice." },
      { status: 500 }
    );
  }
}
