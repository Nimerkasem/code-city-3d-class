/* העיר: נתוני מפה, מכשולים ובניית הגאומטריה. x = מזרח, y = צפון, 1 יחידה = 1 מטר */
const City = (() => {
  const {rnd, R, pick} = Tex, obstacles = [], builds = [], slabs = [], lots = [], near = (x, y, m) => (Math.hypot(x - 142, y - 160) < m + 6) || V.some(v => Math.abs(x - v) < m) || H.some(h => Math.abs(y - h) < m);
  const obs = (x0, y0, x1, y1, name, h = 1) => obstacles.push({x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), name, h});

  /* ---------- מפה ---------- */
  const V = [30, 130], H = [110, 210], RB = [28.25, 108.25];      // נתיבי הנסיעה; מרכז הכיכר
  const X0 = -70, X1 = 235, Y0 = -80, Y1 = 330;
  // פינה קעורה סביב הכיכר
  const bite = (ax, ay, bx, by, r) => { let a = Math.atan2(ay - RB[1], ax - RB[0]), b = Math.atan2(by - RB[1], bx - RB[0]); let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Array.from({length: 13}, (_, i) => [RB[0] + Math.cos(a + d * i / 12) * r, RB[1] + Math.sin(a + d * i / 12) * r]); };
  const Br = 10.2, c0 = v => Math.sqrt(Br * Br - v * v);
  const QY0 = 150, QY1 = 170;          // ריבוע השכונה של שלבים 8 עד 12
  // קווי גוש: [x,y,רדיוס]
  const yU = 211.75, yD = 204.75, W = 24.75, E = 34.15;
  slabs.push(
    [[X0, Y0], [W, Y0], ...bite(W, RB[1] - c0(3.5), RB[0] - c0(3.5), 104.75, Br), [X0, 104.75]],
    [[E, Y0], [W + 100, Y0], [W + 100, 104.75, 3.5], ...bite(RB[0] + c0(3.5), 104.75, E, RB[1] - c0(5.9), Br)],
    [[E + 100, Y0], [X1, Y0], [X1, 104.75], [E + 100, 104.75, 3.5]],
    [[X0, 111.75], ...bite(RB[0] - c0(3.5), 111.75, W, RB[1] + c0(3.5), Br), [W, yD, 3.5], [X0, yD]],
    [[E, yD, 3.5], ...bite(E, RB[1] + c0(5.9), RB[0] + c0(3.5), 111.75, Br), [W + 100, 111.75, 3.5], [W + 100, yD, 3.5]],
    [[E + 100, 111.75, 3.5], [X1, 111.75], [X1, yD], [E + 100, yD, 3.5], [E + 100, QY1 + 3.6, 3], [153.6, QY1 + 3.6, 5], [153.6, QY0 - 3.6, 5], [E + 100, QY0 - 3.6, 3]],
    [[E + 100, QY0 + 3.4, 1.6], [146.5, QY0 + 3.4, 1.6], [146.5, QY1 - 3.4, 1.6], [E + 100, QY1 - 3.4, 1.6]],
    ...[0, 100].map(o => [[o ? E : X0, yU, o ? 3.5 : 0], [17.25 + o, yU, 3], [17.25 + o, 218, 1], [11.5 + o, 218, 1], [11.5 + o, 238, 1], [22.75 + o, 238, 1], [22.75 + o, yU, .9], [W + o, yU, .9], [W + o, Y1], [o ? E : X0, Y1]]),
    [[E + 100, yU, 3.5], [X1, yU], [X1, Y1], [E + 100, Y1]]);
  const up = o => [[o ? 36.6 : X0, 214.3], [14.6 + o, 214.3], [14.6 + o, 216], [9.2 + o, 216], [9.2 + o, 240.4], [22.3 + o, 240.4], [22.3 + o, Y1], [o ? 36.6 : X0, Y1]];
  lots.push([[X0, Y0], [22.3, Y0], [22.3, 92], [12, 102.3], [X0, 102.3]], [[36.6, Y0], [122.3, Y0], [122.3, 102.3], [45, 102.3], [36.6, 94]], [[136.6, Y0], [X1, Y0], [X1, 102.3], [136.6, 102.3]],
    [[X0, 114.2], [12, 114.2], [22.3, 124.5], [22.3, 202.3], [X0, 202.3]], [[45, 114.2], [122.3, 114.2], [122.3, 202.3], [36.6, 202.3], [36.6, 122.6]], [[136.6, 114.2], [X1, 114.2], [X1, 202.3], [136.6, 202.3], [136.6, 176], [156, 176], [156, 144], [136.6, 144]], [[135.6, 154.8], [145.1, 154.8], [145.1, 165.2], [135.6, 165.2]],
    up(0), up(100), [[136.6, 214.3], [X1, 214.3], [X1, Y1], [136.6, Y1]]);
  function round(pts) {
    const out = [], n = pts.length;
    pts.forEach((p, i) => { const r = p[2] || 0; if (!r) return out.push([p[0], p[1]]); const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], un = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, u = un(a), v = un(b);
      for (let k = 0; k <= 6; k++) { const t = k / 6, s = 1 - t; out.push([p[0] + u[0] * r * s * s + v[0] * r * t * t, p[1] + u[1] * r * s * s + v[1] * r * t * t]); } });
    return out;
  }
  const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  const ccw = p => area(p) < 0 ? [...p].reverse() : p;
  const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const SL = slabs.map(s => ccw(round(s))), LT = lots.map(ccw);

  /* ---------- צובר גאומטריה: רשת אחת לכל חומר ---------- */
  const batch = {}, v3 = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color(), CH = 80;
  const B = (m, x, z) => batch[m + '|' + Math.floor((x + 90) / CH) + ',' + Math.floor(z / CH)] ??= {m, p: [], n: [], u: [], c: []};
  function put(mat, geo, m, color = '#fff') {
    const g = geo.index ? geo.toNonIndexed() : geo, e = m.elements, b = B(mat, e[12], e[14]), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; col.set(color); nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.n.push(v3.x, v3.y, v3.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); b.c.push(col.r, col.g, col.b); }
  }
  const T = (x, h, y, a = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, h, -y), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, Math.PI - a * Math.PI / 180, rz, 'YXZ')), new THREE.Vector3(s, s, s));   // Z+ מקומי פונה למצפן a
  const cache = {}, once = (k, f) => { if (!cache[k]) { const g = f(); cache[k] = g.index ? g.toNonIndexed() : g; } return cache[k]; };
  function box(mat, w, h, d, m, color, tile) {
    if (!tile) { const g = once('box', () => new THREE.BoxGeometry(1, 1, 1)); return put(mat, g, m.clone().multiply(new THREE.Matrix4().makeScale(w, h, d)), color); }
    const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, [tx, ty] = tile;
    for (let i = 0; i < 24; i++) { const f = i >> 2, a = f < 2 ? d : w, b = f === 2 || f === 3 ? d : h; u.setXY(i, u.getX(i) * (tile[2] ? Math.max(1, Math.round(a / tx)) : a / tx), u.getY(i) * b / ty); }
    put(mat, g, m, color);
  }
  const cyl = (mat, r0, r1, h, m, color, n = 10) => put(mat, once('c' + n + (r0 / r1).toFixed(2), () => new THREE.CylinderGeometry(r0 / r1, 1, 1, n)), m.clone().multiply(new THREE.Matrix4().makeScale(r1, h, r1)), color);
  function poly(mat, pts, h, tile, color) { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / tile, u.getY(i) / tile); put(mat, g, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, h, 0), color); }
  const rect = (mat, x0, y0, x1, y1, h, tile, color) => poly(mat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], h, tile, color);
  function quad(mat, a, b, c, d, n, color, uv = [0, 0, 1, 0, 1, 1, 0, 1]) { const q = B(mat, a[0], a[2]); col.set(color); [a, b, c, a, c, d].forEach((p, i) => { q.p.push(...p); q.n.push(...n); const k = [0, 1, 2, 0, 2, 3][i]; q.u.push(uv[k * 2], uv[k * 2 + 1]); q.c.push(col.r, col.g, col.b); }); }

  /* ---------- קרקע ---------- */
  function ground() {
    for (let x = X0; x < X1; x += 61) for (let y = Y0; y < Y1; y += 82) rect('asphalt', x, y, Math.min(X1, x + 61), Math.min(Y1, y + 82), 0, 6);
    for (const v of V) { rect('asphalt', v - 5.25, Y1, v + 4.15, 520, 0, 6); rect('asphalt', v - 5.25, -260, v + 4.15, Y0, 0, 6); }
    for (const h of H) { rect('asphalt', X1, h - 5.25, 420, h + 1.75, 0, 6); rect('asphalt', -260, h - 5.25, X0, h + 1.75, 0, 6); }
    SL.forEach(p => { poly('paver', p, .14, 1.6); kerb(p); });
    LT.forEach(p => poly('grass', p, .17, 3));
  }
  function kerb(p) {
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01 || (a[0] === b[0] && (a[0] === X0 || a[0] === X1)) || (a[1] === b[1] && (a[1] === Y0 || a[1] === Y1))) return;
      const n = Math.max(1, Math.round(l / 1.1)), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, ox = uy, oy = -ux;       // החוצה
      for (let k = 0; k < n; k++) { const q = t => [a[0] + ux * t, a[1] + uy * t], s = q(l * k / n), e = q(l * (k + 1) / n), mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2;
        const cross = Math.min(...V.map(v => Math.abs(mx - v + 1))) < 16 && Math.min(...H.map(h => Math.abs(my - h + 1.7))) < 16;
        const c = k % 2 && l > 3 ? (cross ? '#b23a31' : '#3f6fa3') : '#dcd9d0', w = .17, f = r => r[0], g = r => -r[1];
        quad('plain', [f(s), 0, g(s)], [f(e), 0, g(e)], [f(e), .16, g(e)], [f(s), .16, g(s)], [ox, 0, -oy], c);
        quad('plain', [f(s), .16, g(s)], [f(e), .16, g(e)], [f(e) - ox * w, .16, g(e) + oy * w], [f(s) - ox * w, .16, g(s) + oy * w], [0, 1, 0], c); } });
  }
  function ramps() { const R_ = (x, y, a) => { const M = T(x, 0, y, a), g = once('ramp', () => { const v = [[-1.3, .008, .85], [1.3, .008, .85], [1.05, .165, 0], [-1.05, .165, 0]], b = new THREE.BufferGeometry(), p = [], q = (i, j, k) => p.push(...v[i], ...v[j], ...v[k]); q(0, 1, 2); q(0, 2, 3); p.push(-1.3, .008, .85, -1.05, .165, 0, -1.3, .008, 0, 1.3, .008, .85, 1.3, .008, 0, 1.05, .165, 0); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); b.computeVertexNormals(); return b; }); put('plain', g, M, '#c9c4b8'); box('plain', 2.1, .02, .6, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, .165, -.55)), '#e0b52a'); };
    for (const [v, h] of [[30, 210], [130, 110], [130, 210]]) for (const y of [h - 9.9, h + 6.3]) { if (!(v !== 130 && 0)) { R_(v - 5.25, y, 90); R_(v + 4.15, y, 270); } } for (const y of [91.5, 125.5]) { R_(24.75, y, 90); R_(34.15, y, 270); } }
  const paint = (x0, y0, x1, y1, c = '#eceae4', h = .012) => rect('mark', x0, y0, x1, y1, h, 1, c);
  function markings() {
    const skipV = (v, y) => (v === 130 && y > QY0 - 8 && y < QY1 + 6) || H.some(h => y > h - 13 && y < h + 9.5) || (v === 30 && Math.abs(y - 108) < 18), skipH = x => V.some(v => x > v - 14 && x < v + 11) || Math.abs(x - 28) < 18;
    for (const v of V) { for (let y = -250; y < 510; y += 6) if (!skipV(v, y) && !skipV(v, y + 3)) paint(v - 1.82, y, v - 1.68, y + 3);
      for (let y = -250; y < 510; y += 6) if (!skipV(v, y) && !skipV(v, y + 6)) paint(v - 5.05, y, v - 4.95, y + 6);
      for (let y = Y0; y < Y1; y += 6) if (!skipV(v, y) && !skipV(v, y + 6)) paint(v + 1.82, y, v + 1.94, y + 4.6); }
    for (const h of H) for (let x = -250; x < 415; x += 6) if (!skipH(x) && !skipH(x + 3)) paint(x, h - 1.82, x + 3, h - 1.68);
    const zV = (v, y) => { for (let x = v - 5; x < v + 3.9; x += 1) paint(x, y, x + .52, y + 3); }, zH = (x, h) => { for (let y = h - 5; y < h + 1.4; y += 1) paint(x, y, x + 3, y + .52); };
    for (const [v, h] of [[30, 210], [130, 110], [130, 210]]) { zV(v, h - 11.4); zV(v, h + 4.8); zH(v + 7.2, h); paint(v - 1.6, h - 12.4, v + 1.7, h - 12); paint(v - 5.1, h + 8.3, v - 1.9, h + 8.7); paint(v + 10.8, h - 1.6, v + 11.2, h + 1.6); }
    zV(30, 90); zV(30, 124); zH(8, 110); zH(47, 110);
    const arrow = (x, y, a) => { const m = T(x, .013, y, a); const g = once('arr', () => { const s = new THREE.Shape(); [[-.09, 0], [.09, 0], [.09, 2.1], [.42, 2.1], [0, 3.5], [-.42, 2.1], [-.09, 2.1]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI); }); put('mark', g, m, '#eceae4'); };
    for (const [x, y] of [[30, 72], [30, 172], [130, 70], [130, 186], [30, 246], [130, 246]]) arrow(x, y, 0); for (const [x, y] of [[26.5, 80], [26.5, 180], [126.5, 80], [126.5, 184]]) arrow(x, y, 180); arrow(82, 110, -90); arrow(74, 106.5, 90);
    // מפרצי חניה ליד היעדים של שלבים 3 ו-4
    for (const o of [0, 100]) { for (let y = 219; y <= 237.2; y += 2.6) paint(11.7 + o, y, 16.6 + o, y + .1); paint(17.3 + o, 212.5, 17.4 + o, 217, '#e6e3da'); }
    // ריבוע השכונה: קווי אמצע מקווקווים בצלעות
    for (let x = 135; x < 146; x += 3.2) for (const y of [QY0, QY1]) paint(x, y + 1.9 * (y === QY0 ? 1 : -1) - .05, x + 1.6, y + 1.9 * (y === QY0 ? 1 : -1) + .05); for (let y = 155; y < 165; y += 3.2) paint(148.05, y, 148.15, y + 1.6);
    // טבעת הכיכר
    for (let k = 0; k < 40; k++) { const a = k / 40 * 2 * Math.PI, b = a + .08, q = (t, r) => [RB[0] + Math.cos(t) * r, RB[1] + Math.sin(t) * r]; poly('mark', [q(a, 4.65), q(b, 4.65), q(b, 4.8), q(a, 4.8)].reverse(), .012, 1, '#eceae4'); }
  }

  // פסי האטה: ההגבהה עצמה נראית בעולם, והרכב מתרומם עליה מעט. אין לה השפעה על המסלול
  const BUMPS = [[30, 76], [30, 100], [130, 64], [130, 128], [30, 262], [130, 262]];
  const bumpAt = (x, y) => { let h = 0; for (const [bx, by] of BUMPS) if (x > bx - 5.2 && x < bx + 4.1) { const d = Math.abs(y - by); if (d < 1.9) h = Math.max(h, .075 * (1 + Math.cos(d / 1.9 * Math.PI)) / 2); } return h; };
  function surface() {
    const decal = (i, x, y, w, d, a = 0, c = '#fff') => { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (i % 4 + .01 + u.getX(k) * .98) / 4, 1 - ((i >> 2) + 1 - (.01 + u.getY(k) * .98)) / 2); put('decal', g, T(x, .008, y, a), c); };
    for (const [bx, by] of BUMPS) { const n = 8, W0 = bx - 5.1, W1 = bx + 4.0, hh = t => .075 * (1 + Math.cos(t * Math.PI)) / 2; for (let k = -n; k < n; k++) { const a = k / n, b = (k + 1) / n, ya = by + a * 1.9, yb = by + b * 1.9, ha = hh(a) + .004, hb = hh(b) + .004; const s = [0, 1, 0]; quad('asphalt', [W0, ha, -ya], [W1, ha, -ya], [W1, hb, -yb], [W0, hb, -yb], s, '#c9bdb4', [W0 / 6, ya / 6, W1 / 6, ya / 6, W1 / 6, yb / 6, W0 / 6, yb / 6]); if (k % 4 === -2 || k % 4 === 2 || k % 4 === -1 || k % 4 === 3) for (let x = W0 + .1; x < W1 - .4; x += 1) quad('mark', [x, ha + .003, -ya], [x + .5, ha + .003, -ya], [x + .5, hb + .003, -yb], [x, hb + .003, -yb], s, '#e6c25a', [x, ya, x + .5, ya, x + .5, yb, x, yb]); } }
    for (const v of V) for (let y = -70; y < 320; y += R(16, 27)) { if (nearJ(v, y, 12)) continue; decal(0, v - .1 + pick([-3.5, .1]) + R(-.2, .2), y, .95, .95, R(0, 360)); if (rnd() < .6) decal(1, v + 3.75, y + 6, .95, .62, 90); if (rnd() < .5) decal(1, v - 4.8, y + 9, .95, .62, 90); if (rnd() < .55) decal(2, v + R(-4, 1), y + 11, R(1.6, 2.8), R(1.4, 3.4)); if (rnd() < .35) decal(6, v + R(-4, 3), y + 4, 2.4, 3.6, 0, '#8a8a8a'); if (rnd() < .4) decal(7, v + R(-3.6, -1.2), y + 13, 1.1, 1.1, 90); }
    for (const h of H) for (let x = -60; x < 225; x += R(17, 30)) { if (nearJ(x, h, 12)) continue; decal(0, x, h - .2 + pick([-3.4, 0]), .95, .95, R(0, 360)); if (rnd() < .6) decal(1, x + 7, h + 1.35, .95, .62); if (rnd() < .5) decal(2, x + 10, h + R(-4, 0), R(2, 3.4), R(1.4, 2.4)); if (rnd() < .5) decal(6, x + 4, h + R(-4, 1), 2.4, 3.2, 90); }
    for (const v of V) for (const y of [198, 100, 85, 246]) decal(4, v + R(-.1, .1), y, 2.9, 7); for (let k = 0; k < 60; k++) { const v = pick(V), y = R(-60, 315); decal(rnd() < .5 ? 3 : 5, v + pick([3.1, 3.3, -4.9, 0]), y, 1.7, 1.7, R(0, 360)); }
    for (const o of [0, 100]) { decal(3, 14 + o, 223, 1.6, 1.6); decal(0, 20.6 + o, 225, .95, .95, 20); decal(6, 19.2 + o, 217, 2.4, 3.6); decal(1, 22.3 + o, 233, .95, .62, 90); decal(2, 18.5 + o, 236.5, 2.6, 2); }
  }

  /* ---------- מבנים ---------- */
  function place(x, y, a, kind) { const w = kind.w, d = kind.d, flip = Math.abs(a) % 180 === 90, hx = (flip ? d : w) / 2, hy = (flip ? w : d) / 2, r = {x, y, a, ...kind, x0: x - hx, x1: x + hx, y0: y - hy, y1: y + hy};
    const m = 1.8, lot = LT.find(l => [[r.x0 - m, r.y0 - m], [r.x1 + m, r.y0 - m], [r.x1 + m, r.y1 + m], [r.x0 - m, r.y1 + m]].every(p => inside(p[0], p[1], l)));
    if (!lot || lot.some(p => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1) || builds.some(q => q.x0 - 4 < r.x1 && q.x1 + 4 > r.x0 && q.y0 - 4 < r.y1 && q.y1 + 4 > r.y0)) return false;
    builds.push(r); return true; }
  const STONE = ['#efe9dc', '#e6e2d8', '#f6f2e8', '#ebe0cc'], PLAS = ['#f4f0e6', '#efe2c8', '#ead9b9', '#e8d2bd', '#f2ede0', '#dfe0d6'];
  const skin = () => rnd() < .55 ? {wall: 'stone', c: pick(STONE)} : {wall: 'plaster', c: pick(PLAS)};
  const apt = () => ({type: 'apt', w: pick([13.2, 16.5, 19.8]), d: 11.6, fl: pick([2, 3, 3, 3]), ...skin()}), house = () => ({type: 'house', w: pick([9.9, 13.2]), d: 9.9, fl: pick([1, 2, 2]), hip: rnd() < .68, ...skin()});
  // ציוני דרך בעלי מקום קבוע. שמורים מראש כדי שלא ייבנה עליהם בית
  const MARK = {school: [49, 141, 30, 15], site: [146.5, 86, 14, 13], mosque: [88, 158, 20, 20], church: [74, 262, 13, 24], fuel: [142, 184.5, 15, 12]};
  function plot() {
    for (const k in MARK) { const [x, y, w, d] = MARK[k]; builds.push({mark: k, x, y, a: 0, w, d, x0: x - w / 2, x1: x + w / 2, y0: y - d / 2, y1: y + d / 2}); }
    place(46.4, 62, 270, {type: 'apt', w: 16.5, d: 11.6, fl: 2, shopF: 3, wall: 'stone', c: '#efe9dc'}); place(12.5, 66, 90, {type: 'apt', w: 13.2, d: 11.6, fl: 2, shopF: 1, wall: 'plaster', c: '#f4f0e6'}); place(152, 122, 180, {type: 'apt', w: 16.5, d: 11.6, fl: 2, shopF: 0, wall: 'stone', c: '#f6f2e8'}); place(16, 90, 90, {type: 'apt', w: 9.9, d: 9.9, fl: 1, shopF: 2, wall: 'plaster', c: '#efe2c8'});
    for (const [x, a] of [[22.3, 90], [36.6, 270], [122.3, 90], [136.6, 270]]) for (let y = -70; y < 325; y += 3) { const k = rnd() < .62 ? apt() : house(), s = a === 90 ? -1 : 1; place(x + s * (k.d / 2 + 4), y, a, k); }
    for (const [y, a] of [[102.3, 0], [114.2, 180], [202.3, 0], [214.3, 180]]) for (let x = -60; x < 228; x += 3) { const k = rnd() < .3 ? apt() : house(), s = a === 0 ? -1 : 1; place(x, y + s * (k.d / 2 + 4), a, k); }
    for (const o of [0, 100]) for (let y = 224; y < 240; y += 3) place(1.5 + o, y, 90, apt());
    for (let x = -58; x < 226; x += 9) for (let y = -70; y < 322; y += 9) if (rnd() < .55) place(x, y, pick([0, 90, 180, 270]), house());
  }
  function building(b) {
    const M = T(b.x, .1, b.y, b.a), {w, d} = b, H3 = 3.1, h = b.fl * H3, L = b.wall === 'stone' ? 2 : 2.4, det = near(b.x, b.y, 34);
    const at = (x, y, z, rx = 0, ry = 0, rz = 0) => M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const trim = b.wall === 'stone' ? '#f6ecd6' : pick(['#fbf8ef', '#e9dfca', '#cfc6b2']), slab = '#e3dccd';
    obs(b.x0, b.y0, b.x1, b.y1, 'בניין', h); box(b.wall, w, h, d, at(0, h / 2, 0), b.c, [L, L]);
    box('plain', w + .14, .55, d + .14, at(0, .27, 0), '#b8a98d'); for (let f = 1; f < b.fl; f++) box('plain', w + .1, .16, d + .1, at(0, f * H3, 0), trim);
    // ארבע חזיתות: מסגרת מקומית לכל קיר, Z+ החוצה
    const shop = b.shopF ?? (b.type === 'apt' && near(b.x, b.y, 24) && rnd() < .5 ? Math.floor(rnd() * 8) : -1); b.shop = shop;
    for (const [ry, len, off, side] of [[0, w, d / 2, 0], [Math.PI / 2, d, w / 2, 1], [Math.PI, w, d / 2, 2], [-Math.PI / 2, d, w / 2, 3]]) { const F = at(0, 0, 0, 0, ry, 0).multiply(new THREE.Matrix4().makeTranslation(0, 0, off)); face(F, len, side); }
    function face(F, len, side) { const A = (x, y, z, rx = 0, ry = 0, rz = 0) => F.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))), n = Math.round(len / 3.3), st = len / n, front = side === 0, door = front ? Math.floor(n / 2) : -1;
      const bal = new Set(); if (front) for (let i = 0; i < n; i++) if (b.type === 'apt' ? i % 3 !== 1 || rnd() < .3 : rnd() < .4) bal.add(i);
      for (let f = 0; f < b.fl; f++) for (let i = 0; i < n; i++) { const x = (i + .5) * st - len / 2, y = f * H3;
        if (f === 0 && front && shop >= 0 && i !== door) { shopFront(A, x, st, i); continue; }
        if (f === 0 && i === door) { entrance(A, x); continue; }
        if (!front && rnd() < .22) { if (det && rnd() < .5) ac(A(x, y + 1.6, .02)); continue; }
        if (f > 0 && bal.has(i)) { balcony(A, x, y, st); continue; }
        const ww = side % 2 ? 1.05 : 1.35, wh = 1.35, arch = b.wall === 'stone' && b.type === 'house' && front; pane(A, x, y + 1.02, ww, wh, Math.floor(rnd() * 8), arch);
        if (det && rnd() < (front ? .1 : .34)) ac(A(x + st / 2 - .1, y + .55, .02)); } }
    function pane(A, x, y, ww, wh, cell, arch) { const g = once('win' + cell, () => { const q = new THREE.PlaneGeometry(1, 1), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (cell % 4 + .004 + u.getX(k) * .992) / 4, 1 - ((cell >> 2) + 1 - (.004 + u.getY(k) * .992)) / 4); return q; }); put('win', g, A(x, y + wh / 2, .025).multiply(new THREE.Matrix4().makeScale(ww, wh, 1)));
      if (!det) { box('plain', ww + .3, wh + .3, .02, A(x, y + wh / 2, .008), trim); return; }
      for (const s of [-1, 1]) box('plain', .15, wh, .13, A(x + s * (ww / 2 + .07), y + wh / 2, .04), trim); box('plain', ww + .52, .09, .26, A(x, y - .05, .1), trim);
      if (arch) { const g2 = once('arch' + ww, () => { const s = new THREE.Shape(), r = ww / 2; s.absarc(0, 0, r + .16, 0, Math.PI); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); return new THREE.ExtrudeGeometry(s, {depth: .13, bevelEnabled: false, curveSegments: 12}); }), g3 = once('fan' + ww, () => new THREE.CircleGeometry(ww / 2, 14, 0, Math.PI)); put('plain', g2, A(x, y + wh, -.02), trim); put('plain', g3, A(x, y + wh, .025), '#7d95a4'); }
      else box('plain', ww + .30, .2, .15, A(x, y + wh + .1, .045), trim); }
    function rail(A, x, y, z, len, ry) { const g = new THREE.PlaneGeometry(len, .95), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, u.getX(k) * len / 2, .5 + u.getY(k) * .5); put('iron', g, A(x, y + .475, z, 0, ry)); box('plain', len, .05, .07, A(x, y + .96, z, 0, ry), '#4a4d50'); }
    function balcony(A, x, y, st) { const W2 = st - .35, D = 1.45; pane(A, x, y + .1, 1.9, 2.2, 8 + Math.floor(rnd() * 4)); box('plain', W2, .17, D, A(x, y + .02, D / 2), slab); const k = b.bal ??= rnd() < .55 ? 0 : 1;
      if (k === 0) { rail(A, x, y + .1, D - .05, W2, 0); if (det) for (const s of [-1, 1]) rail(A, x + s * (W2 / 2 - .04), y + .1, D / 2, D - .1, Math.PI / 2); } else { box(b.wall, W2, .95, .14, A(x, y + .57, D - .07), b.c, [L, L]); for (const s of [-1, 1]) box(b.wall, .14, .95, D - .14, A(x + s * (W2 / 2 - .07), y + .57, D / 2 - .07), b.c, [L, L]); box('plain', W2 + .1, .06, .22, A(x, y + 1.07, D - .07), trim); }
      if (det) { if (rnd() < .45) for (let q = 0; q < 2 + rnd() * 2; q++) { const m = A(x + R(-W2 / 2 + .3, W2 / 2 - .3), y + .95, D - .16); Props.add(rnd() < .55 ? 'bloom' : 'bush1', m.multiply(new THREE.Matrix4().makeScale(.42, .5, .42))); } if (rnd() < .3) { box('plain', W2, .04, 1.5, A(x, y + 2.72, .78, .16), pick(['#d8c49c', '#b7683f', '#6f8a72'])); } if (rnd() < .35) ac(A(x - W2 / 2 + .55, y + .16, .02)); } }
    function entrance(A, x) { box('plain', 1.25, 2.25, .1, A(x, 1.2, .03), pick(['#5a3a24', '#3f5a63', '#6b4a2d', '#37424a'])); for (const s of [-1, 1]) box('plain', .2, 2.4, .2, A(x + s * .74, 1.2, .07), trim); box('plain', 1.75, .24, .22, A(x, 2.5, .08), trim); box('plain', .05, .22, .05, A(x + .45, 1.15, .1), '#c9b37a'); box('plain', 2.1, .16, 1.1, A(x, .06, .5), '#cfc4ae'); box('plain', 2.2, .1, 1.15, A(x, 2.78, .55), slab); if (det) for (const s of [-1, 1]) Props.add('rosemary', A(x + s * 1.05, .3, .75), '#fff'); }
    function shopFront(A, x, st, i) { const W2 = st - .3; pane(A, x, .35, W2, 2.05, 12 + (i + shop) % 4); const g = once('sgn' + shop, () => { const q = new THREE.PlaneGeometry(1, 1), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, 1 - (shop + 1 - u.getY(k)) / 8); return q; }); box('plain', W2 + .1, .56, .16, A(x, 2.83, .08), '#26282a'); put('shop', g, A(x, 2.83, .165).multiply(new THREE.Matrix4().makeScale(W2, .46, 1)));
      const a = once('awn', () => { const q = new THREE.PlaneGeometry(1, 1), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, u.getX(k) * 2.5); return q; }); put('awning', a, A(x, 2.32, .62, -1.08).multiply(new THREE.Matrix4().makeScale(W2, 1.3, 1))); if (rnd() < .6) { box('m_crate', .55, .3, .4, A(x + R(-.8, .8), .32, .5), '#a07a4a'); box('plain', .45, .1, .32, A(x, .5, .5), pick(['#d0632a', '#c9a227', '#7ba03f', '#b5342c'])); } }
    function ac(m) { Props.add('ac', m); }
    if (b.type === 'apt' || !b.hip) {
      box('plain', w - .2, .1, d - .2, at(0, h + .05, 0), '#d8d6ce'); for (const s of [-1, 1]) { box(b.wall, w + .1, .8, .22, at(0, h + .35, s * (d / 2 - .06)), b.c, [L, L]); box(b.wall, .22, .8, d - .3, at(s * (w / 2 - .06), h + .35, 0), b.c, [L, L]); box('plain', w + .24, .08, .34, at(0, h + .78, s * (d / 2 - .06)), trim); box('plain', .34, .08, d + .2, at(s * (w / 2 - .06), h + .78, 0), trim); }
      const nh = b.type === 'apt' ? 2 + Math.floor(rnd() * 2) : 1; for (let k = 0; k < nh; k++) Props.add('heater', at(-w / 2 + 1.9 + k * 2.4, h + .1, -1.2));
      if (rnd() < .5) for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) { box('pv', 1.02, .05, 1.7, at(w / 2 - 1.7 - k * 1.1, h + .75, d / 2 - 2 - q * 2.3, .45), '#132743'); box('metal', .04, .7, .04, at(w / 2 - 1.7 - k * 1.1, h + .4, d / 2 - 2.6 - q * 2.3), '#9a9da0'); }
      if (b.type === 'apt') { box(b.wall, 2.8, 2.3, 3, at(w / 2 - 2.4, h + 1.1, -d / 2 + 2.2), b.c, [L, L]); box('plain', 3, .12, 3.2, at(w / 2 - 2.4, h + 2.3, -d / 2 + 2.2), trim); }
      cyl('metal', .02, .025, 2.4, at(-w / 2 + .8, h + 1.3, -d / 2 + 1), '#999', 5); put('plain', once('dish', () => new THREE.SphereGeometry(.42, 12, 6, 0, 6.3, 0, .9)), at(-w / 2 + .8, h + 1.7, -d / 2 + 1.1, 2.2), '#e3e3e0'); for (const s of [0, 1]) if (rnd() < .5) cyl('plain', .52, .55, 1.25, at(w / 2 - 2.9 + s * 1.2, h + 2.95, -d / 2 + 2.2), '#23272a', 14);
    } else {
      const o = .55, rh = 2.1, W2 = w / 2 + o, D2 = d / 2 + o, rg = Math.max(.3, W2 - D2), q = (x, y, z) => { const p = new THREE.Vector3(x, h + y, z).applyMatrix4(M); return [p.x, p.y, p.z]; }, nv = (x, y, z) => { const p = new THREE.Vector3(x, y, z).normalize().transformDirection(M); return [p.x, p.y, p.z]; }, k = 1.8;
      const sl = Math.hypot(D2, rh) / k, u = W2 * 2 / k, u2 = D2 * 2 / k, i0 = (W2 - rg) / k, sx = Math.hypot(W2 - rg, rh) / k;
      quad('tiles', q(-W2, 0, D2), q(W2, 0, D2), q(rg, rh, 0), q(-rg, rh, 0), nv(0, D2, rh), '#fff', [0, 0, u, 0, u - i0, sl, i0, sl]); quad('tiles', q(W2, 0, -D2), q(-W2, 0, -D2), q(-rg, rh, 0), q(rg, rh, 0), nv(0, D2, -rh), '#fff', [0, 0, u, 0, u - i0, sl, i0, sl]);
      for (const s of [1, -1]) quad('tiles', q(s * W2, 0, s * D2), q(s * W2, 0, -s * D2), q(s * rg, rh, 0), q(s * rg, rh, 0), nv(s * rh, W2 - rg, 0), '#fff', [0, 0, u2, 0, u2 / 2, sx, u2 / 2, sx]);
      cyl('tileR', .11, .11, rg * 2 + .2, at(0, h + rh + .02, 0, 0, 0, Math.PI / 2), '#a6553b', 8); if (det) for (const sx_ of [-1, 1]) for (const sz of [-1, 1]) { const a = new THREE.Vector3(sx_ * W2, h, sz * D2), e = new THREE.Vector3(sx_ * rg, h + rh, 0), m = new THREE.Matrix4().compose(a.clone().add(e).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)); cyl('tileR', .1, .1, a.distanceTo(e), M.clone().multiply(m), '#a6553b', 7); }
      box('plain', W2 * 2, .14, D2 * 2, at(0, h - .06, 0), '#efe9dc'); box(b.wall, .7, 1.4, .7, at(w / 4, h + 1.55, -1), b.c, [L, L]); box('plain', .85, .1, .85, at(w / 4, h + 2.3, -1), trim); Props.add('heater', at(-w / 5, h + .55, -d / 4));
      if (det && rnd() < .7) { const px = -w / 2 + 2, pz = d / 2 + 1.3; for (const a of [-1.3, 1.3]) for (const z of [0, 1.1]) box('wood', .13, 2.5, .13, at(px + a, 1.25, pz + z), '#7b5534'); for (let i = 0; i < 9; i++) box('wood', .07, .12, 2.2, at(px - 1.4 + i * .35, 2.58, pz + .3), '#8a623d'); for (let i = 0; i < 4; i++) Props.add('bloom', at(px - 1.2 + i * .8, 2.35, pz + R(-.2, .8)).multiply(new THREE.Matrix4().makeScale(.7, .55, .7)), i % 2 ? '#fff' : '#d7e3b2'); }
    }
  }

  // בית ספר, אתר בנייה, מסגד וכנסייה
  function landmark(b) {
    const at = (x, y, h, a = 0, rx = 0, rz = 0) => T(b.x + x, h, b.y + y, a, rx, rz), W = (x, y, h, w, hh, d, c, m = 'stone') => box(m, w, hh, d, at(x, y, h), c, [2, 2]), wins = (x0, x1, y, h, n, a, cell = 1) => { for (let i = 0; i < n; i++) { const g = once('win' + cell, () => { const q = new THREE.PlaneGeometry(1, 1), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (cell % 4 + .004 + u.getX(k) * .992) / 4, 1 - ((cell >> 2) + 1 - (.004 + u.getY(k) * .992)) / 4); return q; }), t = x0 + (x1 - x0) * (i + .5) / n, X = a % 180 ? y : t, Y = a % 180 ? t : y; put('win', g, at(X, Y, h, a).multiply(new THREE.Matrix4().makeScale(1.7, 1.4, 1))); box('plain', 1.95, .1, .2, at(X, Y, h - .75, a), '#e3dccd'); } };
    if (b.mark === 'fuel') return;
    obs(b.x0, b.y0, b.x1, b.y1, {school: 'בית הספר', site: 'אתר בנייה', mosque: 'מסגד', church: 'כנסייה'}[b.mark], 9);
    if (b.mark === 'school') { W(3, 0, 3.6, 22, 7.2, 12, '#f1e3c4', 'plaster'); W(-9.5, 0, 2.6, 5, 5.2, 9, '#d9704a', 'plaster'); box('plain', 22.4, .35, 12.4, at(3, 0, 7.3), '#fbf8ef'); box('plain', 5.4, .3, 9.4, at(-9.5, 0, 5.3), '#fbf8ef'); for (const h of [1.9, 5.3]) { wins(-7, 13, 6.03, h, 7, 0); wins(-7, 13, -6.03, h, 7, 180); } wins(-3.6, 3.6, -12.03, 3.2, 3, 270); box('plain', .14, 2.6, 1.9, at(-12.05, 0, 1.4), '#2f5d6b'); sign(b.x - 13.6, b.y + 6, 270, 0, 2, 0, 3, 1);
      cyl('metal', .05, .06, 8, at(-13.2, -4.6, 4), '#c9ced1', 8); { const g = once('flag', () => new THREE.PlaneGeometry(1.9, 1.25)); for (const a of [0, 180]) put('flagm', g, at(-13.2 + .98, -4.6, 7.2, a), '#fff'); } for (let i = 0; i < 6; i++) box('plain', 1.4, .5, .05, at(-9 + i * 4.2, 6.6, .9), ['#e0542c', '#2f8fd0', '#f2c200', '#3aa05c'][i % 4]); }
    else if (b.mark === 'site') { for (let f = 0; f < 3; f++) { box('plain', 12, .32, 11, at(0, 0, .3 + f * 3.1), '#b9b6ae'); if (f < 2 || 1) for (const x of [-5.4, 0, 5.4]) for (const y of [-4.9, 4.9]) if (f < 2 || x < 5) box('plain', .42, f < 2 ? 3 : 1.6, .42, at(x, y, .3 + f * 3.1 + (f < 2 ? 1.5 : .8)), '#a9a69e'); } box('rubble', 5, 2.8, .22, at(-2.8, -4.9, 1.9), '#d9d2c4', [1.6, 1.6]); box('rubble', .22, 2.8, 6, at(5.4, 1.5, 1.9), '#d9d2c4', [1.6, 1.6]);
      for (let k = 0; k < 7; k++) { const x = -6.4 + k * 2.1; cyl('metal', .03, .03, 8, at(x, 5.9, 4), '#8d9296', 5); if (k < 6) for (const h of [2.4, 4.8, 7.2]) { box('wood', 2.1, .05, .7, at(x + 1.05, 5.7, h), '#c79a5c'); box('metal', 2.1, .03, .03, at(x + 1.05, 5.9, h + .9), '#8d9296'); } } for (let k = 0; k < 9; k++) { const x = -6.6; box('plain', .05, 1.9, 1.35, at(x, -5.4 + k * 1.4, 1.1), k % 2 ? '#e9ecec' : '#e0782c'); }
      box('metal', .8, 21, .8, at(3.6, -3.4, 10.5), '#e0a21e'); box('metal', .6, .7, 20, at(3.6, 1.6, 20.6), '#e0a21e'); box('plain', 1.4, 1.1, 1.8, at(3.6, -6.6, 20.1), '#77736c'); box('plain', 1.2, 1.5, 1.2, at(4.5, -3.4, 19.4), '#e9ecec'); cyl('cable', .02, .02, 9, at(3.6, 8, 15.9), '#222', 4); for (const [x, y] of [[-3, 3], [-1.6, 3.4], [-2.4, 2.4]]) box('m_crate', 1.1, .8, 1, at(x, y, .9), '#c9b48f'); }
    else if (b.mark === 'mosque') { W(0, 0, 3.6, 15, 7.2, 15, '#f4ecd8'); box('plain', 15.5, .4, 15.5, at(0, 0, 7.3), '#fbf5e6'); cyl('plain', 4.3, 4.5, 1.8, at(0, 0, 8.3), '#f4ecd8', 24); put('dome', once('dm', () => new THREE.SphereGeometry(4.35, 32, 16, 0, 6.2832, 0, 1.5708)), at(0, 0, 9.2), '#2f7d5b'); cyl('chrome2', .05, .05, 1.6, at(0, 0, 14.2), '#d8b24a', 6); wins(-6, 6, 7.55, 3.8, 4, 0, 5); wins(-6, 6, -7.55, 3.8, 4, 180, 5); wins(-6, 6, 7.55, 3.8, 4, 90, 5); wins(-6, 6, -7.55, 3.8, 4, 270, 5);
      cyl('plain', 1.15, 1.4, 19, at(8.4, 8.4, 9.5), '#f4ecd8', 16); cyl('plain', 1.9, 1.5, .5, at(8.4, 8.4, 19), '#fbf5e6', 16); cyl('plain', .8, .9, 4.4, at(8.4, 8.4, 21.4), '#f4ecd8', 14); put('dome', once('cn', () => new THREE.ConeGeometry(1.15, 2.8, 16)), at(8.4, 8.4, 25), '#2f7d5b'); }
    else { W(0, -2, 4, 11, 8, 18, '#efe2c6'); const g = once('ridge', () => { const s = new THREE.Shape([[-6, 0], [6, 0], [0, 3.6]].map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, {depth: 18.8, bevelEnabled: false}).translate(0, 0, -9.4); }); put('tileR', g, at(0, -2, 8), '#a6553b'); W(0, 9, 8, 4.6, 16, 4.6, '#f2e7cf'); put('tileR', once('spr', () => new THREE.ConeGeometry(3.4, 4.2, 4).rotateY(Math.PI / 4)), at(0, 9, 18.1), '#a6553b'); box('plain', .16, 1.7, .16, at(0, 9, 21), '#e9e4d6'); box('plain', .9, .16, .16, at(0, 9, 21.2), '#e9e4d6'); for (const a of [0, 90, 180, 270]) { const r = a * Math.PI / 180; put('plain', once('bell', () => new THREE.CircleGeometry(.85, 18)), at(Math.sin(r) * 2.34, 9 + Math.cos(r) * 2.34, 13.4, a), '#39434a'); } wins(-9, 6, 5.55, 4, 4, 90, 5); wins(-9, 6, -5.55, 4, 4, 270, 5); }
  }

  /* ---------- גדרות וגינות ---------- */
  function fences() {
    for (const lot of LT) if (lot[0][0] !== 135.6) lot.forEach((a, i) => { const b = lot[(i + 1) % lot.length], edge = k => (a[0] === b[0] && (a[0] === X0 || a[0] === X1)) || (a[1] === b[1] && (a[1] === Y0 || a[1] === Y1)); if (edge()) return;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, ang = Math.atan2(uy, ux) * 180 / Math.PI, straight = !ux || !uy, gaps = [];
      if (straight) for (const q of builds) { if (q.mark) continue; const dx = q.x - a[0], dy = q.y - a[1], t = dx * ux + dy * uy, dist = Math.abs(dx * uy - dy * ux), f = Logic.vec(q.a), out = f[0] * uy - f[1] * ux; if (t > 2 && t < l - 2 && dist < 14 && out > .9) { gaps.push(t); const px = a[0] + ux * t, py = a[1] + uy * t; rect('paver', Math.min(px, q.x) - (uy ? 0 : .75), Math.min(py, q.y) - (ux ? 0 : .75), Math.max(px, q.x) + (uy ? 0 : .75), Math.max(py, q.y) + (ux ? 0 : .75), .185, 2.2); } }
      gaps.sort((p, q) => p - q); let s = 0; for (const g of [...gaps, l + .8]) { const e = g - .8; if (e - s > .5) seg(s, e); s = g + .8; }
      function seg(s, e) { const L = e - s, m = (s + e) / 2, x = a[0] + ux * m, y = a[1] + uy * m, M = T(x, .62, y, 0); M.multiply(new THREE.Matrix4().makeRotationY(ang * Math.PI / 180 + Math.PI)); box('rubble', L, .95, .3, M, '#fff', [1.8, 1.8]); const C = M.clone().multiply(new THREE.Matrix4().makeTranslation(0, .5, 0)); box('plain', L + .06, .09, .4, C, '#ded3bb'); if (straight && L > 4 && L < 16 && rnd() < .55) { const g = new THREE.PlaneGeometry(L, .7), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, u.getX(k) * L / 2, .5 + u.getY(k) * .5); put('iron', g, C.clone().multiply(new THREE.Matrix4().makeTranslation(0, .4, 0))); }
        if (straight) obs(x - Math.abs(ux) * L / 2 - .2, y - Math.abs(uy) * L / 2 - .2, x + Math.abs(ux) * L / 2 + .2, y + Math.abs(uy) * L / 2 + .2, 'גדר אבן'); else for (let t = s; t < e; t += 1) obs(a[0] + ux * t - .4, a[1] + uy * t - .4, a[0] + ux * t + .4, a[1] + uy * t + .4, 'גדר אבן');
        for (let t = s + .8; t < e - .6; t += R(1.1, 2.3)) if (rnd() < .5) prop(pick(['bloom', 'bush1', 'bush1', 'bush2', 'rosemary']), a[0] + ux * t - uy * .6, a[1] + uy * t + ux * .6, R(.9, 1.35), R(.55, .8), pick(['#fff', '#e8f0d0', '#d8e0c0'])); }
      for (const g of gaps) { const G = T(a[0] + ux * g, .17, a[1] + uy * g, 0).multiply(new THREE.Matrix4().makeRotationY(ang * Math.PI / 180 + Math.PI)), q = (x, y) => G.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, 0)); for (const s of [-1, 1]) { box('stone', .42, 1.75, .42, q(s * .98, .85), '#fff', [2, 2]); box('plain', .54, .1, .54, q(s * .98, 1.76), '#efe6d2'); } const p = new THREE.PlaneGeometry(1.55, 1.5), u = p.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, u.getY(k) * .5); put('iron', p, q(0, .78)); } });
  }

  /* ---------- צמחייה ---------- */
  const prop = (k, x, y, s = 1, h = .15, tint, rot = rnd() * 360, sy = s) => Props.add(k, T(x, h, y, rot).multiply(new THREE.Matrix4().makeScale(s, sy, s)), tint);
  function tree(x, y, kind, s = 1) { obs(x - .25, y - .25, x + .25, y + .25, 'עץ', 5); const k = {palm: ['palm1', 'palm2', 'palm3'], cypress: ['cypress1', 'cypress2'], olive: ['olive1', 'olive2'], round: ['ficus1', 'ficus2'], pine: ['pine1']}[kind]; prop(pick(k), x, y, s * R(.86, 1.14), .1, pick(['#fff', '#f2f4e2', '#e4ead2', '#fbf6e6']), rnd() * 360, s * R(.88, 1.12)); }
  const inQ = (x, y, m = 0) => x > 133 - m && x < 157 + m && y > QY0 - 7 - m && y < QY1 + 7 + m;
  const nearJ = (x, y, m) => inQ(x, y, m > 8 ? 1 : 0) || V.some(v => x > v - 5 - m && x < v + 4 + m) && H.some(h => y > h - 5 - m && y < h + 2 + m);
  function greenery() {
    for (const v of V) for (const [x, off] of [[v - 6, 0], [v + 4.9, 7]]) for (let y = -70 + off; y < 325; y += 14) if (!nearJ(x, y, 13) && !(x < v && y > 212 && y < 240)) { rect('plain', x - .5, y - .5, x + .5, y + .5, .15, 1, '#6b543c'); tree(x, y, v === 30 ? 'palm' : 'round', v === 30 ? 1 : .78); }
    for (const h of H) for (const y of [h - 6.1, h + 2.9]) for (let x = -62; x < 228; x += 15) if (!nearJ(x, y, 12) && !V.some(v => x > v - 24 && x < v)) tree(x, y, h === 110 ? 'round' : 'olive', h === 110 ? .75 : .9);
    let n = 0; for (let k = 0; k < 1500 && n < 150; k++) { const x = R(-62, 228), y = R(-72, 322); if (!LT.some(l => inside(x - 1.4, y - 1.4, l) && inside(x + 1.4, y + 1.4, l) && inside(x - 1.4, y + 1.4, l) && inside(x + 1.4, y - 1.4, l)) || builds.some(b => x > b.x0 - 2.4 && x < b.x1 + 2.4 && y > b.y0 - 2.4 && y < b.y1 + 2.4) || trees.some(t => Math.hypot(t[0] - x, t[1] - y) < 4.5)) continue; trees.push([x, y]); tree(x, y, pick(['cypress', 'olive', 'olive', 'round', 'pine', 'cypress'])); n++; }
  }
  const trees = [];
  function meadow() { for (let k = 0, n = 0; k < 9000 && n < 2600; k++) { const v = pick(V), x = v + pick([-1, 1]) * R(7, 24), y = R(-30, 300); if (!LT.some(l => inside(x, y, l)) || builds.some(b => x > b.x0 - .3 && x < b.x1 + .3 && y > b.y0 - .3 && y < b.y1 + .3)) continue; prop('tuft', x, y, R(.55, 1.15), .16, pick(['#fff', '#eadfb0', '#dfe8c0'])); n++; }
    for (let k = 0; k < 260; k++) { const x = R(-62, 228), y = R(-72, 322); if (!LT.some(l => inside(x, y, l)) || builds.some(b => x > b.x0 - .9 && x < b.x1 + .9 && y > b.y0 - .9 && y < b.y1 + .9)) continue; prop(pick(['bush1', 'bush2', 'rosemary', 'bloom']), x, y, R(.7, 1.3)); } }

  /* ---------- ריהוט רחוב ---------- */
  function lamp(x, y, a) { lampAt.push([x + Math.sin(a * Math.PI / 180) * 2.1, y + Math.cos(a * Math.PI / 180) * 2.1]); obs(x - .12, y - .12, x + .12, y + .12, 'עמוד תאורה', 7); const M = T(x, 0, y, a), at = (X, h, z, rx = 0) => M.clone().multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(X, h, z)); cyl('metal', .06, .1, 7, at(0, 3.5, 0), '#80868a', 8); cyl('metal', .1, .17, .9, at(0, .45, 0), '#5f6468', 8); box('metal', .07, .07, 2, at(0, 7.1, .95, -.12), '#80868a'); box('plain', .26, .1, .75, at(0, 7.24, 2.1, -.08), '#d9dcdd'); }
  function sign(x, y, a, i, j, s = .72, h = 2.4, wide = 0) { obs(x - .08, y - .08, x + .08, y + .08, 'תמרור', 2.5); const M = T(x, 0, y, a); cyl('metal', .035, .035, h + .3, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0)), '#9a9fa3', 7);
    const g = new THREE.PlaneGeometry(wide ? 1.9 : s, wide ? .5 : s), u = g.attributes.uv; for (let k = 0; k < 4; k++) wide ? u.setXY(k, (i + u.getX(k)) / 2, 1 - (.5 + j * .25 + (64 + (1 - u.getY(k)) * 128) / 1024)) : u.setXY(k, (i + u.getX(k)) / 4, 1 - (j + 1 - u.getY(k)) / 4);
    put('sign', g, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, h, .05))); if (wide) { const N = T(x, 0, y, a + 180); put('sign', g, N.multiply(new THREE.Matrix4().makeTranslation(0, h, .05))); } }
  const discs = [], lampAt = [];
  function light(x, y, a, arm, on) { obs(x - .15, y - .15, x + .15, y + .15, 'רמזור', 6); const M = T(x, 0, y, a), ns = a % 180 === 0, at = (X, h, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(X, h, z)); cyl('metal', .08, .13, 5.8, at(0, 2.9, 0), '#4b5054', 8); if (arm) box('metal', arm, .1, .1, at(-arm / 2, 5.75, 0), '#4b5054');
    for (const [X, h] of arm ? [[-arm, 5.45], [0, 3]] : [[0, 3]]) { box('plain', .4, 1.12, .3, at(X, h, .15), '#15181a'); for (let k = 0; k < 3; k++) { discs.push({m: at(X, h + .34 - k * .34, .312), k, ns}); put('plain', once('vis', () => new THREE.CylinderGeometry(.15, .15, .16, 12, 1, true, 1.6, 3.1).rotateX(Math.PI / 2)), at(X, h + .34 - k * .34, .36), '#15181a'); } } }
  const PCOL = ['#f2f3f2', '#e9eae8', '#b9bec2', '#7f868c', '#5a626a', '#454d55', '#26496f', '#7c1d1f', '#c9c2b1', '#3f5a4a'];
  let nPark = 0; function parked(x, y, a) { const kind = pick(['hatch', 'hatch', 'sedan', 'sedan', 'suv', 'suv', 'van']), f = Math.abs(a % 180) === 90; const tint = pick(PCOL), cov = !f && (Math.abs(x - 33.06) < .1 && Math.abs(y - 41) < 4.6 || ++nPark % 11 === 0); cov ? Props.add('covered_car', T(x, .0, y, a + 180)) : Props.add('car_' + kind, T(x, .0, y, a + 180), tint); obs(x - (f ? 2.1 : .92), y - (f ? .92 : 2.1), x + (f ? 2.1 : .92), y + (f ? .92 : 2.1), 'רכב חונה', 1.5); }
  // עמודי חשמל וכבלים: מאחורי שורת העצים בצד המערבי של הרחוב
  function power() { for (const v of V) { let prev = null; for (let y = -62; y < 325; y += 31) { if (nearJ(v - 7, y, 5) || (y > 211 && y < 242)) { prev = null; continue; } const x = v - 7.25, M = T(x, 0, y, 0), at = (X, h, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(X, h, z)); obs(x - .15, y - .15, x + .15, y + .15, 'עמוד חשמל', 8); cyl('wood', .11, .16, 8.4, at(0, 4.2, 0), '#c9ab8b', 9); box('wood', 2, .12, .12, at(0, 7.9, 0), '#c9ab8b'); for (const s of [-.85, 0, .85]) cyl('plain', .05, .07, .2, at(s, 8.07, 0), '#4d2f22', 7);
      if (prev !== null && y - prev < 70) for (const [s, hh] of [[-.85, 8.1], [0, 8.1], [.85, 8.1], [.1, 6.6]]) { const n = 9; let a = null; for (let k = 0; k <= n; k++) { const t = k / n, p = [x + s, hh - (y - prev) * .02 * 4 * t * (1 - t), -(prev + (y - prev) * t)]; if (a) { const w = hh < 7 ? .03 : .014; quad('cable', [a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [p[0] + w, p[1], p[2]], [p[0] - w, p[1], p[2]], [0, 1, 0], '#16181a'); quad('cable', [a[0], a[1] - w, a[2]], [a[0], a[1] + w, a[2]], [p[0], p[1] + w, p[2]], [p[0], p[1] - w, p[2]], [1, 0, 0], '#16181a'); } a = p; } } prev = y; } } }
  // הגן השכונתי במרכז הריבוע, ותחנת הדלק שאחריו
  function quarter() {
    const at = (x, y, a, X = 0, h = 0, z = 0, rx = 0) => T(x, 0, y, a).multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(X, h, z));
    rect('paver', 139.4, 154.8, 141.2, 165.2, .182, 1.6); rect('paver', 135.6, 159.1, 145.1, 160.9, .183, 1.6);
    cyl('stone', 1.25, 1.35, .5, at(140.3, 160, 0, 0, .42), '#fff', 22); cyl('plain', 1.05, 1.05, .04, at(140.3, 160, 0, 0, .68), '#5f9db0', 22); cyl('stone', .2, .32, 1.1, at(140.3, 160, 0, 0, 1.1), '#fff', 12); cyl('plain', .55, .2, .16, at(140.3, 160, 0, 0, 1.7), '#e9e0cd', 16);
    for (const [x, y, k, s] of [[137.3, 157, 'olive', .8], [143.6, 157, 'round', .62], [137.3, 163.3, 'round', .62], [143.6, 163.3, 'olive', .8]]) tree(x, y, k, s);
    for (const [x, y, a] of [[138.7, 161.6, 90], [142, 158.4, 270]]) { Props.add('bench', T(x, .16, y, a)); obs(x - .5, y - .5, x + .5, y + .5, 'ספסל'); }
    for (let k = 0; k < 26; k++) { const e = k % 4, t = R(.4, 1), x = e < 2 ? 135.9 + t * 8.8 : e === 2 ? 135.9 : 144.8, y = e < 2 ? (e ? 164.9 : 155.1) : 155 + t * 9.6; if (Math.abs(x - 140.3) < 1.3 || Math.abs(y - 160) < 1.3) continue; prop(pick(['rosemary', 'bloom', 'bush1']), x, y, R(.5, .7), .16); }
    obs(134.6, 153.9, 146.1, 166.1, 'הגן השכונתי', .6);
    sign(134.9, 146, 180, 1, 0, 0, 3, 1); sign(152.6, 175, 0, 0, 1); lamp(155.2, 160, 270); lamp(141, 144.9, 0); lamp(141, 175.2, 180);
    // תחנת דלק
    const gx = 141.5, gy = 184.5; rect('asphalt', 134.1, 179.5, 148, 190, .186, 6); obs(136.6, 181, 146.6, 188.4, 'תחנת דלק', 5); for (const [x, y] of [[138, 182.5], [145, 182.5], [138, 186.8], [145, 186.8]]) box('plain', .3, 4.5, .3, at(x, y, 0, 0, 2.3), '#e9ecec'); box('plain', 10.4, .7, 7.2, at(gx, gy, 0, 0, 4.85), '#f3f4f2'); box('plain', 10.5, .24, 7.3, at(gx, gy, 0, 0, 4.85), '#e0542c'); box('plain', 9.9, .05, 6.7, at(gx, gy, 0, 0, 4.49), '#fff');
    for (const x of [139.6, 143.4]) { box('plain', 1.3, .18, 3.4, at(x, gy, 0, 0, .26), '#c9c5bb'); for (const z of [-.9, .9]) { box('plain', .75, 1.65, .5, at(x, gy, 0, 0, 1.1, z), '#eef0ef'); box('plain', .77, .5, .52, at(x, gy, 0, 0, 1.55, z), '#22282c'); box('plain', .77, .22, .52, at(x, gy, 0, 0, .75, z), '#e0542c'); } }
  }
  function street() {
    quarter();
    for (const v of V) for (let y = -60; y < 320; y += 28) { if (!nearJ(v - 6, y, 6) && !(y > 210 && y < 242)) lamp(v - 6.3, y, 90); if (!nearJ(v + 5, y + 14, 6)) lamp(v + 5.4, y + 14, 270); }
    for (const h of H) for (let x = -50; x < 225; x += 30) if (!nearJ(x, h, 7) && !V.some(v => x > v - 16 && x < v)) lamp(x, h + 2.6, 180);
    for (const v of V) for (let y = -66; y < 320; y += R(6.2, 9)) if (!nearJ(v + 3, y, 15) && rnd() < .72) parked(v + 3.06, y, 0);
    for (const o of [0, 100]) for (const y of [220.35, 225.55, 235.95, 233.35]) if (rnd() < .85) parked(14.1 + o, y, pick([90, -90]));
    for (const v of V) { light(v + 5.6, 214.6, 180, 5.4, 2); light(v - 6.2, 202, 0, 0, 2); light(v + 5.6, 201.9, 90, 0, 0); }
    sign(135.2, 97.2, 180, 0, 0); sign(123.4, 114.4, 0, 0, 0); sign(35.3, 88.5, 180, 1, 0); sign(35.3, 86, 180, 2, 0); sign(23.6, 128.5, 0, 1, 0); sign(7, 113, 270, 1, 0);
    for (const o of [0, 100]) { sign(23.7 + o, 226, 180, 3, 0, .62, 2.2); sign(16.2 + o, 215, 180, 3, 0, .62, 2.2); sign(35.2 + o, 196.5, 180, 0, 1); sign(35.2 + o, 30, 180, 1, 1); }
    sign(35.4, 199, 180, 0, 0, 0, 3, 1); sign(135.4, 199, 180, 1, 0, 0, 3, 1); sign(23.3, 215.2, 270, 1, 1, 0, 3, 1); sign(135.6, 114.5, 270, 0, 1, 0, 3, 1); sign(123.2, 215.2, 270, 1, 1, 0, 3, 1); sign(37.4, 64, 180, 0, 0, 0, 3, 1);
    // ספסלים, פחים ותחנת אוטובוס
    for (const [x, y, a] of [[23.3, 50, 90], [23.3, 170, 90], [135.5, 194, 270], [35.6, 176, 270], [123.4, 78, 90], [19, 98.5, 45], [42, 97, 315]]) { Props.add('bench', T(x, .14, y, a)); obs(x - .6, y - .6, x + .6, y + .6, 'ספסל'); const M = T(x, .14, y, a).multiply(new THREE.Matrix4().makeTranslation(1.4, .45, -.1)); cyl('plain', .24, .2, .8, M, '#3c4a42', 14); cyl('plain', .26, .26, .06, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, .42, 0)), '#2a332e', 14); }
    for (const [x, y, a] of [[24, 58.5, 90], [35.9, 91, 270], [24, 187.5, 90], [124, 60, 90], [135.9, 93, 270], [124, 186, 90], [35.9, 222, 270], [135.9, 224, 270], [60, 113.2, 180], [92, 113.2, 180]]) { Props.add('bin', T(x, .14, y, a)); obs(x - .75, y - .75, x + .75, y + .75, 'פח אשפה', 1.3); }
    // חפצי רחוב מצולמים (Poly Haven)
    for (const [k, x, y, a, r, h, n] of [['fire_hydrant', 35.1, 49, 270, .3, .8, 'ברז כיבוי'], ['fire_hydrant', 24.6, 132, 90, .3, .8, 'ברז כיבוי'], ['fire_hydrant', 124.6, 150, 90, .3, .8, 'ברז כיבוי'], ['utility_box_02', 23.1, 47, 90, .6, 1.2, 'ארון תקשורת'], ['utility_box_02', 36.4, 160, 270, .6, 1.2, 'ארון תקשורת'], ['utility_box_02', 136.4, 120, 270, .6, 1.2, 'ארון תקשורת'], ['outdoor_table_chair_set_01', 36.2, 58.6, 0, .8, .9, 'שולחן בית קפה'], ['outdoor_table_chair_set_01', 36.2, 62.8, 8, .8, .9, 'שולחן בית קפה'], ['outdoor_table_chair_set_01', 23.4, 66, 0, .8, .9, 'שולחן בית קפה'], ['planter_box_02', 36.2, 56, 90, .65, .8, 'אדנית'], ['planter_box_02', 36.2, 65.4, 90, .65, .8, 'אדנית'], ['planter_box_02', 23.4, 62.6, 90, .65, .8, 'אדנית'], ['planter_box_02', 23.4, 69.4, 90, .65, .8, 'אדנית']]) { Props.add(k, T(x, .14, y, a)); obs(x - r, y - r, x + r, y + r, n, h); if (k === 'planter_box_02') for (const d of [-.3, .3]) prop('bloom', x, y + d, .42, .5); }
    { const M = T(35.7, .14, 146, 270), at = (X, h, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(X, h, z)); box('plain', 4.4, .12, 1.5, at(0, 2.5, 0), '#2b2f33'); box('glass', 4.2, 2, .06, at(0, 1.35, -.65), '#25343d'); for (const s of [-2.1, 2.1]) box('metal', .08, 2.5, .08, at(s, 1.25, .6), '#777c80'); box('plain', 3, .08, .4, at(0, .5, -.35), '#8a5f38'); obs(34.9, 143.8, 36.6, 148.2, 'תחנת אוטובוס', 2.5); sign(35.1, 149.5, 180, 3, 1, .6, 2.6); }
    // הכיכר: גינה, אבן ועץ זית
    { const [x, y] = RB; cyl('plain', 4.3, 4.45, .32, T(x, .16, y), '#d9d4c8', 40); cyl('rubble', 2.6, 2.75, .9, T(x, .6, y), '#fff', 28); cyl('grass', 4.05, 4.05, .02, T(x, .335, y), '#fff', 32); for (let k = 0; k < 12; k++) prop(k % 3 ? 'bloom' : 'rosemary', x + Math.cos(k * .52) * R(1, 2), y + Math.sin(k * .52) * R(1, 2), 1, .95); tree(x, y, 'olive', 1.35); for (let k = 0; k < 10; k++) prop(k % 2 ? 'bush1' : 'rosemary', x + Math.cos(k * .628) * 3.45, y + Math.sin(k * .628) * 3.45, .8, .33); obs(x - 3.1, y - 4.4, x + 3.1, y + 4.4, 'אי התנועה בכיכר', 1.2); obs(x - 4.4, y - 3.1, x + 4.4, y + 3.1, 'אי התנועה בכיכר', 1.2); }
    for (const [x, y, k] of [[17.5, 100.5, 'palm'], [20.5, 97.2, 'palm'], [40, 98.4, 'palm'], [38, 118, 'palm'], [17.8, 116.5, 'palm'], [21, 119.6, 'palm']]) tree(x, y, k, .9);
  }

  /* ---------- הרי הגליל ---------- */
  function hills(scene) {
    const A = 120, K = 16, pos = [], c = [], idx = [], cx = 82, cy = 125, g = new THREE.BufferGeometry(), wave = (a, r) => .5 + .22 * Math.sin(a * 3 + 1.3) + .17 * Math.sin(a * 7 + r * .006) + .11 * Math.sin(a * 13 + 2 - r * .01) + .06 * Math.sin(a * 29 + r * .03);
    const height = (a, k) => { const t = k / K; return (Math.min(1, Math.max(0, (t - .06) / .75)) ** 1.35) * 190 * Math.max(.12, wave(a, 260 + t * 900)) * (.8 + .35 * Math.sin(t * 9 + a * 5) * t); }, rad = k => 235 + (k / K) ** 1.4 * 1100;
    for (let k = 0; k <= K; k++) for (let i = 0; i <= A; i++) { const a = i / A * 2 * Math.PI; pos.push(cx + Math.cos(a) * rad(k), height(a, k) - .3, -cy + Math.sin(a) * rad(k)); const n = rnd(), q = new THREE.Color(n < .45 ? '#5d6f38' : n < .75 ? '#7c7f48' : '#4c6032'); c.push(q.r, q.g, q.b); }
    for (let k = 0; k < K; k++) for (let i = 0; i < A; i++) { const a = k * (A + 1) + i, b = a + 1, d = a + A + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
    const u = []; for (let i = 0; i < pos.length; i += 3) u.push(pos[i] / 26, pos[i + 2] / 26); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const hm = new THREE.Mesh(g, Fx.std({vertexColors: true, map: Assets.tex('grass_c'), roughness: 1, side: THREE.DoubleSide, envMapIntensity: .5}, {macro: .1, solid: 1})); hm.matrixAutoUpdate = false; scene.add(hm);
    for (let i = 0; i < 620; i++) { const a = rnd() * 6.283, k = R(.5, 8.5), r = rad(k), h = height(a, k), s = R(1, 1.7) * (1 + k * .06); Props.add('hillTree', new THREE.Matrix4().makeRotationY(rnd() * 6).scale(new THREE.Vector3(s, s * R(.7, 1), s)).setPosition(cx + Math.cos(a) * r, h - .6, -cy + Math.sin(a) * r), pick(['#fff', '#dfe6c8', '#c9d3b0'])); }
    for (const [x0, y0, x1, y1, c] of [[238, -60, 330, 100, '#b89a62'], [238, 118, 330, 200, '#8c6a48'], [-165, 120, -73, 200, '#a7a85a'], [-165, -60, -73, 98, '#8c6a48'], [-60, 334, 20, 420, '#b89a62'], [42, 334, 118, 420, '#7f8f45']]) rect('field', x0, y0, x1, y1, .05, 12, c); for (const [x0, y0, x1, y1] of [[242, 122, 326, 198], [-160, -56, -78, 94], [46, 338, 116, 414], [-160, 218, -78, 320]]) for (let x = x0; x < x1; x += 7.5) for (let y = y0; y < y1; y += 7.5) Props.add('hillTree', new THREE.Matrix4().makeRotationY(rnd() * 6).scale(new THREE.Vector3(.62, .5, .62)).setPosition(x + R(-.4, .4), -.2, -y + R(-.4, .4)), pick(['#e6ebcf', '#d3dcb4', '#c9d3b0']));
    for (const a0 of [4.2, 4.62, 5.05, 5.75, 2.4, .6]) for (let i = 0; i < 46; i++) { const a = a0 + R(-.14, .14), k = R(3.2, 7.4), r = rad(k), s = R(9, 15), h = R(6, 11), m = new THREE.Matrix4().makeRotationY(rnd() * 3).setPosition(cx + Math.cos(a) * r, height(a, k) + h / 2 - 2, -cy + Math.sin(a) * r); box('far', s, h, s * R(.8, 1.2), m, pick(['#f0e8d6', '#e6dcc4', '#f6f2e8', '#d9c9a6']), [9, 9]); if (rnd() < .3) put('plain', once('pyr', () => new THREE.ConeGeometry(.74, .3, 4).rotateY(Math.PI / 4)), m.clone().multiply(new THREE.Matrix4().makeScale(s, s, s).setPosition(0, h / 2 + s * .15, 0)), '#a85f43'); }
  }

  /* ---------- הרכבה ---------- */
  function materials() {
    const A = Assets, S = (p, o = {}) => Fx.std({vertexColors: true, roughness: .85, ...p}, o), P = (k, p = {}, o = {}) => S({...A.pbr(k), roughness: 1, ...p}, o), w = Tex.windows(), wear = Tex.wear(); wear.repeat.set(.33, .33); const off = n => ({polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n});
    Fx.U.uGr.value = A.tex('grass_a'); Fx.U.uGr.value = Tex.tex(Tex.canvas(512, 512, (g, W, H_) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, W, H_); for (let i = 0; i < 170; i++) { const x = rnd() * W, y = rnd() * H_, r = R(12, 90), c = pick(['#60606030', '#ffffff2c', '#40404022']); for (const a of [-W, 0, W]) for (const b of [-H_, 0, H_]) { const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); q.addColorStop(0, c); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(x + a - r, y + b - r, 2 * r, 2 * r); } } }), {data: 1});
    return {asphalt: P('asphalt', {color: '#fff', envMapIntensity: .9}, {macro: .1, solid: 1}), paver: P('paver', {normalScale: new THREE.Vector2(.8, .8)}, {solid: 1}), grass: P('grass', {envMapIntensity: .5}, {macro: .1, solid: 1}), rubble: P('rubble', {}, {wall: 1}), tiles: P('tiles', {side: THREE.DoubleSide, envMapIntensity: .7}), stone: P('stone', {normalScale: new THREE.Vector2(.85, .85)}, {wall: 1}), plaster: P('plaster', {}, {wall: 1}),
      win: S({map: w.map, roughnessMap: w.rough, metalnessMap: w.rough, roughness: 1, metalness: 1, envMapIntensity: 1.5}, {lit: 1}), iron: S({map: Tex.iron(), alphaTest: .45, side: THREE.DoubleSide, metalness: .4, roughness: .5}), shop: S({map: Tex.shops(), roughness: .4, emissive: '#fff', emissiveMap: Tex.shops(), emissiveIntensity: .12}), awning: S({map: Tex.awning(), side: THREE.DoubleSide, roughness: .8}), pv: S({metalness: .5, roughness: .09, envMapIntensity: 1.3}), far: S({map: Tex.facadeFar()}, {solid: 1}),
      plain: S({}, {grunge: 1}), m_crate: S({}, {grunge: 1}), wood: S({map: A.tex('barkF_c', {repeat: [1, .5]}), color: '#fff', roughness: .85, emissive: '#1a1410'}), tileR: S({roughness: .8}, {grunge: 1}), cable: new THREE.MeshBasicMaterial({vertexColors: true}), metal: S({metalness: .8, roughness: .38}), dome: S({metalness: .45, roughness: .32, side: THREE.DoubleSide}), chrome2: S({metalness: .9, roughness: .25}), flagm: S({map: Tex.tex(Tex.canvas(256, 170, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 170); g.fillStyle = '#e0542c'; g.fillRect(0, 0, 256, 34); g.fillStyle = '#2f8fd0'; g.fillRect(0, 136, 256, 34); g.fillStyle = '#243038'; g.font = '800 50px Rubik,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('בית ספר', 128, 104); })), side: THREE.FrontSide, roughness: .8}), glass: Fx.std({color: '#7f98a3', metalness: .2, roughness: .05, transparent: true, opacity: .32, depthWrite: false, envMapIntensity: 1.4, side: THREE.DoubleSide}),
      field: S({map: Tex.tex(Tex.canvas(256, 256, g => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#b8ac98' : '#fffaf0'; g.fillRect(i * 16, 0, 9, 256); } for (let i = 0; i < 1500; i++) { g.fillStyle = pick(['#0002', '#fff3', '#6a7a3055']); g.fillRect(rnd() * 256, rnd() * 256, 4, 5); } })), roughness: 1, envMapIntensity: .4, ...off(1)}, {solid: 1}), mark: S({roughness: .75, alphaMap: wear, transparent: true, depthWrite: false, ...off(2)}, {solid: 1}), decal: S({map: Tex.decals(), transparent: true, depthWrite: false, roughness: .7, ...off(1)}, {solid: 1}), sign: S({map: Tex.signs(), alphaTest: .5, roughness: .45})};
  }
  // סדר קבוע: קודם הנתונים (מכשולים), והגאומטריה נצברת באותו מעבר
  function layout() { ground(); ramps(); markings(); surface(); plot(); builds.forEach(b => b.mark ? landmark(b) : building(b)); fences(); greenery(); street(); power(); meadow(); }
  const FLAT = ['field', 'asphalt', 'paver', 'grass', 'mark', 'decal', 'glass', 'cable', 'far'];
  // קודקודים זהים בתוך כל מרובע מאוחדים: כשליש פחות עבודה לכרטיס המסך
  function index(g) { const at = Object.values(g.attributes), n = at[0].count, ix = new Uint32Array(n), src = new Uint32Array(n); let u = 0;
    for (let i = 0; i < n; i++) { let hit = -1; for (let j = i - 1; j >= Math.max(0, i - 5) && hit < 0; j--) if (at.every(a => { const s = a.itemSize, A = a.array; for (let k = 0; k < s; k++) if (A[i * s + k] !== A[j * s + k]) return false; return true; })) hit = ix[j]; if (hit < 0) { src[u] = i; hit = u++; } ix[i] = hit; }
    for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, o = new Float32Array(u * s); for (let i = 0; i < u; i++) for (let j = 0; j < s; j++) o[i * s + j] = a.array[src[i] * s + j]; g.setAttribute(k, new THREE.BufferAttribute(o, s)); } g.setIndex(new THREE.BufferAttribute(u < 65536 ? new Uint16Array(ix) : ix, 1)); }
  function assemble(scene) {
    hills(scene); const M = materials(), chunks = []; let tris = 0;
    for (const k in batch) { const b = batch[k], g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); tris += b.p.length / 9; index(g); const m = new THREE.Mesh(g, M[b.m]); m.castShadow = !FLAT.includes(b.m); m.receiveShadow = b.m !== 'cable'; m.name = b.m; m.matrixAutoUpdate = false; m.renderOrder = b.m === 'decal' ? 1 : b.m === 'mark' ? 2 : 0; scene.add(m); g.computeBoundingSphere(); chunks.push(m); delete batch[k]; }
    const far = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), Fx.std({map: Assets.tex('grass_c', {repeat: [500, 500]}), roughness: 1, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 60}, {macro: .1, solid: 1})); far.position.set(82, -.3, -125); scene.add(far);
    return {M, tris, discs, chunks, lamps: lampAt};
  }
  // מפה עילית למפה הקטנה, 3 פיקסלים למטר
  const MAP = {x0: -90, y1: 350, s: 3, w: 345, h: 450};
  function map() { return Tex.canvas(MAP.w * MAP.s, MAP.h * MAP.s, g => { const p = q => [(q[0] - MAP.x0) * MAP.s, (MAP.y1 - q[1]) * MAP.s], fill = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...p(q)) : g.moveTo(...p(q))); g.fill(); };
    g.fillStyle = '#6f777e'; g.fillRect(0, 0, 9999, 9999); SL.forEach(s => fill(s, '#2d3338')); LT.forEach(s => fill(s, '#27322a')); builds.forEach(b => b.mark === 'fuel' ? 0 : fill([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], '#59605f')); g.fillStyle = '#27322a'; g.beginPath(); g.arc(...p(RB), 4.4 * MAP.s, 0, 7); g.fill(); obstacles.filter(o => o.name === 'רכב חונה').forEach(o => fill([[o.x0, o.y0], [o.x1, o.y0], [o.x1, o.y1], [o.x0, o.y1]], '#40474d')); }); }
  return {obstacles, builds, layout, assemble, map, MAP, bumpAt, V, H, RB};
})();
