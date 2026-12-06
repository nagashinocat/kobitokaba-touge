// タイトル画面: 6匹が横に並んでヘアピンに飛び込む一瞬を、止めた絵（ストップモーション）で見せる。
// カメラはカーブの先の地面すれすれから、突っ込んでくる隊列を見上げる。
import * as THREE from 'three';
import { hairpinRanges } from './road.js';
import { animateGait } from '../anim/rig.js';
import { updateEyes } from '../anim/eyes.js';

// 止めたときの足の形（1歩の中のどの瞬間か）。脚が前後に大きく開いた瞬間を選ぶ
const FREEZE = { kobitokaba: 0.62, kaba: 0.12, rhino: 0.7, gorilla: 0.3, panda: 0.8, giraffe: 0.55 };
// [前後(m), 横(m, カーブの内側が +)]。前列: カバ・コビトカバ・サイ、後列: ゴリラ・キリン・パンダ
const LAYOUT = {
  kobitokaba: [3.6, 0.85],
  kaba: [-0.6, 2.9], rhino: [-1.0, -2.6],
  gorilla: [-5.2, 0.9], giraffe: [-9.2, 2.0], panda: [-4.6, -1.6],
};

export function createTitleScene(course, camera, world) {
  // タイトルでは林と道ばたの物を隠して、6匹とヘアピンがよく見えるようにする
  const hidden = [];
  world?.traverse((o) => { if (o.userData.forest) hidden.push(o); });
  for (const f of hidden) f.visible = false;
  const pins = hairpinRanges(course, 1 / 15);
  const pin = pins[Math.min(2, pins.length - 1)];
  const side = Math.sign(pin.k) || 1;
  const entryS = pin.s0 + 6; // ヘアピンに入ったところ
  const views = new Map();
  const prevFov = camera.fov;

  // タイトル用の照明（正面からの強い光と、うしろからのピンクの縁どり）
  const key = new THREE.DirectionalLight(0xe6eeff, 2.0);
  const rim = new THREE.DirectionalLight(0xff6fd0, 1.4);
  world?.add(key, key.target, rim, rim.target);

  function place(view, name, t) {
    const [ds, dl] = LAYOUT[name];
    // カーブの内側へ向きながら、外へ流れる体（ドリフトの入り）
    const st = { s: entryS + ds, lat: side * dl, yaw: side * 0.3, slip: side * 0.32, mode: 'drift', speed: 30, steer: side };
    const p = course.toWorld(st.s, st.lat), tg = course.tangentAt(st.s);
    const a = st.yaw + st.slip, c = Math.cos(a), s = Math.sin(a);
    view.root.position.set(p.x, p.y, p.z);
    view.root.rotation.set(0, Math.atan2(tg.x * c + tg.z * s, -tg.x * s + tg.z * c), -side * 0.16); // 内側へ体を傾ける
    // 足の形を止める（時間を進めない）
    view.phase = FREEZE[name] ?? 0.5;
    view.lastT = t;
    animateGait(view, st, t);
    updateEyes(view);
  }

  const hip = new THREE.Vector3(), aim = new THREE.Vector3();
  return {
    /** 読み込めた動物から並べる */
    add(name, view) { views.set(name, view); },
    has: (name) => views.has(name),
    update(t) {
      for (const [name, v] of views) if (LAYOUT[name]) place(v, name, t);
      // カメラ: 隊列の行く先、カーブの内側の地面すれすれ。ゆっくり近づいては戻る
      const push = 0.5 + 0.5 * Math.sin(t * 0.35);
      const cam = course.toWorld(entryS + 8.5 - push * 1.2, side * 1.2);
      const h = course.toWorld(entryS + LAYOUT.kobitokaba[0], side * LAYOUT.kobitokaba[1]);
      hip.set(h.x, h.y, h.z);
      const mid = course.toWorld(entryS - 3, 0);
      aim.set(mid.x, mid.y + 1.2, mid.z);
      if (camera.fov !== 80) { camera.fov = 80; camera.updateProjectionMatrix(); }
      camera.position.set(cam.x, cam.y + 1.1, cam.z);
      camera.lookAt(aim);
      key.position.set(cam.x, cam.y + 5, cam.z);
      key.target.position.copy(hip);
      rim.position.set(mid.x * 2 - cam.x, mid.y + 7, mid.z * 2 - cam.z);
      rim.target.position.copy(hip);
    },
    /** タイトルを出るとき: 動物をシーンから外し（モデルはあとで使い回す）、カメラと道を元に戻す */
    leave() {
      for (const f of hidden) f.visible = true;
      key.removeFromParent(); rim.removeFromParent(); key.target.removeFromParent(); rim.target.removeFromParent();
      for (const [n, v] of views) { v.root.rotation.set(0, 0, 0); if (n !== 'kobitokaba') v.root.removeFromParent(); }
      camera.fov = prevFov; camera.updateProjectionMatrix();
    },
  };
}
