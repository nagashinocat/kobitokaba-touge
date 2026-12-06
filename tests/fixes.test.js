import { test, expect, vi } from 'vitest';
import { resumeAction } from '../src/flow.js';
import { resolveContact } from '../src/sim/contact.js';
import { createRunner } from '../src/sim/runner.js';
import { createAudio } from '../src/audio/eurobeat.js';

test('画面に戻ったとき、走行中・カウント中なら「再開」画面を出す', () => {
  expect(resumeAction('running')).toBe('askResume');
  expect(resumeAction('count')).toBe('askResume');
  expect(resumeAction('title')).toBe('continue');
  expect(resumeAction('result')).toBe('continue');
});

test('重なった2匹は横に押し分けられ、後ろは前を突き抜けない', () => {
  const front = { ...createRunner('kobitokaba', 100, 0.2), speed: 15 };
  const back = { ...createRunner('rhino', 99.5, 0), speed: 20 };
  const [a, b] = resolveContact(front, back);
  const apart = Math.abs(a.s - b.s) >= 1.5 || Math.abs(a.lat - b.lat) >= 1.2 - 1e-9;
  expect(apart).toBe(true);
  expect(b.speed).toBeLessThanOrEqual(a.speed);
  expect(b.s).toBeLessThanOrEqual(a.s);
});

test('離れていれば何も変えない', () => {
  const a = { ...createRunner('kobitokaba', 100, 2), speed: 15 };
  const b = { ...createRunner('rhino', 99.5, -1), speed: 20 };
  const [a2, b2] = resolveContact(a, b);
  expect(a2).toEqual(a);
  expect(b2).toEqual(b);
});

test('押し分けても道幅の外に出ない', () => {
  const a = { ...createRunner('kobitokaba', 100, 2.9), speed: 15 };
  const b = { ...createRunner('rhino', 99.5, 2.8), speed: 20 };
  const [a2, b2] = resolveContact(a, b, 3);
  expect(Math.abs(a2.lat)).toBeLessThanOrEqual(3);
  expect(Math.abs(b2.lat)).toBeLessThanOrEqual(3);
});

function fakeAC(state, resumeOk) {
  return class {
    constructor() { this.state = state; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
    resume() { if (resumeOk) { this.state = 'running'; return Promise.resolve(); } return Promise.reject(new Error('not allowed')); }
    suspend() { return Promise.resolve(); }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {} }; }
    createDelay() { return { delayTime: { value: 0 }, connect() {} }; }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
  };
}

test('iPhone で音が止められたあと、needsUnlock が true になり unlock で戻る', async () => {
  globalThis.window = { AudioContext: fakeAC('interrupted', false) };
  const audio = createAudio();
  await audio.unlock(); // resume が拒否されても投げない
  expect(audio.needsUnlock()).toBe(true);
  globalThis.window = { AudioContext: fakeAC('suspended', true) };
  const audio2 = createAudio();
  await audio2.unlock();
  expect(audio2.needsUnlock()).toBe(false);
  expect(() => audio2.resume()).not.toThrow();
  delete globalThis.window;
});
