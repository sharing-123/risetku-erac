import * as THREE from 'three';
import { compound, ballAndStick } from './mol.js';

export const SETS = {
  any: { a: 11, n: 150, b: 57, m: 149, third: [10 / 11, 41 / 57] },
  severe: { a: 10, n: 150, b: 41, m: 149, third: [1, 1] },
  conflicts: { a: 10, n: 127, b: 49, m: 133 },
  strict: { a: 10, n: 125, b: 45, m: 127 },
};

const random = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const draw = (rand, n, p) => { let k = 0; for (let i = 0; i < n; i++) k += rand() < p; return k; };
const ratio = (k1, k0) => (k1 && k0 ? k1 / k0 : (k1 + 0.5) / (k0 + 0.5));

export function replay({ set, size, seed }) {
  const d = SETS[set], rand = random(seed);
  const p1 = d.a / d.n, p0 = d.b / d.m;
  const flags = [p1, p0].map(p => Array.from({ length: size }, () => rand() < p));
  const [k1, k0] = flags.map(f => f.filter(Boolean).length);
  const ratios = Array.from({ length: 2000 }, () => ratio(draw(rand, size, p1), draw(rand, size, p0))).sort((x, y) => x - y);
  const grades = flags.map((f, arm) => f.map(hit => (hit && d.third ? (rand() < d.third[arm] ? 3 : 2) : 0)));
  return { flags, grades, k1, k0, size, rr: ratio(k1, k0), low: ratios[50], high: ratios[1949], ratios, observed: p1 / p0 };
}

export function field() {
  const group = new THREE.Group();
  group.visible = false;
  const bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshPhysicalMaterial({ metalness: 0.55, roughness: 0.1, clearcoat: 1, iridescence: 0.5 }), 1200);
  bead.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bead.frustumCulled = false;
  bead.count = 0;
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const scanner = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 11), glow(0xffe2a8, 0.95));
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 11), glow(0xe6bf74, 0.09));
  scanner.rotation.x = sheet.rotation.x = -Math.PI / 2;
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(11, 3), glow(0xe6bf74, 0.05));
  beam.rotation.y = Math.PI / 2;
  const pillar = color => new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 48), new THREE.MeshPhysicalMaterial({ color, metalness: 0.9, roughness: 0.12, clearcoat: 1, emissive: color, emissiveIntensity: 0.18 }));
  const pillars = [pillar(0xe6bf74), pillar(0x1c9c75)];
  group.add(bead, scanner, sheet, beam, ...pillars);

  const DROPS = 220;
  const drops = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3)), new THREE.PointsMaterial({ color: 0xffdf9a, size: 0.1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  drops.frustumCulled = false;
  group.add(drops);
  let infusion = [];
  compound(1983).then(() => Promise.all([0, 1, 2, 3, 4].map(() => compound(1983)))).then(mols => {
    infusion = mols.map(mol => {
      const view = ballAndStick(mol);
      view.group.scale.setScalar(0.2);
      group.add(view.group);
      return view;
    });
  }).catch(() => {});

  const dummy = new THREE.Object3D(), colour = new THREE.Color();
  const quiet = new THREE.Color(0x16a077), lit = new THREE.Color(0xffc75a), unread = new THREE.Color(0x0b3529), white = new THREE.Color(0xfff6dc);
  let spots = [], progress = 1, onTick = null, hover = -1, ripple = null, size = 1, depth = 5, clock = 0, seen = [0, 0];

  return {
    group, bead,
    load(result, done, tick) {
      size = result.size;
      const cols = Math.ceil(Math.sqrt(size * 0.75));
      const gap = Math.min(0.55, 7 / cols);
      depth = Math.ceil(size / cols) * gap;
      spots = result.flags.flatMap((arm, side) => arm.map((hit, i) => ({
        x: (side ? 1 : -1) * (0.8 + (i % cols) * gap),
        z: (Math.floor(i / cols) + 0.5) * gap - depth / 2,
        hit, arm: side, grade: result.grades[side][i], index: i + 1, size: Math.min(1, gap / 0.42),
      })));
      bead.count = spots.length;
      progress = 0; onTick = tick; hover = -1; ripple = null;
    },
    info: i => spots[i],
    setHover: i => { hover = i; },
    ripple(i) { ripple = { x: spots[i].x, z: spots[i].z, born: clock }; },
    pick(ray) {
      if (!group.visible) return null;
      bead.computeBoundingSphere();
      const found = ray.intersectObject(bead)[0];
      return found ? found.instanceId : null;
    },
    anchors: () => [0, 1].map(arm => ({ arm, rate: seen[arm] / size, pos: new THREE.Vector3(arm ? 3.2 : -3.2, 0, depth / 2 + 1.6) })),
    update(presence, t, dt, portrait) {
      clock = t;
      group.visible = presence > 0.01;
      if (!group.visible || !spots.length) return;
      group.position.y = (presence - 1) * 6;
      group.scale.setScalar(portrait ? 0.54 : 0.72);
      progress = Math.min(1, progress + dt / 3.4);
      const x = -9 + progress * 18;
      seen = [0, 0];
      const age = ripple ? t - ripple.born : 9;
      spots.forEach((s, i) => {
        const read = progress === 1 ? 1 : THREE.MathUtils.clamp((x - s.x) / 1.6, 0, 1);
        const build = 1 - Math.pow(1 - read, 3);
        const shake = s.hit ? (s.grade === 2 ? 0.035 : 0.065) * build : 0;
        const wave = age < 2 ? Math.max(0, 1 - Math.abs(age * 6 - Math.hypot(s.x - ripple.x, s.z - ripple.z))) : 0;
        const rise = s.hit ? build * (s.grade === 2 ? 0.45 : 0.7) : build * 0.1;
        dummy.position.set(s.x + Math.sin(t * 31 + i * 7) * shake, rise + wave * 0.8 + Math.sin(t * 27 + i * 3) * shake, s.z + Math.cos(t * 29 + i * 5) * shake);
        dummy.scale.setScalar(s.size * (0.45 + build * (s.hit ? 0.85 : 0.55)) * (i === hover ? 2 : 1));
        dummy.updateMatrix();
        bead.setMatrixAt(i, dummy.matrix);
        colour.copy(read > 0 ? (s.hit ? lit : quiet) : unread);
        if (i === hover || wave > 0.5) colour.lerp(white, 0.7);
        bead.setColorAt(i, colour);
        if (read > 0 && s.hit) seen[s.arm]++;
      });
      bead.instanceMatrix.needsUpdate = true;
      bead.instanceColor.needsUpdate = true;
      pillars.forEach((m, arm) => {
        const h = Math.max(0.05, (seen[arm] / size) * 11);
        m.scale.y = h;
        m.position.set(arm ? 2.8 : -2.8, h / 2, -depth / 2 - 1.4);
      });
      infusion.forEach((view, i) => {
        view.group.position.set(-1.2 - i * 1.25, 2.6 + Math.sin(t * 1.4 + i * 1.9) * 0.35, ((i % 3) - 1) * 1.3);
        view.group.rotation.set(t * 0.5 + i, t * 0.7 + i * 2, 0);
        view.live(t, false);
      });
      const pos = drops.geometry.attributes.position;
      for (let i = 0; i < DROPS; i++) {
        const f = (t * 0.42 + i / DROPS * 7) % 1, lane = i % 5;
        pos.setXYZ(i, -1.2 - lane * 1.25 + Math.sin(i * 12.9) * 0.6 * f, 2.4 - f * 2.3, ((lane % 3) - 1) * 1.3 + Math.cos(i * 7.7) * 0.8 * f);
      }
      pos.needsUpdate = true;
      scanner.position.x = x;
      sheet.position.x = x - 1.2;
      beam.position.set(x, 1.4, 0);
      scanner.visible = sheet.visible = beam.visible = progress < 1;
      onTick?.(seen, progress);
    },
  };
}
