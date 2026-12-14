# Arquitectura de agentes en DSH

El trabajo se reparte en **dos niveles**. La diferencia con el starter de Claude Code: en DSH
**no existen subagentes registrados con nombre** que se invoquen por `subagent_type`. Se delega
con `subagent` o `subagent_fork` y un **prompt autocontenido**; el "rol" es un archivo de brief
que el orquestador copia en ese prompt.

```
┌───────────────────────────────────────────────────────────────────┐
│  ORQUESTADOR = la sesión raíz de DSH (agente `lead`)              │
│  Gobernado por: AGENTS.md  +  skill loop-sdd                      │
│  Rol: corre el loop SDD (Discover→Plan→Execute→Verify→Iterate),   │
│       decide cuándo delegar y VERIFICA lo que el hijo reporta.    │
└──────────────┬───────────────────────────────────┬────────────────┘
               │ subagent / subagent_fork          │ workflow
               ▼                                   ▼
   ┌─────────────────────────┐     ┌──────────────────────────────┐
   │ Brief: deploy-ops       │     │ Brief: public-site-builder    │
   │ .dsh/agents/            │     │ .dsh/agents/                  │
   │ deploy-ops.md           │     │ public-site-builder.md        │
   │                         │     │                               │
   │ Deploy, estado de       │     │ Páginas públicas/legales      │
   │ contenedores, logs,     │     │ (landing, privacidad,         │
   │ healthchecks, diagnós-  │     │ términos, eliminación) +      │
   │ tico de fallos.         │     │ doc de config del proveedor   │
   │ NO escribe código app.  │     │ externo (OAuth/panel).        │
   └─────────────────────────┘     └──────────────────────────────┘
```

## 1. Orquestador (la sesión raíz)

No se configura como subagente. Su "personalidad" y reglas viven en:
- [`AGENTS.md`](../AGENTS.md) — contrato: metodología, Definición de Hecho REFORZADA, Modo
  Objetivo / Loop SDD, mapa de herramientas DSH.
- skill [`loop-sdd`](../.dsh/skills/loop-sdd/SKILL.md) — el punto de entrada al loop.

Su trabajo: entender el objetivo, correr el flujo SDD, decidir cuándo delegar y verificar el
resultado **en vivo** antes de declarar "Hecho". Si el objetivo es largo, lo ancla con
`create_goal` para que la sesión siga sola entre rondas.

## 2. Briefs de delegación (`.dsh/agents/`)

Un brief **no es** un subagente registrado: es el texto que el orquestador pasa como `prompt`.
Por eso el prompt debe llevar todo lo que el hijo necesita (rutas, stack, dominio, criterios,
fragmento de memoria), porque el hijo no ve esta conversación.

| Situación | Herramienta |
|---|---|
| Tarea autocontenida (deploy, páginas legales, auditoría) | `subagent` |
| El hijo necesita el hilo ya discutido (decisiones, spec) | `subagent_fork` |
| Muchas ramas independientes del mismo tipo (>3) | `workflow` con `agent()` |

- **`deploy-ops`** — operaciones e infraestructura. Despliega, lee logs, verifica healthchecks,
  diagnostica fallos. **Nunca** escribe código de aplicación; sugiere fixes en prosa. Pensado
  para un PaaS self-hosted (Coolify de referencia) — parametrízalo a tu plataforma.
- **`public-site-builder`** — la superficie pública/legal del producto + el documento con los
  valores exactos para el panel de un proveedor externo (OAuth, pagos, API de mensajería…).
  Solo rutas públicas; lee el nicho/diseño del proyecto.

## 3. Memoria por rol

Cada rol tiene `.dsh/agent-memory/<rol>/MEMORY.md` (versionada, compartida con el equipo).

DSH **no** persiste memoria de subagentes ni la carga automáticamente. El contrato es:
1. El orquestador lee el índice y las memorias relevantes.
2. Las incluye (resumidas) en el prompt de delegación.
3. El hijo devuelve las memorias nuevas como texto; el **orquestador** las escribe.

## ¿Por qué este reparto?

- **Aislamiento de contexto**: el trabajo de deploy o de páginas legales no contamina el
  contexto del orquestador, y viceversa.
- **Fronteras de seguridad**: `deploy-ops` no toca código; `public-site-builder` no toca
  auth/BD/webhooks. Menos superficie para romper algo.
- **Verificación centralizada**: el hijo reporta, el orquestador comprueba. Un reporte no es
  evidencia.
- **Memoria especializada**: cada rol acumula su conocimiento (IDs de la plataforma, dominio
  público, modos de fallo recurrentes) sin saturar la memoria global.

## Añadir un rol nuevo

1. Crea `.dsh/agents/<rol>.md` con frontmatter `name`, `description`, `whenToUse` y el cuerpo:
   rol, fronteras duras, flujo, formato de salida, memoria.
2. Crea `.dsh/agent-memory/<rol>/MEMORY.md` (índice vacío).
3. Añádelo a la tabla de roles en `.dsh/agents/README.md` y a `AGENTS.md`.

No hay que registrar nada en el perfil de DSH: el orquestador lo descubre leyendo la carpeta.
