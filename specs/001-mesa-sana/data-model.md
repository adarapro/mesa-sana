# Data Model & Contracts: **Mesa Sana** (`001-mesa-sana`)

## 1. Tiers y Permisos de Acceso

```ts
export type PlanTier = "esencial" | "completo" | "vip" | "trial";

export interface TierEntitlements {
  tier: PlanTier;
  maxRecipes: number | "all";       // esencial: 40, completo: 75, vip: all (100+), trial: 3
  hasWeeklyMenu: boolean;           // completo, vip
  hasWellnessJournal: boolean;      // completo, vip
  hasWellnessWhatsappExport: boolean; // vip
  hasVipPdfPack: boolean;           // vip
  hasVipQuequesAndFreezer: boolean; // vip
  defaultMaxDevices: number;        // esencial: 2, completo: 2, vip: 5, trial: 1
}
```

---

## 2. Configuración del Nicho (`content/niche.config.ts`)

```ts
export type MealCategoryId =
  | "desayunos"
  | "once-panaderia"
  | "almuerzos"
  | "cenas"
  | "postres-queques"
  | "snacks"
  | "batidos";

export interface NicheConfig {
  id: string;                 // "mesa-sana"
  brandName: string;          // "Mesa Sana"
  tagline: string;
  locale: string;             // "es-CL"
  currency: { code: "CLP" | "USD"; symbol: string; decimals: number };
  theme: {
    bgCanvas: "#FAF8F5";      // Crema cálido papel
    bgSurface: "#FFFFFF";
    borderWarm: "#E8E0D5";
    primary: "#3D6B2C";       // Verde oliva / salvia (Pinterest ref #1)
    primaryDark: "#2D5A43";
    primarySoft: "#EEF4EA";
    accentWarm: "#C86D44";    // Terracota cálido sutil para panadería/badges
    textPrimary: "#1F2922";
    textSecondary: "#5A655D";
  };
  plans: {
    esencial: { name: string; price: number; recipeCountLabel: string };
    completo: { name: string; price: number; recipeCountLabel: string };
    vip: { name: string; price: number; recipeCountLabel: string };
  };
  codePrefix: string;         // "MSA" -> MSA-XXXX
}
```

---

## 3. Entidad Receta (`content/recipes.json`)

```ts
export type DietaryBadge = "Sin Gluten" | "Sin Azúcar" | "Antiinflamatorio" | "Apto Freezer";
export type HealthCollectionId = "diabeticos" | "antiinflamatorio-higado" | "clasicos-sin-gluten";

export interface IngredientSubstitute {
  replacement: string;        // ej: "Harina de avena certificada + maicena (70/30)"
  whereToFind: string;        // ej: "Pasillo saludable de cualquier súper en Chile"
}

export interface RecipeIngredient {
  canonicalKey: string;
  name: string;
  amount: number | null;
  unit: string;
  aisle: "panaderia-harinas" | "proteinas" | "verduras-frutas" | "lacteos-huevos" | "despensa" | "otros";
  isSpecial?: boolean;
  substitute?: IngredientSubstitute;
}

export interface RecipeStep {
  order: number;
  title: string;
  instruction: string;
  timerSeconds?: number;
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  category: MealCategoryId;
  requiredTier: "esencial" | "completo" | "vip";
  isTrialOpen?: boolean;      // true para exactamente 3 recetas de /prueba
  isGiftRecipe?: boolean;     // true para las 8 recetas incluidas en el PDF de regalo
  image?: string;             // WebP único <= 720px (< 80 KB) vía resolveAssetUrl en Hero/regalo/platos estrella
  iconVariant: "pan" | "marraqueta" | "desayuno" | "almuerzo" | "cena" | "queque" | "postre" | "snack" | "batido"; // Fallback SVG editorial < 2 KB sin repetir fotos
  prepMinutes: number;
  difficulty: "Fácil" | "Media";
  baseServings: number;
  badges: DietaryBadge[];
  healthCollections: HealthCollectionId[]; // Recetario dedicado: Diabéticos (77), Antiinflamatorio & Hígado Graso (91), Clásicos Sin Gluten (35)
  mealSlots: ("desayuno" | "almuerzo" | "once" | "cena" | "postre-snack")[];
  freezerFriendly?: boolean;
  troubleshootingTip: string; // Regla práctica anti-fallo (ej. horno 165°C para alulosa o enfriado del pan)
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}
```

---

## 4. Esquema SQLite (`/app/data/mesa-sana.db`)

Reutiliza `access_codes`, `code_devices`, `trial_sessions` y `webhook_events` (idempotencia) de la arquitectura probada, y agrega las 3 tablas propias de **Mesa Sana**:

1. **`user_preferences`** (Onboarding + cocina):
   - `access_code_id` (`TEXT PRIMARY KEY`, FK → `access_codes.id`)
   - `goal` (`TEXT`: `'diabeticos' | 'antiinflamatorio-higado' | 'clasicos-sin-gluten' | 'todo'`)
   - `household_servings` (`INTEGER DEFAULT 2`)
   - `pantry_keys_json` (`TEXT` — array JSON de ingredientes/harinas frecuentes)
   - `updated_at` (`TEXT`)

2. **`weekly_menus`** (Menú Semanal de 5 comidas):
   - `access_code_id` (`TEXT PRIMARY KEY`, FK → `access_codes.id`)
   - `days_count` (`INTEGER DEFAULT 5` — 5 o 7 días)
   - `slots_json` (`TEXT` — mapa `{ "lun": { desayuno, almuerzo, once, cena, postre }, ... }` con `recipeId`)
   - `updated_at` (`TEXT`)

3. **`wellness_logs`** (**Mi Libreta de Control Diario** — aislado por `access_code_id`):
   - `id` (`TEXT PRIMARY KEY`)
   - `access_code_id` (`TEXT NOT NULL`, indexado, FK → `access_codes.id`)
   - `recorded_at` (`TEXT NOT NULL` — ISO timestamp fecha + hora local)
   - `glucose_mg_dl` (`INTEGER` — nullable si solo registra bienestar, rango validado `20..600`)
   - `moment` (`TEXT NOT NULL`: `'ayunas' | 'antes-comida' | 'post-comida' | 'otro'`)
   - `level_status` (`TEXT NOT NULL`: `'baja' | 'normal' | 'alta'`)
   - `digestion_feeling` (`TEXT`: `'liviano' | 'normal' | 'hinchado'`)
   - `notes` (`TEXT` — máx. 280 chars)
   - `created_at` (`TEXT NOT NULL`)

---

## 5. Contratos API Principales

- `GET /api/health` → `{ ok: true, db: "ok", recipesCount, commit }`
- `POST /api/auth/activate` → `{ code, phoneLast4 }` (setea cookie `HttpOnly` HMAC; valida límite `2 / 2 / 5` dispositivos sin exponer conteo en error de base)
- `POST /api/crm/provision` → Bearer `CRM_WEBHOOK_SECRET`; `{ phone, tier, label, transactionId }` idempotente y con upgrade seguro manteniendo el código existente
- `GET/PUT /api/user/preferences` → guarda/lee onboarding desde `user_preferences`
- `GET/PUT /api/user/meal-plan` → requiere tier `completo` o `vip`; lee/actualiza `weekly_menus`
- `GET/POST/DELETE /api/user/wellness-logs` → requiere tier `completo` o `vip`; lee/crea/borra registros estrictamente filtrados por `session.accessCodeId`
- `POST /api/admin/codes` & `PATCH /api/admin/codes/[id]` → protegido por `ADMIN_SECRET` (crear código por tier, liberar dispositivos, revocar o cambiar tier)
