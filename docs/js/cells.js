import * as THREE from 'three';

const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gem = o => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5, metalness: 0.8, roughness: 0.2, ...o });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
const ball = new THREE.SphereGeometry(1, 24, 18);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const set = (holder, extra) => ({ holder, k: 1, turn: 0.7, spin: 0.5, ...extra });

export async function neuron() {
  const rand = random(11), holder = new THREE.Group();
  const skin = gem({ color: 0x1a9c78, iridescence: 1, iridescenceIOR: 1.6 }), axonSkin = gem({ color: 0xe6bf74 });
  const paths = [];
  const branch = (from, dir, length, radius, depth) => {
    const to = from.clone().addScaledVector(dir, length);
    const bend = () => V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(length * 0.35);
    const curve = new THREE.CatmullRomCurve3([from, from.clone().lerp(to, 0.35).add(bend()), from.clone().lerp(to, 0.7).add(bend()), to]);
    holder.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, radius, 7), skin));
    paths.push(curve);
    if (depth) for (let i = 0; i < 2; i++) branch(to, dir.clone().add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.5)).normalize(), length * 0.74, radius * 0.6, depth - 1);
  };
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    branch(V(0, 0, 0), V(Math.cos(a) * 0.7 - 0.5, Math.sin(a), rand() - 0.5).normalize(), 1.5, 0.13, 3);
  }
  const somaGeo = new THREE.IcosahedronGeometry(0.85, 5), p = somaGeo.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + Math.sin(v.x * 7) * Math.sin(v.y * 6) * Math.sin(v.z * 5) * 0.16);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  somaGeo.computeVertexNormals();
  const core = new THREE.Mesh(ball, glow(0xffd27a, 0.45));
  holder.add(new THREE.Mesh(somaGeo, skin), core);
  const axon = new THREE.CatmullRomCurve3([V(0.4, -0.2, 0), V(1.9, -0.9, 0.4), V(3.3, -0.6, -0.3), V(4.6, -1.6, 0.2)]);
  holder.add(new THREE.Mesh(new THREE.TubeGeometry(axon, 80, 0.09, 10), axonSkin));
  for (let i = 1; i < 9; i++) {
    const sheath = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.22, 8, 16), axonSkin);
    sheath.position.copy(axon.getPointAt(i / 10));
    sheath.quaternion.setFromUnitVectors(V(0, 1, 0), axon.getTangentAt(i / 10));
    holder.add(sheath);
  }
  const tip = axon.getPointAt(1);
  for (let i = 0; i < 6; i++) {
    const end = tip.clone().add(V(rand() * 0.7, (rand() - 0.5) * 1.1, rand() - 0.5));
    holder.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(tip, end), 6, 0.035, 6), axonSkin));
    const bud = new THREE.Mesh(ball, axonSkin);
    bud.scale.setScalar(0.13);
    bud.position.copy(end);
    holder.add(bud);
  }
  const signals = paths.filter((_, i) => i % 4 === 0).concat([axon, axon, axon]).map((curve, i) => {
    const m = new THREE.Mesh(ball, glow(0xffe9b8));
    m.scale.setScalar(0.11);
    holder.add(m);
    return { m, curve, offset: i * 0.173 };
  });
  const tick = t => {
    core.scale.setScalar(0.55 + Math.sin(t * 2.4) * 0.1);
    signals.forEach(s => s.curve.getPointAt((t * 0.4 + s.offset) % 1, s.m.position));
  };
  return set(holder, { tick, portal: () => tip, anchors: [{ key: 'soma', at: () => V(0, 0.9, 0) }, { key: 'axon', at: () => axon.getPointAt(0.55) }, { key: 'terminal', at: () => tip }] });
}

export async function synapse() {
  const rand = random(5), holder = new THREE.Group();
  const N = 34, W = 10;
  const heads = new THREE.InstancedMesh(ball, gem({ color: 0x17805f }), N * N * 4);
  const tails = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), gem({ color: 0xe6bf74, roughness: 0.3 }), N * N * 2);
  const wave = (x, z, t) => Math.sin(x * 0.9 + t * 1.4) * 0.14 + Math.cos(z * 1.1 + t) * 0.12;
  const layers = [-1.6, -2.3];
  const d = new THREE.Object3D();
  const lay = t => {
    let h = 0, q = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = (i / (N - 1) - 0.5) * W + (j % 2) * 0.12, z = (j / (N - 1) - 0.5) * 6;
      const y = wave(x, z, t);
      for (const [top, s] of [[layers[0], 0.13], [layers[1], 0.13]]) {
        d.position.set(x, top + y, z); d.scale.setScalar(s); d.updateMatrix(); heads.setMatrixAt(h++, d.matrix);
        d.position.set(x, top + y + (top === layers[0] ? -0.18 : 0.18), z); d.scale.set(1, 0.3, 1); d.updateMatrix(); tails.setMatrixAt(q++, d.matrix);
      }
    }
    heads.count = h; tails.count = q;
    heads.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
  };
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(2.6, 64, 32, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), gem({ color: 0xe6bf74, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, iridescence: 1 }));
  bulb.position.y = 3.1;
  const vesicles = Array.from({ length: 16 }, () => {
    const m = new THREE.Mesh(ball, gem({ color: 0xffd98c, emissive: 0x6a4a10, transparent: true, opacity: 0.85 }));
    m.scale.setScalar(0.22 + rand() * 0.14);
    const home = V((rand() - 0.5) * 3.2, 1.4 + rand() * 1.8, (rand() - 0.5) * 2.4);
    m.position.copy(home);
    holder.add(m);
    return { m, home, phase: rand() * 6 };
  });
  const gates = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.9, 6, 12), gem({ color: [0xa3132f, 0x1d46b0, 0xe6bf74, 0x12805f][k] }));
      rod.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19);
      rod.rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14);
      g.add(rod);
    }
    g.position.set(i ? (rand() - 0.5) * 8 : 0, (layers[0] + layers[1]) / 2, i ? (rand() - 0.5) * 4 : 1.2);
    holder.add(g);
    return g;
  });
  const COUNT = 420;
  const cloud = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)), new THREE.PointsMaterial({ color: 0xfff0c2, size: 0.08, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  cloud.frustumCulled = false;
  holder.add(heads, tails, bulb, cloud);
  const tick = t => {
    lay(t);
    vesicles.forEach(v => v.m.position.set(v.home.x + Math.sin(t + v.phase) * 0.18, v.home.y + Math.cos(t * 1.3 + v.phase) * 0.18, v.home.z));
    const pos = cloud.geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      const f = (t * 0.28 + i * 0.0517) % 1, target = gates[i % gates.length].position;
      const sx = Math.sin(i * 12.9) * 1.6, sz = Math.cos(i * 7.7) * 1.2;
      pos.setXYZ(i, THREE.MathUtils.lerp(sx, target.x, f) + Math.sin(t * 3 + i) * 0.09, THREE.MathUtils.lerp(1, target.y + 0.7, f), THREE.MathUtils.lerp(sz, target.z, f) + Math.cos(t * 2 + i) * 0.09);
    }
    pos.needsUpdate = true;
    gates.forEach((g, i) => { g.position.y = (layers[0] + layers[1]) / 2 + wave(g.position.x, g.position.z, t); g.rotation.y = Math.sin(t * 0.8 + i) * 0.6; });
  };
  tick(0);
  return set(holder, { tick, turn: 0.45, spin: 0.25, portal: () => gates[0].position, anchors: [{ key: 'vesicle', at: () => vesicles[0].m.position }, { key: 'cleft', at: () => V(-3.4, -0.4, 0) }, { key: 'channel', at: () => gates[0].position }] });
}

export async function carbon() {
  const rand = random(23), holder = new THREE.Group();
  const proton = gem({ color: 0xb30f2e, emissive: 0x500010 }), neutron = gem({ color: 0xd9d2c4 });
  const nucleons = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(ball, i % 2 ? neutron : proton);
    const y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const home = V(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.55);
    m.scale.setScalar(0.33);
    holder.add(m);
    return { m, home };
  });
  const COUNT = 5200;
  const data = Array.from({ length: COUNT }, (_, i) => {
    const inner = i < COUNT / 3;
    return { r: (inner ? 1.35 : 3.6) * (0.65 + 0.7 * Math.pow(rand(), 0.7)), a: rand() * 6.283, b: Math.acos(2 * rand() - 1), w: (rand() - 0.5) * (inner ? 1.6 : 0.8) };
  });
  const cloud = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)), new THREE.PointsMaterial({ color: 0x5fe0b5, size: 0.035, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  cloud.frustumCulled = false;
  holder.add(cloud);
  const orbits = [1.35, 1.35, 3.6, 3.6, 3.6, 3.6].map((r, i) => {
    const g = new THREE.Group();
    g.rotation.set(i * 1.05, i * 0.6, 0);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 160), glow(0xe6bf74, 0.4)));
    const e = new THREE.Mesh(ball, glow(0xfff0c2));
    e.scale.setScalar(0.12);
    g.add(e);
    holder.add(g);
    return { e, r, offset: i * 1.9, speed: r < 2 ? 2.6 : 1.3 };
  });
  const tick = t => {
    nucleons.forEach((n, i) => n.m.position.copy(n.home).add(V(Math.sin(t * 9 + i), Math.sin(t * 11 + i * 2), Math.cos(t * 8 + i * 3)).multiplyScalar(0.035)));
    const pos = cloud.geometry.attributes.position;
    data.forEach((q, i) => {
      const a = q.a + t * q.w;
      pos.setXYZ(i, q.r * Math.sin(q.b) * Math.cos(a), q.r * Math.cos(q.b), q.r * Math.sin(q.b) * Math.sin(a));
    });
    pos.needsUpdate = true;
    orbits.forEach(o => o.e.position.set(Math.cos(t * o.speed + o.offset) * o.r, Math.sin(t * o.speed + o.offset) * o.r, 0));
  };
  tick(0);
  return set(holder, { tick, portal: () => V(0, 0, 0), anchors: [{ key: 'nucleus', at: () => V(0, 0.8, 0) }, { key: 'electrons', at: () => V(3.1, 1.6, 0) }] });
}
