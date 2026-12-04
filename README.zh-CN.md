---
description: "面向 Houdini、Nuke 与 Maya 的 OmniDCC DeepSeek Harness (DSH) 插件。"
kind: "package-reference"
---

# dsh-omnidcc

[English](README.md) | **简体中文**

[OmniDCC](https://github.com/Zylvia-lin/OmniDCC) 的 DeepSeek Harness (DSH) 宿主插件：通过 `@deepseek-ai/dsh-mcp-client` 自动挂载 Houdini、Nuke、Maya 三个 stdio MCP 服务，通过 `@deepseek-ai/dsh-skill-filesystem` 自动注册上游工作流技能（Skills），并提供 `/omnidcc` 状态诊断命令。

## 零冲突上游同步结构

本仓库将上游 [OmniDCC](https://github.com/Zylvia-lin/OmniDCC) 以 **Git Submodule** 完整保留在 `upstream/omnidcc`，不在本仓库内修改任何上游 Python 代码或技能文件。因此上游更新时**永远不会产生合并冲突**。

上游更新后，只需执行一条命令即可快速同步：

```powershell
npm run sync:upstream
npm run build
npm test
git add upstream/omnidcc LICENSE
git commit -m "chore: sync upstream omnidcc"
```

## 安装使用

### 前置要求

- Node.js `>= 22.12.0`
- Python `>= 3.12` 与 `uv`（或已有的 OmniDCC `.venv`）
- DeepSeek Harness（当前兼容并验证于 `0.2.2-rc.5`）
- DCC 侧桥接仍使用上游脚本安装：`upstream/omnidcc/scripts/Install-OmniDCC.ps1`

### 通过 DSH 从 npm 安装（推荐）

#### 方式一：在 DSH 插件页点击安装（图形界面）

1. 打开 DSH 桌面端或网页端。
2. 进入 **插件（Plugins）** 页面（或 **设置 → 插件**）。
3. 点击 **安装 / 添加插件**，搜索或输入 `dsh-omnidcc`，然后点击 **安装**。

#### 方式二：通过 DSH CLI 安装

```powershell
# 安装到 DSH 桌面端 profile
dsh plugin --profile desktop add dsh-omnidcc

# 或安装到 DSH 网页端 profile
dsh plugin --profile web add dsh-omnidcc
```

### 从源码安装到 DSH

```powershell
git clone --recurse-submodules https://github.com/Zylvia-lin/OmniDCC-DSH.git
cd OmniDCC-DSH
npm install
npm run build

# 安装到 DSH 桌面端或网页端 profile（替换为你的本地仓库路径）：
dsh plugin --profile desktop add file:D:/MyScripts/OmniDCC-DSH
# 或 dsh web：
dsh plugin --profile web add file:D:/MyScripts/OmniDCC-DSH
```

安装完成后重启 DSH，在对话中输入 `/omnidcc` 即可查看当前生效的路径、Python 运行模式以及已挂载的 MCP 服务。

> **提示**：如果此前在 `~/.dsh/cordis.patch.yml` 手动配置过 `mcp-fx-agent` / `mcp-fx-nuke`，安装本插件后请移除旧的手动条目，避免工具重复注册。

## 配置项说明

所有配置项均有默认值，可在 DSH 的 `cordis.patch.yml` 中按 `id: dsh-omnidcc` 覆盖：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `omnidccRoot` | `string` | 内置 `upstream/omnidcc` | 可选，指向你本机已有的 OmniDCC 仓库目录（便于联调上游）。 |
| `dataRoot` | `string` | `~/.dsh/omnidcc/data` | 持久化 `OMNIDCC_DATA_ROOT`（插件升级时不会丢失本地知识库）。 |
| `pythonPath` | `string` | 自动探测 | 显式指定 Python 路径；未指定时按 `<omnidccRoot>/.venv` → `~/.dsh/omnidcc/.venv` → `uv run` 顺序自动选择。 |
| `uvCommand` | `string` | `"uv"` | 未找到现成 `.venv` 时回退使用的 `uv` 命令。 |
| `enableHoudini` | `boolean` | `true` | 是否挂载 `omnidcc-houdini` MCP 服务。 |
| `enableNuke` | `boolean` | `true` | 是否挂载 `omnidcc-nuke` MCP 服务。 |
| `enableMaya` | `boolean` | `false` | 是否挂载 `omnidcc-maya` MCP 服务。 |
| `enableSkills` | `boolean` | `true` | 是否将 `upstream/omnidcc/skills` 注册到 DSH `ctx.skills`。 |
| `houdiniHost` | `string` | `"127.0.0.1"` | Houdini 桥接监听地址。 |
| `houdiniPort` | `number` | `18186` | Houdini 桥接端口。 |
| `nukePort` | `number` | `8187` | Nuke 桥接端口。 |
| `toolCallTimeoutMs` | `number` | `3600000` | 单次 MCP 工具调用超时（毫秒）。 |
| `startupTimeoutMs` | `number` | `30000` | MCP 服务启动与工具发现超时（毫秒）。 |
| `failOnStartupError` | `boolean` | `false` | 单个 MCP 启动失败时是否阻断插件激活。 |
| `houdiniAutoLayout` | `boolean` | `false` | 对应 `FXHOUDINIMCP_AUTO_LAYOUT`。 |
| `autoInstallDccBridges` | `boolean` | `true` | 启动时自动检测并安装缺失的 Houdini / Nuke / Maya 桥接插件。 |

## 源码地图

| 文件 | 职责 |
| --- | --- |
| `src/index.ts` | Cordis 宿主插件入口（`name` / `inject` / `Config` / `apply`） |
| `src/config.ts` | Schemastery 配置 schema、默认值与跨字段端口冲突校验 |
| `src/paths.ts` | 运行时路径解析（`omnidccRoot`、`dataRoot`、`skillsDir`）与 Python/`uv` 启动策略 |
| `src/servers.ts` | `omnidcc-houdini`、`omnidcc-nuke`、`omnidcc-maya` MCP 配置构造器 |
| `src/dcc-setup.ts` | 本机 DCC 桥接状态检测与自动安装执行器 |
| `src/commands.ts` | `/omnidcc` 状态诊断与 `/omnidcc install-dcc` 安装命令注册 |
| `src/types.ts` | 本包只读类型唯一归属地 |
| `scripts/install-dcc-bridges.py` | 复用上游 OmniDCC 逻辑的纯 DSH 侧 DCC 桥接安装脚本 |
| `scripts/sync-upstream.mjs` | 一键同步 `Zylvia-lin/OmniDCC` 子模块脚本 |
| `scripts/prepare.mjs` | 构建前子模块与图标体积检查、清理 `lib/` |
| `cordis.patch.yml` | DSH bundle 挂载声明（`id: dsh-omnidcc`） |
| `upstream/omnidcc/` | 上游 OmniDCC Git 子模块（保持零修改） |

## 许可证

MIT，详见 [LICENSE](LICENSE)。上游第三方声明保留在 `upstream/omnidcc/THIRD_PARTY_NOTICES.md`。
