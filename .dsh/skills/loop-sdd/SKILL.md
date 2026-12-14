---
name: loop-sdd
description: Ejecuta un OBJETIVO de punta a punta en modo loop autónomo sobre el flujo Spec-Driven Development de este proyecto. Úsalo cuando el dueño dé una META o resultado esperado en lugar de instrucciones paso a paso ("logra que…", "quiero que el sistema…", "implementa la feature X y déjala funcionando"), o cuando invoque explícitamente loop-sdd. Recorre Discover → Plan → Execute → Verify → Iterate, se autocorrige con sus herramientas y vuelve al dueño solo cuando el objetivo está verificado en vivo o hay un bloqueo real.
whenToUse: El humano plantea un objetivo o resultado ("deja funcionando…", "implementa y verifica…") en vez de micro-instrucciones; o pide correr el loop SDD.
---

# Loop SDD en DSH — ejecutar objetivos, no prompts

El dueño da **objetivos**; tú corres el **loop completo** y vuelves **solo al terminar o al
bloquearte de verdad**. Es `Goal → Work → Check → Repeat`, no `Ask → Answer → Stop`. El
contrato canónico vive en [`AGENTS.md`](../../../AGENTS.md) → *Modo Objetivo* y *Definición de
Hecho REFORZADA*; este skill es el punto de entrada.

## Entrada

La entrada es lo que el humano pidió en la conversación (o el argumento con el que invocó esta
skill). DSH no sustituye variables: si no hay entrada explícita, toma el último objetivo
descrito y confírmalo en una línea al empezar. Si falta algo **bloqueante** (cambia el
resultado), agrupa todas las preguntas y hazlas una sola vez con `ask_user_question`.

## Paso 0 — Fija el objetivo durable (si es largo)

Si el objetivo no cabe en un turno (varias fases, deploys, verificación E2E), crea un goal
persistido:

```
create_goal(objective: "<criterio de aceptación verificable, en una frase>")
```

El goal hace que la sesión siga sola entre rondas. Mantenlo vivo hasta que el criterio esté
verde (`update_goal` → `complete`) o haya bloqueo real (`update_goal` → `blocked`, solo tras
3 rondas con la misma condición).

## El loop

### 1. Discover
Lee el estado real **antes** de tocar nada:
- `specs/<feature>/` (spec, plan, tasks, research), `.specify/memory/constitution.md`,
  `AGENTS.md`.
- Código relevante: `glob` + `grep` para ubicar, `read` para entender.
- Memoria: `memory/MEMORY.md` y `.dsh/agent-memory/` si hay rol implicado.
- Si hay un bug: logs, jobs previos, estado del deploy.
Decide si el objetivo pide **spec nueva** (`speckit-specify` + `speckit-clarify`) o es una
corrección/extensión de algo existente.

### 2. Plan
- `todo_write` con las fases (una entrada por paso verificable, no por archivo).
- SDD cuando aplique: `speckit-plan` → `speckit-tasks` → `speckit-analyze`.
- Para fixes acotados basta un plan ligero **pero con el alcance explícito**.

### 3. Execute
- `speckit-implement`, o edición directa para fixes acotados.
- Respeta el stack y la constitución (tipos estrictos, multi-tenant si aplica, idempotencia,
  secretos cifrados, `organization_id` indexado).
- Comandos lentos (build, migraciones, deploy): `pwsh` con `run_in_background` y recoge con
  `job_output`. **No** hagas polling ciego: mientras corre, avanza otra cosa.
- Si el trabajo es paralelizable en varios frentes independientes, delega con `subagent` /
  `subagent_fork`; si son muchas ramas del mismo tipo, `workflow`.

### 4. Verify (OBLIGATORIO — lo haces tú, no el dueño)
- **Gate técnico**: typecheck + lint + build con los comandos reales del proyecto, vía `pwsh`.
- **Self-test de comportamiento E2E**: ejercita el flujo real como usuario, con la herramienta
  adecuada — HTTP (`Invoke-WebRequest`/`curl`), CLI, API, o navegador si hay MCP de navegador
  instalado (ver [`docs/mcp-setup.md`](../../../docs/mcp-setup.md)). Flujo completo, no una
  llamada aislada.
- **Camino infeliz**: input inválido, respuesta vacía, fuera de ventana, fallo del proveedor.
  Comprueba que **degrada sin colgarse**.
- **Resultado observable** con evidencia (cuerpo de la respuesta, captura, línea de log), no
  solo un 2xx ni "compila".
- Si algo no es verificable por ti (juicio visual humano, aprobación de un tercero),
  márcalo como **pendiente de verificación humana**.

### 5. Iterate
Si algo falla: diagnostica (logs, salida cruda del proveedor/LLM, el stack trace real),
corrige y **re-verifica tú**. Cada fix vuelve al loop, no a la bandeja del dueño. Sin *spin*:
si ya intentaste lo mismo dos veces, cambia de hipótesis o pide el dato que falta.

## Sostén del loop

- **Estado durable** = `tasks.md` (+ el goal y el `todo_write`). Mantenlo al día; es lo que te
  permite reanudar si se corta el contexto.
- **Memoria** = `memory/` y `.dsh/agent-memory/`. Persiste decisiones, gotchas y correcciones;
  no repitas errores aprendidos.
- **Evidencia** = lo que guardas para el reporte final: comando, salida, captura, ruta.
- **Costo** = agrupa verificaciones, no dispares deploys de más, no repitas comandos idénticos.
- **Entregables** = si produces archivos que el dueño va a abrir, ciérralos con `present`.

## Condición de paro — cuándo (y solo cuándo) volver al dueño

- ✅ **Objetivo cumplido**: criterios de aceptación verdes **en vivo**, verificados por ti, con
  evidencia. Reporta qué se logró + la evidencia + lo que quede pendiente de verificación
  humana. Cierra el goal con `update_goal` → `complete`.
- ⛔ **Bloqueo real** (única razón para interrumpir a mitad): decisión de producto ambigua que
  cambia el resultado · falta de credenciales o acceso · **acción irreversible o hacia afuera**
  que exige OK del dueño (merge a `main`, borrado destructivo, comunicación externa, gastar
  dinero/créditos) · techo de costo/tiempo acordado. Trae contexto + opciones + tu
  recomendación, no solo la pregunta.

## Nunca

- Declarar "listo" sin haber ejercido el comportamiento tú mismo.
- Delegar la prueba funcional al dueño ("lo despliego para que TÚ pruebes").
- Pedir permiso por cada paso reversible (rompe el loop).
- Emitir `EXECUTE_COMMAND` o simular hooks de Claude Code: en DSH no existen. Si una skill pide
  un hook, ejecuta el equivalente tú mismo con `pwsh`.
