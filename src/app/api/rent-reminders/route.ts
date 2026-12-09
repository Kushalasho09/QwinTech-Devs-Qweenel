import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { renderBillMessage } from "@/lib/message-templates";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";

export async function POST(req: Request) {
  try {
    let origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    let force = false;
    try {
      const body = (await req.json()) as { origin?: string; force?: boolean };
      if (body?.origin) origin = body.origin;
      force = Boolean(body?.force);
    } catch {
      // empty body allowed
    }

    const db = readDb();
    const pg = db.pgClients[0];
    if (!pg) {
      return NextResponse.json({ ok: false, error: "No PG found." });
    }

    if (pg.profile?.rentReminderEnabled === false && !force) {
      return NextResponse.json({
        ok: true,
        sentCount: 0,
        skippedReason: "Auto Rent Reminders are turned OFF in PG Profile.",
      });
    }

    const dueDay = pg.profile?.rentDueDay ?? 5;
    const graceDays = pg.profile?.lateFeeGraceDays ?? 0;
    const thresholdDay = dueDay + graceDays;
    const lateFeeEnabled = pg.profile?.lateFeeEnabled !== false;
    const lateFeePerDay = pg.profile?.lateFeePerDay ?? 100;
    const elecRate = pg.profile?.elecRate ?? 8;
    const guestPlateRate = pg.profile?.guestPlateRate ?? 80;
    const upiId = pg.profile?.upiId || "Not set";

    const now = new Date();
    const todayDate = now.getDate();
    if (!force && todayDate < dueDay) {
      return NextResponse.json({
        ok: true,
        sentCount: 0,
        skippedReason: `Today (${todayDate}) is before rent due day (${dueDay}).`,
      });
    }

    const monthLabel = now.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });

    const unpaid = db.tenants.filter((t) => t.billStatus !== "paid");
    let sentCount = 0;

    for (const tenant of unpaid) {
      if (!tenant.phone || tenant.phone.replace(/\D/g, "").length < 10) continue;

      const room = db.rooms.find((r) => r.id === tenant.roomId);
      const occupants = Math.max(
        1,
        db.tenants.filter((t) => t.roomId === tenant.roomId).length
      );
      const units = room ? Math.max(0, room.currMeter - room.prevMeter) : 0;
      const elec = Math.round((units * elecRate) / occupants);
      const guest = tenant.guestPlates * guestPlateRate;
      const lateDays =
        lateFeeEnabled && todayDate > thresholdDay
          ? todayDate - thresholdDay
          : 0;
      const lateFee = lateDays * lateFeePerDay;
      const total = tenant.monthlyRent + elec + guest + lateFee;

      const upiLink =
        upiId && upiId !== "Not set"
          ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
              pg.name
            )}&am=${total}&cu=INR`
          : "";
      const proofLink = `${origin}/pay/${tenant.id}`;

      const message = renderBillMessage(pg.profile?.billMessageTemplate, {
        name: tenant.name,
        room: tenant.roomNumber,
        month: monthLabel,
        rent: tenant.monthlyRent,
        elec,
        guest,
        lateFee,
        total,
        upiId,
        upiLink,
        proofLink,
        dueDay,
      });

      try {
        const res = await fetch(`${WORKER_URL}/send-dm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: tenant.phone, message }),
        });
        if (res.ok) sentCount += 1;
      } catch {
        // ignore individual send errors
      }
    }

    return NextResponse.json({
      ok: true,
      sentCount,
      thresholdDay,
      lateFeeApplied: lateFeeEnabled && todayDate > thresholdDay,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
