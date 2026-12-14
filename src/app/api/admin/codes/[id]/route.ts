import { NextResponse } from "next/server";
import { findAccessCodeById, getDb } from "@/lib/db";
import { extractAdminSecret, verifyAdminSecret } from "@/lib/auth";
import { normalizeIncomingTier } from "@/lib/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyAdminSecret(extractAdminSecret(request.headers))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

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
  const nextMax =
    typeof body.maxDevices === "number" && body.maxDevices >= 1 && body.maxDevices <= 20
      ? body.maxDevices
      : existing.max_devices;

  db.prepare(
    "UPDATE access_codes SET active = ?, access_tier = ?, max_devices = ? WHERE id = ?"
  ).run(nextActive, nextTier, nextMax, codeId);

  return NextResponse.json({ ok: true, code: findAccessCodeById(db, codeId) });
}
