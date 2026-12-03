# Serapi 交接文件（2.1.7 主线）

> 给新工作区/新会话用。**不要**把真实 memoQ URL、项目/文档/术语库 GUID、用户名、原文/译文、抓包样例写进本文件、提交、Issue 或 fixture。
>
> 1.x/PyQt 历史交接、路线、限制和需求已归档到 [docs/archive/1.x-pyqt/](docs/archive/1.x-pyqt/README.md)，不要从旧文档继续开发。

## 身份与状态

- 项目：**Serapi**，GitHub 仓库 `Mameko230/serapi`（public）
- 当前版本：`2.2.0`，单一来源 `serapi_shared/version.py` 的 `APP_VERSION`
- 最新 Release/tag：`v2.2.0`（Windows Setup-only）
- 当前 `main`：2.2.0 Setup-only、术语方向/增量高亮、段列表手感与静态羽化（以 `git log -1` 为准）
- 技术栈：Electron 45 宿主 + 本地 workspace + memoQ Engine BrowserView + Python stdio sidecar
- PyQt6 / 1.x 源码：已归档到 `archive/1.x-pyqt` 分支和 `archive-1.x-pyqt-2026-12-01` tag；main 不再包含 `app/`。


## 2026-12-03 2.1.7 改动

- **启动页**：不再自动弹出连接页；无文档时进入可操作首页，顶栏设置、更多、检查更新可用。
- **自动恢复**：连接页“记住上次打开的文档”默认勾选；启动时按已保存服务器后台加载上次文档或服务器页。文档行到达后进入工作区；登录过期/失败回首页提示，不自动弹连接页。
- **上次文档**：只写本机 `localStorage`，不写日志/Release；取消勾选立即清除；服务器 origin 不一致不自动恢复。
- **空态**：个人词库（导入/新增/示例格式）、QA 规则（A：打开现有规则面板）、命中区（loading/空/失败重试）、语词检索（缩短/切方向/清空）、无文档由首页承接。
- **QA 自定义规则构建器（B）**：本次不做，已记录 `docs/BACKLOG.md`。
- **守卫**：`electron/tests/workspace-contract.js`、`tests/test_lint.js`、SMOKE E150–E154；当前全量离线 61/61，Electron contracts 10/10。
- 2.1.7 已进入发布流程；正式包真机仍需验证首页、cookie 自动恢复、上次文档、更新弹窗和空态（E150–E154）。

## 当前架构

- `electron/main.js`：窗口、Engine BrowserView、单实例、托盘/菜单、配置、更新检查、打包入口
- `electron/workspace/`：编辑工作区（段列表、原文/译文、TM/TB、术语、QA、设置、语词检索、相似句）
- `electron/preload.js`：workspace 唯一 host API
- `electron/sidecar.py`：Python JSON-RPC sidecar（无 PyQt）
- `bridge/`：注入 memoQ 页面的 JS（行 API、读写、过滤、命中等）
- `serapi_shared/`：版本、用户数据、个人资产等共享 Python 模块
- `tests/`、`electron/tests/`：离线测试与 Electron contracts
- `.github/workflows/release.yml`：tag 触发的 Windows/macOS 发布流水线

## 测试与门禁

在仓库根目录：

```powershell
python tests/run_all.py --full
```

在 `electron/`：

```powershell
npm test
```

门禁要求：

- 全量离线测试通过；
- Electron contracts 全部通过（当前主线 7 个 contract，具体以 `electron/package.json` 和 `.github/workflows/` 为准）；
- 新增/修改打包资源必须过 `tests/test_packaging.py` / packaging contract；
- 真实 bug 必须留下守卫，并登记 `docs/BUGS.md`、`docs/SMOKE.md`；
- 真实行为改动没有真机结果时只能写“已实现，待真机验证”。

## 当前功能边界

以 [docs/LIMITATIONS.md](docs/LIMITATIONS.md) 为准，重点：

- 新版编辑器写回/确认走 rowId + HTTP 行接口，非合成快捷键；
- 段列表按行数据 API 分页，长文档行号连续；过滤/相似句/角色历史等只覆盖已加载窗口；
- TM/TB、术语编辑/快捷添加、语词检索、实时 QA、相似句、双选区、背景持久化已接；
- 新编辑器 Ctrl+E 术语添加浮层仍缺；
- TB 条目删除受 memoQ HTTP 405 限制，UI 隐藏删除入口；
- macOS 产物未签名/未公证，真实登录、写回、菜单栏交互仍待真机验证。

## 当前 P0 红线

见 [docs/MUST_DO.md](docs/MUST_DO.md) 与 [docs/P0_GUARD_INDEX.md](docs/P0_GUARD_INDEX.md)。摘要：

- 不写错行、不假保存、不丢译文；
- 确认与写回使用同一 rowId；
- 无编辑不无意改状态；
- 换行 Tag 不丢不多；
- 不绕过只读/锁定/跟踪修改/WritePolicy；
- 不泄露真实 URL/GUID/项目内容/账号；
- 写回/确认失败保留本地内容。

改动涉及以上任何一项，必须补对应守卫并跑必要测试。

## 下一步优先级

1. **i18n 文案迁移**：骨架已合入；按界面分批迁移，维持 known-debt 只减不增。
2. **新编辑器 Ctrl+E 术语添加**：当前只支持旧版，是直接功能缺口。
3. **长文档性能**：先按 `docs/PERFORMANCE.md` 测量 500/1000/2500 段，再优化；不要盲改。
4. **macOS 发布信任**：签名/公证、Gatekeeper 首次打开、真实登录/写回/菜单栏验证。
5. **状态抖动/段信息**：临时诊断 trace 已移除（避免敏感数据落盘）；以离线状态机测试 + `docs/SMOKE.md` 真机步骤为准。
6. **10,000 段性能**：当前是完整骨架 DOM + 100 段块缓存，未做 10k 冒烟；下一步按 `docs/PERFORMANCE.md` 测量后再决定是否做真正虚拟 DOM。

## 发版流程

1. 用户明确说“准备发版 x.y.z”，才提升版本号并准备 Release；
2. 更新 `serapi_shared/version.py`、`electron/package.json`、README 版本、CHANGELOG/Release notes；
3. 跑全量测试 + Electron contracts；必要时构建 portable/installer 并做真机冒烟；
4. 本地 commit + tag `vX.Y.Z`；
5. 用户明确确认后才推送 `main` 和 tag；当前本机使用 SSH remote；
6. tag 推送后仅 Windows workflow 构建并上传 **Prerelease**；本轮 macOS 包不打；详见 `docs/RELEASE_WINDOWS_PRERELEASE.md`。

没有用户明确指令：不 commit tag、不建 Release、不推版本号、不擅自跑全量测试。

## 接手时先看

1. `README.md`、`TESTING.md`
2. `docs/MUST_DO.md`、`docs/P0_GUARD_INDEX.md`、`docs/LIMITATIONS.md`
3. `electron/main.js`
4. `electron/workspace/app.js` / `index.html` / `styles.css`
5. `bridge/rows_api.js`、`bridge/segment_api.js`、`bridge/row_ops.js`
6. `electron/sidecar.py`、`serapi_shared/version.py`
7. `docs/RELEASE_2.0.4.md`、`docs/SMOKE_RESULTS.md`、`docs/BUGS.md`

本文件不要整篇塞进上下文；按索引取节。
