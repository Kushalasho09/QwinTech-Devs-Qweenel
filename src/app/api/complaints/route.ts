import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pgId = (searchParams.get("pgId") || "").trim();
  if (!pgId) {
    return NextResponse.json({ error: "pgId is required" }, { status: 400 });
  }
  const db = readDb();
  const pg = db.pgClients.find((c) => c.id === pgId);
  if (!pg) {
    return NextResponse.json({ error: "PG not found" }, { status: 404 });
  }
  return NextResponse.json({
    pgId: pg.id,
    pgName: pg.name,
    rooms: db.rooms
      .filter((r) => !r.pgId || r.pgId === pg.id)
      .map((r) => r.number),
    tenants: db.tenants
      .filter((t) => !t.pgId || t.pgId === pg.id)
      .map((t) => ({
        id: t.id,
        name: t.name,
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
    const requestedPgId = String(body.pgId || "").trim();
    const pg = requestedPgId
      ? db.pgClients.find((c) => c.id === requestedPgId)
      : undefined;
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
      staffTaskToken: crypto.randomBytes(16).toString("hex"),
    };

    db.complaints.unshift(record);
    writeDb(db);

    return NextResponse.json({ ok: true, complaint: record });
  } catch (err) {
    return NextResponse.json(
      { error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
