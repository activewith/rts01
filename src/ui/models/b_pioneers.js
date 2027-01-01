// models/b_pioneers.js — 개척단 건물 모형(강철 본관·콘크리트 기단·팀 색 지붕). 도구와 좌표는 build3d.js의 RTS.buildArt, model3d.js 머리말
(function () {
  const B = RTS.buildArt, CONC = '#717885', CON2 = '#565c68', STEEL = '#a3adbc', STL2 = '#7d8796', DARK = '#333a46', GUN = '#242932', YEL = '#f0b43a', GLASS = '#8fe4ff', WARM = '#ffd98a', sin = Math.sin, cos = Math.cos;
  // 창문 줄: 앞벽 Y(또는 옆벽 X)에 n개
  const wins = (m, x0, dx, n, Y, z, w, h, col) => { for (let i = 0; i < n; i++) m.front(x0 + i * dx, Y, z, w, h, i % 4 === 2 ? '#3c5468' : col || GLASS, { lit: 1, d: 30 }); };
  const winS = (m, y0, dy, n, X, z, w, h, col) => { for (let i = 0; i < n; i++) m.side(X, y0 + i * dy, z, w, h, i % 3 === 1 ? '#2c4254' : col || '#5fb4d4', { lit: 1, d: 30 }); };
  // 경고 줄무늬(앞벽)
  const hazard = (m, x, Y, z, w, h) => { m.front(x, Y, z, w, h, YEL, { lit: 1, d: 31 }); const n = Math.floor(w / 5); for (let i = 0; i < n; i++) { const a = x - w / 2 + (i + .25) * w / n; m.poly([[a, Y, z - h / 2], [a + 2.2, Y, z - h / 2], [a + 3.4, Y, z + h / 2], [a + 1.2, Y, z + h / 2]], '#1c1e22', { lit: 1, d: 32, line: 'rgba(0,0,0,0)' }); } };
  // 격납문: 테두리 + 주름 셔터
  const door = (m, x, Y, w, h, z0, open) => { m.front(x, Y + .2, z0 + h / 2 + .8, w + 5, h + 4, DARK, { d: 30 }); m.front(x, Y + .4, z0 + h / 2, w, h, open || '#5a626e', { lit: open ? 1 : 0, d: 31 }); for (let i = 1; i < 5; i++) m.front(x, Y + .5, z0 + h * i / 5, w, .8, open ? '#a8702c' : '#3a414c', { lit: 1, d: 32, line: 'rgba(0,0,0,0)' }); };
  const fan = (m, x, y, Z, r) => { m.prism(x, y, Z, 3, r + 1.4, r + 1.4, DARK, { top: '#15181e', n: 14 }); for (let i = 0; i < 4; i++) m.at([x, y, Z + 3.2], [i * Math.PI / 2 + .4, 0, 0], () => m.poly([[0, 0, 0], [r, -r * .25, 0], [r, r * .25, 0]], '#8d97a6', { d: 6 })); };
  const mast = (m, x, y, z, h) => { m.limb([x, y, z], [x, y, z + h], .9, .5, '#c8d0da'); for (const q of [.45, .7]) m.limb([x - 3.4 * (1 - q * .4), y, z + h * q], [x + 3.4 * (1 - q * .4), y, z + h * q], .5, .5, '#c8d0da', { d: 1 }); };
  const crate = (m, x, y, z, s, col) => { m.box(x, y, z + s / 2, s, s * .9, s, col || '#8a7a52'); m.front(x, y + s * .46, z + s / 2, s * .8, 1, '#3c3626', { lit: 1, d: 4 }); };

  // 사령부: 넓은 기단, 팀 색 지붕의 본관, 유리 지휘탑, 오른쪽 격납고와 착륙판
  B('hq', { size: [4, 3], plan: [106, 72], ground: 'pave', gun: 30, draw(m, s, P) {
      m.box(0, 0, 2.5, 106, 72, 5, CONC, { t: [.98, .97] }); for (const x of [-38, -19, 0, 19, 38]) m.front(x, 35.6, 2.4, 9, 2.6, YEL, { lit: 1, d: 6 });
      m.layer(1); m.box(-17, -6, 17, 66, 46, 24, STEEL, { t: [.94, .9] }); m.box(34, 2, 13, 32, 54, 16, STL2, { t: [.9, .94] });
      m.layer(2); wins(m, -44, 7, 5, 16.6, 20, 4.6, 5); door(m, 3, 17, 15, 15, 5); hazard(m, 3, 17.6, 23.4, 19, 2.6); m.front(-17, 15.6, 27, 64, 2.4, P.main, { lit: 1, d: 30 });
      door(m, 34, 29.2, 20, 11, 5, s.busy ? '#ffb850' : 0); winS(m, -16, 9, 4, 49.6, 13, 5, 4);
      m.box(-17, -6, 30.5, 63, 42, 3, P.main, { t: [.95, .93] }); m.box(34, 1, 22.5, 28, 48, 3, P.dark, { t: [.94, .96] });
      m.layer(3); m.roof(34, 4, 24.4, 20, 22, '#3a404a', { d: 1 }); for (const k of [-1, 1]) m.roof(34 + k * 4.4, 4, 24.6, 2.4, 14, '#eef2f6', { lit: 1, d: 3 }); m.roof(34, 4, 24.6, 7, 2.4, '#eef2f6', { lit: 1, d: 3.2 }); m.box(34, -16, 27, 18, 8, 6, STL2); fan(m, 29, -16, 30, 2.6); fan(m, 38, -16, 30, 2.6);
      m.prism(-27, -8, 32, 13, 14, 12, STEEL, { n: 8 }); m.prism(8, -10, 32, 5, 7.4, 7.4, STL2, { n: 12, top: DARK }); m.box(-2, 6, 34, 12, 8, 5, STL2, { t: [.9, .9] }); for (const x of [-4.6, -1.8, 1]) m.front(x, 10.1, 34, 1.4, 3, GUN, { lit: 1, d: 6 });
      m.layer(4); m.prism(-27, -8, 45, 7, 13.4, 11.4, GLASS, { n: 8 }); m.prism(-27, -8, 52, 3, 13, 10, P.main, { n: 8 }); mast(m, -36, -13, 54, 21); m.dome(-24, -7, 55, 5, 4, P.light);
      m.light(-27, 4, 44, 40, GLASS, .3); m.light(34, 32, 9, 30, WARM, .3); },
    up: 30, live(L, s, P) { const a = L.t * (s.busy ? .06 : .025), q = L.at(8, -10, 41), c = L.c; c.strokeStyle = '#20252d'; c.lineWidth = 2; c.beginPath(); c.moveTo(q[0], q[1] + 3); c.lineTo(q[0], q[1] - 3); c.stroke(); // 도는 레이더
      const ca = cos(a), w = Math.max(1.6, Math.abs(ca) * 9); c.fillStyle = ca > 0 ? '#e4e9f0' : '#8b95a3'; c.beginPath(); c.ellipse(q[0], q[1] - 7, w, 6, -.12, 0, 7); c.fill(); c.strokeStyle = '#20252d'; c.lineWidth = .9; c.stroke(); if (ca > .2) { c.fillStyle = P.main; c.beginPath(); c.arc(q[0] + sin(a) * 3, q[1] - 7, 1.8, 0, 7); c.fill(); }
      L.lamp(-36, -13, 75.5, '#ff4a3a', 50); L.glow(-27, 2, 48, 20, GLASS, .22 + .1 * sin(L.t * .06)); if (s.busy) L.glow(34, 31, 9, 16, '#ffb850', .4 + .15 * sin(L.t * .2)); } });
  // 보급고: 둥근 지붕 창고 두 동 + 연료통 + 상자
  B('depot', { size: [2, 2], plan: [50, 46], ground: 'pave', draw(m, s, P) { m.box(0, 0, 1.8, 50, 46, 3.6, CONC, { t: [.97, .96] });
      m.layer(1); for (const [x, c] of [[-13, P.main], [5, P.dark]]) { m.box(x, -2, 9, 16, 34, 11, STL2); m.limb([x, -17, 13.5], [x, 13.4, 13.5], 7.6, 7.6, c, { d: 3 }); m.front(x, 15.2, 9, 12, 11, STEEL, { d: 9 }); m.front(x, 15.4, 7.6, 8, 8, DARK, { d: 10 }); hazard(m, x, 15.6, 12.6, 8, 1.8); for (const y of [-10, -2, 6]) m.limb([x - 7.4, y, 14.4], [x + 7.4, y, 14.4], .5, .5, P.light, { d: -3 }); }
      m.prism(19, -10, 3.6, 21, 5.4, 5.4, STEEL, { top: CON2 }); m.prism(19, -10, 11, 3, 5.7, 5.7, P.main); m.prism(19, 3, 3.6, 15, 5, 5, STEEL, { top: CON2 }); m.layer(2); crate(m, 19, 16, 3.6, 8); crate(m, 10.6, 19, 3.6, 5.6, '#7a8a5a'); },
    live(L) { L.lamp(19, -10, 26.5, '#7dffa8', 70, 0, 1.8); } });
  // 추출기: 다리 셋 시추탑 + 에테르 통
  B('extractor', { size: [2, 2], plan: [50, 46], ground: 'pave', draw(m, s, P) { m.prism(0, 0, 0, 4, [26, 24], [25, 23], CONC, { n: 8 }); m.prism(-4, 0, 4, 6, 13, 12, CON2, { n: 12, top: '#2a1028' });
      m.layer(1); m.prism(-4, 0, 9, 1, 9, 9, '#f08ae6', { n: 14, top: '#ff9af2' }); const T = [-4, 0, 36]; for (const a of [2.5, .55, 4.7]) m.limb([-4 + cos(a) * 16, sin(a) * 15, 4], T, 1.9, 1.3, a > 4 ? STL2 : STEEL); m.limb([-4, 0, 10], [-4, 0, 33], 2.6, 2.2, DARK); for (const z of [15, 21, 27]) m.prism(-4, 0, z, 1.8, 3.6, 3.6, P.main, { n: 10 });
      m.prism(-4, 0, 33, 6, 6, 5, P.main, { n: 8 }); m.prism(17, 6, 3.4, 16, 6.2, 6.2, STEEL, { top: P.dark }); m.side(23, 6, 12, 2, 9, '#ff9af2', { lit: 1, d: 8 }); m.front(17, 12.3, 12, 3.4, 9, '#f08ae6', { lit: 1, d: 8 }); m.limb([11, 3, 8], [2, 1, 8], 1.8, 1.8, '#c8a04a', { d: 4 }); m.light(-4, 2, 12, 34, '#f08ae6', .45); },
    live(L) { const k = sin(L.t * .1), z = 13 + (L.t * .5 % 18); L.glow(-4, 2, 12, 17, '#f08ae6', .5 + .2 * k); L.glow(-4, 1, z, 6, '#ffd6fb', .5); L.puff('steam', 17, 6, 22, 44); } });
  // 병영: 경사 지붕 막사, 큰 출동문, 깃대와 모래주머니
  B('barracks', { size: [3, 3], plan: [80, 64], ground: 'pave', draw(m, s, P) { m.box(0, 0, 2, 80, 64, 4, CONC, { t: [.98, .97] });
      m.layer(1); m.box(-4, -6, 15, 66, 44, 22, STEEL, { t: [.96, .94] }); m.box(-4, -6, 31, 66, 44, 10, P.main, { t: [.9, .34] }); m.box(-4, 2, 15, 26, 46, 24, STL2, { t: [.94, .97] }); 
      m.layer(2); m.box(-4, 2, 29, 25, 45, 4, P.dark, { t: [.9, .94] }); door(m, -4, 25, 17, 17, 4, s.busy ? '#ffc060' : 0); hazard(m, -4, 25.6, 24, 21, 2.8); wins(m, -32, 6, 3, 16.2, 17, 3.8, 5); wins(m, 14.5, 6, 3, 16.2, 17, 3.8, 5); winS(m, -18, 9, 4, 28.9, 16, 5, 5); for (const k of [-1, 1]) m.front(-4 + k * 24, 16.4, 8.4, 15, 2, P.main, { lit: 1, d: 30 });
      m.box(-4, -6, 36.8, 58, 5, 2.4, P.light); fan(m, -24, 2, 31.5, 3.4); m.box(20, -14, 37, 7, 7, 8, STL2); m.prism(20, -14, 41, 2, 2.6, 2.6, GUN, { n: 10 });
      m.layer(3); for (const [x, y] of [[20, 27], [28, 27], [24, 29.5], [-26, 27], [-33, 26]]) m.ball(x, y, 5.6, [4.6, 2.8, 2.4], '#b09a68'); for (const x of [24, -29]) m.ball(x, 27, 9, [4.4, 2.8, 2.2], '#c0aa76'); m.limb([-35, 20, 4], [-35, 20, 42], .9, .7, '#d8dee6'); crate(m, 35, 12, 4, 8); crate(m, 35, 3, 4, 7, '#7a8a5a'); m.light(-4, 30, 10, 34, WARM, .3); },
    live(L, s, P) { const q = L.at(-35, 20, 41), f = sin(L.t * .15) * 1.8, c = L.c; c.fillStyle = P.main; c.strokeStyle = '#1a1e26'; c.lineWidth = .9; c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + 7, q[1] - 2 + f, q[0] + 15, q[1] + 1 + f * .6); c.lineTo(q[0] + 15, q[1] + 9 + f * .6); c.quadraticCurveTo(q[0] + 7, q[1] + 6 + f, q[0], q[1] + 8); c.closePath(); c.fill(); c.stroke();
      L.lamp(-16, 26, 20, s.busy ? '#ffb347' : '#4a505c', 20); L.lamp(8, 26, 20, s.busy ? '#ffb347' : '#4a505c', 20, 10); if (s.busy) L.glow(-4, 27, 10, 18, '#ffc060', .4 + .15 * sin(L.t * .2)); } });
  // 연구소: 유리 돔 실험실 + 두 층 본관 + 접시 안테나
  B('lab', { size: [3, 2], plan: [80, 48], ground: 'pave', draw(m, s, P) { m.box(0, 0, 2, 80, 48, 4, CONC, { t: [.98, .96] });
      m.layer(1); m.box(17, -4, 14, 42, 34, 20, STEEL, { t: [.95, .93] }); m.prism(-21, 1, 4, 9, 18, 17.4, STL2, { n: 12 }); m.limb([-6, 0, 10], [2, 0, 10], 5, 5, P.dark);
      m.layer(2); m.prism(-21, 1, 13, 2.4, 18, 17, P.main, { n: 12 }); m.dome(-21, 1, 15, 15, 17, '#3f9fd0', { glass: 1 }); for (const r of [0, 1]) wins(m, 1, 6.4, 6, 13 - r * .2, 9.4 + r * 8, 4, 4.4, r ? '#aef0ff' : 0); winS(m, -14, 8, 4, 37.9, 15, 5, 5); m.box(17, -4, 25.4, 40, 31, 3, P.main, { t: [.94, .93] });
      m.layer(3); m.box(8, -6, 30, 14, 12, 6, STL2, { t: [.9, .9] }); fan(m, 8, -6, 33, 3.4); m.prism(28, -6, 27, 7, 3, 2.4, STL2, { n: 8 }); m.at([28, -4, 37], [1.2, .5, 0], () => { m.ball(0, 0, 0, [2.6, 8.4, 8.4], '#e6ebf2'); m.ball(1.6, 0, 0, [1.6, 7, 7], '#9aa6b6', { d: 2 }); m.limb([2, 0, 0], [7, 0, 0], .7, .7, GUN, { d: 4 }); }); mast(m, 34, -16, 27, 14); m.light(-21, 6, 22, 44, '#9fe4ff', .4); },
    live(L, s) { const k = s.busy ? .5 + .5 * sin(L.t * .15) : .25; L.glow(-21, 2, 22, 17, '#9fe4ff', .25 + .4 * k); L.lamp(34, -16, 41.5, '#ff4a3a', 46, 9); if (s.busy) { const a = L.t * .12; for (let i = 0; i < 3; i++) L.glow(-21 + cos(a + i * 2.1) * 8, 1 + sin(a + i * 2.1) * 8, 22, 4, '#ffffff', .7); L.puff('spark', -21, 2, 30, 16); } } });
  // 공창: 톱니 지붕 공장, 전차가 나오는 큰 문, 굴뚝과 기중기
  B('factory', { size: [3, 3], plan: [80, 66], ground: 'pave', draw(m, s, P) { m.box(0, 0, 2, 80, 66, 4, CONC, { t: [.98, .97] });
      m.layer(1); m.box(-5, -5, 17, 66, 48, 26, STL2, { t: [.97, .96] }); m.prism(34, -18, 4, 42, 5.6, 4.6, STEEL, { top: GUN }); m.prism(34, -4, 4, 34, 5, 4.2, STEEL, { top: GUN }); for (const [y, z] of [[-18, 40], [-4, 32]]) m.prism(34, y, z, 3, 5.2, 5.2, '#e04a3a');
      m.layer(2); for (let i = 0; i < 3; i++) { const x = -26 + i * 21; m.poly([[x - 10.5, -28, 30], [x - 10.5, 18, 30], [x + 9, 18, 40], [x + 9, -28, 40]], P.main, { d: i * 3 }); m.poly([[x + 9, -28, 40], [x + 9, 18, 40], [x + 10.5, 18, 30], [x + 10.5, -28, 30]], GLASS, { d: i * 3 + 1 }); m.poly([[x - 10.5, 18, 30], [x + 10.5, 18, 30], [x + 9, 18, 40]], STEEL, { d: i * 3 + 1.5 }); }
      door(m, -5, 19, 36, 18, 4, s.busy ? '#ffb040' : 0); hazard(m, -5, 19.6, 25, 42, 3.4); wins(m, 20.5, 4.6, 2, 19, 17, 3.4, 7); wins(m, -34, 4.6, 2, 19, 17, 3.4, 7); winS(m, -20, 10, 4, 27.9, 18, 6, 6);
      m.layer(3); for (const x of [-30, 20]) m.box(x, 25, 15, 3.4, 3.4, 23, YEL); m.box(-5, 25, 28, 54, 3.4, 3.4, YEL); m.box(4, 25, 25.4, 6, 4.4, 4, DARK); m.limb([4, 25.6, 24], [4, 25.6, 19], .5, .5, GUN); m.ball(4, 25.6, 18, 1.6, '#c8d0da'); m.box(-27, 28, 5.6, 12, 8, 3.2, '#8a5a3a'); m.box(-27, 28, 8.4, 9, 6, 2.4, STEEL); m.light(-5, 26, 10, 40, '#ffb040', .35); },
    live(L, s) { L.lamp(-30, 27, 29, '#ffb347', 30); L.lamp(20, 27, 29, '#ffb347', 30, 15); if (s.busy) { L.glow(-5, 22, 9, 24, '#ffb040', .4 + .2 * sin(L.t * .25)); L.smoke(34, -18, 47, 10); L.smoke(34, -4, 39, 16); L.puff('spark', -14 + (L.t % 3) * 9, 22, 10, 9); } } });
  // 방어포탑: 팔각 받침 + 모래주머니 + 쌍열 포탑 머리
  RTS.model('p_turret_head', { r: 20, draw(m, s, P) { m.prism(0, 0, 0, 4, 11, 10, DARK, { n: 10 }); m.box(-1, 0, 9, 19, 17, 10, P.main, { t: [.74, .8], sx: -1 }); m.box(-8, 0, 9, 6, 13, 7, P.dark); m.box(8.4, 0, 8.4, 4, 9, 6, DARK, { d: 2 }); m.both(k => { m.limb([8, 4 * k, 9], [25, 4 * k, 10], 2.3, 1.9, '#6d7684', { d: 3 }); m.limb([22, 4 * k, 9.9], [27, 4 * k, 10.1], 2.7, 2.7, GUN, { d: 3.4 }); }); m.box(-2, 0, 15.4, 7, 6, 3.4, '#8b95a5', { d: 2 }); m.glow(2, 0, 15.6, 1.5, '#ff5a4a', { d: 5 }); } });
  B('turret', { size: [2, 2], plan: [50, 46], ground: 'pave', gun: 34, up: 20, draw(m, s, P) { m.prism(0, 0, 0, 4, [26, 24], [25, 23], CONC, { n: 8 }); m.layer(1); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; m.ball(cos(a) * 20, sin(a) * 18, 6, [4.8, 4, 2.6], i % 2 ? '#b09a68' : '#c0aa76'); } m.prism(0, 0, 4, 13, 14, 11, STEEL, { n: 8 }); m.prism(0, 0, 13, 3, 12.6, 12, P.main, { n: 8 }); m.front(0, 13.6, 8.4, 6, 6, DARK, { d: 9 }); },
    live(L) { L.head('p_turret_head', 0, 0, 16, 20); } });
  // 조선소: 부두 + 정비고 + 기중기 + 물 쪽 경사로
  B('p_dock', { size: [3, 3], plan: [80, 66], ground: 'pave', draw(m, s, P) { m.box(0, 0, 3, 80, 66, 6, CONC, { t: [.98, .98] }); m.layer(1); m.roof(10, 12, 6.2, 44, 34, '#2b5a78', { lit: 1 }); m.roof(10, 12, 6.3, 38, 28, '#3c86a8', { lit: 1, d: 1 }); for (const y of [-4, 28]) m.box(10, y, 8, 46, 3, 4, CON2, { d: y > 0 ? 20 : 0 });
      m.box(-20, -18, 17, 36, 26, 22, STEEL, { t: [.95, .94] }); m.box(-20, -18, 30, 35, 25, 6, P.main, { t: [.9, .4] }); door(m, -20, -4.8, 18, 13, 6, s.busy ? '#ffc060' : 0); hazard(m, -20, -4.4, 21.6, 22, 2.4); m.layer(2); m.box(10, 12, 9, 26, 10, 5, '#c8d0da', { t: [1.1, 1.2] }); m.box(5, 12, 13, 9, 7, 5, P.main);
      m.box(32, -22, 24, 5, 5, 36, YEL); m.limb([32, -22, 42], [8, 8, 46], 1.8, 1.2, YEL, { d: 30 }); m.limb([8, 8, 45], [8, 10, 20], .4, .4, GUN, { d: 40 }); m.box(32, -22, 43, 8, 7, 5, DARK); for (const x of [-34, -24, -14]) m.prism(x, 28, 6, 4, 2, 1.6, GUN, { n: 8 }); },
    live(L, s) { L.lamp(32, -22, 47, '#ff5a3c', 40); if (s.busy) { L.puff('spark', 10, 14, 14, 11); L.puff('steam', -20, -10, 36, 26); } } });
})();
