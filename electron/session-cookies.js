// Keep the memoQ login across a restart.
//
// memoQ issues its session as cookies without an expiry (`CSRF-TOKEN`,
// `.mQWeb.AspNetCore.Cookies`, `X-CSRF-TOKEN`). Chromium treats those as
// session cookies and drops them on a normal exit, so the next launch asks for
// the password again. QtWebEngine solved this with ForcePersistentCookies; the
// Electron equivalent is to re-set each cookie once with an expiry, which
// Chromium then keeps in its own store.
//
// Kept free of `electron` imports so the contract test can run offline.

const DEFAULT_TTL_DAYS = 30;

function cookieUrl(cookie) {
  const domain = String(cookie.domain || '').replace(/^\./, '');
  if (!domain) return '';
  const scheme = cookie.secure ? 'https' : 'http';
  const path = String(cookie.path || '/');
  return `${scheme}://${domain}${path.startsWith('/') ? path : `/${path}`}`;
}

function isSessionCookie(cookie) {
  if (!cookie) return false;
  const expires = Number(cookie.expirationDate);
  return !Number.isFinite(expires) || expires <= 0;
}

// Returns the cookies that must be written back with an expiry. Values stay
// untouched; only the lifetime changes. Empty values are deletions and are
// skipped so a logout is not resurrected as a persistent cookie.
function sessionCookiesToPromote(cookies) {
  if (!Array.isArray(cookies)) return [];
  const out = [];
  for (const cookie of cookies) {
    if (!cookie || !cookie.name || !cookie.value) continue;
    if (!isSessionCookie(cookie)) continue;
    const url = cookieUrl(cookie);
    if (!url) continue;
    out.push({ cookie, url });
  }
  return out;
}

function persistentPayload(cookie, url, nowSeconds, ttlDays) {
  const now = Number.isFinite(nowSeconds) ? nowSeconds : Math.floor(Date.now() / 1000);
  const days = Number.isFinite(ttlDays) && ttlDays > 0 ? ttlDays : DEFAULT_TTL_DAYS;
  const payload = {
    url,
    name: String(cookie.name),
    value: String(cookie.value),
    path: String(cookie.path || '/'),
    secure: !!cookie.secure,
    httpOnly: !!cookie.httpOnly,
    expirationDate: now + days * 24 * 60 * 60,
  };
  if (cookie.domain) payload.domain = String(cookie.domain);
  if (cookie.sameSite && cookie.sameSite !== 'unspecified') payload.sameSite = cookie.sameSite;
  return payload;
}

module.exports = {
  DEFAULT_TTL_DAYS,
  isSessionCookie,
  cookieUrl,
  sessionCookiesToPromote,
  persistentPayload,
};
