// 速度警告のキンコン: 100km/h を超えたら鳴り、超えている間はくり返す（少し下がっても止めない）
export const CHIME_ON = 100;
export const CHIME_OFF = 97;
export const CHIME_EVERY = 1.1; // 秒

export function chimeTick(kmh, prev, t) {
  const on = prev?.on ? kmh >= CHIME_OFF : kmh >= CHIME_ON;
  if (!on) return { ring: false, next: { on: false, last: -Infinity } };
  const due = !prev?.on || t - prev.last >= CHIME_EVERY - 1e-9;
  return { ring: due, next: { on: true, last: due ? t : prev.last } };
}
