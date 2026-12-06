// タッチ・キーボード → {steer, brace, tap}
// steer: 1=左, -1=右, 0=まっすぐ（lat 正が左なのに合わせる）
// tap: 踏ん張りを押した瞬間の1フレームだけ true（溝落としの合図）
export const BRACE_ZONE = { top: 0.75, left: 0.3, right: 0.7 };

export function inBraceZone(x, y, w, h) {
  return y >= h * BRACE_ZONE.top && x >= w * BRACE_ZONE.left && x <= w * BRACE_ZONE.right;
}

/** 純粋関数。touches: 画面上の指 {id,x,y}[]、prev: 前回の next */
export function reduceTouches(touches, w, h, prev, now) {
  let left = false, right = false, brace = false;
  for (const t of touches) {
    if (inBraceZone(t.x, t.y, w, h)) brace = true;
    else if (t.x < w / 2) left = true;
    else right = true;
  }
  const steer = left === right ? 0 : left ? 1 : -1;
  const wasBrace = prev?.brace ?? false;
  const tap = brace && !wasBrace;
  return { steer, brace, tap, next: { brace, since: tap ? now : prev?.since ?? now } };
}

export function createControls(el) {
  const touches = new Map();
  const keys = new Set();
  let prev = null;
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
  const clearAll = () => { touches.clear(); keys.clear(); };
  // マウス（PC）も1本の指として扱う
  let mouseDown = false;
  const mouse = (e, down) => {
    const r = rect();
    if (down !== undefined) mouseDown = down;
    if (mouseDown) touches.set('m', { id: 'm', x: e.clientX - r.left, y: e.clientY - r.top });
    else touches.delete('m');
  };
  const handlers = {
    touchstart: put, touchmove: put, touchend: drop, touchcancel: (e) => { drop(e); clearAll(); },
    mousedown: (e) => mouse(e, true), mousemove: (e) => mouse(e), mouseup: (e) => mouse(e, false),
  };
  for (const [k, f] of Object.entries(handlers)) el.addEventListener(k, f, { passive: false });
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
      // キーボードを仮想の指に変換
      if (keys.has('ArrowLeft')) list.push({ id: 'kl', x: 1, y: 1 });
      if (keys.has('ArrowRight')) list.push({ id: 'kr', x: r.width - 1, y: 1 });
      if (keys.has('Space') || keys.has('ArrowDown')) list.push({ id: 'kb', x: r.width / 2, y: r.height - 1 });
      const out = reduceTouches(list, r.width, r.height, prev, now);
      prev = out.next;
      return { steer: out.steer, brace: out.brace, tap: out.tap };
    },
    clear: clearAll,
    handlers,
  };
}
