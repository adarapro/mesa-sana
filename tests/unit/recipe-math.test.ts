import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { getAllRecipes, getPrintablePacks } from "@/lib/content-loader";
import {
  computeMetricTrend,
  consolidateShoppingList,
  estimateBaseWeightGrams,
  filterRecipesByHealthCollection,
  formatRecipeYield,
  formatScaledAmount,
  formatWellnessWhatsappSummary,
  generateWeeklyMealPlan,
  rankRecipesByPantry,
} from "@/lib/recipe-math";

describe("Mesa Sana catalog & recipe math", () => {
  const recipes = getAllRecipes();

  it("has 105 unique recipes with valid tiers, trial, gift, and health collections", () => {
    expect(recipes.length).toBe(105);
    const ids = new Set(recipes.map((r) => r.id));
    const slugs = new Set(recipes.map((r) => r.slug));
    expect(ids.size).toBe(105);
    expect(slugs.size).toBe(105);

    expect(recipes.filter((r) => r.isTrialOpen).length).toBe(3);
    expect(recipes.filter((r) => r.isGiftRecipe).length).toBe(8);

    const diab = filterRecipesByHealthCollection(recipes, "diabeticos");
    const hig = filterRecipesByHealthCollection(recipes, "antiinflamatorio-higado");
    expect(diab.length).toBeGreaterThanOrEqual(70);
    expect(hig.length).toBeGreaterThanOrEqual(80);
    // High-starch / banana recipes must not leak into diabetic collection
    expect(diab.some((r) => r.id === "rec-alm-06")).toBe(false);
    expect(diab.some((r) => r.id === "rec-des-01")).toBe(false);
  });

  it("verifies every referenced dish photo and VIP PDF exists on disk", () => {
    for (const r of recipes) {
      if (r.image) {
        const full = path.resolve(process.cwd(), "public", r.image.replace(/^\//, ""));
        expect(fs.existsSync(full), `Missing image ${full}`).toBe(true);
      }
    }
    const packs = getPrintablePacks();
    expect(packs.vipPacks.length).toBe(5);
    for (const p of packs.vipPacks) {
      const full = path.resolve(process.cwd(), "private/vip-pdfs", p.filename);
      expect(fs.existsSync(full), `Missing VIP PDF ${full}`).toBe(true);
    }
  });

  it("scales ingredient amounts cleanly", () => {
    expect(formatScaledAmount(100, "g", 4, 2)).toBe("50 g");
    expect(formatScaledAmount(1, "cdta", 4, 2)).toBe("0,5 cdta");
    expect(formatScaledAmount(2, "unidades", 4, 2)).toBe("1 unidad");
    expect(formatScaledAmount(1, "unidad", 2, 4)).toBe("2 unidades");
    expect(formatScaledAmount(null, "a gusto", 4, 6)).toBe("a gusto");
  });

  it("ranks recipes by available pantry ingredients", () => {
    const ranked = rankRecipesByPantry(recipes, ["huevo", "espinaca_acelga", "curcuma_jengibre"]);
    expect(ranked.length).toBeGreaterThan(5);
    expect(ranked[0]!.matchPercent).toBeGreaterThanOrEqual(ranked[1]!.matchPercent);
  });

  it("generates weekly 5-meal plan respecting diabetic goal and consolidates shopping list", () => {
    const plan = generateWeeklyMealPlan(recipes, {
      tier: "completo",
      goal: "diabeticos",
      daysCount: 5,
      servings: 2,
    });
    expect(plan.daysCount).toBe(5);
    expect(plan.days.lunes?.desayuno).toBeTruthy();
    expect(plan.days.lunes?.almuerzo).toBeTruthy();
    expect(plan.days.lunes?.once).toBeTruthy();
    expect(plan.days.lunes?.cena).toBeTruthy();
    expect(plan.days.lunes?.["postre-snack"]).toBeTruthy();
    expect(plan.days.sabado?.almuerzo).toBeNull();

    const list = consolidateShoppingList(plan, recipes);
    expect(list.length).toBeGreaterThan(10);
  });

  it("computes wellness trends and formats WhatsApp summary safely", () => {
    expect(computeMetricTrend(120, 105).direction).toBe("up");
    expect(computeMetricTrend(98, 110).direction).toBe("down");
    expect(computeMetricTrend(102, 102).direction).toBe("same");

    const summary = formatWellnessWhatsappSummary([
      {
        id: 1,
        access_code_id: 1,
        measured_at: "2026-12-13T08:15",
        metric_type: "glucosa",
        metric_value: 102,
        moment: "ayunas",
        status_level: "normal",
        digestion: "liviano",
        note: "Desperté bien",
        created_at: "2026-12-13 08:15:00",
      },
    ]);
    expect(summary).toContain("102 mg/dL");
    expect(summary).toContain("No reemplaza indicaciones profesionales");
  });

  it("estimates realistic base weights and formats kilo/batch yields cleanly", () => {
    for (const r of recipes) {
      expect(estimateBaseWeightGrams(r), `Weight too low on ${r.id}`).toBeGreaterThanOrEqual(150);
    }

    const marraqueta = recipes.find((r) => r.id === "rec-pan-01")!;
    const marraqueta1x = formatRecipeYield(marraqueta, marraqueta.baseServings);
    const marraqueta2x = formatRecipeYield(marraqueta, marraqueta.baseServings * 2);
    expect(marraqueta1x.batchText).toBe("1 receta");
    expect(marraqueta1x.weightShort).toBe("~0,94 kg");
    expect(marraqueta2x.batchText).toBe("2 recetas");
    expect(marraqueta2x.weightShort).toBe("~1,9 kg");

    const queque = recipes.find((r) => r.id === "rec-pos-01")!;
    const queque1x = formatRecipeYield(queque, queque.baseServings);
    const queque2x = formatRecipeYield(queque, queque.baseServings * 2);
    expect(queque1x.batchText).toBe("1 queque");
    expect(queque1x.weightShort).toBe("~0,70 kg");
    expect(queque2x.batchText).toBe("2 queques");
    expect(queque2x.weightShort).toBe("~1,4 kg");

    const panqueques = recipes.find((r) => r.id === "rec-des-01")!;
    expect(formatRecipeYield(panqueques, panqueques.baseServings).batchText).toBe("1 receta");
  });
});
