// コースの中心線と (s, lat) 座標系。s=スタートからの距離(m)、lat=進行方向左が正の横ずれ(m)

function catmullRom(p0, p1, p2, p3, t) {
  // centripetal Catmull-Rom (alpha = 0.5)
  const d = (a, b) => Math.max(Math.hypot(b.x - a.x, b.z - a.z) ** 0.5, 1e-4);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const tt = t1 + (t2 - t1) * t;
  const lerp = (a, b, ta, tb) => {
    const w = (tt - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w, z: a.z + (b.z - a.z) * w };
  };
  const A1 = lerp(p0, p1, t0, t1), A2 = lerp(p1, p2, t1, t2), A3 = lerp(p2, p3, t2, t3);
  const B1 = lerp(A1, A2, t0, t2), B2 = lerp(A2, A3, t1, t3);
  return lerp(B1, B2, t1, t2);
}

function densify(center) {
  // 両端を延長した制御点で曲線を細かく刻む
  const pts = center;
  const ext = (a, b) => ({ x: 2 * a.x - b.x, y: 2 * a.y - b.y, z: 2 * a.z - b.z });
  const ctrl = [ext(pts[0], pts[1]), ...pts, ext(pts[pts.length - 1], pts[pts.length - 2])];
  const out = [pts[0]];
  for (let i = 1; i < ctrl.length - 2; i++) {
    const seg = Math.hypot(ctrl[i + 1].x - ctrl[i].x, ctrl[i + 1].z - ctrl[i].z);
    const n = Math.max(1, Math.ceil(seg / 0.5));
    for (let j = 1; j <= n; j++) out.push(catmullRom(ctrl[i - 1], ctrl[i], ctrl[i + 1], ctrl[i + 2], j / n));
  }
  return out;
}

export function buildCourse(center, opts = {}) {
  const width = opts.width ?? 6.0;
  const gutterWidth = opts.gutterWidth ?? 0.4;
  const fine = densify(center);
  const cum = [0];
  for (let i = 1; i < fine.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].z - fine[i - 1].z));
  }
  const total = cum[cum.length - 1];
  // 1m 間隔に再サンプル
  const N = Math.max(2, Math.ceil(total) + 1);
  const step = total / (N - 1);
  const P = new Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * step;
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const w = (s - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-9);
    const a = fine[j], b = fine[j + 1];
    P[i] = { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w, z: a.z + (b.z - a.z) * w };
  }
  const T = P.map((_, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.x - a.x) / l, z: (b.z - a.z) / l };
  });
  // 曲率（左カーブが正）。±2m の差分で求める
  const K = T.map((_, i) => {
    const i0 = Math.max(0, i - 2), i1 = Math.min(N - 1, i + 2);
    if (i1 === i0) return 0;
    const a = T[i0], b = T[i1];
    const ds = (i1 - i0) * step;
    return (a.z * b.x - a.x * b.z) / ds;
  });

  const clampS = (s) => Math.min(Math.max(s, 0), total);
  const idx = (s) => {
    const f = clampS(s) / step;
    const i = Math.min(Math.floor(f), N - 2);
    return [i, f - i];
  };
  const mix = (arr, s, keys) => {
    const [i, w] = idx(s);
    const o = {};
    for (const k of keys) o[k] = arr[i][k] + (arr[i + 1][k] - arr[i][k]) * w;
    return o;
  };

  const pointAt = (s) => mix(P, s, ['x', 'y', 'z']);
  const tangentAt = (s) => {
    const t = mix(T, s, ['x', 'z']);
    const l = Math.hypot(t.x, t.z) || 1;
    return { x: t.x / l, z: t.z / l };
  };
  const curvatureAt = (s) => {
    const [i, w] = idx(s);
    return K[i] + (K[i + 1] - K[i]) * w;
  };
  const toWorld = (s, lat) => {
    const p = pointAt(s), t = tangentAt(s);
    return { x: p.x + t.z * lat, y: p.y, z: p.z - t.x * lat };
  };
  const project = (x, z, sHint = 0, range = 30) => {
    const lo = Math.max(0, Math.floor((sHint - range) / step));
    const hi = Math.min(N - 1, Math.ceil((sHint + range) / step));
    let best = lo, bd = Infinity;
    for (let i = lo; i <= hi; i++) {
      const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    const t = T[best];
    const dx = x - P[best].x, dz = z - P[best].z;
    const along = dx * t.x + dz * t.z;
    const s = clampS(best * step + along);
    const p = pointAt(s), tt = tangentAt(s);
    const lat = (x - p.x) * tt.z - (z - p.z) * tt.x;
    return { s, lat };
  };

  return { length: total, width, gutterWidth, pointAt, tangentAt, curvatureAt, toWorld, project };
}
