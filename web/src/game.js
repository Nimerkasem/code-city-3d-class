/* המשחק: מצב, שעון הרצה, עורך, מסלול הלמידה וממשק. מחבר בין הלוגיקה לתצוגה */
{
const $ = id => document.getElementById(id), {num} = Logic, {LEVELS, CH, SKILLS, MICRO} = Course, esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let KEY = 'code-city-3d', held = false; const Cls = typeof Class === 'undefined' ? null : Class, CARS = [['sport', 'ספורט'], ['family', 'משפחתי'], ['suv', 'ג׳יפ'], ['ev', 'חשמלי'], ['pickup', 'טנדר'], ['patrol', 'רכב סיור']], COLORS = [['#9c040b', 'אדום'], ['#0f4fa8', 'כחול'], ['#e9ecee', 'לבן'], ['#15181b', 'שחור'], ['#d98b06', 'כתום'], ['#0d6b4d', 'ירוק'], ['#7d868e', 'כסף']], TODS = [['morning', 'בוקר'], ['noon', 'צהריים'], ['after', 'אחר הצהריים'], ['sunset', 'שקיעה'], ['night', 'לילה']];
const PIN = '2468', touch = matchMedia('(pointer:coarse)').matches;
let S = {lv: 0, codes: {}, stars: {}, att: {}, errs: {}, bugs: [0, 0, 0, 0], mode: 'full', car: 'sport', col: 0, tod: 'after', hints: true, all: false};
let lv = 0, vr = 0, up = false, lvl = Course.make(0), undo = [], caret = 0, phase = 'code', demo = null, hintLv = 0, pred = null, predicted = {}, tries = [], cmpOn = false, kbd = false, teacher = false, sus = false;
let run, nowLine = -1, errLines = new Set(), trail = [], camMode = 'chase', gridOn = false, muted = false, ready = false, ghosts = null, opened = [];
const L = () => lvl, K = () => lv + (vr ? 'v' + vr : '') + (up ? 'u' : ''), stars = i => S.stars[i] || [0, 0, 0], track_ = () => S.mode === 'micro' ? MICRO : LEVELS.map((_, i) => i);
const save = () => { S.lv = lv; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function say(t, kind = '') { $('say').textContent = t; $('msg').className = kind; }
const cyc = i => { [...$('cycle').children].forEach((e, k) => { e.classList.toggle('on', k === i); if (k === i) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); }); };   // חשוב תכנן כתוב חזה הרץ בדוק תקן

/* ---------- שעון ההרצה ----------
   Logic.plan קובע את התוצאה המדויקת, Logic.motion מפרק אותה למהלכים חלקים. run.t הוא הזמן בתוך המהלך הנוכחי */
const idle = () => ({...L().start, v: 0, acc: 0, steer: 0, odo: 0, spin: false, slip: 0, blink: 0, g: 0, s: 0});
const fresh = () => ({mode: 'idle', plan: null, i: 0, M: null, k: 0, t: 0, hit: 0, odo: 0, slip: 0, pose: idle()});
let foldT, autoT = -1e4; function compact(v) { clearTimeout(foldT); document.body.classList.toggle('compact', v); $('fold').setAttribute('aria-expanded', !v); const t = v ? 'פתיחת הלוח' : 'כיווץ הלוח'; $('fold').title = t; $('fold').setAttribute('aria-label', t); place(); if (!v && run && (errLines.size || nowLine >= 0)) showLine([...errLines][0] ?? nowLine); }
function resetSim() { run = fresh(); trail = [{x: run.pose.x, y: run.pose.y}]; nowLine = -1; errLines.clear(); $('banner').className = ''; $('won').hidden = true; $('iter').hidden = true; if (ready) { View.trail(trail); View.hits(L(), 0); } traceReset(); refresh(); }
function prepare() {
  resetSim(); const c = Logic.compile($("code").value, demo != null ? {} : L());
  if (c.errs.length) { c.errs.forEach(e => errLines.add(e.line)); compact(false); show('code'); rows(); showLine(c.errs[0].line); say(`שורה ${c.errs[0].line + 1}: ${c.errs[0].why}`, 'bad'); cyc(6); return false; }
  if (!c.cmds.length) { say('עדיין אין פקודות להרצה. הוסיפו פקודה בעזרת הכפתורים.', 'bad'); return false; }
  const p = run.plan = Logic.plan(c.cmds, L(), City.obstacles); run.c = c; run.G = [0]; p.segs.forEach((s, i) => run.G.push(run.G[i] + s.len)); return true;
}
// בנקודות שבהן פונים בדיוק על סימון עוצרים ומסתובבים במקום רק אם זו נקודת איסוף
const plot = (o, pl = run.plan) => Logic.motion(pl, {obstacles: City.obstacles, exact: (L().pts || []).filter(p => p.t === 'pick'), ...o});
function use(M, t = 0) { run.M = M; run.k = 0; run.t = t; run.told = -1; }
// הרצה רציפה: ממשיכים מהמהלך הקיים, או מתכננים מהפקודה הבאה עד הסוף
function goAll() { const p = run.pose, m = run.M?.[run.k]; if (!m) return use(plot({from: run.i})); if (m.kind === 'line' && run.partial) { run.partial = false; return use(plot({from: m.i, s0: p.s, v0: p.v})); } if (run.partial) { run.partial = false; const at = m.kind === 'arc' ? {from: m.i + 1, s0: m.r, v0: m.v1} : {from: m.i + 1}; use([m, ...(m.i + 1 < run.plan.segs.length ? plot(at) : [])], run.t); } }
// צעד יחיד: תמיד עוצר בדיוק בסוף פקודה
function goOne() { const p = run.pose, m = run.M?.[run.k]; run.partial = true; if (!m) return use(plot({from: run.i, to: run.i, smooth: false})); if (m.kind === 'line') return use(plot({from: m.i, to: m.i, s0: p.s, v0: p.v, smooth: false})); if (m.kind === 'spin') return use([m], run.t); use([m, ...plot({from: m.i + 1, to: m.i + 1, s0: m.r, v0: m.v1, smooth: false})], run.t); }
function announce(m) { run.told = run.k; run.i = m.i; const s = run.plan.segs[m.i]; nowLine = s.cmd.line; rows(); showLine(nowLine); say(`שורה ${s.cmd.line + 1}: ${s.cmd.text}`); counter(); traceTo(m.i, true); const p = m.at(0); if (trail.length < 1400) trail.push({x: p.x, y: p.y}, {x: p.x, y: p.y}); hud(); }
function counter() { const it = run.plan?.segs[Math.min(run.i, run.plan.segs.length - 1)]?.cmd.it, e = $('iter'), lap = L().laps ? Math.min(L().laps, Math.floor(run.hit / 4) + 1) : 0; e.hidden = !it && !lap; if (e.hidden) return; e.innerHTML = (it ? `<b>חזרה ${it.k} מתוך ${it.of}</b>` : '') + (lap ? `<span>הקפה ${lap} מתוך ${L().laps}</span>` : ''); }
function advance(dt) {
  if (run.mode !== 'run' || held) return; let left = dt * +$('speed').value;
  while (left > 0 && run.mode === 'run') { const m = run.M[run.k]; if (run.told !== run.k) announce(m); run.t += left; left = run.t - m.dur; apply(m, Math.min(run.t, m.dur)); if (left >= 0) complete(m); }
}
function apply(m, t) {
  const r = m.at(t), p = run.pose; Object.assign(p, {x: r.x, y: r.y, a: r.a, v: r.v, acc: r.acc, steer: r.steer, spin: !!r.spin, g: r.g, s: r.s, odo: run.odo + r.odo, slip: run.slip + (r.spin ? t * 4 : 0)}); p.blink = blinker(run.plan, m, p);
  if (m.kind === 'line') trail[trail.length - 1] = {x: p.x, y: p.y}; else if (m.kind === 'arc') { const b = trail[trail.length - 2]; if (trail.length < 1400 && Math.hypot(p.x - b.x, p.y - b.y) > .3) trail.push({x: p.x, y: p.y}); else trail[trail.length - 1] = {x: p.x, y: p.y}; }
  if (m.kind !== 'spin') View.trail(trail);
  const H = run.plan.hits; if (run.hit < H.length && r.g >= H[run.hit].g - 1e-6) { while (run.hit < H.length && r.g >= H[run.hit].g - 1e-6) run.hit++; View.hits(L(), run.hit, H); Sound.play('flag'); counter(); goals(); }
}
// איתות: בזמן הפנייה, וכשהיא מתקרבת
function blinker(pl, m, p) { const S_ = pl.segs, s = S_[m.i]; if (s.cmd.type === 'turn') return Math.sign(s.cmd.d); const n = S_[m.i + 1]; return n && n.cmd.type === 'turn' && s.len - p.s < 13 ? Math.sign(n.cmd.d) : 0; }
function complete(m) {
  apply(m, m.dur); run.odo = run.pose.odo; run.slip = run.pose.slip; run.k++; run.t = 0; const s = run.plan.segs[m.i], next = run.M[run.k];
  if (m.end) { run.i = m.i + 1; traceTo(m.i, false); } if (next) return refresh();
  Object.assign(run.pose, s.to, {v: 0, acc: 0, steer: 0, spin: false, s: 0}); run.M = null; run.partial = false; if (m.kind === 'line') { trail[trail.length - 1] = {x: s.to.x, y: s.to.y}; View.trail(trail); }
  if (run.i >= run.plan.segs.length) return finish();
  run.mode = 'paused'; say(`בוצעה שורה ${s.cmd.line + 1}: ${s.cmd.text}\nהבאה בתור: ${run.plan.segs[run.i].cmd.text}`); refresh();
}
const star = k => { const s = [...stars(lv)]; const n = !s[k]; s[k] = 1; S.stars[lv] = s; save(); if (n) Sound.play('flag'); return n; };
function finish() {
  run.mode = 'end'; run.pose.blink = 0; const open = () => { clearTimeout(foldT); foldT = setTimeout(() => { if (document.body.classList.contains('compact')) autoT = performance.now(); compact(false); }, 900); };
  if (demo != null) { say('זה פתרון אחד אפשרי. לחצו על איפוס כדי לחזור לקוד שלכם.', 'good'); refresh(); return open(); }
  let j = Logic.judge(run.plan, L(), run.c, City.obstacles); S.att[lv] = (S.att[lv] || 0) + 1; tries.push({pts: trail.map(p => ({...p})), n: run.c.lines, m: run.plan.total, ok: j.ok, k: K(), head: j.ok ? 'הגיע ליעד' : j.head}); if (tries.length > 6) tries.shift(); save();
  if (L().fixed) { const good = pred === L().ans; j = good ? {ok: true, text: L().win} : {ok: false, soft: true, head: `הרכב עצר בנקודה ${L().opts[L().ans][0]}`, text: `בחרתם ב-${L().opts[pred]?.[0] ?? '?'}. עברו על טבלת המעקב שורה אחר שורה, ומצאו איפה הדרך השתנתה.`, k: 'pick'}; }
  if (!j.ok) { const k = `${lv}:${j.cmd ? 'crash' : j.k || 'other'}`; S.errs[k] = (S.errs[k] || 0) + 1; save(); }
  let note = ''; if (pred != null && !L().fixed) { const was = j.ok ? 0 : ['short', 'few', 'nofwd'].includes(j.k) ? 1 : 2; note = pred === was ? '\nוחזיתם את זה נכון!' : `\nחזיתם: ${PRED[pred]}. מה היה שונה?`; pred = null; }
  cyc(5);
  if (j.ok) { star(up ? 2 : 0); if (!up && L().up.test?.(run.c)) star(2); if (L().debug) { S.bugs[vr] = 1; if (S.bugs.every(Boolean)) star(2); } save(); head(); say(j.text + note, 'good'); Sound.play('win'); View.win?.(); $('wonTxt').textContent = j.text; $('wonStat').textContent = `${run.c.lines} שורות · ${num(run.plan.total)} מטרים · ניסיון ${S.att[lv]}`; $('next').textContent = stars(lv)[1] ? 'ממשיכים' : 'שאלה קצרה'; $('won').hidden = false; }
  else { cyc(6); say(j.text + note, j.soft ? '' : 'bad'); if (j.cmd) { View.crash(); Sound.play('crash'); errLines.add(j.cmd.line); } else Sound.play(j.soft ? 'flag' : 'fail'); open();
    $('banner').querySelector('b').textContent = j.head; $('banner').querySelector('span').textContent = j.soft ? '' : 'זה חלק מהלמידה. נסו שוב'; $('banner').className = j.soft ? 'on soft' : 'on'; if (L().debug && !sus) show('suspect'); else if (L().fixed) show('pickAgain'); }
  if (tries.length > 1) $('cmpB').hidden = false; refresh();
}
const PRED = ['יעצור בדיוק ביעד', 'יעצור לפני היעד', 'יגיע למקום אחר'];
function launch(one) { cyc(4); if (one) { goOne(); run.mode = 'run'; } else { goAll(); run.mode = 'run'; mission(false); compact(true); } if (cmpOn) cmp(false); refresh(); }
function begin(one) {
  Sound.start(); if (run.mode === 'run') { if (!one) { run.mode = 'paused'; say('בהשהיה. לחצו "המשך", או התקדמו צעד אחר צעד.'); refresh(); } return; }
  if (run.mode === 'paused') return launch(one);
  if (L().fixed && pred == null && demo == null) return show('pick');
  if (!prepare()) return;
  if (demo == null && !L().fixed && !L().debug && !predicted[K()]) { predicted[K()] = 1; ask1 = one; return show('predict'); }
  if (phase !== 'code') show('code'); launch(one);
}
let ask1 = false;
$('run').onclick = () => begin(false); $('step').onclick = () => begin(true);
$('reset').onclick = () => { endDemo(); stopGhosts(); resetSim(); if (['ask', 'done', 'mark', 'predict'].includes(phase)) show('code'); mission(true); compact(false); cyc(2); say('הרכב חזר להתחלה. הקוד שלכם נשמר.'); };

/* ---------- רכבי הדגמה ---------- */
function startGhosts(codes, done) {
  resetSim(); View.hero(false); if (camMode !== 'top') View.setMode('top'); compact(false);
  ghosts = {done, t: 0, list: codes.map((c, i) => { const cmds = Logic.compile(c).cmds, pl = Logic.plan(cmds, L(), City.obstacles); return {pl, M: Logic.motion(pl, {obstacles: City.obstacles}), k: 0, t: -i * 1.7, i, line: -1, pose: idle(), odo: 0}; })};
  const B = L().bb; if (B) for (const g of ghosts.list) for (const q of g.pl.segs.map(q => q.to)) { B[0] = Math.min(B[0], q.x); B[1] = Math.max(B[1], q.x); B[2] = Math.min(B[2], q.y); B[3] = Math.max(B[3], q.y); }
}
function moveGhosts(dt) { if (!ghosts || held) return; dt *= Math.max(1, +$('speed').value) * 1.25; let live = false;
  for (const g of ghosts.list) { if (g.k >= g.M.length) continue; live = true; g.t += dt; while (g.k < g.M.length && g.t >= g.M[g.k].dur) { g.t -= g.M[g.k].dur; g.odo += g.M[g.k].at(g.M[g.k].dur).odo; g.k++; } const e = g.k >= g.M.length, m = g.M[e ? g.k - 1 : g.k], r = m.at(e ? m.dur : Math.max(0, g.t)); Object.assign(g.pose, r, {odo: (e ? 0 : r.odo) + g.odo}); View.ghost(g.i, g.t < 0 && !g.k ? null : g.pose); const ln = g.pl.segs[m.i].cmd.line; if (ln !== g.line || e) { g.line = e ? -1 : ln; document.querySelectorAll(`#lesson [data-g="${g.i}"] li`).forEach((l, k) => l.classList.toggle('now', !e && k === ln)); } }
  if (!live) { const d = ghosts.done; ghosts = null; d?.(); } }
function stopGhosts() { ghosts = null; View.ghost(0, null); View.ghost(1, null); View.hero(true); View.setMode(camMode); }

/* ---------- לוח הלמידה: סיפור, הדגמה, חיזוי, שאלות ---------- */
const btn = (act, t, c = '') => `<button data-act="${act}" class="${c}">${t}</button>`, codeList = (src, g = '', o = {}) => { const ls = src.split('\n'); let inL = false; return `<ol class="cl"${g !== '' ? ` data-g="${g}"` : ''}>${ls.map((t, i) => { const h = /\{\s*$/.test(t), e = /^\s*\}/.test(t); if (h) inL = true; const c = inL ? (h || e ? 'lh' : 'lb') : ''; if (e) inL = false; return `<li class="${c} ${o.cls?.(i) || ''}"${o.tap ? ` role="button" tabindex="0" data-line="${i}"` : ''}>${esc(t.trim()) || ' '}</li>`; }).join('')}</ol>`; };
const NEW = {R: '<b>פנה ימינה</b> הרכב מסתובב רבע סיבוב במקום. הוא לא מתקדם.', L: '<b>פנה שמאלה</b> רבע סיבוב לצד השני, גם הוא במקום.', loop: `<div class="syn"><span class="lh">חזור 4 פעמים {</span><em>כמה חזרות</em><span class="lb">פקודות</span><em>גוף הלולאה</em><span class="lh">}</span><em>סוף הלולאה</em></div>`};
const opts = (o, picked = -1, ok = -1) => `<div class="opts">${o.map((t, i) => `<button data-pick="${i}" class="${i === picked ? (ok === i ? 'yes' : ok === -2 ? 'no' : 'sel') : ''}">${t}</button>`).join('')}</div>`;
const starRow = s => `<div class="st3">${['ביצוע', 'הבנה', 'שיפור'].map((t, i) => `<span class="${s[i] ? 'on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.300 6.900.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.8z"/></svg>${t}</span>`).join('')}</div>`;
let qi = 0, sel = new Set(), wrong = -1;
function show(p, data) {
  phase = p; const el = $('lesson'); let h = ''; const l = L();
  if (p === 'brief') { cyc(0); h = `<p class="ch" style="--c:${CH[l.ch][1]}">פרק ${l.ch + 1}: ${CH[l.ch][0]}</p><p class="story">${l.story}</p><p class="goal"><b>מה לומדים:</b> ${l.learn}.</p>${l.isNew ? `<div class="new"><small>פקודה חדשה</small>${NEW[l.isNew]}</div>` : ''}<div class="acts">${btn(l.duel ? 'duel' : l.fixed ? 'pick' : 'code', l.duel ? 'לצפות בהדגמה' : 'קדימה', 'go1')}${stars(lv)[0] && LEVELS[lv].up ? btn('up', 'לאתגר השיפור') : ''}</div>`; }
  else if (p === 'upbrief') { cyc(1); h = `<p class="ch" style="--c:#ffd21f">אתגר שיפור</p><p class="story">${l.up.text}</p><div class="acts">${btn('code', 'קדימה', 'go1')}${btn('noup', 'לא עכשיו')}</div>`; }
  else if (p === 'duel') { cyc(3); const d = l.duel, st = data || 0; h = `<div class="two"><div><small style="--c:#4cc0ff">${d.same ? 'בלי לולאה' : 'הרכב הכחול'}</small>${codeList(d.a, 0)}</div><div><small style="--c:#ff9a2e">${d.same ? 'עם לולאה' : 'הרכב הכתום'}</small>${codeList(d.b, 1)}</div></div>`;
    h += st === 0 ? `<p class="q">${d.same ? 'חיזוי: האם הקוד הקצר ייסע באותו מסלול?' : d.q}</p>${opts(d.o)}` : st === 1 ? '<p class="q">צופים בשני הרכבים…</p>' : `<p class="q">${pred === d.ok ? 'חזיתם נכון! ' : 'הפתעה! '}${d.why}</p><div class="acts">${btn('duelEnd', 'עכשיו תורכם', 'go1')}${btn('duelAgain', 'לצפות שוב')}</div>`; }
  else if (p === 'pick') { cyc(3); h = `${codeList(l.code)}<p class="q">איפה הרכב יעצור?</p>${opts(l.opts.map(o => o[0]))}`; }
  else if (p === 'pickAgain') { h = `<div class="acts">${btn('trace', 'לעקוב צעד אחר צעד')}${btn('vnext', 'לנסות עם קוד אחר', 'go1')}</div>`; }
  else if (p === 'predict') { cyc(3); h = `<p class="q">לפני שמריצים, חזו: הרכב…</p>${opts(PRED)}<div class="acts">${btn('nopred', 'להריץ בלי לחזות')}</div>`; }
  else if (p === 'suspect') { h = `<p class="q">באיזו שורה הרכב התחיל לסטות מהדרך?</p>${codeList($('code').value, '', {tap: 1, cls: i => i === wrong ? 'no' : ''})}<div class="acts">${btn('trace', 'לבדוק צעד אחר צעד')}</div>`; }
  else if (p === 'mark') { cyc(5); h = data === 'ok' ? `${codeList($('code').value, '', {cls: i => 'rep' + (Math.floor(i / sel.size) % 2)})}<p class="q">מצאתם תבנית! אותה קבוצה חוזרת שוב ושוב.</p><div class="acts">${btn('ask', 'ממשיכים', 'go1')}</div>` : `<p class="q">${data || 'סמנו באצבע את הקבוצה הקטנה ביותר שחוזרת על עצמה.'}</p>${codeList($('code').value, '', {tap: 1, cls: i => sel.has(i) ? 'sel' : ''})}<div class="acts">${btn('markOk', 'זו התבנית', 'go1')}</div>`; }
  else if (p === 'ask') { cyc(5); const q = l.ask[qi]; h = data === 'ok' ? `<p class="q">${q.q}</p>${opts(q.o, q.ok, q.ok)}<p class="why">${q.why}</p><div class="acts">${btn('askNext', 'ממשיכים', 'go1')}</div>` : `<p class="q">${q.q}</p>${opts(q.o, wrong, wrong < 0 ? -1 : -2)}${wrong >= 0 ? '<p class="why">עוד לא. חשבו על מה שקרה בנסיעה ונסו שוב.</p>' : ''}`; }
  else if (p === 'done') { cyc(0); const s = stars(lv), nb = LEVELS[lv].debug ? S.bugs.findIndex(b => !b) : -1, nx = nextLv(); h = `${starRow(s)}${!s[2] ? `<p class="goal"><b>אתגר שיפור:</b> ${LEVELS[lv].up.text}</p>` : ''}<div class="acts">${nx >= 0 ? btn('next', 'לשלב הבא', 'go1') : btn('sum', 'לסיכום הלמידה', 'go1')}${nb >= 0 ? btn('bug', 'לתקלה הבאה') : !s[2] ? btn('up', 'לאתגר') : ''}${btn('code', 'לשפר את הקוד')}</div>`; }
  el.innerHTML = h; el.hidden = p === 'code'; document.body.classList.toggle('les', p !== 'code'); document.body.classList.toggle('norun', ['brief', 'upbrief', 'duel', 'predict', 'ask', 'mark', 'done', 'pick', 'pickAgain'].includes(p)); if (p === 'code') { if (run.mode === 'idle') cyc($('code').value.replace(/#.*/g, '').trim() ? 2 : 1); rows(); } lockEd(); compact(false); el.scrollTop = 0; place();
}
const nextLv = () => { const t = track_(), i = t.indexOf(lv); return i < 0 ? (t.find(k => k > lv) ?? -1) : t[i + 1] ?? -1; };
function after() { $('won').hidden = true; if (stars(lv)[1] || !L().ask) return show('done'); qi = 0; wrong = -1; sel = new Set(); L().pattern && period() ? show('mark') : show('ask'); }
// התבנית הקצרה ביותר שהקוד כולו הוא חזרה עליה
function period() { const t = $('code').value.split('\n').map(x => x.trim()); if (t.some(x => !x || x[0] === '#')) return 0; for (let n = 1; n <= t.length / 2; n++) if (t.length % n === 0 && t.every((x, i) => x === t[i % n])) return n; return 0; }
const ACT = {
  duel: () => show('duel'), duelAgain: () => ACT.duelRun(), duelRun: () => { show('duel', 1); startGhosts([L().duel.a, L().duel.b], () => show('duel', 2)); }, duelEnd: () => { pred = null; stopGhosts(); resetSim(); show('code'); mission(true); say('כתבו את הקוד בעזרת הכפתורים, ואז הריצו.'); },
  pick: () => show('pick'), code: () => { show('code'); }, up: () => go(lv, {up: true}), noup: () => { go(lv); show('done'); }, trace: () => { const p = pred; resetSim(); pred = p; if (L().debug) { show('code'); show('suspect'); } else show('code'); $('trace').open = true; begin(true); }, vnext: () => go(lv, {v: (vr + 1) % L().vars.length}),
  nopred: () => { show('code'); launch(ask1); }, ask: () => { wrong = -1; show('ask'); }, askNext: () => { wrong = -1; if (++qi < L().ask.length) return show('ask'); star(1); head(); show('done'); }, next: () => go(nextLv()), sum: () => openMap(true), bug: () => go(lv, {v: S.bugs.findIndex(b => !b)}),
  markOk: () => { const n = period(), a = [...sel].sort((x, y) => x - y), seq = a.every((x, i) => !i || x === a[i - 1] + 1); if (!a.length) return show('mark', 'עוד לא סימנתם. געו בשורות שחוזרות.'); if (!seq) return show('mark', 'סמנו שורות צמודות, כמו קבוצה אחת.'); if (a.length === n) return show('mark', 'ok'); show('mark', a.length % n === 0 ? 'נכון שזה חוזר, אבל יש קבוצה קטנה עוד יותר.' : 'נסו לומר בקול מה הרכב עושה בכל צלע. סמנו בדיוק את זה.'); }
};
$('lesson').onclick = e => { const b = e.target.closest('[data-act],[data-pick],[data-line]'); if (!b) return; const {act, pick, line} = b.dataset; Sound.start(); if (act) return ACT[act]();
  if (line != null) { if (phase === 'mark') { sel.has(+line) ? sel.delete(+line) : sel.add(+line); return show('mark'); } if (phase === 'suspect') { if (L().sus.includes(+line)) { sus = true; say('בדיוק שם. עכשיו תקנו את הקוד והריצו שוב.', 'good'); caret = endOf($('code').value.split('\n'), +line); resetSim(); show('code'); } else { wrong = +line; show('suspect'); say('בשורה הזאת הרכב עדיין על הדרך הנכונה. עקבו שוב, צעד אחר צעד.'); } } return; }
  const i = +pick; if (phase === 'duel') { pred = i; ACT.duelRun(); } else if (phase === 'predict') { pred = i; show('code'); launch(ask1); } else if (phase === 'pick') { pred = i; show('code'); $('trace').open = true; say(`בחרתם בנקודה ${L().opts[i][0]}. הריצו צעד אחר צעד וראו מה קורה.`); document.body.classList.add('picked'); } else if (phase === 'ask') { const q = L().ask[qi]; if (i === q.ok) { show('ask', 'ok'); Sound.play('flag'); } else { wrong = i; show('ask'); } } };
$('lesson').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('li')) { e.preventDefault(); e.target.click(); } };

/* ---------- טבלת מעקב והשוואה ---------- */
const DIR = ['צפון', 'מזרח', 'דרום', 'מערב'];
function traceReset() { const s = L().start; $('trB').innerHTML = `<tr><td>0</td><td>התחלה</td><td>0</td><td>0</td><td>${DIR[Logic.dirIx(s.a)]}</td><td>0</td></tr>`; run.tr = -1; }
function traceTo(i, now) { if (run.plan.segs.length > 120) return; const s = run.plan.segs[i], B = $('trB'), st = L().start; if (run.tr < i) { run.tr = i; const it = s.cmd.it; B.insertAdjacentHTML('beforeend', `<tr class="now"><td>${i + 1}</td><td>${esc(s.cmd.text.replace(' מטרים', ''))}${it ? `<small> חזרה ${it.k}</small>` : ''}</td><td></td><td></td><td></td><td></td></tr>`); } const r = B.lastElementChild; r.className = now ? 'now' : ''; if (!now) { const c = r.children, e = s.to; c[2].textContent = num(e.x - st.x); c[3].textContent = num(e.y - st.y); c[4].textContent = DIR[Logic.dirIx(e.a)]; c[5].textContent = num(run.G[i + 1]); } const w = $('trW'); if ($('trace').open) w.scrollTop = w.scrollHeight; }
function cmp(v) { cmpOn = v; const b = tries[tries.length - 1], a = tries[tries.length - 2]; $('cmpB').setAttribute('aria-pressed', v); $('cmp').hidden = !v; View.trail2(v && a ? a.pts : null); if (!v || !a) return; const r = (t, f) => `<tr><td>${t}</td><td>${f(a)}</td><td>${f(b)}</td></tr>`; $('cmp').innerHTML = `<table><thead><tr><th></th><th style="color:#ff9a2e">הקודם</th><th style="color:#4cc0ff">האחרון</th></tr></thead><tbody>${r('תוצאה', t => t.head)}${r('שורות', t => t.n)}${r('מטרים', t => num(t.m))}</tbody></table>`; }
$('cmpB').onclick = () => cmp(!cmpOn); $('trace').ontoggle = place;

/* ---------- ממשק ---------- */
function refresh() { const r = run.mode === 'run'; $('runT').textContent = r ? 'השהה' : run.mode === 'paused' ? 'המשך' : 'הרץ'; $('runI').setAttribute('d', r ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M7 4l13 8-13 8z'); $('step').disabled = r; $('undo').disabled = !undo.length; goals(); rows(); hud(); }
function goals() { const P = L().pts || [], hit = new Set((run.plan?.hits || []).slice(0, run.hit).map(h => h.i)), cp = P.filter(p => p.t === 'cp'), it = P.filter(p => p.t === 'item'), n = a => a.filter(p => hit.has(P.indexOf(p))).length, won = run.mode === 'end' && !$('won').hidden, out = [];
  for (const [i, p] of P.entries()) if (p.name) out.push([p.t === 'pick' ? '#ff9a2e' : '#ffd21f', p.name, hit.has(i)]); if (cp.length) { const k = L().laps ? Math.min(cp.length, n(cp)) : n(cp); out.push(['#4cc0ff', `נקודות ${k}/${cp.length}`, k === cp.length]); } if (it.length) out.push(['#ffd21f', `חבילות ${n(it)}/${it.length}`, n(it) === it.length]); if (!L().fixed) out.push(['#1fe57c', L().tag || 'יעד', won]);
  const h = out.map(([c, t, ok]) => `<li class="${ok ? 'ok' : ''}"><i style="background:${c}"></i>${t}${ok ? ' ✓' : ''}</li>`).join(''); if ($('goals').innerHTML !== h) $('goals').innerHTML = h; }
const SW = matchMedia('(max-width:559px),(max-width:759px) and (min-height:481px)');
const target = () => { const P = L().pts, H = run.hit; if (P && !P.some(p => p.any) && H < P.length) return [P[H], P[H].name || 'נקודה ' + P[H].n, '#ffd21f']; if (P && H < P.length) { const hit = new Set((run.plan?.hits || []).slice(0, H).map(h => h.i)), p = run.pose, c = P.map((q, i) => ({q, i, d: Math.hypot(q.x - p.x, q.y - p.y)})).filter(o => !hit.has(o.i)); const f = c[0].q.t === 'pick' ? c[0] : c.sort((a, b) => a.d - b.d)[0]; return [f.q, f.q.name || 'חבילה', '#ffd21f']; } return [L().goal, L().tag || 'יעד', '#1fe57c']; };
function hud() {
  const p = run.pose, set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; }, [f, n, c] = target(), d = Math.hypot(f.x - p.x, f.y - p.y), aim = Math.min(Math.abs(f.x - p.x), Math.abs(f.y - p.y)) < .6, t = L().fixed ? `${num(run.plan ? p.g : 0).toFixed(0)} מ' בדרך` : aim ? `${n} ${num(d).toFixed(0)} מ'` : n;
  set('kmh', String(Math.round(p.v * 3.6))); if ($('dist').dataset.t !== t) { $('dist').dataset.t = t; $('dist').innerHTML = `<i style="--c:${c}"></i>${t}`; }
  set('gear', run.mode === 'run' ? 'D' : 'P'); $('arc').style.strokeDasharray = `${Math.min(1, p.v / 13.9) * 60} 60`; const b = $('blk').children, on = performance.now() % 720 < 380; b[0].classList.toggle('on', p.blink < 0 && on); b[1].classList.toggle('on', p.blink > 0 && on);
}
// מצפן פס: האותיות נעות לפי כיוון הרכב
const tp = $('tape'), tg = tp.getContext('2d'); let shownA;
function tape() { const w = tp.clientWidth, h = tp.clientHeight, a = run.pose.a; if (!w || shownA === a + '|' + w) return; shownA = a + '|' + w; const r = Math.min(2, devicePixelRatio || 1); tp.width = w * r; tp.height = h * r; tg.setTransform(r, 0, 0, r, 0, 0); tg.textAlign = 'center'; tg.shadowColor = '#000'; tg.shadowBlur = 5; const N = {0: 'צפון', 90: 'מזרח', 180: 'דרום', 270: 'מערב'};
  for (let k = -9; k <= 9; k++) { const q = Math.round(a / 15) * 15 + k * 15, x = w / 2 + (q - a) * w / 200, m = ((q % 360) + 360) % 360, n = N[m]; tg.fillStyle = '#fff'; if (n) { tg.font = '700 17px Rubik,Arial'; tg.fillText(n, x, 20); } else { tg.globalAlpha = m % 45 ? .5 : .85; tg.fillRect(x - 1, m % 45 ? 12 : 8, 2, m % 45 ? 7 : 12); tg.globalAlpha = 1; } }
  tg.fillStyle = '#ff4438'; tg.beginPath(); tg.moveTo(w / 2, 27); tg.lineTo(w / 2 + 6, 36); tg.lineTo(w / 2 - 6, 36); tg.fill(); }
const spanOf = () => { const out = []; let h = -1; $('code').value.split('\n').forEach((t, i) => { if (/^\s*חז[ור].*\{\s*$/.test(t)) h = i; else if (/^\s*\}/.test(t)) { if (h >= 0) out.push([h, i]); h = -1; } }); return out; };
const cls = (i, sp) => { const s = sp.find(([a, b]) => i >= a && i <= b), on = s && nowLine > s[0] && nowLine < s[1]; return (errLines.has(i) ? 'err ' : i === nowLine ? 'now ' : '') + (s ? (i === s[0] || i === s[1] ? 'lh' : 'lb') + (on ? ' act' : '') : ''); };
function strip() { const ls = $('code').value.split('\n'), sp = spanOf(), bad = [...errLines][0], c = bad ?? (nowLine >= 0 ? nowLine : 0), a = Math.max(0, Math.min(c - 1, ls.length - 3)); $('strip').replaceChildren(...ls.slice(a, a + 3).map((t, i) => { const e = document.createElement('div'); e.dataset.n = a + i + 1; e.textContent = t.trim() || ' '; e.className = cls(a + i, sp); return e; })); }
function rows() { strip(); fit(); const ls = $('code').value.split('\n'), sp = spanOf(), cur = area.value.slice(0, caret).split('\n').length - 1, h = ls.map((_, i) => `<div class="${cls(i, sp)}${i === cur && nowLine < 0 ? ' cur' : ''}">${i + 1}</div>`).join(''); if ($('rows').innerHTML !== h) $('rows').innerHTML = h; }
function showLine(i) { const e = $('ed'), y = 8 + i * 36; if (y < e.scrollTop + 8 || y + 44 > e.scrollTop + e.clientHeight) e.scrollTop = y - e.clientHeight / 2 + 18; }

/* ---------- עורך: כפתורים ומגע קודם כול, מקלדת לפי בחירה ---------- */
const area = $('code'), mg = document.createElement('canvas').getContext('2d');
// הגופן מתכווץ לפי השורה הארוכה, כדי שלא תהיה גלילה לצדדים
let fitK = ''; function fit() { const w = area.clientWidth - 54; if (w < 60) return; const k = w + area.value; if (k === fitK) return; fitK = k; mg.font = '500 19px Rubik,"Segoe UI",Arial'; const m = Math.max(...area.value.split('\n').map(t => mg.measureText(t).width), 1); area.style.fontSize = Math.max(11, Math.min(19, 19 * w / m)) + 'px'; }
const locked = () => !!(demo != null || L().fixed || L().debug && !sus); function lockEd() { area.readOnly = locked() || touch && !kbd; document.body.classList.toggle('lock', locked()); }
function changed() { S.codes[K()] = area.value; save(); if (run.mode !== 'idle' || errLines.size) { resetSim(); say('הקוד השתנה. הריצו כדי לבדוק אותו מההתחלה.'); } else refresh(); cyc(2); }
function setCode(v, at = v.length) { if (locked()) return; undo.push(S.codes[K()] ?? area.value); area.value = v; caret = Math.min(at, v.length); area.setSelectionRange(caret, caret); changed(); showLine(v.slice(0, caret).split('\n').length - 1); }
const track = () => { if (area.readOnly) return; caret = area.selectionStart; rows(); };
for (const e of ['keyup', 'click', 'select']) area.addEventListener(e, track);
area.addEventListener('click', e => { if (!area.readOnly || locked()) return; const ls = area.value.split('\n'), i = Math.max(0, Math.min(ls.length - 1, Math.floor((e.clientY - area.getBoundingClientRect().top - 8) / 36))); caret = endOf(ls, i); rows(); });
area.addEventListener('input', () => { undo.push(S.codes[K()] ?? ''); caret = area.selectionStart; changed(); });
area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (run.mode !== 'run') $('run').click(); } });
const spot = () => { const ls = area.value.split('\n'); return [ls, area.value.slice(0, caret).split('\n').length - 1]; }, endOf = (ls, i) => ls.slice(0, i + 1).join('\n').length;
const inLoop = i => spanOf().some(([a, b]) => i >= a && i < b);
function add(cmd) { let [ls, i] = spot(); const pad = inLoop(i) ? '  ' : ''; if (ls[i].trim()) ls.splice(++i, 0, pad + cmd); else ls[i] = pad + cmd; setCode(ls.join('\n'), endOf(ls, i)); }
$('addF').onclick = () => add(`התקדם ${$('mtr').value} מטרים`); $('addR').onclick = () => add('פנה ימינה'); $('addL').onclick = () => add('פנה שמאלה');
$('addO').onclick = () => { let [ls, i] = spot(); if (inLoop(i)) return say('כבר נמצאים בתוך לולאה. בחרו שורה מחוץ לה.'); const n = [`חזור ${$('rep').value} פעמים {`, '  ', '}']; if (ls[i].trim()) ls.splice(++i, 0, ...n); else ls.splice(i, 1, ...n); setCode(ls.join('\n'), endOf(ls, i + 1)); say('עכשיו הוסיפו את הפקודות שחוזרות: הן ייכנסו לגוף הלולאה.'); };
$('del').onclick = () => { let [ls, i] = spot(); const s = spanOf().find(([a, b]) => i === a || i === b); if (s) { ls.splice(s[1], 1); ls.splice(s[0], 1); for (let k = s[0]; k < s[1] - 1; k++) ls[k] = ls[k].trim(); if (!ls.length) ls = ['']; i = s[0]; } else ls.splice(i, 1); setCode(ls.join('\n'), i ? endOf(ls, i - 1) : 0); };
// הזזת שורה: כשהיא חוצה את הסוגר היא נכנסת לגוף הלולאה או יוצאת ממנו
const move = d => { const [ls, i] = spot(), j = i + d; if (j < 0 || j >= ls.length || !ls[i].trim() || /[{}]/.test(ls[i])) return; [ls[i], ls[j]] = [ls[j], ls[i]]; const keep = area.value; area.value = ls.join('\n'); ls[j] = (spanOf().some(([a, b]) => j > a && j < b) ? '  ' : '') + ls[j].trim(); area.value = keep; setCode(ls.join('\n'), endOf(ls, j)); };
$('mvU').onclick = () => move(-1); $('mvD').onclick = () => move(1);
const bump = d => { const [ls, i] = spot(), m = ls[i].match(/\d+/); if (!m || /^\s*#/.test(ls[i])) return say('בחרו קודם שורה שיש בה מספר.'); const st = /^\s*חז/.test(ls[i]) ? 1 : 10; ls[i] = ls[i].replace(/\d+/, Math.max(st, Math.min(st > 1 ? 200 : 100, +m[0] + d * st))); setCode(ls.join('\n'), endOf(ls, i)); };
$('minus').onclick = () => bump(-1); $('plus').onclick = () => bump(1);
$('undo').onclick = () => { if (!undo.length) return; const v = undo.pop(); setCode(v); undo.pop(); refresh(); };
$('orig').onclick = () => setCode(L().code || '', home()); $('kb').onclick = () => { kbd = !kbd; $('kb').setAttribute('aria-pressed', kbd); lockEd(); if (kbd) area.focus(); else area.blur(); };
const home = () => { const c = L().code || '', i = c.indexOf('\n\n'); return i < 0 ? c.length : i + 1; };
$('hint').onclick = () => { const h = L().hints; hintLv = Math.min(3, hintLv + 1); if (hintLv >= 2) View.show(L().show); $('hintN').textContent = hintLv < 3 ? `רמז ${hintLv + 1}` : 'רמז 3'; say(h[hintLv - 1], hintLv === 3 ? 'pre' : ''); };

/* ---------- שלבים, מפה וכלי מורה ---------- */
function head() { const s = stars(lv); $('stage').innerHTML = `<b>${lv + 1}</b><span>${up ? 'אתגר: ' : ''}${LEVELS[lv].title}</span><i>${s.map(k => k ? '★' : '☆').join('')}</i>`; const t = track_(), n = t.filter(i => stars(i)[0]).length; $('bar').style.setProperty('--p', n / t.length); }
const isOpen = i => S.all || teacher || !i || stars(i)[0] || (t => { const k = t.indexOf(i); return k === 0 || k > 0 && !!stars(t[k - 1])[0]; })(track_());
function drawMap(sum) {
  const t = track_(); $('modeF').setAttribute('aria-pressed', S.mode === 'full'); $('modeM').setAttribute('aria-pressed', S.mode === 'micro');
  $('tabs').innerHTML = CH.map(([n, c], k) => { const ls = LEVELS.filter(l => l.ch === k && t.includes(l.ix)); return ls.length ? `<section style="--c:${c}"><h3>${k + 1}. ${n}</h3>${ls.map(l => { const s = stars(l.ix), o = isOpen(l.ix); return `<button data-i="${l.ix}"${o ? '' : ' disabled'}${l.ix === lv ? ' aria-current="step"' : ''}><b>${l.ix + 1}</b><span>${l.title}</span><i aria-label="${s.reduce((a, b) => a + b, 0)} כוכבים">${o ? s.map(k => k ? '★' : '☆').join('') : 'נעול'}</i></button>`; }).join('')}</section>` : ''; }).join('');
  $('skills').innerHTML = SKILLS.map(([n, ls]) => { const u = ls.filter(i => t.includes(i)); if (!u.length) return ''; const v = u.reduce((a, i) => a + stars(i).reduce((x, y) => x + y, 0), 0) / (u.length * 3); return `<li><span>${n}</span><i style="--p:${v}"></i><small>${v >= .99 ? 'שליטה מלאה' : v >= .6 ? 'מתקדם יפה' : v > 0 ? 'בתהליך' : 'עוד לא התחיל'}</small></li>`; }).join('');
  const tot = t.reduce((a, i) => a + stars(i).reduce((x, y) => x + y, 0), 0); $('mapT').textContent = sum ? 'סיימתם את המסלול!' : 'מפת השלבים'; $('mapS').textContent = `${t.filter(i => stars(i)[0]).length} מתוך ${t.length} שלבים · ${tot} מתוך ${t.length * 3} כוכבים`; $('teach').hidden = !teacher; $('pinB').hidden = teacher; $('tAll').checked = S.all; $('tHint').checked = S.hints; $('tHide').checked = document.body.classList.contains('hideed');
}
function openMap(sum) { drawMap(sum === true); $('mapw').hidden = false; $('mapX').focus(); } const closeMap = () => { $('mapw').hidden = true; };
$('stage').onclick = openMap; $('mapX').onclick = closeMap; $('mapw').onclick = e => { if (e.target === $('mapw')) closeMap(); }; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('mapw').hidden) closeMap(); });
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { closeMap(); go(+b.dataset.i); } };
for (const [id, m] of [['modeF', 'full'], ['modeM', 'micro']]) $(id).onclick = () => { S.mode = m; save(); head(); drawMap(); };
$('pinB').onsubmit = e => { e.preventDefault(); if ($('pin').value === PIN) { teacher = true; drawMap(); } else $('pinE').textContent = 'קוד לא נכון'; };
$('tAll').onchange = e => { S.all = e.target.checked; save(); drawMap(); }; $('tHint').onchange = e => { S.hints = e.target.checked; save(); $('hint').hidden = !S.hints; }; $('tHide').onchange = e => { document.body.classList.toggle('hideed', e.target.checked); place(); };
$('tSol').onclick = () => { closeMap(); startDemo(); }; $('tStep').onclick = () => { closeMap(); startDemo(); begin(true); }; $('tSkip').onclick = () => { closeMap(); const n = nextLv(); if (n >= 0) go(n); }; $('tReset').onclick = () => { delete S.stars[lv]; delete S.att[lv]; if (LEVELS[lv].debug) S.bugs = [0, 0, 0, 0]; for (const k of Object.keys(S.codes)) if (parseInt(k) === lv) delete S.codes[k]; predicted = {}; closeMap(); go(lv); };
let sureT; $('tWipe').onclick = e => { const b = e.currentTarget; if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'למחוק הכול? לחצו שוב'; clearTimeout(sureT); sureT = setTimeout(() => { b.classList.remove('sure'); b.textContent = 'איפוס כל ההתקדמות'; }, 4000); return; } S.stars = {}; S.att = {}; S.codes = {}; S.bugs = [0, 0, 0, 0]; predicted = {}; b.classList.remove('sure'); b.textContent = 'איפוס כל ההתקדמות'; closeMap(); go(0); };
function startDemo() { stopGhosts(); demo = area.value; area.value = L().sol; caret = 0; resetSim(); show('code'); say('פתרון לדוגמה. הריצו, או לחצו צעד אחר צעד לדיון בכיתה. איפוס מחזיר את הקוד הקודם.'); } function endDemo() { if (demo == null) return; area.value = demo; demo = null; caret = 0; lockEd(); }
$('next').onclick = after; $('stay').onclick = () => { $('won').hidden = true; show('code'); }; $('again').onclick = () => { $('reset').click(); begin(false); };
let cutT;
function go(i, {v = 0, up: u = false, first = false} = {}) {
  if (i < 0) return openMap(true); endDemo(); ghosts = null; if (ready) stopGhosts(); lv = i; vr = v; up = u; lvl = Course.make(i, v, u); undo = []; hintLv = 0; pred = null; tries = []; sus = false; wrong = -1; cmp(false); $('cmpB').hidden = true; $('hintN').textContent = 'רמז 1'; $('hint').hidden = !S.hints; document.body.classList.remove('picked');
  const l = L(), code = l.fixed ? l.code : S.codes[K()] ?? l.code ?? ''; area.value = code; caret = code === l.code ? home() : code.length; if (!l.debug && !l.fixed) area.setSelectionRange(caret, caret); $('ed').scrollTop = 0; if (l.debug && S.codes[K()] && S.codes[K()] !== l.code) sus = true;
  $('ttl').textContent = l.title + (l.debug ? ` · ${l.name}` : ''); $('txt').textContent = u ? l.up.text : l.story; for (const [id, k] of [['addR', 'R'], ['addL', 'L'], ['loopG', 'loop']]) $(id).hidden = !l.cmds.includes(k); $('mtr').innerHTML = [10, 20, 30, 40, 50, 60, 80, 100, 110].filter(n => !l.max || n <= l.max).map(n => `<option>${n}</option>`).join(''); $('mtr').value = l.max === 10 ? 10 : 20; $('trace').hidden = i < 5; $('trace').open = !!l.trace && !SW.matches; $('orig').hidden = !l.code;
  head(); resetSim(); save(); makeTags(); View.frame(0, run.pose, false); View.level(l, i); mission(true); if (camMode !== 'chase') View.setMode(camMode); say(l.fixed ? 'קראו את הקוד ובחרו לאן הוא מוביל.' : l.debug ? 'הריצו את הקוד כמו שהוא וראו איפה הרכב סוטה.' : 'הוסיפו פקודות בכפתורים, ואז הריצו.'); show(u ? 'upbrief' : l.debug && v ? 'code' : 'brief');
  if (!first) { const c = $('cut'); c.querySelector('b').textContent = l.title; c.querySelector('span').textContent = u ? 'אתגר שיפור' : `שלב ${i + 1} · ${CH[l.ch][0]}`; c.className = ''; void c.offsetWidth; c.className = 'on'; clearTimeout(cutT); cutT = setTimeout(() => { c.className = ''; }, 1700); }
}

/* ---------- מצלמות והגדרות ---------- */
function press(box, b) { for (const x of box.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); }
$('cams').onclick = e => { const b = e.target.closest('button'); if (!b) return; press($('cams'), b); camMode = b.dataset.c; document.body.classList.toggle('topc', camMode === 'top'); View.setMode(camMode); $('tip').hidden = camMode !== 'free'; setGrid(); };
const setGrid = () => View.grid(gridOn || camMode === 'top');
$('grid').onclick = () => { gridOn = !gridOn; $('grid').setAttribute('aria-pressed', gridOn); setGrid(); };
$('mute').onclick = () => { muted = !muted; Sound.mute(muted); $('mute').setAttribute('aria-pressed', muted); $('mute').setAttribute('aria-label', muted ? 'הפעלת צליל' : 'השתקה'); $('mute').title = $('mute').getAttribute('aria-label'); };
$('full').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { say('הדפדפן חסם מסך מלא כאן. במחשב אפשר ללחוץ F11.'); } };
$('qual').onchange = e => View.quality(e.target.value); $('volF').oninput = e => Sound.vol('fx', +e.target.value); $('volA').oninput = e => Sound.vol('amb', +e.target.value);
function garage() { $('cars').innerHTML = CARS.map(([k, t]) => `<button data-car="${k}" aria-pressed="${S.car === k}">${t}</button>`).join(''); $('cols').innerHTML = COLORS.map(([c, t], i) => `<button data-col="${i}" aria-pressed="${S.col === i}" aria-label="${t}" title="${t}" style="--c:${c}"></button>`).join(''); $('tods').innerHTML = TODS.map(([k, t]) => `<button data-tod="${k}" aria-pressed="${S.tod === k}">${t}</button>`).join(''); }
const dress = () => { View.setCar(S.car, COLORS[S.col][0]); View.setTod(S.tod); };
$('set').addEventListener('click', e => { const b = e.target.closest('[data-car],[data-col],[data-tod]'); if (!b) return; const d = b.dataset; Cls?.look2(d.car, d.col); if (d.car) { S.car = d.car; View.setCar(S.car, COLORS[S.col][0]); } if (d.col) { S.col = +d.col; View.setCar(S.car, COLORS[S.col][0]); } if (d.tod) { S.tod = d.tod; View.setTod(S.tod); } save(); garage(); });
$('fold').onclick = () => performance.now() - autoT < 700 ? 0 : compact(!document.body.classList.contains('compact'));
function mission(v) { if (SW.matches) v = false; $('mis').setAttribute('aria-expanded', v); $('misB').hidden = !v; place(); } $('mis').onclick = () => { const v = $('misB').hidden; $('mis').setAttribute('aria-expanded', v); $('misB').hidden = !v; place(); };
document.addEventListener('pointerdown', e => { if (!$('set').contains(e.target)) $('set').open = false; });
function place() { const c = document.body.classList, tch = c.contains('cls-t'), jn = c.contains('joining') && $('gate').firstElementChild; const r = (jn || $(tch ? 'tSide' : 'panel')).getBoundingClientRect(), b = SW.matches && !tch, f = document.body.classList.contains('compact'); document.documentElement.style.setProperty('--ph', (b ? r.height : 0) + 'px'); View.setShift(b || f && !tch && !jn ? 0 : r.width + 12, b ? r.height : 0); card = document.querySelector('.mission').getBoundingClientRect(); }
let card = {left: 0, right: 0, top: 0, bottom: 0};

/* ---------- מפה קטנה ---------- */
let base; const mp = $('map'), g = mp.getContext('2d');
let mapKey, softTip = false;
function minimap() { const mk = [run.pose.x, run.pose.y, run.pose.a, trail.length, run.hit, K(), mp.clientWidth, cmpOn, hintLv].join(); if (mk === mapKey) return; mapKey = mk;
  const S = mp.clientWidth, r = Math.min(2, devicePixelRatio || 1); if (!S) return; if (mp.width !== Math.round(S * r)) mp.width = mp.height = Math.round(S * r); g.setTransform(r, 0, 0, r, 0, 0);
  const p = run.pose, view = 74, k = S / view, l = L().goal, m = City.MAP, ox = p.x, oy = p.y + 10, X = x => (x - ox) * k + S / 2, Y = y => S / 2 - (y - oy) * k, line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach((t, i) => i ? g.lineTo(X(t.x), Y(t.y)) : g.moveTo(X(t.x), Y(t.y))); g.stroke(); };
  g.fillStyle = '#23292d'; g.fillRect(0, 0, S, S); g.drawImage(base, X(m.x0), Y(m.y1), m.w * k, m.h * k);
  const sx = L().start.x, sy = L().start.y; g.strokeStyle = '#ffffff2b'; g.lineWidth = 1; g.beginPath(); for (let v = sx - 5 - Math.ceil((sx - ox + 40) / 10) * 10; v < ox + 40; v += 10) { g.moveTo(X(v), 0); g.lineTo(X(v), S); } for (let v = sy - 5 - Math.ceil((sy - oy + 40) / 10) * 10; v < oy + 40; v += 10) { g.moveTo(0, Y(v)); g.lineTo(S, Y(v)); } g.stroke();
  if (hintLv >= 2) for (const s of L().show || []) line([{x: s[0], y: s[1]}, {x: s[2], y: s[3]}], s[4], 5); if (cmpOn && tries.length > 1) line(tries[tries.length - 2].pts, '#ff9a2e', 4); line(trail, '#4cc0ff', 4);
  const dot = (x, y, c, q = .038) => { let u = X(x) - S / 2, v = Y(y) - S / 2; const d = Math.hypot(u, v), M = S / 2 - 11; if (d > M) { u *= M / d; v *= M / d; } g.fillStyle = c; g.strokeStyle = '#0b0d0f'; g.lineWidth = 2; g.beginPath(); g.arc(S / 2 + u, S / 2 + v, S * q, 0, 7); g.fill(); g.stroke(); };
  const hit = new Set((run.plan?.hits || []).slice(0, run.hit).map(h => h.i)); (L().pts || []).forEach((q, i) => { if (!(q.lap > 1)) dot(q.x, q.y, hit.has(i) ? '#8b8f92' : q.t === 'cp' ? '#4cc0ff' : '#ffd21f', .028); }); if (L().fixed) L().opts.forEach(o => dot(o[1], o[2], '#ffb340')); else dot(l.x, l.y, '#1fe57c');
  g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.a * Math.PI / 180); const q = S * .06; g.fillStyle = '#fff'; g.strokeStyle = '#c10d14'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -q); g.lineTo(q * .72, q * .85); g.lineTo(0, q * .4); g.lineTo(-q * .72, q * .85); g.closePath(); g.fill(); g.stroke(); g.restore();
}
// תוויות מעל הסימונים בעולם
let tags = [], seenT = [];
function makeTags() { $('tags').replaceChildren(); tags = []; const T = (p, c, f, i = -1) => { const e = document.createElement('div'); e.className = 'tag'; e.style.borderColor = c; e.hidden = true; $('tags').append(e); tags.push({e, p, f, i}); }, d = q => { const a = Math.abs(q.x - run.pose.x), b = Math.abs(q.y - run.pose.y); return Math.min(a, b) < .6 ? ` · ${Math.round(a + b)} מ'` : ''; }, l = L(); if (l.fixed) { l.opts.forEach(o => T({x: o[1], y: o[2]}, '#ffb340', () => o[0])); return; } T(l.goal, '#2fe387', () => (l.tag || 'יעד') + d(l.goal)); (l.pts || []).forEach((p, i) => p.name && T(p, '#ffd21f', () => p.name + d(p), i)); }
function drawTags() { const hit = new Set((run.plan?.hits || []).slice(0, run.hit).map(h => h.i)), off = !$('won').hidden || ghosts && !L().duel, c = $('dist').getBoundingClientRect(), right = SW.matches || document.body.classList.contains('compact') ? innerWidth : $('panel').offsetLeft; seenT = [];
  for (const t of tags) { const near = Math.hypot(t.p.x - run.pose.x, t.p.y - run.pose.y), q = !(off || hit.has(t.i) || camMode === 'fp' && near < 3 || near < 1 && run.mode !== 'end' && !L().fixed) && View.project(t.p.x, t.p.y, 4.7); t.e.hidden = !q; if (!q) continue; const w = L().fixed ? 24 : 62, x = Math.min(right - w, Math.max(w, q[0])); let y = Math.max(SW.matches ? 128 : 104, q[1]); if (!SW.matches && c.width && y - 34 < c.bottom && x > c.left - 60 && x < c.right + 60) y = c.bottom + 38; if (y - 32 < card.bottom && x > card.left - 60 && x < card.right + 60) y = card.bottom + 36; for (let k = 0; k < 4; k++) { const o = seenT.find(o => Math.abs(o[0] - x) < w * 2 && Math.abs(o[1] - y) < 33); if (!o) break; y = o[1] + 34; } seenT.push([x, y]); t.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; const s = t.f(); if (t.e.textContent !== s) t.e.textContent = s; } }

/* ---------- לולאה ---------- */
let prev;
function loop(now) {
  const raw = Math.min(.25, (now - (prev ?? now)) / 1000); prev = now; if (Cls?.role === 't') { Cls.teacher(raw); return requestAnimationFrame(loop); } advance(raw); moveGhosts(raw); Cls?.student();
  const mv = run.mode === 'run', p = run.pose;
  View.frame(raw, mv ? p : {...p, v: 0, acc: 0}, mv, mv ? (Math.round(p.a / 90) % 2 ? 'ew' : 'ns') : null); Sound.drive(mv, p.v, mv && p.spin, p.acc, p.blink && mv); minimap(); tape(); if (mv) hud(); drawTags();
  requestAnimationFrame(loop);
}
function restore(s) { if (!s || typeof s !== 'object') return; for (const k of ['codes', 'stars', 'att', 'errs']) if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) S[k] = s[k]; if (Array.isArray(s.bugs) && s.bugs.length === 4) S.bugs = s.bugs; for (const k of ['mode', 'car', 'tod']) if (typeof s[k] === 'string') S[k] = s[k]; if (!CARS.some(c => c[0] === S.car)) S.car = 'sport'; if (!TODS.some(c => c[0] === S.tod)) S.tod = 'after'; if (COLORS[s.col]) S.col = s.col; if (typeof s.hints === 'boolean') S.hints = s.hints; S.all = !!s.all; if (LEVELS[s.lv]) S.lv = s.lv; }
const STUB = ['frame', 'level', 'trail', 'trail2', 'hits', 'show', 'ghost', 'hero', 'setMode', 'quality', 'grid', 'setShift', 'crash', 'win', 'setCar', 'setTod'];
async function start(d) {
  let s = d && d.codes && !Array.isArray(d.codes) ? d : null; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch {} restore(s); garage();
  const bar = $('load').querySelector('i');
  try { await Promise.all([Assets.load(v => bar.style.setProperty('--p', v), !touch && (View.power() < 2 || /[?&]hd=1/.test(location.search))), Assets.sky(S.tod), Promise.race([Promise.all(['700 40px Rubik', '800 40px Rubik'].map(f => document.fonts.load(f, 'אבג'))).catch(() => {}), new Promise(r => setTimeout(r, 1500))])]); City.layout(); base = City.map(); View.init($('world'), S.tod); ready = true; dress(); $('soft').hidden = View.info().tier !== 4; if (View.info().tier === 4) softTip = true; }
  catch (e) { console.warn(e); if (!base) { try { City.layout(); } catch {} base = City.map(); } document.body.classList.add('nogl'); ready = false; for (const k of STUB) View[k] = () => {}; View.project = () => null; }
  new ResizeObserver(place).observe($('panel')); new ResizeObserver(place).observe(document.querySelector('.mission')); addEventListener('resize', place); place(); if (!touch) $('kb').hidden = true; go(S.lv, {first: true}); $('load').remove(); if (softTip) say('כדי שהנסיעה תהיה חלקה, הפעילו "האצת גרפיקה" בהגדרות הדפדפן (מערכת) והפעילו אותו מחדש.'); requestAnimationFrame(loop); Cls?.init();
}
/* ---------- חיבור לכיתה המשותפת ---------- */
window.Game = {CARS, COLORS, place, pose: () => run.pose, busy: () => !!ghosts, fp: () => camMode === 'fp',
  dress: (car, col) => View.setCar(car, COLORS[col][0]), prog: () => ({stars: S.stars, att: S.att}),
  state: () => ({lv, vr, up, phase, mode: run.mode, line: nowLine, src: (demo ?? area.value).slice(0, 6000), stars: S.stars, att: S.att, errs: S.errs}),
  hold: v => { held = v; $('panel').inert = v; if (v) area.blur(); prev = undefined; },
  // בכיתה ההתקדמות נשמרת בנפרד מהמשחק האישי
  swap: () => Game.enter('code-city-3d', S.mode, S.car, S.col),
  enter: (key, mode, car, col) => { KEY = key; const old = {tod: S.tod, hints: S.hints}; S = {lv: 0, codes: {}, stars: {}, att: {}, errs: {}, bugs: [0, 0, 0, 0], all: false, ...old}; predicted = {}; try { restore(JSON.parse(localStorage.getItem(KEY))); } catch {} S.mode = mode; S.car = car; S.col = col; closeMap(); garage(); dress(); camMode = 'chase'; press($('cams'), $('cams').firstElementChild); document.body.classList.remove('topc'); setGrid(); go(track_().includes(S.lv) ? S.lv : track_()[0]); },
  // בסוף השיעור ההתקדמות מצטרפת למשחק האישי
  adopt: () => { let o = {}; KEY = 'code-city-3d'; try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} for (let i = 0; i < 12; i++) if (o.stars?.[i]) S.stars[i] = [0, 1, 2].map(k => +!!(stars(i)[k] || o.stars[i][k])); S.codes = {...o.codes, ...S.codes}; S.att = o.att || {}; S.errs = o.errs || {}; save(); head(); }};
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
window.cityDebug = () => ({...View.info(), pose: {...run.pose}, mode: run.mode, driven: run.pose.g, kind: run.M?.[run.k]?.kind, phase, lv, vr, up, stars: stars(lv), hit: run.hit, ghosts: !!ghosts, S});
window.cityDebug.skip = s => { for (let t = 0; t < s && run.mode === 'run'; t += .02) advance(.02); for (let t = 0; t < s && ghosts; t += .02) moveGhosts(.02); };      // לבדיקות: מריץ את שעון הסימולציה בלי לצייר
window.cityDebug.go = (i, o) => go(i, o);
window.cityDebug.show = p => { if (ghosts) stopGhosts(); show(p); };
const boot = d => requestAnimationFrame(() => setTimeout(() => start(d), 0));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
