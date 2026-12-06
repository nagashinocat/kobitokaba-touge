// 画面の文字とボタン（DOM）。ゲームの中身には触らない。
const css = `
#ui{position:fixed;inset:0;pointer-events:none;font-family:"Hiragino Kaku Gothic ProN","Noto Sans JP",system-ui,sans-serif;color:#fff;
  text-shadow:0 0 6px rgba(0,0,0,.8)}
#ui .brace{position:absolute;left:30%;right:30%;bottom:max(18px,env(safe-area-inset-bottom));height:calc(25% - 30px);max-height:150px;
  border-radius:999px;border:2px solid rgba(255,214,120,.55);background:rgba(255,190,80,.12);display:flex;align-items:center;justify-content:center;
  font-weight:800;font-size:20px;letter-spacing:.1em;color:#ffd890;transition:background .08s}
#ui .brace.on{background:rgba(255,190,80,.45)}
#ui .arrow{position:absolute;top:50%;font-size:42px;opacity:.18;transform:translateY(-50%)}
#ui .arrow.l{left:14px} #ui .arrow.r{right:14px}
#ui .top{position:absolute;top:max(12px,env(safe-area-inset-top));left:0;right:0;text-align:center}
#ui .gap{font-size:15px;opacity:.9}
#ui .trick{position:absolute;top:28%;left:0;right:0;text-align:center;font-size:34px;font-weight:900;font-style:italic;letter-spacing:.06em;
  opacity:0;transition:opacity .25s, transform .25s;transform:scale(.8)}
#ui .trick.show{opacity:1;transform:scale(1)}
#ui .trick.drift{color:#8fe3ff} #ui .trick.mizo{color:#ffd36b}
#ui .center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;
  background:rgba(5,7,13,.55);pointer-events:auto}
#ui .title{font-size:44px;font-weight:900;font-style:italic;letter-spacing:.04em;
  background:linear-gradient(180deg,#fff 0%,#ffd36b 55%,#ff7a2a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 2px 0 #2a0a00)}
#ui .sub{font-size:15px;opacity:.85;line-height:1.7}
#ui .big{font-size:30px;font-weight:900}
#ui button{pointer-events:auto;font:inherit;font-size:20px;font-weight:800;padding:14px 34px;border-radius:999px;border:0;
  background:#ffd36b;color:#1a1206;box-shadow:0 4px 0 #b77a1a}
#ui .count{position:absolute;top:38%;left:0;right:0;text-align:center;font-size:72px;font-weight:900;font-style:italic;color:#ffd36b}
`;

export function createHud(root) {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  root.innerHTML = `
    <div class="arrow l">◀</div><div class="arrow r">▶</div>
    <div class="brace">踏ん張り</div>
    <div class="top"><div class="gap"></div></div>
    <div class="trick"></div>
    <div class="count"></div>`;
  const $ = (s) => root.querySelector(s);
  let trickTimer = 0;
  let overlay = null;
  return {
    setBrace(on) { $('.brace').classList.toggle('on', on); },
    setTop(text) { $('.gap').textContent = text; },
    setCount(text) { $('.count').textContent = text; },
    trick(kind) {
      const el = $('.trick');
      el.className = `trick show ${kind}`;
      el.textContent = kind === 'drift' ? 'ドリフト！' : '溝落とし！';
      clearTimeout(trickTimer);
      trickTimer = setTimeout(() => el.classList.remove('show'), 700);
    },
    /** 真ん中に画面を出す。buttons: [{label, onClick}] */
    show(html, buttons = []) {
      overlay?.remove();
      overlay = document.createElement('div');
      overlay.className = 'center';
      overlay.innerHTML = html;
      for (const b of buttons) {
        const el = document.createElement('button');
        el.textContent = b.label;
        el.addEventListener('click', (e) => { e.stopPropagation(); b.onClick(); });
        el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
        overlay.appendChild(el);
      }
      root.appendChild(overlay);
    },
    hide() { overlay?.remove(); overlay = null; },
    setControlsVisible(v) {
      for (const s of ['.brace', '.arrow.l', '.arrow.r']) $(s).style.display = v ? '' : 'none';
    },
  };
}
