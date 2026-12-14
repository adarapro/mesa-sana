# Mesa Sana — Guía de trabajo para agentes (SDD + Mini Apps)

> **Archivo canónico.** Lee este contrato y [`.specify/memory/constitution.md`](.specify/memory/constitution.md) antes de modificar o crear código. `CLAUDE.md` es un puente corto al mismo contrato.

## Resumen operativo

- **Producto:** **Mesa Sana** (`mesasana.adaradigital.cl`) — Mini App PWA mobile-first de alimentación **Sin Gluten, Sin Azúcar y Antiinflamatoria** adaptada a ingredientes y clásicos chilenos (incluyendo **Marraqueta, Hallulla y Pan Amasado** sin gluten, **Queques Sanos** sin azúcar ni gluten, comidas diarias, snacks y batidos sin azúcar).
- **Specs antes de código (`Paso 0 → specify → clarify → plan → tasks → analyze → implement`):**
  - El Paso 0 (espionaje Meta Ads Chile + Cazador de dolores reales + curación Pinterest) vive en [`docs/paso-0-cazador-y-espionaje.md`](docs/paso-0-cazador-y-espionaje.md) y la referencia UI aprobada en [`docs/referencias-ui/healthy-recipes-15-screens.jpg`](docs/referencias-ui/healthy-recipes-15-screens.jpg).
  - La metodología maestra del estudio vive en [`docs/mini-apps-playbook.md`](docs/mini-apps-playbook.md) y [`memory/mini-apps-harness.md`](memory/mini-apps-harness.md).
- **"Hecho" = verificado en vivo (`Principio IX`):** `typecheck + lint + test + build` en verde **más** prueba E2E real en navegador móvil (`390×844`) y desktop cubriendo camino feliz e infeliz.

## Feature activa: `001-mesa-sana`

- Especificación: [`specs/001-mesa-sana/spec.md`](specs/001-mesa-sana/spec.md)
- Modelo de datos y contratos: [`specs/001-mesa-sana/data-model.md`](specs/001-mesa-sana/data-model.md)
- Plan técnico: [`specs/001-mesa-sana/plan.md`](specs/001-mesa-sana/plan.md)
- Lista de tareas: [`specs/001-mesa-sana/tasks.md`](specs/001-mesa-sana/tasks.md)

## Stack y reglas técnicas

- **Stack planeado:** Next.js 15 (App Router, `output: "standalone"`) + TypeScript estricto (`strict` + `noUncheckedIndexedAccess`) + Tailwind CSS + `lucide-react` + Zod + SQLite (`/app/data/mesa-sana.db` en volumen persistente Coolify) + `vitest` + PWA (`manifest.webmanifest`, `sw.js`, íconos PNG).
- **Referencia de arquitectura probada:** [`../recetario-base/`](../recetario-base/) (piloto en producción — **no** editar `recetario-base` desde aquí; reutilizar patrones validados para `/acceso`, `/admin`, `/api/crm/provision`, `/prueba`, `resolveAssetUrl` y `@media print` / PDF cliente `$0`).
- **Imágenes WebP obligatorias:** tarjetas `<= 720 px` (`< 80 KB`), hero `<= 1200 px` (`< 180 KB`), `fetchPriority="high"` arriba + `loading="lazy"` abajo, `Cache-Control: public, max-age=2592000, stale-while-revalidate=86400`.
- **Reglas de negocio críticas:**
  1. **3 Planes sin mencionar límites de dispositivos en Plan 1 y 2:** Base (`esencial`) `$4.700 CLP` (`40` recetas, `2` dispositivos internos) · Plus (`completo`) `$7.700 CLP` (`75` recetas + Menú Semanal + Mi Libreta, `2` dispositivos internos) · VIP (`vip`) `$11.700 CLP` (`100+` recetas incl. Colección de Queques Sanos y Viandas para Congelar + Pack PDFs imprimibles + Exportar Libreta WhatsApp, `5` dispositivos internos).
  2. **Mi Libreta de Control Diario:** registro personal con fecha, hora, medición, nivel (`Baja` / `Normal` / `Alta`) y notas. **PROHIBIDO** calcular dosis de insulina o emitir diagnósticos médicos; incluir aviso visible de registro personal.
  3. **Regalo PDF de WhatsApp (8 recetas reales):** va variado de todas las categorías, se entrega como **regalo real** (nunca llamarlo *"muestra"* ni *"prueba"*).
  4. **Seguridad:** secretos (`ADMIN_SECRET`, `ACCESS_COOKIE_SECRET`, `CRM_WEBHOOK_SECRET`, futuro `HOTMART_HOTTOK`) solo en `.env` server-side.
