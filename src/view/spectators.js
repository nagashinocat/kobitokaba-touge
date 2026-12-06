// コーナーの外で応援する動物の観客（絵の看板＝いつもこちらを向く板）。
// 日本の山にいる動物たちを、まるっこい絵でキャンバスに描く。旗やタオルを振ってぴょんぴょん跳ねる。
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

/** 1枚の観客の絵（128×160）。kind: 動物、flag: 旗の色、pose: 0 旗 / 1 両手を上げる / 2 タオル */
export function drawSpectator(kind, flag, pose) {
  const k = KINDS[kind];
  const c = document.createElement('canvas');
  c.width = 128; c.height = 160;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const outline = (fill) => { g.fillStyle = fill; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1a1420'; g.stroke(); };
  const ell = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
  // 腕（体の後ろ）
  const arm = (side, up) => {
    g.beginPath(); g.moveTo(64 + side * 22, 104); g.lineTo(64 + side * (up ? 34 : 38), up ? 62 : 112);
    g.lineWidth = 14; g.strokeStyle = '#1a1420'; g.stroke(); g.lineWidth = 9; g.strokeStyle = k.body; g.stroke();
  };
  if (pose === 0) {
    arm(-1, false); arm(1, true);
    // 旗
    g.beginPath(); g.moveTo(98, 66); g.lineTo(98, 6); g.lineWidth = 4; g.strokeStyle = '#ddd'; g.stroke();
    g.beginPath(); g.moveTo(98, 8); g.quadraticCurveTo(116, 4, 126, 16); g.lineTo(122, 40); g.quadraticCurveTo(112, 30, 98, 36); g.closePath();
    outline(flag);
  } else if (pose === 1) {
    arm(-1, true); arm(1, true);
  } else {
    arm(-1, true); arm(1, true);
  }
  // 体
  ell(64, 120, 30, 34); outline(k.body);
  ell(64, 126, 18, 22); g.fillStyle = k.belly; g.fill();
  if (k.spots) { g.fillStyle = '#f6e6cc'; for (const [x, y] of [[48, 106], [80, 110], [74, 132], [52, 136]]) { ell(x, y, 3, 3); g.fill(); } }
  // 耳・角
  const ear = (side) => {
    const x = 64 + side * 22;
    if (k.ear === 'round') { ell(x, 34, 10, 10); outline(k.body); }
    else if (k.ear === 'pointy') { g.beginPath(); g.moveTo(x - 10, 46); g.lineTo(x + side * 4, 16); g.lineTo(x + 10, 44); g.closePath(); outline(k.body); }
    else if (k.ear === 'bunny') { ell(x - side * 6, 18, 8, 22, side * 0.15); outline(k.body); ell(x - side * 6, 20, 4, 15, side * 0.15); g.fillStyle = '#f7b6c2'; g.fill(); }
    else if (k.ear === 'long') { ell(x + side * 6, 40, 12, 6, side * -0.4); outline(k.body); }
    else if (k.ear === 'side') { ell(64 + side * 30, 56, 8, 10); outline(k.face); }
    else { ell(x, 38, 7, 7); outline(k.body); }
  };
  if (k.antler) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(64 + sd * 12, 36); g.lineTo(64 + sd * 20, 10); g.moveTo(64 + sd * 17, 20); g.lineTo(64 + sd * 28, 14); g.lineWidth = 5; g.strokeStyle = '#e8d7b0'; g.stroke(); }
  ear(-1); ear(1);
  // 頭
  ell(64, 60, 30, 27); outline(k.body);
  ell(64, 66, 22, 18); g.fillStyle = k.face; g.fill();
  if (k.mask) { ell(50, 58, 9, 7, 0.3); g.fillStyle = k.mask; g.fill(); ell(78, 58, 9, 7, -0.3); g.fill(); }
  if (k.moon) { g.beginPath(); g.arc(64, 106, 12, 0.2, Math.PI - 0.2); g.lineWidth = 5; g.strokeStyle = '#f2efe6'; g.stroke(); }
  // 目（応援でキラキラ）と口
  g.fillStyle = '#1a1420';
  for (const sd of [-1, 1]) { ell(64 + sd * 10, 58, 4, 5); g.fill(); }
  g.fillStyle = '#fff'; for (const sd of [-1, 1]) { ell(64 + sd * 10 + 1.5, 56, 1.5, 1.5); g.fill(); }
  if (k.snout) { ell(64, 72, 9, 6); outline('#d8a090'); g.fillStyle = '#1a1420'; ell(61, 72, 1.5, 2); g.fill(); ell(67, 72, 1.5, 2); g.fill(); }
  else { g.fillStyle = '#1a1420'; ell(64, 68, 3, 2.4); g.fill(); }
  g.beginPath(); g.arc(64, 74, 7, 0.1, Math.PI - 0.1); g.fillStyle = '#c0384a'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#1a1420'; g.stroke();
  // ほっぺ
  g.fillStyle = 'rgba(255,120,140,.45)'; for (const sd of [-1, 1]) { ell(64 + sd * 19, 70, 5, 3); g.fill(); }
  // タオル（頭の上で両手で広げる）
  if (pose === 2) {
    g.beginPath(); g.moveTo(22, 22); g.quadraticCurveTo(64, 6, 106, 22); g.lineTo(104, 36); g.quadraticCurveTo(64, 22, 24, 36); g.closePath();
    outline(flag);
    g.fillStyle = '#fff'; g.font = '900 11px sans-serif'; g.textAlign = 'center'; g.fillText('がんばれ', 64, 29);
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
    const m = new THREE.SpriteMaterial({ map: drawSpectator(kinds[i % kinds.length], FLAGS[i % FLAGS.length], i % 3), transparent: true, alphaTest: 0.5, color: 0xd8dcef });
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
        const size = 1.6 + rnd() * 0.6;
        sp.scale.set(size * 0.8, size, 1);
        const y = (heightAt ? heightAt(p.x, p.z) : p.y) + size / 2 + 0.05;
        sp.position.set(p.x, y, p.z);
        group.add(sp);
        jumpers.push({ sp, y, phase: rnd() * 6.28, speed: 5 + rnd() * 4, hop: rnd() < 0.6 ? 0.18 + rnd() * 0.2 : 0.04 });
      }
    }
  }
  group.userData.tick = (t) => {
    for (const j of jumpers) j.sp.position.y = j.y + Math.abs(Math.sin(t * j.speed + j.phase)) * j.hop;
  };
  return group;
}
