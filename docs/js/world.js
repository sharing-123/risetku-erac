import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CHAPTERS } from './chapters.js';
import { field } from './lab.js';

const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;

export function createWorld(canvas, { onLabels, onStatus, onHover }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance', preserveDrawingBuffer: location.search.includes('capture') });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020b09);
  scene.fog = new THREE.FogExp2(0x03110d, 0.009);
  const glow = { value: new THREE.Color(0x12805f) };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { glow, time: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 glow; uniform float time; varying vec3 p; void main(){ float c = pow(max(0.0, -p.z), 9.0); float silk = sin(p.x * 14.0 + sin(p.y * 9.0 + time * 0.25) * 2.0) * 0.5 + 0.5; vec3 base = vec3(0.004, 0.022, 0.018); gl_FragColor = vec4(base + glow * c * (0.16 + 0.07 * silk), 1.0); }',
  }));
  scene.add(sky);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);

  const key = new THREE.DirectionalLight(0xffe9c4, 2.8);
  key.position.set(6, 9, 8);
  const rim = new THREE.DirectionalLight(0x35d6a6, 1.8);
  rim.position.set(-10, 2, -8);
  const halo = new THREE.PointLight(0xe6bf74, 80, 40);
  halo.position.set(0, -5, -4);
  scene.add(key, rim, halo);

  const dial = new THREE.Group();
  [5.4, 6.1, 8.4].forEach((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, i === 1 ? 0.008 : 0.018, 8, 220), new THREE.MeshStandardMaterial({ color: 0xe6bf74, metalness: 1, roughness: 0.18, transparent: true, opacity: i === 2 ? 0.25 : 0.55 }));
    dial.add(ring);
  });
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: 0xb89a5c }), 180);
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

  const dust = new THREE.BufferGeometry();
  const seeds = new Float32Array(2400 * 3).map((_, i) => (((Math.sin(i * 91.7) * 43758.5) % 1) - 0) * (i % 3 === 2 ? 30 : 46));
  dust.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const motes = new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xffdf9a, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(motes);

  const stage = new THREE.Group();
  scene.add(stage);
  const sets = CHAPTERS.map(() => null);
  const load = i => {
    if (i < 0 || i >= CHAPTERS.length || sets[i]) return;
    sets[i] = { pending: true };
    CHAPTERS[i].build().then(set => {
      sets[i] = set;
      set.holder.visible = false;
      stage.add(set.holder);
      onStatus(i, set);
    }).catch(() => onStatus(i, null));
  };
  const trial = field();
  scene.add(trial.group);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.6, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let width = 1, height = 1;
  const resize = () => {
    width = innerWidth; height = innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    camera.aspect = width / height;
  };
  addEventListener('resize', resize);
  resize();

  const drag = { x: 0, y: 0, vx: 0, on: false, px: 0, py: 0, sx: 0, sy: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), look = { x: 0, y: 0 };
  let active = null, aim = null, hit = null, clock = 0, inLab = 0, pinned = null;
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const ui = e => e.target.closest('a,button,input,select,.panel,header');
  const seek = () => {
    if (!aim || (!active && inLab < 0.9)) return null;
    ndc.set(aim.x / width * 2 - 1, 1 - aim.y / height * 2);
    ray.setFromCamera(ndc, camera);
    if (inLab >= 0.9) {
      const i = trial.pick(ray);
      return i === null ? null : { ...trial.info(i), bead: i };
    }
    const found = ray.intersectObject(active.holder, true).find(h => (h.object.userData.atom !== undefined || h.object.userData.chain !== undefined) && shown(h.object));
    if (!found) return null;
    const view = active.views.find(v => { let o = found.object; while (o && o !== v.group) o = o.parent; return o; });
    return view ? { view, ...found.object.userData } : null;
  };
  addEventListener('pointerdown', e => { if (!ui(e)) Object.assign(drag, { on: true, vx: 0, px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY }); });
  addEventListener('pointerup', e => {
    if (drag.on && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) {
      aim = { x: e.clientX, y: e.clientY };
      const h = seek();
      if (h && h.bead !== undefined) { trial.ripple(h.bead); pinned = { h, at: aim, until: clock + 2.5 }; }
      else if (h && h.atom !== undefined) h.view.pulse(h.atom, clock);
      else if (h) h.view.toggle();
    }
    drag.on = false;
  });
  addEventListener('pointercancel', () => { drag.on = false; });
  addEventListener('pointermove', e => {
    aim = e.pointerType === 'mouse' && !ui(e) ? { x: e.clientX, y: e.clientY } : null;
    look.x = e.clientX / width - 0.5; look.y = e.clientY / height - 0.5;
    if (!drag.on) return;
    drag.vx = (e.clientX - drag.px) * 0.008;
    drag.x += drag.vx;
    if (e.pointerType === 'mouse') drag.y = clamp(drag.y + (e.clientY - drag.py) * 0.006, -1, 1);
    drag.px = e.clientX; drag.py = e.clientY;
  });

  const v = new THREE.Vector3();
  let s = 0, slow = 16, frames = 0;
  return {
    drag, trial,
    frame(position, lab, t, dt) {
      clock = t;
      inLab = lab;
      sky.material.uniforms.time.value = reduced ? 0 : t;
      if (!drag.on) { drag.x += drag.vx; drag.vx *= 0.95; }
      let next = null;
      s = reduced ? position : s + (position - s) * (1 - Math.exp(-dt * 7.5));
      const near = clamp(Math.floor(s), 0, CHAPTERS.length - 1);
      [near, near + 1, near - 1].forEach(load);
      const portrait = width / height < 0.9;
      const labels = [];
      stage.visible = lab < 0.999;
      let tint = null;
      sets.forEach((set, i) => {
        if (!set || set.pending) return;
        const d = s - (i + 0.5);
        const presence = (1 - smooth(Math.abs(d), 0.38, 0.54)) * (1 - lab);
        set.holder.visible = presence > 0.002;
        if (!set.holder.visible) return;
        tint = CHAPTERS[i].tint;
        set.holder.scale.setScalar(0.35 + 0.65 * presence);
        set.holder.position.y = Math.sign(d) * Math.max(0, Math.abs(d) - 0.32) * 40;
        const spin = set.spin === 0 || reduced ? 0 : t * 0.14;
        set.holder.rotation.set(drag.y + Math.sin(t * 0.21) * 0.05 * !reduced, drag.x + spin * (set.anchors?.length ? 0.15 : 1) + d * (set.turn ?? 1.6), 0);
        set.act?.(smooth(d, -0.1, 0.34), d);
        set.tick?.(reduced ? 0 : t);
        set.views?.forEach(view => view.live(t, reduced));
        if (presence > 0.9) next = set;
        if (presence > 0.92 && set.anchors) {
          set.holder.updateMatrixWorld(true);
          for (const a of set.anchors) {
            v.copy(a.at()).multiplyScalar(set.k).applyMatrix4(set.holder.matrixWorld).project(camera);
            labels.push({ ...a, x: (v.x + 1) * width / 2, y: (1 - v.y) * height / 2 });
          }
        }
      });
      if (tint !== null) { halo.color.lerp(new THREE.Color(tint), 0.06); glow.value.lerp(new THREE.Color(tint).lerp(new THREE.Color(0x12805f), 0.55), 0.04); }
      active = next;
      if (frames % 4 === 0) {
        const h = coarse ? null : seek();
        active?.views.forEach(view => view.setHover(h && h.view === view ? (h.atom ?? h.chain) : -1));
        trial.setHover(h?.bead ?? (pinned && t < pinned.until ? pinned.h.bead : -1));
        hit = h;
        canvas.ownerDocument.body.style.cursor = h ? 'pointer' : '';
      }
      if (pinned && t < pinned.until && lab > 0.9 && !hit) onHover(pinned.h, pinned.at);
      else onHover(hit, aim);
      trial.update(lab, t, dt, portrait);
      trial.group.rotation.y = Math.sin(drag.x) * 0.55 + (reduced ? 0 : Math.sin(t * 0.17) * 0.07);
      const dist = portrait ? 34 - lab * 2 : (22 + lab * 3) * Math.max(1, 1.6 / (width / height)) ** 1.5;
      const lean = reduced || coarse ? 0 : 1;
      camera.position.set(Math.sin(s * 0.9) * 1.6 * (1 - lab) + look.x * 2.4 * lean, Math.sin(s * 1.7) * 0.7 + lab * 8.5 - look.y * 1.6 * lean, dist);
      camera.lookAt(0, lab * 0.8, 0);
      const ox = portrait ? 0 : -width * (0.19 - lab * 0.02), oy = portrait ? height * 0.2 : 0;
      camera.setViewOffset(width, height, ox, oy, width, height);
      dial.rotation.z = -s * 0.35 - (reduced ? 0 : t * 0.02);
      dial.visible = lab < 0.5;
      motes.rotation.y = s * 0.06 + (reduced ? 0 : t * 0.008);
      if (lab > 0.9) {
        trial.group.updateMatrixWorld(true);
        for (const a of trial.anchors()) {
          v.copy(a.pos).applyMatrix4(trial.group.matrixWorld).project(camera);
          labels.push({ arm: a.arm, rate: a.rate, x: (v.x + 1) * width / 2, y: (1 - v.y) * height / 2 });
        }
      }
      composer.render();
      onLabels(labels);
      frames++;
      slow += (dt * 1000 - slow) * 0.04;
      if (frames > 150 && slow > 26 && ratio > 1 && !document.hidden) { ratio = ratio > 1.25 ? 1.25 : 1; frames = 0; resize(); }
    },
  };
}
