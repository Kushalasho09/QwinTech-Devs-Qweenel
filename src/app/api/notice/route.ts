import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = readDb();
  const pg = db.pgClients[0];
  return NextResponse.json({
    pgName: pg?.name || "Qweenel PG",
    rooms: db.rooms.map((r) => ({ id: r.id, number: r.number })),
    tenants: db.tenants.map((t) => ({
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

    const db = readDb();
    const tenant = db.tenants.find((t) => t.id === tenantId);
    if (!tenant) {
      return NextResponse.json(
        { ok: false, error: "Tenant not found." },
        { status: 404 }
      );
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
