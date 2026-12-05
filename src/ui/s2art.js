// s2art.js — 광맥전선2 그림(화면 전용, 2026-12): 주인공 한별, 물 유닛 6종, 조선소 3종, 봉인석, 차원문, 물결 반짝임.
// 유닛 그림 규칙은 unitart.js(원점 = 몸 중심, +x 앞쪽, px), 건물은 build3d.js(바닥판 (0,0)~(w,d), 높이는 화면 위쪽)와 같다.
(function () {
  const U = RTS.art.units, H = RTS.UH, B = RTS.B3H, TAU = Math.PI * 2, { poly, rr, ell, dot, ln, grad, OUT } = H;
  const GOLD = '#ffd968', GOLD2 = '#c98a1c';
  // ── 주인공 한별: 슈퍼솔져 그림 1.5배 + 금빛 망토·어깨·가슴 빛 ──
  U.hero = function (c, p, s) { c.save(); c.scale(1.5, 1.5);
    poly(c, [-6, -7, -15, -9, -17, 0, -15, 9, -6, 7], grad(c, -17, -9, -6, 9, '#fff1b0', GOLD2), OUT, .9); // 망토
    U.super_commando(c, p, s);
    ell(c, -1, -7.5, 3.2, 2.2, GOLD, OUT, .8); ell(c, -1, 7.5, 3.2, 2.2, GOLD, OUT, .8); // 금빛 어깨
    const k = .6 + .4 * Math.sin((s.t || 0) * .2); c.globalAlpha = .55 + .35 * k; dot(c, 1, 0, 2.2, '#fffbe0'); c.globalAlpha = 1; dot(c, 1, 0, 1.1, '#ffe27a'); // 가슴 빛
    c.restore(); };
  // 주인공 빛(render.js가 매 프레임 유닛 아래·위에 부른다): 발밑 금빛 고리와 빛 번짐
  RTS.heroGlow = function (c, x, y, r, t, light) { const k = .5 + .5 * Math.sin(t * .1);
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, r * .3, x, y, r * 2.2); g.addColorStop(0, `rgba(255,226,140,${.28 + .12 * k})`); g.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 2.2, r * 1.7, 0, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = `rgba(255,230,150,${.45 + .3 * k})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y + 2, r * 1.15, r * .8, 0, 0, TAU); c.stroke();
    if (light) light(x, y, r * 6, [1, .86, .5], .55 + .2 * k); };

  // ── 물 유닛(위에서 본 모습, 물 위에 떠서 조금 흔들린다) ──
  const bob = s => Math.sin((s.t || 0) * .15) * .4;
  U.p_boat = function (c, p, s) { const b = bob(s);
    poly(c, [16, 0 + b, 9, -6.5, -12, -6, -14, -3, -14, 3, -12, 6, 9, 6.5], grad(c, 0, -7, 0, 7, '#c9d3dc', '#6f7c89')); // 선체
    poly(c, [14, 0 + b, 8, -4.6, -10, -4.4, -10, 4.4, 8, 4.6], '#8e9aa6', null); ln(c, [-12, -5.2, 10, -5.6], p.main, 1.6); ln(c, [-12, 5.2, 10, 5.6], p.main, 1.6); // 팀 색 띠
    rr(c, -6, -3.4, 8, 6.8, 1.5, p.dark); rr(c, -4.5, -2.4, 4, 4.8, 1, '#9fe3ff', null); // 조타실 유리
    ell(c, 8, 0, 2.6, 2.6, '#454f5c'); ln(c, [8, 0, 15, 0], '#1d232c', 1.8); // 기관총
    dot(c, -13, 0, 1.3, '#ffcf6a'); // 꼬리 등
    ln(c, [-3, -3.2, -1, -6, 1, -3.2], '#2a333f', .9); }; // 음파 안테나
  U.p_sub = function (c, p, s) { poly(c, [15, 0, 12, -3.6, -10, -4, -15, -2, -15, 2, -10, 4, 12, 3.6], grad(c, 0, -4, 0, 4, '#56606e', '#232a33'));
    ln(c, [-10, 0, 12, 0], p.main, 1.2); rr(c, -3, -2.2, 7, 4.4, 2, '#3a434f'); dot(c, 2, 0, 1, '#9fe3ff'); // 함교
    poly(c, [-14, -2, -18, -5, -16, 0, -18, 5, -14, 2], '#2c343f'); dot(c, 14, 0, .9, '#ff9a6a'); };
  U.i_skiff = function (c, p, s) { const k = .6 + .4 * Math.sin((s.t || 0) * .3);
    rr(c, -12, -8, 24, 4, 2, '#7d8792'); rr(c, -12, 4, 24, 4, 2, '#7d8792'); // 쌍동선
    poly(c, [12, 0, 4, -5, -8, -5, -11, 0, -8, 5, 4, 5], grad(c, -11, -5, 12, 5, '#a9b4bf', '#4d5864')); ln(c, [-8, 0, 8, 0], p.main, 2);
    ell(c, 2, 0, 3, 3, '#2f3944'); c.globalAlpha = k; dot(c, 2, 0, 1.6, '#7ff6ff'); c.globalAlpha = 1; ln(c, [3, 0, 13, 0], '#1d232c', 1.4); dot(c, -12, -6, 1.1, '#7ff6ff'); dot(c, -12, 6, 1.1, '#7ff6ff'); };
  U.i_eel = function (c, p, s) { const w = Math.sin((s.t || 0) * .25);
    for (let i = 3; i >= 0; i--) { const x = 8 - i * 6, y = Math.sin(i * 1.1 + (s.t || 0) * .25) * 2.2; ell(c, x, y, 4.2 - i * .4, 3.4 - i * .3, i ? '#4a5560' : '#6b7682'); if (!i) { ln(c, [x + 2, y - 1.5, x + 7, y - 2 - w], p.main, 1.2); ln(c, [x + 2, y + 1.5, x + 7, y + 2 + w], p.main, 1.2); dot(c, x + 2.5, y, 1, '#7ff6ff'); } }
    poly(c, [-14, Math.sin(3.3 + (s.t || 0) * .25) * 2.2, -19, -4, -18, 4], p.dark); };
  U.s_swimmer = function (c, p, s) { const k = Math.sin((s.t || 0) * .5) * 3;
    for (const sg of [-1, 1]) { ln(c, [2, 4 * sg, -2, (11 + k * sg) * sg * sg * sg], '#3e2a4a', 2.2); ln(c, [-4, 4 * sg, -9, (9 - k * sg) * sg * sg * sg], '#3e2a4a', 2.2); } // 헤엄 다리
    ell(c, 0, 0, 10, 6, grad(c, -10, -6, 10, 6, p.light, p.dark)); ell(c, -1, 0, 6, 3.6, p.main, null); ell(c, 8, 0, 3.5, 3.2, '#3e2a4a'); dot(c, 9.5, -1.4, .9, '#d9ff6a'); dot(c, 9.5, 1.4, .9, '#d9ff6a'); };
  U.s_lurker = function (c, p, s) { const k = (s.t || 0) * .2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.sin(k + i) * .2; ln(c, [Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a) * 13, Math.sin(a) * 13], '#3a2440', 2); }
    ell(c, 0, 0, 8, 7.5, grad(c, -8, -8, 8, 8, p.main, '#2a1630')); dot(c, 3, 0, 2, '#d9ff6a'); dot(c, 3, 0, 1, '#2a1630'); };

  // ── 원시 지구 적응: 개척단 보병·공병 위장(덧그림). unitart의 몸통(base)에 잎사귀 위장 무늬 ──
  const L = RTS.art.live || {};
  if (L.trooper) { const b0 = L.trooper.base; L.trooper.base = function (c, p, s) { b0(c, p, s); if (!s.primal) return; c.save(); c.globalAlpha = .55;
    for (const [x, y, r] of [[-3, -4, 2.2], [1, 5, 2], [-5, 3, 1.8], [3, -6, 1.6]]) ell(c, x, y, r * 1.4, r * .8, '#3f6a2c', null, 1, x * .3); c.restore(); ln(c, [-2.5, -4, 4, -4.5], '#4e7a34', 1.4); }; }
  if (L.worker) { const b0 = L.worker.base; L.worker.base = function (c, p, s) { b0(c, p, s); if (!s.primal) return; ln(c, [-1.4, -3.6, 5.4, -3.6], '#4e7a34', 1.6); dot(c, -1, 3, 1.6, '#3f6a2c'); }; }

  // ── 건물(3/4 시점) ──
  const A = RTS.BUILD3D;
  A.p_dock = { H: 46, base(c, w, d, P, s) { const m = s.m || {}; B.box(c, 2, 4, w - 4, d - 6, 0, 8, '#6d7480'); // 콘크리트 부두
      B.box(c, 6, 8, w * .5, d * .55, 8, 22, '#8a929e'); c.fillStyle = P.main; c.fillRect(6, 8 + d * .55 - 8 - 22 + 2, w * .5, 3); // 정비고
      B.win(c, s, 10, 8 + d * .55 - 30 + 8, 6, 5, '#ffd27a'); B.win(c, s, 19, 8 + d * .55 - 30 + 8, 6, 5, '#ffd27a');
      B.box(c, w - 18, 10, 6, 6, 8, 30, '#c98a2c'); c.strokeStyle = '#c98a2c'; c.lineWidth = 3; c.beginPath(); c.moveTo(w - 15, 10 - 38); c.lineTo(w - 40, 10 - 30); c.stroke(); // 기중기
      c.strokeStyle = '#222'; c.lineWidth = 1; c.beginPath(); c.moveTo(w - 38, 10 - 30); c.lineTo(w - 38, 10 - 14); c.stroke();
      for (let x = 8; x < w - 6; x += 12) { c.fillStyle = '#3a3f46'; c.fillRect(x, d - 4, 3, 5); } },
    live(c, w, d, P, s) { B.lamp(c, s, w - 15, 10 - 39, '#ff5a3c', 40); if (s.busy && s.t % 20 === 0) (s.emit || (() => {}))('steam', w * .3, 8); } };
  A.i_dock = { H: 40, base(c, w, d, P, s) { B.box(c, 2, 6, w - 4, d - 8, 0, 6, '#59626c'); // 금속 진수대
      for (const x of [8, w - 16]) B.box(c, x, 10, 8, d - 18, 6, 18, '#7b8691'); B.box(c, 8, 10, w - 16, 8, 24, 5, '#9aa6b2'); c.fillStyle = P.main; c.fillRect(8, 10 - 29 + 8, w - 16, 2);
      B.cyl(c, w / 2, d * .62, 7, 6, 10, '#3d4650'); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .2); B.glow(c, w / 2, d * .62 - 18, 10, '#7ff6ff', .4 + .3 * k); (s.glow || (() => {}))(w / 2, d * .62 - 18, 40, '#7ff6ff', .4); } };
  A.s_dock = { H: 28, tex: false, base(c, w, d, P, s) { B.blob(c, w / 2, d * .55, w * .46, d * .4, '#4a2e52', 2, 6); // 산란못: 살덩이 둑 + 못
      c.fillStyle = '#1f4a52'; c.beginPath(); c.ellipse(w / 2, d * .55 - 4, w * .32, d * .25, 0, 0, TAU); c.fill(); c.strokeStyle = '#6a3a74'; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.blob(c, w / 2 + Math.cos(a) * w * .38, d * .55 + Math.sin(a) * d * .3, 4, 3, P.main, 4, 0); } },
    live(c, w, d, P, s) { const k = Math.sin(s.t * .12); for (let i = 0; i < 3; i++) { const a = s.t * .03 + i * 2.1; c.fillStyle = 'rgba(190,255,120,.55)'; c.beginPath(); c.arc(w / 2 + Math.cos(a) * w * .18, d * .55 - 4 + Math.sin(a) * d * .12, 1.6 + k * .5, 0, TAU); c.fill(); }
      (s.glow || (() => {}))(w / 2, d * .55 - 4, 30, '#b8ff6a', .25); } };
  A.n_seal = { H: 58, tex: false, base(c, w, d, P, s) { c.fillStyle = 'rgba(80,40,120,.35)'; c.beginPath(); c.ellipse(w / 2, d * .62, w * .48, d * .34, 0, 0, TAU); c.fill();
      B.hexPrism(c, w / 2, d * .62, 10, 0, 8, '#3a2a58'); B.cone(c, w / 2, d * .62, 7, 8, 40, '#8a5cd8'); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .15); B.glow(c, w / 2, d * .62 - 30, 16 + k * 6, '#c08cff', .5 + .3 * k); (s.glow || (() => {}))(w / 2, d * .62 - 30, 60, '#b07cff', .6 + .3 * k);
      for (let i = 0; i < 3; i++) { const a = s.t * .05 + i * 2.09, x = w / 2 + Math.cos(a) * 14, y = d * .62 - 24 + Math.sin(a) * 6; c.fillStyle = '#e6d2ff'; c.fillRect(x - 1, y - 1, 2, 2); } } };

  // ── 차원문: 미션 깃발(G.camp.flags.portal)과 '차원문' 표식 자리. 땅 위(조명을 받는 층)에 그린다 ──
  RTS.drawPortals = function (c, G, t, light) { if (!G.camp) return; const list = []; if (G.camp.flags.portal) list.push(G.camp.flags.portal);
    for (const q of RTS.campMarks(G)) if (/차원문/.test(q.label || '')) list.push([q.x, q.y]);
    const open = G.camp.flags.portalAt !== undefined ? Math.min(1, (G.tick - G.camp.flags.portalAt) / 50) : 1; // 열리는 장면: 2.5초 동안 커진다
    for (const [px, py] of list) { if (!RTS.onScreenPx(px, py)) continue; const X = px * 32, Y = py * 32, R = 46 * (G.camp.flags.portal && px === G.camp.flags.portal[0] && py === G.camp.flags.portal[1] ? .15 + .85 * open * open * (3 - 2 * open) : 1);
      if (open < 1 && G.camp.flags.portal && px === G.camp.flags.portal[0]) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(230,200,255,${.6 * (1 - open)})`; c.lineWidth = 6; c.beginPath(); c.ellipse(X, Y, 40 + open * 260, (40 + open * 260) * .72, 0, 0, TAU); c.stroke(); c.restore(); } // 퍼지는 빛 고리
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(X, Y, 4, X, Y, R * 1.4); g.addColorStop(0, 'rgba(225,200,255,.55)'); g.addColorStop(.35, 'rgba(140,80,240,.42)'); g.addColorStop(1, 'rgba(60,20,120,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(X, Y, R * 1.4, R * 1.05, 0, 0, TAU); c.fill();
      for (let i = 0; i < 4; i++) { const a0 = t * .04 * (i % 2 ? -1 : 1) + i * 1.6; c.strokeStyle = i % 2 ? 'rgba(130,240,255,.55)' : 'rgba(210,150,255,.6)'; c.lineWidth = 3 - i * .5; c.beginPath(); c.ellipse(X, Y, R * (.45 + i * .17), R * (.32 + i * .12), 0, a0, a0 + 4.2); c.stroke(); }
      for (let i = 0; i < 10; i++) { const a = t * .03 + i * .63, rr0 = R * (.3 + ((t * .01 + i * .17) % 1)); c.fillStyle = 'rgba(240,230,255,.8)'; c.fillRect(X + Math.cos(a) * rr0, Y + Math.sin(a) * rr0 * .72, 2, 2); }
      c.restore(); if (light) light(X, Y, 150, [.6, .4, 1], .45); } };
  // ── 물결 반짝임(고급 그래픽): 화면 안 물 칸에 천천히 움직이는 밝은 결. 지형 그림 위, 유닛 아래 ──
  RTS.drawWater = function (c, G, t, cam, vw, vh) { if (!G.water) return; const x0 = Math.max(0, cam.x / 32 | 0), y0 = Math.max(0, cam.y / 32 | 0), x1 = Math.min(G.w - 1, (cam.x + vw) / 32 | 0), y1 = Math.min(G.h - 1, (cam.y + vh) / 32 | 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = G.tiles[y * G.w + x]; if (v !== 4 && v !== 5) continue; const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (h % 3) continue; const ph = (t * .03 + (h % 628) / 100) % TAU, k = Math.max(0, Math.sin(ph)); if (k < .2) continue;
      const px = x * 32 + (h >> 4) % 24 + 4 + Math.cos(t * .01 + h) * 3, py = y * 32 + (h >> 9) % 24 + 4;
      c.strokeStyle = v === 4 ? `rgba(150,210,255,${.16 * k})` : `rgba(200,240,230,${.2 * k})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px - 5, py); c.quadraticCurveTo(px, py - 2, px + 5, py); c.stroke(); }
    c.restore(); };
  // 배가 움직이면 꼬리에 물결 자국
  RTS.wake = function (c, x, y, a, r, t) { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = 'rgba(220,240,255,.35)'; c.lineWidth = 1.4;
    for (let i = 1; i <= 3; i++) { const o = (t * .6 + i * 8) % 24; c.globalAlpha = 1 - o / 24; c.beginPath(); c.moveTo(-r - o, -r * .5 - o * .4); c.lineTo(-r * .6, 0); c.lineTo(-r - o, r * .5 + o * .4); c.stroke(); } c.restore(); };
})();
