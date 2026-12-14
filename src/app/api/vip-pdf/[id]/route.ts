import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/server-session";
import { hasTierAccess } from "@/lib/auth";
import { getPrintablePacks } from "@/lib/content-loader";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sesión requerida" }, { status: 401 });
  }
  if (!hasTierAccess(session.tier, "vip")) {
    return NextResponse.json(
      { ok: false, error: "Los PDFs completos están incluidos en el Recetario Familiar VIP." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const pack = getPrintablePacks().vipPacks.find((p) => p.id === id);
  if (!pack) {
    return NextResponse.json({ ok: false, error: "PDF no encontrado" }, { status: 404 });
  }

  const pdfPath = path.resolve(process.cwd(), "private/vip-pdfs", pack.filename);
  if (!fs.existsSync(pdfPath)) {
    return NextResponse.json({ ok: false, error: "Archivo no disponible" }, { status: 404 });
  }

  const bytes = fs.readFileSync(pdfPath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pack.filename}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
