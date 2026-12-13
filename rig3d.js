/* 3D swirler for the opening of the page. Axis: +X = flow, mm. Geometry from the CAD; flame coloured by the Fluent field. */
window.startRig3D = function (host, ui) {
  const T = THREE, D = RIGSW, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, snap = window.__snap;
  let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!snap }) } catch (e) { return null }
  if (!R.getContext()) return null;
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  const cv = R.domElement; host.append(cv);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 20, 2000), G = new T.Group(); S.add(G);

  // studio light
  const E = new T.Scene(); E.background = new T.Color(0x3a4a45);
  const soft = (i, x, y, z, w, h, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m) };
  soft(7, -3, 7, 4, 8, 4); soft(3, 8, 3, 5, 4, 7); soft(2, -9, 1, 2, 3, 8, 0xbfe6d4); soft(3, 0, 4, -9, 10, 3);
  S.environment = new T.PMREMGenerator(R).fromScene(E, .02).texture;
  const key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(-120, 210, 170); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -75, right: 75, top: 60, bottom: -60, near: 50, far: 500 }); key.shadow.bias = -.0008; key.shadow.normalBias = .25; S.add(key);
  const glow = new T.PointLight(0xff8a2a, 0, 125, 1.3); glow.position.set(78, -6, 8); S.add(glow);

  // swirler
  const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const pos = new Int16Array(bin(D.pos)), fp = new Float32Array(pos.length); for (let i = 0; i < pos.length; i++) fp[i] = pos[i] / 400;
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(fp, 3)); geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(D.nor)), 3, true)); geo.setIndex(new T.BufferAttribute(new Uint16Array(bin(D.idx)), 1));
  const M = [[0xd3d9de, .7, .34], [0x2f6fed, .25, .38], [0x19a974, .25, .38], [0x2c3b45, .1, .7], [0xd07a2c, .6, .38]].map(([c, m, r]) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMapIntensity: .75 }));
  const quarter = new T.Group();
  for (const [part, cl, o, n] of D.groups) { const g = new T.BufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.setIndex(geo.index); g.setDrawRange(o, n); const m = new T.Mesh(g, M[cl]); m.castShadow = m.receiveShadow = true; (part == 'quarter' ? quarter : G).add(m) }
  G.add(quarter);

  // chamber: the four edges of the 60 x 60 mm liner passage and its back walls
  const X0 = 22.5, LEN = 170, bar = new T.MeshBasicMaterial({ color: 0xcfe3d9, transparent: true, opacity: .2 });
  for (const [y, z] of [[30, 30], [30, -30], [-30, 30], [-30, -30]]) { const m = new T.Mesh(new T.BoxGeometry(LEN, .7, .7), bar); m.position.set(X0 + LEN / 2, y, z); G.add(m) }
  for (const x of [X0, X0 + LEN]) for (const [w, h, y, z] of [[.7, 60, 0, 30], [.7, 60, 0, -30], [60, .7, 30, 0], [60, .7, -30, 0]]) { const m = new T.Mesh(new T.BoxGeometry(.7, h, w), bar); m.position.set(x, y, z); G.add(m) }
  const wall = new T.MeshBasicMaterial({ color: 0x9fc7b5, transparent: true, opacity: .07, side: 2, depthWrite: false });
  { const a = new T.Mesh(new T.PlaneGeometry(LEN, 60), wall); a.position.set(X0 + LEN / 2, 0, -30); G.add(a); const b = new T.Mesh(new T.PlaneGeometry(LEN, 60), wall); b.rotation.x = Math.PI / 2; b.position.set(X0 + LEN / 2, -30, 0); G.add(b) }

  // ---- streams: one animated line per vane passage ----
  const time = { value: 0 }, on = { air: { value: 0 }, fuel: { value: 0 }, fire: { value: 0 } };
  const air = [[-4.3, 34], [-4.3, 24], [-4.3, 18.5], [-3, 14.6], [0, 13.2], [7, 13.1], [13, 13.8], [18, 17], [23, 21.5], [32, 25.5], [48, 27], [80, 26.5], [125, 25], [185, 24]];
  const fuelP = [[-2, 4.8], [-1, 6.6], [3, 7.3], [12, 7.4], [18, 8.6], [26, 12], [36, 17], [46, 20]];
  const back = [[75, 18], [66, 13.5], [54, 9.5], [40, 7], [28, 6], [17, 6.6]];
  const V3 = (x, r, a) => new T.Vector3(x, r * Math.cos(a), r * Math.sin(a));
  function path(w, dir, a0, turn) { // turning speed ~ 1/r, so the air spins faster as it moves in
    const c = new T.CatmullRomCurve3(w.map(([x, r]) => new T.Vector3(x, r, 0))), n = 130, out = []; let a = a0, p = c.getPoint(0);
    for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n); a += dir * turn * p.distanceTo(q) / Math.max(q.y, 5); p = q; out.push(V3(q.x, q.y, a)) } return new T.CatmullRomCurve3(out) }
  const lineMat = (col, k, gain, fade) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, k, c: { value: new T.Color(col) }, g: { value: gain }, f: { value: fade } },
    vertexShader: 'attribute float ph;varying vec2 u;varying float p;void main(){u=uv;p=ph;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,k,g,f;uniform vec3 c;varying vec2 u;varying float p;void main(){float w=fract(u.x*2.2-t*.55+p);float a=.16+.84*pow(w,3.)*smoothstep(1.,.96,w);a*=smoothstep(0.,.06,u.x)*(1.-smoothstep(f*.55,f,u.x));gl_FragColor=vec4(mix(c,vec3(1.),pow(w,9.)*.55),a*k*g);}' });
  function lines(w, dir, n, turn, r, col, k, gain, off, fade) {
    const mat = lineMat(col, k, gain, fade);
    for (let i = 0; i < n; i++) { const g = new T.TubeGeometry(path(w, dir, off + i * 2 * Math.PI / n, turn), 150, r, 6); g.setAttribute('ph', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill((i * .618) % 1), 1)); const m = new T.Mesh(g, mat); m.renderOrder = 2; G.add(m) } }
  lines(air, -1, 12, .56, .42, 0x5b9bff, on.air, .95, .2, .8); lines(fuelP, -1, 10, .45, .3, 0xffb054, on.fuel, 1, .1, 1); lines(back, -1, 7, .5, .5, 0xff7a3c, on.fire, .95, .3, 1.02);

  // ---- flame: soft particles carried by the swirl, coloured by the Fluent mid-plane temperature ----
  const F = RIG.flame, raw = new Uint16Array(bin(F.T)), tex = new Uint8Array(F.w * F.h * 4);
  for (let i = 0; i < raw.length; i++) { const v = Math.min(255, Math.max(0, (raw[i] - 290) / 2160 * 255)); tex[4 * i] = v; tex[4 * i + 3] = 255 }
  const dt = new T.DataTexture(tex, F.w, F.h); dt.minFilter = dt.magFilter = T.LinearFilter; dt.needsUpdate = true;
  const NP = 3400, seed = new Float32Array(NP * 4), zero = new Float32Array(NP * 3); let rs = 7; const rnd = () => (rs = rs * 16807 % 2147483647) / 2147483647; for (let i = 0; i < seed.length; i++) seed[i] = rnd();
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(zero, 3)); fg.setAttribute('s', new T.BufferAttribute(seed, 4));
  const fire = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, k: on.fire, m: { value: dt }, px: { value: 1 } },
    vertexShader: `uniform float t,k,px;uniform sampler2D m;attribute vec4 s;varying vec3 col;varying float al;
float Tm(float d,float y){return texture2D(m,vec2((190.+d+.5)/${F.w}.,(32.-y+.5)/${F.h}.)).r*2160.+290.;}
void main(){float l=fract(s.x+t*(.2+.16*s.w)),b=step(s.y,.16);float d=mix(l*176.-4.,56.*(1.-l)-5.,b);
float B=mix(15.,28.5,smoothstep(-5.,16.,d)),r=mix(B*sqrt(s.y),(2.+9.*s.w)*(.55+.45*l),b);float a=s.z*6.2832-(d*.03*(1.-2.*b)+t*.6);
float n=sin(d*.11-t*5.+s.z*20.)*1.4+sin(d*.23+t*7.+s.w*31.)*.9;r=clamp(r+n*smoothstep(8.,50.,d),0.,29.);vec3 p=vec3(22.5+d,clamp(r*cos(a)*1.06,-29.,29.),clamp(r*sin(a)*1.06,-29.,29.));
float c=.5-.5*cos(a);float K=mix(Tm(d,r),Tm(d,-r),c);float h=smoothstep(750.,2150.,K);
col=mix(vec3(1.,.12,.01),mix(vec3(1.,.27,.025),vec3(1.,.42,.075),smoothstep(.6,1.,h)),smoothstep(.0,.55,h));
al=h*k*mix(1.,.42,b)*(1.-smoothstep(30.,150.,d)*.9)*(1.-smoothstep(150.,172.,d))*smoothstep(-6.,4.,d)*(.105+.04*sin(t*9.+s.w*40.));vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(6.+9.*s.w*s.w+6.*h)/-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'varying vec3 col;varying float al;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.6)*smoothstep(1.,.7,r)*al;gl_FragColor=vec4(col+vec3(0.,.1,.12)*a,a*.8);}' }));
  fire.frustumCulled = false; fire.renderOrder = 3; G.add(fire);
  const flash = new T.Sprite(new T.SpriteMaterial({ blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#bfe0ff'); r.addColorStop(1, 'rgba(60,120,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c) })() }));
  flash.position.set(47, -27, 0); flash.scale.set(60, 60, 1); G.add(flash);

  // ---- labels that follow the part ----
  const tags = [['12 curved vanes', [-4.3, 22.4, 2.45], '#8db9ff'], ['Hot gas flows back', [50, 8, 1.2], '#ffb08a'], ['Fuel tube, 56 holes', [-50, 4.8, 2.1], '#ffc48a'], ['Flame', [80, 27, -.2], '#ffd9a8']].map(([t, p, c]) => {
    const e = document.createElement('span'); e.className = 'tag'; e.textContent = t; e.style.setProperty('--c', c); host.append(e); const n = V3(0, 1, p[2] > 2 ? .3 : p[2]); return { t, e, p: V3(p[0], p[1], p[2]), n, w: 0 } });

  // ---- camera ----
  let yaw = -.02, pit = .36, ty = yaw, tp = pit, held = false, used = false, W = 0, H = 0, wide = true, open = 1, to = 1, vis = true, last = 0, lit = 0;
  const tgt = new T.Vector3();
  function size() { W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; const d = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75); R.setPixelRatio(d); R.setSize(W, H, false); cam.aspect = W / H; fire.material.uniforms.px.value = H * d * .5 / Math.tan(cam.fov * Math.PI / 360); wide = W / H > 1.25; kick() }
  function place() { const sway = used || calm ? 0 : Math.sin(time.value * .32) * .2, a = yaw + sway + .42, dist = (wide ? 292 : 290) / Math.min(1, cam.aspect / (wide ? 1.35 : 1.02)); tgt.set(wide ? 33 : 22, wide ? -2 : 0, 0); cam.position.set(tgt.x + Math.sin(a) * Math.cos(pit) * dist, Math.sin(pit) * dist, Math.cos(a) * Math.cos(pit) * dist); cam.lookAt(tgt); cam.updateProjectionMatrix() }
  const tmp = new T.Vector3(), tmn = new T.Vector3();
  function labels() { for (const g of tags) { tmp.copy(g.p).project(cam); tmn.copy(cam.position).sub(g.p).normalize(); const show = g === tags[3] || g === tags[1] ? on.fire.value > .5 : tmn.dot(g.n) > -.35; g.e.style.opacity = show ? 1 : 0; const x = (tmp.x + 1) / 2 * W, wd = g.e.offsetWidth, flip = x + wd > W - 4; g.e.classList.toggle('f', flip); g.e.style.transform = `translate(${(flip ? x - wd : x).toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px)` } }
  const st = { air: 1, fuel: 1, fire: 1 };
  let fl = 0;
  function frame(ms) {
    raf = 0; const dtm = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (!calm || snap) time.value += dtm;
    const k = calm ? 1 : 1 - Math.exp(-dtm * 4.5); on.air.value += (st.air - on.air.value) * k; on.fuel.value += (st.fuel - on.fuel.value) * k; on.fire.value += (st.fire - on.fire.value) * (calm ? 1 : 1 - Math.exp(-dtm * 3));
    if (Math.abs(to - open) > .001) { open += (to - open) * k; R.shadowMap.needsUpdate = true } else open = to;
    quarter.visible = open < .985; quarter.position.set(0, open * 38, open * 38); quarter.scale.setScalar(1 - .25 * Math.max(0, open - .6));
    yaw += (ty - yaw) * (calm ? 1 : Math.min(1, dtm * 9)); pit += (tp - pit) * (calm ? 1 : Math.min(1, dtm * 9));
    fl = Math.max(0, fl - dtm * 2.2); flash.material.opacity = fl; glow.intensity = on.fire.value * 1000 * (1 + (calm ? 0 : .09 * Math.sin(time.value * 23) + .06 * Math.sin(time.value * 37)));
    place(); R.render(S, cam); labels(); if (!lit++) host.classList.add('live');
    if (vis && (!calm || Math.abs(to - open) > .001)) kick() }
  let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(frame) };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) { last = performance.now(); kick() } }).observe(host);
  new ResizeObserver(size).observe(host);
  let px0, py0; cv.addEventListener('pointerdown', e => { held = used = true; px0 = e.clientX; py0 = e.clientY; cv.setPointerCapture(e.pointerId); host.classList.add('used') });
  cv.addEventListener('pointermove', e => { if (!held) return; ty -= (e.clientX - px0) * .008; if (e.pointerType != 'touch') tp = Math.min(1.25, Math.max(-.5, tp + (e.clientY - py0) * .006)); px0 = e.clientX; py0 = e.clientY; kick() });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => held = false);
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '3D model of the swirler. Use the arrow keys to turn it.');
  cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; if (!m) return; e.preventDefault(); used = true; ty += m[0]; tp = Math.min(1.25, Math.max(-.5, tp + m[1])); kick() });
  size();
  return { tags(f) { for (const g of tags) g.e.textContent = f(g.t); kick() }, set(a) { Object.assign(st, a); kick() }, spark() { fl = 1; kick() }, open(v) { to = v ? 1 : 0; kick() }, state: st, jump() { on.air.value = st.air; on.fuel.value = st.fuel; on.fire.value = st.fire; open = to }, look(y, p) { yaw = ty = y; pit = tp = p; used = true; kick() }, R };
};
