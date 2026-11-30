# 全文操作与拉取策略审计（2.0.5）

> 用途：把“哪些操作必须读整份文档、哪些只用视口块、如何避免局部结果冒充全文”写成一张表，
> 后续改动任何过滤/查找/扫描/跳行/写回路径前先对照本文。
> 本文描述源码行为；真机结果以 `docs/SMOKE.md` / `docs/SMOKE_RESULTS.md` 为准。
> 标记：**全文 API** = memoQ 文档接口直接返回全文结果；**全量 scan** = 工作区显式按整份文档段号拉取；
> **视口块** = 只加载当前可见附近的 100 段块。

## 新版拉取策略（2.0.5 统一口径）

1. **不经可见窗口读取全文**：`bridge/rows_api.js` 的 `scan(deps, count)`（`scanRows`）按显式
   `rowIds` 分页读取整份文档，写进私有数组，不替换可见窗口、不改 `virtualRowsEnabled` 骨架。
2. **可见窗口按需加载**：`windowRows(startNo, count)` 只取连续块（100 段），供段列表滚动/跳行；
   它与全文扫描互不替代。
3. **全文结果只缓存一份，按文档失效**：过滤语料（原文/译文）与状态索引都带 `doc` + `total` 键，
   切文档立即作废；本机写入/确认/拒绝只补单行，不重扫全文。
4. **请求序号守卫**：每次全文过滤运行带序号；任何 `await` 之后发现序号已旧就丢弃结果，
   旧分类/旧请求不能覆盖新分类（见 `electron/workspace/full-filter.js` 的 `run()`）。
5. **不允许“局部结果 + 全文文案”**：任何声称“全文档”的入口必须在结果里带总数/命中数，
   扫到的行数不足时明确失败并保留上一次结果，不能把已加载块当成全文。

## 逐项审计

| 操作 | 数据来源 | 是否全文 | 质量/正确性策略 | 性能策略 |
|---|---|---|---|---|
| 状态分类过滤（全部/确认/R1/R2/拒绝） | 全量 scan：`rowStatuses`（`POST /rows` `metaOnly`）分块扫描整份文档，本地按归一化状态判定 | 是（状态索引覆盖 `1..N`） | 只使用 `row_status.fromMeta` 归一化后的 `confirmed/reviewer1/reviewer2/rejected`；状态缺失的行计数为“状态未知”，不猜、不纳入；总数与命中数写入过滤栏 | 状态索引缓存 5s（`FILTER_STATUS_TTL_MS`）；分类切换复用缓存只在全文索引上重算；连续点击由 debounce + 序号守卫合并为一次请求；本地确认/拒绝/写回补单行状态 |
| 原文/译文过滤 + 叠加条件 | 全量 scan：`scanRows`（`POST /rows` `entireRow`）整份文档扫描 → sidecar `workspace.normalize` → `SerapiFilter.matches` 本地判定 | 是（命中段号覆盖整份文档） | 扫描行数 < `documentRowTotal` 或归一化后段号缺失时直接失败（“全文读取不完整”），保留上次筛选；过滤栏显示 `全文 N 段 · 命中 M 段` | 整份语料只拉一次并缓存 120s；输入 debounce 350ms；切换条件不重拉；本机写回只补该行语料；外部更新（Engine 直接编辑）事件让语料失效后按需重扫 |
| 段列表渲染（过滤命中行） | 段号骨架 + 命中段号集合；正文按视口块懒加载 | 命中段号是全文；正文仍按需加载 | 只渲染命中段，`data-no` 保持真实文档段号；未加载命中行显示骨架 + 已知状态徽标；点击段/编辑器/TM/TB/写回仍走真实 rowId；清除过滤恢复完整骨架与原滚动位置 | 只对命中行按 100 段块预取（最多 6 块/视口附近），不整篇铺正文 DOM；`virtualLoadedBlocks` 上限 8 块照旧 |
| 查找替换（Ctrl+H） | memoQ 原生查找替换（`openFindReplace`） | 全文 API | 只打开要 memoQ 原生界面，由 memoQ 自己处理全文档范围；Serapi 不复制其状态、不把工作区列表当查找结果 | 无额外扫描；不占用行缓存 |
| 相似句全文扫描 | 全量 scan：`scanRows` 整份文档 | 全量 scan（显式按钮） | 只有用户点“扫描全文”才把范围从已加载段切到全文，并在 Status 显示“全文 N 段”；默认范围仍是已加载段，不静默冒充全文 | 独立的一次性扫描，结果存 `similarFullCorpus`；不替换可见窗口 |
| 跳行（Ctrl+G） | `windowRows` 连续块 / `jumpToRows` 原子窗口 | 视口块 | 跳行前校验目标段号范围；过滤状态下目标不在命中集合时明确提示先清除筛选，不把隐藏段当可见结果；跳行只换数据窗口，不改文档总数 | 只取目标附近约 100 段，不扫全文；`jumpBusy` 防重入 |
| 状态刷新（左栏/事件） | `rowStatuses` `metaOnly` + bridge `rows-updated`/rowIds 事件 | 全量 scan（轻量 metaOnly） | 左栏状态以服务端 `meta.status` 为准；旧快照/缓存不得把已确认行降级（双源校验）；状态变化同步补进过滤状态索引，过滤命中列表不出现“已确认却仍显示在编辑分类”的长窗 | 事件驱动只刷变化行；批量兜底 8–18s 自适应退避；过滤状态索引额外 5s TTL，避免每次点击全量重扫 |
| TM/TB 命中 | 视口块：`prefetchHits`/`GET /rows/<rowId>/hits`（仅当前焦点行，按 rowId） | 视口块（当前焦点行） | 命中只绑定当前焦点行 rowId；过滤结果里点段后仍按该段 rowId 读取，不用活动行兜底 | 相邻行预取 + 60s 缓存 + 后台校验；过滤不改变 TM/TB 绑定 |
| 写回/确认/拒绝 | 视口块：`writeSegment`/`confirmSegment`/`rejectSegment`（按显式 rowId 单行） | 视口块（单行真实 rowId） | 写回/确认使用同一 rowId；不因为过滤、跳行、刷新换行；成功后回读/事件更新状态；过滤只影响“显示哪些行”，绝不能绕过写回校验 | 单行 HTTP；过滤缓存按行补丁更新，不为写回触发全文重扫 |

## 明确不做 / 待真机验证

- **memoQ 原生 filterSet 是否支持行状态字段：待真机验证。**
  `bridge/filter_api.js` 只有构造 `content.source/target` 文本过滤的证据（合成夹具
  `tests/test_new_editor_filter.js`，无真实状态字段响应样本）。因此状态分类使用全文状态扫描，
  不使用原生筛选，也不在代码/文档里声称“已接原生状态过滤”。
  真机抓到状态字段响应样本后，再评估是否把状态分类切回原生 filter。
- **`metaOnly` 是否覆盖每一行：待真机验证。** `bridge/rows_api.js` 注释记录过 metaOnly 可能省略行；
  缺行按“状态未知未计入”显示，绝不猜状态。
- **长文档全文扫描耗时/内存：待真机验证。** 2150 段基线见 `docs/PERFORMANCE.md`；
  10,000 段未验证，不能在任何发布说明里声称通过。
- **过滤状态下删除/新增文档段**：过滤只对打开时的文档总段数生效；切文档时清空过滤状态。

## 守卫位置

- 纯模型/语义：`tests/test_status_filter.js`（五分类映射、全文命中、旧请求丢弃、清除恢复）。
- 工作区运行时：`tests/test_filter_runtime.js`（最小 DOM/host stub 启动 workspace，验证点击分类一次全文扫描、
  命中段号驱动列表、旧分类结果丢弃、过滤中确认/拒绝只补单行、文本过滤命中未加载块、缓存复用、
  点选命中段绑定真实 rowId、清除恢复骨架/滚动；输出 `FILTER_RUNTIME_TEST: PASS`）。
- 静态接线：`electron/tests/workspace-contract.js`（五个分类、无旧分类、全文扫描、
  序号守卫、loading、清除恢复骨架）。
- 文档与源码一致性：`tests/test_full_document_ops.py`。
- 真机：`docs/SMOKE.md` E104（状态分类过滤）与 E105（原文/译文全文过滤 + 性能）。
- 账本：`docs/BUGS.md` 2026-12-01 条目；功能索引：`docs/FEATURE_GUARD_INDEX.md`。
