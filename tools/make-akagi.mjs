// 赤城山 南面（前橋側）の下り（手で起こした近似形）: 高速の中くらいのカーブが続き、終盤にヘアピン3つ
import { turtle, writeCourse } from './course-kit.mjs';
const { pts, fwd, turn } = turtle({ x: 0, z: 1 }); // 南へ下る
fwd(80);
const sweep = [[70, 40], [90, -35], [60, 55], [80, -50], [55, 45], [75, -60], [90, 30], [65, -45], [50, 50], [85, -40]];
for (const [r, a] of sweep) { turn(r, a); fwd(45); }
fwd(60);
// 終盤のヘアピン3つ
turn(25, -40); fwd(40);
let side = 1;
for (const [r, leg] of [[14, 90], [13, 85], [15, 100]]) { turn(r, side * 180); fwd(leg); side *= -1; }
turn(50, side * 45); fwd(80); turn(70, -side * 30); fwd(70);
writeCourse(process.argv[2], pts, { name: '赤城山', sub: '南面の下り', top: 1300, bottom: 1060, origin: { lat: 36.53, lon: 139.18 } });
