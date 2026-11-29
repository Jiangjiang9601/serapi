const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'bridge', 'segment_api.js'), 'utf8');
const context = { window: {}, console };
vm.createContext(context);
vm.runInContext(source, context);

const calls = [];
const cachedRow = { rowNo: 11, rowId: '10', locked: false, srcTags: [] };
const fakeView = { state: { doc: { attrs: {} } } };
const deps = {
  detect: () => 'new',
  tryFocus: () => false,
  findViewByRow: () => null,
  activeView: () => fakeView,
  anyView: () => fakeView,
  editFlags: () => ({ tracking: false, readOnly: false }),
  rowsState: () => ({ rows: { 11: cachedRow } }),
  putRow: (rid, body) => {
    calls.push({ rid: String(rid), side: body.side, symbols: body.symbols });
    return {
      id: 10,
      meta: { status: 'edited' },
      source: { symbols: [] },
      target: { symbols: body.symbols },
    };
  },
  tokenSymbols: (tokens) => tokens.map((t) => (t.t === 'text' ? { type: 1, value: t.v.charCodeAt(0) } : { type: 2, name: t.name })),
  symbolsText: () => 'T',
  symbolsPlain: () => '',
  rowStatus: () => 'edited',
  push: () => {},
  refreshRow: () => {},
};

const api = context.window.__mdSegmentApi.create(deps);
const result = api.writeSegment([{ t: 'text', v: 'T' }], '10');
assert(result && result.ok, 'direct write should succeed without a mounted view');
assert(result.direct === true, 'direct path is reported');
assert.strictEqual(result.rowNo, 11);
assert.strictEqual(calls.length, 1, 'one PUT is issued');
assert.strictEqual(calls[0].rid, '10');
assert.strictEqual(calls[0].side, 'target');
assert.deepStrictEqual(calls[0].symbols, [{ type: 1, value: 84 }]);
console.log('DIRECT_WRITE_TEST: PASS');
