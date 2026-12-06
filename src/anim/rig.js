import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GAITS, strideFreq, airborne, legPose } from './gait.js';
import { PARAMS } from '../sim/params.js';

const BASE = import.meta.env?.BASE_URL ?? '/';
// 公開先が .glb を配れないときは、base64 にした .json で配る（VITE_MODEL_EXT=json）
const EXT = import.meta.env?.VITE_MODEL_EXT ?? 'glb';
export const MODEL_INFO = {
  kobitokaba: { url: `${BASE}assets/models/kobitokaba.${EXT}`, height: 0.9, eyeColor: 0xfff1d6, body: 0x6b5a5e, eyeAt: { x: 0.2, y: 1.12, z: 0.98 } },
  // 伝説の夜のヌシ: コビトカバのモデルを、上が白・下が黒の2トーンに塗る
  legend: { url: `${BASE}assets/models/kobitokaba.${EXT}`, height: 0.9, eyeColor: 0xdcecff, body: 0xf2f2f2, eyeAt: { x: 0.2, y: 1.12, z: 0.98 }, paint: 'twotone' },
  rhino: { url: `${BASE}assets/models/rhino.${EXT}`, height: 1.8, eyeColor: 0xff2a2a, body: 0x7d7f84, eyeAt: { x: 0.24, y: 1.2, z: 1.02 } },
  giraffe: { url: `${BASE}assets/models/giraffe.${EXT}`, height: 4.5, eyeColor: 0x5dff7a, body: 0xd9a548, eyeAt: { x: 0.06, y: 1.6, z: 0.4 } },
  gorilla: { url: `${BASE}assets/models/gorilla.${EXT}`, height: 1.6, eyeColor: 0xb86bff, body: 0x2c2c30, eyeAt: { x: 0.07, y: 1.36, z: 0.76 } },
  panda: { url: `${BASE}assets/models/panda.${EXT}`, height: 1.5, eyeColor: 0xffffff, body: 0xeeeeee, eyeAt: { x: 0.1, y: 1.42, z: 0.24 } },
  kaba: { url: `${BASE}assets/models/kaba.${EXT}`, height: 1.6, eyeColor: 0xffc53a, body: 0x8a6f72, eyeAt: { x: 0.2, y: 1.36, z: 1.33 } },
};
const SOURCE_HEIGHT = 1.7; // Meshy の書き出しは高さ 1.7 にそろっている

/**
 * Meshy の番号だけのボーンから、脚・頭・向きを割り出す（純粋関数）。
 * bones: {name, parent, worldPos:{x,y,z}, depth}[]（バインド姿勢）
 */
export function classifyBones(bones, bbox) {
  const by = new Map(bones.map((b) => [b.name, b]));
  const kids = new Map(bones.map((b) => [b.name, []]));
  for (const b of bones) if (b.parent && kids.has(b.parent)) kids.get(b.parent).push(b.name);
  const height = bbox.max[1] - bbox.min[1];
  const subtree = (n) => [n, ...kids.get(n).flatMap(subtree)];
  const mainChain = (n) => {
    const out = [n];
    while (kids.get(out[out.length - 1]).length === 1) out.push(kids.get(out[out.length - 1])[0]);
    return out;
  };
  // 脚＝3本以上つながった鎖で、その先（指の枝分かれも含む）が地面近くまで届くもの
  const isLeg = (n) => {
    const ch = mainChain(n);
    const lowest = Math.min(...subtree(n).map((m) => by.get(m).worldPos.y));
    const end = by.get(ch[ch.length - 1]).worldPos.y;
    return ch.length >= 3 && lowest < 0.2 * height && end < 0.35 * height;
  };
  const meanX = (n) => { const t = subtree(n); return t.reduce((a, m) => a + by.get(m).worldPos.x, 0) / t.length; };

  // 人型（Mixamo）の骨組み: 腕を前脚、脚を後ろ脚として扱う
  // three.js は読み込み時に名前の「:」を消すので、両方の書き方を探す
  const mx = (n) => [`mixamorig:${n}`, `mixamorig${n}`].find((x) => by.has(x)) ?? null;
  if (mx('Hips')) {
    const chainFrom = (n) => (mx(n) ? mainChain(mx(n)).slice(0, 4) : []);
    return {
      legs: {
        fl: chainFrom('LeftShoulder'), fr: chainFrom('RightShoulder'),
        bl: chainFrom('LeftUpLeg'), br: chainFrom('RightUpLeg'),
      },
      head: mx('Head'),
      tail: (() => {
        const t = kids.get(mx('Hips')).find((n) => !n.startsWith('mixamorig'));
        return t ? mainChain(t).at(-1) : null;
      })(),
      forward: 1,
      biped: true,
    };
  }

  // 枝分かれする骨ごとに、脚の枝とそれ以外の枝を集める
  const groups = [];
  for (const b of bones) {
    const ch = kids.get(b.name);
    if (ch.length < 2) continue;
    const legs = ch.filter(isLeg);
    const others = ch.filter((c) => !isLeg(c) && subtree(c).length >= 2);
    if (legs.length === 2) groups.push({ at: b, legs, others });
  }
  if (groups.length < 2) return { legs: { fl: [], fr: [], bl: [], br: [] }, head: null, tail: null, forward: 1 };
  // 頭は、背骨の付け根から遠い（深い）枝分かれにつく
  groups.sort((a, b) => b.at.depth - a.at.depth);
  const front = groups[0], back = groups[groups.length - 1];
  let head = null, headPos = null;
  if (front.others.length) {
    const ch = mainChain(front.others[0]);
    head = ch.length >= 2 ? ch[ch.length - 2] : ch[0];
    headPos = by.get(ch[ch.length - 1]).worldPos;
  }
  const backPos = by.get(back.at.name).worldPos;
  const forward = headPos ? (headPos.z >= backPos.z ? 1 : -1) : 1;
  // 前向き +z のとき、動物の左は +x
  // 左右は鎖の先まで含めた平均の x で決める（付け根が体の中心にある骨組みもあるため）
  const legs = { fl: [], fr: [], bl: [], br: [] };
  for (const [g, fb] of [[front, 'f'], [back, 'b']]) {
    const [a, b] = [...g.legs].sort((p, q) => meanX(q) * forward - meanX(p) * forward);
    legs[fb + 'l'] = mainChain(a).slice(0, 5);
    legs[fb + 'r'] = mainChain(b).slice(0, 5);
  }
  // しっぽ: うしろの脚と同じ所から分かれる、脚でない枝の先
  const tailRoot = back.others.find((n) => by.get(mainChain(n).at(-1)).worldPos.z * forward < backPos.z * forward - 0.05);
  const tail = tailRoot ? mainChain(tailRoot).at(-1) : null;
  return { legs, head, tail, forward };
}

function bonesFrom(skeleton) {
  const root = skeleton.bones[0].parent;
  root?.updateMatrixWorld(true);
  const inv = new THREE.Matrix4();
  return skeleton.bones.map((b, i) => {
    inv.copy(skeleton.boneInverses[i]).invert();
    const p = new THREE.Vector3().setFromMatrixPosition(inv);
    let depth = 0;
    for (let x = b; x.parent; x = x.parent) depth++;
    return { name: b.name, parent: b.parent?.isBone ? b.parent.name : null, worldPos: { x: p.x, y: p.y, z: p.z }, depth };
  });
}

function fallbackAnimal(name) {
  const info = MODEL_INFO[name];
  const g = new THREE.Group();
  const h = info.height;
  const mat = new THREE.MeshLambertMaterial({ color: info.body });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(h * 0.35, h * 0.9, 4, 8), mat);
  body.rotation.x = Math.PI / 2;
  body.position.y = h * 0.6;
  const head = new THREE.Mesh(new THREE.SphereGeometry(h * 0.3, 10, 8), mat);
  head.position.set(0, h * 0.75, h * 0.85);
  g.add(body, head);
  const legs = {};
  for (const [k, x, z] of [['fl', 1, 1], ['fr', -1, 1], ['bl', 1, -1], ['br', -1, -1]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.08, h * 0.08, h * 0.45), mat);
    const pivot = new THREE.Group();
    pivot.position.set(x * h * 0.22, h * 0.45, z * h * 0.45);
    leg.position.y = -h * 0.22;
    pivot.add(leg);
    g.add(pivot);
    legs[k] = [pivot];
  }
  return { root: g, legs, head, headLocal: head, forward: 1, name, height: h, rest: new Map(), axes: new Map(), fallback: true };
}

// 上半分を白、下半分を黒に塗る（もとの模様は明るさとして少し残す）
export function paintTwoTone(model, split = 0.74) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    o.material = o.material.clone();
    o.material.onBeforeCompile = (sh) => {
      sh.uniforms.uMinY = { value: bb.min.y };
      sh.uniforms.uMaxY = { value: bb.max.y };
      sh.uniforms.uSplit = { value: split };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTone;\nuniform float uMinY, uMaxY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = (position.y - uMinY) / max(1e-4, uMaxY - uMinY);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTone;\nuniform float uSplit;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          float up = smoothstep(uSplit - 0.015, uSplit + 0.015, vTone);
          diffuseColor.rgb = mix(vec3(0.05), vec3(0.93), up) * (0.75 + 0.5 * lum);`);
    };
    o.material.needsUpdate = true;
  });
}

export async function loadAnimal(name, loader = new GLTFLoader()) {
  const info = MODEL_INFO[name];
  try {
    let gltf;
    if (info.url.endsWith('.json')) {
      const res = await fetch(info.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { glb } = await res.json();
      const bin = Uint8Array.from(atob(glb), (c) => c.charCodeAt(0));
      gltf = await loader.parseAsync(bin.buffer, '');
    } else {
      gltf = await loader.loadAsync(info.url);
    }
    const model = gltf.scene;
    let skinned = null;
    model.traverse((o) => {
      if (o.isSkinnedMesh) skinned = o;
      if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; }
    });
    if (!skinned) throw new Error('no skin');
    if (info.paint === 'twotone') paintTwoTone(model);
    const info2 = bonesFrom(skinned.skeleton);
    const box = new THREE.Box3().setFromObject(model);
    const r = classifyBones(info2, { min: box.min.toArray(), max: box.max.toArray() });
    const byName = new Map(skinned.skeleton.bones.map((b) => [b.name, b]));
    const legs = Object.fromEntries(Object.entries(r.legs).map(([k, v]) => [k, v.map((n) => byName.get(n))]));
    const s = info.height / SOURCE_HEIGHT;
    model.scale.setScalar(s);
    if (r.forward < 0) model.rotation.y = Math.PI;
    const root = new THREE.Group();
    root.add(model);
    const view = { root, legs, head: byName.get(r.head) ?? null, tail: byName.get(r.tail) ?? null, forward: 1, name, height: info.height, rest: new Map(), axes: new Map() };
    // しっぽのない動物は、おしりの位置にテールランプ
    view.rearLocal = new THREE.Vector3(0, info.height * 0.55, (r.forward > 0 ? box.min.z : -box.max.z) * s + 0.05);
    prepareRig(view, model);
    // 目の位置（元モデル単位）を、実際の頭の骨の位置からのずれとして覚えておく
    // （骨組みによっては骨の座標の取り方が違うので、読み込んだ後の本当の位置を使う）
    if (view.head && info.eyeAt) {
      root.updateMatrixWorld(true);
      const headLocal = root.worldToLocal(view.head.getWorldPosition(new THREE.Vector3()));
      const f = r.forward;
      view.eyeOffset = new THREE.Vector3(0, info.eyeAt.y * s, info.eyeAt.z * f * s).sub(new THREE.Vector3(0, headLocal.y, headLocal.z));
      view.eyeSpread = info.eyeAt.x * s;
    }
    return view;
  } catch (e) {
    console.warn(`model ${name} failed, using fallback`, e);
    return fallbackAnimal(name);
  }
}

// 各脚の骨について、休み姿勢と「動物の横軸」を骨の親の座標で求めておく
function prepareRig(view, model) {
  model.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  const modelQ = new THREE.Quaternion();
  model.getWorldQuaternion(modelQ);
  const lateral = new THREE.Vector3(1, 0, 0).applyQuaternion(modelQ);
  for (const chain of Object.values(view.legs)) {
    for (const b of chain) {
      view.rest.set(b, b.quaternion.clone());
      b.parent.getWorldQuaternion(q);
      view.axes.set(b, lateral.clone().applyQuaternion(q.clone().invert()).normalize());
    }
  }
  // 首と頭（キリンが首を振る）
  for (const b of [view.head, view.head?.parent?.isBone ? view.head.parent : null]) {
    if (!b) continue;
    view.rest.set(b, b.quaternion.clone());
    b.parent.getWorldQuaternion(q);
    view.axes.set(b, lateral.clone().applyQuaternion(q.clone().invert()).normalize());
  }
}

const tmpQ = new THREE.Quaternion();
function swing(view, bone, angle) {
  const rest = view.rest.get(bone);
  if (!rest) { bone.rotation.x = angle; return; } // 仮モデル
  tmpQ.setFromAxisAngle(view.axes.get(bone), angle);
  bone.quaternion.copy(rest).premultiply(tmpQ);
}

/** 走りのアニメ（gait.js の研究にもとづく足運び）。state: {speed, mode, slip, steer}, t: 秒 */
export function animateGait(view, state, t) {
  const g = GAITS[view.name] ?? GAITS.kobitokaba;
  const v = state.speed ?? 0;
  const top = PARAMS[view.name]?.topSpeed ?? 22;
  const run = Math.min(1, v / top);
  const h = view.height;
  const dt = Math.min(0.1, Math.max(0, t - (view.lastT ?? t)));
  view.lastT = t;
  view.phase = ((view.phase ?? 0) + strideFreq(view.name, v) * dt) % 1;
  const ph = view.phase;
  const air = airborne(view.name, v);
  const duty = v < 1 ? 1 : Math.max(0.25, g.duty + (1 - run) * 0.15 - air * 0.5);
  const amp = g.swing * Math.min(1, 0.25 + run * 0.85);
  const drift = state.mode === 'drift';
  const mizo = state.mode === 'mizo';
  const biped = g.kind === 'biped';
  for (const [k, chain] of Object.entries(view.legs)) {
    if (!chain.length) continue;
    const pose = legPose(ph + g.phases[k], duty);
    let upper = pose.angle * amp;
    let lower = pose.knee * g.knee * Math.min(1, 0.3 + run);
    if (v < 1) { upper = 0; lower = 0; }
    if (biped && k[0] === 'f') {
      // 人型の腕: 肩はそのまま、腕を振り、ひじを曲げる
      if (chain[1]) swing(view, chain[1], -upper * 0.8);
      if (chain[2]) swing(view, chain[2], -0.9);
      continue;
    }
    if (drift && k[0] === 'f') { upper = -0.5; lower = 0.1; } // 前脚を突っ張って横滑り
    if (mizo) {
      const inside = (state.steer ?? 0) > 0 ? 'l' : 'r';
      if (k[1] === inside && k[0] === 'f') { upper = -0.2; lower = 0.6; } // 内側の前脚を溝に落とす
    }
    swing(view, chain[0], upper);
    if (chain[1]) swing(view, chain[1], -lower * 0.6);
    if (chain[2]) swing(view, chain[2], lower);
  }
  // 体: 接地のたびに沈み、蹴って浮く。ギャロップは前後に揺れる
  const body = view.root.children[0];
  if (body) {
    const bounce = Math.abs(Math.sin(Math.PI * g.bounces * ph));
    body.position.y = (g.bob * run * bounce + air * 0.6 * Math.max(0, Math.sin(Math.PI * g.bounces * ph))) * h;
    const pitch = Math.sin(2 * Math.PI * ph) * g.pitch * run;
    body.rotation.x = pitch;
    body.rotation.z = drift ? -(state.slip ?? 0) * 0.35 : 0;
    // キリン: 首を体の揺れと逆に振る
    if (g.neck && view.head) {
      const neckSwing = -Math.sin(2 * Math.PI * ph + 0.6) * g.neck * run;
      if (view.head.parent?.isBone && view.rest.has(view.head.parent)) swing(view, view.head.parent, neckSwing * 0.6);
      swing(view, view.head, neckSwing * 0.4);
    }
  }
}
