# Windows Prerelease 与 macOS 补包规则

> 建立于 2026-11-30。此文件给维护者和贡献者 agent 共用；如果与旧文档冲突，以本文件为准。

## Windows 发版

1. `vX.Y.Z` tag 只触发 `.github/workflows/release.yml`，runner 固定 `windows-latest`；
2. Release 自动标记为 **Prerelease**，不得直接设为 latest；
3. 维护者本机**不预打 Windows 包**；Windows portable/installer 由 tag 触发的 workflow 构建并上传；
4. 不再要求旧版“Prerelease + 3–7 天 soak”；但仍需 L0 全量测试 + Electron contracts 通过。

## macOS 不跑仓库 workflow

1. 不在本仓库增加 `offline / macOS`、`build-mac` 或 macOS runner；
2. macOS 产物由贡献者按 [RELEASE_MACOS.md](RELEASE_MACOS.md) 在本机构建；
3. 贡献者 agent 完成 macOS 构建/最低冒烟后，把 dmg/zip **上传到同一个 Prerelease Release**；
4. 维护者确认 Windows 产物和 macOS 回执都在后，才执行：

```bash
gh release edit vX.Y.Z --prerelease=false --latest
```

## 当前 2.0.4 轮次

- 本轮本机不打包；提交、tag、push 后由 Windows release workflow 产出 Windows 包；
- macOS 包等待贡献者 agent 在 Release 下补传；
- 未收到 macOS 包/回执前，Release 保持 Prerelease。

## 检查点

- [ ] tag 只触发 Windows workflow，没有 mac job
- [ ] Release 默认 Prerelease
- [ ] 本机没有把 dist/vendor 产物提交进仓库
- [ ] macOS 包由贡献者补传，不是维护者伪造
