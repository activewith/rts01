// s2art.js — 광맥전선2 그림(화면 전용, 2026-12): 주인공 한별, 조선소 3종, 봉인석, 차원문, 물결 반짝임.
// 유닛 그림은 models/*.js, 건물 그림 규칙은 build3d.js(바닥판 (0,0)~(w,d), 높이는 화면 위쪽)와 같다.
(function () {
  const B = RTS.B3H, TAU = Math.PI * 2, OUT = 'rgba(6,8,14,.82)';
  const path = (c, pts) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
  const poly = (c, pts, fill, stroke = OUT, lw = 1.2) => { path(c, pts); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const rr = (c, x, y, w, h, r, fill, stroke = OUT, lw = 1.2) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const ell = (c, x, y, rx, ry, fill, stroke = OUT, lw = 1.2, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const ln = (c, pts, col, lw = 1, cap = 'round') => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = cap; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); c.lineCap = 'butt'; };
  const grad = (c, x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  RTS.UH = { poly, rr, ell, dot, ln, grad, OUT }; // s3art.js도 쓰는 평면 도형
  const GOLD2 = '#c98a1c';
  // 주인공 빛(render.js가 매 프레임 유닛 아래·위에 부른다): 발밑 고리와 빛 번짐. col = 유닛의 glow 색(없으면 금빛)
  const hex = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  RTS.heroGlow = function (c, x, y, r, t, light, col) { const k = .5 + .5 * Math.sin(t * .1), C0 = col || '#ffe28c';
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, r * .3, x, y, r * 2.2); g.addColorStop(0, hex(C0, .28 + .12 * k)); g.addColorStop(1, hex(C0, 0));
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 2.2, r * 1.7, 0, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = hex(C0, .45 + .3 * k); c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y + 2, r * 1.15, r * .8, 0, 0, TAU); c.stroke();
    if (light) { const n = parseInt(C0.slice(1), 16); light(x, y, r * 6, [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255], .55 + .2 * k); } };

  // 방어막(water.js hshield): 둘레 5칸 반투명 돔. render.js가 유닛 아래에서 부른다
  RTS.drawShield = function (c, x, y, R, t, left) { const k = .5 + .5 * Math.sin(t * .2), fade = Math.min(1, left / 20);
    c.save(); c.globalAlpha = fade; const g = c.createRadialGradient(x, y, R * .55, x, y, R); g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(.85, `rgba(120,220,255,${.10 + .06 * k})`); g.addColorStop(1, `rgba(170,240,255,${.35 + .2 * k})`);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R, R * .78, 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(190,245,255,${.5 + .3 * k})`; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(190,245,255,.25)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, y, R * i / 4, R * .78 * i / 4, 0, 0, TAU); c.stroke(); } c.restore(); };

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

  // 잿빛 조각(2026-12): 차원문을 따라 넘어온 잿빛 결정 무리. 회색 결정 + 어두운 연기 같은 빛
  A.n_shard = { H: 50, tex: false, base(c, w, d, P, s) { c.fillStyle = 'rgba(40,40,48,.4)'; c.beginPath(); c.ellipse(w / 2, d * .62, w * .48, d * .34, 0, 0, TAU); c.fill();
      B.cone(c, w * .32, d * .66, 5, 5, 22, '#5d6068'); B.cone(c, w * .7, d * .6, 5, 5, 26, '#6a6d76'); B.cone(c, w / 2, d * .62, 7, 7, 40, '#8a8d96'); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .11); B.glow(c, w / 2, d * .62 - 28, 14 + k * 5, '#a8aab8', .35 + .25 * k);
      for (let i = 0; i < 3; i++) { const a = s.t * .04 + i * 2.09, x = w / 2 + Math.cos(a) * 12, y = d * .62 - 18 - ((s.t * .4 + i * 9) % 26); c.fillStyle = 'rgba(70,70,80,.55)'; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); } } };
  A.n_spire = { H: 96, tex: false, base(c, w, d, P, s) { c.fillStyle = 'rgba(30,30,38,.45)'; c.beginPath(); c.ellipse(w / 2, d * .62, w * .5, d * .36, 0, 0, TAU); c.fill();
      B.hexPrism(c, w / 2, d * .62, 14, 0, 10, '#3a3a44'); for (const [dx, h] of [[-.28, 40], [.3, 46], [-.12, 58], [.14, 52]]) B.cone(c, w / 2 + dx * w, d * .6, 5, 5, h, '#6c6e78'); B.cone(c, w / 2, d * .62, 9, 9, 88, '#9a9ca6'); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .09); B.glow(c, w / 2, d * .62 - 80, 20 + k * 8, '#b8b8c8', .45 + .3 * k); (s.glow || (() => {}))(w / 2, d * .62 - 70, 70, '#9090a8', .4 + .2 * k);
      for (let i = 0; i < 5; i++) { const a = s.t * .03 + i * 1.26, x = w / 2 + Math.cos(a) * 18, y = d * .62 - 30 - ((s.t * .5 + i * 13) % 60); c.fillStyle = 'rgba(60,60,72,.5)'; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); } } };

  // 2부·3부(2026-12, s2arc23.js): 잿빛 바다심장(맥동하는 덩어리 + 잿빛 산호 가시), 잿빛 군주(거대한 잿빛 왕관 결정), 첫 빛 제단(돌 단 + 하얀 빛기둥)
  A.n_seaheart = { H: 84, tex: false, base(c, w, d, P, s) { c.fillStyle = 'rgba(20,40,48,.45)'; c.beginPath(); c.ellipse(w / 2, d * .62, w * .5, d * .38, 0, 0, TAU); c.fill();
      for (const [dx, h] of [[-.34, 30], [.36, 34], [-.2, 44], [.22, 40], [0, 26]]) B.cone(c, w / 2 + dx * w, d * .66, 4, 4, h, '#5f747a');
      B.dome(c, w / 2, d * .6, w * .3, 4, '#4a5a62'); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .16); B.glow(c, w / 2, d * .6 - 22, 18 + k * 10, '#9fd8e0', .35 + .3 * k); (s.glow || (() => {}))(w / 2, d * .6 - 20, 80, '#7fb8c8', .35 + .25 * k);
      for (let i = 0; i < 4; i++) { const a = s.t * .04 + i * 1.57, x = w / 2 + Math.cos(a) * w * .22, y = d * .6 - 10 + Math.sin(a) * 5 - ((s.t * .3 + i * 7) % 30); c.fillStyle = 'rgba(160,200,210,.45)'; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); } } };
  A.n_lord = { H: 120, tex: false, base(c, w, d, P, s) { c.fillStyle = 'rgba(24,24,30,.5)'; c.beginPath(); c.ellipse(w / 2, d * .62, w * .52, d * .38, 0, 0, TAU); c.fill();
      B.hexPrism(c, w / 2, d * .62, w * .26, 0, 14, '#2e2e38'); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; B.cone(c, w / 2 + Math.cos(a) * w * .26, d * .6 + Math.sin(a) * d * .2, 5, 5, 46 + (i % 3) * 12, '#6c6e7a'); }
      B.cone(c, w / 2, d * .62, 12, 12, 112, '#a4a6b2'); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .07); B.glow(c, w / 2, d * .62 - 100, 26 + k * 12, '#c8c8d8', .45 + .3 * k); (s.glow || (() => {}))(w / 2, d * .62 - 80, 110, '#8a8aa8', .45 + .2 * k);
      for (let i = 0; i < 6; i++) { const a = s.t * .025 + i * 1.05, x = w / 2 + Math.cos(a) * w * .34, y = d * .62 - 20 - ((s.t * .45 + i * 15) % 80); c.fillStyle = 'rgba(50,50,62,.55)'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } } };
  A.n_altar = { H: 70, tex: false, base(c, w, d, P, s) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(w / 2, d * .64, w * .5, d * .36, 0, 0, TAU); c.fill();
      B.box(c, w * .1, d * .2, w * .8, d * .7, 0, 8, '#9c9480'); B.box(c, w * .24, d * .32, w * .52, d * .46, 8, 8, '#b8b09a'); B.hexPrism(c, w / 2, d * .56, 6, 16, 10, P.main); },
    live(c, w, d, P, s) { const k = .5 + .5 * Math.sin(s.t * .1); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, d * .56 - 90, 0, d * .56 - 26);
      g.addColorStop(0, 'rgba(255,250,220,0)'); g.addColorStop(1, `rgba(255,244,200,${.35 + .25 * k})`); c.fillStyle = g; c.fillRect(w / 2 - 5, d * .56 - 90, 10, 64); c.restore();
      B.glow(c, w / 2, d * .56 - 30, 14 + k * 6, '#fff1b8', .55 + .3 * k); (s.glow || (() => {}))(w / 2, d * .56 - 30, 70, '#ffe9a0', .5 + .3 * k); } };

  // 등대(2026-12-06, 3장 표식): 돌 받침 + 흰·빨강 줄무늬 탑 + 돌아가는 불빛. 화면 장식(통행 무관)
  function lighthouse(c, X, Y, t, light) { const H = 70;
    c.save(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X + 16, Y + 6, 26, 9, 0, 0, TAU); c.fill(); // 그림자
    c.fillStyle = '#463e54'; c.beginPath(); c.ellipse(X, Y, 16, 7, 0, 0, TAU); c.fill(); c.fillRect(X - 16, Y - 8, 32, 8); c.fillStyle = '#6a6080'; c.beginPath(); c.ellipse(X, Y - 8, 16, 7, 0, 0, TAU); c.fill(); // 돌 받침
    for (let k = 0; k < 4; k++) { const y0 = Y - 8 - k * 14, w0 = 11 - k * 1.3, w1 = 11 - (k + 1) * 1.3; c.fillStyle = k % 2 ? '#d8404a' : '#f2eee6';
      c.beginPath(); c.moveTo(X - w0, y0); c.lineTo(X - w1, y0 - 14); c.lineTo(X + w1, y0 - 14); c.lineTo(X + w0, y0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(X + w0 * .35, y0); c.lineTo(X + w1 * .35, y0 - 14); c.lineTo(X + w1, y0 - 14); c.lineTo(X + w0, y0); c.closePath(); c.fill(); }
    const top = Y - 8 - 56; c.fillStyle = '#2a2a34'; c.fillRect(X - 9, top - 3, 18, 4); c.fillStyle = '#fff2b0'; c.fillRect(X - 6, top - 13, 12, 10); c.fillStyle = '#3a3440'; c.beginPath(); c.moveTo(X - 8, top - 13); c.lineTo(X, top - 22); c.lineTo(X + 8, top - 13); c.closePath(); c.fill();
    const a = t * .05; c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(X, top - 8, 2, X, top - 8, 150); g.addColorStop(0, 'rgba(255,240,170,.5)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(X, top - 8); c.arc(X, top - 8, 150, a - .16, a + .16); c.closePath(); c.fill(); c.beginPath(); c.moveTo(X, top - 8); c.arc(X, top - 8, 110, a + Math.PI - .14, a + Math.PI + .14); c.closePath(); c.fill();
    c.restore(); if (light) light(X, top - 8, 120, [1, .93, .6], .6); }
  // ── 차원문: 미션 깃발(G.camp.flags.portal)과 '차원문' 표식 자리. 땅 위(조명을 받는 층)에 그린다 ──
  RTS.drawPortals = function (c, G, t, light) { if (!G.camp) return; const list = []; if (G.camp.flags.portal) list.push(G.camp.flags.portal);
    for (const q of RTS.campMarks(G)) { if (/차원문/.test(q.label || '')) list.push([q.x, q.y]); else if (/등대/.test(q.label || '') && RTS.onScreenPx(q.x, q.y)) lighthouse(c, q.x * 32, q.y * 32, t, light); }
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
