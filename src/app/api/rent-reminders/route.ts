import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { renderBillMessage } from "@/lib/message-templates";
import {
  verifyAdminSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";
const WORKER_SECRET = process.env.WA_WORKER_SECRET || "";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(req: NextRequest) {
  try {
    const isAdmin = verifyAdminSessionToken(
      req.cookies.get("qwinbot_admin_session")?.value
    );
    const ownerPhone = verifyOwnerSessionToken(
      req.cookies.get("qwinbot_owner_session")?.value
    );
    if (!isAdmin && !ownerPhone) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const configuredAppUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    let origin = configuredAppUrl;
    let force = false;
    let pgId = "";
    try {
      const body = (await req.json()) as {
        origin?: string;
        force?: boolean;
        pgId?: string;
      };
      if (body?.origin) {
        try {
          const parsedBodyOrigin = new URL(body.origin).origin;
          const parsedAllowed = new URL(configuredAppUrl).origin;
          if (parsedBodyOrigin === parsedAllowed) {
            origin = parsedAllowed;
          }
        } catch {
          // ignore malformed origin and keep configuredAppUrl
        }
      }
      force = Boolean(body?.force);
      pgId = typeof body?.pgId === "string" ? body.pgId.trim() : "";
    } catch {
      // empty body allowed
    }

    const db = readDb();
    const ownedPgs = isAdmin
      ? db.pgClients
      : db.pgClients.filter(
          (c) => normalize10(c.ownerPhone) === normalize10(ownerPhone || "")
        );
    const targetPgs = pgId
      ? ownedPgs.filter((c) => c.id === pgId)
      : ownedPgs.filter(
          (c) =>
            c.status !== "paused" && c.profile?.rentReminderEnabled !== false
        );
    if (targetPgs.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No authorized PG found." },
        { status: 404 }
      );
    }

    const now = new Date();
    const todayDate = now.getDate();
    const monthKey = now.toISOString().slice(0, 7);
    const monthLabel = now.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });

    let sentCount = 0;
    let skippedReason: string | undefined;
    let lastThresholdDay = 5;
    let lastLateFeeApplied = false;
    let dbDirty = false;

    for (const pg of targetPgs) {
      if (pg.profile?.rentReminderEnabled === false && !force) {
        skippedReason = "Auto Rent Reminders are turned OFF in PG Profile.";
        continue;
      }
      if (!force && pg.rentReminderSentFor === monthKey) {
        skippedReason = `Rent reminders already sent for ${monthLabel}.`;
        continue;
      }

      const dueDay = pg.profile?.rentDueDay ?? 5;
      const graceDays = pg.profile?.lateFeeGraceDays ?? 0;
      const thresholdDay = dueDay + graceDays;
      lastThresholdDay = thresholdDay;
      const lateFeeEnabled = pg.profile?.lateFeeEnabled !== false;
      const lateFeePerDay = pg.profile?.lateFeePerDay ?? 100;
      const elecRate = pg.profile?.elecRate ?? 8;
      const guestPlateRate = pg.profile?.guestPlateRate ?? 80;
      const upiId = pg.profile?.upiId || "Not set";

      if (!force && todayDate < dueDay) {
        skippedReason = `Today (${todayDate}) is before rent due day (${dueDay}).`;
        continue;
      }

      const unpaid = db.tenants.filter(
        (t) => (!t.pgId || t.pgId === pg.id) && t.billStatus !== "paid"
      );
      let sentForPg = 0;

      for (const tenant of unpaid) {
        if (!tenant.phone || tenant.phone.replace(/\D/g, "").length < 10)
          continue;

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
        if (lateFee > 0) lastLateFeeApplied = true;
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
            headers: {
              "Content-Type": "application/json",
              ...(WORKER_SECRET ? { "x-worker-secret": WORKER_SECRET } : {}),
            },
            body: JSON.stringify({
              phone: tenant.phone,
              message,
              scope: pg.id,
            }),
          });
          if (res.ok) {
            sentCount += 1;
            sentForPg += 1;
          }
        } catch {
          // ignore individual send errors
        }
      }

      if (sentForPg > 0) {
        pg.rentReminderSentFor = monthKey;
        dbDirty = true;
      }
    }

    if (dbDirty) {
      writeDb(db);
    }

    return NextResponse.json({
      ok: true,
      sentCount,
      ...(sentCount === 0 && skippedReason ? { skippedReason } : {}),
      thresholdDay: lastThresholdDay,
      lateFeeApplied: lastLateFeeApplied,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
