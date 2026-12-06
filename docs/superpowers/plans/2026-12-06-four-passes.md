# 頭文字動物 第2段階（残り4峠と峠選び）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 赤城山×キリン、いろは坂×ゴリラ、碓氷峠×パンダ、榛名山×カバの4峠を加え、峠を順に解放していく峠選び画面を作る。

**Architecture:** 峠ごとの情報（コースデータ、ヌシ、紹介文、景色のテーマ、目印）を `src/courses.js` の一覧にまとめ、`main.js` の固定のサイ設定をこの一覧に置き換える。コースは第1段階と同じく `tools/make-*.mjs` で手で起こす（地図データに届かないため）。ヌシのクセは `PARAMS` と AI の小さな特技で表す。

**Tech Stack:** 第1段階と同じ（Vite, three.js, Vitest）

**Spec:** `docs/superpowers/specs/2026-12-06-kobitokaba-touge-design.md`（5.2 峠とヌシ、5.1b 走る道）

## Global Constraints

- 各コース: 全長 1600〜2400m、下り、自分と重ならない（離れた区間が道幅の2倍以上）
- 各ヌシの AI は 60〜120秒、壁5回以内でゴール。うまく走ったコビトカバ（AI skill 1.0）がヌシに勝てる
- ヌシの強さは順番に上がる: skill 箱根 0.85 → 赤城 0.87 → いろは 0.89 → 碓氷 0.91 → 榛名 0.93
- 目の色: サイ赤、キリン緑、ゴリラ紫、パンダ白、カバ金
- 漫画の絵・キャラクター・ロゴ・セリフは使わない
- コースの形は写真や地図を見て手で起こした近似。本人から航空写真が届けば合わせ直す

## Review Focus

1. 峠を切り替えたとき、前の峠の道・木・背景・目印が残らない（メモリも増え続けない）
2. 解放状況の保存ができないブラウザ（プライベートモード等）でも、最初の峠は遊べてエラーにならない
3. キリン（高さ4.5m）のときもカメラ・バックミラー・ミニマップが崩れない
4. ゴリラの「ガードレールつかみ」・パンダの溝落としで AI が壁にはまり続けない
5. まだ解放していない峠は選べない（押しても始まらない）

---

### Task 1: 4峠のコースデータ

**Files:** Create `tools/make-akagi.mjs`, `tools/make-irohazaka.mjs`, `tools/make-usui.mjs`, `tools/make-haruna.mjs`, `src/course/data/{akagi,irohazaka,usui,haruna}.json`; Modify `tools/make-hakone.mjs`（共通の道具を `tools/course-kit.mjs` へ）; Test `tests/courses.test.js`

峠ごとの形:
- 赤城山 南面: 高速の中くらいのカーブ（半径40〜90m）が続き、終盤にヘアピン3つ
- いろは坂 第一: 半径10〜14mのヘアピンが12個、短い脚でつづら折り
- 碓氷峠 旧道: 半径15〜35mのS字が途切れなく続く（|曲率|>1/40 の区間が20以上）。途中にめがね橋（直線60m）
- 榛名山 伊香保側: 湖畔の緩いカーブから、ヘアピン5連

- [ ] テスト: 4峠すべて Global Constraints の長さ・下り・非重複。いろは坂はヘアピン(|k|>1/15)10個以上、碓氷はカーブ区間20以上、榛名はヘアピン5個以上、赤城はヘアピン3個以上かつ半径40m以上の区間が全長の40%以上
- [ ] FAIL を確認 → 生成スクリプト実装 → PASS → Commit

### Task 2: 峠の一覧とヌシのクセ

**Files:** Create `src/courses.js`; Modify `src/sim/params.js`, `src/sim/ai.js`, `src/sim/runner.js`; Test `tests/courses.test.js`, `tests/ai.test.js`

**Interfaces:**
- `COURSES: {id, name, sub, data, rival, skill, intro, theme, landmarks: string[]}[]`（順番どおり、id: hakone, akagi, irohazaka, usui, haruna）
- `PARAMS.giraffe/gorilla/panda/kaba`
- AI の特技: `rivalInput(st, course, skill, {grab?, mizo?})`。ゴリラは `grab`（|k|>1/18 でガードレールをつかむ＝ `input.grab=true`、runner は mode 'grab' で道に沿って曲がり速度を 0.97 倍に保つ）。パンダは `mizo`（内側の溝で tap）

- [ ] テスト: 各峠でヌシ AI が 60〜120秒・壁5回以内、コビトカバ AI(skill 1.0) がヌシより速い。ゴリラは grab を使い、パンダは溝落としを1回以上使う
- [ ] FAIL → 実装 → PASS → Commit

### Task 3: 景色のテーマと目印

**Files:** Modify `src/view/backdrop.js`, `src/view/road.js`; Create `src/view/landmarks.js`

- テーマ: hakone（今のまま）、akagi（赤城の外輪山の稜線と関東平野の町あかり）、irohazaka（男体山と中禅寺湖のかすかな光）、usui（妙義山風のぎざぎざの岩山）、haruna（榛名富士と湖面）
- 目印: いろは坂は各ヘアピンの入口に「い」「ろ」「は」…の看板、木を紅葉の色に。碓氷峠はれんがのアーチ橋（めがね橋）。榛名山はスタート付近に湖面
- `buildRoadMesh(course, {foliage})`、`buildBackdrop(course, theme)`、`buildLandmarks(course, ids): THREE.Group`

- [ ] 各峠をスクリーンショットで確認 → Commit

### Task 4: 峠選び画面と解放

**Files:** Create `src/progress.js`; Modify `src/main.js`, `src/ui/hud.js`; Test `tests/progress.test.js`

- `loadProgress(storage): {cleared: string[]}`、`saveCleared(storage, id)`、`isUnlocked(progress, index)`（index 0 は常に解放、それ以外は1つ前を倒したら）。storage が使えなくても例外を出さない
- タイトル → 峠選び（5つ。未解放は鍵マーク、押せない）→ ヌシ紹介 → 勝負。勝ったら解放、結果画面に「次の峠へ」
- 峠を切り替えるときは前の峠のメッシュ・テクスチャを dispose してシーンから外す

- [ ] テスト: 未解放は選べない、勝つと次が解放、storage が投げても動く
- [ ] FAIL → 実装 → PASS → ブラウザで5峠を選んで1本目開始まで確認 → Commit

### Task 5: 仕上げ

- [ ] `npx vitest run` 全PASS、`npm run build`、dist 25MB 以下
- [ ] 全体レビュー（別のレビュー役）→ 重要な指摘を直す
