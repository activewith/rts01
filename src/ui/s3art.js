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
})();
