import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ complaintId: string }> }
) {
  const { complaintId } = await context.params;
  const db = readDb();
  const complaint = db.complaints.find((c) => c.id === complaintId);
  if (!complaint) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }
  return NextResponse.json({ complaint });
}

export async function POST(
  req: Request,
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
