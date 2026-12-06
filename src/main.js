import * as THREE from 'three';
import { createScene } from './view/scene.js';
import { buildRoadMesh } from './view/road.js';
import { buildBackdrop } from './view/backdrop.js';
import { planLandmarks } from './view/landmarks.js';
import { buildSpectators } from './view/spectators.js';
import { buildCourse } from './course/course.js';
import { latLonToLocal } from './course/geo.js';
import { createRunner, stepRunner } from './sim/runner.js';
import { rivalInput, resetAi } from './sim/ai.js';
import { createBattle, startRun, judgeTick, START_GAP } from './sim/battle.js';
import { loadAnimal, animateGait, MODEL_INFO } from './anim/rig.js';
import { attachEyes, updateEyes } from './anim/eyes.js';
import { createTrail } from './anim/trail.js';
import { renderPortrait } from './view/portrait.js';
import { STORIES, typed, CPS } from './story/stories.js';
import { createControls } from './input/controls.js';
import { createHud } from './ui/hud.js';
import { createAudio } from './audio/eurobeat.js';
import { resumeAction } from './flow.js';
import { resolveContact } from './sim/contact.js';
import { COURSES } from './courses.js';
import { disposeGroup } from './view/dispose.js';
import { loadProgress, saveCleared, isUnlocked, loadFlag, saveFlag, loadBest, saveBest } from './progress.js';
import { formatTime, shareText, xShareUrl } from './timeattack.js';
import { HOWTO_PAGES } from './ui/howto.js';
import { chimeTick } from './ui/chime.js';
import { createTitleScene } from './view/titleScene.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = createScene(canvas);
const { renderer, scene, camera } = ctx;
const storage = (() => { try { return window.localStorage; } catch { return null; } })();

if (params.get('view') === 'animals') {
  import('./viewer.js').then((m) => m.animalViewer(ctx));
} else {
  start();
}

/** 走者の見た目を、コース上の状態に合わせて置く */
export function placeRunner(view, st, course) {
  const p = course.toWorld(st.s, st.lat);
  const t = course.tangentAt(st.s);
  const a = st.yaw + st.slip; // 体の向き（道に対して、左が正）
  const c = Math.cos(a), s = Math.sin(a);
  const dx = t.x * c + t.z * s, dz = -t.x * s + t.z * c;
  view.root.position.set(p.x, p.y, p.z);
  view.root.rotation.y = Math.atan2(dx, dz);
}

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const camTarget = new THREE.Vector3(), camLookTarget = new THREE.Vector3();
export function followCamera(st, course, dt, snap = false) {
  const back = 4.5, up = 2.0;
  const sb = Math.max(0, st.s - back);
  // ドリフトの横滑りの 40% だけカメラを外へ振る
  const p = course.toWorld(sb, st.lat - st.slip * 0.4 * back * 0.5);
  camTarget.set(p.x, p.y + up, p.z);
  const ahead = course.toWorld(Math.min(st.s + 8, course.length), st.lat * 0.5);
  camLookTarget.set(ahead.x, ahead.y + 0.6, ahead.z);
  const k = snap ? 1 : 1 - Math.exp(-dt * 6);
  camPos.lerp(camTarget, k);
  camLook.lerp(camLookTarget, k);
  if (snap) { camPos.copy(camTarget); camLook.copy(camLookTarget); }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
}

/** 峠の世界（道・地形・木・遠景・目印）を作る */
function buildWorld(def) {
  const course = buildCourse(latLonToLocal(def.data.points));
  const lm = planLandmarks(course, def.landmarks);
  const group = new THREE.Group();
  group.add(buildRoadMesh(course, { foliage: def.landmarks.includes('autumn') ? 'autumn' : 'cedar', dips: lm.dips }));
  const backdrop = buildBackdrop(course, def.theme);
  group.add(backdrop);
  group.add(lm.build());
  // コーナーの外の観客（絵）
  const fans = buildSpectators(course, { heightAt: course.terrain?.userData.heightAt });
  group.add(fans);
  return { course, group, backdrop, tick: fans.userData.tick };
}


async function start() {
  const hud = createHud(document.getElementById('ui'));
  const controls = createControls(canvas);
  hud.setControlsVisible(false);
  hud.show('<div class="sub">読み込み中…</div>');
  const player = await loadAnimal('kobitokaba');
  attachEyes(player, MODEL_INFO.kobitokaba.eyeColor, { withLight: true });
  scene.add(player.root);
  const rivals = new Map(); // 読み込み済みのヌシ

  // タイトル: 箱根のヘアピンで6匹がドリフトしている場面（ヌシのモデルはここで先に読み込んで使い回す）
  const titleBuilt = buildWorld(COURSES[0]);
  scene.add(titleBuilt.group);
  const title = createTitleScene(titleBuilt.course, camera, titleBuilt.group);
  title.add('kobitokaba', player);
  for (const c of COURSES) {
    loadAnimal(c.rival).then((v) => {
      attachEyes(v, MODEL_INFO[c.rival].eyeColor);
      rivals.set(c.rival, v);
      if (game.title) { scene.add(v.root); title.add(c.rival, v); }
    }).catch(() => {});
  }

  const game = {
    def: null, course: null, world: null, hud, controls, player, rival: null, battle: createBattle(),
    st: null, rv: null, paused: false, phase: 'title', countdown: 0, input: null,
    progress: loadProgress(storage),
    mode: 'battle', taTime: 0, bestMem: new Map(),
    title: { built: titleBuilt, scene: title },
  };
  window.__game = game; // デバッグ用
  const ids = COURSES.map((c) => c.id);
  const names = () => ({ player: 'コビトカバ', rival: game.def.label });

  const audio = createAudio();
  game.onFirstTap = () => { if (audio.needsUnlock()) audio.unlock().then(() => { if (!audio.needsUnlock()) audio.startBgm(); }); };
  game.onTrick = (m) => audio.sfx(m);
  game.onBump = () => audio.sfx('bump');
  game.onRunEnd = (b) => { if (b.phase === 'done') audio.sfx(b.winner === 'player' ? 'win' : 'lose'); };
  // iPhone はロックや着信で音が止まるので、タップのたびに確認して鳴らし直す
  addEventListener('touchend', () => game.onFirstTap());
  addEventListener('click', () => game.onFirstTap());

  addEventListener('resize', ctx.resize);
  addEventListener('orientationchange', () => setTimeout(ctx.resize, 200));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { game.paused = true; audio.suspend(); return; }
    last = performance.now();
    audio.resume();
    if (resumeAction(game.phase) === 'askResume') {
      // いきなり走り出さない: 「再開」を押したら 3-2-1 から
      controls.clear();
      hud.setControlsVisible(false);
      hud.show('<div class="big">一時停止中</div>', [{ label: '再開', onClick: () => {
        game.onFirstTap();
        hud.hide();
        hud.setControlsVisible(true);
        game.countdown = 3;
        game.phase = 'count';
        game.paused = false;
      } }]);
    } else {
      game.paused = false;
    }
  });

  async function enterCourse(def) {
    audio.setSong(def.id); // 峠ごとの曲
    // 同じ峠ならそのまま（作り直さない）
    if (def === game.def && game.course) { (game.mode === 'ta' ? showTaIntro : showIntro)(); return; }
    hud.setControlsVisible(false);
    hud.show('<div class="sub">峠へ向かっています…</div>');
    game.course = null; // 準備ができるまで描かない
    // タイトルの場面を片付ける（箱根なら道や林をそのまま使う）
    let reuse = null;
    if (game.title) {
      game.title.scene.leave();
      ctx.resize();
      if (def === COURSES[0]) reuse = game.title.built;
      else disposeGroup(game.title.built.group);
      game.title = null;
    }
    if (game.world) { disposeGroup(game.world); game.world = null; game.def = null; }
    if (game.rival) game.rival.root.removeFromParent();
    await new Promise((r) => setTimeout(r, 30)); // 文字を先に出す
    let built;
    try {
      built = reuse ?? buildWorld(def);
      if (!rivals.has(def.rival)) {
        const v = await loadAnimal(def.rival);
        attachEyes(v, MODEL_INFO[def.rival].eyeColor);
        rivals.set(def.rival, v);
      }
    } catch (e) {
      console.error(e);
      if (built) disposeGroup(built.group);
      hud.show('<div class="big">読み込めませんでした</div><div class="sub">電波のよいところで、もう一度ためしてください。</div>', [
        { label: 'もう一度', onClick: () => enterCourse(def) },
        { label: '峠選びへ', onClick: () => showSelect() },
      ]);
      return;
    }
    const { course, group, backdrop } = built;
    if (!group.parent) scene.add(group);
    scene.add(player.root);
    game.def = def; game.world = group; game.backdrop = backdrop; game.worldTick = built.tick;
    // 霧の濃さ（伝説の夜は濃い）
    if (scene.fog) { scene.fog.near = def.fog?.[0] ?? 20; scene.fog.far = def.fog?.[1] ?? 140; }
    game.rivalColor = '#' + new THREE.Color(MODEL_INFO[def.rival].eyeColor).getHexString();
    game.rival = rivals.get(def.rival);
    scene.add(game.rival.root);
    const mapPts = [];
    for (let s = 0; s <= course.length; s += 8) mapPts.push(course.pointAt(s));
    hud.setupMinimap(mapPts);
    game.st = createRunner('kobitokaba', START_GAP + 6, 0);
    game.rv = createRunner(def.rival, 6, 1.2);
    game.course = course;
    followCamera(game.st, course, 0, true);
    // はじめての峠では、勝負の前に会話（物語）
    if (game.mode !== 'ta' && !loadFlag(storage, `story-${def.id}`) && !game.seenStory?.has(def.id) && !params.get('auto') && !params.get('film')) {
      (game.seenStory ??= new Set()).add(def.id);
      saveFlag(storage, `story-${def.id}`);
      showStory(def, 'before', showIntro);
    } else (game.mode === 'ta' ? showTaIntro : showIntro)();
  }
  // 会話の画面（顔の窓は3Dモデルから描く）
  function showStory(def, part, then) {
    const lines = STORIES[def.id]?.[part];
    if (!lines?.length) { then(); return; }
    game.phase = 'story';
    hud.setControlsVisible(false);
    const rv = rivals.get(def.rival);
    const faces = {
      rival: { img: renderPortrait(renderer, rv), name: def.label, color: game.rivalColor },
      player: { img: renderPortrait(renderer, player), name: 'コビトカバ', color: '#ffd36b' },
    };
    hud.showDialogue(lines, faces, then, typed, CPS);
  }

  const setupRun = () => {
    game.clearTrails?.();
    if (game.mode === 'ta') {
      game.st = createRunner('kobitokaba', 6, 0);
      game.rv = createRunner(game.def.rival, 6, 0);
      game.taTime = 0;
      game.countdown = 3;
      game.phase = 'count';
      controls.clear();
      hud.hide();
      hud.setControlsVisible(true);
      followCamera(game.st, game.course, 0, true);
      return;
    }
    const b = game.battle;
    const playerLeads = b.leader === 'player';
    resetAi();
    game.st = createRunner('kobitokaba', playerLeads ? START_GAP + 6 : 6, playerLeads ? 0 : -1.2);
    game.rv = createRunner(game.def.rival, playerLeads ? 6 : START_GAP + 6, playerLeads ? 1.2 : 0);
    game.countdown = 3;
    game.phase = 'count';
    controls.clear();
    hud.hide();
    hud.setControlsVisible(true);
    followCamera(game.st, game.course, 0, true);
  };
  const runLabel = () => {
    const b = game.battle;
    return `${b.set > 1 ? `延長${b.set - 1}・` : ''}${b.run}本目 ${names()[b.leader]}先行`;
  };
  const showTitle = () => {
    audio.setSong('hakone'); // タイトルは箱根の曲
    game.phase = 'title';
    hud.setControlsVisible(false);
    hud.show(`<div class="logo" data-text="頭文字動物">頭文字動物</div><div class="tagline">コビトカバ、峠を攻める。</div>`, [
      { label: 'ヌシと勝負', onClick: () => showSelect('battle') },
      { label: 'タイムアタック', onClick: () => showSelect('ta') },
      { label: 'あそびかた', onClick: () => hud.showHowto(HOWTO_PAGES, showTitle, 'もどる') },
    ], 'titlemode');
  };
  const bestOf = (id) => {
    const a = loadBest(storage, id), b = game.bestMem.get(id) ?? null;
    return a === null ? b : b === null ? a : Math.min(a, b);
  };
  const showSelect = (mode = game.mode ?? 'battle') => {
    game.onFirstTap();
    game.mode = mode;
    game.phase = 'select';
    game.progress = loadProgress(storage, game.progress);
    hud.setControlsVisible(false);
    const ta = mode === 'ta';
    hud.showSelect(COURSES.map((c, i) => {
      const best = bestOf(c.id);
      const open = isUnlocked(game.progress, ids, i);
      // 伝説の夜は、5つの峠をすべて制するまで名前もふせる
      if (c.secret && !open) return { title: '？？？', sub: '5つの峠のヌシをすべて倒すと…', locked: true, cleared: false, onClick: () => {} };
      return {
        title: `${c.data.name}`,
        sub: ta ? `${c.data.sub}・ベスト ${best === null ? 'なし' : formatTime(best)}` : `${c.data.sub}・ヌシ：${c.label}`,
        // タイムアタックはどの峠でも走れる
        locked: ta ? false : !open, cleared: !ta && game.progress.cleared.includes(c.id),
        onClick: () => enterCourse(c),
      };
    }), ta ? 'タイムアタック' : '峠をえらぶ');
  };
  const showTaIntro = () => {
    game.phase = 'intro';
    const d = game.def, best = bestOf(d.id);
    hud.show(`<div class="sub">タイムアタック</div><div class="big">${d.data.name}・${d.data.sub}</div>
      <div class="sub">自己ベスト ${best === null ? 'まだなし' : formatTime(best)}</div>`, [
      { label: 'スタート', onClick: setupRun },
      { label: '峠選びへ', onClick: () => showSelect('ta') },
    ]);
  };
  const showTaResult = () => {
    const d = game.def, time = game.taTime;
    const prev = bestOf(d.id);
    const isBest = prev === null || time < prev;
    if (isBest) { saveBest(storage, d.id, time); game.bestMem.set(d.id, time); }
    const text = shareText(d.data, time, isBest);
    hud.setControlsVisible(false);
    hud.show(`<div class="sub">${d.data.name}・${d.data.sub}</div>
      <div class="logo" style="font-size:48px" data-text="${formatTime(time)}">${formatTime(time)}</div>
      <div class="sub">${isBest ? '自己ベスト更新！' : `自己ベスト ${formatTime(prev)}`}</div>`, [
      { label: 'Xでシェア', href: xShareUrl(text) },
      { label: 'シェアの文をコピー', onClick: (el) => {
        const done = () => { el.textContent = 'コピーしました'; };
        navigator.clipboard?.writeText(text).then(done, () => { el.textContent = 'コピーできませんでした'; });
      } },
      { label: 'もう一度', onClick: setupRun },
      { label: '峠選びへ', onClick: () => showSelect('ta') },
    ]);
  };
  const showIntro = () => {
    game.phase = 'intro';
    const d = game.def;
    const go = () => {
      // ?run=2 は確認用（2本目から始める）
      game.battle = params.get('run') === '2' ? startRun({ ...startRun(createBattle()), results: ['draw'] }) : startRun(createBattle());
      setupRun();
    };
    hud.show(`<div class="sub">${d.data.name}・${d.data.sub}</div><div class="big">ヌシ：${d.label}</div>
      <div class="sub">${d.intro}</div>`, [
      { label: `1本目へ（${d.label}先行）`, onClick: () => {
        // はじめての勝負の前に、あそびかたを見せる
        if (!loadFlag(storage, 'howto') && !game.seenHowto && !params.get('auto')) {
          game.seenHowto = true;
          saveFlag(storage, 'howto');
          hud.showHowto(HOWTO_PAGES, go);
        } else go();
      } },
      { label: '会話を見る', onClick: () => showStory(game.def, 'before', showIntro) },
      { label: 'あそびかた', onClick: () => hud.showHowto(HOWTO_PAGES, showIntro, 'もどる') },
      { label: '峠選びへ', onClick: () => showSelect('battle') },
    ]);
  };
  const resultText = (r) => (r === 'player' ? 'コビトカバの勝ち！' : r === 'rival' ? `${game.def.label}の勝ち…` : '引き分け');
  const showRunEnd = () => {
    const b = game.battle;
    const r = b.results[b.results.length - 1];
    const nextLabel = b.run < 2 ? '2本目へ（コビトカバ先行）' : 'もう1組（延長）';
    hud.setControlsVisible(false);
    hud.show(`<div class="sub">${runLabel()}</div><div class="big">${resultText(r)}</div>`, [
      { label: nextLabel, onClick: () => { game.battle = startRun(game.battle); setupRun(); } },
    ]);
  };
  const showDone = () => {
    const win = game.battle.winner === 'player';
    const d = game.def;
    const idx = COURSES.indexOf(d);
    if (win) game.progress = saveCleared(storage, d.id, game.progress);
    const next = COURSES[idx + 1];
    const buttons = [];
    if (win && next) buttons.push({ label: next.secret ? '伝説の夜へ' : `次の峠へ（${next.data.name}）`, onClick: () => enterCourse(next) });
    buttons.push({ label: 'もう一度', onClick: () => { game.battle = startRun(createBattle()); setupRun(); } });
    buttons.push({ label: '峠選びへ', onClick: () => showSelect('battle') });
    const allClear = win && !next;
    const legendOpen = win && next?.secret; // 5つ目を倒した: 伝説の夜編が現れる
    hud.setControlsVisible(false);
    hud.show(`<div class="sub">${d.data.name}・${d.data.sub}</div>
      <div class="title" style="font-size:34px">${win ? (allClear ? '本当の伝説になった！' : legendOpen ? '峠の伝説になった！' : 'ヌシを倒した！') : `${d.label}の勝ち`}</div>
      <div class="sub">${win ? (allClear ? '満月の夜の白黒のカバに勝った。もう誰も、コビトカバの前を走れない。' : legendOpen ? 'すべての峠を制した。…だが満月の夜、榛名に白黒の影が出るという。<br><b>伝説の夜編</b>が現れた。' : `コビトカバが${d.data.name}の新しいヌシだ。`) : 'もう一度挑もう。'}</div>`, buttons);
  };

  showTitle();

  let last = performance.now();
  let prevMode = 'run';
  const mirrorCam = new THREE.PerspectiveCamera(50, 2.4, 0.1, 200);
  // ドリフト中のテールランプの残光
  const trails = { st: createTrail(0xff2a2a, 0.28), rv: createTrail(0xff2a2a, 0.45) };
  scene.add(trails.st.mesh, trails.rv.mesh);
  const tailPos = new THREE.Vector3();
  game.clearTrails = () => { trails.st.clear(); trails.rv.clear(); };
  const size = new THREE.Vector2();

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    renderFrame(dt, now);
    requestAnimationFrame(frame);
  }

  // 撮影用（?film=…）: 外から1コマずつ進める。film.updateHook で入力やカメラを差しかえられる
  const film = { input: null, camera: null, hideHud: false };
  game.film = film;

  function renderFrame(dt, now) {
    if (!game.paused && game.course) update(dt, now / 1000);
    const course = game.course;
    if (course) {
      placeRunner(player, game.st, course);
      placeRunner(game.rival, game.rv, course);
      game.rival.root.visible = game.mode !== 'ta';
      const t = now / 1000;
      const k = course.curvatureAt(game.st.s);
      animateGait(player, { ...game.st, steer: game.input?.steer ?? Math.sign(k), speed: game.phase === 'running' || game.phase === 'count' ? game.st.speed : 0 }, t);
      animateGait(game.rival, { ...game.rv, steer: Math.sign(course.curvatureAt(game.rv.s)) }, t);
      updateEyes(player, !!game.input?.brace);
      updateEyes(game.rival, !!game.rvInput?.brace);
      for (const [key, view, st] of [['st', player, game.st], ['rv', game.rival, game.rv]]) {
        if (!view.tailLight) continue;
        view.tailLight.getWorldPosition(tailPos);
        const on = st.mode === 'drift' && (key === 'st' || game.mode !== 'ta');
        trails[key].update(tailPos, on, camera, dt);
      }
      if (film.camera) film.camera(now / 1000, dt); else followCamera(game.st, course, dt);
      game.worldTick?.(now / 1000);
      // 遠景はカメラについて回る
      game.backdrop.position.x = camera.position.x;
      game.backdrop.position.z = camera.position.z;
      const pp = course.toWorld(game.st.s, game.st.lat), rp = course.toWorld(game.rv.s, game.rv.lat);
      hud.updateMinimap(game.mode === 'ta' ? [{ x: pp.x, z: pp.z, color: '#fff1d6', r: 9 }]
        : [{ x: rp.x, z: rp.z, color: game.rivalColor }, { x: pp.x, z: pp.z, color: '#fff1d6', r: 9 }]);
      hud.setSpeed(game.st.speed * 3.6);
      // BGM の盛り上がり: スタート前は控えめ、ゴールに近づくほど楽器が増える。延長戦は最初から全開
      const prog = (game.mode === 'ta' ? game.st.s : Math.max(game.st.s, game.rv.s)) / course.length;
      const lv = game.phase === 'running' ? (game.mode !== 'ta' && game.battle.set > 1 ? 1 : 0.45 + 0.55 * prog)
        : game.phase === 'count' ? 0.4 : game.phase === 'result' ? 0.25 : 0.3;
      audio.setIntensity(lv);
      const stick = film.stick !== undefined ? film.stick : controls.stick();
      hud.setStick(game.phase === 'running' || game.phase === 'count' ? stick : null, controls.radius());
    } else if (game.title) {
      audio.setIntensity(0.3);
      game.title.scene.update(now / 1000);
      game.title.built.tick?.(now / 1000);
      game.title.built.backdrop.position.x = camera.position.x;
      game.title.built.backdrop.position.z = camera.position.z;
    } else {
      audio.setIntensity(0.2);
      camera.position.set(0, 3, 10); camera.lookAt(0, 0, 0);
    }
    // カメラのすぐ前にヌシがいるとき（真後ろに迫られたとき）は、本画面ではヌシを隠す（ミラーには映す）
    const rivalCloseBehind = course && game.st.s - game.rv.s > -1 && game.st.s - game.rv.s < 6.5;
    if (game.rival) game.rival.root.visible = game.mode !== 'ta' && !rivalCloseBehind;
    renderer.render(scene, camera);
    if (game.rival) game.rival.root.visible = game.mode !== 'ta';
    // 後ろから迫られているときだけ、バックミラーを出す（目の光が迫ってくるのが見える）
    if (course) {
      const behind = game.st.s - game.rv.s;
      if (game.mode !== 'ta' && !film.noMirror && (game.phase === 'running' || game.phase === 'count') && behind > 0 && behind < 70) renderMirror();
    }
  }

  function renderMirror() {
    const course = game.course;
    renderer.getSize(size);
    // 右上はミニマップなので、ミラーは左寄せ
    const w = Math.round(Math.min(size.x - 140, size.x * 0.62)), h = Math.round(w / 2.4);
    const x = 10, y = Math.round(size.y - h - 64);
    const p = course.toWorld(game.st.s, game.st.lat);
    const b = course.toWorld(Math.max(0, game.st.s - 20), game.st.lat * 0.5);
    // 背の高いヌシ（キリン）でも目が映るように、ヌシの目の高さに向ける（近いほど見上げる）
    const rp = course.toWorld(game.rv.s, game.rv.lat);
    const eyeY = game.rival.eyes ? game.rival.eyes.position.y : game.rival.height * 0.8;
    mirrorCam.position.set(p.x, p.y + player.height * 1.1, p.z);
    const near = Math.max(0, 1 - (game.st.s - game.rv.s) / 30);
    mirrorCam.lookAt(b.x, b.y + 0.6 + (rp.y + eyeY - b.y - 0.6) * near * 0.8, b.z);
    renderer.setScissorTest(true);
    renderer.setScissor(x - 3, y - 3, w + 6, h + 6);
    renderer.setViewport(x - 3, y - 3, w + 6, h + 6);
    renderer.setClearColor(0x222222);
    renderer.clear();
    renderer.setScissor(x, y, w, h);
    renderer.setViewport(x, y, w, h);
    renderer.render(scene, mirrorCam);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
  }

  function update(dt, t) {
    const course = game.course;
    if (game.phase === 'count') {
      const before = Math.ceil(game.countdown);
      game.countdown -= dt;
      if (Math.ceil(game.countdown) !== before) audio.sfx(game.countdown > 0 ? 'count' : 'go');
      hud.setCount(game.countdown > 0 ? String(Math.ceil(game.countdown)) : 'GO!');
      hud.setTop(game.mode === 'ta' ? 'タイムアタック' : runLabel());
      if (game.countdown <= -0.5) { game.phase = 'running'; hud.setCount(''); }
      if (game.countdown > 0) return;
    }
    if (game.phase !== 'running') return;
    // ?auto=1 は確認用の自動運転
    const input = film.input ? film.input(game.st, course, t)
      : params.get('auto') ? rivalInput(game.st, course, 0.97, { mizo: true }) : controls.read(t);
    game.input = input;
    hud.setBrace(input.brace);
    const boostBefore = game.st.boost ?? 0;
    game.st = stepRunner(game.st, input, course, dt);
    if ((game.st.boost ?? 0) > boostBefore + 1e-6) { hud.trick('boost'); audio.sfx('boost'); }
    // 100km/h を超えたらキンコン
    const ch = chimeTick(game.st.speed * 3.6, game.chime, t);
    game.chime = ch.next;
    if (ch.ring) audio.sfx('kinkon');
    if (game.mode === 'ta') {
      // タイムアタック: ひとりで走って、ゴールまでの時間をはかる
      if (game.st.mode !== prevMode && (game.st.mode === 'drift' || game.st.mode === 'mizo')) { game.onTrick(game.st.mode); hud.trick(game.st.mode); }
      if (game.st.mode === 'bump' && prevMode !== 'bump') game.onBump();
      prevMode = game.st.mode;
      game.taTime += dt;
      const best = bestOf(game.def.id);
      hud.setTop(`タイムアタック ${formatTime(game.taTime)}${best === null ? '' : ` ・ ベスト ${formatTime(best)}`}`);
      if (game.st.finished) {
        game.phase = 'result';
        audio.sfx(best === null || game.taTime < best ? 'win' : 'go');
        showTaResult();
      }
      return;
    }
    game.rvInput = rivalInput(game.rv, course, game.def.skill, game.def.abilities);
    game.rv = stepRunner(game.rv, game.rvInput, course, dt);
    [game.st, game.rv] = resolveContact(game.st, game.rv, course.width / 2);
    if (game.st.mode !== prevMode && (game.st.mode === 'drift' || game.st.mode === 'mizo')) { game.onTrick(game.st.mode); hud.trick(game.st.mode); }
    if (game.st.mode === 'bump' && prevMode !== 'bump') game.onBump();
    prevMode = game.st.mode;

    const b = game.battle;
    const playerLeads = b.leader === 'player';
    const L = playerLeads ? game.st : game.rv, F = playerLeads ? game.rv : game.st;
    if (!film.noJudge) game.battle = judgeTick(b, { leaderS: L.s, followerS: F.s, followerSpeed: F.speed, leaderDone: L.finished, followerDone: F.finished }, dt);
    const gap = game.battle.lastGap;
    const meters = Math.abs(L.s - F.s).toFixed(0);
    const n = names();
    const who = gap >= 0 ? n[b.leader] : n[playerLeads ? 'rival' : 'player'];
    hud.setTop(`${runLabel()} ・ ${who}が ${Math.abs(gap).toFixed(1)}秒 (${meters}m) 前`);
    if (game.battle.phase !== 'running') {
      game.phase = 'result';
      game.onRunEnd(game.battle);
      if (game.battle.phase === 'done') {
        // 勝ったら、ヌシのひとことを聞いてから結果へ
        if (game.battle.winner === 'player' && !film.noJudge) showStory(game.def, 'win', showDone); else showDone();
      } else showRunEnd();
    }
  }
  if (params.get('film')) {
    // 撮影: 時間を外から進める（30コマ/秒）
    let clock = 0;
    const api = {
      game, hud, audio, camera, scene, player, rivals, COURSES, film,
      enterCourse, setupRun, showTitle, showTaResult, startBattle: (run) => {
        game.battle = run === 2 ? startRun({ ...startRun(createBattle()), results: ['draw'] }) : startRun(createBattle());
        setupRun();
      },
      step(dt = 1 / 30) { clock += dt * 1000; renderFrame(dt, clock); },
      followCamera,
    };
    import('./film.js').then((m) => { window.__film = m.createFilm(api, params.get('film')); });
  } else {
    requestAnimationFrame(frame);
  }
}
