const R = 6378137;

/** 緯度経度標高 → ローカルなメートル座標（最初の点が原点、x=東、z=南、y=標高） */
export function latLonToLocal(points) {
  if (!points.length) return [];
  const o = points[0];
  const k = Math.PI / 180;
  const cosLat = Math.cos(o.lat * k);
  return points.map((p) => ({
    x: (p.lon - o.lon) * k * R * cosLat + 0,
    y: p.ele ?? 0,
    z: -(p.lat - o.lat) * k * R + 0,
  }));
}
