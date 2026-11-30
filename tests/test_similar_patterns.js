const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'electron', 'workspace', 'similar-patterns.js'), 'utf8');
const context = { window: null, console, Intl, Array, Object, String, Number, Set, Map, Uint16Array, Math, Uint8Array };
context.window = context;
vm.createContext(context);
vm.runInContext(src, context, { filename: 'similar-patterns.js' });
const P = context.window.SerapiPatterns;

const samples = [
  '〇〇の経験があるから、〇〇に活かせそうって、応援された！',
  '〇〇の経験があると、〇〇のヒントになりそうってアドバイスをもらった！',
  '〇〇の経験は、〇〇に活かせそうかもしれないって勧められた！',
];
const sigs = samples.map((s) => P.signature(s));
console.log('SIGS', JSON.stringify(sigs));
assert.ok(P.signatureSimilarity(sigs[0], sigs[1]) >= 0.6, 'first two patterns group');
assert.ok(P.signatureSimilarity(sigs[0], sigs[2]) >= 0.55, 'third pattern groups');

const unrelated = [
  '今日は雨が降っています。',
  '会議は明日の午後から始まります。',
  'このゲームはとても面白いですね。',
];
for (const text of unrelated) {
  assert.ok(P.signatureSimilarity(sigs[0], P.signature(text)) < 0.5, 'unrelated does not match: ' + text);
}

const corpus = samples.map((srcText, i) => ({ no: i + 1, src: srcText, tgt: '译文' + (i + 1) }));
const candidates = P.buildCandidates(corpus, 1, { maxLength: 3, threshold: 0.55, limit: 8 });
console.log('CANDIDATES', JSON.stringify(candidates.map((c) => ({ no: c.candidateNo, score: c.score, len: c.length }))));
assert.ok(candidates.length > 0, 'pattern candidates found');
assert.ok(candidates.some((c) => Number(c.candidateNo) === 2 || Number(c.candidateNo) === 3), 'second/third sample is found');
assert.ok(candidates.every((c) => c.score >= 0.5), 'no low-confidence broad matches');

console.log('SIMILAR_PATTERNS_TEST: PASS');
