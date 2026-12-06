import * as THREE from 'three';

// 遠景: コースのまわりをぐるりと囲む、手描き風の夜の山並み（箱根）。霧の影響を受けない。
function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 峠ごとの遠景の設定。peaks の x は 0..1 の周回位置、h は高さ、w は幅、sharp で尖り具合
const THEMES = {
  hakone: {
    far: { base: 0.58, peaks: [{ x: 0.62, h: 0.26, w: 0.09 }] }, // 富士山の影
    mid: { base: 0.66, peaks: [{ x: 0.33, h: 0.1, w: 0.04 }, { x: 0.39, h: 0.09, w: 0.04 }, { x: 0.8, h: 0.08, w: 0.07 }] }, // 二子山・駒ヶ岳
    lights: [{ x0: 0.05, x1: 0.21, y: 0.79, n: 260 }], // 小田原・湯本
    water: { x0: 0, x1: 0.3, y: 0.84 }, // 相模湾
  },
  akagi: {
    far: { base: 0.62, peaks: [{ x: 0.2, h: 0.07, w: 0.08 }, { x: 0.9, h: 0.09, w: 0.1 }] }, // 遠くの山なみ
    mid: { base: 0.64, peaks: [{ x: 0.45, h: 0.13, w: 0.05 }, { x: 0.53, h: 0.1, w: 0.05 }, { x: 0.6, h: 0.08, w: 0.04 }] }, // 赤城の外輪山
    lights: [{ x0: 0.0, x1: 0.35, y: 0.8, n: 900 }, { x0: 0.85, x1: 1.0, y: 0.81, n: 300 }], // 関東平野・前橋の夜景
  },
  irohazaka: {
    far: { base: 0.6, peaks: [{ x: 0.5, h: 0.28, w: 0.11 }] }, // 男体山
    mid: { base: 0.67, peaks: [{ x: 0.25, h: 0.07, w: 0.06 }, { x: 0.75, h: 0.09, w: 0.06 }] },
    lights: [{ x0: 0.08, x1: 0.16, y: 0.8, n: 120 }], // 日光の町
    water: { x0: 0.38, x1: 0.62, y: 0.72 }, // 中禅寺湖
  },
  usui: {
    far: { base: 0.6, peaks: [{ x: 0.3, h: 0.1, w: 0.06 }] },
    mid: { base: 0.66, peaks: [], jagged: true }, // 妙義山のぎざぎざの岩山
    lights: [{ x0: 0.7, x1: 0.82, y: 0.8, n: 140 }], // 横川の町
  },
  haruna: {
    far: { base: 0.62, peaks: [{ x: 0.8, h: 0.05, w: 0.08 }] },
    mid: { base: 0.66, peaks: [{ x: 0.42, h: 0.2, w: 0.06, sharp: 1.1 }] }, // 榛名富士
    lights: [{ x0: 0.15, x1: 0.3, y: 0.8, n: 260 }], // 伊香保温泉・渋川
    water: { x0: 0.3, x1: 0.56, y: 0.78 }, // 榛名湖
  },
  // 伝説の夜: 榛名の山なみに、大きな満月と湖の霧。町の明かりはほとんど消えている
  legend: {
    far: { base: 0.62, peaks: [{ x: 0.8, h: 0.05, w: 0.08 }] },
    mid: { base: 0.66, peaks: [{ x: 0.42, h: 0.2, w: 0.06, sharp: 1.1 }] },
    lights: [{ x0: 0.15, x1: 0.3, y: 0.8, n: 40 }],
    water: { x0: 0.3, x1: 0.56, y: 0.78 },
    moon: 0.09, mist: true,
  },
};

function paintTheme(w, h, theme) {
  const T = THEMES[theme] ?? THEMES.hakone;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const r = seeded(11 + theme.length);
  const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, '#060a1a'); sky.addColorStop(0.6, '#142446'); sky.addColorStop(1, '#2a3a63');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(255,255,240,${(r() * 0.8 + 0.2) * r()})`;
    g.fillRect(r() * w, r() * h * 0.5, r() < 0.1 ? 2 : 1, r() < 0.1 ? 2 : 1);
  }
  const mx = w * 0.18, my = h * 0.18;
  const halo = g.createRadialGradient(mx, my, 0, mx, my, h * 0.12);
  halo.addColorStop(0, 'rgba(255,248,220,0.5)'); halo.addColorStop(1, 'rgba(255,248,220,0)');
  g.fillStyle = halo; g.fillRect(mx - h * 0.15, my - h * 0.15, h * 0.3, h * 0.3);
  const mr = T.moon ?? 0.025;
  if (T.moon) { // 大きな満月の光の輪
    const big = g.createRadialGradient(mx, my, 0, mx, my, h * mr * 4);
    big.addColorStop(0, 'rgba(220,235,255,0.45)'); big.addColorStop(1, 'rgba(220,235,255,0)');
    g.fillStyle = big; g.fillRect(mx - h * mr * 4, my - h * mr * 4, h * mr * 8, h * mr * 8);
  }
  g.fillStyle = T.moon ? '#f4f8ff' : '#fff6d8'; g.beginPath(); g.arc(mx, my, h * mr, 0, 7); g.fill();

  const ridge = (L, seeds) => (x) => {
    let y = L.base;
    seeds.forEach((s, i) => { y += (Math.sin((x * (i + 1) * 2 + s) * Math.PI * 2) * 0.035) / (i + 1); });
    for (const p of L.peaks) {
      let d = Math.abs(x - p.x); d = Math.min(d, 1 - d);
      y -= p.h * Math.max(0, 1 - d / p.w) ** (p.sharp ?? 1.6);
    }
    if (L.jagged) y -= Math.abs(Math.sin(x * 140)) * 0.05 + Math.abs(Math.sin(x * 57 + 1)) * 0.06;
    return y;
  };
  const layer = (f, color, edge) => {
    g.beginPath(); g.moveTo(0, h);
    for (let i = 0; i <= w; i += 2) g.lineTo(i, f(i / w) * h);
    g.lineTo(w, h); g.closePath(); g.fillStyle = color; g.fill();
    if (edge) { g.strokeStyle = edge; g.lineWidth = 2; g.stroke(); }
  };
  layer(ridge(T.far, [0.1, 0.7, 0.3]), '#25335a', 'rgba(140,160,210,0.25)');
  if (T.water) {
    const { x0, x1, y } = T.water;
    const grd = g.createLinearGradient(0, h * (y - 0.02), 0, h * (y + 0.02));
    grd.addColorStop(0, 'rgba(130,160,220,0)'); grd.addColorStop(0.5, 'rgba(150,180,235,0.35)'); grd.addColorStop(1, 'rgba(130,160,220,0)');
    g.fillStyle = grd; g.fillRect(x0 * w, h * (y - 0.02), (x1 - x0) * w, h * 0.04);
  }
  layer(ridge(T.mid, [0.4, 0.2, 0.9]), '#18223d');
  g.beginPath(); g.moveTo(0, h);
  for (let i = 0; i <= w; i += 3) {
    const y = ridge({ base: 0.75, peaks: [] }, [0.8, 0.5])(i / w) - (r() * 0.012 + (i % 9 < 3 ? 0.008 : 0));
    g.lineTo(i, y * h);
  }
  g.lineTo(w, h); g.closePath(); g.fillStyle = '#0d1424'; g.fill();
  if (T.mist) { // 湖から上がる霧
    const m = g.createLinearGradient(0, h * 0.68, 0, h * 0.86);
    m.addColorStop(0, 'rgba(190,205,235,0)'); m.addColorStop(0.5, 'rgba(190,205,235,0.35)'); m.addColorStop(1, 'rgba(190,205,235,0)');
    g.fillStyle = m; g.fillRect(0, h * 0.68, w, h * 0.18);
  }
  for (const L of T.lights) {
    for (let i = 0; i < L.n; i++) {
      const x = L.x0 + r() * (L.x1 - L.x0), y = L.y + r() * 0.05;
      g.fillStyle = r() < 0.7 ? `rgba(255,200,120,${0.4 + r() * 0.6})` : `rgba(200,230,255,${0.4 + r() * 0.5})`;
      g.fillRect(x * w, y * h, 1.5, 1.5);
    }
  }
  return c;
}

export function buildBackdrop(course, theme = 'hakone') {
  const tex = new THREE.CanvasTexture(paintTheme(2048, 512, theme));
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  let minY = Infinity, cx = 0, cz = 0, n = 0;
  for (let s = 0; s <= course.length; s += 10) {
    const p = course.pointAt(s);
    minY = Math.min(minY, p.y); cx += p.x; cz += p.z; n++;
  }
  // カメラについて回る（どこにいても遠景が見える）。半径はカメラの描画距離より内側
  const radius = 450, height = 420;
  const geo = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx / n, minY - 60 + height / 2, cz / n);
  mesh.userData.follow = true;
  mesh.userData.baseY = minY - 60 + height / 2;
  mesh.renderOrder = -1;
  mesh.userData.theme = theme;
  return mesh;
}
