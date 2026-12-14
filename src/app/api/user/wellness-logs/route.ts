import { NextResponse } from "next/server";
import {
  createWellnessLog,
  deleteWellnessLog,
  getDb,
  listWellnessLogs,
} from "@/lib/db";
import { getServerSession } from "@/lib/server-session";
import { hasTierAccess } from "@/lib/auth";
import { wellnessLogCreateSchema } from "@/lib/schemas";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  if (!hasTierAccess(session.tier, "completo")) {
    return NextResponse.json(
      { ok: false, error: "Mi Libreta está disponible desde el Recetario Completo" },
      { status: 403 }
    );
  }
  const logs = listWellnessLogs(getDb(), session.codeId);
  return NextResponse.json({ ok: true, logs });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  if (!hasTierAccess(session.tier, "completo")) {
    return NextResponse.json(
      { ok: false, error: "Mi Libreta está disponible desde el Recetario Completo" },
      { status: 403 }
    );
  }
  const raw = await request.json().catch(() => null);
  const parsed = wellnessLogCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Ingresa una medición válida (entre 10 y 999) y una fecha correcta." },
      { status: 400 }
    );
  }
  const created = createWellnessLog(getDb(), session.codeId, parsed.data);
  return NextResponse.json({ ok: true, log: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  if (!hasTierAccess(session.tier, "completo")) {
    return NextResponse.json({ ok: false, error: "No autorizado" }, { status: 403 });
  }
  const url = new URL(request.url);
  const logId = Number(url.searchParams.get("id"));
  if (!Number.isInteger(logId) || logId <= 0) {
    return NextResponse.json({ ok: false, error: "ID inválido" }, { status: 400 });
  }
  const deleted = deleteWellnessLog(getDb(), session.codeId, logId);
  return NextResponse.json({ ok: true, deleted });
}
