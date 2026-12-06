// 撮影用の台本（?film=promo / ?film=howto）。外から window.__film.next() で1コマずつ進める。
import { hairpinRanges } from './view/road.js';
import { findStraight } from './view/landmarks.js';
import { rivalInput, resetAi } from './sim/ai.js';
import { createRunner } from './sim/runner.js';

const FPS = 30;
const byId = (api, id) => api.COURSES.find((c) => c.id === id);

// ---- 道具 ----
async function go(api, id, { mode = 'battle', run = 1 } = {}) {
  const def = byId(api, id);
  api.game.mode = mode;
  api.film.noJudge = true; // 撮影中は勝ち負けを決めない
  const hint = document.querySelector('#ui .hint'); if (hint) hint.style.visibility = 'hidden';
  await api.enterCourse(def);
  api.hud.hide();
  if (mode === 'ta') api.setupRun(); else api.startBattle(run);
  // カウントダウンをとばして、すぐ走っている場面から
  api.game.countdown = -1;
  api.game.phase = 'running';
  api.hud.setCount('');
  resetAi();
}
function put(api, who, s, lat = 0, speed = 20, extra = {}) {
  const g = api.game;
  const animal = who === 'st' ? 'kobitokaba' : g.def.rival;
  g[who] = { ...createRunner(animal, s, lat), speed, ...extra };
}
const pins = (api) => hairpinRanges(api.game.course, 1 / 15);
const ai = (abilities = { mizo: true }, skill = 0.97) => (st, course) => rivalInput(st, course, skill, abilities);
// ヘアピンでドリフトして、決めた時刻に放す
function driftThenRelease(releaseAt) {
  return (st, course, t, local) => {
    const k = course.curvatureAt(st.s + 5);
    const steer = Math.abs(k) > 1 / 40 ? Math.sign(k) : rivalInput(st, course, 1, {}).steer;
    return { steer, brace: local < releaseAt, tap: false };
  };
}
// 自分より前を走るヌシの、斜め前から見るカメラ
function rivalFaceCam(api, ahead = 7, side = 2.6, height = 1.7) {
  return () => {
    const g = api.game, c = g.course;
    const cam = c.toWorld(g.rv.s + ahead, g.rv.lat + side);
    const look = c.toWorld(g.rv.s - 2, g.rv.lat);
    api.camera.position.set(cam.x, cam.y + height, cam.z);
    api.camera.lookAt(look.x, look.y + 1.2, look.z);
  };
}
// コビトカバの斜め前・外側を低く並走し、いつもコビトカバを画面の真ん中に入れるカメラ
function sideCam(api, side = 3.2, ahead = 2.5, height = 0.9) {
  const pos = { x: 0, y: 0, z: 0 };
  return () => {
    const g = api.game, c = g.course;
    const k = c.curvatureAt(g.st.s);
    const out = -(Math.sign(k) || 1);
    const cam = c.toWorld(g.st.s + ahead, g.st.lat + out * side);
    api.player.root.getWorldPosition(pos.v ??= api.camera.position.clone());
    const p = pos.v;
    api.camera.position.set(cam.x, cam.y + height, cam.z);
    api.camera.lookAt(p.x, p.y + 0.5, p.z);
  };
}
const cap = (title, sub) => `<div class="cap">${title}${sub ? `<small>${sub}</small>` : ''}</div>`;
const LOGO = '<div class="logo" data-text="頭文字動物">頭文字動物</div><div class="tagline">コビトカバ、峠を攻める。</div>';

// ---- 台本 ----
function promo(api) {
  const P = (id) => pins(api);
  return [
    { dur: 4.6, async enter() {
      await go(api, 'hakone', { run: 2 });
      const p = P()[2];
      put(api, 'st', p.s0 - 30, 0.5, 24); put(api, 'rv', p.s0 - 37, -0.8, 26);
      api.film.input = ai();
    }, tick(t) { api.hud.setCaption(t < 1.8 ? cap('背後に、ヌシ。') : null); } },
    { dur: 2.6, scale: 0.35, enter() {
      api.film.camera = sideCam(api, 2.8, 2.2, 0.7);
    }, tick() { api.hud.setCaption(LOGO, true); } },
    ...[
      ['akagi', 'キリン', (c) => 300],
      ['irohazaka', 'ゴリラ', () => pins(api)[3].s0 - 8],
      ['usui', 'パンダ', (c) => (findStraight(c, 50)?.s0 ?? 600) + 12],
      ['haruna', 'カバ', () => pins(api)[1].s0 - 6],
    ].map(([id, label, at]) => ({ dur: 1.9, async enter() {
      api.film.camera = null; api.film.input = null;
      await go(api, id, { run: 1 });
      const s = at(api.game.course);
      put(api, 'rv', s, 0.4, 20); put(api, 'st', s - 6, -0.6, 21);
      api.film.input = ai();
      api.film.camera = rivalFaceCam(api);
    }, tick() { api.hud.setCaption(cap(`${api.game.def.data.name} × ${label}`, api.game.def.data.sub)); } })),
    { dur: 3.4, async enter() {
      api.film.camera = null;
      await go(api, 'akagi', { run: 1 });
      put(api, 'st', 40, 0, 27.4); put(api, 'rv', 2, 0, 20);
      api.film.input = () => ({ steer: 0, brace: false, tap: false });
      api.film.noMirror = true;
    }, tick(t) {
      const st = api.game.st; const c = api.game.course;
      api.film.input = (s, course) => ({ ...rivalInput(s, course, 1, {}), brace: false });
      api.hud.setCaption(cap('最高速 110km/h', st.speed * 3.6 > 100 ? '100km/hを超えると キンコン♪' : ''));
    } },
    { dur: 3.4, async enter() {
      api.film.noMirror = false;
      await go(api, 'hakone', { run: 1 });
      const p = pins(api)[4];
      put(api, 'st', p.s0 - 4, 0.6, 20); put(api, 'rv', p.s0 + 40, 0, 18);
      api.film.input = driftThenRelease(1.5);
      api.film.camera = sideCam(api);
    }, tick(t) { api.hud.setCaption(cap(t < 1.5 ? 'ドリフト！' : '放して、加速！')); } },
    { dur: 3.0, async enter() {
      api.film.camera = null;
      const p = pins(api)[5];
      const k = api.game.course.curvatureAt(p.s0 + 6);
      put(api, 'st', p.s0 - 12, Math.sign(k) * 2.7, 17); put(api, 'rv', p.s0 + 50, 0, 18);
      api.film.input = ai({ mizo: true }, 0.97);
    }, tick() { api.hud.setCaption(cap('溝落とし！', 'カーブ内側の溝に足をかける')); } },
    { dur: 3.2, async enter() {
      api.film.input = ai();
      await go(api, 'haruna', { mode: 'ta' });
      put(api, 'st', 200, 0, 20);
      api.game.taTime = 83.45;
      api.game.phase = 'result';
      api.showTaResult();
    }, tick() { api.hud.setCaption(null); } },
    { dur: 3.6, scale: 0.4, async enter() {
      api.hud.hide();
      await go(api, 'irohazaka', { run: 2 });
      const p = pins(api)[6];
      put(api, 'st', p.s0 - 10, 0, 20); put(api, 'rv', p.s0 - 16, 0, 21);
      api.film.input = ai();
      api.film.camera = sideCam(api, 3.4, 3, 1.0);
      api.film.noMirror = true;
      api.hud.setControlsVisible(false);
    }, tick() {
      api.hud.setCaption(`${LOGO}<div class="cap" style="margin-top:14px">スマホのブラウザですぐ遊べる<small>nagashinocat.github.io/kobitokaba-touge<br>制作 ながしの猫 @nagashino_cat</small></div>`, true);
    } },
  ];
}

function howto(api) {
  const stick = (input) => {
    const R = Math.min(innerWidth, innerHeight) * 0.16, ox = innerWidth * 0.5, oy = innerHeight * 0.62;
    return input ? { ox, oy, x: ox - input.steer * R, y: oy } : null;
  };
  // 入力を見せる（スティックとボタンを画面に出す）
  const show = (fn) => (st, course, t, local) => { const i = fn(st, course, t, local); api.film.stick = stick(i); return i; };
  return [
    { dur: 2.6, async enter() {
      await go(api, 'hakone', { run: 1 });
      put(api, 'st', 30, 0, 18); put(api, 'rv', 50, 0, 18);
      api.film.input = show(ai({}));
      api.hud.setControlsVisible(false);
    }, tick() { api.hud.setCaption(`${LOGO}<div class="cap" style="margin-top:14px">あそびかた</div>`, true); } },
    { dur: 6, enter() {
      api.hud.setControlsVisible(true);
      put(api, 'st', 120, 0, 18); put(api, 'rv', 150, 0, 18);
      api.film.input = show(ai({}, 0.9));
    }, tick() { api.hud.setCaption(cap('スティックで曲がる', '画面のどこでも触ると、そこにスティック。<br>左右にずらして曲がる。走るのは自動')); } },
    { dur: 4.5, enter() {
      const p = pins(api)[1];
      put(api, 'st', p.s0 - 60, 0, 29); put(api, 'rv', p.s0 + 40, 0, 18);
      api.film.input = show((st, course, t, local) => ({ steer: 0, brace: local > 0.8 && local < 3.0, tap: false }));
    }, tick() { api.hud.setCaption(cap('まっすぐ「踏ん張り」でブレーキ', 'カーブの手前で速さを落とす')); } },
    { dur: 4.5, enter() {
      const p = pins(api)[2];
      put(api, 'st', p.s0 - 4, 0.6, 20); put(api, 'rv', p.s0 + 60, 0, 18);
      api.film.input = show(driftThenRelease(3.0));
      api.film.camera = sideCam(api);
    }, tick() { api.hud.setCaption(cap('曲がりながら「踏ん張り」でドリフト', '4本足で横すべりしながら曲がる')); } },
    { dur: 3.5, enter() {
      const p = pins(api)[3];
      put(api, 'st', p.s0 - 2, 0.6, 20, { mode: 'drift', driftTime: 1.4, braceHeld: true });
      put(api, 'rv', p.s0 + 60, 0, 18);
      api.film.input = show(driftThenRelease(0.4));
    }, tick() { api.hud.setCaption(cap('長くドリフトして放すと、加速！', 'ながくドリフトするほど強い')); } },
    { dur: 5.5, enter() {
      api.film.camera = null;
      const p = pins(api)[4];
      const k = api.game.course.curvatureAt(p.s0 + 6);
      put(api, 'st', p.s0 - 12, Math.sign(k) * 2.7, 17); put(api, 'rv', p.s0 + 60, 0, 18);
      api.film.input = show(ai({ mizo: true }, 0.97));
    }, tick() { api.hud.setCaption(cap('溝落とし', 'カーブ内側の溝で「踏ん張り」を一瞬。<br>速さを落とさず、鋭く曲がる')); } },
    { dur: 6, async enter() {
      api.film.stick = undefined;
      await go(api, 'hakone', { run: 2 });
      put(api, 'st', 300, 0.4, 24); put(api, 'rv', 290, -0.6, 26);
      api.film.input = show(ai());
    }, tick() { api.hud.setCaption(cap('先行・後追いの2本勝負', '後追いは2秒前に出れば勝ち／先行は3秒はなせば勝ち<br>迫るヌシの目が、左上のミラーに映る')); } },
    { dur: 4, async enter() {
      await go(api, 'akagi', { run: 1 });
      put(api, 'st', 40, 0, 27.4); put(api, 'rv', 2, 0, 20);
      api.film.noMirror = true;
      api.film.input = show((s, course) => ({ ...rivalInput(s, course, 1, {}), brace: false }));
    }, tick() { api.hud.setCaption(cap('最高速 110km/h', '100km/hを超えるとキンコン♪')); } },
    { dur: 4, async enter() {
      api.film.stick = null;
      await go(api, 'haruna', { mode: 'ta' });
      put(api, 'st', 200, 0, 20);
      api.game.taTime = 83.45;
      api.game.phase = 'result';
      api.showTaResult();
    }, tick() { api.hud.setCaption(null); } },
    { dur: 3, scale: 0.5, async enter() {
      api.hud.hide();
      api.film.noMirror = false;
      await go(api, 'irohazaka', { run: 1 });
      const p = pins(api)[5];
      put(api, 'rv', p.s0 - 2, 0.4, 20); put(api, 'st', p.s0 - 8, -0.6, 21);
      api.film.input = ai();
      api.film.camera = rivalFaceCam(api, 8, 3, 1.4);
      api.hud.setControlsVisible(false);
    }, tick() { api.hud.setCaption(`${LOGO}<div class="cap" style="margin-top:14px">ヌシを倒して、峠の伝説に。</div>`, true); } },
  ];
}

export function createFilm(api, which) {
  const shots = which === 'howto' ? howto(api) : promo(api);
  const starts = [];
  let total = 0;
  for (const s of shots) { starts.push(total); total += Math.round(s.dur * FPS); }
  let frame = 0, cur = -1, local = 0;
  // 入力の関数に、その場面の経過時間も渡す
  const wrapInput = () => {
    const f = api.film.input;
    if (f && !f.__wrapped) { const w = (st, c, t) => f(st, c, t, local); w.__wrapped = true; api.film.input = w; }
  };
  return {
    frames: total,
    shotStarts: starts.map((s, i) => ({ frame: s, dur: shots[i].dur })),
    async next() {
      const i = starts.findLastIndex((s) => s <= frame);
      if (i !== cur) { cur = i; local = 0; await shots[i].enter?.(); }
      wrapInput();
      shots[i].tick?.(local);
      const dt = (1 / FPS) * (shots[i].scale ?? 1);
      api.step(dt);
      local += 1 / FPS;
      frame++;
      return frame < total;
    },
  };
}
