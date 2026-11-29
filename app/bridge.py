# -*- coding: utf-8 -*-
"""桥接层：把 bridge.js 注入 memoQ 页面，建立 QWebChannel 双向通道"""
import json
import sys
from pathlib import Path

from PyQt6.QtCore import QObject, pyqtSignal, pyqtSlot, QFile
from PyQt6.QtWebEngineCore import QWebEngineScript, QWebEngineScriptCollection
from PyQt6.QtWebChannel import QWebChannel

BASE = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
PAGE_DIR = BASE / "bridge"
# 默认不写死服务器：由用户在首次启动的「账号」浮层填写，保存于 ~/.memodesk/app.json
MEMOQ_URL = ""


class PageBridge(QObject):
    """每页一个的桥接出口：事件带页面身份（page_id），主窗口据此定位真正的编辑器页"""

    event = pyqtSignal(int, str)     # page_id, payload

    def __init__(self, page_id: int, parent=None):
        super().__init__(parent)
        self._page_id = page_id

    @pyqtSlot(str)
    def push(self, payload: str):
        self.event.emit(self._page_id, payload)


def _read_qwebchannel_js() -> str:
    """从 Qt 资源读出 qwebchannel.js，注入页面（WebChannel JS 端依赖它）"""
    f = QFile(":/qtwebchannel/qwebchannel.js")
    if f.open(QFile.OpenModeFlag.ReadOnly):
        data = bytes(f.readAll()).decode("utf-8")
        f.close()
        return data
    raise RuntimeError("无法读取 qrc:///qtwebchannel/qwebchannel.js")


def install_bridge(page, win) -> int:
    """在页面加载前装好 user scripts + channel；返回分配的 page_id。
    win 需实现 _alloc_page_id()、_pages 注册表与 on_bridge_event(page_id, payload)。"""
    page_id = win._alloc_page_id()
    pb = PageBridge(page_id, win)  # parent=win 防 Python 侧回收（注册对象无 Qt 所有权）
    pb.event.connect(win.on_bridge_event)
    win._pages[page_id] = page
    channel = QWebChannel(page)
    channel.registerObject("mdBridge", pb)
    page.setWebChannel(channel)

    scripts: QWebEngineScriptCollection = page.scripts()
    page_rules = (PAGE_DIR / "page_rules.json").read_text(encoding="utf-8")
    for name, source, world in (
        ("qwebchannel.js", _read_qwebchannel_js(), QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-page-rules", "window.__MD_PAGE_RULES = " + page_rules + ";",
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-api-client", (PAGE_DIR / "api_client.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-editor-state", (PAGE_DIR / "editor_state.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-editor-detect", (PAGE_DIR / "editor_detect.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-row-status", (PAGE_DIR / "row_status.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-symbols", (PAGE_DIR / "symbols.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-comments", (PAGE_DIR / "comments.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-segment-info", (PAGE_DIR / "segment_info.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-concordance", (PAGE_DIR / "concordance_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-row-ops", (PAGE_DIR / "row_ops.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-tm-hits", (PAGE_DIR / "tm_hits.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-segment-api", (PAGE_DIR / "segment_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-old-editor", (PAGE_DIR / "old_editor.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-segment-view", (PAGE_DIR / "segment_view.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-capabilities", (PAGE_DIR / "capabilities.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-new-rows", (PAGE_DIR / "new_rows.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-row-focus", (PAGE_DIR / "row_focus.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-old-rows", (PAGE_DIR / "old_rows.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-page-info", (PAGE_DIR / "page_info.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-page-api", (PAGE_DIR / "page_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-tags-api", (PAGE_DIR / "tags_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-terms-add", (PAGE_DIR / "terms_add.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-row-list-old", (PAGE_DIR / "row_list_old.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-filter-workflow", (PAGE_DIR / "filter_workflow.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-new-rows-dom", (PAGE_DIR / "new_rows_dom.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-page-helpers", (PAGE_DIR / "page_helpers.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-hits-api", (PAGE_DIR / "hits_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-rows-runtime", (PAGE_DIR / "rows_runtime.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-hits", (PAGE_DIR / "hits.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-lint", (PAGE_DIR / "lint.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-rows-store", (PAGE_DIR / "rows_store.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-rows-api", (PAGE_DIR / "rows_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-filter", (PAGE_DIR / "filter_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-legacy-api", (PAGE_DIR / "legacy_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-terms-model", (PAGE_DIR / "terms_model.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-terms-api", (PAGE_DIR / "terms_api.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-preview-context", (PAGE_DIR / "preview_context.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
        ("serapi-bridge", (PAGE_DIR / "bridge.js").read_text(encoding="utf-8"),
         QWebEngineScript.ScriptWorldId.MainWorld),
    ):
        s = QWebEngineScript()
        s.setName(name)
        s.setSourceCode(source)
        s.setInjectionPoint(QWebEngineScript.InjectionPoint.Deferred)
        s.setWorldId(world)
        s.setRunsOnSubFrames(False)
        scripts.insert(s)
