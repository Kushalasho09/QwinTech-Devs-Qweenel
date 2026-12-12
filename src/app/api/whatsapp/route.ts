import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";
const OWNER_COOKIE = "qwinbot_owner_session";
const ADMIN_COOKIE = "qwinbot_admin_session";

function normalize10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function resolveAuthorizedScope(
  req: NextRequest,
  requestedScope?: unknown
): { scope: string | null; error?: string } {
  const requested =
    typeof requestedScope === "string" ? requestedScope.trim() : "";
  const isAdmin = req.cookies.get(ADMIN_COOKIE)?.value === "authenticated";
  const ownerPhone = req.cookies.get(OWNER_COOKIE)?.value || "";

  if (requested === "admin") {
    return isAdmin
      ? { scope: "admin" }
      : { scope: null, error: "Admin session required." };
  }

  if (requested) {
    if (!ownerPhone) {
      return { scope: null, error: "PG Owner session required." };
    }
    const db = readDb();
    const ownsPg = db.pgClients.some(
      (c) =>
        c.id === requested &&
        normalize10(c.ownerPhone) === normalize10(ownerPhone)
    );
    if (!ownsPg) {
      return {
        scope: null,
        error: "Unauthorized: isolated PG session mismatch.",
      };
    }
    return { scope: requested };
  }

  if (isAdmin) return { scope: "admin" };
  if (ownerPhone) {
    const db = readDb();
    const firstPg = db.pgClients.find(
      (c) => normalize10(c.ownerPhone) === normalize10(ownerPhone)
    );
    if (firstPg) return { scope: firstPg.id };
  }
  return { scope: "admin" };
}

export async function GET(req: NextRequest) {
  try {
    const requestedScope = req.nextUrl.searchParams.get("scope");
    const { scope, error } = resolveAuthorizedScope(req, requestedScope);
    if (!scope) {
      return NextResponse.json({ error: error || "Unauthorized" }, { status: 403 });
    }
    const res = await fetch(
      `${WORKER_URL}/status?scope=${encodeURIComponent(scope)}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      {
        status: "worker_offline",
        qrDataUrl: null,
        user: null,
        groups: [],
        activityLog: [],
        lastError: "WhatsApp worker (port 3001) is not running.",
      },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, scope: requestedScope, ...payload } = body as {
      action:
        | "connect"
        | "request-pairing-code"
        | "disconnect"
        | "refresh-groups"
        | "set-active-sender"
        | "send-poll"
        | "send-group"
        | "send-dm"
        | "check-number";
      scope?: string;
      [key: string]: unknown;
    };

    const allowed = [
      "connect",
      "request-pairing-code",
      "disconnect",
      "refresh-groups",
      "set-active-sender",
      "send-poll",
      "send-group",
      "send-dm",
      "check-number",
    ];
    if (!allowed.includes(action)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    // Public onboarding uses check-number and send-dm against company ("admin") scope
    const isPublicOnboardingAction =
      action === "check-number" || (action === "send-dm" && !requestedScope);

    const auth = isPublicOnboardingAction
      ? { scope: "admin" }
      : resolveAuthorizedScope(req, requestedScope);

    if (!auth.scope) {
      return NextResponse.json(
        { error: auth.error || "Unauthorized" },
        { status: 403 }
      );
    }

    const res = await fetch(`${WORKER_URL}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, scope: auth.scope }),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "WhatsApp worker (port 3001) is offline." },
      { status: 503 }
    );
  }
}
