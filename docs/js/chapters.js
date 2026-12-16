import * as THREE from 'three';
import { compound, protein, ballAndStick, amide, side } from './mol.js';
import { theatre } from './theatre.js';
import { body, organ } from './anatomy.js';
import { neuron, synapse, carbon } from './cells.js';

const RADIUS = 4.2;
const zero = new THREE.Vector3();

function fit(object, inner, span) {
  const holder = new THREE.Group();
  const k = (RADIUS * 2) / span;
  inner.scale.setScalar(k);
  holder.add(inner);
  return { holder, k, portal: () => zero, ...object };
}

const reach = mol => Math.max(...mol.atoms.flatMap(a => mol.atoms.map(b => a.p.distanceTo(b.p))));
const spanOf = mol => reach(mol) * 0.92 + 0.7;

async function structure(id, chains, tones) {
  const p = await protein(id, chains, tones);
  return fit({ facts: { span: p.size, count: p.residues }, views: [p], turn: 1.2 }, p.group, p.size);
}

async function split(cid, flat) {
  const mol = await compound(cid, flat);
  const view = ballAndStick(mol);
  const bond = amide(mol);
  view.mark(bond.bond);
  const leaving = [...side(mol, bond.c, bond.n)];
  const shift = new THREE.Vector3().subVectors(mol.atoms[bond.c].p, mol.atoms[bond.n].p).normalize();
  const home = mol.atoms.map(a => a.p.clone());
  const act = u => leaving.forEach(i => view.base[i].copy(home[i]).addScaledVector(shift, u * 3.2));
  const anchors = [{ key: 'amide', at: () => view.atoms[bond.n].position.clone().add(view.atoms[bond.c].position).multiplyScalar(0.5), length: home[bond.n].distanceTo(home[bond.c]) }];
  return fit({ facts: { span: reach(mol), count: mol.atoms.length }, act, anchors, views: [view] }, view.group, spanOf(mol));
}

async function lipid() {
  const mol = await compound(444899);
  const view = ballAndStick(mol);
  const acid = mol.bonds.find(b => b.order === 2 && [b.a, b.b].some(i => mol.atoms[i].el === 'O'));
  view.mark(acid);
  const anchors = [{ key: 'acid', at: () => view.atoms[acid.a].position.clone().add(view.atoms[acid.b].position).multiplyScalar(0.5), length: acid.rest }];
  return fit({ facts: { span: reach(mol), count: mol.atoms.length }, anchors, views: [view] }, view.group, spanOf(mol));
}

async function companions() {
  const list = [['Fentanyl', 3345], ['Ondansetron', 4595], ['Bupivacaine', 2474], ['Morphine', 5288826], ['Phenylephrine', 6041]];
  const mols = await Promise.all(list.map(([, cid]) => compound(cid)));
  const group = new THREE.Group();
  const views = mols.map(ballAndStick);
  const parts = views.map((view, i) => {
    const a = Math.PI / 2 - (i / list.length) * Math.PI * 2;
    view.group.position.set(Math.cos(a) * 10, Math.sin(a) * 10, 0);
    group.add(view.group);
    return view.group;
  });
  const anchors = list.map(([name], i) => ({ name, at: () => parts[i].position.clone().add(new THREE.Vector3(0, -4.6, 0)) }));
  const tick = t => parts.forEach((g, i) => { g.rotation.y = t * 0.35 + i; g.rotation.x = Math.sin(t * 0.3 + i) * 0.3; });
  return fit({ facts: { span: null, count: 5 }, anchors, tick, spin: 0, views }, group, 27);
}

async function aminophenol() {
  const mol = await compound(403);
  const view = ballAndStick(mol);
  const n = mol.atoms.findIndex(a => a.el === 'N');
  const anchors = [{ key: 'amine', at: () => view.atoms[n].position.clone() }];
  return fit({ facts: { span: reach(mol), count: mol.atoms.length }, anchors, views: [view] }, view.group, spanOf(mol) * 1.2);
}

async function atoms() {
  const mol = await compound(1983);
  const view = ballAndStick(mol);
  const home = mol.atoms.map(a => a.p.clone());
  const act = u => view.base.forEach((p, i) => p.copy(home[i]).multiplyScalar(1 + u * 1.15));
  const pick = (x, y) => mol.bonds.find(b => (mol.atoms[b.a].el === x && mol.atoms[b.b].el === y) || (mol.atoms[b.a].el === y && mol.atoms[b.b].el === x));
  const anchors = [['C', 'O'], ['C', 'N'], ['N', 'H'], ['C', 'H']].map(([x, y]) => {
    const b = pick(x, y);
    return { name: `${x}–${y}`, length: b.rest, at: () => view.atoms[b.a].position.clone().add(view.atoms[b.b].position).multiplyScalar(0.5) };
  });
  const set = fit({ facts: { span: reach(mol), count: mol.atoms.length }, act, anchors, views: [view] }, view.group, spanOf(mol) * 1.45);
  const target = mol.atoms.findIndex(a => a.el === 'C');
  set.portal = () => view.atoms[target].position.clone().multiplyScalar(set.k);
  return set;
}

export const CHAPTERS = [
  { id: 'body', size: 1.6, tint: 0xd9b36a, build: body },
  { id: 'liver', size: 0.2, tint: 0xa3132f, build: () => organ('liver', [0.62, 0.55, 0.9]) },
  { id: 'brain', size: 0.15, tint: 0xd9b36a, build: () => organ('brain', [0.5, 0.33, 0.62]) },
  { id: 'neuron', size: 1e-4, tint: 0x1a9c78, build: neuron },
  { id: 'synapse', size: 5e-7, tint: 0xe6bf74, build: synapse },
  { id: 'trpv1', size: 1.27e-8, mass: '≈ 380 kDa', tint: 0xc9a86a, build: () => structure('3J5P', 'ABCD', [0xe6bf74, 0x12805f, 0xa3132f, 0x1d46b0]) },
  { id: 'faah', size: 8.5e-9, mass: '≈ 126 kDa', tint: 0x4f6fc0, build: () => structure('1MT5', 'AB', [0x12805f, 0xe6bf74]) },
  { id: 'cb1', size: 7e-9, mass: '≈ 53 kDa', tint: 0x9a2f3c, build: () => structure('5TGZ', 'A', [0xb52a44]) },
  { id: 'am404', size: 1.73e-9, mass: '395.6 g/mol', formula: 'C26H37NO2', tint: 0xc9a86a, build: () => split(6604822, true) },
  { id: 'aa', size: 1.6e-9, mass: '304.5 g/mol', formula: 'C20H32O2', tint: 0x8c7a4a, build: lipid },
  { id: 'others', size: 1.2e-9, mass: '167 to 337 g/mol', tint: 0x55608c, build: companions },
  { id: 'apap', size: 8.8e-10, mass: '151.16 g/mol', formula: 'C8H9NO2', tint: 0xc9a86a, build: () => split(1983) },
  { id: 'pap', size: 6.5e-10, mass: '109.13 g/mol', formula: 'C6H7NO', tint: 0x4b62b0, build: aminophenol },
  { id: 'atoms', size: 3e-10, mass: '1 to 16 g/mol', formula: 'C8H9NO2', tint: 0xd8d2c4, build: atoms },
  { id: 'carbon', size: 1.4e-10, mass: '12.011 g/mol', tint: 0x2fbf92, build: carbon },
  { id: 'meet', size: 1.73e-9, tint: 0xe6bf74, build: theatre },
];
