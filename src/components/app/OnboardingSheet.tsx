"use client";

import { useState } from "react";
import { ArrowRight, Check, HeartPulse, Leaf, Sparkles, UtensilsCrossed } from "lucide-react";
import { resolveAssetUrl } from "@/lib/assets";
import type { PantryIngredient, UserGoal, UserPreferences } from "@/lib/schemas";

interface OnboardingSheetProps {
  initialPrefs: UserPreferences;
  pantryOptions: PantryIngredient[];
  onComplete: (nextPrefs: UserPreferences) => Promise<void>;
  onSkip?: () => void;
}

const GOALS: Array<{
  id: UserGoal;
  title: string;
  desc: string;
  icon: typeof HeartPulse;
}> = [
  {
    id: "diabeticos",
    title: "Control de azúcar / Diabéticos",
    desc: "77 recetas · 0 % azúcar y carga glucémica controlada",
    icon: HeartPulse,
  },
  {
    id: "antiinflamatorio-higado",
    title: "Antiinflamatorio & Hígado Graso",
    desc: "91 recetas · Platos livianos y digestivos",
    icon: Leaf,
  },
  {
    id: "clasicos-sin-gluten",
    title: "Panadería & Clásicos Sin Gluten",
    desc: "35 recetas · Marraqueta, hallullas y queques",
    icon: UtensilsCrossed,
  },
  {
    id: "todo",
    title: "Ver todo variado (105 recetas)",
    desc: "Explorar el recetario completo sin filtro inicial",
    icon: Sparkles,
  },
];

export function OnboardingSheet({
  initialPrefs,
  pantryOptions,
  onComplete,
  onSkip,
}: OnboardingSheetProps) {
  const [goal, setGoal] = useState<UserGoal>(initialPrefs.goal);
  const [servings, setServings] = useState<number>(initialPrefs.householdServings || 2);
  const [pantryKeys, setPantryKeys] = useState<string[]>(initialPrefs.pantryKeys);
  const [saving, setSaving] = useState(false);

  const featuredPantry = pantryOptions.slice(0, 12);

  function togglePantry(key: string) {
    setPantryKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onComplete({
        ...initialPrefs,
        goal,
        householdServings: servings,
        pantryKeys,
        onboardingCompleted: true,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <div className="card-elevated rounded-[28px] p-6">
        {/* Clean circular dish hero matching Pinterest screen 1 & 2 */}
        <div className="flex flex-col items-center text-center">
          <div className="relative h-28 w-28 rounded-full bg-[#fef3c7] p-1.5 shadow-md">
            <img
              src={resolveAssetUrl("/images/niche/hero-mesa-sana.webp")}
              alt="Mesa Sana"
              className="h-full w-full rounded-full object-cover"
            />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#18181b]">
            Tu cocina saludable{" "}
            <span className="font-serif-editorial font-semibold italic text-[#ea580c]">
              a tu medida
            </span>
          </h1>
          <p className="mt-1 text-xs text-[#6b7280]">
            Elige cómo abrir tu recetario hoy. Puedes cambiarlo en 1 toque cuando quieras.
          </p>
        </div>

        {/* Q1 */}
        <div className="mt-6">
          <h2 className="text-xs font-extrabold tracking-wider text-[#15803d] uppercase">
            1. Tu enfoque principal
          </h2>
          <div className="mt-2.5 space-y-2">
            {GOALS.map((g) => {
              const active = goal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                    active
                      ? "bg-[#fef3c7] ring-2 ring-[#ea580c]"
                      : "bg-[#f8f9fa] hover:bg-[#f4f4f5]"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      active ? "bg-[#ea580c] text-white" : "bg-white text-[#18181b] shadow-2xs"
                    }`}
                  >
                    <g.icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-extrabold text-[#18181b]">{g.title}</div>
                    <div className="text-[11px] text-[#52525b]">{g.desc}</div>
                  </div>
                  {active && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ea580c] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Q2 */}
        <div className="mt-5">
          <h2 className="text-xs font-extrabold tracking-wider text-[#15803d] uppercase">
            2. Porciones en casa
          </h2>
          <div className="mt-2 flex gap-2">
            {[1, 2, 3, 4, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setServings(n)}
                className={`flex-1 rounded-full py-2.5 text-sm font-extrabold transition ${
                  servings === n
                    ? "bg-[#18181b] text-white shadow-sm"
                    : "bg-[#f4f4f5] text-[#3f3f46]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Q3 */}
        <div className="mt-5">
          <h2 className="text-xs font-extrabold tracking-wider text-[#15803d] uppercase">
            3. Qué sueles tener en casa{" "}
            <span className="font-normal normal-case text-[#6b7280]">(opcional)</span>
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {featuredPantry.map((item) => {
              const selected = pantryKeys.includes(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => togglePantry(item.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    selected
                      ? "bg-[#18181b] text-[#fef3c7] shadow-2xs"
                      : "bg-[#f4f4f5] text-[#3f3f46]"
                  }`}
                >
                  {selected ? "✓ " : ""}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 space-y-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#ea580c] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#ea580c]/25 transition hover:bg-[#c2410c] disabled:opacity-60"
          >
            {saving ? "Preparando tu recetario..." : "Comenzar ahora"}
            <ArrowRight className="h-4 w-4" />
          </button>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="block w-full py-1.5 text-center text-xs font-bold text-[#6c7765] hover:underline"
            >
              Omitir por ahora
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
