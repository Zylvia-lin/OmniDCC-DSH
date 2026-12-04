<div align="center">
  <img src="https://raw.githubusercontent.com/Zylvia-lin/OmniDCC/main/public-docs/assets/omnidcc-icon.png" alt="OmniDCC" width="120" height="120" />
  <h1>OmniDCC（DSH 插件）</h1>
  <p><strong>简体中文</strong> | <a href="README.en.md">English</a></p>
  <p>
    <a href="https://github.com/Zylvia-lin/OmniDCC">OmniDCC</a> 的 <strong>DeepSeek Harness (DSH)</strong> 官方插件 —— 面向 <strong>Houdini、Nuke 与 Maya</strong> 的自我迭代学习本地 MCP 制作助手，让 DSH 直接操作本地 DCC 软件，并在制作过程中持续沉淀可复用的规范与经验。
  </p>
  <p>
    <a href="https://github.com/Zylvia-lin/OmniDCC/blob/main/pyproject.toml"><img src="https://img.shields.io/badge/Python-3.12%2B-blue" alt="Python 3.12+" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="License: MIT" /></a>
    <a href="https://github.com/Zylvia-lin/OmniDCC/stargazers"><img src="https://img.shields.io/github/stars/Zylvia-lin/OmniDCC?style=flat" alt="GitHub stars" /></a>
  </p>
  <p>
    <a href="#核心特性">核心特性</a> ·
    <a href="#工作链路">工作链路</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#文档导航">文档导航</a> ·
    <a href="#联系方式">联系作者</a>
  </p>
</div>

> [!NOTE]
> **关于本地知识库与使用预期**：OmniDCC 学习沉淀的所有个人规范、工艺经验与模块手册均**仅保存在用户本机**（DSH 默认位于 `~/.dsh/omnidcc/data`，插件升级不会丢失），**工具本身不内置、也不提供预置的知识数据**。因此，**初期使用时与大多数常规 DCC MCP 工具无异**；随着你在日常制作中长期使用、纠错反馈并持续积累（配合 Dream 定期整理），本地知识库会越来越贴合你的个人习惯与工作流，用得越久越好用。

## 核心特性

- **Houdini 制作（`omnidcc-houdini`）**：基于 `fxhoudinimcp` 提供节点构建、参数调整、`$HIP` 路径与 File Cache 规范校验，以及原生 Render View 单帧核验。
- **Nuke 合成（`omnidcc-nuke`）**：独立 MCP 服务入口，支持多窗口会话发现与切换、节点与树状布局整理、Viewer 检查，以及跨软件渲染问题反馈。
- **Maya 灯光与渲染（`omnidcc-maya`）**：支持显式会话选择，接入 Arnold / Redshift 灯光、HDRI、照明连接与单帧渲染，兼容 Python 2 / 3 桥接。
- **受控制作流程**：通过任务门禁锁定目标工程与会话端口，要求先核对规范与方案再执行修改，并在交付前完成结构与画面核验。
- **轻量经验沉淀**：将个人制作规范、常用工艺与排错经验沉淀为轻量知识，并自动整理为模块手册，便于跨项目复用。
- **外部模板库联动（可选，仅特效制作）**：仅针对特效制作场景，支持直连 [FX Template](https://github.com/Zylvia-lin/FX-Template)，在对话中按关键词或标签检索现成特效工程与 HDA 模板。

## 工作链路

整个 OmniDCC 以 **MCP 宿主助手（DSH）** 为规划与视觉判断核心，通过 **任务门禁、三端 DCC 桥接与本地知识库** 形成“需求分流 → 受控制作与审片 → 经验沉淀回流”的闭环：

![OmniDCC 工作链路](https://raw.githubusercontent.com/Zylvia-lin/OmniDCC/main/public-docs/assets/agent-workflow.svg)

## 支持软件

主要安装与使用面向 **Windows + DeepSeek Harness（`0.2.2-rc.5`）**，需预先准备 Node.js 22.12+、Python 3.12+、`uv` 及对应 DCC 软件与许可证：

| 软件 / 入口 | 默认桥接端口 | 说明 |
| --- | --- | --- |
| Houdini / `omnidcc-houdini` | `18186` | 需安装 Houdini 并至少启动一次（已验证 20.0.751 / 22.0.466） |
| Nuke / `omnidcc-nuke` | `8187` | 需 Nuke 11.0+，多窗口自动分配端口 |
| Maya / `omnidcc-maya` | `18770..18789` | 独立可选启用（`enableMaya: true`），支持 Arnold / Redshift 与 Python 2 / 3，详见 [Maya 接入说明](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/maya.md) |

## 快速开始

### 1. 在 DSH 中安装插件

- **方式一（插件页点击安装，推荐）**：打开 DSH 桌面端或网页端 → 进入 **插件（Plugins）** 页面 → 点击 **安装 / 添加插件** → 搜索或输入 `dsh-omnidcc` 并点击 **安装**。
- **方式二（DSH CLI）**：
  ```powershell
  # 安装到 DSH 桌面端 profile
  dsh plugin --profile desktop add dsh-omnidcc

  # 或安装到 DSH 网页端 profile
  dsh plugin --profile web add dsh-omnidcc
  ```

### 2. 启动并开始对话

重启 DSH 与对应的 DCC 软件，新建对话后可先输入 `/omnidcc` 检查连接状态，随后即可开始协作，例如：

> 使用 omnidcc。先检查 Houdini 和 Nuke 的连接，读取制作规范与已有经验。项目名为“测试项目”，镜头为 sh010。

### 可选：搭配 FX Template 模板库（仅特效制作）

如果是特效制作场景，需要管理和复用现成的特效工程、HDA、贴图与视频预览，可配合安装 [FX Template](https://github.com/Zylvia-lin/FX-Template)。按其文档启动本地桌面端后，即可在对话中直接按名称或标签检索已发布的特效工程模板。

### 知识整理（Dream）

经验积累一段时间后，可以通过 **Dream** 机制（`omnidcc_dream_memory`，先 `preview` 再 `apply`）合并重复条目、解决冲突并刷新模块手册。**OmniDCC 不会在后台自动执行 Dream**，需要你在需要时**手动在对话中要求执行**（例如：“执行一次 OmniDCC Dream 整理”），或在 DSH / 系统中**自行创建定时任务**定期触发。

## 文档导航

- [全部文档索引](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/README.md)（[English Docs](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/en/README.md)）
- [使用指南](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/使用指南.md)
- [Windows 一键安装](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/一键安装.md)
- [Nuke 接入说明](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/Nuke接入与独立学习.md)
- [Maya 接入说明](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/maya.md)
- [Render View 单帧核验接口](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/RenderView单帧核验接口.md)
- [上游依赖基线](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/上游依赖.md) · [依赖许可证清单](https://github.com/Zylvia-lin/OmniDCC/blob/main/public-docs/依赖许可证清单.md)

## 许可证与致谢

OmniDCC 原创代码采用 [MIT License](LICENSE)。集成或引用的第三方代码保留原作者版权、许可证与声明，详见 [THIRD_PARTY_NOTICES.md](https://github.com/Zylvia-lin/OmniDCC/blob/main/THIRD_PARTY_NOTICES.md)。

特别感谢以下开源项目：
[fxhoudinimcp](https://github.com/healkeiser/fxhoudinimcp)、[JTCHE/houdini-mcp](https://github.com/JTCHE/houdini-mcp)、[kleer001/houdini-mcp](https://github.com/kleer001/houdini-mcp)、[kleer001/nuke-mcp](https://github.com/kleer001/nuke-mcp)、[AutoMaya](https://github.com/CallMeParams/automaya-mcp)、[chadrik Maya MCP](https://github.com/chadrik/maya-mcp-server) 与 [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk)。

## 联系方式

- 作者：[Zylvia-lin](https://github.com/Zylvia-lin)
- 微信：`718422052`
- 邮箱：[mlinchun@icloud.com](mailto:mlinchun@icloud.com)
- 问题与建议：[GitHub Issues](https://github.com/Zylvia-lin/OmniDCC-DSH/issues)
