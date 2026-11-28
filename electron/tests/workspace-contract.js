const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'workspace', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'workspace', 'index.html'), 'utf8');
const allow = JSON.parse(fs.readFileSync(path.join(root, 'engine-api-allowlist.json'), 'utf8'));
const autoreplace = fs.readFileSync(path.join(root, 'workspace', 'autoreplace.js'), 'utf8');

assert.ok(app.includes('function insertHit('), 'hit insertion wired');
assert.ok(app.includes('function openConcordance('), 'concordance overlay wired');
assert.ok(app.includes('function restoreDraft('), 'local draft restore wired');
assert.ok(app.includes('function insertNextTag('), 'F9 tag insert wired');
assert.ok(app.includes('function renderTagPill('), 'tag capsule rendering wired');
assert.ok(app.includes('function applyPreviewContext('), 'preview speaker/extras wiring');
assert.ok(app.includes('function renderSegmentInfoExtras('), 'segment info extras wiring');
assert.ok(app.includes('function segTagsHtml('), 'segment list tag values wired');
assert.ok(app.includes('function buildTargetTokensFromDom('), 'tag-preserving write path wired');
assert.ok(app.includes('pendingRowStatus'), 'confirm status guard present');
assert.ok(app.includes('row-action-result'), 'native row status events handled');
assert.ok(app.includes('function lookupCurrentWord('), 'Ctrl+D lookup wired');
assert.ok(html.includes('id="concordanceOverlay"'), 'concordance overlay markup present');
assert.ok(html.includes('id="helpOverlay"'), 'shortcut help overlay markup present');
assert.ok(allow.methods.includes('concordanceReq'), 'concordance engine API allowed');
assert.ok(allow.methods.includes('openFindReplace'), 'find/replace engine API allowed');
assert.match(autoreplace, /buildCandidate/, 'Japanese variable replacement helper present');
assert.match(app, /buildAutoreplaceHit/, 'AR enhanced hit wired');
assert.ok(allow.methods.includes('filterReq'), 'native filter API allowed');
assert.ok(allow.methods.includes('termEntryReq'), 'term entry edit API allowed');
assert.ok(app.includes('function openTermEdit('), 'existing term edit wiring');
assert.ok(app.includes('function applyWindowBackground('), 'custom window background wired');
assert.ok(app.includes('function rememberAssetQuery('), 'asset query history wired');
assert.ok(app.includes('function scheduleNativeFilter('), 'workspace drives native memoQ filter');
assert.ok(app.includes('function runUpdateCheck('), 'workspace update check wired');
assert.ok(app.includes('function engineAutoCloseEnabled('), 'engine auto-close setting wired');

console.log('WORKSPACE_CONTRACT: PASS');
