(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ORDER = [7, 8, 9, 4, 5, 6, 1, 2, 3];

  // The five built-in templates, with the names the app ships.
  // Each key: [label, what it does, the colour the app's deck uses].
  const P = {
    Productivity: { d: 'Meetings, mail, calendar, team chat.', k: {
      7: ['New Google Meet', 'open meet.google.com/new', '#22c55e'], 8: ['Compose Gmail', 'open a new Gmail message', '#ef4444'], 9: ['Google Calendar', 'open calendar.google.com', '#3b82f6'],
      4: ['Slack', 'open the Slack app', '#8b5cf6'], 5: ['Microsoft Teams', 'open the Teams app', '#6366f1'], 6: ['Notion', 'open Notion', '#a1a1aa'],
      1: ['Google Drive', 'open drive.google.com', '#f59e0b'], 2: ['Files', 'open File Explorer or Finder', '#f59e0b'], 3: ['Calculator', 'launch Calculator', '#a1a1aa'] } },
    Developer: { d: 'Editor, terminal, GitHub, Start work.', k: {
      7: ['Start work', 'workflow, 5 steps', '#22c55e'], 8: ['VS Code', 'launch VS Code', '#3b82f6'], 9: ['Terminal', 'launch the terminal', '#a1a1aa'],
      4: ['GitHub', 'open github.com', '#d4d4d8'], 5: ['Docker', 'launch Docker Desktop', '#38bdf8'], 6: ['Task Manager', 'open Task Manager or Activity Monitor', '#f59e0b'],
      1: ['ChatGPT', 'open ChatGPT', '#10b981'], 2: ['Claude', 'open Claude', '#f97316'], 3: ['Lock screen', 'lock the computer', '#ef4444'] } },
    Personal: { d: 'Music, video, volume.', k: {
      7: ['YouTube', 'open youtube.com', '#ef4444'], 8: ['Spotify', 'open Spotify', '#22c55e'], 9: ['Netflix', 'open netflix.com', '#dc2626'],
      4: ['Previous', 'media key: previous track', '#a78bfa'], 5: ['Play / Pause', 'media key: play/pause', '#a78bfa'], 6: ['Next', 'media key: next track', '#a78bfa'],
      1: ['Volume down', 'media key: volume down', '#38bdf8'], 2: ['Mute', 'media key: mute', '#38bdf8'], 3: ['Volume up', 'media key: volume up', '#38bdf8'] } },
    'AI Tools': { d: 'Assistants, prompts, voice input.', k: {
      7: ['ChatGPT', 'open ChatGPT', '#10b981'], 8: ['Claude', 'open Claude', '#f97316'], 9: ['Gemini', 'open Gemini', '#60a5fa'],
      4: ['Perplexity', 'open Perplexity', '#2dd4bf'], 5: ['Copilot', 'open Copilot', '#818cf8'], 6: ['AI voice', 'start voice mode', '#ec4899'],
      1: ['Insert prompt', 'type a saved prompt', '#a78bfa'], 2: ['Copy prompt', 'copy a saved prompt', '#a78bfa'], 3: ['Voice typing', 'start dictation', '#f59e0b'] } },
    'Content Creator': { d: 'Capture, recording, mic.', k: {
      7: ['Screenshot', 'take a screenshot', '#94a3b8'], 8: ['Snip area', 'snip part of the screen', '#ec4899'], 9: ['Record screen', 'record the screen', '#ef4444'],
      4: ['Record app', 'record with Game Bar', '#f97316'], 5: ['Mic', 'toggle the microphone', '#22c55e'], 6: ['Clipboard', 'open clipboard history', '#a78bfa'],
      1: ['Play / Pause', 'media key: play/pause', '#a78bfa'], 2: ['YouTube', 'open youtube.com', '#ef4444'], 3: ['Show desktop', 'show the desktop', '#94a3b8'] } },
  };
  const names = Object.keys(P);
  const hero = P.Productivity.k;

  // Which demo crosses the middle of the screen, so keyboard presses go to the one being looked at.
  const visible = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target.dataset.demo) : visible.delete(e.target.dataset.demo)), { rootMargin: '-35% 0px -35% 0px' });
  document.querySelectorAll('[data-demo]').forEach(el => io.observe(el));
  const tap = el => { if (!el) return; el.classList.add('down'); setTimeout(() => el.classList.remove('down'), 140); };

  /* Hero keypad */
  const keys = $('#keys'), readout = $('#readout'), pad = $('#pad'), lamp = $('#lamp-num');
  let shortcuts = true, typed = '';
  const layout = [
    ['numlock', 'Num', 'lock'], ['sym', '/'], ['sym', '*'], ['sym', '−'],
    7, 8, 9, ['tall', '+'],
    4, 5, 6,
    1, 2, 3, ['enter', 'Enter'],
    ['wide', '0'], ['sym', '.'],
  ];
  keys.innerHTML = layout.map(k => {
    if (typeof k === 'number') return `<button class="cap digit" data-k="${k}" aria-label="Key ${k}: ${hero[k][0]}"><span class="n">${k}</span><span class="a">${hero[k][0]}</span></button>`;
    const [kind, sym, sub] = k;
    const cls = { numlock: 'sym', tall: 'sym tall', enter: 'sym tall enter', wide: 'sym wide', sym: 'sym' }[kind];
    const attrs = kind === 'numlock' ? 'id="numlock" aria-pressed="true" aria-label="Num Lock"' : `tabindex="-1" aria-hidden="true"`;
    return `<button class="cap ${cls}" ${attrs}><span class="n">${sym}</span>${sub ? `<span class="s">${sub}</span>` : kind === 'enter' ? '<span class="s">↵</span>' : ''}</button>`;
  }).join('');
  function heroPress(n) {
    const el = keys.querySelector(`[data-k="${n}"]`);
    tap(el);
    if (!shortcuts) { typed = (typed + n).slice(-14); readout.innerHTML = `typed <b>${typed}</b> <span>shortcuts are off</span>`; return; }
    readout.innerHTML = `<b>${n}</b> ${hero[n][0]} <span>→ ${hero[n][1]}</span>`;
    keys.querySelectorAll('.hot').forEach(k => k.classList.remove('hot'));
    el.classList.add('hot');
  }
  function toggleNum() {
    shortcuts = !shortcuts; typed = '';
    tap($('#numlock'));
    $('#numlock').setAttribute('aria-pressed', shortcuts);
    lamp.classList.toggle('on', shortcuts);
    pad.classList.toggle('off', !shortcuts);
    keys.querySelectorAll('.hot').forEach(k => k.classList.remove('hot'));
    readout.innerHTML = shortcuts ? 'Shortcuts <b>on</b>. <span>Keys 1–9 run your actions.</span>' : 'Shortcuts <b>off</b>. <span>The keypad types numbers.</span>';
  }
  keys.addEventListener('click', e => {
    const b = e.target.closest('.cap'); if (!b) return;
    if (b.id === 'numlock') toggleNum(); else if (b.dataset.k) heroPress(+b.dataset.k); else tap(b);
  });

  /* How it works: trace */
  const trace = $('#trace'), cols = trace.querySelectorAll('.stage-col');
  const examples = [
    ['Numpad 8', 'Productivity · key 8', 'open mail.google.com'],
    ['Numpad 5', 'Personal · key 5', 'media key: play/pause'],
    ['Numpad 7', 'Developer · key 7', 'workflow, 5 steps'],
    ['Numpad 3', 'Developer · key 3', 'lock the computer'],
  ];
  let ex = 0, step = 0;
  function traceTick() {
    if (step === 0) examples[ex].forEach((v, i) => $('#tv' + (i + 1)).textContent = v);
    cols.forEach((c, i) => c.classList.toggle('lit', i === step));
    step = (step + 1) % 4;
    if (step === 0) ex = (ex + 1) % examples.length;
  }
  if (reduce) trace.classList.remove('dim'); else setInterval(traceTick, 900);

  /* Floating deck */
  const desk = $('#desk'), deck = $('#deck'), tab = $('#tab'), dg = $('#dg');
  dg.innerHTML = ORDER.map(n => `<div class="dc" data-k="${n}" style="--c:${hero[n][2]}"><b>${n}</b><i></i><span>${hero[n][0]}</span></div>`).join('');
  let edge = 'right', open = false, popT;
  function place() {
    deck.classList.toggle('left', edge === 'left');
    deck.style.left = edge === 'left' ? '1.6%' : 'auto';
    deck.style.right = edge === 'right' ? '1.6%' : 'auto';
    if (open) {
      // In the app the icon moves into the deck's header and acts as a minimise button.
      // Layout offsets ignore the deck's open/close scale animation.
      const h = deck.querySelector('.dh');
      tab.style.top = (deck.offsetTop - deck.offsetHeight / 2 + h.offsetTop + (h.offsetHeight - 18) / 2) + 'px';
      tab.style.left = (deck.offsetLeft + h.offsetLeft + 6) + 'px'; tab.style.right = 'auto';
    } else {
      tab.style.top = '50%';
      tab.style.left = edge === 'left' ? '6px' : 'auto';
      tab.style.right = edge === 'right' ? '6px' : 'auto';
    }
  }
  function setOpen(v) {
    open = v; clearTimeout(popT);
    desk.classList.toggle('open', v); desk.classList.toggle('closed', !v);
    tab.setAttribute('aria-expanded', v); tab.setAttribute('aria-label', v ? 'Minimise the deck' : 'Open the deck');
    place();
  }
  tab.addEventListener('click', () => setOpen(!open));
  function deckFlash(n) {
    if (!open) {
      desk.classList.remove('closed'); clearTimeout(popT);
      popT = setTimeout(() => { if (!open) desk.classList.add('closed'); }, 1400);
    }
    const c = dg.querySelector(`[data-k="${n}"]`); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 520);
  }
  $('#op').addEventListener('input', e => { desk.style.setProperty('--op', e.target.value / 100); $('#opv').textContent = e.target.value + '%'; });
  [['#edge-l', 'left'], ['#edge-r', 'right']].forEach(([s, v]) => $(s).addEventListener('click', () => {
    edge = v; $('#edge-l').setAttribute('aria-pressed', v === 'left'); $('#edge-r').setAttribute('aria-pressed', v === 'right'); place();
  }));
  addEventListener('resize', place);
  place();

  /* Workflow run: the real Start work steps */
  const STEPS = [
    { name: 'Open Slack', d: 'Open URL · slack://open', at: 0, win: ['Slack', '#8b5cf6', 4, 8, 44, 46] },
    { name: 'Open Gmail', d: 'Open URL · mail.google.com', at: 120, win: ['Gmail', '#ef4444', 30, 14, 44, 44] },
    { name: 'Wait 2 s', d: 'Wait', at: 240, wait: 2000 },
    { name: 'VS Code', d: 'Launch application', at: 2260, win: ['VS Code', '#3b82f6', 12, 38, 56, 52, 1] },
    { name: 'Terminal', d: 'Launch application', at: 2420, win: ['Terminal', '#a1a1aa', 54, 52, 40, 38, 1] },
  ];
  const stepsEl = $('#steps'), launch = $('#launch');
  stepsEl.innerHTML = STEPS.map((s, i) => `<li><span class="i">${i + 1}</span><span>${s.name}<br><span class="d">${s.d}</span></span><span class="ts"></span><span class="s"></span>${s.wait ? '<span class="bar"><i></i></span>' : ''}</li>`).join('');
  const widths = [88, 62, 74, 50, 80];
  STEPS.forEach(s => {
    if (!s.win) return;
    const [t, c, l, top, w, h, darkW] = s.win;
    const el = document.createElement('div');
    el.className = 'lw' + (darkW ? ' dark-w' : '');
    el.style.cssText = `left:${l}%;top:${top}%;width:${w}%;height:${h}%;--c:${c}`;
    el.innerHTML = `<header><i></i>${t}</header><div class="body">${widths.map(x => `<span style="width:${x}%"></span>`).join('')}</div>`;
    s.el = el; launch.appendChild(el);
  });
  let running = false, timers = [];
  function runWorkflow() {
    if (running) return;
    running = true; timers.forEach(clearTimeout); timers = [];
    tap($('#run7'));
    const rows = [...stepsEl.children];
    rows.forEach(r => { r.className = ''; r.querySelector('.ts').textContent = ''; const b = r.querySelector('.bar i'); if (b) { b.style.transition = 'none'; b.style.width = '0'; } });
    STEPS.forEach(s => s.el && s.el.classList.remove('in'));
    $('#launch-empty').style.opacity = 1;
    $('#run-state').textContent = 'Running…';
    const k = reduce ? 0 : 1;
    STEPS.forEach((s, i) => {
      timers.push(setTimeout(() => {
        const r = rows[i]; r.classList.add('run');
        if (s.wait) {
          r.classList.add('wait');
          const b = r.querySelector('.bar i'); void b.offsetWidth;
          b.style.transition = `width ${s.wait * k}ms linear`; b.style.width = '100%';
        }
        timers.push(setTimeout(() => {
          r.classList.remove('run'); r.classList.add('done');
          r.querySelector('.ts').textContent = ((s.at + (s.wait || 40)) / 1000).toFixed(2) + ' s';
          if (s.el) { $('#launch-empty').style.opacity = 0; s.el.classList.add('in'); }
          if (i === STEPS.length - 1) { running = false; $('#run-state').textContent = 'Done. 5 of 5 steps.'; }
        }, (s.wait || 90) * k));
      }, (s.at + 300) * k));
    });
  }
  $('#run7').addEventListener('click', runWorkflow);

  /* Profiles and drag-to-assign */
  const plist = $('#plist'), legend = $('#legend'), chipsEl = $('#chips'), foot = $('#legend-foot');
  let cur = 'Productivity';
  const custom = {}; // keys changed by dragging, per profile
  plist.innerHTML = names.map((n, i) => `<li><button role="tab" data-p="${n}" aria-selected="${n === cur}"><span class="mono">P${i + 1}</span><b>${n}</b><small>${P[n].d}</small></button></li>`).join('');
  function renderLegend(anim) {
    const k = { ...P[cur].k, ...(custom[cur] || {}) };
    legend.innerHTML = ORDER.map((n, i) => `<div class="cap digit${anim ? ' flip' : ''}" data-k="${n}" style="animation-delay:${anim ? i * 28 : 0}ms"><span class="n">${n}</span><span class="a">${k[n][0]}</span></div>`).join('');
    plist.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.p === cur));
  }
  plist.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.p === cur) return;
    cur = b.dataset.p; renderLegend(!reduce); foot.textContent = `${cur}: ${P[cur].d}`;
  });
  renderLegend(false);

  const LIB = [['Spotify', 'APP', 'open Spotify'], ['Lock screen', 'SYS', 'lock the computer'], ['Type my email', 'TEXT', 'type a saved snippet'], ['Mute', 'MEDIA', 'media key: mute'], ['Screenshot', 'SYS', 'take a screenshot']];
  chipsEl.innerHTML = LIB.map((l, i) => `<div class="chip" role="button" tabindex="0" aria-pressed="false" data-i="${i}">${l[0]}<span class="mono">${l[1]}</span></div>`).join('');
  let drag = null, armed = null;
  const unarm = () => { armed = null; chipsEl.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false')); };
  function assign(n, i) {
    (custom[cur] ||= {})[n] = [LIB[i][0], LIB[i][2]];
    renderLegend(false);
    legend.querySelector(`[data-k="${n}"]`).classList.add('flip');
    foot.textContent = `Key ${n} now runs “${LIB[i][0]}”.`;
  }
  // Pointer drag works with mouse and touch. Clicking a chip and then a key also works.
  const keyAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('#legend .cap'); };
  chipsEl.addEventListener('pointerdown', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    drag = { c, i: +c.dataset.i, x: e.clientX, y: e.clientY, ghost: null, over: null };
    c.setPointerCapture(e.pointerId);
  });
  chipsEl.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      drag.ghost = drag.c.cloneNode(true); drag.ghost.classList.add('ghost'); drag.ghost.style.width = drag.c.offsetWidth + 'px'; document.body.appendChild(drag.ghost);
    }
    if (!drag.ghost) return;
    drag.ghost.style.left = e.clientX - 20 + 'px'; drag.ghost.style.top = e.clientY - 18 + 'px';
    const k = keyAt(e.clientX, e.clientY);
    if (k !== drag.over) { drag.over && drag.over.classList.remove('drop'); k && k.classList.add('drop'); drag.over = k; }
  });
  const endDrag = () => {
    if (!drag) return;
    if (drag.ghost) {
      drag.ghost.remove(); drag.over && drag.over.classList.remove('drop');
      if (drag.over) { assign(+drag.over.dataset.k, drag.i); unarm(); }
    } else {
      const i = drag.i; unarm();
      if (armed !== i) { armed = i; drag.c.setAttribute('aria-pressed', 'true'); foot.textContent = `Now click a key to put “${LIB[i][0]}” on it.`; }
    }
    drag = null;
  };
  chipsEl.addEventListener('pointerup', endDrag);
  chipsEl.addEventListener('pointercancel', endDrag);
  chipsEl.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); const c = e.target.closest('.chip'); unarm(); armed = +c.dataset.i; c.setAttribute('aria-pressed', 'true');
    foot.textContent = `Now press 1–9, or click a key, to put “${LIB[armed][0]}” on it.`;
  });
  legend.addEventListener('click', e => {
    const k = e.target.closest('.cap'); if (!k) return;
    tap(k);
    if (armed !== null) { assign(+k.dataset.k, armed); unarm(); }
  });

  /* Keyboard */
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea')) return;
    if (e.code === 'NumLock') { toggleNum(); return; }
    const m = /^(?:Numpad|Digit)([1-9])$/.exec(e.code);
    if (!m || e.repeat) return; // holding a key runs it once, like the app
    const n = +m[1];
    if (visible.has('hero')) return heroPress(n);
    if (visible.has('workflow')) { if (n === 7) runWorkflow(); return; }
    if (visible.has('profiles')) { const k = legend.querySelector(`[data-k="${n}"]`); tap(k); if (armed !== null) { assign(n, armed); unarm(); } return; }
    if (visible.has('overlay')) return deckFlash(n);
  });

  /* Point the main button at this visitor's download */
  const ua = navigator.userAgent;
  const os = /Windows/i.test(ua) ? 'win' : (/Macintosh|Mac OS X/i.test(ua) && !/iPhone|iPad/i.test(ua)) ? 'mac' : null;
  if (os) {
    const row = $('#row-' + os); row.classList.add('mine'); row.parentNode.prepend(row);
    $('#hero-dl').href = row.querySelector('.btn').href;
    $('#hero-dl-t').textContent = `Download for ${os === 'win' ? 'Windows' : 'macOS'}`;
    $('#hero-after').hidden = false; $('#hero-after a').href = os === 'win' ? '/guide#windows' : '/guide#mac';
  }

  /* Recording: plays while on screen, unless the visitor asked for less motion */
  const film = $('#film'), beats = [...document.querySelectorAll('#beats button')];
  const saver = navigator.connection && navigator.connection.saveData;
  let stopped = reduce || saver, auto = false; // auto: we paused it, not the visitor
  film.removeAttribute('autoplay');
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!stopped) film.play().catch(() => {}); }
    else if (!film.paused) { auto = true; film.pause(); }
  }, { threshold: .4 }).observe(film);
  film.addEventListener('pause', () => { if (!auto && !film.seeking && !film.ended) stopped = true; auto = false; });
  film.addEventListener('play', () => { stopped = false; });
  const showBeat = () => {
    let on = 0; beats.forEach((b, i) => { if (film.currentTime >= +b.dataset.t) on = i; });
    beats.forEach((b, i) => b.setAttribute('aria-current', i === on));
  };
  film.addEventListener('timeupdate', showBeat);
  beats.forEach(b => b.addEventListener('click', () => {
    const go = () => { film.currentTime = +b.dataset.t + .05; showBeat(); };
    if (film.readyState) go(); else film.addEventListener('loadedmetadata', go, { once: true });
    film.play().catch(() => {});
  }));
})();
