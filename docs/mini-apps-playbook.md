# Playbook Portátil: Mini Apps de Alto Margen (SDD + Funnel Hacking + Coolify)

> **Archivo autocontenido.** Puedes copiar la carpeta completa de este arnés a cualquier proyecto o IDE (`Antigravity`, `DSH`, `Claude Code`, `Codex`, `Koder`, `Flowcode`, `Cursor`) y conservarás íntegro todo el método de negocio, diseño, ingeniería, cobro y escalabilidad.

---

## 0. Regla #1 antes de programar: Funnel Hacking + Validación de Demanda

**Prohibido** inventar ideas en frío o programar antes de validar que el mercado ya está comprando la solución. Antes de correr `speckit-specify`:

1. **Meta Ads Library (evidencia de dinero real):**
   - Buscar anunciantes activos en el nicho objetivo.
   - Priorizar anuncios con **más semanas/meses activos** (rentabilidad sostenida) y **mayor cantidad de variaciones activas** (inversión real en pauta).
   - Documentar su embudo: promesa principal, ángulo creativo, ticket (*low-ticket* US\$5–\$19 / \$4.990–\$14.990 CLP), *order bumps*/bonos y mecanismo de entrega.
2. **Amazon / Best-Sellers:**
   - Identificar ebooks, guías o libros más vendidos del mismo problema y leer reseñas (especialmente de 3–4 estrellas) para detectar qué le falta al formato estático actual.
3. **Lenguaje real de clientes (YouTube incógnito + comentarios):**
   - Buscar en YouTube en ventana incógnita (`"tema "`), ordenar por **Popularidad**, copiar 30–50 comentarios reales (sin nombres) y procesarlos con el **Prompt del Cazador** abajo.
   - Distinguir **hechos reales** en comentarios de **hipótesis propias**.
4. **Salto de valor ganador:**
   - Superar el ebook/PDF competidor transformándolo en una **Mini App PWA interactiva** con **costo operativo \$0 por clic/usuario** en V1 (sin gastar tokens IA, video o audio por cada acción del cliente).

### Prompt del Cazador (lenguaje y MVP)
```text
Voy a pegar comentarios del nicho [NICHO]. Encuentra problemas concretos, preguntas frecuentes, frustraciones y oportunidades de mini apps. Distingue los hechos en los comentarios de tus hipótesis. Propón un MVP sencillo y práctico indicando qué problema resuelve en < 2 minutos desde el móvil y qué queda explícitamente fuera de la V1.

Comentarios:
[PEGA AQUÍ LOS COMENTARIOS]
```

---

## 1. Estándar "Nivel Pro" (para no construir apps básicas)

Un recetario o lista estática sirve como Piloto #1, pero para destacar como producto pagado en cualquier vertical (hábitos, finanzas, salud, mascotas, idiomas, productividad), la V1 debe elevar el valor percibido con estas piezas:

1. **Referencias visuales de Pinterest antes de UI:**
   - Curar 2–3 capturas reales (`app design`, `mobile tracker ui`) y definir nombre, paleta y logo/ícono limpio antes de codear. Prohibido el look genérico por defecto.
2. **Onboarding personalizado en 1 pantalla (3–4 preguntas):**
   - Adaptar métricas, meta diaria o plan al perfil del comprador desde el segundo 1 en lugar de mostrar la misma lista plana a todos.
3. **Progreso vivo guardado en servidor (`SQLite` / `PostgreSQL`):**
   - Rachas, checklists, historial o diagnósticos guardados por código/usuario en BD persistente (no depender solo de `localStorage`, que se pierde si cambian de navegador).
4. **Prueba Gratis enganchadora (ej. 24h) o Demo interactiva + Up-sell:**
   - Mostrar valor real dentro de la app (`2–3` funciones/ítems abiertos + candados nítidos con acceso a upgrade / Order Bump).
5. **PWA instalable real:**
   - `manifest.webmanifest`, íconos PNG (`64`, `180`, `192`, `512`), `sw.js` y banner/tutorial en 3 pasos (*"Compartir → Añadir a pantalla de inicio"*).

---

## 2. Reglas de Rendimiento Gráfico y Cloudflare (Obligatorio)

En productos visuales, las imágenes pesadas causan carga tipo "cortina" y tumban la conversión en anuncios móviles:

- **Formato obligatorio para fotos/banners/tarjetas:** **WebP optimizado** (nunca `.jpg` o `.png` crudos de `500–950 KB`).
  - **Tarjetas / ítems / bonos:** ancho máximo **`720 px`**, calidad WebP `78`, meta **`< 70–80 KB` por imagen**.
  - **Hero principal / mockups grandes:** ancho máximo **`1200 px`**, calidad WebP `82`, meta **`< 180 KB`**.
  - **Íconos PWA (`app-icon-*.png`):** mantener `.png` comprimido (paleta optimizada) por compatibilidad Android/iOS.
- **Prioridad de carga en componentes UI:**
  - Foto Hero y primeros `2–3` elementos visibles: `loading="eager"`, `decoding="async"`, `fetchPriority="high"`.
  - Resto de tarjetas, modales y grillas inferiores: `loading="lazy"`, `decoding="async"`.
- **Caché HTTP larga (`next.config.ts` / servidor):**
  - Responder `/images/:path*` con `Cache-Control: public, max-age=2592000, stale-while-revalidate=86400` (30 días).
- **Cloudflare (2 opciones listas):**
  1. **Opción 1 — Proxy CDN ("nube naranja", recomendada para subdominios/dominios de apps de consumo):** activar nube naranja únicamente en el registro DNS de la mini app con **SSL/TLS en `Full` o `Full (strict)`** y sin modo *Under Attack* (evitar pantallas de *"Verificando navegador"* ante tráfico de Meta Ads). Los CRM/webhooks quedan en nube gris aparte sin afectarse.
  2. **Opción 2 — Bucket Cloudflare R2 externo (escala multi-app):** centralizar el path de imágenes en un helper `resolveAssetUrl(path)` leyendo `NEXT_PUBLIC_IMAGES_BASE_URL` para apuntar a un bucket público (ej. `https://cdn.tudominio.com`) sin cambiar pantallas.

---

## 3. Stack Self-Hosted y Doble Pasarela de Venta

- **Arquitectura base:** **Next.js (App Router) + TypeScript estricto + Tailwind CSS + Zod + SQLite (volumen persistente `/app/data` en Coolify, migrable a PostgreSQL)**, en un solo contenedor Docker standalone con `GET /api/health`.
- **Cero costos fijos SaaS innecesarios:** la **Landing (`/`)**, la **puerta de acceso (`/acceso`)**, el **panel admin (`/admin`)** y la **Mini App (`/app`)** viven en el mismo proyecto y contenedor (no pagar Systeme.io ni builders externos cuando se despliega en VPS Coolify).

### Canal 1 · Venta Local con CRM Propio + Agente IA WhatsApp (0 % comisión)
- **Cero Zapier / cero n8n:** automatización directa entre tu **CRM propio** (arquitectura gemela basada en `adara-stands-crm` + agente IA `Nea` en Coolify, **siempre en instancia separada** de otros negocios activos como Stands NFC y verificando RAM libre del VPS antes de desplegar) y cada Mini App.
- **Un WhatsApp oficial para múltiples Mini Apps (`adOrigen`):** el webhook de Meta captura el anuncio de origen (`adOrigen`) y pasa el contexto del producto exacto al agente IA (catálogo `/productos` + `/kb`) para vender varios nichos desde una sola marca madre (ej. *Oferta Pack*).
- **Sincronía Prueba Gratis 24h + Ventana Meta 24h:**
  1. Hora 0: en vez de mandar un PDF estático, el agente envía el link `/prueba` (2–3 ítems abiertos + reloj visible 24h + candados de upgrade) — creando urgencia alineada a la **ventana libre de 24h de WhatsApp Cloud API**.
  2. Seguimiento automático (`followup-worker`): Toque 1 (`1.5–5h`) y Toque 2 (`18–22.5h`, estrictamente `< 23h30m`).
  3. Re-contacto fuera de ventana / fin de semana: **Plantilla oficial aprobada en Meta** con gancho de valor para reabrir ventana gratuita de 24h.
- **Control Anti-Comprobantes Falsos + Entrega en 1 Clic + Meta CAPI:**
  - Nunca se libera acceso automático solo porque el usuario envíe una imagen/PDF de transferencia: la IA mueve al lead a **“Comprobante por Revisar”** y escala a humano (`handoff`), pausándose sola.
  - Al confirmar el depósito en el banco, **1 clic del operador** (*Aprobar Pago y Entregar App*) ejecuta en cadena:
    1. Pasa el lead a **Ganada** (`kind = "won"`) con monto real → dispara evento **`Purchase` a Meta CAPI**.
    2. Llama `POST https://<nicho-domain>/api/crm/provision` (`Authorization: Bearer <CRM_WEBHOOK_SECRET>`) con `{ phone, tier, label, transactionId }` (idempotente por `transactionId`; si ya tenía cuenta, hace upgrade manteniendo su mismo código).
    3. Envía automáticamente por WhatsApp el código único (amarrado a los **últimos 4 dígitos** del WhatsApp + tope de dispositivos `3`/`5`), el enlace mágico `/acceso?code=XXXX` y la guía PWA de 3 pasos.

### Canal 2 · Escala Automática LATAM (Hotmart Webhook 2.0.0)
Cuando el producto escale con checkout automático, implementar `POST /api/webhooks/hotmart` respetando estas reglas:
1. Validar header `X-HOTMART-HOTTOK` contra variable secreta en servidor (`HOTMART_HOTTOK`); nunca exponer en cliente.
2. Filtrar únicamente `product.ucode` y `offer.code` autorizados.
3. Idempotencia persistida por `event_id` y `transaction_id` antes de emitir acceso o correos.
4. Matriz de eventos:
   - `PURCHASE_APPROVED`: activar acceso al instante (sin esperar `PURCHASE_COMPLETE`) + enviar link seguro de activación (nunca contraseñas en texto plano).
   - `PURCHASE_COMPLETE`: actualizar transacción sin duplicar cuentas, accesos ni correos; jamás reactivar accesos revocados.
   - `PURCHASE_REFUNDED` y `PURCHASE_CHARGEBACK`: revocar el acceso ligado a esa transacción sin borrar la cuenta ni otros derechos válidos.
   - `PURCHASE_CANCELED`: no conceder acceso; no afectar compras válidas previas.
   - `SUBSCRIPTION_CANCELLATION` *(si hay suscripción)*: detener renovaciones futuras conservando acceso hasta el fin del período ya pagado + verificar expiración en servidor.

---

## 4. Embudo Final, Mockups y Testeo en Meta Ads

1. **Mockups reales obligatorios:** capturar la app real funcionando en móvil (`390×844`) y desktop, y montar sobre dispositivo limpio (fondo transparente, sin inventar funciones inexistentes). Optimizar a WebP antes de subir a la landing.
2. **Condiciones explícitas en Landing:** precio total, qué incluye exactamente cada nivel/bump, duración/actualizaciones de la licencia, garantía y canal de soporte real.
3. **Medición + Pauta:**
   - Instalar **Meta Pixel** tanto en la Landing (`/`) como en el checkout (o CAPI `Purchase` desde tu CRM al aprobar pago) y validar con **Meta Pixel Helper**.
   - Campañas con objetivo **Ventas / Interacción → Mensajes a WhatsApp** (CAPI `Purchase` desde tu CRM al aprobar pago), estructura **ABO 1-a-1** (`1 campaña → N conjuntos abiertos idénticos → 1 anuncio por conjunto`) para forzar presupuesto parejo sin sesgo temprano del algoritmo; dejar correr **48–72 horas** antes de apagar perdedores y escalar ganadores en ABO o CBO.
   - **Dos tandas de creativos visuales (`9:16`) para comparar 1-a-1:**
     - **Tanda A (Story resultado puro):** sticker `PREGUNTAS` arriba + fotografía realista de resultado/uso cotidiano al centro + bloque comercial abajo (máximo **4 bloques cortos**: Titular, Subtítulo, Nombre exacto del producto y CTA pill). Todo detalle secundario (bonos, listas, guías) va en el **Texto Principal y Descripción de Meta Ads**.
     - **Tanda B (Story / Reel con App por dentro):** integrar captura/grabación real móvil (`390×844`) de la Mini App para demostrar interactividad real frente a PDFs estáticos.
   - **Reglas de calidad en creativos `9:16`:** respetar zonas seguras de Stories/Reels (`~14%` superior libre y `~20%` inferior libre para botones nativos de Meta), mantener **100% de coherencia en el nombre exacto del producto** entre imagen, copy y WhatsApp, y verificar que cada promesa numérica o de tiempo sea literalmente cierta.
   - Presupuesto inicial de testeo: `0.5×` a `1×` el precio del producto por conjunto/día; iterar **1 variable por vez**.
