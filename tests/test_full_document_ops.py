# -*- coding: utf-8 -*-
"""2.0.5 全文操作审计守卫（离线、纯扫描）。

要求（对应用户需求与 AGENTS.md 规则 3/4）：
- docs/FULL_DOCUMENT_OPS.md 必须覆盖状态过滤、原文/译文过滤、查找替换、相似句全文扫描、
  跳行、状态刷新、TM/TB、写回/确认，并逐项标注全文 API / 全量 scan / 视口块；
- 没有 memoQ 原生状态字段证据时，代码与文档必须写“待真机验证”，不能声称已接原生状态过滤；
- 段列表过滤必须由“整份文档命中段号”驱动（状态扫描 + 全文语料 scanRows），
  不能再退回“只过滤已加载块”或旧的 startRows 重载路径；
- doc / smoke / bug / guard index 必须登记本次功能。

这个测试只做静态断言，不联网、不启动 Electron。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def main():
    doc = read("docs/FULL_DOCUMENT_OPS.md")
    required_ops = [
        "状态分类过滤", "原文/译文过滤", "查找替换", "相似句全文扫描",
        "跳行", "状态刷新", "TM/TB", "写回/确认",
    ]
    for op in required_ops:
        assert op in doc, f"FULL_DOCUMENT_OPS.md 缺少操作：{op}"
    for marker in ("全文 API", "全量 scan", "视口块"):
        assert marker in doc, f"FULL_DOCUMENT_OPS.md 缺少策略标记：{marker}"
    table_lines = [line for line in doc.splitlines() if line.startswith("| ") and "---" not in line]
    assert len(table_lines) >= 10, "FULL_DOCUMENT_OPS.md 审计表行数不足"
    for op in required_ops:
        row = next((line for line in table_lines if line.startswith("| " + op)), "")
        assert row, f"审计表缺少 {op} 的行"
        assert any(marker in row for marker in ("全文 API", "全量 scan", "视口块")), \
            f"{op} 行没有标注数据来源（全文 API / 全量 scan / 视口块）"
    assert "待真机验证" in doc and "filterSet" in doc, \
        "memoQ 原生 filterSet 状态字段必须标注待真机验证"
    assert "scanRows" in doc and "rowStatuses" in doc and "windowRows" in doc, \
        "全量 scan / 状态扫描 / 视口块 API 必须写清楚"
    assert "序号守卫" in doc and "局部结果" in doc, "必须写明旧请求丢弃与不冒充全文"

    app = read("electron/workspace/app.js")
    html = read("electron/workspace/index.html")
    full_filter = read("electron/workspace/full-filter.js")
    rows_api = read("bridge/rows_api.js")
    allowlist = read("electron/engine-api-allowlist.json")

    # 五个分类：恰好全部/确认/R1/R2/拒绝，旧分类不得残留。
    start = html.find('<div class="filters" id="filters"')
    end = html.find("</div>", start) if start >= 0 else -1
    filters = html[start:end] if start >= 0 and end > start else ""
    keys = []
    cursor = 0
    while True:
        pos = filters.find('data-filter="', cursor)
        if pos < 0:
            break
        quote = pos + len('data-filter="')
        close = filters.find('"', quote)
        keys.append(filters[quote:close])
        cursor = close
    assert keys == ["all", "confirmed", "r1", "r2", "rejected"], keys
    for gone in ("attention", "review", "done"):
        assert f'data-filter="{gone}"' not in html, f"旧分类 {gone} 仍在 UI 中"
    for label in ("全部", "确认", "R1", "R2", "拒绝"):
        assert f">{label}<" in filters, f"分类按钮缺少标签 {label}"
    assert "aria-pressed" in filters, "分类按钮必须保留无障碍按下状态"

    # 分类 → 现有归一化状态；不新造状态枚举。
    for status in ("confirmed", "reviewer1", "reviewer2", "rejected"):
        assert f"'{status}'" in full_filter, f"full-filter.js 缺少状态映射 {status}"
    assert "superseded" in full_filter and "state.seq" in full_filter, \
        "full-filter.js 必须有请求序号守卫"
    assert "computeHits" in full_filter and "unknownStatus" in full_filter, \
        "full-filter.js 必须统计全文命中与状态未知"

    # 工作区必须用全文扫描 + 命中段号驱动，不能退回局部过滤/旧 reload 策略。
    for token in (
        "SerapiFullFilter", "filterRunState", "function loadFullStatusIndex",
        "function loadFullTextCorpus", "scanRows", "rowStatuses",
        "function runDocumentFilter", "function applyDocumentFilterResult",
        "filterHits", "filterIsActive", "function visibleSegments",
        "function clearAppliedFilter", "正在读取全文", "aria-busy",
    ):
        assert token in app, f"app.js 缺少全文过滤接线：{token}"
    for gone in (
        "scheduleNativeFilter", "waitNativeFilterState", "loadAllFilteredRows",
        "state.filter === \"attention\"", "filterReq",
    ):
        assert gone not in app, f"app.js 不应再出现旧过滤路径：{gone}"
    assert "function resetDocumentFilterForDocumentChange" in app, \
        "切文档必须清空全文过滤缓存"
    assert "function noteFilterStatusChange" in app and "function patchFilterCorpusRow" in app, \
        "本机写回/状态变化只补单行过滤缓存"
    assert "function nextVisibleSegmentFrom" in app, \
        "过滤状态下自动跳段只能走命中段"
    assert "不在当前筛选结果中" in app, \
        "过滤状态下跳行到非命中段必须明确提示"
    assert "never replaces the visible workspace window" in rows_api, \
        "scanRows 必须保持“不替换可见窗口”的新拉取策略"
    assert '"scanRows"' in allowlist and '"rowStatuses"' in allowlist, \
        "全文扫描/状态扫描 API 必须在 allowlist 中"

    # 文档账本：LIMITATIONS 不能再写“过滤只作用于已加载段”。
    limitations = read("docs/LIMITATIONS.md")
    assert "过滤只作用于已加载段" not in limitations, \
        "LIMITATIONS 仍声称过滤只覆盖已加载段"
    assert "行状态过滤只作用于已加载缓存窗" not in limitations, \
        "LIMITATIONS 仍保留旧的局部状态过滤限制"
    assert "FULL_DOCUMENT_OPS.md" in limitations, "LIMITATIONS 必须链接全文操作审计"
    assert "待真机验证" in limitations, "LIMITATIONS 必须标注待真机验证"

    # SMOKE / BUGS / 功能守卫索引必须登记。
    smoke = read("docs/SMOKE.md")
    for marker in ("E104", "E105", "状态分类", "全文"):
        assert marker in smoke, f"SMOKE.md 缺少 {marker}"
    bugs = read("docs/BUGS.md")
    assert "tests/test_status_filter.js" in bugs, "BUGS.md 必须登记状态过滤守卫"
    assert "tests/test_filter_runtime.js" in bugs, "BUGS.md 必须登记工作区运行时守卫"
    assert "状态分类" in bugs or "全文过滤" in bugs, "BUGS.md 缺少本次过滤条目"
    guard = read("docs/FEATURE_GUARD_INDEX.md")
    assert "tests/test_status_filter.js" in guard, "FEATURE_GUARD_INDEX 必须登记本次守卫"
    assert "tests/test_filter_runtime.js" in guard, "FEATURE_GUARD_INDEX 必须登记运行时守卫"
    assert "全文过滤" in guard or "状态分类" in guard, "FEATURE_GUARD_INDEX 缺少功能行"

    # 工作区运行时守卫必须真实跑过滤流程，而不是只做字符串断言。
    runtime = read("tests/test_filter_runtime.js")
    for token in ("FILTER_RUNTIME_TEST: PASS", "rowStatuses", "scanRows", "filterHits",
                  "setStatusCategory", '"#filterClear"', "refreshWorkspaceFromEngine",
                  "noteFilterStatusChange", "selectSegment"):
        assert token in runtime, f"运行时守卫缺少过滤流程断言：{token}"
    assert "FILTER_RUNTIME_TEST" in doc, "FULL_DOCUMENT_OPS.md 必须引用运行时守卫"

    print("FULL_DOCUMENT_OPS_TEST: PASS", len(required_ops), "ops")


if __name__ == "__main__":
    main()
