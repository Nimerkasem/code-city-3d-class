/* טקסטורות מקוריות שמצוירות בקוד. אין קבצים חיצוניים. */
const Tex = (() => {
  let seed = 7;
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const pick = a => a[Math.floor(rnd() * a.length)];
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (!o.data) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const speck = (g, w, h, n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); const s = R(a, b); g.fillRect(rnd() * w, rnd() * h, s, s); } };
  const blot = (g, w, h, n, col, r0, r1) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = R(r0, r1);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, col); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); } } };

  // אטלס חלונות 4x4: שורות 0-1 חלונות, שורה 2 דלתות מרפסת, שורה 3 חלונות ראווה. מוחזרות גם מפות חספוס ומתכתיות
  function windows() {
    const glassy = [], c = canvas(1024, 1024, g => { for (let k = 0; k < 16; k++) { const x = k % 4 * 256, y = (k >> 2) * 256, row = k >> 2; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x, y);
      const q = g.createLinearGradient(0, 0, 60, 256); q.addColorStop(0, '#6d8798'); q.addColorStop(1, '#33475a'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
      if (row < 3 && rnd() < .7) { const cw = R(40, 88), cc = pick(['#b9b2a2', '#c6c2b8', '#8f8a80', '#a99a86']); for (const s of [0, 1]) for (let i = 0; i < cw; i += 8) { g.globalAlpha = .55; g.fillStyle = cc; g.fillRect(s ? 256 - i - 8 : i, 0, 6, 256); } g.globalAlpha = 1; }
      if (row === 3) { g.fillStyle = '#ffdf9e30'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) { g.fillStyle = '#6b5236'; g.fillRect(0, 70 + j * 48, 256, 5); for (let i = 8; i < 246; i += R(12, 24)) { const h = R(14, 34); g.fillStyle = pick(['#b0483c', '#d29a3a', '#5d8a56', '#466f94', '#d8cdb8', '#8a4f7a']); g.fillRect(i, 70 + j * 48 - h, R(8, 16), h); } } }
      const sh = row < 3 && rnd() < .72 ? Math.round(R(.12, .8) * 24) * 10 : 0; if (sh) { g.fillStyle = '#d9d6cd'; g.fillRect(0, 0, 256, sh); for (let i = 0; i < sh; i += 10) { g.fillStyle = '#a5a196'; g.fillRect(0, i + 7, 256, 3); g.fillStyle = '#efece4'; g.fillRect(0, i, 256, 2); } g.fillStyle = '#0008'; g.fillRect(0, sh, 256, 7); }
      const f = row === 3 ? '#2a2d30' : pick(['#eceae4', '#eceae4', '#4a4038', '#d9d4c8']); g.fillStyle = '#0007'; g.fillRect(0, 0, 256, 15); g.fillRect(0, 0, 13, 256); g.strokeStyle = f; g.lineWidth = 16; g.strokeRect(4, 4, 248, 248); g.fillStyle = f; g.fillRect(122, 0, 12, 256); if (row === 3) g.fillRect(0, 56, 256, 8); g.fillStyle = '#0004'; g.fillRect(134, 8, 4, 240); g.restore(); glassy.push([x + 13, y + 13 + sh, 108, 230 - sh], [x + 136, y + 13 + sh, 107, 230 - sh]); } });
    const r = canvas(512, 512, g => { g.fillStyle = 'rgb(0,150,0)'; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgb(0,14,95)'; for (const [x, y, w, h] of glassy) if (h > 0) g.fillRect(x / 2, y / 2, w / 2, h / 2); });
    return {map: tex(c), rough: tex(r, {data: 1})};
  }
  // מעקות, שערים ורשתות: שקיפות מלאה בין הסורגים
  const iron = () => tex(canvas(512, 512, g => { g.clearRect(0, 0, 512, 512); g.strokeStyle = g.fillStyle = '#2c2f32';
    g.save(); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); g.fillRect(0, 0, 512, 16); g.fillRect(0, 226, 512, 14); g.lineWidth = 9; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16, 236); g.stroke(); if (i % 4 === 1) { g.lineWidth = 6; g.beginPath(); g.arc(i * 32 + 32, 118, 14, 0, 7); g.stroke(); g.lineWidth = 9; } } g.restore();
    g.save(); g.translate(0, 256); g.fillStyle = '#26343a'; g.fillRect(0, 0, 14, 256); g.fillRect(498, 0, 14, 256); g.fillRect(248, 0, 16, 256); g.fillRect(0, 20, 512, 13); g.fillRect(0, 236, 512, 16); g.fillRect(0, 150, 512, 102); g.fillStyle = '#334449'; g.fillRect(22, 160, 218, 70); g.fillRect(272, 160, 218, 70); g.strokeStyle = '#26343a'; g.lineWidth = 9; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 32 + 16, 6 + Math.abs(i % 8 - 3.5) * 3); g.lineTo(i * 32 + 16, 160); g.stroke(); } g.restore(); }));
  const blades = () => tex(canvas(256, 256, g => { for (let i = 0; i < 80; i++) { const x = R(20, 236), t = x + R(-46, 46), h = R(90, 250); g.strokeStyle = pick(['#7f8f45', '#98a057', '#66783a', '#b3a968', '#8a9a4c']); g.lineWidth = R(3, 6.5); g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x, 256 - h * .6, t, 256 - h); g.stroke(); } }));
  const wear = () => { const c = canvas(512, 512, (g, w, h) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h); blot(g, w, h, 26, '#77777766', 20, 80); speck(g, w, h, 9000, ['#0009', '#2229', '#4446'], 1, 4); g.strokeStyle = '#000a'; for (let i = 0; i < 26; i++) { let x = rnd() * w, y = rnd() * h, a = rnd() * 7; g.lineWidth = R(1, 3); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += R(-.8, .8); g.lineTo(x += Math.cos(a) * 14, y += Math.sin(a) * 14); } g.stroke(); } }); return tex(c, {data: 1}); };
  // מדבקות כביש 4x2: ביוב, ניקוז, טלאי, כתם שמן, סימני צמיגים, עלים, סדק, מכסה תקשורת
  const decals = () => tex(canvas(1024, 512, g => { const at = (i, f) => { g.save(); g.translate(i % 4 * 256 + 128, (i >> 2) * 256 + 128); g.beginPath(); g.rect(-126, -126, 252, 252); g.clip(); f(); g.restore(); };
    at(0, () => { g.fillStyle = '#26272a'; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); g.strokeStyle = '#8b8781'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.stroke(); g.fillStyle = '#57534e'; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill(); g.save(); g.clip(); for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { g.fillStyle = (i + j) % 2 ? '#77716a' : '#3f3c39'; g.fillRect(i * 17 - 6, j * 17 - 6, 12, 12); } g.restore(); g.fillStyle = '#57534e'; g.fillRect(-52, -18, 104, 36); g.fillStyle = '#a39c92'; g.font = '800 30px Rubik,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ביוב', 0, 2); });
    at(1, () => { g.fillStyle = '#4a4743'; g.fillRect(-122, -76, 244, 152); g.fillStyle = '#0b0b0c'; for (let i = 0; i < 11; i++) g.fillRect(-108 + i * 20, -62, 11, 124); g.strokeStyle = '#6d6862'; g.lineWidth = 5; g.strokeRect(-118, -72, 236, 144); g.fillStyle = '#5b5752'; g.fillRect(-112, -6, 224, 12); });
    at(2, () => { g.fillStyle = '#3a3b3d8c'; g.beginPath(); g.roundRect(-112, -92, 224, 184, 8); g.fill(); g.strokeStyle = '#26262799'; g.lineWidth = 5; g.stroke(); });
    at(3, () => { for (let i = 0; i < 12; i++) { const x = R(-50, 50), y = R(-50, 50), r = R(16, 60), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#1a1a1b4d'); q.addColorStop(1, '#0a0a0b00'); g.fillStyle = q; g.fillRect(-128, -128, 256, 256); } });
    at(4, () => { for (const x of [-62, 62]) { const q = g.createLinearGradient(0, -128, 0, 128); q.addColorStop(0, '#0b0b0c00'); q.addColorStop(.4, '#0b0b0c88'); q.addColorStop(1, '#0b0b0c00'); g.fillStyle = q; for (let i = 0; i < 4; i++) g.fillRect(x - 14 + i * 7, -128, 5, 256); } });
    at(5, () => { for (let i = 0; i < 46; i++) { g.save(); g.translate(R(-110, 110), R(-110, 110)); g.rotate(rnd() * 7); g.fillStyle = pick(['#8c7a3c', '#a58a45', '#6f7a3a', '#7b5a2e']); g.beginPath(); g.ellipse(0, 0, 8, 3.4, 0, 0, 7); g.fill(); g.restore(); } });
    at(6, () => { g.strokeStyle = '#2b2b2c80'; for (let i = 0; i < 3; i++) { let x = R(-30, 30), y = -124; g.lineWidth = R(1, 2.4); g.beginPath(); g.moveTo(x, y); while (y < 124) g.lineTo(x += R(-15, 15), y += R(8, 20)); g.stroke(); } });
    at(7, () => { g.fillStyle = '#35363a'; g.fillRect(-110, -76, 220, 152); g.fillStyle = '#6f6b66'; g.fillRect(-103, -69, 206, 138); g.strokeStyle = '#3d3b39'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-103 + i * 26, -69); g.lineTo(-103 + i * 26, 69); g.stroke(); } g.beginPath(); g.moveTo(0, -69); g.lineTo(0, 69); g.lineWidth = 7; g.stroke(); }); }));
  const plate = () => { const t = tex(canvas(512, 112, (g, w, h) => { g.fillStyle = '#f5c400'; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 9); g.stroke(); g.fillStyle = '#1b3f94'; g.fillRect(8, 8, 52, h - 16); g.fillStyle = '#fff'; g.font = '700 22px Arial'; g.textAlign = 'center'; g.fillText('IL', 34, 92); g.fillRect(20, 20, 28, 20); g.fillStyle = '#1b3f94'; g.fillRect(20, 23, 28, 3); g.fillRect(20, 34, 28, 3); g.fillStyle = '#121212'; g.font = '800 82px Arial'; g.textBaseline = 'middle'; g.fillText('10·234·56', 288, 60, 420); })); t.flipY = false; return t; };
  // שלטי חנויות, עברית וערבית
  const SHOPS = [['מאפיית הגליל', 'مخبز الجليل', '#7a2e1d', '#ffe9c7'], ['מכולת השכונה', 'بقالة الحي', '#1f5a3a', '#fff'], ['פלאפל וחומוס', 'فلافل وحمص', '#c9971c', '#231a05'], ['בית קפה', 'مقهى', '#2a2422', '#f2d9a8'], ['מספרה', 'صالون حلاقة', '#1d3b5c', '#fff'], ['ספרים וצעצועים', 'كتب وألعاب', '#8e2450', '#fff'], ['פרחי השדה', 'زهور الحقل', '#f0ead9', '#2f6b3c'], ['בית מרקחת', 'صيدلية', '#0f7a5a', '#fff']];
  const shops = () => tex(canvas(1024, 1024, g => SHOPS.forEach(([he, ar, bg, fg], i) => { const y = i * 128; g.fillStyle = bg; g.fillRect(0, y, 1024, 128); g.fillStyle = '#ffffff18'; g.fillRect(0, y, 1024, 5); g.fillStyle = '#0003'; g.fillRect(0, y + 120, 1024, 8); g.fillStyle = fg; g.textBaseline = 'middle'; g.direction = 'rtl'; g.textAlign = 'right'; g.font = '800 72px Rubik,Arial'; g.fillText(he, 990, y + 66, 540); g.textAlign = 'left'; g.font = '700 58px Rubik,"Geeza Pro",Tahoma,Arial'; g.fillText(ar, 34, y + 62, 360); })));
  const awning = () => tex(canvas(128, 128, g => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f3efe6' : '#a63a2c'; g.fillRect(i * 32, 0, 32, 128); } g.fillStyle = '#0002'; g.fillRect(0, 104, 128, 24); }));
  const facadeFar = () => tex(canvas(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { g.fillStyle = '#4a5358'; g.fillRect(i * 85 + 26, j * 85 + 24, 34, 38); } }));
  const soft = () => new THREE.CanvasTexture(canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffff'); q.addColorStop(.5, '#fff7'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));

  // שמיים: כיפה עם מעבר צבע, שמש ועננים שנעים לאט
  // שמיים מצולמים: חצי כדור עליון, מסובב כך שהשמש בתמונה יושבת בכיוון השמש של הסצנה
  function photoSky(sun, map, {az, k, p = 1.3, tint = [1, 1, 1]}) { return new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {map: {value: map}, du: {value: az - Math.atan2(sun.z, sun.x) / (2 * Math.PI) - .5}, k: {value: new THREE.Vector3(...tint).multiplyScalar(k)}, p: {value: p}}, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform sampler2D map;uniform float du,p;uniform vec3 k;void main(){vec3 v=normalize(d);float e=max(asin(clamp(v.y,-1.,1.))/1.5707963,0.);e=pow(e,p);vec3 c=texture2D(map,vec2(atan(v.z,v.x)/6.2831853+.5+du,1.-(1.-e)*90./91.40625)).rgb*k;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}); }
  function sky(sun, P) { const V = k => ({value: new THREE.Vector3(...P[k])});
    const m = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {uTime: Fx.U.uTime, sun: {value: sun}, z: V('z'), o: V('o'), hz: V('hz'), g: V('g'), cl: V('cl'), cd: V('cd'), nt: {value: P.n || 0}}, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 d;uniform float uTime;uniform vec3 sun,z,o,hz,g,cl,cd;uniform float nt;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);
        vec3 c=mix(o,z,pow(y,.46));c=mix(c,hz,exp(-y*9.)*.42);c=mix(c,hz*1.1,pow(s,5.)*exp(-y*4.)*.55*(1.-nt));if(nt>.5&&v.y>.03){vec2 q=floor(v.xz/(v.y+.35)*150.);float r=h(q);c+=vec3(.8,.86,1.)*step(.9972,r)*(.35+.65*h(q+7.))*smoothstep(.03,.3,v.y)*step(length(fract(v.xz/(v.y+.35)*150.)-.5),.32);}
        c+=g*(pow(s,6.)*.10+pow(s,60.)*.35);
        vec2 p=v.xz/(v.y+.11)*1.15+vec2(uTime*.0045,uTime*.0016);float a=fbm(p+3.),b=fbm(p+sun.xz*.16+3.),k=smoothstep(.50,.78,a)*smoothstep(.015,.16,v.y);
        vec3 cc=mix(cd,cl,clamp(.62+(a-b)*3.4,0.,1.));float ci=smoothstep(.45,.9,fbm(p*vec2(.35,1.5)+20.))*.32*smoothstep(.1,.4,v.y);
        c=mix(c,cl*.86,ci);c=mix(c,cc,k*.93);c+=mix(vec3(60.,52.,38.),vec3(1.6,1.7,1.9),nt)*smoothstep(.99965,.9999,s)*(1.-k*.9);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
    const o = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; return o;
  }

  // אטלס תמרורים: 4x4 תאים של 256. שתי השורות התחתונות הן שלטי רחוב רחבים
  const STREETS = [['שדרות האלגוריתם', 'جادة الخوارزمية', 'Algorithm Blvd'], ['רחוב הלולאה', 'شارع الحلقة', 'Loop St'], ['רחוב המשתנה', 'شارع المتغيّر', 'Variable St'], ['רחוב התנאי', 'شارع الشرط', 'Condition St']];
  const signs = () => tex(canvas(1024, 1024, g => {
    const at = (i, j, f) => { g.save(); g.translate(i * 256 + 128, j * 256 + 128); f(); g.restore(); };
    const poly = (n, r, rot, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < n; k++) g.lineTo(Math.cos(rot + k * 2 * Math.PI / n) * r, Math.sin(rot + k * 2 * Math.PI / n) * r); g.fill(); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    at(0, 0, () => { poly(8, 122, Math.PI / 8, '#fff'); poly(8, 113, Math.PI / 8, '#c4161c'); g.fillStyle = '#fff';   // עצור: כף יד
      g.beginPath(); g.roundRect(-34, -8, 66, 72, 22); g.fill(); for (const [x, y, l] of [[-34, -46, 60], [-17, -62, 74], [0, -62, 74], [17, -50, 64]]) { g.beginPath(); g.roundRect(x, y, 14, l, 7); g.fill(); }
      g.save(); g.translate(30, 26); g.rotate(.7); g.beginPath(); g.roundRect(-7, -44, 15, 50, 7); g.fill(); g.restore(); });
    at(1, 0, () => { poly(3, 138, Math.PI / 2, '#c4161c'); poly(3, 92, Math.PI / 2, '#fff'); });
    at(2, 0, () => { poly(48, 120, 0, '#1456a5'); g.strokeStyle = '#fff'; g.lineWidth = 17; for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * 2.094); g.beginPath(); g.arc(0, 0, 60, .3, 1.7); g.stroke(); g.fillStyle = '#fff'; g.translate(Math.cos(.3) * 60, Math.sin(.3) * 60); g.rotate(-1.27); g.beginPath(); g.moveTo(-6, -24); g.lineTo(-6, 24); g.lineTo(30, 0); g.fill(); g.restore(); } });
    at(3, 0, () => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-112, -112, 224, 224, 18); g.fill(); g.fillStyle = '#1456a5'; g.beginPath(); g.roundRect(-104, -104, 208, 208, 14); g.fill(); g.fillStyle = '#fff'; g.font = '800 170px Arial'; g.fillText('P', 4, 10); });
    at(0, 1, () => { g.fillStyle = '#fff'; g.fillRect(-112, -112, 224, 224); g.fillStyle = '#1456a5'; g.fillRect(-104, -104, 208, 208); poly(3, 104, -Math.PI / 2, '#fff'); g.fillStyle = '#111'; g.beginPath(); g.arc(4, -40, 11, 0, 7); g.fill(); g.lineWidth = 11; g.strokeStyle = '#111'; g.lineCap = 'round'; g.beginPath(); g.moveTo(2, -24); g.lineTo(-2, 6); g.lineTo(-20, 38); g.moveTo(-2, 6); g.lineTo(18, 38); g.moveTo(2, -18); g.lineTo(24, 0); g.moveTo(2, -18); g.lineTo(-18, 2); g.stroke(); });
    at(1, 1, () => { poly(48, 122, 0, '#c4161c'); poly(48, 94, 0, '#fff'); g.fillStyle = '#111'; g.font = '800 118px Arial'; g.fillText('50', 0, 8); });
    at(2, 1, () => { g.fillStyle = '#f2c200'; g.fillRect(-120, -34, 240, 68); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(-117, -31, 234, 62); g.fillStyle = '#1b3f94'; g.fillRect(-117, -31, 28, 62); g.fillStyle = '#111'; g.font = '800 44px Arial'; g.fillText('30-CODE', 14, 4); });
    at(3, 1, () => { g.fillStyle = '#1b2a22'; g.fillRect(-120, -120, 240, 240); g.fillStyle = '#fff'; g.font = '800 54px Rubik,Arial'; g.direction = 'rtl'; g.fillText('תחנת', 0, -34); g.fillText('הקוד', 0, 32); });
    STREETS.forEach((s, i) => { const x = (i % 2) * 512, y = 512 + Math.floor(i / 2) * 256; g.fillStyle = '#fff'; g.fillRect(x + 4, y + 60, 504, 136); g.fillStyle = '#12498f'; g.fillRect(x + 12, y + 68, 488, 120); g.fillStyle = '#fff'; g.direction = 'rtl'; g.font = '700 50px Rubik,Arial'; g.fillText(s[0], x + 256, y + 98); g.font = '600 34px Rubik,Tahoma,Arial'; g.fillText(s[1], x + 376, y + 158, 220); g.direction = 'ltr'; g.font = '600 28px Rubik,Arial'; g.fillText(s[2], x + 136, y + 160, 220); });
  }));
  return {photoSky, rnd, R, pick, canvas, tex, windows, iron, blades, wear, decals, plate, SHOPS, shops, awning, facadeFar, soft, sky, signs, STREETS};
})();
