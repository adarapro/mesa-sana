# SDD Starter para DeepSeek Harness

Andamiaje **evergreen** para arrancar cualquier proyecto trabajando con **DeepSeek Harness (DSH)**
bajo **Spec-Driven Development (SDD)**. No es un boilerplate de aplicación: es el *cómo se
construye con un agente* — la metodología, los agentes, las skills y el MCP — listo para montar
encima el stack y el nicho que quieras (p. ej. un SaaS de mensajería WhatsApp para clínicas,
restaurantes, talleres, etc.).

> **Origen.** Este starter nació para Claude Code y se adaptó a DSH: `AGENTS.md` es el contrato
> canónico, las skills viven en `.dsh/skills/` y los agentes son *briefs* de delegación en
> `.dsh/agents/`. El detalle del traslado, con lo que se conservó y lo que cambió, está en
> [docs/dsh-adaptation.md](docs/dsh-adaptation.md).

## Qué ES y qué NO es

| ES | NO es |
|---|---|
| El motor de metodología SDD / Spec Kit | Un boilerplate de SaaS (no trae `src/`, ORM, auth…) |
| La arquitectura de agentes para DSH | Código de aplicación de ningún nicho |
| Las skills (`speckit-*`, `loop-sdd`, deploy) | Una app desplegable tal cual |
| La guía de MCP de DSH | Secretos ni credenciales reales |

## Los 4 pilares

1. **SDD / Spec Kit** — `.specify/` (plantillas spec/plan/tasks/constitution, scripts PowerShell,
   workflows) + las skills `speckit-*` + la constitución plantilla + `AGENTS.md`.
2. **Arquitectura de agentes** — el **orquestador** (la sesión raíz de DSH, gobernada por
   `AGENTS.md` + `loop-sdd`) que delega con `subagent`/`subagent_fork` según los **briefs** de
   `.dsh/agents/`: `deploy-ops` y `public-site-builder`. Ver
   [docs/three-agent-architecture.md](docs/three-agent-architecture.md).
3. **Skills** — en `.dsh/skills/`, descubiertas automáticamente por DSH. Ver lista abajo.
4. **MCP** — gestionado por DSH (`mcp-manager` o bundle MCP). Ver
   [docs/mcp-setup.md](docs/mcp-setup.md).

## Estructura

```
sdd-starter/
├─ AGENTS.md                  # CONTRATO canónico: metodología, tools DSH, agentes, DoD, loop
├─ CLAUDE.md                  # puente de 7 líneas → AGENTS.md (compat Claude Code)
├─ README.md                  # este archivo
├─ LICENSE                    # MIT (rellena el titular)
├─ .gitignore                 # endurecido (protege .env y secretos)
├─ .env.example               # contrato de variables con placeholders + guía inline
├─ .mcp.json(.example)        # referencia Claude Code (DSH no los lee)
├─ skills-lock.json           # versionado de skills externas (agentic-microservice-deployer)
├─ .specify/                  # motor Spec Kit (plantillas, scripts, constitución, workflows)
│   └─ memory/constitution.md # constitución plantilla (I-VII genéricos, VIII = tu nicho)
├─ .dsh/                      # capa de trabajo para DSH
│   ├─ README.md              # descubrimiento de skills, formato, cómo extender
│   ├─ skills/                # 19 skills: speckit-*, loop-sdd, whatsapp-*, deployer
│   ├─ agents/                # briefs de delegación + README del patrón
│   └─ agent-memory/          # memoria de proyecto por rol (versionada)
├─ docs/                      # getting-started, sdd-workflow, arquitectura, mcp, adaptación
└─ specs/                     # aquí aterrizan tus features (una carpeta NNN-nombre por feature)
```

## Portabilidad como Arnés (Copiar y Pegar)

Puedes copiar **esta carpeta completa** a cualquier nuevo proyecto o directorio y abrirla con **Antigravity, DSH, Claude Code, Codex, Koder o Flowcode**: todo el motor (`AGENTS.md`, `CLAUDE.md`, `.specify/`, `.dsh/skills/`, `docs/mini-apps-playbook.md`, `memory/`) viaja autocontenido sin depender de archivos externos.

## Requisitos previos

- **DeepSeek Harness** abierto con esta carpeta como workspace.
- **PowerShell 7+** (`pwsh`) — los scripts de Spec Kit están en PS.
- **git** — recomendado (define la raíz del proyecto y habilita los `speckit-git-*`).
- Opcional: **Node.js + npx** para MCP, y el stack que elijas para la app.

## Arranque en 5 pasos

1. **Copia y renombra** esta carpeta para tu proyecto, e inicializa git:
   ```powershell
   git init; git add -A; git commit -m "chore: SDD starter"
   ```
2. **Define la constitución**: carga la skill `speckit-constitution` y describe tu producto +
   nicho. Rellena el Principio VIII y ajusta I-VII (ver
   [.specify/memory/constitution.md](.specify/memory/constitution.md)).
3. **Personaliza `AGENTS.md`**: nombre del proyecto, stack real, y borra los placeholders.
4. **Configura el MCP** que necesites (ver [docs/mcp-setup.md](docs/mcp-setup.md)) y copia
   `.env.example` → `.env` con tus credenciales.
5. **Arranca tu primera feature** describiendo un objetivo (modo Loop SDD) o cargando
   `speckit-specify`. Ver [docs/getting-started.md](docs/getting-started.md).

## Skills incluidas

**Mini Apps, Funnel Hacking & Growth**
- **`miniapp-growth-launch`**: workflow completo desde **Paso 0 (Meta Ads Library + Amazon + comentarios)**, referencias visuales Pinterest, arquitectura **Nivel Pro** (onboarding + BD + PWA), reglas **WebP `< 80 KB` + Cloudflare**, doble canal **WhatsApp + Hotmart Webhook 2.0.0**, mockups reales y deploy en Coolify. Ver detalle en [docs/mini-apps-playbook.md](docs/mini-apps-playbook.md).

**Metodología SDD**
- **`speckit-*`** (15): el flujo SDD completo — `specify`, `clarify`, `plan`, `tasks`, `analyze`,
  `implement`, `checklist`, `constitution`, `taskstoissues`, `agent-context-update`, más los
  `git-*`.
- **`loop-sdd`**: ejecutar **objetivos** de punta a punta en loop autónomo
  (Discover→Plan→Execute→Verify→Iterate) con las herramientas de DSH (`create_goal`,
  `todo_write`, `subagent`, `workflow`, `pwsh`, `present`).

**Deploy**
- **`agentic-microservice-deployer`**: deploy a un PaaS self-hosted (Coolify de referencia),
  usada por el brief `deploy-ops`.

**Integración Meta / WhatsApp** (el backbone agnóstico de nicho del producto)
- **`whatsapp-saas-meta-infra`**: construir la infraestructura — Embedded Signup, OAuth
  callbacks, verificación de webhooks, status de mensajes, data deletion / deauthorize,
  persistencia. Cada cliente conecta SU cuenta de WhatsApp Business.
- **`whatsapp-meta-app-review`**: pasar el App Review de Meta —
  `whatsapp_business_management` / `whatsapp_business_messaging`, guion de screencast, patrones
  de rechazo, flujo review-only.

> Nota: las *referencias* de estas dos skills usan **Supabase/Vercel** como ejemplo de stack. El
> conocimiento de Meta (Embedded Signup, webhooks, App Review) es independiente del stack;
> adapta los ejemplos de persistencia/deploy a tu stack real (el starter apunta a Postgres
> self-hosted + Coolify).

## Cómo trabajar (resumen)

- **Da objetivos, no micro-prompts.** El orquestador corre el loop SDD y vuelve solo cuando el
  objetivo está verificado en vivo o hay un bloqueo real.
- **"Hecho" = verificado por el agente**, no "debería funcionar": typecheck + lint + build **y**
  un self-test de comportamiento E2E. Ver la *Definición de Hecho REFORZADA* en `AGENTS.md`.
- **Specs antes de código.** Toda feature pasa por specify → plan → tasks → implement.
- **Slash commands**: donde veas `/speckit-x`, en DSH se carga la skill `speckit-x`.

## Personalización

Busca y reemplaza los placeholders `[entre corchetes]` y los marcadores
`REEMPLAZA_...`: `AGENTS.md`, `.specify/memory/constitution.md`, `LICENSE`, `.env.example`.
`CLAUDE.md` no lleva placeholders (es un puente). Los dos briefs están escritos para **leer del
proyecto** (no asumen nicho), así que funcionan sin tocarlos; ajústalos si tu plataforma de
deploy o tu proveedor externo difieren.

## Licencia

MIT — ver [LICENSE](LICENSE) (rellena el titular del copyright).
