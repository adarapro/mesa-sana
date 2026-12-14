import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  DEVICE_COOKIE_NAME,
  startOrGetTrialForDevice,
  TRIAL_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    let deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
    const isNewDevice = !deviceId;
    if (!deviceId) {
      deviceId = crypto.randomUUID();
    }

    const db = getDb();
    const trial = startOrGetTrialForDevice(db, deviceId, 24);
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const secure =
      forwardedProto === "https" || request.url.toLowerCase().startsWith("https://");

    const res = NextResponse.json({
      ok: true,
      startedAt: trial.startedAt,
      expiresAt: trial.expiresAt,
      expired: trial.expired,
    });

    res.cookies.set(TRIAL_COOKIE_NAME, trial.token, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    if (isNewDevice) {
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
      { ok: false, error: err instanceof Error ? err.message : "No se pudo activar la prueba" },
      { status: 500 }
    );
  }
}
