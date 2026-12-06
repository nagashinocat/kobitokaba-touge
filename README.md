# 頭文字動物

コビトカバが夜の峠を攻める。ドリフトと溝落としで、峠のヌシと「先行・後追い」の2本勝負。
スマホの縦画面で遊ぶブラウザゲーム。

- 第1段階：箱根・旧道 七曲り × サイ
- 操作：画面の左右で曲がる／曲がりながら「踏ん張り」でドリフト／カーブ内側の溝で「踏ん張り」を一瞬で溝落とし／まっすぐ「踏ん張り」でブレーキ
- PC：← → で曲がる、Space で踏ん張り

## 開発

```bash
npm install
npm run dev      # http://localhost:5173/kobitokaba-touge/
npx vitest run   # テスト
npm run build    # dist/ に書き出し
```

確認用URL: `?view=animals&bright=1&animals=kobitokaba,rhino,giraffe,gorilla,panda,kaba`（動物を並べて見る）、`?run=2`（2本目から）、`?auto=1`（自動運転）

## コースデータ

`src/course/data/hakone.json` は `tools/make-hakone.mjs` で手で起こした近似形。
実際の道の GPX / GeoJSON があれば `node tools/trace-course.mjs 入力 src/course/data/hakone.json 箱根 旧道・七曲り` で差し替えられる。

## 公開

`main` に push すると GitHub Actions が GitHub Pages に公開する（リポジトリ設定の Pages を「GitHub Actions」にしておく）。

## .glb を配れない場所に置くとき

```bash
VITE_MODEL_EXT=json npx vite build --base=./ && node tools/pack-models.mjs
```

モデルを base64 の .json にして配る（claude.ai のアーティファクトはこの形で公開している）。

## 音源

楽器の音は FluidR3_GM サウンドフォント（midi-js-soundfonts 経由、MIT License）。`public/assets/sounds/LICENSE.txt` を参照。ドラムは Web Audio で合成。

## 走り方の参考

- カバ: Hutchinson & Pringle (2024) PeerJ 12:e17675 — どの速さでもトロット、最高速で1歩の約15%宙に浮く
- キリン: Basu ほか (2019) PeerJ 7:e6312 — 回転型ギャロップ、首を体の揺れと別に振る
