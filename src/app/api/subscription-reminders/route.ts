import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { verifyAdminSessionToken } from "@/lib/session";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";
const WORKER_SECRET = process.env.WA_WORKER_SECRET || "";

function resolveExpiryDate(joinedAt: string, status: string, planExpiresAt?: string): Date {
  if (planExpiresAt) {
    const parsed = new Date(planExpiresAt);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const base = new Date(joinedAt);
  const start = Number.isNaN(base.getTime()) ? new Date() : base;
  const days = status === "active" ? 30 : 7;
  return new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
}

export async function POST(req: NextRequest) {
  try {
    const isAdmin = verifyAdminSessionToken(
      req.cookies.get("qwinbot_admin_session")?.value
    );
    const cronSecret = process.env.CRON_SECRET || "";
    const providedCron = req.headers.get("x-cron-secret") || "";
    const isCron = Boolean(cronSecret && providedCron === cronSecret);

    if (!isAdmin && !isCron) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    let pgIdFilter: string | undefined;
    let force = false;
    try {
      const body = (await req.json()) as { pgId?: string; force?: boolean };
      pgIdFilter = body?.pgId;
      force = Boolean(body?.force);
    } catch {
      // empty body allowed for cron/auto trigger
    }

    let preferredSlot: "dedicated" | "owner" = "dedicated";
    try {
      const statusRes = await fetch(`${WORKER_URL}/status`, {
        cache: "no-store",
        headers: WORKER_SECRET ? { "x-worker-secret": WORKER_SECRET } : undefined,
      });
      if (!statusRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            sentCount: 0,
            error: `WhatsApp worker returned status ${statusRes.status}.`,
          },
          { status: 200 }
        );
      }
      const statusData = await statusRes.json();
      const dedicatedOk = statusData?.slots?.dedicated?.status === "connected";
      const ownerOk = statusData?.slots?.owner?.status === "connected";
      if (dedicatedOk) {
        preferredSlot = "dedicated";
      } else if (ownerOk) {
        preferredSlot = "owner";
      } else {
        return NextResponse.json(
          {
            ok: false,
            sentCount: 0,
            error: "Default WhatsApp number is not connected.",
          },
          { status: 200 }
        );
      }
    } catch {
      return NextResponse.json(
        {
          ok: false,
          sentCount: 0,
          error: "WhatsApp worker (port 3001) is offline.",
        },
        { status: 200 }
      );
    }

    const db = readDb();
    const now = Date.now();
    const results: { pgId: string; pgName: string; phone: string; sent: boolean; reason?: string }[] = [];
    let modified = false;

    for (const client of db.pgClients) {
      if (pgIdFilter && client.id !== pgIdFilter) continue;
      if (client.status !== "trial" && client.status !== "active") continue;
      if (!client.ownerPhone) continue;

      const expiry = resolveExpiryDate(
        client.joinedAt,
        client.status,
        client.planExpiresAt
      );
      const expiryKey = expiry.toISOString().slice(0, 10);
      const daysLeft = Math.ceil((expiry.getTime() - now) / (24 * 60 * 60 * 1000));

      const isExpiringSoon = daysLeft <= 3 && daysLeft >= -1;
      if (!force && !isExpiringSoon) continue;
      if (!force && client.expiryReminderSentFor === expiryKey) continue;

      const formattedDate = expiry.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const timingText =
        daysLeft < 0
          ? `expired on *${formattedDate}*`
          : daysLeft === 0
            ? `expiring *today (${formattedDate})*`
            : `expiring on *${formattedDate}* (${daysLeft} day${daysLeft === 1 ? "" : "s"} left)`;

      const message = [
        `Hello ${client.ownerName || "PG Owner"},`,
        "",
        `This is a reminder from *Qweenel (Qwintech Devs)*.`,
        `Your *${client.plan}* plan for *${client.name}* is ${timingText}.`,
        "",
        `Please buy/renew your plan before *${formattedDate}* from the *Subscription* tab in your Qweenel dashboard so your WhatsApp meal polls & rent automation continue without interruption.`,
        "",
        `Need help? Call or WhatsApp +91 9978217711.`,
      ].join("\n");

      try {
        const sendRes = await fetch(`${WORKER_URL}/send-dm`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(WORKER_SECRET ? { "x-worker-secret": WORKER_SECRET } : {}),
          },
          body: JSON.stringify({
            phone: client.ownerPhone,
            message,
            slot: preferredSlot,
          }),
        });
        if (sendRes.ok) {
          client.expiryReminderSentFor = expiryKey;
          if (!client.planExpiresAt) {
            client.planExpiresAt = expiry.toISOString();
          }
          modified = true;
          results.push({
            pgId: client.id,
            pgName: client.name,
            phone: client.ownerPhone,
            sent: true,
          });
        } else {
          const errData = await sendRes.json().catch(() => ({}));
          results.push({
            pgId: client.id,
            pgName: client.name,
            phone: client.ownerPhone,
            sent: false,
            reason: errData.error || "Send failed",
          });
        }
      } catch (err) {
        results.push({
          pgId: client.id,
          pgName: client.name,
          phone: client.ownerPhone,
          sent: false,
          reason: String((err as Error)?.message || err),
        });
      }
    }

    if (modified) {
      writeDb(db);
    }

    return NextResponse.json({
      ok: true,
      slotUsed: preferredSlot,
      sentCount: results.filter((r) => r.sent).length,
      results,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: String((err as Error)?.message || err) },
      { status: 500 }
    );
  }
}
