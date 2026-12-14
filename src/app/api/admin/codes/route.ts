import { NextResponse } from "next/server";
import { getDb, listAccessCodes } from "@/lib/db";
import {
  createAccessCodeRecord,
  extractAdminSecret,
  verifyAdminSecret,
} from "@/lib/auth";
import { getNicheConfig } from "@/lib/content-loader";
import { normalizeIncomingTier } from "@/lib/schemas";

export async function GET(request: Request) {
  if (!verifyAdminSecret(extractAdminSecret(request.headers))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const codes = listAccessCodes(getDb());
  return NextResponse.json({ ok: true, codes });
}

export async function POST(request: Request) {
  if (!verifyAdminSecret(extractAdminSecret(request.headers))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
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
