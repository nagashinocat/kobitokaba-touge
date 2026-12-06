import * as THREE from 'three';

// 遠景: コースのまわりをぐるりと囲む、手描き風の夜の山並み（箱根）。霧の影響を受けない。
function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function paintHakone(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const r = seeded(11);
  // 夜空: 上は濃紺、地平線に向かって少し明るく
  const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, '#060a1a'); sky.addColorStop(0.6, '#142446'); sky.addColorStop(1, '#2a3a63');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  // 星
  for (let i = 0; i < 500; i++) {
    const a = r() * 0.8 + 0.2;
    g.fillStyle = `rgba(255,255,240,${a * r()})`;
    g.fillRect(r() * w, r() * h * 0.5, r() < 0.1 ? 2 : 1, r() < 0.1 ? 2 : 1);
  }
  // 月
  const mx = w * 0.18, my = h * 0.18;
  const halo = g.createRadialGradient(mx, my, 0, mx, my, h * 0.12);
  halo.addColorStop(0, 'rgba(255,248,220,0.5)'); halo.addColorStop(1, 'rgba(255,248,220,0)');
  g.fillStyle = halo; g.fillRect(mx - h * 0.15, my - h * 0.15, h * 0.3, h * 0.3);
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(mx, my, h * 0.025, 0, 7); g.fill();

  // 山並み: x は 0..1 の周回（つなぎ目が合うように sin の和で作る）
  const ridge = (base, amp, seeds, peaks) => (x) => {
    let y = base;
    seeds.forEach((s, i) => { y += Math.sin((x * (i + 1) * 2 + s) * Math.PI * 2) * amp / (i + 1); });
    for (const p of peaks) {
      let d = Math.abs(x - p.x); d = Math.min(d, 1 - d);
      y -= p.h * Math.max(0, 1 - d / p.w) ** 1.6;
    }
    return y;
  };
  const layer = (f, color, glow) => {
    g.beginPath(); g.moveTo(0, h);
    for (let i = 0; i <= w; i += 2) g.lineTo(i, f(i / w) * h);
    g.lineTo(w, h); g.closePath();
    g.fillStyle = color; g.fill();
    if (glow) { g.strokeStyle = glow; g.lineWidth = 2; g.stroke(); }
  };
  // いちばん遠く: 外輪山の稜線と、ひときわ高い富士山の影
  layer(ridge(0.58, 0.04, [0.1, 0.7, 0.3], [{ x: 0.62, h: 0.26, w: 0.09 }]), '#25335a', 'rgba(140,160,210,0.25)');
  // 中くらい: 二子山（双子の丸い峰）と駒ヶ岳
  layer(ridge(0.66, 0.03, [0.4, 0.2, 0.9], [{ x: 0.33, h: 0.1, w: 0.04 }, { x: 0.39, h: 0.09, w: 0.04 }, { x: 0.8, h: 0.08, w: 0.07 }]), '#18223d');
  // 手前: 杉に覆われた尾根（ぎざぎざ）
  g.beginPath(); g.moveTo(0, h);
  for (let i = 0; i <= w; i += 3) {
    const x = i / w;
    const y = ridge(0.74, 0.02, [0.8, 0.5], [])(x) - (r() * 0.012 + (i % 9 < 3 ? 0.008 : 0));
    g.lineTo(i, y * h);
  }
  g.lineTo(w, h); g.closePath(); g.fillStyle = '#0d1424'; g.fill();
  // 谷の向こうの町あかり（小田原・湯本の方角）
  for (let i = 0; i < 260; i++) {
    const x = 0.05 + r() * 0.16, y = 0.79 + r() * 0.05;
    g.fillStyle = r() < 0.7 ? `rgba(255,200,120,${0.4 + r() * 0.6})` : `rgba(200,230,255,${0.4 + r() * 0.5})`;
    g.fillRect(x * w, y * h, 1.5, 1.5);
  }
  // 相模湾のかすかな光の帯
  const sea = g.createLinearGradient(0, h * 0.84, 0, h * 0.88);
  sea.addColorStop(0, 'rgba(120,150,210,0.0)'); sea.addColorStop(0.5, 'rgba(120,150,210,0.18)'); sea.addColorStop(1, 'rgba(120,150,210,0)');
  g.fillStyle = sea; g.fillRect(0, h * 0.84, w * 0.3, h * 0.04);
  return c;
}

export function buildBackdrop(course, theme = 'hakone') {
  const tex = new THREE.CanvasTexture(paintHakone(4096, 1024));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  let minY = Infinity, cx = 0, cz = 0, n = 0;
  for (let s = 0; s <= course.length; s += 10) {
    const p = course.pointAt(s);
    minY = Math.min(minY, p.y); cx += p.x; cz += p.z; n++;
  }
  const radius = 700, height = 520;
  const geo = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx / n, minY - 60 + height / 2, cz / n);
  mesh.renderOrder = -1;
  mesh.userData.theme = theme;
  return mesh;
}
