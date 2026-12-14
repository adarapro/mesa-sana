import { redirect } from "next/navigation";
import { preload } from "react-dom";
import { getServerViewer } from "@/lib/server-session";
import { resolveAssetUrl, resolveThumbUrl } from "@/lib/assets";
import { filterRecipesByHealthCollection, isRecipeUnlocked } from "@/lib/recipe-math";
import {
  getDb,
  getUserMealPlan,
  getUserPreferences,
  getUserShoppingList,
  listWellnessLogs,
} from "@/lib/db";
import {
  buildWhatsappUrl,
  getAllRecipes,
  getFlourSubstituteGuides,
  getNicheConfig,
  getPantryIngredients,
  getPrintablePacks,
} from "@/lib/content-loader";
import { MesaSanaApp } from "@/components/app/MesaSanaApp";

export default async function AppPage() {
  const viewer = await getServerViewer();
  if (viewer.kind === "trial_expired") {
    redirect("/prueba");
  }
  if (viewer.kind === "anonymous") {
    redirect("/acceso");
  }

  const niche = getNicheConfig();
  const recipes = getAllRecipes();
  const pantryOptions = getPantryIngredients();
  const flourGuides = getFlourSubstituteGuides();
  const printablePacks = getPrintablePacks();

  const db = getDb();
  const isPaid = viewer.kind === "paid";

  const initialPreferences = isPaid
    ? getUserPreferences(db, viewer.session.codeId)
    : {
        goal: "todo" as const,
        householdServings: 2,
        pantryKeys: [],
        favoriteRecipeIds: [],
        onboardingCompleted: true,
      };

  const initialMealPlan =
    isPaid && (viewer.session.tier === "completo" || viewer.session.tier === "vip")
      ? getUserMealPlan(db, viewer.session.codeId)
      : null;

  const initialShoppingItems = isPaid
    ? getUserShoppingList(db, viewer.session.codeId)
    : [];

  const initialWellnessLogs =
    isPaid && (viewer.session.tier === "completo" || viewer.session.tier === "vip")
      ? listWellnessLogs(db, viewer.session.codeId)
      : [];

  const viewerKind = isPaid ? "paid" : "trial";
  const viewerTier = isPaid ? viewer.session.tier : undefined;
  const showsCatalogImmediately = viewerKind === "trial" || initialPreferences.onboardingCompleted;

  if (showsCatalogImmediately) {
    preload(resolveThumbUrl("/images/niche/logo-mesa-sana.webp"), {
      as: "image",
      fetchPriority: "low",
    });
    const goalList = filterRecipesByHealthCollection(recipes, initialPreferences.goal);
    const featured = goalList.find(
      (r) => Boolean(r.image) && isRecipeUnlocked(r, viewerKind, viewerTier)
    );
    if (featured?.image) {
      preload(resolveAssetUrl(featured.image), {
        as: "image",
        fetchPriority: "high",
      });
    }
  }

  return (
    <MesaSanaApp
      viewerKind={isPaid ? "paid" : "trial"}
      code={isPaid ? viewer.session.code : undefined}
      tier={isPaid ? viewer.session.tier : undefined}
      trialExpiresAt={viewer.kind === "trial" ? viewer.expiresAt : undefined}
      recipes={recipes}
      categories={niche.categories}
      pantryOptions={pantryOptions}
      flourGuides={flourGuides}
      vipPacks={printablePacks.vipPacks}
      initialPreferences={initialPreferences}
      initialMealPlan={initialMealPlan}
      initialShoppingItems={initialShoppingItems}
      initialWellnessLogs={initialWellnessLogs}
      upgradeCompletoUrl={buildWhatsappUrl(niche.funnel.whatsappMessageUpgradeCompleto)}
      upgradeVipUrl={buildWhatsappUrl(niche.funnel.whatsappMessageUpgradeVip)}
      supportUrl={buildWhatsappUrl("¡Hola! Necesito soporte con mi app Mesa Sana.")}
    />
  );
}
