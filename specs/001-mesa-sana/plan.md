# Implementation Plan: **Mesa Sana** (`001-mesa-sana`)

**Branch**: `001-mesa-sana` | **Date**: 2026-12-12 | **Spec**: [`spec.md`](spec.md)  
**Status**: Etapa 2 — Plan técnico (NO iniciar código hasta aprobación humana y cierre de Etapa 2 → Etapa 3)

---

## 1. Summary

Construir **Mesa Sana** en una carpeta independiente (`mesa-sana/`), reutilizando el núcleo sólido validado en `../recetario-base/` (`Next.js 15 App Router + TypeScript estricto + Tailwind CSS + SQLite + Zod + PWA + Docker standalone`) y evolucionándolo con:
1. Diseño visual fiel a [`docs/referencias-ui/healthy-recipes-15-screens.jpg`](../../docs/referencias-ui/healthy-recipes-15-screens.jpg) (crema cálido `#FAF8F5`, tarjetas limpias, verde oliva `#3D6B2C` / `#2D5A43`, barra inferior de 4 pestañas armónicas).
2. **Onboarding en 1 pantalla** persistido en SQLite (`user_preferences`).
3. **7 Categorías reales** con foco chileno (incluyendo Marraqueta, Hallulla, Pan Amasado, Queques Sanos y Batidos Sin Azúcar) y **Guía Plan B de harinas**.
4. **Menú Semanal Completo (5 comidas)** automático/manual conectado a Lista del Súper.
5. **Mi Libreta de Control Diario** (bitácora con fecha, hora, medición, *Baja / Normal / Alta*, tendencia sube/baja y export WhatsApp en VIP — **0 cálculos médicos/insulina**).
6. **Impresión / PDF limpio `$0`** (`@media print` + Pack PDFs imprimibles VIP + PDF de 8 recetas reales para regalo en WhatsApp).

---

## 2. Constitution Check

| Principio | Estado | Cumplimiento en Diseño |
|---|---|---|
| **I. Seguridad y Acceso** | ✅ PASS | Cookies `HttpOnly` HMAC; `ADMIN_SECRET` y `CRM_WEBHOOK_SECRET` solo servidor; aislamiento estricto por `access_code_id` en `wellness_logs` y `weekly_menus`. |
| **II. Soberanía Coolify** | ✅ PASS | Contenedor único Next.js standalone + SQLite en `/app/data/mesa-sana.db` + `GET /api/health`. |
| **III. Separación + Estética Pinterest** | ✅ PASS | Todo copy, precios y recetas en `content/`; UI armónica basada en `healthy-recipes-15-screens.jpg`; WebP `< 80 KB` y `resolveAssetUrl`. |
| **IV. Idempotencia** | ✅ PASS | `/api/crm/provision` deduplica `transactionId` y soporta upgrade `esencial → completo → vip` conservando código y datos. |
| **V. Calidad Verificable** | ✅ PASS | `typecheck`, `lint`, `vitest` (lógica + APIs + casos infelices) y `build`. |
| **VI. Specs Antes de Código** | ✅ PASS | `Paso 0`, `constitution.md`, `spec.md`, `data-model.md`, `plan.md` y `tasks.md` completos antes de Etapa 3. |
| **VII. Trazabilidad** | ✅ PASS | Reglas de regalo (8 recetas sin llamarlo muestra/prueba) y límite interno `2/2/5` explícitos en spec. |
| **VIII. Foco Vertical & Cero Médico** | ✅ PASS | Costo `$0`/uso; Mi Libreta con aviso permanente no médico y 0 cálculo de dosis. |
| **IX. Verificación Móvil `390×844`** | ✅ PASS | Gate E2E móvil obligatorio recorriendo todos los flujos felices e infelices antes de deploy. |

---

## 3. Estructura Planeada de Archivos (`mesa-sana/`)

```text
mesa-sana/
├── content/
│   ├── niche.config.ts               # Paleta crema/oliva, planes ($4.700/$7.700/$11.700), textos
│   ├── pantry-ingredients.json       # Ingredientes comunes en Chile + harinas sin gluten
│   ├── flour-substitutes.json        # Guía interactiva de reemplazos + tips anti-fallo
│   ├── recipes.json                  # 100+ recetas reales en 7 categorías (40/75/100+ por tier)
│   └── printable-packs.json          # Definición del Pack PDF VIP y recetas regalo
├── public/
│   ├── manifest.webmanifest          # PWA Mesa Sana
│   ├── sw.js
│   ├── pdfs/                         # PDFs livianos estáticos (Pack VIP + Guía de regalo 8 recetas)
│   └── images/niche/                 # Fotos WebP <= 720px (< 80 KB) y hero <= 1200px (< 180 KB)
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Landing móvil/desktop (/)
│   │   ├── acceso/page.tsx           # Puerta código + últimos 4 dígitos WhatsApp
│   │   ├── prueba/page.tsx           # Demo 24h salvavidas (3 recetas)
│   │   ├── admin/page.tsx            # Panel admin códigos + upgrades + liberación de dispositivos
│   │   ├── app/
│   │   │   ├── layout.tsx            # Guard sesión + BottomNav armónico 4 pestañas
│   │   │   ├── page.tsx              # Inicio + Onboarding modal/pantalla + 7 categorías + filtros
│   │   │   ├── cocina/page.tsx       # "Mi Cocina": buscador por ingredientes + guía harinas Chile
│   │   │   ├── receta/[slug]/page.tsx# Detalle + porciones + Plan B + Modo Cocina + Imprimir PDF
│   │   │   ├── menu/page.tsx         # "Menú & Súper": Menú 5 comidas + Lista de compras + Imprimir
│   │   │   └── libreta/page.tsx      # "Mi Libreta": control diario + export WhatsApp + Pack PDF VIP
│   │   └── api/                      # health, auth/*, crm/provision, admin/codes, user/*
│   ├── components/                   # Componentes modulares limpios + PrintRecipeSheet
│   └── lib/                          # schemas, db, auth, recipe-math, menu-generator, wellness, assets
└── tests/unit/                       # recipe-math, entitlements, wellness-logs, auth-codes
```
