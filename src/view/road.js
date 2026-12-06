import * as THREE from 'three';

const STEP = 2; // 道のメッシュを刻む間隔 m

// 舗装・白線のテクスチャ（すり減った感じ）
function asphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3a3c42'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 40 + Math.random() * 40;
    g.fillStyle = `rgb(${v},${v},${v + 4})`;
    g.fillRect(Math.random() * 128, Math.random() * 256, 1.5, 1.5);
  }
  const line = (x, w, dashed) => {
    for (let y = 0; y < 256; y += 2) {
      if (dashed && (y % 128) > 64) continue;
      const a = 0.35 + Math.random() * 0.5; // すり減り
      g.fillStyle = `rgba(235,232,220,${a})`;
      g.fillRect(x, y, w, 2);
    }
  };
  line(8, 3, false); line(117, 3, false); line(62.5, 3, true);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function grateTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#6d6a63'; g.fillRect(0, 0, 32, 64);
  g.fillStyle = '#1c1b19';
  for (let y = 4; y < 64; y += 8) g.fillRect(3, y, 26, 3); // フタの格子
  g.fillStyle = '#4a4844'; g.fillRect(0, 62, 32, 2); // フタの継ぎ目
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// s に沿って横方向 [latA, latB] の帯を作る（latA > latB で左→右）
function ribbon(course, latA, latB, yA, yB, vScale, s0 = 0, s1 = course.length) {
  const n = Math.floor((s1 - s0) / STEP) + 2;
  const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2);
  const idx = [];
  for (let i = 0; i < n; i++) {
    const s = Math.min(s0 + i * STEP, s1);
    const a = course.toWorld(s, latA), b = course.toWorld(s, latB);
    pos.set([a.x, a.y + yA, a.z, b.x, b.y + yB, b.z], i * 6);
    uv.set([0, s / vScale, 1, s / vScale], i * 4);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// 曲率のピーク（ヘアピンや急カーブの頂点）を探す
export function findCornerApexes(course, kMin = 1 / 30) {
  const out = [];
  let best = null;
  for (let s = 0; s <= course.length; s += 1) {
    const k = course.curvatureAt(s);
    if (Math.abs(k) > kMin) {
      if (!best || Math.abs(k) > Math.abs(best.k)) best = { s, k };
    } else if (best) { out.push(best); best = null; }
  }
  if (best) out.push(best);
  return out;
}

function seeded(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function buildRoadMesh(course, { foliage = 'cedar', dips = [] } = {}) {
  const group = new THREE.Group();
  const half = course.width / 2, gw = course.gutterWidth;

  // 地面: コース全体を覆う斜面（道の高さから滑らかにつなぐ）
  group.add(buildTerrain(course, dips));

  // 舗装（側溝の内側まで）
  const asphalt = new THREE.MeshLambertMaterial({ map: asphaltTexture() });
  group.add(new THREE.Mesh(ribbon(course, half - gw, -(half - gw), 0, 0, 16), asphalt));

  // 側溝とフタ（少し低い）
  const grate = new THREE.MeshLambertMaterial({ map: grateTexture() });
  group.add(new THREE.Mesh(ribbon(course, half, half - gw, -0.08, -0.08, 1), grate));
  group.add(new THREE.Mesh(ribbon(course, -(half - gw), -half, -0.08, -0.08, 1), grate));

  // 路肩（側溝の外側、少し盛り上がる）
  const curb = new THREE.MeshLambertMaterial({ color: 0x55534d });
  group.add(new THREE.Mesh(ribbon(course, half + 0.6, half, 0.05, 0.05, 4), curb));
  group.add(new THREE.Mesh(ribbon(course, -half, -half - 0.6, 0.05, 0.05, 4), curb));

  // ガードレール（両側。帯＋支柱）
  const railMat = new THREE.MeshLambertMaterial({ color: 0xd9dcd6, side: THREE.DoubleSide });
  for (const side of [1, -1]) {
    const lat = side * (half + 0.45);
    group.add(new THREE.Mesh(ribbon(course, lat, lat, 0.55, 0.85, 4), railMat));
  }
  const postGeo = new THREE.BoxGeometry(0.1, 0.8, 0.1);
  const nPosts = Math.floor(course.length / 4) * 2;
  const posts = new THREE.InstancedMesh(postGeo, railMat, nPosts);
  const m = new THREE.Matrix4();
  let pi = 0;
  for (let s = 0; s < course.length && pi < nPosts; s += 4) {
    for (const side of [1, -1]) {
      const p = course.toWorld(s, side * (half + 0.45));
      m.makeTranslation(p.x, p.y + 0.4, p.z);
      posts.setMatrixAt(pi++, m);
    }
  }
  posts.count = pi;
  group.add(posts);

  // 杉林（道のすぐ外から奥まで、すきまなく）
  group.add(buildForest(course, foliage, dips));

  // ヘアピンの赤い滑り止め舗装と白いゼブラ、矢印板
  for (const r of hairpinRanges(course)) {
    group.add(new THREE.Mesh(ribbon(course, half - gw, -(half - gw), 0.015, 0.015, 8, r.s0, r.s1), redPaintMaterial()));
    group.add(chevrons(course, r));
  }

  // カーブミラーと「落石注意」の看板
  const props = new THREE.Group();
  const apexes = findCornerApexes(course);
  for (const a of apexes) {
    // ミラーはカーブの外側に立てる
    const outside = -Math.sign(a.k);
    props.add(makeMirror(course, a.s, outside * (half + 0.9)));
  }
  for (let s = 120; s < course.length; s += 380) {
    props.add(makeRockSign(course, s, (half + 1.0) * (s % 760 < 380 ? 1 : -1)));
  }
  group.add(props);
  return group;
}

function orient(obj, course, s, lat) {
  const p = course.toWorld(s, lat), t = course.tangentAt(s);
  obj.position.set(p.x, p.y, p.z);
  obj.rotation.y = Math.atan2(-t.x, -t.z); // 道の進行方向を向く（表を手前に）
  obj.rotateY(Math.PI);
}

function makeMirror(course, s, lat) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), new THREE.MeshLambertMaterial({ color: 0xff8a2a }));
  pole.position.y = 1.4;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16), new THREE.MeshLambertMaterial({ color: 0xff8a2a }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 2.9;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), new THREE.MeshBasicMaterial({ color: 0x9fb4d8 }));
  glass.position.set(0, 2.9, 0.05);
  g.add(pole, rim, glass);
  orient(g, course, s, lat);
  return g;
}

function makeRockSign(course, s, lat) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.translate(64, 64); x.rotate(Math.PI / 4);
  x.fillStyle = '#f2c230'; x.fillRect(-44, -44, 88, 88);
  x.strokeStyle = '#111'; x.lineWidth = 5; x.strokeRect(-40, -40, 80, 80);
  x.rotate(-Math.PI / 4);
  x.fillStyle = '#111';
  x.beginPath(); x.moveTo(-22, 22); x.lineTo(-6, -22); x.lineTo(4, 22); x.fill(); // 崖
  for (const [px, py, r] of [[14, -8, 7], [22, 10, 5], [10, 16, 4]]) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0xbfc3c8 }));
  pole.position.y = 1.1;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshLambertMaterial({ map: tex, transparent: true }));
  sign.position.set(0, 2.1, 0.05);
  g.add(pole, sign);
  orient(g, course, s, lat);
  return g;
}

// 地形: 格子の各点の高さを、近くの道の高さから距離の重みで決める
function buildTerrain(course, dips = []) {
  const pts = [];
  for (let s = 0; s <= course.length; s += 4) pts.push(course.pointAt(s));
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
  const pad = 120, cell = 5;
  minX -= pad; maxX += pad; minZ -= pad; maxZ += pad;
  const nx = Math.ceil((maxX - minX) / cell) + 1, nz = Math.ceil((maxZ - minZ) / cell) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
  const rnd = seeded(3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = minX + i * cell, z = minZ + j * cell;
    let wsum = 0, hsum = 0, dmin = Infinity;
    for (const p of pts) {
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d2 < dmin) dmin = d2;
      const w = 1 / (d2 + 25) ** 1.5;
      wsum += w; hsum += w * p.y;
    }
    const d = Math.sqrt(dmin);
    // 道から離れるほど、谷側は下がり山側は上がる…の代わりに、ゆるく凸凹させる
    const bump = d > 8 ? Math.sin(x * 0.05) * Math.cos(z * 0.04) * Math.min(1, (d - 8) / 40) * 4 : 0;
    const k = (j * nx + i) * 3;
    let dip = 0;
    for (const q of dips) { const dd = Math.hypot(q.x - x, q.z - z); if (dd < q.radius) dip = Math.max(dip, q.depth * (1 - (dd / q.radius) ** 2)); }
    pos[k] = x; pos[k + 1] = hsum / wsum - (d < 6 ? 0.35 : 0.2 + d * 0.01) + bump - dip; pos[k + 2] = z;
    const g = 0.75 + rnd() * 0.5;
    col[k] = 0.10 * g; col[k + 1] = 0.16 * g; col[k + 2] = 0.09 * g;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.userData.heightAt = (x, z) => {
    const i = Math.max(0, Math.min(nx - 1, Math.round((x - minX) / cell)));
    const j = Math.max(0, Math.min(nz - 1, Math.round((z - minZ) / cell)));
    return pos[(j * nx + i) * 3 + 1];
  };
  course.terrain = mesh;
  return mesh;
}

function buildForest(course, foliage = 'cedar', dips = []) {
  const half = course.width / 2;
  const rnd = seeded(7);
  const spots = [];
  for (let s = 0; s < course.length; s += 2.2) {
    for (const side of [1, -1]) {
      for (let layer = 0; layer < 3; layer++) {
        const lat = side * (half + 3 + layer * 7 + rnd() * 7);
        const p = course.toWorld(s + rnd() * 2, lat);
        const proj = course.project(p.x, p.z, s, course.length);
        if (Math.abs(proj.lat) < half + 2.5) continue; // 別の区間の道の上には生やさない
        if (dips.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.radius * 0.9 && q.radius > 40)) continue; // 湖の上には生やさない
        spots.push(p);
      }
    }
  }
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 3, 5);
  // 紅葉は広葉樹（丸い葉の塊）、ふだんは杉（円錐）
  const leafGeo = foliage === 'autumn' ? new THREE.IcosahedronGeometry(3.2, 0) : new THREE.ConeGeometry(1.5, 8, 6);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x3b2a1e }), spots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: 0x1d3a24 }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), c = new THREE.Color();
  const ground = course.terrain?.userData.heightAt;
  spots.forEach((p, i) => {
    const h = 0.8 + rnd() * 0.7;
    const y = ground ? ground(p.x, p.z) : p.y - 0.3;
    sc.set(h, h * (0.9 + rnd() * 0.4), h);
    m.compose(new THREE.Vector3(p.x, y + 1.5 * h, p.z), q, sc);
    trunks.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(p.x, y + (3 + 3.6) * h, p.z), q, sc);
    leaves.setMatrixAt(i, m);
    if (foliage === 'autumn') {
      // 紅葉: 赤・橙・黄・ところどころ緑
      const u = rnd();
      if (u < 0.15) c.setHSL(0.33, 0.4, 0.15);
      else c.setHSL(0.0 + rnd() * 0.13, 0.75, 0.28 + rnd() * 0.12);
      leaves.setColorAt(i, c);
    } else {
      leaves.setColorAt(i, c.setHSL(0.36 + rnd() * 0.05, 0.4, 0.13 + rnd() * 0.06));
    }
  });
  const g = new THREE.Group();
  g.add(trunks, leaves);
  return g;
}

// ヘアピン（強いカーブ）の区間。前後に少し余裕をもたせる
export function hairpinRanges(course, kMin = 1 / 25, margin = 10) {
  const out = [];
  let cur = null;
  for (let s = 0; s <= course.length; s += 1) {
    const hot = Math.abs(course.curvatureAt(s)) > kMin;
    if (hot && !cur) cur = { s0: s, s1: s, k: 0 };
    if (hot) { cur.s1 = s; if (Math.abs(course.curvatureAt(s)) > Math.abs(cur.k)) cur.k = course.curvatureAt(s); }
    if (!hot && cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out.map((r) => ({ ...r, s0: Math.max(0, r.s0 - margin), s1: Math.min(course.length, r.s1 + margin) }));
}

let redMat = null;
function redPaintMaterial() {
  if (redMat) return redMat;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#8e2f2a'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) {
    const v = Math.random();
    g.fillStyle = `rgba(${120 + v * 60},${40 + v * 20},${36 + v * 20},0.6)`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
  }
  // 両端の白いゼブラ（斜めの縞）
  g.fillStyle = 'rgba(240,238,230,0.9)';
  for (let y = -16; y < 144; y += 16) {
    for (const x0 of [0, 112]) {
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 16, y + 8); g.lineTo(x0 + 16, y + 14); g.lineTo(x0, y + 6); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  redMat = new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1 });
  return redMat;
}

let chevronTex = null;
function chevrons(course, r) {
  if (!chevronTex) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#1d4fa8'; g.fillRect(0, 0, 64, 96);
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(14, 16); g.lineTo(46, 48); g.lineTo(14, 80); g.lineTo(26, 80); g.lineTo(58, 48); g.lineTo(26, 16); g.fill();
    chevronTex = new THREE.CanvasTexture(c);
    chevronTex.colorSpace = THREE.SRGBColorSpace;
  }
  const g = new THREE.Group();
  const half = course.width / 2;
  const outside = -Math.sign(r.k);
  for (let s = r.s0 + 8; s < r.s1 - 6; s += 7) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), new THREE.MeshLambertMaterial({ map: chevronTex, side: THREE.DoubleSide }));
    const p = course.toWorld(s, outside * (half + 0.7));
    const t = course.tangentAt(s);
    sign.position.set(p.x, p.y + 1.15, p.z);
    sign.rotation.y = Math.atan2(t.x, t.z) + Math.PI; // 表を走ってくる側へ
    // 矢印の向き: 曲がる方向を指す
    if (r.k > 0) sign.scale.x = -1;
    g.add(sign);
  }
  return g;
}
