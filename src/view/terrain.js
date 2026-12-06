// 地形の高さ: 格子の各点の高さを、近くの道の高さから距離の重みで決める。
// 近くの道の点だけを見るように、道の点をマス目に分けておく（スマホでも速く）。
const CELL = 5, PAD = 120, BUCKET = 30;

export function terrainHeights(course, dips = []) {
  const pts = [];
  for (let s = 0; s <= course.length; s += 4) pts.push(course.pointAt(s));
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
  minX -= PAD; maxX += PAD; minZ -= PAD; maxZ += PAD;
  const buckets = new Map();
  const key = (i, j) => i * 100003 + j;
  for (const p of pts) {
    const k = key(Math.floor((p.x - minX) / BUCKET), Math.floor((p.z - minZ) / BUCKET));
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(p);
  }
  const nx = Math.ceil((maxX - minX) / CELL) + 1, nz = Math.ceil((maxZ - minZ) / CELL) + 1;
  const h = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = minX + i * CELL, z = minZ + j * CELL;
    const bi = Math.floor((x - minX) / BUCKET), bj = Math.floor((z - minZ) / BUCKET);
    let wsum = 0, hsum = 0, dmin = Infinity, yNear = 0;
    for (let ring = 2; ring <= 8 && wsum === 0; ring += 2) {
      for (let a = bi - ring; a <= bi + ring; a++) for (let b = bj - ring; b <= bj + ring; b++) {
        const list = buckets.get(key(a, b));
        if (!list) continue;
        for (const p of list) {
          const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d2 < dmin) { dmin = d2; yNear = p.y; }
          const q = d2 + 25;
          const w = 1 / (q * Math.sqrt(q));
          wsum += w; hsum += w * p.y;
        }
      }
    }
    const base = wsum ? hsum / wsum : pts[0].y;
    const d = Math.min(Math.sqrt(dmin), 250); // 近くに道がない遠くの点も有限の値にする
    const bump = d > 14 ? Math.sin(x * 0.05) * Math.cos(z * 0.04) * Math.min(1, (d - 14) / 40) * 4 : 0;
    let dip = 0;
    for (const q of dips) { const dd = Math.hypot(q.x - x, q.z - z); if (dd < q.radius) dip = Math.max(dip, q.depth * (1 - (dd / q.radius) ** 2)); }
    let y = base - (d < 6 ? 0.35 : 0.2 + d * 0.01) + bump - dip;
    // 道を山に埋もれさせない: 道のそばは、いちばん近い道より必ず低く（切り通しのように）。
    // 離れるほど、ゆるい斜面で上がってよい
    if (dmin < Infinity) y = Math.min(y, yNear - 0.6 + Math.max(0, d - 11) * 0.7);
    h[j * nx + i] = y;
  }
  const heightAt = (x, z) => {
    const i = Math.max(0, Math.min(nx - 1, Math.round((x - minX) / CELL)));
    const j = Math.max(0, Math.min(nz - 1, Math.round((z - minZ) / CELL)));
    return h[j * nx + i];
  };
  return { nx, nz, cell: CELL, minX, minZ, h, heightAt };
}
