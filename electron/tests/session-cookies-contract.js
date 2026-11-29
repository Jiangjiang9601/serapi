// Session-cookie persistence helpers + host wiring. Offline, any platform.
//
// memoQ's login cookies carry no expiry; Chromium drops them on exit. The host
// re-sets exactly those cookies once with a lifetime. These assertions pin the
// two properties that make that safe: values are never rewritten, and a cookie
// that already has a lifetime is left alone.

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const sc = require('../session-cookies');

const root = path.join(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');

// --- what counts as a session cookie ---------------------------------------
assert.equal(sc.isSessionCookie({ name: 'a', value: '1' }), true, 'no expiry means session');
assert.equal(sc.isSessionCookie({ name: 'a', value: '1', expirationDate: 0 }), true);
assert.equal(sc.isSessionCookie({ name: 'a', value: '1', expirationDate: 4102444800 }), false,
  'a cookie that already expires is left alone');
assert.equal(sc.isSessionCookie(null), false);

// --- url reconstruction ----------------------------------------------------
assert.equal(sc.cookieUrl({ domain: '.memoq.example.com', path: '/', secure: true }),
  'https://memoq.example.com/');
assert.equal(sc.cookieUrl({ domain: 'memoq.example.com', path: 'memoqweb', secure: false }),
  'http://memoq.example.com/memoqweb');
assert.equal(sc.cookieUrl({ domain: '', path: '/' }), '', 'no domain, no url');

// --- selection -------------------------------------------------------------
const jar = [
  { name: 'CSRF-TOKEN', value: 'x', domain: '.memoq.example.com', path: '/', secure: true },
  { name: '.mQWeb.AspNetCore.Cookies', value: 'y', domain: '.memoq.example.com', path: '/', secure: true, httpOnly: true },
  { name: 'old', value: '', domain: '.memoq.example.com', path: '/' },
  { name: 'kept', value: 'z', domain: '.memoq.example.com', path: '/', expirationDate: 4102444800 },
];
const picked = sc.sessionCookiesToPromote(jar);
assert.equal(picked.length, 2, 'empty values (deletions) and persistent cookies are skipped');
assert.deepEqual(picked.map((item) => item.cookie.name), ['CSRF-TOKEN', '.mQWeb.AspNetCore.Cookies']);
assert.ok(picked.every((item) => item.url === 'https://memoq.example.com/'));
assert.deepEqual(sc.sessionCookiesToPromote(null), []);

// --- payload ---------------------------------------------------------------
const now = 1796000000;
const payload = sc.persistentPayload(jar[1], 'https://memoq.example.com/', now);
assert.equal(payload.expirationDate, now + sc.DEFAULT_TTL_DAYS * 24 * 60 * 60);
assert.equal(payload.value, 'y', 'the value is copied, never rewritten');
assert.equal(payload.domain, '.memoq.example.com');
assert.equal(payload.path, '/');
assert.equal(payload.secure, true);
assert.equal(payload.httpOnly, true);
assert.equal(payload.sameSite, undefined, 'unspecified sameSite is not invented');
assert.equal(sc.persistentPayload({ name: 'a', value: '1', sameSite: 'lax' }, 'https://h/', now).sameSite, 'lax');
assert.equal(
  sc.persistentPayload({ name: 'a', value: '1' }, 'https://h/', now, 1).expirationDate,
  now + 24 * 60 * 60,
  'the ttl is honoured',
);

// --- host wiring -----------------------------------------------------------
assert.match(main, /require\('\.\/session-cookies'\)/, 'main uses the helper');
assert.match(main, /profile\.cookies\.on\('changed'/, 'cookie changes trigger a promotion pass');
assert.match(main, /scheduleSessionCookiePromotion\(engine\.webContents\.session/, 
  'a finished engine load triggers a promotion pass');
assert.match(main, /cookies\.flushStore\(\)/, 'promoted cookies are flushed to disk');
assert.match(main, /if \(!pending\.length\) return;/, 'no write happens when nothing needs promoting');

console.log('SESSION_COOKIES_CONTRACT: PASS');
