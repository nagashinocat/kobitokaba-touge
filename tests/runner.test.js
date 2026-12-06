import { test, expect } from 'vitest';
import { buildCourse } from '../src/course/course.js';
import { createRunner, stepRunner, inGutter } from '../src/sim/runner.js';
import { PARAMS } from '../src/sim/params.js';
import { arc } from './helpers.js';

const straight = buildCourse([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -500 }]);
// 直線50m → 半径25mの左カーブ(180°) → 直線
function leftHairpin() {
  const a = arc(25, Math.PI, 80).map((p) => ({ x: p.x, y: 0, z: p.z - 50 }));
  const end = a[a.length - 1];
  return buildCourse([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -25 }, ...a, { x: end.x, y: 0, z: end.z + 50 }]);
}
const hairpin = leftHairpin();
const N = { steer: 0, brace: false, tap: false };

function run(st, input, course, secs, dt = 1 / 60) {
  for (let t = 0; t < secs - 1e-9; t += dt) st = stepRunner(st, typeof input === 'function' ? input(st, t) : input, course, dt);
  return st;
}

test('入力なしで加速し topSpeed を超えない', () => {
  const st = run(createRunner('kobitokaba', 0, 0), N, straight, 10);
  expect(st.speed).toBeCloseTo(PARAMS.kobitokaba.topSpeed, 0);
  expect(st.speed).toBeLessThanOrEqual(PARAMS.kobitokaba.topSpeed);
});

test('真っ直ぐで踏ん張り＝ブレーキ', () => {
  const st0 = { ...createRunner('kobitokaba', 0, 0), speed: 20 };
  const st = run(st0, { steer: 0, brace: true, tap: false }, straight, 1);
  expect(20 - st.speed).toBeCloseTo(PARAMS.kobitokaba.braceBrake, 0);
});

test('低速ではドリフトしない', () => {
  const st0 = { ...createRunner('kobitokaba', 0, 0), speed: 5 };
  const st = stepRunner(st0, { steer: 1, brace: true, tap: false }, straight, 1 / 60);
  expect(st.mode).toBe('run');
});

test('高速で曲がり+踏ん張り → drift、離して0.6秒で run', () => {
  let st = { ...createRunner('kobitokaba', 0, 0), speed: 20 };
  st = run(st, { steer: 1, brace: true, tap: false }, straight, 0.3);
  expect(st.mode).toBe('drift');
  expect(Math.abs(st.slip)).toBeGreaterThan(0.1);
  // カウンターを当てながら踏ん張りを離す（直線の壁に当たらないように）
  st = run(st, { steer: -1, brace: false, tap: false }, straight, 0.5);
  expect(st.mode).toBe('drift');
  st = run(st, N, straight, 0.15);
  expect(st.mode).toBe('run');
});

test('内側の溝で tap → mizo、速度が落ちない', () => {
  // ヘアピン入口(s≈60)で左(内側)の溝にいる
  const lat = hairpin.width / 2 - hairpin.gutterWidth / 2;
  let st = { ...createRunner('kobitokaba', 60, lat), speed: 16 };
  expect(inGutter(st, hairpin)).toBe('inside');
  st = stepRunner(st, { steer: 1, brace: false, tap: true }, hairpin, 1 / 60);
  expect(st.mode).toBe('mizo');
  const v0 = st.speed;
  st = run(st, { steer: 1, brace: false, tap: false }, hairpin, 0.6);
  expect(st.speed).toBeGreaterThanOrEqual(v0 * 0.98);
});

test('外側の溝で tap → mizo にならない', () => {
  const lat = -(hairpin.width / 2 - hairpin.gutterWidth / 2);
  let st = { ...createRunner('kobitokaba', 60, lat), speed: 16 };
  expect(inGutter(st, hairpin)).toBe('outside');
  st = stepRunner(st, { steer: 1, brace: false, tap: true }, hairpin, 1 / 60);
  expect(st.mode).not.toBe('mizo');
});

test('溝外での tap は何も起きない', () => {
  let st = { ...createRunner('kobitokaba', 60, 0), speed: 16 };
  expect(inGutter(st, hairpin)).toBeNull();
  st = stepRunner(st, { steer: 1, brace: false, tap: true }, hairpin, 1 / 60);
  expect(st.mode).toBe('run');
});

test('溝落としは通常走行よりカーブを速く抜ける', () => {
  const lat = hairpin.width / 2 - hairpin.gutterWidth / 2;
  const base = { ...createRunner('kobitokaba', 60, lat), speed: 16 };
  // 溝落とし: 0.6秒ごとにタップし直す
  let f = 0;
  const mizo = run(base, () => ({ steer: 1, brace: false, tap: f++ % 36 === 0 }), hairpin, 2.4);
  const plain = run(base, { steer: 1, brace: false, tap: false }, hairpin, 2.4);
  expect(mizo.s).toBeGreaterThan(plain.s);
});

test('壁にぶつかっても speed ≥ 4 で lat が道幅内', () => {
  let st = { ...createRunner('kobitokaba', 0, 0), speed: 22, yaw: 0.8 };
  st = run(st, N, straight, 1);
  expect(st.speed).toBeGreaterThanOrEqual(4);
  expect(Math.abs(st.lat)).toBeLessThanOrEqual(straight.width / 2);
});

test('壁で止まり続けない（3秒後も前に進む）', () => {
  let st = { ...createRunner('kobitokaba', 0, 0), speed: 22, yaw: 1.2 };
  const s1 = run(st, N, straight, 1).s;
  const s3 = run(st, N, straight, 3).s;
  expect(s3 - s1).toBeGreaterThan(10);
});

test('dt=5 でも s が 1フレームで 30m 以上進まない', () => {
  const st0 = { ...createRunner('kobitokaba', 0, 0), speed: 22 };
  const st = stepRunner(st0, N, straight, 5);
  expect(st.s - st0.s).toBeLessThan(30);
});

test('ゴールで s は length を超えない', () => {
  const st = run({ ...createRunner('kobitokaba', 495, 0), speed: 22 }, N, straight, 2);
  expect(st.s).toBeLessThanOrEqual(straight.length);
});

test('アナログのスティック: 少しだけ倒して踏ん張る＝ブレーキ（ドリフトしない）', () => {
  const st0 = { ...createRunner('kobitokaba', 0, 0), speed: 20 };
  const st = run(st0, { steer: 0.2, brace: true, tap: false }, straight, 0.5);
  expect(st.mode).toBe('run');
  expect(st.speed).toBeLessThan(17);
});

test('アナログのスティック: 半分倒すと、いっぱいに倒すより曲がりがゆるい', () => {
  const st0 = { ...createRunner('kobitokaba', 0, 0), speed: 8 };
  const half = run(st0, { steer: 0.5, brace: false, tap: false }, straight, 0.3);
  const full = run(st0, { steer: 1, brace: false, tap: false }, straight, 0.3);
  expect(half.yaw).toBeGreaterThan(0);
  expect(full.yaw).toBeGreaterThan(half.yaw * 1.5);
});

test('ドリフトするには遅いときに曲がりながら踏ん張ると、ブレーキになる（加速しない）', () => {
  const st0 = { ...createRunner('kobitokaba', 0, 0), speed: 8 };
  const st = run(st0, { steer: 1, brace: true, tap: false }, straight, 0.3);
  expect(st.mode).toBe('run');
  expect(st.speed).toBeLessThan(8);
});

import { BOOST_TIME, BOOST_MIN_DRIFT } from '../src/sim/params.js';
const longStraight = buildCourse([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -2000 }]);
function driftThenRelease(driftSecs) {
  // 曲がり＋踏ん張りでドリフトし、カウンターで直進を保ってから離す
  let st = { ...createRunner('kobitokaba', 0, 0), speed: 26 };
  let f = 0;
  st = run(st, () => ({ steer: f++ % 2 ? 1 : -1, brace: true, tap: false }), longStraight, driftSecs);
  return st;
}

test('ドリフトを放すと少し加速する（長くドリフトしたほど強い）', () => {
  const st = driftThenRelease(1.2);
  expect(st.mode).toBe('drift');
  const v0 = st.speed;
  const boosted = run(st, { steer: 0, brace: false, tap: false }, longStraight, BOOST_TIME);
  const plain = run({ ...st, mode: 'run', driftTime: 0 }, { steer: 0, brace: false, tap: false }, longStraight, BOOST_TIME);
  expect(boosted.speed - v0).toBeGreaterThan((plain.speed - v0) + 1.5);
});

test('ちょっとだけのドリフトでは加速しない', () => {
  const st = driftThenRelease(BOOST_MIN_DRIFT * 0.5);
  const after = run(st, { steer: 0, brace: false, tap: false }, longStraight, BOOST_TIME);
  const noCharge = run({ ...st, driftTime: 0 }, { steer: 0, brace: false, tap: false }, longStraight, BOOST_TIME);
  expect(after.speed).toBeCloseTo(noCharge.speed, 5);
});

test('加速しても最高速の 1.08 倍まで、そのあと最高速に戻る', () => {
  let st = { ...driftThenRelease(1.5), speed: PARAMS.kobitokaba.topSpeed };
  let max = 0;
  for (let i = 0; i < 60 * 4; i++) { st = stepRunner(st, { steer: 0, brace: false, tap: false }, longStraight, 1 / 60); max = Math.max(max, st.speed); }
  expect(max).toBeGreaterThan(PARAMS.kobitokaba.topSpeed * 1.02);
  expect(max).toBeLessThanOrEqual(PARAMS.kobitokaba.topSpeed * 1.08 + 1e-6);
  expect(st.speed).toBeCloseTo(PARAMS.kobitokaba.topSpeed, 0);
});

test('曲がりやすさ: 半径13mのヘアピンに 14m/s(約50km/h) で入っても、スティックだけで壁に当たらず曲がれる', () => {
  const pin = buildCourse([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -20 }, ...arc(13, Math.PI, 60).map((p) => ({ x: p.x, y: 0, z: p.z - 25 })), { x: -26, y: 0, z: 10 }]);
  let st = { ...createRunner('kobitokaba', 15, 0), speed: 14 };
  let bumped = false;
  for (let i = 0; i < 60 * 3; i++) {
    // 人がやるように、カーブに合わせてスティックを加減する
    const k = pin.curvatureAt(st.s + 2);
    const want = (k * st.speed - st.yaw * 3 - st.lat * 0.4) / ((1.3 * 12) / Math.max(st.speed, 1));
    st = stepRunner(st, { steer: Math.max(-1, Math.min(1, want)), brace: false, tap: false }, pin, 1 / 60);
    if (st.mode === 'bump') bumped = true;
    if (st.s > 70) break;
  }
  expect(bumped).toBe(false);
});

test('ガードレールに浅くかすっただけなら、速さはあまり落ちない（8割以上）', () => {
  let st = { ...createRunner('kobitokaba', 0, 2.8), speed: 25, yaw: 0.12 };
  st = stepRunner(st, { steer: 0, brace: false, tap: false }, straight, 1 / 30);
  for (let i = 0; i < 10 && st.mode !== 'bump'; i++) st = stepRunner(st, { steer: 0, brace: false, tap: false }, straight, 1 / 60);
  expect(st.mode).toBe('bump');
  expect(st.speed).toBeGreaterThan(25 * 0.8);
});
