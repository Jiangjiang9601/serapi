# 1.x / PyQt 历史文档归档

> 这里只保存历史文档，**不是当前开发依据**。
> 当前交接、路线、限制和需求请从仓库根目录 `HANDOFF.md`、`ROADMAP.md`、`docs/LIMITATIONS.md`、`docs/BACKLOG.md` 开始。

| 归档文件 | 原路径 | 说明 |
|---|---|---|
| [HANDOFF_1.x_PYQT.md](HANDOFF_1.x_PYQT.md) | `HANDOFF.md` | PyQt/1.x 时代交接，含旧架构、旧发布流程和历史冒烟 |
| [ROADMAP_1.x.md](ROADMAP_1.x.md) | `ROADMAP.md` | 1.x 发布前路线与社区计划 |
| [LIMITATIONS_1.x.md](LIMITATIONS_1.x.md) | `docs/LIMITATIONS.md` | 混合了 PyQt 与早期 Electron 边界的旧限制说明 |
| [BACKLOG_1.x.md](BACKLOG_1.x.md) | `docs/BACKLOG.md` | 1.x 时代需求池，部分已实现或已过时 |

## 代码归档

- `app/`、根 `Serapi.spec`、`installer/Serapi.iss`、PyQt6 专用测试已从 main 移除；
- 完整源码在分支 `archive/1.x-pyqt` 和 tag `archive-1.x-pyqt-2026-12-01`；
- `docs/ELECTRON_PARITY.md`、`docs/PARITY_GAP.md`、`docs/electron-migration.md` 保留为迁移历史记录，不再作为当前架构依据。

## 归档规则

- 新功能、新限制、新版本计划不要再写进本目录；
- 只有确认属于 1.x/PyQt 历史、且当前主线不再依赖的文档才归档；
- 归档提交前仍按仓库规则跑必要测试门禁；纯文档改动是否需要全量测试由维护者确认。
