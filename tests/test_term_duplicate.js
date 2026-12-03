// Duplicate term add: REST create returns Success:false; the bridge must surface
// a stable human-readable duplicate error instead of treating it as success.
const assert = require('assert');
const vm = require('vm');
const SRC = require('./_page_source');

const TB = '11111111-1111-1111-1111-111111111111';
const PRJ = '22222222-2222-2222-2222-222222222222';
const DOC = '44444444-4444-4444-4444-444444444444';
const pushed = [];

const document = {
  cookie: 'X-CSRF-TOKEN=test',
  activeElement: null,
  querySelector() { return null; },
  querySelectorAll() { return []; },
  getElementById() { return null; },
  createElement() { return { innerHTML: '' }; },
  addEventListener() {},
};
const context = {
  console, URL, JSON, Date, Promise, Object, Array, String, Number, Boolean, Math,
  FormData, setTimeout, setInterval: () => 0, clearInterval() {},
  location: {
    pathname: '/memoqweb/editor/projects/' + PRJ + '/docs/' + DOC,
    href: 'https://example.test/memoqweb/editor/projects/' + PRJ + '/docs/' + DOC,
    origin: 'https://example.test', host: 'example.test',
  },
  document,
  qt: { webChannelTransport: {} },
  QWebChannel: function (_transport, callback) {
    callback({ objects: { mdBridge: { push(text) { pushed.push(JSON.parse(text)); } } } });
  },
  fetch(url) {
    if (url.indexOf('/translation/') >= 0 && url.endsWith('/info')) {
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({
        project: { sourceLang: { code: 'jpn' } },
        document: { targetLang: { code: 'zho-CN' } },
      }) });
    }
    if (url.indexOf('/resources/termbases/') >= 0 && url.endsWith('/entries/create')) {
      return Promise.resolve({
        ok: false, status: 409,
        text: () => Promise.resolve(JSON.stringify({
          Success: false, ErrorMessage: 'The term already exists.',
        })),
      });
    }
    throw new Error('unexpected url ' + url);
  },
};
context.window = context;
vm.createContext(context);
vm.runInContext(SRC, context, { filename: 'bridge.js' });

const tick = () => new Promise((resolve) => setImmediate(resolve));
(async () => {
  context.__md.api.termAddReq(1, {
    source: 'synthetic source term', target: 'synthetic target term', tbGuid: TB,
  });
  let result = null;
  for (let i = 0; i < 60 && !result; i++) {
    await tick();
    result = pushed.find((item) => item.type === 'term-add-result');
  }
  assert.ok(result, JSON.stringify(pushed));
  assert.ok(!result.data.ok, result.data);
  assert.strictEqual(result.data.err, '术语已存在', result.data);
  console.log('TERM_DUPLICATE_TEST: PASS (offline only)');
})().catch((error) => { console.error(error.stack || error); process.exit(1); });
