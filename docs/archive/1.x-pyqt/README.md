# 1.x / PyQt 历史文档归档

> 这里只保存历史文档，**不是当前开发依据**。
> 当前交接、路线、限制和需求请从仓库根目录 `HANDOFF.md`、`ROADMAP.md`、`docs/LIMITATIONS.md`、`docs/BACKLOG.md` 开始。

| 归档文件 | 原路径 | 说明 |
|---|---|---|
| [HANDOFF_1.x_PYQT.md](HANDOFF_1.x_PYQT.md) | `HANDOFF.md` | PyQt/1.x 时代交接，含旧架构、旧发布流程和历史冒烟 |
| [ROADMAP_1.x.md](ROADMAP_1.x.md) | `ROADMAP.md` | 1.x 发布前路线与社区计划 |
| [LIMITATIONS_1.x.md](LIMITATIONS_1.x.md) | `docs/LIMITATIONS.md` | 混合了 PyQt 与早期 Electron 边界的旧限制说明 |
| [BACKLOG_1.x.md](BACKLOG_1.x.md) | `docs/BACKLOG.md` | 1.x 时代需求池，部分已实现或已过时 |

## 保留但未移动的内容

- `app/`、`Serapi.spec` 等 PyQt/Qt 源码：按项目决定继续保留为 legacy 回退与历史基线，**不在本次归档中删除或移动**。
- `docs/PYQT6_RETIREMENT.md`：仍是 PyQt 代码退役计划，不是 1.x 交接文档。
- `docs/ELECTRON_PARITY.md`、`docs/PARITY_GAP.md`、`docs/electron-migration.md`：Electron 迁移/对齐的持续记录，保留在原位置。

## 归档规则

- 新功能、新限制、新版本计划不要再写进本目录；
- 只有确认属于 1.x/PyQt 历史、且当前主线不再依赖的文档才归档；
- 归档提交前仍按仓库规则跑必要测试门禁；纯文档改动是否需要全量测试由维护者确认。
