# Implementation Tasks: **Mesa Sana** (`001-mesa-sana`)

**Estado:** Etapa 2 completada (lista de tareas lista para ejecutarse en **Etapa 3** y **Etapa 4** tras aprobación del dueño).

---

## Etapa 3 · Contenido Real (100+ Recetas) + Imágenes WebP + PDF Regalo (8 Recetas)

- [ ] **T3.1** Diseñar e implementar los archivos base de `content/` (`niche.config.ts`, `pantry-ingredients.json`, `flour-substitutes.json`) con paleta oficial (`#FAF8F5` / `#3D6B2C` / `#C86D44`), precios (`$4.700 / $7.700 / $11.700`) y vocabulario chileno verificado en Paso 0.
- [ ] **T3.2** Redactar y validar con Zod las **100+ recetas reales** en `content/recipes.json` cubriendo las **7 categorías**:
  - `Desayunos`
  - `Once & Panadería Chilena` *(Marraqueta, Hallulla, Pan Amasado, sopaipillas, empanadas, kuchen sin gluten)*
  - `Almuerzos` *(antiinflamatorios en 15–20 min + clásicos chilenos)*
  - `Cenas Livianas`
  - `Postres & Queques Sanos` *(incluyendo Colección Especial VIP de Queques Sanos sin azúcar ni gluten)*
  - `Snacks & Colaciones`
  - `Batidos Sin Azúcar`
  - Marcar distribución por tier (`40` Esencial · `75` Completo · `100+` VIP), `3` recetas de `/prueba` salvavidas y `8` recetas reales de regalo.
- [ ] **T3.3** Generar y optimizar **~30–35 imágenes WebP únicas** (`<= 720 px` `< 80 KB` tarjetas; `<= 1200 px` `< 180 KB` hero) para Hero, las 8 recetas de regalo y los platos estrella (cero fotos repetidas), más íconos SVG vectoriales editoriales (`< 2 KB`) por subtipo de plato para el resto del catálogo y los íconos PWA (`64`, `180`, `192`, `512` PNG).
- [ ] **T3.4** Construir el **PDF de Regalo WhatsApp (8 recetas reales combinadas + guía básica de harinas)** sin llamarlo "muestra" ni "prueba", más los PDFs descargables por categoría del **Pack VIP**.

---

## Etapa 4 · Construcción del Motor + UI Mobile-First + Verificación `390×844`

- [ ] **T4.1** Inicializar proyecto Next.js 15 + TypeScript estricto + Tailwind + SQLite reutilizando la base segura de `recetario-base` (`/api/health`, `/acceso`, `/admin`, `/api/crm/provision` con `2/2/5` dispositivos internos e idempotencia).
- [ ] **T4.2** Implementar esquema SQLite (`user_preferences`, `weekly_menus`, `wellness_logs`) + endpoints `/api/user/*` con aislamiento por `access_code_id` y validaciones Zod.
- [ ] **T4.3** Implementar lógica pura y tests unitarios (`vitest`):
  - `recipe-math.test.ts` (porciones, fracciones, match cocina)
  - `entitlements.test.ts` (permisos `esencial` / `completo` / `vip` / `trial` y upgrades)
  - `menu-generator.test.ts` (armado automático 5 comidas sin repetir plato en el día)
  - `wellness.test.ts` (rangos válidos, cálculo *Subió/Bajó/Igual*, formato resumen WhatsApp)
  - `auth-codes.test.ts` (códigos, límite silencioso `2/2/5`, idempotencia `/api/crm/provision`)
- [ ] **T4.4** Construir UI fiel a [`healthy-recipes-15-screens.jpg`](../../docs/referencias-ui/healthy-recipes-15-screens.jpg):
  - Onboarding en 1 pantalla
  - Pestaña **`Recetas`** (7 categorías + buscador + badges + bloqueos elegantes por tier)
  - Pestaña **`Mi Cocina`** (buscador por ingredientes + Guía de Harinas Chile + Plan B)
  - Vista **`Receta`** (foto hero, porciones, Plan B, Modo Cocina con temporizador circular, **Imprimir/PDF**)
  - Pestaña **`Menú & Súper`** (Menú Semanal 5 comidas automático/manual + Lista del Súper + Imprimir Menú)
  - Pestaña **`Mi Libreta`** (registro fecha/hora/valor/Baja-Normal-Alta/digestión, aviso no médico, exportar WhatsApp VIP y Pack PDFs VIP)
  - Landing `/` armónica sin mencionar límite de dispositivos en planes base
- [ ] **T4.5** **Gate técnico + E2E móvil (`390×844`)**: `typecheck + lint + test + build` + recorrido completo en navegador real (caminos feliz e infeliz, 0 errores consola, 0 imágenes rotas, lectura visual de capturas).

---

## Etapa 5 · Deploy Coolify + CRM Oferta Pack + Video/Ads

- [ ] **T5.1** Desplegar `mesa-sana` en Coolify (`mesasana.adaradigital.cl`) con volumen `/app/data` + Cloudflare SSL `Full`.
- [ ] **T5.2** Registrar producto **Mesa Sana** en CRM **Oferta Pack** (`/productos` + `/kb` + `adOrigen`) con flujo híbrido (micro-compromiso → PDF 8 recetas de regalo + video demo → 3 planes `$4.700 / $7.700 / $11.700` → `/prueba` solo salvavidas).
- [ ] **T5.3** Capturar pantallas reales de **Mesa Sana** para armar el **Video Demo 25 seg (WhatsApp)** y la primera tanda de anuncios (`Video 9:16` + `Feed 1:1`).
