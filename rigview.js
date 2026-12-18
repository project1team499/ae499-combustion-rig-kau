/* The whole rig in 3D for the journey and the explorer. Axes as in the CAD: flow = -z, up = +y, mm. */
window.startRigView = function (host, opt = {}) {
  const T = THREE, D = RIGALL, snap = !!opt.snap, calm = !snap && matchMedia('(prefers-reduced-motion:reduce)').matches;
  let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: snap }) } catch (e) { return null }
  if (!R.getContext()) return null;
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.08; R.localClippingEnabled = true;
  const cv = R.domElement; host.prepend(cv); const S = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 20, 12000), G = new T.Group(); S.add(G);
  const E = new T.Scene(); E.background = new T.Color(0x44544e); const soft = (i, x, y, z, w, h, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m) };
  soft(6, 7, 7, 3, 8, 4); soft(3, 4, 3, -8, 4, 7); soft(2.4, 3, 1, 9, 3, 8, 0xbfe6d4); soft(2.5, -9, 4, 0, 10, 3); soft(1.4, 0, -8, 0, 8, 8, 0x8fb5a5);
  S.environment = new T.PMREMGenerator(R).fromScene(E, .03).texture; const key = new T.DirectionalLight(0xffffff, 1.5); key.position.set(900, 1500, 500); S.add(key);
  const glow = new T.PointLight(0xff8a2a, 0, 420, 1.2); glow.position.set(30, 0, -150); S.add(glow);

  // ---- parts ----
  const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, pos = new Int16Array(bin(D.pos)), nor = new Int8Array(bin(D.nor)), idx = new Uint16Array(bin(D.idx));
  const COL = [[0xc3cad0, .75, .36], [0xe08a3c, .5, .42], [0x39424a, .5, .5], [0xb9713a, .85, .32], [0x9fd8ff, 0, .06], [0xf2f1ec, 0, .4], [0xe4e8ec, .8, .26], [0x5fb08d, .35, .45], [0x2f3437, .1, .6]], CAP = [0x7f91a8, 0xe0701c, 0x23282c, 0x8a4f22, 0x6fb9e6, 0xcfcfc8, 0xb9bec6, 0x2f8a66, 0x1b1e20];
  const plane = new T.Plane(new T.Vector3(-1, 0, 0), 9999), plane2 = plane.clone(), meshes = []; let vo = 0, io = 0;
  for (const [id, mat, ex, clip, nv, ni, c] of D.g) {
    const p = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) p[i] = pos[vo * 3 + i] / 20;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nor.slice(vo * 3, (vo + nv) * 3), 3, true)); g.setIndex(new T.BufferAttribute(idx.slice(io, io + ni), 1)); vo += nv; io += ni;
    const [co, me, ro] = COL[mat], m = new T.MeshStandardMaterial({ color: co, metalness: me, roughness: ro, envMapIntensity: .8 }); if (mat == 4) Object.assign(m, { transparent: true, opacity: .32, depthWrite: false });
    const pl = clip == 2 ? plane2 : plane; if (clip) m.clippingPlanes = [pl]; const o = new T.Mesh(g, m); o.userData = { id, ex: new T.Vector3(...ex), base: m.color.clone(), c: new T.Vector3(...c) }; G.add(o); meshes.push(o);
    if (clip && mat != 4) { const b = new T.Mesh(g, new T.MeshBasicMaterial({ color: CAP[mat], side: T.BackSide, clippingPlanes: [pl], polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -(60 + 25 * mat) })); b.raycast = () => { }; o.add(b) } }

  // ---- flow: local axes X = flow, exit of the swirler at X = 22.5 ----
  const F = new T.Group(); F.matrixAutoUpdate = false; F.matrix.set(0, 1, 0, 0, 0, 0, -1, 0, -1, 0, 0, -67.5, 0, 0, 0, 1); G.add(F);
  const time = { value: 0 }, on = {}, want = {}; for (const k of ['air', 'fuel', 'fire', 'cool', 'out', 'beam']) { on[k] = { value: 0 }; want[k] = 0 }
  const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  function path(w, a0, turn, n) { const c = new T.CatmullRomCurve3(w.map(([x, r]) => new T.Vector3(x, r, 0)), false, 'catmullrom', .35), out = []; let a = a0, p = c.getPoint(0); for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n); a -= turn * ramp(-22, -3, q.x) * p.distanceTo(q) / Math.max(q.y, 5); p = q; out.push(new T.Vector3(q.x, q.y * Math.cos(a), q.y * Math.sin(a))) } return new T.CatmullRomCurve3(out) }
  const lineMat = (col, k, gain, rep, sp, add) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { t: time, k, c: { value: new T.Color(col) }, g: { value: gain }, n: { value: rep }, s: { value: sp } },
    vertexShader: 'attribute float ph;varying vec2 u;varying float p;void main(){u=uv;p=ph;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,k,g,n,s;uniform vec3 c;varying vec2 u;varying float p;void main(){float w=fract(u.x*n-t*s+p);float a=.2+.8*pow(w,3.)*smoothstep(1.,.95,w);a*=smoothstep(0.,.04,u.x)*(1.-smoothstep(.9,1.,u.x));gl_FragColor=vec4(mix(c,vec3(1.),pow(w,9.)*.5),a*k*g);}' });
  const tube = (cu, n, r, mat, i, par = F) => { const g = new T.TubeGeometry(cu, n, r, 6); g.setAttribute('ph', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill((i * .618) % 1), 1)); const m = new T.Mesh(g, mat); m.renderOrder = 2; m.raycast = () => { }; par.add(m) };
  const mAir = lineMat(0x64aaff, on.air, 1, 7, .6), mFuel = lineMat(0xffa63d, on.fuel, 1, 5, .5), mBack = lineMat(0xff7a3c, on.fire, .9, 2, .5), mOut = lineMat(0xff5a36, on.out, .85, 5, .55), mCool = lineMat(0x35d08a, on.cool, .95, 3, .4);
  for (let i = 0; i < 12; i++) tube(path([[-690, 20], [-400, 22], [-110, 24], [-45, 27], [-12, 28], [-4.3, 24], [-4.3, 18.5], [-3, 14.6], [0, 13.2], [7, 13.1], [13, 13.8], [18, 17], [23, 21.5], [32, 25], [48, 26], [90, 25], [150, 24], [250, 22]], i * Math.PI / 6 + .2, .56, 420), 520, .95, mAir, i);
  for (let i = 0; i < 6; i++) tube(path([[-340, .8], [-180, .8], [-70, 1.4], [-20, 3.2], [-2, 4.8], [-1, 6.6], [3, 7.3], [12, 7.4], [18, 8.6], [26, 12], [36, 17], [46, 20]], i * Math.PI / 3, .45, 260), 300, .7, mFuel, i);
  for (let i = 0; i < 7; i++) tube(path([[75, 18], [66, 13.5], [54, 9.5], [40, 7], [28, 6], [17, 6.6]], i * .9, .5, 90), 110, .6, mBack, i);
  for (let i = 0; i < 9; i++) tube(path([[180, 20], [262, 22], [420, 22], [700, 22], [880, 18], [908, 9], [925, 12], [1020, 20], [1190, 22]], i * .7, .08, 160), 220, 1, mOut, i);
  for (let i = 0; i < 20; i++) { const s = i / 20 * 4, e = s | 0, f = (s - e) * 2 - 1, R0 = 55, [x, y] = [[R0, f * R0], [-f * R0, R0], [-R0, -f * R0], [f * R0, -R0]][e], l = Math.hypot(x, y); tube(new T.CatmullRomCurve3([[x / l * 150, y / l * 150, -36], [x * 1.12, y * 1.12, -36], [x, y, -62], [x, y, -165], [x, y, -272], [x * 1.1, y * 1.1, -298]].map(v => new T.Vector3(...v))), 90, 1.3, mCool, i, G) }
  const bm = new T.Mesh(new T.BoxGeometry(1500, 15, 50), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: T.AdditiveBlending, uniforms: { k: on.beam }, vertexShader: 'varying float x;void main(){x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying float x;void main(){gl_FragColor=vec4(.1,.95,.5,.30*k*(1.-smoothstep(380.,750.,abs(x))));}' })); bm.position.set(0, 0, -116); bm.raycast = () => { }; bm.renderOrder = 4; G.add(bm);

  // ---- flame: soft particles coloured by the Fluent mid-plane temperature ----
  const Q = RIG.flame, raw = new Uint16Array(bin(Q.T)), tex = new Uint8Array(Q.w * Q.h * 4); for (let i = 0; i < raw.length; i++) { tex[4 * i] = Math.min(255, Math.max(0, (raw[i] - 290) / 2160 * 255)); tex[4 * i + 3] = 255 }
  const dt = new T.DataTexture(tex, Q.w, Q.h); dt.minFilter = dt.magFilter = T.LinearFilter; dt.needsUpdate = true; const NP = 5200, seed = new Float32Array(NP * 4); let rs = 11; for (let i = 0; i < seed.length; i++) seed[i] = (rs = rs * 16807 % 2147483647) / 2147483647;
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3)); fg.setAttribute('s', new T.BufferAttribute(seed, 4));
  const fire = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, k: on.fire, m: { value: dt }, px: { value: 1 } },
    vertexShader: `uniform float t,k,px;uniform sampler2D m;attribute vec4 s;varying vec3 col;varying float al;float Tm(float d,float y){return texture2D(m,vec2((190.+d+.5)/${Q.w}.,(32.-y+.5)/${Q.h}.)).r*2160.+290.;}
void main(){float l=fract(s.x+t*(.16+.12*s.w)),b=step(s.y,.14);float d=mix(l*244.-4.,56.*(1.-l)-5.,b);float B=mix(15.,28.5,smoothstep(-5.,16.,d)),r=mix(B*sqrt(s.y),(2.+9.*s.w)*(.55+.45*l),b);float a=s.z*6.2832-(d*.03*(1.-2.*b)+t*.6);
float n=sin(d*.11-t*5.+s.z*20.)*1.4+sin(d*.23+t*7.+s.w*31.)*.9;r=clamp(r+n*smoothstep(8.,50.,d),0.,29.);vec3 p=vec3(22.5+d,clamp(r*cos(a)*1.06,-29.,29.),clamp(r*sin(a)*1.06,-29.,29.));float c=.5-.5*cos(a);float K=mix(Tm(d,r),Tm(d,-r),c);float h=smoothstep(750.,2150.,K);
col=mix(vec3(1.,.12,.01),mix(vec3(1.,.27,.025),vec3(1.,.42,.075),smoothstep(.6,1.,h)),smoothstep(.0,.55,h));al=h*k*mix(1.,.5,b)*(1.-smoothstep(40.,200.,d)*.8)*(1.-smoothstep(205.,240.,d))*smoothstep(-6.,4.,d)*(.05+.017*sin(t*9.+s.w*40.));
vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(6.+9.*s.w*s.w+6.*h)/-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'varying vec3 col;varying float al;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.6)*smoothstep(1.,.7,r)*al;gl_FragColor=vec4(col+vec3(0.,.1,.12)*a,a*.8);}' })); fire.frustumCulled = false; fire.renderOrder = 3; fire.raycast = () => { }; F.add(fire);

  // ---- camera stops ----  [target x y z, yaw, pitch, distance, distance on a tall screen, cut, what runs, labels]
  const STOP = opt.stops || [], tags = []; let cur = { t: new T.Vector3(0, 180, -330), yaw: .5, pit: .28, d: 3600, cut: 0, sw: 0, ex: 0 }, goal = { t: cur.t.clone(), yaw: .5, pit: .28, d: 3600, cut: 0, sw: 0, ex: 0 }, stop = -1, free = false, uy = 0, up = 0, uz = 1, W = 0, H = 0, vis = true, last = 0, raf = 0, hot = -1, lit = 0;
  const kick = () => { if (!raf && !snap) raf = requestAnimationFrame(frame) };
  function go(i, jump) { const s = STOP[i]; if (!s) return; const same = i == stop; if (!same) { stop = i; uy = up = 0; uz = 1; for (const t of tags) t.e.remove(); tags.length = 0; for (const [tx, p, c] of s.tags || []) { const e = document.createElement('span'); e.className = 'tag'; e.textContent = opt.say ? opt.say(tx) : tx; e.style.setProperty('--c', c); host.append(e); tags.push({ e, p: new T.Vector3(...p) }) } }
    const tall = W / H < 1; goal = { t: new T.Vector3(...s.at), yaw: s.yaw, pit: s.pit, d: tall ? s.tall || s.d * 1.35 : s.d, cut: same ? goal.cut : s.cut || 0, sw: s.sw || 0, ex: same ? goal.ex : s.ex || 0 }; for (const k in want) want[k] = (s.run || '').includes(k) ? 1 : 0; if (jump || calm) { cur = { ...goal, t: goal.t.clone() }; for (const k in want) on[k].value = want[k] } kick() }
  function size() { W = host.clientWidth; H = host.clientHeight; if (!W || !H) return; const r = snap ? 1 : Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : 1.6); R.setPixelRatio(r); R.setSize(W, H, false); cam.aspect = W / H; fire.material.uniforms.px.value = H * r * .5 / Math.tan(cam.fov * Math.PI / 360); if (stop >= 0) go(stop); kick() }
  const tmp = new T.Vector3();
  function draw(dtm) {
    time.value += calm ? 0 : dtm; const k = calm ? 1 : 1 - Math.exp(-dtm * (free ? 6 : 2.6)), L = (a, b, q = k) => a + (b - a) * q; cur.t.lerp(goal.t, k); for (const n of ['yaw', 'pit', 'cut', 'sw', 'ex']) cur[n] = L(cur[n], goal[n]); cur.d = Math.exp(L(Math.log(cur.d), Math.log(goal.d))); for (const n in on) on[n].value = L(on[n].value, want[n], calm ? 1 : 1 - Math.exp(-dtm * 2.2));
    plane.constant = cur.cut > .995 ? .03 : 330 * (1 - cur.cut) ** 1.4; plane2.constant = cur.sw > .99 ? .03 : 30 * (1 - cur.sw); for (const o of meshes) o.position.copy(o.userData.ex).multiplyScalar(cur.ex); for (const o of meshes) if (o.userData.id == 3) o.visible = cur.sw < .5; F.visible = cur.ex < .02; glow.intensity = on.fire.value * 2200 * (1 + (calm ? 0 : .08 * Math.sin(time.value * 23)));
    const sway = calm || free ? 0 : Math.sin(time.value * .25) * .06, y = cur.yaw + uy + sway, p = Math.min(1.3, Math.max(-.6, cur.pit + up)), d = cur.d * uz; cam.position.set(cur.t.x + Math.cos(y) * Math.cos(p) * d, cur.t.y + Math.sin(p) * d, cur.t.z + Math.sin(y) * Math.cos(p) * d); cam.near = Math.max(5, d * .05); cam.far = d * 3 + 3000; cam.lookAt(cur.t); cam.updateProjectionMatrix();
    const tall = W / H < 1; if (opt.shift) cam.setViewOffset(W, H, tall ? 0 : (document.documentElement.dir == 'rtl' ? 1 : -1) * W * opt.shift, tall ? H * (free ? .27 : .13) : 0, W, H); else cam.clearViewOffset(); R.render(S, cam);
    for (const g of tags) { tmp.copy(g.p).project(cam); const x = (tmp.x + 1) / 2 * W, yy = (1 - tmp.y) / 2 * H, w = g.e.offsetWidth, f = x + w > W - 6; g.e.classList.toggle('f', f); g.e.style.opacity = x > 0 && x < W && yy > 0 && yy < H ? 1 : 0; g.e.style.transform = `translate(${(f ? x - w : x).toFixed(1)}px,${yy.toFixed(1)}px)` }
    if (!lit++) host.classList.add('live') }
  function frame(ms) { raf = 0; const d = Math.min(.05, (ms - last) / 1000 || .016); last = ms; draw(d); if (vis) kick() }
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) { last = performance.now(); kick() } }, { rootMargin: '80px' }).observe(host); new ResizeObserver(size).observe(host);

  // ---- explorer ----
  const paint = () => { for (const o of meshes) { const s = hot < 0 || o.userData.id == hot; o.material.color.copy(o.userData.base).multiplyScalar(s ? 1 : .34); o.material.emissive.setHex(hot >= 0 && s ? 0x3a1400 : 0) } kick() }; const ray = new T.Raycaster(); let x0, y0, x1, y1, held = false;
  cv.addEventListener('pointerdown', e => { if (!free) return; held = true; x0 = x1 = e.clientX; y0 = y1 = e.clientY; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { if (!held) return; uy += (e.clientX - x1) * .006; if (e.pointerType != 'touch') up += (e.clientY - y1) * .005; x1 = e.clientX; y1 = e.clientY; kick() }); cv.addEventListener('pointercancel', () => held = false);
  cv.addEventListener('pointerup', e => { if (!held) return; held = false; if (Math.hypot(e.clientX - x0, e.clientY - y0) > 7) return; const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects(meshes, false).find(q => q.object.userData.id != 13 && !(cur.cut > .5 && q.object.material.clippingPlanes?.length && q.point.x > 1)); api.pick(h ? h.object.userData.id : -1, true) });
  const api = { go, size, draw, stops: STOP, get step() { return stop }, explore(v) { free = v; cv.style.cursor = v ? 'grab' : ''; cv.style.touchAction = 'pan-y'; if (!v) { hot = -1; paint(); uy = up = 0; uz = 1 } kick() }, explode(v) { goal.ex = v; const s = STOP[stop], tall = W / H < 1; if (s) goal.d = (tall ? s.tall || s.d * 1.35 : s.d) * (1 + .12 * v); kick() }, cut(v) { goal.cut = v ? 1 : 0; kick() }, turn(a) { uy += a; kick() }, zoom(f) { uz = Math.min(1.6, Math.max(.25, uz * f)); kick() },
    pick(id, user) { hot = id; paint(); if (opt.onpick) opt.onpick(id, user) }, relabel() { const s = stop, e = goal.ex, c = goal.cut; stop = -1; go(s); goal.ex = e; goal.cut = c }, R, time };
  size(); return api };
