/* Homepage cursor: a gradient dot that leaves a short trail of saffron / pink /
   violet sparkles and bursts into confetti on click. Over links and buttons it
   becomes a ring; over [data-cursor="Text"] it becomes a labelled gradient
   disc. Desktop only (fine pointer + hover) and never under reduced motion;
   everywhere else the native cursor is untouched. */
(function () {
  var root = document.documentElement;
  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };
  if (!mq('(hover: hover) and (pointer: fine)') || mq('(prefers-reduced-motion: reduce)')) return;

  var css = document.createElement('style');
  css.textContent = [
    '.has-cursor, .has-cursor a, .has-cursor button, .has-cursor summary, .has-cursor [data-cursor], .has-cursor [role="tab"] { cursor: none; }',
    '.has-cursor input, .has-cursor textarea { cursor: auto; }',
    '.cx { position: fixed; left: 0; top: 0; pointer-events: none; z-index: 9999; will-change: transform; }',
    '.cx-hide .cx, .cx-hide .cx-canvas { opacity: 0 !important; }',
    '.cx-label-wrap { width: 0; height: 0; }',
    '.cx-label { position: absolute; left: 0; top: 0; width: 92px; height: 92px; margin: -46px 0 0 -46px; border-radius: 50%; display: grid; place-items: center;',
    '  background: linear-gradient(135deg, #FF8A3D, #FF4D6D 55%, #8C6BFF); color: #1F1226; font: 400 10px/1 "Space Mono", monospace;',
    '  letter-spacing: .2em; text-transform: uppercase; transform: scale(0); transition: transform .45s cubic-bezier(.2,.9,.3,1.3); box-shadow: 0 12px 30px -10px rgba(214,51,126,.6); }',
    '.cx-label.on { transform: scale(1); }',
    '.cx-dot { width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: linear-gradient(135deg, #FF8A3D, #FF4D6D 55%, #8C6BFF);',
    '  box-shadow: 0 0 0 2px rgba(255,255,255,.85), 0 2px 8px rgba(31,18,38,.35); transition: width .3s, height .3s, margin .3s, background .3s, box-shadow .3s, opacity .3s; }',
    '.cx-dot.hov { width: 40px; height: 40px; margin: -20px 0 0 -20px; background: transparent; box-shadow: inset 0 0 0 2px #FF4D6D, 0 0 0 1.5px rgba(255,255,255,.9), 0 4px 14px rgba(31,18,38,.25); }',
    '.cx-dot.lab { opacity: 0; }',
    '.cx-canvas { position: fixed; inset: 0; pointer-events: none; z-index: 9998; }',
  ].join('\n');
  document.head.appendChild(css);
  root.classList.add('has-cursor');

  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var mk = function (cls) { var d = document.createElement('div'); d.className = cls; document.body.appendChild(d); return d; };
  var dot = mk('cx cx-dot');
  var labelWrap = mk('cx cx-label-wrap');
  var label = document.createElement('div'); label.className = 'cx-label'; labelWrap.appendChild(label);
  var cv = document.createElement('canvas'); cv.className = 'cx-canvas'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
  var size = function () { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); window.addEventListener('resize', size);

  var mouse = { x: -200, y: -200 }, last = { x: -200, y: -200 }, pos = { x: -200, y: -200 }, lp = { x: -200, y: -200 };
  var SEL = '[data-cursor], a, button, summary, [role="tab"], .demo-step';

  window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest ? e.target.closest(SEL) : null;
    var text = (t && t.getAttribute('data-cursor')) || '';
    label.textContent = text;
    label.classList.toggle('on', !!text);
    dot.classList.toggle('hov', !!t && !text);
    dot.classList.toggle('lab', !!text);
  });
  document.addEventListener('mouseleave', function () { root.classList.add('cx-hide'); });
  document.addEventListener('mouseenter', function () { root.classList.remove('cx-hide'); });
  new MutationObserver(function () {     // Calendly opens an iframe our cursor can't follow into
    root.classList.toggle('cx-hide', !!document.querySelector('.calendly-overlay'));
  }).observe(document.body, { childList: true });

  /* Sparkles */
  var COLS = ['#FFB36B', '#FF6B8A', '#E05AA8', '#9E84FF', '#FFD166'];
  var parts = [];
  function spawn(x, y, n, power) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (Math.random() * 0.6 + 0.2) * power;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.15, life: 1,
        decay: 0.016 + Math.random() * 0.018, r: 2.4 + Math.random() * 3 * (power > 2 ? 1.4 : 1),
        c: COLS[(Math.random() * COLS.length) | 0], star: Math.random() < 0.55, rot: Math.random() * 6 });
    }
    if (parts.length > 260) parts.splice(0, parts.length - 260);
  }
  window.addEventListener('mousedown', function (e) { spawn(e.clientX, e.clientY, 26, 4.2); });
  function star(x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (var k = 0; k < 8; k++) { var rr = k % 2 ? r * 0.38 : r * 1.6, a = k * Math.PI / 4; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  var idle = true;
  (function loop() {
    pos.x = lerp(pos.x, mouse.x, 0.5); pos.y = lerp(pos.y, mouse.y, 0.5);
    dot.style.transform = 'translate3d(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px,0)';
    lp.x = lerp(lp.x, mouse.x, 0.2); lp.y = lerp(lp.y, mouse.y, 0.2);
    labelWrap.style.transform = 'translate3d(' + lp.x.toFixed(1) + 'px,' + lp.y.toFixed(1) + 'px,0)';

    var dx = mouse.x - last.x, dy = mouse.y - last.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 5 && last.x > -100) spawn(mouse.x, mouse.y, Math.min(4, Math.ceil(d / 14)), 1);
    last.x = mouse.x; last.y = mouse.y;

    if (parts.length || !idle) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.vx *= 0.97; p.life -= p.decay; p.rot += 0.08;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
        if (p.star) star(p.x, p.y, p.r * p.life, p.rot);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, 6.283); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      idle = parts.length === 0;   // one more clear after the last sparkle, then rest
    }
    requestAnimationFrame(loop);
  })();
})();
