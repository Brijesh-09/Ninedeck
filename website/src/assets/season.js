// Christmas theme: on from 1 December to 1 January in the visitor's own time,
// then off by itself. Add ?season=christmas or ?season=off to an address to
// preview either. Loaded before the page draws, so the colours don't flash.
(() => {
  const root = document.documentElement, now = new Date(), day = now.getDate(), month = now.getMonth() + 1;
  const asked = new URLSearchParams(location.search).get('season');
  if (asked === 'off' || !(asked === 'christmas' || month === 12 || (month === 1 && day === 1))) return;
  root.dataset.season = 'christmas';
  root.dataset.greeting = (month === 12 && day > 26) || month === 1 ? 'newyear' : 'christmas';

  // Two flakes drawn once and reused: a soft dot and a six-armed crystal.
  function sprite(color, crystal) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.translate(32, 32);
    if (!crystal) {
      const soft = g.createRadialGradient(0, 0, 8, 0, 0, 30);
      soft.addColorStop(0, `rgba(${color},1)`); soft.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = soft; g.fillRect(-32, -32, 64, 64); return c;
    }
    g.strokeStyle = `rgb(${color})`; g.lineWidth = 3.4; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3); g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -27); g.moveTo(-8, -23); g.lineTo(0, -15); g.lineTo(8, -23); g.stroke();
    }
    return c;
  }

  let moving = true, wind = 0;

  function snowfall(area, color, strength) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    canvas.className = 'snow'; canvas.setAttribute('aria-hidden', 'true'); area.prepend(canvas);
    const dot = sprite(color, false), crystal = sprite(color, true);
    let w = 0, h = 0, flakes = [], last = 0, onScreen = false, frame = 0;
    function flake() {
      const depth = Math.random() ** 2; // 0 far, 1 near: near ones are bigger, faster and rarer
      const c = depth > .3 && Math.random() < .45;
      return { x: Math.random() * w, y: Math.random() * h, depth, img: c ? crystal : dot, size: c ? 9 + depth * 13 : 4 + depth * 11,
        speed: 16 + depth * 58, alpha: (.4 + Math.random() * .5) * strength, sway: Math.random() * 6.28, turn: Math.random() * 6.28, spin: (Math.random() - .5) * 1.2 };
    }
    function size() {
      if (canvas.clientWidth === w && canvas.clientHeight === h) return;
      const scale = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * scale; canvas.height = h * scale; ctx.setTransform(scale, 0, 0, scale, 0, 0);
      flakes = Array.from({ length: Math.min(170, Math.round(w * h / 6200)) }, flake);
      if (!frame) draw(performance.now());
    }
    function draw(t) {
      const dt = Math.min(50, t - last) / 1000; last = t;
      wind *= .985;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.sway += dt; f.turn += f.spin * dt; f.y += f.speed * dt;
        f.x += (Math.sin(f.sway) * 14 + wind * (.3 + f.depth)) * dt;
        if (f.y > h + 14) { f.y = -14; f.x = Math.random() * w; }
        if (f.x > w + 14) f.x = -14; else if (f.x < -14) f.x = w + 14;
        ctx.globalAlpha = f.alpha;
        if (f.img === crystal) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.turn); ctx.drawImage(f.img, -f.size / 2, -f.size / 2, f.size, f.size); ctx.restore(); }
        else ctx.drawImage(f.img, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
      }
      frame = moving && onScreen ? requestAnimationFrame(draw) : 0;
    }
    const start = () => { if (!frame && moving && onScreen) { last = performance.now(); frame = requestAnimationFrame(draw); } };
    size(); new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; start(); }).observe(canvas);
    return start;
  }

  /* A puff of snow from a key that is pressed */
  function puff(key) {
    const box = key.parentElement;
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('i'), size = 4 + Math.random() * 6;
      s.className = 'puff'; s.style.width = s.style.height = size + 'px';
      s.style.left = key.offsetLeft + Math.random() * key.offsetWidth + 'px'; s.style.top = key.offsetTop - 3 + 'px';
      box.append(s);
      const dx = (Math.random() - .5) * 90, up = 14 + Math.random() * 34;
      s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .6}px,${-up}px)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${dx}px,${50 + Math.random() * 40}px)`, opacity: 0 }],
        { duration: 750 + Math.random() * 450, easing: 'ease-out' }).finished.then(() => s.remove(), () => s.remove());
    }
  }

  addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('#still'), hero = document.querySelector('.hero');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { button.hidden = true; return; }

    const starts = [];
    if (hero) starts.push(snowfall(hero, '255,255,255', 1));
    document.querySelectorAll('.dark').forEach(d => starts.push(snowfall(d, '255,255,255', .55)));
    document.querySelectorAll('.doc').forEach(d => starts.push(snowfall(d, '128,158,176', .6))); // blue-grey, to show on the cream pages

    button.addEventListener('click', () => {
      moving = !moving;
      root.classList.toggle('still', !moving);
      button.textContent = moving ? 'Pause snow and lights' : 'Play snow and lights';
      starts.forEach(s => s());
    });

    // Moving the mouse stirs the snow a little.
    let px = null;
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (px !== null) wind = Math.max(-130, Math.min(130, wind + (e.clientX - px) * .35));
      px = e.clientX;
    }, { passive: true });

    const keys = document.querySelector('#keys');
    if (keys) new MutationObserver(list => {
      for (const m of list) if (moving && m.target.classList.contains('down') && !/\bdown\b/.test(m.oldValue || '')) puff(m.target);
    }).observe(keys, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
})();
