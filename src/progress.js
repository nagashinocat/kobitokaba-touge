// 峠の解放状況（ブラウザに保存）。保存できない環境でも例外を出さない。
export const KEY = 'kobitokaba-touge:progress';

/** current: いま覚えている解放状況（保存できない環境でも、その場では忘れないように合わせる） */
export function loadProgress(storage, current = null) {
  let saved = [];
  try {
    const raw = storage?.getItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    saved = Array.isArray(v?.cleared) ? v.cleared.filter((x) => typeof x === 'string') : [];
  } catch { /* 読めなければ空 */ }
  const cleared = [...(current?.cleared ?? [])];
  for (const id of saved) if (!cleared.includes(id)) cleared.push(id);
  return { cleared };
}

export function saveCleared(storage, id, current = null) {
  const p = loadProgress(storage, current);
  if (!p.cleared.includes(id)) p.cleared.push(id);
  try { storage?.setItem(KEY, JSON.stringify(p)); } catch { /* 保存できなくても続ける */ }
  return p;
}

/** ids: 峠の id の並び。index 0 は常に解放、それ以外は1つ前を倒していれば解放 */
export function isUnlocked(progress, ids, index) {
  if (index === 0) return true;
  return progress.cleared.includes(ids[index - 1]);
}

// ちょっとした目印（あそびかたを見た、など）
export function loadFlag(storage, name) {
  try { return storage?.getItem(`${KEY}:${name}`) === '1'; } catch { return false; }
}
export function saveFlag(storage, name) {
  try { storage?.setItem(`${KEY}:${name}`, '1'); } catch { /* 保存できなくても続ける */ }
}

// タイムアタックの自己ベスト（秒）
export function loadBest(storage, id) {
  try { const v = Number(storage?.getItem(`${KEY}:best:${id}`)); return Number.isFinite(v) && v > 0 ? v : null; } catch { return null; }
}
/** 速ければ保存して true */
export function saveBest(storage, id, sec) {
  const prev = loadBest(storage, id);
  if (prev !== null && prev <= sec) return false;
  try { storage?.setItem(`${KEY}:best:${id}`, String(sec)); } catch { /* 保存できなくても続ける */ }
  return true;
}
