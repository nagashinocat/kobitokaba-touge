// タイトル画面: 6匹がヘアピンでいっせいにドリフトしている一瞬を、ゆっくり回るカメラで見せる
import * as THREE from 'three';
import { hairpinRanges } from './road.js';
import { animateGait } from '../anim/rig.js';
import { updateEyes } from '../anim/eyes.js';

const ORDER = ['kaba', 'giraffe', 'rhino', 'gorilla', 'panda', 'kobitokaba']; // 奥から手前へ

export function createTitleScene(course, camera, world) {
  // タイトルでは林を隠して、6匹とヘアピンがよく見えるようにする
  const forest = [];
  world?.traverse((o) => { if (o.userData.forest) forest.push(o); });
  for (const f of forest) f.visible = false;
  const pins = hairpinRanges(course, 1 / 15);
  const pin = pins[Math.min(2, pins.length - 1)];
  // ヘアピンの頂点（いちばんきつい所）
  let apexS = pin.s0, best = 0;
  for (let s = pin.s0; s <= pin.s1; s += 1) { const k = Math.abs(course.curvatureAt(s)); if (k > best) { best = k; apexS = s; } }
  const side = Math.sign(course.curvatureAt(apexS)) || 1;
  const apex = course.toWorld(apexS, 0);
  const outward = course.toWorld(apexS - 3, -side * 15); // カーブの外側の低い所から（ミラーの柱をよける）
  const views = new Map();
  // タイトル用の照明（6匹をくっきり見せる）
  const key = new THREE.DirectionalLight(0xd8e4ff, 1.6);
  const rim = new THREE.DirectionalLight(0xff8fd8, 0.9);
  world?.add(key, key.target, rim, rim.target);
  const focus = course.toWorld(apexS, 0); // 6匹のまん中あたり

  // 主役のコビトカバをまん中の手前（カーブの外側）に、ヌシたちをそのまわりに
  const LAYOUT = {
    giraffe: [4.6, 2.0], kaba: [2.4, 0.2], rhino: [-1.6, 1.9],
    kobitokaba: [-0.6, -2.5], gorilla: [-3.4, -0.2], panda: [-5.2, 1.6],
  };
  const slots = ORDER.map((name) => ({ name, s: apexS + LAYOUT[name][0], lat: side * LAYOUT[name][1] }));

  function place(view, slot, t) {
    const st = { s: slot.s, lat: slot.lat, yaw: side * 0.45, slip: side * 0.6, mode: 'drift', speed: 24, steer: side };
    const p = course.toWorld(st.s, st.lat), tg = course.tangentAt(st.s);
    const a = st.yaw + st.slip, c = Math.cos(a), s = Math.sin(a);
    view.root.position.set(p.x, p.y, p.z);
    view.root.rotation.y = Math.atan2(tg.x * c + tg.z * s, -tg.x * s + tg.z * c);
    animateGait(view, st, t);
    updateEyes(view);
  }

  return {
    /** 読み込めた動物から並べる */
    add(name, view) { views.set(name, view); },
    has: (name) => views.has(name),
    update(t) {
      for (const slot of slots) { const v = views.get(slot.name); if (v) place(v, slot, t); }
      // カメラ: カーブの外側の少し高い所から、頂点のまわりをゆっくり回る
      const ang = Math.sin(t * 0.15) * 0.25;
      const dx = outward.x - apex.x, dz = outward.z - apex.z;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      camera.position.set(apex.x + dx * ca - dz * sa, apex.y + 6, apex.z + dx * sa + dz * ca);
      camera.lookAt(focus.x, focus.y + 0.6, focus.z);
      key.position.copy(camera.position).add(new THREE.Vector3(0, 6, 0));
      key.target.position.set(focus.x, focus.y, focus.z);
      rim.position.set(focus.x * 2 - camera.position.x, focus.y + 8, focus.z * 2 - camera.position.z);
      rim.target.position.set(focus.x, focus.y, focus.z);
    },
    /** タイトルを出るとき: 動物をシーンから外す（モデルはあとで使い回す） */
    leave() {
      for (const f of forest) f.visible = true;
      key.removeFromParent(); rim.removeFromParent(); key.target.removeFromParent(); rim.target.removeFromParent();
      for (const [n, v] of views) if (n !== 'kobitokaba') v.root.removeFromParent();
    },
    apex: new THREE.Vector3(apex.x, apex.y, apex.z),
  };
}
