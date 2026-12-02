# Serapi 2.1.2

Windows x64 正式 Release。macOS 暂停，不包含 macOS 包。

## 更新摘要

- 更新检查改为 Atom feed 优先 + 本地缓存，不再被 GitHub API 限流卡住；
- API 限流时显示可重试时间；
- 原文多行、译文单行的段可用 ↓ 正常切到下一段。

## 重点变化

### 更新检查

- GitHub API 未认证额度只有 60 次/小时；现在：
  - 优先读取 Atom release feed；
  - 成功结果缓存 15 分钟；
  - API 仅作为兜底；
  - 403 时读取 `x-ratelimit-reset`，显示具体恢复时间；
- 手动检查会强制刷新，自动启动检查优先使用缓存；
- 更新弹窗继续显示 Release 的“更新摘要”。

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

- Windows portable：`Serapi.2.1.2.exe`（150,456,675 bytes，SHA256 `C0F19DEB0729C9DC3183E94CF366C0BF9075EC77CC171762DE207D00112DF19F`）
- Windows installer：`Serapi-Setup-2.1.2.exe`（194,880,306 bytes，SHA256 `F90FF5C8981AB959E452D32EF4F69BE7BAE3F8467A047DB2759C0564BE9CA65B`）

以上为 tag `v2.1.2` 触发的 Windows workflow 最终产物。
