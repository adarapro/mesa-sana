# Adaptación a DeepSeek Harness (DSH)

Auditoría del starter original (construido para **Claude Code**) y registro de lo que se cambió
para que funcione de forma nativa en **DSH**. Fecha de la adaptación: 2026-11-29.

## 1. Qué había (inventario)

| Zona | Contenido | Naturaleza |
|---|---|---|
| `CLAUDE.md` | Contrato de trabajo: SDD, Modo Objetivo/Loop SDD, Definición de Hecho REFORZADA, credenciales, memoria, 3 agentes | Metodología (evergreen) |
| `.specify/` | Motor Spec Kit 0.9.0: plantillas spec/plan/tasks/checklist, scripts PowerShell, extensiones `git` y `agent-context`, workflows, `feature.json`, `init-options.json` | Motor SDD, agnóstico de agente |
| `.claude/skills/` | 19 skills: 15 `speckit-*`, `loop-sdd`, `agentic-microservice-deployer` (externa, lock en `skills-lock.json`), 2 de nicho WhatsApp/Meta | Prompts + scripts |
| `.claude/agents/` | `deploy-ops.md`, `public-site-builder.md` (frontmatter Claude: `name`, `description`, `model`, `memory: project`) | Subagentes de Claude Code |
| `.claude/agent-memory/` | `MEMORY.md` vacíos por agente | Memoria de proyecto (versionada) |
| `docs/` | getting-started, sdd-workflow, three-agent-architecture, mcp-setup | Documentación |
| `.mcp.json` / `.mcp.json.example` | Playwright + GitHub en formato Claude Code | Config MCP |
| `specs/` | Solo `README.md` | Aterrizaje de features |
| `.env.example`, `.gitignore`, `LICENSE`, `README.md` | Higiene de secretos y presentación | Soporte |

**Estado**: no había repo git (`git init` pendiente) y `.specify/feature.json` apuntaba a
`specs/012-whatsapp-templates`, una feature que ya no existe.

## 2. Qué NO sobrevive el salto a DSH

| Mecanismo de Claude Code | Situación en DSH | Decisión |
|---|---|---|
| `CLAUDE.md` como contrato | DSH **sí** carga `CLAUDE.md` y `AGENTS.md` (`@deepseek-ai/dsh-agent-instructions`), pero duplicar el contenido lo mete dos veces en contexto | `AGENTS.md` canónico + `CLAUDE.md` de 7 líneas como puente |
| `.claude/skills/` | El proveedor de skills de DSH **no escanea `.claude/`**; escanea `.dsh/skills` (rank 100), `.agents/skills` (200), `~/.dsh/skills` (400) | Movidas a `.dsh/skills/` (descubrimiento automático, verificado en vivo) |
| `.claude/agents/*.md` + `subagent_type` | DSH delega con `subagent` / `subagent_fork` y un **prompt**; no hay registro de subagentes con nombre | Convertidos en **briefs** en `.dsh/agents/` que el orquestador pasa como prompt |
| `memory: project` del subagente | DSH no persiste memoria de hijos; no hay carga automática de `memory/` | Memoria en `.dsh/agent-memory/<rol>/`; la lee y la escribe el orquestador |
| Slash commands `/speckit-*` | DSH expone skills por catálogo (`skill`) | Convención documentada: `/speckit-x` ⇒ skill `speckit-x` |
| Hooks (`EXECUTE_COMMAND`) | `.specify/extensions.yml` es un mecanismo de hook executor de Claude Code; DSH no lo ejecuta | Regla en `AGENTS.md`: ignorar el bloque y ejecutar el equivalente con `pwsh` |
| `$ARGUMENTS` en las skills | DSH no sustituye variables en el cuerpo de la skill | Bloque "Entrada" reescrito en 12 skills |
| `.mcp.json` | DSH gestiona MCP con `@deepseek-ai/dsh-mcp-manager` (settings/profile) o bundles MCP; no lee `.mcp.json` | `docs/mcp-setup.md` reescrito; `.mcp.json` reducido a referencia histórica |
| `Bash`, `Read`, `Agent`, `TodoWrite`, `WebFetch` | Nombres distintos en DSH | Tabla de equivalencias en `AGENTS.md` |

## 3. Qué se conservó intacto (y por qué)

- **Metodología**: Spec-Driven Development, Modo Objetivo/Loop SDD, Definición de Hecho
  REFORZADA, manejo de credenciales vía `.env` + placeholders, Principio IX.
- **Motor Spec Kit** (`.specify/`): plantillas, constitución, scripts PowerShell. Son
  agnósticos de agente; `pwsh` los corre igual. Verificado: `create-new-feature.ps1 -DryRun`
  funciona sin git.
- **Contenido de las 15 skills `speckit-*`**: son prompts, no integraciones; solo cambió el
  bloque de entrada y las rutas.
- **Skills de nicho** (`whatsapp-*`, `agentic-microservice-deployer`): conocimiento de Meta y
  de Coolify, independiente del agente.

## 4. Cambios aplicados

```
+ AGENTS.md                     contrato canónico DSH (feature activa, stack, mapa de tools,
                                agentes, skills, loop SDD, DoD, credenciales, memoria, sandbox)
~ CLAUDE.md                     puente de 7 líneas → AGENTS.md (evita contexto duplicado)
+ .dsh/README.md                capa DSH: descubrimiento, formato de skill, cómo extender
+ .dsh/agents/README.md         patrón de delegación (subagent vs subagent_fork)
~ .dsh/agents/*.md              briefs en español con fronteras duras y formato de salida
+ .dsh/skills/…                 19 skills movidas; 12 con bloque de entrada adaptado
~ .dsh/skills/loop-sdd/         reescrita con las herramientas reales de DSH
                                (create_goal, todo_write, subagent, workflow, pwsh, jobs, present)
+ docs/dsh-adaptation.md        este documento
~ docs/getting-started.md       arranque en DSH
~ docs/three-agent-architecture.md  delegación efímera con briefs
~ docs/sdd-workflow.md          loop mapeado a tools DSH
~ docs/mcp-setup.md             MCP en DSH (mcp-manager / bundle), no `.mcp.json`
~ README.md                     pilares y estructura DSH
~ .specify/extensions/agent-context/agent-context-config.yml  context_file: AGENTS.md
- .specify/feature.json         apuntaba a una feature inexistente (lo recrea speckit-specify)
- .claude/                      vacío tras el traslado
```

## 5. Verificación hecha

| Comprobación | Resultado |
|---|---|
| Descubrimiento de skills | El catálogo de la sesión pasó de 8 a 26 skills (19 movidas) en cuanto se creó `.dsh/skills` — el watcher las reconoce sin reiniciar |
| Carga de instrucciones | `AGENTS.md` se inyectó como instrucciones de workspace en el mismo turno; `CLAUDE.md` se recargó al editarlo |
| Carga real de una skill | `skill(speckit-agent-context-update)` devolvió el cuerpo y su base dir correctos |
| Frontmatter de skills | 19/19 con `---`, `name` kebab-case y `description` |
| `create-new-feature.ps1` | `-DryRun -Json` devuelve `BRANCH_NAME`, `SPEC_FILE`, `HAS_GIT=false` y no crea carpetas |
| `check-prerequisites.ps1` | Sin feature activa falla con `Feature directory not found` + `Run /speckit-specify first` (esperado y accionable) |
| `update-agent-context.ps1` | Escribe el bloque `SPECKIT START/END` en `AGENTS.md`; segunda corrida idempotente (1 bloque) |
| Referencias muertas | 0 resultados de `$ARGUMENTS`, `## User Input`, `.claude/` o `` `CLAUDE.md` `` dentro de `.dsh/skills` |
| Enlaces locales de la documentación | Todos resuelven (el placeholder `specs/NNN-nombre-feature/plan.md` se dejó como código, no como enlace) |

### Gotchas del entorno encontrados (y resueltos)

1. **No hay `pwsh.exe`** en la máquina: solo Windows PowerShell 5.1. Los docs y `AGENTS.md`
   ahora invocan los scripts directamente (`& .specify\scripts\...`) y avisan de que no se debe
   asumir `pwsh.exe`.
2. **La política de ejecución bloquea scripts sin firmar** en el proceso del tool `pwsh`
   (`... no está firmado digitalmente`). Documentado el escape:
   `powershell -NoProfile -ExecutionPolicy Bypass -File <script>.ps1`.
3. **El alias de Microsoft Store de `python3.exe`** hacía abortar
   `update-agent-context.ps1` (exit 1) porque el probe de versión corría con
   `$ErrorActionPreference = 'Stop'`. Parcheado: el probe tolera el fallo y el script ahora
   tiene un parser mínimo de reserva para su config de dos claves, así que funciona **sin**
   Python/PyYAML ni `ConvertFrom-Yaml`.

## 6. Pendientes (requieren decisión o acceso del dueño)

1. **`git init`** — sin `.git`, la raíz del proyecto para el descubrimiento de skills es el cwd
   de la sesión, y los `speckit-git-*` no tienen dónde operar.
2. **Navegador para verificación E2E de UI** — no hay MCP de navegador instalado; el Principio IX
   exige ejercer la UI. Opciones en `docs/mcp-setup.md`.
3. **`.specify/init-options.json`** dice `"ai": "claude"`, `"integration": "claude"`. Los scripts
   PowerShell no lo usan; si algún día se re-ejecuta el instalador de Spec Kit conviene
   reinstalar apuntando a `AGENTS.md`.
4. **Cuerpos de las skills `speckit-*` en inglés** mientras el contrato está en español. Se
   conservó el inglés porque son prompts largos y probados; traducirlos es trabajo aparte.
5. **Hooks automáticos** (commit tras cada fase): desactivados por diseño en DSH. Si se quieren,
   se ejecutan a mano o se convierten en pasos explícitos de `loop-sdd`.
6. **`.mcp.json` / `.mcp.json.example`**: quedan como referencia; el equivalente DSH está en
   `docs/mcp-setup.md`. Se pueden borrar cuando se confirme el MCP elegido.
