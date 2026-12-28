// שרת הכיתה של Code City 3D: מגיש את המשחק, ומעביר מצב בין הטלפונים למסך המורה.
// הכול בזיכרון בלבד. שום דבר לא נכתב לדיסק, והחדר נמחק כשהשיעור נגמר.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto'), {WebSocketServer} = require('ws');
const PORT = +process.env.PORT || 8080, WEB = path.join(__dirname, 'web'), MAX_ROOMS = 60, MAX_STUDENTS = 45, IDLE = +process.env.ROOM_IDLE_MS || 3 * 3600e3;
const TYPES = {html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', css: 'text/css', webp: 'image/webp', glb: 'model/gltf-binary', woff2: 'font/woff2'};

/* ---------- קבצים: נטענים ונדחסים פעם אחת, כדי ש-30 טלפונים יקבלו אותם מהזיכרון ---------- */
const files = new Map();
(function walk(d, u) { for (const f of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, f.name), k = u + '/' + f.name; if (f.isDirectory()) { walk(p, k); continue; } const body = fs.readFileSync(p), ext = f.name.split('.').pop(); if (!TYPES[ext]) continue; const gz = /^(html|js|json|css|glb)$/.test(ext) ? zlib.gzipSync(body, {level: 6}) : null; files.set(k, {type: TYPES[ext], body, gz: gz && gz.length < body.length * .95 ? gz : null, tag: '"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 16) + '"'}); } })(WEB, '');
files.set('/', files.get('/index.html'));
// כתובות הרשת המקומית, רשת ביתית קודם, בלי מתאמים וירטואליים
function lan() { const out = []; for (const [n, l] of Object.entries(os.networkInterfaces())) for (const a of l) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) out.push([/virtual|vethernet|vmware|vbox|docker|wsl|hyper|^br-|^veth/i.test(n) ? 9 : a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : 2, a.address]); return out.sort((a, b) => a[0] - b[0]).map(a => a[1]); }
const local = h => /^(localhost|127\.|\[::1\])/.test(h || '');
const server = http.createServer((q, r) => {
  if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); return r.end(); }
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400); return r.end(); }
  if (p === '/api/class') { r.writeHead(200, {'content-type': TYPES.json, 'cache-control': 'no-store'}); return r.end('{"ok":true}'); }
  const f = files.get(p); if (!f) { r.writeHead(404, {'content-type': 'text/plain'}); return r.end('404'); }
  const h = {'content-type': f.type, etag: f.tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', vary: 'accept-encoding'}; if (q.headers['if-none-match'] === f.tag) { r.writeHead(304, h); return r.end(); }
  const z = f.gz && /gzip/.test(q.headers['accept-encoding'] || ''); if (z) h['content-encoding'] = 'gzip'; const b = z ? f.gz : f.body; h['content-length'] = b.length; r.writeHead(200, h); r.end(q.method === 'HEAD' ? undefined : b);
});

/* ---------- חדרים ---------- */
const rooms = new Map(), id = n => crypto.randomBytes(n).toString('hex'), same = (a, b) => typeof a === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const CARS = ['sport', 'family', 'suv', 'ev', 'pickup', 'patrol'];
const name = v => String(v ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18), int = (v, a, b, d = a) => Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : d;
const send = (w, m) => { if (w && w.readyState === 1 && w.bufferedAmount < 1e6) w.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const pub = s => ({id: s.id, name: s.name, car: s.car, col: s.col, on: !!s.ws, pose: s.pose}), full = s => ({...pub(s), st: s.st, secs: secs(s)}), secs = s => Math.round((s.time + (s.ws ? Date.now() - s.since : 0)) / 1000);
const all = (R, m) => { const j = JSON.stringify(m); send(R.ws, j); for (const s of R.S.values()) send(s.ws, j); };
function code() { for (let i = 0; i < 200; i++) { const c = String(crypto.randomInt(1000, 10000)); if (!rooms.has(c)) return c; } return null; }
function drop(R, why) { for (const s of R.S.values()) { send(s.ws, {t: 'end', why}); s.ws?.close(1000); } rooms.delete(R.code); }
// מצב הלמידה של תלמיד: רק שדות מוכרים, בגודל מוגבל
function status(o, m) { const st = {...o}; for (const [k, a, b] of [['lv', 0, 11], ['vr', 0, 9], ['line', -1, 400], ['lines', 0, 400]]) if (k in m) st[k] = int(m[k], a, b); if ('up' in m) st.up = !!m.up; for (const k of ['phase', 'mode']) if (typeof m[k] === 'string') st[k] = m[k].slice(0, 12); if (typeof m.src === 'string') st.src = m.src.slice(0, 6000);
  if (m.stars && typeof m.stars === 'object') { st.stars = {}; for (let i = 0; i < 12; i++) if (Array.isArray(m.stars[i])) st.stars[i] = [0, 1, 2].map(k => m.stars[i][k] ? 1 : 0); } if (m.att && typeof m.att === 'object') { st.att = {}; for (let i = 0; i < 12; i++) if (m.att[i]) st.att[i] = int(m.att[i], 0, 999); }
  if (m.errs && typeof m.errs === 'object') { st.errs = {}; for (const [k, v] of Object.entries(m.errs).slice(0, 20)) if (/^\d{1,2}:[a-z]{2,10}$/.test(k)) st.errs[k] = int(v, 0, 999); } return st; }

const wss = new WebSocketServer({server, path: '/ws', maxPayload: 16384, perMessageDeflate: false});
wss.on('connection', (ws, q) => {
  let R = null, me = null, boss = false, bad = 0, budget = 60; ws.live = true; ws.on('pong', () => { ws.live = true; }); ws.on('error', () => {});
  // הגבלת קצב: 60 הודעות בפרץ, ועוד 30 בכל שנייה
  let last = Date.now(); const ok = () => { const n = Date.now(); budget = Math.min(60, budget + (n - last) * .03); last = n; if (budget < 1) return false; budget--; return true; };
  const greet = setTimeout(() => { if (!R) ws.close(1008); }, 15000);
  ws.on('message', raw => {
    if (!ok()) { if (++bad > 200) ws.close(1008); return; } let m; try { m = JSON.parse(raw); } catch { return ws.close(1003); } if (!m || typeof m !== 'object') return;
    if (!R) {
      if (m.t === 'open') {
        let r = rooms.get(String(m.code || '')); if (r) { if (!same(m.token, r.token)) return send(ws, {t: 'no', why: 'token'}); if (r.ws && r.ws !== ws) { send(r.ws, {t: 'moved'}); r.ws.close(1000); } }
        else { if (m.resume) return send(ws, {t: 'no', why: 'gone'}); if (rooms.size >= MAX_ROOMS) return send(ws, {t: 'no', why: 'full'}); const c = code(); if (!c) return send(ws, {t: 'no', why: 'full'}); r = {code: c, token: id(16), S: new Map(), held: false, mode: m.mode === 'micro' ? 'micro' : 'full', n: 0, at: Date.now(), touched: Date.now(), dirty: new Set()}; rooms.set(c, r); }
        R = r; boss = true; r.ws = ws; clearTimeout(greet); const pubU = process.env.PUBLIC_URL, h = q.headers.host, tls = /^https/.test(q.headers['x-forwarded-proto'] || '') ? 'https' : 'http';
        const urls = pubU ? [pubU.replace(/\/$/, '')] : local(h) ? lan().map(a => `http://${a}:${PORT}`) : [`${tls}://${h}`]; return send(ws, {t: 'opened', code: r.code, token: r.token, mode: r.mode, held: r.held, at: r.at, urls, list: [...r.S.values()].map(full)});
      }
      if (m.t === 'join') {
        const r = rooms.get(String(m.code || '')); if (!r) return send(ws, {t: 'no', why: 'gone'}); let s = [...r.S.values()].find(x => same(m.token, x.token)); const nm = name(m.name);
        if (!s) { if (nm.length < 2) return send(ws, {t: 'no', why: 'name'}); if (r.S.size >= MAX_STUDENTS) return send(ws, {t: 'no', why: 'full'}); s = {id: ++r.n, token: id(12), pose: null, st: {}, time: 0}; r.S.set(s.id, s); } else if (s.ws && s.ws !== ws) { s.ws.close(1000); s.time += Date.now() - s.since; }
        if (nm.length >= 2) { let k = nm, i = 2; while ([...r.S.values()].some(x => x !== s && x.name === k)) k = nm.slice(0, 15) + ' ' + i++; s.name = k; } if (CARS.includes(m.car)) s.car = m.car; s.car ??= 'family'; s.col = int(m.col ?? s.col, 0, 6);
        s.ws = ws; s.since = Date.now(); R = r; me = s; r.touched = Date.now(); clearTimeout(greet); send(ws, {t: 'in', id: s.id, token: s.token, name: s.name, held: r.held, mode: r.mode, list: [...r.S.values()].map(pub)}); const j = {t: 'r', s: pub(s)}; for (const x of r.S.values()) if (x !== s) send(x.ws, j); send(r.ws, {t: 'r', s: full(s)}); return;
      }
      return;
    }
    R.touched = Date.now();
    if (boss) {
      if (R.ws !== ws) return;
      if (m.t === 'hold') { R.held = !!m.v; all(R, {t: 'hold', v: R.held}); }
      else if (m.t === 'kick') { const s = R.S.get(+m.id); if (s) { send(s.ws, {t: 'end', why: 'kick'}); s.ws?.close(1000); R.S.delete(s.id); all(R, {t: 'gone', id: s.id}); } }
      else if (m.t === 'close') { send(ws, {t: 'closed', list: [...R.S.values()].map(full), at: R.at}); drop(R, 'done'); R = null; }
      return;
    }
    if (me.ws !== ws) return;
    if (m.t === 'p' && Array.isArray(m.d) && m.d.length === 4 && m.d.every(Number.isFinite)) { const [x, y, a, v] = m.d; if (Math.abs(x) < 600 && Math.abs(y) < 600) { me.pose = [Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(a * 10) / 10, Math.round(v * 10) / 10]; R.dirty.add(me); } }
    else if (m.t === 'c') { if (CARS.includes(m.car)) me.car = m.car; me.col = int(m.col ?? me.col, 0, 6); all(R, {t: 'r', s: pub(me)}); }
    else if (m.t === 's') { me.st = status(me.st, m); send(R.ws, {t: 's', id: me.id, st: status({}, m)}); }
  });
  ws.on('close', () => { clearTimeout(greet); if (!R) return; if (boss) { if (R.ws === ws) R.ws = null; } else if (me.ws === ws) { me.time += Date.now() - me.since; me.ws = null; if (R.S.has(me.id)) all(R, {t: 'r', s: pub(me)}); } });
});
// עשר פעמים בשנייה: הודעה אחת עם כל מי שזז, לכולם
setInterval(() => { for (const R of rooms.values()) { if (!R.dirty.size) continue; const j = JSON.stringify({t: 'p', d: [...R.dirty].filter(s => R.S.has(s.id)).map(s => [s.id, ...s.pose])}); R.dirty.clear(); send(R.ws, j); for (const s of R.S.values()) send(s.ws, j); } }, 100);
setInterval(() => { for (const w of wss.clients) { if (!w.live) { w.terminate(); continue; } w.live = false; w.ping(); } for (const R of rooms.values()) if (Date.now() - R.touched > IDLE) drop(R, 'idle'); }, 15000);
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `הפורט ${PORT} תפוס. אולי השרת כבר פועל בחלון אחר.` : e.message); process.exit(1); });
server.listen(PORT, () => { const a = lan(); console.log(`\n  Code City 3D - Classroom server\n\n  Teacher:  http://localhost:${PORT}\n  Students: ${a.length ? a.map(x => `http://${x}:${PORT}`).join('   ') : '(no network found)'}\n\n  Keep this window open during the lesson. Ctrl+C stops the server.\n`); });
