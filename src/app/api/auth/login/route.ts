import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  activateCodeForDevice,
  DEVICE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { loginBodySchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = loginBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Ingresa un código válido (ej. MSA-7K2P)." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    let deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
    const isNewDeviceCookie = !deviceId;
    if (!deviceId) {
      deviceId = crypto.randomUUID();
    }

    const db = getDb();
    const outcome = activateCodeForDevice(
      db,
      parsed.data.code,
      deviceId,
      parsed.data.phoneLast4
    );

    if (!outcome.ok) {
      const status =
        outcome.reason === "device_limit_reached"
          ? 403
          : outcome.reason === "phone_last4_required"
            ? 400
            : 401;
      return NextResponse.json(
        { ok: false, reason: outcome.reason, error: outcome.message },
        { status }
      );
    }

    const token = signSessionToken(outcome.session);
    const res = NextResponse.json({
      ok: true,
      session: {
        code: outcome.session.code,
        tier: outcome.session.tier,
      },
    });

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const secure =
      forwardedProto === "https" || request.url.toLowerCase().startsWith("https://");
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    if (isNewDeviceCookie) {
      res.cookies.set(DEVICE_COOKIE_NAME, deviceId, {
        httpOnly: true,
        sameSite: "lax",
        secure,
        path: "/",
        maxAge: 60 * 60 * 24 * 365 * 2,
      });
    }

    return res;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno" },
      { status: 500 }
    );
  }
}
