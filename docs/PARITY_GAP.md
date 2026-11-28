# PyQt6 → Electron 功能差异清单

审计日期：2026-11-28  
范围：`app/`（PyQt6）与 `electron/main.js`、`electron/workspace/`、`electron/sidecar.py`。  
说明：本清单只比较“功能结果”，不要求 UI 三栏布局与 PyQt6 相同。标 ⏳ 的属于外部服务/签名/真机验收，不是纯代码差异。

## 图例

- ✅ 已对齐：结果等价，已有离线或真机证据
- 🟡 部分/行为不同：能用，但缺字段、缺入口或交互不同
- ❌ 缺失：PyQt6 有，Electron 当前没有入口或实现
- ⏳ 待外部/真机

## 已对齐

| 功能 | 证据 |
|---|---|
| 双 WebView、bridge、sidecar、连接/账号 | ✅ |
| 真实文档 listRows、自动切回工作区 | ✅ |
| 当前段、译文、TM/TB、段信息读取 | ✅ |
| Ctrl+S / Ctrl+Enter 保存确认 | ✅ |
| Shift+Enter 拒绝 / Ctrl+Shift+S 原文→译文 | ✅ 源码 |
| 角色既往译法（同角色最多 8 条） | ✅ 源码 |
| Ctrl+Shift+F 过滤栏 | ✅ 已加载段本地过滤；未接 memoQ 原生 filter API |
| 无数据时不再显示演示工作区 | ✅ 源码 |
| 确认后状态不抖动、实时同步 | ✅ 源码 + 真机 |
| 初始 R1/R2/confirmed 状态 | ✅ 源码验证（sidecar 状态映射） |
| Tag 胶囊、换行、F9 补 tag、保留 token 写回 | ✅ 真机 |
| Tag 在左栏/语境中的位置 | ✅ 源码验证：按 symbol 顺序内联渲染，不追加到末尾 |
| 本地草稿切段/重载/漂移保护 | ✅ |
| Ctrl+K 语词检索、Ctrl+D 查词、Ctrl+H 查找替换 | ✅ |
| Ctrl+1..9 插入 TM/TB | ✅ |
| 个人词库捕获与本地优先查询 | ✅ 基础 |
| 5 主题、4 编辑器配色、Tag 长短显示、QA 开关 | ✅ |
| 关闭到托盘、单实例、第二实例聚焦 | ✅ |
| SSO 跨站弹窗、Cookie 免登录 | ✅ / ⏳ 真实 OAuth |
| NSIS 安装器、更新检查 | ✅ 手动 |

## 不一致 / 缺失

| 优先级 | 功能 | PyQt6 | Electron 当前 | 影响 |
|---|---|---|---|---|
| P0 | 术语添加/编辑 | Ctrl+E 打开术语浮层；Ctrl+Q 快速添加；可编辑/只读权限 | Ctrl+E/Ctrl+Q 已接；TB 命中「编辑术语」走 termEntryReq/termEditReq，只读态禁用；待真实 TB 命中验收 | 功能已接，真机数据待验 |
| P1 | Ctrl+Shift+F 过滤栏 | 按原文/译文/正则过滤 memoQ 原生列表 | 已接 filterReq/clearFilterReq，同步 memoQ 原生过滤；仍保留本地即时筛选 | 待真机验证长文档过滤结果 |
| P1 | 标签图形编辑器 | 图形化选 tag、颜色、通配符、建议闭合标签 | 结构化构建器：类型/模式/颜色/通配符/删除/高级批量 + 当前段 Tag 建议；尚未自动建议闭合标签 | 只剩闭合标签建议 |
| P2 | 语境中角色既往译法 | 聚合同角色已有译文 | 已按 speaker 聚合最多 8 条，点击跳行；受已加载行范围限制 | 全文范围未覆盖 |
| P1 | Engine 多标签页 | 主引擎页 + 可关闭的项目页 | 原生 Engine tab 条：新建/切换/关闭、标题同步、Ctrl+Tab/Ctrl+T/Ctrl+W；同 URL 不重载，不同文档 URL 仍重载 | 功能可用，跨文档页面状态不保留 |
| P1 | 日语 TM 变量自动替换 | `autoreplace.py`：日期/时间/年号等候选 | 已移植纯文本日期/时间候选为 AR 命中：骨架一致才生成，含日期/时间格式；年号/标签文本跳过 | 标签 token 保留与更多格式待补 |
| P1 | 过滤/统计状态机 | 原生 filter API、过滤统计 | 状态过滤只是前端筛选 | 与 memoQ 原生过滤结果可能不一致 |
| P1 | 个人资产完整字段 | 状态、标签、出处例句、释义/用例编辑、查询历史、导入导出 | 标签/状态/例句/编辑/查询历史/JSON 导入导出已接 | 已对齐 |
| P1 | 设置项 | 引擎自动关闭、快捷术语库记忆 | 已补齐：主题/配色/字号/行样式/标签显示/QA/引擎自动关闭/快捷术语库记忆 | 已对齐 |
| P1 | 更新体验 | 启动检查、跳过版本、更新浮层、延后提示 | 启动每日检查、手动检查、跳过版本、打开下载页已接；无独立更新浮层 | 仅缺视觉浮层/下载引导 |
| P1 | 项目/文件/语言 header | 真实项目名、文件名、语言对 | 已从 preview 表读取真实语言码（如 JA → CHS），显示 `memoQ > 文档名 > 语言对`；项目名仍未稳定提供 | 仅缺项目名 |
| P2 | 段信息完整度 | 旧版上下文 ID、原始 ID、注释；新版隐藏无意义 ID | speaker/maxLen/preview extras、注释文本已接；新编辑器 contextId/originalId 由 memoQ 不提供 | 仅环境无字段 |
| P2 | 窗口背景/视觉资产 | 支持窗口背景、主题生命周期 | 设置内可选择/清除自定义窗口背景图（data URL，本地保存）；主题生命周期完整资产仍未接 | 背景可用，主题资产待补 |
| P2 | 更新/签名/安装 | 更新提示、安装包；签名按发布配置 | 未签名；SignPath 待审批 | 发布信任链待补 |
| P2 | 真实 SSO / Cookie 跨升级 | 持久登录 | Chromium sessionData 在可写 exe 目录 `SerapiSession`；正常退出前 `flushStore`；已实测移除 JSON 快照后仍能凭 native Cookies 恢复登录。新增 profile Chromium 版本 marker，跨大版本升级时只重置登录态，保留 UI 配置 | 登录问题已解决；安装升级最终冒烟待做 |

## 快捷键差异

| 快捷键 | PyQt6 | Electron |
|---|---|---|
| Ctrl+S | 保存 | ✅ |
| Ctrl+Enter | 确认 | ✅ |
| F9 | 插入缺失 tag | ✅ |
| Ctrl+G | 跳行 | ✅ |
| Ctrl+H | 查找替换 | ✅ |
| Ctrl+K | 语词检索 | ✅ |
| Ctrl+D | 查词 | ✅ |
| Ctrl+Shift+D | 捕获资产 | ✅ |
| Ctrl+1..9 | 插入命中 | ✅ |
| Esc | 关闭浮层 | ✅ |
| Shift+Enter | 拒绝当前段 | ✅ |
| Ctrl+Shift+S | 原文复制到译文 | ✅ |
| Ctrl+Shift+F | 过滤栏 | ✅ 本地已加载段 |
| Ctrl+E | 添加术语 | 🟡 新/旧版基础添加 |
| Ctrl+Q | 快速添加术语 | 🟡 自动选主术语库 |

## 建议修复顺序

1. P0 交互缺口：Ctrl+E / Ctrl+Q 术语、Shift+Enter 拒绝、Ctrl+Shift+S、Ctrl+Shift+F 过滤栏。
2. 标签图形编辑器 + 个人资产完整字段。
3. Engine 多标签 / 日语变量替换 / 更新体验。
4. 真实 SSO、Cookie 稳定存储、签名与安装器。

> 注：Tag 内联位置、语境角色字号、speaker 聚合、拒绝/复制/过滤栏都已在源码实现，尚未打包；按当前“高频更新阶段只跑源码”的要求，不在本轮反复出包。


## 源码冒烟

开发窗口带 `SERAPI_REMOTE_DEBUG=9224` 启动后运行：

```powershell
npm run smoke:source
```

覆盖：实时段、header 语言、Tag 构建器、设置/更新、术语库读取、过滤、AR、资产历史、Engine bridge、Engine tab 条。


## 引擎返回与 TB 命中修复（2026-11-29）

- Engine tab 条新增“← 返回”按钮；Engine 内 Esc 返回；Ctrl+Shift+W 本地按键处理继续保留。
- TM/TB 命中前先 `activateRow`，修复“行已切走（当前 0）”导致第 5 段 TB 命中为 0。
- `term-entry` 新编辑器成功事件没有 `ok` 字段，按“无 err 即成功”处理，修复已有术语编辑误报“memoQ 拒绝”。


## 2026-11-29 交互修复

- Ctrl+Enter 确认后跳到下一个未锁定段（在已加载行内）。
- 状态轮询加快到 0.9s，并在 Engine rows-updated 时刷新已加载行缓存，修复 Engine 确认后状态滞后。
- 命中列表增加 `1..N` 编号、TM/TB/AR 左边框颜色和筛选计数；Ctrl+数字与编号对应。
