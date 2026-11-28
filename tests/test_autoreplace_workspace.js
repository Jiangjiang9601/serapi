// Contract test for the workspace Japanese TM variable replacement helper.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'electron', 'workspace', 'autoreplace.js');
const context = { window: null, String, Number, parseInt, isFinite, RegExp };
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(FILE, 'utf8'), context, { filename: 'autoreplace.js' });
const ar = context.SerapiAutoreplace;
assert(ar && typeof ar.buildCandidate === 'function', 'autoreplace module loads');

// 1) Japanese date: same skeleton, new values; keep the target date style.
let built = ar.buildCandidate(
  '2025年3月9日に更新しました。',
  '2024年2月8日に更新しました。',
  '已于2024年2月8日更新。');
assert(built, 'date candidate is generated');
assert(built.target.includes('2025') && built.target.includes('3') && built.target.includes('9'),
  'date values are replaced');
assert(built.target.includes('年') && built.target.includes('月') && built.target.includes('日'),
  'date style is preserved');
assert.notStrictEqual(built.target, '已于2024年2月8日更新。');

// 2) Time: target must itself carry a time variable; values are replaced.
built = ar.buildCandidate('14時30分に開始', '13時20分に開始', '13時20分に開始');
assert(built, 'time candidate is generated');
assert(built.target.includes('14') && built.target.includes('30'), 'time values are replaced');

// 3) Numeric/version/code carry-over.
built = ar.buildCandidate('Ver 2.4.1 のビルド A-102 で 1,250 件', 'Ver 2.3.0 のビルド A-101 で 1,200 件', 'Ver 2.3.0 构建 A-101 共 1,200 条');
assert(built, 'numeric token candidate is generated');
assert(built.target.includes('2.4.1') && built.target.includes('A-102') && built.target.includes('1,250'),
  'version/code/number values are replaced');

// 4) Different skeleton must never produce a candidate.
assert.strictEqual(ar.buildCandidate('2025年3月9日です', '2024年2月8日に更新', '已于2024年2月8日更新'), null,
  'different skeleton is rejected');

// 5) Identical values produce no replacement candidate.
assert.strictEqual(ar.buildCandidate('2024年2月8日', '2024年2月8日', '2024年2月8日'), null,
  'unchanged values are rejected');

console.log('AUTOREPLACE_WORKSPACE_TEST: PASS');
