// render.js — Canvas 2D 렌더러. 게임 상태를 읽기만 하고 바꾸지 않는다.
// 새 유닛 그림은 RTS.art.units.이름 함수 하나만 추가한다. 건물 그림은 build3d.js(RTS.BUILD3D)에 넣는다.
RTS.TEAM = [{ main: '#46c4ff', dark: '#14557e', light: '#c6efff' }, { main: '#ff7350', dark: '#8a2b1c', light: '#ffd5c6' }, { main: '#c6e05a', dark: '#5c6e1c', light: '#eefac0' }, { main: '#d58cff', dark: '#5f2c86', light: '#f1dcff' }];
// 진영 색. 어느 팀 슬롯이든 진영이 같으면 같은 색으로 그린다.
RTS.FACTION_COLOR = { pioneers: RTS.TEAM[0], ironclad: RTS.TEAM[1], swarm: RTS.TEAM[3] };
// 협동: 진영이 같아도 나·동료·중립세력이 구분되도록 팀 슬롯 색을 쓴다(파랑·보라·주황)
RTS.COOP_COLOR = [RTS.TEAM[0], RTS.TEAM[3], RTS.TEAM[1]];
// 같은 진영이 둘 이상이면 뒤 팀은 아직 안 쓴 색으로 바꾼다(노랑 → 청록 → 연두). 팀 번호 순서라 두 기기에서 같다. 캠페인은 미션이 정한 대로 둔다
RTS.ALT_COLOR = [{ main: '#ffd23f', dark: '#7a5c08', light: '#fff3c2' }, { main: '#3ce0c8', dark: '#10645a', light: '#c9fff6' }, RTS.TEAM[2]];
RTS.teamPalette = function (G) { const used = new Set(), all = [...RTS.ALT_COLOR, ...Object.values(RTS.FACTION_COLOR)];
  return G.teams.map((t, i) => { let c = t.color || (G.coop && !G.camp ? RTS.COOP_COLOR[i] : RTS.FACTION_COLOR[t.faction]); // t.color: 미션이 정한 팀 색(3부 그림자 개척단·잿빛 군단)
    if (!G.camp && (!c || used.has(c))) c = all.find(x => !used.has(x)) || c; used.add(c); return c; }); };
RTS.TEAM[RTS.TRIBE] = { main: '#7bd65a', dark: '#2f5e22', light: '#d9f7c6' }; // 잿빛 부족
RTS.THEMES = {
  dusk:  { ground: ['#34505a', '#2f4954', '#395762'], sand: ['#6d6a58', '#625f4f', '#77735f'], rock: ['#1b2536', '#253349', '#3f5470'] },
  ochre: { ground: ['#6f5238', '#664a32', '#785a3e'], sand: ['#a07c4e', '#957145', '#aa8656'], rock: ['#33222a', '#46303a', '#6f4d52'] },
  frost: { ground: ['#5d7383', '#566b7a', '#64798a'], sand: ['#a9bccb', '#9eb2c2', '#b4c6d4'], rock: ['#1f2a3b', '#2b3a50', '#4a6280'], water: ['#22465e', '#4d7891'], foam: '#f4fbff' }, // 물은 광맥전선2 철갑회 얼음 고원(2026-12)
  moss:  { ground: ['#3c5a3a', '#365335', '#426140'], sand: ['#4f6e70', '#486668', '#577678'], rock: ['#1e2620', '#2b362c', '#4a5a47'], water: ['#1c4a58', '#2f6e6c'], foam: '#d8f4e8' },
  // 광맥전선2(2026-12): 차원 미로(void), 원시 지구 정글(jungle). water = [깊은 물, 얕은 물]
  void:  { ground: ['#3a3152', '#332b4a', '#41375c'], sand: ['#4b5f78', '#43576f', '#536a85'], rock: ['#1a1428', '#2a2040', '#5a4590'], water: ['#1c2a5c', '#3a5a8a'], foam: '#c8b8ff' },
  jungle: { ground: ['#3f6a34', '#37602e', '#4a763c'], sand: ['#b7a476', '#a8966a', '#c4b283'], rock: ['#2a2420', '#3a322c', '#5c5248'], water: ['#1d5e74', '#367f80'], foam: '#eafff2' },
};
const NEUTRAL = { main: '#b9c2cf', dark: '#566274', light: '#eef2f7' };
const TS = 32, TAU = Math.PI * 2;
function shade(ctx, x, y, w, h, c, r = 3) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function circ(ctx, x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
const STEEL = ['#8795a8', '#59677b', '#39455a', '#232c3d'], MECH = ['#a0937c', '#6f6655', '#4a4338', '#2e2a24'], FLESH = ['#b48f9c', '#7d5766', '#523545', '#2f1e29'];
// 진영별 재질. 새 진영은 여기에 재질을 추가한다(없으면 STEEL)
RTS.MAT = { pioneers: STEEL, ironclad: MECH, swarm: FLESH };
const matOf = f => RTS.MAT[f] || STEEL;
// 포자군락 공통: 꿈틀대는 몸통 타원과 등딱지 마디
function blob(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
function legs(c, n, len, spread, t, moving, col, wid = 2) { c.strokeStyle = col; c.lineWidth = wid; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = -spread + (2 * spread) * (n === 1 ? .5 : i / (n - 1)), k = moving ? Math.sin(t * .6 + i * 1.7) * 2.5 : 0;
    for (const b of [-1, 1]) { c.beginPath(); c.moveTo(x, 3 * b); c.lineTo(x + 2 + k * b, (len * .6) * b); c.lineTo(x + 4 - k * b, len * b); c.stroke(); } } c.lineCap = 'butt'; }

RTS.art = {
  units: {
    worker(c, p, s) { const m = matOf(s.faction);
      shade(c, -9, -8, 18, 16, m[2], 5); shade(c, -7, -6, 14, 12, p.main, 4); circ(c, 2, 0, 4.2, p.light);
      c.strokeStyle = m[0]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(6, 4); c.lineTo(13, 6 + Math.sin(s.t * .5) * 2); c.stroke(); c.beginPath(); c.moveTo(6, -4); c.lineTo(12, -6); c.stroke();
      if (s.cargo) circ(c, -9, 0, 4, s.cargo === 'gas' ? '#e06bd8' : '#ffc35a'); },
    trooper(c, p, s) { const w = Math.sin(s.t * .4) * (s.moving ? 3 : 0);
      circ(c, -2 + w, 5, 3.4, STEEL[2]); circ(c, -2 - w, -5, 3.4, STEEL[2]);
      c.fillStyle = s.tint === 1 ? '#3a6a58' : s.tint === 2 ? '#d7dde6' : p.dark; c.beginPath(); c.ellipse(0, 0, 7, 10, 0, 0, TAU); c.fill();
      circ(c, 0.5, 0, 5.4, p.main); circ(c, 2, 0, 2.6, p.light);
      if (s.tint === 2) { c.fillStyle = '#e7495a'; c.fillRect(-1, -6, 2, 5); c.fillRect(-3, -4.5, 6, 2); }
      else { c.fillStyle = '#1c2230'; c.fillRect(3, 3.5, s.tint === 1 ? 11 : 13, s.tint === 1 ? 5 : 2.6); } },
    bot(c, p, s) { const k = s.moving ? Math.sin(s.t * .6) * 3 : 0; c.strokeStyle = MECH[3]; c.lineWidth = 3;
      for (const [a, b] of [[-1, 1], [1, -1]]) { c.beginPath(); c.moveTo(-3 * a, 6 * b); c.lineTo(-7 * a + k * b, 11 * b); c.stroke(); }
      c.fillStyle = MECH[1]; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * 10, Math.sin(i * TAU / 6) * 9); c.fill();
      circ(c, 0, 0, 6, p.dark); circ(c, 3, 0, 3.2, p.main);
      if (s.tint === 2) { c.fillStyle = '#7fe0b0'; c.fillRect(-4, -1.5, 8, 3); c.fillRect(-1.5, -4, 3, 8); }
      else if (s.tint === 1) { c.fillStyle = '#20242c'; c.fillRect(6, -6, 11, 3); c.fillRect(6, 3, 11, 3); }
      else { c.fillStyle = '#d6dde5'; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(4, 8 * b); c.lineTo(17, 3 * b); c.lineTo(6, 3 * b); c.fill(); } } },
    tank(c, p, s) { shade(c, -20, -15, 40, 7, '#1c222e', 2); shade(c, -20, 8, 40, 7, '#1c222e', 2);
      shade(c, -18, -11, 36, 22, STEEL[1], 3); shade(c, -14, -8, 24, 16, p.dark, 2);
      if (s.sieged) { c.strokeStyle = STEEL[2]; c.lineWidth = 4; for (const [a, b] of [[-14, -20], [14, -20], [-14, 20], [14, 20]]) { c.beginPath(); c.moveTo(a * .6, b * .5); c.lineTo(a, b); c.stroke(); } }
      circ(c, -1, 0, 8.5, p.main); c.fillStyle = STEEL[3]; c.fillRect(4, -2.4, s.sieged ? 28 : 19, 4.8); c.fillStyle = p.light; c.fillRect(-3, -2, 5, 4); },
    walker(c, p, s) { const k = s.moving ? Math.sin(s.t * .3) * 5 : 0; c.fillStyle = MECH[3];
      c.fillRect(-10 + k, -23, 18, 9); c.fillRect(-10 - k, 14, 18, 9);
      c.fillStyle = MECH[1]; c.beginPath(); c.moveTo(-17, -15); c.lineTo(12, -17); c.lineTo(20, 0); c.lineTo(12, 17); c.lineTo(-17, 15); c.closePath(); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.moveTo(-11, -9); c.lineTo(8, -10); c.lineTo(14, 0); c.lineTo(8, 10); c.lineTo(-11, 9); c.closePath(); c.fill();
      circ(c, 1, 0, 6.5, p.main); circ(c, 3, 0, 3, p.light); c.fillStyle = '#20242c'; c.fillRect(10, -14, 19, 6); c.fillRect(10, 8, 19, 6); },
    iworker(c, p, s) { const k = s.moving ? Math.sin(s.t * .6) * 2 : 0; c.strokeStyle = MECH[3]; c.lineWidth = 2.6; for (const a of [-1, 1]) for (const x of [-5, 1]) { c.beginPath(); c.moveTo(x, 5 * a); c.lineTo(x - 2 + k * a, 11 * a); c.stroke(); }
      circ(c, 0, 0, 8.5, MECH[1]); circ(c, 0, 0, 5.5, p.dark); circ(c, 2, 0, 3, p.main); c.strokeStyle = MECH[0]; c.lineWidth = 2.4; for (const a of [-1, 1]) { c.beginPath(); c.moveTo(6, 4 * a); c.lineTo(12, 7 * a); c.lineTo(14, 2 * a); c.stroke(); }
      if (s.cargo) circ(c, -9, 0, 4, s.cargo === 'gas' ? '#e06bd8' : '#ffc35a'); },
    caravan(c, p, s) { shade(c, -15, -10, 30, 20, '#7a5a34', 3); shade(c, -12, -8, 18, 16, '#d2b06a', 2); shade(c, 7, -7, 10, 14, p.main, 2); c.fillStyle = '#1c222e'; for (const [x, y] of [[-10, -12], [8, -12], [-10, 10], [8, 10]]) c.fillRect(x, y, 8, 3); },
    tribal(c, p, s) { const w = Math.sin(s.t * .4) * (s.moving ? 3 : 0); // 잿빛 부족: 가죽 망토, 전사는 도끼, 궁수(tint 1)는 활
      circ(c, -2 + w, 5, 3.2, '#4a3a2a'); circ(c, -2 - w, -5, 3.2, '#4a3a2a');
      c.fillStyle = '#6b5236'; c.beginPath(); c.ellipse(-1, 0, 7.5, 10, 0, 0, TAU); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.ellipse(0, 0, 5.4, 8, 0, 0, TAU); c.fill();
      circ(c, 1, 0, 4.6, '#c9a27a'); c.fillStyle = p.main; c.fillRect(-1.5, -4.6, 2.6, 9.2);
      if (s.tint === 1) { c.strokeStyle = '#9a7442'; c.lineWidth = 2; c.beginPath(); c.arc(4, 0, 9, -1.15, 1.15); c.stroke(); c.strokeStyle = '#e8e2d0'; c.lineWidth = .8; c.beginPath(); c.moveTo(4 + Math.cos(-1.15) * 9, Math.sin(-1.15) * 9); c.lineTo(4 + Math.cos(1.15) * 9, Math.sin(1.15) * 9); c.stroke(); }
      else { c.strokeStyle = '#7a5a34'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, 4); c.lineTo(14, 6); c.stroke(); c.fillStyle = '#c8ced8'; c.beginPath(); c.moveTo(12, 1.5); c.lineTo(18, 3); c.lineTo(17, 10.5); c.lineTo(12, 8.5); c.closePath(); c.fill(); } },
    flyer(c, p, s) { const f = s.tint === 1;
      c.fillStyle = f ? MECH[1] : STEEL[1]; c.beginPath(); c.moveTo(f ? 18 : 20, 0); c.lineTo(-12, f ? -16 : -19); c.lineTo(-7, 0); c.lineTo(-12, f ? 16 : 19); c.closePath(); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.moveTo(12, 0); c.lineTo(-8, -8); c.lineTo(-5, 0); c.lineTo(-8, 8); c.closePath(); c.fill();
      circ(c, 5, 0, 3.8, p.main); circ(c, -11, -7, 2.6 + (s.t % 4 < 2 ? 1 : 0), '#ffd27a'); circ(c, -11, 7, 2.6 + (s.t % 4 < 2 ? 1 : 0), '#ffd27a'); },

    // ── 포자군락 ──
    sworker(c, p, s) { legs(c, 3, 9, 5, s.t, s.moving, FLESH[3], 1.8); blob(c, -2, 0, 9, 7, FLESH[2]); blob(c, -1, 0, 7, 5.4, p.dark); blob(c, 3, 0, 4.4, 4, FLESH[0]);
      circ(c, 5.5, -1.8, 1.3, p.light); circ(c, 5.5, 1.8, 1.3, p.light); c.strokeStyle = FLESH[0]; c.lineWidth = 2; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(6, 2.5 * b); c.quadraticCurveTo(11, 4 * b, 12, 1 * b + Math.sin(s.t * .5) * b); c.stroke(); }
      if (s.cargo) circ(c, -9, 0, 4, s.cargo === 'gas' ? '#e06bd8' : '#ffc35a'); },
    claw(c, p, s) { legs(c, 3, 9, 5, s.t, s.moving, FLESH[3], 1.6); blob(c, -3, 0, 8, 5.5, FLESH[2]); blob(c, -2, 0, 6, 4, p.dark); for (let i = 0; i < 3; i++) blob(c, -6 + i * 3, 0, 1.2, 3.6, p.main);
      blob(c, 4, 0, 4, 3.6, FLESH[1]); circ(c, 6, -1.5, 1.1, '#ffe08a'); circ(c, 6, 1.5, 1.1, '#ffe08a'); const k = Math.sin(s.t * .8) * 1.5;
      c.fillStyle = '#e8dccb'; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(6, 3 * b); c.quadraticCurveTo(14, (6 + k) * b, 15, (1 + k * .3) * b); c.lineTo(9, 1.5 * b); c.closePath(); c.fill(); } },
    spitter(c, p, s) { const w = s.moving ? Math.sin(s.t * .4) * 3 : 0; c.strokeStyle = FLESH[2]; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, w); c.quadraticCurveTo(-7, -w, -1, 0); c.stroke(); c.lineCap = 'butt';
      blob(c, 1, 0, 8, 7.5, FLESH[1]); blob(c, 1, 0, 6, 5.6, p.dark); c.fillStyle = p.main; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(-2, 5 * b); c.lineTo(-7, 12 * b); c.lineTo(2, 7 * b); c.closePath(); c.fill(); }
      blob(c, 7, 0, 4.6, 3.8, FLESH[0]); circ(c, 11, 0, 2.2, '#9be05a'); circ(c, 7.5, -2, 1.1, p.light); circ(c, 7.5, 2, 1.1, p.light); },
    nurse(c, p, s) { legs(c, 2, 8, 3, s.t, s.moving, FLESH[3], 1.6); blob(c, -1, 0, 10, 9, FLESH[1]); const b = 1 + Math.sin(s.t * .15) * .06; blob(c, -2, 0, 7.5 * b, 7 * b, p.dark);
      circ(c, -3, -2, 3, '#ffb7d0'); circ(c, -4, 2.5, 2.4, '#ffb7d0'); circ(c, 0, 1, 2, '#ffd6e4'); blob(c, 7, 0, 3.6, 3.2, FLESH[0]); circ(c, 8.5, 0, 1.3, p.light); },
    brute(c, p, s) { const k = s.moving ? Math.sin(s.t * .3) * 4 : 0; c.fillStyle = FLESH[3]; for (const [x, b] of [[-12, -1], [-12, 1], [2, -1], [2, 1]]) c.fillRect(x + (b > 0 ? k : -k), b > 0 ? 13 : -21, 9, 8);
      blob(c, -2, 0, 20, 16, FLESH[2]); blob(c, -3, 0, 16, 12.5, p.dark); c.fillStyle = FLESH[1]; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-13 + i * 7, 0, 2.6, 11, 0, 0, TAU); c.fill(); }
      c.fillStyle = p.main; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 8, -9); c.lineTo(-11 + i * 8, -16); c.lineTo(-8 + i * 8, -9); c.closePath(); c.fill(); }
      blob(c, 14, 0, 7, 8, FLESH[1]); circ(c, 17, -3, 1.6, '#ffe08a'); circ(c, 17, 3, 1.6, '#ffe08a');
      c.fillStyle = '#efe4d2'; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(16, 5 * b); c.quadraticCurveTo(30, 12 * b, 31, 2 * b); c.lineTo(20, 2 * b); c.closePath(); c.fill(); } },
    drake(c, p, s) { const f = Math.sin(s.t * .5) * 4; c.fillStyle = FLESH[1]; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(2, 2 * b); c.quadraticCurveTo(-4, (18 + f) * b, -14, (16 + f) * b); c.quadraticCurveTo(-8, 8 * b, -6, 2 * b); c.closePath(); c.fill(); }
      c.fillStyle = p.dark; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(0, 3 * b); c.quadraticCurveTo(-4, (12 + f * .6) * b, -10, (12 + f * .6) * b); c.lineTo(-5, 3 * b); c.closePath(); c.fill(); }
      c.strokeStyle = FLESH[2]; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-13, 3, -18, -1); c.stroke(); c.lineCap = 'butt';
      blob(c, 1, 0, 8, 4.5, FLESH[2]); blob(c, 2, 0, 5.5, 3, p.main); circ(c, 8, 0, 3, FLESH[0]); circ(c, 9.5, 0, 1.3, '#ffe08a'); },

    // ── 합체 유닛(upgrade.js). 원점은 몸 중심, +x가 앞쪽 ──
    commando(c, p, s) { const w = Math.sin(s.t * .4) * (s.moving ? 3 : 0); // 특공대: 큰 배낭, 소총 + 유탄 발사기
      circ(c, -3 + w, 6.5, 3.8, STEEL[2]); circ(c, -3 - w, -6.5, 3.8, STEEL[2]);
      shade(c, -14, -7.5, 8, 15, STEEL[1], 2); c.fillStyle = '#ffd27a'; c.fillRect(-12.5, -5, 1.6, 10);
      c.fillStyle = p.dark; c.beginPath(); c.ellipse(0, 0, 8.5, 12, 0, 0, TAU); c.fill();
      circ(c, 1, 0, 6.2, p.main); circ(c, 2.6, 0, 2.9, p.light);
      c.fillStyle = '#1c2230'; c.fillRect(4, -7, 15, 2.6); c.fillStyle = '#3a6a58'; c.fillRect(4, 3, 12, 5.4); c.fillStyle = '#1c2230'; c.fillRect(14, 4, 4, 3.4); },
    titan(c, p, s) { const k = s.moving ? Math.sin(s.t * .22) * 6 : 0, j = s.t % 4 < 2 ? 1.2 : 0; // 거대로봇: 두 다리, 어깨 포 두 문, 등 추진기
      c.fillStyle = STEEL[3]; c.fillRect(-15 + k, -33, 24, 12); c.fillRect(-15 - k, 21, 24, 12);
      c.fillStyle = STEEL[2]; c.fillRect(-9 + k * .5, -24, 12, 9); c.fillRect(-9 - k * .5, 15, 12, 9);
      circ(c, -22, -10, 3.4 + j, '#ffd27a'); circ(c, -22, 10, 3.4 + j, '#ffd27a');
      shade(c, -21, -21, 36, 42, STEEL[1], 7); shade(c, -16, -16, 26, 32, p.dark, 5);
      for (const b of [-1, 1]) { shade(c, -8, b > 0 ? 15 : -28, 24, 13, STEEL[2], 3); c.fillStyle = STEEL[3]; c.fillRect(14, b > 0 ? 18.5 : -24.5, 20, 6); c.fillStyle = STEEL[0]; c.fillRect(30, b > 0 ? 18 : -25, 4, 7); circ(c, 3, b * 21.5, 4.2, p.main); }
      circ(c, 0, 0, 10, p.main); circ(c, 3, 0, 5, p.light); c.fillStyle = '#ffd27a'; c.fillRect(9, -2.5, 9, 5); },
    duelist(c, p, s) { const k = s.moving ? Math.sin(s.t * .6) * 3 : 0; // 쌍날기사: 육각 몸체, 양날, 등 총신
      c.strokeStyle = MECH[3]; c.lineWidth = 3.4;
      for (const [a, b] of [[-1, 1], [1, -1], [-1, -1], [1, 1]]) { c.beginPath(); c.moveTo(-3 * a, 7 * b); c.lineTo(-9 * a + k * b, 15 * b); c.stroke(); }
      c.fillStyle = MECH[1]; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * 13.5, Math.sin(i * TAU / 6) * 12.5); c.fill();
      circ(c, 0, 0, 8.5, p.dark); circ(c, 3, 0, 4.4, p.main);
      c.fillStyle = '#d6dde5'; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(5, 11.5 * b); c.lineTo(24, 5 * b); c.lineTo(8, 5 * b); c.fill(); }
      c.fillStyle = '#20242c'; c.fillRect(6, -2, 17, 4); },
    juggernaut(c, p, s) { const k = s.moving ? Math.sin(s.t * .22) * 5 : 0; // 철갑거신: 네 다리 보행 요새, 쌍포
      c.fillStyle = MECH[3]; for (const [x, b] of [[-22, -1], [-22, 1], [6, -1], [6, 1]]) c.fillRect(x + (b > 0 ? k : -k), b > 0 ? 23 : -35, 17, 12);
      c.fillStyle = MECH[2]; c.beginPath(); c.moveTo(-30, -24); c.lineTo(15, -28); c.lineTo(31, 0); c.lineTo(15, 28); c.lineTo(-30, 24); c.closePath(); c.fill();
      c.fillStyle = MECH[1]; c.beginPath(); c.moveTo(-24, -18); c.lineTo(11, -21); c.lineTo(24, 0); c.lineTo(11, 21); c.lineTo(-24, 18); c.closePath(); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.moveTo(-16, -11); c.lineTo(6, -13); c.lineTo(14, 0); c.lineTo(6, 13); c.lineTo(-16, 11); c.closePath(); c.fill();
      c.fillStyle = '#20242c'; c.fillRect(12, -19, 26, 8); c.fillRect(12, 11, 26, 8); c.fillStyle = MECH[0]; c.fillRect(34, -20, 5, 10); c.fillRect(34, 10, 5, 10);
      circ(c, -3, 0, 8, p.main); circ(c, 0, 0, 3.6, p.light); for (const b of [-1, 1]) circ(c, -20, b * 12, 2.4 + (s.t % 6 < 3 ? .8 : 0), '#ff9a3c'); },
    venom(c, p, s) { const w = s.moving ? Math.sin(s.t * .5) * 3 : 0; // 맹독충: 갈퀴 다리 + 산탄 머리, 독주머니
      legs(c, 3, 12, 7, s.t, s.moving, FLESH[3], 2.2);
      c.strokeStyle = FLESH[2]; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-17, w); c.quadraticCurveTo(-10, -w, -3, 0); c.stroke(); c.lineCap = 'butt';
      blob(c, 0, 0, 11, 9, FLESH[1]); blob(c, 0, 0, 8.5, 6.8, p.dark); blob(c, -3, 0, 4, 3.4, '#9be05a');
      c.fillStyle = p.main; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(-3, 6 * b); c.lineTo(-9, 14 * b); c.lineTo(2, 8 * b); c.closePath(); c.fill(); }
      blob(c, 9, 0, 5.4, 4.6, FLESH[0]); circ(c, 13.5, 0, 2.6, '#9be05a'); circ(c, 10, -2.4, 1.2, p.light); circ(c, 10, 2.4, 1.2, p.light);
      c.fillStyle = '#e8dccb'; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(9, 4 * b); c.quadraticCurveTo(18, 9 * b, 19, 2 * b); c.lineTo(12, 2 * b); c.closePath(); c.fill(); } },
    behemoth(c, p, s) { const k = s.moving ? Math.sin(s.t * .25) * 4 : 0, f = Math.sin(s.t * .2) * 3; // 포자거수: 거대한 몸, 등 날개막, 엄니
      c.fillStyle = FLESH[3]; for (const [x, b] of [[-18, -1], [-18, 1], [4, -1], [4, 1]]) c.fillRect(x + (b > 0 ? k : -k), b > 0 ? 18 : -29, 12, 11);
      c.fillStyle = FLESH[1]; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(-4, 6 * b); c.quadraticCurveTo(-14, (36 + f) * b, -32, (30 + f) * b); c.quadraticCurveTo(-20, 16 * b, -18, 6 * b); c.closePath(); c.fill(); }
      blob(c, -3, 0, 25, 20, FLESH[2]); blob(c, -4, 0, 20, 15.5, p.dark); c.fillStyle = FLESH[1]; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-18 + i * 7, 0, 2.8, 13, 0, 0, TAU); c.fill(); }
      c.fillStyle = p.main; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-19 + i * 8, -12); c.lineTo(-16 + i * 8, -20); c.lineTo(-13 + i * 8, -12); c.closePath(); c.fill(); }
      blob(c, 18, 0, 9, 10, FLESH[1]); circ(c, 22, -4, 2, '#ffe08a'); circ(c, 22, 4, 2, '#ffe08a');
      c.fillStyle = '#efe4d2'; for (const b of [-1, 1]) { c.beginPath(); c.moveTo(20, 6 * b); c.quadraticCurveTo(38, 15 * b, 39, 3 * b); c.lineTo(25, 2 * b); c.closePath(); c.fill(); } },
  },
  // 건물 그림은 build3d.js(RTS.BUILD3D). 여기에는 넣지 않는다.
  buildings: {},
};
// 입체감: 건물 높이(px). 데이터에 height가 있으면 그 값을 쓴다.
function heightOf(d) { const a = RTS.BUILD3D && RTS.BUILD3D[d.art]; if (a) return a.H * .55; return d.height ?? Math.min(12, 4 + Math.min(d.size[0], d.size[1]) * 2.5); }
const art3d = d => RTS.BUILD3D && d && RTS.BUILD3D[d.art]; // 3/4 시점 건물(build3d.js)
function plate(c, w, h, s) { const m = s.m, k = 9; // 3/4 그림이 없는 건물에 쓰는 기본 바닥판. 철갑회는 모서리를 더 깎는다.
  const q = s.faction === 'ironclad' ? 15 : k;
  const path = (i) => { c.beginPath(); c.moveTo(q + i, i); c.lineTo(w - q - i, i); c.lineTo(w - i, q + i); c.lineTo(w - i, h - q - i); c.lineTo(w - q - i, h - i); c.lineTo(q + i, h - i); c.lineTo(i, h - q - i); c.lineTo(i, q + i); c.closePath(); };
  c.fillStyle = m[3]; path(1); c.fill(); c.fillStyle = m[1]; path(3); c.fill(); c.strokeStyle = m[0]; c.lineWidth = 1.5; path(4); c.stroke();
}

RTS.Renderer = function (canvas, app) {
  const ctx = canvas.getContext('2d'), R = { cam: { x: 0, y: 0, z: 1 }, fx: [], decals: [], tracks: [], ghosts: {}, pings: [], bubbles: [] }, built = new Map();
  // 유닛 말풍선: 동시에 2개까지, 같은 유닛이 다시 말하면 바꾼다
  R.say = (id, text, faction) => { R.bubbles = R.bubbles.filter(b => b.id !== id); R.bubbles.push({ id, text, faction, t0: performance.now(), dur: Math.max(1600, text.length * 120 + 900) }); if (R.bubbles.length > 2) R.bubbles.shift(); };
  // 고급 그래픽(WebGL): 전장은 world(화면 밖 2D 캔버스)에 그리고 glfx가 조명·안개를 입혀 아래 캔버스에 낸다.
  // 체력 바·건설 미리보기·드래그 상자 같은 표시는 원래 캔버스(투명)에 그려 조명과 안개를 받지 않게 한다.
  const world = document.createElement('canvas'), wctx = world.getContext('2d'); let gfx = null, gfxTried = false, LON = false, slow = 0, lastNow = 0;
  const lights = [], rgbC = {}, col3 = h => rgbC[h] || (rgbC[h] = h[0] === '#' && h.length >= 7 ? [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255] : [1, 1, 1]);
  const light = (x, y, r, col, i) => { if (LON && i > .01) lights.push(x, y, r, col[0] * i, col[1] * i, col[2] * i); }; // 월드 px
  const fogGL = R.fogGL = { data: null, w: 0, h: 0, v: 0 };
  let bake = null, bakeFor = null, bakeLow = false; const fog = document.createElement('canvas'); const fogC = fog.getContext('2d'); let fogImg = null;
  const ringCol = e => e.team === app.team ? '#7dffa8' : app.G.coop && e.team >= 0 && RTS.ally(app.G, app.team, e.team) ? '#8fd3ff' : e.team === RTS.TRIBE ? (RTS.foe(app.G, app.team, e.team) ? '#ff6a5a' : '#ffe27a') : e.team < 0 ? '#ffe27a' : '#ff6a5a';
  const stateOf = (d, e, t) => ({ t, primal: !!app.G.primal, faction: e.team >= 0 && app.G.teams[e.team] ? app.G.teams[e.team].faction : 'pioneers', tint: d.tint, moving: !!e.path, cargo: e.cargo ? e.cargoType : null, sieged: e.sieged, m: matOf(e.team >= 0 && app.G.teams[e.team]?.faction), facing: e.facing, low: !!app.settings.lowSpec });

  // 지형 그림 열쇠: 같은 맵·시드·타일·높이면 같은 그림이다. 둘이 하기 재접속은 같은 판을 새 게임 객체로 복원하므로, 열쇠가 같으면 다시 굽지 않는다
  //   (A7 Lite에서 최종장 지형 굽기가 수십 초 걸려, 재접속할 때마다 화면이 멈추고 그동안 상대 기기가 연결 끊김으로 판단하는 일이 되풀이됐다)
  let bakeKey = '', tjob = null;
  R.terrainState = () => ({ busy: !!tjob, ms: R.terrainMs || 0, quick: !!(bake && bake.quick), over: bake && bake.over ? bake.over.length : 0 });
  const terrainKey = (G, low) => { let h = 0; const T = G.tiles, E = G.elev; for (let i = 0; i < T.length; i++) h = (h * 31 + (T[i] | 0)) | 0; if (E) for (let i = 0; i < E.length; i++) h = (h * 31 + (E[i] | 0)) | 0; return [RTS.TERRAIN_VER, G.mapId, G.seed, G.w, G.h, low ? 1 : 0, h].join('|'); };
  // 지형 굽기(2026-11-30): ① 이 기기에 저장해 둔 그림이 있으면 그것을 쓴다(IndexedDB, 최근 4개). 맵 타일이 판마다 시드로 조금씩 달라서 같은 판(이어하기·탭이 다시 열린 뒤 재접속)에서만 맞는다 ② 없으면 굽기를 프레임마다 몇 ms씩 나눠 진행한다.
  //   그동안은 칸마다 한 점인 거친 바닥(RTS.bakeTerrainQuick)을 보여 준다. 화면이 멈추지 않으므로 둘이 하기 생존 신호도 계속 간다
  function bakeTerrain(G) {
    const tid = RTS.defs.maps[G.mapId].theme, th = RTS.THEMES[tid] || RTS.THEMES.dusk;
    bakeLow = !!app.settings.lowSpec; const key = terrainKey(G, bakeLow);
    bakeFor = G; R.tracks = []; built.clear();
    fog.width = G.w; fog.height = G.h; fogImg = fogC.createImageData(G.w, G.h); R.decals = []; R.fx = []; R.ghosts = {};
    if (bake && key === bakeKey) return;
    bakeKey = key; bake = RTS.bakeTerrainQuick(G, th); R.terrainBusy = true;
    tjob = { key, gen: terrainJob(G, th, RTS.THEMES[tid] ? tid : 'dusk', bakeLow, key), t0: performance.now() };
  }
  function stepTerrain() { const j = tjob, t0 = performance.now(), end = t0 + (app.settings.lowSpec ? 60 : 50); let r; // 한 프레임에 쓰는 시간. 저사양 200ms → 60ms(2026-12-21): 250ms 넘는 멈춤을 만들지 않는다
    try { do { r = j.gen.next(); } while (!r.done && performance.now() < end); } catch (e) { tjob = null; R.terrainBusy = false; return; }
    R.terrainSlice = performance.now() - t0;
    if (!r.done) return; tjob = null; R.terrainBusy = false; if (j.key === bakeKey && r.value) { bake = r.value; R.terrainMs = Math.round(performance.now() - j.t0); RTS.lastTerrain = { ms: R.terrainMs, cached: !!j.hit, over: bake.over.length, w: bake.width }; } }
  function* terrainJob(G, th, tid, low, key) {
    let hit; tcGet(key).then(v => { hit = v || false; }, () => { hit = false; }); while (hit === undefined) yield;
    if (hit) { try { const cv = yield* terrainFromCache(hit); if (cv) { tcTouch(key); tjob && (tjob.hit = true); return cv; } } catch (e) {} }
    const cv = yield* RTS.bakeTerrainGen(G, th, tid, low); if (!app.demo) tcPut(key, cv); return cv; } // 시작 화면 뒤 구경 판은 저장하지 않는다
  function* terrainFromCache(v) { let a, b; createImageBitmap(v.cv).then(x => { a = x; }, () => { a = false; }); if (v.mask) createImageBitmap(v.mask).then(x => { b = x; }, () => { b = false; }); else b = null;
    while (a === undefined || b === undefined) yield; if (!a || b === false) return null;
    const cv = document.createElement('canvas'); cv.width = a.width; cv.height = a.height; cv.getContext('2d').drawImage(a, 0, 0); cv.over = []; yield;
    if (b && v.cut) { const mk = document.createElement('canvas'); mk.width = b.width; mk.height = b.height; mk.getContext('2d').drawImage(b, 0, 0); yield* RTS.terrainCut(cv, mk, v.cut.list, v.cut.P); }
    return cv; }
  // 저장소: IndexedDB 'kjh-rts-terrain'. 목록과 사용 시각은 localStorage 'kjh-rts:tcache'(오래 안 쓴 것부터 4개 넘으면 지운다)
  const TC_MAX = 4; let tcDB = null;
  const tcOpen = () => tcDB || (tcDB = new Promise((ok, no) => { try { const q = indexedDB.open('kjh-rts-terrain', 1); q.onupgradeneeded = () => q.result.createObjectStore('bake'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); } catch (e) { no(e); } }));
  const tcList = () => { try { const v = JSON.parse(localStorage.getItem('kjh-rts:tcache') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const tcSave = L => { try { localStorage.setItem('kjh-rts:tcache', JSON.stringify(L)); } catch (e) {} };
  const tcTouch = key => { const L = tcList().filter(x => x[0] !== key); L.push([key, Date.now()]); tcSave(L); };
  function tcGet(key) { if (!tcList().some(x => x[0] === key)) return Promise.resolve(null); return tcOpen().then(db => new Promise((ok, no) => { const q = db.transaction('bake').objectStore('bake').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); })); }
  function tcPut(key, cv) { if (!cv || !cv.toBlob || typeof indexedDB === 'undefined') return;
    const blob = (c, type, q) => new Promise(ok => { try { c.toBlob(ok, type, q); } catch (e) { ok(null); } });
    Promise.all([blob(cv, 'image/webp', .92), cv.mask ? blob(cv.mask, 'image/png') : null]).then(([b, m]) => { if (!b || (cv.mask && !m)) return;
      return tcOpen().then(db => new Promise(ok => { const L = tcList().filter(x => x[0] !== key); L.push([key, Date.now()]); L.sort((p, q) => p[1] - q[1]); const drop = L.length > TC_MAX ? L.splice(0, L.length - TC_MAX) : [];
        const tx = db.transaction('bake', 'readwrite'), st = tx.objectStore('bake'); st.put({ cv: b, mask: m, cut: cv.cut || null }, key); for (const d of drop) st.delete(d[0]);
        tx.oncomplete = () => { tcSave(L); ok(); }; tx.onerror = () => ok(); })); }).catch(() => {}); }
  R.terrain = () => bake;

  // ── 특수 효과. 화면 전용이라 Math.random을 써도 된다(게임 상태에는 손대지 않는다). ──
  const rich = () => app.settings.fxRich !== false && !app.settings.lowSpec, depthOn = () => app.settings.depth !== false, rnd = (a, b) => a + Math.random() * (b - a);
  const fx = o => { o.max = o.life; R.fx.push(o); return o; };
  R.canvas = canvas;
  R.fxAt = (k, x, y) => { if (k === 'portalIn') { fx({ k: 'flashwide', x, y, s: 1.2, life: 10 }); sparks(x, y, 10, '#e6d2ff'); fx({ k: 'shock', x, y, s: 1, life: 12, delay: 0 }); } }; // 차원문으로 사라지는 빛(app.js)
  const shake = (x, y, amt) => { if (app.settings.shake === false || !R.onScreen(x, y)) return; R.shake = Math.min(14, Math.max(R.shake || 0, amt)); };
  const zOf = e => { const d = RTS.defOf(e); return d.air ? 20 : d.size && (art3d(d) || depthOn()) ? heightOf(d) : 0; };
  function sparks(x, y, n, col, a0, spread, z = 0) { for (let i = 0; i < n; i++) { const a = a0 === undefined ? rnd(0, TAU) : a0 + rnd(-spread, spread), v = rnd(.05, .14); fx({ k: 'spark', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(6, 11) | 0, c: col }); } }
  function debris(x, y, n, cols, pow, z = 0) { if (!rich()) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.02, .07) * pow; fx({ k: 'debris', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(2, 5) * Math.sqrt(pow), rot: rnd(0, TAU), vr: rnd(-.4, .4), sz: rnd(2, 4.5) * Math.min(1.6, pow), life: rnd(28, 46) | 0, c: cols[i % cols.length] }); } }
  function embers(x, y, n, pow, z = 0) { if (!rich()) return; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.03, .1) * pow; fx({ k: 'ember', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(1.5, 4.5), life: rnd(18, 34) | 0 }); } }
  function smoke(x, y, n, s, spread, delay = 0) { for (let i = 0; i < (rich() ? n : Math.ceil(n / 2)); i++) fx({ k: 'smoke', x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), s: s * rnd(.7, 1.3), vx: rnd(-.006, .006), life: rnd(34, 58) | 0, delay: delay + (i * 3 | 0) }); }
  function scorch(x, y, s, rubble) { const dec = { x, y, s, rot: rnd(0, 3) }; if (rubble) dec.rub = Array.from({ length: rubble }, () => [rnd(-s, s) * .55, rnd(-s, s) * .45, rnd(3, 8), rnd(2, 6), rnd(0, 3), Math.random() < .5 ? '#2a2c33' : '#3f3a34']); R.decals.push(dec); if (R.decals.length > 90) R.decals.shift(); }
  // 폭발: s는 반경(타일). 화구 → 충격파 → 불씨·파편 → 연기 → 그을음.
  function explode(x, y, s, o = {}) {
    const z = o.z || 0;
    fx({ k: 'fireball', x, y, z, s, life: (12 + s * 6) | 0, delay: o.delay || 0 });
    fx({ k: 'shock', x, y, s: s * 1.5, life: 14, delay: o.delay || 0 });
    embers(x, y, Math.round(4 + s * 5), 1 + s * .4, z); smoke(x, y, Math.round(2 + s * 2), 8 + s * 6, s * .3, (o.delay || 0) + 6);
    if (!o.noScorch) scorch(x, y, s * TS * .8);
    shake(x, y, 1.5 + s * 2.2);
  }

  // 강화 표시: 유닛 위 별(★), 건물 왼쪽 위 금색 마름모(단계 수)
  function stars(c, x, y, n) { for (let i = 0; i < n; i++) { const sx = x + (i - (n - 1) / 2) * 9; c.fillStyle = '#1a1206'; star(c, sx, y, 4.6); c.fill(); c.fillStyle = '#ffd25a'; star(c, sx, y, 3.6); c.fill(); } }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
  function levelPips(c, e, d) { const r = RTS.rectOf(e), x = r.x0 * TS + 6, y = r.y0 * TS + 6 - (e.lift || 0);
    for (let i = 0; i < e.lv; i++) { const px = x + i * 11; c.fillStyle = '#1a1206'; c.beginPath(); c.moveTo(px, y - 6); c.lineTo(px + 6, y); c.lineTo(px, y + 6); c.lineTo(px - 6, y); c.closePath(); c.fill();
      c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(px, y - 4.4); c.lineTo(px + 4.4, y); c.lineTo(px, y + 4.4); c.lineTo(px - 4.4, y); c.closePath(); c.fill(); } }
  R.attach = function (G) {
    RTS.on(G, 'merged', ({ e }) => { if (!R.onScreen(e.x, e.y)) return; const d = RTS.defOf(e); fx({ k: 'ring', x: e.x, y: e.y, life: 24, s: d.r * 2.6 }); fx({ k: 'ring', x: e.x, y: e.y, life: 16, s: d.r * 1.4 }); sparks(e.x, e.y, 14, '#ffd27a'); shake(e.x, e.y, 2.5); });
    RTS.on(G, 'leveled', ({ e }) => { if (!R.onScreen(e.x, e.y)) return; fx({ k: 'ring', x: e.x, y: e.y, life: 22, s: 2.4 }); sparks(e.x, e.y, 10, '#ffd27a'); });
    RTS.on(G, 'morphStart', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'ring', x: e.x, y: e.y, life: 14, s: RTS.defOf(e).r * 1.5 }); });
    RTS.on(G, 'morph', ({ e }) => { if (!R.onScreen(e.x, e.y)) return; const d = RTS.defOf(e); fx({ k: 'ring', x: e.x, y: e.y, life: 18, s: d.r * 2 }); sparks(e.x, e.y, 14, '#ffd27a'); shake(e.x, e.y, 2); });
    RTS.on(G, 'superHint', ({ e, text }) => { if (e.team !== app.team) return; R.say(e.id, text, G.teams[e.team].faction); if (R.onScreen(e.x, e.y)) { fx({ k: 'ring', x: e.x, y: e.y, life: 30, s: 2.6 }); sparks(e.x, e.y, 16, '#ffd27a'); } app.sfx && app.sfx('merge', e); }); // 히든 슈퍼 합체 힌트: 유닛이 외친다
    RTS.on(G, 'snipe', ({ e, t }) => { fx({ k: 'beam', x: e.x, y: e.y, x2: t.x, y2: t.y, life: 10, c: '#fff1c2', w: 3 }); fx({ k: 'muzzle', x: e.x, y: e.y, a: Math.atan2(t.y - e.y, t.x - e.x), s: 7, life: 5 }); if (R.onScreen(t.x, t.y)) { fx({ k: 'hit', x: t.x, y: t.y, life: 8 }); sparks(t.x, t.y, 8, '#ffe9a8'); } shake(t.x, t.y, 4); });
    RTS.on(G, 'flyStart', ({ e }) => { if (R.onScreen(e.x, e.y)) { fx({ k: 'dust', x: e.x, y: e.y, s: 22, life: 22 }); fx({ k: 'smoke', x: e.x, y: e.y, s: 6, vx: 0, life: 18 }); } });
    RTS.on(G, 'clones', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'ring', x: e.x, y: e.y, life: 18, s: 2 }); });
    RTS.on(G, 'cloneGone', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'puff', x: e.x, y: e.y, s: 10, life: 18 }); });
    RTS.on(G, 'uncloak', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'ring', x: e.x, y: e.y, life: 12, s: 1 }); });
    RTS.on(G, 'hidePay', ({ e }) => { if (R.onScreen(e.x, e.y)) { fx({ k: 'hit', x: e.x, y: e.y, life: 6 }); sparks(e.x, e.y, 5, '#ff6a5a'); } });
    RTS.on(G, 'cloak', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'ring', x: e.x, y: e.y, life: 16, s: 1.4 }); });
    RTS.on(G, 'burrow', ({ e }) => { if (R.onScreen(e.x, e.y)) { fx({ k: 'dust', x: e.x, y: e.y, s: 26, life: 30 }); fx({ k: 'smoke', x: e.x, y: e.y, s: 7, vx: 0, life: 22 }); } });
    RTS.on(G, 'leapStart', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'dust', x: e.x, y: e.y, s: 22, life: 22 }); });
    RTS.on(G, 'boarded', ({ e }) => { if (R.onScreen(e.x, e.y)) fx({ k: 'ring', x: e.x, y: e.y, life: 10, s: .8 }); });
    RTS.on(G, 'rankStart', ({ e }) => { if (R.onScreen(e.x, e.y)) sparks(e.x, e.y, 5, '#ffd24a'); });
    RTS.on(G, 'ranked', ({ e }) => { if (!R.onScreen(e.x, e.y)) return; fx({ k: 'ring', x: e.x, y: e.y, life: 14, s: 1 }); sparks(e.x, e.y, 5, '#ffd27a'); });
    RTS.on(G, 'shot', ({ e, w }) => { if (!R.onScreen(e.x, e.y)) return; const d = RTS.defOf(e), a = e.facing, rr = (d.r || (d.size ? .9 : .6)) + .2, z = zOf(e), mx = e.x + Math.cos(a) * rr, my = e.y + Math.sin(a) * rr;
      if (!w.speed && (w.range || 0) < 1) fx({ k: 'slash', x: e.x + Math.cos(a) * rr * .7, y: e.y + Math.sin(a) * rr * .7, z, a, life: 7 });
      else { const big = w.art === 'shell', s = w.splash ? 7.5 : big ? 6.5 : 4.2;
        fx({ k: 'muzzle', x: mx, y: my, z, a, s, life: big ? 5 : 3 });
        if (big) { fx({ k: 'smoke', x: mx, y: my, s: 6, vx: Math.cos(a) * .01, life: 26, delay: 1 }); if (e.sieged) shake(e.x, e.y, 2.2); }
        else if (rich() && Math.random() < .5) fx({ k: 'casing', x: e.x, y: e.y, z: z + 4, vx: Math.cos(a + 1.6) * .03, vy: Math.sin(a + 1.6) * .03, vz: 2, life: 14 }); }
      app.sfx(w.splash ? 'thump' : w.speed ? 'shot' : 'slash', e); });
    RTS.on(G, 'impact', ({ x, y, w }) => { if (!R.onScreen(x, y)) return;
      if (w.splash) { explode(x, y, w.splash * .75); app.sfx('boom', { x, y }); }
      else { fx({ k: 'hit', x, y, life: 4 }); sparks(x, y, rich() ? 4 : 2, '#ffe9a8'); } });
    RTS.on(G, 'heal', ({ e, t }) => fx({ k: 'beam', x: e.x, y: e.y, x2: t.x, y2: t.y, life: 6 }));
    RTS.on(G, 'ability', ({ e }) => fx({ k: 'ring', x: e.x, y: e.y, life: 14, s: 1.4 }));
    RTS.on(G, 'death', ({ e }) => { if (!R.onScreen(e.x, e.y)) return; const d = RTS.defOf(e), col = (RTS.TEAM[e.team] || NEUTRAL).main;
      if (d.size) { const [sw, sh] = d.size, big = Math.max(sw, sh), z = depthOn() ? heightOf(d) : 0; // 건물: 여러 번 터지며 무너진다
        for (let i = 0; i < 2 + big; i++) explode(e.x + rnd(-sw, sw) * .35, e.y + rnd(-sh, sh) * .35, rnd(.7, 1.1) * (.6 + big * .25), { delay: i * 4, z, noScorch: true });
        fx({ k: 'shock', x: e.x, y: e.y, s: big * 1.4, life: 20, delay: 6 }); fx({ k: 'flashwide', x: e.x, y: e.y, s: big, life: 8 });
        debris(e.x, e.y, 10 + big * 5, [col, '#59677b', '#8795a8', '#39455a'], 1 + big * .3, z); embers(e.x, e.y, 10 + big * 3, 1.4, z);
        smoke(e.x, e.y, 5 + big * 2, 16 + big * 4, big * .3, 10); scorch(e.x, e.y, big * TS * .7, rich() ? 10 + big * 3 : 4);
        shake(e.x, e.y, d.dropoff ? 13 : 6 + big * 1.5); app.sfx('bigboom', e); }
      else { const bio = (d.tags || []).includes('bio'), z = d.air ? 20 : 0, s = (d.r || .4) * 1.4;
        if (bio) { fx({ k: 'puff', x: e.x, y: e.y, s: s * TS, life: 18 }); debris(e.x, e.y, 4, [col, '#6b5a44'], .7); scorch(e.x, e.y, s * TS * .6); }
        else { explode(e.x, e.y, s, { z }); debris(e.x, e.y, 6 + (s * 6 | 0), [col, '#59677b', '#2a2c33'], 1 + s * .6, z); }
        app.sfx(bio ? 'boom' : d.r > .6 ? 'bigboom' : 'boom', e); } });
  };
  RTS.onScreenPx = (x, y) => R.onScreen(x, y);
  R.onScreen = (x, y) => { const c = R.cam, w = canvas.width / c.z, h = canvas.height / c.z, px = x * TS, py = y * TS; return px > c.x - 64 && py > c.y - 64 && px < c.x + w + 64 && py < c.y + h + 64; };

  // 프레임 수 표시(설정 '프레임 수 표시'). 그래픽 단계 자동 조절은 app.js(성능 기록)에서 한다.
  const PF = { last: 0, fps: 60, g: null, t0: 0, n: 0 };
  function perf(G, now, o, W, H) { const dt = PF.last ? now - PF.last : 16; PF.last = now; if (dt > 0 && dt < 500) PF.fps += (1000 / dt - PF.fps) * .05; R.fps = PF.fps;
    if (G !== PF.g) { PF.g = G; PF.t0 = now; PF.n = 0; }
    if (app.lowAutoMsg && !app.demo) { app.notice && app.notice(app.lowAutoMsg); app.lowAutoMsg = null; }
    // 그림 저장소 감시(5초마다): 적중률·메모리를 기록하고, 저사양에서 3/4 건물 그림을 버렸다 다시 그리는 일이 잦으면 배율 상한을 한 단계 내린다
    if (!PF.cw || now - PF.cw.t > 5000) { const h = B3.hits + UCACHE.hits, m = B3.miss + UCACHE.miss, p0 = PF.cw || { h, m, b3m: B3.miss, t: now };
      const dh = h - p0.h, dm = m - p0.m, b3m = B3.miss - p0.b3m; PF.hit = dh + dm ? dh / (dh + dm) : 1; PF.cw = { h, m, b3m: B3.miss, t: now };
      if (app.settings.lowSpec && !app.demo && !app.paused && now - PF.t0 > 12000 && b3m > 40 && B3.cap > .5) { B3.cap = B3.cap > .75 ? .75 : .5; B3.lowered++; app.notice && app.notice(`건물 그림을 다시 그리는 일이 잦아 그림 해상도를 ${Math.round(B3.cap * 100)}%로 낮췄습니다`); } }
    if (app.settings.fps) { o.save(); o.setTransform(1, 0, 0, 1, 0, 0); const f = Math.round(PF.fps), mb = Math.round((B3.px + UCACHE.px) * 4 / 1e6), txt = f + ' fps' + (app.settings.lowSpec ? ' · 저사양' : R.gl ? (gfx && gfx.low ? ' · GL 낮춤' : ' · GL') : '') + ` · 그림 ${mb}MB ${Math.round((PF.hit ?? 1) * 100)}%` + (app.settings.lowSpec && B3.cap < 1 ? ` · ${Math.round(B3.cap * 100)}%` : '');
      o.font = '700 13px "Chakra Petch",monospace'; const tw = o.measureText(txt).width; o.fillStyle = 'rgba(8,12,22,.75)'; o.fillRect(8, H - 28, tw + 14, 20); o.fillStyle = f >= 50 ? '#7dffa8' : f >= 30 ? '#f2c14e' : '#ff6a5a'; o.fillText(txt, 15, H - 13); o.restore(); } }
  function updateFogGL(G, team) { // 고급 그래픽 안개: 타일마다 0 보임, 140 본 적 있음, 255 처음
    const t = G.teams[team], N = G.w * G.h; if (!fogGL.data || fogGL.data.length !== N) fogGL.data = new Uint8Array(N);
    for (let i = 0; i < N; i++) fogGL.data[i] = t.vis[i] ? 0 : t.seen[i] ? 140 : 255; fogGL.w = G.w; fogGL.h = G.h; fogGL.v++;
  }
  // 테마별 주변광(빛 지도 바탕)과 색조. 주변광이 1보다 낮을수록 불빛이 도드라진다.
  R.LIGHTING = { void: { amb: [.72, .66, .95], tint: [1.02, .98, 1.06] }, jungle: { amb: [.9, .97, .84], tint: [1, 1.03, .97] }, dusk: { amb: [.74, .79, .96], tint: [1, 1, 1.02] }, ochre: { amb: [.97, .86, .74], tint: [1.03, 1, .96] }, frost: { amb: [.84, .91, 1.04], tint: [.98, 1, 1.04] }, moss: { amb: [.78, .88, .78], tint: [1, 1.02, .98] } };
  const amb = () => R.LIGHTING[(RTS.defs.maps[app.G.mapId] || {}).theme] || R.LIGHTING.dusk;
  function screenLights(cam, ox, oy) { const z = cam.z, out = [], W = canvas.width, H = canvas.height;
    for (let i = 0; i < lights.length; i += 6) { const x = (lights[i] - cam.x) * z + ox, y = (lights[i + 1] - cam.y) * z + oy, r = lights[i + 2] * z;
      if (x + r < 0 || y + r < 0 || x - r > W || y - r > H) continue; out.push(x, y, r, lights[i + 3], lights[i + 4], lights[i + 5]); }
    return out; }
  function shocks(cam, ox, oy) { const out = []; // 충격파 굴절: 화면에서 큰 것부터 6개
    for (const f of R.fx) { if (f.k !== 'shock' || f.delay > 0 || f.life <= 0) continue; const k = f.life / f.max, r = f.s * TS * (.25 + 1.1 * (1 - k * k));
      out.push([(f.x * TS - cam.x) * cam.z + ox, (f.y * TS - cam.y) * cam.z + oy, r * cam.z, Math.min(9, 3 + f.s * 2.5) * k * cam.z]); }
    return out.sort((a, b) => b[3] - a[3]); }
  // 날씨 입자: 화면 기준으로 떠다니고 카메라가 움직이면 땅보다 조금 빠르게 밀려 가까이 있는 느낌을 준다.
  const WX = { frost: { n: 90, col: 'rgba(240,248,255,.8)', vx: -.35, vy: .9, sz: [1.2, 2.6], kind: 'snow' }, ochre: { n: 45, col: 'rgba(230,190,130,.28)', vx: 2.6, vy: .25, sz: [6, 16], kind: 'dust' },
    void: { n: 46, col: 'rgba(200,160,255,.6)', vx: .1, vy: -.22, sz: [1, 2.4], kind: 'mote' }, jungle: { n: 36, col: 'rgba(255,250,170,.55)', vx: .3, vy: -.1, sz: [1, 2], kind: 'mote' },
    dusk: { n: 34, col: 'rgba(170,230,255,.55)', vx: .15, vy: -.12, sz: [1, 2], kind: 'mote' }, moss: { n: 40, col: 'rgba(210,240,150,.5)', vx: .25, vy: -.18, sz: [1, 2.2], kind: 'mote' } };
  let wxP = [], wxCam = null, wxTheme = null;
  function drawWeather(c, G, W, H) { if (app.settings.weather === false || !rich()) return; const th = (RTS.defs.maps[G.mapId] || {}).theme, S = WX[th]; if (!S) return;
    if (wxTheme !== th || !wxP.length) { wxTheme = th; wxP = Array.from({ length: S.n }, () => ({ x: Math.random() * W, y: Math.random() * H, s: rnd(S.sz[0], S.sz[1]), p: Math.random() * TAU, d: rnd(.6, 1.4) })); }
    const cam = R.cam, dx = wxCam ? (cam.x - wxCam.x) * cam.z * 1.15 : 0, dy = wxCam ? (cam.y - wxCam.y) * cam.z * 1.15 : 0; wxCam = { x: cam.x, y: cam.y };
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = S.col; c.strokeStyle = S.col; c.lineCap = 'round';
    for (const q of wxP) { q.p += .03; q.x += S.vx * q.d + Math.sin(q.p) * (S.kind === 'snow' ? .4 : .25) - dx; q.y += S.vy * q.d + Math.cos(q.p * .7) * .2 - dy;
      if (q.x < -20) q.x += W + 40; else if (q.x > W + 20) q.x -= W + 40; if (q.y < -20) q.y += H + 40; else if (q.y > H + 20) q.y -= H + 40;
      if (S.kind === 'dust') { c.globalAlpha = .5 + .5 * Math.sin(q.p); c.lineWidth = 1.2; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.s, q.y - q.s * .1); c.stroke(); }
      else { c.globalAlpha = S.kind === 'mote' ? .4 + .6 * Math.abs(Math.sin(q.p * 1.3)) : 1; c.beginPath(); c.arc(q.x, q.y, q.s, 0, TAU); c.fill(); } }
    c.restore(); }
  function updateFog(G, team) {
    const t = G.teams[team], d = fogImg.data, N = G.w * G.h;
    for (let i = 0; i < N; i++) { d[i * 4] = 8; d[i * 4 + 1] = 12; d[i * 4 + 2] = 22; d[i * 4 + 3] = t.vis[i] ? 0 : t.seen[i] ? 135 : 245; }
    fogC.putImageData(fogImg, 0, 0);
  }

  // ── 입체감용 작업 캔버스. 확대율에 맞춰 그려 흐려지지 않게 한다. ──
  const S = {}; for (const n of ['sil', 'unit', 'fin']) { S[n] = document.createElement('canvas'); S[n].width = S[n].height = 8; }
  function fit(cv, W, H) { if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); } const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, cv.width, cv.height); return x; }
  const zq = () => Math.min(2, Math.max(.5, Math.round(Math.min(2, R.cam.z) * 4) / 4)); // 그림 배율: 0.25 단위로 끊어 확대·축소 중에 매번 다시 그리지 않게 한다
  // 3/4 건물 마무리: 진영 질감, 어두운 외곽선, 팀 색 테두리(같은 진영끼리도 색으로 구분).
  const TEX = {};
  function factionTex(f) { if (TEX[f]) return TEX[f]; const cv = document.createElement('canvas'); cv.width = cv.height = 48; const x = cv.getContext('2d'); let q = 7;
    const r = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
    if (f === 'ironclad') { x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 1; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 12 + (j % 2) * 6, cy = j * 12; x.beginPath(); for (let a = 0; a < 6; a++) x.lineTo(cx + Math.cos(a * TAU / 6) * 6, cy + Math.sin(a * TAU / 6) * 6); x.closePath(); x.stroke(); } }
    else if (f === 'swarm') { for (let i = 0; i < 70; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.55)' : 'rgba(255,190,230,.5)'; x.beginPath(); x.arc(r() * 48, r() * 48, .6 + r() * 1.4, 0, TAU); x.fill(); } }
    else { for (let i = 0; i < 40; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.45)'; x.fillRect(r() * 48, r() * 48, 2 + r() * 9, .7); } } // 개척단: 판금 긁힘
    return (TEX[f] = cv); }
  function finishRoof(u, cv, k, P, faction, noBevel) { const W = cv.width, H = cv.height, sil = fit(S.sil, W, H); sil.drawImage(cv, 0, 0);
    u.setTransform(1, 0, 0, 1, 0, 0); if (faction) { u.globalCompositeOperation = 'source-atop'; u.globalAlpha = .14; u.fillStyle = u.createPattern(factionTex(faction), 'repeat'); u.save(); u.scale(k, k); u.fillRect(0, 0, W / k, H / k); u.restore(); u.globalAlpha = 1; }
    const o = Math.max(1, Math.round(1.3 * k)), band = (dx, dy, col, a) => { const b = fit(S.fin, W, H); b.drawImage(sil.canvas, 0, 0); b.globalCompositeOperation = 'destination-out'; b.drawImage(sil.canvas, dx, dy); b.globalCompositeOperation = 'source-in'; b.fillStyle = col; b.fillRect(0, 0, W, H); u.globalAlpha = a; u.drawImage(S.fin, 0, 0, W, H, 0, 0, W, H); u.globalAlpha = 1; };
    if (!noBevel) { band(o, o, '#fff', .3); band(-o, -o, '#000', .38); } // 위·왼쪽 모서리 빛, 아래·오른쪽 그늘
    const ring = (d, col, a) => { const b = fit(S.fin, W, H); for (let i = 0; i < 8; i++) b.drawImage(sil.canvas, Math.round(Math.cos(i * TAU / 8) * d), Math.round(Math.sin(i * TAU / 8) * d)); b.globalCompositeOperation = 'source-in'; b.fillStyle = col; b.fillRect(0, 0, W, H); u.globalCompositeOperation = 'destination-over'; u.globalAlpha = a; u.drawImage(S.fin, 0, 0, W, H, 0, 0, W, H); u.globalAlpha = 1; };
    ring(Math.max(1, Math.round(k)), '#06080d', .8); ring(Math.max(2, Math.round(2.4 * k)), P.main, .75); u.globalCompositeOperation = 'source-over'; }
  // ── 3/4 시점 건물 저장소: 고정 부분(base)과 그림자만 (그림, 팀 색, 진영, 피해 단계, 배율)마다 한 장씩 저장한다. 움직이는 부품(live)은 매 프레임 직접 그린다.
  //    저사양: 배율 상한 B3.cap(기본 1, 기기 메모리 2GB 이하 0.75), 메모리 한도 400만 픽셀. 그림을 버렸다 다시 그리는 일이 잦으면 상한을 한 단계 내린다(autoLow).
  const B3 = { map: new Map(), px: 0, hits: 0, miss: 0, cap: (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 2) ? .75 : 1, win: [], lowered: 0 };
  R.b3cache = B3;
  const SXK = .8, SYK = .42;
  function b3Entry(name, art, w, d, P, st) {
    const k = app.settings.lowSpec ? Math.min(zq(), B3.cap) : zq(), pad = 6, H = art.H, hp = st.hp ?? 1, dmg = hp < .33 ? 2 : hp < .66 ? 1 : 0, slot = dmg ? 1 + (st.id || 0) % 3 : 0;
    const key = name + '|' + P.main + '|' + st.faction + '|' + dmg + slot + '|' + k;
    let e = B3.map.get(key);
    if (e) { B3.hits++; B3.map.delete(key); B3.map.set(key, e); return e; }
    B3.miss++; const cw = Math.ceil((w + pad * 2) * k), ch = Math.ceil((d + H + pad * 2) * k), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const sw = Math.ceil((w + pad * 2 + H * SXK + 8) * k), sh = Math.ceil((d + pad * 2 + H * SYK + 8) * k), scv = document.createElement('canvas'); scv.width = sw; scv.height = sh;
    const u = cv.getContext('2d'), g = scv.getContext('2d'), glows = [];
    const s2 = Object.assign({}, st, { t: 0, id: slot, hp: [1, .5, .2][dmg], busy: false, low: false, hit: false, glow: (x, y, r, col, i) => { glows.push([x, y, r, col3(col), i]); }, emit: () => {} });
    u.setTransform(k, 0, 0, k, pad * k, (pad + H) * k); g.setTransform(k, 0, 0, k, pad * k, pad * k);
    RTS.b3dBase(art, u, g, w, d, P, s2);
    if (dmg && RTS.artDamage) { u.save(); u.globalCompositeOperation = 'source-atop'; u.translate(0, -H); RTS.artDamage(u, w, d + H, s2); u.restore(); }
    finishRoof(u, cv, k, P, art.tex === false ? null : st.faction, true);
    e = { cv, scv, glows, k, pad, H, px: cw * ch + sw * sh }; B3.map.set(key, e); B3.px += e.px;
    const lim = app.settings.lowSpec ? 4e6 : 8e6; for (const [kk, v] of B3.map) { if (B3.px <= lim) break; B3.map.delete(kk); B3.px -= v.px; }
    return e; }
  // 바닥 그림자(유닛보다 먼저 그린다)
  function drawB3Shadow(c, e, d) { const art = art3d(d); if (!art) return; const P = RTS.TEAM[e.team] || NEUTRAL, st = stateOf(d, e, app.frame); st.id = e.id; st.hp = e.buildT && e.built < e.buildT ? 1 : e.hp / (RTS.stat(app.G, e, 'hp') || d.hp);
    const E = b3Entry(d.art, art, d.size[0] * TS, d.size[1] * TS, P, st), r = RTS.rectOf(e), prog = e.buildT ? Math.min(1, e.built / e.buildT) : 1, a0 = c.globalAlpha;
    c.globalAlpha = a0 * .34 * prog; c.drawImage(E.scv, 0, 0, E.scv.width, E.scv.height, r.x0 * TS - E.pad, r.y0 * TS - E.pad, E.scv.width / E.k, E.scv.height / E.k); c.globalAlpha = a0; }
  R.b3Top = d => { const a = art3d(d); return a ? a.H / TS : 0; }; // 건물이 바닥판 위로 솟는 높이(칸). 선택 판정·가림 처리에 쓴다
  let unitLight = null;
  // 유닛 그림 저장소: (그림, 팀 색, 진영, 종류, 방향 16칸, 움직임 단계, 상태, 크기, 배율)마다 한 번 그려 두고 매 프레임 복사한다.
  // 방향 칸 사이는 복사할 때 남은 각도만큼 돌린다(빛 방향 오차 ±11°). 메모리는 픽셀 수 한도(UCACHE.budget)를 넘으면 오래 안 쓴 그림부터 버린다.
  const UCACHE = { map: new Map(), px: 0, budget: 7e6, dirs: 16, phases: 6, hits: 0, miss: 0 };
  R.ucache = UCACHE;
  function unitSpriteCached(name, fn, P, st, facing, size) {
    const k = Math.min(2, Math.max(.5, Math.round(Math.min(2, R.cam.z) * 4) / 4)), N = UCACHE.dirs, /* 3/4 시점 입체 그림은 방향마다 따로 저장하고 돌리지 않는다(16방향) */ fb = ((Math.round(facing / TAU * N) % N) + N) % N, fq = fb * TAU / N;
    const ph = Math.floor(st.t / 3) % UCACHE.phases; st.t = ph * 3 + (st.moving ? 0 : 0);
    const key = name + '|' + P.main + '|' + st.faction + '|' + (st.tint || 0) + '|' + fb + '/' + N + '|' + ph + '|' + (st.moving ? 1 : 0) + (st.cargo || '') + (st.sieged ? 1 : 0) + (st.low ? 1 : 0) + (depthOn() ? 'D' : '') + '|' + Math.round(size) + '|' + k;
    let e = UCACHE.map.get(key);
    if (e) { UCACHE.hits++; UCACHE.map.delete(key); UCACHE.map.set(key, e); }
    else { UCACHE.miss++; const L = Math.max(76, Math.ceil(size * 2.5)), px = Math.ceil(L * k), cv = document.createElement('canvas'); cv.width = cv.height = px; const u = cv.getContext('2d');
      u.setTransform(k, 0, 0, k, L / 2 * k, L / 2 * k); u.rotate(fq); fn(u, P, st);
      u.setTransform(k, 0, 0, k, L / 2 * k, L / 2 * k); const sc = Math.max(.8, size / 13); u.scale(sc, sc); u.globalCompositeOperation = 'source-atop';
      if (!unitLight) { unitLight = u.createRadialGradient(-5, -6, 1, -5, -6, 19); unitLight.addColorStop(0, 'rgba(255,255,255,.34)'); unitLight.addColorStop(.42, 'rgba(255,255,255,0)'); unitLight.addColorStop(.68, 'rgba(0,0,0,0)'); unitLight.addColorStop(1, 'rgba(0,0,0,.42)'); }
      u.fillStyle = unitLight; u.fillRect(-L, -L, L * 2, L * 2);
      // ── 3/4 시점: 위에서 본 그림을 세로로 살짝 눌러(보는 각도) 윗면으로 쓰고, 그 아래에 어둡게 칠한 같은 모양을 높이 H만큼 쌓아 옆면을 만든다
      //    (스프라이트 쌓기). 방향마다 한 번만 만들고 돌리지 않으므로 옆면은 늘 아래(남쪽)로 보인다. 높이: 작은 보병 3px ~ 큰 유닛 7px
      if (depthOn()) { const H = Math.round(Math.min(7, 2 + size * .3)), SQ = .84, top = fit(S.sil, px, px); top.drawImage(cv, 0, 0); const dk = fit(S.fin, px, px); dk.drawImage(cv, 0, 0); dk.globalCompositeOperation = 'source-atop'; dk.fillStyle = 'rgba(8,10,16,.62)'; dk.fillRect(0, 0, px, px); dk.globalCompositeOperation = 'source-over';
        u.setTransform(1, 0, 0, 1, 0, 0); u.globalCompositeOperation = 'source-over'; u.clearRect(0, 0, px, px); const oy = px * (1 - SQ) / 2, hk = H * k;
        for (let z = 0; z < hk; z += Math.max(1, k * .9)) u.drawImage(S.fin, 0, 0, px, px, 0, oy - z, px, px * SQ);
        u.drawImage(S.sil, 0, 0, px, px, 0, oy - hk, px, px * SQ); }
      e = { cv, L, px }; UCACHE.map.set(key, e); UCACHE.px += px * px;
      for (const [kk, v] of UCACHE.map) { if (UCACHE.px <= UCACHE.budget) break; UCACHE.map.delete(kk); UCACHE.px -= v.px * v.px; } }
    return { cv: e.cv, L: e.L, rot: depthOn() ? 0 : facing - fq };
  }
  // 움직이는 부품이 있는 유닛(RTS.art.live, unitart.js): 발(평면일 때만) → 저장한 몸통 → 부품. 부품은 정지 모습을 작은 그림으로 저장해 두고
  // 매 프레임 move(s)만큼 옮겨·돌려 찍는다. 3/4 시점이면 몸통 저장 그림과 같은 변환(16방향 칸, 세로 0.84배, 윗면은 높이 H만큼 위)을 쓴다.
  const liveArt = (d, st) => { if (app.settings.liveParts === false || app.settings.lowSpec) return null; const L = RTS.art.live && RTS.art.live[d.art]; return L && (!L.use || L.use(st)) ? L : null; };
  const PCACHE = new Map(); R.pcache = PCACHE;
  function partSprite(name, i, q, P, st, k) { const key = name + '|' + i + '|' + P.main + '|' + st.faction + '|' + (q.tint ? st.tint || 0 : '') + '|' + k; let e = PCACHE.get(key);
    if (!e) { const [x0, y0, x1, y1] = q.box, w = Math.ceil((x1 - x0) * k) + 2, h = Math.ceil((y1 - y0) * k) + 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const u = cv.getContext('2d'); u.setTransform(k, 0, 0, k, 1 - x0 * k, 1 - y0 * k); q.draw(u, P, Object.assign({}, st, { t: 0, moving: false, recoil: 0 }));
      const dk = document.createElement('canvas'); dk.width = w; dk.height = h; const g = dk.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,10,16,.62)'; g.fillRect(0, 0, w, h); // 옆면(두께)용 어두운 그림
      e = { cv, dk, x: x0 - 1 / k, y: y0 - 1 / k, w: w / k, h: h / k }; if (PCACHE.size > 600) PCACHE.clear(); PCACHE.set(key, e); }
    return e; }
  function drawLiveUnit(c, d, e, LV, P, st, x, y, alpha) { const size = d.r * TS, dep = depthOn(), N = UCACHE.dirs, f = e.facing;
    const fq = (((Math.round(f / TAU * N) % N) + N) % N) * TAU / N, H = dep ? Math.round(Math.min(7, 2 + size * .3)) : 0, a0 = c.globalAlpha, k = Math.min(2, Math.max(.5, Math.round(Math.min(2, R.cam.z) * 4) / 4));
    const parts = (under, z, dark) => { c.save(); c.translate(x, y - z); if (dep) { c.scale(1, .84); c.rotate(fq); } else c.rotate(f);
      LV.parts.forEach((q, i) => { if (!!q.under !== under) return; const s = partSprite(d.art, i, q, P, st, k), [dx, dy, r] = q.move(st), im = dark ? s.dk : s.cv;
        if (r) { c.save(); c.translate(q.pivot[0] + dx, q.pivot[1] + dy); c.rotate(r); c.drawImage(im, s.x - q.pivot[0], s.y - q.pivot[1], s.w, s.h); c.restore(); }
        else c.drawImage(im, s.x + dx, s.y + dy, s.w, s.h); }); c.restore(); };
    if (alpha !== 1) c.globalAlpha = a0 * alpha;
    if (!dep) parts(true, 0); // 3/4 시점에서는 발이 몸통 아래에 가려지므로 몸통 그림에 넣는다(s.feet)
    const sp = unitSpriteCached(d.art + '#b', LV.base, P, Object.assign({}, st, { t: 0, moving: false, feet: dep }), f, size); c.save(); c.translate(x, y); if (sp.rot) c.rotate(sp.rot); c.drawImage(sp.cv, -sp.L / 2, -sp.L / 2, sp.L, sp.L); c.restore();
    if (dep) parts(false, H - 2, true); parts(false, H); c.globalAlpha = a0; } // 3/4 시점: 어두운 그림을 2px 아래에 먼저 찍어 부품에도 두께가 보이게
  function unitSprite(fn, P, st, facing, size, hit) { // 유닛: 몸체를 그린 뒤 고정된 방향의 빛을 입혀 둥글게 보이게 한다
    const k = Math.min(2, R.cam.z), L = Math.max(76, Math.ceil(size * 2.5)), px = Math.ceil(L * k), u = fit(S.unit, px, px); // 큰 합체 유닛은 그림 판을 키운다
    u.setTransform(k, 0, 0, k, L / 2 * k, L / 2 * k); u.rotate(facing); fn(u, P, st);
    u.setTransform(k, 0, 0, k, L / 2 * k, L / 2 * k); const sc = Math.max(.8, size / 13); u.scale(sc, sc); u.globalCompositeOperation = 'source-atop';
    if (!unitLight) { unitLight = u.createRadialGradient(-5, -6, 1, -5, -6, 19); unitLight.addColorStop(0, 'rgba(255,255,255,.34)'); unitLight.addColorStop(.42, 'rgba(255,255,255,0)'); unitLight.addColorStop(.68, 'rgba(0,0,0,0)'); unitLight.addColorStop(1, 'rgba(0,0,0,.42)'); }
    u.fillStyle = unitLight; u.fillRect(-L, -L, L * 2, L * 2); if (hit) { u.fillStyle = 'rgba(255,255,255,.55)'; u.fillRect(-L, -L, L * 2, L * 2); }
    return { px, L };
  }

  function drawBuilding(c, G, e, d, a, ghost) {
    const r = RTS.rectOf(e), P = RTS.TEAM[e.team] || NEUTRAL, w = d.size[0] * TS, h = d.size[1] * TS, st = stateOf(d, e, app.frame); st.down = e.downUntil > G.tick;
    c.save(); c.translate(r.x0 * TS, r.y0 * TS);
    if (ghost) c.globalAlpha = .55;
    const prog = e.buildT ? Math.min(1, e.built / e.buildT) : 1, art0 = plate, base = c.globalAlpha;
    // 그림 상태: 생산 중·체력·빛·연기(build3d.js live). 빛과 연기는 건물 안 좌표 → 월드 px
    const ox0 = r.x0 * TS, oy0 = r.y0 * TS;
    if (!ghost && e.id) { st.id = e.id; st.busy = !!(e.prod && e.prod.length); st.hp = prog < 1 ? 1 : e.hp / (RTS.stat(G, e, 'hp') || d.hp);
      if (LON && prog >= 1 && !st.down) st.glow = (x, y, rr, col, i) => light(ox0 + x, oy0 + y, rr, col3(col), i);
      if (prog >= 1 && R.onScreen(e.x, e.y)) st.emit = (k, x, y) => { const wx = (ox0 + x) / TS, wy = (oy0 + y) / TS, z = 0;
        if (k === 'smoke') fx({ k: 'smoke', x: wx, y: wy, z, s: 5, vx: .004, life: 40 }); else if (k === 'steam') fx({ k: 'steam', x: wx, y: wy, z, s: 6, life: 30 }); else if (k === 'spark' && rich()) sparks(wx, wy, 3, '#ffd27a', undefined, 0, z); }; }
    const art = (cc, ww, hh, PP, ss) => { art0(cc, ww, hh, PP, ss); if (ss.hp < .66 && RTS.artDamage) RTS.artDamage(cc, ww, hh, ss); };
    const A3 = art3d(d);
    if (A3) { // 3/4 시점: 저장한 고정 부분 + 움직이는 부품
      const E = b3Entry(d.art, A3, w, h, P, st), X = -E.pad, Y = -E.pad - E.H, DW = E.cv.width / E.k, DH = E.cv.height / E.k;
      if (st.glow && prog >= 1) for (const g of E.glows) light(ox0 + g[0], oy0 + g[1], g[2], g[3], g[4]);
      if (prog < 1) { c.globalAlpha = base * .45; c.drawImage(E.cv, X, Y, DW, DH); c.globalAlpha = base; const y0 = Y + DH * (1 - prog); c.save(); c.beginPath(); c.rect(X, y0, DW, DH); c.clip(); c.drawImage(E.cv, X, Y, DW, DH); c.restore();
        if (RTS.artScaffold && !ghost) RTS.artScaffold(c, w, h, prog, app.frame + (e.id || 0) * 13, -E.H * prog); c.fillStyle = '#ffcb5c'; c.fillRect(X + E.pad, Math.max(y0, -E.H) - 1.5, w, 3); }
      else { c.drawImage(E.cv, X, Y, DW, DH); if (!ghost && e.hitAt && G.tick - e.hitAt < 2) { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = base * .28; c.drawImage(E.cv, X, Y, DW, DH); c.globalCompositeOperation = g0; c.globalAlpha = base; }
        RTS.b3dLive(A3, c, w, h, P, st); } // st.glow·st.emit은 위에서 건물 안 좌표 → 월드로 바꿔 둔 것(높이는 그림 좌표에 이미 들어 있다)
    } else { // 3/4 그림이 없는 건물(새로 넣고 아직 그림을 안 그린 경우): 기본 바닥판
      c.globalAlpha = base * (prog < 1 ? .5 : 1); art(c, w, h, P, st); c.globalAlpha = base;
      if (prog < 1) { c.beginPath(); c.rect(0, h * (1 - prog), w, h * prog); c.save(); c.clip(); art(c, w, h, P, st); c.restore(); if (RTS.artScaffold && !ghost) RTS.artScaffold(c, w, h, prog, app.frame + (e.id || 0) * 13, 0);
        c.fillStyle = '#ffcb5c'; c.fillRect(0, h * (1 - prog) - 1.5, w, 3); }
    }
    c.globalAlpha = base;
    if (prog >= 1 && !ghost && e.hp < d.hp * .25 && app.frame % 5 === 0 && R.onScreen(e.x, e.y)) fx({ k: 'fire', x: e.x + rnd(-.3, .3) * d.size[0], y: e.y + rnd(-.3, .3) * d.size[1], z: depthOn() ? heightOf(d) : 0, life: rnd(16, 26) | 0 });
    if (e.tribeHall && !ghost && G.tribe) { const T = G.tribe, me = app.team, r = me >= 0 ? T.rel[me] : '', txt = '잿빛 부족' + (T.dead ? '' : r ? ' · ' + RTS.tribeRelName(r) : ''); c.font = '600 12px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(8,12,22,.78)'; c.fillRect(w / 2 - 54, h + 3, 108, 17); c.fillStyle = r === 'ally' ? '#9dffb5' : r === 'hostile' ? '#ff9a8a' : '#e6f7c6'; c.fillText(txt, w / 2, h + 16); c.textAlign = 'start'; }
    if (e.branch && !ghost) { c.font = '600 12px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(8,12,22,.78)'; c.fillRect(w / 2 - 44, h + 3, 88, 17); c.fillStyle = '#ffe6b0'; c.fillText(RTS.defs.branches[e.branch].name, w / 2, h + 16); c.textAlign = 'start'; }
    if (e.company && !ghost) { const co = G.market.cos[e.company]; c.font = '600 12px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center'; const label = RTS.defs.companies[e.company].name + ' ' + co.price.toFixed(1); c.fillStyle = 'rgba(8,12,22,.78)'; c.fillRect(w / 2 - 50, h + 3, 100, 17); c.fillStyle = st.down ? '#ff8a7a' : '#fff'; c.fillText(st.down ? '가동 중단' : label, w / 2, h + 16); c.textAlign = 'start'; }
    if (prog < 1 && !ghost && e.id && rich() && R.onScreen(e.x, e.y)) { const was = built.get(e.id); built.set(e.id, e.built); // 짓는 중이면 용접 불꽃
      if (was !== undefined && e.built > was && app.frame % 4 === 0) { const sx = e.x + rnd(-.4, .4) * d.size[0], sy = e.y + rnd(-.4, .4) * d.size[1], z = depthOn() ? heightOf(d) * prog : 0;
        sparks(sx, sy, 3, '#ffe39a', -Math.PI / 2, 1.4, z); fx({ k: 'hit', x: sx, y: sy, z, life: 3 }); } }
    if (LON && !ghost && e.id) { const big = Math.max(w, h), z = depthOn() ? heightOf(d) : 0; // 건물 불빛
      if (prog < 1) light(e.x * TS, e.y * TS, big * .75, [1, .8, .42], .3 + .12 * Math.sin(app.frame * .5 + e.id));
      else if (!st.down) { light(e.x * TS, e.y * TS - z, big * .9, col3(P.main), d.dropoff ? .24 : d.weapon ? .18 : .14);
        if (/extractor/.test(d.art)) light(e.x * TS, e.y * TS - z, big * 1.1, [1, .42, .95], .5);
        if (e.tribeHall) light(e.x * TS, e.y * TS + h * .3, big * 1.2, [1, .6, .25], .6 + .12 * Math.sin(app.frame * .3));
        if (e.hp < d.hp * .25) light(e.x * TS, e.y * TS - z, big * 1.1, [1, .45, .15], .22 + .1 * Math.sin(app.frame * .7)); } }
    if (e.hp < d.hp * .45 && prog >= 1 && app.frame % 7 === 0 && !ghost) R.fx.push({ k: 'smoke', x: e.x + (Math.random() - .5) * d.size[0] * .6, y: e.y + (Math.random() - .5) * d.size[1] * .6, life: 24, max: 24, s: 8 });
    c.restore();
  }
  // ── 자원 그림(2026-12): 광맥 = 바위 더미 위 3/4 시점 호박색 결정 무리, 분출구 = 바위 테두리 구덩이와 빛나는 에테르 웅덩이·갈라진 틈.
  // 움직이지 않는 부분은 (모양 7종 × 남은 양 4단계 × 배율)마다 한 번 그려 저장하고, 매 프레임에는 빛·맥동만 덧그린다.
  const NC = {}, NS = () => app.settings.lowSpec ? 1 : 2;
  const srand = s => { s = (s * 2654435761) >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const nodeCv = (w, h, s) => { const cv = document.createElement('canvas'); cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); const x = cv.getContext('2d'); x.scale(s, s); return [cv, x]; };
  function rock(c, x, y, rx, ry, rnd, top, side) { // 울퉁불퉁한 돌 하나(윗면 밝게, 아래 어둡게)
    const n = 7, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = .78 + rnd() * .3; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    c.fillStyle = side; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py + ry * .55) : c.moveTo(px, py + ry * .55)); c.closePath(); c.fill();
    c.fillStyle = top; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(x - rx * .25, y - ry * .3, rx * .45, ry * .3, 0, 0, TAU); c.fill(); }
  function shard(c, x, b, h, w, lean, P) { // 3/4 시점 결정 하나: 왼쪽 면 밝음, 오른쪽 면 그늘, 가운데 모서리, 끝 반짝임
    const tip = [x + lean, b - h], sL = [x - w * .82 + lean * .62, b - h * .66], sR = [x + w * .86 + lean * .62, b - h * .6], rM = [x + w * .12 + lean * .72, b - h * .72], L = [x - w, b], R = [x + w, b], M = [x + w * .12, b + w * .35];
    const poly = (pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.fill(); };
    let g = c.createLinearGradient(x - w, b - h, x, b); g.addColorStop(0, P.hi); g.addColorStop(.45, P.lit); g.addColorStop(1, P.mid); poly([L, sL, tip, rM, M], g);
    g = c.createLinearGradient(x, b - h, x + w, b); g.addColorStop(0, P.mid); g.addColorStop(1, P.dark); poly([M, rM, tip, sR, R], g);
    poly([sL, tip, rM], P.top); // 끝 윗면
    c.strokeStyle = P.line; c.lineWidth = .7; c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(sL[0], sL[1]); c.lineTo(tip[0], tip[1]); c.lineTo(sR[0], sR[1]); c.lineTo(R[0], R[1]); c.stroke();
    c.strokeStyle = P.edge; c.lineWidth = .9; c.beginPath(); c.moveTo(M[0], M[1]); c.lineTo(rM[0], rM[1]); c.lineTo(tip[0], tip[1]); c.stroke(); // 빛 받는 모서리
    c.strokeStyle = P.core; c.globalAlpha = .6; c.lineWidth = Math.max(.6, w * .16); c.beginPath(); c.moveTo(x - w * .5, b - h * .08); c.lineTo(x - w * .38 + lean * .55, b - h * .6); c.stroke(); c.globalAlpha = 1; } // 왼쪽 면 반사광 줄
  const ORE_P = { hi: '#fff1b0', lit: '#ffc84a', mid: '#e0901f', dark: '#7a3c0e', top: '#ffe28a', line: 'rgba(70,30,6,.85)', edge: 'rgba(255,250,220,.95)', core: '#fff3c8' };
  const ETH_P = { hi: '#ffd6fb', lit: '#f08ce6', mid: '#b4479f', dark: '#4e1648', top: '#ffb8f4', line: 'rgba(40,8,40,.85)', edge: 'rgba(255,235,255,.9)', core: '#fff0ff' };
  function oreSprite(v, st) { // v = 모양(0~6), st = 남은 양 단계(1~4). 그림 원점 = 광맥 왼쪽 위에서 (-8, -34)
    const s = NS(), key = 'o' + v + st + s; if (NC[key]) return NC[key];
    const [cv, c] = nodeCv(80, 72, s), r = srand(v * 7919 + 13), f = st / 4; c.translate(8, 34);
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(36, 31, 34, 8, 0, 0, TAU); c.fill(); // 바닥 그림자(오른쪽 아래로)
    for (let i = 0; i < 7; i++) rock(c, 6 + i * 8.6 + r() * 3, 25 + r() * 4, 6 + r() * 3, 3.6 + r() * 1.4, r, i % 2 ? '#6c5a48' : '#5d4c3d', '#2f241b'); // 바위 더미
    c.fillStyle = 'rgba(255,190,70,.75)'; for (let i = 0; i < 12; i++) c.fillRect(4 + r() * 56, 22 + r() * 9, 1.4, 1.4); // 금빛 알갱이
    const cr = [], n = 8 + (v % 3); for (let i = 0; i < n; i++) { const big = i < 2, mid = i < 5; // 큰 결정 2, 중간 3, 나머지는 둘레 잔결정(앞줄 포함)
      cr.push({ x: big ? 19 + i * 24 + r() * 5 : mid ? 10 + r() * 46 : 4 + r() * 56, b: big ? 24 + r() * 2 : mid ? 22 + r() * 6 : 26 + r() * 6, h: big ? 25 + r() * 8 : mid ? 15 + r() * 7 : 7 + r() * 6, w: big ? 7 + r() * 1.5 : mid ? 4.6 + r() * 1.4 : 2.6 + r() * 1.4, lean: (r() - .5) * (big ? 7 : 11) }); }
    const keep = Math.max(2, Math.round(n * (.35 + .65 * f))), hk = .55 + .45 * f;
    cr.slice(0, keep).sort((a, b) => a.b - b.b).forEach(q => shard(c, q.x, q.b, q.h * hk, q.w * (.8 + .2 * f), q.lean * hk, ORE_P));
    return (NC[key] = { cv }); }
  function ventSprite(v) { // 뒤 = 갈라진 바닥·구덩이·뒤쪽 테두리, 앞 = 앞쪽 테두리 바위와 에테르 결정. 원점 = 분출구 가운데에서 (-44, -40)
    const s = NS(), key = 'v' + v + s; if (NC[key]) return NC[key];
    const r = srand(v * 104729 + 7), [back, b] = nodeCv(88, 84, s), [front, f] = nodeCv(88, 84, s); b.translate(44, 40); f.translate(44, 40);
    b.fillStyle = 'rgba(0,0,0,.3)'; b.beginPath(); b.ellipse(4, 8, 34, 22, 0, 0, TAU); b.fill();
    let g = b.createRadialGradient(0, 2, 6, 0, 2, 34); g.addColorStop(0, '#3a2440'); g.addColorStop(.7, '#2a2230'); g.addColorStop(1, 'rgba(40,34,44,0)'); b.fillStyle = g; b.beginPath(); b.ellipse(0, 2, 34, 26, 0, 0, TAU); b.fill(); // 그을린 바닥
    b.lineCap = b.lineJoin = 'round'; for (let i = 0; i < 7; i++) { let a = i / 7 * TAU + r() * .5, x = Math.cos(a) * 21, y = Math.sin(a) * 14; const pts = [[x, y]]; const a0 = a; // 테두리 밖으로 뻗는 갈라진 틈(지그재그)
      for (let k = 0; k < 4; k++) { a = a0 + (k % 2 ? .55 : -.55) * r(); x += Math.cos(a) * (2.5 + r() * 2.5); y += Math.sin(a) * (1.8 + r() * 2); pts.push([x, y]); }
      for (const [lw, col] of [[1.8, 'rgba(20,8,22,.8)'], [3.2, 'rgba(234,123,224,.12)'], [.9, 'rgba(226,110,214,.75)'], [.4, 'rgba(255,220,252,.8)']]) { b.strokeStyle = col; b.lineWidth = lw; b.beginPath(); pts.forEach(([px, py], j) => j ? b.lineTo(px, py) : b.moveTo(px, py)); b.stroke(); } }
    const rim = (ctx, to) => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + .1; if ((Math.sin(a) > 0) !== to) continue; rock(ctx, Math.cos(a) * 19, Math.sin(a) * 13 - 1, 5.5 + r() * 2.5, 3.6 + r() * 1.4, r, Math.sin(a) > 0 ? '#5a4f5c' : '#6a5e6c', '#272029'); } };
    rim(b, false); // 뒤쪽 테두리
    g = b.createRadialGradient(0, 0, 2, 0, 0, 17); g.addColorStop(0, '#120814'); g.addColorStop(1, '#2b1a2e'); b.fillStyle = g; b.beginPath(); b.ellipse(0, 0, 16, 10.5, 0, 0, TAU); b.fill(); // 구덩이 속
    b.strokeStyle = 'rgba(0,0,0,.5)'; b.lineWidth = 1.5; b.beginPath(); b.ellipse(0, -1, 16, 10, 0, Math.PI, TAU); b.stroke();
    rim(f, true); // 앞쪽 테두리(웅덩이 빛 위에 덮음)
    const sh = [[-22, 6, 13, 3.6, -3], [-17, 12, 8, 2.6, 2], [21, 4, 11, 3.2, 3], [16, 14, 7, 2.4, -2]]; if (v % 2) sh.length = 3; for (const [x, y, h, w, l] of sh) shard(f, x, y, h, w, l, ETH_P);
    return (NC[key] = { back, front }); }
  function drawNode(c, G, e, d) {
    if (d.resource === 'ore') { const X = (e.x - 1) * TS, Y = (e.y - .5) * TS, k = Math.max(0, e.amount / d.amount), v = e.id * 37 % 7, sp = oreSprite(v, Math.max(1, Math.min(4, Math.ceil(k * 4)))), t = app.frame;
      c.drawImage(sp.cv, X - 8, Y - 34, 80, 72);
      const p = .5 + .5 * Math.sin(t * .045 + e.id * 1.7); glowAt(c, X + 32, Y + 14, 22, '#ffcf6a', .08 + .1 * p * (.4 + .6 * k)); // 속에서 은은히 맥동
      light(e.x * TS, e.y * TS, 64, [1, .74, .32], .1 + .08 * k);
      if (rich() && Math.random() < .014) fx({ k: 'glint', x: e.x + rnd(-.8, .8), y: e.y - .5 + rnd(-.4, .45), life: 16 });
    } else { const X = e.x * TS, Y = e.y * TS; if (e.ext) return; const t = app.frame, p = Math.sin(t * .08 + e.id), sp = ventSprite(e.id % 4);
      light(X, Y, 100, [1, .4, .95], .5 + p * .12);
      c.drawImage(sp.back, X - 44, Y - 40, 88, 84);
      glowAt(c, X, Y, 24 + p * 2, '#ea7be0', .55 + p * .15); glowAt(c, X, Y - 1, 11 + p * 2, '#ffe0fb', .7); // 에테르 웅덩이
      c.fillStyle = 'rgba(255,225,252,.85)'; for (let i = 0; i < 3; i++) { const a = t * .03 + i * 2.1 + e.id; c.fillRect(X + Math.cos(a) * 9 - .8, Y + Math.sin(a) * 5.5 - .8, 1.6, 1.6); } // 소용돌이 빛
      c.drawImage(sp.front, X - 44, Y - 40, 88, 84);
      if (app.frame % 11 === e.id % 11) R.fx.push({ k: 'steam', x: e.x, y: e.y - .1, life: 30, max: 30, s: 7 }); }
  }

  R.draw = function (alpha) {
    const G = app.G, me = app.team; if (!G) return;
    if (bakeFor !== G || bakeLow !== !!app.settings.lowSpec) bakeTerrain(G);
    if (tjob) stepTerrain();
    const wantGL = app.settings.gl !== false && !app.settings.lowSpec;
    if (wantGL && !gfxTried && canvas.parentNode) { gfxTried = true; try { gfx = RTS.GLFX(canvas.parentNode, canvas); } catch (err) { gfx = null; } }
    const glOn = !!(wantGL && gfx && gfx.ok); if (gfx) gfx.show(glOn); R.gl = LON = glOn; lights.length = 0;
    if (glOn && (world.width !== canvas.width || world.height !== canvas.height)) { world.width = canvas.width; world.height = canvas.height; }
    const now = performance.now(); if (glOn && lastNow && !gfx.low) { slow = now - lastNow > 40 ? slow + 1 : Math.max(0, slow - 2); if (slow > 120) { gfx.low = true; app.notice && app.notice('기기가 느려 빛 번짐·구름 그림자를 줄였습니다'); } } lastNow = now;
    const c = glOn ? wctx : ctx, cam = R.cam, W = canvas.width, H = canvas.height, t = app.frame;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0a0f18'; c.fillRect(0, 0, W, H);
    let ox = 0, oy = 0; if (R.shake > .3) { ox = rnd(-R.shake, R.shake); oy = rnd(-R.shake, R.shake); R.shake *= .86; } else R.shake = 0; // 폭발 흔들림(화면만)
    c.setTransform(cam.z, 0, 0, cam.z, -cam.x * cam.z + ox, -cam.y * cam.z + oy);
    c.imageSmoothingEnabled = true;
    const vw = W / cam.z, vh = H / cam.z, sx = Math.max(0, cam.x), sy = Math.max(0, cam.y), sw = Math.min(G.w * TS - sx, vw), sh = Math.min(G.h * TS - sy, vh); // 월드 px 기준(저사양 굽기는 절반 크기라 bake.width를 쓰면 지형이 반만 그려진다)
    const bk = bake.width / (G.w * TS); if (sw > 0 && sh > 0) c.drawImage(bake, sx * bk, sy * bk, sw * bk, sh * bk, sx, sy, sw, sh);
    for (const d of R.decals) if (R.onScreen(d.x, d.y)) { const X = d.x * TS, Y = d.y * TS; glowAt(c, X, Y, d.s * 1.25, '#0a0806', .5); // 그을음 + 잔해
      if (d.rub) for (const [dx, dy, w, h, r, col] of d.rub) { c.save(); c.translate(X + dx, Y + dy); c.rotate(r); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(-w / 2, -h / 2, w, 1); c.restore(); } }

    if (RTS.drawWater && G.water && rich()) RTS.drawWater(c, G, t, cam, vw, vh); // 물결 반짝임(s2art.js)
    if (RTS.drawS3Ground && G.camp) RTS.drawS3Ground(c, G, t, { me, low: !!app.settings.lowSpec, bake: app.settings.lowSpec && !tjob && !bake.quick ? bake : null, light: LON ? light : null, on: (x, y, r) => x * TS > cam.x - r * TS && x * TS < cam.x + vw + r * TS && y * TS > cam.y - r * TS && y * TS < cam.y + vh + r * TS,
      sprite: (q, d, X, Y) => { const sp = unitSpriteCached(d.art, RTS.art.units[d.art], NEUTRAL, stateOf(d, { id: 1, buffs: [], hp: 1, facing: .6 }, 0), .6, d.r * TS); q.save(); q.translate(X, Y); if (sp.rot) q.rotate(sp.rot); q.drawImage(sp.cv, -sp.L / 2, -sp.L / 2, sp.L, sp.L); q.restore(); } }); // 시즌 3 풀밭·웅덩이(s3ground.js)
    if (RTS.drawPortals && G.camp) RTS.drawPortals(c, G, t, light); // 차원문
    R.tracks = R.tracks.filter(k => { k.life--; if (!R.onScreen(k.x, k.y)) return k.life > 0; const a = Math.min(1, k.life / 60) * .3; c.save(); c.translate(k.x * TS, k.y * TS); c.rotate(k.a); // 바퀴·궤도 자국
      c.fillStyle = `rgba(0,0,0,${a})`; c.fillRect(-3, -k.w, 6, 2.4); c.fillRect(-3, k.w - 2.4, 6, 2.4); c.restore(); return k.life > 0; });
    if (R.tracks.length > 500) R.tracks.splice(0, R.tracks.length - 500);
    const sel = new Set(app.sel), vis = e => !e.inside && (e.team === me || me < 0 || (e.team < 0 ? RTS.branchKnown(G, me, e) : RTS.visibleTo(G, me, e.x, e.y) && (!RTS.seen || RTS.seen(G, me, e)))); // 수송선 안·탐지 안 된 숨은 유닛은 그리지 않는다
    // 기억된 적 건물
    if (me >= 0 && !G.nofog) { for (const e of G.ents) if (e.team >= 0 && e.team !== me && RTS.defOf(e).size && vis(e)) R.ghosts[e.id] = { def: e.def, team: e.team, x: e.x, y: e.y, built: e.built, buildT: e.buildT };
      for (const id of Object.keys(R.ghosts)) { const g = R.ghosts[id]; if (RTS.visibleTo(G, me, g.x, g.y)) { if (!G.byId[id]) delete R.ghosts[id]; } else if (R.onScreen(g.x, g.y) && G.teams[me].seen[(g.y | 0) * G.w + (g.x | 0)]) drawBuilding(c, G, g, RTS.defs.entities[g.def], alpha, true); } }

    const list = [];
    for (const e of G.ents) { if (e.dead || !R.onScreen(e.x, e.y)) continue; const d = RTS.defOf(e);
      if (d.kind === 'resource') { if (me < 0 || G.nofog || G.teams[me].seen[(e.y | 0) * G.w + (e.x | 0)]) drawNode(c, G, e, d); continue; }
      if (vis(e)) list.push(e); }
    const bl = list.filter(e => RTS.defOf(e).kind === 'building');
    if (depthOn()) for (const e of bl) drawB3Shadow(c, e, RTS.defOf(e)); // 3/4 시점 건물 그림자는 바닥에 먼저
    const drawB = e => { const d = RTS.defOf(e); if (sel.has(e.id)) selBox(c, e, d); drawBuilding(c, G, e, d, alpha); if (e.lv) levelPips(c, e, d);
      if (e.rally && sel.has(e.id)) { c.strokeStyle = 'rgba(120,255,190,.75)'; c.setLineDash([6, 6]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(e.x * TS, e.y * TS); c.lineTo(e.rally.x * TS, e.rally.y * TS); c.stroke(); c.setLineDash([]); circ(c, e.rally.x * TS, e.rally.y * TS, 4, '#78ffbe'); } };
    const us = list.filter(e => RTS.defOf(e).kind === 'unit');
    const pos = e => [(e.px + (e.x - e.px) * alpha) * TS, (e.py + (e.y - e.py) * alpha) * TS];
    for (const e of us) { const d = RTS.defOf(e), [x, y] = pos(e), lift = d.air ? 20 : 0; // 그림자 + 선택 링
      c.fillStyle = d.air ? 'rgba(0,0,0,.22)' : 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(x + 3 + lift * .6, y + 4 + lift * .4, d.r * TS * (d.air ? .8 : 1), d.r * TS * .72, 0, 0, TAU); c.fill();
      if (sel.has(e.id)) { c.strokeStyle = ringCol(e); c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y - lift * 0, d.r * TS + 4, (d.r * TS + 4) * .78, 0, 0, TAU); c.stroke(); } }
    // 그리기 순서: 건물(바닥판 아래 끝)과 지상 유닛을 위에서 아래로 섞어 그린다(3/4 시점에서 앞에 있는 것이 뒤를 가린다). 나는 유닛은 맨 나중
    const drawU = e => { const d = RTS.defOf(e), [x, y] = pos(e), lp = e.leaping ? Math.min(1, (G.tick - e.leaping.at) / (e.leaping.until - e.leaping.at)) : 0, lift = d.air ? 20 + Math.sin(t * .06 + e.id) * 2 : e.leaping ? Math.sin(Math.PI * lp) * 42 : 0;
      // 숨은 유닛: 내 것은 반투명, 탐지된 상대는 흐릿하게. 잠복은 흙더미만 보인다. 도약 중에는 높이 떠서 바닥에 그림자
      if (e.burrowed && RTS.TOXIC) { const rr = RTS.TOXIC.r * (e.burrowAuto ? RTS.TOXIC.autoR : 1) * TS; c.fillStyle = 'rgba(120,200,60,.10)'; c.strokeStyle = 'rgba(150,230,80,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + 2, rr, rr * .78, 0, 0, TAU); c.fill(); c.stroke(); } // 잠복 오염 범위
      if (e.aiming) { const tg = G.byId[e.aiming.t]; if (tg && !tg.dead) { const k = (G.tick - e.aiming.at) / (e.aiming.until - e.aiming.at), [tx, ty] = pos(tg); c.strokeStyle = `rgba(255,60,50,${.25 + .55 * k})`; c.lineWidth = .8 + k * 1.4; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x, y - 6); c.lineTo(tx, ty - 4); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(tx, ty - 4, 10 - k * 6, 0, TAU); c.stroke(); } } // 저격 조준선
      const hid = (RTS.stealthed && RTS.stealthed(G, e)) || e.burrowed, a0 = c.globalAlpha; if (hid) { if (e.burrowed) { c.fillStyle = 'rgba(70,46,30,.75)'; c.beginPath(); c.ellipse(x, y + 2, d.r * TS * 1.1, d.r * TS * .6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,86,60,.7)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.7 + e.id) * d.r * TS * .7, y + 2 + Math.sin(i * 1.7 + e.id) * d.r * TS * .35, 2, 0, TAU); c.fill(); } }
        c.globalAlpha = a0 * (e.team === me ? (e.burrowed ? .3 : .45) : .55); } else if (e.expire) c.globalAlpha = a0 * .72; // 분신은 조금 투명
      if (e.leaping) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + lift * .3, y + 3, d.r * TS * (1 - lp * .3 * (1 - lp) * 2), d.r * TS * .5, 0, 0, TAU); c.fill(); }
      if (d.bill) { c.strokeStyle = d.glow; c.lineWidth = 2; c.globalAlpha = .55 + .25 * Math.sin(t * .1); c.beginPath(); c.ellipse(x, y - lift + 10, d.r * TS * 1.15, d.r * TS * .6, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; } // 견습 지휘관: 발밑 고리만
      else if (d.hero && RTS.heroGlow) RTS.heroGlow(c, x, y - lift, d.r * TS, t, light, d.glow); // 주인공 빛
      if ((d.naval || (d.hover && G.water && [4, 5].includes(RTS.tile(G, e.x | 0, e.y | 0)))) && e.path && RTS.wake && !hid) RTS.wake(c, x, y, e.facing, d.r * TS, t); // 배 물결(호버크래프트는 물 위에서)
      if ((e.shieldUntil || 0) > G.tick && RTS.drawShield) RTS.drawShield(c, x, y, RTS.HOVER.shieldR * TS, t, e.shieldUntil - G.tick); // 호버크래프트 방어막
      const fn = RTS.art.units[d.art] || RTS.art.units.trooper, hit = e.hitAt && G.tick - e.hitAt < 2;
      if (e.path && !d.air && !d.naval && rich() && (t + e.id) % 9 === 0) { const bio = (d.tags || []).includes('bio');
        if (!bio && d.r >= .55) R.tracks.push({ x: e.x, y: e.y, a: e.facing, w: d.r * TS * .7, life: 150 });
        if ((t + e.id) % 18 === 0) fx({ k: 'dust', x: e.x - Math.cos(e.facing) * d.r * .9, y: e.y - Math.sin(e.facing) * d.r * .9, s: d.r * TS * .8, life: 28 }); }
      if (LON) { light(x, y - lift, d.r * TS * 3, col3((RTS.TEAM[e.team] || NEUTRAL).main), d.air ? .3 : .2); if (d.air) light(x - Math.cos(e.facing) * 12, y - lift - Math.sin(e.facing) * 12, 30, [1, .7, .35], .45); }
      if (d.air) { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + 6, y + 4, d.r * TS * .9, d.r * TS * .55, 0, 0, TAU); c.fill(); } // 나는 유닛 그림자
      if (d.bill && RTS.drawBill && RTS.drawBill(c, d, x, y - lift, e, !!e.path, t, !!app.settings.lowSpec)) { if (hit && t % 2) glowAt(c, x, y - 14, 20, '#ff8a70', .5); }
      else if (hit) { const sp = unitSprite(fn, RTS.TEAM[e.team] || NEUTRAL, stateOf(d, e, t + e.id * 3), e.facing, d.r * TS, hit); c.drawImage(S.unit, 0, 0, sp.px, sp.px, x - sp.L / 2, y - lift - sp.L / 2, sp.L, sp.L); }
      else { const P = RTS.TEAM[e.team] || NEUTRAL, st = stateOf(d, e, t + e.id * 3), LV = liveArt(d, st);
        if (LV) { st.recoil = e.firedAt != null ? Math.max(0, 1 - (G.tick - e.firedAt) / 3) : 0; drawLiveUnit(c, d, e, LV, P, st, x, y - lift, 1); }
        else { const sp = unitSpriteCached(d.art, fn, P, st, e.facing, d.r * TS); c.save(); c.translate(x, y - lift); if (sp.rot) c.rotate(sp.rot); c.drawImage(sp.cv, -sp.L / 2, -sp.L / 2, sp.L, sp.L); c.restore(); } }
      if (e.morphing) { const m = e.morphing, f = Math.min(1, (G.tick - m.at) / (m.until - m.at)), rr = d.r * TS + 8; c.lineWidth = 4; c.strokeStyle = 'rgba(20,14,4,.75)'; c.beginPath(); c.arc(x, y - lift, rr, 0, TAU); c.stroke();
        c.strokeStyle = '#ffe6a6'; c.beginPath(); c.arc(x, y - lift, rr, -Math.PI / 2, -Math.PI / 2 + f * TAU); c.stroke(); c.fillStyle = `rgba(255,236,170,${.18 + .18 * Math.sin(t * .5)})`; c.beginPath(); c.arc(x, y - lift, d.r * TS + 4, 0, TAU); c.fill();
        if (t % 6 === 0) sparks(x / TS, (y - lift) / TS, 2, '#ffe6a6'); if (LON) light(x, y - lift, d.r * TS * 4, [1, .9, .6], .45); }
      if (e.stunned > G.tick) { c.fillStyle = '#ffe27a'; c.fillRect(x - 6 + Math.sin(t * .4) * 5, y - d.r * TS - 8, 3, 3); }
      if (e.buffs.length && e.buffs.some(b => b.until < 1e8)) { c.strokeStyle = '#ff5a3c'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, d.r * TS + 2, 0, TAU); c.stroke(); }
      if (e.rank) stars(c, x, y - lift + d.r * TS + 5, e.rank); // 발밑에 별
      if (e.ranking) { const f = Math.min(1, (G.tick - e.ranking.at) / (e.ranking.until - e.ranking.at)), rr = d.r * TS + 5; c.lineWidth = 2.5; c.strokeStyle = 'rgba(20,14,4,.7)'; c.beginPath(); c.arc(x, y - lift, rr, 0, TAU); c.stroke(); c.strokeStyle = '#ffd24a'; c.beginPath(); c.arc(x, y - lift, rr, -Math.PI / 2, -Math.PI / 2 + f * TAU); c.stroke(); } // ★ 강화 진행
      if (RTS.defOf(e).transport && (e.load || []).length) { c.fillStyle = 'rgba(10,14,22,.8)'; c.fillRect(x - 12, y - lift + d.r * TS + 10, 24, 11); c.fillStyle = '#9fe0ff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(`${e.load.length}/${RTS.defOf(e).transport}`, x, y - lift + d.r * TS + 19); c.textAlign = 'left'; } // 탑승 수
      if (d.aura && !e.morphing && (t + e.id) % 3 === 0) { c.strokeStyle = 'rgba(255,220,120,.18)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 6 * TS, 6 * TS * .78, 0, 0, TAU); c.stroke(); } // 수호 오라 범위
      c.globalAlpha = a0;
      if (e.merging) { const j = RTS.mergeJob(G, e);
        if (j && j.at) { if (e.id === j.host) { const f = Math.min(1, (G.tick - j.at) / j.total), rr = d.r * TS + 9; c.lineWidth = 4; c.strokeStyle = 'rgba(20,14,4,.75)'; c.beginPath(); c.arc(x, y - lift, rr, 0, TAU); c.stroke(); c.strokeStyle = '#ffd25a'; c.beginPath(); c.arc(x, y - lift, rr, -Math.PI / 2, -Math.PI / 2 + f * TAU); c.stroke(); }
          else { c.strokeStyle = `rgba(255,214,110,${.5 + .4 * Math.sin(t * .3)})`; c.lineWidth = 1.5; const h = G.byId[j.host]; if (h) { const [hx, hy] = pos(h); c.beginPath(); c.moveTo(x, y - lift); c.lineTo(hx, hy - (RTS.defOf(h).air ? 20 : 0)); c.stroke(); } } }
        else { const k = (t % 30) / 30; c.strokeStyle = `rgba(255,214,110,${(1 - k) * .9})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y - lift, d.r * TS + 3 + k * 10, 0, TAU); c.stroke(); } } };
    const order = []; for (const e of bl) order.push([e.y + RTS.defOf(e).size[1] / 2, e, 1]); for (const e of us) if (!RTS.defOf(e).air) order.push([pos(e)[1] / TS, e, 0]);
    if (bake && bake.over && depthOn()) for (const o of bake.over) if (o.x + o.w > cam.x && o.x < cam.x + vw && o.y + o.h > cam.y && o.y < cam.y + vh) order.push([o.key - .001, o, 2]); // 앞을 가리는 암벽 조각(terrain.js)
    order.sort((a, b) => a[0] - b[0]); for (const it of order) it[2] === 2 ? c.drawImage(it[1].cv, it[1].pd, it[1].pd, it[1].pw, it[1].ph, it[1].x, it[1].y, it[1].w, it[1].h) : (it[2] ? drawB : drawU)(it[1]);
    for (const e of us) if (RTS.defOf(e).air) drawU(e);
    // 가림 처리: 내 지상 유닛이 앞(남쪽)에 있는 3/4 건물의 솟은 부분에 가려지면 반투명으로 한 번 더 그린다
    if (me >= 0) for (const e of us) { const d = RTS.defOf(e); if (e.team !== me || d.air) continue; const [x, y] = pos(e);
      for (const b of bl) { const bd = RTS.defOf(b), a3 = art3d(bd); if (!a3) continue; const r = RTS.rectOf(b), by = (r.y0 + r.h) * TS; if (y >= by) continue;
        if (x > r.x0 * TS - 4 && x < (r.x0 + r.w) * TS + 4 && y > r.y0 * TS - a3.H - 6) { const fn = RTS.art.units[d.art] || RTS.art.units.trooper, P = RTS.TEAM[e.team] || NEUTRAL, st = stateOf(d, e, t + e.id * 3), LV = liveArt(d, st);
          if (LV) drawLiveUnit(c, d, e, LV, P, st, x, y, .5); else { const sp = unitSpriteCached(d.art, fn, P, st, e.facing, d.r * TS);
          c.save(); c.globalAlpha = .5; c.translate(x, y); if (sp.rot) c.rotate(sp.rot); c.drawImage(sp.cv, -sp.L / 2, -sp.L / 2, sp.L, sp.L); c.restore(); } c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, d.r * TS + 2, (d.r * TS + 2) * .78, 0, 0, TAU); c.stroke(); break; } } }
    // 투사체
    // 쏜 곳의 높이(포탑 머리·비행체)에서 출발해 과녁에 가까울수록 바닥으로 내려온다
    const pz = p => { const s0 = G.byId[p.src], z0 = s0 && !s0.dead ? zOf(s0) : 0; if (!z0) return 0; const dn = Math.hypot(p.x - p.sx, p.y - p.sy), al = dn + Math.hypot(p.tx - p.x, p.ty - p.y); return z0 * (1 - (al ? dn / al : 1)); };
    for (const p of G.projectiles) { if (!R.onScreen(p.x, p.y)) continue; const a = Math.atan2(p.ty - p.y, p.tx - p.x), X = p.x * TS, Y = p.y * TS - pz(p), P = RTS.TEAM[p.team] || RTS.TEAM[0];
      if (p.art === 'shell') { // 포탄: 포물선으로 날아가는 것처럼 띄우고 바닥에 그림자, 뒤로 연기
        const done = Math.hypot(p.x - p.sx, p.y - p.sy), all = done + Math.hypot(p.tx - p.x, p.ty - p.y), hz = Math.sin(Math.PI * (all ? done / all : 1)) * Math.min(46, all * TS * .2);
        c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(X + 2, Y + 2, 4, 2.6, 0, 0, TAU); c.fill();
        if (rich() && t % 2 === 0) fx({ k: 'trail', x: p.x, y: p.y, z: hz, life: 16 });
        light(X, Y - hz, 60, [1, .6, .25], .8); c.globalCompositeOperation = 'lighter'; glowAt(c, X, Y - hz, 11, '#ff9a3c', .8); c.globalCompositeOperation = 'source-over';
        circ(c, X, Y - hz, 3.4, '#ffd27a'); circ(c, X - .8, Y - hz - .8, 1.6, '#fff'); }
      else { const L = 15, tx = X - Math.cos(a) * L, ty = Y - Math.sin(a) * L, g = c.createLinearGradient(tx, ty, X, Y); // 예광탄: 꼬리가 사라지는 빛줄기
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, P.light); c.strokeStyle = g; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(X, Y); c.stroke(); c.lineCap = 'butt';
        light(X, Y, 38, col3(P.main), .6); c.globalCompositeOperation = 'lighter'; glowAt(c, X, Y, 7, P.main, .9); c.globalCompositeOperation = 'source-over'; circ(c, X, Y, 1.5, '#fff'); } }
    drawFx(c);
    // 안개
    drawWeather(c, G, W, H);
    const fogOn = me >= 0 && !G.nofog;
    if (fogOn) { if (t % (glOn ? 3 : 6) === 0 || !R.fogReady) { if (glOn) updateFogGL(G, me); else updateFog(G, me); R.fogReady = true; R.fogMode = glOn; } if (R.fogMode !== glOn) R.fogReady = false;
      if (!glOn) { c.imageSmoothingEnabled = true; c.drawImage(fog, 0, 0, G.w * TS, G.h * TS); } }
    const o = glOn ? ctx : c; if (glOn) { o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H); o.setTransform(cam.z, 0, 0, cam.z, -cam.x * cam.z + ox, -cam.y * cam.z + oy); }
    // 체력 바
    for (const e of list) { const d = RTS.defOf(e), max = RTS.stat(G, e, 'hp'); if (!sel.has(e.id) && e.hp >= max) continue;
      const w = d.size ? d.size[0] * TS - 10 : Math.max(22, d.r * TS * 2), x = e.x * TS - w / 2, y = (d.size ? e.y - d.size[1] / 2 : e.y) * TS - (d.size ? 8 + (art3d(d) ? art3d(d).H : depthOn() ? heightOf(d) : 0) : d.r * TS + (d.air ? 28 : 8)), k = Math.max(0, e.hp / max);
      o.fillStyle = 'rgba(0,0,0,.65)'; o.fillRect(x - 1, y - 1, w + 2, 5); o.fillStyle = k > .55 ? '#58e08a' : k > .28 ? '#f2c14e' : '#ee5545'; o.fillRect(x, y, w * k, 3); }

    // 건설 미리보기 & 드래그 박스
    const m = app.mode;
    if (m && m.type === 'place' && app.mouse.inside) { const d = RTS.defs.entities[m.def], [tx, ty] = app.placeTile(m.def), ok = RTS.canPlace(G, me, m.def, tx, ty), s = { x: tx + d.size[0] / 2, y: ty + d.size[1] / 2, team: me, def: m.def, built: 1, buildT: 1, facing: 0 };
      o.globalAlpha = .55; drawBuilding(o, G, s, d, alpha); o.globalAlpha = 1; o.fillStyle = ok ? 'rgba(90,255,150,.28)' : 'rgba(255,70,60,.35)'; o.fillRect(tx * TS, ty * TS, d.size[0] * TS, d.size[1] * TS); }
    if (m && m.type === 'target' && m.radius && app.mouse.inside) { o.strokeStyle = '#ffd27a'; o.lineWidth = 2; o.beginPath(); o.arc(app.mouse.wx * TS, app.mouse.wy * TS, m.radius * TS, 0, TAU); o.stroke(); }
    const TM = G.tribe && me >= 0 && G.tribe.missions[me]; // 잿빛 부족 정찰 미션 지점
    if (TM) for (const q of TM) if (q.id === 'scout' && q.done === null) { const X = q.x * TS, Y = q.y * TS; o.strokeStyle = '#9dffb5'; o.lineWidth = 2.5; o.setLineDash([10, 8]); o.lineDashOffset = -t * .6; o.beginPath(); o.arc(X, Y, 5 * TS, 0, TAU); o.stroke(); o.setLineDash([]); o.lineDashOffset = 0;
      o.font = '700 14px "IBM Plex Sans KR",sans-serif'; o.textAlign = 'center'; o.fillStyle = 'rgba(8,12,22,.8)'; o.fillRect(X - 40, Y - 11, 80, 20); o.fillStyle = '#9dffb5'; o.fillText('정찰 지점', X, Y + 4); o.textAlign = 'start'; }
    if (G.camp && !app.demo) for (const q of RTS.campMarks(G)) { const X = q.x * TS, Y = q.y * TS, rr = (q.r || 4) * TS, pul = .5 + .5 * Math.sin(t * .12); // 캠페인 목표 지점
      o.strokeStyle = '#ffd36b'; o.lineWidth = 3; o.setLineDash([12, 9]); o.lineDashOffset = -t * .5; o.beginPath(); o.arc(X, Y, rr, 0, TAU); o.stroke(); o.setLineDash([]); o.lineDashOffset = 0;
      o.globalAlpha = .25 + pul * .35; o.fillStyle = '#ffd36b'; o.beginPath(); o.arc(X, Y, 6 + pul * 6, 0, TAU); o.fill(); o.globalAlpha = 1;
      if (q.label) { o.font = '700 14px "IBM Plex Sans KR",sans-serif'; o.textAlign = 'center'; const tw = o.measureText(q.label).width + 14; o.fillStyle = 'rgba(8,12,22,.82)'; o.fillRect(X - tw / 2, Y - rr - 26, tw, 20); o.fillStyle = '#ffd36b'; o.fillText(q.label, X, Y - rr - 11); o.textAlign = 'start'; } }
    if (R.bubbles.length) drawBubbles(o, G);
    R.pings = R.pings.filter(p => { p.life--; const k = p.life / p.max; o.strokeStyle = p.c; o.lineWidth = 2; o.globalAlpha = k; o.beginPath(); o.arc(p.x * TS, p.y * TS, (1 - k) * 22 + 4, 0, TAU); o.stroke(); o.globalAlpha = 1; return p.life > 0; });
    o.setTransform(1, 0, 0, 1, 0, 0);
    if (glOn) gfx.render({ src: world, lights: screenLights(cam, ox, oy), amb: amb().amb, tint: amb().tint, cam, shake: [ox, oy], map: [G.w * TS, G.h * TS], fog: fogOn ? fogGL : null, shocks: shocks(cam, ox, oy), time: now / 1000, clouds: app.settings.clouds === false ? 0 : 1 });
    perf(G, now, o, W, H);
    if (app.box) { const b = app.box; o.strokeStyle = '#7dffa8'; o.lineWidth = 1.5; o.fillStyle = 'rgba(125,255,168,.1)'; o.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); o.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); }
  };
  // 말풍선 그리기: 유닛 머리 위. 진영마다 테두리 색, 철갑회는 각진 모양
  const BUB = { pioneers: '#8fd0ff', ironclad: '#c9d2dc', swarm: '#c79bff' };
  function drawBubbles(c, G) { c.font = '700 13px "IBM Plex Sans KR",sans-serif'; c.textAlign = 'center';
    const now = performance.now(); // 시간 기준(느린 기기에서도 같은 시간 동안 보인다)
    R.bubbles = R.bubbles.filter(b => { const age = now - b.t0, left = b.dur - age, e = G.byId[b.id]; if (!e || e.dead || left <= 0) return false; const d = RTS.defOf(e);
      const a = Math.min(1, left / 200, (age + 16) / 120), X = e.x * TS, Y = e.y * TS - d.r * TS - (d.air ? 40 : 20) - (1 - Math.min(1, age / 120)) * 6;
      const w = c.measureText(b.text).width + 16, h = 22, x = X - w / 2, y = Y - h, col = BUB[b.faction] || '#ffffff', r = b.faction === 'ironclad' ? 2 : 9;
      c.globalAlpha = a; c.fillStyle = 'rgba(10,14,24,.86)'; c.strokeStyle = col; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.lineTo(X + 5, y + h); c.lineTo(X, y + h + 6); c.lineTo(X - 5, y + h); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#f4f7fb'; c.fillText(b.text, X, y + 15); c.globalAlpha = 1; return true; });
    c.textAlign = 'start'; }
  function selBox(c, e, d) { const r = RTS.rectOf(e); c.strokeStyle = ringCol(e); c.lineWidth = 2; c.strokeRect(r.x0 * TS - 2, r.y0 * TS - 2, r.w * TS + 4, r.h * TS + 4); }
  // 부드러운 빛 원: 색마다 한 번 만든 방사형 그림을 늘려 찍는다(그라디언트를 매번 만들지 않는다).
  const glows = {};
  function glowAt(c, x, y, r, col, a = 1) { let g = glows[col]; if (!g) { g = glows[col] = document.createElement('canvas'); g.width = g.height = 64; const x2 = g.getContext('2d'), gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, col); gr.addColorStop(.3, col + 'aa'); gr.addColorStop(.65, col + '33'); gr.addColorStop(1, col + '00'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64); }
    const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = o; }
  function drawFx(c) {
    const add = [], born = [], ease = k => 1 - k * k; // 빛나는 효과는 모아서 'lighter'(가산 혼합)로 한 번에 그린다
    R.fx = R.fx.filter(f => { if (f.delay > 0) { f.delay--; return true; } const k = f.life / f.max, X = f.x * TS, Y = f.y * TS - (f.z || 0); f.life--;
      switch (f.k) {
        case 'muzzle': { const L = f.s * 2.6 * (.5 + k * .5), ca = Math.cos(f.a), sa = Math.sin(f.a); add.push(f);
          c.fillStyle = '#fff6d0'; c.globalAlpha = k; c.beginPath(); c.moveTo(X - sa * f.s * .45, Y + ca * f.s * .45); c.lineTo(X + ca * L, Y + sa * L); c.lineTo(X + sa * f.s * .45, Y - ca * f.s * .45); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(f.a + .7) * L * .45, Y + Math.sin(f.a + .7) * L * .45); c.lineTo(X + Math.cos(f.a - .7) * L * .45, Y + Math.sin(f.a - .7) * L * .45); c.closePath(); c.fill(); c.globalAlpha = 1; break; }
        case 'slash': { c.strokeStyle = '#ffffff'; c.globalAlpha = k * .9; c.lineWidth = 1 + 3 * k; c.lineCap = 'round'; const sw = (1 - k) * 2.2; c.beginPath(); c.arc(X, Y, 9, f.a - 1.1 + sw * .2, f.a - 1.1 + sw); c.stroke(); c.lineCap = 'butt'; c.globalAlpha = 1; break; }
        case 'hit': add.push(f); break;
        case 'spark': { f.x += f.vx; f.y += f.vy; f.vx *= .86; f.vy *= .86; c.strokeStyle = f.c; c.globalAlpha = k; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - f.vx * TS * 2.5, Y - f.vy * TS * 2.5); c.stroke(); c.globalAlpha = 1; break; }
        case 'fireball': { const r = f.s * TS * (.35 + .85 * ease(k) ** .5); add.push(f); f.r = r;
          c.globalAlpha = Math.min(1, k * 1.6); circ(c, X, Y, r, '#c2410c'); circ(c, X - r * .1, Y - r * .1, r * .75, '#ff8a2a'); c.globalAlpha = Math.min(1, k * 1.3) * k; circ(c, X - r * .15, Y - r * .15, r * .45, '#ffe28a'); c.globalAlpha = 1; break; }
        case 'shock': { const r = f.s * TS * (.25 + 1.1 * ease(k)); c.strokeStyle = '#fff3d6'; c.globalAlpha = k * .55; c.lineWidth = 1 + 4 * k; c.beginPath(); c.ellipse(X, Y, r, r * .8, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; break; }
        case 'flashwide': add.push(f); break;
        case 'ember': { f.x += f.vx; f.y += f.vy; f.z += f.vz; f.vz -= .28; if (f.z < 0) { f.z = 0; f.vz = 0; f.vx *= .7; f.vy *= .7; } add.push(f); break; }
        case 'debris': { f.x += f.vx; f.y += f.vy; f.z += f.vz; f.vz -= .3; f.rot += f.vr; if (f.z <= 0) { f.z = 0; f.vz = Math.abs(f.vz) > 1.2 ? -f.vz * .35 : 0; f.vx *= .6; f.vy *= .6; f.vr *= .5; }
          c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X - 1, f.y * TS + 1, f.sz, f.sz * .6); c.save(); c.translate(X, Y); c.rotate(f.rot); c.globalAlpha = Math.min(1, k * 3); c.fillStyle = f.c; c.fillRect(-f.sz / 2, -f.sz / 2, f.sz, f.sz * .7); c.restore(); break; }
        case 'casing': { f.x += f.vx; f.y += f.vy; f.z = Math.max(0, f.z + f.vz); f.vz -= .4; c.fillStyle = '#e9c46a'; c.globalAlpha = k; c.fillRect(X, Y, 2, 1.2); c.globalAlpha = 1; break; }
        case 'smoke': case 'steam': case 'trail': case 'puff': { const st = f.k === 'steam', tr = f.k === 'trail', pf = f.k === 'puff'; if (f.vx) f.x += f.vx;
          const rise = tr ? (1 - k) * 6 : pf ? 0 : (1 - k) * 26, r = tr ? 2.5 + (1 - k) * 4 : pf ? f.s * (.6 + (1 - k) * .9) : f.s * (1.6 - k);
          c.globalAlpha = (st ? .35 : tr ? .32 : pf ? .5 : .45) * (k < .8 ? k / .8 : 1) * (f.k === 'smoke' ? Math.min(1, (1 - k) * 6) : 1);
          circ(c, X, Y - rise, r, st ? '#f3c0f0' : tr ? '#8a8f99' : pf ? '#b8a88a' : k > .75 ? '#4a4038' : '#2b2b30'); c.globalAlpha = 1; break; }
        case 'fire': { const r = 3 + (1 - k) * 4, rise = (1 - k) * 16; add.push(f); f.rise = rise; c.globalAlpha = k; circ(c, X + Math.sin(f.life) * 1.5, Y - rise, r, k > .5 ? '#ffb347' : '#e05a2a'); c.globalAlpha = 1;
          if (f.life === 2) born.push({ k: 'smoke', x: f.x, y: f.y - .5, z: f.z, s: 6, life: 30, max: 30 }); break; }
        case 'dust': { const r = f.s * (.5 + (1 - k) * 1.1); c.globalAlpha = .22 * k; circ(c, X, Y - (1 - k) * 4, r, '#b8a88a'); c.globalAlpha = 1; break; }
        case 'glint': add.push(f); break;
        case 'chip': { f.x += f.vx; f.y += f.vy; c.fillStyle = f.c; c.fillRect(X, Y, 3, 3); break; }
        case 'beam': { c.strokeStyle = f.c || '#8affc4'; c.globalAlpha = k; c.lineWidth = f.w || 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(f.x2 * TS, f.y2 * TS); c.stroke(); c.globalAlpha = 1; add.push(f); break; }
        case 'ring': { c.strokeStyle = '#ffd27a'; c.globalAlpha = k; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, (1 - k) * f.s * TS + 8, 0, TAU); c.stroke(); c.globalAlpha = 1; break; }
      }
      return f.life > 0; });
    for (const b of born) R.fx.push(b);
    c.globalCompositeOperation = 'lighter';
    for (const f of add) { const k = (f.life + 1) / f.max, X = f.x * TS, Y = f.y * TS - (f.z || 0);
      if (LON) { if (f.k === 'muzzle') light(X, Y, f.s * 10, [1, .75, .4], 1.2 * k); else if (f.k === 'hit') light(X, Y, 30, [1, .85, .55], .6 * k); else if (f.k === 'fireball') light(X, Y, f.r * 4.5, [1, .55, .2], 1.1 * k);
        else if (f.k === 'flashwide') light(X, Y, f.s * TS * 4, [1, .92, .75], 1.2 * k); else if (f.k === 'fire') light(X, Y - f.rise, 50, [1, .55, .2], .35 * k); else if (f.k === 'beam') light(f.x2 * TS, f.y2 * TS, 34, [.5, 1, .75], .7 * k); else if (f.k === 'ember') light(X, Y, 12, [1, .6, .3], .45 * k); }
      if (f.k === 'muzzle') glowAt(c, X, Y, f.s * 4, '#ffb347', k);
      else if (f.k === 'hit') glowAt(c, X, Y, 9, '#ffd98a', k);
      else if (f.k === 'fireball') glowAt(c, X, Y, f.r * 2.6, '#ff7a1a', k * .9);
      else if (f.k === 'flashwide') glowAt(c, X, Y, f.s * TS * 2.4, '#fff1c8', k * .8);
      else if (f.k === 'ember') { glowAt(c, X, Y, 5, '#ff9a3c', k); c.fillStyle = '#fff1b0'; c.globalAlpha = k; c.fillRect(X - .8, Y - .8, 1.6, 1.6); c.globalAlpha = 1; }
      else if (f.k === 'fire') glowAt(c, X, Y - f.rise, 12, '#ff8a2a', k * .7);
      else if (f.k === 'glint') { const g = Math.sin(k * Math.PI), L = 7 * g; c.globalAlpha = g; c.fillStyle = '#fff6d6'; c.fillRect(X - L, Y - .6, L * 2, 1.2); c.fillRect(X - .6, Y - L, 1.2, L * 2); c.globalAlpha = 1; glowAt(c, X, Y, 6, '#ffd98a', g); if (LON) light(X, Y, 24, [1, .85, .5], .5 * g); }
      else if (f.k === 'beam') { glowAt(c, f.x2 * TS, f.y2 * TS, 10, '#8affc4', k); } }
    c.globalCompositeOperation = 'source-over';
    if (R.fx.length > 700) R.fx.splice(0, R.fx.length - 700);
  }
  // 아이콘: 실제 그림 함수를 작은 캔버스에 그린다. 새 유닛도 자동으로 아이콘이 생긴다.
  const icons = {};
  R.icon = function (defId, team, faction) {
    const k = defId + team + faction + ((RTS.TEAM[team] || RTS.TEAM[0]).main); if (icons[k]) return icons[k]; // 팀 색이 판마다 바뀔 수 있다(같은 진영·협동)
    const d = RTS.defs.entities[defId], cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), P = RTS.TEAM[team] || RTS.TEAM[0], m = matOf(faction);
    if (d.kind === 'unit') { c.translate(32, 32); c.rotate(-.5); const s = 48 / Math.max(44, (d.r * TS * 2) + 16) * (d.r < .5 ? 1.6 : 1); c.scale(s, s); (RTS.art.units[d.art] || RTS.art.units.trooper)(c, P, { t: 0, faction, tint: d.tint, moving: false, m }); }
    else if (art3d(d)) { const A3 = art3d(d), w = d.size[0] * TS, h = d.size[1] * TS, H = A3.H, s = 60 / Math.max(w, h + H), Pn = team < 0 ? NEUTRAL : P, st = { t: 0, faction, m, facing: .6, hp: 1, glow: () => {}, emit: () => {} }; // 아이콘도 3/4 시점 그림
      c.translate((64 - w * s) / 2, (64 - (h + H) * s) / 2 + H * s); c.scale(s, s); RTS.b3dBase(A3, c, null, w, h, Pn, st); RTS.b3dLive(A3, c, w, h, Pn, st); }
    else { const w = d.size[0] * TS, h = d.size[1] * TS, s = 60 / Math.max(w, h), Pn = team < 0 ? NEUTRAL : P; c.translate((64 - w * s) / 2, (64 - h * s) / 2); c.scale(s, s); plate(c, w, h, Pn, { t: 0, faction, m, facing: -.6 }); }
    return (icons[k] = cv.toDataURL());
  };
  return R;
};
