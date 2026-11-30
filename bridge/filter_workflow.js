/* 过滤：新版 filter API + 旧版原生过滤面板。
 *
 * 新版 filterReq(direction, source, target, regex, statuses)：
 *   - statuses 是 memoQ 原生状态枚举数组（五分类映射见 electron/workspace/full-filter.js）；
 *   - 请求体固定 {filterSet:{status:[...], content:...}, sorting:'none'}；
 *   - POST 只代表“请求已受理”，返回 {ok:true, pending:true, req}，结果
 *     （rangesByRowIds → 0 基 rowIds → 1 基 rowNos）通过只读 filterState API 轮询。
 *     rows-updated 事件不带 rowIds，不能当成状态过滤结果；
 *   - 每次请求递增 req；迟到的旧响应只丢弃，不能覆盖新请求的 rowIds/状态。
 *
 * 旧版编辑器仍走原生过滤面板（同步调用），行为不变。
 *
 * 待真机验证：状态过滤的 rangesByRowIds 是否覆盖每个命中行；状态枚举是否完全一致。
 */
(function () {
  if (window.__mdFilterWorkflow) return;
  function create(deps) {
    // 新版：发起一次过滤请求，返回 pending + req；响应只认可 req 最新的那一次。
    function startNew(filterSet, clear) {
      var f = deps.filterState();
      var req = Number(f.req || 0) + 1;
      f.req = req;
      f.status = 'pending';
      f.error = '';
      deps.filterPost(filterSet, function (err, rowIds) {
        if (Number(f.req) !== req) return; // 旧请求的迟到响应：丢弃
        if (err) {
          f.status = 'error';
          f.error = String(err).slice(0, 160);
          try { deps.push('filter-error', { err: f.error }); } catch (e) {}
          return;
        }
        var ids = Array.isArray(rowIds) ? rowIds : [];
        var nos = [];
        if (!clear) {
          for (var i = 0; i < ids.length; i++) {
            var id = Number(ids[i]);
            if (isFinite(id) && id >= 0) nos.push(id + 1); // 0 基 rowId → 1 基段号
          }
        }
        f.active = !clear;
        f.rowIds = clear ? [] : ids;
        f.rowNos = clear ? [] : nos;
        f.status = 'done';
        f.error = '';
        deps.rowsReset();
        try { deps.push('rows-updated', { source: clear ? 'filter-clear' : 'filter' }); } catch (e) {}
      });
      return { ok: true, pending: true, req: req };
    }

    function filterReq(direction, sourceText, targetText, regex, statuses) {
      try {
        if (deps.detect() === 'new') {
          return startNew(deps.filterSet(sourceText, targetText, regex, statuses), false);
        }
        if (deps.detect() !== 'old') return { ok: false, err: '过滤器仅旧版支持' };
        var target = direction === 'target';
        var el = deps.pageFilterInput(target ? 'target' : 'source');

        var sc = (el && window.angular) ? angular.element(el).scope() : null;
        var fctrl = sc && sc.ctrl;
        if (!fctrl || typeof fctrl.filterForSourceOrTarget !== 'function') {
          return { ok: false, err: '过滤器未就绪，请先打开旧版编辑器' };
        }
        if (!sc.filterPaneSettings) sc.filterPaneSettings = {};
        // 两个框都写“已提交”的条件：未按 Enter 的输入不会提前参与过滤。
        sc.filterPaneSettings.sourceText = String(sourceText || '');
        sc.filterPaneSettings.targetText = String(targetText || '');
        try { sc.$applyAsync ? sc.$applyAsync() : sc.$apply(); } catch (e) {}
        fctrl.filterForSourceOrTarget(!target);
        // 原生过滤是异步刷新网格：此处 rowCount 还是旧值，不能当过滤结果返回。
        // Qt 侧等过滤稳定后重新 listRows，以 total/rows 为准。
        return { ok: true, filterIsOn: !!sc.filterPaneSettings.filterIsOn };
      } catch (e) { return { ok: false, err: '过滤器 ERR ' + e.message }; }
    }
    function clearFilterReq() {
      try {
        if (deps.detect() === 'new') return startNew({}, true);
        if (deps.detect() !== 'old') return { ok: false, err: '过滤器仅旧版支持' };
        var el = deps.pageFilterInput('source');

        var sc = (el && window.angular) ? angular.element(el).scope() : null;
        var fctrl = sc && sc.ctrl;
        if (!fctrl || typeof fctrl.clearFilters !== 'function') {
          return { ok: false, err: '过滤器未就绪，请先打开旧版编辑器' };
        }
        fctrl.clearFilters();
        // 同上：清空也是异步恢复网格，行数由随后的 listRows 读取。
        return { ok: true };
      } catch (e) { return { ok: false, err: '清除过滤器 ERR ' + e.message }; }
    }

    // 只读快照：状态过滤结果（rowIds 0 基 / rowNos 1 基）、pending/done/error、请求序号。
    function filterState() {
      try {
        if (deps.detect() === 'old') {
          return { ok: true, editor: 'old', active: false, rowIds: [], rowNos: [],
                   status: 'idle', error: '', req: 0 };
        }
        var f = deps.filterState();
        return {
          ok: true, editor: 'new', doc: String(f.doc || ''),
          active: !!f.active,
          rowIds: Array.isArray(f.rowIds) ? f.rowIds.slice() : [],
          rowNos: Array.isArray(f.rowNos) ? f.rowNos.slice() : [],
          status: String(f.status || 'idle'),
          error: String(f.error || ''),
          req: Number(f.req || 0),
        };
      } catch (e) {
        return { ok: false, error: String(e && e.message || e).slice(0, 160) };
      }
    }

    return { filterReq, clearFilterReq, filterState };
  }
  window.__mdFilterWorkflow = { create: create };
})();
