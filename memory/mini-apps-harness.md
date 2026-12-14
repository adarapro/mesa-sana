---
name: mini-apps-harness
description: Reglas permanentes de Funnel Hacking, Mini Apps Nivel Pro, WebP/Cloudflare y doble canal WhatsApp/Hotmart conectadas al arnés SDD.
type: project
---

Este arnés combina **Spec-Driven Development (SDD)** con nuestra metodología propia de **Mini Apps comerciales** (ver [docs/mini-apps-playbook.md](../docs/mini-apps-playbook.md)).

## Principios operativos cerrados
1. **Funnel Hacking antes de `specify` + Registro obligatorio:** toda nueva mini app parte validando anunciantes activos en **Meta Ads Library** (país objetivo y `ALL` todo el mundo: anuncios más antiguos y con más variaciones) y **Amazon Best-Sellers** + lenguaje real de comentarios (*Prompt del Cazador*). **Regla de registro:** guardar siempre toda la data extraída (página, ID, URLs de biblioteca, fechas de inicio, variaciones, hooks, copies completos, títulos, CTAs y formatos) en `docs/funnel-hacking-<competidor>.md` dentro de la carpeta del proyecto antes de crear anuncios o redactar specs.
2. **Salto a Nivel Pro + Costo \$0 en V1:** evitar catálogos meramente pasivos; priorizar **onboarding corto (1 pantalla)**, **progreso persistido por usuario en BD**, **PWA instalable** y cero consumo de APIs pagas por interacción en V1.
3. **Estándar Gráfico WebP + Cloudflare:** fotos de ítems `<= 720 px` (`< 80 KB`), hero `<= 1200 px` (`< 180 KB`), `fetchPriority="high"` arriba + `loading="lazy"` abajo, `Cache-Control` 30 días, helper `resolveAssetUrl` (`NEXT_PUBLIC_IMAGES_BASE_URL`), nube naranja Cloudflare solo en dominio app (`SSL Full`, sin *Under Attack*).
4. **Doble canal self-hosted en Coolify:** Landing (`/`), puerta `/acceso`, `/admin` y Mini App (`/app`) corren en el mismo contenedor Next.js + SQLite (`/app/data`). Fase 1 local usa **CRM propio + Agente IA WhatsApp**; Fase 2 LATAM usa **`POST /api/webhooks/hotmart`** (Webhook 2.0.0 idempotente).
5. **Ecosistema CRM + Agente WhatsApp (Cero Zapier/n8n):** instancia gemela separada de Stands NFC (verificando RAM VPS primero), atención multi-nicho con 1 WhatsApp vía `adOrigen`, **Prueba 24h sincronizada** con ventana Meta 24h (`followup-worker` `< 23h30m` + Plantilla Meta fuera de ventana), **Anti-Comprobantes Falsos** (`Comprobante por Revisar` → humano confirma abono → 1 clic dispara **Meta CAPI `Purchase`** + **`POST /api/crm/provision`** + entrega por WhatsApp con últimos 4 dígitos + guía PWA).
6. **Estándar de Pauta y Creativos Meta Ads (ABO 1-a-1):** testeo inicial con **1 conjunto abierto = 1 anuncio** (sin tocar por 48–72h) comparando **Tanda A (Story 9:16 de resultado puro con sticker Pregunta)** vs **Tanda B (mostrando la App real por dentro)**. En creativos `9:16`: respetar **Safe Zones** (`~14%` arriba / `~20%` abajo libres), máximo **4 bloques cortos de texto** dentro de la imagen (detalles y bonos van en Texto Principal/Descripción), **nombre exacto del producto 100% consistente** con el embudo de WhatsApp y **promesas numéricas verificables**.
7. **Skill de entrada para nuevas Mini Apps:** usar `skill(miniapp-growth-launch)` junto a `loop-sdd` y `speckit-*`.
