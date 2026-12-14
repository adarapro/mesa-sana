import type {
  AisleId,
  DayKey,
  DayMeals,
  HealthCollectionId,
  MealSlotId,
  PlanTier,
  Recipe,
  ShoppingItem,
  UserGoal,
  WeeklyMealPlan,
  WellnessLogRow,
} from "./schemas";

const TIER_RANK: Record<PlanTier, number> = {
  esencial: 1,
  completo: 2,
  vip: 3,
};

export function isRecipeUnlocked(
  recipe: Recipe,
  viewerKind: "paid" | "trial",
  tier?: PlanTier
): boolean {
  if (viewerKind === "trial") {
    return Boolean(recipe.isTrialOpen);
  }
  if (!tier) return false;
  return TIER_RANK[tier] >= TIER_RANK[recipe.requiredTier];
}

export function scaleAmount(
  amount: number | null,
  baseServings: number,
  targetServings: number
): number | null {
  if (amount === null || amount === undefined || baseServings <= 0) {
    return null;
  }
  const scaled = (amount * targetServings) / baseServings;
  if (scaled >= 10) return Math.round(scaled);
  return Math.round(scaled * 2) / 2;
}

function pluralizeUnit(amount: number, unit: string): string {
  const lower = unit.toLowerCase().trim();
  const isPlural = amount > 1;
  if (lower === "unidad" || lower === "unidades") return isPlural ? "unidades" : "unidad";
  if (lower === "cda" || lower === "cdas") return isPlural ? "cdas" : "cda";
  if (lower === "cdta" || lower === "cdtas") return isPlural ? "cdtas" : "cdta";
  if (lower === "tallo" || lower === "tallos") return isPlural ? "tallos" : "tallo";
  return unit;
}

export function formatScaledAmount(
  amount: number | null,
  unit: string,
  baseServings: number,
  targetServings: number
): string {
  const scaled = scaleAmount(amount, baseServings, targetServings);
  if (scaled === null) return unit;
  const formatted = Number.isInteger(scaled)
    ? String(scaled)
    : String(scaled).replace(".", ",");
  return `${formatted} ${pluralizeUnit(scaled, unit)}`;
}

export interface PantryMatchResult {
  recipe: Recipe;
  matchedKeys: string[];
  missingKeys: string[];
  matchPercent: number;
}

const BASIC_PANTRY_KEYS = new Set([
  "sal",
  "agua",
  "agua_tibia",
  "agua_caliente",
  "agua_fria",
  "pimienta",
  "aceite_oliva",
  "ajo",
  "oregano",
]);

export function rankRecipesByPantry(
  recipes: Recipe[],
  selectedKeys: string[]
): PantryMatchResult[] {
  const selected = new Set(selectedKeys);
  if (selected.size === 0) {
    return recipes.map((recipe) => ({
      recipe,
      matchedKeys: [],
      missingKeys: [],
      matchPercent: 0,
    }));
  }

  return recipes
    .map((recipe) => {
      const relevant = recipe.ingredients.filter(
        (ing) => !BASIC_PANTRY_KEYS.has(ing.canonicalKey)
      );
      const list = relevant.length > 0 ? relevant : recipe.ingredients;
      const matchedKeys: string[] = [];
      const missingKeys: string[] = [];

      for (const ing of list) {
        if (selected.has(ing.canonicalKey)) {
          matchedKeys.push(ing.name);
        } else {
          missingKeys.push(ing.name);
        }
      }

      const matchPercent =
        list.length > 0 ? Math.round((matchedKeys.length / list.length) * 100) : 0;

      return { recipe, matchedKeys, missingKeys, matchPercent };
    })
    .filter((item) => item.matchedKeys.length > 0)
    .sort((a, b) => {
      if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
      if (b.matchedKeys.length !== a.matchedKeys.length) {
        return b.matchedKeys.length - a.matchedKeys.length;
      }
      return a.missingKeys.length - b.missingKeys.length;
    });
}

export const ALL_DAYS: DayKey[] = [
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
  "domingo",
];

export const DAY_LABELS: Record<DayKey, string> = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
  sabado: "Sábado",
  domingo: "Domingo",
};

export const SLOT_LABELS: Record<MealSlotId, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  once: "Once",
  cena: "Cena",
  "postre-snack": "Postre / Snack",
};

export const AISLE_LABELS: Record<AisleId, string> = {
  "panaderia-harinas": "Harinas y Panadería",
  proteinas: "Carnes, Pollo y Pescados",
  "verduras-frutas": "Verduras y Frutas",
  "lacteos-huevos": "Huevos y Lácteos",
  despensa: "Despensa y Condimentos",
  otros: "Otros",
};

export function filterRecipesByHealthCollection(
  recipes: Recipe[],
  collection: UserGoal | HealthCollectionId
): Recipe[] {
  if (collection === "todo") return recipes;
  return recipes.filter((r) => r.healthCollections.includes(collection));
}

export function generateWeeklyMealPlan(
  allRecipes: Recipe[],
  options: {
    tier: PlanTier;
    goal: UserGoal;
    daysCount: 5 | 7;
    servings: number;
    seed?: number;
  }
): WeeklyMealPlan {
  const unlocked = allRecipes.filter((r) => isRecipeUnlocked(r, "paid", options.tier));
  const goalFiltered = filterRecipesByHealthCollection(unlocked, options.goal);
  const preferredPool = goalFiltered.length >= 12 ? goalFiltered : unlocked;
  const seed = options.seed ?? 0;

  const slotFallbackCategory: Record<MealSlotId, string[]> = {
    desayuno: ["desayunos", "batidos"],
    almuerzo: ["almuerzos"],
    once: ["once-panaderia", "desayunos", "snacks"],
    cena: ["cenas", "almuerzos"],
    "postre-snack": ["postres-queques", "snacks", "batidos"],
  };

  function poolForSlot(slot: MealSlotId): Recipe[] {
    const exact = preferredPool.filter((r) => r.mealSlots.includes(slot));
    if (exact.length >= 4) return exact;
    const byCat = preferredPool.filter((r) => slotFallbackCategory[slot].includes(r.category));
    if (byCat.length > 0) return byCat;
    const unlockedExact = unlocked.filter((r) => r.mealSlots.includes(slot));
    return unlockedExact.length > 0 ? unlockedExact : unlocked;
  }

  const pools: Record<MealSlotId, Recipe[]> = {
    desayuno: poolForSlot("desayuno"),
    almuerzo: poolForSlot("almuerzo"),
    once: poolForSlot("once"),
    cena: poolForSlot("cena"),
    "postre-snack": poolForSlot("postre-snack"),
  };

  const days = {} as Record<DayKey, DayMeals>;

  for (let dIdx = 0; dIdx < ALL_DAYS.length; dIdx += 1) {
    const dayKey = ALL_DAYS[dIdx]!;
    if (dIdx >= options.daysCount) {
      days[dayKey] = {
        desayuno: null,
        almuerzo: null,
        once: null,
        cena: null,
        "postre-snack": null,
      };
      continue;
    }

    const pick = (slot: MealSlotId, salt: number): string | null => {
      const list = pools[slot];
      if (list.length === 0) return null;
      return list[(dIdx + seed + salt) % list.length]?.id ?? null;
    };

    days[dayKey] = {
      desayuno: pick("desayuno", 0),
      almuerzo: pick("almuerzo", 1),
      once: pick("once", 2),
      cena: pick("cena", 3),
      "postre-snack": pick("postre-snack", 4),
    };
  }

  return {
    daysCount: options.daysCount,
    servings: options.servings,
    days,
  };
}

export function consolidateShoppingList(
  plan: WeeklyMealPlan,
  allRecipes: Recipe[],
  existingCheckedIds: Set<string> = new Set()
): ShoppingItem[] {
  const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
  const aggregated = new Map<
    string,
    { name: string; amount: number | null; unit: string; aisle: AisleId; count: number }
  >();

  const activeDays = ALL_DAYS.slice(0, plan.daysCount);

  for (const dayKey of activeDays) {
    const dayMeals = plan.days[dayKey];
    if (!dayMeals) continue;
    for (const recipeId of Object.values(dayMeals)) {
      if (!recipeId) continue;
      const recipe = recipeMap.get(recipeId);
      if (!recipe) continue;

      for (const ing of recipe.ingredients) {
        const normUnitKey = pluralizeUnit(2, ing.unit).toLowerCase();
        const key = `${ing.canonicalKey}::${normUnitKey}`;
        const scaled = scaleAmount(ing.amount, recipe.baseServings, plan.servings);
        const current = aggregated.get(key);
        if (!current) {
          aggregated.set(key, {
            name: ing.name,
            amount: scaled,
            unit: ing.unit,
            aisle: ing.aisle,
            count: 1,
          });
        } else {
          current.count += 1;
          if (current.amount !== null && scaled !== null) {
            current.amount = Math.round((current.amount + scaled) * 10) / 10;
          }
        }
      }
    }
  }

  return Array.from(aggregated.entries())
    .map(([key, item]) => {
      const amountLabel =
        item.amount !== null
          ? `${Number.isInteger(item.amount) ? item.amount : String(item.amount).replace(".", ",")} ${pluralizeUnit(item.amount, item.unit)}`
          : item.count > 1
            ? `${item.unit} (x${item.count})`
            : item.unit;
      return {
        id: key,
        name: item.name,
        amountLabel,
        aisle: item.aisle,
        checked: existingCheckedIds.has(key),
      };
    })
    .sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));
}

export type TrendDirection = "up" | "down" | "same" | "none";

export function computeMetricTrend(
  currentValue: number | null,
  previousValue: number | null
): { direction: TrendDirection; diff: number | null; label: string } {
  if (currentValue === null || previousValue === null) {
    return { direction: "none", diff: null, label: "Primer registro" };
  }
  const diff = Math.round((currentValue - previousValue) * 10) / 10;
  if (diff > 0) return { direction: "up", diff, label: `Subió +${diff}` };
  if (diff < 0) return { direction: "down", diff, label: `Bajó ${diff}` };
  return { direction: "same", diff: 0, label: "Igual que antes" };
}

export function formatWellnessWhatsappSummary(logs: WellnessLogRow[]): string {
  const recent = logs.slice(0, 14);
  if (recent.length === 0) {
    return "Mi Libreta de Control — Mesa Sana\nSin registros en los últimos días.";
  }

  const momentMap: Record<string, string> = {
    ayunas: "Ayunas",
    antes_comida: "Antes de comer",
    despues_comida: "Después de comer",
    otro: "Otro",
  };
  const statusMap: Record<string, string> = {
    baja: "Baja",
    normal: "Normal",
    alta: "Alta",
  };
  const digestionMap: Record<string, string> = {
    liviano: "Liviano",
    normal: "Normal",
    hinchado: "Hinchado",
  };

  const lines = recent.map((l) => {
    const dt = l.measured_at.replace("T", " ").slice(0, 16);
    const val = l.metric_value !== null ? `${l.metric_value} mg/dL` : "Sin valor";
    const notePart = l.note ? ` · Nota: ${l.note}` : "";
    return `• ${dt} | ${momentMap[l.moment] ?? l.moment}: ${val} (${statusMap[l.status_level] ?? l.status_level}) · Estómago: ${digestionMap[l.digestion] ?? l.digestion}${notePart}`;
  });

  return [
    "📓 *Resumen Mi Libreta de Control — Mesa Sana*",
    `Últimos ${recent.length} registros:`,
    "",
    ...lines,
    "",
    "_Registro personal de seguimiento para llevar a control médico. No reemplaza indicaciones profesionales._",
  ].join("\n");
}

function estimateSingleUnitGrams(name: string): number {
  const n = name.toLowerCase();
  if (/huevo|clara|yema/.test(n)) return 55;
  if (/limón|limon/.test(n)) return 35;
  if (/diente|ajo/.test(n)) return 5;
  if (/palta|plátano|platano|manzana|naranja|pera|papa|zapallo|camote|tomate|cebolla/.test(n)) {
    return 140;
  }
  if (/rebanada|tostada|tortilla|fajita/.test(n)) return 35;
  return 90;
}

function parseCompoundExtrasGrams(name: string): number {
  // Strip parenthesized breakdowns like "(40 g masa + 20 g espolvorear)" to avoid double-counting
  const cleaned = name.replace(/\([^)]*\)/g, "");
  let extra = 0;
  const plusPartIdx = cleaned.indexOf("+");
  if (plusPartIdx === -1) return 0;
  const tail = cleaned.slice(plusPartIdx + 1);

  const gMatches = tail.matchAll(/(\d+(?:[.,]\d+)?)\s*(g|gr|ml)\b/gi);
  for (const m of gMatches) {
    const val = Number(m[1]!.replace(",", "."));
    if (!Number.isNaN(val)) extra += val;
  }
  const cdaMatches = tail.matchAll(/(\d+(?:[.,]\d+)?)\s*cdas?\b/gi);
  for (const m of cdaMatches) {
    const val = Number(m[1]!.replace(",", "."));
    if (!Number.isNaN(val)) extra += val * 15;
  }
  const cdtaMatches = tail.matchAll(/(\d+(?:[.,]\d+)?)\s*cdtas?\b/gi);
  for (const m of cdtaMatches) {
    const val = Number(m[1]!.replace(",", "."));
    if (!Number.isNaN(val)) extra += val * 5;
  }
  const eggMatches = tail.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:huevos?|claras?|yemas?)\b/gi);
  for (const m of eggMatches) {
    const val = Number(m[1]!.replace(",", "."));
    if (!Number.isNaN(val)) extra += val * 55;
  }
  return extra;
}

export function estimateBaseWeightGrams(recipe: Recipe): number {
  if (recipe.yieldWeightGrams && recipe.yieldWeightGrams > 0) {
    return recipe.yieldWeightGrams;
  }

  let total = 0;
  for (const ing of recipe.ingredients) {
    const amt = ing.amount ?? 0;
    const u = ing.unit.toLowerCase().trim();
    if (amt > 0) {
      if (u === "g" || u === "ml") {
        total += amt;
      } else if (u.startsWith("unidad")) {
        total += amt * estimateSingleUnitGrams(ing.name);
      } else if (u.startsWith("cda")) {
        total += amt * 15;
      } else if (u.startsWith("cdta")) {
        total += amt * 5;
      } else if (u === "tallo") {
        total += amt * 45;
      }
    }
    total += parseCompoundExtrasGrams(ing.name);
  }

  return Math.max(120, Math.round(total));
}

export function formatWeightShort(grams: number): string {
  if (grams >= 995) {
    const kg = Math.round((grams / 1000) * 10) / 10;
    return `~${String(kg).replace(".", ",")} kg`;
  }
  const kgHundredths = Math.round(grams / 10) / 100;
  return `~${kgHundredths.toFixed(2).replace(".", ",")} kg`;
}

export function formatWeightDetailed(grams: number): string {
  if (grams >= 995) {
    const kg = Math.round((grams / 1000) * 10) / 10;
    return `~${String(kg).replace(".", ",")} kg`;
  }
  const roundedGrams = Math.round(grams / 10) * 10;
  const kgHundredths = (roundedGrams / 1000).toFixed(2).replace(".", ",");
  return `~${kgHundredths} kg (${roundedGrams} g)`;
}

function resolveBatchLabels(recipe: Recipe): { singular: string; plural: string } {
  if (recipe.yieldBatchSingular && recipe.yieldBatchPlural) {
    return { singular: recipe.yieldBatchSingular, plural: recipe.yieldBatchPlural };
  }
  const t = recipe.title.toLowerCase();
  if (t.includes("queque") && !t.includes("panqueque")) {
    return { singular: "queque", plural: "queques" };
  }
  if (t.includes("kuchen")) return { singular: "kuchen", plural: "kuchens" };
  if (t.includes("pan de molde")) return { singular: "pan de molde", plural: "panes de molde" };
  if (t.includes("pizza")) return { singular: "pizza", plural: "pizzas" };
  if (t.includes("pie de limón") || t.includes("pie ")) return { singular: "pie", plural: "pies" };
  if (t.includes("brazo de reina")) return { singular: "brazo de reina", plural: "brazos de reina" };
  if (t.includes("focaccia")) return { singular: "focaccia", plural: "focaccias" };
  if (t.includes("tartaleta")) return { singular: "tartaleta", plural: "tartaletas" };
  if (t.includes("brownie")) return { singular: "molde", plural: "moldes" };
  if (t.includes("leche asada")) return { singular: "fuente", plural: "fuentes" };
  if (t.includes("galletas") || t.includes("trufas") || t.includes("empanad") || t.includes("hallulla rápida")) {
    return { singular: "tanda", plural: "tandas" };
  }
  return { singular: "receta", plural: "recetas" };
}

export interface RecipeYieldInfo {
  batches: number;
  batchSingular: string;
  batchPlural: string;
  batchText: string;
  weightGrams: number;
  weightShort: string;
  weightDetailed: string;
  portionsText: string;
  isNamedMoldOrBatch: boolean;
}

export function formatRecipeYield(recipe: Recipe, servings: number): RecipeYieldInfo {
  const safeBase = Math.max(1, recipe.baseServings);
  const ratio = servings / safeBase;
  const batches = Math.round(ratio * 10) / 10;
  const { singular, plural } = resolveBatchLabels(recipe);
  const baseGrams = estimateBaseWeightGrams(recipe);
  const weightGrams = Math.round(baseGrams * ratio);
  const isOne = Math.abs(batches - 1) < 0.05;
  const batchNumStr = Number.isInteger(batches) ? String(batches) : String(batches).replace(".", ",");
  const batchText = `${batchNumStr} ${isOne ? singular : plural}`;
  const isNamedMoldOrBatch = singular !== "receta";

  return {
    batches,
    batchSingular: singular,
    batchPlural: plural,
    batchText,
    weightGrams,
    weightShort: formatWeightShort(weightGrams),
    weightDetailed: formatWeightDetailed(weightGrams),
    portionsText: `${servings} ${servings === 1 ? "porción" : "porciones"}`,
    isNamedMoldOrBatch,
  };
}
