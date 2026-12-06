import { test, expect } from 'vitest';
import { formatTime, shareText, xShareUrl, SHARE_URL } from '../src/timeattack.js';
import { loadBest, saveBest } from '../src/progress.js';

function mem() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; }
const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };

test('タイムの表示: 分\'秒"100分の1秒', () => {
  expect(formatTime(83.456)).toBe('1\'23"45');
  expect(formatTime(5.009)).toBe('0\'05"00');
  expect(formatTime(0)).toBe('0\'00"00');
});

test('自己ベストは速いときだけ更新され、峠ごとに覚える', () => {
  const s = mem();
  expect(loadBest(s, 'hakone')).toBeNull();
  expect(saveBest(s, 'hakone', 80.5)).toBe(true);
  expect(saveBest(s, 'hakone', 81)).toBe(false);
  expect(saveBest(s, 'hakone', 79.2)).toBe(true);
  expect(loadBest(s, 'hakone')).toBeCloseTo(79.2, 5);
  expect(loadBest(s, 'akagi')).toBeNull();
  expect(() => saveBest(broken, 'hakone', 70)).not.toThrow();
  expect(loadBest(broken, 'hakone')).toBeNull();
});

test('シェアの文: 峠・タイム・自己ベスト・ハッシュタグ・リンク', () => {
  const t = shareText({ name: '箱根', sub: '旧道・七曲り' }, 83.456, true);
  expect(t).toContain('箱根');
  expect(t).toContain('1\'23"45');
  expect(t).toContain('自己ベスト');
  expect(t).toContain('#頭文字動物');
  expect(t).toContain(SHARE_URL);
  expect(shareText({ name: '箱根', sub: '' }, 90, false)).not.toContain('自己ベスト');
});

test('X に投稿するリンク', () => {
  const u = xShareUrl('a b&c');
  expect(u.startsWith('https://x.com/intent/post?text=')).toBe(true);
  expect(decodeURIComponent(u.split('text=')[1])).toBe('a b&c');
});
