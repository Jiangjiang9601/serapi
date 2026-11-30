> Windows/macOS 分工见 [RELEASE_WINDOWS_PRERELEASE.md](RELEASE_WINDOWS_PRERELEASE.md)。

## 0. P0 功能不变量门禁（2026-11-30 起，发布前置）

> 详细映射见 `docs/P0_GUARD_INDEX.md`；任何一项未过，不得声称 P0 完整实现。

- [ ] 写回只作用于当前选中 rowId；写后服务器回读内容一致（P0-01/P0-02）
- [ ] 确认与写回使用同一 rowId；确认后服务器状态回读正确（P0-04）
- [ ] 无编辑操作不改状态；确认后自动跳转到已确认段仍保持已确认（P0-05）
- [ ] 源多行/目标单行写回不产生多余换行 Tag；主动加行才产生（P0-06）
- [ ] 只读/锁定/跟踪修改/WritePolicy 拒绝路径已验证（P0-07）
- [ ] 写回/确认失败保留本地编辑，不显示假成功（P0-09）
- [ ] 真实长文档滚动加载后写回、刷新、切文档仍存在（P0-01/P0-02/P0-03）
- [ ] 隐私脱敏检查通过，fixture 均标注 `synthetic: true`（P0-08）
- [ ] `docs/P0_GUARD_INDEX.md` 状态已更新；待真机项未写成已通过

# 发布检查清单（Release Gate）

> **Windows Prerelease（2026-11-30 起）**：tag 只触发 Windows workflow，Release 默认 Prerelease；维护者本机不预打 Windows 包。macOS 由贡献者本机构建并补传到同一 Release；确认后维护者再 promote latest。细则见 `RELEASE_WINDOWS_PRERELEASE.md`。未跑全量 N1–N24 时，必须在 Release notes 明列未覆盖项。

## 1. 代码与测试

- [ ] `python tests/run_all.py --full` 全绿
- [ ] `node --check bridge/bridge.js` 通过
- [ ] 桥接选择器契约测试通过（`test_bridge_contract.js`）
- [ ] 结构回归测试通过（`test_architecture_limits.py`）
- [ ] 没有新增真实 URL / GUID / 正文 / 客户数据
- [ ] CHANGELOG 已更新，版本号与 tag 一致

## 2. 契约与页面结构

- [ ] `app/page_rules.json` 与当前 memoQ 版本匹配
- [ ] 合成/脱敏 fixture 与新选择器一致
- [ ] 如果 memoQ 改版：已记录差异，更新规则包与 fixture，而不是只改代码

## 3. 真机冒烟

- [ ] 在打包安装包（或便携包）上验证本次改动面
- [ ] patch：未跑全量 N1–N15 时，Release notes 明列未覆盖项
- [ ] minor/major：新版 N1–N15 全部通过
- [ ] 旧版 O1–O4 全部通过（涉及旧版改动时）
- [ ] 失败项已修复并重跑

## 4. 打包

- [ ] `PyInstaller` 构建成功，`dist/Serapi/Serapi.exe` 可启动
- [ ] 安装包构建成功（如发 installer）
- [ ] 新页面模块（api_client/editor_state/row_status/symbols/comments/hits/rows_store/rows_api/filter_api/legacy_api/terms_model/terms_api）已打进包
- [ ] `app/page_rules.json` 已打进包
- [ ] 干净环境安装/启动一次

## 5. 发布节奏

- [ ] **快节奏发布**：patch 通过 L0/L1 + 改动面真机验证后可直接发 latest，不再要求 soak
- [ ] minor/major 仍按完整冒烟与回执执行
- [ ] Release notes 明列未覆盖的真机项

## 5.1 macOS 贡献者验收（不跑本仓库 runner）

- [ ] tag 触发的 release workflow 只产 Windows 产物，并默认标记 **Prerelease**
- [ ] 涉及 macOS 时，贡献者按 [RELEASE_MACOS.md](RELEASE_MACOS.md) 在本机跑 `npm test`、`npm run dist:mac` 和最低冒烟并贴回执
- [ ] 回执通过后，维护者把同一个 Release promote 为 latest（`gh release edit <tag> --prerelease=false --latest`）
- [ ] 没有 macOS 回执时，不得把 Prerelease 直接标记 latest
- [ ] 不在本仓库添加 `offline / macOS` 或 `build-mac` job；需要时另开 self-hosted 手动 workflow


## 6. 合规

- [ ] `CONTRIBUTING.md` 红线未被违反（只走 memoQ 公开 API / 页面状态）
- [ ] 隐私声明与部署安全说明已更新
- [ ] 没有新增遥测、上传或自动下载行为

## 7. Electron/Chromium 升级专项（本次发布升级 Electron 时必跑）

> 背景：30.5.1 → 45.5.0 升级后，旧 profile 的 cookie 让登录永远 400、页面显示“服务器不可用”。详见 `docs/AGENT_CHECKLIST.md` 第 10 节。

- [ ] 干净会话登录：`SERAPI_ISOLATED_PROFILE=1` 下 `POST .../login/api/account/login` 返回 200
- [ ] 旧 profile 自动迁移：启动日志出现 `[serapi] profile migration:`，迁移后正常登录 200，且主题/Tag 规则/TB 偏好等 localStorage 设置未丢
- [ ] `userData/profile-version.json` 的 `chromiumMajor` 与运行时 Chromium 主版本一致
- [ ] macOS：`bash reset-login.command` 可用；profile 在 `~/Library/Application Support/Serapi`
- [ ] Release notes 写明“升级后可能需要重新登录 memoQ 一次”；`docs/SMOKE.md` E18 已按新版本更新

