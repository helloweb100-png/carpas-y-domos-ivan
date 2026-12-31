/* ==========================================================================
   TENT FACTORY MX — comportamiento
   Todo es mejora progresiva: sin JS (o con fallos) el contenido queda visible.
   ========================================================================== */

/* Número de WhatsApp: ÚNICO lugar donde vive (10 dígitos, sin +52). Vacío = se oculta con elegancia. */
const WHATSAPP_NUMBER = "5646006237";

(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const hasWA = /^\d{10}$/.test(WHATSAPP_NUMBER);
  const ups = []; // actualizadores por cuadro

  /* ---------- WhatsApp ---------- */
  const MSG = {
    cotizar: 'Hola, quiero cotizar una carpa para mi evento. Los vi en su página.',
    renta: 'Hola, quiero rentar una carpa para mi evento. Los vi en su página y me gustaría una cotización.',
    compra: 'Hola, quiero comprar una carpa. Los vi en su página y me gustaría una cotización.',
    mantenimiento: 'Hola, necesito mantenimiento para mi carpa. Los vi en su página.',
    montaje: 'Hola, vi el montaje de 15 x 45 m en su página y quiero uno así para mi evento.',
    empecemos: 'Hola, quiero empezar a cotizar mi evento. Los vi en su página.',
    ubicacion: 'Hola, quiero saber si pueden llegar a mi ciudad para montar una carpa. Los vi en su página.',
    flotante: 'Hola, vi su página y me gustaría cotizar una carpa.'
  };
  const waUrl = (t) => 'https://wa.me/52' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(t);

  $$('[data-wa]').forEach((a) => {
    if (hasWA) {
      a.href = waUrl(MSG[a.dataset.wa] || MSG.cotizar);
      a.target = '_blank';
      a.rel = 'noopener';
    } else if (a.hasAttribute('data-wa-hide')) {
      a.hidden = true;
    }
  });
  if (!hasWA) {
    $$('[data-wa-hide]').forEach((e) => (e.hidden = true));
  }

  /* ---------- Contadores (anime.js con respaldo) ---------- */
  function runCount(el) {
    if (el._counted) return;
    el._counted = true;
    const to = parseInt(el.dataset.count, 10);
    if (!window.anime || rm || isNaN(to)) { el.textContent = to; return; }
    const o = { v: 0 };
    el.textContent = '0';
    window.anime({ targets: o, v: to, duration: 1500, easing: 'easeOutExpo', round: 1, update: () => { el.textContent = o.v; } });
  }
  const viewCounters = $$('[data-count-on="view"]');
  function countersGeo() {
    viewCounters.forEach((el) => {
      if (el._counted) return;
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * .92 && r.bottom > 0) runCount(el);
    });
  }

  /* ---------- Hero: carpa 3D de líneas en canvas ---------- */
  const hero = (function initHero() {
    const cv = $('#tentCanvas');
    const ctl = { start() {} };
    if (!cv || !cv.getContext) return ctl;
    const ctx = cv.getContext('2d');
    if (!ctx) return ctl;
    const phaseEl = $('#hudPhase'), pctEl = $('#hudPct');
    let W = 0, H = 0, dpr = 1, vis = true, running = false, t0 = performance.now(), last = performance.now();
    let px = 0, py = 0, tpx = 0, tpy = 0, lastPhase = -1, lastPct = -1;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const parts = Array.from({ length: innerWidth < 700 ? 45 : 70 }, () => ({
      x: rnd(-16, 16), y: rnd(0, 10), z: rnd(-18, 18), s: rnd(.5, 1.2), vy: rnd(.15, .5), ph: rnd(0, 6.28), c: Math.random() < .6 ? 0 : 1
    }));
    const g = (a, b, v) => clamp((v - a) / (b - a));
    const eo = (v) => 1 - Math.pow(1 - v, 3);
    const NAMES = ['ESTRUCTURA', 'CERCHAS', 'LONA', 'ILUMINACIÓN'];
    const TENS = [[0, 5.2, -12, 0, 0, -16], [0, 5.2, 12, 0, 0, 16], [-5, 3.2, -12, -9, 0, -16], [5, 3.2, -12, 9, 0, -16], [-5, 3.2, 12, -9, 0, 16], [5, 3.2, 12, 9, 0, 16], [-5, 3.2, 0, -9, 0, 0], [5, 3.2, 0, 9, 0, 0]];

    function resize() {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) render(rm ? 0 : (performance.now() - t0) / 1000, 0);
    }

    function render(t, dt) {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      const tt = rm ? 11.6 : (t % 16);
      const tv = tt < 14 ? tt : 14 * (1 - (tt - 14) / 2);
      px += (tpx - px) * .06; py += (tpy - py) * .06;
      const yaw = (28 + (rm ? 0 : Math.sin(t * .3) * 38) + px * 6) * Math.PI / 180;
      const pitch = (18 - py * 3) * Math.PI / 180;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const F = Math.min(W * 1.15, H * 1.5) * .95, D = 34, ox = W * .5, oy = H * .56;
      const pr = (x, y, z) => {
        const xr = x * cyw + z * syw, zr = -x * syw + z * cyw, yy = y - 2.4;
        const y2 = yy * cp + zr * sp, z2 = zr * cp - yy * sp, k = F / (D + z2);
        return [ox + xr * k, oy - y2 * k, k];
      };
      const mv = (x, y, z) => { const p = pr(x, y, z); ctx.moveTo(p[0], p[1]); };
      const ln = (x, y, z) => { const p = pr(x, y, z); ctx.lineTo(p[0], p[1]); };
      const part = (ax, ay, bx, by, z, p) => { mv(ax, ay, z); ln(ax + (bx - ax) * p, ay + (by - ay) * p, z); };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      // piso
      ctx.beginPath(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(110,160,255,.13)';
      for (let i = -16; i <= 16; i += 4) { mv(i, 0, -20); ln(i, 0, 20); }
      for (let i = -20; i <= 20; i += 4) { mv(-16, 0, i); ln(16, 0, i); }
      ctx.stroke();

      // telas
      const s = g(6, 9, tv);
      for (let b = 0; b < 6; b++) {
        const a = clamp(s * 6 - b);
        if (a <= 0) continue;
        const z0 = -12 + 4 * b, z1 = z0 + 4 * a;
        ctx.fillStyle = 'rgba(255,255,255,' + (.10 + .14 * a).toFixed(3) + ')';
        ctx.beginPath(); mv(-5, 3.2, z0); ln(0, 5.2, z0); ln(0, 5.2, z1); ln(-5, 3.2, z1); ctx.closePath(); ctx.fill();
        ctx.beginPath(); mv(5, 3.2, z0); ln(0, 5.2, z0); ln(0, 5.2, z1); ln(5, 3.2, z1); ctx.closePath(); ctx.fill();
      }

      // estructura
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const z = -12 + 4 * i;
        for (let sd = 0; sd < 2; sd++) {
          const c = eo(g((i * 2 + sd) * .12, (i * 2 + sd) * .12 + 1, tv));
          if (c > 0) { const x = sd ? 5 : -5; mv(x, 0, z); ln(x, c * 3.2, z); }
        }
        const tp = eo(g(3 + i * .3, 4.4 + i * .3, tv));
        if (tp > 0) {
          part(-5, 3.2, 0, 5.2, z, tp); part(5, 3.2, 0, 5.2, z, tp);
          const ip = clamp((tp - .4) / .6);
          if (ip > 0) {
            part(-5, 3.2, 5, 3.2, z, ip); part(0, 3.2, 0, 5.2, z, ip);
            part(-2.5, 3.2, 0, 5.2, z, ip); part(2.5, 3.2, 0, 5.2, z, ip);
            part(-2.5, 3.2, -2.5, 4.2, z, ip); part(2.5, 3.2, 2.5, 4.2, z, ip);
          }
        }
      }
      if (s > 0) {
        const ze = -12 + 24 * s;
        [[-5, 3.2], [5, 3.2], [0, 5.2], [-2.5, 4.2], [2.5, 4.2]].forEach((q) => { mv(q[0], q[1], -12); ln(q[0], q[1], ze); });
      }
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(110,160,255,.10)'; ctx.stroke();
      ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(110,160,255,.65)'; ctx.stroke();

      // tensores y luces
      const lp = g(9, 11, tv);
      if (lp > 0) {
        ctx.beginPath();
        TENS.forEach((q) => { mv(q[0], q[1], q[2]); ln(q[0] + (q[3] - q[0]) * lp, q[1] + (q[4] - q[1]) * lp, q[2] + (q[5] - q[2]) * lp); });
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,200,30,.14)'; ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,200,30,.95)'; ctx.stroke();
        for (let i = 0; i < 7; i++) {
          const li = g(i * .08, i * .08 + .5, lp);
          if (li <= 0) continue;
          const z = -12 + 4 * i;
          ctx.beginPath();
          for (let j = 0; j <= 13; j++) { const u = j / 13, y = 3.1 - 1.0 * (1 - Math.pow(2 * u - 1, 2)); if (j) ln(-5 + 10 * u, y, z); else mv(-5, y, z); }
          ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,200,30,' + (.28 * li).toFixed(2) + ')'; ctx.stroke();
          for (let j = 0; j <= 13; j++) {
            const u = j / 13, y = 3.1 - 1.0 * (1 - Math.pow(2 * u - 1, 2)), p = pr(-5 + 10 * u, y, z);
            const a = li * (.6 + .4 * Math.sin(t * 3 + i * 1.7 + j));
            ctx.fillStyle = 'rgba(255,200,30,' + (.16 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], p[2] * .42, 0, 6.283); ctx.fill();
            ctx.fillStyle = 'rgba(255,226,120,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(1.3, p[2] * .11), 0, 6.283); ctx.fill();
          }
        }
      }

      // luciérnagas
      parts.forEach((o) => {
        o.y += o.vy * dt; if (o.y > 10) { o.y = 0; o.x = rnd(-16, 16); o.z = rnd(-18, 18); }
        const p = pr(o.x + Math.sin(t * .6 + o.ph) * .6, o.y, o.z);
        const a = (.35 + .35 * Math.sin(t * 2 + o.ph)) * clamp(1 - Math.abs(o.y - 5) / 6 + .3);
        ctx.fillStyle = o.c ? 'rgba(255,200,30,' + a.toFixed(2) + ')' : 'rgba(110,160,255,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(p[0], p[1], .8 + o.s * 1.1, 0, 6.283); ctx.fill();
      });

      // HUD
      const ph = tv < 3 ? 0 : tv < 6 ? 1 : tv < 9 ? 2 : 3, pc = Math.round(clamp(tv / 11) * 100);
      if (phaseEl && ph !== lastPhase) { lastPhase = ph; phaseEl.textContent = 'FASE 0' + (ph + 1) + ' / ' + NAMES[ph]; }
      if (pctEl && pc !== lastPct) { lastPct = pc; pctEl.textContent = String(pc).padStart(3, '0') + '%'; }
    }

    function loop(now) {
      if (!vis || document.hidden) { running = false; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      render((now - t0) / 1000, dt);
      requestAnimationFrame(loop);
    }
    function begin() {
      if (running || rm) return;
      running = true; last = performance.now(); requestAnimationFrame(loop);
    }

    resize();
    root.classList.add('canvas-on');
    new ResizeObserver(resize).observe(cv);
    if (!rm) {
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) begin(); }, { threshold: 0 }).observe($('#inicio'));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) begin(); });
      if (fine) addEventListener('pointermove', (e) => { tpx = (e.clientX / innerWidth - .5) * 2; tpy = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
      else addEventListener('deviceorientation', (e) => { if (e.gamma != null) { tpx = clamp(e.gamma / 30, -1, 1); tpy = clamp(((e.beta || 0) - 45) / 30, -1, 1); } }, { passive: true });
      begin();
    }
    ctl.start = () => { t0 = performance.now(); };
    return ctl;
  })();

  /* ---------- Cargador ---------- */
  function heroGo() {
    if (root.classList.contains('hero-started')) return;
    root.classList.add('hero-started', 'hero-go');
    hero.start();
    $$('[data-count-on="hero"]').forEach(runCount);
  }
  (function loader() {
    const el = $('#loader');
    if (!el) { root.classList.remove('loading'); heroGo(); return; }
    const pct = $('.ld__pct', el), ph = $('.ld__phrase', el), bar = $('.ld__bar i', el);
    const phrases = ['MARCANDO TERRENO', 'LEVANTANDO ESTRUCTURA', 'TENSANDO LONA', 'LISTO PARA EL EVENTO'];
    const T = 1900, t0 = performance.now();
    let pi = -1, done = false;
    function finish() {
      if (done) return; done = true;
      el.classList.add('out');
      root.classList.remove('loading');
      heroGo();
      setTimeout(() => el.remove(), 950);
    }
    function step(now) {
      if (done) return;
      const k = clamp((now - t0) / T), e = 1 - Math.pow(1 - k, 2.2);
      pct.textContent = String(Math.round(e * 100)).padStart(3, '0') + '%';
      bar.style.transform = 'scaleX(' + e.toFixed(3) + ')';
      const idx = Math.min(3, Math.floor(k * 4));
      if (idx !== pi) { pi = idx; ph.textContent = phrases[idx]; }
      if (k < 1) requestAnimationFrame(step); else finish();
    }
    requestAnimationFrame(step);
    setTimeout(finish, 2300);
  })();

  /* ---------- Revelado con respaldo por geometría ---------- */
  const revEls = $$('[data-reveal]');
  const show = (el) => el.classList.add('is-in');
  function revealGeo(force) {
    const h = innerHeight;
    revEls.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (force || (r.top < h * .94 && r.bottom > 0)) show(el);
    });
    countersGeo();
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    revEls.forEach((el) => io.observe(el));
  }
  let geoQ = false;
  const geoSoon = () => { if (geoQ) return; geoQ = true; requestAnimationFrame(() => { geoQ = false; revealGeo(false); }); };
  addEventListener('scroll', geoSoon, { passive: true });
  addEventListener('resize', geoSoon);
  setTimeout(() => revealGeo(false), 2000);
  setTimeout(() => revealGeo(true), 6000);

  /* ---------- Utilidades de scroll ---------- */
  const sm = new Map();
  function smooth(k, t, a) {
    let c = sm.has(k) ? sm.get(k) : t;
    c += (t - c) * (a || .085);
    if (Math.abs(t - c) < .0004) c = t;
    sm.set(k, c);
    return c;
  }
  function prog(el) {
    const r = el.getBoundingClientRect();
    const tot = r.height - innerHeight;
    return tot > 0 ? clamp(-r.top / tot) : 0;
  }
  const near = (r) => r.bottom > -250 && r.top < innerHeight + 250;
  if (!rm) root.classList.add('pin-on');

  /* ---------- Header, progreso y menú ---------- */
  (function () {
    const hdr = $('#hdr'), bar = $('#prog'), heroEl = $('#inicio'), burger = $('#burger'), menu = $('#menu');
    let lastY = scrollY;
    ups.push(() => {
      const y = scrollY, max = root.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0).toFixed(4) + ')';
      hdr.classList.toggle('on-dark', y < heroEl.offsetHeight - 80);
      if (!root.classList.contains('menu-open')) {
        if (y > lastY + 4 && y > 420) hdr.classList.add('hide');
        else if (y < lastY - 4 || y < 420) hdr.classList.remove('hide');
      }
      lastY = y;
    });
    function setMenu(open) {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!open));
    }
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    addEventListener('resize', () => { if (innerWidth >= 900) setMenu(false); });
  })();

  /* ---------- Ticker: velocidad según scroll ---------- */
  (function () {
    const tracks = $$('.tk-track');
    if (!tracks.length || rm) return;
    let boost = 1, vel = 0, ly = scrollY;
    ups.push(() => {
      vel += (Math.abs(scrollY - ly) - vel) * .1; ly = scrollY;
      const b = 1 + clamp(vel / 40) * 5;
      if (Math.abs(b - boost) > .05) {
        boost = b;
        tracks.forEach((t) => t.getAnimations().forEach((a) => { a.playbackRate = b; }));
      }
    });
  })();

  /* ---------- Manifiesto ---------- */
  (function () {
    const sec = $('#manifiesto'), tx = $('#manifText'), arc = $('#arc img'), coin = $('.coin');
    if (!sec || !tx) return;
    function wrap(node) {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'wd'; s.textContent = p; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    }
    wrap(tx);
    const words = $$('.wd', tx), N = words.length;
    ups.push(() => {
      const r = sec.getBoundingClientRect();
      if (!near(r)) return;
      const pinned = root.classList.contains('pin-on') && innerWidth >= 900;
      let p, q;
      if (pinned) { p = q = prog(sec); }
      else {
        const tr = tx.getBoundingClientRect();
        p = clamp((innerHeight * .85 - tr.top) / (tr.height + innerHeight * .3));
        q = clamp((innerHeight - r.top) / (innerHeight + r.height));
      }
      p = rm ? 1 : smooth('manif', p);
      const pos = clamp((p - .04) / .7) * (N + 4);
      for (let i = 0; i < N; i++) words[i].style.opacity = (.14 + .86 * clamp(pos - i)).toFixed(3);
      if (!rm && arc) {
        const qs = smooth('manifQ', q);
        arc.style.transform = 'translateY(' + ((1 - qs) * 6).toFixed(2) + '%) scale(' + (1.25 - .25 * clamp(qs * 1.5)).toFixed(3) + ')';
      }
    });
    if (rm) words.forEach((w) => (w.style.opacity = 1));
  })();

  /* ---------- Servicios: spotlight + tilt ---------- */
  $$('.card__in').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      if (fine && !rm) c.style.transform = 'perspective(900px) rotateY(' + ((x / r.width - .5) * 10).toFixed(2) + 'deg) rotateX(' + ((.5 - y / r.height) * 10).toFixed(2) + 'deg)';
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });

  /* ---------- Montaje pinneado ---------- */
  (function () {
    const sec = $('#montaje');
    if (!sec || rm) return;
    const stages = $$('.stage', sec), imgs = $$('.frame__img', sec), bar = $('#railBar'), cta = $('.mnt__cta', sec);
    let cur = -1;
    ups.push(() => {
      const r = sec.getBoundingClientRect();
      if (!near(r)) return;
      const p = smooth('mnt', prog(sec));
      const idx = p < .33 ? 0 : p < .66 ? 1 : 2;
      if (idx !== cur) {
        cur = idx;
        stages.forEach((s, i) => s.classList.toggle('act', i === idx));
        imgs.forEach((im, i) => { if (i > 0) im.classList.toggle('on', i <= idx); });
        if (idx === 2) $$('[data-count-on="manual"]', sec).forEach(runCount);
      }
      if (bar) bar.style.transform = 'scaleY(' + p.toFixed(3) + ')';
      cta.classList.toggle('show', p > .92);
    });
  })();

  /* ---------- Proyectos: carrusel / sección horizontal pinneada ---------- */
  (function () {
    const sec = $('#proyectos');
    if (!sec) return;
    const tr = $('#track'), scroller = $('#projScroll'), bar = $('#projBar'), cards = $$('.pcard', sec);
    let H = false, maxX = 0;
    function measure() {
      const want = !rm && innerWidth >= 1000;
      H = want;
      root.classList.toggle('hpin-on', want);
      tr.style.transform = '';
      if (want) {
        maxX = Math.max(0, tr.scrollWidth - innerWidth);
        sec.style.height = (maxX + innerHeight) + 'px';
      } else sec.style.height = '';
    }
    measure();
    addEventListener('resize', measure);
    addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    ups.push(() => {
      const r = sec.getBoundingClientRect();
      if (!near(r)) return;
      let p;
      if (H) {
        p = smooth('proj', prog(sec), .09);
        tr.style.transform = 'translate3d(' + (-p * maxX).toFixed(1) + 'px,0,0)';
      } else {
        const m = scroller.scrollWidth - scroller.clientWidth;
        p = m > 0 ? scroller.scrollLeft / m : 0;
      }
      bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      if (rm) return;
      cards.forEach((c) => {
        const cr = c.getBoundingClientRect();
        if (cr.right < -60 || cr.left > innerWidth + 60) return;
        const d = (cr.left + cr.width / 2 - innerWidth / 2) / innerWidth;
        const im = c.querySelector('.pimg');
        if (im) im.style.transform = 'translateX(' + clamp(-d * 8, -9, 9).toFixed(2) + '%)';
      });
    });
  })();

  /* ---------- Anatomía ---------- */
  (function () {
    const sec = $('#anatomia'), svg = $('#anaSvg');
    if (!sec || !svg) return;
    // pliegues del forro
    const pl = $('#pleats');
    if (pl) {
      let d = '';
      for (let i = 0; i <= 12; i++) {
        const s = i / 12;
        d += 'M' + (110 + 240 * s).toFixed(1) + ' ' + (210 - 110 * s).toFixed(1) + 'L' + (180 + 240 * s).toFixed(1) + ' ' + (200 - 110 * s).toFixed(1);
        d += 'M' + (250 + 240 * s).toFixed(1) + ' ' + (290 - 110 * s).toFixed(1) + 'L' + (180 + 240 * s).toFixed(1) + ' ' + (200 - 110 * s).toFixed(1);
      }
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d); pl.appendChild(path);
    }
    if (rm) return;
    const layers = $$('.layer', svg), hs = $$('.hs', svg), items = $$('.ana__item', sec);
    let cur = -2;
    ups.push(() => {
      const r = sec.getBoundingClientRect();
      if (!near(r)) return;
      const p = smooth('ana', prog(sec));
      const ex = clamp((p - .1) / .6);
      svg.style.setProperty('--ex', ex.toFixed(3));
      const idx = Math.min(4, Math.floor(clamp((p - .08) / .74) * 5));
      const key = idx + (ex > .05 ? 10 : 0);
      if (key !== cur) {
        cur = key;
        items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
        hs.forEach((h) => h.classList.toggle('on', +h.dataset.i === idx));
        layers.forEach((l) => l.classList.toggle('dim', ex > .05 && +l.dataset.i !== idx));
      }
    });
  })();

  /* ---------- Proceso: cinta que se dibuja ---------- */
  (function () {
    const list = $('#procList'), path = $('#procPath');
    if (!list || !path) return;
    const steps = $$('.step', list);
    ups.push(() => {
      const r = list.getBoundingClientRect();
      if (!near(r)) return;
      const mid = innerHeight * .6;
      const p = rm ? 1 : smooth('proc', clamp((mid - r.top) / r.height), .1);
      path.style.strokeDashoffset = (1 - p).toFixed(4);
      steps.forEach((s) => {
        const n = s.querySelector('.step__node').getBoundingClientRect();
        s.classList.toggle('on', rm || n.top + n.height / 2 < mid);
      });
    });
  })();

  /* ---------- Razones: tarjetas apiladas ---------- */
  (function () {
    const sec = $('#razones');
    if (!sec) return;
    const cards = $$('.rcard', sec);
    ups.push(() => {
      const r = sec.getBoundingClientRect();
      if (!near(r)) return;
      cards.forEach((c, i) => {
        const nx = cards[i + 1];
        if (!nx) return;
        const top = parseFloat(getComputedStyle(c).top) || 0;
        const p = clamp(1 - (nx.getBoundingClientRect().top - top) / Math.max(1, c.offsetHeight));
        c.style.setProperty('--p', (rm ? 0 : p).toFixed(3));
      });
    });
  })();

  /* ---------- FAQ: una abierta a la vez ---------- */
  (function () {
    const ds = $$('.faq__list details');
    ds.forEach((d) => d.addEventListener('toggle', () => { if (d.open) ds.forEach((o) => { if (o !== d) o.open = false; }); }));
  })();

  /* ---------- Formulario → WhatsApp ---------- */
  (function () {
    const form = $('#frm');
    if (!form) return;
    const nombre = $('#f-nombre'), fecha = $('#f-fecha'), lugar = $('#f-lugar'), ancho = $('#f-ancho'), largo = $('#f-largo'), msg = $('#f-msg');
    const oA = $('#o-ancho'), oL = $('#o-largo'), oM = $('#o-area'), live = $('#waMsg'), err = $('#f-err'), mini = $('#miniTent');
    let touched = false;
    const val = (n) => { const e = form.querySelector('input[name="' + n + '"]:checked'); return e ? e.value : ''; };

    function drawMini(w, l) {
      if (!mini) return;
      const hE = 3.2, hR = 5.2, s = Math.min(200 / ((w + l) * .866), 150 / ((w + l) * .5 + hR));
      const P = (x, y, h) => [(x - y) * .866 * s, (x + y) * .5 * s - h * s];
      const pts = [P(0, 0, 0), P(w, 0, 0), P(w, l, 0), P(0, l, 0), P(0, 0, hE), P(w, 0, hE), P(w, l, hE), P(0, l, hE), P(w / 2, 0, hR), P(w / 2, l, hR)];
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const dx = 130 - (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, dy = 98 - (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
      const q = pts.map((p) => (p[0] + dx).toFixed(1) + ',' + (p[1] + dy).toFixed(1));
      const st = 'stroke="#0B1B33" stroke-width="1.5" stroke-linejoin="round"';
      mini.innerHTML =
        '<polygon points="' + [q[0], q[1], q[2], q[3]].join(' ') + '" fill="rgba(11,27,51,.1)" ' + st + '/>' +
        '<path d="M' + q[0] + 'L' + q[4] + 'M' + q[1] + 'L' + q[5] + 'M' + q[2] + 'L' + q[6] + 'M' + q[3] + 'L' + q[7] + '" fill="none" ' + st + ' stroke-linecap="round"/>' +
        '<polygon points="' + [q[4], q[8], q[9], q[7]].join(' ') + '" fill="rgba(255,200,30,.6)" ' + st + '/>' +
        '<polygon points="' + [q[8], q[5], q[6], q[9]].join(' ') + '" fill="rgba(255,200,30,.9)" ' + st + '/>';
    }

    function build() {
      const w = +ancho.value, l = +largo.value;
      oA.textContent = w; oL.textContent = l; oM.textContent = w * l;
      drawMini(w, l);
      const n = nombre.value.trim() || '[tu nombre]';
      let t = 'Hola, soy ' + n + '. Quiero ' + (val('servicio') || 'rentar una carpa');
      const ev = val('evento');
      t += ev ? ' para ' + ev + '.' : '.';
      if (fecha.value) { const p = fecha.value.split('-'); t += ' Fecha: ' + p[2] + '/' + p[1] + '/' + p[0] + '.'; }
      if (lugar.value.trim()) t += ' Lugar: ' + lugar.value.trim() + '.';
      if (touched) t += ' Medidas aprox.: ' + w + ' x ' + l + ' m (' + (w * l) + ' m²).';
      if (msg.value.trim()) t += ' ' + msg.value.trim();
      t += ' Los vi en su página y me gustaría una cotización.';
      live.textContent = t;
      return t;
    }
    [ancho, largo].forEach((r) => r.addEventListener('input', () => { touched = true; build(); }));
    form.addEventListener('input', build);
    form.addEventListener('change', build);
    build();

    const submit = $('#waSubmit'), mailAlt = $('#mailAlt');
    if (!hasWA) { if (submit) submit.hidden = true; if (mailAlt) mailAlt.hidden = false; }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!nombre.value.trim()) {
        err.hidden = false; nombre.setAttribute('aria-invalid', 'true'); nombre.focus();
        return;
      }
      err.hidden = true; nombre.removeAttribute('aria-invalid');
      const text = build();
      if (!hasWA) { location.href = 'mailto:tentfactorymx@gmail.com?subject=' + encodeURIComponent('Cotización de carpa') + '&body=' + encodeURIComponent(text); return; }
      const a = document.createElement('a');
      a.href = waUrl(text); a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    });
  })();

  /* ---------- Footer ---------- */
  (function () {
    const foot = $('#foot'), word = $('#footWord'), top = $('#toTop');
    if (top) top.addEventListener('click', () => scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }));
    if (!foot || !word || rm) return;
    ups.push(() => {
      const r = foot.getBoundingClientRect();
      if (!near(r)) return;
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
      word.style.setProperty('--fx', ((0.5 - p) * innerWidth * .22).toFixed(1) + 'px');
    });
  })();

  /* ---------- Burbuja de WhatsApp ---------- */
  (function () {
    const b = $('#waBubble'), x = $('#waBubbleX');
    if (!b || !hasWA) return;
    let closed = false;
    if (x) x.addEventListener('click', () => { closed = true; b.classList.remove('show'); });
    setTimeout(() => { if (!closed) b.classList.add('show'); }, 5000 + 2400);
    setTimeout(() => b.classList.remove('show'), 5000 + 2400 + 9000);
  })();

  /* ---------- Bucle principal ---------- */
  function tick() {
    for (let i = 0; i < ups.length; i++) { try { ups[i](); } catch (e) { /* un fallo no detiene el resto */ } }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  revealGeo(false);
})();
