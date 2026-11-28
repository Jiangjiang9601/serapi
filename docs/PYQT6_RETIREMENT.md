# PyQt6 代码退役计划

- 退役日期：2026-01-29（约两个月后）
- 当前状态：`app/` 仍被 Electron 打包的 sidecar 使用（`electron/dist` 的 sidecar 资源），不能立即删除。
- 历史保存：`v2.0.0` tag 保存完整 PyQt6 源码与 Electron 迁移代码，可通过 tag 恢复。
- 退役步骤：
  1. 确认 sidecar 已改为独立打包，不依赖 `../app`；
  2. 从主分支删除 PyQt6 专用 UI/运行时代码和旧 `Serapi.spec` 打包路径；
  3. 保留 `v2.0.0` tag 和发布说明作为历史归档；
  4. CI 全量测试、打包检查通过后发布移除提交。
