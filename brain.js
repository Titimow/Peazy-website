/* Peazy home: the brain in the hero. three.js, vendored. Labels show outcomes only. */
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
    { n: 'See', c: 0x5EE6C3, t: 'Insights shows where margin leaks, by customer, product and rep, and which customer to call first. Leaders can ask it anything, also in Claude or Gemini.', s: 'Insights' },
    { n: 'Set', c: 0xF6D140, t: 'Price management keeps every price right as costs and contracts change, with one structure for every customer and clear guardrails per deal.', s: 'Price management' },
    { n: 'Quote', c: 0x9BCB4E, t: 'Quote gives sales the right price at hand and sends quotes fast. Approval is needed only for real exceptions.', s: 'Quote' },
    { n: 'Value', c: 0x8B7CF6, t: 'Value helps you price and sell on what your offer is worth, starting with value ladders.', s: 'Roadmap' }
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
    { l: 'Contracts', s: 'every agreement', p: [0.5, -2.25, 1.2], in: true }, { l: 'CRM', s: 'deal context', p: [1.6, -2.6, 1.0], in: true },
    { l: 'Market', s: 'indices and peers', p: [2.7, -2.0, 0.4], in: true },
    { l: 'Price points', s: 'optimised per customer', p: [-2.2, 1.75, 0.6], in: false }, { l: 'Quotes', s: 'inside the guardrails', p: [-1.45, 2.7, 0.9], in: false },
    { l: 'ERP & price lists', s: 'executed correctly', p: [-0.35, 2.25, 1.0], in: false }, { l: 'Claude · Gemini', s: 'answers in your chat', p: [0.8, 2.85, 1.0], in: false },
    { l: 'Next actions', s: 'for every rep', p: [1.95, 2.35, 0.9], in: false }, { l: 'Leadership', s: 'margin impact tracked', p: [3.1, 1.8, 0.4], in: false }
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

hero();
