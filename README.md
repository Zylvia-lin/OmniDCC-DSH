---
description: "面向 Houdini、Nuke 与 Maya 的自我迭代学习本地 MCP 制作助手（OmniDCC DSH 插件）。"
kind: "package-reference"
---

# OmniDCC for DeepSeek Harness (`dsh-omnidcc`)

**简体中文** | [English](README.en.md)

[OmniDCC](https://github.com/Zylvia-lin/OmniDCC) 的 **DeepSeek Harness (DSH) 官方插件** —— 面向 **Houdini、Nuke 与 Maya** 的本地 MCP 制作助手，让 DSH 直接操作本地 DCC 软件完成特效、合成、灯光与渲染工作，并在制作过程中持续沉淀可复用的规范与经验。

> **关于本地知识库与使用预期**：OmniDCC 学习沉淀的所有个人规范、工艺经验与模块手册均**仅保存在用户本机**（默认位于 `~/.dsh/omnidcc/data`，插件升级不会丢失），**工具本身不内置、也不提供预置的知识数据**。初期使用时与常规 DCC MCP 工具无异；随着你在日常制作中持续使用、纠错反馈并积累（配合 Dream 定期整理），本地知识库会越来越贴合你的个人习惯与工作流，用得越久越好用。

## 核心特性

- **Houdini 制作（`omnidcc-houdini`）**：基于 `fxhoudinimcp` 提供节点构建、参数调整、`$HIP` 路径与 File Cache 规范校验，以及原生 Render View 单帧核验。
- **Nuke 合成（`omnidcc-nuke`）**：独立 MCP 服务入口，支持多窗口会话发现与切换、节点与树状布局整理、Viewer 检查，以及跨软件渲染问题反馈。
- **Maya 灯光与渲染（`omnidcc-maya`）**：支持显式会话选择，接入 Arnold / Redshift 灯光、HDRI、照明连接与单帧渲染，兼容 Python 2 / 3 桥接。
- **受控制作流程**：通过任务门禁锁定目标工程与会话端口，要求先核对规范与方案再执行修改，并在交付前完成结构与画面核验。
- **轻量经验沉淀**：将个人制作规范、常用工艺与排错经验沉淀为轻量知识，并自动整理为模块手册，便于跨项目复用。
- **外部模板库联动（可选，仅特效制作）**：仅针对特效制作场景，支持直连 [FX Template](https://github.com/Zylvia-lin/FX-Template)，在对话中按关键词或标签检索现成特效工程与 HDA 模板。
- **DSH 开箱即用**：自动挂载 Houdini / Nuke / Maya MCP 服务、自动注册全套工作流技能（Skills）、启动时自动补齐缺失的 DCC 桥接，并提供 `/omnidcc` 状态诊断与 `/omnidcc install-dcc` 命令。

## 支持软件

主要面向 **Windows + DeepSeek Harness（`0.2.2-rc.5`）**，需预先准备 Node.js `>= 22.12.0`、Python `>= 3.12`、`uv`（或已有的 OmniDCC `.venv`）以及对应 DCC 软件与许可证：

| 软件 / 入口 | 默认桥接端口 | 说明 |
| --- | --- | --- |
| Houdini / `omnidcc-houdini` | `18186` | 需安装 Houdini 并至少启动一次（已验证 20.0.751 / 22.0.466） |
| Nuke / `omnidcc-nuke` | `8187` | 需 Nuke 11.0+，多窗口自动分配端口 |
| Maya / `omnidcc-maya` | `18770..18789` | 可选启用（`enableMaya: true`），支持 Arnold / Redshift 与 Python 2 / 3 |

## 安装使用

### 方式一：在 DSH 插件页点击安装（推荐）

1. 打开 DSH 桌面端或网页端。
2. 进入 **插件（Plugins）** 页面（或 **设置 → 插件**）。
3. 点击 **安装 / 添加插件**，搜索或输入 `dsh-omnidcc`，然后点击 **安装**。

### 方式二：通过 DSH CLI 安装

```powershell
# 安装到 DSH 桌面端 profile
dsh plugin --profile desktop add dsh-omnidcc

# 或安装到 DSH 网页端 profile
dsh plugin --profile web add dsh-omnidcc
```

### 方式三：从源码安装到 DSH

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

### 启动并开始对话

安装完成后重启 DSH 与对应的 DCC 软件。在对话中输入 `/omnidcc` 即可查看当前生效的路径、Python 运行模式以及已挂载的 MCP 服务，随后即可开始协作：

> 使用 omnidcc。先检查 Houdini 和 Nuke 的连接，读取制作规范与已有经验。项目名为“测试项目”，镜头为 sh010。

> **提示**：如果此前在 `~/.dsh/cordis.patch.yml` 手动配置过 `mcp-fx-agent` / `mcp-fx-nuke`，安装本插件后请移除旧的手动条目，避免工具重复注册。

### 知识整理（Dream）

经验积累一段时间后，可以通过 **Dream** 机制（`omnidcc_dream_memory`，先 `preview` 再 `apply`）合并重复条目、解决冲突并刷新模块手册。**OmniDCC 不会在后台自动执行 Dream**，需要你在需要时手动在对话中要求执行（例如：“执行一次 OmniDCC Dream 整理”）。

## 配置项说明

所有配置项均有默认值，可在 DSH 插件设置页或 `cordis.patch.yml` 中按 `id: dsh-omnidcc` 覆盖：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `omnidccRoot` | `string` | 内置 `upstream/omnidcc` | 可选，指向你本机已有的 OmniDCC 仓库目录（便于联调上游）。 |
| `dataRoot` | `string` | `~/.dsh/omnidcc/data` | 持久化 `OMNIDCC_DATA_ROOT`（插件升级时不会丢失本地知识库）。 |
| `pythonPath` | `string` | 自动探测 | 显式指定 Python 路径；未指定时按 `<omnidccRoot>/.venv` → `~/.dsh/omnidcc/.venv` → `uv run` 顺序自动选择。 |
| `uvCommand` | `string` | `"uv"` | 未找到现成 `.venv` 时回退使用的 `uv` 命令。 |
| `enableHoudini` | `boolean` | `true` | 是否挂载 `omnidcc-houdini` MCP 服务。 |
| `enableNuke` | `boolean` | `true` | 是否挂载 `omnidcc-nuke` MCP 服务。 |
| `enableMaya` | `boolean` | `false` | 是否挂载 `omnidcc-maya` MCP 服务。 |
| `enableSkills` | `boolean` | `true` | 是否将 OmniDCC 工作流技能注册到 DSH。 |
| `houdiniHost` | `string` | `"127.0.0.1"` | Houdini 桥接监听地址。 |
| `houdiniPort` | `number` | `18186` | Houdini 桥接端口。 |
| `nukePort` | `number` | `8187` | Nuke 桥接端口。 |
| `toolCallTimeoutMs` | `number` | `3600000` | 单次 MCP 工具调用超时（毫秒）。 |
| `startupTimeoutMs` | `number` | `30000` | MCP 服务启动与工具发现超时（毫秒）。 |
| `failOnStartupError` | `boolean` | `false` | 单个 MCP 启动失败时是否阻断插件激活。 |
| `houdiniAutoLayout` | `boolean` | `false` | 对应 `FXHOUDINIMCP_AUTO_LAYOUT`。 |
| `autoInstallDccBridges` | `boolean` | `true` | 启动时自动检测并安装缺失的 Houdini / Nuke / Maya 桥接插件。 |

## 文档与链接

- 上游主仓库：[Zylvia-lin/OmniDCC](https://github.com/Zylvia-lin/OmniDCC)
- DSH 插件仓库：[Zylvia-lin/OmniDCC-DSH](https://github.com/Zylvia-lin/OmniDCC-DSH)
- 上游中文文档索引：[OmniDCC 文档](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/README.md)

## 许可证与致谢

采用 [MIT License](LICENSE)。上游第三方声明保留在 `upstream/omnidcc/THIRD_PARTY_NOTICES.md`。

## 联系方式

- 作者：[Zylvia-lin](https://github.com/Zylvia-lin)
- 微信：`718422052`
- 邮箱：[mlinchun@icloud.com](mailto:mlinchun@icloud.com)
- 问题与建议：[GitHub Issues](https://github.com/Zylvia-lin/OmniDCC-DSH/issues)
