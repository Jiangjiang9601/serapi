# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller 打包配置（onedir）。

用法：
    pip install -r requirements.txt pyinstaller
    pyinstaller --noconfirm Serapi.spec

产物：dist/Serapi/（内含 Serapi.exe 与运行库）。
"""
from PyInstaller.utils.hooks import collect_data_files

datas = [
    ("bridge/bridge.js", "bridge"),   # app/bridge.py 运行时读取
    ("bridge/api_client.js", "bridge"),
    ("bridge/editor_state.js", "bridge"),
    ("bridge/editor_detect.js", "bridge"),
    ("bridge/row_status.js", "bridge"),
    ("bridge/symbols.js", "bridge"),
    ("bridge/comments.js", "bridge"),
    ("bridge/segment_info.js", "bridge"),
    ("bridge/concordance_api.js", "bridge"),
    ("bridge/row_ops.js", "bridge"),
    ("bridge/tm_hits.js", "bridge"),
    ("bridge/segment_api.js", "bridge"),
    ("bridge/preview_context.js", "bridge"),
    ("bridge/old_editor.js", "bridge"),
    ("bridge/segment_view.js", "bridge"),
    ("bridge/capabilities.js", "bridge"),
    ("bridge/new_rows.js", "bridge"),
    ("bridge/row_focus.js", "bridge"),
    ("bridge/old_rows.js", "bridge"),
    ("bridge/page_info.js", "bridge"),
    ("bridge/page_api.js", "bridge"),
    ("bridge/tags_api.js", "bridge"),
    ("bridge/terms_add.js", "bridge"),
    ("bridge/row_list_old.js", "bridge"),
    ("bridge/filter_workflow.js", "bridge"),
    ("bridge/new_rows_dom.js", "bridge"),
    ("bridge/page_helpers.js", "bridge"),
    ("bridge/hits_api.js", "bridge"),
    ("bridge/rows_runtime.js", "bridge"),
    ("bridge/hits.js", "bridge"),
    ("bridge/lint.js", "bridge"),
    ("app/qa_rules.json", "app"),
    ("bridge/rows_store.js", "bridge"),
    ("bridge/rows_api.js", "bridge"),
    ("bridge/filter_api.js", "bridge"),
    ("bridge/legacy_api.js", "bridge"),
    ("bridge/terms_model.js", "bridge"),
    ("bridge/terms_api.js", "bridge"),
    ("bridge/page_rules.json", "bridge"),
    ("bridge/i18n.js", "bridge"),
    ("i18n", "i18n"),         # locales.json + <locale>/<namespace>.json
    ("assets", "assets"),       # 窗口 / 任务栏图标
]
# qfluentwidgets 自带 QSS / 图片资源
datas += collect_data_files("qfluentwidgets")

a = Analysis(
    ["app/main.py"],
    pathex=["."],
    binaries=[],
    datas=datas,
    hiddenimports=[
        "PyQt6.QtWebEngineWidgets",
        "PyQt6.QtWebEngineCore",
        "PyQt6.QtWebChannel",
    ],
    excludes=[
        # 仅 AcrylicLabel 的高斯模糊会用到；本项目不使用它的模糊线程，
        # 且 acrylic_label 对缺失依赖有降级分支，排除可显著减小体积。
        "numpy", "scipy", "PIL", "colorthief",
        "tkinter", "matplotlib", "IPython", "pytest",
    ],
    noarchive=False,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="Serapi",
    debug=False,
    strip=False,
    upx=False,
    console=False,
    icon="assets/app.ico",
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="Serapi",
)
