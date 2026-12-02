# Windows Release 与 macOS 暂停规则

> 建立于 2026-11-30；2026-12-02 起 Windows 直接发正式 Release。此文件给维护者和贡献者 agent 共用；如果与旧文档冲突，以本文件为准。

## Windows 发版

1. `vX.Y.Z` tag 只触发 `.github/workflows/release.yml`，runner 固定 `windows-latest`；
2. Release 直接发布为**正式 release**（`prerelease: false`），并标记 latest；
3. **Windows 包必须构建**（portable + installer），由 tag 触发的 workflow 构建并上传；本地也可构建用于冒烟/校验；
4. 必须更新 `docs/RELEASE_$ver.md`，Release body 同时作为应用内更新摘要来源；
5. 仍需 L0 全量测试 + Electron contracts 通过。

## macOS：暂停

1. 不在本仓库增加 `offline / macOS`、`build-mac` 或 macOS runner；
2. 本轮及后续一段时间 **macOS 包不打**，不等待 macOS 回执；
3. macOS 贡献者暂停贡献，不阻塞 Windows 正式 release；
4. 恢复时另开规则和 workflow 评审，不沿用旧的 Prerelease 等待逻辑。

## 当前轮次

- Windows 包要打：本地构建 portable + installer，或由 tag 触发的 Windows workflow 构建；
- macOS 包本轮不打：不等待、不补传 macOS artifact；
- Release 直接 latest，不因缺少 macOS 包而阻塞。

## 检查点

- [ ] tag 只触发 Windows workflow，没有 mac job
- [ ] Release 为正式 release 且 latest
- [ ] 本机没有把 dist/vendor 产物提交进仓库
- [ ] `docs/RELEASE_$ver.md` 含程序更新摘要
