import { PARAMS, LATERAL_G, DRIFT_TURN_BONUS, DRIFT_EXIT, MIZO_TIME, BUMP_TIME, MIN_SPEED, GRAB_TIME, GRAB_KEEP, BOOST_TIME, BOOST_MIN_DRIFT, BOOST_FULL_DRIFT, BOOST_ACCEL, BOOST_CAP } from './params.js';

// yaw: 道の向きに対する「進む向き」(rad, 左が正)。体の向きは yaw + slip。
export function createRunner(animal, s, lat) {
  return { animal, s, lat, yaw: 0, speed: 0, slip: 0, mode: 'run', timer: 0, gutterAgo: Infinity, finished: false, driftTime: 0, boost: 0, boostPow: 0, braceHeld: false };
}

export function inGutter(st, course) {
  const edge = course.width / 2;
  if (Math.abs(st.lat) <= edge - course.gutterWidth) return null;
  const k = course.curvatureAt(st.s);
  if (Math.abs(k) < 1 / 80) return 'outside';
  return Math.sign(st.lat) === Math.sign(k) ? 'inside' : 'outside';
}

const MAX_FRAME = 0.1; // タブ復帰などで dt が巨大でも、ここまでしか進めない
const SUB = 1 / 30;

export function stepRunner(st0, input, course, dt) {
  let st = { ...st0 };
  let left = Math.min(Math.max(dt, 0), MAX_FRAME);
  let first = true;
  while (left > 1e-9) {
    const h = Math.min(SUB, left);
    st = substep(st, first ? input : { ...input, tap: false }, course, h);
    first = false;
    left -= h;
  }
  return st;
}

function substep(st, input, course, dt) {
  const p = PARAMS[st.animal];
  const { steer, brace, tap, grab } = input;
  const k = course.curvatureAt(st.s);
  const half = course.width / 2;

  // 溝にいた時刻の記録（溝落としのタイミング猶予）
  st.gutterAgo = inGutter(st, course) === 'inside' ? 0 : st.gutterAgo + dt;

  // --- モード遷移 ---
  if (tap && st.gutterAgo <= p.mizoWindow && st.mode !== 'bump') {
    st.mode = 'mizo';
    st.timer = MIZO_TIME;
  } else if (grab && Math.abs(k) > 1 / 18 && st.mode !== 'bump' && st.mode !== 'mizo') {
    // ゴリラの特技: ガードレールをつかんで回る
    st.mode = 'grab';
    st.timer = GRAB_TIME;
  } else if (st.mode === 'run' && Math.abs(steer) > 0.3 && brace && st.speed > p.topSpeed * 0.5) {
    st.mode = 'drift';
    st.timer = DRIFT_EXIT;
  }
  if (st.mode === 'drift') {
    if (brace) { st.timer = DRIFT_EXIT; st.driftTime = (st.driftTime ?? 0) + dt; }
    else if (st.braceHeld && (st.driftTime ?? 0) >= BOOST_MIN_DRIFT) {
      // ドリフトを放した瞬間: 体を立て直して、ため込んだぶん加速する
      st.boost = BOOST_TIME;
      st.boostPow = Math.min(1, st.driftTime / BOOST_FULL_DRIFT);
      st.mode = 'run';
      st.timer = 0;
      st.driftTime = 0;
    } else st.timer -= dt;
    if (st.mode === 'drift' && st.timer <= 0) { st.mode = 'run'; st.driftTime = 0; }
  } else if (st.mode === 'mizo' || st.mode === 'bump' || st.mode === 'grab') {
    st.timer -= dt;
    if (st.timer <= 0) st.mode = 'run';
  }

  // --- 速度 ---
  if (st.mode === 'mizo') {
    // 溝に足を引っかけている間は速度を落とさず、加速も続く
    const room = p.topSpeed - st.speed;
    st.speed += p.accel * dt * Math.min(1, Math.max(room, 0) / 2);
  } else if (st.mode === 'grab') {
    st.speed = Math.max(st.speed * GRAB_KEEP ** dt, MIN_SPEED * 2);
  } else if (st.mode === 'run' && brace) {
    // 踏ん張り＝ブレーキ（ドリフトに入らないときは、曲がっていても減速する）
    st.speed -= p.braceBrake * dt;
  } else if (st.mode === 'drift') {
    // 横すべりで速さが落ちる。踏ん張っている間はさらに減速（ドリフトでスピードを殺す）
    st.speed -= ((1 - p.driftGrip) * 6 + (brace ? p.braceBrake * 0.4 : 0)) * dt;
  } else {
    // 曲がっている間は加速がにぶる（4本足で踏ん張りながら曲がるので）
    const room = p.topSpeed - st.speed;
    st.speed += p.accel * Math.max(0, 1 - Math.abs(steer)) * dt * Math.min(1, Math.max(room, 0) / 2);
  }
  // ドリフト明けの加速
  let cap = p.topSpeed;
  if ((st.boost ?? 0) > 0) {
    st.speed += BOOST_ACCEL * st.boostPow * dt;
    st.boost -= dt;
    cap = p.topSpeed * BOOST_CAP;
  } else if (st.speed > p.topSpeed) {
    st.speed = Math.max(p.topSpeed, st.speed - 3 * dt); // 最高速より速いぶんは、ゆっくり戻る
    cap = st.speed;
  }
  st.speed = Math.min(Math.max(st.speed, st.mode === 'bump' ? MIN_SPEED : 0), cap);
  st.braceHeld = !!brace;

  // --- 旋回 ---
  const v = Math.max(st.speed, 1);
  const roadTurn = k * v; // 道に沿うのに必要な旋回 rad/s
  let omega;
  if (st.mode === 'mizo' || st.mode === 'grab') {
    // 溝（またはつかんだガードレール）が体をカーブに沿って導く：グリップの限界を超えて道に沿って曲がれる
    const needed = (k * v) / Math.max(0.3, 1 - k * st.lat);
    omega = needed - st.yaw * 4 * p.mizoYawBoost;
  } else {
    omega = steer * p.turnRate;
    const bonus = st.mode === 'drift' ? DRIFT_TURN_BONUS : 1;
    const limit = (p.grip * LATERAL_G * bonus) / v;
    // 曲がれる限界より強く曲がろうとすると、足がすべって速さが落ちる（そのぶん次は曲がりやすい）
    if (Math.abs(omega) > limit && st.mode === 'run') st.speed -= Math.min(1, Math.abs(omega) / limit - 1) * 6 * dt;
    omega = Math.max(-limit, Math.min(limit, omega));
  }
  const dsdt = (v * Math.cos(st.yaw)) / Math.max(0.3, 1 - k * st.lat);
  st.yaw += (omega - k * dsdt) * dt;
  st.yaw = Math.max(-1.4, Math.min(1.4, st.yaw));

  // 見た目の横滑り角
  const slipTarget = st.mode === 'drift' ? steer * 0.55 + Math.sign(steer || st.slip) * 0.15 : st.mode === 'mizo' ? steer * 0.2 : 0;
  st.slip += (slipTarget - st.slip) * Math.min(1, dt * 6);

  // --- 位置 ---
  st.s += ((st.speed * Math.cos(st.yaw)) / Math.max(0.3, 1 - k * st.lat)) * dt;
  st.lat += st.speed * Math.sin(st.yaw) * dt;
  if (st.mode === 'grab') {
    // ガードレールをつかんでいるので、外側の端に寄る
    const g = half - 0.6;
    st.lat += (-Math.sign(k) * g - st.lat) * Math.min(1, dt * 3);
  }
  if (st.mode === 'mizo') {
    // 溝の中に足を保つ
    const g = half - course.gutterWidth / 2;
    const side = Math.sign(st.lat) || Math.sign(k) || 1;
    st.lat += (side * g - st.lat) * Math.min(1, dt * 8);
    st.lat = Math.max(-g, Math.min(g, st.lat));
  }

  // --- 壁 ---
  if (Math.abs(st.lat) > half) {
    // 当たる角度が浅いほど、速さは落ちない（かすっただけなら 0.9 倍、正面からなら 0.5 倍）
    const into = Math.min(1, Math.abs(Math.sin(st.yaw)) / 0.6);
    st.lat = Math.sign(st.lat) * (half - 0.05);
    st.speed = Math.max(st.speed * (0.9 - 0.4 * into), MIN_SPEED);
    st.yaw *= 0.3;
    st.slip *= 0.3;
    st.mode = 'bump';
    st.timer = BUMP_TIME;
  }

  if (st.s >= course.length) {
    st.s = course.length;
    st.finished = true;
  }
  st.s = Math.max(0, st.s);
  return st;
}
