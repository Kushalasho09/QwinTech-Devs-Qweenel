import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";

const COOKIE_NAME = "qwinbot_owner_session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function GET(req: NextRequest) {
  const sessionPhone = req.cookies.get(COOKIE_NAME)?.value;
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

    const db = readDb();
    const matched = db.pgClients.find(
      (c) => normalize10(c.ownerPhone) === phone
    );

    if (!matched) {
      return NextResponse.json(
        {
          ok: false,
          error: "No PG found for this WhatsApp number. Onboard first.",
        },
        { status: 401 }
      );
    }

    const expectedPasscode = (matched.passcode || "QB-1234").trim();
    if (passcode !== expectedPasscode) {
      return NextResponse.json(
        { ok: false, error: "Incorrect passcode for this PG account." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      pgName: matched.name,
      ownerPhone: matched.ownerPhone,
    });
    res.cookies.set(COOKIE_NAME, phone, {
      httpOnly: true,
      sameSite: "lax",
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
    path: "/",
    maxAge: 0,
  });
  return res;
}
