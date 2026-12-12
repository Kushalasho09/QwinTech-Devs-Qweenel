import { NextResponse } from "next/server";

const WORKER_URL = process.env.WA_WORKER_URL || "http://localhost:3001";

export async function GET() {
  try {
    const res = await fetch(`${WORKER_URL}/status`, { cache: "no-store" });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      {
        status: "worker_offline",
        qrDataUrl: null,
        user: null,
        groups: [],
        lastError: "WhatsApp worker (port 3001) is not running.",
      },
      { status: 200 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, ...payload } = body as {
      action:
        | "connect"
        | "disconnect"
        | "refresh-groups"
        | "set-active-sender"
        | "send-poll"
        | "send-group"
        | "send-dm"
        | "check-number";
      [key: string]: unknown;
    };

    const allowed = [
      "connect",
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

    const res = await fetch(`${WORKER_URL}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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
