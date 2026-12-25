// s3ground.js — 시즌 3 땅 그림(화면 전용, 2026-12-24): 빛 탑이 밝힌 자리에 풀과 꽃이 돋는다, 잿빛 웅덩이와 맑은 샘, 잠든 봇, 보스 내려찍기 예고.
// 풀밭은 탑마다 한 장(걸을 수 있는 칸에만) 구워 두고 찍는다: 켜질 때 6초 동안 가운데서 퍼지고, 탑이 부서지면 3초 동안 시든다. 게임 상태는 읽기만 한다.
(function () {
  const TS = 32, TAU = Math.PI * 2, PAL = {
    pioneers: { g: ['#4f9a3e', '#6bb84e', '#86cf5c'], f: ['#ffe36a', '#ffffff', '#ff9a8a'], glow: 'rgba(255,240,170,.10)' },
    ironclad: { g: ['#5a8a5a', '#74a86a', '#93c07c'], f: ['#8fe6ff', '#ffffff', '#ffcf6a'], glow: 'rgba(170,235,255,.10)' },
    swarm: { g: ['#3f8a5a', '#5cb070', '#8ad08a'], f: ['#ff9ae4', '#d6a0ff', '#fff0a0'], glow: 'rgba(255,190,240,.12)' } };
  let store = new Map(), forG = null;
  const rng = s => { s = (s * 7919 + 13) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const cv = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  function meadow(G, x, y, R, fac, low) { const k = low ? .5 : 1, L = (R * 2 + 1) * TS, s = cv(Math.ceil(L * k)), c = s.getContext('2d'), P = PAL[fac] || PAL.pioneers, r = rng(Math.round(x * 37 + y * 91)), ox = x * TS - L / 2, oy = y * TS - L / 2; c.scale(k, k);
    const ok = (X, Y) => { const i = X | 0, j = Y | 0; if (i < 0 || j < 0 || i >= G.w || j >= G.h) return false; const t = RTS.tile(G, i, j); return t !== 1 && t !== 3 && t !== 4 && t !== 5; };
    const near = (X, Y) => ok(X, Y) && ok(X - .45, Y) && ok(X + .45, Y) && ok(X, Y - .7) && ok(X, Y + .45);
    // 바탕 풀빛: 칸당 4점짜리 작은 그림을 크게 늘려 부드럽게 번지게 한다. 못 걷는 칸은 비운다
    const Q = 4, N = (R * 2 + 1) * Q, m = cv(N), mc = m.getContext('2d'), im = mc.createImageData(N, N), hx = h => [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)), A = hx(P.g[0]), B = hx(P.g[1]), ph = r() * 9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = x - R - .5 + (i + .5) / Q, Y = y - R - .5 + (j + .5) / Q, d = Math.hypot(X - x, Y - y) / R, n = Math.sin(X * .9 + ph) * Math.cos(Y * 1.1 - ph) * .5 + Math.sin(X * 2.3 - Y * 1.7 + ph) * .3 + (r() - .5) * .35; let a = Math.min(1, Math.max(0, (1.02 - d + n * .16) * 2.6)); if (!near(X, Y)) a = 0;
      const u = Math.min(1, Math.max(0, .5 + n * .6)), o = (j * N + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = A[q] * .74 * (1 - u) + B[q] * .84 * u; im.data[o + 3] = a * 190; }
    mc.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(m, 0, 0, L, L);
    c.globalAlpha = 1; c.lineCap = 'round'; for (let i = 0; i < R * R * 6; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * .97, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (!near(X, Y)) continue; const px = X * TS - ox, py = Y * TS - oy, q = r();
      if (q < .72) { c.strokeStyle = P.g[1 + (i % 2)]; c.lineWidth = 1.5; c.beginPath(); for (const e of [-3, 0, 3]) { c.moveTo(px + e * .4, py); c.lineTo(px + e, py - 5 - r() * 4); } c.stroke(); }
      else { c.strokeStyle = P.g[0]; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, py + 5); c.lineTo(px, py); c.stroke(); c.fillStyle = P.f[i % 3]; for (let j = 0; j < 5; j++) { const b = j / 5 * TAU; c.beginPath(); c.arc(px + Math.cos(b) * 2.3, py + Math.sin(b) * 2, 1.5, 0, TAU); c.fill(); } c.fillStyle = '#ffb030'; c.beginPath(); c.arc(px, py, 1.2, 0, TAU); c.fill(); } }
    return s; }
  let pool = {}; const poolImg = lit => { if (pool[lit]) return pool[lit]; const s = cv(224), c = s.getContext('2d'), r = rng(lit ? 5 : 9), g = c.createRadialGradient(112, 112, 10, 112, 112, 100); c.translate(0, 28); c.scale(1, .75);
    if (lit) { g.addColorStop(0, '#8adcec'); g.addColorStop(.4, '#4fb4d0'); g.addColorStop(.72, '#2c7a9c'); g.addColorStop(.8, 'rgba(60,110,90,.7)'); g.addColorStop(1, 'rgba(60,110,90,0)'); } else { g.addColorStop(0, '#0e0c14'); g.addColorStop(.5, '#24202e'); g.addColorStop(.74, '#3c3646'); g.addColorStop(1, 'rgba(50,44,60,0)'); }
    c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, R = i % 18 ? 88 + r() * 16 : 96; c.lineTo(112 + Math.cos(a) * R, 112 + Math.sin(a) * R); } c.fill();
    if (!lit) for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(150,140,175,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(112, 112, 14 + i * 8, i, i + 1.6); c.stroke(); } return pool[lit] = s; };
  let fogS = null; const fogImg = () => { if (fogS) return fogS; const s = cv(160), c = s.getContext('2d'), g = c.createRadialGradient(80, 80, 6, 80, 80, 78); g.addColorStop(0, 'rgba(244,248,255,.78)'); g.addColorStop(.55, 'rgba(236,242,252,.55)'); g.addColorStop(1, 'rgba(230,238,250,0)'); c.fillStyle = g; c.fillRect(0, 0, 160, 160); return fogS = s; };
  // 유닛보다 먼저(땅 위). o = { me, low, on(x,y): 화면 안인가, light, sprite }
  RTS.drawS3Ground = function (c, G, t, o) { const M = G.camp && RTS.campDef(G.camp.id); if (!M || !M.s3) return; if (forG !== G) { forG = G; store = new Map(); } const f = G.camp.flags, E = RTS.defs.entities, fac = G.teams[0].faction, S = RTS.S3, seen = new Set();
    const pools = lit => { for (const a of f.ash || []) { if (!!a[2] !== lit) continue; if (!o.on(a[0], a[1], 4)) continue; if (!G.nofog && !G.teams[0].seen[(a[1] | 0) * G.w + (a[0] | 0)]) continue; const X = a[0] * TS, Y = a[1] * TS; c.drawImage(poolImg(a[2] ? 1 : 0), X - 92, Y - 92, 184, 184);
      if (a[2]) { for (let i = 0; i < 4; i++) { const q = (t * .012 + i * .25) % 1; c.globalAlpha = (1 - q) * .8; c.fillStyle = '#ffffff'; c.fillRect(X + Math.sin(i * 2.6) * 44, Y + Math.cos(i * 1.9) * 26 - q * 12, 2.4, 2.4); } c.globalAlpha = 1; if (o.light) o.light(X, Y, 110, [.5, .9, 1], .12); }
      else for (let i = 0; i < 3; i++) { const q = (t * .006 + i / 3) % 1; c.globalAlpha = (1 - q) * .5; c.fillStyle = '#7a7088'; c.beginPath(); c.ellipse(X + Math.sin(i * 3 + q * 4) * 30, Y - q * 34, 7 + q * 10, 5 + q * 7, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; } }; pools(false);
    for (const q of f.fog || []) if (q.r > .6 && o.on(q.x, q.y, q.r + 1)) { const R = q.r * TS, X = q.x * TS, Y = q.y * TS; c.save(); c.globalAlpha = Math.min(1, q.r / 5) * (.72 + .08 * Math.sin(t * .03 + q.x)); c.drawImage(fogImg(), X - R, Y - R, R * 2, R * 2); c.restore(); } // 하얀 안개(시즌 3 본편): 원 하나씩
    for (const e of G.ents) if (!e.dead && e.team === 0 && E[e.def].ltower && RTS.complete(e)) { seen.add(e.id); if (!store.has(e.id)) store.set(e.id, { x: e.x, y: e.y, at: G.tick, end: 0, img: null }); }
    for (const [id, m] of store) { if (!seen.has(id) && !m.end) m.end = G.tick; if (m.end && G.tick - m.end > 3 * RTS.HZ) { store.delete(id); continue; } 
      // 저사양: 2초 동안 떠오른 뒤 땅 그림(bake)에 한 번만 구워 넣는다 → 그다음부터는 그리는 값이 없다. 탑이 부서져도 풀은 남는다(웅덩이만 다시 어두워진다)
      if (o.low && o.bake && m.on === o.bake) continue;
      if (!m.img) { if (!m.end && !(o.low && o.bake) && !o.on(m.x, m.y, S.lightR + 1)) continue; m.img = meadow(G, m.x, m.y, S.lightR, fac, o.low); }
      if (o.low && o.bake && G.tick - m.at > 2 * RTS.HZ) { const L = (S.lightR * 2 + 1) * TS, b = o.bake.width / (G.w * TS), q = o.bake.getContext('2d'); q.save(); q.setTransform(b, 0, 0, b, 0, 0); q.drawImage(m.img, m.x * TS - L / 2, m.y * TS - L / 2, L, L); q.restore(); m.on = o.bake; m.img = null; continue; }
      if (!o.on(m.x, m.y, S.lightR + 1)) continue;
      const X = m.x * TS, Y = m.y * TS, L = (S.lightR * 2 + 1) * TS, k = o.low ? 1 : Math.min(1, (G.tick - m.at) / (6 * RTS.HZ)), a = m.end ? 1 - (G.tick - m.end) / (3 * RTS.HZ) : o.low ? Math.min(1, (G.tick - m.at) / (2 * RTS.HZ)) : 1; c.save(); c.globalAlpha = Math.max(0, a); if (k < 1) { c.beginPath(); c.arc(X, Y, (.12 + .88 * k) * S.lightR * TS, 0, TAU); c.clip(); } c.drawImage(m.img, X - L / 2, Y - L / 2, L, L); c.restore();
      if (k < 1) { c.strokeStyle = `rgba(255,246,190,${.7 * (1 - k)})`; c.lineWidth = 4; c.beginPath(); c.arc(X, Y, (.12 + .88 * k) * S.lightR * TS, 0, TAU); c.stroke(); } if (o.light) o.light(X, Y, S.lightR * TS * 1.1, [1, .95, .7], .2 * a);
      if (!o.low) for (let i = 0; i < 3; i++) { const b = t * .011 + i * 2.1 + id, d = (2.2 + i * 1.3) * TS, x = X + Math.cos(b) * d, y = Y + Math.sin(b * 1.3) * d * .7, w = Math.abs(Math.sin(t * .35 + i)) * 3.4 + .6; c.fillStyle = (PAL[fac] || PAL.pioneers).f[i % 3]; c.beginPath(); c.ellipse(x - w * .6, y, w, 2.6, -.4, 0, TAU); c.ellipse(x + w * .6, y, w, 2.6, .4, 0, TAU); c.fill(); } } // 나비
    pools(true); // 맑은 샘은 풀밭 위에
    for (const q of f.flares || []) if (q.until > G.tick && o.on(q.x, q.y, 6)) { const X = q.x * TS, Y = q.y * TS, k = Math.min(1, (q.until - G.tick) / (4 * RTS.HZ)); c.save(); c.globalAlpha = .22 * k; c.fillStyle = '#fff2b0'; c.beginPath(); c.arc(X, Y, S.flareR * TS, 0, TAU); if (!o.low) c.fill(); c.globalAlpha = .7 * k; c.strokeStyle = '#ffe680'; c.lineWidth = 2; c.stroke(); c.restore(); if (o.light) o.light(X, Y, S.flareR * TS * 1.3, [1, .95, .7], .4 * k); }
    for (const e of G.ents) if (!e.dead && !e.inside && e.team === 0 && E[e.def].lamp && o.on(e.x, e.y, 5)) { c.save(); c.globalAlpha = .12; c.fillStyle = '#fff2b0'; c.beginPath(); c.arc(e.x * TS, e.y * TS, S.lampR * TS, 0, TAU); if (o.low) { c.globalAlpha = .4; c.strokeStyle = '#fff2b0'; c.lineWidth = 1.5; c.stroke(); } else c.fill(); c.restore(); if (o.light) o.light(e.x * TS, e.y * TS, S.lampR * TS * 1.3, [1, .94, .7], .3); }
    const doze = (x, y, d) => { if (!o.on(x, y, 2)) return; if (!G.nofog && !G.teams[0].seen[(y | 0) * G.w + (x | 0)]) return; const X = x * TS, Y = y * TS; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(X + 2, Y + 5, d.r * TS, d.r * TS * .6, 0, 0, TAU); c.fill(); c.save(); c.globalAlpha = .75; o.sprite(c, d, X, Y); c.restore(); c.fillStyle = '#cfd6e4'; c.font = '700 13px sans-serif'; const q = (t * .012 + x) % 1; c.globalAlpha = 1 - q; c.fillText('z', X + 8 + q * 5, Y - 10 - q * 12); c.globalAlpha = 1; };
    for (const s of f.sleep || []) if (!s[3]) doze(s[0], s[1], E[s[2]]);
    if (RTS.S3FAC && G.camp.id === 's3i_2') for (const b of RTS.S3FAC.NAMES) if (!(f.named || {})[b.id]) doze(b.x, b.y, E[b.def]);
    const s = f.slam; if (s) { const X = s.x * TS, Y = s.y * TS, k = 1 - Math.max(0, (s.at - G.tick) / (2 * RTS.HZ)); c.fillStyle = 'rgba(255,50,40,.22)'; c.strokeStyle = '#ff5a48'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, s.r * TS, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,60,40,.4)'; c.beginPath(); c.arc(X, Y, s.r * TS * k, 0, TAU); c.fill(); }
    const h = f.slamHit; if (h && G.tick - h.at < 12) { const k = (G.tick - h.at) / 12; c.strokeStyle = `rgba(255,220,170,${1 - k})`; c.lineWidth = 10 * (1 - k) + 1; c.beginPath(); c.arc(h.x * TS, h.y * TS, h.r * TS * (.7 + k), 0, TAU); c.stroke(); } };

  // 견습 지휘관: 「빛의 원정」 그림을 세워서 그린다(서기 1장 + 달리기 4칸). 작게 줄인 그림을 만들어 두고 찍는다. 그림을 아직 못 받았으면 false
  const small = new Map(); let lowSet = null;
  RTS.drawBill = function (c, d, x, y, e, moving, t, low) { const I = RTS.SP_IMG; if (!I) return false; if (lowSet !== low) { lowSet = low; I.low(low); small.clear(); } const run = moving && I.has(d.bill + '_run'), nm = run ? d.bill + '_run' : d.bill, im = I.get(nm); if (!im) return false; const n = run ? 4 : 1, fr = run ? Math.floor(t / 5) % 4 : 0, key = nm + fr + (low ? 'l' : ''); let s = small.get(key);
    if (!s) { const fw = im.naturalWidth / n, fh = im.naturalHeight, H = low ? 64 : 128, W = Math.ceil(fw / fh * H); s = document.createElement('canvas'); s.width = W; s.height = H; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, fw * fr, 0, fw, fh, 0, 0, W, H); small.set(key, s); }
    const H = 58, W = s.width / s.height * H, f = Math.cos(e.facing || 0) < -.05 ? -1 : 1; c.save(); c.translate(x, y + 12 + (moving ? 0 : Math.sin(t * .08) * .6)); c.scale(f, 1); c.drawImage(s, -W / 2, -H, W, H); c.restore(); return true; };
})();
