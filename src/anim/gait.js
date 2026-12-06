// 動物ごとの走り方（研究にもとづく）。phases は1歩の中で各脚が地面に着く時刻（0〜1）。
// - カバ: どの速さでもトロット（対角の脚がいっしょ）。最高速では1歩の約15%、宙に浮く
//   （Hutchinson & Pringle 2024, PeerJ）
// - サイ: 大型の有蹄類らしい横型ギャロップ（後ろ左→後ろ右→前左→前右、空中が1回）
// - キリン: 回転型ギャロップ（後ろ左→後ろ右→前右→前左）。首を体の上下と逆に大きく振る
//   （Basu ほか 2019, PeerJ）
// - ゴリラ: ナックルウォークから、急ぐと前後の脚をそろえて跳ねるように走る
// - パンダ（このモデルは人型）: 人の走り。脚は交互、腕は反対の脚と一緒に振る
import { PARAMS } from '../sim/params.js';

export const GAITS = {
  kobitokaba: { kind: 'trot', base: 3.2, duty: 0.42, air: 0.15, swing: 0.75, knee: 1.1, bounces: 2, bob: 0.07, pitch: 0.04, phases: { fl: 0, br: 0, fr: 0.5, bl: 0.5 } },
  kaba: { kind: 'trot', base: 2.6, duty: 0.42, air: 0.15, swing: 0.7, knee: 1.0, bounces: 2, bob: 0.06, pitch: 0.04, phases: { fl: 0, br: 0, fr: 0.5, bl: 0.5 } },
  rhino: { kind: 'transverse', base: 2.4, duty: 0.32, air: 0.2, swing: 0.85, knee: 1.2, bounces: 1, bob: 0.06, pitch: 0.09, phases: { bl: 0, br: 0.1, fl: 0.4, fr: 0.5 } },
  giraffe: { kind: 'rotary', base: 1.7, duty: 0.36, air: 0.08, swing: 0.7, knee: 1.0, bounces: 1, bob: 0.04, pitch: 0.08, neck: 0.35, phases: { bl: 0, br: 0.08, fr: 0.45, fl: 0.55 } },
  gorilla: { kind: 'bound', base: 2.7, duty: 0.38, air: 0.12, swing: 0.8, knee: 0.9, bounces: 1, bob: 0.08, pitch: 0.12, phases: { bl: 0, br: 0.06, fl: 0.45, fr: 0.52 } },
  panda: { kind: 'biped', base: 3.0, duty: 0.38, air: 0.2, swing: 0.7, knee: 1.3, bounces: 2, bob: 0.06, pitch: 0.03, phases: { bl: 0, br: 0.5, fl: 0.5, fr: 0 } },
};

const topOf = (name) => PARAMS[name]?.topSpeed ?? 22;

/** 1秒あたりの歩数（速いほど少し増え、主に歩幅で速くなる） */
export function strideFreq(name, speed) {
  const g = GAITS[name] ?? GAITS.kobitokaba;
  return g.base * (0.55 + 0.45 * Math.min(1, Math.max(0, speed) / topOf(name)));
}

/** 宙に浮いている時間の割合（最高速の7割から増える） */
export function airborne(name, speed) {
  const g = GAITS[name] ?? GAITS.kobitokaba;
  const k = Math.min(1, Math.max(0, (speed / topOf(name) - 0.7) / 0.3));
  return g.air * k;
}

/** 1本の脚の姿勢。phase 0〜1、duty は接地している割合。angle は前が +、knee は 0〜1 */
export function legPose(phase, duty) {
  const p = ((phase % 1) + 1) % 1;
  if (p < duty) return { angle: 1 - (2 * p) / duty, knee: 0 }; // 接地: 前→後ろへ押す
  const u = (p - duty) / (1 - duty); // 振り出し: 後ろ→前、膝をたたむ
  const s = u * u * (3 - 2 * u);
  return { angle: -1 + 2 * s, knee: Math.sin(Math.PI * u) };
}
