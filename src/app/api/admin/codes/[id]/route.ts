import { NextResponse } from "next/server";
import { findAccessCodeById, getDb } from "@/lib/db";
import {
  defaultMaxDevicesForTier,
  extractAdminSecret,
  verifyAdminSecret,
} from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import { normalizeIncomingTier } from "@/lib/schemas";

const ADMIN_WINDOW_MS = 10 * 60 * 1000;
const ADMIN_MAX_FAILURES = 25;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(request.headers);
  const key = `admin:${ip}`;
  const check = checkRateLimit(key, ADMIN_MAX_FAILURES, ADMIN_WINDOW_MS);
  if (!check.allowed) {
    return NextResponse.json(
      { ok: false, error: `Demasiados intentos fallidos. Espera ${check.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  if (!verifyAdminSecret(extractAdminSecret(request.headers))) {
    recordRateLimitFailure(key, ADMIN_WINDOW_MS);
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  clearRateLimit(key);

  const { id } = await context.params;
  const codeId = Number(id);
  if (!Number.isInteger(codeId) || codeId <= 0) {
    return NextResponse.json({ ok: false, error: "ID inválido" }, { status: 400 });
  }

  const db = getDb();
  const existing = findAccessCodeById(db, codeId);
  if (!existing) {
    return NextResponse.json({ ok: false, error: "Código no encontrado" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    active?: boolean;
    tier?: string;
    maxDevices?: number;
    resetDevices?: boolean;
  };

  if (body.resetDevices) {
    db.prepare("DELETE FROM code_activations WHERE code_id = ?").run(codeId);
  }

  const nextActive = typeof body.active === "boolean" ? (body.active ? 1 : 0) : existing.active;
  const nextTier = body.tier ? normalizeIncomingTier(body.tier) : existing.access_tier;

  let nextMax = existing.max_devices;
  if (typeof body.maxDevices === "number" && body.maxDevices >= 1 && body.maxDevices <= 20) {
    nextMax = body.maxDevices;
  } else if (body.tier && nextTier === "vip") {
    nextMax = Math.max(existing.max_devices, defaultMaxDevicesForTier("vip"));
  }

  db.prepare(
    "UPDATE access_codes SET active = ?, access_tier = ?, max_devices = ? WHERE id = ?"
  ).run(nextActive, nextTier, nextMax, codeId);

  return NextResponse.json({ ok: true, code: findAccessCodeById(db, codeId) });
}
