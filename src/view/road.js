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
function ribbon(course, latA, latB, yA, yB, vScale) {
  const n = Math.floor(course.length / STEP) + 1;
  const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2);
  const idx = [];
  for (let i = 0; i < n; i++) {
    const s = Math.min(i * STEP, course.length);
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

export function buildRoadMesh(course) {
  const group = new THREE.Group();
  const half = course.width / 2, gw = course.gutterWidth;

  // 地面（道の下、広め）
  const ground = new THREE.Mesh(ribbon(course, 12, -12, -0.35, -0.35, 40), new THREE.MeshLambertMaterial({ color: 0x1d2a18 }));
  group.add(ground);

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

  // 杉林（両側の奥に、円錐を重ねた木）
  const rnd = seeded(7);
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 2.5, 5);
  const leafGeo = new THREE.ConeGeometry(1.6, 7, 6);
  const nTrees = Math.floor(course.length / 6) * 2;
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x3b2a1e }), nTrees);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: 0x1f3a26 }), nTrees);
  let ti = 0;
  const q = new THREE.Quaternion(), sc = new THREE.Vector3();
  for (let s = 0; s < course.length && ti < nTrees; s += 6) {
    for (const side of [1, -1]) {
      const lat = side * (half + 4 + rnd() * 14);
      const p = course.toWorld(s + rnd() * 5, lat);
      // 隣の区間の道に木が生えないように、最寄りの道からの距離を確認
      const proj = course.project(p.x, p.z, s, course.length);
      if (Math.abs(proj.lat) < half + 2.5) continue;
      const h = 0.8 + rnd() * 0.6;
      sc.set(h, h, h);
      m.compose(new THREE.Vector3(p.x, p.y - 0.3 + 1.25 * h, p.z), q, sc);
      trunks.setMatrixAt(ti, m);
      m.compose(new THREE.Vector3(p.x, p.y - 0.3 + (2.5 + 3.5) * h, p.z), q, sc);
      leaves.setMatrixAt(ti, m);
      ti++;
    }
  }
  trunks.count = leaves.count = ti;
  group.add(trunks, leaves);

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
