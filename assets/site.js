// Hero: the same points as a scatter, a table and a bar chart.
{
  const svg = document.getElementById('dots');
  const bars = [5, 7, 6, 9, 8, 11, 10, 14, 12, 9, 11, 8];
  const peak = bars.indexOf(Math.max(...bars));
  const step = 34, base = 470, radius = 11.5;

  // Small seeded generator, so the scatter is the same on every visit.
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const points = bars.flatMap((n, bar) => Array.from({ length: n }, (_, i) => ({ bar, i })));
  const columns = 11, rows = Math.ceil(points.length / columns);
  const scatter = [];
  for (let tries = 0; scatter.length < points.length; tries++) {
    const p = [20 + random() * 720, 20 + random() * 455];
    const minGap = tries < 20000 ? 32 : 24;
    if (scatter.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > minGap)) scatter.push(p);
  }

  const place = [
    (p, k) => scatter[k],
    (p, k) => [130 + (k % columns) * 50, base - (rows - 1 - Math.floor(k / columns)) * 46],
    p => [50 + p.bar * 60, base - p.i * step],
  ];

  const ns = 'http://www.w3.org/2000/svg';
  const axis = svg.appendChild(document.createElementNS(ns, 'line'));
  Object.entries({ x1: 24, x2: 736, y1: 492, y2: 492 }).forEach(([k, v]) => axis.setAttribute(k, v));
  const circles = points.map(p => {
    const c = svg.appendChild(document.createElementNS(ns, 'circle'));
    c.setAttribute('r', radius);
    c.setAttribute('fill', p.bar === peak ? '#f2b441' : '#6fa8f5');
    return c;
  });

  const buttons = document.querySelectorAll('[data-stage]');
  const show = stage => {
    circles.forEach((c, k) => {
      const [x, y] = place[stage](points[k], k);
      c.style.transform = `translate(${x}px, ${y}px)`;
    });
    axis.style.opacity = stage === 2 ? 1 : 0;
    buttons.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.stage) === stage));
  };

  let timers = [];
  buttons.forEach(b => b.addEventListener('click', () => {
    timers.forEach(clearTimeout);
    show(Number(b.dataset.stage));
  }));

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) show(2);
  else {
    show(0);
    timers = [setTimeout(show, 900, 1), setTimeout(show, 2700, 2)];
  }
}

// Project filters.
{
  const grid = document.querySelector('.grid');
  const buttons = document.querySelectorAll('[data-filter]');
  buttons.forEach(button => button.addEventListener('click', () => {
    const group = button.dataset.filter;
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    grid.classList.toggle('filtered', group !== 'all');
    grid.querySelectorAll('.card').forEach(card => {
      card.hidden = group !== 'all' && card.dataset.group !== group;
    });
  }));
}
