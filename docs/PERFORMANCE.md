# 段列表与 Engine 写回性能方案

更新时间：2026-11-29

## 目标

- 长文档加载到 1000+ 段后，滚动、选段、保存仍保持可交互；
- 不为性能牺牲状态正确性：没有编辑操作不改变行状态，写回必须落在当前选中的 Engine 行；
- 所有改动保留离线守卫与真机冒烟步骤。

## 已定位的瓶颈

1. **段列表全量重渲染**：每次加载 100 行后 `renderSegmentList()` 重建全部 `.seg` DOM；行数越大越慢。
2. **状态轮询全量归一化**：`syncRowStatuses()` 每轮 `listRows` 后都调用 sidecar `workspace.normalize`，即使 Engine 行没有变化。
3. **加载与轮询竞争**：滚动加载、跳行、状态轮询同时操作 Engine 缓存和列表，容易让写回/选段变慢。
4. **写回前活动行未对齐**：无限滚动后目标行可能没有挂载 ProseMirror view，`writeSegment` 会落到旧活动行并报“写入行与当前活动行不一致”。

## 已完成（低风险）

- 写回前 `activateRow(target)`，并仅在“写入行与当前活动行不一致”时重试 3 次；这是编辑操作，允许激活目标行。
- 状态轮询改为 `rowStatuses`（`POST /rows` `metaOnly`）只读刷新，不再把 `listRows` 缓存当权威；按已加载段数退避：≤400 段约 3 秒，>400 约 5 秒，>1200 约 8 秒。
- 内容刷新仍用 `rowsSignature` 短路：Engine 行无变化时不调用 sidecar 归一化。
- 滚动加载、跳行进行中时状态轮询让路。
- 空工作区启动时提前绑定分段列表滚动和分割条监听，避免打开文档后功能“看起来坏掉”。

## 诊断日志（临时，2026-11-30）

- `SERAPI_PERF=1` 打开，`SERAPI_PERF_LOG=<path>` 指定 JSONL；默认写系统临时目录。
- 主进程每 5 秒记录 `app.getAppMetrics()`（Browser/GPU/Tab 的 CPU、内存）和 engine/workspace 的 PID；不记录 URL、GUID、正文。
- workspace 每 5 秒聚合输入/选区/草稿/渲染/状态刷新耗时，并记录 `event` timing（input 到下一帧）与 `long-animation-frame`；只记录数字。
- 实测（16 核开发机，6× CPU 降速，软件合成）：452 次 input 处理器平均 0.13ms；`rowStatuses` 平均约 300ms/次；GPU 进程峰值约 4%。说明纯 JS 输入链路不是低配卡顿的主因，合成/GPU 路径更值得继续 A/B。
- 更多菜单提供可选“性能模式”（`perf-lite`）：关闭背景图/毛玻璃/面板 filter，不改变正文和写回；默认关闭，低配或软件合成环境可手动开启。
- 状态同步改为事件驱动：`row_status.observe` 把变化行 `rowIds` 带给 workspace，只对 1–2 行做 metaOnly/行缓存刷新；全量对账从 3/5/8 秒退避到 8/12/18 秒。避免 628 行每次全量轮询带来的 300–800ms 周期性开销。

## 下一阶段（按风险从低到高）

### P1 增量列表更新

- 拆出单行 HTML 生成函数；
- 向下加载时只 append 新行，向上加载时只 prepend 前一批；
- 加载完成后按新增高度修正 `scrollTop`，不重建现有节点；
- 守卫：加载前后当前选中段、滚动位置、状态 badge 不变。

### P2 状态轻量化

- sidecar 增加 `workspace.statuses`（只返回 no/key/status/locked），状态轮询不再归一化 token/tag；
- 列表 badge 只更新状态变化的行，不替换节点；
- 守卫：状态变化、锁定、确认后的 pending 状态与现有行为一致。

### P3 列表窗口化

- 只渲染可视区域上下各一屏的段；上下用 spacer 撑高；
- 保留 `scrollToSegment`、跳行、键盘选段、拖选行为；
- 性能验收：2500 段连续滚动 30 秒无明显掉帧，选段/保存延迟 < 150ms（不含 Engine 网络）。

### P4 Engine 侧测量

- 记录 `listRows`、`startRows`、`readSegment`、`writeSegment` 的耗时分布；
- 对同一文档做 100/500/1000/2500 段基准，防止后续回归；
- 只做数据采集，不把真实 URL/正文写入日志或提交。

## 暂不做

- 不为了性能放宽写回校验或跳过 Engine 状态同步；
- 不在状态查询失败时乐观伪装成功；
- 不把整份文档一次性塞进 DOM 或一次性请求到底。

## 真机验收

- SMOKE E64：空启动后打开文档，滚动/分割条无需重启；
- SMOKE E65：滚动加载后选行保存/确认，写回目标行正确；
- 加载到 1000+ 段后滚动和切换段，列表不卡死、不跳回旧段；
- 任何性能优化都必须先跑全量离线测试和五个 Electron contracts。
