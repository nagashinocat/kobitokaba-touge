// 碓氷峠・旧道（手で起こした近似形）: 小さなS字が途切れなく続く。途中にめがね橋（直線）
import { turtle, writeCourse } from './course-kit.mjs';
const { pts, fwd, turn } = turtle({ x: 1, z: 0 });
fwd(40);
const s1 = [[25, 70], [30, -85], [23, 95], [35, -70], [27, 80], [33, -90], [21, 100], [29, -75], [40, 60], [25, -95], [31, 85], [23, -80]];
for (const [r, a] of s1) { turn(r, a); fwd(24); }
fwd(30);
fwd(60); // めがね橋
const s2 = [[27, -70], [33, 90], [22, -95], [37, 65], [25, -85], [31, 95], [20, -100], [29, 75], [35, -60], [24, 90], [32, -85], [26, 80], [38, -55], [23, 70]];
for (const [r, a] of s2) { turn(r, a); fwd(24); }
fwd(80); turn(40, -30); fwd(60);
writeCourse(process.argv[2], pts, { name: '碓氷峠', sub: '旧道（めがね橋）', top: 900, bottom: 640, origin: { lat: 36.35, lon: 138.66 } });
