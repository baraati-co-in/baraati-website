/* Homepage "See it in action" player: Host / Guest tabs, an auto-advancing
   step list that drives the phone, and a few in-screen effects (theme cycle,
   count-up). Autoplay runs only while the section is on screen, pauses on
   hover / keyboard focus / a hidden tab, and never starts under reduced
   motion. Without this script the steps and the first screen still show. */
(function () {
  var root = document.getElementById('demo');
  if (!root) return;

  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
  var panels = [].slice.call(root.querySelectorAll('.demo-panel'));
  var screens = {};
  [].forEach.call(root.querySelectorAll('.scr'), function (s) { screens[s.getAttribute('data-id')] = s; });
  var playBtn = root.querySelector('.demo-play');
  var stage = root.querySelector('.demo-stage');

  var DEFAULT_MS = 5600;
  var state = { role: 'host', i: 0, playing: !calm, visible: false, hover: false, focus: false };
  var timer = null, fx = [];

  function steps(role) { return [].slice.call(root.querySelectorAll('.demo-panel[data-role="' + role + '"] .demo-step')); }
  function running() { return state.playing && state.visible && !state.hover && !state.focus && !document.hidden; }

  // ── App fonts for the recreated screens, fetched only when the section is near.
  var fontsLoaded = false;
  function loadFonts() {
    if (fontsLoaded) return; fontsLoaded = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Josefin+Sans:wght@300;400;600&family=Space+Mono:wght@400;700&family=Cinzel:wght@700&family=Unbounded:wght@700&family=Marcellus&family=Bodoni+Moda:ital@1&display=swap';
    document.head.appendChild(l);
  }

  // ── In-screen effects
  var THEMES = [
    ['gulabi', '🌹 Gulabi Raat'], ['neel', '🔷 Neel Shahi'], ['haldi', '🌻 Haldi Utsav'],
    ['mint', '🌿 Mint Mehendi'], ['raat', '🌸 Raat Ki Rani'], ['shwet', '🕊️ Shwet Sangam'],
  ];
  function clearFx() { fx.forEach(function (t) { clearInterval(t); clearTimeout(t); }); fx = []; }
  function setTheme(app, n) {
    app.setAttribute('data-t', THEMES[n][0]);
    app.querySelector('.th-name').textContent = THEMES[n][1];
    [].forEach.call(app.querySelectorAll('.th-sw i'), function (d, k) { d.classList.toggle('on', k === n); });
  }
  function startFx(id) {
    clearFx();
    var s = screens[id];
    if (id === 'h3') {
      var app = s.querySelector('.th'), n = 0;
      setTheme(app, 0);
      if (!calm) fx.push(setInterval(function () { n = (n + 1) % THEMES.length; setTheme(app, n); }, 1250));
    }
    if (id === 'h4' && !calm) {
      [].forEach.call(s.querySelectorAll('[data-count]'), function (b) {
        var to = +b.getAttribute('data-count'), v = 0;
        b.textContent = '0';
        fx.push(setTimeout(function () {
          var t = setInterval(function () { v += 1; b.textContent = v; if (v >= to) clearInterval(t); }, 900 / to);
          fx.push(t);
        }, 350));
      });
    }
  }

  // ── Show a step
  function show(role, i, restart) {
    var list = steps(role);
    i = (i + list.length) % list.length;
    state.role = role; state.i = i;

    tabs.forEach(function (t) {
      var on = t.id === 'demo-tab-' + role;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute('data-role') !== role; });

    var id = list[i].getAttribute('data-screen');
    root.querySelectorAll('.demo-step').forEach(function (b) { b.removeAttribute('aria-current'); b.classList.remove('timing'); });
    list[i].setAttribute('aria-current', 'step');

    Object.keys(screens).forEach(function (k) {
      var s = screens[k];
      if (k === id) {
        if (s.classList.contains('on') && restart) { s.classList.remove('on'); void s.offsetWidth; }
        s.classList.add('on');
      } else s.classList.remove('on');
    });
    startFx(id);
    schedule();
  }

  function next() {
    var list = steps(state.role);
    if (state.i + 1 < list.length) show(state.role, state.i + 1, true);
    else show(state.role === 'host' ? 'guest' : 'host', 0, true);  // host → guest → host
  }

  function schedule() {
    clearTimeout(timer);
    var cur = steps(state.role)[state.i];
    var ms = +(cur.getAttribute('data-dur') || DEFAULT_MS);
    cur.style.setProperty('--dur', ms + 'ms');
    cur.classList.remove('timing'); void cur.offsetWidth;
    stage.classList.toggle('paused', !running());
    if (!state.playing) return;
    cur.classList.add('timing');
    if (!running()) return;
    var started = Date.now(), left = cur._left || ms;
    cur._left = null;
    timer = setTimeout(function () { next(); }, left);
    cur._started = started; cur._ms = left;
  }

  function pauseTick() {
    // Freeze the countdown where it is; resume from there.
    var cur = steps(state.role)[state.i];
    if (timer && cur._started) { cur._left = Math.max(400, cur._ms - (Date.now() - cur._started)); }
    clearTimeout(timer); timer = null;
    stage.classList.toggle('paused', true);
  }
  function resumeTick() {
    if (!running()) return;
    stage.classList.remove('paused');
    var cur = steps(state.role)[state.i];
    var left = cur._left || +(cur.getAttribute('data-dur') || DEFAULT_MS);
    cur._left = null; cur._started = Date.now(); cur._ms = left;
    clearTimeout(timer);
    timer = setTimeout(next, left);
  }
  function refresh() { if (running()) resumeTick(); else pauseTick(); }

  // ── Wiring
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.demo-step');
    if (b) {
      var role = b.closest('.demo-panel').getAttribute('data-role');
      show(role, steps(role).indexOf(b), true);
      // On a phone the list sits below the phone frame: bring the screen into view.
      if (window.matchMedia('(max-width: 768px)').matches) {
        var ph = root.querySelector('.demo-phone');
        var r = ph.getBoundingClientRect();
        if (r.top < 60 || r.bottom > window.innerHeight) ph.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
      }
      return;
    }
    var t = e.target.closest('[role="tab"]');
    if (t) show(t.id.replace('demo-tab-', ''), 0, true);
  });
  root.querySelector('[role="tablist"]').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    var role = state.role === 'host' ? 'guest' : 'host';
    if (e.key === 'Home') role = 'host';
    if (e.key === 'End') role = 'guest';
    show(role, 0, true);
    document.getElementById('demo-tab-' + role).focus();
  });

  if (playBtn) {
    playBtn.hidden = false;
    var syncBtn = function () {
      playBtn.setAttribute('aria-pressed', String(!state.playing));
      playBtn.querySelector('span').textContent = state.playing ? 'Pause tour' : 'Play tour';
      playBtn.querySelector('.i-pause').hidden = !state.playing;
      playBtn.querySelector('.i-play').hidden = state.playing;
    };
    playBtn.addEventListener('click', function () {
      state.playing = !state.playing;
      syncBtn();
      if (state.playing) { steps(state.role)[state.i]._left = null; schedule(); } else { pauseTick(); schedule(); }
    });
    syncBtn();
  }

  stage.addEventListener('mouseenter', function () { state.hover = true; refresh(); });
  stage.addEventListener('mouseleave', function () { state.hover = false; refresh(); });
  stage.addEventListener('focusin', function (e) {
    // Keyboard focus pauses the tour; a mouse click on a step does not.
    var kb = true; try { kb = e.target.matches(':focus-visible'); } catch (_) {}
    if (e.target !== playBtn && kb) { state.focus = true; refresh(); }
  });
  stage.addEventListener('focusout', function () { state.focus = false; refresh(); });
  document.addEventListener('visibilitychange', refresh);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) loadFonts(); }, { rootMargin: '800px 0px' }).observe(root);
    new IntersectionObserver(function (es) { state.visible = es[0].isIntersecting; refresh(); }, { threshold: 0.35 }).observe(stage);
  } else { loadFonts(); state.visible = true; }

  show('host', 0, false);
})();
