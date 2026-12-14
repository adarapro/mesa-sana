"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronRight,
  Lock,
  MessageCircle,
  Printer,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  DayKey,
  MealSlotId,
  PlanTier,
  Recipe,
  ShoppingItem,
  UserGoal,
  WeeklyMealPlan,
} from "@/lib/schemas";
import {
  AISLE_LABELS,
  ALL_DAYS,
  consolidateShoppingList,
  DAY_LABELS,
  generateWeeklyMealPlan,
  isRecipeUnlocked,
  SLOT_LABELS,
} from "@/lib/recipe-math";
import { RecipeVisual } from "@/components/shared/RecipeVisual";

interface MenuSuperViewProps {
  recipes: Recipe[];
  viewerKind: "paid" | "trial";
  tier?: PlanTier;
  activeGoal: UserGoal;
  defaultServings: number;
  mealPlan: WeeklyMealPlan | null;
  shoppingItems: ShoppingItem[];
  onSaveMealPlan: (plan: WeeklyMealPlan) => Promise<boolean | void>;
  onSaveShoppingList: (items: ShoppingItem[]) => Promise<boolean | void>;
  onOpenRecipe: (recipe: Recipe) => void;
  upgradeWhatsappUrl: string;
}

const SLOTS: MealSlotId[] = ["desayuno", "almuerzo", "once", "cena", "postre-snack"];

export function MenuSuperView({
  recipes,
  viewerKind,
  tier,
  activeGoal,
  defaultServings,
  mealPlan,
  shoppingItems,
  onSaveMealPlan,
  onSaveShoppingList,
  onOpenRecipe,
  upgradeWhatsappUrl,
}: MenuSuperViewProps) {
  const hasWeeklyAccess = viewerKind === "paid" && (tier === "completo" || tier === "vip");
  const [subTab, setSubTab] = useState<"menu" | "super">(hasWeeklyAccess ? "menu" : "super");
  const [selectedDay, setSelectedDay] = useState<DayKey>("lunes");
  const [editingSlot, setEditingSlot] = useState<MealSlotId | null>(null);
  const [seed, setSeed] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const unlockedRecipes = useMemo(
    () => recipes.filter((r) => isRecipeUnlocked(r, viewerKind, tier)),
    [recipes, viewerKind, tier]
  );

  const currentPlan: WeeklyMealPlan = useMemo(() => {
    if (mealPlan) return mealPlan;
    return generateWeeklyMealPlan(recipes, {
      tier: tier ?? "completo",
      goal: activeGoal,
      daysCount: 5,
      servings: defaultServings || 2,
      seed: 0,
    });
  }, [mealPlan, recipes, tier, activeGoal, defaultServings]);

  const activeDays = ALL_DAYS.slice(0, currentPlan.daysCount);

  async function handleAutoGenerate(daysCount: 5 | 7) {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    const nextPlan = generateWeeklyMealPlan(recipes, {
      tier: tier ?? "completo",
      goal: activeGoal,
      daysCount,
      servings: currentPlan.servings || defaultServings || 2,
      seed: nextSeed,
    });
    await onSaveMealPlan(nextPlan);
    setSyncMessage("Menú armado respetando tu enfoque actual.");
    setTimeout(() => setSyncMessage(null), 2400);
  }

  async function handleChangeSlotRecipe(slot: MealSlotId, recipeId: string) {
    const nextPlan: WeeklyMealPlan = {
      ...currentPlan,
      days: {
        ...currentPlan.days,
        [selectedDay]: {
          ...currentPlan.days[selectedDay],
          [slot]: recipeId,
        },
      },
    };
    await onSaveMealPlan(nextPlan);
    setEditingSlot(null);
  }

  async function handlePushToShopping() {
    const checkedSet = new Set(shoppingItems.filter((i) => i.checked).map((i) => i.id));
    const consolidated = consolidateShoppingList(currentPlan, recipes, checkedSet);
    await onSaveShoppingList(consolidated);
    setSyncMessage(`Lista actualizada con ${consolidated.length} ingredientes.`);
    setSubTab("super");
    setTimeout(() => setSyncMessage(null), 2400);
  }

  async function toggleShoppingItem(id: string) {
    const next = shoppingItems.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i));
    await onSaveShoppingList(next);
  }

  const groupedShopping = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    for (const item of shoppingItems) {
      const list = map.get(item.aisle) ?? [];
      list.push(item);
      map.set(item.aisle, list);
    }
    return Array.from(map.entries());
  }, [shoppingItems]);

  return (
    <div className="space-y-4">
      <div className="no-print card-soft grid grid-cols-2 gap-1 rounded-full p-1">
        <button
          type="button"
          onClick={() => setSubTab("menu")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold transition ${
            subTab === "menu" ? "bg-[#18181b] text-white shadow-xs" : "text-[#52525b]"
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          Menú Semanal
        </button>
        <button
          type="button"
          onClick={() => setSubTab("super")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold transition ${
            subTab === "super" ? "bg-[#18181b] text-white shadow-xs" : "text-[#52525b]"
          }`}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          Lista Súper ({shoppingItems.filter((i) => !i.checked).length})
        </button>
      </div>

      {syncMessage && (
        <div className="rounded-2xl bg-[#fef3c7] px-4 py-2.5 text-xs font-extrabold text-[#92400e]">
          {syncMessage}
        </div>
      )}

      {subTab === "menu" ? (
        !hasWeeklyAccess ? (
          <div className="card-elevated rounded-[28px] p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-[#18181b]">
              Menú Semanal de 5 Comidas
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#52525b]">
              Organiza Desayuno, Almuerzo, Once, Cena y Postre para Diabéticos o Hígado Graso y pasa
              todo a la Lista del Súper en 1 toque. Disponible desde el{" "}
              <strong>Plan Completo ($7.700 CLP)</strong>.
            </p>
            <a
              href={upgradeWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#ea580c] px-6 py-3 text-xs font-extrabold text-white shadow-md shadow-[#ea580c]/25 transition hover:bg-[#c2410c]"
            >
              <MessageCircle className="h-4 w-4" />
              Activar Plan Completo ($7.700)
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="no-print card-soft rounded-[24px] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider text-[#ea580c] uppercase">
                    Planificador activo
                  </span>
                  <h2 className="text-base font-extrabold text-[#18181b]">
                    Tu semana ({currentPlan.daysCount} días)
                  </h2>
                </div>
                <div className="flex rounded-full bg-[#f4f4f5] p-1">
                  <button
                    type="button"
                    onClick={() => handleAutoGenerate(5)}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      currentPlan.daysCount === 5 ? "bg-[#18181b] text-white" : "text-[#52525b]"
                    }`}
                  >
                    5 días
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerate(7)}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      currentPlan.daysCount === 7 ? "bg-[#18181b] text-white" : "text-[#52525b]"
                    }`}
                  >
                    7 días
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAutoGenerate(currentPlan.daysCount)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#ea580c] py-2.5 text-xs font-extrabold text-white shadow-sm shadow-[#ea580c]/20 transition hover:bg-[#c2410c]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Armar automático
                </button>
                <button
                  type="button"
                  onClick={handlePushToShopping}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#fcd34d] bg-[#fef3c7] py-2.5 text-xs font-extrabold text-[#92400e] shadow-2xs transition hover:bg-[#fde68a]"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Pasar al Súper
                </button>
              </div>
            </div>

            {/* Unclipped Wrapped Day Pills */}
            <div className="no-print flex flex-wrap gap-1.5">
              {activeDays.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    setSelectedDay(day);
                    setEditingSlot(null);
                  }}
                  className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                    selectedDay === day
                      ? "bg-[#18181b] text-[#fef3c7] shadow-sm"
                      : "bg-white text-[#52525b] shadow-2xs"
                  }`}
                >
                  {DAY_LABELS[day]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {SLOTS.map((slot) => {
                const recipeId = currentPlan.days[selectedDay]?.[slot];
                const recipe = recipeId ? recipeMap.get(recipeId) : undefined;
                return (
                  <div key={slot} className="card-soft rounded-[22px] p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[#f3f4f6]">
                        {recipe ? (
                          <RecipeVisual
                            title={recipe.title}
                            image={recipe.image}
                            iconVariant={recipe.iconVariant}
                            compact
                            className="h-full w-full"
                          />
                        ) : (
                          <div className="h-full w-full bg-[#f3f4f6]" />
                        )}
                      </div>

                      <div
                        onClick={() => recipe && onOpenRecipe(recipe)}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <span className="text-[10px] font-extrabold tracking-wider text-[#ea580c] uppercase">
                          {SLOT_LABELS[slot]}
                        </span>
                        <div className="truncate text-sm font-extrabold text-[#18181b]">
                          {recipe ? recipe.title : "Sin plato"}
                        </div>
                        {recipe && (
                          <div className="text-[11px] font-semibold text-[#71717a]">
                            {recipe.prepMinutes} min · {recipe.difficulty}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditingSlot(editingSlot === slot ? null : slot)}
                        aria-label="Cambiar plato"
                        className="no-print flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f4f4f5] text-[#18181b]"
                      >
                        {editingSlot === slot ? (
                          <X className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {editingSlot === slot && (
                      <div className="mt-3 max-h-44 space-y-1 overflow-y-auto rounded-2xl bg-[#f9fafb] p-2">
                        {unlockedRecipes
                          .filter((r) => r.mealSlots.includes(slot))
                          .slice(0, 24)
                          .map((option) => (
                            <button
                              key={option.id}
                              type="button"
                              onClick={() => handleChangeSlotRecipe(slot, option.id)}
                              className="block w-full rounded-xl px-3 py-2 text-left text-xs font-bold text-[#18181b] hover:bg-[#fef3c7]"
                            >
                              {option.title}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print card-soft flex w-full items-center justify-center gap-1.5 rounded-full py-3 text-xs font-extrabold text-[#18181b]"
            >
              <Printer className="h-4 w-4 text-[#ea580c]" />
              Imprimir Menú Semanal
            </button>
          </div>
        )
      ) : (
        <div className="space-y-4">
          {shoppingItems.length === 0 ? (
            <div className="card-soft rounded-[26px] p-8 text-center">
              <ShoppingCart className="mx-auto h-7 w-7 text-[#ea580c]" />
              <p className="mt-2 text-sm font-extrabold text-[#18181b]">
                Tu Lista del Súper está vacía
              </p>
              <p className="mt-1 text-xs text-[#6b7280]">
                Abre cualquier receta y toca «Al Súper» o pasa tu Menú Semanal completo.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-extrabold text-[#18181b]">
                  {shoppingItems.filter((i) => i.checked).length} de {shoppingItems.length} comprados
                </span>
                <button
                  type="button"
                  onClick={() => onSaveShoppingList([])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#ea580c]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Vaciar
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {groupedShopping.map(([aisle, items]) => (
                  <div key={aisle} className="card-soft rounded-[24px] p-4">
                    <h3 className="text-[11px] font-extrabold tracking-wider text-[#9a3412] uppercase">
                      {AISLE_LABELS[aisle as keyof typeof AISLE_LABELS] ?? aisle}
                    </h3>
                    <ul className="mt-2 divide-y divide-[#f3f4f6]">
                      {items.map((item) => (
                        <li key={item.id} className="py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleShoppingItem(item.id)}
                            className="flex w-full items-center gap-3 text-left"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition ${
                                item.checked
                                  ? "bg-[#15803d] text-white"
                                  : "border border-[#d1d5db] bg-white text-transparent"
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                            <span
                              className={`flex-1 text-sm ${
                                item.checked
                                  ? "text-[#9ca3af] line-through"
                                  : "font-semibold text-[#18181b]"
                              }`}
                            >
                              {item.name}
                            </span>
                            <span className="shrink-0 text-xs font-extrabold text-[#18181b]">
                              {item.amountLabel}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
