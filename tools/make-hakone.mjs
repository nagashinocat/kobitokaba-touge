// 箱根旧道・七曲り（手で起こした近似形）。航空写真（本人提供）のように、ヘアピンが横に並んで蛇行する。前後はS字。
// 実データ(GPX/GeoJSON)が手に入ったら tools/trace-course.mjs で置き換える。
import { turtle, writeCourse } from './course-kit.mjs';
const { pts, fwd, turn } = turtle({ x: 1, z: 0 });
fwd(60); turn(70, 25); fwd(40); turn(50, -45); fwd(50); turn(45, 35); fwd(40); turn(60, -15); fwd(40);
turn(30, -90);
const legs = [70, 80, 85, 60, 65, 95, 90, 70, 75];
const radii = [14, 12, 16, 13, 15, 12, 14, 13];
let side = 1;
for (let i = 0; i < radii.length; i++) { fwd(legs[i]); turn(radii[i], side * 180); side *= -1; }
fwd(legs[radii.length]);
turn(40, side * 70); fwd(70); turn(55, -side * 50); fwd(80); turn(70, side * 30); fwd(90); turn(60, -side * 25); fwd(70);
writeCourse(process.argv[2], pts, { name: '箱根', sub: '旧道・七曲り', top: 650, bottom: 420, origin: { lat: 35.2195, lon: 139.0405 } });
