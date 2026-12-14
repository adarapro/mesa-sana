import { cookies } from "next/headers";
import { getDb } from "./db";
import {
  resolveLiveSession,
  resolveLiveTrial,
  SESSION_COOKIE_NAME,
  TRIAL_COOKIE_NAME,
  type SessionPayload,
} from "./auth";

export type ViewerState =
  | { kind: "paid"; session: SessionPayload }
  | { kind: "trial"; startedAt: number; expiresAt: number }
  | { kind: "trial_expired"; startedAt: number; expiresAt: number }
  | { kind: "anonymous" };

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return resolveLiveSession(getDb(), token);
}

export async function getServerViewer(): Promise<ViewerState> {
  const cookieStore = await cookies();
  const db = getDb();

  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (sessionToken) {
    const session = resolveLiveSession(db, sessionToken);
    if (session) return { kind: "paid", session };
  }

  const trialToken = cookieStore.get(TRIAL_COOKIE_NAME)?.value;
  if (trialToken) {
    const trial = resolveLiveTrial(db, trialToken);
    if (trial) {
      return trial.expired
        ? { kind: "trial_expired", startedAt: trial.startedAt, expiresAt: trial.expiresAt }
        : { kind: "trial", startedAt: trial.startedAt, expiresAt: trial.expiresAt };
    }
  }

  return { kind: "anonymous" };
}
