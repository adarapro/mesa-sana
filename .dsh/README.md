# `.dsh/` — capa de trabajo para DeepSeek Harness

Esta carpeta es lo que DSH descubre y usa **sin configuración de perfil**. Equivale a lo que
el starter original tenía en `.claude/`, pero con las convenciones de DSH.

```
.dsh/
├─ skills/            # catálogo de skills (descubiertas automáticamente)
│  ├─ loop-sdd/       # punto de entrada al modo objetivo
│  ├─ speckit-*/      # flujo Spec-Driven Development
│  ├─ whatsapp-*/     # conocimiento de nicho Meta/WhatsApp
│  └─ agentic-microservice-deployer/
├─ agents/            # briefs de delegación (NO son subagentes registrados)
└─ agent-memory/      # memoria de proyecto por rol (versionada)
```

## Reglas de descubrimiento (verificadas en esta instalación)

`@deepseek-ai/dsh-skill-filesystem` escanea, en este orden de prioridad:

| Rank | Origen | Ruta |
|---|---|---|
| 100 | project-dsh | `<raíz>/.dsh/skills` |
| 200 | project-agents | `<raíz>/.agents/skills` |
| 400 | user-dsh | `~/.dsh/skills` |
| 500 | user-agents | `~/.agents/skills` |

- La raíz del proyecto es el ancestro más cercano con `.git`; **si no hay `.git`, es el
  directorio de trabajo de la sesión**. Por eso conviene `git init` (además los skills
  `speckit-git-*` lo necesitan).
- El descubrimiento es de **un solo nivel**: `<raíz>/<nombre>/SKILL.md` o
  `<raíz>/<nombre>.md`. No anides skills.
- Frontmatter obligatorio: `name` (kebab-case) y `description`. Opcionales: `whenToUse`,
  `metadata`, `user-invocable`, `disable-model-invocation`.
- Es *live*: crear, renombrar o borrar una skill aparece en el catálogo de la sesión sin
  reiniciar.
- Nombre inválido o frontmatter roto = la skill **desaparece en silencio** (con warning en el
  log del Host). Si no la ves en el catálogo, revisa el frontmatter antes que nada.

## Cómo se invoca

- El humano o el agente cargan una skill con el tool `skill` y su `name` exacto.
- Donde la documentación o una skill digan `/speckit-plan`, `/loop-sdd`, etc., la traducción
  en DSH es: cargar la skill `speckit-plan`, `loop-sdd`, etc. El contrato completo está en
  [`AGENTS.md`](../AGENTS.md).

## Agregar una skill o un brief

```powershell
# skill nueva
New-Item -ItemType Directory .dsh\skills\mi-skill
# crear .dsh\skills\mi-skill\SKILL.md con frontmatter name/description

# brief de delegación nuevo
# crear .dsh\agents\mi-rol.md con frontmatter name/description/whenToUse
```

Un **brief** (`agents/`) es texto que el orquestador lee y pasa como `prompt` a `subagent`.
No hay registro de subagentes con nombre en DSH; la identidad del hijo vive en su prompt y en
su carpeta de memoria.
