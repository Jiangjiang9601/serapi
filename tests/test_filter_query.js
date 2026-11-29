// Stacked segment filter: source first, then target, AND semantics.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const c = { window: null };
c.window = c;
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'electron', 'workspace', 'filter-query.js'), 'utf8'),
  c, { filename: 'filter-query.js' });
const F = c.SerapiFilter;
const seg = {
  src: '、貴様……', tgt: '，你啊……',
  srcLines: ['、貴様……'], tgtLines: ['，你啊……'],
  srcTags: [{ name: 'mq:rxt', label: 'PlayerName' }],
  tgtTags: [{ name: 'mq:rxt', label: 'PlayerName' }],
  speaker: '角色A',
};
assert.strictEqual(F.matches(seg, [{ field: 'source', op: 'contains', value: '貴様' }]), true);
assert.strictEqual(F.matches(seg, [{ field: 'target', op: 'contains', value: '你啊' }]), true);
assert.strictEqual(F.matches(seg, [
  { field: 'source', op: 'contains', value: '貴様' },
  { field: 'target', op: 'contains', value: '你啊' },
]), true);
assert.strictEqual(F.matches(seg, [
  { field: 'source', op: 'contains', value: '貴様' },
  { field: 'target', op: 'contains', value: '不存在' },
]), false);
assert.strictEqual(F.matches(seg, [{ field: 'tag', op: 'contains', value: 'PlayerName' }]), true);
assert.strictEqual(F.matches(seg, [{ field: 'speaker', op: 'contains', value: '角色A' }]), true);
assert.strictEqual(F.matches(seg, [{ field: 'target', op: 'notContains', value: '你啊' }]), false);
assert.strictEqual(F.matches(seg, [{ field: 'full', op: 'regex', value: 'PlayerName' }]), true);
assert.strictEqual(F.matches(seg, [], 'PlayerName'), true);

console.log('FILTER_QUERY_TEST: PASS');
