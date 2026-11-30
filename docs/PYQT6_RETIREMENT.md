# PyQt6 / 1.x 代码归档记录

- 归档日期：2026-12-01
- 状态：**已完成归档并从 main 移除**
- 归档位置：
  - 分支 `archive/1.x-pyqt`
  - tag `archive-1.x-pyqt-2026-12-01`
  - 历史 `v2.0.0` tag 同时保留
- 从 main 移除：`app/`（PyQt6 UI）、根 `Serapi.spec`（旧 PyInstaller）、`installer/Serapi.iss`、PyQt6 依赖、PyQt6 专用测试和旧探针脚本。
- 迁移到当前主线：
  - `app/i18n.py` → `serapi_shared/i18n.py`
  - `app/qa_rules.json` → `serapi_shared/qa_rules.json`（sidecar 与 PyInstaller data 同步）
  - `app/rowref.py` → `serapi_shared/rowref.py`
- 当前测试基线：`tests/run_all.py --full` 为 56/56（16 py + 40 js）；Electron contracts 仍为 10/10。
- 恢复方式：`git switch archive/1.x-pyqt` 或 `git checkout archive-1.x-pyqt-2026-12-01`。
- 规则：新功能不再写进归档分支；历史文档见 `docs/archive/1.x-pyqt/`。
