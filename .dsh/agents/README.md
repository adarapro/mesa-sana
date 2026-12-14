# Briefs de delegación

Un archivo aquí **no es un subagente registrado**. En DSH no hay agentes con nombre que se
invoquen por `subagent_type`: se delega con el tool `subagent` (hijo nuevo, contexto limpio) o
`subagent_fork` (hijo sembrado con el historial de esta conversación), y el hijo recibe un
`prompt` autocontenido.

Por eso cada archivo de esta carpeta es un **brief**: el rol, las fronteras duras y el formato
de salida que el orquestador copia en el prompt de la delegación.

## Patrón de uso

```
1. El orquestador lee .dsh/agents/<rol>.md y .dsh/agent-memory/<rol>/MEMORY.md
2. Llama subagent con:
     description: "<3-5 palabras>"
     prompt: "<cuerpo del brief> + OBJETIVO CONCRETO + datos del proyecto + índice de memoria"
3. El hijo devuelve un reporte; el orquestador verifica en vivo lo que reporte
4. Las memorias nuevas que el hijo proponga se escriben desde el orquestador
```

`subagent` vs `subagent_fork`:

| Situación | Tool |
|---|---|
| Tarea autocontenida (deploy, páginas legales, auditoría de un directorio) | `subagent` |
| El hijo necesita el hilo de la conversación (decisiones ya tomadas, spec discutida) | `subagent_fork` |
| Muchas ramas independientes del mismo tipo (>3) | `workflow` con `agent()` |

## Reglas

- **Autocontenido**: el hijo no ve esta conversación. Todo lo que necesite (rutas, dominio,
  stack, criterios de aceptación) va en el prompt.
- **Fronteras explícitas**: cada brief declara qué NO hace. Repítelo en el prompt.
- **Verificación en el orquestador**: el reporte del hijo es una afirmación, no evidencia. Lo
  que sea verificable se re-verifica (healthcheck, build, HTTP, lectura del archivo).
- **Memoria**: el hijo propone, el orquestador escribe. Un subagente no persiste nada.

## Roles disponibles

| Rol | Para qué |
|---|---|
| [`deploy-ops`](deploy-ops.md) | Deploy, estado de contenedores, logs, healthchecks, diagnóstico. No escribe código de app. |
| [`public-site-builder`](public-site-builder.md) | Landing + páginas legales + valores exactos para el panel de un proveedor externo. Solo rutas públicas. |
