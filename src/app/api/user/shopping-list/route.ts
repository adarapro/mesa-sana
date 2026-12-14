import { NextResponse } from "next/server";
import { getDb, getUserShoppingList, saveUserShoppingList } from "@/lib/db";
import { getServerSession } from "@/lib/server-session";
import { shoppingListSchema } from "@/lib/schemas";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  const items = getUserShoppingList(getDb(), session.codeId);
  return NextResponse.json({ ok: true, items });
}

export async function PUT(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  const raw = await request.json().catch(() => null);
  const parsed = shoppingListSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Lista de compras inválida" }, { status: 400 });
  }
  const items = saveUserShoppingList(getDb(), session.codeId, parsed.data.items);
  return NextResponse.json({ ok: true, items });
}
