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
  const make = (parent, tag, attrs) => {
    const el = parent.appendChild(document.createElementNS(ns, tag));
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };
  const axis = make(svg, 'line', { x1: 24, x2: 736, y1: 492, y2: 492 });
  // The group moves between stages; the circle inside it dodges the pointer.
  const groups = points.map(() => make(svg, 'g', {}));
  const circles = groups.map((g, k) =>
    make(g, 'circle', { r: radius, fill: points[k].bar === peak ? '#f2b441' : '#6fa8f5' }));

  const buttons = document.querySelectorAll('[data-stage]');
  const play = document.getElementById('play');
  let stage = 2, spots = [];
  const show = next => {
    stage = next;
    spots = points.map((p, k) => place[stage](p, k));
    groups.forEach((g, k) => { g.style.transform = `translate(${spots[k][0]}px, ${spots[k][1]}px)`; });
    axis.style.opacity = stage === 2 ? 1 : 0;
    buttons.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.stage) === stage));
  };

  // Cycle through the stages until the visitor picks one or pauses.
  const hold = [2200, 2400, 5000];
  let timer = null, playing = false;
  const tick = () => {
    timer = setTimeout(() => {
      if (!document.hidden) show((stage + 1) % 3);
      tick();
    }, hold[stage]);
  };
  const setPlaying = on => {
    clearTimeout(timer);
    playing = on;
    play.textContent = on ? 'Pause' : 'Play';
    if (on) tick();
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    setPlaying(false);
    show(Number(b.dataset.stage));
  }));
  play.addEventListener('click', () => {
    if (!playing) show((stage + 1) % 3);
    setPlaying(!playing);
  });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    show(2);
    play.hidden = true;
  } else {
    show(0);
    setPlaying(true);
    const reach = 90, push = 34;
    const settle = () => circles.forEach(c => { c.style.transform = ''; });
    svg.addEventListener('pointermove', e => {
      const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      circles.forEach((c, k) => {
        const dx = spots[k][0] - at.x, dy = spots[k][1] - at.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = d < reach ? push * (1 - d / reach) / d : 0;
        c.style.transform = f ? `translate(${dx * f}px, ${dy * f}px)` : '';
      });
    });
    svg.addEventListener('pointerleave', settle);
    svg.addEventListener('pointercancel', settle);
  }
}

// Demo: joining bookings to payments counts a booking once per payment.
{
  const root = document.getElementById('fanout');
  const bookings = [
    { flat: 'A-101', amount: 60, payments: 1 },
    { flat: 'B-204', amount: 80, payments: 2 },
    { flat: 'C-310', amount: 45, payments: 1 },
  ];
  const most = 3;
  const right = bookings.reduce((sum, b) => sum + b.amount, 0);
  const widest = right * most;
  const plural = n => `${n} payment${n === 1 ? '' : 's'}`;

  const list = root.querySelector('.bookings');
  list.innerHTML = bookings.map((b, k) => `
    <div><b>${b.flat}, ₹${b.amount} lakh</b><span></span>
      <p><button type="button" data-k="${k}" data-by="-1" aria-label="Remove a payment from ${b.flat}">−</button>
      <button type="button" data-k="${k}" data-by="1" aria-label="Add a payment to ${b.flat}">+</button></p></div>`).join('');

  const bad = root.querySelector('.bad'), good = root.querySelector('.good');
  const setBar = (bar, rows) => {
    // Keep existing segments so that only new ones animate.
    const old = new Map([...bar.children].map(el => [el.dataset.id, el]));
    bar.replaceChildren(...rows.map(({ id, amount, copy }) => {
      const el = old.get(id) || document.createElement('i');
      el.dataset.id = id;
      el.className = copy ? 'dup' : '';
      el.style.width = `${amount / widest * 100}%`;
      return el;
    }));
  };
  const draw = () => {
    const joined = bookings.flatMap(b => Array.from({ length: b.payments }, (_, n) =>
      ({ id: `${b.flat}-${n}`, amount: b.amount, copy: n > 0 })));
    const wrong = joined.reduce((sum, r) => sum + r.amount, 0);
    setBar(bad.querySelector('.bar'), joined);
    setBar(good.querySelector('.bar'), bookings.map(b => ({ id: b.flat, amount: b.amount })));
    bad.querySelector('output').textContent = `₹${wrong} lakh`;
    good.querySelector('output').textContent = `₹${right} lakh`;
    bad.classList.toggle('off', wrong !== right);
    root.querySelector('.say').textContent = wrong === right
      ? 'With one payment each, both totals agree, so the bug stays hidden until someone pays twice.'
      : `The join overstates sales by ₹${wrong - right} lakh. The striped blocks are bookings counted again.`;
    [...list.children].forEach((el, k) => {
      const [less, more] = el.querySelectorAll('button');
      el.querySelector('span').textContent = plural(bookings[k].payments);
      less.disabled = bookings[k].payments === 1;
      more.disabled = bookings[k].payments === most;
    });
  };
  list.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    bookings[button.dataset.k].payments += Number(button.dataset.by);
    draw();
  });
  draw();
}

// Demo: overwriting a team rewrites history; SCD Type 2 keeps it.
{
  const root = document.getElementById('history');
  const sales = [40, 55, 35, 60];
  const starts = ['2026-01-01', '2026-04-01', '2026-07-01', '2026-10-01'];
  const ends = ['2026-03-31', '2026-06-30', '2026-09-30'];
  const slider = document.getElementById('move');
  const modes = root.querySelectorAll('[data-mode]');
  let mode = 'overwrite';

  const chart = root.querySelector('.quarters');
  chart.innerHTML = sales.map((n, q) =>
    `<div><i style="height:${n / Math.max(...sales) * 72}%">₹${n}L</i><span></span></div>`).join('');

  const draw = () => {
    const move = Number(slider.value);
    const keep = mode === 'scd2';
    const before = sales.slice(0, move).reduce((a, b) => a + b, 0);
    [...chart.children].forEach((el, q) => {
      const north = q < move;
      el.className = north ? (keep ? 'north' : 'wrong') : '';
      el.querySelector('span').innerHTML = `Q${q + 1}<br>${north && keep ? 'North' : 'South'}`;
    });
    document.getElementById('move-label').textContent = `Q${move + 1}`;
    slider.setAttribute('aria-valuetext', `Q${move + 1}`);
    modes.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    root.querySelector('.say').textContent = keep
      ? `North keeps the ₹${before} lakh Asha sold there. Each sale joins to the row that was valid on its date.`
      : `₹${before} lakh sold for North now shows under South, because the old team is gone.`;
    const rows = keep
      ? [['Asha', 'North', starts[0], ends[move - 1], 'false'], ['Asha', 'South', starts[move], 'null', 'true']]
      : [['Asha', 'South', '–', '–', '–']];
    root.querySelector('tbody').innerHTML =
      rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('');
  };
  slider.addEventListener('input', draw);
  modes.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
  draw();
}

// Mark the section being read in the navigation.
{
  const links = [...document.querySelectorAll('.top nav a')];
  const watch = new IntersectionObserver(entries => entries.forEach(entry => {
    const link = links.find(a => a.hash === `#${entry.target.id}`);
    if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach(a => watch.observe(document.querySelector(a.hash)));
}

// Show the Home button once the hero is out of view.
{
  const up = document.getElementById('up');
  new IntersectionObserver(([entry]) => { up.hidden = entry.isIntersecting; })
    .observe(document.getElementById('home'));
}

// Project filters.
{
  const grid = document.querySelector('.grid');
  const buttons = document.querySelectorAll('[data-filter]');
  buttons.forEach(button => button.addEventListener('click', () => {
    const group = button.dataset.filter;
    const apply = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
      grid.classList.toggle('filtered', group !== 'all');
      grid.querySelectorAll('.card').forEach(card => {
        card.hidden = group !== 'all' && card.dataset.group !== group;
      });
    };
    // Cross-fade where the browser supports it.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !still) document.startViewTransition(apply);
    else apply();
  }));
}
