# 真机 / 源码冒烟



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
