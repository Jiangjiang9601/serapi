# PyQt6 代码退役计划

- 退役日期：2026-01-29（约两个月后）
- 当前状态：`app/` 仍被 Electron 打包的 sidecar 使用（`electron/dist` 的 sidecar 资源），不能立即删除。
- 历史保存：`v2.0.0` tag 保存完整 PyQt6 源码与 Electron 迁移代码，可通过 tag 恢复。
- 第一阶段已完成（2026-11-29）：
  - 新增 `serapi_shared/`：`version.py`、`assets.py`、`write_policy.py`，均无 PyQt import；
  - sidecar 只 import `serapi_shared`，PyInstaller 不再 `--add-data app`；
  - 重建后的 sidecar 包内没有 `_internal/app`、PyQt 源码或 Qt DLL，ping/version/dictionary/write 验证通过；
  - `app/` 中对应模块改为兼容 shim，PyQt6 旧 UI 仍可运行。
- 第二阶段已完成（2026-11-29）：
  - 页面桥接 JS、`page_rules.json`、`lint.js` 已移入 `bridge/`；
  - Electron `APP_DIR` 与 `resources/bridge` 使用新目录，安装包不再带 `resources/app`；
  - PyQt6 `bridge.py` 改读 `bridge/`，PyInstaller `Serapi.spec` 同步更新；
  - 打包版实测 bridge 注入成功、workspace/sidecar 正常。
- 剩余步骤：
  1. 删除 PyQt6 UI、`app/` 兼容 shim、`Serapi.spec` 旧打包和 PyQt6 专用测试；
  2. 终验 `npm run dist:dir` 中不再出现 `resources/app`；
  3. 保留 `v2.0.0` tag 归档。
- 退役步骤：
  1. 确认 sidecar 已改为独立打包，不依赖 `../app`；
  2. 从主分支删除 PyQt6 专用 UI/运行时代码和旧 `Serapi.spec` 打包路径；
  3. 保留 `v2.0.0` tag 和发布说明作为历史归档；
  4. CI 全量测试、打包检查通过后发布移除提交。
