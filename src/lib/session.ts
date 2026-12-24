import crypto from "node:crypto";

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");
const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OWNER_SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function getSessionSecret(): string {
  return (
    process.env.QWINBOT_SESSION_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    EPHEMERAL_SECRET
  );
}

function signPayload(data: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifySignedPayload(
  token: string | undefined
): Record<string, unknown> | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  const actualBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as Record<string, unknown>;
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Creates an HMAC-SHA256 signed admin session token containing role and expiry.
 */
export function createAdminSessionToken(): string {
  return signPayload({
    role: "admin",
    exp: Date.now() + ADMIN_SESSION_TTL_MS,
    nonce: crypto.randomBytes(12).toString("hex"),
  });
}

/**
 * Verifies an HMAC-SHA256 signed admin session token using constant-time comparison.
 */
export function verifyAdminSessionToken(token: string | undefined): boolean {
  const parsed = verifySignedPayload(token);
  return Boolean(parsed && parsed.role === "admin");
}

/**
 * Creates an HMAC-SHA256 signed owner session token bound to a 10-digit phone number.
 */
export function createOwnerSessionToken(phone10: string): string {
  return signPayload({
    role: "owner",
    phone: phone10,
    exp: Date.now() + OWNER_SESSION_TTL_MS,
    nonce: crypto.randomBytes(12).toString("hex"),
  });
}

/**
 * Verifies an HMAC-SHA256 signed owner session token and returns the 10-digit phone or null.
 */
export function verifyOwnerSessionToken(
  token: string | undefined
): string | null {
  const parsed = verifySignedPayload(token);
  if (
    parsed &&
    parsed.role === "owner" &&
    typeof parsed.phone === "string" &&
    parsed.phone.length === 10
  ) {
    return parsed.phone;
  }
  return null;
}
