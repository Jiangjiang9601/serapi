/* 全文过滤模型：状态分类 + 原文/译文条件 + 请求序号守卫。
 *
 * 纯模型模块：不碰 DOM、不发网络请求，供工作区与离线测试共用。
 *
 * 为什么状态分类不走 memoQ 原生 filterSet：
 *   新版 `POST /filter` 的 filterSet 只有 `content.source/target` 文本字段的证据
 *   （bridge/filter_api.js、tests/test_new_editor_filter.js 合成夹具），没有任何
 *   字段能表达行状态；按命名猜 status 字段会得到“看起来生效、实际没过滤”的假结果。
 *   因此状态分类使用“全文行状态扫描（rowStatuses metaOnly）+ 本地按归一化状态筛选”：
 *   结果为整份文档所有符合条件的段号，不是当前已加载块。
 *   待真机验证：memoQ filterSet 是否支持状态字段；若支持，再替换这条扫描路径。
 *
 * 原文/译文过滤使用全文行语料（bridge `scanRows`，只读取，不替换可见窗口），
 * 与状态分类共用同一套“全文命中一次 + 结果段号驱动列表”的策略。
 */
(function () {
  if (window.SerapiFullFilter) return;

  // 五个分类与归一化状态（statusLabels / bridge/row_status.js 的输出）的映射。
  // 归一化后 `manuallyConfirmed`、`trConfirmed` 等变体都已经折叠成 `confirmed`。
  const CATEGORIES = [
    { key: 'all', label: '全部', statuses: null },
    { key: 'confirmed', label: '确认', statuses: ['confirmed'] },
    { key: 'r1', label: 'R1', statuses: ['reviewer1'] },
    { key: 'r2', label: 'R2', statuses: ['reviewer2'] },
    { key: 'rejected', label: '拒绝', statuses: ['rejected'] },
  ];

  function category(key) {
    const wanted = String(key == null ? '' : key);
    for (let i = 0; i < CATEGORIES.length; i += 1) {
      if (CATEGORIES[i].key === wanted) return CATEGORIES[i];
    }
    return null;
  }

  // 返回该分类接受的状态集合；「全部」返回 null（不附加状态条件）。
  function categoryStatuses(key) {
    const found = category(key);
    return found ? found.statuses : null;
  }

  function categoryLabel(key) {
    const found = category(key);
    return found ? found.label : '';
  }

  function statusMatches(key, status) {
    const statuses = categoryStatuses(key);
    if (!statuses) return true;
    return statuses.indexOf(String(status || '')) >= 0;
  }

  // 与 workspace/filter-query.js 的条件形状保持一致；这里只做去空和字符串化，
  // 真正的匹配交给 SerapiFilter.matches，避免两套匹配语义。
  function normalizeConditions(raw) {
    const out = [];
    const list = Array.isArray(raw) ? raw : [];
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i] || {};
      const value = String(item.value == null ? '' : item.value).trim();
      if (!value) continue;
      out.push({ field: String(item.field || 'source'), op: String(item.op || 'contains'), value });
    }
    return out;
  }

  /* 扫描整份文档段号 1..total，返回命中段号（真实文档段号）与两类缺口计数：
   * - unknownStatus：状态索引里没有该行状态（metaOnly 缺行），不猜、不纳入；
   * - missingRows：文本语料里没有该行，不能把局部结果冒充全文。
   *
   * options:
   *   total      文档总段数
   *   category   分类 key（all/confirmed/r1/r2/rejected）
   *   query      快速搜索文本
   *   conditions 叠加条件数组
   *   statusAt(no) -> 归一化状态字符串（缺省空）
   *   rowAt(no)    -> 归一化段对象（缺省 null）
   *   matcher(seg, conditions, query) -> bool（通常是 SerapiFilter.matches）
   */
  function computeHits(options) {
    const opts = options || {};
    const total = Math.max(0, Math.floor(Number(opts.total) || 0));
    const categoryKey = String(opts.category || 'all');
    const statuses = categoryStatuses(categoryKey);
    const conditions = normalizeConditions(opts.conditions);
    const query = String(opts.query == null ? '' : opts.query).trim();
    const needsStatus = statuses !== null;
    const needsText = !!query || conditions.length > 0;
    const hits = [];
    let unknownStatus = 0;
    let missingRows = 0;
    const base = {
      active: false, hits, unknownStatus: 0, missingRows: 0, total,
      category: categoryKey, query, conditions,
    };
    if (!needsStatus && !needsText) return base;
    const matcher = opts.matcher;
    for (let no = 1; no <= total; no += 1) {
      if (needsStatus) {
        const status = String((opts.statusAt ? opts.statusAt(no) : '') || '');
        if (!status) { unknownStatus += 1; continue; }
        if (statuses.indexOf(status) < 0) continue;
      }
      if (needsText) {
        const row = opts.rowAt ? opts.rowAt(no) : null;
        if (!row) { missingRows += 1; continue; }
        if (typeof matcher !== 'function' || !matcher(row, conditions, query)) continue;
      }
      hits.push(no);
    }
    base.active = true;
    base.unknownStatus = unknownStatus;
    base.missingRows = missingRows;
    return base;
  }

  function createRunState() {
    return { seq: 0 };
  }

  function cancel(runState) {
    if (runState) runState.seq = Number(runState.seq || 0) + 1;
  }

  /* 一次“全文过滤”运行：先按需加载全文状态/语料，再统一判定并应用。
   * 序号守卫保证旧的异步结果不能覆盖新分类：每个 await 之后都检查当前序号。
   *
   * deps:
   *   requirements() -> {status: bool, text: bool}
   *   loadStatuses() / loadCorpus() -> Promise（可共享 in-flight）
   *   evaluate({statuses, corpus, requirements}) -> computeHits() 结果
   *   onStart(requirements) / onApplied(result) / onFailed(err)
   */
  async function run(runState, deps) {
    const state = runState || createRunState();
    const dep = deps || {};
    const seq = (state.seq = Number(state.seq || 0) + 1);
    const isCurrent = () => Number(state.seq) === seq;
    let requirements = {};
    try {
      requirements = (typeof dep.requirements === 'function' ? dep.requirements() : {}) || {};
    } catch (_) { requirements = {}; }
    if (typeof dep.onStart === 'function') {
      try { dep.onStart(requirements); } catch (_) {}
    }
    try {
      let statuses = null;
      if (requirements.status) {
        if (typeof dep.loadStatuses !== 'function') throw new Error('missing-status-loader');
        statuses = await dep.loadStatuses();
        if (!isCurrent()) return { seq, superseded: true };
      }
      let corpus = null;
      if (requirements.text) {
        if (typeof dep.loadCorpus !== 'function') throw new Error('missing-corpus-loader');
        corpus = await dep.loadCorpus();
        if (!isCurrent()) return { seq, superseded: true };
      }
      if (!isCurrent()) return { seq, superseded: true };
      if (typeof dep.evaluate !== 'function') throw new Error('missing-evaluate');
      const result = dep.evaluate({ statuses, corpus, requirements });
      if (!isCurrent()) return { seq, superseded: true };
      if (typeof dep.onApplied === 'function') dep.onApplied(result);
      return { seq, applied: true, result };
    } catch (err) {
      if (!isCurrent()) return { seq, superseded: true, error: err };
      if (typeof dep.onFailed === 'function') {
        try { dep.onFailed(err); } catch (_) {}
      }
      return { seq, failed: true, error: err };
    }
  }

  window.SerapiFullFilter = {
    CATEGORIES, category, categoryStatuses, categoryLabel, statusMatches,
    normalizeConditions, computeHits, createRunState, cancel, run,
  };
})();
