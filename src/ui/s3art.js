// s3art.js — 시즌 3 「빛의 대지」 그림(화면 전용, 2026-12-16, season3.js): 파수꾼·수호 파수꾼·첫 기록(유닛), 빛 탑(건물).
// 유닛 규칙은 unitart.js와 같다(원점 = 몸 중심, +x 앞쪽, px). 파수꾼은 회청색 돌 + 청록 룬 빛. 팀 색은 어깨 띠에만.
(function () {
  const U = RTS.art.units, { poly, rr, ell, dot, ln, grad, OUT } = RTS.UH, TAU = Math.PI * 2, B = RTS.B3H;
  const STONE = ['#8a93a0', '#545c68', '#3a4048'], RUNE = '#6ff2e0';
  const pulse = (s, sp) => .55 + .45 * Math.sin((s.t || 0) * (sp || .12));
  const step = (s, a) => (s.moving ? Math.sin((s.t || 0) * .5) * a : 0);
  // 돌 판 하나(모서리 깎은 사각)
  const slab = (c, x, y, w, h, col) => poly(c, [x - w, y - h * .7, x - w * .7, y - h, x + w * .7, y - h, x + w, y - h * .7, x + w, y + h * .7, x + w * .7, y + h, x - w * .7, y + h, x - w, y + h * .7], col, OUT, 1);
  // 파수꾼: 둥근 돌 몸통 + 두 팔 돌덩이 + 머리의 룬 눈. 쏠 때 눈이 밝아진다
  U.g_sentry = function (c, p, s) { const k = step(s, 2), f = s.firing ? 1 : pulse(s);
    for (const b of [-1, 1]) slab(c, -1 + k * b, 6.6 * b, 3.2, 2.2, STONE[1]); // 발
    slab(c, -1, 0, 7, 6.4, grad(c, -7, -6, 6, 6, STONE[0], STONE[2]));
    ln(c, [-5, -4, 3, -4], p.main, 1.2); ln(c, [-5, 4, 3, 4], p.main, 1.2); // 어깨 띠(팀 색)
    for (const b of [-1, 1]) ell(c, 3 - k * b * .5, 7.6 * b, 2.8, 2.4, STONE[0], OUT, 1); // 팔
    ell(c, 4, 0, 3.6, 3.4, STONE[1], OUT, 1); c.globalAlpha = f; ell(c, 5.2, 0, 1.6, 2.2, RUNE, null); c.globalAlpha = 1; // 머리와 룬 눈
    for (let i = 0; i < 3; i++) dot(c, -4 + i * 2.2, 0, .7, 'rgba(111,242,224,' + (.35 + .3 * f) + ')'); };
  // 수호 파수꾼: 큰 몸통 + 앞쪽의 커다란 돌 방패. 방패에 룬 고리
  U.g_warden = function (c, p, s) { const k = step(s, 3), f = pulse(s, .09);
    for (const b of [-1, 1]) slab(c, -3 + k * b, 10 * b, 4.6, 3, STONE[2]);
    slab(c, -3, 0, 11, 10, grad(c, -12, -10, 8, 10, STONE[0], STONE[2])); ln(c, [-10, -7, 4, -7], p.main, 1.6); ln(c, [-10, 7, 4, 7], p.main, 1.6);
    for (let i = 0; i < 4; i++) ln(c, [-9 + i * 4, -6, -9 + i * 4, 6], 'rgba(0,0,0,.25)', .8);
    ell(c, 3, 0, 4.6, 4.4, STONE[1], OUT, 1); dot(c, 5, -1.4, 1, RUNE); dot(c, 5, 1.4, 1, RUNE);
    rr(c, 8, -11, 4.5, 22, 1.5, grad(c, 8, -11, 12, 11, STONE[0], STONE[1]), OUT, 1.2); // 방패
    c.save(); c.globalAlpha = .5 + .4 * f; c.strokeStyle = RUNE; c.lineWidth = 1.2; c.beginPath(); c.arc(10.2, 0, 4, 0, TAU); c.stroke(); c.restore(); };
  // 첫 기록: 가운데 큰 눈 돌을 여섯 돌판이 천천히 돌며 둘러싼다. 룬 고리가 맥동한다
  // 빈 기록: 첫 기록 몸에 하얀 안개를 덮어 씌운 것(잊힌 것들). 안개는 천천히 일렁인다
  U.g_blank = function (c, p, s) { U.g_first(c, p, s); const t = s.t || 0; c.save(); c.globalAlpha = .34 + .1 * Math.sin(t * .05); ell(c, 0, 0, 25, 25, '#f2f6ff', null); c.globalAlpha = .22; ell(c, Math.sin(t * .03) * 6, Math.cos(t * .04) * 5, 18, 14, '#ffffff', null); c.restore(); };
  U.g_first = function (c, p, s) { const t = s.t || 0, f = pulse(s, .07);
    c.save(); c.globalAlpha = .25 + .2 * f; ell(c, 0, 0, 26, 26, 'rgba(111,242,224,.25)', null); c.restore();
    for (let i = 0; i < 6; i++) { const a = t * .012 + i * TAU / 6, x = Math.cos(a) * 17, y = Math.sin(a) * 17; c.save(); c.translate(x, y); c.rotate(a); slab(c, 0, 0, 3.4, 6, grad(c, -3, -6, 3, 6, STONE[0], STONE[2])); dot(c, 0, 0, 1.1, RUNE); c.restore(); }
    ell(c, 0, 0, 12, 12, grad(c, -12, -12, 12, 12, STONE[0], STONE[2]), OUT, 1.5); ln(c, [-9, -9, 9, 9], 'rgba(0,0,0,.25)', 1); ln(c, [-9, 9, 9, -9], 'rgba(0,0,0,.25)', 1);
    ell(c, 0, 0, 12, 12, null, p.main, 1.4);
    c.save(); c.globalAlpha = .6 + .4 * (s.firing ? 1 : f); ell(c, 3, 0, 4.4, 5.6, RUNE, null); ell(c, 4, 0, 1.8, 2.6, '#effffb', null); c.restore(); };
  // 빛 탑(건물): 육각 돌 받침 + 가는 기둥 + 꼭대기 빛 수정. 둘레로 금빛이 번진다
  RTS.BUILD3D.p_ltower = { H: 72, tex: false, base(c, w, d, P, s) { const x = w / 2, y = d * .62;
      c.fillStyle = 'rgba(255,226,138,.18)'; c.beginPath(); c.ellipse(x, y, w * .5, d * .36, 0, 0, TAU); c.fill();
      B.hexPrism(c, x, y, 12, 0, 7, '#6e7480'); c.fillStyle = P.main; c.fillRect(x - 10, y - 9, 20, 2);
      B.cyl(c, x, y, 4.5, 7, 34, '#c9cfd8'); B.cone(c, x, y, 6, 41, 18, '#ffe9a8'); },
    live(c, w, d, P, s) { const x = w / 2, y = d * .62, k = .5 + .5 * Math.sin((s.t || 0) * .13); B.glow(c, x, y - 52, 14 + k * 6, '#ffe28a', .55 + .3 * k); (s.glow || (() => {}))(x, y - 50, 70, '#ffe28a', .55 + .25 * k);
      for (let i = 0; i < 3; i++) { const a = (s.t || 0) * .04 + i * 2.09, px = x + Math.cos(a) * 11, py = y - 40 - ((s.t * .35 + i * 10) % 24); c.fillStyle = 'rgba(255,240,190,.8)'; c.fillRect(px - 1, py - 1, 2, 2); } } };

  // ── 2026-12-24: 빛지기 셋, 견습 지휘관(그림 파일을 못 받았을 때·아이콘용), 맏형·귀 막은 파수꾼, 아기 벌레 ──
  const lampGlow = (c, x, y, s, col) => { const k = pulse(s, .1); c.save(); c.globalAlpha = .35 + .2 * k; ell(c, x, y, 8, 8, col, null); c.globalAlpha = .9; ell(c, x, y, 3.4, 3.4, '#fffbe0', null); c.restore(); };
  U.lamp = function (c, p, s) { c.save(); c.scale(1.3, 1.3); const k = step(s, 1.6); for (const b of [-1, 1]) ell(c, k * b, 3.4 * b, 2.4, 1.6, '#4a3c30', OUT, .8); // 두건 쓴 등불지기
    poly(c, [-9, -5, 2, -6, 5, 0, 2, 6, -9, 5, -11, 0], grad(c, -10, -6, 5, 6, '#fff1c4', '#c99a4a'), OUT, 1); ln(c, [-8, -3, 1, -3.6], p.main, 1.3); ln(c, [-8, 3, 1, 3.6], p.main, 1.3); ell(c, 1, 0, 3.6, 3.6, '#f6e2b0', OUT, .9); ell(c, 2.4, 0, 1.8, 2.2, '#5a4030', null); ln(c, [2, 5, 10, 5], '#6a4a2a', 1.6); lampGlow(c, 11, 5, s, '#ffd968'); c.restore(); };
  U.lamp_i = function (c, p, s) { c.save(); c.scale(1.3, 1.3); const k = step(s, 1.6); for (const b of [-1, 1]) rr(c, -5 + k * b, 5 * b - 1.6, 9, 3.2, 1.2, '#39424e', OUT, .8); // 유리 돔에 빛을 담은 봇
    rr(c, -8, -5.4, 14, 10.8, 3, grad(c, -8, -5, 6, 5, '#dfe8f0', '#8092a4'), OUT, 1); rr(c, -7, -4.6, 3, 9.2, 1, p.main, null); ell(c, 0, 0, 4.8, 4.8, '#bfe9ff', OUT, 1); lampGlow(c, 0, 0, s, '#8fe6ff'); dot(c, 6, -2, .9, '#2a3440'); dot(c, 6, 2, .9, '#2a3440'); c.restore(); };
  U.lamp_s = function (c, p, s) { c.save(); c.scale(1.3, 1.3); const f = Math.sin((s.t || 0) * .9) * 2; c.save(); c.globalAlpha = .55; for (const b of [-1, 1]) ell(c, -1, (6 + f * .4) * b, 6, 3, '#e8d8ff', OUT, .5); c.restore(); // 배가 빛나는 반딧충
    ell(c, 4, 0, 3.6, 3.2, '#8a5a9a', OUT, 1); ell(c, 0, 0, 3.4, 3.2, p.main, OUT, .9); lampGlow(c, -6, 0, s, '#ffb0f0'); ell(c, -6, 0, 4.4, 3.8, 'rgba(255,214,250,.75)', OUT, .8); dot(c, 6, -1.4, .9, '#1a1020'); dot(c, 6, 1.4, .9, '#1a1020'); c.restore(); };
  U.cadet = function (c, p, s) { c.save(); c.scale(1.35, 1.35); poly(c, [-3, -3, -11, -5 - step(s, 1), -12, 1, -4, 3], '#4fbf6a', OUT, .7); U.trooper(c, p, s); c.restore(); }; // 초록 목도리
  U.cadet_i3 = function (c, p, s) { c.save(); c.scale(1.3, 1.3); poly(c, [-3, -4, -11, -5, -11, 5, -3, 4], '#e8f2fa', OUT, .7); U.bot(c, p, Object.assign({}, s, { tint: 1 })); c.restore(); };
  U.cadet_s3 = function (c, p, s) { c.save(); c.scale(1.3, 1.3); U.nurse(c, p, s); dot(c, 3, 0, 1.6, '#ffe6ff'); c.restore(); };
  U.s_baby = function (c, p, s) { const k = step(s, 1.2); for (const b of [-1, 1]) for (let i = -1; i <= 1; i++) ln(c, [i * 2, 2 * b, i * 2.4 + k * b * .4, 5 * b], '#7a4a7a', 1); ell(c, -2, 0, 4.6, 4, grad(c, -6, -4, 3, 4, '#ffd6ee', '#c884b8'), OUT, .9); ell(c, 3, 0, 3.8, 3.6, '#ffe4f4', OUT, .9); for (const b of [-1, 1]) { dot(c, 4.4, 1.6 * b, 1.4, '#2a1428'); dot(c, 4.9, 1.6 * b - .4, .5, '#fff'); ln(c, [5, 1.4 * b, 8, 3 * b], '#c884b8', .8); } }; // 큰 눈의 아기
  // 맏형: 돌 몸에 녹슨 쇠판. 가슴에 주황 연산핵
  U.g_elder = function (c, p, s) { c.save(); c.scale(2.2, 2.2); const k = step(s, 3), f = pulse(s, .08), OR = '#ffb050'; for (const b of [-1, 1]) slab(c, -4 + k * b, 17 * b, 7, 4.6, STONE[2]); slab(c, -3, 0, 18, 16, grad(c, -20, -16, 14, 16, STONE[0], STONE[2]));
    for (const b of [-1, 1]) { rr(c, -14, b > 0 ? 6 : -14, 22, 8, 2, grad(c, -14, -14, 8, 14, '#c07a4a', '#6a3a24'), OUT, 1.2); for (let i = 0; i < 4; i++) dot(c, -11 + i * 5.4, 10 * b, 1, '#2a1810'); slab(c, 8 - k * b, 19 * b, 6.4, 5, STONE[1]); }
    ell(c, 6, 0, 8, 7.6, STONE[1], OUT, 1.4); c.save(); c.globalAlpha = .6 + .4 * f; ell(c, 10, -3, 1.8, 1.6, OR, null); ell(c, 10, 3, 1.8, 1.6, OR, null); ell(c, -8, 0, 4.4, 4.4, OR, null); ell(c, -8, 0, 2, 2, '#fff2d0', null); c.restore(); ell(c, -8, 0, 5.4, 5.4, null, OUT, 1.4); c.restore(); };
  // 귀 막은 파수꾼: 이끼 낀 둥근 돌, 양옆의 커다란 귀마개 돌
  U.g_deaf = function (c, p, s) { c.save(); c.scale(2.2, 2.2); const k = step(s, 3), f = pulse(s, .07), V = '#d8a0ff'; for (const b of [-1, 1]) slab(c, -5 + k * b, 14 * b, 6, 4, STONE[2]); ell(c, 0, 0, 18, 16, grad(c, -18, -16, 16, 16, '#8e9a8c', '#38423c'), OUT, 1.6);
    for (const [x, y, r] of [[-9, -7, 5], [-4, 9, 4.4], [7, -10, 3.4], [-13, 3, 3.6]]) ell(c, x, y, r, r * .7, '#5f9a58', null); for (const b of [-1, 1]) { ell(c, 3, 17 * b, 7, 5, STONE[1], OUT, 1.4); ln(c, [-1, 17 * b, 7, 17 * b], 'rgba(0,0,0,.35)', 1.2); }
    c.save(); c.globalAlpha = .55 + .45 * f; ell(c, 10, 0, 3.2, 5, V, null); ell(c, 11, 0, 1.3, 2.4, '#fff', null); c.strokeStyle = V; c.lineWidth = 1.2; for (let i = 1; i < 3; i++) { c.beginPath(); c.arc(-2, 0, 4 + i * 3, 2.2, 4.1); c.stroke(); } c.restore(); c.restore(); };
  // 빛 송신탑(철갑회): 쇠 격자 기둥 + 푸른 고리. 빛 꽃(포자군락): 굽은 줄기 + 빛나는 꽃잎. 약속의 종
  RTS.BUILD3D.i_ltower = { H: 74, tex: false, base(c, w, d, P, s) { const x = w / 2, y = d * .62; c.fillStyle = 'rgba(143,230,255,.16)'; c.beginPath(); c.ellipse(x, y, w * .5, d * .36, 0, 0, TAU); c.fill(); B.box(c, x - 13, y - 8, 26, 14, 0, 6, '#5a6674'); c.fillStyle = P.main; c.fillRect(x - 13, y - 2, 26, 2.4);
      c.strokeStyle = '#1c242e'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, y - 6); c.lineTo(x - 3, y - 46); c.moveTo(x + 9, y - 6); c.lineTo(x + 3, y - 46); c.stroke(); c.strokeStyle = '#a8b8c8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 9, y - 6); c.lineTo(x - 3, y - 46); c.moveTo(x + 9, y - 6); c.lineTo(x + 3, y - 46); for (let i = 0; i < 4; i++) { const a = 8 - i * 1.6, yy = y - 10 - i * 10; c.moveTo(x - a, yy); c.lineTo(x + a - 1.4, yy - 9); } c.stroke(); B.dome(c, x, y, 7, 46, '#d8f4ff', true); },
    live(c, w, d, P, s) { const x = w / 2, y = d * .62, k = .5 + .5 * Math.sin((s.t || 0) * .13); B.glow(c, x, y - 52, 14 + k * 6, '#8fe6ff', .55 + .3 * k); (s.glow || (() => {}))(x, y - 50, 70, '#8fe6ff', .5 + .25 * k); for (let i = 0; i < 2; i++) { const q = ((s.t || 0) * .02 + i * .5) % 1; c.globalAlpha = 1 - q; c.strokeStyle = '#bff2ff'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y - 50, 6 + q * 20, 3 + q * 9, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; } };
  RTS.BUILD3D.s_ltower = { H: 66, tex: false, base(c, w, d, P, s) { const x = w / 2, y = d * .62; c.fillStyle = 'rgba(255,176,240,.18)'; c.beginPath(); c.ellipse(x, y, w * .5, d * .36, 0, 0, TAU); c.fill(); B.blob(c, x, y, 13, 8, '#4a2e52', 2, 5); c.fillStyle = P.main; c.beginPath(); c.ellipse(x, y - 4, 7, 3, 0, 0, TAU); c.fill();
      for (const [a, lw] of [['#20321e', 6.5], ['#5f9a4a', 4]]) { c.strokeStyle = a; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 4); c.quadraticCurveTo(x - 9, y - 24, x, y - 42); c.moveTo(x - 4, y - 20); c.quadraticCurveTo(x - 14, y - 22, x - 16, y - 30); c.moveTo(x - 3, y - 26); c.quadraticCurveTo(x + 10, y - 24, x + 13, y - 33); c.stroke(); }
      for (let i = 0; i < 7; i++) { const a = Math.PI + (i - .0) / 6 * Math.PI; c.save(); c.translate(x, y - 44); c.rotate(a + Math.PI / 2); c.fillStyle = i % 2 ? '#ffb0ec' : '#ff8ad8'; c.strokeStyle = '#5a1c4c'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -9, 4.6, 10, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); } c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(x, y - 45, 6, 4.6, 0, 0, TAU); c.fill(); },
    live(c, w, d, P, s) { const x = w / 2, y = d * .62, k = .5 + .5 * Math.sin((s.t || 0) * .11); B.glow(c, x, y - 48, 15 + k * 6, '#ffc0f0', .5 + .3 * k); (s.glow || (() => {}))(x, y - 46, 70, '#ffb0ec', .5 + .25 * k); for (let i = 0; i < 4; i++) { const q = ((s.t || 0) * .008 + i * .25) % 1; c.globalAlpha = 1 - q; c.fillStyle = '#ffe6fb'; c.beginPath(); c.arc(x + Math.sin(q * 9 + i * 2) * 11, y - 46 - q * 24, 1.6, 0, TAU); c.fill(); } c.globalAlpha = 1; } };
  RTS.BUILD3D.n_vow = { H: 54, tex: false, base(c, w, d, P, s) { const x = w / 2, y = d * .66; B.hexPrism(c, x, y, 15, 0, 6, '#7a6a5a'); for (const q of [-13, 13]) B.cyl(c, x + q, y, 3, 6, 36, '#b88a5a'); B.box(c, x - 17, y - 4, 34, 6, 40, 6, '#c89a62'); c.fillStyle = '#e8b04a'; c.strokeStyle = '#4a2c10'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 9, y - 14); c.quadraticCurveTo(x - 7, y - 36, x, y - 37); c.quadraticCurveTo(x + 7, y - 36, x + 9, y - 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff0b8'; c.fillRect(x - 5, y - 31, 2.4, 13); c.fillStyle = P.main; c.fillRect(x - 8, y - 19, 16, 2.4); },
    live(c, w, d, P, s) { const x = w / 2, y = d * .66; B.glow(c, x, y - 24, 14, '#ffd968', .3 + .15 * Math.sin((s.t || 0) * .09)); } };
})();
