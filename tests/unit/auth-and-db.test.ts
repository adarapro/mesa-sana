import { describe, expect, it } from "vitest";
import {
  createDatabase,
  createWellnessLog,
  deleteWellnessLog,
  getUserPreferences,
  listWellnessLogs,
  saveUserPreferences,
  searchAccessCodes,
} from "@/lib/db";
import {
  activateCodeForDevice,
  hasTierAccess,
  provisionAccessForCrm,
  releaseDeviceActivation,
  startOrGetTrialForDevice,
} from "@/lib/auth";
import { checkRateLimit, clearRateLimit, recordRateLimitFailure } from "@/lib/rate-limit";
import { normalizeIncomingTier } from "@/lib/schemas";

describe("Mesa Sana SQLite auth, CRM provisioning & wellness isolation", () => {
  it("provisions idempotently, upgrades tier keeping same code, and enforces device limits", () => {
    const db = createDatabase(":memory:");

    // Initial CRM provision (Esencial -> internal default 2 devices)
    const first = provisionAccessForCrm(db, {
      prefix: "MSA",
      phone: "+56 9 6135 4898",
      label: "Carmen",
      tier: "esencial",
      externalTransactionId: "tx-001",
    });
    expect(first.created).toBe(true);
    expect(first.record.code).toMatch(/^MSA-[A-Z0-9]{4}$/);
    expect(first.record.max_devices).toBe(2);

    // Duplicate transactionId is strictly idempotent
    const dup = provisionAccessForCrm(db, {
      prefix: "MSA",
      phone: "+56 9 6135 4898",
      tier: "esencial",
      externalTransactionId: "tx-001",
    });
    expect(dup.created).toBe(false);
    expect(dup.record.code).toBe(first.record.code);

    // Wrong last 4 rejected
    const badPhone = activateCodeForDevice(db, first.record.code, "dev-1", "1111");
    expect(badPhone.ok).toBe(false);

    // Activate 2 devices OK, 3rd blocked
    expect(activateCodeForDevice(db, first.record.code, "dev-1", "4898").ok).toBe(true);
    expect(activateCodeForDevice(db, first.record.code, "dev-2", "4898").ok).toBe(true);
    const overLimit = activateCodeForDevice(db, first.record.code, "dev-3", "4898");
    expect(overLimit.ok).toBe(false);
    if (!overLimit.ok) expect(overLimit.reason).toBe("device_limit_reached");

    // Upgrade same phone to VIP -> keeps same code & raises devices to 5!
    const upgraded = provisionAccessForCrm(db, {
      prefix: "MSA",
      phone: "+56 9 6135 4898",
      tier: "vip",
      externalTransactionId: "tx-002",
    });
    expect(upgraded.upgraded).toBe(true);
    expect(upgraded.record.code).toBe(first.record.code);
    expect(upgraded.record.access_tier).toBe("vip");
    expect(upgraded.record.max_devices).toBe(5);
    expect(activateCodeForDevice(db, first.record.code, "dev-3", "4898").ok).toBe(true);
  });

  it("persists onboarding preferences and isolates wellness logs between users", () => {
    const db = createDatabase(":memory:");
    const userA = provisionAccessForCrm(db, {
      phone: "56911112222",
      tier: "completo",
    }).record;
    const userB = provisionAccessForCrm(db, {
      phone: "56933334444",
      tier: "completo",
    }).record;

    saveUserPreferences(db, userA.id, {
      goal: "diabeticos",
      householdServings: 3,
      pantryKeys: ["huevo", "palta"],
      favoriteRecipeIds: ["rec-des-02"],
      onboardingCompleted: true,
    });
    const loaded = getUserPreferences(db, userA.id);
    expect(loaded.goal).toBe("diabeticos");
    expect(loaded.householdServings).toBe(3);

    const logA = createWellnessLog(db, userA.id, {
      measuredAt: "2026-12-13T08:00",
      metricType: "glucosa",
      metricValue: 104,
      moment: "ayunas",
      statusLevel: "normal",
      digestion: "liviano",
      note: "Todo bien",
    });

    const logsA = listWellnessLogs(db, userA.id);
    expect(logsA.length).toBe(1);
    expect(Object.getPrototypeOf(logsA[0])).toBe(Object.prototype);
    expect(listWellnessLogs(db, userB.id).length).toBe(0);
    // User B cannot delete User A's log!
    expect(deleteWellnessLog(db, userB.id, logA.id)).toBe(false);
    expect(deleteWellnessLog(db, userA.id, logA.id)).toBe(true);
  });

  it("manages 24h trial lifecycle cleanly", () => {
    const db = createDatabase(":memory:");
    const t0 = 1_700_000_000_000;
    const started = startOrGetTrialForDevice(db, "trial-dev-1", 24, t0);
    expect(started.expired).toBe(false);
    const later = startOrGetTrialForDevice(db, "trial-dev-1", 24, t0 + 25 * 3600 * 1000);
    expect(later.expired).toBe(true);
  });

  it("isolates phone-less buyers, matches 8-digit variants, releases slots on logout, and paginates search", () => {
    const db = createDatabase(":memory:");

    // Synthetic placeholder phones stay strictly isolated
    const buyerA = provisionAccessForCrm(db, {
      phone: "00000000",
      label: "Buyer A",
      tier: "esencial",
    });
    const buyerB = provisionAccessForCrm(db, {
      phone: "00000000",
      label: "Buyer B",
      tier: "esencial",
    });
    expect(buyerA.record.code).not.toBe(buyerB.record.code);
    expect(buyerA.record.phone).toBeNull();

    // Normalized phone matching across 569... vs 9... (Pack1 Premium -> Pack2 Full VIP upgrade)
    expect(normalizeIncomingTier("esencial")).toBe("completo");
    expect(hasTierAccess("esencial", "completo")).toBe(true);
    const initial = provisionAccessForCrm(db, {
      phone: "+56 9 8765 4321",
      label: "Lucia",
      tier: normalizeIncomingTier("plus"),
    });
    expect(initial.record.access_tier).toBe("completo");
    const upgradeVariant = provisionAccessForCrm(db, {
      phone: "987654321",
      tier: "vip",
    });
    expect(upgradeVariant.upgraded).toBe(true);
    expect(upgradeVariant.record.code).toBe(initial.record.code);
    expect(upgradeVariant.record.access_tier).toBe("vip");
    expect(upgradeVariant.record.max_devices).toBe(5);

    // Releasing device on logout frees its slot (up to 5 slots now since VIP)
    expect(activateCodeForDevice(db, initial.record.code, "d1", "4321").ok).toBe(true);
    expect(activateCodeForDevice(db, initial.record.code, "d2", "4321").ok).toBe(true);
    expect(activateCodeForDevice(db, initial.record.code, "d3", "4321").ok).toBe(true);
    expect(releaseDeviceActivation(db, initial.record.id, "d1")).toBe(true);
    expect(activateCodeForDevice(db, initial.record.code, "d4", "4321").ok).toBe(true);

    // Search + stats + pagination
    const found = searchAccessCodes(db, { query: "Lucia", tier: "vip", limit: 10, offset: 0 });
    expect(found.total).toBe(1);
    expect(found.codes[0]?.code).toBe(initial.record.code);
    expect(found.stats.total).toBe(3);

    // Corrupted preferences JSON falls back cleanly instead of throwing
    saveUserPreferences(db, initial.record.id, {
      goal: "todo",
      householdServings: 2,
      pantryKeys: ["huevo"],
      favoriteRecipeIds: [],
      onboardingCompleted: true,
    });
    db.prepare("UPDATE user_preferences SET pantry_keys_json = '{bad' WHERE access_code_id = ?").run(
      initial.record.id
    );
    expect(getUserPreferences(db, initial.record.id).pantryKeys).toEqual([]);

    // Rate limiting locks after max failures and clears cleanly
    const rk = "test-login-ip";
    clearRateLimit(rk);
    for (let i = 0; i < 3; i += 1) recordRateLimitFailure(rk, 60_000, 1000);
    expect(checkRateLimit(rk, 3, 60_000, 2000).allowed).toBe(false);
    clearRateLimit(rk);
    expect(checkRateLimit(rk, 3, 60_000, 2000).allowed).toBe(true);
  });
});
