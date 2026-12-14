import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  DEVICE_COOKIE_NAME,
  releaseDeviceActivation,
  resolveLiveSession,
  SESSION_COOKIE_NAME,
  TRIAL_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;

  if (sessionToken && deviceId) {
    try {
      const db = getDb();
      const session = resolveLiveSession(db, sessionToken);
      if (session) {
        releaseDeviceActivation(db, session.codeId, deviceId);
      }
    } catch {
      // Do not fail logout if session/db cleanup raises
    }
  }

  const forwardedProto = request.headers.get("x-forwarded-proto");
  const secure =
    forwardedProto === "https" || request.url.toLowerCase().startsWith("https://");

  const res = NextResponse.json({ ok: true });
  for (const name of [SESSION_COOKIE_NAME, TRIAL_COOKIE_NAME]) {
    res.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: 0,
    });
  }
  return res;
}
