// コースを手で起こすための道具: 亀のように「進む」「曲がる」で中心線を描き、緯度経度の JSON に書き出す
import { writeFileSync } from 'node:fs';

export function turtle(startDir = { x: 1, z: 0 }) {
  const pts = [];
  let x = 0, z = 0, dir = { ...startDir };
  const push = () => pts.push({ x, z });
  push();
  const rot = (ang) => {
    const c = Math.cos(ang), sn = Math.sin(ang);
    dir = { x: dir.x * c + dir.z * sn, z: -dir.x * sn + dir.z * c }; // 正 = 左回り
  };
  const fwd = (len, n = Math.max(2, Math.round(len / 25))) => {
    for (let i = 0; i < n; i++) { x += (dir.x * len) / n; z += (dir.z * len) / n; push(); }
  };
  const turn = (radius, angleDeg) => {
    const a = (angleDeg * Math.PI) / 180;
    const n = Math.max(3, Math.round((Math.abs(a) * radius) / 4));
    const step = a / n, chord = 2 * radius * Math.sin(Math.abs(step) / 2);
    for (let i = 0; i < n; i++) { rot(step / 2); x += dir.x * chord; z += dir.z * chord; rot(step / 2); push(); }
  };
  return { pts, fwd, turn };
}

export function writeCourse(out, pts, { name, sub, top, bottom, origin }) {
  const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
  let acc = 0;
  const R = 6378137, k = Math.PI / 180;
  const points = pts.map((p, i) => {
    if (i) acc += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    return {
      lat: +(origin.lat - p.z / R / k).toFixed(7),
      lon: +(origin.lon + p.x / (R * Math.cos(origin.lat * k)) / k).toFixed(7),
      ele: +(top - (top - bottom) * (acc / len)).toFixed(1),
    };
  });
  writeFileSync(out, JSON.stringify({ name, sub, source: 'hand-traced (approx.)', points, landmarks: [] }, null, 1));
  console.log(out, 'points', points.length, 'approx length', Math.round(len));
}
