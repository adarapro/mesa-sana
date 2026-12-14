"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  Heart,
  HeartPulse,
  Leaf,
  Lock,
  MessageCircle,
  Scale,
  Search,
  Snowflake,
  Sparkles,
  Star,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type {
  FlourSubstituteGuide,
  MealCategoryId,
  PantryIngredient,
  PlanTier,
  Recipe,
  ShoppingItem,
  UserGoal,
  UserPreferences,
  VipPdfPack,
  WeeklyMealPlan,
  WellnessLogRow,
} from "@/lib/schemas";
import {
  filterRecipesByHealthCollection,
  formatRecipeYield,
  isRecipeUnlocked,
} from "@/lib/recipe-math";
import { resolveThumbUrl } from "@/lib/assets";
import { PwaInstallGuideModal, usePwaInstall } from "@/components/pwa/PwaRegistrar";
import { RecipeVisual } from "@/components/shared/RecipeVisual";
import { OnboardingSheet } from "./OnboardingSheet";
import { RecipeDetailSheet } from "./RecipeDetailSheet";
import { MiCocinaView } from "./MiCocinaView";
import { MenuSuperView } from "./MenuSuperView";
import { MiLibretaView } from "./MiLibretaView";
import { PerfilPacksView } from "./PerfilPacksView";

interface MesaSanaAppProps {
  viewerKind: "paid" | "trial";
  code?: string;
  tier?: PlanTier;
  trialExpiresAt?: number;
  recipes: Recipe[];
  categories: ReadonlyArray<{ id: string; label: string }>;
  pantryOptions: PantryIngredient[];
  flourGuides: FlourSubstituteGuide[];
  vipPacks: VipPdfPack[];
  initialPreferences: UserPreferences;
  initialMealPlan: WeeklyMealPlan | null;
  initialShoppingItems: ShoppingItem[];
  initialWellnessLogs: WellnessLogRow[];
  upgradeCompletoUrl: string;
  upgradeVipUrl: string;
  supportUrl: string;
}

type AppTab = "recetas" | "cocina" | "menu" | "libreta" | "perfil";

const DISCOVER_TILES: Array<{ id: MealCategoryId; label: string; image: string }> = [
  { id: "desayunos", label: "Desayunos", image: "/images/niche/huevos-revueltos-espinaca-curcuma.webp" },
  { id: "once-panaderia", label: "Panadería", image: "/images/niche/marraqueta-chilena-sin-gluten.webp" },
  { id: "almuerzos", label: "Almuerzos", image: "/images/niche/cazuela-vacuno-liviana-sin-fideos.webp" },
  { id: "cenas", label: "Cenas", image: "/images/niche/crema-zapallo-jengibre-digestiva.webp" },
  { id: "postres-queques", label: "Queques", image: "/images/niche/queque-sano-vainilla-limon-alulosa.webp" },
  { id: "snacks", label: "Snacks", image: "/images/niche/alfajores-maicena-sin-gluten-sin-azucar.webp" },
  { id: "batidos", label: "Batidos", image: "/images/niche/batido-verde-digestivo-espinaca-pepino.webp" },
];

export function MesaSanaApp({
  viewerKind,
  code,
  tier,
  recipes,
  categories,
  pantryOptions,
  flourGuides,
  vipPacks,
  initialPreferences,
  initialMealPlan,
  initialShoppingItems,
  initialWellnessLogs,
  upgradeCompletoUrl,
  upgradeVipUrl,
  supportUrl,
}: MesaSanaAppProps) {
  const [activeTab, setActiveTab] = useState<AppTab>("recetas");
  const [prefs, setPrefs] = useState<UserPreferences>(initialPreferences);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    viewerKind === "paid" && !initialPreferences.onboardingCompleted
  );

  const [activeCollection, setActiveCollection] = useState<UserGoal>(initialPreferences.goal);
  const [activeCategory, setActiveCategory] = useState<MealCategoryId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyFreezer, setOnlyFreezer] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);

  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [lockedPromptRecipe, setLockedPromptRecipe] = useState<Recipe | null>(null);

  const hasWeeklyAccess = viewerKind === "paid" && (tier === "completo" || tier === "vip");
  const [menuSubTab, setMenuSubTab] = useState<"menu" | "super">(hasWeeklyAccess ? "menu" : "super");
  const [showInstallModal, setShowInstallModal] = useState(false);
  const { canPrompt, isStandalone, platform, triggerInstall } = usePwaInstall();

  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan | null>(initialMealPlan);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(initialShoppingItems);
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLogRow[]>(initialWellnessLogs);
  const [syncError, setSyncError] = useState<string | null>(null);

  function notifySyncError(msg = "Sin conexión: no pudimos guardar este cambio. Reintenta en unos segundos.") {
    setSyncError(msg);
    setTimeout(() => setSyncError(null), 4000);
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem("mesa-sana-trial-shopping-v1");
      if (!saved) return;
      const parsed = JSON.parse(saved) as ShoppingItem[];
      if (!Array.isArray(parsed) || parsed.length === 0) return;

      if (viewerKind === "trial") {
        setShoppingItems(parsed);
      } else if (viewerKind === "paid") {
        // Migrate items added during 24h trial into the user's paid SQLite shopping list
        const mergedMap = new Map(initialShoppingItems.map((i) => [i.id, i]));
        let addedAny = false;
        for (const item of parsed) {
          if (!mergedMap.has(item.id)) {
            mergedMap.set(item.id, item);
            addedAny = true;
          }
        }
        window.localStorage.removeItem("mesa-sana-trial-shopping-v1");
        if (addedAny) {
          const next = Array.from(mergedMap.values());
          setShoppingItems(next);
          void fetch("/api/user/shopping-list", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: next }),
          }).catch(() => undefined);
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }, [viewerKind, initialShoppingItems]);

  async function handleInstallApp() {
    const res = await triggerInstall();
    if (res === "manual") setShowInstallModal(true);
  }

  const collectionCounts = useMemo(
    () => ({
      todo: recipes.length,
      diabeticos: recipes.filter((r) => r.healthCollections.includes("diabeticos")).length,
      "antiinflamatorio-higado": recipes.filter((r) =>
        r.healthCollections.includes("antiinflamatorio-higado")
      ).length,
      "clasicos-sin-gluten": recipes.filter((r) =>
        r.healthCollections.includes("clasicos-sin-gluten")
      ).length,
    }),
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    let list = filterRecipesByHealthCollection(recipes, activeCollection);
    if (activeCategory !== "all") {
      list = list.filter((r) => r.category === activeCategory);
    }
    if (onlyFreezer) {
      list = list.filter((r) => r.freezerFriendly);
    }
    if (onlyFavorites) {
      const favs = new Set(prefs.favoriteRecipeIds);
      list = list.filter((r) => favs.has(r.id));
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => {
      const ua = isRecipeUnlocked(a, viewerKind, tier) ? 1 : 0;
      const ub = isRecipeUnlocked(b, viewerKind, tier) ? 1 : 0;
      if (ub !== ua) return ub - ua;
      const pa = a.image ? 1 : 0;
      const pb = b.image ? 1 : 0;
      return pb - pa;
    });
  }, [
    recipes,
    activeCollection,
    activeCategory,
    onlyFreezer,
    onlyFavorites,
    prefs.favoriteRecipeIds,
    searchQuery,
    viewerKind,
    tier,
  ]);

  const featuredSlides = useMemo(() => {
    const withPhotos = filteredRecipes.filter(
      (r) => r.image && isRecipeUnlocked(r, viewerKind, tier)
    );
    return withPhotos.length > 0 ? withPhotos.slice(0, 6) : filteredRecipes.slice(0, 4);
  }, [filteredRecipes, viewerKind, tier]);

  const activeFeatured = featuredSlides[carouselIdx % Math.max(1, featuredSlides.length)];

  const unlockedCount = useMemo(
    () => recipes.filter((r) => isRecipeUnlocked(r, viewerKind, tier)).length,
    [recipes, viewerKind, tier]
  );

  async function persistPreferences(next: UserPreferences): Promise<boolean> {
    setPrefs(next);
    if (viewerKind === "paid") {
      try {
        const res = await fetch("/api/user/preferences", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        if (res.status === 401 && typeof window !== "undefined") {
          window.location.assign("/acceso");
          return false;
        }
        if (!res.ok) notifySyncError();
        return res.ok;
      } catch {
        notifySyncError();
        return false;
      }
    }
    return true;
  }

  async function handleCompleteOnboarding(next: UserPreferences) {
    await persistPreferences(next);
    setActiveCollection(next.goal);
    setCarouselIdx(0);
    setShowOnboarding(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  async function handleToggleFavorite(recipeId: string) {
    const exists = prefs.favoriteRecipeIds.includes(recipeId);
    const nextFavs = exists
      ? prefs.favoriteRecipeIds.filter((id) => id !== recipeId)
      : [...prefs.favoriteRecipeIds, recipeId];
    await persistPreferences({ ...prefs, favoriteRecipeIds: nextFavs });
  }

  async function handleSaveMealPlan(nextPlan: WeeklyMealPlan): Promise<boolean> {
    setMealPlan(nextPlan);
    if (viewerKind === "paid") {
      try {
        const res = await fetch("/api/user/meal-plan", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextPlan),
        });
        if (res.status === 401 && typeof window !== "undefined") {
          window.location.assign("/acceso");
          return false;
        }
        if (!res.ok) notifySyncError();
        return res.ok;
      } catch {
        notifySyncError();
        return false;
      }
    }
    return true;
  }

  async function handleSaveShoppingList(nextItems: ShoppingItem[]): Promise<boolean> {
    setShoppingItems(nextItems);
    if (viewerKind === "trial" && typeof window !== "undefined") {
      try {
        window.localStorage.setItem("mesa-sana-trial-shopping-v1", JSON.stringify(nextItems));
      } catch {
        // ignore quota errors
      }
      return true;
    }
    if (viewerKind === "paid") {
      try {
        const res = await fetch("/api/user/shopping-list", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: nextItems }),
        });
        if (res.status === 401 && typeof window !== "undefined") {
          window.location.assign("/acceso");
          return false;
        }
        if (!res.ok) notifySyncError();
        return res.ok;
      } catch {
        notifySyncError();
        return false;
      }
    }
    return true;
  }

  async function handleAddIngredientsToShopping(newItems: ShoppingItem[]): Promise<boolean> {
    const map = new Map(shoppingItems.map((i) => [i.id, i]));
    for (const item of newItems) {
      map.set(item.id, { ...item, checked: false });
    }
    return handleSaveShoppingList(Array.from(map.values()));
  }

  function handleGoToShoppingList() {
    setSelectedRecipe(null);
    setMenuSubTab("super");
    setActiveTab("menu");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  async function handleRefreshWellnessLogs() {
    if (viewerKind !== "paid") return;
    const res = await fetch("/api/user/wellness-logs");
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; logs?: WellnessLogRow[] };
      if (data.logs) setWellnessLogs(data.logs);
    }
  }

  function handleOpenRecipe(recipe: Recipe) {
    if (isRecipeUnlocked(recipe, viewerKind, tier)) {
      setSelectedRecipe(recipe);
    } else {
      setLockedPromptRecipe(recipe);
    }
  }

  if (showOnboarding) {
    return (
      <div className="min-h-screen bg-[#f8f9fa]">
        <OnboardingSheet
          initialPrefs={prefs}
          pantryOptions={pantryOptions}
          onComplete={handleCompleteOnboarding}
          onSkip={() => setShowOnboarding(false)}
        />
      </div>
    );
  }

  // Option A Strict 60-30-10 Color Roles (ZERO blue!)
  const healthTabs: Array<{
    id: UserGoal;
    label: string;
    sub: string;
    count: number;
    icon: typeof HeartPulse;
    activeClass: string;
    badgeBg: string;
  }> = [
    {
      id: "diabeticos",
      label: "Diabéticos",
      sub: "Control glucosa",
      count: collectionCounts.diabeticos,
      icon: HeartPulse,
      activeClass: "bg-[#18181b] text-white shadow-md shadow-[#18181b]/15",
      badgeBg: "bg-[#f4f4f5] text-[#18181b]",
    },
    {
      id: "antiinflamatorio-higado",
      label: "Hígado Graso",
      sub: "Antiinflamatorio",
      count: collectionCounts["antiinflamatorio-higado"],
      icon: Leaf,
      activeClass: "bg-[#15803d] text-white shadow-md shadow-[#15803d]/15",
      badgeBg: "bg-[#dcfce7] text-[#15803d]",
    },
    {
      id: "clasicos-sin-gluten",
      label: "Panadería",
      sub: "Clásicos Chile",
      count: collectionCounts["clasicos-sin-gluten"],
      icon: UtensilsCrossed,
      activeClass: "bg-[#ea580c] text-white shadow-md shadow-[#ea580c]/20",
      badgeBg: "bg-[#fef3c7] text-[#9a3412]",
    },
    {
      id: "todo",
      label: "Todas",
      sub: "Ver completo",
      count: collectionCounts.todo,
      icon: Sparkles,
      activeClass: "bg-[#18181b] text-[#fef3c7] shadow-md shadow-[#18181b]/15",
      badgeBg: "bg-[#f4f4f5] text-[#18181b]",
    },
  ];

  // Crucial print fix: hide background app feed when a single recipe detail is open for PDF print!
  const shellPrintHiddenClass = selectedRecipe ? "no-print" : "";

  return (
    <div className="min-h-screen bg-[#f8f9fa] pb-24 text-[#18181b] print:min-h-0 print:bg-white print:pb-0">
      {/* Studio White Header */}
      <header className="no-print sticky top-0 z-20 border-b border-black/[0.04] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <img
              src={resolveThumbUrl("/images/niche/logo-mesa-sana.webp")}
              alt="Mesa Sana"
              width={36}
              height={36}
              decoding="async"
              className="h-9 w-9 rounded-xl object-cover shadow-xs"
            />
            <div>
              <span className="block text-base font-extrabold tracking-tight text-[#18181b]">
                {activeTab === "recetas"
                  ? "Mesa Sana"
                  : activeTab === "cocina"
                    ? "Mi Cocina"
                    : activeTab === "menu"
                      ? "Plan Semanal"
                      : activeTab === "libreta"
                        ? "Mi Control"
                        : "Mi Perfil"}
              </span>
              <span className="inline-block rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9a3412]">
                {viewerKind === "trial"
                  ? "Vista Previa 24h"
                  : tier === "vip"
                    ? "Recetario Familiar VIP · 105 recetas"
                    : tier === "completo"
                      ? "Recetario Completo · 75 recetas"
                      : "Recetario Inicial · 40 recetas"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isStandalone && (
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                aria-label="Instalar aplicación PWA"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#bbf7d0] bg-[#f0fdf4] px-3 text-xs font-extrabold text-[#15803d] transition hover:bg-[#dcfce7]"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{canPrompt ? "Instalar App" : "Descargar App"}</span>
                <span className="sm:hidden">App</span>
              </button>
            )}
            {activeTab === "recetas" && (
              <button
                type="button"
                onClick={() => setOnlyFavorites((v) => !v)}
                aria-label="Ver favoritos"
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                  onlyFavorites
                    ? "border-[#ea580c] bg-[#ea580c] text-white"
                    : "border-[#e4e4e7] bg-white text-[#18181b]"
                }`}
              >
                <Heart className={`h-4 w-4 ${onlyFavorites ? "fill-current" : ""}`} />
              </button>
            )}
            {viewerKind === "trial" && (
              <a
                href={upgradeCompletoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#ea580c] px-4 py-2 text-xs font-extrabold text-white shadow-sm"
              >
                Activar App
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`mx-auto max-w-4xl px-4 pt-4 ${shellPrintHiddenClass}`}>
        {syncError && (
          <div
            role="alert"
            className="no-print mb-3 rounded-2xl border border-[#f5c2be] bg-[#fef2f2] px-4 py-2.5 text-xs font-bold text-[#991b1b]"
          >
            {syncError}
          </div>
        )}
        {activeTab === "recetas" && (
          <div className="space-y-5">
            {/* Search Pill */}
            <div className="card-soft relative rounded-2xl">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
              <input
                type="search"
                placeholder="Buscar receta o ingrediente..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-2xl bg-white py-3 pr-4 pl-11 text-sm text-[#18181b] placeholder:text-[#a1a1aa] focus:ring-2 focus:ring-[#18181b]/15 focus:outline-none"
              />
            </div>

            {/* Unclipped 2x2 / 4-col Health Goal Selector */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {healthTabs.map((ht) => {
                const active = activeCollection === ht.id;
                return (
                  <button
                    key={ht.id}
                    type="button"
                    onClick={() => {
                      setActiveCollection(ht.id);
                      setActiveCategory("all");
                      setCarouselIdx(0);
                    }}
                    className={`flex items-center justify-between gap-2 rounded-2xl p-3 text-left transition ${
                      active ? ht.activeClass : "card-soft hover:border-[#18181b]/15"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <ht.icon className="h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold sm:text-sm">
                          {ht.label}
                        </div>
                        <div
                          className={`truncate text-[10px] font-semibold ${
                            active ? "opacity-90" : "text-[#71717a]"
                          }`}
                        >
                          {ht.sub}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        active ? "bg-white/25 text-current" : ht.badgeBg
                      }`}
                    >
                      {ht.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Unclipped 4x2 / 8-col Category Grid */}
            {!searchQuery.trim() && activeCategory === "all" && !onlyFavorites && !onlyFreezer && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-xs font-extrabold tracking-wider text-[#3f3f46] uppercase">
                    Categorías
                  </h2>
                  <span className="text-[11px] font-bold text-[#71717a]">
                    Toca una para filtrar
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {DISCOVER_TILES.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => setActiveCategory(tile.id)}
                      className="card-soft flex flex-col items-center rounded-2xl p-2 transition hover:-translate-y-0.5"
                    >
                      <div className="h-12 w-12 overflow-hidden rounded-full bg-[#f4f4f5] shadow-2xs sm:h-14 sm:w-14">
                        <img
                          src={resolveThumbUrl(tile.image)}
                          alt={tile.label}
                          width={56}
                          height={56}
                          loading="eager"
                          fetchPriority="low"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="mt-1.5 text-center text-[11px] font-extrabold leading-tight text-[#18181b]">
                        {tile.label}
                      </span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setOnlyFreezer(true)}
                    className="card-soft flex flex-col items-center justify-center rounded-2xl bg-[#fffbeb] p-2 transition hover:-translate-y-0.5"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fef3c7] text-[#ea580c] shadow-2xs sm:h-14 sm:w-14">
                      <Snowflake className="h-5 w-5" />
                    </div>
                    <span className="mt-1.5 text-center text-[11px] font-extrabold leading-tight text-[#9a3412]">
                      Freezer
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Slideable Featured Carousel */}
            {activeFeatured && !searchQuery.trim() && !onlyFavorites && (
              <div className="card-elevated relative overflow-hidden rounded-[26px]">
                <div
                  onClick={() => handleOpenRecipe(activeFeatured)}
                  className="relative h-52 w-full cursor-pointer sm:h-64"
                >
                  <RecipeVisual
                    title={activeFeatured.title}
                    image={activeFeatured.image}
                    iconVariant={activeFeatured.iconVariant}
                    priority
                    className="h-full w-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                  <div className="absolute top-3.5 left-3.5">
                    <span className="rounded-full bg-[#fef3c7] px-3 py-1 text-[10px] font-extrabold text-[#9a3412] uppercase shadow-sm">
                      Destacado · {(carouselIdx % featuredSlides.length) + 1}/{featuredSlides.length}
                    </span>
                  </div>

                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                    <div className="text-white">
                      <h3 className="text-lg font-extrabold leading-snug drop-shadow-sm sm:text-xl">
                        {activeFeatured.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-white/90">
                        {activeFeatured.prepMinutes} min ·{" "}
                        {formatRecipeYield(activeFeatured, activeFeatured.baseServings).weightShort} ·
                        Toca para abrir
                      </p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ea580c] text-white shadow-lg">
                      <ArrowRight className="h-5 w-5" />
                    </span>
                  </div>
                </div>

                {featuredSlides.length > 1 && (
                  <div className="flex items-center justify-between bg-white px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIdx(
                          (i) => (i - 1 + featuredSlides.length) % featuredSlides.length
                        )
                      }
                      aria-label="Anterior receta destacada"
                      className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f5] px-3 py-1 text-xs font-extrabold text-[#18181b] hover:bg-[#e4e4e7]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </button>

                    <div className="flex items-center gap-1.5">
                      {featuredSlides.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setCarouselIdx(idx)}
                          aria-label={`Destacado ${idx + 1}`}
                          className={`h-2 rounded-full transition-colors ${
                            idx === carouselIdx % featuredSlides.length
                              ? "w-5 bg-[#ea580c]"
                              : "w-2 bg-[#d4d4d8]"
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setCarouselIdx((i) => (i + 1) % featuredSlides.length)}
                      aria-label="Siguiente receta destacada"
                      className="inline-flex items-center gap-1 rounded-full bg-[#18181b] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#27272a]"
                    >
                      Siguiente
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Active filter pills */}
            {(activeCategory !== "all" || onlyFreezer || onlyFavorites) && (
              <div className="flex flex-wrap items-center gap-2">
                {activeCategory !== "all" && (
                  <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#18181b] px-3.5 py-1.5 text-xs font-extrabold text-white"
                  >
                    {categories.find((c) => c.id === activeCategory)?.label}
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                {onlyFreezer && (
                  <button
                    type="button"
                    onClick={() => setOnlyFreezer(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-3.5 py-1.5 text-xs font-extrabold text-[#9a3412]"
                  >
                    Apto Freezer <X className="h-3.5 w-3.5" />
                  </button>
                )}
                {onlyFavorites && (
                  <button
                    type="button"
                    onClick={() => setOnlyFavorites(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#ea580c] px-3.5 py-1.5 text-xs font-extrabold text-white"
                  >
                    Favoritos <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Recipe Catalog Grid */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-extrabold tracking-wider text-[#3f3f46] uppercase">
                  {filteredRecipes.length}{" "}
                  {filteredRecipes.length === 1 ? "receta disponible" : "recetas disponibles"}
                </h2>
              </div>

              {filteredRecipes.length === 0 ? (
                <div className="card-soft rounded-3xl p-8 text-center">
                  <p className="text-sm font-extrabold text-[#18181b]">
                    Sin resultados con esos filtros
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("all");
                      setOnlyFreezer(false);
                      setOnlyFavorites(false);
                    }}
                    className="mt-2 text-xs font-extrabold text-[#ea580c] underline"
                  >
                    Ver todas las recetas
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredRecipes.map((recipe) => {
                    const unlocked = isRecipeUnlocked(recipe, viewerKind, tier);
                    const fav = prefs.favoriteRecipeIds.includes(recipe.id);
                    const yieldMeta = formatRecipeYield(recipe, recipe.baseServings);
                    return (
                      <article
                        key={recipe.id}
                        onClick={() => handleOpenRecipe(recipe)}
                        className="card-soft perf-card-row flex cursor-pointer items-center gap-3.5 rounded-[22px] p-2.5 transition hover:border-[#18181b]/15 hover:shadow-md"
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                          <RecipeVisual
                            title={recipe.title}
                            image={recipe.image}
                            iconVariant={recipe.iconVariant}
                            compact
                            className="h-full w-full"
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <Lock className="h-4 w-4 text-white" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap gap-1">
                            {recipe.healthCollections.includes("diabeticos") && (
                              <span className="rounded-full bg-[#f4f4f5] px-2 py-0.5 text-[9.5px] font-extrabold text-[#18181b]">
                                Diabéticos
                              </span>
                            )}
                            {recipe.healthCollections.includes("antiinflamatorio-higado") && (
                              <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803d]">
                                Hígado Graso
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-[#18181b]">
                            {recipe.title}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-bold text-[#71717a]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#15803d]" />
                              {recipe.prepMinutes} min
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <Star className="h-3 w-3 fill-[#f59e0b] text-[#f59e0b]" />
                              {recipe.difficulty}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#18181b]">
                              <Scale className="h-3 w-3 text-[#ea580c]" />
                              {yieldMeta.isNamedMoldOrBatch
                                ? `${yieldMeta.batchText} · ${yieldMeta.weightShort}`
                                : yieldMeta.weightShort}
                            </span>
                          </div>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(recipe.id);
                            }}
                            aria-label="Favorito"
                            className={`mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                              fav ? "text-[#ea580c]" : "text-[#d4d4d8] hover:text-[#71717a]"
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
                          </button>
                        ) : (
                          <span className="mr-1 rounded-full bg-[#fef3c7] px-2.5 py-1 text-[10px] font-extrabold text-[#9a3412] uppercase">
                            {recipe.requiredTier}
                          </span>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "cocina" && (
          <MiCocinaView
            recipes={recipes}
            pantryOptions={pantryOptions}
            flourGuides={flourGuides}
            selectedKeys={prefs.pantryKeys}
            onChangeSelectedKeys={(nextKeys) =>
              persistPreferences({ ...prefs, pantryKeys: nextKeys })
            }
            viewerKind={viewerKind}
            tier={tier}
            onSelectRecipe={handleOpenRecipe}
          />
        )}

        {activeTab === "menu" && (
          <MenuSuperView
            recipes={recipes}
            viewerKind={viewerKind}
            tier={tier}
            activeGoal={activeCollection}
            defaultServings={prefs.householdServings}
            subTab={menuSubTab}
            onSubTabChange={setMenuSubTab}
            mealPlan={mealPlan}
            shoppingItems={shoppingItems}
            onSaveMealPlan={handleSaveMealPlan}
            onSaveShoppingList={handleSaveShoppingList}
            onOpenRecipe={handleOpenRecipe}
            onBrowseRecipes={() => setActiveTab("recetas")}
            upgradeWhatsappUrl={upgradeCompletoUrl}
          />
        )}

        {activeTab === "libreta" && (
          <MiLibretaView
            viewerKind={viewerKind}
            tier={tier}
            logs={wellnessLogs}
            onRefreshLogs={handleRefreshWellnessLogs}
            upgradeCompletoUrl={upgradeCompletoUrl}
            upgradeVipUrl={upgradeVipUrl}
          />
        )}

        {activeTab === "perfil" && (
          <PerfilPacksView
            viewerKind={viewerKind}
            code={code}
            tier={tier}
            unlockedCount={unlockedCount}
            favoritesCount={prefs.favoriteRecipeIds.length}
            logsCount={wellnessLogs.length}
            vipPacks={vipPacks}
            onReopenOnboarding={() => setShowOnboarding(true)}
            upgradeVipUrl={upgradeVipUrl}
            supportUrl={supportUrl}
          />
        )}
      </main>

      {/* Bottom 5-tab Bar — Active in Crisp Charcoal + Honey */}
      <nav
        aria-label="Navegación principal"
        className="no-print fixed right-0 bottom-0 left-0 z-30 border-t border-[#e4e4e7] bg-white/96 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(24,24,27,0.04)] backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-4xl grid-cols-5 px-2 py-1.5">
          {[
            { id: "recetas", label: "Recetas", icon: BookOpen, badge: 0 },
            { id: "cocina", label: "Mi Cocina", icon: Search, badge: 0 },
            {
              id: "menu",
              label: "Menú/Súper",
              icon: CalendarDays,
              badge: shoppingItems.filter((i) => !i.checked).length,
            },
            { id: "libreta", label: "Control", icon: ClipboardList, badge: 0 },
            { id: "perfil", label: "Perfil", icon: User, badge: 0 },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as AppTab);
                  if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "instant" });
                }}
                className={`flex flex-col items-center justify-center rounded-2xl py-1 text-[10.5px] font-bold transition ${
                  active ? "text-[#18181b]" : "text-[#a1a1aa]"
                }`}
              >
                <span
                  className={`relative flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? "bg-[#fef3c7] text-[#ea580c] shadow-2xs" : "bg-transparent"
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.badge > 0 && (
                    <span className="absolute -top-1 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ea580c] px-1 text-[9px] font-extrabold text-white">
                      {tab.badge > 99 ? "99+" : tab.badge}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Fullscreen Recipe Detail */}
      {selectedRecipe && (
        <RecipeDetailSheet
          recipe={selectedRecipe}
          defaultServings={prefs.householdServings}
          isFavorite={prefs.favoriteRecipeIds.includes(selectedRecipe.id)}
          onToggleFavorite={handleToggleFavorite}
          onAddIngredientsToShopping={handleAddIngredientsToShopping}
          onGoToShoppingList={handleGoToShoppingList}
          onClose={() => setSelectedRecipe(null)}
        />
      )}

      {showInstallModal && (
        <PwaInstallGuideModal platform={platform} onClose={() => setShowInstallModal(false)} />
      )}

      {/* Upgrade Modal */}
      {lockedPromptRecipe && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lockedPromptRecipe.title}
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
        >
          <div className="card-elevated w-full max-w-sm rounded-[28px] p-5">
            <div className="flex items-start justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-3 py-1 text-[11px] font-extrabold text-[#9a3412] uppercase">
                <Lock className="h-3 w-3" />
                {lockedPromptRecipe.requiredTier === "vip" ? "Recetario Familiar VIP" : "Recetario Completo"}
              </span>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setLockedPromptRecipe(null)}
                className="rounded-full p-1 text-[#71717a]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-3 text-lg font-extrabold text-[#18181b]">
              {lockedPromptRecipe.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525b]">
              Incluida en el{" "}
              <strong>
                {lockedPromptRecipe.requiredTier === "vip"
                  ? "Recetario Familiar VIP ($11.700 CLP)"
                  : "Recetario Completo ($7.700 CLP)"}
              </strong>
              . Pago único de por vida, conservando tus favoritos y registros.
            </p>
            <a
              href={
                lockedPromptRecipe.requiredTier === "vip" ? upgradeVipUrl : upgradeCompletoUrl
              }
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#ea580c] py-3 text-xs font-extrabold text-white shadow-md"
            >
              <MessageCircle className="h-4 w-4" />
              Desbloquear por WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
