import { redirect } from "next/navigation";
import { getServerViewer } from "@/lib/server-session";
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
  if (viewer.kind === "anonymous" || viewer.kind === "trial_expired") {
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
