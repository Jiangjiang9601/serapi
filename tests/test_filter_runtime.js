// 2.0.5 全文过滤运行时契约（离线）：用最小 DOM/host stub 真实启动 workspace，
// 验证“点击分类 → 一次整份文档状态扫描 → 命中段号驱动列表”“原文/译文全文过滤”
// “旧请求丢弃”“清除恢复骨架”不是只写在静态断言里。
//
// 这不是浏览器/Electron 冒烟：真实 memoQ 页面行为仍以 docs/SMOKE.md E104/E105 为准。
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const WORKSPACE = path.join(ROOT, 'electron', 'workspace');

function makeClassList() {
  const set = new Set();
  return {
    add(...names) { names.forEach((name) => set.add(name)); },
    remove(...names) { names.forEach((name) => set.delete(name)); },
    toggle(name, force) {
      const on = force === undefined ? !set.has(name) : !!force;
      if (on) set.add(name); else set.delete(name);
      return on;
    },
    contains(name) { return set.has(name); },
    replace(a, b) { if (set.has(a)) { set.delete(a); set.add(b); } },
    get value() { return [...set].join(' '); },
  };
}

function makeStyle() {
  const props = new Map();
  return {
    setProperty(name, value) { props.set(String(name), String(value)); },
    getPropertyValue(name) { return props.get(String(name)) || ''; },
    removeProperty(name) { props.delete(String(name)); },
  };
}

function makeRange() {
  return {
    startContainer: null, endContainer: null, startOffset: 0, endOffset: 0,
    setStart() {}, setEnd() {}, collapse() {}, selectNodeContents() {}, setStartAfter() {},
    cloneRange() { return makeRange(); },
    getBoundingClientRect() { return { top: 0, left: 0, right: 10, bottom: 10, width: 10, height: 10 }; },
    getClientRects() { return []; },
    toString() { return ''; },
  };
}

function makeEl(tag, id) {
  const el = {
    tagName: String(tag || 'div').toUpperCase(),
    id: id || '',
    children: [],
    childNodes: [],
    parentElement: null,
    parentNode: null,
    firstChild: null,
    nextSibling: null,
    ownerDocument: null,
    isConnected: true,
    dataset: {},
    style: makeStyle(),
    classList: makeClassList(),
    hidden: false,
    textContent: '',
    innerHTML: '',
    value: '',
    checked: false,
    disabled: false,
    title: '',
    contentEditable: 'false',
    clientWidth: 1000,
    clientHeight: 600,
    scrollWidth: 1000,
    scrollHeight: 1000,
    scrollTop: 0,
    offsetWidth: 1000,
    offsetHeight: 600,
    attributes: {},
    _listeners: {},
    addEventListener(type, handler) {
      (this._listeners[type] = this._listeners[type] || []).push(handler);
    },
    removeEventListener() {},
    dispatchEvent() { return true; },
    fire(type, event) { for (const fn of this._listeners[type] || []) fn(event || { target: this }); },
    setAttribute(name, value) { this.attributes[name] = String(value); if (name === 'hidden') this.hidden = true; },
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null; },
    removeAttribute(name) { delete this.attributes[name]; },
    hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    matches() { return false; },
    appendChild(child) { this.children.push(child); return child; },
    removeChild() {},
    insertBefore(child) { this.children.push(child); return child; },
    replaceChildren() {},
    insertAdjacentHTML() {},
    cloneNode() { return makeEl(this.tagName, this.id); },
    remove() {},
    focus() {},
    blur() {},
    select() {},
    click() {},
    setSelectionRange() {},
    scrollIntoView() {},
    getBoundingClientRect() { return { top: 0, left: 0, right: 600, bottom: 20, width: 600, height: 20 }; },
    getClientRects() { return []; },
    contains() { return false; },
    execCommand() { return true; },
  };
  return el;
}

function makeFilterButton(key, label) {
  const el = makeEl('button', `filter-${key}`);
  el.dataset.filter = key;
  el.textContent = label;
  el.className = 'filter';
  return el;
}

function buildContext() {
  const els = new Map();
  const filterButtons = [
    makeFilterButton('all', '全部'),
    makeFilterButton('confirmed', '确认'),
    makeFilterButton('r1', 'R1'),
    makeFilterButton('r2', 'R2'),
    makeFilterButton('rejected', '拒绝'),
  ];
  filterButtons[0].classList.add('active');
  const body = makeEl('body', 'body');
  const documentElement = makeEl('html', 'html');
  const document = {
    body,
    documentElement,
    activeElement: makeEl('div', 'active'),
    cookie: '',
    title: '',
    _els: els,
    _filterButtons: filterButtons,
    _listeners: {},
    querySelector(selector) {
      const key = String(selector);
      if (!els.has(key)) els.set(key, makeEl('div', `q-${key}`));
      return els.get(key);
    },
    querySelectorAll(selector) {
      if (String(selector) === '#filters .filter') return filterButtons.slice();
      return [];
    },
    getElementById(id) {
      const key = `#${id}`;
      if (!els.has(key)) els.set(key, makeEl('div', String(id)));
      return els.get(key);
    },
    createElement(tag) { return makeEl(tag); },
    createTextNode(text) { const node = makeEl('text'); node.textContent = String(text); return node; },
    createRange() { return makeRange(); },
    createDocumentFragment() { return makeEl('fragment'); },
    addEventListener(type, handler) { (this._listeners[type] = this._listeners[type] || []).push(handler); },
    removeEventListener() {},
    execCommand() { return true; },
    getSelection() { return null; },
  };
  return { document, els, filterButtons, body, documentElement };
}

function statusFor(no) {
  if (no === 3 || no === 150 || no === 240) return 'confirmed';
  if (no === 7) return 'reviewer1';
  if (no === 190) return 'reviewer2';
  if (no === 42) return 'rejected';
  return no % 3 === 0 ? 'edited' : 'untranslated';
}

function sourceFor(no) {
  if (no === 240) return 'S240-NEEDLE-未加载块';
  return `S${no}`;
}

function bridgeRow(no) {
  return {
    rowNo: no, rowId: String(no - 1), src: sourceFor(no), tgt: `T${no}`,
    srcTags: [], tgtTags: [], srcRuns: [{ t: 'text', v: sourceFor(no) }],
    tgtRuns: [{ t: 'text', v: `T${no}` }], status: statusFor(no),
    tmRate: 0, maxLen: 0, locked: false, qa: 0, speaker: '',
  };
}

// 追加到 app.js 末尾执行的运行时用例：与 app.js 同一个词法作用域，
// 可直接检查 segments/state/filterHits 等内部状态。
const TEST_CODE = `
(async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const segList = document.querySelector("#segList");
  const filterInfo = document.querySelector("#filterInfo");
  const listNumbers = () => Array.from(String(segList.innerHTML).matchAll(/data-no="(\\d+)"/g)).map((m) => Number(m[1]));
  const fail = (message) => { throw new Error(message); };

  await sleep(20); // 让 bootWorkspace 的空状态分支跑完（无 host）。
  if (!window.serapiHost) fail("host stub was not installed");

  let listed = false;
  for (let attempt = 0; attempt < 25 && !listed; attempt += 1) {
    listed = await refreshWorkspaceFromEngine(true);
    if (!listed) await sleep(20);
  }
  if (!listed) fail("workspace refresh failed");
  await sleep(80); // 等首次只读状态刷新落地，避免和分类扫描计数互相干扰
  if (documentRowTotal !== 250) fail("document total mismatch: " + documentRowTotal);
  if (!virtualRowsEnabled) fail("long document should use the row skeleton");
  if (segments.length !== 250) fail("full scaffold expected, got " + segments.length);
  if (segList.innerHTML.indexOf('data-no="250"') < 0) fail("unfiltered list must render the full skeleton");
  segList.scrollTop = 777; // 过滤前的滚动位置，清除后必须恢复
  const scansAfterBoot = window.__hostStats.rowStatuses;

  // 1) 点击「确认」按钮：只做一次整份文档状态扫描，列表只显示全文命中段。
  window.__hostStats.statusDelay = 30;
  document.querySelectorAll("#filters .filter")[1].fire("click");
  await sleep(5);
  if (filterInfo.hidden) fail("filter loading state must be visible");
  if (String(filterInfo.textContent).indexOf("正在读取全文") < 0) {
    fail("filter loading text missing: " + filterInfo.textContent);
  }
  if (document.querySelector("#segList").getAttribute("aria-busy") !== "true") {
    fail("aria-busy must be set while scanning");
  }
  await sleep(120);
  if (window.__hostStats.rowStatuses - scansAfterBoot !== 1) {
    fail("category click must scan the full document status exactly once, got "
      + (window.__hostStats.rowStatuses - scansAfterBoot));
  }
  if (!filterIsActive) fail("filter should be active");
  const filterButtons = document.querySelectorAll("#filters .filter");
  if (!filterButtons[1].classList.contains("active") || filterButtons[0].classList.contains("active")) {
    fail("clicked category button must be the active one");
  }
  if (filterButtons[1].getAttribute("aria-pressed") !== "true"
      || filterButtons[0].getAttribute("aria-pressed") !== "false") {
    fail("category buttons must expose aria-pressed state");
  }
  const confirmedHits = filterHits.slice();
  if (confirmedHits.join(',') !== '3,150,240') fail("confirmed hits from whole document: " + confirmedHits.join(','));
  if (listNumbers().join(',') !== '3,150,240') fail("filtered list must only render confirmed rows: " + listNumbers().join(','));
  if (segList.innerHTML.indexOf('data-no="150"') < 0) fail("unloaded block row 150 must be filtered in");
  if (filterInfo.hidden) fail("filter summary must be visible after filtering");
  if (String(filterInfo.textContent).indexOf("全文 250 段") < 0) fail("summary total missing: " + filterInfo.textContent);
  if (String(filterInfo.textContent).indexOf("命中 3 段") < 0) fail("summary hit count missing: " + filterInfo.textContent);
  if (segments[149]._filterStatusKnown !== true) fail("unloaded confirmed row must show its known status");

  // 2) 快速切换分类：状态索引过期时只扫一次；旧分类的迟到结果不得覆盖新分类。
  const beforeStatus = window.__hostStats.rowStatuses;
  filterStatusIndex.at = 0; // 强制过期，模拟 TTL 已到
  window.__hostStats.statusDelay = 40;
  setStatusCategory("r1");
  await sleep(5);
  setStatusCategory("confirmed");
  await sleep(160);
  if (filterHits.join(',') !== '3,150,240') fail("stale category result overwrote the newest one: " + filterHits.join(','));
  if (window.__hostStats.rowStatuses - beforeStatus !== 1) {
    fail("rapid category switching must share one full scan, extra=" + (window.__hostStats.rowStatuses - beforeStatus));
  }
  // 3) 已过期但仍在 TTL 内的分类切换只在本地上重算，不再扫全文。
  const beforeLocal = window.__hostStats.rowStatuses;
  setStatusCategory("r1");
  await sleep(60);
  if (filterHits.join(',') !== '7') fail("category switch must re-evaluate hits locally: " + filterHits.join(','));
  if (window.__hostStats.rowStatuses !== beforeLocal) fail("fresh category switch must not rescan the document");
  setStatusCategory("confirmed");
  await sleep(60);
  if (filterHits.join(',') !== '3,150,240') fail("category switch back wrong: " + filterHits.join(','));

  // 3) 原文/译文过滤：命中未加载块中的段，且仍只读一次全文语料。
  setStatusCategory("all");
  await sleep(60);
  if (filterIsActive) fail("all + empty conditions must clear the filter");
  if (listNumbers().length !== 250) fail("cleared filter must restore the full skeleton");
  const scansBeforeText = window.__hostStats.scanRows;
  window.__hostStats.corpusDelay = 20;
  state.filterText = "NEEDLE";
  scheduleDocumentFilterRun(0, "test-text");
  await sleep(5);
  if (String(filterInfo.textContent).indexOf("正在读取全文") < 0) fail("text filter loading text missing");
  await sleep(160);
  if (window.__hostStats.scanRows - scansBeforeText !== 1) {
    fail("text filtering must scan the full document once, got " + (window.__hostStats.scanRows - scansBeforeText));
  }
  if (filterHits.join(',') !== '240') fail("text filter must find an unloaded-block row: " + filterHits.join(','));
  if (listNumbers().join(',') !== '240') fail("text filter list wrong: " + listNumbers().join(','));
  if (segments[239]._virtual) fail("text filter hit must be merged with corpus content");

  // 4) 复用全文语料：继续输入不再重扫整篇。
  const scansBeforeSecond = window.__hostStats.scanRows;
  state.filterText = "S240";
  scheduleDocumentFilterRun(0, "test-text-2");
  await sleep(120);
  if (window.__hostStats.scanRows !== scansBeforeSecond) fail("cached corpus must be reused for the next query");
  if (filterHits.join(',') !== '240') fail("cached corpus hits wrong: " + filterHits.join(','));

  // 5) 点选未加载的命中段：加载后编辑器/焦点仍绑定真实 rowId，过滤不破坏骨架。
  //    先丢弃文本语料缓存，让命中行回到 skeleton，真实走一遍按块加载。
  clearFilterConditionsAndText();
  filterTextCorpus.doc = "";
  filterTextCorpus.at = 0;
  filterTextCorpus.total = 0;
  filterTextCorpus.rows = [];
  filterTextCorpus.byNo = new Map();
  filterTextCorpus.gen += 1;
  setStatusCategory("confirmed");
  await sleep(120);
  if (filterHits.join(',') !== '3,150,240') fail("confirmed filter expected before row click: " + filterHits.join(','));
  if (!segments[149]._virtual) {
    fail("row 150 should still be an unloaded block before the click: "
      + JSON.stringify({ virtual: segments[149]._virtual, loading: segments[149]._loading,
        blocks: Array.from(virtualLoadedBlocks), current: state.current }));
  }
  selectSegment(150);
  await sleep(200);
  if (!filterIsActive) fail("clicking a filtered row must not clear the filter");
  if (filterHits.indexOf(150) < 0) fail("clicked hit must stay in the filtered list");
  if (segments[149]._virtual) fail("clicked filtered row must be loaded from its real block");
  if (String(document.querySelector("#editorKey").textContent) !== "149") {
    fail("editor must bind the real rowId of the clicked filtered row: "
      + document.querySelector("#editorKey").textContent);
  }

  // 6) 过滤中确认/拒绝：只补单行状态并重算命中，不重扫全文、不动骨架。
  const scansBeforePatch = window.__hostStats.rowStatuses;
  segments[149].status = "rejected";
  noteFilterStatusChange(150, "rejected");
  await sleep(200);
  if (filterHits.join(',') !== '3,240') fail("removed status must leave the filtered list: " + filterHits.join(','));
  segments[6].status = "confirmed";
  noteFilterStatusChange(7, "confirmed");
  await sleep(200);
  if (filterHits.join(',') !== '3,7,240') fail("confirmed status must enter the filtered list: " + filterHits.join(','));
  if (window.__hostStats.rowStatuses !== scansBeforePatch) {
    fail("local status/decisive changes must not rescan the whole document");
  }

  // 7) 清除按钮：恢复完整骨架 + 滚动位置 + 过滤状态。
  document.querySelector("#filterClear").fire("click");
  await sleep(20);
  if (filterIsActive) fail("clear must deactivate the filter");
  if (filterHits.length) fail("clear must drop filter hits");
  if (segList.scrollTop !== 777) fail("clear must restore the pre-filter scroll position");
  if (listNumbers().length !== 250) fail("clear must restore the full skeleton list");
  if (!filterInfo.hidden) fail("clear must hide the filter summary");
  if (state.statusFilter !== "all") fail("clear must reset the category");

  // 8) 旧请求在清除后不得复活过滤。
  filterStatusIndex.at = 0; // 强制过期，让迟到的扫描真的发生
  window.__hostStats.statusDelay = 40;
  document.querySelectorAll("#filters .filter")[4].fire("click");
  await sleep(5);
  document.querySelector("#filterClear").fire("click");
  await sleep(160);
  if (filterIsActive) fail("cleared filter must not be resurrected by a late full-document scan");

  console.log("FILTER_RUNTIME_TEST: PASS (offline only)");
  process.exit(0);
})().catch((err) => {
  console.error("FILTER_RUNTIME_TEST: FAIL");
  console.error(err && err.stack || err);
  process.exit(1);
});
`;

function buildHost(hostStats) {
  const allRows = [];
  for (let no = 1; no <= 250; no += 1) allRows.push(bridgeRow(no));
  const normalize = (rows) => ({
    synthetic: false,
    source: 'engine-listRows',
    project: { name: 'memoQ', file: '', languages: '', progress: null },
    current: 0,
    currentLine: 0,
    segments: (rows || []).map((row) => ({
      no: Number(row.rowNo), key: String(row.rowId),
      src: String(row.src || ''), tgt: String(row.tgt || ''),
      srcLines: [String(row.src || '')], tgtLines: [String(row.tgt || '')],
      srcTags: [], tgtTags: [], srcRuns: row.srcRuns || [], tgtRuns: row.tgtRuns || [],
      status: String(row.status || 'untranslated'), rate: null, qa: 0,
      speaker: '', locked: false, comments: 0, contextId: '', maxLen: 0,
    })),
    contextLines: [], qa: [], hits: [], dictionary: null,
  });
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const host = {
    platform: 'win32',
    projectInfo: {},
    info: async () => ({ engineUrl: 'https://example.test/doc-A', version: 'test', build: '2026-12-01' }),
    onEngineEvent() {},
    onWindowState() {},
    showEngine() {},
    applyWindowChrome() {},
    lintEngine: async () => ({ ok: true, result: { ok: true, warnings: [] } }),
    sidecar: {
      call: async (name, params) => {
        if (name === 'workspace.normalize') return { ok: true, result: normalize(params && params.rows) };
        if (name === 'workspace.normalize_segment') {
          const seg = (params && params.segment) || {};
          return { ok: true, result: { ok: true, segment: { ...seg, srcTokens: [], tokens: [] } } };
        }
        if (name === 'write.decide') return { ok: true, result: { ok: true, allowed: true } };
        if (name === 'config.get') return { ok: true, result: {} };
        if (name === 'workspace.snapshot') return { ok: true, result: normalize(allRows) };
        return { ok: true, result: {} };
      },
    },
    invokeEngineApi: async (name, args) => {
      const argv = args || [];
      if (name === 'capabilities') {
        return { ok: true, value: { ok: true, editor: 'new',
          features: { listRows: true, rowStatuses: true, filter: true, tmHits: true },
          reasons: {}, fingerprint: {} } };
      }
      if (name === 'listRows') {
        return { ok: true, value: { ok: true, rows: allRows.slice(0, 100), total: allRows.length,
          cached: 100, done: false, error: '', filtered: false } };
      }
      if (name === 'rowStatuses') {
        hostStats.rowStatuses += 1;
        if (hostStats.statusDelay) await delay(hostStats.statusDelay);
        const ids = argv[0] || [];
        return { ok: true, value: { ok: true, rows: ids.map((id) => {
          const no = Number(id) + 1;
          return { rowId: String(id), rowNo: no, status: statusFor(no) };
        }) } };
      }
      if (name === 'scanRows') {
        hostStats.scanRows += 1;
        if (hostStats.corpusDelay) await delay(hostStats.corpusDelay);
        return { ok: true, value: { ok: true, rows: allRows.slice(), total: allRows.length } };
      }
      if (name === 'windowRows') {
        const start = Number(argv[0]) || 0;
        const count = Number(argv[1]) || 100;
        return { ok: true, value: { ok: true, rows: allRows.slice(start, start + count),
          total: allRows.length, start } };
      }
      if (name === 'rowMeta') {
        return { ok: true, value: { ok: true, progress: { all: 250, completed: 200, percentage: 80,
          unit: 'characters', role: '' }, counts: {} } };
      }
      if (name === 'readSegment') {
        const id = String(argv[0]);
        const row = allRows.find((item) => item.rowId === id) || allRows[0];
        return { ok: true, value: { ok: true, rowNo: row.rowNo, rowId: row.rowId,
          srcTokens: [], tokens: [], status: row.status } };
      }
      if (name === 'segmentInfo') {
        return { ok: true, value: { ok: true, contextId: '', originalId: '', comments: [], speaker: '' } };
      }
      if (name === 'tmHitsReq' || name === 'tmHitsPoll' || name === 'prefetchHits') {
        return { ok: true, value: { ok: true, rows: [], hits: [] } };
      }
      return { ok: true, value: { ok: true } };
    },
  };
  return host;
}

function main() {
  const layout = buildContext();
  const hostStats = { rowStatuses: 0, scanRows: 0, statusDelay: 0, corpusDelay: 0 };
  const context = {
    console,
    process,
    window: null,
    document: layout.document,
    location: { pathname: '/memoqweb/editor/projects/p/docs/d', search: '', hash: '',
      href: 'https://example.test/memoqweb/editor/projects/p/docs/d',
      origin: 'https://example.test', host: 'example.test' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { clipboard: { writeText: async () => {} } },
    performance: { now: () => Number(Date.now()) },
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    setInterval: () => 0,
    clearInterval: () => {},
    setTimeout,
    clearTimeout,
    URL,
    URLSearchParams,
    Blob: function Blob() {},
    FileReader: function FileReader() { this.readAsDataURL = () => {}; },
    ResizeObserver: function ResizeObserver() { this.observe = () => {}; this.unobserve = () => {}; this.disconnect = () => {}; },
    MutationObserver: function MutationObserver() { this.observe = () => {}; this.disconnect = () => {}; },
    Highlight: function Highlight() {},
    CSS: { highlights: { set() {}, delete() {}, get() { return null; } } },
    getSelection: () => null,
    XMLHttpRequest: function XMLHttpRequest() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true; },
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    scrollTo() {},
    focus() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    crypto: { getRandomValues: (arr) => arr },
  };
  context.window = context;
  context.__hostStats = hostStats;
  context.__makeHost = () => buildHost(hostStats);
  context.__layout = layout;

  const scripts = ['autoreplace.js', 'filter-query.js', 'full-filter.js', 'run-lines.js',
    'tag-profile.js', 'similar-patterns.js', 'similar.js', 'app.js']
    .map((name) => fs.readFileSync(path.join(WORKSPACE, name), 'utf8')).join('\n;\n');
  // 在 app.js 的同一作用域里注入 host stub 与运行时用例。
  const install = `
window.serapiHost = __makeHost();
window.serapiI18n = undefined;
`;
  const source = scripts + '\n;\n' + install + '\n;\n' + TEST_CODE;
  vm.createContext(context);
  try {
    vm.runInContext(source, context, { filename: 'workspace-app-runtime.js' });
  } catch (err) {
    console.error('FILTER_RUNTIME_TEST: FAIL');
    console.error(err && err.stack || err);
    process.exit(1);
  }
}

main();
