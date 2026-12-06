import * as THREE from 'three';
import { createScene } from './view/scene.js';
import { buildRoadMesh } from './view/road.js';
import { buildBackdrop } from './view/backdrop.js';
import { buildCourse } from './course/course.js';
import { latLonToLocal } from './course/geo.js';
import { createRunner, stepRunner } from './sim/runner.js';
import { rivalInput } from './sim/ai.js';
import { createBattle, startRun, judgeTick, START_GAP } from './sim/battle.js';
import { loadAnimal, animateGait, MODEL_INFO } from './anim/rig.js';
import { attachEyes, updateEyes } from './anim/eyes.js';
import { createControls } from './input/controls.js';
import { createHud } from './ui/hud.js';
import { createAudio } from './audio/eurobeat.js';
import { resumeAction } from './flow.js';
import { resolveContact } from './sim/contact.js';
import hakone from './course/data/hakone.json';

const RIVAL = { name: 'rhino', label: 'サイ', skill: 0.85, intro: '直線の突進は最速。曲がるのは下手。<br>コーナーで抜け。' };
const NAMES = { player: 'コビトカバ', rival: RIVAL.label };

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = createScene(canvas);
const { renderer, scene, camera } = ctx;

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
export function followCamera(st, course, dt, snap = false) {
  const back = 4.5, up = 2.0;
  const sb = Math.max(0, st.s - back);
  // ドリフトの横滑りの 40% だけカメラを外へ振る
  const p = course.toWorld(sb, st.lat - st.slip * 0.4 * back * 0.5);
  const target = new THREE.Vector3(p.x, p.y + up, p.z);
  const ahead = course.toWorld(Math.min(st.s + 8, course.length), st.lat * 0.5);
  const look = new THREE.Vector3(ahead.x, ahead.y + 0.6, ahead.z);
  const k = snap ? 1 : 1 - Math.exp(-dt * 6);
  camPos.lerp(target, k);
  camLook.lerp(look, k);
  if (snap) { camPos.copy(target); camLook.copy(look); }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
}

async function start() {
  const course = buildCourse(latLonToLocal(hakone.points));
  scene.add(buildRoadMesh(course));
  scene.add(buildBackdrop(course, 'hakone'));
  const hud = createHud(document.getElementById('ui'));
  const controls = createControls(canvas);
  const mapPts = [];
  for (let s = 0; s <= course.length; s += 8) mapPts.push(course.pointAt(s));
  hud.setupMinimap(mapPts);
  hud.show('<div class="sub">読み込み中…</div>');
  const [player, rival] = await Promise.all([loadAnimal('kobitokaba'), loadAnimal(RIVAL.name)]);
  attachEyes(player, MODEL_INFO.kobitokaba.eyeColor, { withLight: true });
  attachEyes(rival, MODEL_INFO[RIVAL.name].eyeColor);
  scene.add(player.root, rival.root);

  const game = {
    course, hud, controls, player, rival, battle: createBattle(),
    st: createRunner('kobitokaba', START_GAP + 6, 0), rv: createRunner(RIVAL.name, 6, 1.2),
    paused: false, phase: 'title', countdown: 0, input: null,
  };
  window.__game = game; // デバッグ用
  const audio = createAudio();
  game.onFirstTap = () => { if (audio.needsUnlock()) audio.unlock().then(() => { if (!audio.needsUnlock()) audio.startBgm(); }); };
  game.onTrick = (m) => audio.sfx(m);
  game.onBump = () => audio.sfx('bump');
  game.onRunEnd = (b) => { if (b.phase === 'done') audio.sfx(b.winner === 'player' ? 'win' : 'lose'); };
  // どこかを最初に触ったときにも音を有効にする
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

  const setupRun = () => {
    const b = game.battle;
    const playerLeads = b.leader === 'player';
    game.st = createRunner('kobitokaba', playerLeads ? START_GAP + 6 : 6, playerLeads ? 0 : -1.2);
    game.rv = createRunner(RIVAL.name, playerLeads ? 6 : START_GAP + 6, playerLeads ? 1.2 : 0);
    game.countdown = 3;
    game.phase = 'count';
    controls.clear();
    hud.hide();
    hud.setControlsVisible(true);
    followCamera(game.st, course, 0, true);
  };
  const runLabel = () => {
    const b = game.battle;
    return `${b.set > 1 ? `延長${b.set - 1}・` : ''}${b.run}本目 ${NAMES[b.leader]}先行`;
  };
  const showTitle = () => {
    hud.setControlsVisible(false);
    hud.show(`<div class="title">頭文字動物</div><div class="sub">コビトカバ、峠を攻める。</div>`, [
      { label: 'はじめる', onClick: showIntro },
    ]);
  };
  const showIntro = () => {
    game.onFirstTap?.();
    hud.show(`<div class="sub">箱根・旧道 七曲り</div><div class="big">ヌシ：${RIVAL.label}</div>
      <div class="sub">${RIVAL.intro}</div>
      <div class="sub" style="font-size:13px;opacity:.7">左右をおして曲がる／曲がりながら「踏ん張り」でドリフト<br>
      カーブの内側の溝で「踏ん張り」を一瞬 → 溝落とし<br>まっすぐ「踏ん張り」→ ブレーキ</div>`, [
      { label: '1本目へ（サイ先行）', onClick: () => {
        // ?run=2 は確認用（2本目から始める）
        game.battle = params.get('run') === '2' ? startRun({ ...startRun(createBattle()), results: ['draw'] }) : startRun(createBattle());
        setupRun();
      } },
    ]);
  };
  const resultText = (r) => (r === 'player' ? 'コビトカバの勝ち！' : r === 'rival' ? `${RIVAL.label}の勝ち…` : '引き分け');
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
    hud.setControlsVisible(false);
    hud.show(`<div class="sub">箱根・旧道 七曲り</div>
      <div class="title" style="font-size:34px">${win ? 'ヌシを倒した！' : `${RIVAL.label}の勝ち`}</div>
      <div class="sub">${win ? 'コビトカバが箱根の新しいヌシだ。' : 'もう一度挑もう。'}</div>`, [
      { label: 'もう一度', onClick: () => { game.battle = startRun(createBattle()); setupRun(); } },
    ]);
  };

  placeRunner(player, game.st, course);
  placeRunner(rival, game.rv, course);
  followCamera(game.st, course, 0, true);
  showTitle();

  let last = performance.now();
  let prevMode = 'run';
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!game.paused) update(dt, now / 1000);
    placeRunner(player, game.st, course);
    placeRunner(rival, game.rv, course);
    const t = now / 1000;
    animateGait(player, { ...game.st, steer: game.input?.steer ?? 0, speed: game.phase === 'title' ? 0 : game.st.speed }, t);
    animateGait(rival, game.rv, t);
    updateEyes(player);
    updateEyes(rival);
    followCamera(game.st, course, dt);
    // ミニマップと速度メーター
    const pp = course.toWorld(game.st.s, game.st.lat), rp = course.toWorld(game.rv.s, game.rv.lat);
    const rc = '#' + new THREE.Color(MODEL_INFO[RIVAL.name].eyeColor).getHexString();
    hud.updateMinimap([{ x: rp.x, z: rp.z, color: rc }, { x: pp.x, z: pp.z, color: '#fff1d6', r: 9 }]);
    hud.setSpeed(game.st.speed * 3.6);
    renderer.render(scene, camera);
    // 後ろから迫られているときだけ、上にバックミラーを出す（目の光が迫ってくるのが見える）
    const behind = game.st.s - game.rv.s;
    if ((game.phase === 'running' || game.phase === 'count') && behind > 0 && behind < 70) renderMirror();
    requestAnimationFrame(frame);
  }

  const mirrorCam = new THREE.PerspectiveCamera(50, 2.4, 0.1, 200);
  function renderMirror() {
    const size = renderer.getSize(new THREE.Vector2());
    // 右上はミニマップなので、ミラーは左寄せ
    const w = Math.round(Math.min(size.x - 140, size.x * 0.62)), h = Math.round(w / 2.4);
    const x = 10, y = Math.round(size.y - h - 64);
    const p = course.toWorld(game.st.s, game.st.lat);
    const b = course.toWorld(Math.max(0, game.st.s - 20), game.st.lat * 0.5);
    mirrorCam.position.set(p.x, p.y + player.height * 1.1, p.z);
    mirrorCam.lookAt(b.x, b.y + 0.6, b.z);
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
    if (game.phase === 'count') {
      const before = Math.ceil(game.countdown);
      game.countdown -= dt;
      if (Math.ceil(game.countdown) !== before) audio.sfx(game.countdown > 0 ? 'count' : 'go');
      hud.setCount(game.countdown > 0 ? String(Math.ceil(game.countdown)) : 'GO!');
      hud.setTop(runLabel());
      if (game.countdown <= -0.5) { game.phase = 'running'; hud.setCount(''); }
      if (game.countdown > 0) return;
    }
    if (game.phase !== 'running') return;
    // ?auto=1 は確認用の自動運転
    const input = params.get('auto') ? rivalInput(game.st, course, 1) : controls.read(t);
    game.input = input;
    hud.setBrace(input.brace);
    game.st = stepRunner(game.st, input, course, dt);
    game.rv = stepRunner(game.rv, rivalInput(game.rv, course, RIVAL.skill), course, dt);
    [game.st, game.rv] = resolveContact(game.st, game.rv, course.width / 2);
    if (game.st.mode !== prevMode && (game.st.mode === 'drift' || game.st.mode === 'mizo')) game.onTrick?.(game.st.mode), hud.trick(game.st.mode);
    if (game.st.mode === 'bump' && prevMode !== 'bump') game.onBump?.();
    prevMode = game.st.mode;

    const b = game.battle;
    const playerLeads = b.leader === 'player';
    const L = playerLeads ? game.st : game.rv, F = playerLeads ? game.rv : game.st;
    game.battle = judgeTick(b, { leaderS: L.s, followerS: F.s, followerSpeed: F.speed, leaderDone: L.finished, followerDone: F.finished }, dt);
    const gap = game.battle.lastGap;
    const meters = Math.abs(L.s - F.s).toFixed(0);
    const who = gap >= 0 ? NAMES[b.leader] : NAMES[playerLeads ? 'rival' : 'player'];
    hud.setTop(`${runLabel()} ・ ${who}が ${Math.abs(gap).toFixed(1)}秒 (${meters}m) 前`);
    if (game.battle.phase !== 'running') {
      game.phase = 'result';
      game.onRunEnd?.(game.battle);
      if (game.battle.phase === 'done') showDone(); else showRunEnd();
    }
  }
  requestAnimationFrame(frame);
}
