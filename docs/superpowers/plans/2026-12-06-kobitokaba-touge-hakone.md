# 頭文字動物 第1段階（箱根×サイ）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** コビトカバが夜の箱根旧道・七曲りを下り、サイと「先行・後追い」2本勝負ができる、スマホ縦画面で遊べる1峠ぶんのゲームを作る。

**Architecture:** 純粋なロジック（コース形状・走りの計算・ライバルAI・勝敗判定）は three.js に依存しない関数として `src/course` `src/sim` に置き、Vitest で検証する。表示・アニメ・音・入力は薄い層として `src/view` `src/anim` `src/audio` `src/input` に置き、`src/main.js` が毎フレーム `sim` の状態を表示に写す。走りは物理エンジンを使わず、コース上の位置（距離 s・横ずれ lat）を状態に持つ自作挙動。

**Tech Stack:** Vite 6, three.js r17x（GLTFLoader, SkeletonUtils）, Web Audio API, Vitest。公開は GitHub Pages（`nagashinocat/kobitokaba-touge`、Vite `base: '/kobitokaba-touge/'`）。

**Spec:** `docs/superpowers/specs/2026-12-06-kobitokaba-touge-design.md`

## Global Constraints

- タイトル表記は「頭文字動物」。ロゴ・字体・配色は既存作品に寄せない。漫画の絵・キャラクター・ロゴ・セリフは使わない
- スマホ縦画面が主、PCでも遊べる。数年前のiPhone・中性能Androidでカクつかない（目標 60fps、最低 30fps）
- 絵柄はやわらかい3D、時間帯は夜
- 1本 1〜2分、下り
- 前進は自動。操作は「画面左右で曲がる」「踏ん張りボタン（ドリフト開始・溝落とし・ブレーキ兼用）」のみ
- ドリフトと溝落としは自動では決まらない（タイミングで差がつく）
- 目がヘッドライト：光の帯の見た目＋軽い照明1つ。サイの目は赤、コビトカバの目は暖かい白
- BGMはユーロビート風のオリジナル（既存曲のメロディ・音源は使わない）
- モデル: `assets/models/kobitokaba.glb`（元 `Meshy_AI_Happy_Hippo_20261206_animate.glb`）、`assets/models/rhino.glb`（元 `Meshy_AI_Frontline_Rhino_20261206_animate.glb`）。アニメなし、ボーン名は番号のみ、高さ1.7に正規化、長軸はZ
- ゲーム内の高さ（肩までではなく全高, m）: コビトカバ 0.9、サイ 1.8

## Review Focus

1. 左右とボタンの同時押し・指のすべり出し（マルチタッチ）→ 指を離したら必ず入力が解除され、押しっぱなしにならない
2. ガードレール接触・コース外 → 動けなくならず、減速して道に戻る
3. タブ切り替え・画面ロックからの復帰（dt が巨大）→ 状態がワープせず、一時停止して再開できる
4. iPhoneの音の自動再生制限 → 最初のタップで音が鳴り始め、鳴らなくてもゲームは進む
5. 縦横回転・画面サイズ変更・モデル読み込み失敗 → 表示が崩れず、失敗時は仮の形で遊べる

---

## File Structure

```
index.html                     縦画面用のキャンバスとUIの器
vite.config.js                 base 設定
src/main.js                    起動・ゲームループ・画面遷移
src/course/geo.js              緯度経度→メートル変換
src/course/course.js           中心線スプラインと (s, lat) 座標系、曲率、側溝
src/course/data/hakone.json    七曲りの中心線データ
src/sim/params.js              動物ごとの走りの数値
src/sim/runner.js              走りの1ステップ計算（ドリフト・溝落とし・ブレーキ・壁）
src/sim/ai.js                  ライバルの入力生成
src/sim/battle.js              先行・後追いの判定と2本勝負の進行
src/input/controls.js          タッチ/キー → {steer, brace, tap}
src/view/scene.js              renderer・夜の霧・カメラ追従
src/view/road.js               道・側溝・ガードレール・ミラー・看板・杉
src/anim/rig.js                脚ボーンの自動判定と走りアニメ
src/anim/eyes.js               目の光（光の帯＋照明）
src/audio/eurobeat.js          BGM（Web Audio で合成）と効果音
src/ui/hud.js                  タイトル・差の表示・結果
tests/*.test.js
tools/trace-course.mjs         緯度経度の折れ線 → hakone.json
```

---

### Task 1: 土台とコース座標系

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/course/geo.js`, `src/course/course.js`
- Test: `tests/course.test.js`

**Interfaces:**
- Produces:
  - `latLonToLocal(points: {lat,lon,ele}[]): {x,y,z}[]` — 最初の点を原点、x=東、z=南、y=標高(m)
  - `buildCourse(center: {x,y,z}[], opts?: {width?: number, gutterWidth?: number}): Course`
  - `Course = { length: number, width: number, gutterWidth: number, pointAt(s): {x,y,z}, tangentAt(s): {x,z}, curvatureAt(s): number, toWorld(s, lat): {x,y,z}, project(x, z, sHint): {s, lat} }`
  - 既定値: `width = 6.0`（片側車線ではなく道全体、m）、`gutterWidth = 0.4`。曲率は左カーブが正

- [ ] **Step 1: Write the failing tests**

```js
test('latLonToLocal: 北へ0.001度で z が約 -111m', () => {
  const p = latLonToLocal([{lat:35,lon:139,ele:0},{lat:35.001,lon:139,ele:10}]);
  expect(p[1].z).toBeCloseTo(-111.2, 0); expect(p[1].y).toBe(10);
});
test('直線コース: length と project の往復', () => {
  const c = buildCourse([{x:0,y:0,z:0},{x:0,y:0,z:-100}]);
  expect(c.length).toBeCloseTo(100, 1);
  const w = c.toWorld(40, 1.5); const q = c.project(w.x, w.z, 30);
  expect(q.s).toBeCloseTo(40, 1); expect(q.lat).toBeCloseTo(1.5, 2);
});
test('半径20mの左円弧で curvatureAt ≈ +0.05', () => {
  const pts = Array.from({length:40},(_,i)=>{const a=i/39*Math.PI/2;return {x:-20+20*Math.cos(a),y:0,z:-20*Math.sin(a)};});
  expect(buildCourse(pts).curvatureAt(15)).toBeCloseTo(0.05, 2);
});
```

- [ ] **Step 2: `npx vitest run tests/course.test.js` → FAIL（未定義）**
- [ ] **Step 3: 実装。** 中心線は centripetal Catmull-Rom で 1m 間隔に再サンプルし、累積距離表で `pointAt` を補間。`project` は `sHint ± 30m` の範囲だけ探す（毎フレーム全探索しない）
- [ ] **Step 4: `npx vitest run` → PASS**
- [ ] **Step 5: `git add -A && git commit -m "feat: course coordinate system"`**

---

### Task 2: 走りの計算（ドリフト・溝落とし・ブレーキ・壁）

**Files:**
- Create: `src/sim/params.js`, `src/sim/runner.js`
- Test: `tests/runner.test.js`

**Interfaces:**
- Consumes: `Course`（Task 1）
- Produces:
  - `PARAMS = { kobitokaba: AnimalParams, rhino: AnimalParams }`
  - `AnimalParams = { topSpeed, accel, grip, driftGrip, braceBrake, mizoYawBoost, mizoWindow, turnRate }`（初期値: kobitokaba `{topSpeed:22, accel:6, grip:1.0, driftGrip:0.45, braceBrake:9, mizoYawBoost:1.8, mizoWindow:0.25, turnRate:1.6}`, rhino `{topSpeed:25, accel:7, grip:0.75, driftGrip:0.35, braceBrake:7, mizoYawBoost:1.0, mizoWindow:0.15, turnRate:1.1}`）
  - `createRunner(animal: string, s: number, lat: number): RunnerState`
  - `RunnerState = { animal, s, lat, yaw /*道の向きに対する体の向き rad*/, speed, slip /*横滑り角 rad*/, mode: 'run'|'drift'|'mizo'|'bump', mizoTimer, braceHeld }`
  - `stepRunner(st: RunnerState, input: {steer:-1|0|1, brace:boolean, tap:boolean}, course: Course, dt: number): RunnerState`（新しいオブジェクトを返す。`dt` は内部で 1/30 以下に刻む）
  - `inGutter(st, course): 'inside'|'outside'|null` — `|lat| > width/2 - gutterWidth` で、その側がカーブの内側なら 'inside'

挙動のきまり:
- ブレーキ: `steer===0 && brace` で `speed -= braceBrake*dt`
- ドリフト開始: `steer!==0 && brace && speed > topSpeed*0.5` で mode='drift'。drift中は横グリップが `driftGrip`、slip は steer 方向に増え、brace を離すと 0.6 秒で run に戻る
- 溝落とし: `tap`（押して0.25秒以内に離す）の瞬間に `inGutter==='inside'` なら mode='mizo' を `0.6s`、曲率に沿う旋回を `mizoYawBoost` 倍、速度を落とさない。外側の溝や溝外での tap は何も起きない
- 壁: `|lat| > width/2` で lat を戻し、`speed *= 0.6`、mode='bump' を 0.3 秒（止まらない：最低速度 4m/s）

- [ ] **Step 1: Write the failing tests**

```js
const straight = buildCourse([{x:0,y:0,z:0},{x:0,y:0,z:-500}]);
const leftArc = /* 半径25mの左カーブ300m分。Task1 のテストと同じ作り方 */;
test('入力なしで加速し topSpeed を超えない', ...)          // 10秒後 speed ≈ 22, ≤ 22
test('真っ直ぐで踏ん張り＝ブレーキ', ...)                   // 1秒で speed が 9 前後下がる
test('低速ではドリフトしない', ...)                         // speed 5 で steer+brace → mode 'run'
test('高速で曲がり+踏ん張り → drift、離して0.6秒で run', ...)
test('内側の溝で tap → mizo、速度が落ちない', ...)          // 0.6秒後 speed ≥ 開始時の 0.98 倍
test('外側の溝で tap → mizo にならない', ...)
test('溝落としは通常走行よりカーブの内側を速く抜ける', ...)  // 同条件で 2秒後の s が大きい
test('壁にぶつかっても speed ≥ 4 で lat が道幅内', ...)
test('dt=5 でも s が 1フレームで 30m 以上進まない', ...)   // Review Focus 3
```

- [ ] **Step 2: `npx vitest run tests/runner.test.js` → FAIL**
- [ ] **Step 3: `src/sim/runner.js` を実装**（上のきまりどおり。数値は params.js に寄せる）
- [ ] **Step 4: `npx vitest run` → PASS**
- [ ] **Step 5: Commit `feat: runner sim with drift, mizo-otoshi, brake`**

---

### Task 3: 箱根・七曲りのコースデータと道の見た目

**Files:**
- Create: `tools/trace-course.mjs`, `src/course/data/hakone.json`, `src/view/scene.js`, `src/view/road.js`, `src/main.js`（最初は道を眺めるだけ）
- Test: `tests/hakone.test.js`

**Interfaces:**
- Consumes: `latLonToLocal`, `buildCourse`
- Produces:
  - `hakone.json = { name: "箱根", sub: "旧道・七曲り", points: [{lat,lon,ele}], landmarks: [{s, kind}] }`
  - `createScene(canvas): { renderer, scene, camera, resize() }` — 夜（空 #0b1020、霧 near 20 far 140）
  - `buildRoadMesh(course: Course, landmarks): THREE.Group` — 舗装、すり減った白線、両側の側溝とフタ、ガードレール（外側）、カーブミラー、落石注意の看板、杉、岩肌

- [ ] **Step 1: 中心線を作る。** 国道1号旧道（箱根湯本〜畑宿〜七曲り）の七曲り区間を、OpenStreetMap（Overpass API）から取得して `tools/trace-course.mjs` で `points` にする。標高は国土地理院の標高API。シェルから取得できない場合は、WebFetch で地図・標高を確認しつつ、ヘアピンの順番・向き・間隔を保って手で 40〜80 点を起こす。区間のつなぎは縮め、**全長 1.6〜2.4km**（topSpeed 22m/s で 1〜2分）。下り向きに並べる
- [ ] **Step 2: Write the failing test**

```js
test('箱根: 長さ 1600〜2400m、下り、ヘアピン（|曲率|>1/15）が6個以上', () => {
  const c = buildCourse(latLonToLocal(hakone.points));
  expect(c.length).toBeGreaterThan(1600); expect(c.length).toBeLessThan(2400);
  expect(c.pointAt(c.length).y).toBeLessThan(c.pointAt(0).y);
  expect(countHairpins(c, 1/15)).toBeGreaterThanOrEqual(6);
});
```

- [ ] **Step 3: `npx vitest run tests/hakone.test.js` → FAIL、データ調整後 PASS**（`countHairpins` は test 内の補助関数）
- [ ] **Step 4: `road.js` と `scene.js` を実装。** `npm run dev` で、コースを自動で流すカメラで下りながら眺められること。描画は道の周囲の部品をまとめた InstancedMesh で軽くする
- [ ] **Step 5: 目視確認：ヘアピンが連続する七曲りらしい形、側溝が両側に見える。スクリーンショットを撮る**
- [ ] **Step 6: Commit `feat: hakone nanamagari course and night road`**

---

### Task 4: モデル・走りアニメ・目のライト

**Files:**
- Create: `assets/models/kobitokaba.glb`, `assets/models/rhino.glb`（アップロードされたファイルをコピー）, `src/anim/rig.js`, `src/anim/eyes.js`
- Test: `tests/rig.test.js`

**Interfaces:**
- Produces:
  - `MODEL_INFO = { kobitokaba: {url, height:0.9, eyeColor:0xfff1d6}, rhino: {url, height:1.8, eyeColor:0xff2a2a} }`
  - `loadAnimal(name): Promise<AnimalView>` — 失敗時は角丸の箱と球で作った仮の形を返す（Review Focus 5）
  - `AnimalView = { root: THREE.Object3D, legs: {fl,fr,bl,br}: Bone[], head: Bone|null, forward: 1|-1 }`
  - `classifyBones(bones: {name, worldPos:{x,y,z}, depth}[], bbox): {legs:{fl,fr,bl,br}: string[], head: string|null, forward: 1|-1}` — 純粋関数。脚＝根元が胴の高さで末端が y<0.15*高さ の鎖、前後は z、左右は x。頭＝最も高く端にある鎖の末端。forward は頭のある z の符号
  - `animateGait(view, {speed, mode, slip}, t)` — 速度に応じた歩幅と回転周期。drift中は体を slip 方向へ傾け、前脚を突っ張る。mizo中は内側の前脚を下げる
  - `attachEyes(view, color): {beam: THREE.Mesh, light: THREE.SpotLight|null}` — 頭ボーンの前方に加算合成の円錐2本。SpotLight はプレイヤーのみ1つ

- [ ] **Step 1: Write the failing test**（2つのglbのボーン位置をテスト用 JSON に書き出したものを使う）

```js
test('コビトカバとサイで脚4本・頭・向きが判定できる', () => {
  for (const f of ['hippo-bones.json','rhino-bones.json']) {
    const r = classifyBones(...load(f));
    for (const k of ['fl','fr','bl','br']) expect(r.legs[k].length).toBeGreaterThan(0);
    expect(r.head).not.toBeNull(); expect([1,-1]).toContain(r.forward);
  }
});
```

- [ ] **Step 2: FAIL を確認 → `rig.js` 実装 → PASS**
- [ ] **Step 3: `eyes.js` 実装、`main.js` で2匹を並べて走りアニメ・目の光を目視確認、スクリーンショット**
- [ ] **Step 4: Commit `feat: animal rigs, gait animation, eye headlights`**

---

### Task 5: 操作・カメラ・ひとりで1本走る

**Files:**
- Create: `src/input/controls.js`, `src/ui/hud.js`
- Modify: `src/main.js`, `src/view/scene.js`
- Test: `tests/controls.test.js`

**Interfaces:**
- Consumes: `stepRunner`, `loadAnimal`, `animateGait`, `buildRoadMesh`
- Produces:
  - `createControls(el): { read(): {steer, brace, tap}, handlers }` — 画面下 25% の中央に踏ん張りボタン（幅 40%）、それ以外の左半分＝左、右半分＝右。キーボード: ←→ と Space。`tap` は離した瞬間の1フレームだけ true
  - `reduceTouches(touches: {id, x, y}[], w, h, prev): {steer, brace, tap, next}` — 純粋関数
  - カメラ: プレイヤーの後ろ 6m・上 2.5m、slip の 40% だけ外へ振る

- [ ] **Step 1: テスト**：左右同時押し→ steer 0、ボタン+右→ steer 1 & brace、全部離す→ steer 0 & brace false、0.2秒で離す→ tap true が1回、touchcancel で全解除（Review Focus 1）
- [ ] **Step 2: FAIL → 実装 → PASS**
- [ ] **Step 3: `main.js` で1本走れるようにする。** `visibilitychange` で一時停止、`resize`/回転で `scene.resize()`（Review Focus 3, 5）
- [ ] **Step 4: 目視確認：スマホ幅（390×844）でドリフトと溝落としができる。数値の手ざわり調整は params.js のみで行う**
- [ ] **Step 5: Commit `feat: touch controls, chase camera, solo run`**

---

### Task 6: サイのAIと「先行・後追い」2本勝負

**Files:**
- Create: `src/sim/ai.js`, `src/sim/battle.js`
- Modify: `src/main.js`, `src/ui/hud.js`
- Test: `tests/battle.test.js`, `tests/ai.test.js`

**Interfaces:**
- Consumes: `stepRunner`, `Course`
- Produces:
  - `rivalInput(st: RunnerState, course: Course, skill: number): {steer, brace, tap}` — 先読み距離 `8 + speed*0.6` m の曲率から目標 lat（アウト・イン・アウト）へ steer。サイは直線で全開、`|曲率| > 1/20` で早めに brace（曲がるのが下手）。skill 0.85
  - `createBattle(): Battle`、`Battle = { run: 1|2, leader: 'rival'|'player', results: ('player'|'rival'|'draw')[], phase: 'ready'|'running'|'runEnd'|'done', winner: 'player'|'rival'|null }`
  - `judgeTick(b: Battle, leaderS: number, followerS: number, t: number, courseLength: number): Battle`
  - 判定のきまり（Claudeの判断）: 先行がゴール時に 3.0 秒以上（後追いの速度換算）離していれば先行の勝ち。後追いが先行の前に 2.0 秒以上出続けたら後追いの勝ち（その場で終了）。それ以外は引き分け。2本で勝ち数が多い方が勝者。同数ならもう1組（2本）
  - スタートは先行が 8m 前から同時に出る

- [ ] **Step 1: テスト（battle）**：抜き続け2秒で後追い勝ち／1.9秒では勝ちにならない／ゴールで3秒差なら先行勝ち／2.9秒なら引き分け／1本目勝ち・2本目引き分けで総合勝ち／1勝1敗でもう1組
- [ ] **Step 2: テスト（ai）**：箱根コースで rival を AI だけで走らせ、壁接触 5回以下で 60〜120秒以内にゴール
- [ ] **Step 3: FAIL → 実装 → PASS**
- [ ] **Step 4: `main.js`/`hud.js`：タイトル「頭文字動物」→ 箱根・サイの紹介 → 1本目（サイ先行）→ 結果 → 2本目（カバ先行、後ろからサイの赤い目が迫る）→ 総合結果。差の表示（m と 秒）**
- [ ] **Step 5: 目視確認：2本目でサイの赤い目が後ろに見える**
- [ ] **Step 6: Commit `feat: rival AI and lead-chase battle`**

---

### Task 7: ユーロビート風BGMと効果音

**Files:**
- Create: `src/audio/eurobeat.js`
- Modify: `src/main.js`
- Test: `tests/eurobeat.test.js`

**Interfaces:**
- Produces:
  - `createAudio(): { unlock(): Promise<void>, startBgm(), stopBgm(), sfx(name: 'drift'|'mizo'|'bump'|'count'|'win'|'lose') }`
  - `buildPattern(bars: number, seed: number): {t, note, dur, inst}[]` — 純粋関数。BPM 155、4つ打ちキック、裏打ちオープンハイハット、オクターブで跳ねるベース、ノコギリ波のリード（自作のメロディ、短調）、8小節ループ
- [ ] **Step 1: テスト**：BPM 155 で8小節＝12.39秒、キックが拍ごとに32個、同じ seed で同じ結果
- [ ] **Step 2: FAIL → 実装 → PASS**（再生は AudioContext の先読みスケジューラ）
- [ ] **Step 3: 最初のタップで `unlock()`。失敗してもゲームは進む（Review Focus 4）**
- [ ] **Step 4: Commit `feat: original eurobeat-style bgm and sfx`**

---

### Task 8: 公開と実機での軽さ確認

**Files:**
- Create: `.github/workflows/pages.yml`, `README.md`
- Modify: `vite.config.js`

- [ ] **Step 1: `npm run build` が通り、`dist/` のサイズを確認（モデル込みで 15MB 以下）。重ければ glb を `gltf-transform` で圧縮（テクスチャ 1024px、meshopt）**
- [ ] **Step 2: `npx vitest run` 全PASS**
- [ ] **Step 3: Playwright で 390×844 の画面を開き、タイトル→1本目開始までのスクリーンショットとコンソールエラー0を確認**
- [ ] **Step 4: GitHub `nagashinocat/kobitokaba-touge` に push、Pages 公開（push は本人の確認を取ってから）**
- [ ] **Step 5: 本人の実機で 30fps 以上か確認してもらう。足りなければ影オフ・描画距離短縮・ピクセル比上限 1.5**
- [ ] **Step 6: Commit `chore: pages deploy`**

---

## この計画に入っていないもの（次の計画）

赤城山×キリン、いろは坂×ゴリラ、碓氷峠×パンダ、榛名山×カバの4峠。モデルが届きしだい、Task 3（コース）・Task 4（MODEL_INFO 追加）・Task 6（AIのクセ）を峠ごとに繰り返す。峠の選択画面もそこで作る。
