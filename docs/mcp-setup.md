# MCP en DeepSeek Harness

Los servidores MCP dan al agente herramientas extra (navegador, GitHub, bases de datos, etc.).
**Ojo:** DSH **no lee `.mcp.json`** — ese archivo es de Claude Code. En DSH hay dos caminos.

## Opción A — Settings del `mcp-manager` (recomendada)

El perfil `desktop`/`web` monta `@deepseek-ai/dsh-mcp-manager`, que gobierna una flota de
servidores desde su configuración (editable en **Settings** o escribiendo el patch del perfil).

Formato de una entrada (esquema del manager):

```yaml
- id: mcp
  name: '@deepseek-ai/dsh-mcp-manager'
  inject: [credentials]
  config:
    servers:
      playwright:
        transport: stdio
        command: npx
        args: ['-y', '@playwright/mcp@latest']
      github:
        transport: stdio
        command: npx
        args: ['-y', '@modelcontextprotocol/server-github']
        env:
          GITHUB_TOKEN: '${credential:GITHUB_TOKEN}'
```

| Campo | Significado |
|---|---|
| `servers.<nombre>` | una entrada por servidor; el nombre es el `serverName` (`[A-Za-z0-9_-]{1,32}`) |
| `transport` | `stdio` (comando local) o `streamable-http` (URL remota) |
| `command` / `args` / `env` / `cwd` | solo para `stdio` |
| `url` / `headers` | solo para `streamable-http` |
| `enabled` | `false` lo desmonta sin borrar la entrada |
| `startupTimeoutMs` | presupuesto de arranque (default 30 s) |

Las credenciales se referencian como `${credential:REF}` (se resuelven desde el proveedor de
credenciales, p. ej. `$DSH_HOME/.env`) — **nunca** pegues el token en claro en la entrada.

El perfil vive en `~/.dsh/profiles/<perfil>/cordis.patch.yml`; las ediciones hechas desde
*Settings* son parciales y conservan los servidores heredados. Cambiar el `servers` del patch
**reemplaza el mapa completo**.

## Opción B — bundle MCP (configuración pura, sin código)

Un bundle de configuración instala `@deepseek-ai/dsh-mcp-client` con un servidor fijo:

```json
{ "name": "@local/dsh-mcp-playwright", "version": "1.0.0", "private": true, "type": "module",
  "dsh": { "bundle": { "patch": "./cordis.patch.yml" } } }
```

```yaml
- insert:
    - id: mcp-playwright
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: playwright
        transport: stdio
        command: npx
        args: ['-y', '@playwright/mcp@latest']
        failOnStartupError: true
```

Se instala con el `plugin_manager` (`action: install_bundle`, `target` = directorio absoluto del
bundle). Verifícalo llamando a un tool `mcp__<serverName>__<tool>`.

## Opción C — paquete experimental de navegador

`@deepseek-ai/dsh-experimental-browser-use-playwright-mcp` da herramientas de Chromium por
sesión. Requiere instalar el bundle y tener Chrome disponible; útil cuando el self-test del
Principio IX necesita conducir la UI de verdad.

## Reglas de seguridad

- **Nunca** pongas tokens en claro en una entrada de configuración: usa `${credential:VAR}` o
  `env` que lea del entorno del proceso.
- Los servidores que requieren login interactivo pueden **no** estar disponibles en ejecuciones
  headless/cron.
- Prefiere el mínimo de servidores: cada uno agranda el catálogo de herramientas y el prompt.

## ¿Y el `.mcp.json` del starter?

Queda como referencia histórica (`.mcp.json` y `.mcp.json.example`). Claude Code los usa; DSH los
ignora. Cuando confirmes tu MCP, puedes borrarlos.

## Servidores útiles para el loop SDD

| Servidor | Para qué |
|---|---|
| Playwright | Self-test de UI / navegación en la fase Verify |
| GitHub | Crear issues desde `tasks.md`, gestionar PRs |
| Postgres/SQLite | Inspeccionar la BD durante el desarrollo |
| Filesystem | Acceso acotado a rutas fuera del repo (úsalo con cuidado) |

Añade cualquier otro según tu nicho (un MCP de pagos, de tu proveedor de mensajería, etc.).
