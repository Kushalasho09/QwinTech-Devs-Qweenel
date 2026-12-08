import { NextRequest, NextResponse } from "next/server";

const ADMIN_PHONE = process.env.QWINBOT_ADMIN_PHONE || "9376661536";
const ADMIN_CODE = process.env.QWINBOT_ADMIN_CODE || "AD-1975";
const COOKIE_NAME = "qwinbot_admin_session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  return NextResponse.json({
    authenticated: token === "authenticated",
    phone: token === "authenticated" ? `+91 ${ADMIN_PHONE}` : null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = normalize10(String(body?.phone || ""));
    const passcode = String(body?.passcode || "").trim();

    if (phone !== normalize10(ADMIN_PHONE)) {
      return NextResponse.json(
        { ok: false, error: "Invalid admin mobile number or login code." },
        { status: 404 }
      );
    }

    if (passcode !== ADMIN_CODE) {
      return NextResponse.json(
        { ok: false, error: "Incorrect admin login code." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true, phone: `+91 ${ADMIN_PHONE}` });
    res.cookies.set(COOKIE_NAME, "authenticated", {
      httpOnly: true,
      sameSite: "lax",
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
    path: "/",
    maxAge: 0,
  });
  return res;
}
