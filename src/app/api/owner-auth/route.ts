import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import {
  createOwnerSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

const COOKIE_NAME = "qwinbot_owner_session";
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function GET(req: NextRequest) {
  const sessionPhone = verifyOwnerSessionToken(
    req.cookies.get(COOKIE_NAME)?.value
  );
  if (!sessionPhone) {
    return NextResponse.json({ authenticated: false, phone: null });
  }
  const db = readDb();
  const matched = db.pgClients.find(
    (c) => normalize10(c.ownerPhone) === sessionPhone
  );
  if (!matched) {
    return NextResponse.json({ authenticated: false, phone: null });
  }
  return NextResponse.json({
    authenticated: true,
    phone: matched.ownerPhone,
    pgName: matched.name,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = normalize10(String(body?.phone || ""));
    const passcode = String(body?.passcode || "").trim();

    if (phone.length !== 10 || !passcode) {
      return NextResponse.json(
        { ok: false, error: "Enter valid 10-digit mobile number and passcode." },
        { status: 400 }
      );
    }

    const rateKey = `${getClientIp(req)}:${phone}`;
    const now = Date.now();
    const record = failedAttempts.get(rateKey);
    if (record && now < record.resetAt && record.count >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { ok: false, error: "Too many login attempts. Try again later." },
        { status: 429 }
      );
    }

    const db = readDb();
    const matched = db.pgClients.find(
      (c) => normalize10(c.ownerPhone) === phone
    );
    const expectedPasscode = matched?.passcode?.trim() || "";

    if (!matched || !expectedPasscode || !safeEqual(passcode, expectedPasscode)) {
      const nextCount =
        record && now < record.resetAt ? record.count + 1 : 1;
      failedAttempts.set(rateKey, {
        count: nextCount,
        resetAt: record && now < record.resetAt ? record.resetAt : now + WINDOW_MS,
      });
      return NextResponse.json(
        { ok: false, error: "Invalid WhatsApp number or passcode." },
        { status: 401 }
      );
    }

    failedAttempts.delete(rateKey);

    const res = NextResponse.json({
      ok: true,
      pgName: matched.name,
      ownerPhone: matched.ownerPhone,
    });
    res.cookies.set(COOKIE_NAME, createOwnerSessionToken(phone), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
