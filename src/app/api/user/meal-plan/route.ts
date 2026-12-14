import { NextResponse } from "next/server";
import { getDb, getUserMealPlan, saveUserMealPlan } from "@/lib/db";
import { getServerSession } from "@/lib/server-session";
import { hasTierAccess } from "@/lib/auth";
import { weeklyMealPlanSchema } from "@/lib/schemas";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  if (!hasTierAccess(session.tier, "completo")) {
    return NextResponse.json(
      { ok: false, error: "Disponible en Recetario Completo y Familiar VIP" },
      { status: 403 }
    );
  }
  const plan = getUserMealPlan(getDb(), session.codeId);
  return NextResponse.json({ ok: true, plan });
}

export async function PUT(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  if (!hasTierAccess(session.tier, "completo")) {
    return NextResponse.json(
      { ok: false, error: "Disponible en Recetario Completo y Familiar VIP" },
      { status: 403 }
    );
  }
  const raw = await request.json().catch(() => null);
  const parsed = weeklyMealPlanSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Menú semanal inválido" }, { status: 400 });
  }
  const saved = saveUserMealPlan(getDb(), session.codeId, parsed.data);
  return NextResponse.json({ ok: true, plan: saved });
}
