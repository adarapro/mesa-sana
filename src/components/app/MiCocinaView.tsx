"use client";

import { useMemo, useState } from "react";
import { BookMarked, Lock, Search, Sparkles } from "lucide-react";
import type {
  FlourSubstituteGuide,
  PantryIngredient,
  PlanTier,
  Recipe,
} from "@/lib/schemas";
import { isRecipeUnlocked, rankRecipesByPantry } from "@/lib/recipe-math";
import { RecipeVisual } from "@/components/shared/RecipeVisual";

interface MiCocinaViewProps {
  recipes: Recipe[];
  pantryOptions: PantryIngredient[];
  flourGuides: FlourSubstituteGuide[];
  selectedKeys: string[];
  onChangeSelectedKeys: (nextKeys: string[]) => void;
  viewerKind: "paid" | "trial";
  tier?: PlanTier;
  onSelectRecipe: (recipe: Recipe) => void;
}

export function MiCocinaView({
  recipes,
  pantryOptions,
  flourGuides,
  selectedKeys,
  onChangeSelectedKeys,
  viewerKind,
  tier,
  onSelectRecipe,
}: MiCocinaViewProps) {
  const [subTab, setSubTab] = useState<"buscador" | "harinas">("buscador");

  const groups = useMemo(() => {
    const map = new Map<string, PantryIngredient[]>();
    for (const item of pantryOptions) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [pantryOptions]);

  const ranked = useMemo(
    () => rankRecipesByPantry(recipes, selectedKeys),
    [recipes, selectedKeys]
  );

  function toggleKey(key: string) {
    const next = selectedKeys.includes(key)
      ? selectedKeys.filter((k) => k !== key)
      : [...selectedKeys, key];
    onChangeSelectedKeys(next);
  }

  return (
    <div className="space-y-4">
      <div className="card-soft grid grid-cols-2 gap-1 rounded-full p-1">
        <button
          type="button"
          onClick={() => setSubTab("buscador")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold transition ${
            subTab === "buscador" ? "bg-[#18181b] text-white shadow-xs" : "text-[#52525b]"
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          ¿Qué tengo hoy?
        </button>
        <button
          type="button"
          onClick={() => setSubTab("harinas")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold transition ${
            subTab === "harinas" ? "bg-[#18181b] text-white shadow-xs" : "text-[#52525b]"
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          Harinas &amp; Plan B
        </button>
      </div>

      {subTab === "buscador" ? (
        <div className="space-y-4">
          <div className="card-soft rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#18181b]">
                Marca lo que tienes en tu cocina
              </h2>
              {selectedKeys.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeSelectedKeys([])}
                  className="text-xs font-extrabold text-[#ea580c]"
                >
                  Limpiar ({selectedKeys.length})
                </button>
              )}
            </div>

            <div className="mt-3 space-y-3">
              {groups.map(([groupName, items]) => (
                <div key={groupName}>
                  <div className="text-[10px] font-extrabold tracking-wider text-[#6b7280] uppercase">
                    {groupName}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {items.map((item) => {
                      const active = selectedKeys.includes(item.key);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => toggleKey(item.key)}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                            active
                              ? "bg-[#18181b] text-[#fef3c7] shadow-2xs"
                              : "bg-[#f4f4f5] text-[#3f3f46] hover:bg-[#e4e4e7]"
                          }`}
                        >
                          {active ? "✓ " : ""}
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedKeys.length === 0 ? (
            <div className="card-soft rounded-[24px] p-6 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-[#ea580c]" />
              <p className="mt-2 text-sm font-extrabold text-[#18181b]">
                Elige 2 o 3 ingredientes arriba
              </p>
              <p className="mt-1 text-xs text-[#6b7280]">
                Verás al instante qué platos chilenos puedes cocinar con lo que ya tienes.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <h3 className="px-1 text-xs font-extrabold tracking-wider text-[#374151] uppercase">
                {ranked.length} recetas compatibles
              </h3>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {ranked.slice(0, 24).map(({ recipe, matchPercent, missingKeys }) => {
                  const unlocked = isRecipeUnlocked(recipe, viewerKind, tier);
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => onSelectRecipe(recipe)}
                      className="card-soft flex w-full items-center gap-3 rounded-[22px] p-2.5 text-left"
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
                        <RecipeVisual
                          title={recipe.title}
                          image={recipe.image}
                          iconVariant={recipe.iconVariant}
                          compact
                          className="h-full w-full"
                        />
                        {!unlocked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                            <Lock className="h-3.5 w-3.5 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#15803d]">
                          {matchPercent}% coincide
                        </span>
                        <div className="mt-1 truncate text-sm font-extrabold text-[#18181b]">
                          {recipe.title}
                        </div>
                        <p className="truncate text-xs text-[#6b7280]">
                          {missingKeys.length === 0
                            ? "¡Tienes todo para cocinarla!"
                            : `Falta: ${missingKeys.slice(0, 3).join(", ")}`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {flourGuides.map((guide) => (
            <div key={guide.id} className="card-soft rounded-[24px] p-4">
              <h3 className="text-sm font-extrabold text-[#18181b]">{guide.title}</h3>
              <div className="mt-2 rounded-xl bg-[#fef3c7] p-2.5 text-xs font-extrabold text-[#92400e]">
                Proporción: {guide.ratio}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#3f3f46]">
                <strong className="text-[#ea580c]">Plan B en Chile:</strong> {guide.planBChile}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525b]">
                <strong className="text-[#18181b]">Regla anti-fallo:</strong> {guide.antiFailRule}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
