import { test, expect } from 'vitest';
import { loadProgress, saveCleared, isUnlocked, KEY } from '../src/progress.js';

function mem() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; }
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

test('最初は最初の峠だけ解放', () => {
  const p = loadProgress(mem());
  expect(p.cleared).toEqual([]);
  expect(isUnlocked(p, ['hakone', 'akagi'], 0)).toBe(true);
  expect(isUnlocked(p, ['hakone', 'akagi'], 1)).toBe(false);
});

test('勝つと次が解放され、保存される', () => {
  const s = mem();
  saveCleared(s, 'hakone');
  const p = loadProgress(s);
  expect(p.cleared).toEqual(['hakone']);
  expect(isUnlocked(p, ['hakone', 'akagi', 'irohazaka'], 1)).toBe(true);
  expect(isUnlocked(p, ['hakone', 'akagi', 'irohazaka'], 2)).toBe(false);
  saveCleared(s, 'hakone');
  expect(loadProgress(s).cleared).toEqual(['hakone']); // 重複しない
  expect(s.getItem(KEY)).toContain('hakone');
});

test('保存できないブラウザでもエラーにならず、最初の峠は遊べる', () => {
  const p = loadProgress(broken);
  expect(p.cleared).toEqual([]);
  expect(() => saveCleared(broken, 'hakone')).not.toThrow();
  expect(isUnlocked(p, ['hakone'], 0)).toBe(true);
  expect(loadProgress(null).cleared).toEqual([]);
});

test('壊れた保存データでも動く', () => {
  const s = mem();
  s.setItem(KEY, '{oops');
  expect(loadProgress(s).cleared).toEqual([]);
});

import { loadFlag, saveFlag } from '../src/progress.js';
test('あそびかたを見たかどうかを覚える（保存できなくてもエラーにならない）', () => {
  const s = mem();
  expect(loadFlag(s, 'howto')).toBe(false);
  saveFlag(s, 'howto');
  expect(loadFlag(s, 'howto')).toBe(true);
  expect(loadFlag(broken, 'howto')).toBe(false);
  expect(() => saveFlag(broken, 'howto')).not.toThrow();
});
