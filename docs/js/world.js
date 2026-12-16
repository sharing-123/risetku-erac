import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHAPTERS } from './chapters.js';
import { field } from './lab.js';

const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const ZOOM = 7;
const side = i => (i < 0 || i % 2 === 0 ? -1 : 1);

function fade(set, o) {
  set.holder.traverse(node => {
    const m = node.material;
    if (!m || m.userData.own) return;
    if (m.uniforms?.fade) { m.uniforms.fade.value = o; return; }
    if (m.userData.base === undefined) { m.userData.base = m.opacity; m.userData.clear = m.transparent; }
    m.opacity = m.userData.base * o;
    const see = m.userData.clear || o < 0.999;
    if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; }
  });
}

export function createWorld(canvas, { onLabels, onStatus, onHover, onScale }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance', preserveDrawingBuffer: location.search.includes('capture') });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020b09);
  scene.fog = new THREE.FogExp2(0x03110d, 0.008);
  const glow = { value: new THREE.Color(0x12805f) };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { glow, time: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 glow; uniform float time; varying vec3 p; void main(){ float c = pow(max(0.0, -p.z), 9.0); float silk = sin(p.x * 14.0 + sin(p.y * 9.0 + time * 0.25) * 2.0) * 0.5 + 0.5; vec3 base = vec3(0.004, 0.022, 0.018); gl_FragColor = vec4(base + glow * c * (0.16 + 0.07 * silk), 1.0); }',
  }));
  scene.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);

  const key = new THREE.DirectionalLight(0xffe9c4, 2.8);
  key.position.set(6, 9, 8);
  const rim = new THREE.DirectionalLight(0x35d6a6, 1.8);
  rim.position.set(-10, 2, -8);
  const halo = new THREE.PointLight(0xe6bf74, 80, 40);
  halo.position.set(0, -5, -4);
  scene.add(key, rim, halo);

  const dial = new THREE.Group();
  const rings = Array.from({ length: 6 }, (_, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, i % 2 ? 0.0012 : 0.0028, 8, 240), new THREE.MeshBasicMaterial({ color: 0xe6bf74, transparent: true, depthWrite: false }));
    dial.add(ring);
    return ring;
  });
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: 0xb89a5c, transparent: true, opacity: 0.7 }), 180);
  const m = new THREE.Object3D();
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    m.position.set(Math.cos(a) * 5.75, Math.sin(a) * 5.75, 0);
    m.rotation.z = a - Math.PI / 2;
    m.scale.y = i % 15 === 0 ? 1.9 : 1;
    m.updateMatrix();
    ticks.setMatrixAt(i, m.matrix);
  }
  dial.add(ticks);
  dial.position.z = -3;
  scene.add(dial);

  const motes = [0, 1].map(k => {
    const seeds = new Float32Array(1300 * 3).map((_, i) => ((Math.sin((i + k * 4100) * 91.7) * 43758.5) % 1) * (i % 3 === 2 ? 18 : 24));
    const points = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3)), new THREE.PointsMaterial({ color: 0xffdf9a, size: 0.08, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(points);
    return points;
  });

  const stage = new THREE.Group();
  scene.add(stage);
  const sets = CHAPTERS.map(() => null);
  const load = i => {
    if (i < 0 || i >= CHAPTERS.length || sets[i]) return;
    sets[i] = { pending: true };
    return CHAPTERS[i].build().then(set => {
      sets[i] = set;
      set.holder.visible = false;
      stage.add(set.holder);
      onStatus(i, set);
    }).catch(error => { console.warn(CHAPTERS[i].id, error); onStatus(i, null); });
  };
  const preload = async () => {
    for (let i = 0; i < CHAPTERS.length; i++) {
      await new Promise(done => setTimeout(done, 250));
      await load(i);
    }
  };
  setTimeout(preload, 2500);
  const trial = field();
  scene.add(trial.group);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.6, 0.82));
  composer.addPass(new OutputPass());

  let width = 1, height = 1, edge = 0;
  const board = document.querySelector('#lab .console');
  const resize = () => {
    width = innerWidth; height = innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    edge = width / height < 0.9 || !board ? 0 : board.offsetLeft + board.offsetWidth + 24;
  };
  addEventListener('resize', resize);
  resize();

  const drag = { x: 0, y: 0, vx: 0, on: false, px: 0, py: 0, sx: 0, sy: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), look = { x: 0, y: 0 };
  const plane = new THREE.Plane(), spot = new THREE.Vector3(), normal = new THREE.Vector3();
  let active = null, aim = null, hit = null, grabbed = null, down = null, clock = 0, inLab = 0, pinned = null;
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const ui = e => e.target.closest('a,button,input,select,.panel,header');
  const point = at => { ndc.set(at.x / width * 2 - 1, 1 - at.y / height * 2); ray.setFromCamera(ndc, camera); };
  const seek = () => {
    if (!aim || (!active?.views && inLab < 0.9)) return null;
    point(aim);
    if (inLab >= 0.9) {
      const i = trial.pick(ray);
      return i === null ? null : { ...trial.info(i), bead: i };
    }
    const found = ray.intersectObject(active.holder, true).find(h => (h.object.userData.atom !== undefined || h.object.userData.chain !== undefined) && shown(h.object));
    if (!found) return null;
    const view = active.views.find(v => { let o = found.object; while (o && o !== v.group) o = o.parent; return o; });
    return view ? { view, ...found.object.userData, world: found.point } : null;
  };
  addEventListener('pointerdown', e => {
    if (ui(e)) return;
    document.body.classList.add('dragging');
    down = { x: e.clientX, y: e.clientY };
    aim = { x: e.clientX, y: e.clientY };
    const h = seek();
    if (h && h.atom !== undefined) {
      grabbed = h;
      h.view.grab(h.atom);
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(normal), h.world);
    } else Object.assign(drag, { on: true, vx: 0, px: e.clientX, py: e.clientY });
  });
  const let_go = () => { document.body.classList.remove('dragging'); grabbed?.view.release(); grabbed = null; drag.on = false; };
  addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      aim = { x: e.clientX, y: e.clientY };
      const h = grabbed || seek();
      if (h && h.bead !== undefined) { trial.ripple(h.bead); pinned = { h, at: aim, until: clock + 2.5 }; }
      else if (h && h.atom !== undefined) h.view.pulse(h.atom, clock);
      else if (h) h.view.toggle();
    }
    down = null;
    let_go();
  });
  addEventListener('pointercancel', let_go);
  addEventListener('pointermove', e => {
    aim = e.pointerType === 'mouse' && !ui(e) ? { x: e.clientX, y: e.clientY } : null;
    look.x = e.clientX / width - 0.5; look.y = e.clientY / height - 0.5;
    if (grabbed) {
      point({ x: e.clientX, y: e.clientY });
      if (ray.ray.intersectPlane(plane, spot)) grabbed.view.drag(grabbed.view.group.worldToLocal(spot));
      return;
    }
    if (!drag.on) return;
    drag.vx = (e.clientX - drag.px) * 0.008;
    drag.x += drag.vx;
    if (e.pointerType === 'mouse') drag.y = clamp(drag.y + (e.clientY - drag.py) * 0.006, -1, 1);
    drag.px = e.clientX; drag.py = e.clientY;
  });

  const v = new THREE.Vector3(), turned = new THREE.Vector3();
  const portal = (i, scale) => {
    const set = sets[i];
    return set?.holder ? turned.copy(set.portal()).applyEuler(set.holder.rotation).multiplyScalar(scale) : turned.set(0, 0, 0);
  };
  let s = 0.5, slow = 16, frames = 0;
  return {
    frame(position, lab, t, dt) {
      clock = t;
      inLab = lab;
      const still = reduced ? 0 : t;
      sky.material.uniforms.time.value = still;
      if (!drag.on) { drag.x += drag.vx; drag.vx *= 0.95; }
      s = reduced ? position : s + (position - s) * (1 - Math.exp(-dt * 6));
      const near = clamp(Math.floor(s), 0, CHAPTERS.length - 1);
      [near, near + 1, near - 1, near + 2].forEach(load);
      const portrait = width / height < 0.9;
      const labels = [];
      stage.visible = lab < 0.999;

      let tint = null, next = null;
      const live = [];
      sets.forEach((set, i) => {
        if (!set?.holder) return;
        const d = s - (i + 0.5);
        const presence = smooth(d, -0.8, -0.3) * (1 - smooth(d, 0.25, 0.62)) * (1 - lab);
        set.holder.visible = presence > 0.004;
        if (!set.holder.visible) return;
        const spin = reduced ? 0 : t * 0.14 * (set.spin ?? (set.anchors?.length ? 0.15 : 1));
        set.holder.rotation.set(drag.y * 0.6 + (reduced ? 0 : Math.sin(t * 0.21) * 0.05), drag.x + spin + d * (set.turn ?? 1.6), 0);
        live.push({ set, i, d, presence });
      });
      for (const { set, i, d, presence } of live) {
        const scale = Math.pow(ZOOM, clamp(d, -1, 1));
        set.holder.scale.setScalar(scale);
        set.holder.position.copy(portal(i, -scale * smooth(d, 0, 0.5)));
        if (i > 0 && d < -0.001) set.holder.position.add(portal(i - 1, Math.pow(ZOOM, clamp(d + 1, -1, 1)) * (1 - smooth(d + 1, 0, 0.5))));
        if (set.fadedTo !== presence) { fade(set, presence); set.fadedTo = presence; }
        set.act?.(smooth(d, -0.1, 0.34), d);
        set.tick?.(still);
        set.views?.forEach(view => view.live(t, reduced));
        if (Math.abs(d) <= 0.5) { tint = CHAPTERS[i].tint; next = set; }
        if (presence > 0.6 && Math.abs(d) < 0.3 && set.anchors) {
          set.holder.updateMatrixWorld(true);
          for (const a of set.anchors) {
            v.copy(a.at()).multiplyScalar(set.k).applyMatrix4(set.holder.matrixWorld).project(camera);
            labels.push({ ...a, x: (v.x + 1) * width / 2, y: (1 - v.y) * height / 2 });
          }
        }
      }
      if (tint !== null) { halo.color.lerp(new THREE.Color(tint), 0.06); glow.value.lerp(new THREE.Color(tint).lerp(new THREE.Color(0x12805f), 0.55), 0.04); }
      active = next;
      if (frames % 3 === 0 && !grabbed) {
        const h = coarse ? null : seek();
        active?.views?.forEach(view => view.setHover(h && h.view === view ? (h.atom ?? h.chain) : -1));
        trial.setHover(h?.bead ?? (pinned && t < pinned.until ? pinned.h.bead : -1));
        hit = h;
        document.body.classList.toggle('touching', !!h);
      }
      if (pinned && t < pinned.until && lab > 0.9 && !hit) onHover(pinned.h, pinned.at);
      else onHover(grabbed || hit, aim);

      trial.group.rotation.y = Math.sin(drag.x) * 0.55 + (reduced ? 0 : Math.sin(t * 0.17) * 0.07);

      const c = s - 0.5, i0 = Math.floor(c), f = smooth(c - i0, 0.2, 0.8);
      const swing = lerp(side(i0), side(i0 + 1), f);
      const arc = reduced ? 0 : Math.sin(Math.PI * f) * (1 - lab);
      const dist = portrait ? 34 - lab * 2 : (22 + lab * 3) * Math.max(1, 1.6 / (width / height)) ** 1.5;
      const lean = reduced || coarse ? 0 : 1;
      camera.position.set(arc * swing * 3 + look.x * 3 * lean, arc * 1.6 + lab * 13 - look.y * 2 * lean, dist);
      camera.lookAt(0, lab * 0.8, 0);
      const ox = portrait ? 0 : lerp(width * 0.19 * swing, -edge / 2, lab), oy = portrait ? height * 0.2 : 0;
      camera.setViewOffset(width, height, ox, oy, width, height);
      const pixels = height / (2 * Math.hypot(dist, 12) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      trial.update(lab, t, dt, Math.min(1.5, (width - edge - (portrait ? 16 : 64)) / (13.4 * pixels), height * (portrait ? 0.4 : 0.68) / (9.5 * pixels)));

      dial.visible = lab < 0.5;
      rings.forEach((ring, i) => {
        const e = (((i + s * 1.5 + still * 0.05) % 6) + 6) % 6 - 3;
        ring.scale.setScalar(6.4 * Math.pow(1.75, e));
        ring.material.opacity = Math.max(0, 1 - Math.abs(e) / 3) * 0.5;
      });
      ticks.rotation.z = -s * 0.6 - still * 0.02;
      motes.forEach((layer, k) => {
        const p = (s * 0.5 + still * 0.012 + k * 0.5) % 1;
        layer.scale.setScalar(0.45 * Math.pow(5, p));
        layer.material.opacity = Math.sin(Math.PI * p) * 0.8;
        layer.rotation.z = s * 0.1 * (k ? -1 : 1);
      });
      if (lab > 0.9) {
        trial.group.updateMatrixWorld(true);
        for (const a of trial.anchors()) {
          v.copy(a.pos).applyMatrix4(trial.group.matrixWorld).project(camera);
          labels.push({ arm: a.arm, rate: a.rate, x: (v.x + 1) * width / 2, y: (1 - v.y) * height / 2 });
        }
      }
      composer.render();
      onLabels(labels);
      const z = clamp(s - 0.5, 0, CHAPTERS.length - 1), a = Math.floor(z), b = Math.min(a + 1, CHAPTERS.length - 1);
      onScale(Math.exp(lerp(Math.log(CHAPTERS[a].size), Math.log(CHAPTERS[b].size), z - a)));
      frames++;
      slow += (dt * 1000 - slow) * 0.04;
      if (frames > 150 && slow > 26 && ratio > 1 && !document.hidden) { ratio = ratio > 1.25 ? 1.25 : 1; frames = 0; resize(); }
    },
    trial,
  };
}
