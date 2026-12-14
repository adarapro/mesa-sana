"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Heart,
  Minus,
  Pause,
  Play,
  Plus,
  Printer,
  Scale,
  ShoppingCart,
  SkipBack,
  SkipForward,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { Recipe, ShoppingItem } from "@/lib/schemas";
import { formatRecipeYield, formatScaledAmount } from "@/lib/recipe-math";
import { RecipeVisual } from "@/components/shared/RecipeVisual";

interface RecipeDetailSheetProps {
  recipe: Recipe;
  defaultServings: number;
  isFavorite: boolean;
  onToggleFavorite: (recipeId: string) => void;
  onAddIngredientsToShopping: (items: ShoppingItem[]) => Promise<boolean | void> | void;
  onGoToShoppingList?: () => void;
  onClose: () => void;
}

export function RecipeDetailSheet({
  recipe,
  defaultServings,
  isFavorite,
  onToggleFavorite,
  onAddIngredientsToShopping,
  onGoToShoppingList,
  onClose,
}: RecipeDetailSheetProps) {
  const initialServings =
    recipe.category === "once-panaderia" ||
    recipe.category === "postres-queques" ||
    recipe.baseServings >= 4
      ? recipe.baseServings
      : defaultServings || recipe.baseServings;
  const maxServings = Math.max(24, recipe.baseServings * 4);
  const [servings, setServings] = useState<number>(initialServings);
  const [activeSubTab, setActiveSubTab] = useState<"ingredientes" | "pasos" | "planb">(
    "ingredientes"
  );
  const [checkedIngs, setCheckedIngs] = useState<Record<string, boolean>>({});
  const [cookMode, setCookMode] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [totalTimerSeconds, setTotalTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  const yieldInfo = formatRecipeYield(recipe, servings);
  const batchPresets = [1, 2, 3].map((mult) => {
    const target = recipe.baseServings * mult;
    const info = formatRecipeYield(recipe, target);
    return {
      mult,
      target,
      label: `${mult} ${mult === 1 ? info.batchSingular : info.batchPlural} (${info.weightShort})`,
    };
  });
  const currentStep = recipe.steps[activeStepIdx];
  const substitutes = recipe.ingredients.filter((i) => Boolean(i.substitute));

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  function openCookAtStep(idx: number) {
    const secs = recipe.steps[idx]?.timerSeconds ?? 300;
    setActiveStepIdx(idx);
    setTimerSeconds(secs);
    setTotalTimerSeconds(secs);
    setTimerRunning(false);
    setCookMode(true);
  }

  function formatTimer(sec: number) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  async function handleSendToShopping() {
    const items: ShoppingItem[] = recipe.ingredients.map((ing) => ({
      id: `${ing.canonicalKey}::${ing.unit.toLowerCase()}`,
      name: ing.name,
      amountLabel: formatScaledAmount(ing.amount, ing.unit, recipe.baseServings, servings),
      aisle: ing.aisle,
      checked: false,
    }));
    const saved = await onAddIngredientsToShopping(items);
    if (saved === false) return;
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 7000);
  }

  /* ============================================================================
     STUDIO WHITE COOKING MODE (Option A: Charcoal + Terracotta + Emerald)
     ============================================================================ */
  if (cookMode && currentStep) {
    const ringRadius = 64;
    const circumference = 2 * Math.PI * ringRadius;
    const progressRatio =
      totalTimerSeconds > 0 ? Math.max(0, Math.min(1, timerSeconds / totalTimerSeconds)) : 1;
    const dashOffset = circumference * (1 - progressRatio);

    return (
      <div className="no-print fixed inset-0 z-50 flex flex-col bg-white text-[#18181b]">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between px-5 pt-4 pb-2">
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setCookMode(false);
            }}
            aria-label="Cerrar Modo Cocina"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4f4f5] text-[#18181b] hover:bg-[#e4e4e7]"
          >
            <X className="h-5 w-5" />
          </button>
          <span className="rounded-full bg-[#fef3c7] px-3.5 py-1 text-xs font-extrabold text-[#9a3412]">
            Paso {activeStepIdx + 1} de {recipe.steps.length}
          </span>
          <span className="w-10" />
        </div>

        <div className="mx-auto flex w-full max-w-lg gap-1.5 px-5 py-2">
          {recipe.steps.map((s, idx) => (
            <div
              key={s.order}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                idx <= activeStepIdx ? "bg-[#ea580c]" : "bg-[#e4e4e7]"
              }`}
            />
          ))}
        </div>

        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="h-44 w-full overflow-hidden rounded-[24px] shadow-lg">
            <RecipeVisual
              title={recipe.title}
              image={recipe.image}
              iconVariant={recipe.iconVariant}
              priority
              className="h-full w-full"
            />
          </div>

          <h2 className="mt-5 text-xl font-extrabold text-[#18181b]">{currentStep.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#3f3f46] sm:text-base">
            {currentStep.instruction}
          </p>

          <div className="relative mt-6 flex items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" viewBox="0 0 152 152">
              <circle cx="76" cy="76" r={ringRadius} stroke="#f4f4f5" strokeWidth="10" fill="#ffffff" />
              <circle
                cx="76"
                cy="76"
                r={ringRadius}
                stroke="#ea580c"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="font-mono text-3xl font-extrabold tracking-tight text-[#18181b]">
                {formatTimer(timerSeconds)}
              </span>
              <span className="mt-0.5 text-[10px] font-extrabold tracking-wider text-[#71717a] uppercase">
                {timerRunning ? "En curso" : "Listo"}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-6">
            <button
              type="button"
              disabled={activeStepIdx === 0}
              onClick={() => openCookAtStep(Math.max(0, activeStepIdx - 1))}
              aria-label="Paso anterior"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f4f5] text-[#18181b] shadow-xs disabled:opacity-35"
            >
              <SkipBack className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              aria-label={timerRunning ? "Pausar reloj" : "Iniciar reloj"}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ea580c] text-white shadow-xl shadow-[#ea580c]/30 transition hover:bg-[#c2410c]"
            >
              {timerRunning ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (activeStepIdx < recipe.steps.length - 1) {
                  openCookAtStep(activeStepIdx + 1);
                } else {
                  setTimerRunning(false);
                  setCookMode(false);
                }
              }}
              aria-label="Siguiente paso"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4f4f5] text-[#18181b] shadow-xs"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================================
     FULL-BLEED DETAIL + COMPACT SINGLE-PAGE PRINT SHEET
     ============================================================================ */
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={recipe.title}
      className="fixed inset-0 z-40 overflow-y-auto bg-[#f4f4f5] print:static print:inset-auto print:overflow-visible print:bg-white"
    >
      <article className="print-sheet mx-auto min-h-screen max-w-2xl bg-white pb-28 shadow-xl print:min-h-0 print:pb-0 print:shadow-none">
        {/* Top Full-Bleed Photo (Compact in Print so full recipe fits on 1 A4 page!) */}
        <div className="relative h-64 w-full sm:h-80 print:h-40 print:overflow-hidden print:rounded-2xl">
          <RecipeVisual
            title={recipe.title}
            image={recipe.image}
            iconVariant={recipe.iconVariant}
            priority
            className="h-full w-full"
          />
          <div className="no-print absolute inset-x-0 top-0 flex items-center justify-between p-4">
            <button
              type="button"
              onClick={onClose}
              aria-label="Volver"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#18181b] shadow-lg"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Imprimir o guardar PDF"
                className="flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#18181b] shadow-lg"
              >
                <Printer className="h-4 w-4 text-[#ea580c]" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(recipe.id)}
                aria-label="Guardar favorito"
                className={`flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg ${
                  isFavorite ? "text-[#ea580c]" : "text-[#18181b]"
                }`}
              >
                <Heart className={`h-5 w-5 ${isFavorite ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Sheet Body */}
        <div className="relative -mt-6 rounded-t-[28px] bg-white px-5 pt-6 sm:px-7 print:mt-3 print:rounded-none print:px-0 print:pt-0">
          {/* Print Brand Bar (only visible on 1-page PDF print) */}
          <div className="hidden print:mb-1.5 print:flex print:items-center print:justify-between print:border-b print:border-[#e4e4e7] print:pb-1 print:text-[10px] print:font-extrabold print:text-[#15803d]">
            <span>MESA SANA · RECETA IMPRIMIBLE</span>
            <span>
              {yieldInfo.batchText.toUpperCase()} · {yieldInfo.weightShort.toUpperCase()} ·{" "}
              {servings} {servings === 1 ? "PORCIÓN" : "PORCIONES"}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {recipe.healthCollections.includes("diabeticos") && (
              <span className="rounded-full bg-[#f4f4f5] px-3 py-1 text-[11px] font-extrabold text-[#18181b]">
                Apto Diabéticos
              </span>
            )}
            {recipe.healthCollections.includes("antiinflamatorio-higado") && (
              <span className="rounded-full bg-[#dcfce7] px-3 py-1 text-[11px] font-extrabold text-[#15803d]">
                Hígado Graso · Antiinflamatorio
              </span>
            )}
            {recipe.healthCollections.includes("clasicos-sin-gluten") && (
              <span className="rounded-full bg-[#fef3c7] px-3 py-1 text-[11px] font-extrabold text-[#9a3412]">
                Clásico Chile
              </span>
            )}
          </div>

          <h1 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-[#18181b] sm:text-[26px] print:mt-1.5 print:text-xl">
            {recipe.title}
          </h1>

          {/* Stats + servings */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#f4f4f5] pb-3.5 text-xs font-bold text-[#3f3f46] print:mt-1.5 print:pb-2">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#15803d]" />
                {recipe.prepMinutes} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-[#ea580c]" />
                {recipe.difficulty}
              </span>
            </div>

            <div className="no-print flex items-center gap-2 rounded-full bg-[#f4f4f5] px-2.5 py-1">
              <Users className="h-3.5 w-3.5 text-[#18181b]" />
              <button
                type="button"
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#18181b] shadow-xs"
                aria-label="Menos porciones"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-4 text-center text-xs font-extrabold text-[#18181b]">
                {servings}
              </span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.min(maxServings, s + 1))}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#18181b] text-white"
                aria-label="Más porciones"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Yield & Kilo Summary + Quick Batch Multiplier (Screen & Compact Print) */}
          <div className="mt-3 rounded-2xl border border-[#e4e4e7] bg-[#fafafa] px-3.5 py-2.5 print:mt-1.5 print:rounded-lg print:px-2.5 print:py-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs print:text-[10.5px]">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#18181b]">
                <Scale className="h-3.5 w-3.5 text-[#15803d] print:h-3 print:w-3" />
                Rinde aprox.: {yieldInfo.batchText} ·{" "}
                <span className="text-[#15803d]">{yieldInfo.weightDetailed}</span>
              </span>
              <span className="text-[11px] font-bold text-[#71717a] print:text-[10px]">
                {yieldInfo.portionsText}
              </span>
            </div>

            <div className="no-print mt-2 flex flex-wrap gap-1.5">
              {batchPresets.map((preset) => {
                const active = servings === preset.target;
                return (
                  <button
                    key={preset.mult}
                    type="button"
                    onClick={() => setServings(preset.target)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                      active
                        ? "bg-[#15803d] text-white shadow-2xs"
                        : "border border-[#e4e4e7] bg-white text-[#18181b] hover:border-[#15803d]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Crisp Charcoal Tabs */}
          <div className="no-print mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-[#f4f4f5] p-1">
            {[
              { id: "ingredientes", label: "Ingredientes" },
              { id: "pasos", label: `Pasos (${recipe.steps.length})` },
              {
                id: "planb",
                label: substitutes.length > 0 ? `Plan B (${substitutes.length})` : "Secretito",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as typeof activeSubTab)}
                className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                  activeSubTab === tab.id
                    ? "bg-[#18181b] text-white shadow-sm"
                    : "text-[#52525b] hover:text-[#18181b]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Interactive Tabs on Screen · Compact 2-Column 1-Page Grid on Print */}
          <div className="print:mt-3 print:grid print:grid-cols-12 print:gap-5">
            {/* Tab 1: Ingredientes */}
            <section
              className={`mt-5 print:col-span-5 print:mt-0 ${
                activeSubTab !== "ingredientes" ? "hidden print:block" : ""
              }`}
            >
              <h2 className="hidden print:mb-1.5 print:block print:border-b-2 print:border-[#18181b] print:pb-0.5 print:text-xs print:font-extrabold print:uppercase">
                Ingredientes
              </h2>
              <ul className="divide-y divide-[#f4f4f5] print:space-y-1 print:divide-none">
                {recipe.ingredients.map((ing, idx) => {
                  const key = `${ing.canonicalKey}-${idx}`;
                  const done = Boolean(checkedIngs[key]);
                  return (
                    <li key={key} className="py-3 print:py-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIngs((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="flex w-full items-center gap-3 text-left print:gap-1.5"
                      >
                        <span
                          className={`no-print flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            done
                              ? "border-[#15803d] bg-[#15803d] text-white"
                              : "border-[#d4d4d8] bg-white text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span
                          className={`flex-1 text-sm print:text-[11px] print:leading-snug ${
                            done ? "text-[#a1a1aa] line-through" : "text-[#27272a]"
                          }`}
                        >
                          <strong className="font-extrabold text-[#18181b]">
                            {formatScaledAmount(
                              ing.amount,
                              ing.unit,
                              recipe.baseServings,
                              servings
                            )}
                          </strong>{" "}
                          {ing.name}
                        </span>
                        {ing.substitute && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveSubTab("planb");
                            }}
                            className="no-print shrink-0 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9a3412]"
                          >
                            Plan B
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Tab 2: Pasos */}
            <section
              className={`mt-5 print:col-span-7 print:mt-0 ${
                activeSubTab !== "pasos" ? "hidden print:block" : ""
              }`}
            >
              <h2 className="hidden print:mb-1.5 print:block print:border-b-2 print:border-[#18181b] print:pb-0.5 print:text-xs print:font-extrabold print:uppercase">
                Preparación
              </h2>
              {servings !== recipe.baseServings && (
                <div className="no-print mb-3 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11px] font-bold text-[#92400e]">
                  Escalado a <strong>{yieldInfo.batchText}</strong> ({yieldInfo.weightShort}): usa las
                  cantidades ya multiplicadas de la pestaña Ingredientes.
                </div>
              )}
              <div className="space-y-3 print:space-y-2">
                {recipe.steps.map((st, idx) => (
                  <div
                    key={st.order}
                    className="flex items-start gap-3.5 rounded-2xl border border-[#e4e4e7] bg-[#fafafa] p-4 print:gap-2 print:rounded-xl print:border-none print:bg-transparent print:p-0"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#18181b] text-xs font-extrabold text-white print:h-5 print:w-5 print:text-[10px]">
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <div className="text-sm font-extrabold text-[#18181b] print:text-[11px]">
                        {st.title}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#3f3f46] print:mt-0 print:text-[11px] print:leading-snug">
                        {st.instruction}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Tab 3: Plan B Chile & Secretito */}
          <section
            className={`mt-5 space-y-3 print:mt-3 print:space-y-1.5 ${
              activeSubTab !== "planb" ? "hidden print:block" : ""
            }`}
          >
            {substitutes.length > 0 && (
              <div className="rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 print:p-2.5">
                <div className="text-xs font-extrabold tracking-wide text-[#9a3412] uppercase print:text-[10px]">
                  Plan B en Chile (Sustitutos)
                </div>
                <div className="mt-1 space-y-1">
                  {substitutes.map((s, idx) => (
                    <p key={`${s.canonicalKey}-${idx}`} className="text-xs text-[#78350f] print:text-[10.5px]">
                      <strong className="text-[#18181b]">{s.name}:</strong> {s.substitute?.replacement}{" "}
                      <span className="opacity-80">({s.substitute?.whereToFind})</span>
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] p-4 print:p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#15803d] uppercase print:text-[10px]">
                <Sparkles className="h-4 w-4 print:h-3 print:w-3" />
                Secretito anti-fallo
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[#14532d] print:text-[10.5px] print:leading-snug">
                {recipe.troubleshootingTip}
              </p>
            </div>
          </section>
        </div>
      </article>

      {/* Confirmation Banner when added to Shopping List */}
      {addedToast && (
        <div className="no-print fixed inset-x-4 bottom-[78px] z-50 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl bg-[#113726] px-4 py-3 text-white shadow-xl">
          <div className="min-w-0 text-xs font-bold">
            ✓ {recipe.ingredients.length} ingredientes guardados en tu{" "}
            <strong className="text-[#fde68a]">Lista del Súper</strong>
          </div>
          {onGoToShoppingList && (
            <button
              type="button"
              onClick={onGoToShoppingList}
              className="shrink-0 rounded-full bg-[#b7e567] px-3.5 py-1.5 text-xs font-extrabold text-[#113726] transition hover:brightness-95"
            >
              Ver Lista →
            </button>
          )}
        </div>
      )}

      {/* Bottom Sticky Action Bar — Option A: Soft Honey `Al Súper` + Terracotta `Cocinar ahora` */}
      <div className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-[#e4e4e7] bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <button
            type="button"
            onClick={addedToast && onGoToShoppingList ? onGoToShoppingList : handleSendToShopping}
            className={`flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border px-5 text-xs font-extrabold transition ${
              addedToast
                ? "border-[#15803d] bg-[#dcfce7] text-[#15803d]"
                : "border-[#fcd34d] bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            {addedToast ? "¡Sumado! Ver Lista →" : "Al Súper"}
          </button>
          <button
            type="button"
            onClick={() => openCookAtStep(0)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#ea580c] text-sm font-extrabold text-white shadow-lg shadow-[#ea580c]/25 transition hover:bg-[#c2410c]"
          >
            <Play className="h-4 w-4 fill-current" />
            Cocinar ahora
          </button>
        </div>
      </div>
    </div>
  );
}
