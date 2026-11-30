const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'electron', 'workspace', 'similar.js'), 'utf8');
const context = { window: {}, console };
vm.createContext(context);
vm.runInContext(source, context);
const sim = context.window.SerapiSimilar;
assert(sim && typeof sim.buildCandidates === 'function', 'similar module loaded');

const rows = [
  { no: 1, src: 'お父さんが嬉しいって、ママに伝えた！', tgt: '听说爸爸很开心，告诉妈妈了！' },
  { no: 2, src: 'お母さんが疲れたって、パパに伝えた！', tgt: '听说妈妈累了，告诉爸爸了！' },
  { no: 3, src: 'お爺さんの病気が直ったよって、ママに伝えた！', tgt: '听说爷爷的病好了，告诉妈妈了！' },
  { no: 10, src: 'お父さんが嬉しいって、ママに伝えた！', tgt: '听说爸爸很开心，告诉妈妈了！' },
  { no: 11, src: 'お母さんが疲れたって、パパに伝えた！', tgt: '听说妈妈累了，告诉爸爸了！' },
  { no: 12, src: 'お爺さんの病気が直ったよって、ママに伝えた！', tgt: '听说爷爷的病好了，告诉妈妈了！' },
];
const candidates = sim.buildCandidates(rows, 12, { limit: 5 });
assert(candidates.length > 0, 'candidates found');
const group = candidates.find((c) => c.length === 3 && c.candidateNo === 3);
assert(group, 'three-segment cycle candidate found');
assert.strictEqual(group.startNo, 1);
assert.strictEqual(group.endNo, 3);
assert(group.score > 0.9, 'group similarity should be high');

const template = sim.clauseTemplate(
  'お父さんが嬉しいって、ママに伝えた！',
  '',
  'お爺さんの病気が直ったよって、ママに伝えた！',
  '听说爷爷的病好了，告诉妈妈了！'
);
assert(template && template.changed === 1, 'clause template marks the differing clause');
assert(template.text.includes('〔'), 'template marks the clause needing review');
assert(template.text.includes('告诉妈妈了'), 'template keeps the reusable suffix');

const ops = sim.diffOps('お父さんが嬉しい', 'お爺さんの病気が直ったよ');
assert(ops.some((op) => op.t === 'equal') && ops.some((op) => op.t === 'remove'), 'diff works');
console.log('SIMILAR_TEST: PASS');
