// תוצאות התלמידים לאורך זמן: מסד נתונים (DATABASE_URL) או קובץ מקומי. הכול נטען לזיכרון ונשמר ברקע.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DAYS = +process.env.KEEP_DAYS || 180, MAX = 1500, DIR = process.env.DATA_DIR || path.join(__dirname, 'data'), FILE = path.join(DIR, 'results.json');
const recs = new Map(), dirty = new Set(), dead = new Set(); let pool = null, ready = false, error = '';
const key = pid => crypto.createHash('sha256').update(pid).digest('hex').slice(0, 32), kind = process.env.DATABASE_URL ? 'db' : 'file';
// מה שנרשם לפני שהטעינה הסתיימה מצטרף למה שכבר היה שמור
const take = (id, d) => { if (dead.has(id) || !d || !d.s) return; const m = recs.get(id); if (m) { m.s = {...d.s, ...m.s}; m.first = Math.min(m.first, d.first); dirty.add(id); } else recs.set(id, {...d, id}); };
async function load() {
  try {
    if (kind === 'db') { pool ||= (() => { const {Pool} = require('pg'), p = new Pool({connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 8000}); p.on('error', () => {}); return p; })(); await pool.query('create table if not exists code_city_students (id text primary key, data jsonb not null, updated timestamptz not null default now())'); for (const r of (await pool.query('select id, data from code_city_students')).rows) take(r.id, r.data); }
    else if (fs.existsSync(FILE)) for (const d of JSON.parse(fs.readFileSync(FILE, 'utf8'))) take(d.id, d);
    ready = true; error = ''; const old = Date.now() - DAYS * 864e5; for (const r of [...recs.values()]) if (r.last < old) remove(r.id);
  } catch (e) { error = 'load'; console.error('Results storage is not available, retrying:', e.message); setTimeout(load, 5000).unref(); }
}
let busy = null; function flush() { return busy ||= (async () => {
  if (!ready || !dirty.size && !dead.size) return; const up = [...dirty], del = [...dead]; dirty.clear(); dead.clear();
  try {
    if (kind === 'db') { for (const id of up) { const r = recs.get(id); if (r) await pool.query('insert into code_city_students (id, data, updated) values ($1, $2, now()) on conflict (id) do update set data = excluded.data, updated = now()', [id, JSON.stringify(r)]); } if (del.length) await pool.query('delete from code_city_students where id = any($1)', [del]); }
    else { fs.mkdirSync(DIR, {recursive: true}); fs.writeFileSync(FILE + '.tmp', JSON.stringify([...recs.values()])); fs.renameSync(FILE + '.tmp', FILE); }
    error = '';
  } catch (e) { up.forEach(id => recs.has(id) && dirty.add(id)); del.forEach(id => recs.has(id) || dead.add(id)); error = 'save'; console.error('Saving results failed, retrying:', e.message); }
})().finally(() => { busy = null; }); }
setInterval(flush, 2500).unref();
// מפגש אחד של תלמיד: שיעור מסוים, או תרגול עצמי
function open(pid, name, where) {
  if (!/^[0-9a-f]{32}$/.test(pid || '')) return null; const id = key(pid + '|' + name); let r = recs.get(id), at = 0; if (!r) { if (recs.size >= MAX) return null; dead.delete(id); r = {id, name, first: Date.now(), last: Date.now(), s: {}}; recs.set(id, r); } r.name = name; dirty.add(id);
  return st => { const live = recs.get(id); if (!live) return; const now = Date.now(); let s = live.s[where]; if (!s) { const K = Object.keys(live.s); if (K.length >= 40) delete live.s[K.sort((a, b) => live.s[a].at - live.s[b].at)[0]]; s = live.s[where] = {at: now, secs: 0, stars: {}, att: {}, errs: {}, codes: {}}; }
    // זמן פעיל: הפסקה ארוכה נספרת כדקה לכל היותר
    if (at) s.secs += Math.min(60, (now - at) / 1000); at = now; live.last = now; for (const k of ['stars', 'att', 'errs']) if (st[k]) s[k] = st[k]; if (st.lv != null) s.lv = st.lv; if (st.src && st.att?.[st.lv]) s.codes[st.lv] = st.src.slice(0, 1500); dirty.add(id); };
}
function remove(id) { if (!recs.delete(id)) return false; dirty.delete(id); dead.add(id); return true; }
module.exports = {load, flush, open, remove, list: () => [...recs.values()], status: () => ({kind, ready, error, days: DAYS, temp: kind === 'file' && !!process.env.RENDER})};
