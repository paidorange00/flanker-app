/* Flanker site, second layer: the family explorer, the photograph gallery, the
   line-up, ambient sound and the wantlist counter. Loaded after app.js. */
(() => {
  const D = window.FLANKER; if (!D) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = (x, n) => ((x % n) + n) % n;
  const bySlug = Object.fromEntries(D.bottles.map(b => [b.slug, b]));
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9C20.5 15 12 20 12 20Z"/></svg>';

  /* --------------------------------------------------------------- wantlist
     The app keeps a wantlist beside the shelf, and so does this page: the button on any
     bottle's plate, or the heart beside a dupe in the line-up, puts it on the list; the count
     in the bar opens the list. It is kept in this browser and sent nowhere. */
  const KEY = 'flanker.wantlist';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let wants = [];
  try { wants = JSON.parse(localStorage.getItem(KEY) || '[]').filter(w => w && w.id && w.name); } catch (e) { wants = []; }
  const has = id => wants.some(w => w.id === id);
  const panel = $('#wants');
  let current = null, back = null;                        // the bottle whose plate is open; where focus goes back to
  const paintWants = () => {
    $('#wantN').textContent = wants.length;
    $$('.fav[data-id]').forEach(f => f.setAttribute('aria-pressed', has(f.dataset.id)));
    if (current) {
      const on = has(current.id), btn = $('#litWant');
      btn.setAttribute('aria-pressed', on); btn.lastElementChild.textContent = on ? 'On your wantlist' : 'Add to wantlist';
    }
    $('#wantsList').innerHTML = wants.map(w => {
      const text = `<b>${esc(w.name)}</b><span>${esc(w.brand)}${w.price ? ' · $' + w.price : ''}</span>`;
      return `<li><div class="im">${w.img ? `<img src="${esc(w.img)}" alt="">` : ''}</div>
        ${w.slug ? `<button type="button" class="open" data-open="${esc(w.slug)}">${text}</button>` : `<div>${text}</div>`}
        <button type="button" class="drop" data-drop="${esc(w.id)}" aria-label="Take ${esc(w.name)} off the wantlist">Remove</button></li>`;
    }).join('');
    $('#wantsEmpty').hidden = wants.length > 0;
    const total = wants.reduce((n, w) => n + (w.price || 0), 0);
    $('#wantsMeta').textContent = wants.length ? `${wants.length} ${wants.length === 1 ? 'bottle' : 'bottles'}${total ? ' · about $' + total.toLocaleString('en-US') : ''}` : '';
  };
  const toggle = item => {
    wants = has(item.id) ? wants.filter(w => w.id !== item.id) : wants.concat([item]);
    try { localStorage.setItem(KEY, JSON.stringify(wants)); } catch (e) { /* private window: it still works for this visit */ }
    paintWants();
  };
  const closePanel = () => { panel.hidden = true; document.body.style.overflow = ''; if (back) back.focus(); };
  document.addEventListener('click', e => {
    const f = e.target.closest('.fav[data-id]');
    if (f) return toggle({ id: f.dataset.id, name: f.dataset.name, brand: f.dataset.brand, price: +f.dataset.price || null, img: f.dataset.img || '' });
    if (e.target.closest('#litWant')) { if (current) toggle(current); return; }
    if (e.target.closest('#wantOpen')) { back = document.activeElement; panel.hidden = false; document.body.style.overflow = 'hidden'; $('#wants .close').focus(); return; }
    if (e.target.closest('[data-wclose]')) return closePanel();
    const off = e.target.closest('[data-drop]');
    if (off) return toggle({ id: off.dataset.drop });
    const go = e.target.closest('#wantsList [data-open]');
    if (go && bySlug[go.dataset.open] && window.FLANKER_openLit) { closePanel(); window.FLANKER_openLit(bySlug[go.dataset.open]); }
  });
  addEventListener('flanker:lit', e => {
    const b = e.detail.b;
    current = { id: b.slug ? 'b:' + b.slug : 'n:' + b.brand + '|' + b.name, slug: bySlug[b.slug] ? b.slug : '', name: b.name, brand: b.brand, price: b.price || null, img: e.detail.img };
    paintWants();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) closePanel(); });
  paintWants();

  /* ------------------------------------------------------------------ sound
     Off until asked for. No file: it is filtered noise breathing slowly. */
  function sound() {
    const btn = $('#sound'); let ctx, gain;
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', on);
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx = new AC();
        const sr = ctx.sampleRate, len = sr * 6, fade = Math.floor(sr * 0.4);
        const buf = ctx.createBuffer(2, len, sr);
        for (let c = 0; c < 2; c++) {
          const d = buf.getChannelData(c); let last = 0;
          for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.4; }
          for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * t + d[len - fade + i] * (1 - t); }   // so the loop has no seam
        }
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = (len - fade) / sr;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.5;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
        const depth = ctx.createGain(); depth.gain.value = 240; lfo.connect(depth); depth.connect(lp.frequency);
        gain = ctx.createGain(); gain.gain.value = 0;
        src.connect(lp); lp.connect(gain); gain.connect(ctx.destination); src.start(); lfo.start();
      }
      ctx.resume();
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(on ? 0.2 : 0, ctx.currentTime, 0.7);
    });
  }

  /* --------------------------------------------------------------- families
     Nine plates side by side on one screen, moved sideways: drag the strip, swipe it, scroll
     across it, press the arrows or the arrow keys, or pick a name at the edge. Each plate has a
     photograph of what the family is made of on the left, and its name, its line from the app
     and four of its bottles on a shelf on the right. Left alone it moves along by itself, one
     plate at a time, until somebody moves it. Every family gets the same plate, so nine read as
     one set. */
  function families() {
    const fx = $('#fx'), track = $('#fxTrack'), index = $('#fxIndex');
    const F = D.families, N = F.length;
    const PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
          NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';
    const two = n => String(n).padStart(2, '0');
    track.innerHTML = F.map((fm, i) => `
      <article class="fx-panel" aria-label="${esc(fm.name)}">
        <div class="fx-photo"><img src="${fm.hero}" alt="${esc(fm.name + ': ' + fm.blurb)}" ${i ? 'loading="lazy" ' : ''}decoding="async" draggable="false">${fm.by ? `<span class="fx-by">Photo ${esc(fm.by)}</span>` : ''}</div>
        <div class="fx-side">
          <p class="eyebrow">Nine families</p>
          <div class="fx-count"><span>${two(i + 1)}</span><i></i><span>${two(N)}</span><button type="button" class="step" data-go="-1" aria-label="Previous family"${i ? '' : ' disabled'}>${PREV}</button><button type="button" class="step" data-go="1" aria-label="Next family"${i < N - 1 ? '' : ' disabled'}>${NEXT}</button></div>
          <h2>${esc(fm.name)}</h2>
          <p class="fx-blurb">${esc(fm.blurb)}</p>
          <p class="mono">${fm.count} ${fm.count === 1 ? 'fragrance' : 'fragrances'} in the catalogue</p>
          <div class="fx-shelf">${fm.bottles.map((b, k) =>
            `<button type="button" class="fx-b${b.plate ? ' plate' : ''}" style="--d:${(k * 0.08).toFixed(2)}s" data-f="${i}" data-k="${k}" aria-label="${esc(b.brand + ' ' + b.name)}">
               <img src="${b.img}" alt="" loading="lazy" draggable="false"><span>${esc(b.name)}<b>${esc(b.brand)}</b></span></button>`).join('')}</div>
          <p class="fx-note mono">${fm.bottles.length < 4 ? `${fm.count} in the catalogue; ${fm.bottles.length} have a photograph so far.` : ''}</p>
        </div>
      </article>`).join('');
    const panels = $$('.fx-panel', track);
    F.forEach((fm, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<button type="button">${esc(fm.name)}</button>`;
      li.firstChild.addEventListener('click', () => choose(i));
      index.appendChild(li);
    });
    const tabs = $$('button', index);

    let cur = -1, auto = !reduce, seen = false, over = false, free = 0;
    const pitch = () => (panels[1].offsetLeft - panels[0].offsetLeft) || track.clientWidth;   // one plate to the next
    const mark = i => {                                                  // which plate is in front
      if (i === cur) return; cur = i;
      panels.forEach((p, k) => p.classList.toggle('on', k === i));
      $('.fx-shelf', panels[i]).classList.add('in');                      // its bottles rise the first time it arrives
      tabs.forEach((t, k) => t.setAttribute('aria-current', k === i));
    };
    const go = i => {
      i = clamp(i, 0, N - 1);
      track.scrollTo({ left: panels[i].offsetLeft - panels[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      if (reduce) mark(i);
    };
    const choose = i => { auto = false; go(i); };
    track.addEventListener('scroll', () => mark(clamp(Math.round(track.scrollLeft / pitch()), 0, N - 1)), { passive: true });
    addEventListener('resize', () => { if (cur > 0) track.scrollLeft = panels[cur].offsetLeft - panels[0].offsetLeft; });

    // a mouse drags the strip; a finger or a trackpad scrolls it without help
    let id = null, px = 0, from = 0, start = 0, moved = 0, dragging = false, hush = false;
    track.addEventListener('pointerdown', e => {
      auto = false;
      if (e.pointerType !== 'mouse' || e.button) return;
      id = e.pointerId; px = e.clientX; start = track.scrollLeft; from = Math.max(0, cur); moved = 0;
    });
    track.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - px; px = e.clientX; moved += Math.abs(dx);
      if (!dragging && moved > 6) {
        dragging = true; clearTimeout(free); track.classList.add('drag', 'free');
        try { track.setPointerCapture(id); } catch (err) {}
      }
      if (dragging) track.scrollLeft -= dx;
    });
    const up = e => {
      if (e.pointerId !== id) return; id = null;
      if (!dragging) return;
      dragging = false; hush = true; setTimeout(() => { hush = false; }, 0);
      const d = track.scrollLeft - start, far = Math.abs(d) > 70 ? Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / pitch())) : 0;
      track.classList.remove('drag');
      go(from + far);
      free = setTimeout(() => track.classList.remove('free'), 700);       // snapping comes back once it has settled
    };
    track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
    track.addEventListener('click', e => {
      if (hush) { e.preventDefault(); e.stopPropagation(); return; }      // the end of a drag is not a click
      const step = e.target.closest('.step');
      if (step) return choose(cur + +step.dataset.go);
      const b = e.target.closest('.fx-b'); if (!b) return;
      auto = false;
      const open = window.FLANKER_openLit, data = F[+b.dataset.f].bottles[+b.dataset.k];
      if (open && data) open(data, data.img);
    }, true);
    fx.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); choose(cur + d); }
    });
    ['wheel', 'touchstart'].forEach(ev => track.addEventListener(ev, e => { if (ev !== 'wheel' || Math.abs(e.deltaX) > Math.abs(e.deltaY)) auto = false; }, { passive: true }));
    // by itself: only while it is on screen, nobody is pointing at it, and nobody has moved it
    fx.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = true; });
    fx.addEventListener('pointerleave', () => { over = false; });
    new IntersectionObserver(([e]) => { seen = e.intersectionRatio > 0.6; }, { threshold: [0, 0.6, 1] }).observe(fx);
    setInterval(() => {
      if (!auto || !seen || over || document.hidden || !$('#lit').hidden) return;
      if (cur >= N - 1) { auto = false; return; }                         // it stops at the last plate rather than winding back
      go(cur + 1);
    }, 6500);
    mark(0);
  }

  /* ---------------------------------------------------------------- gallery
     Two rows of photographs drifting past each other on their own, one left and one right, and
     coming round again. Drag a row, swipe it, or scroll sideways over it to move them yourself.
     Every picture in a row is the same height, so it reads as a shelf of prints rather than a
     pile. It takes one screen of the page however many photographs there are. */
  function gallery() {
    const sec = $('#gallery'), rows = [$('#galA'), $('#galB')];
    const half = Math.ceil(D.gallery.length / 2), lists = [D.gallery.slice(0, half), D.gallery.slice(half)];
    const fig = (g, again) => `<figure style="aspect-ratio:${g.w}/${g.h}"${again ? ' aria-hidden="true"' : ''}><img src="${g.src}" alt="" loading="lazy" draggable="false"><figcaption>Photo ${g.by}</figcaption></figure>`;
    // each row is laid out twice end to end, so it can come round without a seam
    lists.forEach((list, r) => { rows[r].innerHTML = list.map(g => fig(g)).join('') + (reduce ? '' : list.map(g => fig(g, true)).join('')); });
    if (reduce) { sec.classList.add('static'); return; }
    let period = [1, 1], x = 0, v = 0, visible = false, held = false, over = false, last = 0;
    const measure = () => { period = rows.map((r, i) => Math.max(1, r.children[lists[i].length].offsetLeft - r.children[0].offsetLeft)); };
    const place = () => {
      // the bottom row runs the other way and starts from its far end, so what the build put side
      // by side in its one sequence (see arrange() in build-data.py) is what shares the screen
      rows[0].style.transform = `translate3d(${(-wrap(x, period[0])).toFixed(1)}px,0,0)`;
      rows[1].style.transform = `translate3d(${(wrap(x + innerWidth, period[1]) - period[1]).toFixed(1)}px,0,0)`;
    };
    measure(); place();
    addEventListener('resize', measure); addEventListener('load', measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(rows[0]);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(sec);
    sec.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = true; });
    sec.addEventListener('pointerleave', () => { over = false; });
    rows.forEach((row, r) => {
      const dir = r ? 1 : -1;                                            // which way a pull to the right moves the sequence
      let id = null, px = 0, pt = 0, moved = 0, pull = 0;
      row.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button) return;
        id = e.pointerId; px = e.clientX; pt = e.timeStamp; moved = 0; pull = 0; held = true;
      });
      row.addEventListener('pointermove', e => {
        if (e.pointerId !== id) return;
        const dx = e.clientX - px, dt = Math.max(1, e.timeStamp - pt); px = e.clientX; pt = e.timeStamp;
        moved += Math.abs(dx);
        if (moved > 6 && !row.classList.contains('drag')) { row.classList.add('drag'); try { row.setPointerCapture(id); } catch (err) {} }
        x += dir * dx; pull = pull * 0.6 + (dir * dx / dt * 1000) * 0.4;
      });
      const up = e => {
        if (e.pointerId !== id) return;
        id = null; held = false; row.classList.remove('drag');
        if (moved > 6) v = clamp(pull, -2600, 2600);                      // let go and it carries on, then settles back to its drift
      };
      row.addEventListener('pointerup', up); row.addEventListener('pointercancel', up);
      row.addEventListener('wheel', e => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;            // up and down belongs to the page
        e.preventDefault(); x -= dir * e.deltaX;
      }, { passive: false });
    });
    const frame = t => {
      requestAnimationFrame(frame);
      const dt = Math.min(64, t - last) / 1000; last = t;
      if (!visible) return;
      const drift = over || held ? 0 : Math.max(18, innerWidth / 55);     // pixels a second; it waits while you look
      v += (drift - v) * Math.min(1, dt * 2.6);
      if (!held) x += v * dt;
      place();
    };
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- line-up
     The most copied bottles, queued in depth. The one at the front is in focus;
     the rest wait behind it, softer the farther back they stand. The rail beside
     them always lists the front bottle's documented alternatives. */
  function lineup() {
    const root = $('#lineup'), q = $('#queue'), rail = $('#luRail'), roll = $('#luRoll');
    const L = D.lineup, N = L.length;
    // depth stops from d = −1 (leaving, past the rail) to d = 5 (arriving out of the haze)
    const KX = [1.22, 0.66, 0.44, 0.3, 0.2, 0.125, 0.07], KF = [1.14, 0.9, 0.8, 0.735, 0.69, 0.66, 0.64],
          KH = [1.1, 0.74, 0.5, 0.37, 0.28, 0.215, 0.165], KB = [0, 0, 1.6, 4, 8, 12, 16], KO = [0, 1, 1, 1, 0.85, 0.5, 0];
    const items = L.map((it, i) => {
      const el = document.createElement('div'); el.className = 'q'; el.dataset.i = i;
      el.innerHTML = `<img src="assets/bottles/${it.slug}.webp" alt="" draggable="false">`;
      q.appendChild(el); return { el, i, f: '' };
    });
    for (let i = 0; i <= N; i++) { const b = document.createElement('b'); b.textContent = String(i % N + 1).padStart(2, '0'); roll.appendChild(b); }

    let W = 0, H = 0, p = 0, target = 0, last = 0, down = false, sx = 0, st = 0, moved = 0, cur = -1, dirty = true, visible = false;
    const size = () => {
      W = q.clientWidth; H = q.clientHeight;
      items.forEach(m => { m.el.style.width = H / 1.4 + 'px'; m.el.style.height = H + 'px'; });
      dirty = true;
    };
    addEventListener('resize', size);

    const paint = () => {
      items.forEach(m => {
        let d = wrap(m.i - p, N); if (d > N - 1) d -= N;
        const k = clamp(d + 1, 0, 6), a = Math.floor(k), b = Math.min(6, a + 1), t = k - a, at = A => A[a] + (A[b] - A[a]) * t;
        const h = at(KH) * H, s = h / H, w = h / 1.4, x = at(KX) * W - w / 2, y = at(KF) * H - h;
        m.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
        const bl = at(KB) / s, fs = bl < 0.2 ? 'none' : `blur(${bl.toFixed(1)}px)`;
        if (fs !== m.f) { m.f = fs; m.el.style.filter = fs; }
        m.el.style.opacity = at(KO).toFixed(3);
        m.el.style.zIndex = 100 - Math.round(d * 10);
      });
      roll.style.transform = `translate3d(0,${(-wrap(p, N)).toFixed(4)}em,0)`;
    };

    const fill = idx => {
      const it = L[idx], b = bySlug[it.slug];
      $('#luBrand').textContent = b.brand; $('#luName').textContent = b.name;
      $('#luMeta').textContent = `$${it.orig} · ${it.count} documented ${it.count === 1 ? 'alternative' : 'alternatives'}`;
      rail.innerHTML =
        `<div class="alt orig"><div class="im"><img src="assets/bottles/${it.slug}.webp" alt=""></div>
           <div><b>${b.name}</b><span class="br">${b.brand}</span><span class="ev"><em>The original</em></span></div>
           <div class="side"><span class="pr">$${it.orig}</span></div></div>` +
        it.alts.map((a, i) =>
          `<div class="alt" style="--d:${(0.06 + i * 0.07).toFixed(2)}s"><div class="im">${a.img ? `<img src="${a.img}" alt="" loading="lazy">` : `<i>${a.brand.charAt(0)}</i>`}</div>
             <div><b>${a.name}</b><span class="br">${a.brand}</span><span class="ev"><em>${a.sim}% match</em> · ${a.conf} · ${a.n} sources</span></div>
             <div class="side"><span class="pr">$${a.price}</span><button class="fav" type="button" aria-pressed="false" aria-label="Add ${esc(a.name)} to wantlist" data-id="n:${esc(a.brand)}|${esc(a.name)}" data-name="${esc(a.name)}" data-brand="${esc(a.brand)}" data-price="${a.price}" data-img="${esc(a.img || '')}">${HEART}</button></div>
             <div class="bar"><i style="width:${Math.max(1.5, a.price / it.orig * 100).toFixed(1)}%"></i></div></div>`).join('');
      rail.scrollTop = 0; rail.scrollLeft = 0;
      paintWants();                                               // hearts already on the wantlist stay filled when the rail is redrawn
    };

    const frame = now => {
      requestAnimationFrame(frame);
      if (!visible) return;
      const dt = Math.min(50, now - last) || 16; last = now;
      const was = p;
      p = reduce ? target : p + (target - p) * (1 - Math.exp(-dt * 0.0072));
      if (Math.abs(target - p) < 0.0004) p = target;
      if (p !== was || dirty) { dirty = false; paint(); }
      const idx = wrap(Math.round(target), N);
      if (idx !== cur) { cur = idx; fill(idx); }
    };

    const pull = () => Math.max(150, W * 0.22);
    q.addEventListener('pointerdown', e => { down = true; sx = e.clientX; st = target; moved = 0; q.setPointerCapture(e.pointerId); root.classList.add('dragging'); });
    q.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); target = st + dx / pull(); });
    const release = e => {
      if (!down) return; down = false; root.classList.remove('dragging');
      if (moved < 6) {                                             // a tap on a waiting bottle brings it forward
        const hit = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('q'));
        if (hit) { const d = Math.round(wrap(+hit.dataset.i - target, N)); if (d > 0 && d < N) target = Math.round(target) + d; }
      } else target = Math.round(target);
    };
    q.addEventListener('pointerup', release); q.addEventListener('pointercancel', release);
    q.addEventListener('wheel', e => {                              // sideways only: a vertical wheel must keep scrolling the page
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); target += clamp(e.deltaX, -120, 120) / 420;
      clearTimeout(q._w); q._w = setTimeout(() => { target = Math.round(target); }, 150);
    }, { passive: false });
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); target = Math.round(target) + 1; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); target = Math.round(target) - 1; }
    });
    $('#luNext').addEventListener('click', () => { target = Math.round(target) + 1; });
    $('#luPrev').addEventListener('click', () => { target = Math.round(target) - 1; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) size(); }, { rootMargin: '10% 0px' }).observe(root);
    size(); requestAnimationFrame(frame);
  }

  families(); gallery(); lineup(); sound();
})();
