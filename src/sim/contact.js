// 2匹の体のぶつかり。重なったら横に押し分け、後ろの者は前の者より速く進めない（ラインで守れる）。
export const CONTACT_S = 1.5;
export const CONTACT_LAT = 1.2;

export function resolveContact(a, b, halfWidth = 3) {
  const ds = a.s - b.s, dl = a.lat - b.lat;
  if (Math.abs(ds) >= CONTACT_S || Math.abs(dl) >= CONTACT_LAT) return [a, b];
  const front = ds >= 0 ? { ...a } : { ...b };
  const back = ds >= 0 ? { ...b } : { ...a };
  // 横に押し分ける（重なりの半分ずつ）。道の端なら反対側へ寄せる
  const dir = Math.sign(front.lat - back.lat) || 1;
  const push = (CONTACT_LAT - Math.abs(front.lat - back.lat)) / 2;
  const lim = halfWidth - 0.05;
  front.lat += dir * push;
  back.lat -= dir * push;
  for (const r of [front, back]) {
    if (r.lat > lim) { const over = r.lat - lim; front.lat -= over; back.lat -= over; }
    if (r.lat < -lim) { const over = -lim - r.lat; front.lat += over; back.lat += over; }
  }
  front.lat = Math.max(-lim, Math.min(lim, front.lat));
  back.lat = Math.max(-lim, Math.min(lim, back.lat));
  // 押し分けきれない（端で重なる）ときは、後ろを下げる
  if (Math.abs(front.lat - back.lat) < CONTACT_LAT - 1e-6) back.s = Math.min(back.s, front.s - CONTACT_S);
  back.speed = Math.min(back.speed, front.speed);
  back.s = Math.min(back.s, front.s);
  return ds >= 0 ? [front, back] : [back, front];
}
