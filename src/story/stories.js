// 勝負の前の会話（物語）。who: 'rival' ヌシ / 'player' コビトカバ。face: 表情（顔の窓の色合い）
export const CPS = 28; // 1秒に出る文字数

export const typed = (text, sec) => [...text].slice(0, Math.max(0, Math.floor(sec * CPS + 1e-6))).join('');

export const STORIES = {
  hakone: {
    before: [
      { who: 'rival', text: '見ない顔だな。この七曲りは、オレの角が通る道だ。' },
      { who: 'player', text: '小さいけど、カーブなら負けないよ。' },
      { who: 'rival', text: 'ほう…なら、オレの突進についてこれるか？' },
      { who: 'player', text: 'ついていくんじゃない。抜くんだ。' },
    ],
    win: [{ who: 'rival', text: '…まっすぐ走るだけじゃ、峠は勝てねえってことか。次は赤城だ。高いやつがいるぜ。' }],
  },
  akagi: {
    before: [
      { who: 'rival', text: 'あら、ちっちゃいカバさん。上から見ると豆つぶね。' },
      { who: 'player', text: '低いほうが、溝に足をかけやすいんだ。' },
      { who: 'rival', text: '赤城の高速コーナーは、脚の長さで決まるのよ。' },
      { who: 'player', text: 'じゃあ、最後のヘアピンで会おう。' },
    ],
    win: [{ who: 'rival', text: '首が…ふられちゃった。いろは坂の腕っぷしには、気をつけなさい。' }],
  },
  irohazaka: {
    before: [
      { who: 'rival', text: 'ウホ。いろはのヘアピン、ぜんぶ腕で回ってきた。' },
      { who: 'player', text: 'ガードレールをつかむなんて、ずるくない？' },
      { who: 'rival', text: '使えるものは使う。それが峠だ。' },
      { who: 'player', text: 'なら、ぼくは溝を使う。' },
    ],
    win: [{ who: 'rival', text: 'ウホ…溝か。碓氷のパンダは、溝の場所をぜんぶ覚えてるぞ。' }],
  },
  usui: {
    before: [
      { who: 'rival', text: '…（もぐもぐ）…あ、来たの。' },
      { who: 'player', text: '溝落としの名手って、きみのこと？' },
      { who: 'rival', text: 'このS字の溝、ぜんぶ覚えてる。目をつぶっても走れる。' },
      { who: 'player', text: '…本気で行くよ。' },
      { who: 'rival', text: 'どうぞ。笹、食べ終わったら。' },
    ],
    win: [{ who: 'rival', text: 'めがね橋で抜かれたの、はじめて。…榛名に、伝説がいるよ。' }],
  },
  haruna: {
    before: [
      { who: 'rival', text: '来たか、小さな同胞よ。' },
      { who: 'player', text: 'あなたが、峠の伝説…。' },
      { who: 'rival', text: '伝説とは、一度も抜かれたことのない者のことだ。' },
      { who: 'player', text: 'なら今夜、伝説は書きかえられる。' },
      { who: 'rival', text: '…いい目だ。湖の向こうまで、ついてこい。' },
    ],
    win: [
      { who: 'rival', text: '…見事だ。今夜からは、おまえが峠の伝説だ。' },
      { who: 'rival', text: 'だが、満月の夜には気をつけろ。白と黒の、小さな影が出る。' },
    ],
  },
  legend: {
    before: [
      { who: 'player', text: '…満月だ。霧が、湖から上がってくる。' },
      { who: 'rival', text: '……。' },
      { who: 'player', text: 'きみが、白黒の…。同じコビトカバ？' },
      { who: 'rival', text: '5つの峠のヌシを倒したんだってね。ずっと、きみの走りを見てた。' },
      { who: 'player', text: 'どうして、勝負しに来なかったの。' },
      { who: 'rival', text: '本物かどうか、たしかめたかった。…溝も、ドリフトも、ぼくのと同じだ。' },
      { who: 'rival', text: '霧の向こうまで、ついてこられたら。きみが本当の伝説だ。' },
    ],
    win: [
      { who: 'rival', text: '…はじめて、ぼくの前を走るやつを見た。' },
      { who: 'rival', text: 'また満月の夜に。今度は、ぼくが追いかける番だ。' },
    ],
  },
};
