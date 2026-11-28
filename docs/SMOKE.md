# 真机 / 源码冒烟

> 结果口径（2026-11-29 起）：结果列只允许 `☑ 通过` 或 `☐ 未验证`。
> 环境没触发（未打 quarantine、没有第二实例、没有真实服务器）一律记 `☐`，并在备注写清为什么没触发。
> 不允许出现「☑ 但没触发」——那等于把「没测到」记成「测过了」。



## FINAL_PACKAGE_SMOKE（2026-11-28）

- installed/portable build starts, sidecar packaged, bridge ready
- source-smoke script passes against packaged window
- graceful quit then delete serapi-cookies.json → restart restores login from native Cookies
- artifacts: Serapi Setup 2.0.0.exe / Serapi-2.0.0-win.zip


## PACKAGED_RETURN_TB（2026-11-29）

- Engine tab 条“← 返回”点击后 engineVisible=false
- Engine 内 Esc 返回（真实按键）
- Ctrl+Shift+W 本地处理仍生效
- 第 5 段 TB 命中：8 条命中、6 条 TB（激活 memoQ 行后）
- TB 命中“编辑术语”打开已加载条目，状态“修改后点击保存”


## PACKAGED_NAV_HITS（2026-11-29）

- Ctrl+Enter 确认第 2 段 → 当前段跳到第 3 段
- Engine 拒绝第 1 段 → workspace seg1 在 2.4s 内变为 rejected
- 第 5 段命中 8 条：TM 2、TB 6；编号 1..8；筛选计数 全部8/TM2/TB6/AR0
- TB 命中编辑术语 → 状态“修改后点击保存”
- tab 条返回按钮 → engineVisible=false


## E11 段列表译 Tag / QA Tag 值 / 插入光标（2026-11-29）

1. 选中有 Tag 的段（源/译都有 Tag）：段列表译文必须显示和原文同款 Tag，而不是纯文本。
2. QA 出现“缺少/多出 tag”时，消息显示 memoQ 显示值或 `#编号`；不得显示 `mq:*`。
3. 在译文某行中间放置光标，双击 TM/TB 命中插入：文本必须落在光标处，不能落到段首。
4. 语境卡说话人显示为与其它 UI Tag 一致的小胶囊（mono 小字、浅底、边框）。
5. 核对 Ctrl+数字编号与命中行 `1..N` 编号一致。
