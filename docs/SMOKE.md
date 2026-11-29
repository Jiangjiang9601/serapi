# 真机 / 源码冒烟

> 结果口径（2026-11-29 起）：结果列只允许 `☑ 通过` 或 `☐ 未验证`。
> 环境没触发（未打 quarantine、没有第二实例、没有真实服务器）一律记 `☐`，并在备注写清为什么没触发。
> 不允许出现「☑ 但没触发」——那等于把「没测到」记成「测过了」。



## FINAL_PACKAGE_SMOKE（2026-11-28）

- installed/portable build starts, sidecar packaged, bridge ready
- source-smoke script passes against packaged window
- graceful quit then delete serapi-cookies.json → restart restores login from native Cookies
- artifacts: Serapi Setup 2.0.0.exe / Serapi-2.0.0-win.zip


## PACKAGED_RETURN_TB（2026-11-29）

- Engine tab 条“← 返回”点击后 engineVisible=false
- Engine 内 Esc 返回（真实按键）
- Ctrl+Shift+W 本地处理仍生效
- 第 5 段 TB 命中：8 条命中、6 条 TB（激活 memoQ 行后）
- TB 命中“编辑术语”打开已加载条目，状态“修改后点击保存”


## PACKAGED_NAV_HITS（2026-11-29）

- Ctrl+Enter 确认第 2 段 → 当前段跳到第 3 段
- Engine 拒绝第 1 段 → workspace seg1 在 2.4s 内变为 rejected
- 第 5 段命中 8 条：TM 2、TB 6；编号 1..8；筛选计数 全部8/TM2/TB6/AR0
- TB 命中编辑术语 → 状态“修改后点击保存”
- tab 条返回按钮 → engineVisible=false


## E11 段列表译 Tag / QA Tag 值 / 插入光标（2026-11-29）

1. 选中有 Tag 的段（源/译都有 Tag）：段列表译文必须显示和原文同款 Tag，而不是纯文本。
2. QA 出现“缺少/多出 tag”时，消息显示 memoQ 显示值或 `#编号`；不得显示 `mq:*`。
3. 在译文某行中间放置光标，双击 TM/TB 命中插入：文本必须落在光标处，不能落到段首。
4. 语境卡说话人显示为与其它 UI Tag 一致的小胶囊（mono 小字、浅底、边框）。
5. 核对 Ctrl+数字编号与命中行 `1..N` 编号一致。


## M1-M8 macOS arm64 Electron 宿主（2026-11-29，随 PR #1 合入）

来源：PR #1 作者在 Apple silicon 上的结果（commit `123a803`）。合并时改动了 macOS 的
sessionData 与单实例分支（见下），**M1-M3 需在合并后的代码上再复测一次**。

| # | 操作 | 预期 | 结果 |
|---|---|---|---|
| M1 | `npm run dist:mac` | 产出 arm64 dmg + zip；`Serapi.app/Contents/Resources/sidecar/serapi-sidecar` 是 Mach-O arm64，无 `.exe` | ☑ 作者本机（合并前代码） |
| M2 | 从 `dist/mac-arm64/Serapi.app` 启动 | 工作区渲染，打包 sidecar ping/version 成功，日志无真实 URL/账号/正文 | ☑ 作者本机（合并前代码） |
| M3 | 合成 Engine fixture + `npm start` | `bridge-ready`、`ENGINE_SMOKE: ready`；profile 在 `~/Library/Application Support/Serapi`，**session 在 `…/Serapi/session`（不在 .app 内）** | ☐ 待复测（合并改动了 sessionData 路径） |
| M4 | 首次打开 dmg/zip 解压的 `.app`（先打 `com.apple.quarantine`，再走完首次打开流程） | 记录实际弹窗类型、能否用「右键 → 打开」通过，并贴 `codesign -dv` / `spctl --assess` 输出 | ☐ 未验证（作者构建无 quarantine，流程未触发；`spctl` 失败属预期，见下） |
| M5 | 单实例、托盘、关窗隐藏、重新打开 | 关窗隐藏后从 Dock 重新打开能唤回窗口，仍是单进程 | ☑ 作者用户真机复测（首轮不通过，修 `activate` 后通过） |
| M6 | 官方 memoQ 登录页 → 打开测试文档 | 登录态与 cookie 持久化；刷新/软导航后 bridge 重新注入；`listRows`/`readSegment`/`tmHits` 形状正确 | ☐ 待真机验证 |
| M7 | 保存 → 确认 → 刷新回读 | 写策略通过后才写；会话过期/跟踪修改/只读/锁定按预期拒绝；原生状态与左栏一致 | ☐ 待真机验证 |
| M8 | 菜单栏图标在浅色/深色菜单栏下 | 图标清晰可辨；点击图标能唤回窗口 | ☐ 待真机验证（当前用彩色图标而非 Template Image，见 docs/REVIEW_PR-1.md M2/M3） |

守卫：`electron/tests/platform-contract.js`（平台路径与 sidecar 命名）、`electron/tests/packaging-contract.js`
（mac target / icon / arm64 产物名 / `.command` 启动器）、`electron/tests/host-contract.js`（宿主接线与
`activate` 唤回）、`electron/tests/sidecar-contract.js`（sidecar 协议），外加 `tests/run_all.py --full`。
M4-M8 未跑前不得在任何文档或 release notes 里声称通过。

M4 的前置状态（贡献者 2026-11-29 实测）：bundle 未封装签名，二进制只有链接器 ad-hoc 签名，
`spctl --assess` 报 `code has no resources but signature indicates they must be present`，
所以用户看到的是「签名损坏」型提示，而不是「无法验证开发者」。M4 只看两件事：
①提示是否变回可解释的那一类；②「右键 → 打开」能否启动。
`spctl --assess` 通过**不是** M4 的目标——未公证的 ad-hoc 产物不可能通过。ad-hoc 封装签放跟进分支。


## E12 TB 详情 / 右键 / 方向键 / UI 打磨（2026-11-29）

1. 选中 TB 命中：详情显示多语种语言层、术语、定义、例句；设置里可分别关闭多语种/定义/例句，只影响显示。
2. TB 命中右键：出现编辑术语、复制原文、复制译文、删除术语；编辑打开已有条目；删除需二次确认（删除 API 待真机验证，不在测试文档上执行）。
3. 设置面板：关闭按钮可读；检查更新/选择图片按钮文字横向显示；段列表筛选按钮垂直居中不歪。
4. 译文编辑区按 ↑/↓：移动到上一/下一行；到行边界时切到相邻段，不需要鼠标点行。
5. 语境说话人、命中行、TB 详情与其它 UI 的字体/胶囊风格一致。


## E13 设置精简 / 右键菜单 / 术语删除（2026-11-29）

1. 设置中“质量检查规则”只显示摘要和编辑按钮；点击编辑打开独立质量检查窗口，关闭后规则修改立即重跑当前段。
2. 顶栏“更多”中的主题/字号/Tag 显示长短：点击后打开设置并滚动高亮对应行；快捷键/查找替换/检查更新仍执行原动作。
3. TB 命中条或 TB 详情区域右键：出现编辑、复制原文、复制译文、删除；不再依赖详情里的编辑按钮。
4. 删除术语会二次确认；当前 API 实现只在新版编辑器接线，**待真机验证**，测试文档不执行删除。
5. 设置关闭按钮、检查更新/选择图片、段列表筛选按钮和命中行布局均不换行、不溢出。


## E14 TB 术语高亮 / 删除确认 / 方向键（2026-11-29）

1. 有 TB 命中的段：源文和译文中的 TB 术语都应有同色下划线高亮；切换段后高亮跟随新段。
2. 删除术语使用项目内确认弹窗，而不是系统原生 `window.confirm`。
3. 删除成功后命中列表立即移除该条，并强制刷新行缓存后重新拉取；切段时旧段命中应立刻清空，不得残留。
4. 译文编辑区 `↑/↓` 只在编辑框内部行之间移动，不切段；段首/段尾无相邻行时不动。
5. 更多菜单打开设置后的高亮持续到关闭设置，不自动消退。
6. TM 原文差异/UI 质感方案先看 `docs/preview_tm_diff_ui.png`，确认后再改视觉。


## E15 登录恢复 / 安静卡片（2026-11-29）

- Engine UA 改为 Chrome/158，清理 Engine HTTP 缓存、service worker 与旧 CSRF cookie 后，用户名密码登录成功；工作区加载真实 5 段。
- 设置/浮层关闭按钮改为圆形 ×。
- 命中行去掉粗色条，使用类型点 + 编号 + 类型色文字；筛选计数完整显示在右栏内。
- 设置从更多菜单打开时高亮持续到关闭。
- 译文/原文 TB 术语高亮在有对应词时生效（合成验证 source/target 各 2 个 range）。
- 单行段按 ↑/↓ 不再切段。


## E16 TM 原文差异 / 术语删除 API（2026-11-29）

1. 选中 TM 命中：右栏详情下半区显示“原文差异”，当前独有绿色、TM 独有红色删除线；无差异时显示“与当前原文一致”。
2. TB 右键删除不再报 `missing api`；bridge 暴露 `termDeleteReq`（需重启加载新 bridge bundle）。
3. 删除确认后：失败显示 memoQ 返回的具体错误；成功立即从命中列表移除并刷新行缓存/重新拉取。
4. 删除术语会修改真实术语库，测试时只用可丢弃条目。


## E17 导航失败可见性 / 打包完整性（2026-11-29）

前置：普通 shell（不是 agent sandbox；Chromium profile 在 `%LOCALAPPDATA%`，sandbox 写不进去会伪造失败）。
脚本只打印判决行，并把输出里的 URL 替换成 `<redacted-url>`。

1. `powershell -ExecutionPolicy Bypass -File electron\scripts\engine-smoke.ps1`
   —— 用配置里的服务器跑一次：期望 `VERDICT: ready`、退出码 0；输出不得出现真实 URL。
2. 故意错端口：`... -Url http://127.0.0.1:65500/memoqweb`
   —— 期望 `engine load failed: -102`、退出码 2，并且欢迎页显示「服务器拒绝连接」，不是白屏。
   对照截图：`electron/preview-navfail.png`（假地址，非真实服务器）。
3. 错误域名：`... -Url https://no-such-host.invalid/memoqweb`
   —— 期望 `-105` + 「域名解析失败」。
4. 自签/内网 CA 服务器（有则测）：期望 `-202` + 「证书不受信任」；**未触发记 `☐`**。
5. 打包完整性：`cd electron && npm run dist:dir` 后启动 `dist\win-unpacked\run-serapi.cmd`，
   确认进程能起来（`external-engine.js`、`engine-errors.js` 必须进 `app.asar`）。
   注意 `dist` 里的旧包不会自动更新，先看 `Serapi.exe` 的 ProductVersion 再判断测的是哪一版。


## E18 升级后登录 400 / “服务器不可用”（2026-11-29）

症状：登录页能打开，点“登录”后 memoQ 页面顶部红条「memoQ 服务器不可用，请稍后重试。」；
网络日志里是 `POST 400 .../memoqweb/login/api/account/login`。

自愈（本版本起）：Chromium 主版本变化、或首次运行但发现旧 profile 时，启动日志会出现
`[serapi] profile migration: ... login state cleared`，只清登录态、保留主题/Tag 规则。
看到这条属预期，不是报错；迁移后重新登录一次即可。

判据（不要再猜证书/UA）：用干净会话跑同一 URL 同一版本。

1. 关闭 Serapi（托盘图标右键 → 退出；只关窗口是隐藏，进程还在）。
2. 双击 `登录诊断-干净环境.cmd`：`SERAPI_ISOLATED_PROFILE=1` + 独立 `SERAPI_SESSION_DIR`，
   不读也不写 `cookies.json` 快照；日志写 `login-net-clean.log`（主机名打码、query/GUID 已脱敏）。
3. 登录一次：
   - 登录 POST 返回 200 → 旧 profile/旧 cookie 污染，走第 4 步；
   - 仍 400 → 不是本地会话问题，看日志里的 `#REQ`（请求头名）和 `#BODY`（400 响应体）。
4. 关闭 Serapi，双击 `重置登录环境.cmd`：清 `%LOCALAPPDATA%\Serapi`、dev/打包两个 `SerapiSession`、
   各处 `cookies.json` 快照，然后用保存的服务器地址重新打开登录页；登录一次即可。
5. 期望：`login-net.log` 中 `POST .../login/api/account/login` 为 200，随后
   `.../webpm/api/projects/counts` 等 200；重启后免登录。




## E19 Tag 规则自动闭合建议（2026-11-29）

1. 打开 Tag 规则，在当前段 Tag 下拉选一个成对 Tag 的开标签（例如 `<b>`）。
2. 若当前段存在同族关闭标签（例如 `</b>`），Tag 格式填入后，关闭标签输入框自动填入 `</b>`。
3. 当前段只有自闭合/空标签时，关闭标签保持为空，规则作用到段尾。
4. 已手动填写关闭标签时，选择建议不覆盖用户输入。


## E20 原生过滤与统计（2026-11-29 长文档）

1. 打开长文档，等待工作区段列表出现原文/译文。
2. 在过滤栏输入原文关键词，确认 memoQ 原生列表被过滤，过滤栏显示 `memoQ 筛选：N 段`。
3. 工作区段列表同步为筛选结果；清空过滤后恢复原列表。
4. 切换到译文方向、正则模式重复一次，确认计数和结果一致。

## E21 真实项目名 header（2026-11-29）

1. 打开任意文档，header 显示真实项目名/文件名/语言对，而不是固定 `memoQ`。
2. 项目名取 `/api/translation/<project>/<doc>/info` 的 `project.name`；接口失败时保留 `memoQ` 回退，不阻塞编辑。
3. 切换文档后 header 在 5 秒内更新。

## E22 登录跨重启 2026-11-29

1. 登录后正常退出，重新启动：应保持登录。
2. 删除 `SerapiSession` 或重置 profile 后启动：应回登录页，不得回放旧 Cookie。
3. 应用只使用 Chromium 原生 Cookie store；不应生成 `SerapiSession\cookies.json`。
4. 旧版本遗留的 `cookies.json`、`serapi-cookies.json` 和 `HKCU\Software\Serapi\CookieSnapshot` 应在启动时清理，不再被读取。


## E23 日语 TM 变量替换扩展（2026-11-29）

1. 原文含日期 `2025年3月9日`，选中同骨架 TM 命中：AR 候选应替换为 2025/3/9 且保留日文年月日格式。
2. 原文含时间 `14時30分`、版本 `Ver 2.4.1`、编号 `A-102`、数字 `1,250`：AR 候选应分别替换这些变量。
3. 骨架不一致、变量数量不一致、原文/译文变量值完全相同：不得生成 AR 候选。
4. 含 Tag 文本或年号的段落：跳过 AR，不修改 Tag token。


## E24 版本更新浮层（2026-11-29）

1. 设置里手动检查更新，若发现新版本，应出现应用内更新浮层，而不是系统 `confirm` 对话框。
2. 浮层显示当前/最新版本；「打开下载页」在系统浏览器打开 release 页。
3. 「24 小时后再提醒」关闭浮层并写入延迟；24 小时内自动检查不再弹出。
4. 「跳过此版本」记录 latest；自动检查不再提示，手动检查仍可强制显示。
5. 已是最新版本或网络失败时，只在设置行显示状态，不弹阻塞对话框。


## E25 主题生命周期背景资产（2026-11-29）

1. 依次切换外层主题：蓝 / 青绿 / 紫罗兰 / 暖橙 / 深色。
2. 每个主题的背景光晕应随主题变化，不只是强调色变化。
3. 设置自定义窗口背景后，自定义图覆盖在主题背景之上；清除后恢复当前主题背景。
4. 重启后主题和自定义背景都恢复。


## E26 Engine 多标签页状态（2026-11-29）

1. 打开文档 A，Ctrl+T 新建 tab，在 tab 2 打开文档 B。
2. 在 A/B 两个 tab 间切换：页面不应 reload，滚动位置、筛选和编辑器当前段保持。
3. 在两个 tab 分别确认/编辑段落后再切换，确认状态互不覆盖。
4. Ctrl+W 关闭当前 tab，应切到相邻 tab；Esc 收起 Engine，工作区保持当前段。
5. 关闭最后一个 tab 应被拒绝，至少保留一个 Engine 页面。


## E27 打包后启动冒烟（2026-11-29）

1. `cd electron && npm run dist:dir`；打包后 `dist/win-unpacked/resources/app.asar` 存在且不含 `SerapiSession`。
2. 从 `dist/win-unpacked` 运行 `run-serapi.cmd`（内部 `--no-sandbox`）：工作区、Engine tab 条、sidecar 均启动。
3. 检查 `%LOCALAPPDATA%\Serapi\session` 或回退目录出现，且 `electron/node_modules/electron/dist` 不再被写入新 profile。
4. 打包版登录一次，退出后从 `run-serapi.cmd` 重开：应保持登录；删除 profile 目录后回到登录页。
5. 打包版打开长文档：段列表、过滤、Tag 页、TM/TB 命中与源码版一致。


## E28 原生过滤异步稳定性（2026-11-29）

1. 长文档过滤栏输入关键词后立即观察：过滤栏应最终显示真实 `memoQ 筛选：N 段`，不能停在 `…`。
2. 过滤结果段列表应与 memoQ 原生列表一致；清空后恢复原始段数。
3. 连续快速输入/清空多次：旧请求的迟到结果不得覆盖最后一次过滤状态。


## E29 命中冷启动等待（2026-11-29）

1. 长文档首次选中某段或重启后选中：右侧 TM/TB 命中应在 6 秒内出现，不能永久为空。
2. 若第一次 tmHitsReq 超时，应自动重试一次；切换段后旧请求结果不得串入新段。
3. 命中出现后，TM/TB 筛选计数、插入快捷键和术语详情应同步可用。


## E30 术语删除 API 限制（2026-11-29）

1. TB 命中右键菜单只出现「编辑术语」，不出现「删除术语」。
2. 直接调用 termDeleteReq 应返回 memoQ HTTP 405；不得在 UI 显示删除成功。
3. 需要删除时暂由 memoQ 自身术语库 UI 完成。


## E31 sidecar 去 PyQt6（2026-11-29）

1. `npm run build:sidecar` 成功；
2. `vendor/serapi-sidecar/_internal` 不应出现 `app/`、PyQt6 或 Qt6 DLL；
3. sidecar ping 返回 Python 版本，version 返回 `2.0.0`；
4. `dictionary.query` 和 `write.decide` 正常工作，不依赖 PyQt6。


## E32 项目 Tag Profile 基础（2026-11-29）

1. 打开同一项目的两个文档：项目级 Tag 规则应同时生效；切换到另一个项目时不得串用。
2. 项目规则命中时按 color/placeholder/sprite/item 分类渲染；未命中规则时必须显示 Tag 实际值，不允许隐藏。
3. 规则同时保留原文/译文值，译员可据此确认；显式 hidden 规则除外。
4. 项目 key 来自 Engine URL 的 project GUID；切换项目后刷新工作区应重新解析 profile。


## E33 Enter 换行（2026-11-29）

1. 在译文行中按 Enter：应出现视觉换行，不显示回车图标。
2. 保存/写回后，行内换行应在 memoQ 中表现为与原文同类型的换行 tag，不产生多余空格。
3. 已有 tag、选区、撤销/草稿恢复不应被换行破坏；源文与译文行数/换行数量核对通过。
4. 换行 token 仍参与原有写回路径，不额外创建第二套换行表示。


## E34 持久会话不重放旧 Cookie（2026-11-29）

1. 删除 `SerapiSession\cookies.json` 后启动，登录页不应再出现旧的“服务器不可用”红条。
2. 登录成功后重启，登录态由 Chromium 原生 store 保持；不应因为启动恢复旧快照而再次出现登录错误。
3. 若发现旧 `cookies.json` 或 `CookieSnapshot`，应在启动后被清理，不能再次恢复。


## E35 登录页清理原生旧 Cookie（2026-11-29）

1. 在已过期的旧会话后打开文档：Engine 跳到 `/memoqweb/login`。
2. 日志应出现 `stale memoQ login cookies cleared: N`，登录页只带新的 CSRF Cookie。
3. 用户名密码登录应返回 200；失败时检查登录 POST 状态码，而不是回放旧快照。
4. 已登录后打开文档不得触发清理，也不得被登出。


## E36 点选原文 Tag / 道具图标（2026-11-29，待真机）

1. 点击原文中的 Tag：应打开项目 Tag 编辑器，并预填该 Tag 的 pattern/value；不要再让用户手抄 mq: 名称。
2. 选择分类后保存：项目规则立即作用于编辑器，且不改变未命中的其他 Tag。
3. sprite/item 分类默认显示图标；配置 `icon` 后显示项目图标，数值仍可见。
4. 未命中 Tag 保持原值显示，不允许被快速编辑入口隐藏。


## E37 含 Tag 段落的编辑区渲染（2026-11-29）

1. 打开含 `${PlayerName}` / `${ItemName}` 等 Tag 的段落：编辑区必须显示 Tag 胶囊或样式文本，不能空白。
2. 左侧段列表、中间编辑区、右栏语境的 Tag 数量和值应一致。
3. 单行 Tag 段、无 Tag 段、多行段都不得因 runs 扁平/嵌套差异而空白。
4. 点击原文 Tag 仍应打开项目规则编辑器。


## E38 切段刷新 TM/TB（2026-11-29）

1. 选中 A 段，记录右侧 TM/TB 条数。
2. 切到 B 段，再切回 A 段：右侧必须恢复 A 段结果，不能保留 B 段或空白。
3. 60 秒内再次切回同一段应立即显示缓存结果；超过缓存时间后重新请求。
4. 首次冷请求仍允许等待 memoQ 服务端；失败时不要用上一段结果冒充当前段。


## E39 工作区跟手度/内存冒烟（2026-11-29）

1. 连续 3 秒刷新期间不要反复重建段列表和当前编辑行；同一段 DOM 节点应保持，不闪、不跳光标。
2. 快速切段时 TM/TB 显示“正在读取记忆与术语…”，请求进行中不能被 3 秒刷新重复重启。
3. 切回 60 秒内看过的段应立即显示缓存命中；缓存数量有上限，不应随浏览段数无限增长。
4. 快速输入过滤词时列表不卡顿，停止输入后结果正确；点击列表行仍能切段。
5. 反复选择同一段不应产生越来越多定时器/监听器；草稿保存完成后定时器应释放。


## E40 TM/TB 缓存新鲜度（2026-11-29）

- 冷加载：TM/TB 请求与 segmentInfo/QA 并行走，不等详情全部完成才发起。
- 缓存：先立即显示；缓存超过约 5 秒后后台 revalidate；可见结果窗口内更新，失败保留旧结果。

1. 首次打开一段等待冷加载；切走再切回，应先立即显示缓存结果。
2. 缓存显示后等待约 1.2 秒，后台应重新请求一次；期间 TM/TB 不应闪空或回到“正在读取”。
3. 若队友在此期间新增/修改了 TB 或 TM，后台刷新完成后结果应更新；失败时保留旧结果并清除刷新状态。
4. 项目 Tag/术语编辑后，下一次聚焦该段应在缓存有效期/后台刷新后反映变化。
5. 停留在同一段约 20 秒，后台自动刷新一次，不遮挡/闪空当前结果；失败保留旧结果。


## E41 UI 可读性修复（2026-11-29）

1. 更多菜单打开设置并高亮“界面主题”：左侧强调条不得压住标题/说明文字。
2. 选中 100% 或 101% 的 TM：详情区不显示“原文差异”；低于 100% 才显示。
3. 段列表过滤支持原文、译文、角色和 Tag 值；例如搜 `${Playername}` 能命中对应段。
4. 未选中段也始终显示 Tag 值，不得在选中后才替换为正确值。


## E42 背景分层 / Tag 样式 A（2026-11-29）

1. 上传浅色图片后：图片应只作为环境层可见，编辑区文字表面保持高对比度。
2. 调整强度/模糊/暗化/面板不透明度：面板外与玻璃面板内的图片可见度变化，文字对比度不下降；
   “仅显示在面板外”会让面板变回不透明，背景只出现在卡片外。
3. 窄窗口/深色主题下：背景不压过 Text/Tag/QA；设置高亮不挡字。
4. Tag：占位/变量为紧凑暖砂胶囊 + ◇；道具/Sprite 使用图标；颜色 Tag 只给文字上色 + 左侧细色条；不再使用实心橙底和圆点。


## E43 背景可见性 / 行内 Tag 对齐（2026-11-29）

1. 关闭“仅显示在面板外”，强度 50–60%，面板不透明度 55–65%：背景应能在面板内看到，文字仍清晰。
2. Tag 与同行正文垂直居中对齐，不得明显下沉；Tag 不占固定行高，不把正文行距撑开。
3. Tag 默认无实底/粗边框；hover 才出现轻背景；占位仍以极轻 sand 提示。
4. 背景对比、深色主题、长 Tag 与图标 Tag 均不压过正文。


## E44 三套成对主题 / Tag 配色（2026-11-29）

1. 设置中只出现 Paper / Mist / Graphite；旧 teal/blue/violet/warm/dark 配置自动映射。
2. 切换界面主题：编辑器默认跟随同一套表面；手动选择“单独覆盖”后保持覆盖。
3. Graphite 下顶部、左栏、编辑区、右栏、Tag、QA/TM 文本均保持可读对比，不出现纯白编辑区。
4. Tag 配色选择中性/桑青/雾蓝/紫灰/暖砂/玫瑰后，Tag 文字与图标颜色变化，行内布局和字号不变；颜色 Tag 的真实颜色不被覆盖。
5. 占位 Tag 不再显示额外圆点/菱形；道具/Sprite 图标仍保留。


## E45 编辑区线条 / 术语高亮（2026-11-29）

1. 原文/译文之间只保留一根发丝分隔线，左侧滚动条不再形成第二根突兀的线；分隔线上下渐隐，hover 时才变强调色。
2. 编辑器术语命中仅显示背景高亮，不再加下划线；原文/译文高亮强度可区分。
3. 深色 Graphite 下分隔线、滚动条、术语高亮仍清晰但不过亮。


## E46 拒绝状态同步（2026-11-29）

1. 在未修改的段上直接拒绝：不得先产生一次 edited 写回；服务端状态与左栏都应为 rejected。
2. 有未保存修改时拒绝：先保存必要内容，再执行拒绝，最终仍为 rejected。
3. 拒绝后打开 Engine：当前行状态应重新读取为拒绝；若仍显示旧徽标，记录为待修。
4. 在 Engine 内确认/拒绝：编辑器仍应通过 `row-changed`/`rows-updated` 立即同步。


## E47 叠加筛选（2026-11-29）

1. 打开筛选：搜索框下出现“筛选”按钮，打开后是条件面板。
2. 先添加 `原文 包含 A`，应用；再添加 `译文 包含 B`，结果必须同时满足两条。
3. 条件 chip 可单独删除；清除全部恢复完整列表。
4. 原文/译文/Tag/角色/全文五种字段都可选，正则只作用于自己的条件。
5. 过滤只改变已加载段列表，不应让编辑区丢当前段。

## E48 TM 插入 Tag 占位（2026-11-29）

1. 检索含 `[mark]` / `[mq:...]` 的 TM，双击或 Ctrl+数字插入。
2. 插入后的译文不得出现字面 `[mark]`；标签占位不进入正文。
3. 原文没有对应 Tag 时，该 Tag 不插入；保留纯文本部分。
4. 原文有对应 Tag 时，仍以纯文本安全插入，不写坏当前 token 流。
