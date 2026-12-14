# Getting Started (DSH)

De "carpeta recién clonada" a "primera feature corriendo el loop SDD" en DeepSeek Harness.

## 0. Requisitos

- **DeepSeek Harness** abierto con esta carpeta como *workspace*.
- **PowerShell** (Windows PowerShell 5.1 o PowerShell 7) — los scripts de Spec Kit viven en
  `.specify/scripts/powershell/` y se ejecutan desde el tool `pwsh` de DSH. Si la política de
  ejecución bloquea scripts sin firmar, usa
  `powershell -NoProfile -ExecutionPolicy Bypass -File <script>.ps1`.
- **git** (recomendado: define la raíz del proyecto y habilita los `speckit-git-*`).
- Opcional: **Node.js + npx** para servidores MCP, y el stack que elijas para la app.

## 1. Haz tuyo el starter

```powershell
git init
git add -A
git commit -m "chore: SDD starter (DSH)"
```

> Sin `.git`, DSH resuelve la raíz del proyecto como el directorio de trabajo de la sesión: las
> skills se descubren igual, pero los `speckit-git-*` no tienen dónde operar.

## 2. Define tu constitución (el "qué no se negocia")

Carga la skill `speckit-constitution` (o pídelo en lenguaje natural: "define la constitución
del proyecto para …") y describe tu producto y tu nicho. Edita
[`.specify/memory/constitution.md`](../.specify/memory/constitution.md):

- **Rellena el Principio VIII** (`Foco Vertical [DEFINE-TU-NICHO]`) — es el que ancla el
  producto a un dominio concreto.
- **Ajusta o elimina** los principios I-VII que no apliquen (p. ej. borra "Multi-Tenancy" si tu
  producto es single-tenant; relaja "Self-Hosted" si aceptas servicios gestionados).
- Sube la versión y actualiza el Sync Impact Report del encabezado.

## 3. Personaliza `AGENTS.md`

Reemplaza los `[corchetes]`: nombre del proyecto, stack real (framework, BD, auth, deploy), y
deja vacío el bloque `## Feature activa` hasta tu primera feature. **No borres** las secciones
de metodología (mapa de herramientas, arquitectura de agentes, Definición de Hecho REFORZADA,
Modo Objetivo / Loop SDD) — son el núcleo evergreen.

`CLAUDE.md` no se toca: es un puente de 7 líneas hacia `AGENTS.md`.

## 4. MCP + credenciales

- Configura los servidores MCP que uses: ver [mcp-setup.md](mcp-setup.md). En DSH **no** se
  edita `.mcp.json`; se usan los *settings* del `mcp-manager` o un bundle MCP.
- Copia `.env.example` → `.env` y rellena los `REEMPLAZA_...`. `.env` está gitignored.

## 5. Tu primera feature

Dos formas equivalentes de arrancar:

**A) Modo Objetivo (recomendado).** Describe un objetivo y deja que el orquestador corra el
loop:

> "Quiero que [comportamiento observable del producto]. Déjalo funcionando y verificado."

El orquestador carga `loop-sdd`, ancla el objetivo con `create_goal` si es largo, ejecuta
Discover→Plan→Execute→Verify→Iterate y vuelve solo con evidencia o con un bloqueo real.

**B) Paso a paso.** Carga las skills en orden: `speckit-specify` → `speckit-clarify` →
`speckit-plan` → `speckit-tasks` → `speckit-analyze` → `speckit-implement`.

Cada feature crea su carpeta en [`specs/`](../specs/) (`NNN-nombre/` con `spec.md`, `plan.md`,
`tasks.md`, etc.).

## 6. Verifica antes de declarar "Hecho"

El gate técnico (typecheck + lint + build) es el piso. El techo es un **self-test de
comportamiento E2E**: ejerce el flujo real como usuario (HTTP, CLI, API o navegador vía MCP) y
prueba el camino infeliz. Lo que no puedas verificar tú, márcalo *pendiente de verificación
humana*.

## Checklist de personalización (búsqueda de placeholders)

- [ ] `AGENTS.md` — `[NOMBRE_DEL_PROYECTO]`, stack, feature activa
- [ ] `.specify/memory/constitution.md` — Principio VIII + ajustes I-VII + fechas/versión
- [ ] `LICENSE` — titular del copyright
- [ ] `.env.example` / `.env` — `REEMPLAZA_...`
- [ ] MCP — servidores que realmente uses (settings de DSH)
- [ ] Briefs (`.dsh/agents/`) — solo si tu deploy/proveedor difieren de los defaults
