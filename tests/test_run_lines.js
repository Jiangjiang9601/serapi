// Flat/list-row runs must become per-line arrays before the editor renders them.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const context = { window: null };
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'electron', 'workspace', 'run-lines.js'), 'utf8'),
  context, { filename: 'run-lines.js' });
const R = context.SerapiRuns;
assert(R && typeof R.toLines === 'function');

// 1) Already-normalized lines are untouched.
const nested = [[{ t: 'tag', name: 'mq:rxt', label: '${PlayerName}' }], [{ t: 'text', v: 'x' }]];
assert.deepStrictEqual(R.toLines(nested), nested);

// 2) A flat single-line array (the Engine list-row shape) is one line, not a run.
const flat = [
  { t: 'tag', name: 'mq:rxt', label: '${PlayerName}' },
  { t: 'text', v: '、貴様……' },
  { t: 'tag', name: 'mq:rxt', label: '(item#1)' },
];
const lines = R.toLines(flat);
assert.strictEqual(lines.length, 1);
assert.strictEqual(lines[0].length, 3);
assert.strictEqual(lines[0][0].label, '${PlayerName}');

// 3) Embedded newline runs split lines.
assert.strictEqual(R.toLines([{ t: 'text', v: 'a' }, { t: 'newline' }, { t: 'text', v: 'b' }]).length, 2);
assert.strictEqual(JSON.stringify(R.toLines([])), '[[]]');

console.log('RUN_LINES_TEST: PASS');
