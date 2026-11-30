// Human-readable mapping for Chromium navigation failures.
//
// The Engine view is a real browser: DNS, proxy, TLS and certificate problems
// all end up as a `did-fail-load` code. Until this module existed the host only
// wrote that code to stdout, so the user saw an empty pane and no reason.
// Keep the mapping in one place so the welcome screen and the smoke helper
// describe the same failure the same way.

const LOAD_ERROR_MESSAGES = {
  '-2': '页面加载失败',
  '-3': '页面加载被中止',
  '-6': '本地文件不存在',
  '-7': '请求超时',
  '-21': '网络已切换，请重试',
  '-100': '连接被服务器关闭',
  '-101': '连接被重置',
  '-102': '服务器拒绝连接',
  '-103': '连接被中止',
  '-104': '连接失败',
  '-105': '域名解析失败',
  '-106': '网络已断开',
  '-107': 'TLS 握手失败',
  '-109': '服务器地址不可达',
  '-110': 'TLS 版本或加密套件不匹配',
  '-113': '请求超时',
  '-118': '连接超时',
  '-300': '服务器地址格式不合法',
  '-301': '不支持的地址协议',
  '-310': '重定向次数过多',
  '-312': '端口被 Chromium 禁止访问',
  '-324': '服务器返回空响应',
  '-379': '服务器返回了错误状态码',
  '-501': '响应不被信任（明文或混合内容）',
};

// Certificate failures share one user action: trust the server certificate.
const CERT_CODES = new Set([
  '-200', '-201', '-202', '-203', '-204', '-205', '-206', '-207',
  '-208', '-210', '-211', '-212', '-214', '-215', '-217',
]);

const HINTS = {
  '-105': '检查服务器地址、DNS 或 VPN',
  '-102': '服务器可能没有启动，或端口/代理拦截了连接',
  '-104': '服务器可能没有启动，或端口/代理拦截了连接',
  '-118': '检查网络、代理或 VPN',
  '-7': '检查网络、代理或 VPN',
  '-106': '检查本机网络',
  '-101': '检查代理或防火墙',
  '-107': '服务器的 TLS 版本/加密套件可能不被当前 Chromium 接受',
  '-110': '服务器的 TLS 版本/加密套件可能不被当前 Chromium 接受',
  '-310': '检查服务器地址是否配置了循环跳转',
  '-379': 'memoQ 服务端返回错误，可能需要重新登录或联系管理员',
  '-501': '这是 http/https 混用或被拦截的响应',
};

const CERT_HINT = '自签名证书、内网 CA 或域名不匹配都可能触发；'
  + '先确认系统信任库里有该服务器证书，再考虑把该 origin 写进 trusted_origins'
  + '（默认在 ~/.serapi/app.json，SERAPI_CONFIG_PATH 可覆盖配置路径；'
  + '取值必须与地址栏的 scheme+host+端口 完全一致，例如 https://memoq.example.com:8443）';

function describeLoadError(code, desc) {
  const key = String(Number(code));
  const tail = String(desc || '').trim().slice(0, 120);
  if (CERT_CODES.has(key)) {
    return `证书不受信任（${tail || 'certificate error'}，code ${key}）。${CERT_HINT}`;
  }
  const base = LOAD_ERROR_MESSAGES[key];
  if (base) {
    const hint = HINTS[key] ? `；${HINTS[key]}` : '';
    return `${base}${hint}（${tail || 'code ' + key}）`;
  }
  if (tail) return `页面打不开：${tail}（code ${key}）`;
  return `页面打不开（code ${key}）`;
}

module.exports = { describeLoadError, LOAD_ERROR_MESSAGES, CERT_CODES };
