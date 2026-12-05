/* =========================================================
   entre:dos — interacción
   Sin dependencias. Un solo bucle rAF para todo lo que se
   mueve con el scroll o con el cursor.
   ========================================================= */
(() => {
  'use strict';

  // ---- CONFIGURACIÓN ----------------------------------------
  // Número de WhatsApp con código de país, sin "+" ni espacios (ej. "5215512345678").
  // Si se deja vacío, WhatsApp pedirá elegir el contacto.
  const WHATSAPP = '';

  // ---- utilidades -------------------------------------------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const absTop = el => el.getBoundingClientRect().top + window.scrollY;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  let vw = innerWidth, vh = innerHeight;
  let scrollY = window.scrollY, sScroll = scrollY, lastScroll = scrollY, velocity = 0;
  const mouse = { x: vw / 2, y: vh / 2, active: false };
  let time = 0;

  $('#year').textContent = new Date().getFullYear();

  // ---- partir texto -----------------------------------------
  function splitWords(el) {
    const nodes = [...el.childNodes];
    el.textContent = '';
    let i = 0;
    const word = content => {
      const w = document.createElement('span');
      w.className = 'w';
      const inner = document.createElement('span');
      inner.style.setProperty('--i', i++);
      inner.append(content);
      w.append(inner);
      return w;
    };
    nodes.forEach(n => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          el.append(/^\s+$/.test(part) ? ' ' : word(part));
        });
      } else if (n.nodeType === 1) {
        el.append(word(n));
      }
    });
  }
  $$('[data-split]').forEach(splitWords);

  $$('[data-chars]').forEach((el, k) => {
    const txt = el.textContent;
    el.textContent = '';
    [...txt].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.style.setProperty('--i', i + k * 6);
      el.append(s);
    });
  });

  // ---- aparición al entrar en pantalla ----------------------
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  const startReveals = () => $$('[data-reveal],[data-split],#footerLogo').forEach(el => io.observe(el));

  // ---- pantalla de carga ------------------------------------
  async function runLoader() {
    const loader = $('#loader');
    const finish = () => {
      loader.classList.add('done');
      document.body.classList.remove('loading');
      setTimeout(() => loader.remove(), 1100);
    };
    if (reduce) { finish(); return; }
    const el = $('#loaderText');
    const txt = 'escribiendo tu web…';
    const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(1600)]);
    for (let k = 1; k <= txt.length; k++) { el.textContent = txt.slice(0, k); await wait(42); }
    await fonts;
    await wait(300);
    finish();
  }

  // ---- estado escrito en la portada -------------------------
  async function typeStatus() {
    const el = $('#typeStatus');
    const phrases = ['escribiendo tu web', 'eligiendo colores', 'animando tu portada', 'publicando en internet'];
    let i = 0;
    if (reduce) return;
    for (;;) {
      await wait(2200);
      const cur = el.textContent;
      for (let k = cur.length; k >= 0; k--) { el.textContent = cur.slice(0, k); await wait(22); }
      i = (i + 1) % phrases.length;
      const next = phrases[i];
      for (let k = 1; k <= next.length; k++) { el.textContent = next.slice(0, k); await wait(48); }
    }
  }

  // ---- cursor: los dos puntos -------------------------------
  const cursor = $('.cursor');
  const c1 = $('.cursor .c1'), c2 = $('.cursor .c2');
  const cur = { x1: vw / 2, y1: vh / 2, x2: vw / 2, y2: vh / 2 };
  if (fine && !reduce) {
    document.documentElement.classList.add('has-cursor');
    document.addEventListener('pointerover', e => {
      cursor.classList.toggle('hover', !!e.target.closest('a, button, .chip, [data-tilt], .case'));
    });
    document.addEventListener('pointerleave', () => cursor.classList.add('hidden'));
    document.addEventListener('pointerenter', () => cursor.classList.remove('hidden'));
  }
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });

  // ---- tarjetas con inclinación -----------------------------
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.classList.add('tilting');
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        card.style.transform = `rotateX(${(.5 - py) * 7}deg) rotateY(${(px - .5) * 9}deg)`;
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('tilting');
        card.style.transform = '';
      });
    });

    // botones magnéticos
    $$('[data-magnetic]').forEach(el => {
      el.style.transition += ', transform .5s cubic-bezier(.22,1,.36,1)';
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * .28}px, ${y * .38}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  // ---- campo de puntos (portada) ----------------------------
  function setupCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    const state = { ctx, w: 0, h: 0, dpr: 1, visible: true };
    state.resize = () => {
      const r = canvas.getBoundingClientRect();
      state.dpr = Math.min(devicePixelRatio || 1, 2);
      state.w = r.width; state.h = r.height;
      canvas.width = Math.round(r.width * state.dpr);
      canvas.height = Math.round(r.height * state.dpr);
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    };
    new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; }).observe(canvas);
    return state;
  }

  const hero = $('#hero');
  const heroCv = setupCanvas($('#heroDots'));
  const heroPt = { x: vw * .7, y: vh * .4 };
  function drawHero() {
    const { ctx, w, h } = heroCv;
    ctx.clearRect(0, 0, w, h);
    const gap = vw < 600 ? 24 : 30, R = vw < 600 ? 110 : 170;
    // puntero: el real o uno que pasea solo
    let tx, ty;
    if (mouse.active && fine) { tx = mouse.x; ty = mouse.y + scrollY - heroTop; }
    else { tx = w * (.5 + .32 * Math.sin(time * .0005)); ty = h * (.45 + .25 * Math.sin(time * .0007 + 1)); }
    heroPt.x = lerp(heroPt.x, tx, .12); heroPt.y = lerp(heroPt.y, ty, .12);
    const ox = (w % gap) / 2, oy = (h % gap) / 2;
    for (let y = oy; y < h; y += gap) {
      for (let x = ox; x < w; x += gap) {
        const dx = x - heroPt.x, dy = y - heroPt.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        const f = d < R ? 1 - d / R : 0;
        if (f <= 0) {
          ctx.fillStyle = 'rgba(246,239,230,0.09)';
          ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 6.283); ctx.fill();
          continue;
        }
        const e = f * f;
        const push = e * 12;
        const px = x + (dx / (d || 1)) * push, py = y + (dy / (d || 1)) * push;
        ctx.fillStyle = `rgba(${Math.round(lerp(246, 216, e))},${Math.round(lerp(239, 245, e))},${Math.round(lerp(230, 49, e))},${.09 + e * .85})`;
        ctx.beginPath(); ctx.arc(px, py, 1.1 + e * 2.6, 0, 6.283); ctx.fill();
      }
    }
  }

  // ---- patrón: un par encendido -----------------------------
  const patSec = $('#pattern');
  const patCv = setupCanvas($('#patternCanvas'));
  let pairs = [];
  const patMouse = { x: -999, y: -999 };
  function buildPairs() {
    pairs = [];
    const gx = vw < 600 ? 34 : 46, gy = vw < 600 ? 50 : 62;
    for (let y = gy / 2; y < patCv.h; y += gy)
      for (let x = gx / 2; x < patCv.w; x += gx) pairs.push({ x, y, on: 0 });
  }
  patSec.addEventListener('pointermove', e => {
    const r = patSec.getBoundingClientRect();
    patMouse.x = e.clientX - r.left; patMouse.y = e.clientY - r.top;
  });
  patSec.addEventListener('pointerleave', () => { patMouse.x = patMouse.y = -999; });
  let lastAmbient = 0;
  function drawPattern() {
    const { ctx, w, h } = patCv;
    ctx.clearRect(0, 0, w, h);
    if (time - lastAmbient > 260 && pairs.length) {
      pairs[(Math.random() * pairs.length) | 0].on = 1;
      lastAmbient = time;
    }
    const r = vw < 600 ? 3.2 : 4.2, sep = vw < 600 ? 6 : 8;
    for (const p of pairs) {
      const dx = p.x - patMouse.x, dy = p.y - patMouse.y;
      if (dx * dx + dy * dy < 90 * 90) p.on = 1;
      p.on *= .975;
      const e = p.on;
      ctx.fillStyle = e > .02
        ? `rgba(${Math.round(lerp(60, 216, e))},${Math.round(lerp(75, 245, e))},${Math.round(lerp(70, 49, e))},${.5 + e * .5})`
        : 'rgba(60,75,70,0.5)';
      const lift = e * 2;
      ctx.beginPath(); ctx.arc(p.x, p.y - sep - lift, r, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y + sep - lift * .5, r, 0, 6.283); ctx.fill();
    }
  }

  // ---- escena: dos puntos -----------------------------------
  const duo = {
    el: $('#duo'), stage: $('#duoStage'), colon: $('#duoColon'),
    a: $('.dot-a'), b: $('.dot-b'), entre: $('.duo-entre'), dos: $('.duo-dos'),
    caps: $$('.cap'), capOn: -1,
  };
  function measureDuo() {
    duo.top = absTop(duo.el); duo.h = duo.el.offsetHeight;
    duo.W = duo.stage.offsetWidth; duo.H = duo.stage.offsetHeight;
    duo.size = duo.a.offsetWidth;
    const cx = duo.colon.offsetLeft + duo.colon.offsetWidth / 2;
    duo.na = { x: cx, y: duo.colon.offsetTop + duo.size / 2 };
    duo.nb = { x: cx, y: duo.colon.offsetTop + duo.colon.offsetHeight - duo.size / 2 };
    duo.S0 = Math.min(vw * .22, vh * .2, 180) / duo.size;
    duo.spread = Math.min(vw * .24, 340);
  }
  function renderDuo() {
    const p = clamp((sScroll - duo.top) / (duo.h - vh));
    const b = easeIO(range(p, .16, .44));
    const c = easeIO(range(p, .58, .86));
    const mx = duo.W / 2, my = duo.H / 2;
    const gap = duo.S0 * duo.size * 1.35;
    const bob = reduce ? 0 : (1 - b) * Math.sin(time * .004) * 5;
    const A = [{ x: mx, y: my - gap / 2 + bob }, { x: mx, y: my + gap / 2 - bob }];
    const B = [{ x: mx - duo.spread, y: my }, { x: mx + duo.spread, y: my }];
    const N = [duo.na, duo.nb];
    const S = lerp(lerp(duo.S0, duo.S0 * .78, b), 1, c);
    [duo.a, duo.b].forEach((el, i) => {
      const x = lerp(lerp(A[i].x, B[i].x, b), N[i].x, c);
      const y = lerp(lerp(A[i].y, B[i].y, b), N[i].y, c);
      el.style.transform = `translate3d(${(x - N[i].x).toFixed(2)}px,${(y - N[i].y).toFixed(2)}px,0)`;
      el.style.setProperty('--s', S.toFixed(3));
      el.style.setProperty('--ci', (b * (1 - c)).toFixed(3));
      el.style.setProperty('--lo', (range(b, .55, 1) * (1 - range(c, 0, .3))).toFixed(3));
    });
    const wo = range(c, .35, 1);
    duo.entre.style.setProperty('--wo', wo);
    duo.dos.style.setProperty('--wo', wo);
    duo.entre.style.setProperty('--wx', ((1 - wo) * -60) + 'px');
    duo.dos.style.setProperty('--wx', ((1 - wo) * 60) + 'px');
    const cap = p < .3 ? 0 : p < .64 ? 1 : 2;
    if (cap !== duo.capOn) {
      duo.caps.forEach((el, i) => el.classList.toggle('on', i === cap));
      duo.capOn = cap;
    }
  }

  // ---- marquesina -------------------------------------------
  const rows = $$('.mq-row').map(r => ({ el: r, track: $('.mq-track', r), dir: +r.dataset.dir, x: 0, w: 0 }));
  function measureMarquee() {
    rows.forEach(r => {
      // duplicar contenido hasta cubrir 2 pantallas, una sola vez
      if (!r.cloned) {
        const html = r.track.innerHTML;
        r.track.innerHTML = html + html;
        r.cloned = true;
        while (r.track.scrollWidth < vw * 2.2) r.track.innerHTML += html + html;
      }
      r.w = r.track.scrollWidth / 2;
    });
  }
  let mqSign = 1;
  function renderMarquee() {
    if (Math.abs(velocity) > .5) mqSign = velocity > 0 ? 1 : -1;
    const boost = Math.min(Math.abs(velocity), 80) * .22;
    const skew = clamp(velocity * .12, -8, 8);
    rows.forEach(r => {
      r.x -= (reduce ? 0 : .7 + boost) * r.dir * mqSign;
      if (r.x <= -r.w) r.x += r.w;
      if (r.x > 0) r.x -= r.w;
      r.track.style.transform = `translate3d(${r.x.toFixed(1)}px,0,0) skewX(${(-skew).toFixed(2)}deg)`;
    });
  }

  // ---- escena: proceso --------------------------------------
  const proc = { el: $('#proceso'), browser: $('#browser'), steps: $$('.step'), bar: $('#processBar'), url: $('#brUrl'), stage: -1, colored: null };
  // confeti
  const conf = $('#confetti');
  const confCols = ['#d8f531', '#ff3d8b', '#39c8ff', '#8a5cf6', '#f6efe6'];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i');
    const ang = (i / 18) * Math.PI * 2 + Math.random() * .3;
    const dist = 70 + Math.random() * 110;
    s.style.background = confCols[i % confCols.length];
    s.style.setProperty('--tx', Math.cos(ang) * dist + 'px');
    s.style.setProperty('--ty', Math.sin(ang) * dist * .7 - 50 + 'px');
    conf.append(s);
  }
  function measureProc() { proc.top = absTop(proc.el); proc.h = proc.el.offsetHeight; }
  function renderProc() {
    const p = clamp((scrollY - proc.top) / (proc.h - vh));
    const stage = Math.min(3, Math.floor(p * 4));
    const sub = p * 4 - stage;
    const colored = stage > 1 || (stage === 1 && sub > .45);
    if (stage !== proc.stage) {
      proc.browser.dataset.stage = stage;
      proc.steps.forEach((s, i) => s.classList.toggle('active', i === stage));
      proc.url.textContent = stage === 3 ? 'https://tunegocio.com' : 'tunegocio.com';
      proc.stage = stage;
    }
    if (colored !== proc.colored) { proc.browser.classList.toggle('colored', colored); proc.colored = colored; }
    proc.bar.style.setProperty('--pp', p.toFixed(4));
  }

  // ---- escena: casos horizontal -----------------------------
  const cases = { el: $('#casos'), track: $('#casesTrack'), cards: $$('.case-mock') };
  function measureCases() {
    cases.dist = Math.max(0, cases.track.scrollWidth - vw);
    cases.el.style.height = (cases.dist + vh * 1.15) + 'px';
    cases.top = absTop(cases.el); cases.h = cases.el.offsetHeight;
    cases.centers = cases.cards.map(c => c.offsetLeft + c.offsetWidth / 2 + c.closest('.case').offsetLeft - c.offsetLeft);
  }
  function renderCases() {
    const p = clamp((sScroll - cases.top) / (cases.h - vh));
    const x = -p * cases.dist;
    cases.track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    cases.cards.forEach((c, i) => {
      const d = clamp((cases.centers[i] + x - vw / 2) / vw, -1, 1);
      c.style.setProperty('--ry', (d * -14).toFixed(2) + 'deg');
      c.style.setProperty('--sc', (1 - Math.abs(d) * .07).toFixed(3));
    });
  }

  // ---- escena: consejo (scrub palabra a palabra) ------------
  const tip = { el: $('#tip'), text: $('#tipText'), words: [] };
  (function splitTip() {
    const nodes = [...tip.text.childNodes];
    tip.text.textContent = '';
    nodes.forEach(n => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { tip.text.append(' '); return; }
          const s = document.createElement('span'); s.className = 'sw'; s.textContent = part;
          tip.text.append(s);
        });
      } else {
        // el "no existe." resaltado: una palabra por span, cada una con su em
        n.textContent.split(/\s+/).filter(Boolean).forEach((part, i) => {
          if (i) tip.text.append(' ');
          const s = document.createElement('span'); s.className = 'sw accent';
          const em = document.createElement('em'); em.textContent = part; s.append(em);
          tip.text.append(s);
        });
      }
    });
    tip.words = $$('.sw', tip.text);
  })();
  function measureTip() { tip.top = absTop(tip.text); tip.h = tip.text.offsetHeight; }
  function renderTip() {
    const start = tip.top - vh * .82, end = tip.top + tip.h - vh * .42;
    const p = clamp((sScroll - start) / (end - start));
    const n = tip.words.length;
    tip.words.forEach((w, i) => w.classList.toggle('lit', p * n > i + .25));
  }

  // ---- nav, progreso y parallax de portada ------------------
  const nav = $('#nav');
  const bar = $('#progressBar');
  const heroInner = $('#heroInner');
  const glowA = $('.glow-a'), glowB = $('.glow-b');
  const navLinks = $$('.nav-link');
  const sections = navLinks.map(a => $(a.getAttribute('href')));
  let heroTop = 0, docH = 1, lastNavY = 0;
  function renderChrome() {
    bar.style.transform = `scaleX(${clamp(scrollY / (docH - vh)).toFixed(4)})`;
    nav.classList.toggle('scrolled', scrollY > 40);
    if (Math.abs(scrollY - lastNavY) > 8) {
      nav.classList.toggle('hide', scrollY > lastNavY && scrollY > vh * .6);
      lastNavY = scrollY;
    }
    if (sScroll < vh * 1.2) {
      const k = sScroll / vh;
      heroInner.style.transform = `translate3d(0,${(sScroll * .28).toFixed(1)}px,0)`;
      heroInner.style.opacity = (1 - k * 1.1).toFixed(3);
      const mx = (mouse.x / vw - .5), my = (mouse.y / vh - .5);
      glowA.style.transform = `translate3d(${mx * -60}px,${my * -40 + sScroll * .15}px,0)`;
      glowB.style.transform = `translate3d(${mx * 40}px,${my * 30}px,0)`;
    }
    const probe = scrollY + vh * .4;
    navLinks.forEach((a, i) => {
      const s = sections[i];
      a.classList.toggle('active', !!s && probe >= s._top && probe < s._top + s.offsetHeight);
    });
  }

  // ---- medir todo -------------------------------------------
  function measure() {
    vw = innerWidth; vh = innerHeight;
    heroCv.resize(); patCv.resize(); buildPairs();
    measureMarquee();
    measureCases();        // cambia la altura de la sección: va primero
    measureDuo(); measureProc(); measureTip();
    heroTop = absTop(hero);
    sections.forEach(s => { if (s) s._top = absTop(s); });
    docH = document.documentElement.scrollHeight;
  }
  let resizeT;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(measure, 120); });
  addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

  // ---- bucle principal --------------------------------------
  function tick(t) {
    time = t;
    scrollY = window.scrollY;
    sScroll = reduce ? scrollY : lerp(sScroll, scrollY, .14);
    if (Math.abs(sScroll - scrollY) < .1) sScroll = scrollY;
    velocity = lerp(velocity, scrollY - lastScroll, .2);
    lastScroll = scrollY;

    // cursor
    if (fine && !reduce) {
      cur.x1 = lerp(cur.x1, mouse.x, .55); cur.y1 = lerp(cur.y1, mouse.y, .55);
      cur.x2 = lerp(cur.x2, mouse.x, .16); cur.y2 = lerp(cur.y2, mouse.y + 15, .16);
      c1.style.transform = `translate3d(${cur.x1}px,${cur.y1}px,0)`;
      c2.style.transform = `translate3d(${cur.x2}px,${cur.y2}px,0)`;
    }

    renderChrome();
    if (heroCv.visible) drawHero();
    if (patCv.visible) drawPattern();
    renderDuo();
    renderMarquee();
    renderProc();
    renderCases();
    renderTip();
    requestAnimationFrame(tick);
  }

  // ---- chat / formulario conversacional ---------------------
  const chat = {
    root: $('#chat'), body: $('#chatBody'), chips: $('#chatChips'),
    form: $('#chatForm'), input: $('#chatInput'), send: $('.chat-form .send'),
    data: {}, step: 0, busy: false, started: false,
  };
  const flow = [
    { key: 'nombre', ask: () => '¡Hola! Somos las dos de entre:dos. ¿Cómo te llamas?', ph: 'Tu nombre' },
    { key: 'negocio', ask: d => `Encantadas, ${d.nombre}. ¿Qué negocio tienes?`, ph: 'Ej. una cafetería de barrio' },
    { key: 'necesidad', ask: () => '¿Qué necesitas?', chips: ['Web nueva', 'Rediseño', 'Tienda online', 'Aún no lo sé'] },
    { key: 'contacto', ask: () => '¿Por dónde te escribimos?', ph: 'WhatsApp o correo' },
  ];
  const scrollChat = () => { chat.body.scrollTop = chat.body.scrollHeight; };
  function addMsg(text, who) {
    const m = document.createElement('div');
    m.className = 'msg ' + who;
    if (who === 'them') {
      const d = document.createElement('span'); d.className = 'dots'; d.innerHTML = '<i></i><i></i>';
      m.append(d);
    }
    const s = document.createElement('span'); s.textContent = text; m.append(s);
    chat.body.append(m); scrollChat();
    return m;
  }
  async function say(text, delay = 850) {
    const t = document.createElement('div');
    t.className = 'msg them typing-msg';
    t.innerHTML = '<span class="typing"><i></i><i></i></span>';
    chat.body.append(t); scrollChat();
    await wait(reduce ? 50 : delay);
    t.remove();
    addMsg(text, 'them');
  }
  function setInput(enabled, ph = 'Escribe aquí…') {
    chat.input.disabled = !enabled; chat.send.disabled = !enabled;
    chat.input.placeholder = ph;
    if (enabled && fine) chat.input.focus({ preventScroll: true });
  }
  async function ask(i) {
    chat.busy = true; setInput(false);
    const q = flow[i];
    await say(q.ask(chat.data));
    chat.busy = false;
    if (q.chips) {
      q.chips.forEach((label, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = label;
        b.style.animationDelay = k * 70 + 'ms';
        b.addEventListener('click', () => answer(label));
        chat.chips.append(b);
      });
      scrollChat();
    } else {
      setInput(true, q.ph);
    }
  }
  async function answer(value) {
    if (chat.busy) return;
    const q = flow[chat.step];
    chat.chips.textContent = '';
    addMsg(value, 'me');
    chat.data[q.key] = value;
    chat.step++;
    if (chat.step < flow.length) { ask(chat.step); return; }
    chat.busy = true; setInput(false, '¡Listo!');
    await say(`Perfecto, ${chat.data.nombre}. Con esto ya podemos empezar a pensar tu web.`);
    const d = chat.data;
    const text = `Hola entre:dos, soy ${d.nombre}. Tengo ${d.negocio} y necesito: ${d.necesidad}. Me pueden escribir a: ${d.contacto}.`;
    const m = document.createElement('div');
    m.className = 'msg them final';
    const p = document.createElement('span'); p.textContent = 'Envíanos el resumen y te respondemos pronto:';
    const a = document.createElement('a');
    a.className = 'btn btn-lime'; a.target = '_blank'; a.rel = 'noopener';
    a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
    a.textContent = 'Enviar por WhatsApp';
    const r = document.createElement('button');
    r.type = 'button'; r.className = 'restart'; r.textContent = 'Empezar de nuevo';
    r.addEventListener('click', restart);
    m.append(p, a, r);
    await wait(300);
    chat.body.append(m); scrollChat();
    chat.busy = false;
  }
  function restart() {
    chat.body.textContent = ''; chat.chips.textContent = '';
    chat.data = {}; chat.step = 0;
    ask(0);
  }
  chat.form.addEventListener('submit', e => {
    e.preventDefault();
    const v = chat.input.value.trim();
    if (!v || chat.busy) return;
    chat.input.value = '';
    answer(v);
  });
  async function startChat() {
    if (chat.started) return;
    chat.started = true;
    await wait(500);
    addMsg('¿Me ayudan con mi web?', 'me');
    await say('Claro, hablemos.', 1000);
    await wait(300);
    ask(0);
  }
  new IntersectionObserver(([e], obs) => {
    if (e.isIntersecting) { startChat(); obs.disconnect(); }
  }, { threshold: .4 }).observe(chat.root);

  $('#waDirect').href = `https://wa.me/${WHATSAPP}`;

  // ---- arranque ---------------------------------------------
  measure();
  requestAnimationFrame(tick);
  runLoader().then(() => {
    startReveals();
    typeStatus();
    // las fuentes cambian medidas: volver a medir
    measure();
  });
  if (document.fonts) document.fonts.ready.then(measure);
  addEventListener('load', measure);
})();
