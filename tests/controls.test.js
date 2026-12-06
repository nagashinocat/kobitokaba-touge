import { test, expect } from 'vitest';
import { reduceTouches, BRACE_ZONE, STICK_RADIUS } from '../src/input/controls.js';

const W = 390, H = 844;
const R = STICK_RADIUS(W, H);
const B = { id: 9, x: W / 2, y: H - 60 };

function seq(frames, keys = []) {
  let prev = null;
  return frames.map((touches, i) => {
    const r = reduceTouches(touches, W, H, prev, i / 60, keys[i] ?? 0);
    prev = r.next;
    return r;
  });
}

test('踏ん張りボタンは画面下25%の中央40%、スティックの半径は画面の短い辺の16%', () => {
  expect(BRACE_ZONE).toEqual({ top: 0.75, left: 0.3, right: 0.7 });
  expect(R).toBeCloseTo(390 * 0.16, 5);
});

test('どこを触ってもそこがスティックの中心になり、左へずらすと左(+)、右へずらすと右(-)', () => {
  const rs = seq([[{ id: 1, x: 300, y: 200 }], [{ id: 1, x: 300 - R, y: 210 }], [{ id: 1, x: 300 + R / 2, y: 200 }]]);
  expect(rs[0].steer).toBe(0);
  expect(rs[0].stick).toEqual({ ox: 300, oy: 200, x: 300, y: 200 });
  expect(rs[1].steer).toBeCloseTo(1, 5);
  expect(rs[2].steer).toBeCloseTo(-0.5, 1);
});

test('半径より遠くへずらしても ±1 まで。中心付近は 0（遊び）', () => {
  const rs = seq([[{ id: 1, x: 100, y: 400 }], [{ id: 1, x: 100 - R * 3, y: 400 }], [{ id: 1, x: 100 + R * 0.05, y: 400 }]]);
  expect(rs[1].steer).toBe(1);
  expect(rs[2].steer).toBe(0);
});

test('スティックとボタンを同時に使える。踏ん張りを押した瞬間だけ tap', () => {
  const S = (x) => ({ id: 1, x, y: 300 });
  const rs = seq([[S(200)], [S(200 + R), B], [S(200 + R), B], [S(200 + R)]]);
  expect(rs[1].steer).toBeCloseTo(-1, 5);
  expect(rs[1].brace).toBe(true);
  expect(rs.map((r) => r.tap)).toEqual([false, true, false, false]);
});

test('ボタンから始めた指はスティックにならない', () => {
  const rs = seq([[B], [{ ...B, x: B.x + 100 }]]);
  expect(rs[1].stick).toBeNull();
  expect(rs[1].steer).toBe(0);
});

test('指を離すとスティックは消えて 0。次に触った場所が新しい中心', () => {
  const rs = seq([[{ id: 1, x: 100, y: 300 }], [{ id: 1, x: 100 - R, y: 300 }], [], [{ id: 2, x: 250, y: 500 }]]);
  expect(rs[2].steer).toBe(0);
  expect(rs[2].stick).toBeNull();
  expect(rs[3].stick).toEqual({ ox: 250, oy: 500, x: 250, y: 500 });
  expect(rs[3].steer).toBe(0);
});

test('キーボードの左右も使える（指がないとき）', () => {
  const rs = seq([[], []], [1, -1]);
  expect(rs[0].steer).toBe(1);
  expect(rs[1].steer).toBe(-1);
});
