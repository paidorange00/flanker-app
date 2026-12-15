/* Flanker site. No dependencies. Everything below is driven by window.FLANKER
   (data.js), which build-data.py generates from the app's own catalogue. */
(() => {
  const D = window.FLANKER;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeIn = t => t * t * t;
  const src = slug => `assets/bottles/${slug}.webp`;
  const bySlug = Object.fromEntries(D.bottles.map(b => [b.slug, b]));
  const money = n => '$' + n;
  const NOSE = 'assets/intro/nose.webp';

  /* ---------------------------------------------------------------- preload */
  const preload = () => new Promise(done => {
    const list = [NOSE, ...D.bottles.map(b => src(b.slug))];
    let n = 0, fired = false;
    const fin = () => { if (!fired) { fired = true; done(); } };
    const tick = () => { $('#bar').style.width = (++n / list.length * 100) + '%'; if (n >= list.length) fin(); };
    list.forEach(u => { const i = new Image(); i.onload = i.onerror = tick; i.src = u; });
    setTimeout(fin, 7000);              // a slow connection must not hold the page hostage
  });

  /* ------------------------------------------------------------------ intro
     A photograph of the instrument, held perfectly still like a print, and the air
     moving toward it. Nothing else moves: no zoom, no drift. Then one breath in.
     The air is drawn into the nostril all at once, and on that the film cuts to
     black. The stage is found already set, and its lights come up. */
  function intro() {
    return new Promise(finish => {
      const el = $('#intro'), bg = $('#intro .bg'), plate = $('#plate'), img = $('#noseImg'), cap = $('.intro-cap');
      const cv = $('#vapor'), ctx = cv.getContext('2d');
      // The photograph is 2:3. FX, FY is the point the framing is built around; NX, NY is the
      // middle of the nostril's opening (measured on the photograph), which is where the air goes.
      const AR = 2 / 3, FX = 0.405, FY = 0.515, NX = 0.372, NY = 0.508;
      let W, H, dpr, target, raf, t0, over = false, wk = 1;
      // the warmth the air throws on the skin: it lives in the plate, so it travels with the face
      const glow = document.createElement('div'); glow.style.cssText = 'position:absolute;pointer-events:none;mix-blend-mode:overlay;opacity:0;background:radial-gradient(closest-side,rgba(255,188,112,.62),rgba(255,170,92,.2) 46%,rgba(255,170,92,0) 74%)'; plate.appendChild(glow);
      const held = new URLSearchParams(location.search).get('t');
      const hold = held === null ? null : +held;
      const hi = new Image(); hi.onload = () => { img.src = NOSE; }; hi.src = NOSE;   // already cached by preload

      const place = () => {
        const vw = innerWidth, vh = innerHeight;
        dpr = Math.min(devicePixelRatio || 1, 2);
        W = cv.width = vw * dpr; H = cv.height = vh * dpr;
        // Cover the screen, then slide the picture so the nostril lands where the
        // composition wants it: left of centre on a wide screen, centred on a tall one.
        const dw = Math.max(vw, vh * AR) * 1.04, dh = dw / AR;
        const wantX = vw > vh ? vw * 0.4 : vw * 0.42, wantY = vh * 0.5;
        const ox = clamp(wantX - FX * dw, vw - dw, 0), oy = clamp(wantY - FY * dh, vh - dh, 0);
        img.style.width = dw + 'px'; img.style.height = dh + 'px'; img.style.left = ox + 'px'; img.style.top = oy + 'px';
        const tx = ox + NX * dw, ty = oy + NY * dh;
        plate.style.transformOrigin = `${tx}px ${ty}px`;
        target = { x: tx * dpr, y: ty * dpr };
        const gr = dw * 0.21; glow.style.left = (tx - gr * 1.05) + 'px'; glow.style.top = (ty - gr * 0.72) + 'px'; glow.style.width = gr * 2 + 'px'; glow.style.height = gr * 1.5 + 'px';
        wk = clamp(Math.min(vw, vh) / 820, 0.42, 1);                         // on a phone the veils are narrower, or they pile up into glare
      };
      place(); addEventListener('resize', place);

      // The air comes from where the visitor is. It starts beyond the edges of the screen, to the
      // left and from below, as broad soft veils close to the eye, and narrows to threads as it
      // falls away toward the nostril, so the screen reads as depth and the visitor is standing
      // in the current. One colour family, the amber and gold of the bottles that arrive next.
      // Each ends a little apart from the others, or they would pile into one bright dot.
      const hues = ['236,186,104', '214,138,62', '244,226,190', '216,132,86', '226,160,80', '236,186,104', '244,226,190', '150,104,112'];
      const ribbons = Array.from({ length: 32 }, (_, i) => {
        const veil = i % 3 !== 2;                                            // two veils to every thread
        return {
          a: 1.8 + Math.random() * 1.9,                                      // from below and to the left, round to above: clear of the mouth
          r: 0.42 + Math.random() * 0.3,                                     // it starts just beyond the edge of the screen
          w: veil ? 54 + Math.random() * 96 : 5 + Math.random() * 10,         // half its width where it is nearest the eye
          ph: Math.random() * 6.28, sp: 0.35 + Math.random() * 0.6,
          bend: (Math.random() - 0.5) * (veil ? 1.5 : 2.2), curl: veil ? 22 + Math.random() * 44 : 40 + Math.random() * 110, k2: veil ? 0.12 : 0.5,   // a wide veil turns slowly; a thread can curl
          jx: (Math.random() - 0.5) * 46, jy: (Math.random() - 0.5) * 18,   // spread across the opening, which is wider than it is tall
          c: hues[i % hues.length], off: Math.random(), al: veil ? 0.03 + Math.random() * 0.035 : 0.1 + Math.random() * 0.1, veil
        };
      });
      // Dust close to the lens: few, large and out of focus, crossing the whole frame (the face
      // too) on its way in. It is what says there is air between the visitor and the face.
      const dust = Array.from({ length: 13 }, (_, i) => ({ a: Math.random() * 6.283, r: 0.5 + Math.random() * 0.4, off: Math.random(), sp: 0.07 + Math.random() * 0.07, size: 0.55 + Math.random() * 0.9, c: hues[i % 5], jx: 0, jy: 0 }));
      // What the air carries: specks that start large and near and shrink as they are drawn in.
      const motes = Array.from({ length: 64 }, () => ({ r: ribbons[Math.floor(Math.random() * ribbons.length)], off: Math.random(), sp: 0.16 + Math.random() * 0.2, size: 0.5 + Math.random(), side: Math.random() - 0.5 }));

      // a point on a ribbon: u = 0 is far out by the eye, u = 1 is at the nostril
      const along = (r, u, t, diag) => {
        const ex = target.x + r.jx * dpr, ey = target.y + r.jy * dpr;
        const sx = ex + Math.cos(r.a) * r.r * diag, sy = ey + Math.sin(r.a) * r.r * diag;
        const e = u * u * (3 - 2 * u), nx = -Math.sin(r.a), ny = Math.cos(r.a);
        const wob = (Math.sin(u * 5.5 + r.ph + t * r.sp) + r.k2 * Math.sin(u * 13 + r.ph * 2 - t * r.sp * 1.7)) * Math.pow(1 - u, 0.8) * r.curl * dpr;
        const side = wob + r.bend * (1 - e) * e * diag * 0.4;
        return [sx + (ex - sx) * e + nx * side, sy + (ey - sy) * e + ny * side];
      };
      const STEPS = 36, cxs = new Float32Array(STEPS + 1), cys = new Float32Array(STEPS + 1), nxs = new Float32Array(STEPS + 1), nys = new Float32Array(STEPS + 1), hws = new Float32Array(STEPS + 1);

      // `inhale` runs 0 to 1 over the breath in: everything still on its way is pulled to the nostril
      const draw = (t, inhale) => {
        ctx.clearRect(0, 0, W, H);
        const diag = Math.hypot(W, H);
        const flow = clamp((t - 0.8) / 1.9, 0, 1);
        if (flow <= 0) return;
        ctx.globalCompositeOperation = 'lighter';
        const pull = inhale * inhale, fade = (0.5 + 0.5 * flow) * (1 + inhale * 0.45);
        for (const r of ribbons) {
          const head = r.head = clamp(flow * 1.3 - r.off * 0.3, 0, 0.97);
          if (head <= 0) continue;
          const tail = mix(clamp(head - 0.85, 0, 1), Math.max(0, head - 0.05), pull);   // on the breath its far end rushes in after its near one
          const arriving = 1 - smooth(head, 0.6, 0.95), shown = fade * smooth(head, 0.02, 0.4);   // until it reaches the nostril its leading end is a point too, and it comes up out of nothing
          for (let k = 0; k <= STEPS; k++) {
            const u = tail + (head - tail) * (k / STEPS), pt = along(r, u, t, diag);
            cxs[k] = pt[0]; cys[k] = pt[1];
            // wide near the eye, a thread at the nostril, and drawn to a point at the end it trails from
            hws[k] = (Math.pow(1 - u, 1.25) * r.w * wk + 0.55) * dpr * smooth(k / STEPS, 0, 0.16) * mix(1, smooth(1 - k / STEPS, 0, 0.24), arriving);
          }
          for (let k = 0; k <= STEPS; k++) {                                  // the way across it, at each point
            const i0 = Math.max(0, k - 1), i1 = Math.min(STEPS, k + 1);
            const dx = cxs[i1] - cxs[i0], dy = cys[i1] - cys[i0], len = Math.hypot(dx, dy) || 1;
            nxs[k] = -dy / len; nys[k] = dx / len;
          }
          // faint and wide where it is close, brighter as it gathers; nothing at the end it trails from
          const g = ctx.createLinearGradient(cxs[0], cys[0], cxs[STEPS], cys[STEPS]);
          g.addColorStop(0, `rgba(${r.c},0)`); g.addColorStop(0.22, `rgba(${r.c},${r.al * shown * 0.8})`); g.addColorStop(1, `rgba(${r.c},${r.al * shown})`);
          ctx.fillStyle = g;
          // bands, each inside the last, so its edge is soft without a blur
          for (const band of (r.veil ? [1, 0.8, 0.6, 0.4, 0.2] : [1, 0.45])) {
            ctx.beginPath();
            for (let k = 0; k <= STEPS; k++) { const x = cxs[k] + nxs[k] * hws[k] * band, y = cys[k] + nys[k] * hws[k] * band; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
            for (let k = STEPS; k >= 0; k--) ctx.lineTo(cxs[k] - nxs[k] * hws[k] * band, cys[k] - nys[k] * hws[k] * band);
            ctx.closePath(); ctx.fill();
          }
        }
        for (const m of dust) {
          const u = Math.min(0.999, (t * m.sp + m.off) % 1 + pull * 0.9), e = u * u * (3 - 2 * u), near = Math.pow(1 - u, 1.6);
          const x = target.x + Math.cos(m.a) * m.r * diag * (1 - e), y = target.y + Math.sin(m.a) * m.r * diag * (1 - e);
          const rad = (near * 170 * m.size * wk + 3) * dpr, al = Math.sin(Math.PI * u) * 0.085 * fade;
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
          g.addColorStop(0, `rgba(${m.c},${al})`); g.addColorStop(0.5, `rgba(${m.c},${al * 0.45})`); g.addColorStop(1, `rgba(${m.c},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill();
        }
        for (const m of motes) {
          const u = Math.min(0.999, (t * m.sp + m.off) % 1 + pull * 0.9);
          if (u > (m.r.head || 0)) continue;
          const near = Math.pow(1 - u, 1.5), pt = along(m.r, u, t, diag), al = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.62 * fade;
          const x = pt[0] + m.side * near * m.r.w * wk * dpr * 1.4, y = pt[1] + m.side * near * 26 * dpr, rad = (near * 9 * m.size + 0.9) * dpr;
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
          g.addColorStop(0, `rgba(${m.r.c},${al})`); g.addColorStop(1, `rgba(${m.r.c},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      };

      // The cut. Nothing fades: the film is there, then it is not, and the stage is told to show itself.
      const end = () => {
        if (over) return; over = true;
        cancelAnimationFrame(raf);
        el.remove();
        dispatchEvent(new CustomEvent('flanker:enter'));
        finish();
      };

      const frame = now => {
        if (!t0) t0 = now;
        let t = (now - t0) / 1000;
        if (hold !== null) t = hold;                                       // ?t=2.4 holds one frame, for checking the film
        // 0 → 1.3   the photograph comes up out of the dark, and then does not move again
        const up = ease(clamp(t / 1.3, 0, 1));
        img.style.opacity = up;
        cap.style.opacity = clamp((t - 1.3) / 0.6, 0, 1) * (1 - clamp((t - 2.6) / 0.35, 0, 1));
        // 0.8 → 3.0  the air finds its way in.  3.0 → 3.45  one breath: it is all drawn in at once
        const inhale = clamp((t - 3.0) / 0.45, 0, 1);
        const flowing = clamp((t - 0.8) / 1.9, 0, 1);
        glow.style.opacity = (up * flowing * (0.72 + 0.14 * Math.sin(t * 2.3)) * (1 + inhale * 0.35)).toFixed(3);
        draw(t, inhale);
        if (t >= 3.45) return end();                                       // and on the breath, black
        raf = requestAnimationFrame(frame);
      };

      $('#skip').addEventListener('click', end);
      if (reduce) return end();
      raf = requestAnimationFrame(frame);
    });
  }

  /* ---------------------------------------------------------------- journey
     Bottles, photographs and ingredient icons, arranged three ways as the page
     scrolls: a sphere you can turn, a passage the camera travels down, and the
     shelves the bottles settle on. Billboards throughout: a bottle that turns
     edge-on stops being a bottle. */
  function journey() {
    const sec = $('#journey'), stage = $('#stage'), host = $('#orb'), linesHost = $('#lines');
    const small = innerWidth < 720;
    const bottles = small ? D.bottles.slice(0, D.sphere) : D.bottles;      // a phone gets the first set, not all of them
    const NB = bottles.length;
    // The sphere is bottles and nothing else. Photographs and ingredient icons belong to the passage.
    const photos = D.gallery.slice(0, small ? 20 : 60);
    const icons = D.icons.slice(0, small ? 14 : 37);
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // the same arrangement for everyone
    let moved = false;

    const items = [];
    bottles.forEach((b, i) => {
      const el = document.createElement('button');
      el.className = 'b'; el.type = 'button'; el.title = `${b.brand} ${b.name}`;
      el.setAttribute('aria-label', `${b.brand} ${b.name}`);
      el.innerHTML = `<img src="${src(b.slug)}" alt="" draggable="false"><span class="tg">${b.name}<b>${b.brand}</b></span>`;
      el.addEventListener('click', () => { if (!moved) openLit(b); });
      items.push({ el, type: 'b', k: i });
    });
    photos.forEach((g, i) => {
      const el = document.createElement('div'); el.className = 'pc';
      el.innerHTML = `<img src="${g.src}" alt="" draggable="false">`;
      items.push({ el, type: 'p', k: i });
    });
    icons.forEach((c, i) => {
      const el = document.createElement('div'); el.className = 'ic'; el.title = c.name;
      el.innerHTML = `<img src="${c.src}" alt="" draggable="false">`;
      items.push({ el, type: 'i', k: i });
    });
    // Sphere points for the bottles only. The face the sphere arrives with is one colour: the
    // amber and gold of the expensive niche houses, then the bottles nearest them in tone.
    // Everything else is mixed around the sides and back, so it is the turning of the sphere
    // that brings the variety in.
    const golden = Math.PI * (3 - Math.sqrt(5));
    const RX0 = -0.12, RY0 = 0.62;                                         // how the sphere is turned as the bottles land
    const pts = Array.from({ length: NB }, (_, j) => {
      // The places stop short of the poles: a bottle standing on the axis would not move when
      // the sphere is turned, and reads as stuck.
      const yy = (1 - ((j + 0.5) / NB) * 2) * 0.9, rad = Math.sqrt(1 - yy * yy), th = golden * j;
      const x = Math.cos(th) * rad, y = yy * 0.86, z = Math.sin(th) * rad;
      const x1 = x * Math.cos(RY0) + z * Math.sin(RY0), z1 = -x * Math.sin(RY0) + z * Math.cos(RY0);
      const y2 = y * Math.cos(RX0) - z1 * Math.sin(RX0), z2 = y * Math.sin(RX0) + z1 * Math.cos(RX0);
      // how much of the opening picture this place holds: facing forward, and not behind the headline
      return { x, y, z, show: z2 - (Math.abs(x1) < 0.62 && Math.abs(y2) < 0.3 ? 0.7 : 0) };
    }).sort((q, r) => r.show - q.show);
    // how far a bottle's colour is from amber: by hue if it has one, the middle of the range if it is clear, white or black
    const away = t => !t ? 0.5 : t[1] >= 0.12 ? Math.min(Math.abs(t[0] - 30), 360 - Math.abs(t[0] - 30)) / 180 : 0.5 + (0.5 - t[2]) * 0.16;
    const order = bottles.map((b, i) => ({ i, d: (b.first ? -1 : 0) + away(b.tone) })).sort((q, r) => q.d - r.d);
    const nLead = bottles.filter(b => b.first).length;
    // Only the face it arrives with is in one colour. Past that the rest are mixed, so no side
    // of the sphere is all navy and black, which on this ground would read as an empty one.
    const warm = Math.max(nLead, Math.round(NB * 0.36));
    for (let i = NB - 1; i > warm; i--) { const j = warm + Math.floor(rnd() * (i - warm + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    order.forEach(({ i }, n) => {
      const it = items[i], pt = pts[n];
      it.x = pt.x; it.y = pt.y; it.z = pt.z;
      it.ph = rnd() * 6.283;                                             // its own phase, for the small motions
    });
    items.forEach(it => { if (it.type !== 'b') { it.x = it.y = it.z = 0; } host.appendChild(it.el); });

    const f = 1000, GAP = 120, LEN = NB * GAP, RUN = LEN + 1400;           // the camera ends beyond the last bottle
    // When each bottle takes its place on the shelf: in reading order, and never before it has
    // gone past the camera in the passage, so nothing is ever pulled back through the lens.
    items.forEach(it => {
      if (it.type === 'b') it.s = Math.max(0.625 + 0.16 * it.k / (NB - 1), 0.12 + 0.56 * (f - 110 + 500 + it.k * GAP) / RUN + 0.012);
    });
    let rx = RX0, ry = RY0, vx = 0, vy = 0.0016, down = false, px = 0, py = 0, visible = true;
    let vw, vh, RX, RY, RT, C, ROWS, cw, rh, bw, wallScale, wallY, entStart = 0, zones = [], lights = [];
    let nextFlight = Infinity, mx = 0, my = 0, mxS = 0, myS = 0;
    const flights = [];
    // The film cuts to black and the stage is found already set: after a beat of dark its lights
    // come up (styles.css, body.lit). No bottle flies in.
    addEventListener('flanker:enter', () => {
      entStart = performance.now();
      nextFlight = entStart + 5200;
      setTimeout(() => document.body.classList.add('lit'), reduce ? 0 : 340);
    });

    const size = () => {
      vw = innerWidth; vh = stage.clientHeight;
      RX = Math.min(vw * 0.45, 700); RY = Math.min(vh * (vw < vh ? 0.33 : 0.42), 400);
      RT = Math.min(vw * 0.33, 400);
      // Where the words are. A bottle that comes forward over any of them steps aside.
      const sr = stage.getBoundingClientRect(), hr = $('#headline .inner').getBoundingClientRect();
      zones = [{ x: 0, y: 0, hw: hr.width / 2 + 18, hh: hr.height / 2 }];
      ['.bio', '.cue'].forEach(sel => {
        const r = $('#stage ' + sel).getBoundingClientRect();
        if (r.width) zones.push({ x: r.left + r.width / 2 - sr.left - vw / 2, y: r.top + r.height / 2 - sr.top - vh / 2, hw: r.width / 2, hh: r.height / 2 });
      });
      bw = items[0].el.offsetWidth;
      // The wall: eighteen across on a wide screen, twelve on a narrower one, six on a phone.
      C = vw < 720 ? 6 : vw < 1100 ? 12 : 18; ROWS = Math.ceil(NB / C);
      cw = Math.min((vw - 48) / C, 118);
      rh = Math.min((vh * 0.62) / ROWS, cw * 1.72);
      wallScale = Math.min(cw * 0.78 / bw, rh * 0.84 / (bw * 1.4));
      wallY = vh * 0.115;                       // room above the case for the caption and its line
      // The ledges the bottles settle onto: stone, one per row, split into three on a wide
      // screen so the wall has rhythm, with a wash of light on the wall above each.
      linesHost.innerHTML = ''; lights = [];
      const foot = r2 => vh / 2 + (r2 - (ROWS - 1) / 2) * rh + wallY + bw * 0.7 * wallScale + 2;
      const put = (cls, x, y, w, h, k0, k1) => {
        const el = document.createElement('div'); el.className = cls;
        el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;opacity:0;` + (h != null ? `height:${h}px;` : '');
        linesHost.appendChild(el);
        // a ledge shows as its first bottle lands; its light comes up as the ledge fills. Going
        // back they leave the same way, so no lit patch is ever left standing with nothing on it.
        const s0 = items[k0].s, s1 = items[k1].s;
        lights.push(cls === 'cab-glow' ? { el, a: s0, b: s1 + 0.07, o: -1 } : { el, a: s0 - 0.008, b: s0 + 0.04, o: -1 });
      };
      const parts = C >= 18 ? 3 : 1, per = C / parts, gap = parts > 1 ? 26 : 0;
      for (let r2 = 0; r2 < ROWS; r2++) {
        for (let g = 0; g < parts; g++) {
          const x = vw / 2 + (g * per - C / 2) * cw + gap / 2, w = per * cw - gap;
          const k0 = r2 * C + g * per, k1 = Math.min(NB - 1, k0 + per - 1);
          if (k0 >= NB) continue;                           // nothing will stand here, so there is no ledge and no light
          put('cab-glow', x, foot(r2) - rh * 0.92, w, rh * 0.92, k0, k1);
          put('cab-plank', x, foot(r2) - 5, w, null, k0, k1);       // the feet stand a little way back on its top
        }
      }
    };
    size(); addEventListener('resize', size);

    stage.addEventListener('pointerdown', e => { down = true; moved = false; px = e.clientX; py = e.clientY; stage.classList.add('dragging'); });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - px, dy = e.clientY - py;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) * 1.3) return;   // let a vertical swipe scroll the page
      vy = dx * 0.0052; vx = -dy * 0.0032; ry += vy; rx = clamp(rx + vx, -0.9, 0.9);
      px = e.clientX; py = e.clientY;
    });
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } });
    addEventListener('pointerup', () => { down = false; stage.classList.remove('dragging'); setTimeout(() => moved = false, 0); });
    new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(sec);

    const headline = $('#headline'), cap1 = $('#cap1'), cap2 = $('#cap2'), capN = $('#capN');
    const bio = $('#stage .bio'), cue = $('#stage .cue'), rail = $('#stage .rail'), fill = $('#railFill');
    const spanP = LEN / photos.length, spanI = LEN / icons.length;
    let lastN = -1, ps = 0;
    const FOLLOW = reduce || /[?&]fast\b/.test(location.search) ? 1 : 0.075;   // ?fast follows the scroll exactly, for checking layouts

    const frame = now => {
      requestAnimationFrame(frame);
      // The scroll position is followed, not obeyed: a flick of the wheel becomes a glide. It is
      // followed while the stage is off screen too, so scrolling back up finds it where it belongs.
      ps += (clamp(-sec.getBoundingClientRect().top / (sec.offsetHeight - vh), 0, 1) - ps) * FOLLOW;
      if (!visible) return;
      const p = ps;
      if (!down) {
        ry += vy; rx = clamp(rx + vx, -0.9, 0.9);
        vy += ((reduce ? 0 : 0.0016) - vy) * 0.03; vx *= 0.94; rx += (RX0 - rx) * 0.004;
      }
      const a = smooth(p, 0.12, 0.26);              // sphere → passage
      const b = smooth(p, 0.6, 0.76);               // the passage lets go of its photographs and icons
      const travel = clamp((p - 0.12) / (0.68 - 0.12), 0, 1);
      const camZ = -500 + travel * RUN;
      // The sphere leans a little toward the pointer, so it answers before it is touched.
      mxS += (mx - mxS) * 0.04; myS += (my - myS) * 0.04;
      const ryv = ry + mxS * 0.2 * (1 - a), rxv = clamp(rx - myS * 0.13 * (1 - a), -0.95, 0.95);
      const sy = Math.sin(ryv), cy = Math.cos(ryv), sx = Math.sin(rxv), cx = Math.cos(rxv);
      const entT = entStart ? (now - entStart) / 1000 : -1;
      const ready = document.body.classList.contains('ready') ? 1 : 0;
      const inside = a * (1 - b);
      const breath = reduce ? 0 : Math.sin(now * 0.0007) * 0.018;
      // a ripple through the whole sphere, left to right, every seven seconds
      const sweep = reduce || entT < 7 ? 9 : ((now / 1000) % 7) / 1.5 * 2.6 - 1.3;
      // ---- flights: two bottles on opposite sides swap places, bowing out toward the viewer
      const sphereTime = a < 0.02 && !down && !reduce && entT > 6;
      if (sphereTime && now > nextFlight && !flights.length) {
        const bs = items.filter(it => it.type === 'b' && Math.abs(it.vy2 || 0) < 0.6);
        const L = bs.slice().sort((q, r) => q.vx1 - r.vx1);
        if (L.length > 12) {
          const A = L[Math.floor(Math.random() * 5)], B = L[L.length - 1 - Math.floor(Math.random() * 5)];
          const F = { x: -cx * sy, y: sx, z: cx * cy };             // "toward the viewer", in the sphere's own space
          const dur = 1700 + Math.random() * 500;
          [[A, B, 1], [B, A, -1]].forEach(([it, to, dir], n) => {
            it.fly = { fx: it.x, fy: it.y, fz: it.z, tx: to.x, ty: to.y, tz: to.z, F, dir, t0: now + n * 260, dur };
            flights.push(it);
          });
        }
        nextFlight = now + 3200 + Math.random() * 3000;
      }
      // where a flyer is at q (0..1) of its crossing, in the sphere's space: one passes above the headline, one below
      const flyAt = (fl, q) => {
        const e = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, bow = Math.sin(Math.PI * e);
        let x = mix(fl.fx, fl.tx, e) + fl.F.x * bow * 0.9, y = mix(fl.fy, fl.ty, e) + fl.F.y * bow * 0.9 - fl.dir * bow * 0.46, z = mix(fl.fz, fl.tz, e) + fl.F.z * bow * 0.9;
        const len = Math.hypot(x, y, z) || 1, R = (1 + bow * 0.16) / len;
        return { x: x * R, y: y * R, z: z * R, bow };
      };

      for (const it of items) {
        const isB = it.type === 'b', isP = it.type === 'p';
        // ---- sphere
        let ox = it.x, oy = it.y, oz = it.z, flying = 0, bank = 0;
        if (it.fly) {
          const fl = it.fly, q = (now - fl.t0) / fl.dur;
          if (q >= 1 || a > 0.3) { it.x = ox = fl.tx; it.y = oy = fl.ty; it.z = oz = fl.tz; it.fly = null; flights.splice(flights.indexOf(it), 1); }
          else if (q > 0) { const at = flyAt(fl, q); ox = at.x; oy = at.y; oz = at.z; flying = at.bow; bank = fl.dir * at.bow * 12; }
        }
        const swell = 1 + breath + (reduce ? 0 : Math.sin(now * 0.0011 + (it.ph || 0)) * 0.014);
        ox *= swell; oy *= swell; oz *= swell;
        const x1 = ox * cy + oz * sy, z1 = -ox * sy + oz * cy, y2 = oy * cx - z1 * sx, z2 = oy * sx + z1 * cx;
        it.vx1 = x1; it.vy2 = y2;
        const ripple = isB ? Math.exp(-((x1 - sweep) ** 2) / 0.02) : 0;
        const depth = clamp((z2 + 1) / 2, 0, 1);
        let SX = x1 * RX, SY = y2 * RY - ripple * 10, SZ = Math.min(z2 * RX, 520);
        let aS = isB && entStart ? 0.14 + depth * depth * 0.86 : 0;      // only bottles exist in the sphere, and not before the film has cut
        if (flying) aS = mix(aS, 1, flying);
        const boost = 1 + ripple * 0.1;
        if (isB && a < 1 && depth > 0.3) {                   // near the front, it gives way to the words
          const ss = f / (f - SZ), k = (0.56 + depth * 0.4) * boost * ss, qx = SX * ss, qy = SY * ss;
          let clear = 1;
          for (const z of zones) clear = Math.min(clear, clamp(Math.max(Math.abs(qx - z.x) - z.hw - bw * 0.36 * k, Math.abs(qy - z.y) - z.hh - bw * 0.6 * k) / 46 + 1, 0, 1));
          aS *= mix(1, 0.05 + 0.95 * clear, smooth(depth, 0.3, 0.55));
        }
        // ---- passage: bottles on a helix, icons threaded through its middle, photographs along the walls
        let TX, TY, TZ, tScale;
        if (isB) { const g = it.k * 0.86 + 0.5; TX = Math.cos(g) * RT; TY = Math.sin(g) * RT * 0.56; TZ = -it.k * GAP + camZ; tScale = 1.75; }
        else if (isP) {                                  // two walls a side: a near one and one further out and higher or lower
          const side = it.k % 2 ? 1 : -1, far = it.k % 4 > 1;
          TX = side * RT * (far ? 2.7 : 1.75); TY = ((it.k % 3) - 1) * RT * (far ? 0.5 : 0.2); TZ = -(it.k + 0.5) * spanP + camZ; tScale = far ? 2.3 : 2.9;
        }
        else { const g = it.k * 1.31 + 2; TX = Math.cos(g) * RT * 0.46; TY = Math.sin(g) * RT * 0.3; TZ = -(it.k + 0.5) * spanI + camZ; tScale = 1.7; }
        const aT = clamp((f - (isP ? 160 : 110) - TZ) / 240, 0, 1) * clamp((TZ + 2700) / 1200, 0, 1);

        let X, Y, Z, sc, al;
        const bk = isB ? smooth(p, it.s, it.s + 0.07) : 0;
        if (bk > 0) {
          // ---- shelf: it has gone past the camera, and now comes forward out of the dark onto its ledge
          const e = ease(bk);
          X = (it.k % C - (C - 1) / 2) * cw; Y = (Math.floor(it.k / C) - (ROWS - 1) / 2) * rh + wallY - (1 - e) * 26; Z = -(1 - e) * 320;
          sc = wallScale; al = bk;
        } else {
          // a bottle travels from the sphere into the passage; a photograph or icon was only ever in the passage
          X = isB ? mix(SX, TX, a) : mix(TX, TX * 1.7, b); Y = isB ? mix(SY, TY, a) : mix(TY, TY * 1.7, b); Z = isB ? mix(SZ, TZ, a) : mix(TZ, 0, b);
          sc = mix((0.56 + depth * 0.4) * boost, tScale, a); al = isB ? mix(aS, aT, a) : aT * inside;
        }
        const s = f / (f - Math.min(Z, f - 120));
        sc *= s;
        it.el.style.transform = `translate3d(${X * s}px,${Y * s}px,0) scale(${sc})` + (bank ? ` rotate(${(bank * (1 - a)).toFixed(1)}deg)` : '');
        it.el.style.opacity = al;
        it.el.style.zIndex = Math.round(1000 + clamp(Z, -900, 900));
        if (isB) {
          it.el.style.pointerEvents = al > 0.55 && (a < 0.05 || bk > 0.95) ? 'auto' : 'none';
          // its name: as it comes close in the passage, and on the shelf where there is room for one
          it.el.style.setProperty('--tag', (aT * inside * clamp((TZ + 520) / 320, 0, 1) * (bk > 0 ? 0 : 1) + (cw >= 84 ? bk * 0.85 : 0)).toFixed(2));
          it.el.style.setProperty('--ts', (1 / sc).toFixed(3));          // the label keeps its size while the bottle grows
          it.el.style.setProperty('--tw', (bk > 0.5 ? cw - 10 : 200) + 'px');
        }
      }

      const lead = 1 - smooth(p, 0.05, 0.12);
      headline.style.opacity = lead;
      headline.style.transform = `scale(${1 + (1 - lead) * 0.1})`;
      bio.style.opacity = cue.style.opacity = lead * ready;
      rail.style.opacity = ready;
      fill.style.transform = `scaleY(${p})`;
      cap1.style.opacity = smooth(p, 0.18, 0.26) * (1 - smooth(p, 0.56, 0.63));
      const n = Math.round(1 + travel * 926);
      if (n !== lastN) { capN.textContent = n; lastN = n; }
      cap2.style.opacity = smooth(p, 0.72, 0.82);
      for (const L of lights) { const o = +smooth(p, L.a, L.b).toFixed(3); if (o !== L.o) { L.o = o; L.el.style.opacity = o; } }
    };
    requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------- lightbox */
  const lit = $('#lit');
  let lastFocus = null;
  function openLit(b, img) {
    lastFocus = document.activeElement;
    const shown = img || src(b.slug);
    // Never drawn larger than the photograph has pixels for: a bottle that stood 700 pixels tall
    // is shown a little smaller on a dense screen rather than stretched and soft.
    const real = b.rh ? (b.hi ? 1680 * Math.min(1, b.rh / 1600) : 840 * Math.min(1, b.rh / 800)) / (window.devicePixelRatio || 1) : 460;
    $('#litImg').style.maxHeight = `min(56vh, 460px, ${Math.max(220, Math.round(real))}px)`;
    $('#litImg').src = shown; $('#litImg').alt = `${b.brand} ${b.name} bottle`;
    // The plate draws the bottle large, so where the photograph has the pixels a larger rendition
    // takes over once it has loaded. The small one stays if this bottle has no larger one.
    if (!img && b.hi) { const big = new Image(); big.onload = () => { if ($('#litImg').src.endsWith(shown)) $('#litImg').src = big.src; }; big.src = `assets/bottles-l/${b.slug}.webp`; }
    $('#litBrand').textContent = b.brand;
    $('#litName').textContent = b.name;
    $('#litFacts').textContent = [b.conc, b.year, b.price ? `${money(b.price)} / ${b.size}ml` : null, b.perfumer].filter(Boolean).join('  ·  ');
    $('#litBlurb').textContent = b.blurb;
    $('#litPyramid').innerHTML = [['Top', b.top], ['Heart', b.heart], ['Base', b.base]]
      .filter(([, n]) => n && n.length)
      .map(([k, n]) => `<div><span>${k}</span><span>${n.join(', ')}</span></div>`).join('');
    $('#litDupes').textContent = b.dupes ? `${b.dupes} documented ${b.dupes === 1 ? 'dupe' : 'dupes'} in Flanker` : '';
    lit.hidden = false; document.body.style.overflow = 'hidden';
    dispatchEvent(new CustomEvent('flanker:lit', { detail: { b, img: shown } }));     // the wantlist (systems.js) sets its button for this bottle
    $('#lit .close').focus();
  }
  function closeLit() {
    if (lit.hidden) return;
    lit.hidden = true; document.body.style.overflow = '';
    lastFocus && lastFocus.focus && lastFocus.focus();
  }
  window.FLANKER_openLit = openLit;                      // the family shelves (systems.js) open the same plate
  lit.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeLit(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeLit(); });

  /* ------------------------------------------------------------------- tour */
  function tour() {
    const phone = $('#phone'), chapters = $$('.chapter');
    const imgs = {};
    chapters.forEach((c, i) => {
      const k = c.dataset.screen, im = new Image();
      im.src = `assets/screens/${k}.webp?v=6`; im.alt = ''; im.decoding = 'async';
      if (!i) im.className = 'on';
      phone.appendChild(im); imgs[k] = im;
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const k = e.target.dataset.screen;
      Object.entries(imgs).forEach(([n, im]) => im.classList.toggle('on', n === k));
      $('#deviceNo').textContent = String(chapters.indexOf(e.target) + 1).padStart(2, '0');
    }), { rootMargin: '-45% 0px -45% 0px' });
    chapters.forEach(c => io.observe(c));
  }

  /* ---------------------------------------------------------------- pyramid
     Three photographs, one for each tier of a fragrance's notes, with the bottle
     standing in front of them. Each caption says which material is pictured,
     because a tier lists several and the picture can only be one. */
  function pyramid() {
    const tabs = $('#pyTabs'), panels = $('#pyPanels'), img = $('#pyBottle');
    let cur = null;
    const sentence = list => { const t = list.slice(0, 5).join(', '); return t.charAt(0).toUpperCase() + t.slice(1); };
    const show = slug => {
      if (slug === cur) return; cur = slug;
      const P = D.pyramids.find(x => x.slug === slug), b = bySlug[slug];
      $$('button', tabs).forEach(t => t.setAttribute('aria-selected', t.dataset.slug === slug));
      img.classList.add('swap');
      panels.innerHTML = P.tiers.map((t, i) =>
        `<figure class="py-p"><img src="${t.src}" alt="${t.shows}" style="--d:${(i * 0.14).toFixed(2)}s" draggable="false">
           <figcaption><span class="t">${t.tier}</span><span class="n">${sentence(t.notes)}</span>
           <span class="s">Pictured: ${t.shows.toLowerCase()} · Photo ${t.by}</span></figcaption></figure>`).join('');
      $$('img', panels).forEach(im => {
        const on = () => requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add('on')));
        im.complete ? on() : im.addEventListener('load', on);
      });
      setTimeout(() => { img.src = src(slug); img.alt = `${b.brand} ${b.name} bottle`; img.classList.remove('swap'); }, 320);
      $('#pyName').textContent = `${b.brand} ${b.name}`;
      $('#pyMeta').textContent = [b.conc, b.year, b.perfumer].filter(Boolean).join('  ·  ');
      $('#pyBlurb').textContent = b.blurb;
    };
    D.pyramids.forEach(P => {
      const b = bySlug[P.slug], t = document.createElement('button');
      t.type = 'button'; t.role = 'tab'; t.dataset.slug = P.slug; t.textContent = b.name;
      t.addEventListener('click', () => show(P.slug)); tabs.appendChild(t);
    });
    show(D.pyramids[0].slug);
  }

  /* ----------------------------------------------------------------- ledger */
  function ledger() {
    const tabs = $('#ledgerTabs'), host = $('#ledger');
    if (!tabs) return;                    // the line-up (systems.js) has taken the ledger's place
    const show = slug => {
      const d = D.dupes[slug];
      $$('button', tabs).forEach(t => t.setAttribute('aria-selected', t.dataset.slug === slug));
      const row = (name, brand, price, tag, cls = '') =>
        `<div class="row ${cls}"><div class="who"><b>${name}</b><span>${brand}</span></div><div class="bar"><i data-w="${Math.max(1.2, price / d.orig * 100)}"></i></div><div class="amt">${money(price)}</div><div class="tag">${tag}</div></div>`;
      host.innerHTML = row(d.name, d.brand, d.orig, `<b>The original</b><br>${d.count} documented`, 'orig') +
        d.rows.map(r => row(r.name, r.brand, r.price, `<b>${r.sim}% match</b><br>${r.conf} · ${r.n} sources`)).join('');
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar i', host).forEach(i => i.style.width = i.dataset.w + '%')));
    };
    Object.keys(D.dupes).forEach(s => {
      const t = document.createElement('button');
      t.type = 'button'; t.role = 'tab'; t.dataset.slug = s; t.textContent = D.dupes[s].name;
      t.addEventListener('click', () => show(s)); tabs.appendChild(t);
    });
    let shown = false;
    new IntersectionObserver(([e], io) => { if (e.isIntersecting && !shown) { shown = true; show(Object.keys(D.dupes)[0]); io.disconnect(); } }, { rootMargin: '0px 0px -20% 0px' }).observe(host);
  }

  /* ------------------------------------------------------------------ close */
  function shelf() {
    const host = $('#shelf');
    const row = ['parfums-de-marly-haltane', 'byredo-gypsy-water', 'tom-ford-tobacco-vanille', 'mfk-baccarat-rouge-540', 'dior-sauvage-edt', 'nishane-hacivat', 'mfk-grand-soir', 'parfums-de-marly-layton', 'tom-ford-bitter-peach', 'parfums-de-marly-althair', 'chanel-no-5-edp'];
    row.forEach((s, i) => {
      const im = new Image(); im.src = src(s); im.alt = ''; im.loading = 'lazy';
      im.style.transitionDelay = (i * 55) + 'ms';      // one height for all: the files share a box and a baseline
      host.appendChild(im);
    });
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { host.classList.add('in'); io.disconnect(); } }, { threshold: 0.3 }).observe(host);
  }

  /* ---------------------------------------------------------------- reveals */
  function reveals() {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      $$('[data-count]', e.target).forEach(el => {
        const to = +el.dataset.count; if (!to || reduce) return;
        const t0 = performance.now();
        const step = now => { const p = clamp((now - t0) / 1400, 0, 1); el.textContent = Math.round(to * ease(p)); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    }), { rootMargin: '0px 0px -12% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  }

  /* ------------------------------------------------------------------- boot */
  // A reload starts the visit again: the film, then the top of the page. The browser would
  // otherwise put the visitor back where they were scrolled to, or at the last link they followed.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'reload' && location.hash) history.replaceState(null, '', location.pathname + location.search);
  const deep = location.hash && location.hash !== '#top';       // a link into the page skips the film
  if (!deep) scrollTo({ top: 0, left: 0, behavior: 'instant' });
  pyramid(); ledger(); shelf(); tour(); reveals(); journey();
  preload().then(() => {
    $('#splash').classList.add('out');
    if (!deep) return intro();
    $('#intro').remove();
    dispatchEvent(new CustomEvent('flanker:enter'));   // no film: the bottles are simply there
  }).then(() => {
    document.body.classList.remove('locked');
    document.body.classList.add('ready');
  });
})();
