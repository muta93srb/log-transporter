import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute, BoxGeometry, CylinderGeometry,
  MeshStandardMaterial, HemisphereLight, DirectionalLight, PlaneGeometry, ShadowMaterial, Points, PointsMaterial, BufferAttribute,
  PCFShadowMap, ACESFilmicToneMapping, MathUtils,
} from 'three';
import { woodMaterial } from './wood.js';

const R = 0.8, LEN = 5.4, GAP = 0.12;
const CUTS = [0.6, 0.4, 0.2, 0, -0.2, -0.4, -0.6];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => x * x * (3 - 2 * x);
const span = (p, a, b) => clamp((p - a) / (b - a));

// Smooth outline of the trunk: slight taper, bow and swelling.
const swell = (th, x) => 0.03 * Math.sin(th * 2 + x * 1.1) + 0.018 * Math.sin(th * 5 - x * 2.3) + 0.012 * Math.sin(th * 9 + x * 5) - 0.012 * x;
function surface(th, x, y0, y1) {
  const r = R + swell(th, x);
  const flat = R * Math.sin(th), d = Math.min(y0 > -R ? flat - y0 : 9, y1 < R ? y1 - flat : 9);
  return [x, MathUtils.lerp(flat, r * Math.sin(th), clamp(d / 0.07)), r * Math.cos(th)];
}

function slab(y0, y1) {
  const a0 = Math.asin(clamp(y0 / R, -1, 1)), a1 = Math.asin(clamp(y1 / R, -1, 1));
  const n = Math.max(4, Math.ceil((a1 - a0) / 0.06)), NX = 90;
  const pos = [], nor = [], wood = [], idx = [];
  const add = (p, nn, k) => { pos.push(...p); nor.push(...nn); wood.push(...p, k); return pos.length / 3 - 1; };
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (const side of [1, -1]) {
    const start = pos.length / 3;
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= n; j++) {
      const x = (i / NX - 0.5) * LEN, t = a0 + (a1 - a0) * (j / n), th = side > 0 ? t : Math.PI - t;
      const e = 0.01, r = (swell(th + e, x) - swell(th - e, x)) / (2 * e) / R, l = (swell(th, x + e) - swell(th, x - e)) / (2 * e);
      const s = Math.sin(th), c = Math.cos(th), nv = [-l, s - r * c, c + r * s], m = Math.hypot(...nv);
      add(surface(th, x, y0, y1), nv.map((v) => v / m), 1);
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < n; j++) { const q = start + i * (n + 1) + j; quad(q, q + 1, q + n + 2, q + n + 1); }
  }
  for (const [y, a, ny] of [[y0, a0, -1], [y1, a1, 1]]) {
    if (Math.abs(y) >= R) continue;
    let prev;
    for (let i = 0; i <= NX; i++) {
      const x = (i / NX - 0.5) * LEN, p = surface(a, x, y0, y1), q = surface(Math.PI - a, x, y0, y1);
      const cur = [add(p, [0, ny, 0], 0), add(q, [0, ny, 0], 0)];
      if (prev) quad(prev[0], prev[1], cur[1], cur[0]);
      prev = cur;
    }
  }
  for (const s of [-1, 1]) {
    let prev;
    for (let j = 0; j <= n; j++) {
      const t = a0 + (a1 - a0) * (j / n), x = s * LEN / 2;
      const cur = [add(surface(t, x, y0, y1), [s, 0, 0], 2), add(surface(Math.PI - t, x, y0, y1), [s, 0, 0], 2)];
      if (prev) quad(prev[0], prev[1], cur[1], cur[0]);
      prev = cur;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('wood', new Float32BufferAttribute(wood, 4));
  g.setIndex(idx);
  return g;
}

export function createSaw(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 0.1, 60);

  scene.add(new HemisphereLight(0xc9f2e4, 0x5a4c2e, 1.6));
  const key = new DirectionalLight(0xffe9c4, 3.6);
  key.position.set(-3.5, 5.5, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  const rim = new DirectionalLight(0x6fe0c4, 1.8); rim.position.set(4, 2.5, -5);
  scene.add(key, rim);

  const rig = new Group(); scene.add(rig);
  const mat = woodMaterial(), u = mat.userData.u;
  const edges = [R, ...CUTS, -R];
  const slabs = edges.slice(0, -1).map((top, i) => {
    const m = new Mesh(slab(edges[i + 1], top), mat); m.castShadow = m.receiveShadow = true; rig.add(m); return m;
  });
  const battenMat = new MeshStandardMaterial({ color: 0xc99a5b, roughness: 0.9 });
  const battens = CUTS.map((y) => [-1.9, -0.65, 0.65, 1.9].map((x) => {
    const m = new Mesh(new BoxGeometry(0.1, GAP, 2 * Math.sqrt(R * R - y * y) - 0.05), battenMat);
    m.position.x = x; m.castShadow = m.receiveShadow = true; rig.add(m); return m;
  }));

  const saw = new Group(); rig.add(saw);
  const steel = new MeshStandardMaterial({ color: 0xdfe6e4, metalness: 0.7, roughness: 0.3 });
  const red = new MeshStandardMaterial({ color: 0xc23a1c, roughness: 0.45 });
  const band = new Mesh(new BoxGeometry(0.11, 0.012, 2.9), steel); saw.add(band);
  for (const z of [-1.55, 1.55]) {
    const w = new Mesh(new CylinderGeometry(0.42, 0.42, 0.16, 48), red); w.position.set(0, 0.0, z); w.castShadow = true;
    const hub = new Mesh(new CylinderGeometry(0.12, 0.12, 0.2, 24), steel); hub.position.copy(w.position); saw.add(w, hub);
  }

  const floor = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.42, color: 0x02120f }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const N = 420, dust = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(dust, 3));
  const dm = new PointsMaterial({ color: 0xf3cf8c, size: 0.022, transparent: true, opacity: 0, depthWrite: false });
  const points = new Points(dg, dm); points.frustumCulled = false; rig.add(points);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w / h > 1;
    camera.setViewOffset(w, h, wide ? -w * 0.235 : -w * 0.12, wide ? -h * 0.01 : h * 0.15, w, h);
    camera.updateProjectionMatrix();
  }

  function render(p, time, px = 0, py = 0) {
    const A = 0.06, B = 0.68, slot = (B - A) / CUTS.length;
    let active = 0, cutY = 9, cutX = 9;
    const open = CUTS.map((y, j) => {
      const t = span(p, A + j * slot, A + (j + 1) * slot);
      if (t > 0 && t < 1) {
        const go = span(t, 0, 0.72), back = ease(span(t, 0.74, 1));
        active = go < 1 ? 1 : 0;
        const bx = LEN / 2 + 0.75 - go * (LEN + 1.5);
        cutX = go < 1 ? bx : -9; cutY = y;
        saw.position.set(MathUtils.lerp(bx, LEN / 2 + 0.75, back), y + back * 0.55, 0);
      }
      return ease(span(t, 0.72, 1));
    });
    if (p <= A) saw.position.set(LEN / 2 + 0.75 + (1 - span(p, 0, A)) * 3, CUTS[0], 0);
    const leave = ease(span(p, B, B + 0.1));
    if (p >= B) saw.position.set(LEN / 2 + 0.75 + leave * 5, CUTS.at(-1) + 0.55, 0);
    saw.visible = p > 0.004 && leave < 1;
    u.uCut.value = cutY; u.uCutX.value = cutX;

    const total = open.reduce((a, b) => a + b, 0) * GAP;
    let lift = total;
    slabs.forEach((m, i) => { m.position.y = lift; if (i < CUTS.length) lift -= open[i] * GAP; });
    const off = ease(span(p, B + 0.02, B + 0.2)); // the top bark slab is lifted away, showing the sawn face
    slabs[0].position.y += off * 2.6; slabs[0].position.z = -off * 1.2; slabs[0].rotation.x = -off * 0.5; slabs[0].visible = off < 1;
    battens.forEach((row, j) => row.forEach((m, k) => {
      const t = ease(span(p, B + 0.02 + (CUTS.length - 1 - j) * 0.018 + k * 0.006, B + 0.12 + (CUTS.length - 1 - j) * 0.018 + k * 0.006));
      m.visible = t > 0 && j > 0; m.position.y = slabs[j + 1].position.y + CUTS[j] + GAP / 2; m.position.z = (t - 1) * 3.2;
    }));

    dm.opacity = MathUtils.lerp(dm.opacity, active * 0.95, 0.12);
    if (dm.opacity > 0.01) {
      for (let i = 0; i < N; i++) {
        const [a, b, c, d] = seed[i], t = (time * (0.6 + d * 0.5) + a) % 1;
        dust[i * 3] = saw.position.x + 0.08 + t * (0.3 + b * 0.9);
        dust[i * 3 + 1] = saw.position.y + t * (0.5 * d) - t * t * 2.4;
        dust[i * 3 + 2] = 0.72 + c * 0.35 + t * (0.2 + b * 0.8);
      }
      dg.attributes.position.needsUpdate = true;
    }

    floor.position.y = -R - 0.04;
    rig.rotation.y = -2.2 + ease(span(p, 0.05, 1)) * 0.28 + px * 0.09;
    const wide = camera.aspect > 1, dist = wide ? 10.9 : 10.5 + (1 - camera.aspect) * 11;
    const el = 0.24 + ease(span(p, 0.1, 0.9)) * 0.24 + py * 0.04;
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist);
    camera.lookAt(0, total * 0.45, 0);
    renderer.render(scene, camera);
    return dm.opacity > 0.01;
  }
  resize();
  return { resize, render };
}
