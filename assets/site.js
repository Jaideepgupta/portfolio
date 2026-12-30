const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Tools chart: every dot is one tool used in one project, read from the page itself.
{
  const svg = document.getElementById('dots');
  const note = document.getElementById('note');
  const intro = note.innerHTML;

  // Row order of the chart. A tool not listed here is reported in the console.
  const types = [
    ['Tableau', ['Tableau', 'Tableau Cloud', 'Tableau Agent', 'Tableau Pulse', 'Tableau Extensions API']],
    ['SQL and dbt', ['SQL', 'PostgreSQL', 'PostgreSQL on Amazon RDS', 'Azure SQL', 'SQLite', 'dbt']],
    ['Pipelines', ['Azure Data Factory', 'Databricks', 'Kafka', 'Airflow', 'Microsoft Fabric', 'Delta Lake', 'Unity Catalog', 'ADLS Gen2']],
    ['Power BI, Excel', ['Power BI', 'DAX', 'Excel']],
    ['Python, stats', ['Python', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn', 'scikit-learn', 'NLP', 'Streamlit', 'pytest', 'Faker', 'Statistics', 'SPSS']],
    ['AI and apps', ['Model Context Protocol', 'Claude API', 'JavaScript', 'WebAssembly', 'HTML', 'Vercel', 'FastAPI', 'Celery', 'Redis', 'Next.js', 'Docker']],
    ['CRM and ERP', ['Salesforce', 'OData', 'Microsoft Navision']],
  ];
  const projects = [...document.querySelectorAll('.lead, .cases article, .card')].map(el => ({
    el,
    name: el.querySelector('h3').textContent,
    tools: el.querySelector('.tools').textContent.split(', '),
  }));
  const points = projects.flatMap((project, p) => project.tools.map((tool, i) => {
    let type = types.findIndex(([, tools]) => tools.includes(tool));
    if (type < 0) { console.warn(`Add "${tool}" to a type in site.js`); type = 5; }
    return { project: p, tool, i, type };
  }));
  const filled = types.map(() => 0);
  points.forEach(pt => { pt.n = filled[pt.type]++; });

  // Small seeded generator, so the scatter is the same on every visit.
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scatter = [];
  for (let tries = 0; scatter.length < points.length; tries++) {
    const p = [25 + random() * 710, 25 + random() * 450];
    if (scatter.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > (tries < 20000 ? 42 : 30))) scatter.push(p);
  }

  const rowOf = [30, 72];
  const place = [
    (pt, k) => scatter[k],
    pt => [330 + pt.i * 48, 22 + pt.project * rowOf[0]],
    pt => [205 + pt.n * 30, 34 + pt.type * rowOf[1]],
  ];

  const ns = 'http://www.w3.org/2000/svg';
  const make = (parent, tag, attrs) => {
    const el = parent.appendChild(document.createElementNS(ns, tag));
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };
  const byProject = projects.map(({ name }, p) => {
    const t = make(svg, 'text', { class: 'by-project', x: 305, y: 27 + p * rowOf[0], 'text-anchor': 'end' });
    t.textContent = name.split(':')[0];
    return t;
  });
  const byType = types.map(([name], n) => {
    const t = make(svg, 'text', { class: 'by-type', x: 0, y: 41 + n * rowOf[1] });
    t.textContent = name;
    return t;
  });
  const groups = points.map((pt, k) => {
    const g = make(svg, 'g', { class: pt.type === 0 ? 'gold' : '' });
    make(g, 'circle', { r: 11 }).style.setProperty('--late', `${-(k % 9) * 0.7}s`);
    make(g, 'circle', { r: 16, class: 'hit' });
    return g;
  });

  const buttons = document.querySelectorAll('.stages [data-stage]');
  const play = document.getElementById('play');
  let stage = 2, tour = -1, timer = null, playing = false, pinned = false, inView = false;

  const light = (match, project = -1, type = -1) => {
    svg.classList.add('focus');
    groups.forEach((g, k) => g.classList.toggle('on', match(points[k])));
    byProject.forEach((t, p) => t.classList.toggle('on', p === project));
    byType.forEach((t, n) => t.classList.toggle('on', n === type));
  };
  const clear = () => {
    svg.classList.remove('focus');
    note.innerHTML = intro;
  };
  const show = next => {
    stage = next;
    svg.dataset.stage = stage;
    groups.forEach((g, k) => {
      const [x, y] = place[stage](points[k], k);
      g.style.transform = `translate(${x}px, ${y}px)`;
    });
    buttons.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.stage) === stage));
  };
  const say = (strong, rest) => {
    const b = document.createElement('b');
    b.textContent = strong;
    note.replaceChildren(b, ` ${rest}`);
  };

  // Raw, then modelled, then charted, then a tour of the rows, and round again.
  const step = () => {
    pinned = false;
    if (stage < 2) { clear(); show(stage + 1); }
    else if (tour < types.length - 1) {
      tour++;
      const used = new Set(points.filter(pt => pt.type === tour).map(pt => pt.project)).size;
      light(pt => pt.type === tour, -1, tour);
      say(types[tour][0], `used in ${used} of ${projects.length} projects`);
    } else {
      tour = -1;
      clear();
      show(0);
    }
  };
  const queue = wait => {
    clearTimeout(timer);
    if (playing) timer = setTimeout(() => {
      if (inView && !document.hidden) step();
      queue(tour >= 0 ? 1700 : 2600);
    }, wait);
  };
  const setPlaying = on => {
    playing = on;
    play.textContent = on ? 'Pause' : 'Play';
    svg.classList.toggle('moving', on);
    queue(on ? 2600 : 0);
  };

  buttons.forEach(b => b.addEventListener('click', () => {
    tour = -1;
    clear();
    show(Number(b.dataset.stage));
    queue(9000); // Give the visitor time to look, then carry on.
  }));
  play.addEventListener('click', () => {
    if (!playing) step();
    setPlaying(!playing);
  });

  // Point at a dot to see its project. Tap or click to get a link to it.
  const pick = (pt, link) => {
    clearTimeout(timer);
    light(other => other.project === pt.project, pt.project);
    say(pt.tool, `in ${projects[pt.project].name}`);
    if (!link) return;
    const a = document.createElement('a');
    a.href = '#';
    a.textContent = 'Go to project';
    a.addEventListener('click', e => { e.preventDefault(); visit(projects[pt.project].el); });
    note.append(' ', a);
  };
  const visit = el => {
    if (el.hidden) document.querySelector('[data-filter=all]').click();
    setTimeout(() => {
      el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      el.classList.add('found');
      setTimeout(() => el.classList.remove('found'), 4000);
    }, 50);
  };
  groups.forEach((g, k) => {
    g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !pinned) pick(points[k]); });
    g.addEventListener('click', e => {
      pinned = true;
      tour = -1;
      pick(points[k], true);
      if (e.pointerType !== 'mouse') queue(9000); // A mouse resumes the show when it leaves.
    });
  });
  document.querySelector('.tools-map figure').addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    pinned = false;
    tour = -1;
    clear();
    queue(2600);
  });

  if (calm) {
    show(2);
    play.hidden = true;
  } else {
    show(0);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !playing && play.textContent === 'Pause') setPlaying(true);
    }, { threshold: 0.3 }).observe(svg);
  }
}

// Numbers count to their value, and sections rise in, the first time they are seen.
if (!calm) {
  const count = el => {
    const from = Number(el.dataset.from), to = Number(el.dataset.to);
    const suffix = el.textContent.replace(/[0-9]/g, '');
    const start = performance.now(), length = 1400;
    const frame = now => {
      const t = Math.min((now - start) / length, 1);
      el.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3)) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  const once = (items, options, act) => {
    const watch = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      watch.unobserve(entry.target);
      act(entry.target);
    }), options);
    items.forEach(el => watch.observe(el));
  };
  once(document.querySelectorAll('[data-to]'), { threshold: 1 }, count);

  // Only hide what is still below the screen, so nothing visible blinks.
  const rising = [...document.querySelectorAll('.head, .lead > *, .star li, .cases article, .pair article, .card, .jobs > li, .skills > div, footer > *')]
    .filter(el => el.getBoundingClientRect().top > innerHeight);
  rising.forEach(el => {
    el.classList.add('wait');
    if (el.matches('.star li, .cases article')) el.style.setProperty('--turn', `${[...el.parentElement.children].indexOf(el) * 0.12}s`);
  });
  once(rising, { rootMargin: '0px 0px -8% 0px' }, el => {
    el.classList.add('arrive');
    el.classList.remove('wait');
    setTimeout(() => el.classList.remove('arrive'), 1600);
  });
}

// Gold line under the header shows how far down the page you are.
{
  const line = document.querySelector('.progress');
  const update = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    line.style.setProperty('--read', room > 0 ? scrollY / room : 0);
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

// Plays a demo once when it comes into view, and stops as soon as the visitor uses it.
const playOnce = (root, steps) => {
  if (calm) return;
  const timers = [];
  const stop = () => timers.forEach(clearTimeout);
  ['pointerdown', 'keydown'].forEach(type => root.addEventListener(type, stop, { once: true }));
  const watch = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    steps.forEach((step, k) => timers.push(setTimeout(step, 1200 + k * 1500)));
  }, { threshold: 0.6 });
  watch.observe(root.querySelector('.result, .quarters'));
};

// Demo: joining bookings to payments counts a booking once per payment.
{
  const root = document.getElementById('fanout');
  const bookings = [
    { flat: 'A-101', amount: 60, payments: 1 },
    { flat: 'B-204', amount: 80, payments: calm ? 2 : 1 },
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
  const pay = k => () => { bookings[k].payments = Math.min(most, bookings[k].payments + 1); draw(); };
  playOnce(root, [pay(1), pay(0), pay(2)]);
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
  const move = (to, how) => () => { slider.value = to; mode = how; draw(); };
  playOnce(root, [move(3, 'overwrite'), move(3, 'scd2'), move(2, 'scd2')]);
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
    if (document.startViewTransition && !calm) document.startViewTransition(apply);
    else apply();
  }));
}
