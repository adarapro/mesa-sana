import { NextResponse } from "next/server";
import { getDb, getUserPreferences, saveUserPreferences } from "@/lib/db";
import { getServerSession } from "@/lib/server-session";
import { userPreferencesInputSchema } from "@/lib/schemas";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  const preferences = getUserPreferences(getDb(), session.codeId);
  return NextResponse.json({ ok: true, preferences });
}

export async function PUT(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  const raw = await request.json().catch(() => null);
  const parsed = userPreferencesInputSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Preferencias inválidas" }, { status: 400 });
  }
  const saved = saveUserPreferences(getDb(), session.codeId, parsed.data);
  return NextResponse.json({ ok: true, preferences: saved });
}
