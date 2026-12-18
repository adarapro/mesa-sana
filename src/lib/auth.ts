import crypto from "crypto";
import {
  findAccessCodeByCode,
  findAccessCodeById,
  type AccessCodeRow,
  type SqliteDb,
} from "./db";
import { normalizeIncomingTier, type PlanTier } from "./schemas";

export const SESSION_COOKIE_NAME = "mesasana_session";
export const TRIAL_COOKIE_NAME = "mesasana_trial";
export const DEVICE_COOKIE_NAME = "mesasana_device";
const ADMIN_HEADER_NAME = "x-admin-secret";

export interface TrialPayload {
  deviceHash: string;
  startedAt: number;
  expiresAt: number;
}

export interface SessionPayload {
  codeId: number;
  code: string;
  tier: PlanTier;
  iat: number;
}

export type ActivationOutcome =
  | { ok: true; session: SessionPayload; usedDevices: number; maxDevices: number }
  | {
      ok: false;
      reason:
        | "invalid_code"
        | "revoked_code"
        | "device_limit_reached"
        | "phone_last4_required"
        | "phone_mismatch";
      message: string;
    };

const TIER_RANK: Record<PlanTier, number> = {
  esencial: 2,
  completo: 2,
  vip: 3,
};

export function defaultMaxDevicesForTier(tier: PlanTier): number {
  return tier === "vip" ? 5 : 2;
}

export function hasTierAccess(userTier: PlanTier, requiredTier: PlanTier): boolean {
  return TIER_RANK[userTier] >= TIER_RANK[requiredTier];
}

export function normalizePhoneDigits(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 4) return null;
  // Reject synthetic placeholder phones like "00000000" or "99999999" so buyers without phones stay isolated
  if (digits.length >= 6 && /^(\d)\1+$/.test(digits)) return null;
  return digits;
}

export function getPhoneLast4(raw: string | null | undefined): string | null {
  const digits = normalizePhoneDigits(raw);
  return digits ? digits.slice(-4) : null;
}

function getCookieSecret(): string {
  const secret = process.env.ACCESS_COOKIE_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ACCESS_COOKIE_SECRET must be set (min 16 chars) in production.");
    }
    return "mesa-sana-dev-fallback-secret-change-me";
  }
  return secret;
}

export function verifyAdminSecret(candidate: string | null | undefined): boolean {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || !candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function extractAdminSecret(headers: Headers): string | null {
  return headers.get(ADMIN_HEADER_NAME);
}

export function verifyWebhookOrAdminSecret(headers: Headers): boolean {
  const candidate =
    headers.get(ADMIN_HEADER_NAME) ??
    headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ??
    null;
  if (!candidate) return false;

  const webhookSecret = process.env.CRM_WEBHOOK_SECRET;
  if (webhookSecret) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(webhookSecret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return verifyAdminSecret(candidate);
}

export function generateReadableCode(prefix = "MSA", suffixLength = 4): string {
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6) || "MSA";
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(suffixLength);
  let suffix = "";
  for (let i = 0; i < suffixLength; i += 1) {
    suffix += alphabet[(bytes[i] ?? 0) % alphabet.length];
  }
  return `${cleanPrefix}-${suffix}`;
}

export function hashDeviceId(rawDeviceId: string): string {
  return crypto.createHash("sha256").update(rawDeviceId).digest("hex");
}

export function signSessionToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getCookieSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getCookieSecret())
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<SessionPayload>;
    if (typeof parsed.codeId !== "number" || typeof parsed.code !== "string") {
      return null;
    }
    return {
      codeId: parsed.codeId,
      code: parsed.code,
      tier: normalizeIncomingTier(parsed.tier),
      iat: parsed.iat ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export function createAccessCodeRecord(
  db: SqliteDb,
  params: {
    prefix?: string;
    label?: string;
    phone?: string | null;
    tier?: PlanTier;
    maxDevices?: number;
    externalTransactionId?: string;
  }
): AccessCodeRow {
  if (params.externalTransactionId) {
    const existing = db
      .prepare("SELECT * FROM access_codes WHERE external_transaction_id = ?")
      .get(params.externalTransactionId) as unknown as AccessCodeRow | undefined;
    if (existing) return existing;
  }

  const tier: PlanTier = normalizeIncomingTier(params.tier ?? "completo");
  const normalizedPhone = normalizePhoneDigits(params.phone);
  let code = generateReadableCode(params.prefix ?? "MSA", 4);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (!findAccessCodeByCode(db, code)) break;
    code = generateReadableCode(params.prefix ?? "MSA", attempt >= 10 ? 6 : 4);
  }

  const info = db
    .prepare(`
      INSERT INTO access_codes (code, label, phone, access_tier, max_devices, active, external_transaction_id)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `)
    .run(
      code,
      params.label?.trim() || null,
      normalizedPhone,
      tier,
      params.maxDevices ?? defaultMaxDevicesForTier(tier),
      params.externalTransactionId ?? null
    );

  return findAccessCodeById(db, Number(info.lastInsertRowid))!;
}

export function provisionAccessForCrm(
  db: SqliteDb,
  params: {
    prefix?: string;
    phone?: string | null;
    label?: string;
    tier: PlanTier;
    maxDevices?: number;
    externalTransactionId?: string;
  }
): { record: AccessCodeRow; created: boolean; upgraded: boolean } {
  const normalizedPhone = normalizePhoneDigits(params.phone);

  if (params.externalTransactionId) {
    const byTx = db
      .prepare("SELECT * FROM access_codes WHERE external_transaction_id = ?")
      .get(params.externalTransactionId) as unknown as AccessCodeRow | undefined;
    if (byTx) {
      return { record: byTx, created: false, upgraded: false };
    }
  }

  if (normalizedPhone) {
    const tail8 = normalizedPhone.length >= 8 ? normalizedPhone.slice(-8) : null;
    const existingByPhone = (
      tail8
        ? db
            .prepare(
              `SELECT * FROM access_codes
               WHERE active = 1 AND (phone = ? OR (length(phone) >= 8 AND substr(phone, -8) = ?))
               ORDER BY id DESC LIMIT 1`
            )
            .get(normalizedPhone, tail8)
        : db
            .prepare("SELECT * FROM access_codes WHERE phone = ? AND active = 1 ORDER BY id DESC LIMIT 1")
            .get(normalizedPhone)
    ) as unknown as AccessCodeRow | undefined;

    if (existingByPhone) {
      const currentTier = normalizeIncomingTier(existingByPhone.access_tier);
      if (TIER_RANK[params.tier] > TIER_RANK[currentTier]) {
        const nextMax =
          params.tier === "vip"
            ? Math.max(existingByPhone.max_devices, params.maxDevices ?? 5)
            : existingByPhone.max_devices;
        db.prepare("UPDATE access_codes SET access_tier = ?, max_devices = ? WHERE id = ?").run(
          params.tier,
          nextMax,
          existingByPhone.id
        );
        return {
          record: findAccessCodeById(db, existingByPhone.id)!,
          created: false,
          upgraded: true,
        };
      }
      return { record: existingByPhone, created: false, upgraded: false };
    }
  }

  const record = createAccessCodeRecord(db, {
    prefix: params.prefix ?? "MSA",
    label: params.label,
    phone: normalizedPhone,
    tier: params.tier,
    maxDevices: params.maxDevices ?? defaultMaxDevicesForTier(params.tier),
    externalTransactionId: params.externalTransactionId,
  });

  return { record, created: true, upgraded: false };
}

export function activateCodeForDevice(
  db: SqliteDb,
  rawCode: string,
  rawDeviceId: string,
  phoneLast4?: string
): ActivationOutcome {
  const row = findAccessCodeByCode(db, rawCode);
  if (!row) {
    return {
      ok: false,
      reason: "invalid_code",
      message: "El código ingresado no existe. Revisa cómo está escrito o escríbenos por WhatsApp.",
    };
  }
  if (row.active !== 1) {
    return {
      ok: false,
      reason: "revoked_code",
      message: "Este código fue desactivado. Contáctanos por WhatsApp para ayudarte.",
    };
  }

  const expectedLast4 = getPhoneLast4(row.phone);
  if (expectedLast4) {
    const providedDigits = (phoneLast4 ?? "").replace(/\D/g, "");
    if (providedDigits.length < 4) {
      return {
        ok: false,
        reason: "phone_last4_required",
        message: "Ingresa los últimos 4 dígitos del WhatsApp con el que activaste tu acceso.",
      };
    }
    if (providedDigits.slice(-4) !== expectedLast4) {
      return {
        ok: false,
        reason: "phone_mismatch",
        message: "Esos 4 dígitos no coinciden con el WhatsApp registrado en tu compra.",
      };
    }
  }

  const deviceHash = hashDeviceId(rawDeviceId);

  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db
      .prepare("SELECT id FROM code_activations WHERE code_id = ? AND device_fingerprint_hash = ?")
      .get(row.id, deviceHash);

    const countRow = db
      .prepare("SELECT COUNT(*) as total FROM code_activations WHERE code_id = ?")
      .get(row.id) as unknown as { total: number };

    if (!existing) {
      if (countRow.total >= row.max_devices) {
        db.exec("ROLLBACK");
        return {
          ok: false,
          reason: "device_limit_reached",
          message:
            "Este código ya llegó al máximo de teléfonos activos. Escríbenos por WhatsApp si cambiaste de celular y te lo liberamos al instante.",
        };
      }
      db.prepare("INSERT INTO code_activations (code_id, device_fingerprint_hash) VALUES (?, ?)").run(
        row.id,
        deviceHash
      );
    }

    const updatedCount = db
      .prepare("SELECT COUNT(*) as total FROM code_activations WHERE code_id = ?")
      .get(row.id) as unknown as { total: number };

    db.exec("COMMIT");

    const tier = normalizeIncomingTier(row.access_tier);
    return {
      ok: true,
      session: {
        codeId: row.id,
        code: row.code,
        tier,
        iat: Date.now(),
      },
      usedDevices: updatedCount.total,
      maxDevices: row.max_devices,
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function releaseDeviceActivation(
  db: SqliteDb,
  codeId: number,
  rawDeviceId: string
): boolean {
  const deviceHash = hashDeviceId(rawDeviceId);
  const res = db
    .prepare("DELETE FROM code_activations WHERE code_id = ? AND device_fingerprint_hash = ?")
    .run(codeId, deviceHash);
  return Number(res.changes) > 0;
}

export function resolveLiveSession(db: SqliteDb, token: string | undefined): SessionPayload | null {
  const parsed = verifySessionToken(token);
  if (!parsed) return null;
  const row = findAccessCodeById(db, parsed.codeId);
  if (!row || row.active !== 1) return null;
  return {
    codeId: row.id,
    code: row.code,
    tier: normalizeIncomingTier(row.access_tier),
    iat: parsed.iat,
  };
}

export function signTrialToken(payload: TrialPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getCookieSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyTrialToken(token: string | undefined): TrialPayload | null {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getCookieSecret())
    .update(body)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<TrialPayload>;
    if (
      typeof parsed.deviceHash !== "string" ||
      typeof parsed.startedAt !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }
    return {
      deviceHash: parsed.deviceHash,
      startedAt: parsed.startedAt,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function startOrGetTrialForDevice(
  db: SqliteDb,
  rawDeviceId: string,
  durationHours = 24,
  nowMs = Date.now()
): { startedAt: number; expiresAt: number; expired: boolean; token: string } {
  const deviceHash = hashDeviceId(rawDeviceId);
  const existing = db
    .prepare("SELECT device_fingerprint_hash, started_at, expires_at FROM trial_sessions WHERE device_fingerprint_hash = ?")
    .get(deviceHash) as unknown as
    | { device_fingerprint_hash: string; started_at: number; expires_at: number }
    | undefined;

  if (existing) {
    return {
      startedAt: existing.started_at,
      expiresAt: existing.expires_at,
      expired: nowMs >= existing.expires_at,
      token: signTrialToken({
        deviceHash,
        startedAt: existing.started_at,
        expiresAt: existing.expires_at,
      }),
    };
  }

  const startedAt = nowMs;
  const expiresAt = nowMs + durationHours * 60 * 60 * 1000;
  db.prepare(
    "INSERT INTO trial_sessions (device_fingerprint_hash, started_at, expires_at) VALUES (?, ?, ?)"
  ).run(deviceHash, startedAt, expiresAt);

  return {
    startedAt,
    expiresAt,
    expired: false,
    token: signTrialToken({ deviceHash, startedAt, expiresAt }),
  };
}

export function resolveLiveTrial(
  db: SqliteDb,
  token: string | undefined,
  nowMs = Date.now()
): { startedAt: number; expiresAt: number; expired: boolean } | null {
  const parsed = verifyTrialToken(token);
  if (!parsed) return null;
  const row = db
    .prepare("SELECT started_at, expires_at FROM trial_sessions WHERE device_fingerprint_hash = ?")
    .get(parsed.deviceHash) as unknown as { started_at: number; expires_at: number } | undefined;

  const startedAt = row?.started_at ?? parsed.startedAt;
  const expiresAt = row?.expires_at ?? parsed.expiresAt;
  return {
    startedAt,
    expiresAt,
    expired: nowMs >= expiresAt,
  };
}
