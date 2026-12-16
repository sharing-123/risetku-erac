import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export const loaded = new Map();

function load(name) {
  if (!cache.has(name)) {
    cache.set(name, loader.loadAsync(`models/${name}.glb`, e => loaded.set(name, e.total ? e.loaded / e.total : 0.5)).then(g => {
      loaded.set(name, 1);
      g.scene.updateMatrixWorld(true);
      return g.scene;
    }));
  }
  return cache.get(name).then(scene => scene.clone(true));
}

const vertexShader = 'varying vec3 n; varying vec3 e; varying vec3 w; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = -mv.xyz; w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mv; }';
const fragmentShader = 'uniform vec3 colour; uniform float base; uniform float rim; uniform float flow; uniform float time; uniform float fade; varying vec3 n; varying vec3 e; varying vec3 w; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(e))), 2.4); float band = pow(sin(w.y * 2.6 - time * 2.2) * 0.5 + 0.5, 14.0); gl_FragColor = vec4(colour * (base + rim * f + flow * band), fade); }';

const holo = (colour, base, rim, flow) => new THREE.ShaderMaterial({
  vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { colour: { value: new THREE.Color(colour) }, base: { value: base }, rim: { value: rim }, flow: { value: flow }, time: { value: 0 }, fade: { value: 1 } },
});

const gem = o => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5, roughness: 0.22, ...o });

const LOOK = {
  skin: () => holo(0xd9b36a, 0.012, 0.5, 0.12),
  vessels: () => holo(0xc3243f, 0.3, 0.7, 1.4),
  cord: () => gem({ color: 0xffe3a6, metalness: 0.7, emissive: 0x6b4a12 }),
  liver: () => gem({ color: 0x4e0a16, metalness: 0.7, roughness: 0.36, envMapIntensity: 0.8, sheen: 1, sheenColor: 0xe6a050, emissive: 0x1c0207 }),
  uterus: () => gem({ color: 0xc4526c, metalness: 0.45, emissive: 0x3a0a18 }),
  brain: () => gem({ color: 0xcdb48a, metalness: 0.75, roughness: 0.34, envMapIntensity: 0.85, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [200, 500] }),
};

async function part(name) {
  const scene = await load(name);
  const material = LOOK[name]();
  scene.traverse(o => { if (o.isMesh) o.material = material; });
  return { scene, material, box: new THREE.Box3().setFromObject(scene) };
}

function assemble(parts, height) {
  const box = parts[0].box;
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const k = height / Math.max(size.x, size.y, size.z);
  const inner = new THREE.Group();
  parts.forEach(p => inner.add(p.scene));
  inner.position.copy(centre).multiplyScalar(-k);
  inner.scale.setScalar(k);
  const holder = new THREE.Group();
  holder.add(inner);
  const place = v => v.clone().sub(centre).multiplyScalar(k);
  return { holder, k: 1, place, size, centre };
}

export async function body() {
  const parts = await Promise.all(['skin', 'vessels', 'liver', 'brain', 'cord', 'uterus'].map(part));
  const set = assemble(parts, 10.4);
  const at = i => set.place(parts[i].box.getCenter(new THREE.Vector3()));
  const liver = at(2), brain = at(3), cord = at(4), uterus = at(5);
  const h = set.size.y * (10.4 / Math.max(set.size.x, set.size.y, set.size.z));
  const arm = new THREE.Vector3((set.size.x / set.size.y) * h * 0.4, -h * 0.02, 0.2);
  const route = new THREE.CatmullRomCurve3([arm, arm.clone().multiply(new THREE.Vector3(0.75, 1, 1)).add(new THREE.Vector3(0, h * 0.14, 0)), new THREE.Vector3(0.2, h * 0.21, 0.2), liver, new THREE.Vector3(0, h * 0.23, 0.2), brain]);
  const COUNT = 260;
  const drug = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3)), new THREE.PointsMaterial({ color: 0xffd36a, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  drug.frustumCulled = false;
  set.holder.add(drug);
  const p = new THREE.Vector3();
  const tick = t => {
    parts.forEach(x => { if (x.material.uniforms) x.material.uniforms.time.value = t; });
    const pos = drug.geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      route.getPointAt((t * 0.07 + i / COUNT) % 1, p);
      pos.setXYZ(i, p.x + Math.sin(i * 7 + t * 3) * 0.05, p.y + Math.cos(i * 5 + t * 2) * 0.05, p.z + Math.sin(i * 3 + t) * 0.05);
    }
    pos.needsUpdate = true;
  };
  const tag = (key, v) => ({ key, at: () => v });
  return { ...set, tick, portal: () => liver, turn: 0.9, spin: 0.5, anchors: [tag('infusion', arm), tag('brain', brain), tag('cordtag', cord), tag('liver', liver), tag('uterus', uterus)] };
}

export async function organ(name, portalAt = null) {
  const one = await part(name);
  const set = assemble([one], name === 'liver' ? 8.6 : 7.6);
  const spot = new THREE.Vector3();
  if (portalAt) {
    const b = one.box;
    spot.copy(set.place(new THREE.Vector3(THREE.MathUtils.lerp(b.min.x, b.max.x, portalAt[0]), THREE.MathUtils.lerp(b.min.y, b.max.y, portalAt[1]), THREE.MathUtils.lerp(b.min.z, b.max.z, portalAt[2]))));
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, blending: THREE.AdditiveBlending, depthTest: false }));
  beacon.position.copy(spot);
  set.holder.add(beacon);
  const tick = t => beacon.scale.setScalar(1 + Math.sin(t * 3) * 0.35);
  return { ...set, tick, portal: () => spot, turn: 0.8, spin: 0.6, anchors: [{ key: name === 'brain' ? 'hypothalamus' : 'hepatocyte', at: () => spot }] };
}
