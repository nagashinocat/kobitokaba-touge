// いろは坂・第一（下り専用）（手で起こした近似形）: 小さなヘアピンが続くつづら折り
import { turtle, writeCourse } from './course-kit.mjs';
const { pts, fwd, turn } = turtle({ x: -1, z: 0 });
fwd(60); turn(60, 30); fwd(50); turn(45, -30); fwd(40);
turn(25, -90);
const legs = [70, 55, 85, 60, 75, 50, 90, 65, 70, 55, 80, 60, 70];
const radii = [12, 10, 13, 11, 14, 10, 12, 11, 13, 10, 12, 11];
let side = 1;
for (let i = 0; i < radii.length; i++) { fwd(legs[i]); turn(radii[i], side * 180); side *= -1; }
fwd(legs[radii.length]);
turn(40, side * 60); fwd(60); turn(60, -side * 40); fwd(70);
writeCourse(process.argv[2], pts, { name: 'いろは坂', sub: '第一いろは坂（下り）', top: 1270, bottom: 840, origin: { lat: 36.74, lon: 139.53 } });
