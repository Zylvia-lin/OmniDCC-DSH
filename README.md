---
description: "DeepSeek Harness (DSH) plugin for OmniDCC — self-iterating local MCP workbench and workflow skills for Houdini, Nuke, and Maya."
kind: "package-reference"
---

# OmniDCC for DeepSeek Harness (`dsh-omnidcc`)

**English** | [简体中文](README.zh-CN.md)

The official **DeepSeek Harness (DSH) plugin** for [OmniDCC](https://github.com/Zylvia-lin/OmniDCC) — a local **Model Context Protocol (MCP) server** and AI production workbench for **SideFX Houdini, Foundry Nuke, and Autodesk Maya**. Connect DSH directly to your local DCC apps for VFX, compositing, lighting, and rendering, while continuously distilling reusable production rules and studio knowledge.

> **Local Knowledge Base & Cold-Start Expectation**: All learned conventions, production recipes, and compiled module manuals live **strictly on your local machine** (`~/.dsh/omnidcc/data` by default, preserved across plugin upgrades). **OmniDCC does not ship with pre-populated knowledge data.** Out of the box, it behaves like a standard DCC MCP tool—it gets progressively better as you use it over time, provide feedback, and build up your own local knowledge base (periodically consolidated with Dream).

## Key Features

- **Houdini FX (`omnidcc-houdini`)**: Powered by `fxhoudinimcp` for SOP/DOP/VEX node graph construction, parameter tuning, `$HIP` path & File Cache guardrails, and native single-frame Render View inspection.
- **Nuke Compositing (`omnidcc-nuke`)**: Standalone MCP server with multi-window session discovery and switching, node graph & tree layout automation, multi-exposure Viewer capture, and cross-DCC upstream render issue reporting.
- **Maya Lighting & Rendering (`omnidcc-maya`)**: Explicit session binding for Arnold and Redshift lights, HDRI setup, light linking, and single-frame rendering, compatible with both Python 2 and Python 3 bridges.
- **Gated Production Workflow**: Task gates lock the target scene path and session port, require reading studio rules and submitting a plan before scene modifications, and enforce structural + visual verification before sign-off.
- **Persistent Production Knowledge**: Distills personal conventions, reusable look-dev/FX recipes, and troubleshooting lessons into lightweight memory and auto-compiled module manuals—without storing project files, textures, or screenshots.
- **Optional FX Template Integration (FX only)**: Connects to [FX Template](https://github.com/Zylvia-lin/FX-Template) to search published Houdini FX scenes and HDA templates by keyword or tag directly in chat.
- **Zero-Config DSH Integration**: Automatically mounts OmniDCC's MCP servers, registers all workflow skills, installs missing DCC bridges on startup, and provides `/omnidcc` status & `/omnidcc install-dcc` slash commands.

## Supported Software

Primary installation targets **Windows + DeepSeek Harness (`0.2.2-rc.5`)**. Prerequisites: Node.js `>= 22.12.0`, Python `>= 3.12`, `uv` (or an existing OmniDCC `.venv`), and licensed copies of the target DCC applications:

| Software / Entrypoint | Default Bridge Port | Notes |
| --- | --- | --- |
| Houdini / `omnidcc-houdini` | `18186` | Requires Houdini launched at least once (verified on 20.0.751 / 22.0.466) |
| Nuke / `omnidcc-nuke` | `8187` | Requires Nuke 11.0+; auto-assigns ports across multiple windows |
| Maya / `omnidcc-maya` | `18770..18789` | Optional (`enableMaya: true`); supports Arnold / Redshift and Python 2 / 3 |

## Installation

### Option 1: Install from the DSH Plugins page (Recommended)

1. Open DSH Desktop or Web.
2. Go to the **Plugins** page (or **Settings → Plugins**).
3. Click **Install / Add Plugin**, search for or enter `dsh-omnidcc`, and click **Install**.

### Option 2: Install via DSH CLI

```powershell
# Install into DSH desktop profile
dsh plugin --profile desktop add dsh-omnidcc

# Or install into DSH web profile
dsh plugin --profile web add dsh-omnidcc
```

### Option 3: Install from source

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

### Start Collaborating

Restart DSH and your DCC apps after installation. Run `/omnidcc` in chat to verify active paths, runner mode, and mounted MCP servers, then prompt:

> Use omnidcc. First check the Houdini and Nuke connections and read production rules and existing memory. Project: "DemoProject", shot: sh010.

> **Tip**: If you previously added manual `mcp-fx-agent` / `mcp-fx-nuke` entries to `~/.dsh/cordis.patch.yml`, remove them to avoid duplicate MCP tool registrations.

### Knowledge Consolidation (Dream)

As knowledge accumulates, run the **Dream** consolidation workflow (`omnidcc_dream_memory`, `preview` then `apply`) to merge duplicates, resolve conflicts, and rebuild module manuals. **OmniDCC never runs Dream automatically in the background**—trigger it manually in chat (e.g., `"Run OmniDCC Dream consolidation"`).

## Configuration

All fields are optional and configurable in DSH Plugin Settings or `cordis.patch.yml` under `id: dsh-omnidcc`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `omnidccRoot` | `string` | bundled `upstream/omnidcc` | Point to a local OmniDCC git checkout if developing upstream directly. |
| `dataRoot` | `string` | `~/.dsh/omnidcc/data` | Persistent `OMNIDCC_DATA_ROOT` (survives plugin upgrades). |
| `pythonPath` | `string` | auto-detected | Explicit Python executable. Auto-order: `<omnidccRoot>/.venv` → `~/.dsh/omnidcc/.venv` → `uv run`. |
| `uvCommand` | `string` | `"uv"` | `uv` executable used when no `.venv` exists. |
| `enableHoudini` | `boolean` | `true` | Mount `omnidcc-houdini` MCP server. |
| `enableNuke` | `boolean` | `true` | Mount `omnidcc-nuke` MCP server. |
| `enableMaya` | `boolean` | `false` | Mount `omnidcc-maya` MCP server. |
| `enableSkills` | `boolean` | `true` | Register OmniDCC workflow skills into DSH. |
| `houdiniHost` | `string` | `"127.0.0.1"` | Houdini bridge host. |
| `houdiniPort` | `number` | `18186` | Houdini bridge TCP port. |
| `nukePort` | `number` | `8187` | Nuke bridge TCP port. |
| `toolCallTimeoutMs` | `number` | `3600000` | Per-tool MCP call timeout (ms). |
| `startupTimeoutMs` | `number` | `30000` | MCP startup & tool discovery timeout (ms). |
| `failOnStartupError` | `boolean` | `false` | Fail plugin activation if an MCP server fails to start. |
| `houdiniAutoLayout` | `boolean` | `false` | Sets `FXHOUDINIMCP_AUTO_LAYOUT`. |
| `autoInstallDccBridges` | `boolean` | `true` | Automatically install missing Houdini/Nuke/Maya bridges on DSH startup. |

## Documentation & Links

- Upstream repository: [Zylvia-lin/OmniDCC](https://github.com/Zylvia-lin/OmniDCC)
- DSH plugin repository: [Zylvia-lin/OmniDCC-DSH](https://github.com/Zylvia-lin/OmniDCC-DSH)
- Upstream Documentation Index: [OmniDCC Docs](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/en/README.md)

## License & Acknowledgments

Released under the [MIT License](LICENSE). Upstream OmniDCC third-party notices are preserved in `upstream/omnidcc/THIRD_PARTY_NOTICES.md`.

## Contact

- Author: [Zylvia-lin](https://github.com/Zylvia-lin)
- WeChat: `718422052`
- Email: [mlinchun@icloud.com](mailto:mlinchun@icloud.com)
- Issues & Feedback: [GitHub Issues](https://github.com/Zylvia-lin/OmniDCC-DSH/issues)
