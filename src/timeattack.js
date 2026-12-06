// タイムアタック: タイムの表示と、シェアの文
// 共有するリンク（GitHub Pages で公開しているページ）
export const SHARE_URL = 'https://nagashinocat.github.io/kobitokaba-touge/';

/** 83.456 → 1'23"45 */
export function formatTime(sec) {
  const cs = Math.floor(Math.max(0, sec) * 100 + 1e-6);
  const m = Math.floor(cs / 6000), s = Math.floor((cs % 6000) / 100), c = cs % 100;
  return `${m}'${String(s).padStart(2, '0')}"${String(c).padStart(2, '0')}`;
}

export function shareText(data, sec, isBest) {
  const where = data.sub ? `${data.name}・${data.sub}` : data.name;
  return `コビトカバで${where}を攻めた！\nタイム ${formatTime(sec)}${isBest ? '（自己ベスト）' : ''}\n#頭文字動物\n${SHARE_URL}`;
}

export const xShareUrl = (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
