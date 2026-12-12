import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import pino from "pino";
import QRCode from "qrcode";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";

const PORT = Number(process.env.WA_WORKER_PORT || 3001);
const LEGACY_AUTH_DIR = path.join(process.cwd(), ".whatsapp-auth");
const AUTH_DIRS = {
  owner: path.join(process.cwd(), ".whatsapp-auth-owner"),
  dedicated: path.join(process.cwd(), ".whatsapp-auth-dedicated"),
};

// Migrate legacy .whatsapp-auth to .whatsapp-auth-dedicated seamlessly
if (fs.existsSync(LEGACY_AUTH_DIR) && !fs.existsSync(AUTH_DIRS.dedicated)) {
  try {
    fs.renameSync(LEGACY_AUTH_DIR, AUTH_DIRS.dedicated);
  } catch {
    // ignore if rename fails
  }
}

function createSlotState() {
  return {
    sock: null,
    status: "disconnected", // disconnected | connecting | qr | connected
    qrDataUrl: null,
    user: null,
    groups: [],
    lastError: null,
  };
}

const slots = {
  owner: createSlotState(),
  dedicated: createSlotState(),
};

let activeSender = "owner";

function resolveSlotKey(requested) {
  if (requested === "owner" || requested === "dedicated") return requested;
  if (slots[activeSender]?.status === "connected") return activeSender;
  if (slots.owner.status === "connected") return "owner";
  if (slots.dedicated.status === "connected") return "dedicated";
  return activeSender;
}

async function refreshGroups(slotKey) {
  const s = slots[slotKey];
  if (!s?.sock || s.status !== "connected") return;
  try {
    const map = await s.sock.groupFetchAllParticipating();
    s.groups = Object.values(map)
      .map((g) => ({
        id: g.id,
        subject: g.subject || "Unnamed Group",
        size: g.participants?.length || 0,
      }))
      .sort((a, b) => a.subject.localeCompare(b.subject));
  } catch (err) {
    s.lastError = String(err?.message || err);
  }
}

async function startSocket(slotKey) {
  const s = slots[slotKey];
  const authDir = AUTH_DIRS[slotKey];
  if (!s || !authDir) return;
  if (s.status === "connecting" || s.status === "connected") return;

  s.status = "connecting";
  s.lastError = null;
  s.qrDataUrl = null;

  try {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();

    s.sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      browser: [
        slotKey === "owner" ? "Qweenel Owner" : "Qweenel Dedicated",
        "Chrome",
        "1.0.0",
      ],
    });

    s.sock.ev.on("creds.update", saveCreds);

    s.sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        s.status = "qr";
        s.qrDataUrl = await QRCode.toDataURL(qr, {
          width: 280,
          margin: 2,
          color: { dark: "#0f172a", light: "#ffffff" },
        });
      }

      if (connection === "open") {
        s.status = "connected";
        s.qrDataUrl = null;
        s.user = {
          id: s.sock.user?.id || "",
          name: s.sock.user?.name || "WhatsApp Linked",
        };
        if (slots[activeSender].status !== "connected") {
          activeSender = slotKey;
        }
        await refreshGroups(slotKey);
      }

      if (connection === "close") {
        const code = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = code !== DisconnectReason.loggedOut;
        s.status = "disconnected";
        s.qrDataUrl = null;
        s.user = null;
        if (shouldReconnect) {
          setTimeout(() => startSocket(slotKey), 1500);
        } else {
          fs.rmSync(authDir, { recursive: true, force: true });
          s.groups = [];
        }
      }
    });
  } catch (err) {
    s.status = "disconnected";
    s.lastError = String(err?.message || err);
  }
}

function serializeSlot(s) {
  return {
    status: s.status,
    qrDataUrl: s.qrDataUrl,
    user: s.user,
    groups: s.groups,
    lastError: s.lastError,
  };
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = req.url || "/";

  if (req.method === "GET" && url === "/status") {
    const effective = resolveSlotKey();
    const activeSlot = slots[effective];
    return sendJson(res, 200, {
      activeSender: effective,
      slots: {
        owner: serializeSlot(slots.owner),
        dedicated: serializeSlot(slots.dedicated),
      },
      // Backward-compatible top-level fields for WaSimulateModal
      status: activeSlot.status,
      qrDataUrl: activeSlot.qrDataUrl,
      user: activeSlot.user,
      groups: activeSlot.groups,
      lastError: activeSlot.lastError,
    });
  }

  if (req.method === "POST" && url === "/connect") {
    const { slot } = await readJson(req);
    const slotKey = slot === "dedicated" ? "dedicated" : "owner";
    await startSocket(slotKey);
    return sendJson(res, 200, {
      ok: true,
      slot: slotKey,
      status: slots[slotKey].status,
    });
  }

  if (req.method === "POST" && url === "/set-active-sender") {
    const { slot } = await readJson(req);
    if (slot !== "owner" && slot !== "dedicated") {
      return sendJson(res, 400, { error: "Invalid sender slot." });
    }
    activeSender = slot;
    return sendJson(res, 200, { ok: true, activeSender });
  }

  if (req.method === "POST" && url === "/refresh-groups") {
    const { slot } = await readJson(req);
    const slotKey = resolveSlotKey(slot);
    await refreshGroups(slotKey);
    return sendJson(res, 200, {
      ok: true,
      slot: slotKey,
      groups: slots[slotKey].groups,
    });
  }

  if (req.method === "POST" && url === "/disconnect") {
    const { slot } = await readJson(req);
    const slotKey = slot === "dedicated" ? "dedicated" : "owner";
    const s = slots[slotKey];
    try {
      if (s.sock) await s.sock.logout();
    } catch {
      // ignore if already closed
    }
    s.sock = null;
    s.status = "disconnected";
    s.qrDataUrl = null;
    s.user = null;
    s.groups = [];
    fs.rmSync(AUTH_DIRS[slotKey], { recursive: true, force: true });
    if (activeSender === slotKey) {
      const other = slotKey === "owner" ? "dedicated" : "owner";
      if (slots[other].status === "connected") activeSender = other;
    }
    return sendJson(res, 200, { ok: true, slot: slotKey });
  }

  if (req.method === "POST" && url === "/send-poll") {
    try {
      const { groupId, title, options, selectableCount, introMessage, slot } =
        await readJson(req);
      const slotKey = resolveSlotKey(slot);
      const s = slots[slotKey];
      if (!s?.sock || s.status !== "connected") {
        return sendJson(res, 400, {
          error: `WhatsApp (${slotKey}) is not connected yet.`,
        });
      }
      if (!groupId || !title || !Array.isArray(options) || options.length < 2) {
        return sendJson(res, 400, {
          error: "groupId, title, and at least 2 options are required.",
        });
      }
      if (introMessage) {
        await s.sock.sendMessage(groupId, { text: String(introMessage) });
      }
      await s.sock.sendMessage(groupId, {
        poll: {
          name: title,
          values: options,
          selectableCount: Number(selectableCount) || options.length,
        },
      });
      return sendJson(res, 200, { ok: true, sentFrom: slotKey });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  if (req.method === "POST" && url === "/send-group") {
    try {
      const { groupId, message, imageDataUrl, slot } = await readJson(req);
      const slotKey = resolveSlotKey(slot);
      const s = slots[slotKey];
      if (!s?.sock || s.status !== "connected") {
        return sendJson(res, 400, {
          error: `WhatsApp (${slotKey}) is not connected yet.`,
        });
      }
      if (!groupId || !message) {
        return sendJson(res, 400, {
          error: "groupId and message are required.",
        });
      }
      const match = String(imageDataUrl || "").match(
        /^data:image\/[^;]+;base64,(.+)$/
      );
      if (match) {
        await s.sock.sendMessage(groupId, {
          image: Buffer.from(match[1], "base64"),
          caption: message,
        });
      } else {
        await s.sock.sendMessage(groupId, { text: message });
      }
      return sendJson(res, 200, { ok: true, groupId, sentFrom: slotKey });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  if (req.method === "POST" && url === "/send-dm") {
    try {
      const { phone, message, imageDataUrl, slot } = await readJson(req);
      const slotKey = resolveSlotKey(slot);
      const s = slots[slotKey];
      if (!s?.sock || s.status !== "connected") {
        return sendJson(res, 400, {
          error: `WhatsApp (${slotKey}) is not connected yet.`,
        });
      }
      const digits = String(phone || "").replace(/\D/g, "");
      if (!digits || !message) {
        return sendJson(res, 400, { error: "phone and message are required." });
      }
      const jid = `${digits.length === 10 ? "91" + digits : digits}@s.whatsapp.net`;
      const match = String(imageDataUrl || "").match(
        /^data:image\/[^;]+;base64,(.+)$/
      );
      if (match) {
        await s.sock.sendMessage(jid, {
          image: Buffer.from(match[1], "base64"),
          caption: message,
        });
      } else {
        await s.sock.sendMessage(jid, { text: message });
      }
      return sendJson(res, 200, { ok: true, jid, sentFrom: slotKey });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  if (req.method === "POST" && url === "/check-number") {
    try {
      const { phone, slot } = await readJson(req);
      const preferred = slot ? resolveSlotKey(slot) : activeSender;
      const fallback = preferred === "owner" ? "dedicated" : "owner";
      const s =
        slots[preferred]?.sock && slots[preferred]?.status === "connected"
          ? slots[preferred]
          : slots[fallback]?.sock && slots[fallback]?.status === "connected"
            ? slots[fallback]
            : null;
      if (!s) {
        return sendJson(res, 200, { connected: false, available: null });
      }
      const digits = String(phone || "").replace(/\D/g, "");
      if (digits.length < 10) {
        return sendJson(res, 400, { error: "Valid phone number is required." });
      }
      const normalized = digits.length === 10 ? `91${digits}` : digits;
      const result = await s.sock.onWhatsApp(normalized);
      const match = Array.isArray(result) ? result[0] : null;
      return sendJson(res, 200, {
        connected: true,
        available: Boolean(match?.exists),
        jid: match?.jid || null,
      });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, () => {
  console.log(`Qweenel WhatsApp Worker listening on http://localhost:${PORT}`);
  if (fs.existsSync(AUTH_DIRS.owner)) {
    startSocket("owner");
  }
  if (fs.existsSync(AUTH_DIRS.dedicated)) {
    startSocket("dedicated");
    if (!fs.existsSync(AUTH_DIRS.owner)) {
      activeSender = "dedicated";
    }
  }

  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";
  const triggerExpiryReminders = async () => {
    try {
      await fetch(`${APP_URL}/api/subscription-reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      await fetch(`${APP_URL}/api/rent-reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin: APP_URL }),
      });
    } catch {
      // ignore if Next.js server is still starting
    }
  };
  setTimeout(triggerExpiryReminders, 20 * 1000);
  setInterval(triggerExpiryReminders, 6 * 60 * 60 * 1000);
});
