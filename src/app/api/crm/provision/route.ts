import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  getPhoneLast4,
  provisionAccessForCrm,
  verifyWebhookOrAdminSecret,
} from "@/lib/auth";
import { getNicheConfig } from "@/lib/content-loader";
import { crmProvisionSchema, normalizeIncomingTier } from "@/lib/schemas";

export async function POST(request: Request) {
  if (!verifyWebhookOrAdminSecret(request.headers)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json().catch(() => null);
    const parsed = crmProvisionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Payload inválido", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const niche = getNicheConfig();
    const tier = normalizeIncomingTier(parsed.data.tier);
    const db = getDb();

    const result = provisionAccessForCrm(db, {
      prefix: niche.codePrefix,
      phone: parsed.data.phone,
      label: parsed.data.label,
      tier,
      maxDevices: parsed.data.maxDevices,
      externalTransactionId: parsed.data.transactionId,
    });

    const appBase = (process.env.NEXT_PUBLIC_APP_URL ?? "https://mesasana.adaradigital.cl").replace(/\/+$/, "");

    return NextResponse.json({
      ok: true,
      created: result.created,
      upgraded: result.upgraded,
      code: result.record.code,
      tier: result.record.access_tier,
      phoneLast4: getPhoneLast4(result.record.phone),
      accessUrl: `${appBase}/acceso`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error al provisionar código" },
      { status: 500 }
    );
  }
}
