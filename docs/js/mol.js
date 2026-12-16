import * as THREE from 'three';

const PUG = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/';
const PDB = 'https://files.rcsb.org/download/';

export const ELEMENTS = {
  C: { color: 0x3c3b42, r: 0.36, metal: 0.55, rough: 0.22 },
  O: { color: 0xa8222f, r: 0.34, metal: 0.25, rough: 0.12 },
  N: { color: 0x2b55c4, r: 0.35, metal: 0.3, rough: 0.12 },
  H: { color: 0xe6e1d6, r: 0.22, metal: 0.1, rough: 0.18 },
};

const cache = new Map();
const text = url => {
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }));
  return cache.get(url);
};

export function parseSDF(sdf) {
  const lines = sdf.split('\n');
  const n = +lines[3].slice(0, 3), m = +lines[3].slice(3, 6);
  const atoms = lines.slice(4, 4 + n).map(l => ({ p: new THREE.Vector3(+l.slice(0, 10), +l.slice(10, 20), +l.slice(20, 30)), el: l.slice(31, 34).trim() }));
  const bonds = lines.slice(4 + n, 4 + n + m).map(l => ({ a: +l.slice(0, 3) - 1, b: +l.slice(3, 6) - 1, order: +l.slice(6, 9) }));
  const centre = atoms.reduce((s, a) => s.add(a.p), new THREE.Vector3()).divideScalar(n);
  atoms.forEach(a => a.p.sub(centre));
  return { atoms, bonds };
}

export async function compound(cid, flat = false) {
  const data = parseSDF(await text(`${PUG}${cid}/SDF?record_type=${flat ? '2d' : '3d'}`));
  if (flat) data.atoms.forEach(a => { a.p.multiplyScalar(1.5); a.p.z = Math.sin(a.p.x * 0.55) * 0.9; });
  return data;
}

export const neighbours = (mol, i) => mol.bonds.filter(b => b.a === i || b.b === i).map(b => (b.a === i ? b.b : b.a));

export function amide(mol) {
  for (const b of mol.bonds) {
    for (const [n, c] of [[b.a, b.b], [b.b, b.a]]) {
      if (mol.atoms[n].el !== 'N' || mol.atoms[c].el !== 'C' || b.order !== 1) continue;
      const carbonyl = mol.bonds.some(x => x.order === 2 && (x.a === c || x.b === c) && mol.atoms[x.a === c ? x.b : x.a].el === 'O');
      if (carbonyl) return { n, c, bond: b };
    }
  }
  return null;
}

export function side(mol, start, blocked) {
  const seen = new Set([start]), queue = [start];
  while (queue.length) {
    for (const j of neighbours(mol, queue.pop())) if (j !== blocked && !seen.has(j)) { seen.add(j); queue.push(j); }
  }
  return seen;
}

const sphere = new THREE.SphereGeometry(1, 48, 32);
const rod = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true);
const UP = new THREE.Vector3(0, 1, 0);
const material = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, ...o });
const skins = {
  C: material({ color: 0x14231f, metalness: 0.9, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 420] }),
  O: material({ color: 0xb30f2e, metalness: 0.35, roughness: 0.05, emissive: 0x3a0009 }),
  N: material({ color: 0x1238b8, metalness: 0.4, roughness: 0.05, emissive: 0x040c3a }),
  H: material({ color: 0xf6efe0, metalness: 0.15, roughness: 0.16, iridescence: 0.7, iridescenceIOR: 1.4, sheen: 1, sheenColor: 0xffe7c2 }),
};
const platinum = material({ color: 0xe9d9b4, metalness: 1, roughness: 0.16 });
const gold = material({ color: 0xffcf6e, metalness: 1, roughness: 0.12, emissive: 0xa66c12, emissiveIntensity: 1.4 });
const spark = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const halo = new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });

export function ballAndStick(mol) {
  const group = new THREE.Group();
  const own = Object.fromEntries(Object.entries(skins).map(([k, m]) => [k, m.clone()]));
  const rodSkin = platinum.clone(), goldSkin = gold.clone(), sparkSkin = spark.clone(), haloSkin = halo.clone();
  const base = mol.atoms.map(a => a.p.clone());
  const size = mol.atoms.map(a => (ELEMENTS[a.el] || ELEMENTS.C).r * 1.18);
  const atoms = mol.atoms.map((a, i) => {
    const mesh = new THREE.Mesh(sphere, own[a.el] || own.C);
    mesh.userData = { atom: i };
    group.add(mesh);
    return mesh;
  });
  const electrons = [];
  const bonds = mol.bonds.map((b, bi) => {
    const holder = new THREE.Group();
    const count = Math.min(b.order, 2);
    for (let k = 0; k < count; k++) {
      const stick = new THREE.Mesh(rod, rodSkin);
      stick.scale.set(0.06, 1, 0.06);
      stick.position.x = count === 1 ? 0 : (k ? 0.11 : -0.11);
      holder.add(stick);
      const e = new THREE.Mesh(sphere, sparkSkin);
      e.scale.setScalar(0.055);
      electrons.push({ mesh: e, bond: bi, offset: (bi * 0.37 + k * 0.5) % 1, x: stick.position.x });
      group.add(e);
    }
    group.add(holder);
    return holder;
  });
  const aura = new THREE.Mesh(sphere, haloSkin);
  aura.visible = false;
  group.add(aura);
  mol.bonds.forEach(b => { b.rest = base[b.a].distanceTo(base[b.b]); });
  let wave = null, hover = -1, held = -1, last = 0;
  const off = mol.atoms.map(() => new THREE.Vector3()), vel = mol.atoms.map(() => new THREE.Vector3()), want = new THREE.Vector3(), pull = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const physics = dt => {
    for (const b of mol.bonds) {
      pull.subVectors(off[b.b], off[b.a]).multiplyScalar(130 * dt);
      vel[b.a].add(pull); vel[b.b].sub(pull);
    }
    off.forEach((o, i) => {
      if (i === held) { o.lerp(want, 0.5); vel[i].set(0, 0, 0); return; }
      vel[i].addScaledVector(o, -28 * dt).multiplyScalar(1 - 4.2 * dt);
      o.addScaledVector(vel[i], dt);
    });
  };
  const live = (t, still) => {
    const age = wave ? t - wave.born : 9;
    let dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    for (; dt > 0; dt -= 1 / 90) physics(Math.min(dt, 1 / 90));
    const near = hover < 0 ? [] : neighbours(mol, hover);
    atoms.forEach((m, i) => {
      m.position.copy(base[i]).add(off[i]);
      if (!still) {
        const amp = mol.atoms[i].el === 'H' ? 0.07 : 0.028;
        m.position.x += Math.sin(t * 2.1 + i * 1.7) * amp;
        m.position.y += Math.sin(t * 2.6 + i * 2.9) * amp;
        m.position.z += Math.cos(t * 1.9 + i * 0.8) * amp;
      }
      const front = wave ? Math.max(0, 1 - Math.abs(age * 7 - wave.depth[i])) : 0;
      m.scale.setScalar(size[i] * (1 + front * 0.7 + (i === hover ? 0.35 : near.includes(i) ? 0.18 : 0)));
    });
    mol.bonds.forEach((b, i) => {
      const p = atoms[b.a].position, q = atoms[b.b].position;
      dir.subVectors(q, p);
      const len = dir.length();
      bonds[i].position.addVectors(p, q).multiplyScalar(0.5);
      bonds[i].quaternion.setFromUnitVectors(UP, dir.normalize());
      const lit = (b.a === hover || b.b === hover) ? 2.1 : 1;
      bonds[i].children.forEach(s => { s.scale.set(0.06 * lit, len, 0.06 * lit); });
      bonds[i].visible = len < b.rest * 1.45 || held >= 0 || off[b.a].lengthSq() + off[b.b].lengthSq() > 0.01;
    });
    electrons.forEach(e => {
      const holder = bonds[e.bond], f = (t * 0.55 + e.offset) % 1;
      e.mesh.visible = holder.visible && !still;
      e.mesh.position.set(e.x, (f - 0.5) * holder.children[0].scale.y, 0.08).applyQuaternion(holder.quaternion).add(holder.position);
    });
    aura.visible = hover >= 0;
    if (hover >= 0) { aura.position.copy(atoms[hover].position); aura.scale.setScalar(size[hover] * (2.1 + Math.sin(t * 5) * 0.18)); }
    if (age > 4) wave = null;
  };
  const pulse = (start, t) => {
    const depth = mol.atoms.map(() => Infinity);
    depth[start] = 0;
    for (let q = [start], i = 0; i < q.length; i++) {
      for (const j of neighbours(mol, q[i])) if (depth[j] === Infinity) { depth[j] = depth[q[i]] + 1; q.push(j); }
    }
    wave = { born: t, depth };
  };
  const mark = bond => bonds[mol.bonds.indexOf(bond)].children.forEach(s => { s.material = goldSkin; });
  live(0, true);
  return {
    group, atoms, base, bonds, mol, live, pulse, mark, setHover: i => { hover = i; },
    grab: i => { held = i; want.copy(off[i]); },
    drag: local => { want.subVectors(local, base[held]).clampLength(0, 4); },
    release: () => { held = -1; },
  };
}

export async function protein(id, chains, tones) {
  const rows = (await text(`${PDB}${id}.pdb`)).split('\n').filter(l => l.startsWith('ATOM') && l.slice(12, 16).trim() === 'CA' && chains.includes(l[21]) && +l.slice(22, 26) < 1000);
  const segments = [];
  let last = null, seg = null;
  for (const l of rows) {
    const p = new THREE.Vector3(+l.slice(30, 38), +l.slice(38, 46), +l.slice(46, 54));
    if (!last || last.chain !== l[21] || last.p.distanceTo(p) > 4.6) { seg = { chain: l[21], pts: [] }; segments.push(seg); }
    seg.pts.push(p);
    last = { chain: l[21], p };
  }
  const box = new THREE.Box3().setFromPoints(segments.flatMap(s => s.pts));
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const group = new THREE.Group();
  const skin = chains.split('').map((_, i) => material({ color: tones[i % tones.length], metalness: 0.92, roughness: 0.17, iridescence: 0.35 }));
  const units = chains.split('').map(() => { const g = new THREE.Group(); group.add(g); return g; });
  const runners = [];
  for (const s of segments) {
    if (s.pts.length < 3) continue;
    s.pts.forEach(p => p.sub(centre));
    const curve = new THREE.CatmullRomCurve3(s.pts);
    const k = chains.indexOf(s.chain);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, s.pts.length * 3, 0.85, 8), skin[k]);
    tube.userData = { chain: k };
    units[k].add(tube);
    if (s.pts.length > 30) {
      const bead = new THREE.Mesh(sphere, spark);
      bead.scale.setScalar(1.5);
      units[k].add(bead);
      runners.push({ bead, curve, speed: 9 / s.pts.length, offset: runners.length * 0.13 });
    }
  }
  const away = units.map(u => {
    const b = new THREE.Box3();
    u.children.forEach(m => { if (m.userData.chain !== undefined) b.expandByObject(m); });
    const c = b.getCenter(new THREE.Vector3());
    c.y *= 0.15;
    return c.lengthSq() ? c.normalize() : new THREE.Vector3(1, 0, 0);
  });
  let open = 0, target = 0, hover = -1;
  const live = (t, still) => {
    open += (target - open) * 0.06;
    units.forEach((u, i) => u.position.copy(away[i]).multiplyScalar(open * 16 + (still ? 0 : Math.sin(t * 1.3 + i * 1.6) * 0.7)));
    skin.forEach((m, i) => { m.emissive.set(tones[i % tones.length]).multiplyScalar(i === hover ? 0.45 : 0); });
    runners.forEach(r => { r.bead.visible = !still; r.curve.getPointAt((t * r.speed + r.offset) % 1, r.bead.position); });
  };
  return { group, size: Math.max(size.x, size.y, size.z), residues: rows.length, live, toggle: () => { target = target ? 0 : 1; }, setOpen: v => { target = v; }, setHover: i => { hover = i; }, chains };
}

