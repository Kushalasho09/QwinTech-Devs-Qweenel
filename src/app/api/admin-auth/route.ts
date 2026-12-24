import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/session";

const ADMIN_PHONE = process.env.QWINBOT_ADMIN_PHONE || "";
const ADMIN_CODE = process.env.QWINBOT_ADMIN_CODE || "";
const COOKIE_NAME = "qwinbot_admin_session";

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
  if (!ADMIN_PHONE || !ADMIN_CODE) {
    return NextResponse.json({ authenticated: false, phone: null });
  }
  const isAuth = verifyAdminSessionToken(req.cookies.get(COOKIE_NAME)?.value);
  return NextResponse.json({
    authenticated: isAuth,
    phone: isAuth ? `+91 ${ADMIN_PHONE}` : null,
  });
}

export async function POST(req: NextRequest) {
  if (!ADMIN_PHONE || !ADMIN_CODE) {
    return NextResponse.json(
      { ok: false, error: "Admin authentication is not configured." },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const now = Date.now();
  const record = failedAttempts.get(ip);
  if (record && now < record.resetAt && record.count >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { ok: false, error: "Too many login attempts. Try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const phone = normalize10(String(body?.phone || ""));
    const passcode = String(body?.passcode || "").trim();

    const phoneMatch = safeEqual(phone, normalize10(ADMIN_PHONE));
    const codeMatch = safeEqual(passcode, ADMIN_CODE);

    if (!phoneMatch || !codeMatch) {
      const nextCount =
        record && now < record.resetAt ? record.count + 1 : 1;
      failedAttempts.set(ip, {
        count: nextCount,
        resetAt: record && now < record.resetAt ? record.resetAt : now + WINDOW_MS,
      });
      return NextResponse.json(
        { ok: false, error: "Invalid admin mobile number or login code." },
        { status: 401 }
      );
    }

    failedAttempts.delete(ip);
    const res = NextResponse.json({ ok: true, phone: `+91 ${ADMIN_PHONE}` });
    res.cookies.set(COOKIE_NAME, createAdminSessionToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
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
