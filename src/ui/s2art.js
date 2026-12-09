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
  // ── 지휘관 벨카(2026-12, 철갑회 지도자): 그림자 기사 그림 1.5배 + 은빛 망토·청록 연산핵 빛 ──
  U.hero_i = function (c, p, s) { c.save(); c.scale(1.5, 1.5);
    poly(c, [-6, -7, -15, -10, -18, 0, -15, 10, -6, 7], grad(c, -18, -10, -6, 10, '#eef8ff', '#6f8ea8'), OUT, .9); // 은빛 망토
    U.super_duelist(c, p, s);
    ell(c, -1, -7.5, 3, 2, '#bfe9ff', OUT, .8); ell(c, -1, 7.5, 3, 2, '#bfe9ff', OUT, .8);
    const k = .6 + .4 * Math.sin((s.t || 0) * .2); c.globalAlpha = .55 + .35 * k; dot(c, 1, 0, 2.2, '#e8fbff'); c.globalAlpha = 1; dot(c, 1, 0, 1.1, '#7fe4ff');
    c.restore(); };
  // ── 여왕 세라(2026-12, 포자군락 지도자): 땅굴 독충왕 그림 1.4배 + 보랏빛 날개막·왕관 빛 ──
  U.hero_s = function (c, p, s) { c.save(); c.scale(1.4, 1.4); const f = Math.sin((s.t || 0) * .18) * 1.2;
    poly(c, [-2, -6, -12, -15 - f, -16, -6, -8, -2], 'rgba(214,150,255,.55)', OUT, .7); poly(c, [-2, 6, -12, 15 + f, -16, 6, -8, 2], 'rgba(214,150,255,.55)', OUT, .7); // 날개막
    U.super_venom(c, p, s);
    for (let i = -1; i <= 1; i++) dot(c, 7, i * 2.6, 1, '#ffd6ff');
    const k = .6 + .4 * Math.sin((s.t || 0) * .2); c.globalAlpha = .55 + .35 * k; dot(c, 2, 0, 2.2, '#f6e6ff'); c.globalAlpha = 1; dot(c, 2, 0, 1.1, '#d48cff');
    c.restore(); };
  // 주인공 빛(render.js가 매 프레임 유닛 아래·위에 부른다): 발밑 고리와 빛 번짐. col = 유닛의 glow 색(없으면 금빛)
  const hex = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  RTS.heroGlow = function (c, x, y, r, t, light, col) { const k = .5 + .5 * Math.sin(t * .1), C0 = col || '#ffe28c';
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, r * .3, x, y, r * 2.2); g.addColorStop(0, hex(C0, .28 + .12 * k)); g.addColorStop(1, hex(C0, 0));
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 2.2, r * 1.7, 0, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = hex(C0, .45 + .3 * k); c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y + 2, r * 1.15, r * .8, 0, 0, TAU); c.stroke();
    if (light) { const n = parseInt(C0.slice(1), 16); light(x, y, r * 6, [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255], .55 + .2 * k); } };

  // ── 물 유닛(위에서 본 모습, 물 위에 떠서 조금 흔들린다) ──
  const bob = s => Math.sin((s.t || 0) * .15) * .4;
  // 고속정(2026-12-06): 흰 V자 선체 + 뾰족한 뱃머리 + 팀 색 띠·뱃머리 화살표 + 조타실 + 뒤쪽 쌍발 엔진. 물 위에 떠 있는 테(물에 잠긴 그림자)
  // 크게 키우는 배(수송선 등)는 외곽선이 굵어지지 않게 가는 선 도형을 쓴다
  const THIN = { poly: (c, pts, f, st = OUT, lw = .45) => poly(c, pts, f, st, lw), rr: (c, x, y, w, h, r, f, st = OUT, lw = .45) => rr(c, x, y, w, h, r, f, st, lw), ell: (c, x, y, rx, ry, f, st = OUT, lw = .45, rot = 0) => ell(c, x, y, rx, ry, f, st, lw, rot) };
  const waterline = (c, pts) => { c.save(); c.translate(1.2, 1.4); c.scale(1.06, 1.12); poly(c, pts, 'rgba(8,28,46,.38)', null); c.restore(); };
  U.p_boat = function (c, p, s) { const b = bob(s), H = [16.5, b, 11, -5.6, 2, -6.6, -12, -6.4, -14.5, -5, -14.5, 5, -12, 6.4, 2, 6.6, 11, 5.6];
    waterline(c, H);
    poly(c, H, grad(c, 0, -7, 0, 7, '#ffffff', '#b9c4ce'), OUT, 1.3); // 흰 선체
    poly(c, [14, b, 9.5, -4.2, -11.5, -4.6, -11.5, 4.6, 9.5, 4.2], grad(c, -11, 0, 14, 0, '#c3ccd4', '#e8edf1'), null); // 갑판
    ln(c, [-13.5, -5.9, 1.5, -6.2, 10.6, -5.2, 16, b], p.main, 2.2); ln(c, [-13.5, 5.9, 1.5, 6.2, 10.6, 5.2, 16, b], p.main, 2.2); // 팀 색 뱃전 띠
    poly(c, [15, b, 11.5, -2.6, 12.6, b, 11.5, 2.6], p.main, null); // 뱃머리 화살표
    for (const y of [-2.2, 2.2]) rr(c, -16.4, y - 1.4, 3.4, 2.8, .8, '#2b3139'); // 쌍발 엔진
    rr(c, -8, -3.6, 9, 7.2, 2.4, grad(c, -8, -3.6, 1, 3.6, '#fafcfd', '#9aa6b1')); // 조타실
    poly(c, [1, -3.1, 2.6, -2, 2.6, 2, 1, 3.1, -1.2, 3.1, -1.2, -3.1], '#244a68', 'rgba(0,0,0,.5)', .8); dot(c, .4, -1.6, .7, 'rgba(220,245,255,.8)'); // 앞유리
    rr(c, -6.5, -2.4, 4.2, 4.8, 1.2, p.main, null); // 지붕 팀 색
    ell(c, -4.4, 0, 1.4, 1.4, null, '#ff8a2a', 1.1); // 구명 튜브
    ell(c, 8, 0, 2.5, 2.5, '#3a434e'); ln(c, [8.5, 0, 15, 0], '#151a20', 1.7); // 기관총
    ln(c, [-9, 0, -11.5, 0], '#2a333f', 1); dot(c, -11.6, 0, .9, '#ff5a3c'); // 음파 안테나 마스트
    dot(c, -14, -5, .8, '#ff4a3a'); dot(c, -14, 5, .8, '#5aff7a'); }; // 항해등(좌 빨강·우 초록)
  // 수송선(크기 고속정의 2배, 그림 좌표는 같은 비율): 네모난 선체 + 뱃머리 상륙 경사판 + 넓은 화물 갑판 + 꼬리 함교·굴뚝
  U.p_transport = function (c, p, s) { const { poly, rr, ell } = THIN; const b = bob(s) * .6, H = [14.6, -4.4 + b, 14.6, 4.4 + b, 12, 7, -12.6, 7, -14.6, 5, -14.6, -5, -12.6, -7, 12, -7];
    waterline(c, H);
    poly(c, H, grad(c, 0, -7, 0, 7, '#9aa5b0', '#56616d'), OUT, .6); // 회색 장갑 선체
    for (const y of [-6.2, 6.2]) { ln(c, [-12.4, y, 12, y], p.main, 1.5); for (let x = -11; x < 12; x += 3.2) dot(c, x, y * .9, .35, '#2a3038'); } // 팀 색 띠·리벳
    rr(c, -6.5, -5, 17, 10, 1, '#3b434c'); // 화물 갑판(움푹)
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .5; for (let x = -4.5; x < 10; x += 2.5) { c.beginPath(); c.moveTo(x, -4.6); c.lineTo(x, 4.6); c.stroke(); }
    for (const [x, y] of [[-3.5, -2.4], [.5, -2.4], [4.5, -2.4], [-3.5, 2.4], [.5, 2.4], [4.5, 2.4]]) rr(c, x - 1.3, y - 1.4, 2.6, 2.8, .5, '#6b5a3a', 'rgba(0,0,0,.4)', .4); // 화물 자리 6
    rr(c, 11, -4.6, 3.8, 9.2, .8, grad(c, 11, 0, 15, 0, '#7f8994', '#5b6570')); for (const y of [-3, -1, 1, 3]) ln(c, [11.5, y, 14.3, y], 'rgba(0,0,0,.35)', .5); // 상륙 경사판
    rr(c, -13.6, -5, 6.4, 10, 1.4, grad(c, -13.6, -5, -7, 5, '#d6dce2', '#8a949e')); rr(c, -12.6, -3.6, 4.4, 7.2, 1, p.main, null); // 함교 + 지붕 팀 색
    poly(c, [-7.4, -3, -6.6, -2, -6.6, 2, -7.4, 3], '#244a68', null); // 함교 창
    ell(c, -10.4, 0, 1.6, 1.6, '#2b3139'); dot(c, -10.4, 0, .8, '#555d66'); // 굴뚝
    dot(c, -14, -6, .8, '#ff4a3a'); dot(c, -14, 6, .8, '#5aff7a'); dot(c, 14, 0, .7, '#fff6c8'); // 항해등
    if (s.moving) { c.globalAlpha = .55; ln(c, [15.6, -4.4, 16.6, 0, 15.6, 4.4], '#e6f4ff', 1.2); c.globalAlpha = 1; } }; // 뱃머리 물보라
  U.p_sub = function (c, p, s) { const { poly, rr, ell } = THIN; const H = [15.5, 0, 13, -3.4, -9, -4, -14, -2.4, -14, 2.4, -9, 4, 13, 3.4];
    c.save(); c.globalAlpha = .45; ell(c, 0, 0, 16, 5.4, 'rgba(10,30,50,.6)', null); c.restore(); // 물속 그림자
    poly(c, H, grad(c, 0, -4, 0, 4, '#5c6876', '#1f262e')); ln(c, [-9, 0, 12, 0], p.main, 1.2);
    rr(c, -3, -2, 7, 4, 2, '#36404c'); ln(c, [1, 0, 1, -3.4], '#1a1f26', .8); dot(c, 2.2, 0, .9, '#9fe3ff'); // 함교·잠망경
    poly(c, [-13.4, -2, -17, -5.2, -15.4, 0, -17, 5.2, -13.4, 2], '#2c343f'); for (const y of [-1.6, 1.6]) dot(c, 13.4, y, .6, '#ff9a6a'); }; // 꼬리 날개·어뢰 구멍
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

  // 수송 바지선(철갑회): 두 부력통 위 철판 갑판 + 청록 표시등 + 뒤쪽 제어탑
  U.i_barge = function (c, p, s) { const { poly, rr, ell } = THIN; const b = bob(s) * .5, k = .6 + .4 * Math.sin((s.t || 0) * .3);
    for (const y of [-5.6, 5.6]) { waterline(c, [14, y - 1.8 + b, 14, y + 1.8 + b, -14, y + 1.8, -14, y - 1.8]); rr(c, -14.5, y - 2.2, 29, 4.4, 2.2, grad(c, 0, y - 2.2, 0, y + 2.2, '#8a95a0', '#46505b')); }
    rr(c, -12.5, -6, 25, 12, 1.2, grad(c, -12, -6, 12, 6, '#7c8792', '#4c5662')); // 철판 갑판
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .5; for (let x = -9; x < 12; x += 3) { c.beginPath(); c.moveTo(x, -5.6); c.lineTo(x + 1.5, 5.6); c.stroke(); }
    ln(c, [-12, -6, 12, -6], p.main, 1.4); ln(c, [-12, 6, 12, 6], p.main, 1.4);
    rr(c, -13, -3.4, 5.5, 6.8, 1.2, '#2f3944'); c.globalAlpha = k; dot(c, -10.2, 0, 1.5, '#7ff6ff'); c.globalAlpha = 1; // 제어탑 눈
    for (const x of [-4, 2, 8]) dot(c, x, 0, .9, '#7ff6ff'); rr(c, 12, -4, 2.6, 8, .6, '#5a6470'); }; // 화물 표시등·앞 경사판
  // 운반충(포자군락): 넓은 등껍질에 부대를 품고 노 같은 다리로 헤엄친다
  U.s_carrier = function (c, p, s) { const { poly, rr, ell } = THIN; const k = Math.sin((s.t || 0) * .35) * 2.4;
    for (const sg of [-1, 1]) for (const x of [8, 1, -6]) ln(c, [x, 6.5 * sg, x - 3, (11 + (x === 1 ? -k : k) * .6) * sg], '#3e2a4a', 2.4); // 노 다리
    waterline(c, [14, 0, 10, -7.5, -10, -8, -15, -3, -15, 3, -10, 8, 10, 7.5]);
    ell(c, -1, 0, 14, 8.2, grad(c, -14, -8, 14, 8, p.light, p.dark)); // 등껍질
    for (const [x, y, r] of [[-5, -3, 3], [1, -3.2, 3], [7, -2.4, 2.4], [-5, 3, 3], [1, 3.2, 3], [7, 2.4, 2.4]]) ell(c, x, y, r, r * .8, p.main, 'rgba(30,10,40,.6)', .6); // 품는 주머니 6
    ell(c, 13, 0, 3.4, 3, '#3e2a4a'); dot(c, 14.4, -1.3, .9, '#d9ff6a'); dot(c, 14.4, 1.3, .9, '#d9ff6a'); };
  // 호버크래프트(2026-12-06): 검은 고무 치마 + 갑판 + 뒤쪽 대형 프로펠러 2개(돌아감) + 조종석·포탑. 땅에서도 물에서도 떠 있다
  const fan = (c, x, y, r, s, col) => { ell(c, x, y, r, r, '#20262e', OUT, .6); const a = (s.t || 0) * .9; c.strokeStyle = col; c.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { const q = a + i * 2.094; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q) * r * .85, y + Math.sin(q) * r * .85); c.stroke(); } dot(c, x, y, r * .25, '#8a939c'); ell(c, x, y, r, r, null, '#5c6670', .7); };
  const skirt = (c, w, h) => { c.save(); c.globalAlpha = .45; ell(c, 1.5, 1.8, w + 1.5, h + 1.5, 'rgba(0,0,0,.6)', null); c.restore(); rr(c, -w, -h, w * 2, h * 2, h * .9, '#1b1e23', OUT, .6); }; // 그림자·고무 치마
  U.p_hover = function (c, p, s) { const { poly, rr: R2, ell: E2 } = THIN; skirt(c, 15, 8.6);
    R2(c, -12.5, -6.8, 26, 13.6, 5.5, grad(c, 0, -7, 0, 7, '#e9edf0', '#9aa6b1')); // 갑판
    for (const y of [-6.2, 6.2]) ln(c, [-11, y, 11, y], p.main, 1.3);
    poly(c, [13.5, 0, 9, -4.5, 9, 4.5], p.main, null); // 뱃머리 팀 색
    R2(c, -2, -3.6, 8, 7.2, 2.4, grad(c, -2, -3.6, 6, 3.6, '#fafcfd', '#8d99a4')); poly(c, [6, -3, 7.5, -1.8, 7.5, 1.8, 6, 3], '#244a68', null); // 조종석
    E2(c, -4.5, 0, 2.6, 2.6, '#3a434e'); ln(c, [-4, 0, 3, 0], '#151a20', 1.4); // 포탑(조종석 뒤)
    fan(c, -11.5, -3.6, 3.3, s, 'rgba(200,210,220,.85)'); fan(c, -11.5, 3.6, 3.3, s, 'rgba(200,210,220,.85)');
    ln(c, [-15.2, -7.5, -15.2, 7.5], '#2b3139', 1.2); dot(c, 12, -5, .7, '#ff4a3a'); dot(c, 12, 5, .7, '#5aff7a'); };
  U.i_hover = function (c, p, s) { const { poly, rr: R2, ell: E2 } = THIN, k = .6 + .4 * Math.sin((s.t || 0) * .3); skirt(c, 14.5, 9);
    R2(c, -12, -7.2, 25, 14.4, 3, grad(c, -12, -7, 13, 7, '#a9b4bf', '#4d5864')); // 철판 몸체
    c.globalAlpha = .6 + .4 * k; ell(c, 0, 0, 13.6, 8.2, null, '#7ff6ff', .8); c.globalAlpha = 1; // 부양 고리
    ln(c, [-10, 0, 11, 0], p.main, 1.6); E2(c, 3, 0, 3.4, 3.4, '#2f3944'); dot(c, 3, 0, 1.6, '#7ff6ff'); ln(c, [4, 0, 14, 0], '#1d232c', 1.4); // 포탑
    fan(c, -10, -4, 3, s, 'rgba(127,246,255,.8)'); fan(c, -10, 4, 3, s, 'rgba(127,246,255,.8)'); };
  U.s_hover = function (c, p, s) { const { poly, ell: E2 } = THIN, k = Math.sin((s.t || 0) * .3) * 1.6; // 가오리처럼 넓적한 몸, 물결치는 날개
    c.save(); c.globalAlpha = .45; ell(c, 1.5, 2, 15, 10, 'rgba(0,0,0,.6)', null); c.restore();
    poly(c, [14, 0, 6, -5, -2, -12 - k, -8, -9, -14, -2, -18, 0, -14, 2, -8, 9, -2, 12 + k, 6, 5], grad(c, -14, -10, 14, 10, p.light, p.dark));
    E2(c, 1, 0, 7, 4.2, p.main, 'rgba(30,10,40,.6)'); for (const y of [-1.6, 1.6]) dot(c, 11.5, y, 1, '#d9ff6a'); ln(c, [-14, 0, -19, 0], '#3e2a4a', 1.4);
    for (const [x, y] of [[-4, -6], [-4, 6], [2, -3], [2, 3]]) dot(c, x, y, 1.1, 'rgba(217,255,106,.6)'); };
  // 방어막(water.js hshield): 둘레 5칸 반투명 돔. render.js가 유닛 아래에서 부른다
  RTS.drawShield = function (c, x, y, R, t, left) { const k = .5 + .5 * Math.sin(t * .2), fade = Math.min(1, left / 20);
    c.save(); c.globalAlpha = fade; const g = c.createRadialGradient(x, y, R * .55, x, y, R); g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(.85, `rgba(120,220,255,${.10 + .06 * k})`); g.addColorStop(1, `rgba(170,240,255,${.35 + .2 * k})`);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R, R * .78, 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(190,245,255,${.5 + .3 * k})`; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(190,245,255,.25)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, y, R * i / 4, R * .78 * i / 4, 0, 0, TAU); c.stroke(); } c.restore(); };
  // 물 유닛 크기(2026-12-06): 유닛 그림은 px 그대로 그려지므로(render.js가 늘리지 않는다) 몸집(r)에 맞춰 키운다. 수송선은 고속정의 2배
  for (const [id, k] of [['p_boat', 1.7], ['p_transport', 3.6], ['p_sub', 2], ['i_skiff', 1.9], ['i_barge', 3.5], ['i_eel', 1.65], ['s_swimmer', 2.2], ['s_carrier', 3.3], ['s_lurker', 2.5], ['p_hover', 2.6], ['i_hover', 2.6], ['s_hover', 2.5]]) {
    const f = U[id]; U[id] = function (c, p, s) { c.save(); c.scale(k, k); f(c, p, Object.assign({}, s, { lw: 1 / k })); c.restore(); }; }
  for (const id of ['p_hover', 'i_hover', 's_hover']) { const f /* 분리 반쪽: 키운 그림의 0.68배 */ = U[id]; U[id + '_h'] = function (c, p, s) { c.save(); c.scale(.68, .68); f(c, p, s); c.restore(); }; }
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
