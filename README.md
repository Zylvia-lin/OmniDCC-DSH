---
description: "DeepSeek Harness (DSH) plugin wrapping OmniDCC for Houdini, Nuke, and Maya."
kind: "package-reference"
---

# dsh-omnidcc

**English** | [简体中文](README.zh-CN.md)

DeepSeek Harness (DSH) host plugin for [OmniDCC](https://github.com/Zylvia-lin/OmniDCC) — mounts OmniDCC's Houdini, Nuke, and Maya MCP servers via `@deepseek-ai/dsh-mcp-client`, registers OmniDCC's workflow skills via `@deepseek-ai/dsh-skill-filesystem`, and exposes the `/omnidcc` status command.

## Upstream-Friendly Architecture

Upstream [OmniDCC](https://github.com/Zylvia-lin/OmniDCC) is tracked untouched as a **Git submodule** at `upstream/omnidcc`. No upstream Python or skill files are forked or modified in this repository, so pulling upstream updates never produces merge conflicts.

To pull the latest upstream OmniDCC commits:

```powershell
npm run sync:upstream
npm run build
npm test
git add upstream/omnidcc LICENSE
git commit -m "chore: sync upstream omnidcc"
```

## Installation

### Prerequisites

- Node.js `>= 22.12.0`
- Python `>= 3.12` and `uv` (or an existing OmniDCC `.venv`)
- DeepSeek Harness (`0.2.2-rc.5`)
- DCC-side bridges installed via `upstream/omnidcc/scripts/Install-OmniDCC.ps1` (for Houdini / Nuke / Maya)

### Install into DSH from npm (Recommended)

#### Option 1: Install from the DSH Plugins page (UI)

1. Open DSH Desktop or Web.
2. Go to the **Plugins** page (or **Settings → Plugins**).
3. Click **Install / Add Plugin**, search for or enter `dsh-omnidcc`, and click **Install**.

#### Option 2: Install via DSH CLI

```powershell
# Install into DSH desktop profile
dsh plugin --profile desktop add dsh-omnidcc

# Or install into DSH web profile
dsh plugin --profile web add dsh-omnidcc
```

### Install from source into DSH

```powershell
git clone --recurse-submodules https://github.com/Zylvia-lin/OmniDCC-DSH.git
cd OmniDCC-DSH
npm install
npm run build

# Install into DSH desktop or web profile (use your local repo path):
dsh plugin --profile desktop add file:D:/MyScripts/OmniDCC-DSH
# or for dsh web:
dsh plugin --profile web add file:D:/MyScripts/OmniDCC-DSH
```

Restart DSH after installation. Run `/omnidcc` in chat to verify active paths, runner mode, and mounted MCP servers.

> **Tip**: If you previously added manual `mcp-fx-agent` / `mcp-fx-nuke` entries to `~/.dsh/cordis.patch.yml`, remove them to avoid duplicate MCP tool registrations.

## Configuration

All fields are optional and configurable in your DSH `cordis.patch.yml` under `id: dsh-omnidcc`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `omnidccRoot` | `string` | bundled `upstream/omnidcc` | Point to a local OmniDCC git checkout if developing upstream directly. |
| `dataRoot` | `string` | `~/.dsh/omnidcc/data` | Persistent `OMNIDCC_DATA_ROOT` (survives plugin upgrades). |
| `pythonPath` | `string` | auto-detected | Explicit Python executable. Auto-order: `<omnidccRoot>/.venv` → `~/.dsh/omnidcc/.venv` → `uv run`. |
| `uvCommand` | `string` | `"uv"` | `uv` executable used when no `.venv` exists. |
| `enableHoudini` | `boolean` | `true` | Mount `omnidcc-houdini` MCP server. |
| `enableNuke` | `boolean` | `true` | Mount `omnidcc-nuke` MCP server. |
| `enableMaya` | `boolean` | `false` | Mount `omnidcc-maya` MCP server. |
| `enableSkills` | `boolean` | `true` | Register `upstream/omnidcc/skills` into DSH `ctx.skills`. |
| `houdiniHost` | `string` | `"127.0.0.1"` | Houdini bridge host. |
| `houdiniPort` | `number` | `18186` | Houdini bridge TCP port. |
| `nukePort` | `number` | `8187` | Nuke bridge TCP port. |
| `toolCallTimeoutMs` | `number` | `3600000` | Per-tool MCP call timeout (ms). |
| `startupTimeoutMs` | `number` | `30000` | MCP startup & tool discovery timeout (ms). |
| `failOnStartupError` | `boolean` | `false` | Fail plugin activation if an MCP server fails to start. |
| `houdiniAutoLayout` | `boolean` | `false` | Sets `FXHOUDINIMCP_AUTO_LAYOUT`. |
| `autoInstallDccBridges` | `boolean` | `true` | Automatically install missing Houdini/Nuke/Maya bridges on DSH startup. |

## Source Map

| File | Responsibility |
| --- | --- |
| `src/index.ts` | Cordis host plugin entry (`name`, `inject`, `Config`, `apply`) |
| `src/config.ts` | Schemastery configuration schema, defaults, and cross-field validation |
| `src/paths.ts` | Path resolution (`omnidccRoot`, `dataRoot`, `skillsDir`) and Python/`uv` runner selection |
| `src/servers.ts` | Pure builders for `omnidcc-houdini`, `omnidcc-nuke`, and `omnidcc-maya` stdio MCP configs |
| `src/dcc-setup.ts` | Local DCC bridge status detection and installer execution |
| `src/commands.ts` | `/omnidcc` status & `/omnidcc install-dcc` slash command registration |
| `src/types.ts` | Readonly domain types shared across modules |
| `scripts/install-dcc-bridges.py` | DSH-only Houdini/Nuke/Maya bridge installer reusing upstream OmniDCC helpers |
| `scripts/sync-upstream.mjs` | One-command git submodule sync with `Zylvia-lin/OmniDCC` |
| `scripts/prepare.mjs` | Pre-build submodule & icon validation and `lib/` cleanup |
| `cordis.patch.yml` | DSH bundle patch registering `dsh-omnidcc` |
| `upstream/omnidcc/` | Upstream OmniDCC git submodule (unmodified) |

## License

MIT — see [LICENSE](LICENSE). Upstream OmniDCC third-party notices are preserved in `upstream/omnidcc/THIRD_PARTY_NOTICES.md`.
