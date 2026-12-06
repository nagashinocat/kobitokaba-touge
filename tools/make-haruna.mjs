// 榛名山・伊香保側の下り（手で起こした近似形）: 湖畔の緩いカーブから、ヘアピン5連、中速で伊香保へ
import { turtle, writeCourse } from './course-kit.mjs';
const { pts, fwd, turn } = turtle({ x: 1, z: 0 });
fwd(60); turn(110, 25); fwd(70); turn(90, -30); fwd(60); turn(120, 20); fwd(80); // 湖畔
turn(40, -60); fwd(60); turn(35, 50); fwd(50);
turn(25, -80);
let side = 1;
for (const [r, leg] of [[13, 75], [14, 70], [12, 80], [13, 70], [14, 75]]) { fwd(leg); turn(r, side * 180); side *= -1; }
fwd(80);
turn(45, side * 60); fwd(60); turn(60, -side * 45); fwd(70); turn(40, side * 35); fwd(60); turn(70, -side * 30); fwd(80);
writeCourse(process.argv[2], pts, { name: '榛名山', sub: '伊香保側の下り', top: 1100, bottom: 850, origin: { lat: 36.47, lon: 138.88 } });
