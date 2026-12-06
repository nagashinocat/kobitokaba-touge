import { test, expect } from 'vitest';
import { reduceTouches, BRACE_ZONE } from '../src/input/controls.js';

const W = 390, H = 844;
const L = { id: 1, x: 50, y: 300 }, R = { id: 2, x: 340, y: 300 };
const B = { id: 3, x: W / 2, y: H - 60 };

function seq(frames) {
  let prev = null, out = [];
  frames.forEach((touches, i) => {
    const r = reduceTouches(touches, W, H, prev, i / 60);
    prev = r.next;
    out.push(r);
  });
  return out;
}

test('踏ん張りボタンは画面下25%の中央40%', () => {
  expect(BRACE_ZONE).toEqual({ top: 0.75, left: 0.3, right: 0.7 });
});

test('左だけ → steer 1(左)、右だけ → -1', () => {
  expect(reduceTouches([L], W, H, null, 0).steer).toBe(1);
  expect(reduceTouches([R], W, H, null, 0).steer).toBe(-1);
});

test('左右同時押し → steer 0', () => {
  expect(reduceTouches([L, R], W, H, null, 0).steer).toBe(0);
});

test('ボタン+右 → steer -1 & brace', () => {
  const r = reduceTouches([B, R], W, H, null, 0);
  expect(r.steer).toBe(-1);
  expect(r.brace).toBe(true);
});

test('全部離す → steer 0 & brace false', () => {
  const [, r] = seq([[B, L], []]);
  expect(r.steer).toBe(0);
  expect(r.brace).toBe(false);
  expect(r.tap).toBe(false);
});

test('踏ん張りを押した瞬間だけ tap が true（押しっぱなしでも1回）', () => {
  const rs = seq([[], [B], [B], [B], [], [B]]);
  expect(rs.map((r) => r.tap)).toEqual([false, true, false, false, false, true]);
});

test('指がボタンから外へすべり出たら brace は解除', () => {
  const rs = seq([[B], [{ ...B, y: 300 }]]);
  expect(rs[1].brace).toBe(false);
});
