// 先行・後追いの2本勝負。数値は Claude の判断（設計書 5.1）。
export const OVERTAKE_SECONDS = 2.0; // 後追いが前に出続けたら勝ち
export const LEAD_SECONDS = 3.0; // 先行がゴールでこれだけ離していたら勝ち
export const START_GAP = 8; // 先行は 8m 前から出る

export function createBattle() {
  return { set: 1, run: 0, leader: 'rival', results: [], phase: 'ready', winner: null, overtake: 0, lastGap: 0 };
}

/** 次の1本を始める（1本目→2本目、同点なら次の組の1本目） */
export function startRun(b0) {
  const b = { ...b0, results: [...b0.results], overtake: 0, phase: 'running' };
  if (b.run >= 2) { b.set += 1; b.run = 0; b.results = []; }
  b.run += 1;
  b.leader = b.run === 1 ? 'rival' : 'player';
  return b;
}

/**
 * 1フレームぶんの判定。o: {leaderS, followerS, followerSpeed, leaderDone?, followerDone?}
 * 返り値の lastGap は「先行が何秒前にいるか」（表示用、負なら後追いが前）
 */
export function judgeTick(b0, o, dt) {
  if (b0.phase !== 'running') return b0;
  const b = { ...b0 };
  const follower = b.leader === 'rival' ? 'player' : 'rival';
  const gapSec = (o.leaderS - o.followerS) / Math.max(o.followerSpeed ?? 0, 5);
  b.lastGap = gapSec;
  const step = Math.min(dt, 0.1);
  b.overtake = o.followerS > o.leaderS ? b.overtake + step : 0;

  let result = null;
  if (b.overtake >= OVERTAKE_SECONDS - 1e-9) result = follower;
  else if (o.followerDone && !o.leaderDone) result = follower;
  else if (o.leaderDone) result = gapSec >= LEAD_SECONDS - 1e-9 ? b.leader : 'draw';
  if (!result) return b;
  return finishRun(b, result);
}

function finishRun(b, result) {
  b.results = [...b.results, result];
  if (b.run < 2) { b.phase = 'runEnd'; return b; }
  const p = b.results.filter((r) => r === 'player').length;
  const r = b.results.filter((r) => r === 'rival').length;
  if (p === r) { b.phase = 'runEnd'; b.winner = null; return b; }
  b.phase = 'done';
  b.winner = p > r ? 'player' : 'rival';
  return b;
}
