// Hero: a few thousand particles that form JD, a raw swirl, a star schema and a bar chart.
{
  const hero = document.getElementById('home');
  const stageBox = document.getElementById('stage');
  const canvas = document.getElementById('particles');
  const ctx = canvas.getContext('2d');
  const buttons = [...document.querySelectorAll('[data-shape]')];
  const pause = document.getElementById('hero-pause');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = innerWidth < 700 ? 1700 : 3800;

  const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const BLUE = 0, PALE = 1, GOLD = 2;

  // Each shape fills x, y, z (roughly -1 to 1, y down) and a colour for every particle.
  const blank = () => ({ p: new Float32Array(N * 3), c: new Uint8Array(N), extra: new Float32Array(N), group: new Uint8Array(N) });
  const put = (s, i, x, y, z, c) => { s.p[i * 3] = x; s.p[i * 3 + 1] = y; s.p[i * 3 + 2] = z; s.c[i] = c; };

  // A point on a box, often on an edge so that the box reads as solid.
  const onBox = () => {
    const v = [rand(-1, 1), rand(-1, 1), rand(-1, 1)];
    const a = Math.floor(rand(3));
    v[a] = Math.sign(v[a]);
    if (Math.random() < 0.55) { const b = (a + 1 + Math.floor(rand(2))) % 3; v[b] = Math.sign(v[b]); }
    return v;
  };

  const swirl = () => {
    const s = blank();
    for (let i = 0; i < N; i++) {
      const r = 0.08 + 1.3 * Math.random() ** 0.75;
      const angle = (i % 3) * 2.094 + r * 3.4 + rand(-0.34, 0.34) / (r + 0.3);
      const lift = rand(-1, 1) * rand() * 0.34 * (1.4 - r);
      put(s, i, Math.cos(angle) * r, lift, Math.sin(angle) * r, r < 0.3 ? PALE : Math.random() < 0.16 ? GOLD : BLUE);
    }
    return s;
  };

  const letters = () => {
    const c = document.createElement('canvas');
    c.width = 440; c.height = 300;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = '700 290px Bricolage, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('JD', 220, 160);
    const data = g.getImageData(0, 0, 440, 300).data;
    const inside = (x, y) => x >= 0 && y >= 0 && x < 440 && y < 300 && data[(y * 440 + x) * 4 + 3] > 128;
    const fill = [], edge = [];
    for (let y = 0; y < 300; y += 2) for (let x = 0; x < 440; x += 2) {
      if (!inside(x, y)) continue;
      (inside(x - 3, y) && inside(x + 3, y) && inside(x, y - 3) && inside(x, y + 3) ? fill : edge).push([x, y]);
    }
    const s = blank();
    for (let i = 0; i < N; i++) {
      const rim = Math.random() < 0.5 && edge.length;
      const from = rim ? edge : fill;
      const [x, y] = from[Math.floor(rand(from.length))];
      put(s, i, (x + rand(2) - 220) / 165, (y + rand(2) - 150) / 165, rand(-0.13, 0.13), rim ? (Math.random() < 0.3 ? GOLD : PALE) : BLUE);
    }
    return s;
  };

  const dims = ['Date', 'Project', 'Sales user', 'Buyer', 'Flat'];
  const dimAt = dims.map((_, d) => {
    const a = d / dims.length * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * 1.02, Math.sin(a * 2) * 0.16, Math.sin(a) * 1.02];
  });
  const star = () => {
    const s = blank();
    for (let i = 0; i < N; i++) {
      const r = Math.random();
      if (r < 0.32) {
        const [x, y, z] = onBox();
        put(s, i, x * 0.27, y * 0.27, z * 0.27, GOLD);
      } else {
        const d = i % 5;
        s.group[i] = d + 1;
        if (r < 0.8) {
          const u = rand(-1, 1), a = rand(Math.PI * 2), q = Math.sqrt(1 - u * u);
          put(s, i, dimAt[d][0] + q * Math.cos(a) * 0.2, dimAt[d][1] + u * 0.2, dimAt[d][2] + q * Math.sin(a) * 0.2, Math.random() < 0.25 ? PALE : BLUE);
        } else {
          s.extra[i] = 0.01 + rand(0.99); // Travels along the link.
          put(s, i, rand(-0.012, 0.012), rand(-0.012, 0.012), rand(-0.012, 0.012), PALE);
        }
      }
    }
    return s;
  };

  const heights = [0.55, 0.8, 1.02, 1.4, 1.15, 0.28, 0.42, 0.36, 0.6, 0.5];
  const bars = () => {
    const s = blank();
    const total = heights.reduce((a, h) => a + h + 0.2, 0);
    for (let i = 0; i < N; i++) {
      let pick = rand(total), b = 0;
      while ((pick -= heights[b] + 0.2) > 0 && b < heights.length - 1) b++;
      const [x, y, z] = onBox();
      s.group[i] = b;
      s.extra[i] = (y + 1) / 2 * heights[b]; // Height above the floor.
      put(s, i, (b % 5 - 2) * 0.46 + x * 0.15, 0, (Math.floor(b / 5) - 0.5) * 0.62 + z * 0.15, b === 3 ? GOLD : y > 0.98 ? PALE : BLUE);
    }
    return s;
  };

  const shapes = { jd: letters(), raw: swirl(), modelled: star(), charted: bars() };
  const order = ['jd', 'raw', 'modelled', 'charted'];
  const hold = { jd: 4200, raw: 4200, modelled: 6000, charted: 6000 };

  // Where particle i of a shape is now, including the parts that move by themselves.
  const at = (name, i, time, out) => {
    const s = shapes[name];
    let x = s.p[i * 3], y = s.p[i * 3 + 1], z = s.p[i * 3 + 2];
    if (name === 'modelled' && s.extra[i]) {
      const t = 0.27 + (s.extra[i] + time * 0.00025) % 1 * 0.55, d = dimAt[s.group[i] - 1];
      x += d[0] * t; y += d[1] * t; z += d[2] * t;
    } else if (name === 'charted') {
      y = 0.62 - s.extra[i] * (1 + 0.16 * Math.sin(time * 0.0016 + s.group[i] * 1.3));
    }
    out[0] = x; out[1] = y; out[2] = z;
  };

  // State: where each particle left from, and its push away from the pointer.
  const from = new Float32Array(N * 3), fromC = new Uint8Array(N);
  const now3 = new Float32Array(N * 3);
  const push = new Float32Array(N * 2), speed = new Float32Array(N * 2);
  const late = Float32Array.from({ length: N }, () => rand(0.45));
  const curl = Float32Array.from({ length: N * 3 }, () => rand(-1, 1));
  const size = Float32Array.from({ length: N }, () => rand(0.7, 1.5));

  let shape = 'jd', began = performance.now(), morph = 2100;
  let yaw = -1.2, tilt = 0.3, spin = 0, playing = !still, clock = 0, drawn = N;
  let W = 0, H = 0, top = 0, cx = 0, cy = 0, S = 1, ratio = 1;
  const pointer = { x: -1e4, y: -1e4, drag: false, lastX: 0 };

  // Everything flies in from far around the screen.
  for (let i = 0; i < N; i++) {
    const a = rand(Math.PI * 2), r = rand(2.5, 5);
    from[i * 3] = Math.cos(a) * r; from[i * 3 + 1] = Math.sin(a) * r * 0.7; from[i * 3 + 2] = rand(-2, 1.4);
  }

  const sprites = ['111,168,245', '214,230,255', '242,180,65'].map(rgb => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d'), glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, `rgba(${rgb},1)`);
    glow.addColorStop(0.32, `rgba(${rgb},.9)`);
    glow.addColorStop(0.45, `rgba(${rgb},.22)`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, 32, 32);
    return c;
  });

  const measure = () => {
    const h = hero.getBoundingClientRect(), b = stageBox.getBoundingClientRect();
    ratio = Math.min(devicePixelRatio || 1, 2);
    W = h.width; H = h.height; top = h.top + scrollY;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    cx = b.left - h.left + b.width / 2; cy = b.top - h.top + b.height / 2;
    S = Math.min(b.width * 0.37, b.height * 0.47);
  };

  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10);
  const v = [0, 0, 0];

  const draw = time => {
    const age = still ? 1e6 : (time - began) / morph;
    // Bursts apart as the shape scrolls up under the header.
    const gone = Math.min(Math.max((90 - (top - scrollY + cy - S * 0.7)) / (S * 1.3), 0), 1);
    const sy = Math.sin(yaw), cyaw = Math.cos(yaw), st = Math.sin(tilt), ct = Math.cos(tilt);
    const s = shapes[shape], reach = Math.min(150, S * 0.55);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < drawn; i++) {
      const i3 = i * 3, i2 = i * 2;
      const t = ease(age * 1.45 - late[i]);
      at(shape, i, clock, v);
      const bend = Math.sin(t * Math.PI) * 0.75;
      const x = now3[i3] = from[i3] + (v[0] - from[i3]) * t + curl[i3] * bend;
      const y = now3[i3 + 1] = from[i3 + 1] + (v[1] - from[i3 + 1]) * t + curl[i3 + 1] * bend;
      const z = now3[i3 + 2] = from[i3 + 2] + (v[2] - from[i3 + 2]) * t + curl[i3 + 2] * bend;
      const rx = x * cyaw + z * sy, rz = z * cyaw - x * sy;
      const ry = y * ct - rz * st, depth = rz * ct + y * st;
      const k = 3.4 / Math.max(3.4 - depth, 0.6);
      const wide = 1 + gone * (1.6 + size[i] * 1.4);
      const px = cx + rx * k * S * wide, py = cy + ry * k * S * wide;

      if (!still) {
        const dx = px + push[i2] - pointer.x, dy = py + push[i2 + 1] - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / reach) * 5.2 / d;
          speed[i2] += dx * f - dy * f * 0.45; speed[i2 + 1] += dy * f + dx * f * 0.45;
        }
        speed[i2] = (speed[i2] - push[i2] * 0.045) * 0.86;
        speed[i2 + 1] = (speed[i2 + 1] - push[i2 + 1] * 0.045) * 0.86;
        push[i2] += speed[i2]; push[i2 + 1] += speed[i2 + 1];
      }
      const X = px + push[i2], Y = py + push[i2 + 1];
      if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue;
      const w = Math.max(2.6, S * 0.0155) * size[i] * k * k;
      ctx.globalAlpha = Math.min(1, Math.max(0.16, 0.6 + depth * 0.4)) * (1 - gone);
      ctx.drawImage(sprites[t > 0.5 ? s.c[i] : fromC[i]], X - w, Y - w, w * 2, w * 2);
    }
    ctx.globalCompositeOperation = 'source-over';

    // Name the tables once the star schema has formed.
    const shown = shape === 'modelled' ? Math.min(Math.max(age * 2.2 - 1.9, 0), 1) * (1 - gone * 2) : 0;
    if (shown > 0) {
      ctx.textAlign = 'center';
      ctx.font = `600 ${Math.max(14, Math.min(19, S * 0.065))}px Plex, system-ui, sans-serif`;
      const name = (label, [x, y, z], drop) => {
        const rx = x * cyaw + z * sy, rz = z * cyaw - x * sy;
        const ry = y * ct - rz * st, depth = rz * ct + y * st, k = 3.4 / (3.4 - depth);
        const X = cx + rx * k * S, Y = cy + (ry * k + drop * k) * S;
        ctx.globalAlpha = shown;
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#14213d';
        ctx.fillStyle = '#fff';
        ctx.strokeText(label, X, Y);
        ctx.fillText(label, X, Y);
      };
      dims.forEach((label, d) => name(label, dimAt[d], 0.36));
      name('Facts', [0, 0, 0], 0.5);
    }
    ctx.globalAlpha = 1;
  };

  const mark = () => buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.shape === shape));
  const go = next => {
    const c = shapes[shape].c;
    from.set(now3);
    fromC.set(c);
    shape = next;
    began = performance.now();
    morph = 1900;
    mark();
    if (still) {
      yaw = next === 'jd' ? 0 : 0.6;
      tilt = { jd: 0, raw: 0.85, modelled: 0.62, charted: 0.3 }[next];
      draw(began);
    }
  };

  let timer = 0;
  const queue = wait => {
    clearTimeout(timer);
    if (playing) timer = setTimeout(() => {
      if (visible && !document.hidden) go(order[(order.indexOf(shape) + 1) % order.length]);
      queue(hold[shape]);
    }, wait);
  };

  let visible = true, frame = 0, last = 0, slow = 0;
  const loop = time => {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(time - last, 50);
    // On a slow device, draw fewer particles rather than stutter.
    if (last && time - last < 400) slow = slow * 0.95 + (time - last) * 0.05;
    if (slow > 30 && drawn > 900) { drawn = Math.round(drawn * 0.8); slow = 16; }
    last = time;
    if (playing) clock += dt;
    if (!pointer.drag) {
      if (shape === 'jd') {
        const rest = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 + Math.sin(clock * 0.0009) * 0.42;
        yaw += (rest - yaw) * 0.045;
      } else yaw += (playing ? dt * 0.00032 : 0) + spin;
      spin *= 0.95;
      tilt += ((shape === 'jd' ? 0.06 : shape === 'raw' ? 0.85 : shape === 'modelled' ? 0.62 : 0.3) - tilt) * 0.03;
    }
    draw(time);
    frame = requestAnimationFrame(loop);
  };
  const wake = () => { if (!still && !frame) { last = 0; frame = requestAnimationFrame(loop); } };

  buttons.forEach(b => b.addEventListener('click', () => { go(b.dataset.shape); queue(9000); }));
  pause.addEventListener('click', () => {
    playing = !playing;
    pause.textContent = playing ? 'Pause' : 'Play';
    queue(1200);
  });

  if (!still) {
    const place = e => {
      const r = hero.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    };
    hero.addEventListener('pointermove', e => {
      place(e);
      if (!pointer.drag) return;
      spin = (e.clientX - pointer.lastX) * 0.006;
      yaw += spin;
      tilt = Math.min(1.3, Math.max(-0.5, tilt + e.movementY * 0.004));
      pointer.lastX = e.clientX;
    });
    stageBox.addEventListener('pointerdown', e => {
      place(e);
      pointer.drag = true;
      pointer.lastX = e.clientX;
      stageBox.setPointerCapture(e.pointerId);
      // A press sends a shock wave through the shape.
      for (let i = 0; i < N; i++) {
        const a = rand(Math.PI * 2), f = rand(4, 15);
        speed[i * 2] += Math.cos(a) * f; speed[i * 2 + 1] += Math.sin(a) * f;
      }
    });
    const release = e => {
      pointer.drag = false;
      if (e.pointerType !== 'mouse') pointer.x = pointer.y = -1e4;
    };
    ['pointerup', 'pointercancel'].forEach(type => stageBox.addEventListener(type, release));
    hero.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(hero);
    document.addEventListener('visibilitychange', wake);
  } else {
    shape = 'charted';
    yaw = 0.6;
    tilt = 0.3;
    pause.hidden = true;
  }

  new ResizeObserver(() => { measure(); draw(performance.now()); }).observe(hero);
  measure();
  mark();
  wake();
  if (still) draw(performance.now());
  queue(6200);
  // Redraw the letters in the site's own font once it has loaded.
  document.fonts.load('700 290px Bricolage', 'JD').then(() => { shapes.jd = letters(); }).catch(() => {});
}
