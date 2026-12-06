// 箱根旧道・七曲りの中心線を手で起こす（地図データが取得できない環境用）。
// 七曲りらしさ: 斜面をはしご状に下る7つのヘアピンと、前後のS字。
// 実データ(GPX/GeoJSON)が手に入ったら tools/trace-course.mjs で置き換える。
import { writeFileSync } from 'node:fs';

const pts = [];
let x = 0, z = 0, dir = { x: 1, z: 0 }; // 東向きに出発、斜面は南へ下る
const push = () => pts.push({ x, z });
const fwd = (len, n = Math.max(2, Math.round(len / 25))) => {
  for (let i = 0; i < n; i++) { x += dir.x * len / n; z += dir.z * len / n; push(); }
};
const rot = (ang) => {
  const c = Math.cos(ang), sn = Math.sin(ang);
  dir = { x: dir.x * c + dir.z * sn, z: -dir.x * sn + dir.z * c }; // 正 = 左回り
};
const turn = (radius, angleDeg) => {
  const a = (angleDeg * Math.PI) / 180;
  const n = Math.max(3, Math.round((Math.abs(a) * radius) / 4));
  const step = a / n, chord = 2 * radius * Math.sin(Math.abs(step) / 2);
  for (let i = 0; i < n; i++) { rot(step / 2); x += dir.x * chord; z += dir.z * chord; rot(step / 2); push(); }
};
push();
// 甘酒茶屋側からの入り: ゆるいS字（東へ）
fwd(70); turn(60, 20); fwd(50); turn(45, -35); fwd(60); turn(55, 15); fwd(40);
// 七曲り: 南へはしご状に下る7つのヘアピン（東西の脚を交互に）
const legs = [130, 150, 110, 155, 120, 105, 140, 120];
let side = -1; // 東向きから右(南側)へ折り返す
for (let i = 0; i < 7; i++) {
  fwd(legs[i]);
  turn(i % 3 === 1 ? 12 : 14, side * 180);
  side *= -1;
}
fwd(legs[7]);
// 畑宿へ: 中速のS字（南東へ）
turn(50, -45); fwd(80); turn(40, 50); fwd(60); turn(70, -25); fwd(80);
const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
const top = 650, bottom = 420;
let acc = 0;
const R = 6378137, k = Math.PI / 180, o = { lat: 35.2195, lon: 139.0405 };
const out = pts.map((p, i) => {
  if (i) acc += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
  return {
    lat: +(o.lat - p.z / R / k).toFixed(7),
    lon: +(o.lon + p.x / (R * Math.cos(o.lat * k)) / k).toFixed(7),
    ele: +(top - (top - bottom) * (acc / len)).toFixed(1),
  };
});
writeFileSync(process.argv[2], JSON.stringify({ name: '箱根', sub: '旧道・七曲り', source: 'hand-traced (approx.)', points: out, landmarks: [] }, null, 1));
console.log('points', out.length, 'approx length', Math.round(len));
