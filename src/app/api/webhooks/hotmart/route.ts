import crypto from "crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { provisionAccessForCrm } from "@/lib/auth";
import { getNicheConfig } from "@/lib/content-loader";
import { normalizeIncomingTier } from "@/lib/schemas";

export async function POST(request: Request) {
  const expectedToken = process.env.HOTMART_HOTTOK;
  const incomingToken = request.headers.get("x-hotmart-hottok");
  if (!expectedToken || !incomingToken) {
    return NextResponse.json({ ok: false, error: "Hotmart webhook not configured" }, { status: 401 });
  }
  const a = Buffer.from(incomingToken);
  const b = Buffer.from(expectedToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false, error: "Invalid Hotmart token" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      event?: string;
      data?: {
        buyer?: { name?: string; email?: string; checkout_phone?: string };
        purchase?: { transaction?: string; offer?: { code?: string }; price?: { value?: number } };
      };
    };

    const eventType = body.event ?? "";
    const txId = body.data?.purchase?.transaction ?? body.id ?? crypto.randomUUID();
    const eventKey = `${eventType}:${txId}`;
    const db = getDb();

    const exists = db
      .prepare("SELECT id FROM webhook_events WHERE event_key = ?")
      .get(eventKey);
    if (exists) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    db.prepare("INSERT INTO webhook_events (provider, event_key, payload_json) VALUES ('hotmart', ?, ?)").run(
      eventKey,
      JSON.stringify(body)
    );

    if (eventType === "PURCHASE_APPROVED" || eventType === "PURCHASE_COMPLETE") {
      const offerCode = (body.data?.purchase?.offer?.code ?? "").toLowerCase();
      const tier = offerCode.includes("vip")
        ? "vip"
        : offerCode.includes("completo") || offerCode.includes("plus")
          ? "completo"
          : normalizeIncomingTier("esencial");

      const phone = body.data?.buyer?.checkout_phone ?? "00000000";
      const label = body.data?.buyer?.name ?? body.data?.buyer?.email ?? "Hotmart Buyer";
      const result = provisionAccessForCrm(db, {
        prefix: getNicheConfig().codePrefix,
        phone,
        label,
        tier,
        externalTransactionId: `hotmart:${txId}`,
      });
      return NextResponse.json({ ok: true, code: result.record.code, tier: result.record.access_tier });
    }

    if (eventType === "PURCHASE_REFUNDED" || eventType === "PURCHASE_CHARGEBACK") {
      db.prepare("UPDATE access_codes SET active = 0 WHERE external_transaction_id = ?").run(
        `hotmart:${txId}`
      );
      return NextResponse.json({ ok: true, revoked: true });
    }

    return NextResponse.json({ ok: true, ignored: eventType });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Webhook error" },
      { status: 500 }
    );
  }
}
