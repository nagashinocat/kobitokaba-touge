// 峠とヌシの一覧（この順番で解放していく）
import hakone from './course/data/hakone.json';
import akagi from './course/data/akagi.json';
import irohazaka from './course/data/irohazaka.json';
import usui from './course/data/usui.json';
import haruna from './course/data/haruna.json';

export const COURSES = [
  { id: 'hakone', data: hakone, rival: 'rhino', label: 'サイ', skill: 0.9, abilities: {},
    intro: '直線の突進は最速。曲がるのは下手。<br>コーナーで抜け。', theme: 'hakone', landmarks: [] },
  { id: 'akagi', data: akagi, rival: 'giraffe', label: 'キリン', skill: 0.93, abilities: {},
    intro: '長い脚の大きな歩幅で、高速コーナーは無敵。<br>でも急なカーブでは首が振られてもたつく。', theme: 'akagi', landmarks: [] },
  { id: 'irohazaka', data: irohazaka, rival: 'gorilla', label: 'ゴリラ', skill: 0.95, abilities: { grab: true },
    intro: 'ヘアピンでガードレールを腕でつかみ、<br>ぐるんと回ってくる。', theme: 'irohazaka', landmarks: ['iroha-signs', 'autumn'] },
  { id: 'usui', data: usui, rival: 'panda', label: 'パンダ', skill: 0.9, abilities: { mizo: true },
    intro: 'のんびりして見えるが、<br>実は溝落としの名手。', theme: 'usui', landmarks: ['megane-bridge'] },
  { id: 'haruna', data: haruna, rival: 'kaba', label: 'カバ', skill: 0.91, abilities: { mizo: true },
    intro: '峠の伝説。大きな本家のカバ。<br>同じカバ同士、最後の勝負。', theme: 'haruna', landmarks: ['lake'] },
  // 5つの峠をすべて制すると現れる、伝説の夜編
  { id: 'legend', data: { ...haruna, sub: '伝説の夜' }, rival: 'legend', label: '白黒のカバ', skill: 0.92, abilities: { mizo: true }, secret: true,
    intro: '満月の夜にだけ現れる、白黒のコビトカバ。<br>誰も、その背中しか見たことがない。', theme: 'legend', landmarks: ['lake'], fog: [10, 90] },
];

export const courseById = (id) => COURSES.find((c) => c.id === id);
