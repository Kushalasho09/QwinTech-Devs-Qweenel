import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  if (!keySecret) {
    return NextResponse.json(
      { error: "Razorpay secret is not configured." },
      { status: 401 }
    );
  }

  let body: {
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
    amount?: unknown;
    currency?: unknown;
    pgId?: unknown;
    pgName?: unknown;
    ownerName?: unknown;
    ownerPhone?: unknown;
    planId?: unknown;
    planName?: unknown;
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

  const mode: "test" | "live" = keyId.startsWith("rzp_live_") ? "live" : "test";
  const amount =
    typeof body.amount === "number" && Number.isFinite(body.amount)
      ? body.amount
      : 0;
  const currency =
    typeof body.currency === "string" && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : "INR";

  const db = readDb();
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
          currency,
          mode,
          status: "paid",
          pgId: typeof body.pgId === "string" ? body.pgId : undefined,
          pgName: typeof body.pgName === "string" ? body.pgName : undefined,
          ownerName:
            typeof body.ownerName === "string" ? body.ownerName : undefined,
          ownerPhone:
            typeof body.ownerPhone === "string" ? body.ownerPhone : undefined,
          planId: typeof body.planId === "string" ? body.planId : undefined,
          planName:
            typeof body.planName === "string" ? body.planName : undefined,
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
