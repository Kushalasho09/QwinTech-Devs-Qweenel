import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pino from "pino";
import QRCode from "qrcode";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";

const PORT = Number(process.env.WA_WORKER_PORT || 3001);
const HOST = process.env.WA_WORKER_HOST || "127.0.0.1";
const WORKER_SECRET = process.env.WA_WORKER_SECRET || "";

function sanitizeScope(raw) {
  const cleaned = String(raw || "admin").replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned || "admin";
}

function getAuthDir(scope, slotKey) {
  return path.join(process.cwd(), `.whatsapp-auth-${scope}-${slotKey}`);
}

function createSlotState() {
  return {
    sock: null,
    status: "disconnected", // disconnected | connecting | qr | connected
    qrDataUrl: null,
    pairingCode: null,
    user: null,
    groups: [],
    lastError: null,
  };
}

const scopes = new Map();

function getScope(rawScope) {
  const key = sanitizeScope(rawScope);
  if (!scopes.has(key)) {
    scopes.set(key, {
      key,
      slots: {
        owner: createSlotState(),
        dedicated: createSlotState(),
      },
      activeSender: "owner",
      activityLog: [],
    });
  }
  return scopes.get(key);
}

function logActivity(scopeObj, action, detail, slot = "") {
  scopeObj.activityLog.unshift({
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action,
    detail,
    slot,
    at: new Date().toISOString(),
  });
  if (scopeObj.activityLog.length > 25) {
    scopeObj.activityLog.length = 25;
  }
}

function resolveSlotKey(scopeObj, requested) {
  if (requested === "owner" || requested === "dedicated") return requested;
  if (scopeObj.slots[scopeObj.activeSender]?.status === "connected") {
    return scopeObj.activeSender;
  }
  if (scopeObj.slots.owner.status === "connected") return "owner";
  if (scopeObj.slots.dedicated.status === "connected") return "dedicated";
  return scopeObj.activeSender;
}

async function refreshGroups(scopeObj, slotKey) {
  const s = scopeObj.slots[slotKey];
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
    logActivity(
      scopeObj,
      "Synced Group Names",
      `Fetched ${s.groups.length} group name(s) (no messages read)`,
      slotKey
    );
  } catch (err) {
    s.lastError = String(err?.message || err);
  }
}

function cleanupSocket(s) {
  if (!s?.sock) return;
  try {
    s.sock.ev?.removeAllListeners?.("creds.update");
    s.sock.ev?.removeAllListeners?.("connection.update");
    s.sock.end?.();
  } catch {
    // ignore cleanup errors
  }
  s.sock = null;
}

async function startSocket(scopeObj, slotKey, pairingPhone = null) {
  const s = scopeObj.slots[slotKey];
  const authDir = getAuthDir(scopeObj.key, slotKey);
  if (!s) return;
  if (s.status === "connecting" || s.status === "connected") {
    if (pairingPhone && s.sock && !s.sock.authState?.creds?.registered) {
      const code = await s.sock.requestPairingCode(pairingPhone);
      s.pairingCode = code;
      logActivity(
        scopeObj,
        "Pairing Code Generated",
        `8-digit link code generated for +${pairingPhone}`,
        slotKey
      );
    }
    return;
  }

  cleanupSocket(s);
  s.status = "connecting";
  s.lastError = null;
  s.qrDataUrl = null;
  s.pairingCode = null;

  try {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();

    s.sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      syncFullHistory: false,
      markOnlineOnConnect: false,
      getMessage: async () => undefined,
      browser: [
        slotKey === "owner" ? "Qweenel Send-Only" : "Qweenel Bot",
        "Chrome",
        "1.0.0",
      ],
    });

    s.sock.ev.on("creds.update", saveCreds);

    if (pairingPhone && !state.creds.registered) {
      setTimeout(async () => {
        try {
          if (s.sock && s.status !== "connected") {
            const rawCode = await s.sock.requestPairingCode(pairingPhone);
            s.pairingCode =
              rawCode?.length === 8
                ? `${rawCode.slice(0, 4)}-${rawCode.slice(4)}`
                : rawCode;
            logActivity(
              scopeObj,
              "Pairing Code Generated",
              `8-digit link code generated for +${pairingPhone}`,
              slotKey
            );
          }
        } catch (err) {
          s.lastError = String(err?.message || err);
        }
      }, 1500);
    }

    s.sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr && !pairingPhone) {
        try {
          s.status = "qr";
          s.qrDataUrl = await QRCode.toDataURL(qr, {
            width: 280,
            margin: 2,
            color: { dark: "#0f172a", light: "#ffffff" },
          });
        } catch (err) {
          s.lastError = String(err?.message || err);
        }
      }

      if (connection === "open") {
        s.status = "connected";
        s.qrDataUrl = null;
        s.pairingCode = null;
        s.user = {
          id: s.sock.user?.id || "",
          name: s.sock.user?.name || "WhatsApp Linked",
        };
        if (scopeObj.slots[scopeObj.activeSender].status !== "connected") {
          scopeObj.activeSender = slotKey;
        }
        logActivity(
          scopeObj,
          "Session Connected",
          `${s.user.name} linked in Send-Only mode (History sync OFF)`,
          slotKey
        );
        await refreshGroups(scopeObj, slotKey);
      }

      if (connection === "close") {
        const code = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = code !== DisconnectReason.loggedOut;
        cleanupSocket(s);
        s.status = "disconnected";
        s.qrDataUrl = null;
        s.pairingCode = null;
        s.user = null;
        if (shouldReconnect) {
          setTimeout(() => startSocket(scopeObj, slotKey), 1500);
        } else {
          fs.rmSync(authDir, { recursive: true, force: true });
          s.groups = [];
          logActivity(
            scopeObj,
            "Session Wiped",
            "WhatsApp unlinked & auth keys deleted from server",
            slotKey
          );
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
    pairingCode: s.pairingCode,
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

function normalizeWhatsAppDigits(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

const server = http.createServer(async (req, res) => {
  try {
  if (WORKER_SECRET) {
    const provided = String(req.headers["x-worker-secret"] || "");
    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(WORKER_SECRET, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return sendJson(res, 401, { error: "Unauthorized" });
    }
  }

  const parsedUrl = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const pathname = parsedUrl.pathname;

  if (req.method === "GET" && pathname === "/status") {
    const key = sanitizeScope(parsedUrl.searchParams.get("scope"));
    const hasAuth =
      fs.existsSync(getAuthDir(key, "owner")) ||
      fs.existsSync(getAuthDir(key, "dedicated"));
    if (!scopes.has(key) && !hasAuth) {
      const empty = createSlotState();
      return sendJson(res, 200, {
        scope: key,
        activeSender: "owner",
        slots: {
          owner: serializeSlot(empty),
          dedicated: serializeSlot(empty),
        },
        activityLog: [],
        status: "disconnected",
        qrDataUrl: null,
        pairingCode: null,
        user: null,
        groups: [],
        lastError: null,
      });
    }
    const scopeObj = getScope(key);
    const effective = resolveSlotKey(scopeObj);
    const activeSlot = scopeObj.slots[effective];
    return sendJson(res, 200, {
      scope: scopeObj.key,
      activeSender: effective,
      slots: {
        owner: serializeSlot(scopeObj.slots.owner),
        dedicated: serializeSlot(scopeObj.slots.dedicated),
      },
      activityLog: scopeObj.activityLog,
      status: activeSlot.status,
      qrDataUrl: activeSlot.qrDataUrl,
      pairingCode: activeSlot.pairingCode,
      user: activeSlot.user,
      groups: activeSlot.groups,
      lastError: activeSlot.lastError,
    });
  }

  if (req.method === "POST" && pathname === "/connect") {
    const { slot, scope } = await readJson(req);
    const scopeObj = getScope(scope);
    const slotKey = slot === "dedicated" ? "dedicated" : "owner";
    await startSocket(scopeObj, slotKey);
    return sendJson(res, 200, {
      ok: true,
      slot: slotKey,
      status: scopeObj.slots[slotKey].status,
    });
  }

  if (req.method === "POST" && pathname === "/request-pairing-code") {
    const { slot, scope, phone } = await readJson(req);
    const scopeObj = getScope(scope);
    const slotKey = slot === "dedicated" ? "dedicated" : "owner";
    const normalized = normalizeWhatsAppDigits(phone);
    if (normalized.length < 10) {
      return sendJson(res, 400, {
        error: "Enter a valid 10-digit WhatsApp number.",
      });
    }
    // Reset disconnected/qr socket so pairing code attaches cleanly
    const existing = scopeObj.slots[slotKey];
    if (existing.sock && existing.status !== "connected") {
      try {
        existing.sock.end(undefined);
      } catch {
        // ignore
      }
      existing.sock = null;
      existing.status = "disconnected";
    }
    await startSocket(scopeObj, slotKey, normalized);
    return sendJson(res, 200, {
      ok: true,
      slot: slotKey,
      status: scopeObj.slots[slotKey].status,
      pairingCode: scopeObj.slots[slotKey].pairingCode,
    });
  }

  if (req.method === "POST" && pathname === "/set-active-sender") {
    const { slot, scope } = await readJson(req);
    const scopeObj = getScope(scope);
    if (slot !== "owner" && slot !== "dedicated") {
      return sendJson(res, 400, { error: "Invalid sender slot." });
    }
    scopeObj.activeSender = slot;
    return sendJson(res, 200, { ok: true, activeSender: slot });
  }

  if (req.method === "POST" && pathname === "/refresh-groups") {
    const { slot, scope } = await readJson(req);
    const scopeObj = getScope(scope);
    const slotKey = resolveSlotKey(scopeObj, slot);
    await refreshGroups(scopeObj, slotKey);
    return sendJson(res, 200, {
      ok: true,
      slot: slotKey,
      groups: scopeObj.slots[slotKey].groups,
    });
  }

  if (req.method === "POST" && pathname === "/disconnect") {
    const { slot, scope } = await readJson(req);
    const scopeObj = getScope(scope);
    const slotKey = slot === "dedicated" ? "dedicated" : "owner";
    const s = scopeObj.slots[slotKey];
    try {
      await s.sock?.logout();
    } catch {
      // ignore if already closed
    }
    s.sock = null;
    s.status = "disconnected";
    s.qrDataUrl = null;
    s.pairingCode = null;
    s.user = null;
    s.groups = [];
    fs.rmSync(getAuthDir(scopeObj.key, slotKey), {
      recursive: true,
      force: true,
    });
    logActivity(
      scopeObj,
      "Session Wiped",
      "Disconnected & deleted WhatsApp session keys",
      slotKey
    );
    return sendJson(res, 200, { ok: true, slot: slotKey });
  }

  if (req.method === "POST" && pathname === "/send-poll") {
    try {
      const { groupId, question, options, selectableCount, slot, scope } =
        await readJson(req);
      const scopeObj = getScope(scope);
      const slotKey = resolveSlotKey(scopeObj, slot);
      const s = scopeObj.slots[slotKey];
      if (!s?.sock || s.status !== "connected") {
        return sendJson(res, 400, {
          error: `WhatsApp (${slotKey}) is not connected yet.`,
        });
      }
      if (!groupId || !question || !Array.isArray(options) || options.length < 2) {
        return sendJson(res, 400, {
          error: "groupId, question, and at least 2 options are required.",
        });
      }
      const result = await s.sock.sendMessage(groupId, {
        poll: {
          name: question,
          values: options,
          selectableCount: selectableCount || 1,
        },
      });
      const grp = s.groups.find((g) => g.id === groupId)?.subject || groupId;
      logActivity(
        scopeObj,
        "Sent Meal Poll",
        `"${question}" → ${grp}`,
        slotKey
      );
      return sendJson(res, 200, {
        ok: true,
        messageId: result?.key?.id,
        sentFrom: slotKey,
      });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  if (req.method === "POST" && pathname === "/send-group") {
    try {
      const { groupId, message, slot, scope } = await readJson(req);
      const scopeObj = getScope(scope);
      const slotKey = resolveSlotKey(scopeObj, slot);
      const s = scopeObj.slots[slotKey];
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
      await s.sock.sendMessage(groupId, { text: message });
      const grp = s.groups.find((g) => g.id === groupId)?.subject || groupId;
      logActivity(scopeObj, "Sent Group Message", `Broadcast → ${grp}`, slotKey);
      return sendJson(res, 200, { ok: true, sentFrom: slotKey });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  if (req.method === "POST" && pathname === "/send-dm") {
    try {
      const { phone, message, imageDataUrl, slot, scope } = await readJson(req);
      const scopeObj = getScope(scope);
      const slotKey = resolveSlotKey(scopeObj, slot);
      const s = scopeObj.slots[slotKey];
      if (!s?.sock || s.status !== "connected") {
        return sendJson(res, 400, {
          error: `WhatsApp (${slotKey}) is not connected yet.`,
        });
      }
      const normalized = normalizeWhatsAppDigits(phone);
      if (normalized.length < 10 || !message) {
        return sendJson(res, 400, {
          error: "Valid 10-digit phone and message are required.",
        });
      }
      const jid = `${normalized}@s.whatsapp.net`;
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
      logActivity(
        scopeObj,
        "Sent Direct Message",
        `Message → +${normalized.slice(-10)}`,
        slotKey
      );
      return sendJson(res, 200, { ok: true, jid, sentFrom: slotKey });
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  }

  if (req.method === "POST" && pathname === "/check-number") {
    try {
      const { phone, slot, scope } = await readJson(req);
      const scopeObj = getScope(scope);
      const preferred = slot ? resolveSlotKey(scopeObj, slot) : scopeObj.activeSender;
      const fallback = preferred === "owner" ? "dedicated" : "owner";
      const s =
        scopeObj.slots[preferred]?.sock &&
        scopeObj.slots[preferred]?.status === "connected"
          ? scopeObj.slots[preferred]
          : scopeObj.slots[fallback]?.sock &&
              scopeObj.slots[fallback]?.status === "connected"
            ? scopeObj.slots[fallback]
            : null;
      if (!s) {
        return sendJson(res, 200, { connected: false, available: null });
      }
      const normalized = normalizeWhatsAppDigits(phone);
      if (normalized.length < 10) {
        return sendJson(res, 400, { error: "Valid phone number is required." });
      }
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
  } catch (err) {
    if (!res.headersSent) {
      const code = err instanceof SyntaxError ? 400 : 500;
      sendJson(res, code, {
        error:
          err instanceof SyntaxError
            ? "Invalid JSON payload."
            : String(err?.message || err),
      });
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Qweenel WhatsApp Worker listening on http://${HOST}:${PORT}`);
  // Auto-resume any isolated scope sessions saved on disk
  try {
    const entries = fs.readdirSync(process.cwd());
    for (const entry of entries) {
      const m = entry.match(/^\.whatsapp-auth-(.+)-(owner|dedicated)$/);
      if (m) {
        const [, scopeKey, slotKey] = m;
        const scopeObj = getScope(scopeKey);
        startSocket(scopeObj, slotKey);
      }
    }
  } catch {
    // ignore
  }

  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";
  const triggerExpiryReminders = async () => {
    try {
      await fetch(`${APP_URL}/api/subscription-reminders`, {
        method: "POST",
      });
    } catch {
      // ignore if Next.js server is still starting
    }
  };
  setTimeout(triggerExpiryReminders, 15000);
  setInterval(triggerExpiryReminders, 60 * 60 * 1000);
});
