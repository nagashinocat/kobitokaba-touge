import { test, expect } from 'vitest';
import { STORIES, typed, CPS } from '../src/story/stories.js';
import { COURSES } from '../src/courses.js';

test('5つの峠すべてに、勝負の前の会話がある（ヌシとコビトカバが交互に話す）', () => {
  for (const c of COURSES) {
    const s = STORIES[c.id];
    expect(s?.before?.length, c.id).toBeGreaterThanOrEqual(4);
    const who = new Set(s.before.map((l) => l.who));
    expect(who).toEqual(new Set(['rival', 'player']));
    for (const l of s.before) expect(l.text.length).toBeGreaterThan(0);
    expect(s.win?.length, c.id).toBeGreaterThanOrEqual(1); // 勝ったあとのひとこと
  }
});

test('文字が1文字ずつ出る（1秒に CPS 文字）', () => {
  expect(typed('こんにちは', 0)).toBe('');
  expect(typed('こんにちは', 2 / CPS)).toBe('こん');
  expect(typed('こんにちは', 99)).toBe('こんにちは');
});
