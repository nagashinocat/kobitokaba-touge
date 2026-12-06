// コーナーの外で応援する動物の観客（絵の看板＝いつもこちらを向く板）。
// 日本の山にいる動物たちが、人のように服を着て立ち、旗を振ったりスマホで撮ったりする（峠のギャラリー）。
import * as THREE from 'three';
import { hairpinRanges } from './road.js';

const KINDS = {
  tanuki: { body: '#7a5a3c', belly: '#d9c3a0', face: '#e8d6b8', ear: 'round', mask: '#3b2a1e' },
  kitsune: { body: '#d9772b', belly: '#fff3e0', face: '#fff3e0', ear: 'pointy' },
  saru: { body: '#8a6a52', belly: '#c9a588', face: '#f2a6a0', ear: 'side' },
  shika: { body: '#a8693a', belly: '#f0dcc0', face: '#c98a55', ear: 'long', antler: true, spots: true },
  usagi: { body: '#f2f2f2', belly: '#ffffff', face: '#ffffff', ear: 'bunny' },
  kuma: { body: '#3a302c', belly: '#5a4a42', face: '#6a5548', ear: 'round', moon: true },
  inoshishi: { body: '#6b5444', belly: '#8a6e5a', face: '#8a6e5a', ear: 'small', snout: true },
  neko: { body: '#9a9aa6', belly: '#e8e8ee', face: '#e8e8ee', ear: 'pointy' },
};
const FLAGS = ['#ff2bd6', '#00e0ff', '#ffd36b', '#ff5a3c', '#7dff8a'];

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const CLOTHES = [
  { top: '#2b4c9a', pants: '#2a2a33', hood: true },   // 紺のパーカー
  { top: '#c0392b', pants: '#3a3a44', jacket: true }, // 赤いジャンパー
  { top: '#f0f0f0', pants: '#4a5a7a' },                // 白いTシャツにジーンズ
  { top: '#1e1e24', pants: '#1e1e24', jacket: true },  // 黒のジャケット
  { top: '#e8a33c', pants: '#3b3b3b', hood: true },    // 山吹のパーカー
  { top: '#3d8a5a', pants: '#5a4a3a' },                // 緑のシャツ
];

/** 1枚の観客の絵（128×200）。人のように立って服を着た動物。
 *  pose: 0 旗を振る / 1 スマホで撮る / 2 両手を上げて応援 / 3 腕組み / 4 タオルを広げる */
export function drawSpectator(kind, flag, pose, outfit = 0) {
  const k = KINDS[kind];
  const cl = CLOTHES[outfit % CLOTHES.length];
  const c = document.createElement('canvas');
  c.width = 128; c.height = 200;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const INK = '#1a1420';
  const outline = (fill, w = 4) => { g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); };
  const ell = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
  const limb = (x0, y0, x1, y1, w, color) => {
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
    g.lineWidth = w + 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = color; g.stroke();
  };
  const hand = (x, y) => { ell(x, y, 5.5, 5.5); outline(k.face, 3); };
  // 脚（ズボンとスニーカー）
  for (const sd of [-1, 1]) {
    limb(64 + sd * 9, 140, 64 + sd * 11, 182, 13, cl.pants);
    ell(64 + sd * 13, 186, 10, 5); outline('#f4f4f4', 3);
  }
  // 腕の位置（ポーズごと）: [肩→ひじ→手]
  const L = [], R = [];
  const shoulder = 104;
  if (pose === 0) { L.push([44, shoulder], [36, 124], [44, 140]); R.push([84, shoulder], [96, 84], [100, 62]); }
  else if (pose === 1) { L.push([44, shoulder], [40, 118], [54, 100]); R.push([84, shoulder], [88, 118], [74, 100]); }
  else if (pose === 2 || pose === 4) { L.push([44, shoulder], [30, 84], [28, 58]); R.push([84, shoulder], [98, 84], [100, 58]); }
  else { L.push([44, shoulder], [40, 126], [76, 122]); R.push([84, shoulder], [88, 126], [52, 120]); }
  // 体（服）
  g.beginPath();
  g.moveTo(40, 100); g.quadraticCurveTo(64, 92, 88, 100); g.lineTo(92, 146); g.quadraticCurveTo(64, 152, 36, 146); g.closePath();
  outline(cl.top);
  if (cl.jacket) { g.beginPath(); g.moveTo(64, 98); g.lineTo(64, 148); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  if (cl.hood) { g.beginPath(); g.moveTo(52, 100); g.quadraticCurveTo(64, 112, 76, 100); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(60, 104); g.lineTo(58, 118); g.moveTo(68, 104); g.lineTo(70, 118); g.lineWidth = 2; g.stroke(); }
  // 腕（袖）
  const drawArm = (pts) => { limb(pts[0][0], pts[0][1], pts[1][0], pts[1][1], 11, cl.top); limb(pts[1][0], pts[1][1], pts[2][0], pts[2][1], 10, cl.top); };
  if (pose === 3) { drawArm(R); drawArm(L); } else { drawArm(L); drawArm(R); }
  // 持ち物
  if (pose === 0) {
    g.beginPath(); g.moveTo(100, 66); g.lineTo(100, 6); g.lineWidth = 4; g.strokeStyle = '#ddd'; g.stroke();
    g.beginPath(); g.moveTo(100, 8); g.quadraticCurveTo(116, 4, 126, 16); g.lineTo(122, 40); g.quadraticCurveTo(112, 30, 100, 36); g.closePath();
    outline(flag);
  }
  for (const pts of pose === 3 ? [] : [L, R]) hand(pts[2][0], pts[2][1]);
  if (pose === 1) {
    // スマホ（画面が光る）
    g.save(); g.translate(64, 96); g.rotate(-0.05);
    g.beginPath(); g.roundRect(-11, -16, 22, 30, 4); outline('#222', 3);
    g.fillStyle = '#9fe8ff'; g.fillRect(-8, -13, 16, 22); g.restore();
  }
  // 頭（動物）
  const ear = (side) => {
    const x = 64 + side * 20;
    if (k.ear === 'round') { ell(x, 34, 9, 9); outline(k.body); }
    else if (k.ear === 'pointy') { g.beginPath(); g.moveTo(x - 9, 44); g.lineTo(x + side * 4, 16); g.lineTo(x + 9, 42); g.closePath(); outline(k.body); }
    else if (k.ear === 'bunny') { ell(x - side * 6, 18, 7, 20, side * 0.15); outline(k.body); ell(x - side * 6, 20, 3.5, 13, side * 0.15); g.fillStyle = '#f7b6c2'; g.fill(); }
    else if (k.ear === 'long') { ell(x + side * 6, 40, 11, 5, side * -0.4); outline(k.body); }
    else if (k.ear === 'side') { ell(64 + side * 27, 56, 7, 9); outline(k.face); }
    else { ell(x, 38, 6, 6); outline(k.body); }
  };
  if (k.antler) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(64 + sd * 11, 38); g.lineTo(64 + sd * 18, 12); g.moveTo(64 + sd * 15, 22); g.lineTo(64 + sd * 26, 16); g.lineWidth = 5; g.strokeStyle = '#e8d7b0'; g.stroke(); }
  ear(-1); ear(1);
  ell(64, 62, 27, 25); outline(k.body);
  ell(64, 68, 20, 16); g.fillStyle = k.face; g.fill();
  if (k.mask) { ell(51, 60, 8, 6, 0.3); g.fillStyle = k.mask; g.fill(); ell(77, 60, 8, 6, -0.3); g.fill(); }
  // 顔: スマホで撮る人は片目をつぶる
  g.fillStyle = INK;
  if (pose === 1) { ell(54, 60, 3.5, 4.5); g.fill(); g.beginPath(); g.moveTo(70, 60); g.lineTo(78, 60); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  else { for (const sd of [-1, 1]) { ell(64 + sd * 9, 60, 3.5, 4.5); g.fill(); } g.fillStyle = '#fff'; for (const sd of [-1, 1]) { ell(64 + sd * 9 + 1.3, 58.5, 1.3, 1.3); g.fill(); } }
  if (k.snout) { ell(64, 73, 8, 5.5); outline('#d8a090', 3); g.fillStyle = INK; ell(61, 73, 1.4, 1.8); g.fill(); ell(67, 73, 1.4, 1.8); g.fill(); }
  else { g.fillStyle = INK; ell(64, 70, 3, 2.2); g.fill(); }
  if (pose === 3) { g.beginPath(); g.moveTo(58, 78); g.lineTo(70, 78); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); } // 腕組み: 真剣な顔
  else { g.beginPath(); g.arc(64, 75, 6, 0.1, Math.PI - 0.1); g.fillStyle = '#c0384a'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
  g.fillStyle = 'rgba(255,120,140,.4)'; for (const sd of [-1, 1]) { ell(64 + sd * 17, 71, 4.5, 2.8); g.fill(); }
  // キャップ（ときどき）
  if (outfit % 3 === 1 && pose !== 4) {
    g.beginPath(); g.arc(64, 46, 22, Math.PI, 0); g.closePath(); outline(flag, 3);
    g.beginPath(); g.ellipse(76, 46, 14, 4, 0, 0, Math.PI * 2); outline(flag, 3);
  }
  // タオル（頭の上で両手で広げる）
  if (pose === 4) {
    g.beginPath(); g.moveTo(22, 52); g.quadraticCurveTo(64, 36, 106, 52); g.lineTo(104, 66); g.quadraticCurveTo(64, 52, 24, 66); g.closePath();
    outline(flag);
    g.fillStyle = '#fff'; g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.fillText('がんばれ', 64, 59);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** コーナーの外に観客を並べる。返り値の group.userData.tick(t) で跳ねる */
export function buildSpectators(course, { heightAt, density = 1 } = {}) {
  const group = new THREE.Group();
  const kinds = Object.keys(KINDS);
  const mats = [];
  for (let i = 0; i < kinds.length * 3; i++) {
    const m = new THREE.SpriteMaterial({ map: drawSpectator(kinds[i % kinds.length], FLAGS[i % FLAGS.length], i % 5, i), transparent: true, alphaTest: 0.5, color: 0xd8dcef });
    mats.push(m);
  }
  const rnd = seeded(41);
  const half = course.width / 2;
  const jumpers = [];
  for (const r of hairpinRanges(course, 1 / 25, 2)) {
    const outside = -Math.sign(r.k) || 1;
    for (let s = r.s0; s <= r.s1; s += 3.2 / density) {
      for (let row = 0; row < 2; row++) {
        if (rnd() < 0.35) continue;
        const lat = outside * (half + 1.7 + row * 2.2 + rnd() * 1.0);
        const p = course.toWorld(s + rnd() * 2, lat);
        // 別の区間の道の上には立たせない
        const proj = course.project(p.x, p.z, s, course.length);
        if (Math.abs(proj.lat) < half + 1.5 && Math.abs(proj.s - s) > 10) continue;
        const sp = new THREE.Sprite(mats[Math.floor(rnd() * mats.length)]);
        const size = 1.7 + rnd() * 0.35; // 人の背たけくらい
        sp.scale.set(size * 0.64, size, 1);
        const y = (heightAt ? heightAt(p.x, p.z) : p.y) + size / 2 + 0.05;
        sp.position.set(p.x, y, p.z);
        group.add(sp);
        jumpers.push({ sp, y, phase: rnd() * 6.28, speed: 5 + rnd() * 4, hop: rnd() < 0.4 ? 0.12 + rnd() * 0.15 : 0.02 });
      }
    }
  }
  group.userData.tick = (t) => {
    for (const j of jumpers) j.sp.position.y = j.y + Math.abs(Math.sin(t * j.speed + j.phase)) * j.hop;
  };
  return group;
}
