import { PARAMS, LATERAL_G } from './params.js';
import { inGutter } from './runner.js';

// ライバルの入力。先読みした曲率から、アウト・イン・アウトの目標ラインへ向かう。
// skill: 1 で限界まで攻める、小さいほど早めにブレーキ。
const accs = new Map();
/** 新しい勝負の前に呼ぶ（ハンドルの細かい押し引きの記憶を消す） */
export function resetAi() { accs.clear(); }

export function rivalInput(st, course, skill = 0.85, abilities = {}) {
  const p = PARAMS[st.animal];
  const half = course.width / 2;
  const v = Math.max(st.speed, 1);
  const look = 8 + v * 0.6;

  // 目標ライン: 近くのカーブの内側へ寄る（曲率が強いほど内側）
  const kNear = course.curvatureAt(st.s + 3);
  const kFar = course.curvatureAt(st.s + look);
  const inside = (k) => Math.sign(k) * Math.min(1, Math.abs(k) * 25) * (half - 1.4);
  // 入口では外、頂点では内
  let targetLat = Math.abs(kNear) > 1 / 60 ? inside(kNear) : -inside(kFar) * 0.7;
  // 溝落としの名手: きついカーブでは内側の溝をねらう
  const kMizo = Math.abs(kNear) > 1 / 25 ? kNear : Math.abs(kFar) > 1 / 25 ? kFar : 0;
  if (abilities.mizo && kMizo) targetLat = Math.sign(kMizo) * (half - course.gutterWidth / 2);

  // 追従: 目標点へ向かう角度に yaw を合わせる。必要な旋回 = 道の曲がり＋ずれの修正。
  const L = Math.max(7, v * 0.55);
  const want = Math.atan2(targetLat - st.lat, L);
  const kHere = course.curvatureAt(st.s);
  const omega = (kHere * v) / Math.max(0.3, 1 - kHere * st.lat) + (want - st.yaw) * 3;
  // ボタンは -1/0/1 しかないので、細かく押したり離したりして平均を合わせる
  // 1回押したときに実際に曲がれる量（ハンドルの効きと横グリップの小さいほう）で割る
  const bonus = st.mode === 'drift' ? 1.5 : 1;
  const omegaMax = Math.min(p.turnRate, (p.grip * LATERAL_G * bonus) / v);
  const acc = (accs.get(st.animal) ?? 0) + Math.max(-1, Math.min(1, omega / omegaMax));
  let steer = Math.max(-1, Math.min(1, Math.round(acc)));
  accs.set(st.animal, acc - steer);

  // 速度: 先のカーブで曲がれる速さを超えていたら踏ん張って減速
  let brace = false;
  // 溝落とし中は溝が曲げてくれるので減速しない
  if (st.mode === 'mizo') return finish(0, false);
  for (let d = 4; d <= look + v * 1.2; d += 4) {
    const k = Math.abs(course.curvatureAt(st.s + d));
    if (k < 1e-3) continue;
    // 曲がれる速さ: 横グリップの限界と、ハンドルの効きの限界の小さいほう
    let vmax = Math.min(Math.sqrt((p.grip * LATERAL_G) / k), (p.turnRate * 0.95) / k) * skill;
    if (abilities.grab && k > 1 / 18) vmax *= 1.2; // つかんで回れる
    const brakeDist = (v * v - vmax * vmax) / (2 * p.braceBrake);
    if (v > vmax && brakeDist >= d - 4) { brace = true; break; }
  }
  // カーブの手前ではまっすぐ踏ん張って減速、カーブの中では曲がりながら踏ん張る＝ドリフト
  if (brace && Math.abs(kHere) < 1 / 60) steer = 0;
  return finish(steer, brace);

  function finish(steer, brace) {
    const tap = !!abilities.mizo && st.mode !== 'mizo' && inGutter(st, course) === 'inside';
    const grab = !!abilities.grab && Math.abs(kHere) > 1 / 18;
    return { steer, brace, tap, grab };
  }
}
