// 峠の解放状況（ブラウザに保存）。保存できない環境でも例外を出さない。
export const KEY = 'kobitokaba-touge:progress';

export function loadProgress(storage) {
  try {
    const raw = storage?.getItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    return { cleared: Array.isArray(v?.cleared) ? v.cleared.filter((x) => typeof x === 'string') : [] };
  } catch {
    return { cleared: [] };
  }
}

export function saveCleared(storage, id) {
  const p = loadProgress(storage);
  if (!p.cleared.includes(id)) p.cleared.push(id);
  try { storage?.setItem(KEY, JSON.stringify(p)); } catch { /* 保存できなくても続ける */ }
  return p;
}

/** ids: 峠の id の並び。index 0 は常に解放、それ以外は1つ前を倒していれば解放 */
export function isUnlocked(progress, ids, index) {
  if (index === 0) return true;
  return progress.cleared.includes(ids[index - 1]);
}
