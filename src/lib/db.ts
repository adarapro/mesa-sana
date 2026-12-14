import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";
import type { PlanTier, UserPreferences, WeeklyMealPlan, WellnessLogRow, ShoppingItem } from "./schemas";

export type SqliteDb = DatabaseSync;

export interface AccessCodeRow {
  id: number;
  code: string;
  label: string | null;
  phone: string | null;
  access_tier: PlanTier;
  max_devices: number;
  active: number;
  external_transaction_id: string | null;
  created_at: string;
}

export interface AccessCodeSummary extends AccessCodeRow {
  used_devices: number;
}

export interface AccessCodeStats {
  total: number;
  active: number;
  esencial: number;
  completo: number;
  vip: number;
}

let dbInstance: DatabaseSync | null = null;

function safeParseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS access_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      label TEXT,
      phone TEXT,
      access_tier TEXT NOT NULL DEFAULT 'esencial',
      max_devices INTEGER NOT NULL DEFAULT 2,
      active INTEGER NOT NULL DEFAULT 1,
      external_transaction_id TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS code_activations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_id INTEGER NOT NULL REFERENCES access_codes(id) ON DELETE CASCADE,
      device_fingerprint_hash TEXT NOT NULL,
      activated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(code_id, device_fingerprint_hash)
    );

    CREATE TABLE IF NOT EXISTS trial_sessions (
      device_fingerprint_hash TEXT PRIMARY KEY,
      started_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      event_key TEXT NOT NULL UNIQUE,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      access_code_id INTEGER PRIMARY KEY REFERENCES access_codes(id) ON DELETE CASCADE,
      goal TEXT NOT NULL DEFAULT 'todo',
      household_servings INTEGER NOT NULL DEFAULT 2,
      pantry_keys_json TEXT NOT NULL DEFAULT '[]',
      favorite_recipe_ids_json TEXT NOT NULL DEFAULT '[]',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_meal_plans (
      access_code_id INTEGER PRIMARY KEY REFERENCES access_codes(id) ON DELETE CASCADE,
      plan_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_shopping_lists (
      access_code_id INTEGER PRIMARY KEY REFERENCES access_codes(id) ON DELETE CASCADE,
      items_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wellness_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      access_code_id INTEGER NOT NULL REFERENCES access_codes(id) ON DELETE CASCADE,
      measured_at TEXT NOT NULL,
      metric_type TEXT NOT NULL DEFAULT 'glucosa',
      metric_value REAL,
      moment TEXT NOT NULL DEFAULT 'ayunas',
      status_level TEXT NOT NULL DEFAULT 'normal',
      digestion TEXT NOT NULL DEFAULT 'liviano',
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_wellness_code_date
      ON wellness_logs(access_code_id, measured_at DESC);

    CREATE INDEX IF NOT EXISTS idx_access_codes_phone
      ON access_codes(phone);
  `);
}

export function createDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ":memory:") {
    const resolved = path.resolve(process.cwd(), dbPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    const db = new DatabaseSync(resolved);
    initSchema(db);
    return db;
  }
  const db = new DatabaseSync(":memory:");
  initSchema(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath = process.env.DATABASE_PATH ?? "./data/mesa-sana.db";
  dbInstance = createDatabase(dbPath);
  return dbInstance;
}

function toPlainRow<T>(row: unknown): T {
  return { ...(row as Record<string, unknown>) } as T;
}

export function listAccessCodes(db: DatabaseSync): AccessCodeSummary[] {
  const rows = db
    .prepare(`
      SELECT ac.*, COUNT(ca.id) AS used_devices
      FROM access_codes ac
      LEFT JOIN code_activations ca ON ca.code_id = ac.id
      GROUP BY ac.id
      ORDER BY ac.id DESC
      LIMIT 250
    `)
    .all();
  return rows.map((r) => toPlainRow<AccessCodeSummary>(r));
}

export function searchAccessCodes(
  db: DatabaseSync,
  options: { query?: string; tier?: string; limit?: number; offset?: number } = {}
): { codes: AccessCodeSummary[]; total: number; stats: AccessCodeStats } {
  const q = (options.query ?? "").trim();
  const tier = (options.tier ?? "").trim().toLowerCase();
  const limit = Math.min(200, Math.max(1, options.limit ?? 100));
  const offset = Math.max(0, options.offset ?? 0);

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (q) {
    const pattern = `%${q.toUpperCase()}%`;
    conditions.push(
      "(UPPER(ac.code) LIKE ? OR UPPER(COALESCE(ac.label, '')) LIKE ? OR COALESCE(ac.phone, '') LIKE ?)"
    );
    params.push(pattern, pattern, `%${q}%`);
  }

  if (tier === "esencial" || tier === "completo" || tier === "vip") {
    conditions.push("ac.access_tier = ?");
    params.push(tier);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM access_codes ac ${whereSql}`)
    .get(...params) as unknown as { total: number };

  const rows = db
    .prepare(`
      SELECT ac.*, COUNT(ca.id) AS used_devices
      FROM access_codes ac
      LEFT JOIN code_activations ca ON ca.code_id = ac.id
      ${whereSql}
      GROUP BY ac.id
      ORDER BY ac.id DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit, offset);

  const statsRow = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END), 0) AS active,
        COALESCE(SUM(CASE WHEN access_tier = 'esencial' THEN 1 ELSE 0 END), 0) AS esencial,
        COALESCE(SUM(CASE WHEN access_tier = 'completo' THEN 1 ELSE 0 END), 0) AS completo,
        COALESCE(SUM(CASE WHEN access_tier = 'vip' THEN 1 ELSE 0 END), 0) AS vip
      FROM access_codes
    `)
    .get() as unknown as AccessCodeStats;

  return {
    codes: rows.map((r) => toPlainRow<AccessCodeSummary>(r)),
    total: totalRow.total,
    stats: toPlainRow<AccessCodeStats>(statsRow),
  };
}

export function findAccessCodeByCode(db: DatabaseSync, code: string): AccessCodeRow | undefined {
  const row = db
    .prepare("SELECT * FROM access_codes WHERE code = ?")
    .get(code.trim().toUpperCase());
  return row ? toPlainRow<AccessCodeRow>(row) : undefined;
}

export function findAccessCodeById(db: DatabaseSync, id: number): AccessCodeRow | undefined {
  const row = db.prepare("SELECT * FROM access_codes WHERE id = ?").get(id);
  return row ? toPlainRow<AccessCodeRow>(row) : undefined;
}

export function getUserPreferences(db: DatabaseSync, codeId: number): UserPreferences {
  const row = db
    .prepare("SELECT * FROM user_preferences WHERE access_code_id = ?")
    .get(codeId) as unknown as
    | {
        goal: UserPreferences["goal"];
        household_servings: number;
        pantry_keys_json: string;
        favorite_recipe_ids_json: string;
        onboarding_completed: number;
      }
    | undefined;

  if (!row) {
    return {
      goal: "todo",
      householdServings: 2,
      pantryKeys: [],
      favoriteRecipeIds: [],
      onboardingCompleted: false,
    };
  }

  return {
    goal: row.goal,
    householdServings: row.household_servings,
    pantryKeys: safeParseStringArray(row.pantry_keys_json),
    favoriteRecipeIds: safeParseStringArray(row.favorite_recipe_ids_json),
    onboardingCompleted: row.onboarding_completed === 1,
  };
}

export function saveUserPreferences(
  db: DatabaseSync,
  codeId: number,
  prefs: UserPreferences
): UserPreferences {
  db.prepare(`
    INSERT INTO user_preferences (
      access_code_id, goal, household_servings, pantry_keys_json, favorite_recipe_ids_json, onboarding_completed, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(access_code_id) DO UPDATE SET
      goal = excluded.goal,
      household_servings = excluded.household_servings,
      pantry_keys_json = excluded.pantry_keys_json,
      favorite_recipe_ids_json = excluded.favorite_recipe_ids_json,
      onboarding_completed = excluded.onboarding_completed,
      updated_at = datetime('now')
  `).run(
    codeId,
    prefs.goal,
    prefs.householdServings,
    JSON.stringify(prefs.pantryKeys),
    JSON.stringify(prefs.favoriteRecipeIds),
    prefs.onboardingCompleted ? 1 : 0
  );
  return getUserPreferences(db, codeId);
}

export function getUserMealPlan(db: DatabaseSync, codeId: number): WeeklyMealPlan | null {
  const row = db
    .prepare("SELECT plan_json FROM user_meal_plans WHERE access_code_id = ?")
    .get(codeId) as unknown as { plan_json: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.plan_json) as WeeklyMealPlan;
  } catch {
    return null;
  }
}

export function saveUserMealPlan(
  db: DatabaseSync,
  codeId: number,
  plan: WeeklyMealPlan
): WeeklyMealPlan {
  db.prepare(`
    INSERT INTO user_meal_plans (access_code_id, plan_json, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(access_code_id) DO UPDATE SET
      plan_json = excluded.plan_json,
      updated_at = datetime('now')
  `).run(codeId, JSON.stringify(plan));
  return plan;
}

export function getUserShoppingList(db: DatabaseSync, codeId: number): ShoppingItem[] {
  const row = db
    .prepare("SELECT items_json FROM user_shopping_lists WHERE access_code_id = ?")
    .get(codeId) as unknown as { items_json: string } | undefined;
  if (!row) return [];
  try {
    return JSON.parse(row.items_json) as ShoppingItem[];
  } catch {
    return [];
  }
}

export function saveUserShoppingList(
  db: DatabaseSync,
  codeId: number,
  items: ShoppingItem[]
): ShoppingItem[] {
  db.prepare(`
    INSERT INTO user_shopping_lists (access_code_id, items_json, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(access_code_id) DO UPDATE SET
      items_json = excluded.items_json,
      updated_at = datetime('now')
  `).run(codeId, JSON.stringify(items));
  return items;
}

export function listWellnessLogs(db: DatabaseSync, codeId: number, limit = 500): WellnessLogRow[] {
  const rows = db
    .prepare(`
      SELECT * FROM wellness_logs
      WHERE access_code_id = ?
      ORDER BY measured_at DESC, id DESC
      LIMIT ?
    `)
    .all(codeId, limit);
  return rows.map((r) => toPlainRow<WellnessLogRow>(r));
}

export function createWellnessLog(
  db: DatabaseSync,
  codeId: number,
  input: {
    measuredAt: string;
    metricType: "glucosa" | "peso" | "bienestar";
    metricValue: number | null;
    moment: string;
    statusLevel: string;
    digestion: string;
    note?: string;
  }
): WellnessLogRow {
  const info = db
    .prepare(`
      INSERT INTO wellness_logs (
        access_code_id, measured_at, metric_type, metric_value, moment, status_level, digestion, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      codeId,
      input.measuredAt,
      input.metricType,
      input.metricValue,
      input.moment,
      input.statusLevel,
      input.digestion,
      input.note?.trim() || null
    );
  const row = db
    .prepare("SELECT * FROM wellness_logs WHERE id = ?")
    .get(Number(info.lastInsertRowid));
  return toPlainRow<WellnessLogRow>(row);
}

export function deleteWellnessLog(db: DatabaseSync, codeId: number, logId: number): boolean {
  const res = db
    .prepare("DELETE FROM wellness_logs WHERE id = ? AND access_code_id = ?")
    .run(logId, codeId);
  return Number(res.changes) > 0;
}
