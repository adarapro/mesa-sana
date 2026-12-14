<!--
SYNC IMPACT REPORT
==================
Constitución personalizada para Mesa Sana (`mesa-sana`).

Versión actual: 1.0.0 (adaptada desde plantilla starter 1.1.0 y piloto recetario-base 2.0.0)
Principios definidos (9):
  - I.    Seguridad de Datos y Control de Acceso (NO NEGOCIABLE)
  - II.   Soberanía Self-Hosted en VPS / Coolify
  - III.  Separación Motor vs. Contenido y Estética Armónica Mobile-First
  - IV.   Idempotencia en Integraciones Externas (CRM Oferta Pack / Hotmart)
  - V.    Calidad Verificable Antes de "Hecho" (NO NEGOCIABLE)
  - VI.   Specs Antes de Código
  - VII.  Trazabilidad de Decisiones
  - VIII. Foco Vertical: Mesa Sana — Sin Gluten, Sin Azúcar & Antiinflamatorio Chile ($0/uso)
  - IX.   Verificación de Comportamiento en Vivo Móvil 390x844 (NO NEGOCIABLE)
-->

# Mesa Sana Constitution

**Mesa Sana** es una Mini App PWA mobile-first de alimentación **Sin Gluten, Sin Azúcar y Antiinflamatoria** con ingredientes y clásicos chilenos (incluyendo panadería sin gluten y queques sin azúcar), orientada a venta por WhatsApp con CRM propio (**Oferta Pack**) y escalable a checkout automático en LATAM. Esta constitución prevalece sobre cualquier otra preferencia técnica o comercial.

## Core Principles

### I. Seguridad de Datos y Control de Acceso (NO NEGOCIABLE)

- Secretos (`ADMIN_SECRET`, `ACCESS_COOKIE_SECRET`, `CRM_WEBHOOK_SECRET`, futuro `HOTMART_HOTTOK`) NUNCA se exponen al cliente ni a logs ni entran a Git.
- `/admin` y `/api/admin/*` exigen autenticación server-side válida; `/api/crm/provision` exige `Authorization: Bearer <CRM_WEBHOOK_SECRET>`.
- Las sesiones de clientes se validan con cookies `HttpOnly`, `SameSite=Lax` y firma HMAC-SHA256.
- Los registros personales de **Mi Libreta de Control Diario** pertenecen exclusivamente al `access_code_id` autenticado en servidor; ninguna consulta puede devolver ni modificar registros de otro código.
- Los códigos de acceso aplican límite interno de dispositivos (`2` en Esencial/Completo, `5` en Familiar VIP), sin mostrar restricciones confusas en la oferta comercial básica.

### II. Soberanía Self-Hosted en VPS / Coolify

- Landing (`/`), puerta de acceso (`/acceso`), demo (`/prueba`), panel admin (`/admin`) y Mini App (`/app`) viven en un único contenedor Docker standalone con `GET /api/health`.
- Persistencia de códigos, dispositivos, onboarding, menú semanal y registros de Mi Libreta en SQLite sobre volumen persistente `/app/data/mesa-sana.db` en Coolify (sin suscripciones SaaS obligatorias).

### III. Separación Motor vs. Contenido y Estética Armónica Mobile-First (NO NEGOCIABLE)

- `src/` implementa el motor limpio y `content/` concentra `niche.config.ts`, catálogo de recetas (`recipes.json`), sustitutos de harinas/ingredientes y bonos descargables, validados con Zod al iniciar y en build.
- La interfaz sigue fielmente la referencia curada [`docs/referencias-ui/healthy-recipes-15-screens.jpg`](../../docs/referencias-ui/healthy-recipes-15-screens.jpg): paleta crema cálido (`#FAF8F5`) + tarjetas blancas suaves + verde oliva/salvia (`#2D5A43` / `#4A6B22`), barra inferior armónica de 4 pestañas, alta legibilidad y cero botones gigantes toscos.
- Toda imagen de producto cumple el estándar WebP (`<= 720 px` y `< 80 KB` tarjetas; `<= 1200 px` y `< 180 KB` hero) y usa el helper `resolveAssetUrl`.

### IV. Idempotencia en Integraciones Externas

- `POST /api/crm/provision` procesa cada `transactionId` de forma estrictamente idempotente y soporta upgrade seguro (`esencial` → `completo` → `vip`) conservando el mismo código y los datos de Mi Libreta/Menú del usuario.
- Futuros webhooks (Hotmart 2.0.0 / Mercado Pago) viven aislados en `src/lib/integrations/` y verifican firma + deduplicación por `event_id` y `transaction_id`.

### V. Calidad Verificable Antes de "Hecho" (NO NEGOCIABLE)

- Ninguna tarea pasa a "Hecha" sin correr en verde: `typecheck` (TypeScript estricto), `lint`, `test` (`vitest` cubriendo escalado de porciones, match de ingredientes, reglas de planes/permisos, Mi Libreta, validación de códigos e idempotencia) y `build` de producción.

### VI. Specs Antes de Código

- Orden estricto: `Paso 0 → specify → plan → tasks → implement`. Prohibido escribir código de aplicación antes de aprobar `spec.md`, `plan.md` y `tasks.md`.

### VII. Trazabilidad de Decisiones

- Precios (`$4.700 / $7.700 / $11.700 CLP`), reglas de entrega gratuita (PDF de 8 recetas reales sin llamarlo muestra ni prueba), ubicación de módulos por tier y límites internos quedan documentados explícitamente en `spec.md`.

### VIII. Foco Vertical: Mesa Sana Chile — Sin Gluten, Sin Azúcar & Antiinflamatorio ($0/uso)

- **7 Categorías reales:** Desayunos · Once & Panadería Chilena *(Marraqueta, Hallulla, Pan Amasado, sopaipillas, empanadas, kuchen)* · Almuerzos · Cenas Livianas · Postres & Queques Sanos · Snacks & Colaciones · Batidos Sin Azúcar.
- **Costo operativo $0 por clic/usuario en V1:** Buscador *"¿Qué tengo en mi cocina?"*, Plan B de sustitutos/harinas chilenas, Menú Semanal de 5 comidas + Lista de Súper, Temporizador, Mi Libreta de Control y Descarga/Impresión PDF corren 100% sin APIs pagas de IA.
- **Límite Clínico y Seguridad Meta Ads (NO NEGOCIABLE):** **Mi Libreta de Control Diario** es exclusivamente una bitácora personal (fecha, hora, valor, estado *Baja / Normal / Alta*, tendencia y notas). **Jamás** calcula dosis de insulina, **jamás** recomienda medicación ni promete curar enfermedades médicas. Los textos públicos cuidan las políticas de salud de Meta Ads.

### IX. Verificación de Comportamiento en Vivo Móvil 390×844 (NO NEGOCIABLE)

- Todo flujo observable se verifica antes de declarar "Hecho" en navegador real (`390×844` y desktop) en `localhost`:
  - Camino feliz: Landing `/` → `/acceso` con código válido por tier (`esencial`, `completo`, `vip`) → Onboarding → 7 categorías → Buscador cocina + Plan B → Receta + porciones + imprimir PDF → Menú semanal 5 comidas → Lista súper → Mi Libreta (guardar fecha/hora/estado y exportar en VIP) → `/admin` + `/api/crm/provision`.
  - Camino infeliz: código inválido/cupo lleno, bloqueo limpio de módulos de plan superior (`Menú Semanal`/`Mi Libreta` en Esencial; `Colección Queques VIP`/`Pack PDFs` en Completo), validación de entradas vacías en Libreta, 0 errores de consola y 0 imágenes rotas.

## Governance

- **Version**: 1.0.0 | **Ratified**: 2026-12-12 | **Last Amended**: 2026-12-12
