# Feature Specification: **Mesa Sana** (`001-mesa-sana`)

**Feature Branch**: `001-mesa-sana`  
**Created**: 2026-12-12  
**Status**: Etapa 2 — Especificación aprobada sobre Brief Maestro + Paso 0 (pendiente revisión humana antes de Etapa 3)  
**Nicho**: Alimentación **Sin Gluten, Sin Azúcar y Antiinflamatoria** (Chile — ingredientes de supermercado local)  
**Referencia visual oficial**: [`docs/referencias-ui/healthy-recipes-15-screens.jpg`](../../docs/referencias-ui/healthy-recipes-15-screens.jpg)

---

## 1. Visión del Producto y Principios Comerciales

Construir **Mesa Sana** (`mesasana.adaradigital.cl`), una **Mini App PWA mobile-first** armónica (diseño limpio inspirado en *Healthy Recipes App UI — 15 Mobile Screens*) que reemplaza los PDFs estáticos del mercado chileno con:
- **Recetarios dedicados por objetivo de salud (selector principal arriba en la App, conectado al Onboarding y al Menú Semanal):**
  - **Recetario Diabéticos (Control Glucosa — `77` recetas):** `0 %` azúcar añadida y carga glucémica controlada (proteínas magras, vegetales, fibra, almendra/avena, alulosa/tagatosa; excluye masas blancas de puro arroz/maicena, papa, choclo, plátano maduro o dátiles).
  - **Recetario Antiinflamatorio & Hígado Graso (`91` recetas):** preparaciones livianas y digestivas (horno/vapor/plancha, aceite de oliva, cúrcuma, jengibre, vegetales verdes, pescados y aves magras; excluye quesos pesados, mantequilla, manjar y carnes rojas pesadas).
  - **Panadería & Clásicos Chilenos Sin Gluten (`35` recetas):** Marraqueta, Hallulla, Pan Amasado, Sopaipillas, Pizza, Empanadas de Pino, Pastel de Choclo, Ñoquis, Pie de Limón, Kuchen, Brazo de Reina, Alfajores y Queques Sanos.
  - **Todas las recetas (`105`)** combinables en 1 toque con las **7 categorías** (`Desayunos`, `Once & Panadería Chilena`, `Almuerzos`, `Cenas Livianas`, `Postres & Queques Sanos`, `Snacks & Colaciones` y `Batidos Sin Azúcar`).
- **Herramientas interactivas de costo operativo `$0`:** Onboarding en 1 pantalla, Buscador *"¿Qué tengo en mi cocina?"*, Guía/Plan B de harinas chilenas, Menú Semanal de 5 comidas conectado a Lista del Súper, Modo Cocina con temporizador, Descarga/Impresión PDF y **Mi Libreta de Control Diario**.
- **Regla estricta de presentación:** Diseño armónico para celular (sin botones gigantes toscos, buena legibilidad para todo público incluyendo adultos mayores).

### Escalera de Planes y Precios (Pago Único de por Vida)

| Tier (`codeTier`) | Nombre comercial | Precio (`CLP`) | Contenido y funciones habilitadas | Límite interno de dispositivos | Regla de comunicación comercial |
|---|---|---|---|---|---|
| `esencial` | **Plan Esencial** | **`$4.700`** | **40 recetas** cubriendo las 7 categorías (incl. Marraqueta, Hallulla, Pan Amasado y Queque sano básico) · Buscador *"¿Qué tengo en mi cocina?"* · Guía básica de harinas y Plan B · Lista del Súper · Temporizador · Descarga/Impresión PDF de receta individual. | **`2`** | **NO** mencionar límite de dispositivos en anuncios, landing ni chat base. |
| `completo` | **Plan Completo** *(Recomendado)* | **`$7.700`** | **75 recetas** (amplía Once & Panadería Chilena, Almuerzos, Cenas y Queques/Postres) · **Menú Semanal Completo** (Desayuno, Almuerzo, Once, Cena, Postre/Snack — automático o manual → Lista de Súper) · **Mi Libreta de Control Diario** (fecha, hora, medición, estado *Baja / Normal / Alta*, tendencia y bienestar) · Guía completa de harinas Chile · Impresión de receta y Menú Semanal. | **`2`** | **NO** mencionar límite de dispositivos en anuncios, landing ni chat base. |
| `vip` | **Plan Familiar VIP** | **`$11.700`** | **100+ recetas** (incluye **Colección Especial de Queques Sanos Sin Azúcar ni Gluten**, módulo **Comidas listas para Congelar / Viandas**, y más Batidos & Snacks) · **Pack completo de PDFs descargables/imprimibles** por categoría · **Exportar resumen semanal de Mi Libreta por WhatsApp** para médico o familia. | **`5`** | Se puede destacar como *"ideal para compartir en familia"*. |

---

## 2. User Scenarios & Acceptance Criteria

### US-1 — Landing Page de Conversión y Regalo Híbrido (Priority: P1)
Un prospecto que llega desde Meta Ads entra en móvil (`390×844`) a `/` y ve en segundos: promesa **Sin Gluten, Sin Azúcar & Antiinflamatoria**, vista previa real de **Mesa Sana** por dentro, las **7 categorías** (destacando Marraqueta, Hallulla, Pan Amasado y Queques), los **3 planes (`$4.700 / $7.700 / $11.700`)** sin mostrar límites de dispositivos en los planes base, FAQ y CTA directo a WhatsApp (Fase 1) o checkout (Fase 2).

- **Acceptance Scenarios:**
  1. **Given** un visitante abre `/` en `390×844`, **When** carga la página, **Then** no hay desborde horizontal, las imágenes hero cargan en WebP `< 180 KB` con `fetchPriority="high"` y el CTA abre WhatsApp con mensaje prellenado de `niche.config.ts`.
  2. **Given** un visitante revisa precios en `/` o en WhatsApp, **Then** ve `$4.700`, `$7.700` y `$11.700 CLP` y **no** ve mención de límite de `2` dispositivos en Plan Esencial ni Completo.

### US-2 — Acceso Simple, Provisión CRM y Demo Salvavidas `/prueba` (Priority: P1)
El comprador recibe un código único (ej. `MSA-7K2P`) vinculado a los últimos 4 dígitos de su WhatsApp, generado manualmente en `/admin` o automáticamente vía `POST /api/crm/provision` (CRM **Oferta Pack**). Al ingresar código + últimos 4 dígitos en `/acceso`, su sesión `HttpOnly` queda persistida en SQLite y sus módulos responden exactamente a su tier (`esencial`, `completo`, `vip`).

- **Acceptance Scenarios:**
  1. **Given** `POST /api/crm/provision` recibe `{ phone, tier, label, transactionId }` con Bearer válido, **When** se procesa dos veces el mismo `transactionId`, **Then** es 100% idempotente (no crea códigos duplicados ni falla).
  2. **Given** un comprador ya tiene cuenta `esencial` y luego paga un upgrade a `completo` o `vip` con otro `transactionId`, **When** llega el provision, **Then** conserva exactamente su mismo código y datos de Onboarding/Menú/Libreta, elevando su tier en BD.
  3. **Given** el sistema aplica límites internos de dispositivos (`2` para `esencial`/`completo`, `5` para `vip`), **When** un usuario intenta activar un dispositivo extra por encima del cupo, **Then** muestra mensaje amigable en español con botón de soporte por WhatsApp (donde el operador puede liberar dispositivos o ampliar cupo desde `/admin`).
  4. **Given** un prospecto indeciso recibe el link salvavidas `/prueba`, **When** entra, **Then** obtiene una sesión temporal de 24h con **3 recetas reales abiertas** (por ej. 1 pan sin gluten, 1 almuerzo y 1 batido) y candados claros en el resto de categorías, Menú Semanal y Mi Libreta.

### US-3 — Onboarding en 1 Pantalla + Recetarios Dedicados (Diabéticos / Antiinflamatorio & Hígado Graso) + 7 Categorías + Buscador "Mi Cocina" (Priority: P1)
Al entrar por primera vez a `/app`, el usuario responde un onboarding limpio en 1 pantalla (3 preguntas rápidas: objetivo principal — *Control de azúcar / Diabetes*, *Antiinflamatorio / Hígado graso* o *Panadería y cocina sin gluten* —, porciones habituales y harinas/ingredientes disponibles en casa). Su perfil queda guardado en SQLite asociado a su código y preselecciona automáticamente su recetario dedicado. Desde la pestaña **`Recetas`** tiene un selector superior siempre visible para alternar entre **Todos (`105`)**, **Diabéticos / Control Glucosa (`77`)**, **Antiinflamatorio & Hígado Graso (`91`)** y **Panadería & Clásicos (`35`)**, combinable con las **7 categorías**, búsqueda instantánea y **`Mi Cocina`** (Plan B de sustitutos en Chile, escalado de porciones y **Modo Cocina** con temporizador). Incluye aviso informativo claro (*"Guía culinaria de apoyo diario; ajusta porciones según las indicaciones de tu nutricionista o médico."*).

- **Acceptance Scenarios:**
  1. **Given** un usuario autenticado completa el onboarding en 1 pantalla, **When** recarga la app o abre sesión en otro navegador autorizado, **Then** sus preferencias persisten desde SQLite (`GET/PUT /api/user/preferences`).
  2. **Given** el usuario abre **`Mi Cocina`** y selecciona `Harina de avena`, `Huevo` y `Palta`, **When** aplica filtro, **Then** ve recetas ordenadas por % de coincidencia indicando ingredientes faltantes, en `< 100 ms` y con costo `$0`.
  3. **Given** el usuario abre una receta de pan o queque (ej. *Marraqueta Sin Gluten* o *Queque de Naranja Sin Azúcar*) y toca `"Ver Plan B"` en una harina o endulzante, **Then** ve la equivalencia exacta en supermercados chilenos y el consejo anti-fallo (hidratación / temperatura para alulosa-tagatosa / congelado).
  4. **Given** un usuario `esencial` ve una receta etiquetada como `completo` o `vip` (ej. *Colección Queques VIP*), **Then** ve su tarjeta con candado elegante y CTA limpio para subir de plan sin romper el catálogo.

### US-4 — Menú Semanal Completo (5 Comidas) + Lista del Súper + Descarga/Impresión PDF (Priority: P1)
Desde la pestaña **`Menú & Súper`**, usuarios de plan **`completo` o `vip`** arman su semana (5 o 7 días) cubriendo las 5 comidas del día (`Desayuno`, `Almuerzo`, `Once`, `Cena`, `Postre/Snack`), ya sea tocando **"Armar semana automática"** (respetando su perfil de onboarding) o eligiendo manualmente cada casilla, con persistencia en SQLite. Con 1 clic envían los ingredientes consolidados de la semana a su **Lista del Súper** (con casillas por pasillo). Además:
- **Descarga / Impresión PDF individual y de Menú:** Todo usuario desde **`esencial`** puede descargar/imprimir en hoja limpia PDF cualquier receta abierta (con porciones recalculadas), y en **`completo`/`vip`** puede imprimir el Menú Semanal completo.
- **Pack PDFs Imprimibles (`vip`):** En **`vip`**, el usuario accede a los PDFs curados listos para descargar e imprimir por categoría (incluyendo Guía de Harinas para el refrigerador y Colección de Queques).

- **Acceptance Scenarios:**
  1. **Given** un usuario `completo` o `vip` genera o edita su Menú Semanal de 5 comidas y recarga la página, **When** vuelve a `Menú & Súper`, **Then** el menú persiste desde SQLite (`GET/PUT /api/user/meal-plan`).
  2. **Given** el usuario pulsa `"Pasar menú a Lista del Súper"`, **When** abre la Lista del Súper, **Then** los ingredientes repetidos aparecen consolidados por categoría con checkboxes funcionales.
  3. **Given** un usuario `esencial` intenta usar el Menú Semanal completo, **Then** ve la vista previa bloqueada con candado limpio y opción directa de upgrade a Plan Completo (`$7.700`).

### US-5 — Mi Libreta de Control Diario (Bitácora Personal Segura) (Priority: P1)
Desde la pestaña **`Mi Libreta`** (disponible en **`completo` y `vip`**), el usuario lleva su libreta diaria simple y armónica:
- Registra una nueva entrada con **fecha y hora automática** (editable), **medición numérica de azúcar/glucosa** (ej. `mg/dL`, momento: *Ayunas / Antes de comer / Después de comer / Otro*), **etiqueta de estado (`Baja` / `Normal` / `Alta`)**, **cómo se sintió del estómago** (*Liviano / Normal / Hinchado*) y **nota breve para control**.
- Visualiza su historial cronológico ordenado, con indicador claro respecto a su registro anterior (**Subió ↑ / Bajó ↓ / Igual =**) y filtro rápido (`Últimos 7 días / 30 días / Todo`).
- **Exclusivo `vip`:** Botón **"Enviar resumen por WhatsApp"** (genera texto limpio con los últimos 7 días listo para compartir con médico o familia) y **"Imprimir / Guardar PDF para control"**.
- **Regla de seguridad obligatoria:** Aviso visible permanente (*"Registro personal de seguimiento para llevar a tu control médico. Esta herramienta no calcula dosis de insulina ni reemplaza indicaciones de tu doctor."*).

- **Acceptance Scenarios:**
  1. **Given** un usuario `completo` o `vip` registra un valor en `Mi Libreta`, **When** guarda, **Then** se almacena en SQLite aislado bajo su `access_code_id` (`POST /api/user/wellness-logs`), calcula la comparación vs. el registro anterior (Subió / Bajó / Igual) y persiste al recargar.
  2. **Given** un usuario intenta guardar un valor vacío o fuera de rango absurdo (ej. negativo o `> 999`), **When** envía, **Then** recibe validación clara en español sin guardar basura ni colgarse.
  3. **Given** un usuario `vip` pulsa `"Enviar resumen por WhatsApp"`, **When** se genera el resumen, **Then** construye un mensaje limpio con fechas, horas, mediciones y notas de los últimos 7 días listo para enviar, sin exponer datos de otros códigos.

---

## 3. Reglas de Meta Ads, Entrega Gratuita y Edge Cases

- **Regalo WhatsApp (fuera de esta app, coordinado con Oferta Pack CRM):** PDF estático de **8 recetas reales** (combinado de todas las categorías, sin llamarlo *"muestra"* ni *"prueba"*) generado/alojado en `mesa-sana/docs/regalo-whatsapp/` o servido como asset limpio.
- **Idioma y localización:** 100% español chileno natural (`marraqueta`, `hallulla`, `pan amasado`, `once`, `queque`, `súper`, `alulosa`, `tagatosa`).
- **Impresión / PDF a `$0`:** Uso de vista/componente de impresión limpio (`@media print` + `window.print()` con hoja Carta/A4 estilizada y sin barras UI) y archivos PDF estáticos livianos para el Pack VIP y el Regalo WhatsApp (0 generación pesada en servidor por clic).
- **Edge cases cubiertos:** código inválido/expirado/revocado, recarga offline parcial con cache PWA (`sw.js`), escalado limpio de fracciones (`0.5`, `1/2`), aislamiento estricto de registros de Mi Libreta entre usuarios.
