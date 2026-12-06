// 画面の文字とボタン（DOM）。ゲームの中身には触らない。
const css = `
#ui{position:fixed;inset:0;pointer-events:none;font-family:"Hiragino Kaku Gothic ProN","Noto Sans JP",system-ui,sans-serif;color:#fff;
  text-shadow:0 0 6px rgba(0,0,0,.8)}
#ui .brace{position:absolute;left:30%;right:30%;bottom:max(18px,env(safe-area-inset-bottom));height:calc(25% - 30px);max-height:150px;
  border-radius:999px;border:2px solid rgba(255,214,120,.55);background:rgba(255,190,80,.12);display:flex;align-items:center;justify-content:center;
  font-weight:800;font-size:20px;letter-spacing:.1em;color:#ffd890;transition:background .08s}
#ui .brace.on{background:rgba(255,190,80,.45)}
#ui .stick{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(255,255,255,.07);display:none;transform:translate(-50%,-50%)}
#ui .stick .knob{position:absolute;left:50%;top:50%;width:44%;height:44%;border-radius:50%;background:rgba(255,241,214,.85);
  box-shadow:0 0 14px rgba(255,241,214,.6);transform:translate(-50%,-50%)}
#ui .hint{position:absolute;left:0;right:0;top:56%;text-align:center;font-size:14px;opacity:.55;transition:opacity .4s}
#ui .howto .card{width:min(88vw,380px);background:rgba(255,255,255,.07);border-radius:18px;padding:16px 18px;text-align:left}
#ui .howto .card h3{margin:6px 0 4px;font-size:22px}
#ui .howto .card p{margin:6px 0;font-size:15px;line-height:1.6;opacity:.92}
#ui .howto svg{display:block;width:100%;height:auto;max-height:30vh}
#ui .howto .dots{display:flex;gap:6px;justify-content:center}
#ui .howto .dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.3)}
#ui .howto .dots i.on{background:#ffd36b}
#ui .howto .row{display:flex;gap:10px}
#ui .howto button.ghost{background:transparent;color:#fff;box-shadow:none;border:1px solid rgba(255,255,255,.4)}
#ui .top{position:absolute;top:max(10px,env(safe-area-inset-top));left:12px;right:166px;text-align:left}
#ui .gap{font-size:13px;opacity:.9;line-height:1.4}
#ui canvas.minimap{position:absolute;top:max(8px,env(safe-area-inset-top));right:8px;width:150px;height:100px;
  border-radius:12px;background:rgba(5,8,18,.55);border:1px solid rgba(255,255,255,.18)}
#ui canvas.speedo{position:absolute;left:10px;bottom:max(14px,env(safe-area-inset-bottom));width:min(26vw,118px);height:min(26vw,118px)}
#ui .trick{position:absolute;top:28%;left:0;right:0;text-align:center;font-size:34px;font-weight:900;font-style:italic;letter-spacing:.06em;
  opacity:0;transition:opacity .25s, transform .25s;transform:scale(.8)}
#ui .trick.show{opacity:1;transform:scale(1)}
#ui .trick.drift{color:#8fe3ff} #ui .trick.mizo{color:#ffd36b} #ui .trick.boost{color:#ff9a5a}
#ui .center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;
  background:rgba(5,7,13,.55);pointer-events:auto}
#ui .title{font-size:44px;font-weight:900;font-style:italic;letter-spacing:.04em;
  background:linear-gradient(180deg,#fff 0%,#ffd36b 55%,#ff7a2a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 2px 0 #2a0a00)}
#ui .sub{font-size:15px;opacity:.85;line-height:1.7}
#ui .big{font-size:30px;font-weight:900}
/* テクノっぽいボタン: 斜めに切った形、ネオンの縁、走る光のすじ */
#ui button{pointer-events:auto;position:relative;overflow:hidden;font:inherit;font-size:19px;font-weight:900;font-style:italic;letter-spacing:.12em;
  padding:13px 40px;border:0;border-radius:0;color:#eafcff;background:linear-gradient(100deg,rgba(0,40,70,.85),rgba(40,0,70,.85));
  clip-path:polygon(14px 0,100% 0,calc(100% - 14px) 100%,0 100%);
  box-shadow:inset 0 0 0 2px rgba(0,240,255,.7),0 0 18px rgba(0,240,255,.35);text-shadow:0 0 8px rgba(0,240,255,.8);min-width:min(70vw,260px)}
#ui button::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 20%,rgba(255,255,255,.55) 45%,transparent 60%);
  transform:translateX(-120%);animation:sheen 2.2s cubic-bezier(.6,0,.2,1) infinite}
#ui button::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#00f0ff,#ff2bd6)}
#ui button:active{transform:scale(.97)}
#ui a.btnlink{pointer-events:auto;display:block;text-align:center;text-decoration:none;font-size:19px;font-weight:900;font-style:italic;letter-spacing:.12em;
  padding:13px 40px;color:#fff;background:linear-gradient(100deg,#111,#2a2a2a);clip-path:polygon(14px 0,100% 0,calc(100% - 14px) 100%,0 100%);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.8);min-width:min(70vw,260px)}
@keyframes sheen{0%{transform:translateX(-120%)}60%,100%{transform:translateX(120%)}}
#ui .logo{position:relative;font-size:clamp(46px,15vw,72px);font-weight:900;font-style:italic;letter-spacing:.02em;line-height:1;color:#f4fdff;
  transform:skewX(-10deg);text-shadow:0 0 6px #fff,0 0 16px rgba(0,240,255,.95),0 0 34px rgba(0,240,255,.6),4px 4px 0 #ff2bd6,7px 7px 0 rgba(40,0,70,.9)}
/* スピードの残像（文字の後ろに流れる色の線） */
#ui .logo::before{content:attr(data-text);position:absolute;left:0;top:0;z-index:-1;color:transparent;-webkit-text-stroke:2px rgba(255,43,214,.55);
  transform:translateX(-14px);animation:trail .9s linear infinite}
#ui .logo::after{content:"";position:absolute;left:-30vw;right:-30vw;top:50%;height:2px;z-index:-1;
  background:repeating-linear-gradient(90deg,rgba(0,240,255,.8) 0 40px,transparent 40px 90px);animation:dash .6s linear infinite}
@keyframes trail{0%{transform:translateX(-6px);opacity:.9}100%{transform:translateX(-26px);opacity:0}}
@keyframes dash{to{background-position:-90px 0}}
#ui .tagline{font-size:15px;font-weight:700;letter-spacing:.3em;color:#bff6ff;text-shadow:0 0 8px rgba(0,240,255,.8);margin-bottom:18px}
#ui .center.titlemode{background:radial-gradient(ellipse at center,rgba(5,7,13,0) 30%,rgba(5,7,13,.55) 100%);justify-content:flex-end;
  padding-bottom:max(48px,env(safe-area-inset-bottom))}
/* タイトルの集中線（まん中は空ける） */
#ui .center.titlemode::before{content:"";position:absolute;inset:-20%;pointer-events:none;
  background:repeating-conic-gradient(from 0deg at 50% 58%,rgba(255,255,255,.10) 0deg .6deg,transparent .6deg 5deg);
  -webkit-mask:radial-gradient(ellipse at 50% 58%,transparent 26%,#000 62%);mask:radial-gradient(ellipse at 50% 58%,transparent 26%,#000 62%);
  animation:burst .12s steps(2) infinite}
@keyframes burst{50%{transform:rotate(1.5deg)}}
#ui .center.titlemode .logo{position:absolute;top:22%;left:50%;transform:translate(-50%,-50%) skewX(-10deg);white-space:nowrap}
#ui .center.titlemode .tagline{position:absolute;top:calc(22% + 52px);left:0;right:0}
@media (prefers-reduced-motion:reduce){#ui button::before,#ui .logo::before,#ui .logo::after,#ui .center.titlemode::before{animation:none}}
#ui .select{gap:10px;justify-content:flex-start;padding-top:max(40px,env(safe-area-inset-top));overflow-y:auto}
#ui .select .item{pointer-events:auto;width:min(86vw,360px);text-align:left;padding:12px 22px;font-size:18px;font-weight:900;letter-spacing:.06em}
#ui .select .item small{display:block;font-size:13px;font-weight:500;opacity:.75;margin-top:2px}
#ui .select .item.locked{opacity:.35}
#ui .select .item.cleared{border:1px solid rgba(255,211,107,.6)}
#ui .caption{position:absolute;left:0;right:0;top:15%;text-align:center;padding:0 16px;pointer-events:none;display:none}
#ui .caption .cap{display:inline-block;font-size:26px;font-weight:900;font-style:italic;line-height:1.35;color:#fff;letter-spacing:.04em;
  padding:10px 22px;background:linear-gradient(100deg,rgba(0,40,70,.82),rgba(40,0,70,.82));clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%);
  box-shadow:inset 0 0 0 2px rgba(0,240,255,.7);text-shadow:0 0 8px rgba(0,240,255,.8)}
#ui .caption .cap small{display:block;font-size:15px;font-weight:700;font-style:normal;letter-spacing:.02em;opacity:.95}
#ui .caption.center{top:34%}
/* 会話: 顔の窓とセリフの窓 */
#ui .talk{position:absolute;left:0;right:0;bottom:0;top:0;pointer-events:auto;background:linear-gradient(180deg,transparent 40%,rgba(5,7,13,.75) 100%)}
#ui .talk .box{position:absolute;left:12px;right:12px;bottom:max(24px,env(safe-area-inset-bottom));display:flex;gap:10px;align-items:flex-end}
#ui .talk .box.player{flex-direction:row-reverse}
#ui .talk .face{flex:none;width:min(30vw,120px);aspect-ratio:1;border-radius:10px;overflow:hidden;
  box-shadow:0 0 0 3px var(--c,#00f0ff),0 0 18px var(--c,#00f0ff);background:#101830}
#ui .talk .face img{width:100%;height:100%;object-fit:cover;display:block}
#ui .talk .msg{position:relative;flex:1;min-height:110px;padding:12px 14px 16px;border-radius:10px;background:rgba(10,14,30,.92);
  box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)}
#ui .talk .name{display:inline-block;font-size:14px;font-weight:900;letter-spacing:.1em;padding:2px 10px;margin-bottom:6px;color:#0a0e1e;background:var(--c,#00f0ff)}
#ui .talk .text{font-size:18px;line-height:1.6;font-weight:700;min-height:3.2em}
#ui .talk .more{position:absolute;right:16px;bottom:8px;font-size:14px;opacity:.8;animation:blink .8s steps(2) infinite}
#ui .talk .skip{position:absolute;top:max(14px,env(safe-area-inset-top));right:12px;min-width:0;padding:8px 18px;font-size:14px}
@keyframes blink{50%{opacity:0}}
#ui .count{position:absolute;top:38%;left:0;right:0;text-align:center;font-size:72px;font-weight:900;font-style:italic;color:#ffd36b}
`;

export function createHud(root) {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  root.innerHTML = `
    <div class="stick"><div class="knob"></div></div>
    <div class="hint">どこでも触ってスティック</div>
    <div class="brace">踏ん張り</div>
    <div class="top"><div class="gap"></div></div>
    <canvas class="minimap" width="300" height="200"></canvas>
    <canvas class="speedo" width="236" height="236"></canvas>
    <div class="trick"></div>
    <div class="count"></div>
    <div class="caption"></div>`;
  const $ = (s) => root.querySelector(s);
  let trickTimer = 0;
  // ミニマップ: コースの形を一度だけ描き、毎フレーム点だけ描き足す
  const mm = $('canvas.minimap'), mmx = mm.getContext('2d');
  let mmBase = null, mmT = null;
  // 速度メーター
  const sp = $('canvas.speedo'), spx = sp.getContext('2d');
  let lastKmh = -1;
  let overlay = null;
  return {
    /** points: コースを等間隔に並べた {x,z}（ワールド座標） */
    setupMinimap(points) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of points) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
      const pad = 18, W = mm.width, H = mm.height;
      const k = Math.min((W - pad * 2) / (maxX - minX || 1), (H - pad * 2) / (maxZ - minZ || 1));
      const ox = (W - (maxX - minX) * k) / 2, oz = (H - (maxZ - minZ) * k) / 2;
      mmT = (x, z) => [ox + (x - minX) * k, oz + (z - minZ) * k];
      mmBase = document.createElement('canvas');
      mmBase.width = W; mmBase.height = H;
      const g = mmBase.getContext('2d');
      g.lineJoin = g.lineCap = 'round';
      for (const [w, c] of [[9, 'rgba(0,0,0,.6)'], [5, 'rgba(230,230,240,.85)']]) {
        g.beginPath();
        points.forEach((p, i) => { const [a, b] = mmT(p.x, p.z); i ? g.lineTo(a, b) : g.moveTo(a, b); });
        g.strokeStyle = c; g.lineWidth = w; g.stroke();
      }
      const [gx, gz] = mmT(points[points.length - 1].x, points[points.length - 1].z);
      g.fillStyle = '#ffd36b'; g.fillRect(gx - 5, gz - 5, 10, 10); // ゴール
    },
    /** dots: [{x, z, color, r}] */
    updateMinimap(dots) {
      if (!mmBase) return;
      mmx.clearRect(0, 0, mm.width, mm.height);
      mmx.drawImage(mmBase, 0, 0);
      for (const d of dots) {
        const [a, b] = mmT(d.x, d.z);
        mmx.beginPath(); mmx.arc(a, b, d.r ?? 8, 0, 7);
        mmx.fillStyle = d.color; mmx.fill();
        mmx.lineWidth = 3; mmx.strokeStyle = '#000'; mmx.stroke();
      }
    },
    setSpeed(kmh) {
      const v = Math.round(kmh);
      if (v === lastKmh) return;
      lastKmh = v;
      const W = sp.width, c = W / 2, R = W * 0.44, max = 140;
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      spx.clearRect(0, 0, W, W);
      spx.beginPath(); spx.arc(c, c, R + 6, 0, 7); spx.fillStyle = 'rgba(5,8,18,.6)'; spx.fill();
      spx.lineWidth = 10; spx.lineCap = 'butt';
      spx.beginPath(); spx.arc(c, c, R - 8, a0, a1); spx.strokeStyle = 'rgba(255,255,255,.15)'; spx.stroke();
      const frac = Math.min(1, kmh / max);
      spx.beginPath(); spx.arc(c, c, R - 8, a0, a0 + (a1 - a0) * frac);
      spx.strokeStyle = kmh >= 100 ? '#ff6a3a' : '#ffd36b'; spx.stroke();
      // 100km/h から上は赤い帯
      spx.lineWidth = 4;
      spx.beginPath(); spx.arc(c, c, R + 1, a0 + (a1 - a0) * (100 / max), a1); spx.strokeStyle = 'rgba(255,70,50,.7)'; spx.stroke();
      spx.lineWidth = 10;
      spx.fillStyle = 'rgba(255,255,255,.8)'; spx.font = '600 18px system-ui'; spx.textAlign = 'center'; spx.textBaseline = 'middle';
      for (let t = 0; t <= max; t += 20) {
        const a = a0 + (a1 - a0) * (t / max);
        spx.fillText(String(t), c + Math.cos(a) * (R - 34), c + Math.sin(a) * (R - 34));
      }
      const a = a0 + (a1 - a0) * frac;
      spx.strokeStyle = '#ff4a3a'; spx.lineWidth = 5; spx.lineCap = 'round';
      spx.beginPath(); spx.moveTo(c, c); spx.lineTo(c + Math.cos(a) * (R - 14), c + Math.sin(a) * (R - 14)); spx.stroke();
      spx.beginPath(); spx.arc(c, c, 7, 0, 7); spx.fillStyle = '#ff4a3a'; spx.fill();
      spx.fillStyle = '#fff'; spx.font = '900 40px system-ui';
      spx.fillText(String(v), c, c + R * 0.42);
      spx.font = '600 15px system-ui'; spx.fillStyle = 'rgba(255,255,255,.7)';
      spx.fillText('km/h', c, c + R * 0.74);
    },
    /** stick: {ox,oy,x,y}|null、r: 半径(px) */
    setStick(stick, r) {
      const el = $('.stick');
      if (!stick) { el.style.display = 'none'; return; }
      $('.hint').style.opacity = '0';
      const k = Math.min(1, Math.hypot(stick.x - stick.ox, stick.y - stick.oy) / r);
      const a = Math.atan2(stick.y - stick.oy, stick.x - stick.ox);
      el.style.display = 'block';
      el.style.left = `${stick.ox}px`; el.style.top = `${stick.oy}px`;
      el.style.width = el.style.height = `${r * 2}px`;
      el.firstElementChild.style.transform = `translate(calc(-50% + ${Math.cos(a) * k * r}px), calc(-50% + ${Math.sin(a) * k * r}px))`;
    },
    /** あそびかた。pages: [{title, text, svg}]、終わったら onDone */
    showHowto(pages, onDone, doneLabel = 'はじめる') {
      let i = 0;
      const render = () => {
        overlay?.remove();
        overlay = document.createElement('div');
        overlay.className = 'center howto';
        const p = pages[i];
        overlay.innerHTML = `<div class="sub">あそびかた ${i + 1}/${pages.length}</div>
          <div class="card">${p.svg}<h3>${p.title}</h3><p>${p.text}</p></div>
          <div class="dots">${pages.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
          <div class="row"></div>`;
        const row = overlay.querySelector('.row');
        const btn = (label, cls, f) => {
          const b = document.createElement('button');
          b.textContent = label; if (cls) b.className = cls;
          b.addEventListener('click', (e) => { e.stopPropagation(); f(); });
          row.appendChild(b);
        };
        if (i > 0) btn('もどる', 'ghost', () => { i--; render(); });
        else btn('とばす', 'ghost', () => { overlay.remove(); overlay = null; onDone(); });
        if (i < pages.length - 1) btn('つぎへ', '', () => { i++; render(); });
        else btn(doneLabel, '', () => { overlay.remove(); overlay = null; onDone(); });
        root.appendChild(overlay);
      };
      render();
    },
    /** 会話。lines: [{who,text}]、faces: {rival:{img,name,color}, player:{...}}。終わったら onDone */
    showDialogue(lines, faces, onDone, typed, cps) {
      overlay?.remove();
      overlay = document.createElement('div');
      overlay.className = 'talk';
      root.appendChild(overlay);
      const skip = document.createElement('button');
      skip.className = 'skip'; skip.textContent = 'スキップ';
      overlay.appendChild(skip);
      const box = document.createElement('div');
      overlay.appendChild(box);
      let i = 0, start = performance.now(), raf = 0, done = false;
      const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); overlay.remove(); overlay = null; onDone(); };
      const render = () => {
        const l = lines[i], f = faces[l.who];
        box.className = `box ${l.who}`;
        box.style.setProperty('--c', f.color);
        box.innerHTML = `<div class="face" style="--c:${f.color}"><img alt="" src="${f.img}"></div>
          <div class="msg"><div class="name">${f.name}</div><div class="text"></div><div class="more">▼</div></div>`;
        start = performance.now();
      };
      const tick = () => {
        const l = lines[i];
        const shown = typed(l.text, (performance.now() - start) / 1000);
        const el = box.querySelector('.text');
        if (el && el.textContent !== shown) el.textContent = shown;
        box.querySelector('.more').style.visibility = shown.length >= [...l.text].length ? 'visible' : 'hidden';
        raf = requestAnimationFrame(tick);
      };
      overlay.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === skip) { finish(); return; }
        const l = lines[i];
        const full = [...l.text].length;
        if (typed(l.text, (performance.now() - start) / 1000).length < full) start = performance.now() - (full / cps) * 1000 - 50; // 全部出す
        else if (++i >= lines.length) finish();
        else render();
      });
      render(); tick();
    },
    /** 撮影用の字幕。html が空なら消す。center: 画面のまん中寄せ */
    setCaption(html, center = false) {
      const el = $('.caption');
      el.style.display = html ? 'block' : 'none';
      el.className = `caption${center ? ' center' : ''}`;
      if (html !== el.dataset.html) { el.innerHTML = html ?? ''; el.dataset.html = html ?? ''; }
    },
    setBrace(on) { $('.brace').classList.toggle('on', on); },
    setTop(text) { $('.gap').textContent = text; },
    setCount(text) { $('.count').textContent = text; },
    trick(kind) {
      const el = $('.trick');
      el.className = `trick show ${kind}`;
      el.textContent = { drift: 'ドリフト！', mizo: '溝落とし！', boost: '加速！' }[kind] ?? '';
      clearTimeout(trickTimer);
      trickTimer = setTimeout(() => el.classList.remove('show'), 700);
    },
    /** 真ん中に画面を出す。buttons: [{label, onClick}] */
    show(html, buttons = [], cls = '') {
      overlay?.remove();
      overlay = document.createElement('div');
      overlay.className = `center ${cls}`;
      overlay.innerHTML = html;
      for (const b of buttons) {
        // href があるものは外へ開くリンク（X でシェアなど）
        const el = document.createElement(b.href ? 'a' : 'button');
        el.textContent = b.label;
        if (b.href) { el.href = b.href; el.target = '_blank'; el.rel = 'noopener'; el.className = 'btnlink'; }
        el.addEventListener('click', (e) => { e.stopPropagation(); b.onClick?.(el); });
        el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
        overlay.appendChild(el);
      }
      root.appendChild(overlay);
    },
    hide() { overlay?.remove(); overlay = null; },
    /** 峠選び。items: [{title, sub, locked, cleared, onClick}] */
    showSelect(items, heading = '峠をえらぶ') {
      overlay?.remove();
      overlay = document.createElement('div');
      overlay.className = 'center select';
      overlay.innerHTML = `<div class="title" style="font-size:30px">${heading}</div>`;
      items.forEach((it, i) => {
        const el = document.createElement('button');
        el.className = `item${it.locked ? ' locked' : ''}${it.cleared ? ' cleared' : ''}`;
        el.disabled = !!it.locked;
        el.innerHTML = `${it.locked ? '🔒 ' : it.cleared ? '★ ' : ''}${i + 1}. ${it.title}<small>${it.locked ? '前の峠のヌシを倒すと解放' : it.sub}</small>`;
        el.addEventListener('click', (e) => { e.stopPropagation(); if (!it.locked) it.onClick(); });
        overlay.appendChild(el);
      });
      root.appendChild(overlay);
    },
    setControlsVisible(v) {
      for (const s of ['.brace', '.hint', 'canvas.speedo', 'canvas.minimap']) $(s).style.display = v ? '' : 'none';
    },
  };
}
