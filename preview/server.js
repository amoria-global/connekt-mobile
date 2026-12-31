/* global __dirname, Buffer */
/**
 * The pretend Connekyt. Metro calls it for every address under /__pretend, so a phone that can load the app can also reach it: on the same
 * Wi-Fi, over the VPN and through a tunnel. It keeps nothing on disk and talks to nobody.
 *
 * What the sample world has no answer for is written to the window and to preview/unanswered.log, so a gap is seen and never guessed about.
 */
const fs = require('fs');
const path = require('path');

const ROOT = '/__pretend', PICS = path.join(__dirname, 'pics'), REAL = path.join(__dirname, 'real'), GAPS = path.join(__dirname, 'unanswered.log');
const TYPE = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4' }, told = new Set();

/** Edits to the sample world count at once, without starting the computer's side again. */
function fresh() {
  for (const f of ['./world.js', './app.js']) delete require.cache[require.resolve(f)];
  return { world: require('./world.js'), app: require('./app.js') };
}
let parts = fresh(), at = 0;
function current() {
  const now = Math.max(...['world.js', 'app.js'].map((f) => fs.statSync(path.join(__dirname, f)).mtimeMs));
  if (now > at) { if (at) parts = fresh(); at = now; }
  return parts;
}

function answer(who, method, url, body) {
  const { world, app } = current(), p = url.pathname.replace(/^\/api(\/remote)?/, '');
  const own = app.answer(who, method, p, url, body);
  if (own !== undefined) return own;
  const kept = path.join(REAL, `${p.replace(/^\//, '').replace(/\//g, '_')}.json`);
  if (method === 'GET' && fs.existsSync(kept)) return JSON.parse(fs.readFileSync(kept, 'utf8'));
  return world.answer(who ?? 'client', method, url, body);
}

function file(req, res, name) {
  const full = path.join(PICS, path.basename(name)), type = TYPE[path.extname(full).toLowerCase()];
  let size; try { size = fs.statSync(full).size; } catch { res.writeHead(404); return res.end(); }
  // Phones ask for a film in pieces.
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
  if (!m) { res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'max-age=3600' }); return fs.createReadStream(full).pipe(res); }
  const from = Number(m[1]), to = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' });
  return fs.createReadStream(full, { start: from, end: to }).pipe(res);
}

function handle(req, res) {
  const url = new URL(req.url.slice(ROOT.length), 'http://preview');
  const here = `${req.headers['x-forwarded-proto'] ?? 'http'}://${req.headers['x-forwarded-host'] ?? req.headers.host}${ROOT}`;
  if (url.pathname.startsWith('/uploads/')) return file(req, res, url.pathname);
  if (url.pathname === '/web/app-flags.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(fs.readFileSync(path.join(REAL, 'app-flags.json'))); }
  if (url.pathname.startsWith('/web')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(`<!doctype html><meta name="viewport" content="width=device-width"><title>Preview</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;padding:28px;font:20px/1.5 system-ui;color:#eef3fb;background:#0b111d"><h1 style="font-size:28px">The website opens here</h1><p>The preview stops at this door, so nothing real can change.</p><p style="color:#9fb0c9;word-break:break-all">${url.pathname.slice(4).replace(/[<&"]/g, '')}</p></body>`);
  }
  let body = '', bytes = 0;
  req.on('data', (d) => { bytes += d.length; if (bytes < 2e6) body += d; }).on('end', () => {
    const who = current().app.whoOf(req.headers.authorization);
    let out;
    try { out = answer(who, req.method, url, body); } catch (e) { console.log(`[preview] ${req.method} ${url.pathname}: ${e.message}`); }
    if (out === undefined) {
      const gap = `${req.method} ${url.pathname}`;
      if (!told.has(gap)) { told.add(gap); console.log(`[preview] no answer yet for ${gap}`); fs.appendFileSync(GAPS, `${who ?? 'nobody'} ${gap}${url.search}\n`); }
      out = { action: 1, message: 'OK', data: [] };
    }
    // Pictures are found at the address this phone came in by.
    const text = JSON.stringify(out).replace(/"\/uploads\//g, `"${here}/uploads/`);
    setTimeout(() => { res.writeHead(out === null ? 503 : 200, { 'Content-Type': 'application/json' }); res.end(text); }, Number(process.env.PREVIEW_WAIT ?? 120));
  });
  return undefined;
}

module.exports = (metro) => (req, res, next) => (req.url.startsWith(`${ROOT}/`) ? handle(req, res) : metro(req, res, next));
