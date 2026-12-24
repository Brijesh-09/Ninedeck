// Christmas theme: on from 1 December to 1 January in the visitor's own time,
// then off by itself. Add ?season=christmas or ?season=off to an address to
// preview either. Loaded before the page draws, so the colours don't flash.
(() => {
  const root = document.documentElement, now = new Date(), day = now.getDate(), month = now.getMonth() + 1;
  const asked = new URLSearchParams(location.search).get('season');
  if (asked === 'off' || !(asked === 'christmas' || month === 12 || (month === 1 && day === 1))) return;
  root.dataset.season = 'christmas';
  root.dataset.greeting = (month === 12 && day > 26) || month === 1 ? 'newyear' : 'christmas';

  addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('#still'), hero = document.querySelector('.hero');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { button.hidden = true; return; }

    let moving = true, onScreen = false, frame = 0, start = () => {};
    button.addEventListener('click', () => {
      moving = !moving;
      root.classList.toggle('still', !moving);
      button.textContent = moving ? 'Pause snow and lights' : 'Play snow and lights';
      start();
    });
    if (!hero) { button.textContent = 'Pause lights'; button.addEventListener('click', () => { button.textContent = moving ? 'Pause lights' : 'Play lights'; }); return; }

    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    canvas.className = 'snow'; canvas.setAttribute('aria-hidden', 'true'); hero.prepend(canvas);
    let w, h, flakes = [], last = 0;
    const size = () => {
      const scale = Math.min(devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * scale; canvas.height = h * scale; ctx.setTransform(scale, 0, 0, scale, 0, 0);
      flakes = Array.from({ length: Math.min(90, Math.round(w * h / 11000)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .8 + Math.random() * 2.2, sway: Math.random() * 6.28 }));
    };
    const draw = t => {
      const dt = Math.min(50, t - last) / 1000; last = t;
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath();
      for (const f of flakes) {
        f.sway += dt * .8; f.y += (12 + f.r * 13) * dt; f.x += Math.sin(f.sway) * 10 * dt;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, 6.28);
      }
      ctx.fill();
      frame = moving && onScreen ? requestAnimationFrame(draw) : 0;
    };
    start = () => { if (!frame && moving && onScreen) { last = performance.now(); frame = requestAnimationFrame(draw); } };
    size(); new ResizeObserver(size).observe(hero);
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; start(); }).observe(hero);
  });
})();
