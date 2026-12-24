import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import {
  verifyAdminSessionToken,
  verifyOwnerSessionToken,
} from "@/lib/session";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";
const WORKER_SECRET = process.env.WA_WORKER_SECRET || "";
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
  const isAdmin = verifyAdminSessionToken(req.cookies.get(ADMIN_COOKIE)?.value);
  const ownerPhone =
    verifyOwnerSessionToken(req.cookies.get(OWNER_COOKIE)?.value) || "";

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
  return { scope: null, error: "Unauthorized" };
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
      {
        cache: "no-store",
        headers: WORKER_SECRET ? { "x-worker-secret": WORKER_SECRET } : undefined,
      }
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

    let auth = resolveAuthorizedScope(req, requestedScope);
    if (!auth.scope) {
      if (action === "check-number") {
        auth = { scope: "admin" };
      } else if (action === "send-dm" && !requestedScope) {
        const target10 = normalize10(String(payload.phone || ""));
        const db = readDb();
        const fiveMinAgo = Date.now() - 5 * 60 * 1000;
        const isFreshOnboard =
          target10.length === 10 &&
          db.pgClients.some(
            (c) =>
              normalize10(c.ownerPhone) === target10 &&
              c.planStartedAt &&
              new Date(c.planStartedAt).getTime() >= fiveMinAgo
          );
        if (isFreshOnboard) {
          auth = { scope: "admin" };
        }
      }
    }

    if (!auth.scope) {
      return NextResponse.json(
        { error: auth.error || "Unauthorized" },
        { status: 403 }
      );
    }

    // WhatsApp Group JID anti-abuse lock for trial accounts
    if (
      (action === "send-poll" || action === "send-group") &&
      auth.scope !== "admin" &&
      typeof payload.groupId === "string" &&
      payload.groupId.endsWith("@g.us")
    ) {
      const db = readDb();
      const pg = db.pgClients.find((c) => c.id === auth.scope);
      const groupId = payload.groupId;
      if (pg) {
        const isTrialPg = pg.status === "trial" || pg.planId === "trial-14";
        if (
          isTrialPg &&
          (db.usedTrialGroupIds || []).includes(groupId) &&
          pg.groupLinked !== groupId
        ) {
          return NextResponse.json(
            {
              error:
                "This WhatsApp group has already used a trial on another account. Please upgrade to a regular plan.",
            },
            { status: 403 }
          );
        }
        if (pg.groupLinked !== groupId) {
          pg.groupLinked = groupId;
          if (isTrialPg) {
            db.usedTrialGroupIds = Array.from(
              new Set([...(db.usedTrialGroupIds || []), groupId])
            );
          }
          writeDb(db);
        }
      }
    }

    const res = await fetch(`${WORKER_URL}/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(WORKER_SECRET ? { "x-worker-secret": WORKER_SECRET } : {}),
      },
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
