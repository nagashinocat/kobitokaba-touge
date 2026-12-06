import { test, expect } from 'vitest';
import { createBattle, judgeTick, startRun, OVERTAKE_SECONDS, LEAD_SECONDS } from '../src/sim/battle.js';

const DT = 1 / 60;
function tick(b, o, secs = DT) {
  for (let t = 0; t < secs - 1e-9; t += DT) b = judgeTick(b, o, DT);
  return b;
}
const running = () => startRun(createBattle());

test('きまりの数値', () => {
  expect(OVERTAKE_SECONDS).toBe(2.0);
  expect(LEAD_SECONDS).toBe(3.0);
});

test('1本目はサイが先行、phase は running', () => {
  const b = running();
  expect(b.run).toBe(1);
  expect(b.leader).toBe('rival');
  expect(b.phase).toBe('running');
});

test('後追いが2秒前に出続けたら後追いの勝ち（その場で終了）', () => {
  let b = tick(running(), { leaderS: 100, followerS: 101, followerSpeed: 20 }, 2.0 + DT);
  expect(b.phase).toBe('runEnd');
  expect(b.results).toEqual(['player']); // 1本目の後追い＝プレイヤー
});

test('1.9秒前に出ただけでは勝ちにならず、下がるとリセット', () => {
  let b = tick(running(), { leaderS: 100, followerS: 101, followerSpeed: 20 }, 1.9);
  b = tick(b, { leaderS: 101, followerS: 100, followerSpeed: 20 }, 0.1);
  b = tick(b, { leaderS: 100, followerS: 101, followerSpeed: 20 }, 1.9);
  expect(b.phase).toBe('running');
});

test('先行がゴールで3秒差なら先行の勝ち、2.9秒なら引き分け', () => {
  // 差 60m・後追い 20m/s = 3.0秒
  let b = tick(running(), { leaderS: 1000, followerS: 940, followerSpeed: 20, leaderDone: true });
  expect(b.results).toEqual(['rival']);
  b = tick(running(), { leaderS: 1000, followerS: 942, followerSpeed: 20, leaderDone: true });
  expect(b.results).toEqual(['draw']);
});

test('後追いが先にゴールしたら後追いの勝ち', () => {
  const b = tick(running(), { leaderS: 990, followerS: 1000, followerSpeed: 20, followerDone: true });
  expect(b.results).toEqual(['player']);
});

test('2本目は前後入れ替え、1勝1分で総合勝ち', () => {
  let b = tick(running(), { leaderS: 100, followerS: 101, followerSpeed: 20 }, 2.1); // 1本目 player 勝ち
  b = startRun(b);
  expect(b.run).toBe(2);
  expect(b.leader).toBe('player');
  b = tick(b, { leaderS: 1000, followerS: 990, followerSpeed: 20, leaderDone: true }); // 0.5秒差 → 引き分け
  expect(b.phase).toBe('done');
  expect(b.winner).toBe('player');
});

test('1勝1敗ならもう1組', () => {
  let b = tick(running(), { leaderS: 1000, followerS: 900, followerSpeed: 20, leaderDone: true }); // rival 勝ち
  b = startRun(b);
  b = tick(b, { leaderS: 1000, followerS: 900, followerSpeed: 20, leaderDone: true }); // player 先行で勝ち
  expect(b.phase).toBe('runEnd');
  expect(b.winner).toBeNull();
  b = startRun(b);
  expect(b.set).toBe(2);
  expect(b.run).toBe(1);
  expect(b.leader).toBe('rival');
});

test('ゲーム時間のジャンプ(dt 大)でも2秒判定を一気に満たさない', () => {
  const b = judgeTick(running(), { leaderS: 100, followerS: 101, followerSpeed: 20 }, 5);
  expect(b.phase).toBe('running');
});
