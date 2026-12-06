// 碓氷峠・旧道（手で起こした近似形）: 小さなS字が途切れなく続く。途中にめがね橋（直線）
import { turtle, writeCourse } from './course-kit.mjs';
const { pts, fwd, turn } = turtle({ x: 1, z: 0 });
fwd(40);
const s1 = [[20, 70], [25, -85], [18, 95], [30, -70], [22, 80], [28, -90], [16, 100], [24, -75], [35, 60], [20, -95], [26, 85], [18, -80]];
for (const [r, a] of s1) { turn(r, a); fwd(24); }
fwd(30);
fwd(60); // めがね橋
const s2 = [[22, -70], [28, 90], [17, -95], [32, 65], [20, -85], [26, 95], [15, -100], [24, 75], [30, -60], [19, 90], [27, -85], [21, 80], [33, -55], [18, 70]];
for (const [r, a] of s2) { turn(r, a); fwd(24); }
fwd(80); turn(40, -30); fwd(60);
writeCourse(process.argv[2], pts, { name: '碓氷峠', sub: '旧道（めがね橋）', top: 900, bottom: 640, origin: { lat: 36.35, lon: 138.66 } });
