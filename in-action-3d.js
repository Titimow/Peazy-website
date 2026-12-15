/* Peazy in action: the 3D layer (hero brain and knowledge graph). three.js, vendored. All data is illustrative. */
import * as THREE from './vendor/three.min.js';

const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function webgl() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

/* one glow-point shader for everything: soft additive sprites with a bright core */
const VERT = `
uniform float uTime; uniform float uPix; uniform float uProg; uniform vec4 uBoost; uniform float uBreath;
attribute vec3 aStart; attribute vec3 aColor; attribute float aSize; attribute float aPhase; attribute float aRegion; attribute float aFade;
varying vec3 vColor; varying float vAlpha;
void main(){
  float e = 1.0 - pow(1.0 - clamp(uProg, 0.0, 1.0), 3.0);
  vec3 p = mix(aStart, position, e);
  p *= 1.0 + uBreath * sin(uTime * 1.3 + aPhase);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float b = 0.0;
  if (aRegion > 0.5) { b = aRegion < 1.5 ? uBoost.x : (aRegion < 2.5 ? uBoost.y : (aRegion < 3.5 ? uBoost.z : uBoost.w)); }
  float tw = 0.72 + 0.28 * sin(uTime * 2.3 + aPhase * 7.0);
  gl_PointSize = aSize * (1.0 + b * 0.9) * uPix / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
  vColor = aColor * (0.85 + b * 1.1);
  vAlpha = tw * (0.2 + 0.8 * e) * (1.0 - 0.85 * aFade);
}`;
const FRAG = `
varying vec3 vColor; varying float vAlpha;
void main(){
  vec2 c = gl_PointCoord - 0.5; float d = length(c);
  if (d > 0.5) discard;
  float glow = pow(smoothstep(0.5, 0.0, d), 2.2);
  float core = smoothstep(0.14, 0.0, d);
  gl_FragColor = vec4(vColor * glow + vec3(core * 0.6), (glow * 0.7 + core * 0.8) * vAlpha);
}`;
function glowMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPix: { value: 1 }, uProg: { value: 1 }, uBoost: { value: new THREE.Vector4() }, uBreath: { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
}
function pointGeo(n) {
  const g = new THREE.BufferGeometry();
  const add = (k, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
  add('position', 3); add('aStart', 3); add('aColor', 3); add('aSize', 1); add('aPhase', 1); add('aRegion', 1); add('aFade', 1);
  return g;
}
function project(v, camera, W, H) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, z: p.z }; }

/* =========================================================
   HERO: the brain
   ========================================================= */
function hero() {
  const host = $('#hero3d'), labelsEl = $('#hero-labels'), section = $('#top');
  if (!host) return;
  if (!webgl()) { document.body.classList.add('no3d'); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { document.body.classList.add('no3d'); return; }
  const pr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pr); renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200); camera.position.set(0, 0, 10);
  const root = new THREE.Group(); scene.add(root);
  const brain = new THREE.Group(); brain.scale.setScalar(1.45); root.add(brain);
  const R = rng(7);
  const REG = [
    { n: 'Memory', c: 0x5EE6C3, t: 'One governed source of every price, cost, customer and contract. Nothing is overwritten, so the brain knows what was true on any date.', s: 'Every price traceable' },
    { n: 'Hard maths', c: 0xF6D140, t: 'Waterfalls, margin floors, indexation and margin bridges. Deterministic and auditable. A model never improvises a price.', s: '0 prices improvised by AI' },
    { n: 'Agents', c: 0x9BCB4E, t: 'Specialised agents read contracts, spot customers who break their pattern and write briefings. They reason over the same data and only ever propose.', s: 'Prepare, never auto-send' },
    { n: 'Guardrails', c: 0x8B7CF6, t: 'Approvals, permissions and an append-only audit log. Every answer the brain gives carries its because.', s: 'Every decision logged, with why' }
  ];
  const regionOf = (x, y, z) => z > 0.55 ? 2 : (y > 0.28 ? 1 : (z < -0.62 ? 3 : 0));

  /* brain-shaped point cloud: two folded hemispheres */
  const surf = [], inner = [];
  while (surf.length < 1700) {
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const x = s * Math.cos(th), y = u, z = s * Math.sin(th);
    if (Math.abs(x) < 0.07 && y > -0.1) continue; /* fissure between hemispheres */
    const side = x >= 0 ? 1 : -1;
    const fold = 1 + 0.075 * Math.sin(9 * th + 3 * y) * Math.sin(7 * y + 2 * z) + 0.045 * Math.sin(17 * z + 5 * x);
    let px = x * 1.02 * fold + side * 0.07, py = y * 0.92 * fold, pz = z * 1.36 * fold;
    if (py < -0.42) py = -0.42 + (py + 0.42) * 0.5;
    surf.push([px, py, pz]);
  }
  while (inner.length < 450) {
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), k = 0.25 + 0.6 * Math.cbrt(R());
    inner.push([s * Math.cos(th) * k, u * 0.8 * k, s * Math.sin(th) * 1.25 * k]);
  }
  const all = surf.concat(inner), N = all.length;
  const g = pointGeo(N), A = g.attributes, tmp = new THREE.Color(), white = new THREE.Color(0xffffff);
  const cent = REG.map(() => new THREE.Vector3()), cnt = [0, 0, 0, 0];
  all.forEach((p, i) => {
    const r = regionOf(p[0], p[1], p[2]), isSurf = i < surf.length;
    A.position.setXYZ(i, p[0], p[1], p[2]);
    const sr = 6 + R() * 8, su = R() * 2 - 1, st = R() * Math.PI * 2, ss = Math.sqrt(1 - su * su);
    A.aStart.setXYZ(i, ss * Math.cos(st) * sr, su * sr, ss * Math.sin(st) * sr);
    tmp.set(REG[r].c).lerp(white, R() * 0.25);
    if (R() < 0.04) tmp.set(0xffffff);
    A.aColor.setXYZ(i, tmp.r, tmp.g, tmp.b);
    A.aSize.setX(i, isSurf ? 13 + R() * 13 + (R() < 0.05 ? 26 : 0) : 9 + R() * 7);
    A.aPhase.setX(i, R() * 6.283);
    A.aRegion.setX(i, r + 1);
    A.aFade.setX(i, isSurf ? 0 : 0.35);
    if (isSurf) { cent[r].x += p[0]; cent[r].y += p[1]; cent[r].z += p[2]; cnt[r]++; }
  });
  cent.forEach((c, i) => { c.divideScalar(cnt[i] || 1); c.multiplyScalar(1.12); });
  const bMat = glowMat(); bMat.uniforms.uBreath.value = 0.008;
  const bPts = new THREE.Points(g, bMat); bPts.frustumCulled = false; brain.add(bPts);

  /* synapses: link each surface point to its nearest neighbours */
  const edges = [], seen = new Set(), adj = surf.map(() => []);
  for (let i = 0; i < surf.length; i++) {
    const a = surf[i], best = [];
    for (let j = 0; j < surf.length; j++) {
      if (i === j) continue;
      const b = surf[j], dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], d = dx * dx + dy * dy + dz * dz;
      if (d > 0.075) continue;
      best.push([d, j]);
    }
    best.sort((p, q) => p[0] - q[0]);
    best.slice(0, 3).forEach(([, j]) => { const k = i < j ? i + '_' + j : j + '_' + i; if (seen.has(k)) return; seen.add(k); adj[i].push([edges.length, j]); adj[j].push([edges.length, i]); edges.push([i, j]); });
  }
  const lPos = new Float32Array(edges.length * 6), lCol = new Float32Array(edges.length * 6);
  edges.forEach(([i, j], e) => {
    [i, j].forEach((v, k) => {
      const p = surf[v], c = new THREE.Color(REG[regionOf(p[0], p[1], p[2])].c).multiplyScalar(0.55);
      lPos.set(p, e * 6 + k * 3); lCol.set([c.r, c.g, c.b], e * 6 + k * 3);
    });
  });
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3)); lGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
  const lMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  brain.add(new THREE.LineSegments(lGeo, lMat));

  /* signals firing through the synapses */
  const NP = 130, pulses = [], pGeo = pointGeo(NP), pMat = glowMat();
  for (let k = 0; k < NP; k++) {
    let v = Math.floor(R() * surf.length); while (!adj[v].length) v = Math.floor(R() * surf.length);
    const pick = adj[v][Math.floor(R() * adj[v].length)];
    pulses.push({ from: v, to: pick[1], t: R(), sp: 1.2 + R() * 1.8 });
    const c = new THREE.Color(R() < 0.6 ? 0xFFE58A : 0xffffff);
    pGeo.attributes.aColor.setXYZ(k, c.r, c.g, c.b); pGeo.attributes.aSize.setX(k, 24 + R() * 14); pGeo.attributes.aPhase.setX(k, R() * 6);
  }
  const pPts = new THREE.Points(pGeo, pMat); pPts.frustumCulled = false; pPts.visible = false; brain.add(pPts);

  /* data streams: systems flow in from below, answers flow out on top */
  const STREAMS = [
    { l: 'ERP', s: 'costs · sales · stock', p: [-1.7, -2.1, 0.6], in: true }, { l: 'Invoices', s: 'every line, every rebate', p: [-0.6, -2.6, 1.1], in: true },
    { l: 'Contracts', s: 'clauses · PDFs', p: [0.5, -2.25, 1.2], in: true }, { l: 'CRM', s: 'deal context', p: [1.6, -2.6, 1.0], in: true },
    { l: 'Market', s: 'indices · competitor prices', p: [2.7, -2.0, 0.4], in: true },
    { l: 'Price points', s: 'optimised per customer', p: [-2.55, 2.0, 0.6], in: false }, { l: 'Quotes', s: 'inside the guardrails', p: [-1.45, 2.7, 0.9], in: false },
    { l: 'ERP & price lists', s: 'executed correctly', p: [-0.35, 2.25, 1.0], in: false }, { l: 'Claude · Gemini', s: 'answers as tiles', p: [0.8, 2.85, 1.0], in: false },
    { l: 'Next best actions', s: 'for sales and pricing', p: [1.95, 2.35, 0.9], in: false }, { l: 'Leadership', s: 'margin impact tracked', p: [3.1, 1.8, 0.4], in: false }
  ];
  const PER = 26, sGeo = pointGeo(STREAMS.length * PER + STREAMS.length), sMat = glowMat();
  const streamGroup = new THREE.Group(); root.add(streamGroup);
  const curves = STREAMS.map((s, si) => {
    const src = new THREE.Vector3(...s.p), anchor = src.clone().normalize().multiplyScalar(1.5);
    const mid = src.clone().add(anchor).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, 1.1));
    const curve = s.in ? new THREE.QuadraticBezierCurve3(src, mid, anchor) : new THREE.QuadraticBezierCurve3(anchor, mid, src);
    const cl = new THREE.Color(s.in ? (si % 2 ? 0x5EE6C3 : 0x8B7CF6) : 0xF6D140);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), new THREE.LineBasicMaterial({ color: cl, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
    streamGroup.add(line);
    for (let k = 0; k < PER; k++) { const i = si * PER + k; sGeo.attributes.aColor.setXYZ(i, cl.r, cl.g, cl.b); sGeo.attributes.aSize.setX(i, 15 + R() * 12); sGeo.attributes.aPhase.setX(i, k / PER + R() * 0.03); }
    const hub = STREAMS.length * PER + si; sGeo.attributes.position.setXYZ(hub, ...s.p); sGeo.attributes.aColor.setXYZ(hub, cl.r, cl.g, cl.b); sGeo.attributes.aSize.setX(hub, 80);
    return { curve, s };
  });
  const sPts = new THREE.Points(sGeo, sMat); sPts.frustumCulled = false; streamGroup.add(sPts);

  /* HUD rings */
  function ring(r, color, op, dash) {
    const pts = new THREE.EllipseCurve(0, 0, r, r).getPoints(160).map(p => new THREE.Vector3(p.x, p.y, 0));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineDashedMaterial({ color, dashSize: dash, gapSize: dash * 1.6, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
    const l = new THREE.LineLoop(geo, m); l.computeLineDistances(); return l;
  }
  const ring1 = ring(2.75, 0xF6D140, 0.45, 0.06), ring2 = ring(3.2, 0x8B7CF6, 0.35, 0.14), ring3 = ring(3.6, 0x5EE6C3, 0.16, 0.03);
  ring1.rotation.x = 1.3; ring2.rotation.x = 1.15; ring2.rotation.y = 0.35; ring3.rotation.x = 1.42;
  root.add(ring1, ring2, ring3);

  /* deep-space dust */
  const NS = 700, dGeo = pointGeo(NS), dMat = glowMat();
  for (let i = 0; i < NS; i++) {
    const r = 12 + R() * 26, u = R() * 2 - 1, t = R() * 6.283, s = Math.sqrt(1 - u * u);
    dGeo.attributes.position.setXYZ(i, s * Math.cos(t) * r, u * r * 0.7, s * Math.sin(t) * r - 6);
    const c = new THREE.Color(R() < 0.7 ? 0xB9B2DA : 0xF6D140);
    dGeo.attributes.aColor.setXYZ(i, c.r, c.g, c.b); dGeo.attributes.aSize.setX(i, 18 + R() * 30); dGeo.attributes.aPhase.setX(i, R() * 6); dGeo.attributes.aFade.setX(i, 0.55);
  }
  const dust = new THREE.Points(dGeo, dMat); dust.frustumCulled = false; scene.add(dust);

  /* HTML labels: regions (clickable) and streams */
  const labels = [];
  function mkLabel(html, cls, obj, local) { const d = document.createElement(cls.includes('reg') ? 'button' : 'div'); d.className = 'h-lbl ' + cls; d.innerHTML = html; if (d.tagName === 'BUTTON') d.type = 'button'; labelsEl.appendChild(d); const L = { d, obj, local }; labels.push(L); return L; }
  const regLabels = REG.map((r, i) => {
    const L = mkLabel('<i style="color:#' + r.c.toString(16).padStart(6, '0') + '"></i>' + r.n, 'reg', brain, cent[i]);
    L.d.addEventListener('mouseenter', () => { hoverReg = i; kick(); }); L.d.addEventListener('mouseleave', () => { hoverReg = -1; kick(); });
    L.d.addEventListener('click', () => setRegion(i)); L.region = true; return L;
  });
  STREAMS.forEach(s => mkLabel('<b>' + s.l + '</b><small>' + s.s + '</small>', s.in ? 'src' : 'out', streamGroup, new THREE.Vector3(s.p[0], s.p[1] + (s.in ? -0.32 : 0.32), s.p[2])));

  /* region panel in the hero copy */
  let activeReg = -1, hoverReg = -1;
  const boost = [0, 0, 0, 0];
  const panel = $('#lobe-panel');
  function setRegion(i) {
    activeReg = activeReg === i ? -1 : i;
    regLabels.forEach((L, k) => L.d.classList.toggle('on', k === activeReg));
    if (panel) {
      if (activeReg < 0) panel.innerHTML = '<p class="lp-hint">Tap a glowing region of the brain.</p>';
      else { const r = REG[activeReg]; panel.innerHTML = '<div class="lp-h"><i style="background:#' + r.c.toString(16).padStart(6, '0') + '"></i><b>' + r.n + '</b><span>' + r.s + '</span></div><p>' + r.t + '</p>'; }
      panel.style.setProperty('--rc', activeReg < 0 ? '#8B7CF6' : '#' + REG[activeReg].c.toString(16).padStart(6, '0'));
    }
    kick();
  }
  $$('[data-region]').forEach(b => b.addEventListener('click', () => setRegion(+b.dataset.region)));

  /* layout */
  let W = 1, H = 1, wide = true;
  function layout() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    const uPix = pr * H / 900 * 10;
    [bMat, pMat, sMat, dMat].forEach(m => { m.uniforms.uPix.value = uPix; });
    wide = W / H > 1.15;
    const halfH = 10 * Math.tan(THREE.MathUtils.degToRad(21)), halfW = halfH * camera.aspect;
    root.position.x = wide ? halfW * 0.3 : 0; root.position.y = wide ? 0.15 : 0;
    root.scale.setScalar(wide ? 1 : Math.min(1.15, halfW / 2.05));
    kick();
  }
  new ResizeObserver(layout).observe(host);

  /* interaction */
  let mx = 0, my = 0;
  window.addEventListener('pointermove', e => { mx = e.clientX / window.innerWidth * 2 - 1; my = e.clientY / window.innerHeight * 2 - 1; });
  let running = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { running = es[0].isIntersecting; if (running) kick(); }).observe(section);

  /* loop */
  const t0 = performance.now(); let last = t0, prog = reduce ? 1 : 0, base = 0, raf = 0;
  const v3 = new THREE.Vector3(), rootW = new THREE.Vector3();
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0; if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
    if (prog < 1) prog = Math.max(0, Math.min(1, (t - 0.2) / 2.8));
    [bMat, pMat, sMat, dMat].forEach(m => { m.uniforms.uTime.value = reduce ? 1 : t; });
    bMat.uniforms.uProg.value = prog;
    for (let i = 0; i < 4; i++) { const tgt = (i === activeReg ? 1 : 0) + (i === hoverReg ? 0.6 : 0); boost[i] += (Math.min(1.2, tgt) - boost[i]) * (reduce ? 1 : 0.08); }
    bMat.uniforms.uBoost.value.set(boost[0], boost[1], boost[2], boost[3]);
    if (!reduce) base += dt * 0.11;
    brain.rotation.y += ((base + mx * 0.45) - brain.rotation.y) * 0.05;
    brain.rotation.x += ((my * 0.16 + 0.1) - brain.rotation.x) * 0.05;
    lMat.opacity = Math.max(0, (prog - 0.55) / 0.45) * 0.34;
    const live = prog > 0.92;
    pPts.visible = live; streamGroup.visible = prog > 0.6;
    sMat.uniforms.uProg.value = Math.max(0, (prog - 0.6) / 0.4);
    if (live && !reduce) {
      const P = pGeo.attributes.position;
      pulses.forEach((p, k) => {
        p.t += dt * p.sp;
        if (p.t >= 1) { const nx = adj[p.to]; const pick = nx[Math.floor(Math.random() * nx.length)]; p.from = p.to; p.to = pick[1]; p.t = 0; }
        const a = surf[p.from], b = surf[p.to];
        P.setXYZ(k, a[0] + (b[0] - a[0]) * p.t, a[1] + (b[1] - a[1]) * p.t, a[2] + (b[2] - a[2]) * p.t);
      });
      P.needsUpdate = true;
    } else if (live && reduce) {
      const P = pGeo.attributes.position; pulses.forEach((p, k) => { const a = surf[p.from]; P.setXYZ(k, a[0], a[1], a[2]); }); P.needsUpdate = true;
    }
    if (streamGroup.visible) {
      const P = sGeo.attributes.position, F = sGeo.attributes.aFade;
      curves.forEach((c, si) => {
        for (let k = 0; k < PER; k++) {
          const i = si * PER + k, u = ((reduce ? 0 : t * 0.22) + sGeo.attributes.aPhase.getX(i)) % 1;
          c.curve.getPoint(u, v3); P.setXYZ(i, v3.x, v3.y, v3.z);
          F.setX(i, u < 0.08 ? 1 - u / 0.08 : (u > 0.92 ? (u - 0.92) / 0.08 : 0));
        }
      });
      P.needsUpdate = true; F.needsUpdate = true;
    }
    ring1.rotation.z += reduce ? 0 : dt * 0.12; ring2.rotation.z -= reduce ? 0 : dt * 0.07; ring3.rotation.z += reduce ? 0 : dt * 0.03;
    dust.rotation.y += reduce ? 0 : dt * 0.006;
    /* scroll: the brain drifts back as you leave the hero */
    const rect = section.getBoundingClientRect(), sp = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
    camera.position.z = 10 + sp * 4; camera.position.y = -sp * 1.2; host.style.opacity = String(1 - sp * 0.65); labelsEl.style.opacity = String(Math.max(0, 1 - sp * 2));
    renderer.render(scene, camera);
    /* labels follow the 3D scene */
    root.getWorldPosition(rootW);
    const show = prog > 0.75;
    labels.forEach(L => {
      v3.copy(L.local).applyMatrix4(L.obj.matrixWorld);
      const back = L.region && (v3.z - rootW.z) < -0.35;
      const p = project(v3, camera, W, H);
      L.d.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-50%)';
      L.d.classList.toggle('back', back); L.d.classList.toggle('show', show);
    });
    if (!reduce || prog < 1) raf = requestAnimationFrame(frame);
  }
  layout(); setRegion(-1); kick();
}

/* =========================================================
   KNOWLEDGE GRAPH in 3D: the brain's memory
   ========================================================= */
function kg() {
  const host = $('#kg3d'), cap = $('#kg-cap'), tip = $('#kg-tip'), lblHost = $('#kg-labels');
  if (!host) return;
  const QS = {
    why: { l: 'Why is this quote under the floor?', path: [['q', 'cw'], ['cw', 'seg'], ['seg', 'floor'], ['q', 'foam'], ['foam', 'cost'], ['cost', 'erp'], ['q', 'appr']], cap: 'Q-2041 sits 2.6 points under the floor. The 30% floor is inherited from segment Hospitality, Tier B. The cost is a snapshot from the ERP. Each hop is a recorded fact, so the answer comes with its because.' },
    peers: { l: 'Who are the peers?', path: [['cw', 'clus']].concat(Array.from({ length: 23 }, (_, k) => ['c' + k, 'clus'])), cap: '23 customers with similar buying behaviour form the peer corridor. Clusters come from real purchasing patterns and CRM attributes, not static tiers.' },
    index: { l: 'What if the index moves?', path: [['idx', 'clause'], ['clause', 'pl'], ['pl', 'foam'], ['pl', 'cw'], ['pl', 'lg'], ['clause', 'lg'], ['clause', 'fp'], ['clause', 'play']].concat([0, 1, 2, 3, 4, 5].map(k => ['k' + k, 'idx'])), cap: 'One index move ripples through the contract clauses to the price list versions and the customers they touch. The engine computes every hop, and the playbook is checked on the way.' },
    call: { l: 'Who should I call?', path: [['sig', 'hn'], ['hn', 'hist'], ['hn', 'clus2']].concat([0, 1, 2, 3, 4].map(k => ['d' + k, 'clus2'])), cap: 'Hospital Network East is 26 days quiet against an 11-day rhythm. Its history and its peer cluster show peers have not changed, so this is a real signal worth a call.' }
  };
  const qb = $('#kg-q');
  Object.keys(QS).forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.textContent = QS[k].l; b.dataset.q = k; b.setAttribute('aria-pressed', 'false'); qb.appendChild(b); });
  const TYPES = { customer: ['Customer', 0x8B7CF6], product: ['Product', 0xF6D140], segment: ['Segment and cluster', 0x9BCB4E], contract: ['Contract clause', 0xFFFFFF], pricelist: ['Price list version', 0xB9B2DA], rule: ['Rule and guardrail', 0xFF7A9A], data: ['Source data', 0x5EE6C3], quote: ['Quote', 0xFFE066] };
  const leg = $('#kg-l');
  Object.keys(TYPES).forEach(k => { if (k === 'quote') return; const s = document.createElement('span'); s.innerHTML = '<i class="kdot" style="background:#' + TYPES[k][1].toString(16).padStart(6, '0') + '"></i>' + TYPES[k][0]; leg.appendChild(s); });
  if (!webgl()) { cap.textContent = 'This 3D view needs WebGL, which this browser does not offer.'; return; }

  const H = [['q', 'Quote Q-2041', 'quote'], ['cw', 'Hotel Chain West', 'customer'], ['lg', 'Laundry Group North', 'customer'], ['fp', 'Food Plant Delta', 'customer'], ['hn', 'Hospital Network East', 'customer'], ['foam', 'Foam cleaner 20 L', 'product'], ['seg', 'Segment: Hospitality, Tier B', 'segment'], ['floor', 'Margin floor 30%', 'rule'], ['cost', 'Cost snapshot', 'data'], ['erp', 'ERP', 'data'], ['clause', 'Clause 7.2: indexation', 'contract'], ['idx', 'Raw material index', 'data'], ['pl', 'Price list v3', 'pricelist'], ['clus', 'Peer cluster: Hospitality', 'segment'], ['clus2', 'Peer cluster: Healthcare', 'segment'], ['sig', 'Signal: 26 days quiet', 'rule'], ['appr', 'Approval rule', 'rule'], ['crm', 'CRM: renewal in 3 weeks', 'data'], ['hist', 'Quote history', 'data'], ['play', 'Pricing playbook', 'rule']];
  const HE = [['q', 'cw'], ['q', 'foam'], ['q', 'appr'], ['q', 'hist'], ['cw', 'seg'], ['seg', 'floor'], ['foam', 'cost'], ['cost', 'erp'], ['cw', 'clus'], ['cw', 'crm'], ['cw', 'hist'], ['lg', 'clause'], ['fp', 'clause'], ['clause', 'idx'], ['clause', 'pl'], ['clause', 'play'], ['pl', 'foam'], ['pl', 'cw'], ['pl', 'lg'], ['hn', 'sig'], ['hn', 'hist'], ['hn', 'clus2'], ['lg', 'seg'], ['fp', 'seg'], ['appr', 'floor'], ['idx', 'erp']];
  const nodes = [], edges = [], byId = {}, R = rng(11);
  const add = (id, label, type, hub) => { const n = { id, label, type, hub: !!hub, x: (R() - .5) * 200, y: (R() - .5) * 200, z: (R() - .5) * 200, vx: 0, vy: 0, vz: 0, adj: [], i: nodes.length }; nodes.push(n); byId[id] = n; };
  const link = (a, b) => { if (!byId[a] || !byId[b]) return; edges.push({ a: byId[a], b: byId[b], k: a + '|' + b }); byId[a].adj.push(b); byId[b].adj.push(a); };
  H.forEach(h => add(h[0], h[1], h[2], true)); HE.forEach(e => link(e[0], e[1]));
  for (let i = 0; i < 23; i++) { add('c' + i, 'Customer ' + (i + 101), 'customer'); link('c' + i, 'clus'); if (i % 3 === 0) link('c' + i, 'seg'); if (i % 4 === 0) link('c' + i, 'pl'); }
  for (let i = 0; i < 9; i++) { add('d' + i, 'Customer ' + (i + 301), 'customer'); link('d' + i, 'clus2'); if (i % 2) link('d' + i, 'pl'); }
  for (let i = 0; i < 6; i++) { add('k' + i, 'Clause ' + (i + 1), 'contract'); link('k' + i, 'idx'); link('k' + i, 'pl'); }
  for (let i = 0; i < 5; i++) { add('p' + i, 'Product ' + (i + 1), 'product'); link('p' + i, 'pl'); link('p' + i, 'c' + (i * 4)); }
  /* 3D force layout, computed once */
  for (let it = 0; it < 420; it++) {
    for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) {
      const A = nodes[a], B = nodes[b]; let dx = A.x - B.x, dy = A.y - B.y, dz = A.z - B.z; const d2 = dx * dx + dy * dy + dz * dz + 30, d = Math.sqrt(d2), f = (A.hub && B.hub ? 9000 : 2600) / d2;
      dx *= f / d; dy *= f / d; dz *= f / d; A.vx += dx; A.vy += dy; A.vz += dz; B.vx -= dx; B.vy -= dy; B.vz -= dz;
    }
    edges.forEach(e => { let dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, dz = e.b.z - e.a.z; const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, L = e.a.hub && e.b.hub ? 70 : 42, f = (d - L) * 0.02; dx *= f / d; dy *= f / d; dz *= f / d; e.a.vx += dx; e.a.vy += dy; e.a.vz += dz; e.b.vx -= dx; e.b.vy -= dy; e.b.vz -= dz; });
    nodes.forEach(n => { n.vx -= n.x * 0.002; n.vy -= n.y * 0.002; n.vz -= n.z * 0.002; n.vx *= 0.8; n.vy *= 0.8; n.vz *= 0.8; n.x += n.vx; n.y += n.vy; n.z += n.vz; });
  }
  let rad = 0; nodes.forEach(n => { rad = Math.max(rad, Math.hypot(n.x, n.y, n.z)); });
  nodes.forEach(n => { n.p = new THREE.Vector3(n.x, n.y, n.z).multiplyScalar(4.6 / rad); });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const pr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(pr); renderer.setClearColor(0, 0);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100); camera.position.set(0, 0, 9.6);
  const grp = new THREE.Group(); scene.add(grp);
  const ng = pointGeo(nodes.length), nm = glowMat();
  nodes.forEach(n => {
    const c = new THREE.Color(TYPES[n.type][1]);
    ng.attributes.position.setXYZ(n.i, n.p.x, n.p.y, n.p.z); ng.attributes.aStart.setXYZ(n.i, n.p.x, n.p.y, n.p.z);
    ng.attributes.aColor.setXYZ(n.i, c.r, c.g, c.b);
    n.size = n.type === 'quote' ? 150 : n.hub ? 105 : 46;
    ng.attributes.aSize.setX(n.i, n.size); ng.attributes.aPhase.setX(n.i, R() * 6);
  });
  const npts = new THREE.Points(ng, nm); npts.frustumCulled = false; grp.add(npts);
  const ePos = new Float32Array(edges.length * 6), eCol = new Float32Array(edges.length * 6);
  edges.forEach((e, k) => { ePos.set([e.a.p.x, e.a.p.y, e.a.p.z, e.b.p.x, e.b.p.y, e.b.p.z], k * 6); });
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ePos, 3)); eg.setAttribute('color', new THREE.BufferAttribute(eCol, 3));
  grp.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3)); ag.setDrawRange(0, 0);
  grp.add(new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: 0xF6D140, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })));
  const pg = pointGeo(edges.length), pm = glowMat();
  for (let k = 0; k < edges.length; k++) { pg.attributes.aColor.setXYZ(k, 1, 0.95, 0.7); pg.attributes.aSize.setX(k, 60); pg.attributes.aPhase.setX(k, k * 0.37); }
  const ppts = new THREE.Points(pg, pm); ppts.frustumCulled = false; grp.add(ppts);
  /* a faint shell so it reads as a brain-like sphere of knowledge */
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(5.4, 2), new THREE.MeshBasicMaterial({ color: 0x8B7CF6, wireframe: true, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false }));
  grp.add(shell);

  const hubLbl = nodes.filter(n => n.hub).map(n => { const d = document.createElement('div'); d.className = 'kg-lbl'; d.textContent = n.label; lblHost.appendChild(d); return { n, d }; });

  let act = null, sel = null, yaw = 0, pitch = 0.18, tYaw = null, tPitch = null, holdUntil = 0, drag = null, moved = false, running = false, W = 1, Hh = 1;
  function activeSet() {
    const nodesOn = new Set(), edgesOn = new Set();
    if (act) for (let k = 0; k < act.shown; k++) { const [a, b] = act.order[k]; nodesOn.add(a); nodesOn.add(b); edgesOn.add(a + '|' + b); edgesOn.add(b + '|' + a); }
    else if (sel) { nodesOn.add(sel.id); sel.adj.forEach(x => { nodesOn.add(x); edgesOn.add(sel.id + '|' + x); edgesOn.add(x + '|' + sel.id); }); }
    return { nodesOn, edgesOn, focus: !!(act || sel) };
  }
  let lastKey = '';
  function applyState() {
    const { nodesOn, edgesOn, focus } = activeSet(), key = [...nodesOn].join() + focus;
    if (key === lastKey) return; lastKey = key;
    nodes.forEach(n => { const on = nodesOn.has(n.id); ng.attributes.aFade.setX(n.i, focus && !on ? 0.72 : 0); ng.attributes.aSize.setX(n.i, n.size * (on ? 1.35 : 1)); });
    ng.attributes.aFade.needsUpdate = true; ng.attributes.aSize.needsUpdate = true;
    const AP = ag.attributes.position; let c = 0;
    edges.forEach((e, k) => {
      const on = edgesOn.has(e.k), m = focus ? (on ? 0 : 0.2) : 0.45;
      eCol.set([0.55 * m, 0.5 * m, 1.0 * m, 0.55 * m, 0.5 * m, 1.0 * m], k * 6);
      if (on) { AP.setXYZ(c * 2, e.a.p.x, e.a.p.y, e.a.p.z); AP.setXYZ(c * 2 + 1, e.b.p.x, e.b.p.y, e.b.p.z); e.slot = c; c++; } else e.slot = -1;
    });
    eg.attributes.color.needsUpdate = true; AP.needsUpdate = true; ag.setDrawRange(0, c * 2); ppts.userData.count = c;
    hubLbl.forEach(L => { L.d.classList.toggle('on', nodesOn.has(L.n.id)); L.d.classList.toggle('dim', focus && !nodesOn.has(L.n.id)); });
  }
  function aim(ids) {
    const c = new THREE.Vector3(); ids.forEach(id => c.add(byId[id].p)); c.divideScalar(ids.length || 1);
    let y = Math.atan2(-c.x, c.z); y += Math.PI * 2 * Math.round((yaw - y) / (Math.PI * 2)); tYaw = y;
    tPitch = Math.max(-0.6, Math.min(0.6, Math.atan2(c.y, Math.hypot(c.x, c.z)))); holdUntil = performance.now() + 9000;
  }
  function runQ(q) {
    const Q = QS[q]; if (!Q) return;
    act = { order: Q.path, shown: reduce ? Q.path.length : 0, start: performance.now() }; sel = null;
    cap.textContent = Q.cap; $$('#kg-q button').forEach(b => b.setAttribute('aria-pressed', b.dataset.q === q ? 'true' : 'false'));
    const ids = new Set(); Q.path.forEach(([a, b]) => { ids.add(a); ids.add(b); }); aim([...ids]); kick();
  }
  $$('#kg-q button').forEach(b => b.addEventListener('click', () => runQ(b.dataset.q)));
  window.PZ3D = { kgRun: runQ };

  const ray = new THREE.Raycaster(); ray.params.Points.threshold = 0.32;
  const ndc = new THREE.Vector2();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const hits = ray.intersectObject(npts);
    let best = null; hits.forEach(h => { const n = nodes[h.index]; if (!best || (n.hub && !best.hub) || h.distanceToRay < best.dr) { best = n; best.dr = h.distanceToRay; } });
    return best;
  }
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; moved = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) moved = true; yaw += dx * 0.008; pitch = Math.max(-1, Math.min(1, pitch + dy * 0.006)); drag.x = e.clientX; drag.y = e.clientY; tYaw = tPitch = null; holdUntil = performance.now() + 4000; kick(); return; }
    const n = pick(e); cv.style.cursor = n ? 'pointer' : 'grab';
    if (n) { const r = cv.getBoundingClientRect(); tip.hidden = false; tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 200) + 'px'; tip.style.top = Math.max(4, e.clientY - r.top - 10) + 'px'; tip.innerHTML = '<b>' + n.label + '</b><span>' + TYPES[n.type][0] + ' · ' + n.adj.length + ' connections</span>'; }
    else tip.hidden = true;
  });
  cv.addEventListener('pointerup', e => {
    if (drag && !moved) {
      const n = pick(e); act = null; $$('#kg-q button').forEach(b => b.setAttribute('aria-pressed', 'false'));
      sel = n && sel !== n ? n : null;
      cap.textContent = sel ? sel.label + ' is connected to ' + sel.adj.length + ' things: ' + sel.adj.slice(0, 5).map(k => byId[k].label).join(', ') + (sel.adj.length > 5 ? ' and more.' : '.') : 'Drag to rotate the brain’s memory, click a node to see its neighbours, or ask a question.';
      if (sel) aim([sel.id].concat(sel.adj));
    }
    drag = null; kick();
  });
  cv.addEventListener('pointerleave', () => { tip.hidden = true; });

  function layout() { W = host.clientWidth || 1; Hh = host.clientHeight || 1; renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.position.z = Math.max(9.6, 4.7 / (Math.tan(THREE.MathUtils.degToRad(22.5)) * camera.aspect)); camera.updateProjectionMatrix(); [nm, pm].forEach(m => { m.uniforms.uPix.value = pr * Hh / 900 * 10; }); kick(); }
  new ResizeObserver(layout).observe(host);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { running = es[0].isIntersecting; if (running) kick(); }).observe(host); else running = true;

  let raf = 0, last = performance.now(); const t0 = last, v = new THREE.Vector3();
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0; if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
    if (act && !reduce) act.shown = Math.min(act.order.length, Math.floor((now - act.start) / 300) + 1);
    applyState();
    if (tYaw !== null) { yaw += (tYaw - yaw) * 0.06; pitch += (tPitch - pitch) * 0.06; if (Math.abs(tYaw - yaw) < 0.002) { tYaw = tPitch = null; } }
    else if (!drag && now > holdUntil && !reduce) yaw += dt * 0.12;
    grp.rotation.set(pitch, yaw, 0); shell.rotation.y = -yaw * 0.3 + t * 0.02;
    [nm, pm].forEach(m => { m.uniforms.uTime.value = reduce ? 1 : t; });
    const PP = pg.attributes.position, cnt = ppts.userData.count || 0;
    edges.forEach(e => { if (e.slot < 0 || e.slot === undefined) return; const u = reduce ? 0.5 : (t * 0.7 + e.slot * 0.29) % 1; PP.setXYZ(e.slot, e.a.p.x + (e.b.p.x - e.a.p.x) * u, e.a.p.y + (e.b.p.y - e.a.p.y) * u, e.a.p.z + (e.b.p.z - e.a.p.z) * u); });
    pg.setDrawRange(0, cnt); PP.needsUpdate = true;
    renderer.render(scene, camera);
    hubLbl.forEach(L => {
      v.copy(L.n.p).applyMatrix4(grp.matrixWorld); const depth = v.z; const p = project(v, camera, W, Hh);
      L.d.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + (p.y - 18).toFixed(1) + 'px) translate(-50%,-100%)';
      L.d.style.opacity = L.d.classList.contains('dim') ? '0' : String(Math.max(0.25, Math.min(1, 0.55 + depth * 0.12)));
    });
    if (!reduce || drag || tYaw !== null || (act && act.shown < act.order.length)) raf = requestAnimationFrame(frame);
  }
  layout(); kick();
}

hero();
kg();
