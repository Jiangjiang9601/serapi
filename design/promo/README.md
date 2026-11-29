# Serapi 宣传图

`assets/serapi-demo.png`、`assets/serapi-editor.png`、`assets/serapi-rail.png` 由这套流程从真实运行的工作区截图生成。

- 截图里的项目、文件、人名、译文、翻译记忆、术语和词典释义全部是合成演示数据（`demo-state.json`，`synthetic: true`），不包含任何真实项目、账号或客户内容。
- 画面是应用真实渲染的 UI。`state.js` 只做三件事：载入演示快照、切到纸白主题、把语境栏收起来给编辑器让出位置。
- `compose.py` 只加背景、圆角和阴影，不修改 UI 内容。

## 重新生成

1. 启动开发版，并打开远程调试端口：

   ```powershell
   cd electron
   $env:SERAPI_REMOTE_DEBUG = "9224"
   npm start
   ```

2. 另开一个终端，刷新页面、载入演示数据并截图：

   ```powershell
   node design/promo/capture.js
   ```

3. 生成最终图片：

   ```powershell
   python design/promo/compose.py
   ```

`capture.js` 输出 `design/promo/raw/hero-raw.png`；`compose.py` 以它为源，按比例裁出首图、编辑器细节和右栏细节三张，再套上背景与圆角。

参考截图是 1600×1000 窗口、1.25 倍缩放（1983×1204）。换显示器时裁切比例仍然适用，字体大小会跟随系统缩放。

## 改动文案或数据时

- 只改演示文案：编辑 `demo-state.json`，重新跑第 2、3 步。
- 改了界面布局：先重新截图，再确认 `compose.py` 里的 `CROP_EDITOR` / `CROP_RAIL` 比例仍然对得上。
- 不要往截图里加真实项目名、真实译文、服务器地址或账号。
