import type { QwinBotDb, SubscriptionRequest } from "@/lib/db";
import type { PgClient } from "@/lib/admin-mock-data";

/**
 * Activates or schedules a paid subscription plan on a PG client (or creates a new PG).
 */
export function activateSubscriptionPlan(
  db: QwinBotDb,
  target: SubscriptionRequest,
  now: Date
) {
  const reviewedAt = now.toISOString();
  if (target.newPgPayload) {
    const parentPg = db.pgClients.find((c) => c.id === target.pgId);
    const expiresAt = new Date(
      now.getTime() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();
    const newPg: PgClient = {
      id: `pg${Date.now()}`,
      name: target.newPgPayload.name,
      area: target.newPgPayload.area,
      ownerName: target.ownerName,
      ownerPhone: target.ownerPhone,
      beds: target.newPgPayload.beds,
      planId: target.planId,
      plan: `${target.planName} ₹${target.amount}`,
      monthlyFee: target.amount,
      status: "active",
      botOnline: true,
      groupLinked: parentPg?.groupLinked || "",
      joinedAt: now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      planStartedAt: reviewedAt,
      planExpiresAt: expiresAt,
      passcode: parentPg?.passcode,
      profileCompleted: true,
      profile: parentPg?.profile ? { ...parentPg.profile } : undefined,
    };
    db.pgClients.push(newPg);
    return;
  }

  const matchedPlan = db.plans.find((p) => p.id === target.planId);
  const durationDays = matchedPlan?.durationDays || 30;
  const durationMs = durationDays * 24 * 60 * 60 * 1000;

  if (matchedPlan?.isTrial) {
    const parent = db.pgClients.find((c) => c.id === target.pgId);
    const groupId = parent?.groupLinked?.trim();
    if (groupId && groupId.endsWith("@g.us")) {
      db.usedTrialGroupIds = Array.from(
        new Set([...(db.usedTrialGroupIds || []), groupId])
      );
    }
    const upi = parent?.profile?.upiId?.trim().toLowerCase();
    if (upi) {
      db.usedTrialUpiIds = Array.from(
        new Set([...(db.usedTrialUpiIds || []), upi])
      );
    }
  }

  const label =
    target.pgCount > 1
      ? `${target.planName} (${target.pgCount} PGs) ₹${target.amount}`
      : `${target.planName} ₹${target.amount}`;

  db.pgClients = db.pgClients.map((c) => {
    if (c.id !== target.pgId) return c;
    let trialEnd = c.planExpiresAt ? new Date(c.planExpiresAt) : null;
    if (!trialEnd || Number.isNaN(trialEnd.getTime())) {
      const joined = new Date(c.joinedAt);
      const base = Number.isNaN(joined.getTime()) ? now : joined;
      trialEnd = new Date(base.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
    const inActiveTrial =
      !matchedPlan?.isTrial &&
      (c.status === "trial" || c.plan === "Trial") &&
      trialEnd.getTime() > now.getTime();

    if (inActiveTrial) {
      const scheduledExpires = new Date(
        trialEnd.getTime() + durationMs
      ).toISOString();
      return {
        ...c,
        status: "trial",
        botOnline: true,
        planExpiresAt: trialEnd.toISOString(),
        scheduledPlan: {
          planId: target.planId,
          planName: target.planName,
          planLabel: label,
          monthlyFee: target.amount,
          startsAt: trialEnd.toISOString(),
          expiresAt: scheduledExpires,
        },
      };
    }

    const expiresAt = new Date(now.getTime() + durationMs).toISOString();
    return {
      ...c,
      status: "active",
      botOnline: true,
      planId: target.planId,
      plan: label,
      monthlyFee: target.amount,
      planStartedAt: reviewedAt,
      planExpiresAt: expiresAt,
      scheduledPlan: undefined,
      expiryReminderSentFor: undefined,
    };
  });
}
