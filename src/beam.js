import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BoxGeometry, Float32BufferAttribute, HemisphereLight, DirectionalLight,
  PlaneGeometry, ShadowMaterial, LineSegments, BufferGeometry, LineBasicMaterial, LineLoop, Vector3, ACESFilmicToneMapping, PCFShadowMap,
} from 'three';
import { woodMaterial } from './wood.js';

const CM = 0.055; // scene units per cm of cross-section

export function createBeam(canvas, labels) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.1, 100);
  scene.add(new HemisphereLight(0xf4fff8, 0x8a8f78, 1.9));
  const sun = new DirectionalLight(0xfff0d6, 3); sun.position.set(-4, 7, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.02; sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 });
  scene.add(sun);
  const rig = new Group(); scene.add(rig);
  const mat = woodMaterial({ uR: { value: 99 } });
  const mesh = new Mesh(new BoxGeometry(1, 1, 1), mat); mesh.castShadow = true; mesh.receiveShadow = true; rig.add(mesh);
  const ink = new LineBasicMaterial({ color: 0xb5331a });
  const dims = new LineSegments(new BufferGeometry(), ink); rig.add(dims);
  const ringMat = new LineBasicMaterial({ color: 0x0d4a40, transparent: true, opacity: 0.55 });
  const circle = new BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => new Vector3(0, Math.sin(i / 48 * Math.PI), Math.cos(i / 48 * Math.PI))));
  const rings = [new LineLoop(circle, ringMat), new LineLoop(circle, ringMat)]; rig.add(...rings);
  const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.22, color: 0x0b2a24 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const cur = { t: 14, w: 14, l: 4 }, goal = { ...cur };
  let angle = -2.2, aim = -2.2, dirty = true, anchors = [], reach = 3;

  function shape() {
    const X = 1.1 + cur.l * 0.55, Y = cur.t * CM, Z = cur.w * CM;
    mesh.geometry.dispose();
    const g = mesh.geometry = new BoxGeometry(X, Y, Z), p = g.attributes.position, w = [];
    // Grain is in real proportion: 1 cm of beam = 1 cm of log.
    for (let i = 0; i < p.count; i++) w.push(p.getX(i) + 3, p.getY(i) * 0.6, p.getZ(i) * 0.6, i < 8 ? 2 : 0);
    g.setAttribute('wood', new Float32BufferAttribute(w, 4));
    const o = 0.2, k = 0.07, x = X / 2, y = Y / 2, z = Z / 2;
    const v = [
      x, -y, z + o, x, y, z + o, x, -y, z + o - k, x, -y, z + o + k, x, y, z + o - k, x, y, z + o + k,
      x, y + o, -z, x, y + o, z, x, y + o - k, -z, x, y + o + k, -z, x, y + o - k, z, x, y + o + k, z,
      -x, -y, -z - o, x, -y, -z - o, -x, -y, -z - o - k, -x, -y, -z - o + k, x, -y, -z - o - k, x, -y, -z - o + k,
    ];
    dims.geometry.dispose(); dims.geometry = new BufferGeometry(); dims.geometry.setAttribute('position', new Float32BufferAttribute(v, 3));
    anchors = [new Vector3(x, 0, z + o * 1.7), new Vector3(x, y + o * 1.8, 0), new Vector3(0, -y, -z - o * 2)];
    const r = Math.hypot(Y, Z) / 2;
    rings.forEach((m, i) => { m.scale.set(1, r, r); m.position.x = (i ? 1 : -1) * (X / 2 + 0.004); });
    floor.position.y = -r - 0.02;
    reach = Math.max(X * 0.62, r * 1.75) + 0.35;
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, aim]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { aim = Math.min(-1.75, Math.max(-2.85, drag[1] + (e.clientX - drag[0]) * 0.006)); dirty = true; } });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { drag = null; });

  const tmp = new Vector3();
  function render(instant) {
    let move = false;
    for (const k in goal) { const d = goal[k] - cur[k]; if (Math.abs(d) > 0.004) { cur[k] += instant ? d : d * 0.16; move = true; } }
    if (Math.abs(aim - angle) > 0.001) { angle += instant ? aim - angle : (aim - angle) * 0.15; move = true; }
    if (!move && !dirty) return;
    dirty = false; shape();
    rig.rotation.y = angle;
    const fit = reach / Math.tan(13 * Math.PI / 180) / Math.min(1, camera.aspect);
    camera.position.set(0, fit * 0.4, fit * 0.92); camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    rig.updateMatrixWorld();
    labels.forEach((el, i) => {
      tmp.copy(anchors[i]).applyMatrix4(rig.matrixWorld).project(camera);
      el.style.transform = `translate(-50%,-50%) translate(${((tmp.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * canvas.clientHeight).toFixed(1)}px)`;
    });
  }
  resize();
  return { resize, render, set(v) { Object.assign(goal, v); dirty = true; } };
}
