# El flujo SDD (Spec-Driven Development) en DSH

La regla de oro: **specs antes de código**. Ninguna feature se implementa sin una
especificación previa que describa el **comportamiento observable**, no la implementación.

## El flujo Spec Kit

```
specify → clarify → plan → tasks → analyze → implement
```

| Paso | Skill (invocar con el tool `skill`) | Produce |
|---|---|---|
| Especificar | `speckit-specify` | `spec.md` (qué y por qué, sin cómo) |
| Aclarar | `speckit-clarify` | preguntas resueltas, encodadas en el spec |
| Planear | `speckit-plan` | `plan.md` + research/data-model/contracts/quickstart |
| Tareas | `speckit-tasks` | `tasks.md` (dependency-ordered) |
| Analizar | `speckit-analyze` | chequeo de consistencia entre spec/plan/tasks |
| Implementar | `speckit-implement` | el código, tarea por tarea |

Apoyos: `speckit-checklist`, `speckit-constitution`, `speckit-taskstoissues`, y los
`speckit-git-*` (feature branch, commit, init, remote, validate).

Cada feature vive en `specs/NNN-nombre/`. El `tasks.md` es tu **estado durable**: si se corta el
contexto, reanudas desde ahí.

### Convenciones de DSH

- Donde esta documentación diga `/speckit-plan`, en DSH eso es **cargar la skill**
  `speckit-plan`. No hay comandos de usuario con ese nombre.
- Las skills de Spec Kit traen un bloque de *Extension Hooks* heredado de Claude Code
  (`EXECUTE_COMMAND`). **No se emite**: `.specify/extensions.yml` no se ejecuta solo en DSH. Si
  el hook aporta valor (p. ej. commit automático), se corre a mano con `pwsh`.
- Los scripts de `.specify/scripts/powershell/` se invocan con `pwsh` (`create-new-feature.ps1`
  crea el directorio y el `spec.md`; sin git avisa y salta la rama).

## El Loop SDD (modo Objetivo)

Cuando das un **objetivo** en vez de micro-prompts, el orquestador corre este loop de forma
autónoma (skill `loop-sdd`) y vuelve a ti **solo** al verificar en vivo o al bloquearse:

```
        ┌─────────────────────────────────────────────┐
        │                                             ▼
   Discover ──► Plan ──► Execute ──► Verify ──► (¿verde?)
   (lee spec/   (todo_    (implement) (gate +     │  no → Iterate ┐
    código/     write,                self-test    │               │
    memoria,    speckit-              E2E +        │ sí            │
    logs)       plan)                 camino       ▼               │
                                      infeliz)   ✅ Hecho          │
                                                                   │
        ◄─────────────────── diagnostica y corrige ───────────────┘
```

- **Discover** — Lee el estado real. Agrupa TODAS las preguntas bloqueantes y hazlas UNA vez
  (`ask_user_question`). Si puedes resolver con defaults sensatos o leyendo el código, no
  preguntes.
- **Plan / Execute** — Spec Kit como arriba; `todo_write` para el plan visible y `create_goal`
  si el objetivo dura varias rondas.
- **Verify (obligatorio, lo hace el orquestador)** — gate técnico **y** self-test de
  comportamiento E2E + camino infeliz. Evidencia observable, no un 2xx.
- **Iterate** — cada fix vuelve al loop, no a la bandeja del dueño. Sin *spin*.

### Condición de paro

- ✅ Objetivo verde **en vivo**, verificado por el agente, con evidencia.
- ⛔ Bloqueo real: decisión de producto ambigua · falta de credenciales/acceso · acción
  irreversible o hacia afuera (merge a `main`, borrado, comunicación externa, gastar dinero) ·
  techo de costo/tiempo.

Ver la *Definición de Hecho REFORZADA* y *Modo Objetivo — Loop SDD* en
[`AGENTS.md`](../AGENTS.md).
