# Serapi 2.0.0 发布说明

- 日期：2026-11-29
- 平台：Windows x64 portable（未签名）
- 产物：`electron/dist/Serapi 2.0.0.exe`
- 大小：126,028,157 bytes
- SHA256：`2DDB6DC11E4BD07B64792A58EA6D3ADFDDC91A7A021E10DDBEBE92AD3EB6A848`
- 代码：`main` / tag `v2.0.0`

## 更新内容

### Electron 工作区
- Electron 45 工作区正式版：三栏布局、Engine 多标签 BrowserView；
- 真实项目名/文件名/语言对 header；
- TM 原文差异、TB 术语详情/编辑、术语高亮、安静命中卡片；
- 段列表长文档分页、跳行、锁定/跟踪写保护、确认/拒绝状态同步；
- 保存、确认、拒绝、写回失败提示与恢复。

### 本轮新增
- **叠加筛选**：原文/译文/Tag/角色/全文条件按顺序 AND 过滤；条件 chips 可删、可清除；
- **TM 插入安全化**：TM 的 `[tag]`/`[mark]` 占位不再作为字面文本插入；原文没有对应 Tag 时不插入该 Tag；
- **成对主题**：Paper / Mist / Graphite；编辑器默认跟随界面主题，可单独覆盖；旧 teal/blue/violet/warm/dark 自动迁移；
- **Tag 配色**：跟随主题/中性/桑青/雾蓝/紫灰/暖砂/玫瑰；Tag 保持行内样式，颜色 Tag 保留真实颜色；
- **背景系统**：独立环境层、玻璃面板、强度/模糊/暗化/面板透明度/仅面板外显示；
- **编辑器细节**：单根渐隐列分隔线、主题滚动条、术语只用背景高亮、Tag 基线对齐；
- **性能/稳定性**：状态轮询无变化跳过 DOM 重建、TM/TB 缓存有界、草稿定时器释放、登录 Cookie 只保留原生 Chromium store。

### 工程与验证
- 离线全量：81/81 通过；
- Electron 契约：host / platform / sidecar / workspace / packaging 全部通过；
- 打包版：登录、真实文档读取、5 段列表、Tag、TM/TB 命中、叠加筛选、主题切换通过；
- N1–N29 矩阵重跑结果见 `docs/SMOKE_RESULTS.md`，未覆盖项已在下方列明；
- 感谢贡献者 **Mameko230** 与 **Guan Wei** 的代码、测试与真机反馈。

## 已知限制

- **TB 条目删除不适用于 memoQ WebTrans 新版**：DELETE 接口返回 HTTP 405；Serapi 已隐藏删除入口，请在 memoQ 自己的术语库 UI 删除；
- 锁定行、跟踪修改、QA 实际告警、个人词典数据、F9 换行 tag 等少数 N 项未在本次打包环境全部重跑，详见 `docs/SMOKE_RESULTS.md`；
- SSO/Mac 真机、签名安装包待外部条件；
- 角色既往译法全文范围、段信息部分字段受 memoQ API 限制；
- 新版 memoQ 不提供 contextId；部分注释/上下文只能从预览 HTML 读取。

## PyQt6 退役

见 `docs/PYQT6_RETIREMENT.md`：保留到 2026-01-29，之后从主分支移除；历史版本由 `v1.2.2` / `v2.0.0` tag 保存。
