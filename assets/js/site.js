/* Berke Can Pınar — portfolio interactions (no dependencies) */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  // random pick that never returns the same item twice in a row
  const picker = arr => {
    let last = -1;
    return () => {
      let i = Math.floor(Math.random() * arr.length);
      if (arr.length > 1 && i === last) i = (i + 1) % arr.length;
      last = i;
      return arr[i];
    };
  };

  /* ---------- Theme ---------- */
  const themeBtn = $('#themeToggle');
  const themeMeta = $('meta[name="theme-color"]');
  const applyTheme = theme => {
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', theme === 'light' ? '#f4f2ec' : '#0a0c0f');
    if (themeBtn) themeBtn.setAttribute('aria-label', `Switch to ${theme === 'light' ? 'dark' : 'light'} theme`);
  };
  const storedTheme = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      const r = themeBtn.getBoundingClientRect();
      root.style.setProperty('--tx', `${r.left + r.width / 2}px`);
      root.style.setProperty('--ty', `${r.top + r.height / 2}px`);
      if (document.startViewTransition && !reduceMotion.matches) document.startViewTransition(() => applyTheme(next));
      else applyTheme(next);
    });
  }
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
    if (!storedTheme()) applyTheme(e.matches ? 'light' : 'dark');
  });

  /* ---------- Nav: scroll state, progress, active section ---------- */
  const nav = $('#nav');
  const bar = $('#progressBar');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    if (nav) nav.classList.toggle('is-stuck', window.scrollY > 12);
    if (bar) {
      const max = root.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    }
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  const navLinks = $$('.nav-links a');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(navLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(a => a.classList.remove('is-active'));
        const link = byId.get(entry.target.id);
        if (link) link.classList.add('is-active');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('main section[id]').forEach(s => spy.observe(s));
  }

  /* ---------- Mobile menu ---------- */
  const menu = $('#menu');
  const menuBtn = $('#menuToggle');
  const setMenu = open => {
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (menu && menuBtn) {
    menuBtn.addEventListener('click', () => setMenu(menu.hidden));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
    window.matchMedia('(min-width: 981px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  /* ---------- Istanbul clock ---------- */
  const istTime = (withSeconds, date = new Date()) => {
    try {
      return new Intl.DateTimeFormat('en-GB', Object.assign(
        { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false },
        withSeconds ? { second: '2-digit' } : {}
      )).format(date);
    } catch (e) {
      return date.toTimeString().slice(0, withSeconds ? 8 : 5);
    }
  };
  const clocks = [$('#clock'), $('#clock2')].filter(Boolean);
  const tickClock = () => { const t = istTime(false); clocks.forEach(c => { c.textContent = t; }); };
  if (clocks.length) { tickClock(); setInterval(tickClock, 15000); }

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Tenure of the current role ---------- */
  $$('[data-since]').forEach(el => {
    const [y, m] = el.dataset.since.split('-').map(Number);
    const now = new Date();
    const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m) + 1;
    if (!(months > 0)) return;
    const yrs = Math.floor(months / 12), mos = months % 12;
    const parts = [];
    if (yrs) parts.push(`${yrs} yr${yrs > 1 ? 's' : ''}`);
    if (mos) parts.push(`${mos} mo${mos > 1 ? 's' : ''}`);
    el.textContent = parts.join(' ');
  });

  /* ---------- Reveal on scroll + counters ---------- */
  const counters = $$('[data-count]');
  const runCounter = el => {
    const target = Number(el.dataset.count);
    const start = performance.now(), dur = 1300;
    const step = now => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    counters.forEach(el => { el.textContent = '0'; });
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((entry, i) => {
        const el = entry.target;
        el.style.setProperty('--rd', `${Math.min(i * 0.09, 0.45)}s`);
        el.classList.add('is-in');
        setTimeout(() => el.style.removeProperty('--rd'), 1500);
        $$('[data-count]', el).forEach(runCounter);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-in'));
  }

  /* ---------- Pointer spotlight on cards ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    $$('[data-spot]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Copy to clipboard ---------- */
  const toast = $('#toast');
  let toastTimer;
  const showToast = msg => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  };
  const copyText = async text => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  };
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ok = await copyText(btn.dataset.copy);
      showToast(ok ? 'Email address copied' : 'Could not copy — please copy it manually');
      if (!ok) return;
      btn.classList.add('is-done');
      setTimeout(() => btn.classList.remove('is-done'), 1800);
    });
  });

  /* ---------- Hero: simulated system traffic ---------- */
  const stage = $('#sysStage');
  const wires = $('#sysWires');
  if (stage && wires) {
    const NS = 'http://www.w3.org/2000/svg';
    const nodes = {};
    $$('.node', stage).forEach(n => { nodes[n.dataset.node] = n; });
    const edges = { 'app>gw': null, 'pos>gw': null, 'dev>gw': null, 'gw>svc': null, 'svc>db': null };

    // layout coordinates (independent of any CSS transform on the panel)
    const box = el => {
      let x = 0, y = 0, n = el;
      while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      const w = el.offsetWidth, h = el.offsetHeight;
      return { l: x, r: x + w, t: y, b: y + h, cx: x + w / 2, cy: y + h / 2 };
    };
    const layout = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      wires.setAttribute('viewBox', `0 0 ${w} ${h}`);
      Object.keys(edges).forEach(key => {
        const [a, b] = key.split('>');
        const A = box(nodes[a]), B = box(nodes[b]);
        let d;
        if (key === 'svc>db') {
          d = `M${A.cx.toFixed(1)} ${A.b.toFixed(1)}L${B.cx.toFixed(1)} ${B.t.toFixed(1)}`;
        } else {
          const x1 = A.r, y1 = A.cy, x2 = B.l, y2 = B.cy, dx = (x2 - x1) * 0.55;
          d = `M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        }
        if (!edges[key]) {
          const p = document.createElementNS(NS, 'path');
          p.setAttribute('class', 'wire');
          wires.appendChild(p);
          edges[key] = p;
        }
        edges[key].setAttribute('d', d);
      });
    };
    layout();
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
    else window.addEventListener('resize', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

    const log = $('#sysLog');
    const countEl = $('#sysCount');
    const p95El = $('#sysP95');
    const money = () => (rand(40, 900)).toFixed(2);
    const sources = {
      pos: { tag: 'POS', cls: 't-pos', ms: [28, 64], msgs: [
        () => `card tap · auth ${money()} TRY approved`,
        () => `settlement batch #${Math.floor(rand(100, 999))} · ok`,
        () => 'smart card · balance sync ok'
      ] },
      app: { tag: 'APP', cls: 't-app', ms: [7, 38], msgs: [
        () => 'ws · price tick delivered',
        () => 'POST /payments · 201',
        () => 'GET /balance · 200',
        () => 'push · receipt delivered'
      ] },
      dev: { tag: 'DEV', cls: 't-dev', ms: [12, 46], msgs: [
        () => 'CoAP 2.05 · telemetry ok',
        () => 'Modbus RTU · read 0x03 ok',
        () => 'LwM2M · registration update',
        () => 'RTSP · stream keep-alive'
      ] }
    };

    Object.values(sources).forEach(src => { src.next = picker(src.msgs); });
    const nextSource = picker(['pos', 'app', 'dev']);

    const writeLog = (src, ms, date) => {
      if (!log) return;
      const row = document.createElement('p');
      const time = document.createElement('time');
      time.textContent = istTime(true, date);
      const tag = document.createElement('b');
      tag.className = src.cls;
      tag.textContent = src.tag;
      const msg = document.createElement('span');
      msg.textContent = src.next()();
      const lat = document.createElement('em');
      lat.textContent = `${ms} ms`;
      row.append(time, tag, msg, lat);
      log.appendChild(row);
      while (log.children.length > 4) log.firstElementChild.remove();
    };

    // replace the static placeholder rows with timestamped ones
    if (log) {
      log.textContent = '';
      const now = Date.now();
      ['pos', 'dev', 'app'].forEach((k, i) => {
        const s = sources[k];
        writeLog(s, Math.round(rand(s.ms[0], s.ms[1])), new Date(now - (3 - i) * 1400));
      });
    }

    const flash = (name, cls) => {
      const el = nodes[name];
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), 460);
    };
    const hop = (key, back, duration) => new Promise(resolve => {
      const wire = edges[key];
      const len = wire.getTotalLength();
      const dash = Math.min(18, len * 0.35);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', wire.getAttribute('d'));
      p.setAttribute('class', back ? 'pkt is-back' : 'pkt');
      p.style.strokeDasharray = `${dash} ${len + dash}`;
      wires.appendChild(p);
      const frames = back ? [-len, dash] : [dash, -len];
      const anim = p.animate({ strokeDashoffset: frames }, { duration, easing: 'cubic-bezier(.45,.05,.3,1)' });
      const done = () => { p.remove(); resolve(); };
      anim.onfinish = done;
      anim.oncancel = done;
    });

    let count = 0, inFlight = 0, p95 = 46;
    const transaction = async key => {
      const src = sources[key];
      inFlight++;
      flash(key, 'is-hot');
      await hop(`${key}>gw`, false, 640);
      flash('gw', 'is-hot');
      await hop('gw>svc', false, 430);
      flash('svc', 'is-hot');
      await hop('svc>db', false, 300);
      flash('db', 'is-hot');
      await hop('svc>db', true, 300);
      await hop('gw>svc', true, 430);
      await hop(`${key}>gw`, true, 640);
      flash(key, 'is-ok');
      inFlight--;
      count++;
      if (countEl) countEl.textContent = count.toLocaleString('en-US');
      p95 = Math.max(38, Math.min(61, p95 + Math.round(rand(-3, 3))));
      if (p95El) p95El.textContent = `${p95} ms`;
      writeLog(src, Math.round(rand(src.ms[0], src.ms[1])));
    };

    let visible = false, timer = null;
    const canRun = () => visible && !document.hidden && !reduceMotion.matches && typeof wires.animate === 'function';
    const schedule = delay => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!canRun()) return;
        if (inFlight < 3) transaction(nextSource()).catch(() => { inFlight = Math.max(0, inFlight - 1); });
        schedule(rand(700, 1500));
      }, delay);
    };
    const wake = () => { if (canRun()) schedule(500); else clearTimeout(timer); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; wake(); }, { threshold: 0.2 }).observe(stage);
    } else {
      visible = true;
      wake();
    }
    document.addEventListener('visibilitychange', wake);
    reduceMotion.addEventListener('change', wake);

    // gentle 3D tilt that follows the pointer
    const wrap = $('#sysWrap');
    const panel = $('#sys');
    if (wrap && panel && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      wrap.addEventListener('pointermove', e => {
        if (reduceMotion.matches) return;
        const r = wrap.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        panel.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
        panel.style.setProperty('--rx', `${(-py * 6).toFixed(2)}deg`);
      });
      wrap.addEventListener('pointerleave', () => {
        panel.style.setProperty('--rx', '0deg');
        panel.style.setProperty('--ry', '0deg');
      });
    }
  }
})();
