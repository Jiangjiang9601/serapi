# Serapi 2.1.2

Windows x64 正式 Release。macOS 暂停，不包含 macOS 包。

## 更新摘要

- 更新检查改为 Atom feed 优先，不再被 GitHub API 限流卡住；
- API 限流时显示可重试时间，缓存不会延迟新版本弹窗；
- 长文档刚打开即可正常滚动、跳转；
- 段信息恢复“表格位置”等 metadata；
- 术语例句现在会随新增/编辑一起保存；
- 原文多行、译文单行的段可用 ↓ 正常切到下一段。

## 重点变化

### 更新检查

- GitHub API 未认证额度只有 60 次/小时；现在：
  - 优先读取 Atom release feed；
  - 15 分钟缓存仅作为网络失败兜底；
  - API 仅作为兜底；
  - 403 时读取 `x-ratelimit-reset`，显示具体恢复时间；
- 手动检查会强制刷新，自动启动检查不会因缓存漏掉新版本；
- 更新弹窗继续显示 Release 的“更新摘要”。

### 首次打开与段信息

- 首屏 100 行快照不会再锁死 `virtualTotal`；真实 total 到达后扩展为完整列表；
- 段信息解析 `td.cellheader`（表格位置），并合并同一段跨多个 preview 文件的 metadata。

### 术语

- 新版 REST 创建/编辑术语时保存原文例句、译文例句。

### 引导

- 新手引导支持 Esc 关闭；设置页重看引导前先回到工作区。

### 方向键

- `caretVisualLineInfo` 不再用被 grid 拉高的 `clientHeight` 判断译文行数；
- 改为测量 target 文本 Range 的实际 line tops；
- 原文多视觉行、译文单视觉行时，译文末行按 ↓ 可切到相邻段。

## 验证

- 全量离线：59/59 passed
- Electron contracts：10/10 passed
- dev 实测：GitHub API 403 后 Atom feed 可返回 2.1.1 版本、摘要与 installer SHA256
- 真机/冒烟记录：`docs/SMOKE_RESULTS.md` E125/E126

## 安装包

- Windows portable：`Serapi.2.1.2.exe`（150,456,659 bytes，SHA256 `141E2A19D423D8D88B495CD2101EAC0AC0BB2FE30FF44F37BD407C685E15D76B`）
- Windows installer：`Serapi-Setup-2.1.2.exe`（194,880,970 bytes，SHA256 `73CF3E4EDAB0949E15ADDE450A9797EFFE85D55CDF56B7DF3F90CBA5DF7F8AAB`）

本次为 `v2.1.2` 强制重发，以上为重新构建的最终产物。
