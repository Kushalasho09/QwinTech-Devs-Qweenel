import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { DEFAULT_PLANS, readDb } from "@/lib/db";
import {
  verifyAdminSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

const OWNER_COOKIE = "qwinbot_owner_session";
const ADMIN_COOKIE = "qwinbot_admin_session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(req: NextRequest) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: "Razorpay credentials are not configured." },
      { status: 401 }
    );
  }

  const isAdmin = verifyAdminSessionToken(req.cookies.get(ADMIN_COOKIE)?.value);
  const ownerPhone =
    verifyOwnerSessionToken(req.cookies.get(OWNER_COOKIE)?.value) || "";
  if (!isAdmin && !ownerPhone) {
    return NextResponse.json(
      { error: "Authentication required to create a payment order." },
      { status: 401 }
    );
  }

  let body: {
    pgId?: unknown;
    planId?: unknown;
    pgCount?: unknown;
    receipt?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const pgId = typeof body.pgId === "string" ? body.pgId.trim() : "";
  const planId = typeof body.planId === "string" ? body.planId.trim() : "";
  if (!pgId || !planId) {
    return NextResponse.json(
      { error: "pgId and planId are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  const pg = db.pgClients.find((c) => c.id === pgId);
  if (!pg) {
    return NextResponse.json({ error: "PG not found." }, { status: 404 });
  }

  if (!isAdmin && normalize10(pg.ownerPhone) !== normalize10(ownerPhone)) {
    return NextResponse.json(
      { error: "Unauthorized for this PG." },
      { status: 403 }
    );
  }

  const plans = db.plans.length ? db.plans : DEFAULT_PLANS;
  const plan = plans.find((p) => p.id === planId);
  if (!plan) {
    return NextResponse.json({ error: "Plan not found." }, { status: 404 });
  }

  const count =
    plan.id === "multi-pg"
      ? Math.max(2, Math.floor(Number(body.pgCount) || 2))
      : 1;
  const amountPaise = Math.round(plan.priceMonthly * count * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    return NextResponse.json(
      { error: "Computed plan amount must be at least 100 paise (₹1)." },
      { status: 400 }
    );
  }

  const receipt =
    typeof body.receipt === "string" && body.receipt.trim()
      ? body.receipt.trim().slice(0, 40)
      : `sub_${pg.id}_${Date.now()}`.slice(0, 40);

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes: {
        pgId: pg.id,
        pgName: pg.name,
        ownerName: pg.ownerName,
        ownerPhone: pg.ownerPhone,
        planId: plan.id,
        planName: plan.name,
        pgCount: String(count),
      },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" &&
      err !== null &&
      "statusCode" in err &&
      typeof (err as { statusCode?: unknown }).statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : 500;

    const message =
      typeof err === "object" &&
      err !== null &&
      "error" in err &&
      typeof (err as { error?: { description?: string } }).error?.description ===
        "string"
        ? (err as { error: { description: string } }).error.description
        : "Failed to create Razorpay order.";

    return NextResponse.json(
      { error: message },
      { status: statusCode === 401 ? 401 : 500 }
    );
  }
}
