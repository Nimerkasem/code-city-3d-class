/* ============================================================
   לוגיקה טהורה: מפענח, תוכנית תנועה, בדיקת הצלחה.
   אין כאן Three.js, אין DOM ואין שעון. x = מזרח, y = צפון, במטרים.
   ============================================================ */
const Logic = (() => {
  /* ---------- מפענח הפקודות: שורה אחת בכל פעם ---------- */
  function parse(src) {
    return src.split('\n').map((raw, i) => {
      let s = raw.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\u05be/g, '-')
        .replace(/[\u0591-\u05c7]/g, '').replace(/\s+/g, ' ').trim();
      const skip = {line: i, type: 'skip'};
      if (!s || /^(#|\/\/|\/\*|\*|--)/.test(s)) return skip;
      s = s.replace(/\s*(#|\/\/).*$/, '');
      if (/:$/.test(s) || /^(תת[- ]?משימה|משימה|שלב|הערה|כותרת|התחלה|סוף)(?![א-ת])/.test(s)) return skip;
      s = s.replace(/^(\d+[.)]|[-•])\s*/, '').replace(/[.,;!]+$/, '').trim();
      let m;
      if ((m = s.match(/^(?:התקדם|התקדמי|התקדמו) (\d+) ?(?:מטרים|מטר|מ['׳]?)$/)) && +m[1] > 0)
        return {line: i, type: 'fwd', n: +m[1], text: s};
      if ((m = s.match(/^(?:פנה|פני|פנו) (ימינה|שמאלה)$/)))
        return {line: i, type: 'turn', d: m[1] === 'ימינה' ? 90 : -90, text: s};
      if ((m = s.match(/^(?:חזור|חזרי|חזרו) (\d+) (?:פעמים|פעם) ?\{$/)) && +m[1] > 0) return {line: i, type: 'loop', n: +m[1], text: s.replace(/ ?\{$/, '')};
      if (s === '}') return {line: i, type: 'end', text: s};
      return {line: i, type: 'err', why: explain(s)};
    });
  }
  function explain(s) {
    const num = s.match(/\d+/);
    if (/^חז[ור]/.test(s)) {
      if (!num) return 'כמה פעמים לחזור? כתבו למשל: חזור 4 פעמים {';
      if (+num[0] === 0) return 'מספר החזרות חייב להיות גדול מ-0.';
      if (/\{.*[א-ת]/.test(s)) return 'אחרי הסוגר { יורדים שורה. כל פקודה בגוף הלולאה נכתבת בשורה משלה.';
      if (!/\{$/.test(s)) return 'שורת הלולאה מסתיימת בסוגר פותח. כתבו: חזור ' + num[0] + ' פעמים {';
      return 'כתבו כך: חזור ' + num[0] + ' פעמים {';
    }
    if (/\}/.test(s)) return 'הסוגר } עומד לבדו בשורה.';
    if (s === '{') return 'הסוגר הפותח נכתב בסוף שורת הלולאה: חזור 4 פעמים {';
    if (/^(התקדמ?[םיו]?|סע|קדימה|לך)/.test(s)) {
      if (!num) return 'כמה להתקדם? כתבו מספר, למשל: התקדם 20 מטרים';
      if (+num[0] === 0) return 'המרחק חייב להיות גדול מ-0.';
      return 'כתבו כך: התקדם ' + num[0] + ' מטרים';
    }
    if (/ימי/.test(s)) return 'אולי התכוונתם ל: פנה ימינה';
    if (/שמא/.test(s)) return 'אולי התכוונתם ל: פנה שמאלה';
    if (/^פנ/.test(s)) return 'לאן לפנות? כתבו: פנה ימינה או פנה שמאלה';
    return 'הפקודות המוכרות: התקדם 20 מטרים, פנה ימינה, פנה שמאלה';
  }

  /* ---------- הידור: בדיקת מבנה, ופריסת הלולאה לרשימת פקודות שטוחה ----------
     כל פקודה פרוסה זוכרת את שורת המקור שלה, ואם היא בגוף לולאה גם באיזו חזרה היא נמצאת */
  const MAXN = 100, MAXOPS = 400;
  function compile(src, lvl = {}) {
    const all = parse(src), errs = all.filter(c => c.type === 'err').map(c => ({line: c.line, why: c.why})), cmds = [], loops = [], use = lvl.cmds, bad = (c, why) => errs.push({line: c.line, why}); let L = null, tooLong = false;
    const NAME = {F: 'התקדם', R: 'פנה ימינה', L: 'פנה שמאלה', loop: 'חזור'}, kind = c => c.type === 'fwd' ? 'F' : c.type === 'turn' ? (c.d > 0 ? 'R' : 'L') : 'loop';
    const push = (c, it) => { if (cmds.length >= MAXOPS) { tooLong = true; return; } cmds.push(it ? {...c, it} : c); };
    for (const c of all) {
      if (c.type === 'skip' || c.type === 'err') continue;
      if (use && c.type !== 'end' && !use.includes(kind(c))) { bad(c, `הפקודה "${NAME[kind(c)]}" עוד לא נפתחה. בשלב הזה משתמשים ב: ${use.map(k => NAME[k]).join(', ')}.`); if (c.type !== 'loop') continue; }
      if (c.type === 'loop') { if (L) { bad(c, `כבר נמצאים בתוך לולאה משורה ${L.head.line + 1}. סגרו אותה עם } לפני שפותחים לולאה חדשה.`); continue; } if (c.n > MAXN) bad(c, `אפשר לחזור עד ${MAXN} פעמים.`); L = {head: c, body: []}; }
      else if (c.type === 'end') { if (!L) { bad(c, 'יש כאן סוגר } בלי לולאה פתוחה לפניו.'); continue; } if (!L.body.length && !errs.some(e => e.line > L.head.line)) bad(L.head, 'גוף הלולאה ריק. כתבו בין הסוגריים את הפקודות שחוזרות.');
        const info = {line: L.head.line, end: c.line, of: L.head.n, size: L.body.length}; loops.push({...info, body: L.body}); for (let k = 0; k < Math.min(MAXN, info.of) && !tooLong; k++) L.body.forEach((q, j) => push(q, {...info, k: k + 1, j})); L = null; }
      else { if (lvl.max && c.type === 'fwd' && c.n > lvl.max) bad(c, `בשלב הזה כל פקודה מתקדמת עד ${lvl.max} מטרים. איך אפשר להגיע רחוק יותר?`); L ? L.body.push(c) : push(c); }
    }
    if (L) bad(L.head, 'הלולאה לא נסגרה. הוסיפו } בשורה שאחרי גוף הלולאה.');
    if (tooLong && !errs.length) errs.push({line: loops[loops.length - 1]?.line ?? 0, why: `התוכנית ארוכה מדי: עד ${MAXOPS} פקודות בהרצה אחת.`});
    return {errs: errs.sort((a, b) => a.line - b.line), cmds, loops, lines: all.filter(c => c.type !== 'skip').length};
  }

  /* ---------- תנועה ---------- */
  const CAR = {hw: .92, hl: 2.2, gap: .15};         // חצי רוחב, חצי אורך, מרווח עצירה
  const BOUNDS = {x0: -50, x1: 220, y0: -60, y1: 310};
  const near = (p, q) => Math.abs(p.x - q.x) < 1e-6 && Math.abs(p.y - q.y) < 1e-6;
  const dirIx = a => ((Math.round(a / 90) % 4) + 4) % 4;
  const vec = a => [[0, 1], [1, 0], [0, -1], [-1, 0]][dirIx(a)];

  // כמה מטרים אפשר לנסוע מ-p בכיוון a לפני מגע במכשול או בקצה העולם
  function clear(p, a, obstacles) {
    const [dx, dy] = vec(a);
    let room = dx ? (dx > 0 ? BOUNDS.x1 - p.x : p.x - BOUNDS.x0) : (dy > 0 ? BOUNDS.y1 - p.y : p.y - BOUNDS.y0);
    let what = 'קצה העיר';
    for (const o of obstacles) {
      const lat = dx ? [o.y0 - p.y, o.y1 - p.y] : [o.x0 - p.x, o.x1 - p.x];
      if (lat[1] <= -CAR.hw || lat[0] >= CAR.hw) continue;
      const face = dx ? (dx > 0 ? o.x0 - p.x : p.x - o.x1) : (dy > 0 ? o.y0 - p.y : p.y - o.y1);
      if (face <= 0) continue;                       // מאחורי הרכב
      const d = Math.max(0, face - CAR.hl - CAR.gap);
      if (d < room) { room = d; what = o.name; }
    }
    return {room, what};
  }

  // מחשב מראש את כל ההרצה. התצוגה רק "מנגנת" את התוצאה, ולכן קצב הפריימים לא משפיע עליה
  function plan(cmds, lvl, obstacles) {
    let p = {...lvl.start}, passed = false, g = 0; const pts = lvl.pts || [], got = pts.map(() => false), hits = [], segs = [];
    // נקודה זמינה רק אחרי כל הנקודות שלפניה. נקודות any סמוכות אפשר לאסוף בכל סדר
    const open = i => { if (got[i]) return false; for (let j = i - 1; j >= 0; j--) { if (got[j]) continue; if (!(pts[i].any && pts.slice(j, i).every(q => q.any))) return false; } return true; };
    for (const c of cmds) {
      const from = {...p}, s = {cmd: c, from, len: 0, crash: null};
      if (c.type === 'turn') p.a += c.d;
      else {
        const [dx, dy] = vec(p.a), {room, what} = clear(p, p.a, obstacles);
        s.len = Math.min(c.n, room);
        if (c.n > room) s.crash = what;
        const along = q => { const t = (q.x - from.x) * dx + (q.y - from.y) * dy;
          return t > 1e-6 && t <= s.len + 1e-6 && near(q, {x: from.x + dx * t, y: from.y + dy * t}) ? t : -1; };
        for (let at = 0; ;) { let b = -1, bt = 1e9; pts.forEach((q, i) => { const t = open(i) ? along(q) : -1; if (t >= at && t > 0 && t < bt) { b = i; bt = t; } }); if (b < 0) break; got[b] = true; at = bt; hits.push({i: b, g: g + bt}); }
        if (along(lvl.goal) > 0) passed = true;
        p.x += dx * s.len; p.y += dy * s.len; g += s.len;
      }
      s.to = {...p}; segs.push(s);
      if (s.crash) break;
    }
    return {segs, end: p, got, hits, passed, total: g, crash: segs.length ? segs[segs.length - 1].crash : null};
  }

  /* ---------- בדיקת הצלחה: לפי מה שהרכב עשה בפועל, לא לפי נוסח הקוד ---------- */
  const num = v => +v.toFixed(1);
  const reached = (pl, lvl) => !pl.crash && near(pl.end, lvl.goal) && pl.got.every(Boolean) && (!lvl.dir || dirIx(pl.end.a) === dirIx(lvl.goal.a));
  const flatten = ops => ops.flatMap(o => o.body ? Array.from({length: o.n}, () => o.body).flat() : [o]);

  // אבחון: האם שינוי קטן אחד היה מביא להצלחה? כך יודעים על מה לשאול, בלי לגלות את השורה
  function diagnose(prog, lvl, obstacles) {
    const good = ops => { const f = flatten(ops); return f.length && f.length <= MAXOPS && reached(plan(f, lvl, obstacles), lvl); }, F = n => ({type: 'fwd', n}), Tn = d => ({type: 'turn', d});
    const at = (l, i, ...n) => [...l.slice(0, i), ...n, ...l.slice(i + 1)], ins = (l, i, n) => [...l.slice(0, i), n, ...l.slice(i)];
    // כל הרשימות שאפשר לערוך: התוכנית עצמה וגופי הלולאות
    const lists = [[prog, l => l]]; prog.forEach((o, i) => { if (o.body) lists.push([o.body, b => at(prog, i, {...o, body: b}), o]); });
    for (const [i, o] of prog.entries()) if (o.body) {
      for (let n = 1; n <= 24; n++) if (n !== o.n && good(at(prog, i, {...o, n}))) return {k: n > o.n ? 'few' : 'many', line: o.line};
      for (const [j, c] of o.body.entries()) { const rest = {...o, body: at(o.body, j)}; if (rest.body.length && (good(at(prog, i, rest, c)) || good(at(prog, i, c, rest)))) return {k: 'inside', line: c.line}; }
      for (const j of [i - 1, i + 1]) { const c = prog[j]; if (!c || c.body) continue; const rest = at(prog, j), ii = j < i ? i - 1 : i; if (good(at(rest, ii, {...o, body: j < i ? [c, ...o.body] : [...o.body, c]}))) return {k: 'outside', line: c.line}; }
    }
    for (const [l, w] of lists) for (const [i, c] of l.entries()) {
      if (c.type === 'turn' && good(w(at(l, i, {...c, d: -c.d})))) return {k: 'dir', line: c.line};
      if (c.type === 'fwd') for (let n = 5; n <= 120; n += 5) if (n !== c.n && good(w(at(l, i, {...c, n})))) return {k: n < c.n ? 'long' : 'short', line: c.line};
    }
    for (const [l, w] of lists) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (good(w(at(at(l, i, l[j]), j, l[i])))) return {k: 'order', line: l[i].line};
    for (const [l, w] of lists) for (let i = 0; i <= l.length; i++) { for (const d of [90, -90]) if (good(w(ins(l, i, Tn(d))))) return {k: 'noturn', line: (l[i] || l[i - 1])?.line}; for (let n = 5; n <= 120; n += 5) if (good(w(ins(l, i, F(n))))) return {k: 'nofwd', line: (l[i] || l[i - 1])?.line}; }
    for (const [l, w] of lists) if (l.length > 1) for (const [i, c] of l.entries()) if (good(w(at(l, i)))) return {k: 'extra', line: c.line};
    return null;
  }
  const program = c => { const out = []; let seen = new Set(); for (const q of c.cmds) { if (!q.it) out.push(q); else if (!seen.has(q.it.line)) { seen.add(q.it.line); const L = c.loops.find(l => l.line === q.it.line); out.push({body: L.body, n: L.of, line: L.line}); } } return out; };
  const ASK = {
    long: ['עברתם את היעד', 'הרכב עבר את נקודת היעד. בדקו את המרחק שביקשתם ממנו לעבור.'], short: ['עוד קצת', 'הרכב עצר לפני המקום הנכון. כמה מטרים חסרים לו? אפשר למדוד לפי המשבצות במפה.'],
    dir: ['הפנייה לצד השני', 'הרכב הגיע לצומת הנכון, אבל המשיך לכיוון אחר. איזו פקודה השפיעה על כך?'], few: ['רק חלק מהמסלול', 'הרכב ביצע רק חלק מהמסלול. בדקו כמה פעמים הגוף צריך להתבצע.'], many: ['יותר מדי חזרות', 'הרכב המשיך לחזור גם אחרי שסיים. בדקו כמה פעמים הגוף צריך להתבצע.'],
    inside: ['בתוך הלולאה או מחוץ לה?', 'יש פקודה שמתבצעת שוב ושוב. האם היא צריכה להתבצע בכל חזרה או רק פעם אחת?'], outside: ['מה חוזר בכל פעם?', 'יש פקודה מחוץ ללולאה שהרכב צריך בכל חזרה. איזו?'],
    order: ['הסדר חשוב', 'כל הפקודות הנכונות כאן, אבל הסדר שלהן מוביל למקום אחר. מה הרכב צריך לעשות קודם?'], noturn: ['חסר שינוי כיוון', 'הרכב המשיך ישר במקום שבו המסלול פונה. מה חסר לו כדי לשנות כיוון?'],
    nofwd: ['חסר קטע נסיעה', 'הכיוון נכון, אבל קטע אחד של נסיעה חסר. זכרו: פנייה לא מקדמת את הרכב.'], extra: ['פקודה אחת יותר מדי', 'יש פקודה שהמסלול לא צריך. עקבו צעד אחר צעד ומצאו אותה.']};
  function judge(pl, lvl, c, obstacles = []) {
    const s = pl.segs[pl.segs.length - 1], fail = (head, text, o = {}) => ({ok: false, head, text, ...o});
    if (reached(pl, lvl)) {
      if (lvl.need && !c.loops.some(l => l.of > 1 && l.body.length > 1)) return fail('הגעתם! ועכשיו עם לולאה', 'המסלול נכון. כתבו אותו שוב כך שהקבוצה החוזרת תופיע פעם אחת, בתוך לולאה.', {soft: true, k: 'need'});
      return {ok: true, text: lvl.win || 'כל הכבוד! הרכב הגיע בדיוק ליעד.'};
    }
    const d = diagnose(program(c), lvl, obstacles), o = {k: d?.k, line: d?.line, got: pl.got.filter(Boolean).length};
    if (pl.crash) return fail(pl.crash === 'קצה העיר' ? 'הגעתם לקצה העיר' : 'עצירת חירום!', `${pl.crash === 'קצה העיר' ? 'הרכב הגיע לקצה העיר' : 'הרכב עצר לפני מכשול: ' + pl.crash}, בזמן שורה ${s.cmd.line + 1}.\n${d ? ASK[d.k][1] : 'ייתכן שהטעות התחילה בשורה מוקדמת יותר.'}`, {...o, cmd: s.cmd});
    if (d) return fail(...ASK[d.k], o);
    if (near(pl.end, lvl.goal) && !pl.got.every(Boolean)) return fail('הגעתם, אבל חסר משהו', pl.total ? 'הרכב ביעד, אבל לא עבר בכל הנקודות שבדרך. אילו נקודות נשארו?' : 'הרכב עוד לא יצא לדרך. המסלול חייב לעבור בכל הנקודות.', o);
    if (near(pl.end, lvl.goal)) return fail('מיקום נכון, כיוון אחר', 'הרכב חזר למקום, אבל הוא לא פונה לכיוון שבו התחיל. איזו פקודה חסרה?', o);
    if (o.got) return fail('חלק מהדרך כבר מאחוריכם', `הרכב הגיע ל-${o.got} מתוך ${pl.got.length} הנקודות בדרך. מה צריך לקרות אחרי הנקודה האחרונה?`, {...o, soft: true});
    if (pl.passed) return fail(...ASK.long, o);
    return fail('עוד לא ביעד', 'הרכב עצר במקום אחר. הריצו צעד אחר צעד ובדקו מתי הוא עוזב את הדרך הנכונה.', o);
  }

  /* ---------- מתכנן תנועה ----------
     מקבל את התוכנית המדויקת ומפיק רצף "מהלכים" חלק לתצוגה: קטע ישר, קשת, או סיבוב במקום.
     קשת נבחרת רק בהרצה רציפה, כשיש מקום לפניה ואחריה ואין מכשול בדרך. היא מתחילה r מטרים לפני הפינה
     ומסתיימת r מטרים אחריה, בדיוק על הקו ובדיוק ב-90 מעלות, ולכן נקודות הסיום של הפקודות לא משתנות. */
  const ACC = 4.6, DEC = 6, VMAX = 12.5, VTURN = 4.7, RAD = 4.4, TURN = 1.5;
  const unit = a => { const t = a * Math.PI / 180; return [Math.sin(t), Math.cos(t)]; };
  function arcFree(c, a, d, r, obstacles) {
    for (let k = 1; k < 8; k++) { const p = arcAt(c, a, d, r, k / 8), [ux, uy] = unit(p.a);
      for (const o of [-1.35, 0, 1.35]) { const x = p.x + ux * o, y = p.y + uy * o; if (obstacles.some(q => x > q.x0 - .9 && x < q.x1 + .9 && y > q.y0 - .9 && y < q.y1 + .9)) return false; } }
    return true;
  }
  // c הפינה, a כיוון הכניסה, d = 90 או 90-, k מ-0 עד 1
  function arcAt(c, a, d, r, k) {
    const [fx, fy] = vec(a), s = Math.sign(d), rx = fy * s, ry = -fx * s, t = k * Math.PI / 2;     // (rx,ry) הצד שאליו פונים
    return {x: c.x - fx * r + rx * r + (fx * Math.sin(t) - rx * Math.cos(t)) * r, y: c.y - fy * r + ry * r + (fy * Math.sin(t) - ry * Math.cos(t)) * r, a: a + d * k};
  }
  // פרופיל מהירות על קטע באורך n, ממהירות v0 למהירות v1. פונקציה סגורה של הזמן
  function speedProfile(n, v0, v1) {
    if (n < 1e-6) return {dur: 0, at: () => ({s: 0, v: v1, acc: 0})};
    let A = ACC, D = DEC; if (v0 > v1 && (v0 * v0 - v1 * v1) / (2 * D) > n) D = (v0 * v0 - v1 * v1) / (2 * n); if (v1 > v0 && (v1 * v1 - v0 * v0) / (2 * A) > n) A = (v1 * v1 - v0 * v0) / (2 * n);
    const vp = Math.min(Math.max(VMAX, v0, v1), Math.sqrt((2 * n * A * D + v0 * v0 * D + v1 * v1 * A) / (A + D))), t1 = Math.max(0, (vp - v0) / A), d1 = (vp + v0) / 2 * t1, t3 = Math.max(0, (vp - v1) / D), d3 = (vp + v1) / 2 * t3, t2 = Math.max(0, (n - d1 - d3) / vp), T = t1 + t2 + t3;
    return {dur: T, at: t => t <= 0 ? {s: 0, v: v0, acc: A} : t < t1 ? {s: v0 * t + A * t * t / 2, v: v0 + A * t, acc: A} : t < t1 + t2 ? {s: d1 + vp * (t - t1), v: vp, acc: 0}
      : t < T ? {s: n - v1 * (T - t) - D * (T - t) ** 2 / 2, v: v1 + D * (T - t), acc: -D} : {s: n, v: v1, acc: 0}};
  }
  // from: פקודה ראשונה, to: אחרונה (כולל), s0/v0: מרחק ומהירות נוכחיים בתוך הפקודה הראשונה
  function motion(pl, {from = 0, to = pl.segs.length - 1, s0 = 0, v0 = 0, smooth = true, obstacles = [], exact = []} = {}) {
    const S = pl.segs, fwd = q => q && q.cmd.type === 'fwd', G = [0]; S.forEach((q, i) => G.push(G[i] + q.len));
    const rad = {}, startOf = {}, room = i => S[i].len - (i === from ? s0 : 0);
    if (smooth) for (let i = from + 1; i < to; i++) { const a = S[i - 1], b = S[i], c = S[i + 1]; if (fwd(b) || !fwd(a) || !fwd(c) || a.crash) continue;
      if (exact.some(e => e && Math.hypot(e.x - b.from.x, e.y - b.from.y) < 1)) continue;      // בנקודת הדגל עוצרים בדיוק ומסתובבים במקום
      const shareA = rad[i - 2] ? room(i - 1) - rad[i - 2] : room(i - 1), more = i + 3 <= to && !fwd(S[i + 2]) && fwd(S[i + 3]) && !c.crash, r = Math.min(RAD, shareA, more ? c.len / 2 : c.len);
      if (r >= 3 && arcFree(b.from, b.from.a, b.cmd.d, r, obstacles)) rad[i] = r; }
    const M = [];
    for (let i = from; i <= to; i++) { const q = S[i];
      if (fwd(q)) { const a = i === from ? s0 : rad[i - 1] || 0, b = q.len - (rad[i + 1] || 0); M.push({kind: 'line', i, a, b, want: (q.crash ? q.cmd.n : b) - a, end: !rad[i + 1]}); }
      else M.push(rad[i] ? {kind: 'arc', i, r: rad[i], end: true} : {kind: 'spin', i, end: true}); }
    // מהירות בגבולות: מעבר קדימה ואחורה, כמו במכונת CNC
    const lim = M.map((m, k) => { const n = M[k + 1]; return !n || m.kind === 'spin' || n.kind === 'spin' ? 0 : m.kind === 'arc' || n.kind === 'arc' ? VTURN : VMAX; }), len = m => m.kind === 'line' ? m.want : m.kind === 'arc' ? m.r * Math.PI / 2 : 0;
    for (let k = M.length - 2; k >= 0; k--) if (M[k + 1].kind === 'line') lim[k] = Math.min(lim[k], Math.sqrt((lim[k + 1] ?? 0) ** 2 + 2 * DEC * len(M[k + 1])));
    let v = v0; M.forEach((m, k) => { m.v0 = v; if (m.kind === 'line') lim[k] = Math.min(lim[k], Math.sqrt(v * v + 2 * ACC * len(m))); m.v1 = lim[k]; v = m.v1; });
    for (const m of M) { const q = S[m.i], f = q.from;
      if (m.kind === 'line') { const pr = speedProfile(m.want, m.v0, m.v1), [dx, dy] = vec(f.a), cut = m.b - m.a; let dur = pr.dur;
        if (q.crash) { let lo = 0, hi = pr.dur; for (let k = 0; k < 45; k++) { const t = (lo + hi) / 2; pr.at(t).s < cut ? lo = t : hi = t; } dur = Math.max(.02, hi); }
        m.dur = dur; m.at = t => { const r = pr.at(Math.min(t, dur)), s = t >= dur ? m.b : m.a + Math.min(r.s, cut); return {x: f.x + dx * s, y: f.y + dy * s, a: f.a, v: r.v, acc: r.acc, steer: 0, s, g: G[m.i] + s, odo: r.s}; }; }
      else if (m.kind === 'arc') { const L = len(m), w = Math.max(1, (m.v0 + m.v1) / 2), D = Math.sign(q.cmd.d); m.dur = L / w; m.at = t => { const k = Math.min(1, t / m.dur), p = arcAt(f, f.a, q.cmd.d, m.r, k); return {...p, v: w, acc: 0, steer: D * Math.min(1, Math.min(k, 1 - k) * 7), s: 0, g: G[m.i] - m.r + 2 * m.r * k, odo: L * k}; }; }
      else { m.dur = TURN; m.at = t => { const k = Math.min(1, t / TURN), e = k * k * k * (k * (6 * k - 15) + 10); return {x: f.x, y: f.y, a: f.a + q.cmd.d * e, v: 0, acc: 0, steer: Math.sign(q.cmd.d) * Math.min(1, Math.min(k, 1 - k) * 5), s: 0, g: G[m.i], odo: 0, spin: true}; }; } }
    return M;
  }
  return {parse, compile, plan, judge, reached, diagnose, program, motion, dirIx, vec, num, CAR, BOUNDS};
})();
if (typeof module !== 'undefined') module.exports = Logic;
