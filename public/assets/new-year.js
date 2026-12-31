/*
 * New Year theme: fireworks behind the page and a "Welcome 2027" card.
 *
 * WHY THIS IS ONE SELF-CONTAINED FILE
 * -----------------------------------
 * The public pages are static HTML and the homepage is React, so the theme
 * has to work on both without touching either. This file adds its own styles,
 * a fixed canvas behind the page, and a dialog. Nothing else in the site
 * depends on it, and it is removed from every page automatically after the
 * end date (the script just returns before doing anything).
 *
 * BEHAVIOUR
 * ---------
 * - Active until the end of 10 January 2027 (Manila time). After that it does
 *   nothing: no canvas, no card, no styles.
 * - The "Welcome 2027" card shows on every load. It closes with the button,
 *   the Escape key or a tap on the dimmed backdrop, and focus returns to the
 *   page afterwards.
 * - Visitors who have "reduce motion" switched on in their device settings
 *   get a still sky with a few bursts drawn once, and no animation.
 * - The fireworks are a transparent layer drawn over the page. Most sections
 *   have solid backgrounds, so a layer behind the content would be hidden;
 *   over the content it is visible. Pointer events pass straight through, so
 *   reading and tapping are never blocked, and the sparks are brief.
 */
(function () {
  'use strict';

  var END = Date.parse('2027-01-11T00:00:00+08:00');
  if (!(Date.now() < END)) return;
  if (window.__tpNewYear) return;
  window.__tpNewYear = true;

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var COLORS = ['#bce94e', '#ffd23f', '#ff5fa2', '#58c4ff', '#ffffff', '#ff9f43', '#9d7bff'];

  var CSS = [
    '.tpny-canvas{position:fixed;inset:0;width:100%;height:100%;z-index:9990;pointer-events:none;}',
    '.tpny-card-backdrop{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;',
    'padding:20px;background:rgba(9,5,16,.55);animation:tpny-fade .35s ease both}',
    '.tpny-card{position:relative;max-width:440px;width:100%;border-radius:22px;padding:30px 26px 24px;text-align:center;',
    'background:linear-gradient(160deg,#321568 0%,#1b0c3d 100%);color:#fff;border:2px solid #ffd23f;',
    'box-shadow:0 20px 60px rgba(0,0,0,.45);font-family:inherit;animation:tpny-pop .45s cubic-bezier(.2,.9,.3,1.2) both}',
    '.tpny-card h2{margin:0 0 8px;font-size:2rem;line-height:1.1;color:#ffd23f;font-weight:800}',
    '.tpny-card p{margin:0 0 18px;font-size:1rem;line-height:1.55;color:#f2eefc}',
    '.tpny-card .tpny-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}',
    '.tpny-card a.tpny-cta,.tpny-card button.tpny-cta{display:inline-block;padding:12px 20px;border-radius:999px;font-weight:700;',
    'font-size:1rem;text-decoration:none;cursor:pointer;border:0;background:#bce94e;color:#090510}',
    '.tpny-card button.tpny-ghost{padding:12px 20px;border-radius:999px;font-weight:600;font-size:1rem;cursor:pointer;',
    'background:transparent;color:#fff;border:2px solid #ffffff55}',
    '.tpny-card .tpny-emoji{font-size:2.2rem;line-height:1;margin-bottom:6px}',
    '.tpny-card a:focus-visible,.tpny-card button:focus-visible{outline:3px solid #ffd23f;outline-offset:3px}',
    /* Festive background for every page: warm cream-to-gold sky, confetti
       dots and a faint "2027" watermark. Fixed, behind the content, so text
       on the light surfaces keeps its contrast. */
    'html.tpny-on body{background:linear-gradient(180deg,#fff7dc 0%,#fdf3d6 35%,#fbeee9 70%,#f7f1ff 100%) fixed!important}',
    'html.tpny-on body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.55;',
    'background-image:radial-gradient(circle,#ffd23f 2px,transparent 2.6px),radial-gradient(circle,#ff5fa2 1.6px,transparent 2.1px),radial-gradient(circle,#58c4ff 1.6px,transparent 2.1px),radial-gradient(circle,#bce94e 1.8px,transparent 2.3px);',
    'background-size:120px 120px,170px 170px,95px 95px,210px 210px;background-position:0 0,40px 60px,20px 30px,90px 130px}',
    'html.tpny-on body::after{content:"2027";position:fixed;left:50%;bottom:-6vw;transform:translateX(-50%);z-index:-1;pointer-events:none;',
    'font-family:system-ui,sans-serif;font-weight:900;font-size:clamp(120px,34vw,420px);line-height:1;letter-spacing:-.04em;color:rgba(255,210,63,.1);white-space:nowrap}',
    /* Below the desktop breakpoint the nav is a cream drawer, so its links and
       buttons take dark text. The light colours above are for the bar only. */
    '@media (max-width:899px){html.tpny-on header.site-header nav a,html.tpny-on header.site-header nav button,html.tpny-on header.site-header .mobile-portal-button,html.tpny-on header.site-header .menu-button{color:#241046!important}}',
    /* Night-sky header: the one band of the page that carries the New Year look.
       Content below stays on the light surfaces, so reading is unaffected. */
    'html.tpny-on header.site-header,html.tpny-on header.site-head{',
    'background:linear-gradient(90deg,#120828 0%,#321568 55%,#1b0c3d 100%)!important;',
    'border-bottom:2px solid #ffd23f!important;box-shadow:0 6px 24px rgba(18,8,40,.35)!important}',
    'html.tpny-on header.site-header a,html.tpny-on header.site-header button,html.tpny-on header.site-head a{color:#f4efff}',
    /* Light header buttons (quiet "Log In") keep dark text on their light pill. */
    'html.tpny-on header .btn--quiet,html.tpny-on header .btn--ghost,html.tpny-on header .header-portal-link--light{color:#241046!important;background:#fff!important}',
    'html.tpny-on header.site-header a.logo .logo__text,html.tpny-on header.site-header a.logo small{color:#ffffff}',
    'html.tpny-on header.site-header a.logo .logo__text span{color:#ff4f87}',
    '@media (max-width:640px){.tpny-canvas{opacity:.62}}',
    '.tpny-confetti{position:fixed;inset:0;width:100%;height:100%;z-index:9994;pointer-events:none}',
    'html.tpny-on header.site-header a.mobile-portal-button,html.tpny-on header.site-header button.mobile-portal-button,',
    'html.tpny-on header.site-header .header-portal-link{color:#f4efff}',
    'html.tpny-on header.site-header a.mobile-portal-button[class*="sign"],html.tpny-on header.site-header a.mobile-portal-button:not([class*="log"]){color:#fff}',
    '@keyframes tpny-fade{from{opacity:0}to{opacity:1}}',
    /* Phones: the card becomes a bottom sheet with thumb-sized buttons. */
    '@media (max-width:640px){',
    '.tpny-card-backdrop{align-items:flex-end;padding:0}',
    '.tpny-card{max-width:none;border-radius:24px 24px 0 0;border-width:2px 0 0;padding:26px 20px calc(22px + env(safe-area-inset-bottom,0px));',
    'animation:tpny-sheet .3s ease-out both}',
    '.tpny-card h2{font-size:1.7rem}',
    '.tpny-card .tpny-actions{flex-direction:column;gap:10px}',
    '.tpny-card a.tpny-cta,.tpny-card button.tpny-cta,.tpny-card button.tpny-ghost{width:100%;box-sizing:border-box;min-height:48px;display:flex;align-items:center;justify-content:center}',
    '}',
    '@keyframes tpny-sheet{from{transform:translateY(32px);opacity:0}to{transform:none;opacity:1}}',
    '@keyframes tpny-pop{from{opacity:0;transform:scale(.92) translateY(8px)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion: reduce){.tpny-card-backdrop,.tpny-card{animation:none}}'
  ].join('');

  function addStyles() {
    var style = document.createElement('style');
    style.setAttribute('data-tp-new-year', '');
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /* ---------- fireworks ---------- */

  function startSky() {
    var canvas = document.createElement('canvas');
    canvas.className = 'tpny-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, particles = [], rockets = [], last = 0, nextBurst = 0, raf = 0;
    var MAX_PARTICLES = 420;
    /* Phones: sparks are larger and slower, bursts are fewer, so the show reads
       clearly on a small screen instead of looking like static dust. */
    var small = window.innerWidth < 640;
    var SCALE = small ? 1 : 1;
    var SPEED = small ? 0.8 : 1;
    var BURST_GAP = small ? [1900, 2700] : [700, 1800];
    var TRAIL = small ? 0.38 : 0.22;
    /* Phones: a livelier opening show for about 3 seconds, then the calm version. */
    var INTRO_MS = 3200;
    var introEnd = 0, intro = false, wasIntro = false;

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

    function burst(x, y, color) {
      var count = Math.round((46 + Math.floor(Math.random() * 26)) * (small ? (intro ? 0.8 : 0.5) : 1));
      var mixed = Math.random() < 0.35;
      for (var i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
        var angle = (Math.PI * 2 * i) / count + Math.random() * 0.12;
        var speed = (1.6 + Math.random() * 3.4) * SPEED;
        particles.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 1, decay: 0.012 + Math.random() * 0.012,
          color: mixed ? pick(COLORS) : color,
          size: (1.4 + Math.random() * 1.6) * SCALE
        });
      }
    }

    function launch() {
      if (small && rockets.length > (intro ? 1 : 0)) return;
      rockets.push({
        x: w * (0.12 + Math.random() * 0.76),
        y: h,
        vy: -(h * 0.018 + Math.random() * h * 0.012),
        targetY: h * (0.12 + Math.random() * 0.4),
        color: pick(COLORS)
      });
    }

    function step(now) {
      if (!last) last = now;
      var dt = Math.min(now - last, 50) / 16.67;
      last = now;

      if (!introEnd) introEnd = now + INTRO_MS;
      intro = small && now < introEnd;
      if (intro && !wasIntro) canvas.style.opacity = '0.95';
      if (!intro && wasIntro) canvas.style.opacity = '';
      wasIntro = intro;
      var gap = intro ? [450, 750] : BURST_GAP;
      if (now >= nextBurst) {
        launch();
        nextBurst = now + gap[0] + Math.random() * (gap[1] - gap[0]);
      }

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + TRAIL + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (var r = rockets.length - 1; r >= 0; r--) {
        var rk = rockets[r];
        rk.y += rk.vy * dt;
        ctx.fillStyle = rk.color;
        ctx.beginPath(); ctx.arc(rk.x, rk.y, 2, 0, Math.PI * 2); ctx.fill();
        if (rk.y <= rk.targetY) {
          burst(rk.x, rk.y, rk.color);
          rockets.splice(r, 1);
        }
      }

      for (var p = particles.length - 1; p >= 0; p--) {
        var pt = particles[p];
        pt.vx *= 0.985; pt.vy = pt.vy * 0.985 + 0.045 * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        pt.life -= pt.decay * dt;
        if (pt.life <= 0) { particles.splice(p, 1); continue; }
        ctx.globalAlpha = Math.max(pt.life, 0);
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (0.6 + pt.life * 0.4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      raf = requestAnimationFrame(step);
    }

    function still() {
      // Reduce-motion: one frame, a few bursts already opened, no animation.
      ctx.clearRect(0, 0, w, h);
      var spots = [[0.2, 0.25], [0.5, 0.18], [0.78, 0.3], [0.35, 0.45], [0.66, 0.5]];
      spots.forEach(function (s, idx) {
        var before = particles.length;
        burst(w * s[0], h * s[1], COLORS[idx % COLORS.length]);
        particles.slice(before).forEach(function (pt) {
          for (var k = 0; k < 40; k++) {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = pt.color;
            ctx.beginPath(); ctx.arc(pt.x + pt.vx * k * 1.2, pt.y + pt.vy * k * 1.2 + k * k * 0.01, 1.4, 0, Math.PI * 2); ctx.fill();
          }
        });
      });
      ctx.globalAlpha = 1;
      particles.length = 0;
    }

    resize();
    window.addEventListener('resize', resize);
    if (reduceMotion) { still(); return; }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      else if (!raf) { raf = requestAnimationFrame(step); }
    });
    raf = requestAnimationFrame(step);
  }

  /* ---------- confetti burst (when the welcome card opens) ---------- */

  function confetti() {
    if (reduceMotion) return;
    var c = document.createElement('canvas');
    c.className = 'tpny-confetti';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var g = c.getContext('2d');
    if (!g) { c.remove(); return; }
    var w = window.innerWidth, h = window.innerHeight;
    c.width = w; c.height = h;
    var pieces = [];
    for (var i = 0; i < 130; i++) {
      pieces.push({
        x: w / 2 + (Math.random() - 0.5) * 60, y: h * 0.42 + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 9, vy: -4 - Math.random() * 7,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        ww: 6 + Math.random() * 5, hh: 3 + Math.random() * 3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    }
    var start = performance.now();
    function frame(now) {
      var t = now - start;
      g.clearRect(0, 0, w, h);
      var alive = 0;
      pieces.forEach(function (pc) {
        pc.vy += 0.24; pc.vx *= 0.99; pc.x += pc.vx; pc.y += pc.vy; pc.rot += pc.vr;
        if (pc.y < h + 20) alive++;
        g.save(); g.translate(pc.x, pc.y); g.rotate(pc.rot);
        g.globalAlpha = Math.max(0, 1 - t / 2600);
        g.fillStyle = pc.color; g.fillRect(-pc.ww / 2, -pc.hh / 2, pc.ww, pc.hh);
        g.restore();
      });
      if (alive > 0 && t < 2600) requestAnimationFrame(frame);
      else c.remove();
    }
    requestAnimationFrame(frame);
  }

  /* ---------- welcome card ---------- */

  function showCard() {
    var previous = document.activeElement;
    var backdrop = document.createElement('div');
    backdrop.className = 'tpny-card-backdrop';
    backdrop.innerHTML =
      '<div class="tpny-card" role="dialog" aria-modal="true" aria-labelledby="tpny-title">' +
        '<div class="tpny-emoji" aria-hidden="true"><svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#ffd23f" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M4.9 4.9l3.5 3.5M15.6 15.6l3.5 3.5M4.9 19.1l3.5-3.5M15.6 8.4l3.5-3.5"/><circle cx="12" cy="12" r="2.2" fill="#bce94e" stroke="none"/></svg></div>' +
        '<h2 id="tpny-title">Welcome 2027!</h2>' +
        '<p>Happy New Year from TutorPro English. Start the year with a free first trial class for your child. No card needed.</p>' +
        '<div class="tpny-actions">' +
          '<a class="tpny-cta" href="/free-english-class.html">Book the free trial</a>' +
          '<button type="button" class="tpny-ghost" data-tpny-close>Continue</button>' +
        '</div>' +
      '</div>';

    var lockedBefore = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    function close() {
      document.documentElement.style.overflow = lockedBefore;
      document.removeEventListener('keydown', onKey, true);
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      if (previous && previous.focus) { try { previous.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || (e.target.closest && e.target.closest('[data-tpny-close]'))) close();
    });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(backdrop);
    confetti();
    var first = backdrop.querySelector('[data-tpny-close]');
    if (first) first.focus({ preventScroll: true });
  }

  /* Let the festive background show through LIGHT hero and section surfaces
     only. Dark sections (the trial block, the contact hero) keep their own
     background, because their text is written to be white on it. */
  function openLightSections() {
    var sel = 'section.hero,.hero,.hero--banner,main>section,main>div>section,.hero-section';
    document.querySelectorAll(sel).forEach(function (el) {
      var m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (!m || m.length < 3) return;
      var alpha = m.length > 3 ? parseFloat(m[3]) : 1;
      if (alpha < 0.5) return;
      var lum = (parseFloat(m[0]) * 299 + parseFloat(m[1]) * 587 + parseFloat(m[2]) * 114) / 1000;
      if (lum > 200) el.style.setProperty('background', 'transparent', 'important');
    });
  }

  function init() {
    document.documentElement.classList.add('tpny-on');
    addStyles();
    openLightSections();
    window.addEventListener('load', openLightSections);
    startSky();
    showCard();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
