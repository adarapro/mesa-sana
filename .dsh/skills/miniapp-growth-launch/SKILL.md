---
name: miniapp-growth-launch
description: Flujo completo para crear y lanzar una nueva Mini App PWA de pago combinando Funnel Hacking (Meta Ads Library + Amazon) antes de SDD, UX Nivel Pro (onboarding + progreso en BD), reglas WebP/Cloudflare, doble pasarela WhatsApp/Hotmart y deploy en Coolify. Úsalo siempre que el dueño diga "vamos a lanzar una nueva mini app", "crea un nuevo producto/nicho" o quiera usar este arnés desde cero.
whenToUse: El usuario quiere investigar, diseñar, construir o preparar para vender una nueva Mini App comercial sobre este arnés SDD.
---

# Arnés Mini App Growth + SDD (`Paso 0 → Producción`)

Este workflow une tu metodología de **Funnel Hacking / Growth Hacking** con **Spec-Driven Development (`speckit-*`)** y verificación móvil real (`390×844`). Antes de avanzar, lee [`docs/mini-apps-playbook.md`](../../../docs/mini-apps-playbook.md) y [`AGENTS.md`](../../../AGENTS.md).

## Paso 0 · Funnel Hacking antes de programar (OBLIGATORIO)

No saltes directo a `speckit-specify` ni inventes ideas sin evidencia comercial:
1. **Evidencia de venta real:** revisa con el dueño (o busca si aporta referencias) anunciantes activos en **Meta Ads Library** (más tiempo circulando + más variaciones activas) y **Amazon Best-Sellers / reseñas**.
2. **Lenguaje real de dolor:** recopila 30–50 comentarios reales (YouTube incógnito ordenado por *Popularidad* o anuncios) y extrae el lenguaje del comprador con el **Prompt del Cazador** (`docs/mini-apps-playbook.md` sección 0), separando hechos verificados de hipótesis.
3. **Definición de MVP \$0/uso:** concreta cómo superaremos un PDF/ebook estático en **< 2 minutos de uso real** desde celular sin quemar APIs pagas en V1.
4. **Curación visual:** pide o selecciona 2–3 referencias visuales limpias (estilo Pinterest mobile-first) + nombre y branding básico antes de diseñar pantallas.

## Paso 1 · Constitución + Spec SDD (`specify → clarify`)

1. Si es un proyecto clonado nuevo, personaliza [`.specify/memory/constitution.md`](../../../.specify/memory/constitution.md) con `speckit-constitution` (manteniendo Principios I, IV, V, VI, IX y definiendo el Principio VIII del nicho).
2. Ejecuta `speckit-specify` con alcance MVP estricto:
   - **Onboarding rápido (1 pantalla, 3–4 inputs)** para personalizar resultados desde el inicio.
   - **Progreso / estado persistido en servidor** (`SQLite` en `/app/data`) ligado al código/usuario, no solo `localStorage`.
   - **PWA completa** (`manifest.webmanifest`, íconos `.png`, `sw.js`, guía 3 pasos).
   - **Módulo de acceso + prueba gratis 24h (`/prueba`, `/acceso`, `/admin`, `/api/crm/provision`):** códigos vinculados a WhatsApp (últimos 4 dígitos + tope de dispositivos `3`/`5`), endpoint `/api/crm/provision` idempotente por `transactionId` con soporte de upgrades, y prueba 24h sincronizada con la ventana de WhatsApp Cloud API.
   - **Canales de cobro:** Fase 1 **CRM propio + Agente IA WhatsApp** y/o Fase 2 **Hotmart Webhook 2.0.0** (`POST /api/webhooks/hotmart` idempotente).
3. Agrupa todas las preguntas bloqueantes de producto/precios/canales en **una sola ronda** (`speckit-clarify`).

## Paso 2 · Plan + Tasks + Reglas Técnicas (`plan → tasks → analyze`)

1. Ejecuta `speckit-plan` verificando obligatoriamente:
   - Separación **Motor (`src/`) vs. Contenido/Nicho (`content/`)** con validación `Zod`.
   - **Regla de Imágenes WebP:** tarjetas/ítems `<= 720 px` (`< 80 KB`), hero `<= 1200 px` (`< 180 KB`), `fetchPriority="high"` arriba + `loading="lazy"` abajo, `Cache-Control: public, max-age=2592000, stale-while-revalidate=86400`, helper `resolveAssetUrl` (`NEXT_PUBLIC_IMAGES_BASE_URL`) listo para Cloudflare R2/Proxy.
   - `.env.example` con placeholders `REEMPLAZA_...` e instrucciones inline.
   - Si aplica Hotmart Webhook 2.0.0: validación `X-HOTMART-HOTTOK`, dedup `event_id`/`transaction_id` y cobertura de todos los estados (`PURCHASE_APPROVED`, `COMPLETE`, `REFUNDED`, `CHARGEBACK`, `CANCELED`, `SUBSCRIPTION_CANCELLATION`).
2. Ejecuta `speckit-tasks` → `speckit-analyze` antes de codear.

## Paso 3 · Implementación + Verificación Reforzada (`implement` + `390×844`)

1. Construye por tareas en `speckit-implement`.
2. **Gate técnico obligatorio:** `typecheck` + `lint` + `vitest`/tests (incluyendo casos infelices: código inválido, cupo lleno, payload/hottok inválido, evento duplicado) + `build` producción limpio.
3. **E2E móvil obligatorio (`390×844`):** probar flujo completo en navegador real:
   - Carga `.webp` con HTTP `200`, `0` imágenes rotas, `0` errores de consola/hidratación, `0` desborde horizontal, lectura visual real mediante capturas.

## Paso 4 · Registro en CRM WhatsApp, Embudo y Despliegue Coolify

1. Captura pantallas reales (`390×844`) de la app ya funcionando para armar los **mockups reales** de la Landing (`/`) sin inventar funciones.
2. Verifica `/api/health`, volumen persistente `/app/data`, variables en Coolify (`CRM_WEBHOOK_SECRET`, etc.) y (si usa nube naranja Cloudflare) **SSL `Full` / `Full (strict)`** sin modo *Under Attack*.
3. **Conexión con el CRM + Agente WhatsApp (Fase 1):** registra el nuevo producto en el catálogo (`/productos` + `/kb`) y atribución `adOrigen` de la instancia CRM separada (`Oferta Pack`, sin tocar otros CRM productivos), configura seguimiento 24h + plantilla de reactivación + flujo **“Comprobante por Revisar” → Aprobar 1 Clic (Meta CAPI `Purchase` + `/api/crm/provision` + WhatsApp)**.
4. Solo haz `git push` o deploy en producción con aprobación explícita del dueño.
