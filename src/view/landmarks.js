import * as THREE from 'three';
import { hairpinRanges } from './road.js';

const IROHA = 'いろはにほへとちりぬるをわかよたれそつねならむ';

// いちばん長い直線区間（めがね橋を置く場所）
export function findStraight(course, minLen = 50) {
  let best = null, start = null;
  for (let s = 0; s <= course.length; s += 1) {
    const straight = Math.abs(course.curvatureAt(s)) < 1 / 300;
    if (straight && start === null) start = s;
    if ((!straight || s >= course.length) && start !== null) {
      const len = s - start;
      if (len >= minLen && start > 100 && (!best || len > best.s1 - best.s0)) best = { s0: start, s1: s };
      start = null;
    }
  }
  return best;
}

function textSign(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 112, 112);
  g.fillStyle = fg; g.font = '900 80px "Hiragino Mincho ProN","Noto Serif JP",serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function brickMaterial() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#5a3a2c'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = (y / 8) % 2 ? -8 : 0; x < 128; x += 16) {
      const v = 0.8 + Math.random() * 0.4;
      g.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(72 * v)},${Math.round(50 * v)})`;
      g.fillRect(x + 1, y + 1, 14, 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t });
}

/** 目印の計画。dips は地形を下げる円（橋の下の谷、湖） */
export function planLandmarks(course, ids = []) {
  const dips = [];
  const builders = [];
  const half = course.width / 2;

  if (ids.includes('megane-bridge')) {
    const b = findStraight(course, 50);
    if (b) {
      for (let s = b.s0 + 5; s < b.s1 - 5; s += 8) { const p = course.pointAt(s); dips.push({ x: p.x, z: p.z, radius: 13, depth: 14 }); }
      builders.push(() => {
        const g = new THREE.Group();
        const mat = brickMaterial();
        const len = b.s1 - b.s0;
        // 橋脚（あいだがアーチに見える）と、道の下の床、両側の欄干
        for (let s = b.s0; s <= b.s1; s += len / 4) {
          const p = course.pointAt(s), t = course.tangentAt(s);
          const pier = new THREE.Mesh(new THREE.BoxGeometry(course.width + 1.6, 16, 3.2), mat);
          pier.position.set(p.x, p.y - 8.2, p.z);
          pier.rotation.y = Math.atan2(t.x, t.z);
          g.add(pier);
        }
        for (let s = b.s0; s < b.s1; s += 4) {
          const p = course.pointAt(s + 2), t = course.tangentAt(s + 2);
          const deck = new THREE.Mesh(new THREE.BoxGeometry(course.width + 1.6, 2.2, 4.05), mat);
          deck.position.set(p.x, p.y - 1.25, p.z);
          deck.rotation.y = Math.atan2(t.x, t.z);
          g.add(deck);
          for (const side of [1, -1]) {
            const q = course.toWorld(s + 2, side * (half + 0.65));
            const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 4.05), mat);
            wall.position.set(q.x, q.y + 0.45, q.z);
            wall.rotation.y = Math.atan2(t.x, t.z);
            g.add(wall);
          }
        }
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshLambertMaterial({ map: textSign('めがね橋', '#f3efe2', '#222') }));
        const sp = course.toWorld(b.s0 - 10, -(half + 1.2)), st = course.tangentAt(b.s0 - 10);
        sign.position.set(sp.x, sp.y + 1.8, sp.z);
        sign.rotation.y = Math.atan2(st.x, st.z) + Math.PI;
        g.add(sign);
        return g;
      });
    }
  }

  if (ids.includes('iroha-signs')) {
    builders.push(() => {
      const g = new THREE.Group();
      hairpinRanges(course, 1 / 15).forEach((r, i) => {
        const ch = IROHA[i % IROHA.length];
        const s = Math.max(0, r.s0 - 4);
        const p = course.toWorld(s, -(half + 1.1)), t = course.tangentAt(s);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshLambertMaterial({ map: textSign(ch, '#1f6b3a', '#ffffff') }));
        sign.position.set(p.x, p.y + 2.0, p.z);
        sign.rotation.y = Math.atan2(t.x, t.z) + Math.PI;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2, 6), new THREE.MeshLambertMaterial({ color: 0xbfc3c8 }));
        pole.position.set(p.x, p.y + 1, p.z);
        g.add(sign, pole);
      });
      return g;
    });
  }

  if (ids.includes('lake')) {
    // スタートの左手に湖（榛名湖）
    const c = course.toWorld(120, 170), radius = 150;
    dips.push({ x: c.x, z: c.z, radius: radius + 10, depth: 6 });
    builders.push(() => {
      const lake = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshPhongMaterial({ color: 0x0b1c36, specular: 0x6f86b8, shininess: 90 }));
      lake.rotation.x = -Math.PI / 2;
      lake.position.set(c.x, course.pointAt(0).y - 2.2, c.z);
      return lake;
    });
  }

  return { dips, build: () => { const g = new THREE.Group(); for (const b of builders) g.add(b()); return g; } };
}
