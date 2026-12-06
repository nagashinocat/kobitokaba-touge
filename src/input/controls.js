// タッチ・キーボード → {steer, brace, tap}
// steer: -1〜1（+ が左, - が右。lat 正が左なのに合わせる）。どこを触っても、そこを中心にスティックが出る
// tap: 踏ん張りを押した瞬間の1フレームだけ true（溝落としの合図）
export const BRACE_ZONE = { top: 0.75, left: 0.3, right: 0.7 };
export const STICK_RADIUS = (w, h) => Math.min(w, h) * 0.16;
const DEAD = 0.1;

export function inBraceZone(x, y, w, h) {
  return y >= h * BRACE_ZONE.top && x >= w * BRACE_ZONE.left && x <= w * BRACE_ZONE.right;
}

/** 純粋関数。touches: 画面上の指 {id,x,y}[]、prev: 前回の next、keySteer: キーボードの左右 */
export function reduceTouches(touches, w, h, prev, now, keySteer = 0) {
  let brace = false;
  let stickId = prev?.stickId ?? null, ox = prev?.ox, oy = prev?.oy;
  const braceIds = new Set(prev?.braceIds ?? []);
  // 前の指が離れたら、スティック・ボタンの持ち主を外す
  const alive = new Set(touches.map((t) => t.id));
  if (stickId !== null && !alive.has(stickId)) stickId = null;
  for (const id of [...braceIds]) if (!alive.has(id)) braceIds.delete(id);
  for (const t of touches) {
    const known = t.id === stickId || braceIds.has(t.id);
    if (!known) {
      if (inBraceZone(t.x, t.y, w, h)) braceIds.add(t.id);
      else if (stickId === null) { stickId = t.id; ox = t.x; oy = t.y; }
    }
  }
  // ボタンから始めた指は、外へすべり出たら踏ん張り解除（スティックにはしない）
  for (const t of touches) if (braceIds.has(t.id) && inBraceZone(t.x, t.y, w, h)) brace = true;
  let steer = 0, stick = null;
  const st = touches.find((t) => t.id === stickId);
  if (st) {
    const R = STICK_RADIUS(w, h);
    const v = Math.max(-1, Math.min(1, -(st.x - ox) / R));
    steer = Math.abs(v) < DEAD ? 0 : v;
    stick = { ox, oy, x: st.x, y: st.y };
  } else if (keySteer) {
    steer = keySteer;
  }
  const wasBrace = prev?.brace ?? false;
  const tap = brace && !wasBrace;
  return { steer, brace, tap, stick, next: { brace, stickId: st ? stickId : null, ox, oy, braceIds: [...braceIds] } };
}

export function createControls(el) {
  const touches = new Map();
  const keys = new Set();
  let prev = null;
  let last = { stick: null };
  const rect = () => el.getBoundingClientRect();
  const put = (e) => {
    const r = rect();
    for (const t of e.changedTouches) touches.set(t.identifier, { id: t.identifier, x: t.clientX - r.left, y: t.clientY - r.top });
    e.preventDefault();
  };
  const drop = (e) => {
    for (const t of e.changedTouches) touches.delete(t.identifier);
    e.preventDefault();
  };
  const clearAll = () => { touches.clear(); keys.clear(); prev = null; };
  // マウス（PC）も1本の指として扱う。canvas の外で離しても解除する
  let mouseDown = false;
  const mouse = (e, down) => {
    const r = rect();
    if (down !== undefined) mouseDown = down;
    if (mouseDown) touches.set('m', { id: 'm', x: e.clientX - r.left, y: e.clientY - r.top });
    else touches.delete('m');
  };
  const handlers = {
    touchstart: put, touchmove: put, touchend: drop, touchcancel: drop,
    mousedown: (e) => mouse(e, true), mousemove: (e) => mouse(e),
  };
  for (const [k, f] of Object.entries(handlers)) el.addEventListener(k, f, { passive: false });
  addEventListener('mouseup', (e) => mouse(e, false));
  const kd = (e) => { if (['ArrowLeft', 'ArrowRight', 'Space', 'ArrowDown'].includes(e.code)) { keys.add(e.code); e.preventDefault(); } };
  const ku = (e) => keys.delete(e.code);
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  addEventListener('blur', clearAll);
  document.addEventListener('visibilitychange', clearAll);

  return {
    read(now = performance.now() / 1000) {
      const r = rect();
      const list = [...touches.values()];
      if (keys.has('Space') || keys.has('ArrowDown')) list.push({ id: 'kb', x: r.width / 2, y: r.height - 1 });
      const keySteer = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
      const out = reduceTouches(list, r.width, r.height, prev, now, keySteer);
      prev = out.next;
      last = out;
      return { steer: out.steer, brace: out.brace, tap: out.tap };
    },
    /** 画面に描くスティックの位置（なければ null） */
    stick: () => last.stick,
    radius: () => { const r = rect(); return STICK_RADIUS(r.width, r.height); },
    clear: clearAll,
    handlers,
  };
}
