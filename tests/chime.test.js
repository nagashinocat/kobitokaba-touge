import { test, expect } from 'vitest';
import { chimeTick, CHIME_ON, CHIME_OFF, CHIME_EVERY } from '../src/ui/chime.js';
import { PARAMS } from '../src/sim/params.js';

test('コビトカバの最高速は約110km/h', () => {
  expect(PARAMS.kobitokaba.topSpeed * 3.6).toBeGreaterThan(108);
  expect(PARAMS.kobitokaba.topSpeed * 3.6).toBeLessThan(112);
});

test('100km/hを超えたらキンコンが鳴り、超えている間はくり返し、下がったら止まる', () => {
  expect(CHIME_ON).toBe(100);
  let s = null, rings = [];
  const feed = (kmh, t) => { const r = chimeTick(kmh, s, t); s = r.next; if (r.ring) rings.push(t); };
  feed(95, 0); feed(99, 0.5);
  expect(rings).toEqual([]);
  feed(101, 1.0);
  expect(rings).toEqual([1.0]);
  feed(103, 1.5); feed(104, 1.0 + CHIME_EVERY);
  expect(rings).toEqual([1.0, 1.0 + CHIME_EVERY]);
  feed(98.5, 3); // ちょっと下がっても（ゆとり）鳴り続ける
  feed(CHIME_OFF - 1, 3.5); feed(CHIME_OFF - 1, 6);
  expect(rings.length).toBe(2);
  feed(101, 7); // また超えたらすぐ鳴る
  expect(rings.at(-1)).toBe(7);
});
