# Serapi 2.0.4

## 更新内容

### 长文档行模型

- 打开文档先建立完整 `1..N` 段号骨架，正文按约 100 段一块从 memoQ 行 API 加载；
- 块缓存有上限，远处块会淘汰；未加载行只显示段号 + skeleton，不显示旧内容；
- 滚动只加载视口附近的块，不改变当前选中行；编辑器、TM/TB 始终绑定焦点行；
- 手动选段后，加载完成前不会被滚动同步覆盖；块加载不重渲染正在编辑的编辑器，不抢光标。

### 段信息与命中

- 段信息预览解析全部 `preview/meta.files`，不再只读第一个 htmlp；长文档第 1000+ 段可显示角色/上下文/extras；
- 空 label / 空 speaker 按原文留空，不再继承上一段；
- TM/TB 按 rowId 拉取，不依赖 Engine 活动行；相邻行预取复用，减少选段等待；
- 同块并发请求共享 Promise，指针/滚动提前预取；选行请求优先，减少预取争抢。

### UI 与交互

- 右栏恢复 `QA / 记忆与术语+详情 / 段信息 / 词典` 原顺序，QA 始终可见；
- 相似句改为低存在感抽屉，只展示高精度单句/句组模式，支持显式全文扫描；
- 新增外观“文字对比度：标准 / 加深 / 高对比”；
- 段列表细滚动条、skeleton 加载态和文本对比度样式统一。

### i18n 骨架（PR #6）

- 合入 `app` / `inject` / `electron` 三命名空间骨架、占位符规则和 sidecar 错误码映射；
- 现有界面文案不整体迁移；`i18n-known-debt` 维持只减不增；
- 新增语法/冲突标记门禁，workspace 前端脚本会在契约阶段执行解析检查；
- 修复 preload 通用兜底遗漏、文档路径不一致和冲突标记阻断问题。

### 诊断与隐私

- 移除临时 `SERAPI_TRACE` 诊断代码与 `start-trace.cmd`，不再向 userData 写入诊断 JSONL；
- 保留离线状态机测试和 SMOKE 真机步骤作为后续诊断入口。

## 验证

- 全量离线测试：`98/98 passed`
- Electron contracts：`10/10 passed`
- `scripts/check_i18n.py`：0 errors / 0 warnings
- 真机（`CFO思考.xls`，2150 段）：完整段号骨架、100 段分块加载、滚动焦点不变、第 1700 段手动选中保持、TM 命中读取正常

## 已知限制 / 待真机验证

- 本轮真机验证覆盖滚动、选中、段信息、TM/TB；写回/确认的最终真机回归未在本轮重跑，发布前按 `docs/SMOKE.md` E65/E68/E71/E87/E103 复核；
- 超长文档的 DOM 仍为完整段号骨架（内容按块加载），10,000 段的滚动性能未做专门冒烟；
- 相似句仍是启发式结构匹配，`『…』` 子句模板必须人工核对；
- 本轮不打 macOS 包；后续 macOS 产物未签名/公证时 Gatekeeper 需手动放行；
- 现有界面文案仍以中文为主，i18n 迁移按界面分批跟进。

## Windows / macOS 产物

- Windows portable/installer 必须构建；本轮已本地产出 portable + installer；
- 推送 `v2.0.4` tag 后由 Windows release workflow 构建并上传 **Prerelease**；
- 本轮 **macOS 包不打**，不跑 macOS workflow/runner；
- Release 保持 Prerelease；后续需要 macOS 时再按 `docs/RELEASE_MACOS.md` 补包。

## 本地构建校验（Windows）

- portable：`Serapi 2.0.4.exe`，149,894,897 bytes，SHA256 `C66430E0CC77D5791D8B4681BD0C51C3773860241F5836668D12C4A3698E108C`
- installer：`Serapi-Setup-2.0.4.exe`，194,057,070 bytes，SHA256 `06678860ADBF683B3E74D5CB74074DE63A16E1A35991BF96F4459312C484BCFD`
- `PACKAGE_CLEAN`：win-unpacked 无本地 Chromium profile/user data；
- asar 已确认包含 `i18n/locales.json`、`i18n/zh-CN/{app,electron,inject}.json`、`i18n/en/{app,electron,inject}.json`。
- 以上是本地构建校验；CI 上传包的 checksum 以 Release body 自动追加内容为准。
