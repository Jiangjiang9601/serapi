# Serapi 2.0.0 发布说明

- 日期：2026-11-29
- 平台：Windows x64 portable（未签名）
- 产物：`electron/dist/Serapi 2.0.0.exe`
- SHA256：`50423AE2AC2C5FFAA21ABCBE7668C0F8CE206F93C19DD4386BC692DE04638BAF`

## 验证

- 全量离线测试 78/78 通过；
- 源码长文档实测：登录跨重启、100 段加载、项目名/语言对 header、原生过滤计数与恢复、TM/TB 命中、术语编辑保存；
- 打包版启动实测：workspace、Engine tab 条、packaged sidecar 正常。

## 已知限制

- memoQ 新版术语删除 API 返回 405，UI 暂不提供删除入口；
- SSO/Mac 真机和签名安装包待后续；
- 角色既往译法全文范围、段信息部分字段受 memoQ API 限制。

## PyQt6 退役

见 `docs/PYQT6_RETIREMENT.md`：保留到 2026-01-29，之后从主分支移除，历史版本由 `v2.0.0` tag 保存。
