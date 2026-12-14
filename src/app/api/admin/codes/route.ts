import { NextResponse } from "next/server";
import { getDb, searchAccessCodes } from "@/lib/db";
import {
  createAccessCodeRecord,
  extractAdminSecret,
  verifyAdminSecret,
} from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import { getNicheConfig } from "@/lib/content-loader";
import { normalizeIncomingTier } from "@/lib/schemas";

const ADMIN_WINDOW_MS = 10 * 60 * 1000;
const ADMIN_MAX_FAILURES = 25;

function requireAdmin(request: Request): NextResponse | null {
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
  return null;
}

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  const url = new URL(request.url);
  const query = url.searchParams.get("q") ?? "";
  const tier = url.searchParams.get("tier") ?? "";
  const limit = Number(url.searchParams.get("limit") ?? 100);
  const offset = Number(url.searchParams.get("offset") ?? 0);

  const result = searchAccessCodes(getDb(), {
    query,
    tier,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 100,
    offset: Number.isFinite(offset) && offset >= 0 ? offset : 0,
  });

  return NextResponse.json({
    ok: true,
    codes: result.codes,
    total: result.total,
    stats: result.stats,
  });
}

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      label?: string;
      phone?: string;
      tier?: string;
      maxDevices?: number;
    };

    const tier = normalizeIncomingTier(body.tier);
    const created = createAccessCodeRecord(getDb(), {
      prefix: getNicheConfig().codePrefix,
      label: body.label,
      phone: body.phone,
      tier,
      maxDevices: typeof body.maxDevices === "number" ? body.maxDevices : undefined,
    });

    return NextResponse.json({ ok: true, code: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error creando código" },
      { status: 500 }
    );
  }
}
