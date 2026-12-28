/* נכסים: כל הטקסטורות והמודלים מוטמעים בקובץ. אין פנייה לרשת */
const Assets = (() => {
  const raw = window.__A || {}, web = window.__W, img = {}, models = {}; let hdr = null;
  const phone = matchMedia('(pointer:coarse)').matches;
  // גרסת הקובץ היחיד מכילה הכול. גרסת הרשת טוענת קבצים מהתיקייה, ולטלפון טקסטורות קטנות
  const HD = window.__HD || [], SKY = {}; let hd = false;
  const url = k => 'assets/' + (/glb$|^env|^sky/.test(k) ? '' : hd && HD.includes(k) ? 'hd/' : phone ? 'm/' : 'tex/') + k.replace('.glb', '.json');
  const unb64 = t => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  async function bytes(k) { if (web) { let e; for (let i = 0; i < 3; i++) try { const r = await fetch(url(k)); if (!r.ok) throw Error(k + ' ' + r.status); return /glb$/.test(k) ? unb64((await r.json()).data.join('')) : await r.arrayBuffer(); } catch (x) { e = x; await new Promise(r => setTimeout(r, 500 * (i + 1))); } throw e; } const b = unb64(raw[k]); if (!/^sky/.test(k)) delete raw[k]; return b; }
  // שמי פנורמה מצולמים לכל שעה ביום, נטענים רק כשצריך. בטלפון חצי רזולוציה
  const picture = async b => { const m = new Image(); m.src = URL.createObjectURL(new Blob([b], {type: 'image/webp'})); await m.decode(); return m; };
  function sky(k) { return SKY[k] ||= (async () => { const f = `sky/${k}${web && phone ? '_m' : ''}.webp`, [s, e] = await Promise.all([bytes(f), bytes(`sky/env_${k}.webp`)].map(async b => picture(await b))); const t = new THREE.Texture(s); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return SKY[k].got = {map: t, hdr: unlog(e)}; })().catch(x => { console.warn(x); return SKY[k].got = null; }); }
  const skyNow = k => SKY[k]?.got;
  async function load(onStep, fine) { hd = !!fine && !!web;
    const names = web || Object.keys(raw), G = {}, max = phone ? 512 : hd ? 2048 : 1024; let n = 0;
    await Promise.all(names.map(async k => {
      const b = await bytes(k); if (/glb$/.test(k)) { G[k] = b; return onStep?.(++n / names.length); }
      const m = new Image(), u = URL.createObjectURL(new Blob([b], {type: 'image/webp'})); m.src = u; await m.decode(); let r = m;
      if (k === 'env.webp') hdr = unlog(m); else { if (m.width > max) { r = document.createElement('canvas'); r.width = max; r.height = m.height * max / m.width; r.getContext('2d').drawImage(m, 0, 0, r.width, r.height); } img[k.replace('.webp', '')] = r; } if (r !== m) URL.revokeObjectURL(u); onStep?.(++n / names.length); }));
    for (const f of ['car', 'models', 'trees', 'street', 'fleet']) { if (!G[f + '.glb']) continue; const g = await new Promise((ok, no) => new THREE.GLTFLoader().parse(G[f + '.glb'], '', ok, no)); g.scene.updateMatrixWorld(true); models[f] = g.scene; }
  }
  // תאורת הסביבה שמורה בקידוד לוגריתמי: x = (2^(10v) - 1) / 16
  function unlog(m) { const c = document.createElement('canvas'), w = c.width = m.width, h = c.height = m.height, g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(m, 0, 0); const d = g.getImageData(0, 0, w, h).data, T = new Float32Array(256).map((_, i) => (2 ** (i / 25.5) - 1) / 16), data = new Float32Array(w * h * 4); for (let i = 0; i < data.length; i++) data[i] = i % 4 === 3 ? 1 : T[d[i]]; return {data, width: w, height: h}; }
  const cache = {};
  function tex(k, {color = /_c$|^leaf/.test(k), repeat, wrap = true, flip = true} = {}) { const id = k + (repeat || ''); if (cache[id]) return cache[id]; const t = new THREE.Texture(img[k]); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); t.anisotropy = 8; t.flipY = flip; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return cache[id] = t; }
  const pbr = (k, o = {}) => ({map: tex(k + '_c', o), normalMap: tex(k + '_n', o), aoMap: tex(k + '_a', o), roughnessMap: tex(k + '_a', o)});
  // תאורת סביבה: מסובבים את התמונה כך שהשמש שבה תתלכד עם השמש של הסצנה
  function env(sunU, tint = [1, 1, 1], src = hdr, az = .5996) { const {data, width: w, height: h} = src, sh = Math.round((sunU - az) * w), out = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + ((x - sh) % w + w) % w) * 4, b = (y * w + x) * 4; out[b] = data[a] * tint[0]; out[b + 1] = data[a + 1] * tint[1]; out[b + 2] = data[a + 2] * tint[2]; out[b + 3] = 1; }
    const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.FloatType); t.flipY = true; t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
  // הופך רשת מכווצת לגאומטריה רגילה, מפוצלת לפי חומר
  function parts(file, name) { const out = [], root = models[file].getObjectByName(name); if (!root) throw Error('חסר מודל ' + name); root.traverse(m => { if (!m.isMesh) return; const g = new THREE.BufferGeometry(), s = m.geometry; for (const k of ['position', 'normal', 'uv']) { const a = s.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) { f[i * a.itemSize] = a.getX(i); f[i * a.itemSize + 1] = a.getY(i); if (a.itemSize > 2) f[i * a.itemSize + 2] = a.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.setIndex(s.index); g.applyMatrix4(m.matrixWorld); out.push({geo: g, mat: m.material.name}); }); return out; }
  return {load, sky, skyNow, tex, pbr, env, parts, models, img};
})();

/* חומרים משותפים והרחבות שיידר: היעלמות עצמים שמסתירים את הרכב, רוח, בלאי ולכלוך */
// ברק חזק חורג מטווח חוצץ הצבע, והזוהר מורח את החריגה לכתמים שחורים. לכן חוסמים כל פיקסל לטווח תקין
THREE.ShaderChunk.opaque_fragment += '\ngl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(24.));\nif(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<100.))gl_FragColor.rgb=vec3(.5);';
const Fx = (() => {
  const U = {uTime: {value: 0}, uCar: {value: new THREE.Vector3()}, uFade: {value: 0}, uWind: {value: 1}, uGr: {value: null}, uNight: {value: 0}};
  function apply(m, o) {
    m.userData.fx = o;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uTime,uWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.wind ? `{ vec3 ip=vec3(0.);
        #ifdef USE_INSTANCING
        ip=instanceMatrix[3].xyz;
        #endif
        float ph=ip.x*.31+ip.z*.23,hh=max(0.,position.y);transformed.x+=uWind*(sin(uTime*1.1+ph)*.011*hh+sin(uTime*4.3+position.x*3.+position.y*4.+ph)*.022);transformed.z+=uWind*(cos(uTime*.9+ph*1.3)*.008*hh+cos(uTime*3.7+position.z*3.+position.y*3.)*.02); }` : ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        w=instanceMatrix*w;
        #endif
        vWp=(modelMatrix*w).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform vec3 uCar;uniform float uFade,uNight;uniform sampler2D uGr;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${o.solid ? '' : `if(uFade>0.){ vec3 ca=uCar-cameraPosition,wv=vWp-cameraPosition;float t=clamp(dot(wv,ca)/dot(ca,ca),0.,1.);float d=length(wv-ca*t);
          float a=smoothstep(uFade,uFade*1.55,d+max(0.,t-.72)*9.);a=min(a,smoothstep(.5,1.5,length(wv)));
          if(vWp.y>.32&&a<1.&&a<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.01)discard; }`}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        ${o.grunge ? 'diffuseColor.rgb*=mix(.80,1.06,texture2D(uGr,vWp.xz*.11+vWp.y*.17).g);' : ''}
        ${o.wall ? 'diffuseColor.rgb*=mix(.88,1.,smoothstep(.1,1.5,vWp.y))*mix(.84,1.05,texture2D(uGr,vec2(vWp.x+vWp.z,vWp.y*.35)*.09).b);' : ''}
        ${o.macro ? `{ vec3 lo=texture2D(map,vMapUv*.137+.31).rgb;float k=dot(lo,vec3(.33))/${o.macro.toFixed(3)};diffuseColor.rgb*=mix(1.,clamp(k,.55,1.5),.75); }` : ''}`);
      if (o.lit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uNight*vec3(1.,.66,.32)*(diffuseColor.rgb+.08)*2.2*step(.52,fract(sin(dot(floor(vWp/vec3(3.3,3.1,3.3)),vec3(12.98,78.2,37.7)))*4375.5));');
      if (o.leaf) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal+vec3(1e-4));vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.24,.26,.12);');
    };
    m.customProgramCacheKey = () => JSON.stringify(o); return m;
  }
  // גרסה זולה של חומר למחשבים חלשים: אור מפוזר בלבד, בלי השתקפויות ומפות נורמלים
  const lite = m => m.userData.lite ??= (() => { if (m.userData.keep || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial && !m.userData.fx) return m; const p = {}; for (const k of ['color', 'map', 'alphaMap', 'alphaTest', 'side', 'vertexColors', 'emissive', 'emissiveMap', 'emissiveIntensity', 'transparent', 'opacity', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits']) p[k] = m[k]; const l = new THREE.MeshLambertMaterial(p); if (m.userData.fx) apply(l, {...m.userData.fx, macro: 0}); l.userData.full = m; l.userData.lite = l; return l; })();
  const std = (p, o = {}) => apply(new THREE.MeshStandardMaterial(p), o), phy = (p, o = {}) => apply(new THREE.MeshPhysicalMaterial(p), o);
  return {U, apply, std, phy, lite};
})();
