/* עצמים חוזרים (עצים, רכבים, ריהוט) מצוירים במופעים, עם שלוש רמות פירוט לפי מרחק מהרכב */
const Props = (() => {
  const {rnd, R, pick} = Tex, kinds = {}, items = {}; let scene;
  const add = (k, m, color) => { (items[k] ??= []).push({m, x: m.elements[12], z: m.elements[14], c: color ? new THREE.Color(color) : null}); };
  // lods: [{to: מרחק, parts: [{geo, mat, tint}], shadow}]
  const define = (k, lods) => { kinds[k] = lods; };

  /* ---------- צמחייה ---------- */
  const v = new THREE.Vector3(), eu = new THREE.Euler(), qt = new THREE.Quaternion();
  const geo = (p, n, u, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (i) g.setIndex(i); return g; };
  // מדלל עלים לרמת פירוט נמוכה: פחות משטחים, כל אחד גדול יותר
  function thin(g, keep, grow) { const P = g.attributes.position, n = Math.floor(P.count / 4), k = Math.max(8, Math.floor(n * keep)), p = [], N = [], u = [], ix = [], src = g.index.array.slice(0, 6);
    for (let l = 0; l < k; l++) { const c = [0, 0, 0]; for (let q = 0; q < 4; q++) { c[0] += P.getX(l * 4 + q) / 4; c[1] += P.getY(l * 4 + q) / 4; c[2] += P.getZ(l * 4 + q) / 4; } for (let q = 0; q < 4; q++) { const i = l * 4 + q; p.push(c[0] + (P.getX(i) - c[0]) * grow, c[1] + (P.getY(i) - c[1]) * grow, c[2] + (P.getZ(i) - c[2]) * grow); N.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); u.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i)); } for (const q of src) ix.push(l * 4 + q); } return geo(p, N, u, ix); }
  // ענן כרטיסי עלים סביב צורה: f(i) מחזירה מרכז, נורמל וגודל; up=1 מיישר את הענפים כלפי מעלה
  function cards(n, f, up = 0) { const p = [], N = [], u = [], ix = []; for (let l = 0; l < n; l++) { const {c, d, s} = f(l / n); if (up) { const a = Math.atan2(d[0], d[2]); qt.setFromEuler(eu.set(R(.05, .45), a + R(-.7, .7), R(-.25, .25), 'YXZ')); } else qt.setFromEuler(eu.set(R(-1.1, 1.1), rnd() * 6.283, R(-1.1, 1.1)));
      for (const [x, y, U, V] of [[-.5, 0, 0, 0], [.5, 0, 1, 0], [.5, 1, 1, 1], [-.5, 1, 0, 1]]) { v.set(x * s, (y - .35) * s, 0).applyQuaternion(qt); p.push(v.x + c[0], v.y + c[1], v.z + c[2]); N.push(...d); u.push(U, V); } for (const q of [0, 1, 2, 0, 2, 3]) ix.push(l * 4 + q); } return geo(p, N, u, ix); }
  const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  function tube(pts, r, n = 7, vs = 1) { const p = [], N = [], u = [], ix = []; pts.forEach((q, k) => { for (let j = 0; j <= n; j++) { const a = j / n * 6.2832, c = Math.cos(a), s = Math.sin(a), w = r(k / (pts.length - 1)); p.push(q[0] + c * w, q[1], q[2] + s * w); N.push(c, 0, s); u.push(j / n, q[1] * vs); if (k && j) { const b = k * (n + 1) + j; ix.push(b, b - 1, b - n - 2, b, b - n - 2, b - n - 1); } } }); return geo(p, N, u, ix); }
  function cypress(h, w) { const prof = t => Math.sin(Math.min(1, t * 2.6 + .12) * Math.PI / 2) * (1 - t) ** .62; return {leaf: cards(420, () => { const t = rnd() ** .85, a = rnd() * 6.283, r = w * prof(t) * R(.55, 1); return {c: [Math.cos(a) * r, .5 + t * (h - .9), Math.sin(a) * r], d: nrm(Math.cos(a), .35, Math.sin(a)), s: R(.75, 1.15) * (1 - t * .4)}; }, 1), wood: tube([[0, 0, 0], [0, h * .5, 0]], t => .13 - t * .08)}; }
  const blob = (n, rx, ry, s, y0 = ry) => cards(n, () => { const u = R(-.55, 1), a = rnd() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), k = rnd() ** .35; return {c: [Math.cos(a) * q * rx * k, y0 + u * ry * k, Math.sin(a) * q * rx * k], d: nrm(Math.cos(a) * q, u * .8 + .55, Math.sin(a) * q), s: s * R(.75, 1.2)}; });
  function palm(h, lean) { const pts = Array.from({length: 9}, (_, i) => { const t = i / 8; return [lean * t * t, h * t, 0]; }), w = t => .30 - .14 * Math.min(1, t * 2.2) + (t > .93 ? .05 : 0), P = [], N = [], U = [], I = [], S = 7, F = 38;
    for (let f = 0; f < F; f++) { const a = f * 2.39996, e = 1.25 - f / F * 2.0 + R(-.1, .1), L = R(2.7, 3.3), ca = Math.cos(a), sa = Math.sin(a), w0 = .44, b = P.length / 3; let x = 0, y = 0, el = e;
      for (let k = 0; k <= S; k++) { const t = k / S, ww = w0 * (k ? 1 : .5), droop = .22 + .25 * t; for (const s of [-1, 0, 1]) { P.push(lean + ca * x - sa * s * ww, h + y - Math.abs(s) * droop * .9 * ww, sa * x + ca * s * ww); N.push(...nrm(ca * .35 - Math.sin(el) * ca * .4 - sa * s * .35, .85, sa * .35 - Math.sin(el) * sa * .4 + ca * s * .35)); U.push((s + 1) / 2, t); } x += Math.cos(el) * L / S; y += Math.sin(el) * L / S; el -= .22 + .10 * t; }
      for (let k = 0; k < S; k++) for (const j of [0, 1]) { const q = b + k * 3 + j; I.push(q, q + 1, q + 4, q, q + 4, q + 3); } }
    return {leaf: geo(P, N, U, I), wood: tube(pts, w, 10, .8)}; }
  function grassTuft() { return cards(7, () => ({c: [R(-.35, .35), .15, R(-.35, .35)], d: [0, 1, 0], s: R(.4, .7)}), 1); }

  function plants() {
    const leaf = (map, color, o = {}) => Fx.std({map, color, side: THREE.DoubleSide, alphaTest: .4, roughness: .72, envMapIntensity: .55, vertexColors: false, ...o}, {wind: 1, leaf: 1}), bark = (k, color, rep) => Fx.std({map: Assets.tex(k + '_c', {repeat: rep}), normalMap: Assets.tex(k + '_n', {repeat: rep}), color, roughness: .92}, {});
    const L = k => Assets.tex('leaf_' + k), bO = bark('barkO', '#d8cfc4', [1, .6]), bF = bark('barkF', '#b9ab9c', [1, .6]), bP = bark('barkO', '#cdb894', [2, 2.2]), t = k => Assets.parts('trees', k)[0].geo;
    const kind = (n, lf, wd, mL, mW, sh = 1) => define(n, [{to: 48, shadow: sh, parts: [{geo: lf, mat: mL, tint: 1}, wd && {geo: wd, mat: mW}]}, {to: 105, shadow: sh, parts: [{geo: thin(lf, .38, 1.55), mat: mL, tint: 1}, wd && {geo: wd, mat: mW}]}, {to: 1e4, parts: [{geo: thin(lf, .11, 2.6), mat: mL, tint: 1}]}]);
    const mOl = leaf(L('ash'), '#b9c2a6'), mFi = leaf(L('oak'), '#a3b27c'), mPi = leaf(L('pine'), '#a9b78f'), mCy = leaf(L('pine'), '#76875f'), mBu = leaf(L('ash'), '#a9b98a'), mBl = leaf(L('bloom'), '#fff'), mPa = leaf(L('frond'), '#c3c8a4');
    kind('olive1', t('t_olive1_leaf'), t('t_olive1_wood'), mOl, bO); kind('olive2', t('t_olive2_leaf'), t('t_olive2_wood'), mOl, bO); kind('ficus1', t('t_ficus1_leaf'), t('t_ficus1_wood'), mFi, bF); kind('ficus2', t('t_ficus2_leaf'), t('t_ficus2_wood'), mFi, bF); kind('pine1', t('t_pine1_leaf'), t('t_pine1_wood'), mPi, bF);
    for (const [i, h, w] of [[1, 8.5, .85], [2, 7, .7]]) { const c = cypress(h, w); kind('cypress' + i, c.leaf, c.wood, mCy, bF); }
    for (const [i, h, l] of [[1, 6.4, .5], [2, 7.8, -.35], [3, 5.3, .15]]) { const p = palm(h, l), g = p.leaf; define('palm' + i, [{to: 110, shadow: 1, parts: [{geo: g, mat: mPa, tint: 1}, {geo: p.wood, mat: bP}]}, {to: 1e4, parts: [{geo: g, mat: mPa, tint: 1}, {geo: p.wood, mat: bP}]}]); }
    const small = (n, g, m) => define(n, [{to: 42, shadow: 1, parts: [{geo: g, mat: m, tint: 1}]}, {to: 200, parts: [{geo: thin(g, .3, 1.7), mat: m, tint: 1}]}]);
    small('bush1', blob(130, .75, .6, .62, .45), mBu); small('bush2', blob(120, .95, .5, .6, .4), leaf(L('oak'), '#94a56f')); small('bloom', blob(150, .85, .62, .55, .45), mBl); small('rosemary', cards(70, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .45; return {c: [Math.cos(a) * r, .2, Math.sin(a) * r], d: nrm(Math.cos(a) * r, .7, Math.sin(a) * r), s: R(.4, .6)}; }, 1), leaf(L('pine'), '#a4b0a2'));
    define('tuft', [{to: 34, parts: [{geo: grassTuft(), mat: leaf(Tex.blades(), '#fff'), tint: 1}]}]);
    define('hillTree', [{to: 1e5, parts: [{geo: thin(t('t_ficus1_leaf'), .035, 4.2), mat: leaf(L('oak'), '#7e8c5c', {fog: true}), tint: 1}]}]);
  }

  /* ---------- רכבים וריהוט ---------- */
  function carMats() { const S = (p, o = {}) => Fx.std({roughness: .5, ...p}, o); return {cpaint: Fx.phy({color: '#fff', metalness: .25, roughness: .42, clearcoat: 1, clearcoatRoughness: .08}), black: S({color: '#34373a', roughness: .6}), cglass: S({color: '#2c3d49', metalness: .35, roughness: .05, envMapIntensity: 1.2}), ctail: S({color: '#8a0a0a', emissive: '#5a0000', emissiveIntensity: .5, roughness: .2}), chead: S({color: '#dfe5e8', metalness: .4, roughness: .08}), rubber: S({color: '#1a1a1b', roughness: .9}), rim: S({color: '#a7abaf', metalness: .9, roughness: .3}), chrome: S({color: '#dfe2e4', metalness: 1, roughness: .12}), plate: S({map: Tex.plate(), roughness: .45}),
    ...extra(S), m_white: S({color: '#e6e7e4', roughness: .5}, {grunge: 1}), m_green: S({color: '#2c6b3d', roughness: .55}, {grunge: 1}), m_wood: S({color: '#8a5a35', roughness: .7}, {grunge: 1}), m_iron: S({color: '#5b6065', metalness: .7, roughness: .45}), m_pv: S({color: '#10203a', metalness: .5, roughness: .1}), m_grey: S({color: '#9a9ea0', roughness: .6}, {grunge: 1})}; }
  const CARS = ['hatch', 'sedan', 'suv', 'van', 'pickup']; let CM;
  const extra = S => ({m_bike: S({color: '#1f5f9e', roughness: .4}), busA: S({color: '#1e8a4f', roughness: .45}), m_led: S({color: '#ff9a1e', emissive: '#ff8a10', emissiveIntensity: 1})});
  const STREET = {covered_car: 1e3, fire_hydrant: 60, planter_box_02: 90, outdoor_table_chair_set_01: 70, utility_box_02: 90};
  function vehicles() { CM = carMats(); for (const s in STREET) define(s, [{to: STREET[s], shadow: 1, parts: Assets.parts('street', 's_' + s).map(p => ({geo: p.geo, mat: CM[p.mat] ||= Fx.std({...Assets.pbr(p.mat, {flip: false}), roughness: 1})}))}]); const P = n => Assets.parts('models', n).map(p => ({geo: p.geo, mat: CM[p.mat], tint: p.mat === 'cpaint'}));
    for (const c of CARS) define('car_' + c, [{to: 34, shadow: 1, parts: P('car_' + c)}, {to: 1e4, shadow: 1, parts: P('lo_' + c)}]);
    for (const s of ['bin', 'bench', 'ac', 'heater']) define(s, [{to: s === 'ac' || s === 'heater' ? 75 : 95, shadow: 1, parts: P('s_' + s)}]); }

  /* ---------- שיבוץ למופעים ---------- */
  const pool = {}; let at = null, lodK = 1, lim = 1e5;
  function assign(x, y, k = lodK, force, far = lim) { lim = far; if (!scene || (!force && at && Math.hypot(at[0] - x, at[1] - y) < 14 && k === lodK)) return false; at = [x, y]; lodK = k; const z = -y;
    for (const n in kinds) { const L = kinds[n], list = items[n] || [], bin = L.map(() => []); for (const q of list) { const d = Math.hypot(q.x - x, q.z - z), i = d > lim ? -1 : L.findIndex((l, j) => d < l.to * (j < L.length - 1 || l.to < 300 ? k : 1)); if (i >= 0) bin[i].push(q); }
      L.forEach((l, i) => l.parts.forEach((p, j) => { if (!p || !list.length) return; const id = n + i + '_' + j; let m = pool[id]; if (!m) { m = pool[id] = new THREE.InstancedMesh(p.geo, p.mat, list.length); m.frustumCulled = false; m.castShadow = !!l.shadow; m.receiveShadow = true; if (i > 1 || /tuft|hillTree|ac|heater|rosemary/.test(n)) m.layers.set(1); if (p.tint) m.setColorAt(0, new THREE.Color('#fff')); scene.add(m); } m.count = bin[i].length; m.visible = m.count > 0; bin[i].forEach((q, a) => { m.setMatrixAt(a, q.m); if (p.tint) m.setColorAt(a, q.c || white); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; })); } return true; }
  const white = new THREE.Color('#fff');
  function init(s) { scene = s; plants(); vehicles(); }
  return {add, init, assign, CARS, mats: () => CM};
})();
