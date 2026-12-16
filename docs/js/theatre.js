import * as THREE from 'three';
import { compound, protein, ballAndStick, amide, side } from './mol.js';

const clamp = THREE.MathUtils.clamp, ease = THREE.MathUtils.smoothstep;
const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);

const water = () => ({
  atoms: [{ p: v(0, 0), el: 'O' }, { p: v(0.76, 0.59), el: 'H' }, { p: v(-0.76, 0.59), el: 'H' }],
  bonds: [{ a: 0, b: 1, order: 1 }, { a: 0, b: 2, order: 1 }],
});

export async function theatre() {
  const [apap, acetic, pap, aa, am404, faah, trpv1] = await Promise.all([
    compound(1983), compound(176), compound(403), compound(444899), compound(6604822, true),
    protein('1MT5', 'AB', [0x12805f, 0xe6bf74]), protein('3J5P', 'ABCD', [0xe6bf74, 0x12805f, 0xa3132f, 0x1d46b0]),
  ]);
  const root = new THREE.Group();
  const [vApap, vAcetic, vPap, vAa, vAm, vIn, vOut] = [apap, acetic, pap, aa, am404, water(), water()].map(ballAndStick);
  const cut = amide(apap);
  vApap.mark(cut.bond);
  vAm.mark(amide(am404).bond);
  const acyl = side(apap, cut.c, cut.n);
  const home = apap.atoms.map(a => a.p.clone());

  const ghost = (p, size, opacity) => {
    p.group.traverse(o => { if (o.userData.chain !== undefined) Object.assign(o.material, { transparent: true, opacity, depthWrite: false }); });
    const holder = new THREE.Group();
    holder.add(p.group);
    holder.scale.setScalar(size / p.size);
    holder.position.z = -9;
    return holder;
  };
  const enzyme = ghost(faah, 17, 0.24), channel = ghost(trpv1, 19, 0.16);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const COUNT = 140;
  const stream = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)), new THREE.PointsMaterial({ color: 0xffdf9a, size: 0.14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  stream.frustumCulled = false;
  const mark = color => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 8, 48), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthTest: false }));
    m.userData.own = true;
    root.add(m);
    return m;
  };
  const siteA = mark(0x7fffd0), siteB = mark(0xffcf6e);
  const link = new THREE.Line(new THREE.BufferGeometry().setFromPoints([v(0, 0), v(1, 0)]), new THREE.LineDashedMaterial({ color: 0xffe9b0, dashSize: 0.45, gapSize: 0.28 }));
  link.frustumCulled = false;
  root.add(link);
  const atomAt = (view, i) => root.worldToLocal(view.atoms[i].getWorldPosition(new THREE.Vector3()));
  const amine = pap.atoms.findIndex(a => a.el === 'N');
  const acidC = aa.bonds.find(b => b.order === 2 && [b.a, b.b].some(i => aa.atoms[i].el === 'O'));
  const carbonyl = aa.atoms[acidC.a].el === 'C' ? acidC.a : acidC.b;
  const oxygen = vIn.atoms[0];
  let bond = 0;
  root.add(vApap.group, vAcetic.group, vPap.group, vAa.group, vAm.group, vIn.group, vOut.group, enzyme, channel, flash, stream);

  let p = 0, step = -1, set = null;
  const from = v(0, 0), to = v(0, 0), mid = v(0, 0);
  const act = (u, d) => {
    p = clamp((d + 0.2) / 0.6, 0, 1);
    const zoom = 0.37 * (1 + 0.55 * (1 - ease(p, 0.34, 0.44)) + 0.08 * (1 - ease(p, 0.6, 0.72)));
    root.scale.setScalar(zoom);
    set.k = zoom;
    const approach = ease(p, 0.02, 0.19), leave = ease(p, 0.2, 0.34), meet = ease(p, 0.38, 0.58), bound = p > 0.6, dock = ease(p, 0.7, 0.92);
    vApap.group.visible = p < 0.23;
    acyl.forEach(i => vApap.base[i].copy(home[i]).addScaledVector(v(-1, 0.25), leave * 9));
    vIn.group.visible = p < 0.23;
    vIn.group.position.set(-9 + approach * 6.6, 8 - approach * 6.4, 1);
    vPap.group.visible = p >= 0.23 && !bound;
    vPap.group.position.set(-meet * 5.5 - (1 - ease(p, 0.34, 0.42)) * -1.2, -meet * 2.4, 0);
    vAcetic.group.visible = p >= 0.23 && p < 0.62;
    vAcetic.group.position.set(-4 - ease(p, 0.23, 0.55) * 13, 1 + ease(p, 0.23, 0.55) * 5, 0);
    vAa.group.visible = p > 0.3 && !bound;
    vAa.group.position.set(14 - ease(p, 0.3, 0.58) * 13.5, 2.2, 0);
    enzyme.visible = p > 0.34 && p < 0.72;
    enzyme.rotation.y = p * 3;
    vAm.group.visible = bound;
    vAm.group.position.set(0, dock * 0.5, -dock * 6);
    vAm.group.scale.setScalar(1 - dock * 0.15);
    vAm.group.rotation.x = -dock * 1.1;
    vOut.group.visible = bound && p < 0.82;
    const gone = ease(p, 0.6, 0.82);
    vOut.group.position.set(4 + gone * 9, -3 - gone * 7, 2);
    channel.visible = p > 0.68;
    channel.scale.setScalar((19 / trpv1.size) * (0.4 + 0.6 * ease(p, 0.68, 0.84)));
    channel.rotation.set(0.9 - 0.9 * ease(p, 0.84, 1), p * 2, 0);
    trpv1.setOpen(ease(p, 0.88, 1) * 0.45);
    const burst = Math.max(0, 1 - Math.abs(p - 0.23) / 0.035, 1 - Math.abs(p - 0.6) / 0.04);
    flash.visible = burst > 0;
    flash.scale.setScalar(1 + burst * 2.2);
    flash.material.opacity = burst * 0.38;
    const next = p < 0.2 ? 0 : p < 0.36 ? 1 : p < 0.68 ? 2 : 3;
    if (next !== step) { step = next; dispatchEvent(new CustomEvent('step', { detail: step })); }
  };

  const tick = t => {
    let pair = null, key = null;
    if (p < 0.23) pair = [root.worldToLocal(oxygen.getWorldPosition(new THREE.Vector3())), atomAt(vApap, cut.c)], key = 'attack';
    else if (p > 0.36 && p < 0.6) pair = [atomAt(vPap, amine), atomAt(vAa, carbonyl)], key = 'forming';
    siteA.visible = link.visible = !!pair;
    siteB.visible = !!pair || p > 0.74;
    bond = pair ? pair[0].distanceTo(pair[1]) : 0;
    act.key = key;
    if (pair) {
      siteA.position.copy(pair[0]); siteB.position.copy(pair[1]);
      siteA.scale.setScalar(1 + Math.sin(t * 5) * 0.18); siteB.scale.setScalar(1 + Math.cos(t * 5) * 0.18);
      link.geometry.setFromPoints(pair);
      link.computeLineDistances();
    }
    if (!pair && p > 0.74) {
      siteB.position.copy(vAm.group.position);
      siteB.scale.setScalar(4.2 + Math.sin(t * 3) * 0.4);
    }
    const linking = p > 0.36 && p < 0.6, binding = p > 0.7;
    stream.visible = linking || binding || p < 0.2;
    if (linking) { from.copy(vPap.group.position); to.copy(vAa.group.position); }
    else if (binding) { from.copy(vAm.group.position); to.set(0, 0, -9); }
    else { from.copy(vIn.group.position); to.copy(vApap.base[cut.c]); }
    const pos = stream.geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      const f = (t * 0.45 + i / COUNT) % 1;
      mid.lerpVectors(from, to, f);
      const coil = Math.sin(f * Math.PI) * 1.3;
      pos.setXYZ(i, mid.x + Math.cos(f * 14 + i) * coil, mid.y + Math.sin(f * 14 + i) * coil, mid.z + Math.sin(i * 2.4) * coil);
    }
    pos.needsUpdate = true;
    [vApap, vPap, vAa, vAm, vAcetic, vIn, vOut].forEach((m, i) => { m.group.rotation.y = Math.sin(t * 0.5 + i * 1.7) * 0.22; });
  };

  const site = m => () => (m.visible ? m.position.clone() : v(0, 999));
  const tag = (view, key, dy) => ({ key, at: () => (view.group.visible ? view.group.position.clone().add(v(0, dy)) : v(0, 999)) });
  const anchors = [{ key: 'siteN', at: () => (act.key === 'forming' ? site(siteA)() : v(0, 999)) }, { key: 'siteC', at: () => (act.key ? site(siteB)() : v(0, 999)) }, tag(vApap, 'apap', -3.6), tag(vIn, 'water', -1.4), tag(vAcetic, 'acetic', -2.6), tag(vPap, 'pap', -3.4), tag(vAa, 'aa', -4.4), tag(vAm, 'am404', -6), tag(vOut, 'water', -1.4)];
  anchors.push({ key: 'faah', at: () => (enzyme.visible ? v(0, 9, -9) : v(0, 999)) }, { key: 'trpv1', at: () => (channel.visible ? v(0, -9, -6) : v(0, 999)) });

  const holder = new THREE.Group();
  holder.add(root);
  flash.material.userData.own = true;
  set = { holder, k: 0.37, portal: () => new THREE.Vector3(), facts: { span: null, count: 0 }, act, tick, anchors, spin: 0, turn: 0.25, views: [vApap, vAcetic, vPap, vAa, vAm, vIn, vOut, faah, trpv1] };
  return set;
}
