// あそびかたのページ（絵は SVG で描く）
const phone = (inner) => `<svg viewBox="0 0 320 200" role="img">
  <rect x="100" y="6" width="120" height="188" rx="18" fill="#141a2c" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
  <rect x="108" y="22" width="104" height="156" rx="6" fill="#1d2944"/>
  <path d="M140 178 L160 40 L180 178" fill="#2b2f3a"/><path d="M160 60 L160 70 M160 90 L160 104 M160 128 L160 146" stroke="#ddd" stroke-width="2"/>
  ${inner}</svg>`;
const brace = (on) => `<rect x="134" y="150" width="52" height="22" rx="11" fill="${on ? 'rgba(255,190,80,.6)' : 'rgba(255,190,80,.15)'}" stroke="#ffd890" stroke-width="1.5"/>
  <text x="160" y="165" font-size="9" text-anchor="middle" fill="#ffd890" font-weight="800">踏ん張り</text>`;
const finger = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="rgba(255,220,190,.9)" stroke="#a8724e" stroke-width="1.5"/>`;

export const HOWTO_PAGES = [
  {
    title: 'スティックで曲がる',
    text: '画面のどこを触っても、そこにスティックが出ます。指を左右にずらすと、その向きに曲がります。大きくずらすほど強く曲がります。走るのは自動です。',
    svg: phone(`<circle cx="160" cy="105" r="26" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.5)" stroke-width="2"/>
      <circle cx="140" cy="105" r="11" fill="#fff1d6"/>${finger(140, 118)}
      <path d="M118 80 L104 80 M110 74 L104 80 L110 86" stroke="#ffd36b" stroke-width="3" fill="none"/>
      <path d="M202 80 L216 80 M210 74 L216 80 L210 86" stroke="#ffd36b" stroke-width="3" fill="none"/>${brace(false)}`),
  },
  {
    title: '踏ん張り＝ブレーキ',
    text: 'スティックをまっすぐのまま、下の「踏ん張り」を押すと、前脚で踏ん張ってブレーキがかかります。カーブの手前で速さを落とします。',
    svg: phone(`${brace(true)}${finger(160, 170)}<text x="160" y="80" font-size="13" text-anchor="middle" fill="#fff">ぐっ…</text>`),
  },
  {
    title: '曲がりながら踏ん張る＝ドリフト',
    text: 'スティックを倒したまま「踏ん張り」を押すと、4本足で横すべりしながら曲がるドリフトになります。しばらくドリフトしてから離すと、体を立て直して少し加速します。長くドリフトするほど強く加速します。',
    svg: `<svg viewBox="0 0 320 200" role="img"><path d="M30 190 Q40 60 170 50 Q300 40 300 10" stroke="#3a3c42" stroke-width="60" fill="none"/>
      <path d="M30 190 Q40 60 170 50 Q300 40 300 10" stroke="#ddd" stroke-width="2" stroke-dasharray="10 10" fill="none"/>
      <g transform="translate(120 74) rotate(-35)"><ellipse rx="26" ry="13" fill="#6b5a5e"/><circle cx="24" cy="-2" r="9" fill="#6b5a5e"/></g>
      <path d="M96 100 q-12 8 -24 6 M100 108 q-12 8 -26 8" stroke="#8fe3ff" stroke-width="3" fill="none"/>
      <text x="230" y="120" font-size="22" font-weight="900" font-style="italic" fill="#8fe3ff" text-anchor="middle">ドリフト！</text></svg>`,
  },
  {
    title: '溝落とし',
    text: 'カーブの内側には側溝（フタつきの溝）があります。内側の溝に寄せたところで「踏ん張り」を一瞬押すと、足が溝に引っかかって、速さを落とさずに鋭く曲がれます。タイミングが命です。',
    svg: `<svg viewBox="0 0 320 200" role="img"><path d="M40 200 Q60 40 280 30" stroke="#3a3c42" stroke-width="64" fill="none"/>
      <path d="M68 200 Q86 62 280 58" stroke="#6d6a63" stroke-width="10" fill="none" stroke-dasharray="3 4"/>
      <text x="200" y="96" font-size="12" fill="#ffd36b">← 内側の溝</text>
      <g transform="translate(96 112) rotate(-60)"><ellipse rx="20" ry="10" fill="#6b5a5e"/><circle cx="18" cy="-2" r="7" fill="#6b5a5e"/></g>
      <text x="160" y="170" font-size="22" font-weight="900" font-style="italic" fill="#ffd36b" text-anchor="middle">溝落とし！</text></svg>`,
  },
  {
    title: '先行・後追いの2本勝負',
    text: '1本目はヌシが前、2本目はコビトカバが前を走ります。後追いは相手の前に2秒出続けたら勝ち。先行はゴールで3秒以上はなしたら勝ち。どちらでもなければ引き分けです。後ろから迫られると、左上のミラーにヌシの光る目が映ります。',
    svg: `<svg viewBox="0 0 320 200" role="img"><rect x="20" y="20" width="280" height="160" rx="14" fill="#141a2c"/>
      <path d="M40 150 L280 150" stroke="#555" stroke-width="22"/>
      <circle cx="200" cy="150" r="10" fill="#fff1d6"/><circle cx="120" cy="150" r="10" fill="#ff2a2a"/>
      <circle cx="116" cy="146" r="3" fill="#fff"/><circle cx="124" cy="146" r="3" fill="#fff"/>
      <text x="200" y="128" font-size="13" text-anchor="middle" fill="#fff">先行</text><text x="120" y="128" font-size="13" text-anchor="middle" fill="#fff">後追い</text>
      <text x="160" y="70" font-size="16" text-anchor="middle" fill="#ffd36b" font-weight="800">前に2秒 ／ 3秒はなす</text></svg>`,
  },
];
