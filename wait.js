// The waiting screen: two brothers on the rooftops, and a one-button game while the city loads or the server wakes up.
// A plain script on purpose, so it runs before anything heavy has arrived.
window.Waiting = (() => {
  const $ = s => document.querySelector(s), box = $('#loading'), c = $('#loading canvas'), x = c.getContext('2d'), bar = $('#loading s'), say = $('#loading .say'), go = $('#loading .go'), back = $('#loading .back'), T = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, debug = new URLSearchParams(location.search).has('debug'), born = performance.now();
  let on = true, played = false, last = 0, t = 0, W = 0, H = 0, U = 1, cam = 0, speed = 0, score = 0, lastTap = -99, held = false, quit = null, roofs = [], stars = [], bits = [], birds = [], path = [], P, talk = null, saved = 0, raf = 0, sound = null, luck = 11;
  const rnd = () => (luck = luck * 16807 % 2147483647) / 2147483647;
  const SMALL = ['Wait for me!', 'You taught me this jump.', 'Player two has entered.', 'Again! Again!', 'No fair, you have longer legs.', 'I am not tired. You are tired.', 'Did you see that? Tell Mum.', 'My turn to go first. Soon.', 'That one was mine.', 'I let you win. Obviously.'], CATCH = ['Got you!', 'I have got you. Always.', 'That roof moved. I saw it.', 'We do not speak of this.', 'Ten out of ten. Terrible landing.'];
  let li = 0, ci = 0;

  function size() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; U = Math.max(0.62, Math.min(1.25, Math.min(H / 720, W / 760))); c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  function roof(first) { const p = roofs.at(-1), gap = first ? 0 : 80 + rnd() * 75, w = first ? 1100 : 300 + rnd() * 380, y = first ? 0 : Math.max(-70, Math.min(80, p.y + (rnd() - 0.5) * 120)), r = { x: first ? -300 : p.x + p.w + gap, w, y, k: rnd(), seed: Math.floor(rnd() * 1e6) + 1 }; roofs.push(r);
    if (!first) { const mid = p.x + p.w + gap / 2, top = Math.min(p.y, y); for (let i = -1; i < 2; i++) stars.push({ x: mid + i * 46, y: top - 118 + Math.abs(i) * 24 }); if (rnd() < 0.6) { const q = r.x + 130 + rnd() * (w - 220); for (let i = 0; i < 3; i++) stars.push({ x: q + i * 38, y: y - 46 }); } if (rnd() < 0.7) for (let i = 0; i < 4; i++) birds.push({ x: r.x + w - 90 + i * 17, y: y - 5, vx: 0, vy: 0, up: false }); } }
  function reset() { roofs = []; stars = []; bits = []; birds = []; path = []; cam = 0; P = { x: 60, y: 0, vy: 0, jumps: 0, ground: true, lift: null }; roof(true); while (roofs.at(-1).x < 3200) roof(); path.push([-400, 0, 1], [P.x, 0, 1]); talk = null; }
  function beep(f, len = 0.12, vol = 0.05) { if (!sound || globalThis.CrazyGames?.SDK?.game?.settings?.muteAudio) return; let v = 0.8; try { v = +(localStorage.getItem('vh.vol') ?? 0.8); } catch { } const o = sound.createOscillator(), g = sound.createGain(), s = sound.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 1.5, s + len); g.gain.setValueAtTime(vol * v + 0.0001, s); g.gain.exponentialRampToValueAtTime(0.0001, s + len); o.connect(g).connect(sound.destination); o.start(); o.stop(s + len); }
  function speak(who, s, sec = 2) { talk = { who, s, t: sec }; }
  function jump() { if (P.lift || P.jumps > 1) return; P.vy = P.jumps ? -560 : -640; P.jumps++; P.ground = false; beep(P.jumps > 1 ? 420 : 300); for (let i = 0; i < 6; i++) bits.push({ x: P.x - 6, y: P.y, vx: -60 - rnd() * 80, vy: -rnd() * 70, t: 0.5, c: '#ffd9a0' }); }
  function tap() { lastTap = t; if (!played) { played = true; try { sound = new AudioContext(); } catch { } speak(1, 'Finally. Player two is ready.', 2.2); $('#loading .hint').textContent = 'Jump again in the air to go higher'; } jump(); }

  function step(dt) {
    t += dt; const move = !calm || played; speed += ((move ? (played ? 330 + Math.min(120, score * 1.2) : 270) : 0) - speed) * Math.min(1, dt * 2);
    if (P.lift) { // the little one pulls you back up
      const L = P.lift; L.t += dt / 0.9; const k = Math.min(1, L.t), e = k * k * (3 - 2 * k); P.x = L.x0 + (L.x1 - L.x0) * e; P.y = L.y0 + (L.y1 - L.y0) * e - Math.sin(k * Math.PI) * 90; if (k >= 1) { P.lift = null; P.vy = 0; P.jumps = 0; P.ground = true; path.push([P.x, P.y, 1]); }
    } else {
      P.x += speed * dt; P.vy += (P.vy < 0 ? 1500 : 2050) * dt; const was = P.y; P.y += P.vy * dt; const r = roofs.find(o => P.x > o.x - 6 && P.x < o.x + o.w + 6);
      if (r && was <= r.y + 14 && P.y >= r.y && P.vy >= 0) { if (!P.ground && P.vy > 400) for (let i = 0; i < 5; i++) bits.push({ x: P.x, y: r.y, vx: (rnd() - 0.5) * 160, vy: -rnd() * 60, t: 0.4, c: '#cdbfae' }); P.y = r.y; P.vy = 0; P.ground = true; P.jumps = 0; } else if (!r || P.y < r.y) { if (P.ground) P.jumps = 1; P.ground = false; }
      if (!played && r && P.ground && r.x + r.w - P.x < 34) jump(); if (!played && !P.ground && P.jumps === 1 && P.vy > 120) { const n = roofs.find(o => o.x > P.x - 10); if (n && n.x - P.x > 40 && P.y > n.y - 60) jump(); }
      if (P.y > (r ? r.y + 60 : 190)) { const n = roofs.find(o => o.x + 60 > P.x); P.lift = { t: 0, x0: P.x, y0: P.y, x1: Math.max(P.x + 40, n.x + 70), y1: n.y }; saved++; speak(1, CATCH[ci++ % CATCH.length], 1.8); beep(200, 0.3); }
      path.push([P.x, P.y, P.ground ? 1 : 0]); if (path.length > 240) path.shift();
    }
    cam += (P.x - cam) * Math.min(1, dt * 12); while (roofs.at(-1).x < cam + 2600) roof(); while (roofs[0].x + roofs[0].w < cam - 1200) roofs.shift(); stars = stars.filter(s => s.x > cam - 900); birds = birds.filter(b => b.x > cam - 900 && b.y > -900);
    for (const s of stars) if (Math.hypot(s.x - P.x, s.y - (P.y - 32)) < 38) { s.x = -1e9; if (!played) continue; score++; beep(620 + (score % 8) * 70, 0.14); for (let i = 0; i < 8; i++) bits.push({ x: P.x, y: P.y - 36, vx: (rnd() - 0.5) * 260, vy: (rnd() - 0.7) * 220, t: 0.6, c: '#ffe27a' }); if (score % 12 === 0) speak(1, SMALL[li++ % SMALL.length]); }
    for (const b of birds) { if (!b.up && b.x - P.x < 130) { b.up = true; b.vx = 120 + rnd() * 190; b.vy = -120 - rnd() * 130; } if (b.up) { b.x += b.vx * dt; b.y += b.vy * dt; } }
    for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 400 * dt; } bits = bits.filter(b => b.t > 0); if (talk && (talk.t -= dt) < 0) talk = null;
  }
  // One runner: a round head, a real cape, and legs that know what they are doing.
  function kid(X, Y, s, run, air, suit, cape, hat) {
    x.save(); x.translate(X, Y); x.scale(s, s); const a = Math.sin(run), b = Math.cos(run), bob = air ? 0 : Math.abs(b) * 3; x.translate(0, -bob); x.lineCap = x.lineJoin = 'round';
    x.fillStyle = cape; x.beginPath(); x.moveTo(2, -45); const f = Math.sin(t * 9 + X * 0.01) * 5; x.bezierCurveTo(-16, -48, -30, -34 + f, -50, -30 + f + (air ? -12 : 0)); x.bezierCurveTo(-38, -20 + f, -24, -16, -6, -20); x.fill();
    const leg = (k, col) => { x.strokeStyle = col; x.lineWidth = 8; const h = air ? (k > 0 ? 0.9 : -0.6) : a * k, kx = h * 13, ky = -11 - Math.max(0, h) * 4; x.beginPath(); x.moveTo(0, -22); x.lineTo(kx, ky); x.lineTo(kx - (air ? 9 : 3 + Math.max(0, -b * k) * 13), air ? ky + 9 : -Math.max(0, -b * k) * 7); x.stroke(); };
    leg(-1, '#141a22'); x.strokeStyle = suit; x.lineWidth = 17; x.beginPath(); x.moveTo(0, -25); x.lineTo(3, -40); x.stroke(); leg(1, '#1d2530');
    x.strokeStyle = suit; x.lineWidth = 6.5; x.beginPath(); x.moveTo(3, -42); if (air) { x.lineTo(15, -52); x.lineTo(25, -62); } else { x.lineTo(3 - a * 12, -31); x.lineTo(12 - a * 10, -25 - a * 5); } x.stroke();
    x.fillStyle = '#c98d63'; x.beginPath(); x.arc(5, -58, 11, 0, T); x.fill(); x.fillStyle = hat ? cape : '#2a1b14'; x.beginPath(); x.arc(4, -60, 11.6, Math.PI * 0.98, T * 0.98); x.fill(); if (hat) { x.fillStyle = '#fff'; x.beginPath(); x.arc(2, -73, 4.4, 0, T); x.fill(); } x.fillStyle = '#0d1218'; x.fillRect(4, -60, 13, 4.6); x.fillStyle = '#fff'; x.fillRect(11, -59.2, 3.4, 2.8); x.restore();
  }
  function town(k, base, h, col, lit, step_) { x.fillStyle = col; const off = cam * k * U, first = Math.floor(off / step_) - 1; for (let i = first; i < first + W / step_ + 3; i++) { const q = Math.abs(Math.sin(i * 91.7) * 43758) % 1, q2 = Math.abs(Math.sin(i * 37.1) * 9631) % 1, w = step_ * (0.72 + q2 * 0.3), y = base - h * (0.35 + q * 0.65), X = i * step_ - off; x.fillStyle = col; x.fillRect(X, y, w, H - y); if (q > 0.72) x.fillRect(X + w * 0.45, y - 26 * U, 3, 26 * U); x.fillStyle = lit; for (let a = 0; a < 4; a++) for (let b = 0; b < 9; b++) if ((Math.abs(Math.sin(i * 13 + a * 71 + b * 29)) * 999) % 1 > 0.66) x.fillRect(X + w * (0.14 + a * 0.2), y + (14 + b * 21) * U, w * 0.09, 8 * U); } }
  function draw() {
    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1424'); g.addColorStop(0.45, '#3b3556'); g.addColorStop(0.72, '#c4685a'); g.addColorStop(1, '#f1a867'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 60; i++) { const q = Math.abs(Math.sin(i * 77.7) * 9999) % 1, r = Math.abs(Math.sin(i * 12.3) * 9999) % 1; x.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.8 + i)); x.fillRect(q * W, r * H * 0.4, 1.6, 1.6); } x.globalAlpha = 1;
    const mx = W * 0.8, my = H * 0.24, mr = 46 * U; g = x.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4); g.addColorStop(0, 'rgba(255,236,200,.5)'); g.addColorStop(1, 'rgba(255,236,200,0)'); x.fillStyle = g; x.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8); x.fillStyle = '#ffeccb'; x.beginPath(); x.arc(mx, my, mr, 0, T); x.fill();
    town(0.08, H * 0.82, H * 0.36, '#4a3a58', 'rgba(255,214,150,.22)', 92 * U); town(0.22, H * 0.92, H * 0.34, '#2c2740', 'rgba(255,208,130,.4)', 130 * U);
    const G = H * (H < 480 ? 0.76 : 0.7), ox = W * (W < 600 ? 0.36 : 0.32), sx = q => (q - cam) * U + ox, sy = q => q * U + G;
    for (const r of roofs) { const X = sx(r.x), w = r.w * U, Y = sy(r.y); if (X > W || X + w < 0) continue; g = x.createLinearGradient(0, Y, 0, H); g.addColorStop(0, '#1b2230'); g.addColorStop(1, '#0a0d11'); x.fillStyle = g; x.fillRect(X, Y, w, H - Y); x.fillStyle = '#e39a62'; x.fillRect(X - 5 * U, Y, w + 10 * U, 4 * U); x.fillStyle = '#2a3446'; x.fillRect(X - 5 * U, Y + 4 * U, w + 10 * U, 9 * U);
      for (let a = 0; a < r.w / 52 - 1; a++) for (let b = 0; b < 5; b++) { x.fillStyle = (Math.abs(Math.sin(r.seed + a * 7 + b * 31)) * 999) % 1 > 0.55 ? '#ffcf7d' : '#242d3c'; x.fillRect(X + (22 + a * 52) * U, Y + (34 + b * 46) * U, 22 * U, 27 * U); }
      if (r.k > 0.45) { const q = X + w * 0.62; x.fillStyle = '#141a25'; x.fillRect(q, Y - 34 * U, 4 * U, 34 * U); x.fillRect(q + 42 * U, Y - 34 * U, 4 * U, 34 * U); x.beginPath(); x.moveTo(q - 6 * U, Y - 34 * U); x.lineTo(q + 23 * U, Y - 92 * U); x.lineTo(q + 52 * U, Y - 34 * U); x.fill(); x.fillRect(q - 2 * U, Y - 74 * U, 50 * U, 42 * U); } else { x.strokeStyle = '#141a25'; x.lineWidth = 3 * U; const q = X + w * 0.4; x.beginPath(); x.moveTo(q, Y); x.lineTo(q, Y - 78 * U); x.moveTo(q - 18 * U, Y - 70 * U); x.lineTo(q + 18 * U, Y - 70 * U); x.moveTo(q - 12 * U, Y - 56 * U); x.lineTo(q + 12 * U, Y - 56 * U); x.stroke(); } }
    for (const b of birds) { const X = sx(b.x), Y = sy(b.y), f = b.up ? Math.sin(t * 22 + b.x) * 6 * U : 0; x.fillStyle = '#e8e2d8'; x.beginPath(); x.ellipse(X, Y, 6 * U, 4 * U, 0, 0, T); x.fill(); if (b.up) { x.strokeStyle = '#e8e2d8'; x.lineWidth = 2.5 * U; x.beginPath(); x.moveTo(X - 9 * U, Y - f); x.lineTo(X, Y); x.lineTo(X + 9 * U, Y - f); x.stroke(); } }
    for (const s of stars) { const X = sx(s.x), Y = sy(s.y + Math.sin(t * 3 + s.x) * 4); if (X < -30 || X > W + 30) continue; x.save(); x.translate(X, Y); x.rotate(t * 1.4 + s.x); x.fillStyle = 'rgba(255,226,122,.22)'; x.beginPath(); x.arc(0, 0, 17 * U, 0, T); x.fill(); x.fillStyle = '#ffe27a'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 4.4 : 10) * U, a = i / 10 * T; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.restore(); }
    // The little one runs exactly where you ran, a moment later.
    const bx = P.x - 66; let i = path.length - 1; while (i > 0 && path[i][0] > bx) i--; const a = path[Math.max(0, i)], b = path[Math.min(path.length - 1, i + 1)], k = b[0] > a[0] ? Math.min(1, (bx - a[0]) / (b[0] - a[0])) : 0, L = P.lift, ly = L ? L.y1 : a[1] + (b[1] - a[1]) * k, lx = L ? L.x1 + 30 : bx;
    const phase = P.x * 0.047; if (L) { x.strokeStyle = '#8feaff'; x.lineWidth = 4 * U; x.beginPath(); x.moveTo(sx(lx - 6), sy(ly - 34)); x.lineTo(sx(P.x), sy(P.y - 40)); x.stroke(); }
    kid(sx(lx), sy(ly), 0.72 * U, L ? 0 : phase * 1.35, !L && !a[2], '#c9503f', '#4fc3d9', true); kid(sx(P.x), sy(P.y), U, phase, !P.ground, '#24506b', '#e9554a', false);
    for (const p of bits) { x.globalAlpha = Math.min(1, p.t * 2); x.fillStyle = p.c; x.fillRect(sx(p.x), sy(p.y), 4 * U, 4 * U); } x.globalAlpha = 1;
    if (talk) { const X = sx(talk.who ? lx : P.x), Y = sy(talk.who ? ly : P.y) - (talk.who ? 66 : 92) * U; x.font = `600 ${Math.round(15 + 2 * U)}px Bahnschrift, "Segoe UI", sans-serif`; const w = x.measureText(talk.s).width + 22, q = Math.max(8, Math.min(W - w - 8, X - w / 2)); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(q, Y - 30, w, 28, 5); x.fill(); x.beginPath(); x.moveTo(X - 6, Y - 3); x.lineTo(X + 6, Y - 3); x.lineTo(X, Y + 6); x.fill(); x.fillStyle = '#10151b'; x.textAlign = 'left'; x.fillText(talk.s, q + 11, Y - 11); }
    if (played) { x.font = `700 ${Math.round(18 + 6 * U)}px Bahnschrift, "Segoe UI", sans-serif`; x.textAlign = 'right'; x.fillStyle = '#ffe27a'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillText('★ ' + score, W - 22, 38); x.shadowBlur = 0; }
  }
  function frame(now) { raf = 0; if (!on) return; const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000 || 0.016)); last = now; if (W !== innerWidth || H !== innerHeight) size(); step(dt); draw(); raf = requestAnimationFrame(frame); }
  function start() { on = true; box.hidden = false; last = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }
  function hide() { on = false; quit = null; box.hidden = true; if (raf) cancelAnimationFrame(raf); raf = 0; sound?.close(); sound = null; }

  addEventListener('keydown', e => { if (!on) return; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) tap(); } }, true);
  box.addEventListener('pointerdown', e => { if (on && !e.target.closest('button')) { e.preventDefault(); tap(); } });
  go.onclick = hide; back.onclick = () => { const f = quit; hide(); f?.(); };
  size(); reset(); start();
  return {
    get on() { return on; }, get score() { return score; }, get saved() { return saved; }, get played() { return played; }, step, draw, tap,
    progress(k) { bar.style.transform = `scaleX(${k})`; }, say(s) { say.textContent = s; },
    // The game has loaded. Leave at once, unless somebody is in the middle of a run or has not had time to read the dedication.
    ready() { this.progress(1); const wait = debug ? 0 : Math.max(0, 3600 - (performance.now() - born)); const done = () => { if (!on) return; if (played && t - lastTap < 12) { held = true; say.textContent = 'Volthaven is ready when you are'; go.hidden = false; } else hide(); }; let read = null; try { read = sessionStorage.getItem('vh.read'); } catch { } if (wait && !read) setTimeout(done, wait); else done(); try { sessionStorage.setItem('vh.read', '1'); } catch { } },
    // The game server is waking up: play here until it answers. quit runs if the player goes back to the menu.
    show(text, onquit) { quit = onquit; held = false; go.hidden = true; back.hidden = false; box.classList.add('waking'); say.textContent = text; played = false; score = 0; $('#loading .hint').textContent = 'Press Space, click or tap to jump'; reset(); start(); },
    hide,
  };
})();
