import { nicheConfig } from "@content/niche.config";
import recipesData from "@content/recipes.json";
import pantryData from "@content/pantry-ingredients.json";
import flourGuidesData from "@content/flour-substitutes.json";
import printablePacksData from "@content/printable-packs.json";
import type {
  FlourSubstituteGuide,
  PantryIngredient,
  PrintablePacksConfig,
  Recipe,
} from "./schemas";

export function getNicheConfig() {
  return nicheConfig;
}

export function getAllRecipes(): Recipe[] {
  return recipesData as unknown as Recipe[];
}

export function getRecipeById(id: string): Recipe | undefined {
  return getAllRecipes().find((r) => r.id === id);
}

export function getPantryIngredients(): PantryIngredient[] {
  return pantryData as unknown as PantryIngredient[];
}

export function getFlourSubstituteGuides(): FlourSubstituteGuide[] {
  return flourGuidesData as unknown as FlourSubstituteGuide[];
}

export function getPrintablePacks(): PrintablePacksConfig {
  return printablePacksData as unknown as PrintablePacksConfig;
}

export function formatClp(amount: number): string {
  return `$${amount.toLocaleString("es-CL")}`;
}

export function buildWhatsappUrl(message: string): string {
  const phone = nicheConfig.funnel.whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
