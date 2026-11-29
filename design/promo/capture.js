// Capture the promo screenshots from a running dev app.
//
//   1. cd electron && npm start            (add SERAPI_REMOTE_DEBUG=9224 to expose CDP)
//   2. node design/promo/capture.js        (writes design/promo/raw/hero-raw.png)
//   3. python design/promo/compose.py      (writes assets/serapi-*.png)
//
// The state is synthetic demo data from demo-state.json; no memoQ data is read.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'electron', 'node_modules', 'ws'));
const port = Number(process.env.SERAPI_REMOTE_DEBUG || 9224);
const outDir = path.join(__dirname, 'raw');

function getJson(route) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: route }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (err) { reject(err); } });
    }).on('error', reject);
  });
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, { perMessageDeflate: false, maxPayload: 256 * 1024 * 1024 });
    ws.on('open', () => resolve(ws));
    ws.on('error', reject);
  });
}

let nextId = 0;
function call(ws, method, params) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const onMessage = (raw) => {
      const message = JSON.parse(raw.toString());
      if (message.id !== id) return;
      ws.off('message', onMessage);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
    };
    ws.on('message', onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const targets = await getJson('/json');
  const page = targets.find((t) => t.type === 'page' && t.url.includes('/workspace/'));
  if (!page) throw new Error('workspace target not found; start the app with SERAPI_REMOTE_DEBUG');

  const ws = await connect(page.webSocketDebuggerUrl);
  await call(ws, 'Runtime.enable', {});
  await call(ws, 'Page.enable', {});

  await call(ws, 'Page.reload', { ignoreCache: true });
  await wait(3500);

  const state = fs.readFileSync(path.join(__dirname, 'state.js'), 'utf8')
    .replace(/__STATE__/g, fs.readFileSync(path.join(__dirname, 'demo-state.json'), 'utf8'));
  const applied = await call(ws, 'Runtime.evaluate', {
    expression: state, returnByValue: true, awaitPromise: true, userGesture: true,
  });
  if (applied.exceptionDetails) throw new Error(JSON.stringify(applied.exceptionDetails));

  // Let the collapsed-context transition and term highlights settle.
  await wait(700);

  const shot = await call(ws, 'Page.captureScreenshot', { format: 'png', fromSurface: true });
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, 'hero-raw.png');
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('capture:', out, fs.statSync(out).size, 'bytes');
  console.log('state:', applied.result && applied.result.value);
  ws.close();
})().catch((err) => {
  console.error('CAPTURE_ERROR', err.message);
  process.exit(1);
});
