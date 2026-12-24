import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { DEFAULT_PLANS, readDb, writeDb } from "@/lib/db";
import {
  verifyAdminSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(req: NextRequest) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  if (!keySecret || !keyId) {
    return NextResponse.json(
      { error: "Razorpay credentials are not configured." },
      { status: 401 }
    );
  }

  const isAdmin = verifyAdminSessionToken(
    req.cookies.get("qwinbot_admin_session")?.value
  );
  const ownerPhone10 = verifyOwnerSessionToken(
    req.cookies.get("qwinbot_owner_session")?.value
  );
  if (!isAdmin && !ownerPhone10) {
    return NextResponse.json(
      { verified: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: {
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
    pgId?: unknown;
    planId?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const orderId =
    typeof body.razorpay_order_id === "string"
      ? body.razorpay_order_id.trim()
      : "";
  const paymentId =
    typeof body.razorpay_payment_id === "string"
      ? body.razorpay_payment_id.trim()
      : "";
  const signature =
    typeof body.razorpay_signature === "string"
      ? body.razorpay_signature.trim()
      : "";

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      {
        verified: false,
        error:
          "Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature.",
      },
      { status: 400 }
    );
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");
  const isMatch =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!isMatch) {
    return NextResponse.json(
      { verified: false, error: "Invalid payment signature." },
      { status: 400 }
    );
  }

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
  let order: {
    amount?: number | string;
    notes?: Record<string, string>;
  };
  let payment: {
    order_id?: string;
    status?: string;
    currency?: string;
    amount?: number | string;
  };
  try {
    const [fetchedOrder, fetchedPayment] = await Promise.all([
      razorpay.orders.fetch(orderId) as unknown as Promise<typeof order>,
      razorpay.payments.fetch(paymentId) as unknown as Promise<typeof payment>,
    ]);
    order = fetchedOrder;
    payment = fetchedPayment;
  } catch {
    return NextResponse.json(
      { verified: false, error: "Unable to verify payment with Razorpay." },
      { status: 502 }
    );
  }

  if (
    payment.order_id !== orderId ||
    payment.status !== "captured" ||
    String(payment.currency || "").toUpperCase() !== "INR"
  ) {
    return NextResponse.json(
      {
        verified: false,
        error: "Payment is not captured in INR for this order.",
      },
      { status: 400 }
    );
  }

  const notes = (order.notes || {}) as Record<string, string>;
  const pgId =
    notes.pgId || (typeof body.pgId === "string" ? body.pgId.trim() : "");
  const planId =
    notes.planId || (typeof body.planId === "string" ? body.planId.trim() : "");

  const db = readDb();
  const pg = db.pgClients.find((c) => c.id === pgId);
  if (!pg) {
    return NextResponse.json(
      { verified: false, error: "PG account not found for this order." },
      { status: 404 }
    );
  }
  if (!isAdmin && normalize10(pg.ownerPhone) !== ownerPhone10) {
    return NextResponse.json(
      { verified: false, error: "Forbidden for this PG." },
      { status: 403 }
    );
  }

  const plans = db.plans.length ? db.plans : DEFAULT_PLANS;
  const plan = plans.find((p) => p.id === planId);
  if (!plan) {
    return NextResponse.json(
      { verified: false, error: "Subscription plan not found." },
      { status: 404 }
    );
  }

  const pgCount =
    plan.id === "multi-pg" ? Math.max(2, Number(notes.pgCount) || 2) : 1;
  const expectedPaise = Math.round(plan.priceMonthly * pgCount * 100);
  if (
    Number(payment.amount) !== expectedPaise ||
    Number(order.amount) !== expectedPaise
  ) {
    return NextResponse.json(
      {
        verified: false,
        error: "Paid amount does not match the subscription plan price.",
      },
      { status: 400 }
    );
  }

  const mode: "test" | "live" = keyId.startsWith("rzp_live_") ? "live" : "test";
  const amount = Math.round(expectedPaise / 100);
  const existing = Array.isArray(db.razorpayPayments)
    ? db.razorpayPayments
    : [];
  if (!existing.some((p) => p.paymentId === paymentId)) {
    writeDb({
      ...db,
      razorpayPayments: [
        {
          id: `rzp-${Date.now()}`,
          orderId,
          paymentId,
          amount,
          currency: "INR",
          mode,
          status: "paid",
          pgId: pg.id,
          pgName: pg.name,
          ownerName: pg.ownerName,
          ownerPhone: pg.ownerPhone,
          planId: plan.id,
          planName: plan.name,
          createdAt: new Date().toISOString(),
        },
        ...existing,
      ],
    });
  }

  return NextResponse.json({
    verified: true,
    mode,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
  });
}
