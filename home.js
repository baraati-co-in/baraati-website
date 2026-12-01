/* Homepage motion. Everything here is decoration: with JS off or
   prefers-reduced-motion the page is complete and static (home.css styles
   every element in its final state unless html has .motion). */
(function () {
  var root = document.documentElement;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (calm) return;

  var raf = window.requestAnimationFrame.bind(window);
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ── Split headings into words for the rise-in reveal ─────────────── */
  [].forEach.call(document.querySelectorAll('[data-split]'), function (el) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'wd';
            var s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') { walk(n); }
      });
    })(el);
    el.classList.add('split');
    el.setAttribute('data-reveal', '');
  });

  /* Anything already on screen at load stays put: hiding it and fading it back
     in made the hero the page's last paint (phone LCP 3.4 s, render delay 2.2 s).
     Mark those .in before .motion exists, so they never go invisible. */
  var vh = window.innerHeight || document.documentElement.clientHeight;
  [].forEach.call(document.querySelectorAll('[data-reveal]'), function (el) {
    if (el.getBoundingClientRect().top < vh) el.classList.add('in', 'no-anim');
  });
  root.classList.add('motion');

  /* ── Reveal on scroll ─────────────────────────────────────────────── */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  [].forEach.call(document.querySelectorAll('[data-reveal]:not(.in)'), function (el) { io.observe(el); });

  /* ── Statement: words light up as the paragraph scrolls through ────── */
  var big = document.querySelector('[data-words]');
  var words = [];
  if (big) {
    var walkWords = function (node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = part; words.push(s); frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walkWords(n);
      });
    };
    walkWords(big);
  }
  function paintWords() {
    if (!words.length) return;
    var r = big.getBoundingClientRect(), vh = window.innerHeight;
    // 0 when the paragraph's top is at 85% of the viewport, 1 when its bottom reaches 45%.
    var p = (vh * 0.85 - r.top) / (r.height + vh * 0.4);
    p = Math.max(0, Math.min(1, p));
    var lit = p * words.length;
    for (var k = 0; k < words.length; k++) {
      var o = Math.max(0.16, Math.min(1, lit - k + 1));
      if (words[k]._o !== o) { words[k].style.opacity = o; words[k]._o = o; }
    }
  }

  /* ── Hero parallax (scroll) ───────────────────────────────────────── */
  var hero = document.querySelector('.hero');
  var phone = document.querySelector('.hero-phone');
  var notes = [].slice.call(document.querySelectorAll('.note'));
  var tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  function paintHero() {
    if (!hero) return;
    var y = Math.min(window.scrollY, hero.offsetHeight);
    tilt.x = lerp(tilt.x, tilt.tx, 0.08); tilt.y = lerp(tilt.y, tilt.ty, 0.08);
    if (phone) phone.style.transform = 'translate3d(0,' + (y * -0.12).toFixed(1) + 'px,0) rotateY(' + tilt.x.toFixed(2) + 'deg) rotateX(' + tilt.y.toFixed(2) + 'deg)';
    notes.forEach(function (n, k) {
      var sp = [0.22, 0.32, 0.16][k] || 0.2;
      n.style.transform = 'translate3d(' + (tilt.x * -2).toFixed(1) + 'px,' + (y * -sp + tilt.y * 2).toFixed(1) + 'px,0)';
    });
  }
  if (hero && finePointer) {
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      tilt.tx = ((e.clientX - r.left) / r.width - 0.5) * 14;
      tilt.ty = ((e.clientY - r.top) / r.height - 0.5) * -10;
    });
    hero.addEventListener('mouseleave', function () { tilt.tx = 0; tilt.ty = 0; });
  }

  /* ── Magnetic buttons ─────────────────────────────────────────────── */
  if (finePointer) {
    [].forEach.call(document.querySelectorAll('[data-magnetic]'), function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + (dx * 0.22).toFixed(1) + 'px,' + (dy * 0.3).toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', function () {
        el.style.transition = 'transform .5s cubic-bezier(.2,.8,.2,1)';
        el.style.transform = '';
        setTimeout(function () { el.style.transition = ''; }, 500);
      });
    });
  }

  /* ── Confetti in the closing section ─────────────────────────────── */
  [].forEach.call(document.querySelectorAll('.confetti'), function (conf) {
    var cols = ['#FFFFFF', '#FFD166', '#FF8A3D', '#FF4D6D', '#B57BFF', '#7CE0C3'];
    for (var c = 0; c < 22; c++) {
      var b = document.createElement('b');
      b.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[c % cols.length] +
        ';animation-duration:' + (11 + Math.random() * 9).toFixed(1) + 's;animation-delay:-' + (Math.random() * 18).toFixed(1) + 's' +
        ';--x:' + Math.round(Math.random() * 120 - 60) + 'px' + (c % 3 === 0 ? ';border-radius:50%;width:8px;height:8px' : '');
      conf.appendChild(b);
    }
  });
  /* ── Numbers count up once, when they scroll into view ───────────── */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      var el = e.target, to = +el.getAttribute('data-stat'), t0 = null, dur = 1600;
      (function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * ease);
        if (p < 1) raf(step);
      })(performance.now());
    });
  }, { threshold: 0.6 });
  [].forEach.call(document.querySelectorAll('[data-stat]'), function (el) { el.textContent = '0'; cio.observe(el); });

  /* ── One rAF loop for everything continuous ───────────────────────── */
  function frame() {
    paintHero();
    paintWords();
    raf(frame);
  }
  raf(frame);
})();
