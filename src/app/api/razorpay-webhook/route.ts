import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_PLANS,
  readDb,
  writeDb,
  type SubscriptionRequest,
} from "@/lib/db";
import { activateSubscriptionPlan } from "@/lib/subscription";

/**
 * Razorpay Webhook backup handler (`payment.captured`).
 * Configure in Razorpay Dashboard -> Webhooks -> https://qweenel.in/api/razorpay-webhook
 * using RAZORPAY_WEBHOOK_SECRET in .env.
 */
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "RAZORPAY_WEBHOOK_SECRET is not configured." },
      { status: 500 }
    );
  }

  const signature = req.headers.get("x-razorpay-signature") || "";
  const rawBody = await req.text();

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          currency?: string;
          notes?: Record<string, string>;
        };
      };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (event.event === "payment.captured") {
    const entity = event.payload?.payment?.entity;
    const paymentId = entity?.id || "";
    const orderId = entity?.order_id || "";
    const amountPaise = Number(entity?.amount || 0);
    const currency = (entity?.currency || "INR").toUpperCase();

    if (paymentId && orderId && currency === "INR") {
      const keyId = process.env.RAZORPAY_KEY_ID || "";
      const mode: "test" | "live" = keyId.startsWith("rzp_live_")
        ? "live"
        : "test";
      const db = readDb();
      const notes = entity?.notes || {};
      const pgId = String(notes.pgId || "").trim();
      const planId = String(notes.planId || "").trim();
      const pg = pgId ? db.pgClients.find((c) => c.id === pgId) : undefined;
      const plans = db.plans.length ? db.plans : DEFAULT_PLANS;
      const plan = planId ? plans.find((p) => p.id === planId) : undefined;
      const count =
        plan?.id === "multi-pg"
          ? Math.max(2, Number(notes.pgCount) || 2)
          : 1;
      const expectedPaise = plan
        ? Math.round(plan.priceMonthly * count * 100)
        : 0;
      const amountMatchesPlan = Boolean(plan && amountPaise === expectedPaise);

      let mutated = false;
      if (!Array.isArray(db.razorpayPayments)) {
        db.razorpayPayments = [];
      }
      if (!db.razorpayPayments.some((p) => p.paymentId === paymentId)) {
        db.razorpayPayments.unshift({
          id: `rzp-${Date.now()}`,
          orderId,
          paymentId,
          amount: Math.round(amountPaise / 100),
          currency,
          mode,
          status: "paid",
          pgId: pg?.id || pgId || undefined,
          pgName: pg?.name || notes.pgName,
          ownerName: pg?.ownerName || notes.ownerName,
          ownerPhone: pg?.ownerPhone || notes.ownerPhone,
          planId: plan?.id || planId || undefined,
          planName: plan?.name || notes.planName,
          createdAt: new Date().toISOString(),
        });
        mutated = true;
      }

      // Idempotently activate subscription if frontend request didn't complete
      const alreadyActivated = db.subscriptionRequests.some((r) =>
        r.utrOrNote?.includes(paymentId)
      );
      if (pg && plan && amountMatchesPlan && !alreadyActivated) {
        const now = new Date();
        const reqItem: SubscriptionRequest = {
          id: `subreq${Date.now()}`,
          pgId: pg.id,
          pgName: pg.name,
          ownerName: pg.ownerName,
          ownerPhone: pg.ownerPhone,
          planId: plan.id,
          planName: plan.name,
          pgCount: count,
          amount: Math.round(expectedPaise / 100),
          utrOrNote: `Razorpay Verified · ${paymentId}`,
          screenshotFileName: "razorpay-webhook",
          status: "approved",
          requestedAt: now.toISOString(),
          reviewedAt: now.toISOString(),
          reviewNote: "Auto-approved via Razorpay webhook",
        };
        db.subscriptionRequests.unshift(reqItem);
        activateSubscriptionPlan(db, reqItem, now);
        mutated = true;
      }

      if (mutated) {
        writeDb(db);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
