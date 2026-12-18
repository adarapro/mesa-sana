import { z } from "zod";

export const planTierSchema = z.enum(["esencial", "completo", "vip"]);
export type PlanTier = z.infer<typeof planTierSchema>;

export const mealCategorySchema = z.enum([
  "desayunos",
  "once-panaderia",
  "almuerzos",
  "cenas",
  "postres-queques",
  "snacks",
  "batidos",
]);
export type MealCategoryId = z.infer<typeof mealCategorySchema>;

export const healthCollectionSchema = z.enum([
  "diabeticos",
  "antiinflamatorio-higado",
  "clasicos-sin-gluten",
]);
export type HealthCollectionId = z.infer<typeof healthCollectionSchema>;

export const mealSlotSchema = z.enum([
  "desayuno",
  "almuerzo",
  "once",
  "cena",
  "postre-snack",
]);
export type MealSlotId = z.infer<typeof mealSlotSchema>;

export const aisleSchema = z.enum([
  "panaderia-harinas",
  "proteinas",
  "verduras-frutas",
  "lacteos-huevos",
  "despensa",
  "otros",
]);
export type AisleId = z.infer<typeof aisleSchema>;

export interface IngredientSubstitute {
  replacement: string;
  whereToFind: string;
}

export interface RecipeIngredient {
  canonicalKey: string;
  name: string;
  amount: number | null;
  unit: string;
  aisle: AisleId;
  isSpecial?: boolean;
  substitute?: IngredientSubstitute;
}

export interface RecipeStep {
  order: number;
  title: string;
  instruction: string;
  timerSeconds?: number;
}

export type IconVariant =
  | "pan"
  | "marraqueta"
  | "desayuno"
  | "almuerzo"
  | "cena"
  | "queque"
  | "postre"
  | "snack"
  | "batido";

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  category: MealCategoryId;
  requiredTier: PlanTier;
  isTrialOpen?: boolean;
  isGiftRecipe?: boolean;
  image?: string;
  iconVariant: IconVariant;
  prepMinutes: number;
  difficulty: "Fácil" | "Media";
  baseServings: number;
  yieldBatchSingular?: string;
  yieldBatchPlural?: string;
  yieldWeightGrams?: number;
  badges: string[];
  healthCollections: HealthCollectionId[];
  mealSlots: MealSlotId[];
  freezerFriendly?: boolean;
  troubleshootingTip: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

export interface PantryIngredient {
  key: string;
  label: string;
  group: string;
  commonInChile: boolean;
}

export interface FlourSubstituteGuide {
  id: string;
  title: string;
  ratio: string;
  planBChile: string;
  antiFailRule: string;
}

export interface VipPdfPack {
  id: string;
  title: string;
  description: string;
  filename: string;
  requiredTier: "vip";
  badge: string;
}

export interface PrintablePacksConfig {
  giftPack: {
    title: string;
    subtitle: string;
    filename: string;
    requiredTier: "gift";
  };
  vipPacks: VipPdfPack[];
}

export const userGoalSchema = z.enum([
  "diabeticos",
  "antiinflamatorio-higado",
  "clasicos-sin-gluten",
  "todo",
]);
export type UserGoal = z.infer<typeof userGoalSchema>;

export const userPreferencesInputSchema = z.object({
  goal: userGoalSchema.default("todo"),
  householdServings: z.number().int().min(1).max(10).default(2),
  pantryKeys: z.array(z.string().min(1).max(60)).max(50).default([]),
  favoriteRecipeIds: z.array(z.string().min(1).max(60)).max(200).default([]),
  onboardingCompleted: z.boolean().default(true),
});
export type UserPreferences = z.infer<typeof userPreferencesInputSchema>;

export const dayKeySchema = z.enum([
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
  "domingo",
]);
export type DayKey = z.infer<typeof dayKeySchema>;

export const dayMealsSchema = z.object({
  desayuno: z.string().nullable().default(null),
  almuerzo: z.string().nullable().default(null),
  once: z.string().nullable().default(null),
  cena: z.string().nullable().default(null),
  "postre-snack": z.string().nullable().default(null),
});
export type DayMeals = z.infer<typeof dayMealsSchema>;

export const weeklyMealPlanSchema = z.object({
  daysCount: z.union([z.literal(5), z.literal(7)]).default(5),
  servings: z.number().int().min(1).max(10).default(2),
  days: z.record(dayKeySchema, dayMealsSchema),
});
export type WeeklyMealPlan = z.infer<typeof weeklyMealPlanSchema>;

export const shoppingItemSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(160),
  amountLabel: z.string().max(80),
  aisle: aisleSchema.default("otros"),
  checked: z.boolean().default(false),
});
export type ShoppingItem = z.infer<typeof shoppingItemSchema>;

export const shoppingListSchema = z.object({
  items: z.array(shoppingItemSchema).max(300),
});

export const wellnessMomentSchema = z.enum([
  "ayunas",
  "antes_comida",
  "despues_comida",
  "otro",
]);
export type WellnessMoment = z.infer<typeof wellnessMomentSchema>;

export const wellnessStatusSchema = z.enum(["baja", "normal", "alta"]);
export type WellnessStatus = z.infer<typeof wellnessStatusSchema>;

export const digestionSchema = z.enum(["liviano", "normal", "hinchado"]);
export type DigestionStatus = z.infer<typeof digestionSchema>;

export const wellnessLogCreateSchema = z.object({
  measuredAt: z.string().min(8).max(40),
  metricType: z.enum(["glucosa", "peso", "bienestar"]).default("glucosa"),
  metricValue: z.number().min(10).max(999).nullable(),
  moment: wellnessMomentSchema.default("ayunas"),
  statusLevel: wellnessStatusSchema.default("normal"),
  digestion: digestionSchema.default("liviano"),
  note: z.string().max(260).optional().default(""),
});

export interface WellnessLogRow {
  id: number;
  access_code_id: number;
  measured_at: string;
  metric_type: "glucosa" | "peso" | "bienestar";
  metric_value: number | null;
  moment: WellnessMoment;
  status_level: WellnessStatus;
  digestion: DigestionStatus;
  note: string | null;
  created_at: string;
}

export const loginBodySchema = z.object({
  code: z.string().trim().min(3).max(32),
  phoneLast4: z.string().trim().max(12).optional().default(""),
});

export const crmProvisionSchema = z.object({
  phone: z.string().trim().min(6).max(32),
  label: z.string().trim().max(120).optional(),
  tier: z.string().trim().optional().default("completo"),
  transactionId: z.string().trim().max(120).optional(),
  maxDevices: z.number().int().min(1).max(20).optional(),
});

export function normalizeIncomingTier(raw: string | null | undefined): PlanTier {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "vip" || v === "familiar" || v === "plan3" || v === "pack2" || v.includes("full")) {
    return "vip";
  }
  // Pack1 Premium unifica los antiguos Inicial/Esencial y Completo en un solo acceso base de 75 recetas
  return "completo";
}
