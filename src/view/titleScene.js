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
  // ヘアピンの入口に並べる（うしろは直線なので、V字の隊列がまっすぐ見える）
  const side = Math.sign(pin.k) || 1;
  const apexS = pin.s0 + 8;
  const apex = course.toWorld(apexS, 0);
  const views = new Map();
  // タイトル用の照明（6匹をくっきり見せる）
  const key = new THREE.DirectionalLight(0xd8e4ff, 1.6);
  const rim = new THREE.DirectionalLight(0xff8fd8, 0.9);
  world?.add(key, key.target, rim, rim.target);

  // 主役のコビトカバをまん中の先頭に、ヌシたちを両側へV字に並べる [前後(m), 横(m)]
  const LAYOUT = {
    kobitokaba: [0, 0],
    kaba: [-4.4, 2.5], rhino: [-4.8, -2.6],
    gorilla: [-8.8, 0.9], panda: [-8.4, -2.2],
    giraffe: [-13.5, 0.6],
  };
  const slots = ORDER.map((name) => ({ name, s: apexS + LAYOUT[name][0], lat: side * LAYOUT[name][1] }));

  function place(view, slot, t) {
    const st = { s: slot.s, lat: slot.lat, yaw: side * 0.2, slip: side * 0.35, mode: 'drift', speed: 24, steer: side };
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
      // カメラ: コビトカバの斜め前、低い位置からアップで。ほんの少しだけ左右にゆれる
      const sway = Math.sin(t * 0.25) * 0.6;
      const cam = course.toWorld(apexS + 7.5, -side * (2.2 + sway));
      const hip = course.toWorld(apexS - 4, 0);
      camera.position.set(cam.x, cam.y + 2.1, cam.z);
      camera.lookAt(hip.x, hip.y + 1.4, hip.z);
      key.position.copy(camera.position).add(new THREE.Vector3(0, 6, 0));
      key.target.position.set(hip.x, hip.y, hip.z);
      rim.position.set(hip.x * 2 - camera.position.x, hip.y + 8, hip.z * 2 - camera.position.z);
      rim.target.position.set(hip.x, hip.y, hip.z);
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
