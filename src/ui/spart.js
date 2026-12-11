// spart.js — 특별 작전 그림(2026-12 개편). 외부 그림 파일 없이 코드로 그린다.
// 주인공: 관절(엉덩이·무릎·어깨·팔꿈치)이 있는 전신. 몸(다리·몸통·머리·망토/목도리)은 동작 단계마다 한 번 그려 저장(RTS.SPART.body)하고,
// 팔과 총은 조준 방향에 따라 매 프레임 그린다(RTS.SPART.arms). 단위: 키 48(발 = 0, 머리 위 = -48), 오른쪽을 본다.
(function () {
  const TAU = Math.PI * 2, A = RTS.SPART = {};
  const lin = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0] !== undefined && typeof s !== 'string' ? s[0] : i / (stops.length - 1), typeof s === 'string' ? s : s[1])); return g; };
  const rad = (c, x, y, r, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const OUT = '#0b1018';
  // 두께 있는 팔다리: 바깥선 → 바탕 → 밝은 줄
  function limb(c, x1, y1, x2, y2, w, base, hi, out) { c.lineCap = 'round'; c.strokeStyle = out || OUT; c.lineWidth = w + 1.4; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = base; c.lineWidth = w; c.stroke(); if (hi) { const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, nx = -dy / d * w * .22, ny = dx / d * w * .22; c.strokeStyle = hi; c.lineWidth = w * .28; c.beginPath(); c.moveTo(x1 + nx, y1 + ny - .3); c.lineTo(x2 + nx, y2 + ny - .3); c.stroke(); } }
  const shape = (c, fill, pts, close = true, lw = 1.1) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); };
  const blob = (c, fill, x, y, rx, ry, rot) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke(); };
  // 두 관절(IK): 시작점·끝점·길이 둘 → 가운데 관절. bend = 1이면 아래/앞쪽으로 굽힘
  function ik(x1, y1, x2, y2, l1, l2, bend) { const dx = x2 - x1, dy = y2 - y1, d = Math.min(l1 + l2 - .01, Math.hypot(dx, dy)), a = Math.atan2(dy, dx), b = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))); const t = a + b * bend; return [x1 + Math.cos(t) * l1, y1 + Math.sin(t) * l1]; }

  // ════════════ 캐릭터 색 ════════════
  A.PAL = {
    hanbyeol: { armor: ['#4f8fd6', '#2a5d9a', '#16365f'], trim: ['#ffe28a', '#f2c14e', '#a8741c'], suit: ['#2a3446', '#161d2a'], visor: ['#e9fdff', '#7fe9ff', '#1d8fb8'], core: '#ffd968', cape: ['#ffd25a', '#e0a02a', '#8a5310'], lining: '#5a1f12', boot: ['#3a4456', '#1c2230'], skin: '#d8b48a' },
    cadet: { armor: ['#f4f8fc', '#c4d2e2', '#7d90a8'], trim: ['#7fd0ff', '#3a8ee6', '#1d5aa0'], suit: ['#2a3446', '#161d2a'], visor: ['#effcff', '#8ff0ff', '#2a9fc4'], core: '#7fe9ff', scarf: ['#7ff0a8', '#3fcf7f', '#1f8a50'], boot: ['#4a5466', '#232a38'], skin: '#d8b48a' },
    gray: { armor: ['#b4b8c4', '#7d818e', '#474a56'], trim: ['#e8c8ff', '#b07aff', '#5a3a8a'], suit: ['#2e2c36', '#18171e'], visor: ['#fbeaff', '#d08cff', '#6a2aa8'], core: '#c890ff', boot: ['#3a3844', '#1a1820'], skin: '#999' },
    heavy: { armor: ['#9a8e9a', '#6a5a6a', '#3a2e3c'], trim: ['#ffb0c8', '#e0608a', '#802a48'], suit: ['#2a2228', '#140f14'], visor: ['#ffe0ea', '#ff7aa0', '#a02850'], core: '#ff7aa0', boot: ['#3a2e36', '#1a1218'], skin: '#999' },
  };
  // ════════════ 자세 ════════════
  // pose: { run: 0~1 걸음 단계 | null, air: 'jump'|'fall'|'hover'|null, t: 시간(망토·숨) }
  function legsOf(pose) { const out = { hipY: -21, f: [0, 0], b: [0, 0] }; // [허벅지 각, 정강이 굽힘] (앞으로 = +)
    if (pose.air === 'jump') { out.f = [1.0, 1.5]; out.b = [-.25, 1.1]; out.hipY = -21; }
    else if (pose.air === 'fall') { out.f = [.5, .7]; out.b = [-.4, .5]; }
    else if (pose.air === 'hover') { out.f = [.35, .9]; out.b = [-.15, .7]; }
    else if (pose.run != null) { const p = pose.run * TAU, s = Math.sin(p); out.f = [.85 * s, .25 + Math.max(0, -Math.cos(p)) * 1.25]; out.b = [-.85 * s, .25 + Math.max(0, Math.cos(p)) * 1.25]; out.hipY = -21 + Math.abs(Math.cos(p)) * 1.4 - .6; out.lean = .12; }
    else { const br = Math.sin((pose.t || 0) * 2.2) * .35; out.f = [.12, .12]; out.b = [-.12, .1]; out.hipY = -21 + br * .4; }
    return out; }
  const leg = (hx, hy, th, sh) => { const L1 = 10.5, L2 = 10.5, kx = hx + Math.sin(th) * L1, ky = hy + Math.cos(th) * L1, a2 = th - sh, fx = kx + Math.sin(a2) * L2, fy = ky + Math.cos(a2) * L2; return { kx, ky, fx, fy, a2 }; };
  function boot(c, P, f, front) { const g = lin(c, f.fx - 3, f.fy - 4, f.fx + 3, f.fy + 1, front ? [P.boot[0], P.boot[1]] : [P.boot[1], '#0e121a']); c.save(); c.translate(f.fx, f.fy); c.rotate(-f.a2 * .35);
    c.beginPath(); c.moveTo(-3.2, -4.5); c.lineTo(2.6, -4.5); c.quadraticCurveTo(6.4, -3.2, 6.6, -.6); c.lineTo(6.6, .9); c.lineTo(-3.4, .9); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke();
    c.fillStyle = front ? P.trim[1] : P.trim[2]; c.fillRect(-3, -3.2, 5.6, 1.1); c.fillStyle = '#0a0d14'; c.fillRect(-3.3, -.2, 9.8, 1.1); c.restore(); }
  function thighShin(c, P, hx, hy, L, front) { const base = front ? P.armor[1] : P.armor[2], hi = front ? P.armor[0] : null;
    limb(c, hx, hy, L.kx, L.ky, 5.6, front ? P.suit[0] : P.suit[1], null); limb(c, L.kx, L.ky, L.fx, L.fy - 3, 4.6, front ? P.suit[0] : P.suit[1], null);
    // 허벅지·정강이 갑옷판
    const tx = (hx + L.kx) / 2, ty = (hy + L.ky) / 2, ta = Math.atan2(L.ky - hy, L.kx - hx); c.save(); c.translate(tx, ty); c.rotate(ta); blob(c, lin(c, 0, -3, 0, 3, [hi || base, base]), 0, 0, 4.6, 2.7); c.restore();
    const sx = (L.kx + L.fx) / 2, sy = (L.ky + L.fy) / 2 - 1, sa = Math.atan2(L.fy - L.ky, L.fx - L.kx); c.save(); c.translate(sx, sy); c.rotate(sa); blob(c, lin(c, 0, -2.6, 0, 2.6, [hi || base, base]), .5, 0, 4.4, 2.5); if (front) { c.fillStyle = P.trim[1]; c.fillRect(-1, -2.4, 2.2, 1); } c.restore();
    blob(c, front ? P.trim[1] : P.trim[2], L.kx, L.ky, 2.1, 2.1); // 무릎 보호대
    boot(c, P, L, front); }

  // ════════════ 몸 (팔 없이) ════════════
  A.drawBody = function (c, id, pose) { const P = A.PAL[id], hb = id === 'hanbyeol', t = pose.t || 0, Lg = legsOf(pose), hx = 0, hy = Lg.hipY, lean = Lg.lean || 0;
    const sx = 1 + lean * 7, sy = hy - 18.6; // 어깨
    // 망토(한별) / 목도리 꼬리(견습) — 몸 뒤
    const wind = pose.air ? 1.4 : pose.run != null ? 1 : .35, fl = Math.sin(t * 6) * 1.6 * wind, fl2 = Math.sin(t * 6 + 1.3) * 2.2 * wind;
    if (id === 'gray' || id === 'heavy') {} else if (hb) { const tipX = -12 - 7 * wind, tipY = -6 + (pose.air === 'jump' ? 6 : pose.air === 'fall' ? -10 : 0);
      c.beginPath(); c.moveTo(sx - 3.5, sy - 2); c.quadraticCurveTo(-9 - wind * 2, sy + 6 + fl, tipX + fl2, tipY); c.lineTo(tipX + 4 + fl2 * .5, tipY + 3.2); c.quadraticCurveTo(-4, sy + 14 + fl * .5, sx + .5, sy + 2); c.closePath();
      c.fillStyle = lin(c, sx, sy, tipX, tipY, [P.cape[0], P.cape[1], P.cape[2]]); c.fill(); c.lineWidth = 1.1; c.strokeStyle = OUT; c.stroke();
      c.beginPath(); c.moveTo(sx - 2.6, sy); c.quadraticCurveTo(-7 - wind, sy + 8 + fl, tipX + 3 + fl2 * .7, tipY + 2.4); c.lineTo(tipX + 4 + fl2 * .5, tipY + 3.2); c.quadraticCurveTo(-3.5, sy + 13, sx, sy + 2); c.closePath(); c.fillStyle = P.lining; c.fill();
      c.strokeStyle = 'rgba(255,240,180,.55)'; c.lineWidth = .6; c.beginPath(); c.moveTo(sx - 3, sy - 1); c.quadraticCurveTo(-8.5 - wind * 2, sy + 5 + fl, tipX + fl2 + 1, tipY - .5); c.stroke(); }
    else { const N = 7, top = [], bot = []; for (let i = 0; i <= N; i++) { const q = i / N, x = sx - 1 - q * (11 + wind * 6), w = Math.sin(t * 7 - q * 5) * (1 + q * 2.4) * wind, y = sy - 4.6 + q * (3 + (pose.air === 'fall' ? -6 : 0) * q) + w, th = 4 - q * 1.6; top.push(x, y - th / 2); bot.unshift(x, y + th / 2); }
      c.beginPath(); c.moveTo(top[0], top[1]); for (let i = 2; i < top.length; i += 2) c.lineTo(top[i], top[i + 1]); for (let i = 0; i < bot.length; i += 2) c.lineTo(bot[i], bot[i + 1]); c.closePath();
      c.fillStyle = lin(c, sx, sy, sx - 16, sy, [P.scarf[0], P.scarf[1], P.scarf[2]]); c.fill(); c.lineWidth = .9; c.strokeStyle = OUT; c.stroke();
      c.fillStyle = P.scarf[2]; c.beginPath(); c.moveTo(top[top.length - 2], top[top.length - 1]); c.lineTo(top[top.length - 2] - 1.6, top[top.length - 1] + .4); c.lineTo(top[top.length - 2] - .6, top[top.length - 1] + 2); c.fill(); }
    // 뒷다리
    const Lb = leg(hx - 1, hy, Lg.b[0] + lean, Lg.b[1]), Lf = leg(hx + 1, hy, Lg.f[0] + lean, Lg.f[1]);
    thighShin(c, P, hx - 1, hy, Lb, false);
    // 등짐(견습)·추진기
    if (id === 'cadet') { c.save(); c.translate(sx - 6.2, sy + 3.5); c.rotate(-lean); shape(c, lin(c, -3, -5, 3, 5, ['#6a7a90', '#3a4658']), [-3, -5, 3, -5.5, 3.6, 6, -3, 6.5]); c.fillStyle = P.trim[1]; c.fillRect(-2.2, -3.5, 1.4, 7); c.strokeStyle = '#9fb0c4'; c.lineWidth = .7; c.beginPath(); c.moveTo(1, -5.4); c.lineTo(2.2, -12); c.stroke(); c.fillStyle = '#ff6a5a'; c.beginPath(); c.arc(2.2, -12, .9, 0, TAU); c.fill(); c.restore(); }
    else { c.save(); c.translate(sx - 5.6, sy + 4); c.rotate(-lean); shape(c, lin(c, -2, -4, 2, 4, ['#55657a', '#2a3444']), [-2.4, -4, 2.2, -4.4, 2.6, 4.6, -2.2, 5]); c.fillStyle = P.trim[1]; c.fillRect(-1.6, 3.8, 3.4, 1.2); c.restore(); }
    // 몸통
    c.save(); c.translate(hx, hy); c.rotate(lean);
    shape(c, lin(c, -5, -14, 5, 0, [P.suit[0], P.suit[1]]), [-4.2, -13.6, 4.4, -13.6, 4, -1, 3.6, 1.2, -3.8, 1.2, -4.2, -1]); // 속옷(허리)
    c.beginPath(); c.moveTo(-5.8, -14.6); c.quadraticCurveTo(-6.6, -19.6, -4.2, -21.8); c.lineTo(5, -22); c.quadraticCurveTo(8, -19.8, 7.2, -13.8); c.quadraticCurveTo(6, -8.6, 4, -6.6); c.lineTo(-3.6, -6.6); c.quadraticCurveTo(-6, -9.6, -5.8, -14.6); c.closePath();
    c.fillStyle = lin(c, -5, -21, 6, -7, [P.armor[0], P.armor[1], P.armor[2]]); c.fill(); c.lineWidth = 1.1; c.strokeStyle = OUT; c.stroke(); // 가슴판
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .6; c.beginPath(); c.moveTo(-3.8, -10.4); c.lineTo(4.8, -10.4); c.moveTo(.6, -21.2); c.lineTo(.6, -11); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .7; c.beginPath(); c.moveTo(-3.2, -19.8); c.quadraticCurveTo(0, -21, 3.6, -20.4); c.stroke();
    c.fillStyle = rad(c, 2.2, -15.6, 3.6, ['#ffffff', P.core, 'rgba(0,0,0,0)']); c.beginPath(); c.arc(2.2, -15.6, 3.6, 0, TAU); c.fill(); c.fillStyle = P.core; c.beginPath(); c.arc(2.2, -15.6, 1.5, 0, TAU); c.fill(); c.strokeStyle = OUT; c.lineWidth = .6; c.stroke(); // 빛 핵
    shape(c, lin(c, 0, -7.5, 0, -4, [P.trim[0], P.trim[2]]), [-4.4, -7.4, 4.6, -7.4, 4.4, -4.6, -4.2, -4.6], true, .9); // 허리띠
    c.fillStyle = '#20283a'; c.fillRect(-3.4, -7, 2.4, 2.2); c.fillRect(2, -7, 2.2, 2.2); c.fillStyle = P.trim[0]; c.fillRect(.1, -6.8, 1.4, 1.8);
    if (hb) { shape(c, lin(c, 0, -21, 0, -16, [P.trim[0], P.trim[2]]), [-3.6, -21.4, 4.4, -21.6, 3.2, -19.6, -2.6, -19.4], true, .8); }
    c.restore();
    // 앞다리
    thighShin(c, P, hx + 1, hy, Lf, true);
    // 머리
    const hx2 = sx + .6 + lean * 2, hy2 = sy - 7.6; A.head(c, id, hx2, hy2, t);
    return { sx, sy, lean }; };
  A.head = function (c, id, x, y, t) { const P = A.PAL[id], hb = id === 'hanbyeol';
    limb(c, x - .6, y + 3, x - 1, y + 7.2, 3.4, P.suit[0]); // 목
    if (id === 'cadet') { c.beginPath(); c.ellipse(x - .6, y + 6.6, 4.2, 2, -.15, 0, TAU); c.fillStyle = lin(c, x, y + 5, x, y + 8.6, [P.scarf[0], P.scarf[2]]); c.fill(); c.lineWidth = .9; c.strokeStyle = OUT; c.stroke(); }
    if (hb) { c.beginPath(); c.moveTo(x - 2, y - 5.4); c.quadraticCurveTo(x - 9, y - 9.5, x - 11, y - 6 + Math.sin(t * 5) * .8); c.quadraticCurveTo(x - 6, y - 6.2, x - 2.8, y - 3.6); c.closePath(); c.fillStyle = lin(c, x, y - 6, x - 10, y - 6, [P.trim[0], P.trim[2]]); c.fill(); c.lineWidth = .9; c.strokeStyle = OUT; c.stroke(); } // 금빛 깃
    c.beginPath(); c.arc(x, y, 5.6, Math.PI * .92, Math.PI * 2.08); c.quadraticCurveTo(x + 6.2, y + 4.2, x + 3.2, y + 4.6); c.lineTo(x - 3.6, y + 4.4); c.quadraticCurveTo(x - 6, y + 3, x - 5.6, y + .6); c.closePath();
    c.fillStyle = lin(c, x - 4, y - 6, x + 4, y + 4, [P.armor[0], P.armor[1], P.armor[2]]); c.fill(); c.lineWidth = 1.1; c.strokeStyle = OUT; c.stroke(); // 투구
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .8; c.beginPath(); c.arc(x - .6, y - .6, 4.2, Math.PI * 1.08, Math.PI * 1.55); c.stroke();
    c.beginPath(); c.moveTo(x + .6, y - 1.8); c.quadraticCurveTo(x + 6.6, y - 2.4, x + 6.2, y + 1.2); c.quadraticCurveTo(x + 3.4, y + 2, x + .4, y + 1.2); c.closePath(); c.fillStyle = lin(c, x + 1, y - 2, x + 6, y + 1.5, [P.visor[0], P.visor[1], P.visor[2]]); c.fill(); c.lineWidth = .9; c.strokeStyle = OUT; c.stroke(); // 바이저
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x + 3, y - 1, 1.6, .55, -.1, 0, TAU); c.fill();
    c.fillStyle = hb ? P.trim[1] : P.trim[1]; c.fillRect(x - 3.4, y + 1.4, 2.2, 2.4); c.strokeStyle = OUT; c.lineWidth = .6; c.strokeRect(x - 3.4, y + 1.4, 2.2, 2.4); // 귀 장치
    if (id === 'gray' || id === 'heavy') { c.fillStyle = P.trim[1]; c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x - 1, y - 8.4); c.lineTo(x + 1.6, y - 5.4); c.closePath(); c.fill(); c.lineWidth = .7; c.strokeStyle = OUT; c.stroke(); }
    else if (!hb) { c.strokeStyle = '#9fb0c4'; c.lineWidth = .8; c.beginPath(); c.moveTo(x - 2.6, y - 4.8); c.lineTo(x - 4.6, y - 9); c.stroke(); c.fillStyle = P.trim[0]; c.beginPath(); c.arc(x - 4.6, y - 9, .9, 0, TAU); c.fill(); }
    else { c.fillStyle = lin(c, x, y - 7, x, y - 3, [P.trim[0], P.trim[2]]); c.beginPath(); c.moveTo(x - 1, y - 5.8); c.lineTo(x + 3.6, y - 7.6); c.lineTo(x + 2.4, y - 4.8); c.closePath(); c.fill(); c.lineWidth = .7; c.strokeStyle = OUT; c.stroke(); } };

  // ════════════ 팔·총(조준 방향) ════════════
  // aim: 라디안(0 = 앞, -π/2 = 위). recoil: 0~1. 어깨 위치는 drawBody가 돌려준 값
  A.arms = function (c, id, sh, aim, recoil, flash) { const P = A.PAL[id], hb = id === 'hanbyeol', ca = Math.cos(aim), sa = Math.sin(aim), rk = -recoil * 1.6;
    const px = sh.sx + 1 + ca * 3.5 + ca * rk, py = sh.sy + 3 + sa * 3.5 + sa * rk; // 총 손잡이 기준점
    const P2 = (u, v) => [px + ca * u - sa * v, py + sa * u + ca * v];
    // 뒷팔(먼 쪽): 어깨 → 손잡이
    const bs = [sh.sx - 1.4, sh.sy + 1], bh = P2(0, 1.4), be = ik(bs[0], bs[1], bh[0], bh[1], 6.4, 6.4, -1);
    limb(c, bs[0], bs[1], be[0], be[1], 3.6, P.suit[1]); limb(c, be[0], be[1], bh[0], bh[1], 3.2, P.armor[2]);
    // 총
    c.save(); c.translate(px, py); c.rotate(aim);
    if (hb) { shape(c, lin(c, 0, -3, 0, 3, ['#e8eef6', '#8a96a8', '#4a5466']), [-4, -1.6, 9, -2.4, 17, -1.6, 17, .6, 9, 1.2, 2, 1.6, 0, 4.6, -2.4, 4.4, -1.6, 1.4, -4.6, 1.2]);
      c.fillStyle = '#2a3242'; c.fillRect(17, -1.1, 4.5, 1.4); c.strokeStyle = OUT; c.lineWidth = .6; c.strokeRect(17, -1.1, 4.5, 1.4);
      c.fillStyle = P.trim[1]; c.fillRect(5, -3.6, 6, 1.4); c.fillStyle = '#7fe9ff'; c.fillRect(10.4, -.8, 4.4, .9); c.fillStyle = 'rgba(127,233,255,.45)'; c.fillRect(9.6, -1.6, 6, 2.5); }
    else { shape(c, lin(c, 0, -3, 0, 3, ['#d8e2ee', '#7d8aa0', '#404a5c']), [-3.4, -2, 8, -2.8, 13.4, -2, 13.4, 1, 8, 1.6, 2.4, 1.6, .8, 4.2, -1.6, 4, -1.4, 1.4, -3.6, 1.2]);
      c.fillStyle = P.trim[1]; c.beginPath(); c.arc(9.6, -.5, 1.6, 0, TAU); c.fill(); c.fillStyle = '#2a3242'; c.fillRect(13.4, -1.4, 2.6, 2); }
    if (flash > 0) { const L = (hb ? 22 : 16) + 2; c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, L, -.3, 7 * flash, ['rgba(255,255,230,1)', 'rgba(255,220,120,.8)', 'rgba(255,160,60,0)']); c.beginPath(); c.arc(L, -.3, 7 * flash, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,250,220,.9)'; c.beginPath(); c.moveTo(L - 1, -1.5); c.lineTo(L + 9 * flash, -.3); c.lineTo(L - 1, 1); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; }
    c.restore();
    // 앞팔: 어깨 → 앞손잡이
    const fs = [sh.sx + 1.2, sh.sy + .6], fh = P2(hb ? 8 : 6.5, .9), fe = ik(fs[0], fs[1], fh[0], fh[1], 6.4, 6.6, 1);
    limb(c, fs[0], fs[1], fe[0], fe[1], 4, P.suit[0]); limb(c, fe[0], fe[1], fh[0], fh[1], 3.6, P.armor[1], P.armor[0]);
    blob(c, lin(c, fh[0], fh[1] - 2, fh[0], fh[1] + 2, [P.boot[0], P.boot[1]]), fh[0], fh[1], 1.9, 1.7); // 장갑
    // 어깨 보호대(가장 위)
    c.save(); c.translate(sh.sx + .6, sh.sy + .8); c.rotate(-.25 + aim * .2);
    c.beginPath(); c.ellipse(0, 0, hb ? 5.2 : 4.4, hb ? 3.8 : 3.3, 0, Math.PI, TAU); c.quadraticCurveTo(hb ? 5.4 : 4.6, 2.6, 0, 2.4); c.quadraticCurveTo(hb ? -5.4 : -4.6, 2.6, hb ? -5.2 : -4.4, 0); c.closePath();
    c.fillStyle = lin(c, 0, -4, 0, 3, [P.armor[0], P.armor[1], P.armor[2]]); c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke();
    if (hb) { c.strokeStyle = P.trim[1]; c.lineWidth = 1; c.beginPath(); c.ellipse(0, .2, 4.4, 3, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-1, -2, 2.2, .7, -.2, 0, TAU); c.fill(); c.restore();
    return P2(hb ? 22 : 16, -.3); }

  // ════════════ 종스크롤(날아가는 뒷모습) ════════════
  A.drawFly = function (c, id, t, tilt, flash) { const P = A.PAL[id], hb = id === 'hanbyeol'; c.save(); c.rotate(tilt * .25);
    // 추진기 불꽃
    c.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { const L = 9 + Math.sin(t * 40 + s) * 2.5; c.fillStyle = lin(c, 0, 6, 0, 6 + L, ['rgba(255,255,230,.95)', 'rgba(255,180,70,.8)', 'rgba(255,90,40,0)']); c.beginPath(); c.moveTo(s * 3.2 - 1.8, 6); c.quadraticCurveTo(s * 3.2, 6 + L * 1.2, s * 3.2 + 1.8, 6); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    if (hb) { const f = Math.sin(t * 7) * 1.2; c.beginPath(); c.moveTo(-5.4, -6); c.quadraticCurveTo(-8 + f, 6, -6.4 - f, 14); c.lineTo(6.4 + f, 14); c.quadraticCurveTo(8 - f, 6, 5.4, -6); c.closePath(); c.fillStyle = lin(c, 0, -6, 0, 14, [P.cape[0], P.cape[1], P.cape[2]]); c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke(); }
    else { const f = Math.sin(t * 8) * 2; c.beginPath(); c.moveTo(-1.5, -5); c.quadraticCurveTo(-3 + f, 4, -1 + f * 1.5, 11); c.lineTo(1.4 + f * 1.5, 11); c.quadraticCurveTo(0 + f, 4, 1.5, -5); c.closePath(); c.fillStyle = P.scarf[1]; c.fill(); c.lineWidth = .8; c.strokeStyle = OUT; c.stroke(); }
    limb(c, -2.4, 4, -3.2, 11, 3.4, P.armor[2]); limb(c, 2.4, 4, 3.2, 11, 3.4, P.armor[2]); // 다리(아래로 늘어짐)
    shape(c, lin(c, -6, -8, 6, 6, [P.armor[0], P.armor[1], P.armor[2]]), [-6, -7, 6, -7, 5.2, 4.8, -5.2, 4.8]); // 등판
    shape(c, lin(c, 0, -5, 0, 4, ['#6a7a90', '#2e3848']), [-4.4, -5, 4.4, -5, 4.6, 5.2, -4.6, 5.2]); // 추진기 등짐
    for (const s of [-1, 1]) { blob(c, '#2a3242', s * 3.2, 5.6, 1.9, 1.2); c.fillStyle = 'rgba(255,190,90,.9)'; c.beginPath(); c.arc(s * 3.2, 5.8, 1, 0, TAU); c.fill(); }
    c.fillStyle = P.trim[1]; c.fillRect(-.7, -4, 1.4, 8);
    for (const s of [-1, 1]) { limb(c, s * 6, -5.4, s * 4.6, -12, 3.4, P.armor[1], P.armor[0]); blob(c, lin(c, 0, -9, 0, -3, [P.armor[0], P.armor[2]]), s * 6.2, -5.6, 3.2, 2.6); }
    c.save(); c.translate(0, -13); shape(c, lin(c, 0, -10, 0, 0, ['#e8eef6', '#6a7688']), hb ? [-1.6, 2, -1.2, -9, 1.2, -9, 1.6, 2] : [-1.6, 2, -1.3, -7, 1.3, -7, 1.6, 2]);
    if (flash > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, 0, hb ? -10 : -8, 6 * flash, ['rgba(255,255,230,1)', 'rgba(255,200,90,.7)', 'rgba(255,140,40,0)']); c.beginPath(); c.arc(0, hb ? -10 : -8, 6 * flash, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } c.restore();
    c.beginPath(); c.arc(0, -9.6, 4.8, 0, TAU); c.fillStyle = lin(c, -4, -14, 4, -5, [P.armor[0], P.armor[1], P.armor[2]]); c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke(); // 투구 뒤
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .7; c.beginPath(); c.arc(-.6, -10.2, 3.4, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
    if (hb) { c.fillStyle = P.trim[1]; c.beginPath(); c.moveTo(-.8, -14.2); c.lineTo(.8, -14.2); c.lineTo(0, -6); c.closePath(); c.fill(); }
    c.restore(); };

  // ════════════ 몸 그림 저장소 ════════════
  // 같은 (캐릭터, 동작, 단계, 배율)은 한 번만 그린다. 걸음 8단계, 서 있기 4단계, 공중 3종 × 2단계
  const cache = new Map(); let cacheScale = 0;
  A.frameKey = (pose) => pose.air ? pose.air + (Math.floor((pose.t || 0) * 8) % 2) : pose.run != null ? 'r' + (Math.floor(pose.run * 8) % 8) : 'i' + (Math.floor((pose.t || 0) * 3) % 4);
  A.body = function (id, pose, px) { if (px !== cacheScale) { cache.clear(); cacheScale = px; } const k = id + A.frameKey(pose); let e = cache.get(k);
    if (!e) { const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(S * px); const c = cv.getContext('2d'); c.scale(px, px); c.translate(S * .5, S * .86);
      const fk = A.frameKey(pose), p2 = Object.assign({}, pose); if (pose.run != null) p2.run = (parseInt(fk.slice(1)) + .5) / 8; p2.t = pose.air ? (parseInt(fk.slice(-1)) / 8) : pose.run != null ? p2.run / 1.5 : (parseInt(fk.slice(1)) / 3);
      const sh = A.drawBody(c, id, p2); e = { cv, sh, S }; cache.set(k, e); }
    return e; };
  // 메뉴 전신 초상: 큰 캔버스에 매 프레임 직접 그린다(저장 안 함)
  A.portrait = function (c, id, w, h, t, mode) { c.save(); c.clearRect(0, 0, w, h); const P = A.PAL[id];
    const bg = c.createRadialGradient(w / 2, h * .55, 4, w / 2, h * .55, h * .7); bg.addColorStop(0, id === 'hanbyeol' ? 'rgba(255,210,100,.45)' : 'rgba(120,220,255,.4)'); bg.addColorStop(1, 'rgba(10,16,30,0)'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(w / 2, h * .92, w * .26, h * .03, 0, 0, TAU); c.fill();
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + t * .4, r = (i * 37 % 100) / 100, x = w / 2 + Math.cos(a) * w * .38 * r, y = h * .9 - ((t * 20 + i * 31) % (h * .85)); c.fillStyle = id === 'hanbyeol' ? 'rgba(255,224,140,.55)' : 'rgba(160,240,255,.55)'; c.beginPath(); c.arc(x, y, 1.2 + (i % 3) * .5, 0, TAU); c.fill(); }
    const im = (!mode || mode === 'idle') && RTS.SP_IMG && RTS.SP_IMG.get('hero_' + id); // 서 있는 모습은 일러스트 그림(있으면), 달리기·사격·비행은 움직이는 코드 그림
    if (im) { const ih = h * .9, iw = ih * im.naturalWidth / im.naturalHeight, br = 1 + .008 * Math.sin(t * 1.8); const s2 = Math.min(1, w * .96 / iw); c.translate(w / 2, h * .94); c.scale(s2, s2 * br); c.drawImage(im, -iw / 2, -ih, iw, ih); c.restore(); return; }
    const k = h / 66; c.translate(w / 2 - 3 * k, h * .92); c.scale(k, k);
    const pose = mode === 'run' ? { run: (t * 1.3) % 1, t } : mode === 'jump' ? { air: 'hover', t } : { t }; const sh = A.drawBody(c, id, pose);
    const aim = mode === 'aim' ? -.5 : 0, fl = mode === 'aim' && (t * 6 % 1) < .3 ? 1 - (t * 6 % 1) / .3 : 0; A.arms(c, id, sh, aim, fl * .6, fl); c.restore(); };
  // ════════════ 그림 저장소(범용) ════════════
  const store = new Map(); let storePx = 0;
  A.sprite = function (key, w, h, px, ox, oy, draw) { storePx = px; key += '@' + px.toFixed(2); let e = store.get(key); // 배율마다 따로 저장(배율이 다른 그림이 서로 지우지 않게). 너무 많으면 비운다
    if (!e) { if (store.size > 160) store.clear(); const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * px)); cv.height = Math.max(1, Math.ceil(h * px)); const c = cv.getContext('2d'); c.scale(px, px); c.translate(ox, oy); draw(c); e = { cv, w, h, ox, oy }; store.set(key, e); }
    return e; };
  A.flush = () => { store.clear(); cache.clear(); }; // 장면(테마)이 바뀔 때 비운다: 배경 띠가 커서(약 8MB씩) 쌓이면 저사양 기기 메모리가 모자란다
  A.blit = (c, e, x, y, flip) => { if (flip) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(e.cv, -e.ox, -e.oy, e.w, e.h); c.restore(); } else c.drawImage(e.cv, x - e.ox, y - e.oy, e.w, e.h); };
  // 빛 점(가산 혼합용)
  A.glow = (px, col, r) => A.sprite('glow' + col + r, r * 2, r * 2, px, r, r, c => { c.fillStyle = rad(c, 0, 0, r, [col, col.replace(/[\d.]+\)$/, '.35)'), 'rgba(0,0,0,0)']); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); });

  // ════════════ 적 ════════════
  const EYE = ['#fbeaff', '#d08cff', '#6a2aa8'], STEEL = ['#c4c8d4', '#8a8e9c', '#4c4f5c'], DARK = ['#5a5d6a', '#30323c'];
  const eyeGlow = (c, x, y, r, T) => { c.save(); c.globalCompositeOperation = 'lighter'; const g = A.glow(storePx || 2, 'rgba(220,150,255,1)', 8), R2 = r * 3 * (.85 + .15 * Math.sin(T * 6)); c.globalAlpha = .9; c.drawImage(g.cv, x - R2, y - R2, R2 * 2, R2 * 2); c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.fill(); };
  // e 상자(x,y,w,h) 기준으로 그린다. 반환 없음
  A.foe = function (c, e, S, T, px) { const x = e.x, y = e.y, w = e.w, h = e.h, cx = x + w / 2, cy = y + h / 2, hit = e.hit > 0, face = e.face || (S.p.x < x ? -1 : 1);
    switch (e.type) {
      case 'soldier': case 'heavy': { const k = e.type === 'heavy' ? .86 : .62, pal = e.type === 'heavy' ? 'heavy' : 'gray', moving = Math.abs(e.x - (e.px0 === undefined ? e.x : e.px0)) > .01; e.px0 = e.x;
        const pose = moving ? { run: (T * 1.6 + e.id * .37) % 1, t: T } : { t: T + e.id }, b = A.body(pal, pose, px * k);
        c.save(); c.translate(cx, y + h); c.scale(face * k, k); c.drawImage(b.cv, -b.S * .5, -b.S * .86, b.S, b.S); const aim = Math.atan2((S.p.y + 10) - (y + 8), Math.abs(S.p.x - cx) + 1) * .6; A.arms(c, pal, b.sh, Math.max(-.6, Math.min(.6, aim)), 0, e.cd > 1.7 ? 1 : 0); c.restore(); break; }
      case 'crawler': { const s = A.sprite('crawler', 26, 18, px, 13, 12, c2 => { c2.beginPath(); c2.ellipse(0, -1, 11, 7.5, 0, Math.PI, TAU); c2.quadraticCurveTo(11, 3, 0, 3.4); c2.quadraticCurveTo(-11, 3, -11, -1); c2.closePath(); c2.fillStyle = lin(c2, 0, -8, 0, 3, [STEEL[0], STEEL[1], STEEL[2]]); c2.fill(); c2.lineWidth = 1; c2.strokeStyle = OUT; c2.stroke();
          c2.strokeStyle = 'rgba(0,0,0,.35)'; c2.lineWidth = .7; for (const q of [-5, 0, 5]) { c2.beginPath(); c2.moveTo(q, -7.6); c2.quadraticCurveTo(q + 1, -3, q, 2.6); c2.stroke(); } c2.strokeStyle = 'rgba(255,255,255,.5)'; c2.beginPath(); c2.arc(-1, -2, 7, Math.PI * 1.1, Math.PI * 1.5); c2.stroke();
          shape(c2, lin(c2, 8, -4, 14, 2, [DARK[0], DARK[1]]), [8, -4, 13.6, -2.6, 14, 1.4, 8.4, 2.4], true, .8); });
        c.save(); c.translate(cx, y + h - 2); c.scale(face, 1); c.strokeStyle = OUT; c.lineWidth = 1.6; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const lx = -6 + i * 6, k2 = Math.sin(T * 22 + i * 2) * 2.2; c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx - 2 + k2, 3); c.lineTo(lx - 3 + k2, 5); c.stroke(); }
        A.blit(c, s, 0, 0); eyeGlow(c, 12, -.6, 1.2, T); c.restore(); break; }
      case 'drone': { const s = A.sprite('drone', 30, 18, px, 15, 9, c2 => { limb(c2, -12, -2, 12, -2, 1.6, DARK[0]); blob(c2, lin(c2, 0, -7, 0, 6, [STEEL[0], STEEL[1], STEEL[2]]), 0, 0, 7.5, 6.5); c2.fillStyle = '#1a1820'; c2.beginPath(); c2.arc(0, .8, 3.6, 0, TAU); c2.fill();
          c2.strokeStyle = 'rgba(255,255,255,.55)'; c2.lineWidth = .8; c2.beginPath(); c2.arc(-1, -1, 5.4, Math.PI * 1.1, Math.PI * 1.55); c2.stroke(); for (const q of [-12, 12]) blob(c2, DARK[0], q, -2, 2.2, 1.6); shape(c2, DARK[1], [-3, 5.6, 3, 5.6, 1.8, 8, -1.8, 8], true, .7); });
        A.blit(c, s, cx, cy); c.fillStyle = 'rgba(200,210,230,.45)'; for (const q of [-12, 12]) { c.beginPath(); c.ellipse(cx + q, cy - 3.6, 6 * Math.abs(Math.sin(T * 30 + q)), 1.1, 0, 0, TAU); c.fill(); } eyeGlow(c, cx, cy + .8, 1.6, T); break; }
      case 'turret': case 'pod': { const s = A.sprite(e.type, 26, 22, px, 13, 18, c2 => { if (e.type === 'turret') shape(c2, lin(c2, 0, -4, 0, 4, [DARK[0], DARK[1]]), [-11, 4, -9, -3, 9, -3, 11, 4]); else blob(c2, lin(c2, 0, -11, 0, 11, [STEEL[1], STEEL[2]]), 0, -6, 11, 9);
          c2.beginPath(); c2.arc(0, -4, 8, Math.PI, TAU); c2.closePath(); c2.fillStyle = lin(c2, 0, -12, 0, -4, [STEEL[0], STEEL[1], STEEL[2]]); c2.fill(); c2.lineWidth = 1; c2.strokeStyle = OUT; c2.stroke(); c2.strokeStyle = 'rgba(255,255,255,.5)'; c2.lineWidth = .8; c2.beginPath(); c2.arc(-1, -5, 5.6, Math.PI * 1.1, Math.PI * 1.5); c2.stroke(); });
        const a = Math.atan2(S.p.y + 10 - (y + h - 8), S.p.x + 6 - cx); A.blit(c, s, cx, y + h - 2); c.save(); c.translate(cx, y + h - 8); c.rotate(a); shape(c, lin(c, 0, -2, 0, 2, [STEEL[0], STEEL[2]]), [2, -1.8, 13, -1.4, 13, 1.4, 2, 1.8], true, .8); c.fillStyle = '#1a1820'; c.fillRect(12, -1, 2, 2); c.restore(); eyeGlow(c, cx, y + h - 9, 1.4, T); break; }
      case 'fighter': { const s = A.sprite('fighter', 26, 24, px, 13, 12, c2 => { shape(c2, lin(c2, -12, 0, 12, 0, [STEEL[2], STEEL[0], STEEL[2]]), [0, 11, 12, -2, 10, -6, 3, -3, 2, -10, -2, -10, -3, -3, -10, -6, -12, -2]); shape(c2, lin(c2, 0, -9, 0, 9, [STEEL[0], STEEL[1]]), [0, 10, 3, 0, 2, -9, -2, -9, -3, 0]);
          c2.fillStyle = lin(c2, 0, 0, 0, 7, ['#fbeaff', '#b07aff']); c2.beginPath(); c2.ellipse(0, 3.6, 1.6, 3, 0, 0, TAU); c2.fill(); c2.fillStyle = '#5a3a8a'; c2.fillRect(-11, -2.6, 4, 1.2); c2.fillRect(7, -2.6, 4, 1.2); });
        A.blit(c, s, cx, cy); c.save(); c.globalCompositeOperation = 'lighter'; for (const q of [-1.6, 1.6]) { c.fillStyle = lin(c, 0, cy - 10, 0, cy - 18, ['rgba(220,160,255,.9)', 'rgba(140,60,255,0)']); c.beginPath(); c.moveTo(cx + q - 1, cy - 10); c.lineTo(cx + q, cy - 16 - Math.random() * 3); c.lineTo(cx + q + 1, cy - 10); c.fill(); } c.restore(); break; }
      case 'bomber': { const s = A.sprite('bomber', 54, 30, px, 27, 15, c2 => { shape(c2, lin(c2, -26, 0, 26, 0, [STEEL[2], STEEL[1], STEEL[2]]), [-26, -2, -10, -7, 10, -7, 26, -2, 24, 3, -24, 3]); blob(c2, lin(c2, 0, -10, 0, 10, [STEEL[0], STEEL[1], STEEL[2]]), 0, 0, 12, 10);
          for (const q of [-17, 17]) { blob(c2, lin(c2, 0, -4, 0, 4, [DARK[0], DARK[1]]), q, 2, 4, 5); } c2.strokeStyle = 'rgba(0,0,0,.4)'; c2.lineWidth = .7; c2.beginPath(); c2.moveTo(-12, 0); c2.lineTo(12, 0); c2.moveTo(0, -10); c2.lineTo(0, 10); c2.stroke();
          for (const q of [-6, 0, 6]) { c2.fillStyle = '#1a1820'; c2.beginPath(); c2.arc(q, 6.4, 1.8, 0, TAU); c2.fill(); } });
        A.blit(c, s, cx, cy); eyeGlow(c, cx, cy - 2, 2, T); for (const q of [-6, 0, 6]) eyeGlow(c, cx + q, cy + 6.4, .9, T + q); break; }
      case 'mine': { const s = A.sprite('mine', 22, 22, px, 11, 11, c2 => { c2.strokeStyle = OUT; c2.lineWidth = 2.4; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c2.beginPath(); c2.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); c2.lineTo(Math.cos(a) * 9.6, Math.sin(a) * 9.6); c2.stroke(); }
          c2.strokeStyle = STEEL[1]; c2.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c2.beginPath(); c2.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); c2.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); c2.stroke(); } blob(c2, lin(c2, -5, -5, 5, 5, [STEEL[0], STEEL[2]]), 0, 0, 6, 6); });
        c.save(); c.translate(cx, cy); c.rotate(T * 1.5 + e.id); A.blit(c, s, 0, 0); c.restore(); const arm = e.armed && Math.floor(T * 16) % 2; if (arm) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, cx, cy, 14, ['rgba(255,90,90,.9)', 'rgba(255,40,40,0)']); c.beginPath(); c.arc(cx, cy, 14, 0, TAU); c.fill(); c.restore(); } eyeGlow(c, cx, cy, 1.8, T * 3); break; }
      case 'cage': { c.fillStyle = 'rgba(40,30,60,.55)'; c.fillRect(x, y, w, h); // 갇힌 동료(광부·기관사·정찰병): 개척단 작업복
        const bob = Math.sin(T * 4 + e.id) * .6; c.save(); c.translate(cx, y + h); limb(c, -1.6, -2, -1.6, -7, 2.2, '#2a3446'); limb(c, 1.6, -2, 1.6, -7, 2.2, '#2a3446'); shape(c, lin(c, 0, -14, 0, -7, ['#f2c14e', '#b8862b']), [-3.6, -14 + bob, 3.6, -14 + bob, 3.2, -6.6, -3.2, -6.6], true, .8);
        limb(c, -3.4, -13 + bob, -5, -17 - Math.abs(Math.sin(T * 6)) * 2, 1.8, '#f2c14e'); blob(c, '#d8b48a', 0, -16.6 + bob, 2.8, 2.8); c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(0, -17.4 + bob, 3, Math.PI, TAU); c.fill(); c.restore();
        c.strokeStyle = '#2a2236'; c.lineWidth = 2.2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * w / 4, y); c.lineTo(x + i * w / 4, y + h); c.stroke(); } c.strokeStyle = '#a88ad8'; c.lineWidth = 1; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * w / 4, y); c.lineTo(x + i * w / 4, y + h); c.stroke(); }
        shape(c, lin(c, 0, y - 2, 0, y + 2, ['#a88ad8', '#5a3a8a']), [x - 2, y - 2, x + w + 2, y - 2, x + w + 2, y + 2, x - 2, y + 2], true, .8); shape(c, '#5a3a8a', [x - 2, y + h - 2, x + w + 2, y + h - 2, x + w + 2, y + h + 1, x - 2, y + h + 1], true, .8);
        eyeGlow(c, cx, y, 1.6, T); if (Math.floor(T * 1.5) % 2) { c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.lineWidth = 2.4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText('살려줘요!', cx, y - 6); c.fillStyle = '#ffe07a'; c.fillText('살려줘요!', cx, y - 6); } break; }
      case 'driller': case 'train': case 'guardian': if (!(e.img = A.bossImg(c, e, S, T))) A[e.type](c, e, S, T, px); break; }
    if (hit && !e.img) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .28; c.fillStyle = rad(c, cx, cy, Math.max(w, h) * .6, ['rgba(255,255,255,1)', 'rgba(255,255,255,0)']); c.beginPath(); c.arc(cx, cy, Math.max(w, h) * .6, 0, TAU); c.fill(); c.restore(); } };

  // ════════════ 보스 ════════════
  // 그림 파일(art/sp/boss_*.webp, 왼쪽을 보는 옆모습)이 있으면 그것으로 그린다. 없으면 false → 코드 그림
  const IMG = () => RTS.SP_IMG;
  A.bossImg = function (c, e, S, T) { const im = IMG() && IMG().get('boss_' + e.type); if (!im) return false;
    const iw = im.naturalWidth, ih = im.naturalHeight, x = e.x, y = e.y, w = e.w, h = e.h; let dw, dh, dx, dy, flip = false;
    if (e.type === 'driller') { dh = h * 1.4; dw = dh * iw / ih; flip = (e.st === 'charge' || e.st === 'wind' ? (e.dir || -1) : (S.p.x < x + w / 2 ? -1 : 1)) > 0; dx = x + w / 2 - dw / 2; dy = y + h + 2 - dh + (e.st === 'charge' ? Math.sin(T * 40) * .8 : 0); }
    else if (e.type === 'train') { dw = w * 1.3; dh = dw * ih / iw; dx = x - w * .12; dy = y + h - dh + Math.sin(T * 18) * .5; }
    else { dh = h * 1.75; dw = dh * iw / ih; dx = x + w / 2 - dw / 2; dy = y + h / 2 - dh / 2 + Math.sin(T * 1.5) * 2;
      const rage = e.hp < e.hpMax * .5, au = A.glow(storePx || 2, rage ? 'rgba(255,110,150,1)' : 'rgba(200,140,255,1)', 70); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .4 + .1 * Math.sin(T * 3); c.drawImage(au.cv, x + w / 2 - dh * .6, y + h / 2 - dh * .6, dh * 1.2, dh * 1.2); c.restore(); }
    const cap = w * (e.type === 'train' ? 1.4 : 2); if (dw > cap) { const k = cap / dw; dx += (dw - cap) / 2; dy += dh * (1 - k) * (e.type === 'guardian' ? .5 : 1); dw = cap; dh *= k; } // 그림이 너무 넓으면 줄인다(바닥·가운데는 그대로)
    const draw = () => { if (flip) { c.save(); c.translate(dx + dw, dy); c.scale(-1, 1); c.drawImage(im, 0, 0, dw, dh); c.restore(); } else c.drawImage(im, dx, dy, dw, dh); };
    draw(); if (e.hit > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(.18, e.hit * 2); draw(); c.restore(); } // 맞으면 살짝 번쩍(계속 맞아도 하얗게 바래지 않게)
    if (e.type === 'driller' && e.st === 'wind') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3 + .2 * Math.sin(T * 20); draw(); c.restore(); c.fillStyle = 'rgba(255,90,90,.18)'; c.fillRect(dx, dy, dw, dh); }
    return true; };
  // 대사·화면 정보의 얼굴: 그림 파일(영웅 전신에서 얼굴 자리를 잘라 냄, 미르는 얼굴 그림)이 있으면 상자(bx,by,bw,bh)에 채워 그린다
  const FACE = { hanbyeol: 'hero_hanbyeol', cadet: 'hero_cadet', mir: 'face_mir' };
  A.faceImg = function (c, who, bx, by, bw, bh) { const n = FACE[who], im = n && IMG() && IMG().get(n); if (!im) return false; const m = IMG().meta(n) || {}, f = m.face || [.5, .2, .3];
    const iw = im.naturalWidth, ih = im.naturalHeight, sz = f[2] * ih, k = Math.max(bw, bh) / sz, sw = bw / k, sh = bh / k; c.drawImage(im, f[0] * iw - sw / 2, f[1] * ih - sh / 2, sw, sh, bx, by, bw, bh); return true; };
  A.driller = function (c, e, S, T, px) { const x = e.x, y = e.y, w = e.w, h = e.h, d = e.st === 'charge' || e.st === 'wind' ? (e.dir || -1) : (S.p.x < x + w / 2 ? -1 : 1);
    const s = A.sprite('drillerBody', 96, 70, px, 48, 62, c2 => { // 궤도 + 몸통 + 운전석(오른쪽을 본 모습)
      shape(c2, lin(c2, 0, -14, 0, 0, ['#3a3c46', '#16171c']), [-38, -14, 34, -14, 40, -7, 34, 0, -38, 0, -42, -7]); for (let i = 0; i < 7; i++) blob(c2, lin(c2, 0, -11, 0, -3, ['#6a6d7a', '#2a2c34']), -32 + i * 10.6, -7, 4.6, 4.6);
      shape(c2, lin(c2, -30, -50, 26, -14, [STEEL[0], STEEL[1], STEEL[2]]), [-34, -14, -34, -38, -24, -48, 14, -48, 26, -36, 26, -14]); c2.strokeStyle = 'rgba(0,0,0,.35)'; c2.lineWidth = .9; for (const q of [-22, -8, 6]) { c2.beginPath(); c2.moveTo(q, -47); c2.lineTo(q, -15); c2.stroke(); }
      for (let i = 0; i < 4; i++) for (const q of [-28, 20]) { c2.fillStyle = '#2a2c34'; c2.beginPath(); c2.arc(q, -42 + i * 8, 1.1, 0, TAU); c2.fill(); }
      shape(c2, lin(c2, 0, -60, 0, -46, ['#6a6d7a', '#30323c']), [-16, -46, -12, -58, 6, -58, 10, -46]); c2.fillStyle = lin(c2, 0, -56, 0, -48, ['#fbeaff', '#b07aff', '#4a2a7a']); c2.fillRect(-10, -56, 14, 7); c2.strokeStyle = OUT; c2.lineWidth = .8; c2.strokeRect(-10, -56, 14, 7);
      shape(c2, '#e0b040', [-34, -20, 26, -20, 26, -17, -34, -17], true, .6); c2.fillStyle = '#16171c'; for (let i = 0; i < 8; i++) c2.fillRect(-32 + i * 7.4, -20, 3.4, 3); });
    c.save(); c.translate(x + w / 2, y + h); c.scale(d, 1); A.blit(c, s, 0, 0);
    // 굴착 드릴(돌아간다)
    const L = 34, sp = T * (e.st === 'charge' ? 30 : 10); c.save(); c.translate(26, -30); shape(c, lin(c, 0, -14, 0, 14, ['#e8ecf4', '#8a8e9c', '#4c4f5c']), [0, -14, L, 0, 0, 14]);
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const q = ((sp + i * .5) % 3) / 3 * L, hh = 14 * (1 - q / L); c.beginPath(); c.moveTo(q, -hh); c.lineTo(q + 4, hh * .9); c.stroke(); } c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; const k = .6 + .4 * Math.sin(T * 5); c.fillStyle = rad(c, -4, -52, 22, [`rgba(210,140,255,${.55 * k})`, 'rgba(0,0,0,0)']); c.beginPath(); c.arc(-4, -52, 22, 0, TAU); c.fill(); c.restore();
    if (e.st === 'wind') { c.fillStyle = 'rgba(255,90,90,.35)'; c.fillRect(-48, -60, 96 + 30, 62); }
    for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(80,76,90,${.5 - i * .12})`; c.beginPath(); c.arc(-26 - i * 3 + Math.sin(T * 3 + i) * 2, -54 - ((T * 18 + i * 9) % 26), 4 + i * 1.6, 0, TAU); c.fill(); }
    c.restore(); };
  A.train = function (c, e, S, T, px) { const x = e.x, y = e.y, w = e.w, h = e.h;
    const s = A.sprite('trainBody', 120, 90, px, 10, 86, c2 => { // 왼쪽을 보는 기관차
      shape(c2, lin(c2, 0, -40, 0, -8, [STEEL[1], STEEL[2]]), [0, -8, 0, -38, 8, -44, 104, -44, 104, -8]); shape(c2, lin(c2, 0, -66, 0, -40, [STEEL[0], STEEL[1]]), [58, -44, 58, -70, 92, -70, 96, -44]);
      c2.fillStyle = lin(c2, 0, -66, 0, -54, ['#fbeaff', '#b07aff', '#4a2a7a']); c2.fillRect(62, -66, 26, 10); c2.strokeStyle = OUT; c2.lineWidth = .9; c2.strokeRect(62, -66, 26, 10);
      shape(c2, lin(c2, 0, -58, 0, -44, ['#4a4c58', '#22232a']), [22, -44, 24, -62, 36, -62, 38, -44]); shape(c2, '#e0b040', [0, -26, 104, -26, 104, -22, 0, -22], true, .7); for (let i = 0; i < 12; i++) { c2.fillStyle = '#16171c'; c2.fillRect(2 + i * 8.6, -26, 4, 4); }
      shape(c2, lin(c2, 0, -20, 0, -8, ['#3a3c46', '#16171c']), [-8, -8, 0, -20, 0, -8]); for (let i = 0; i < 4; i++) { blob(c2, lin(c2, 0, -10, 0, 0, ['#6a6d7a', '#22232a']), 14 + i * 24, -4, 8, 8); c2.fillStyle = '#e0b040'; c2.beginPath(); c2.arc(14 + i * 24, -4, 2, 0, TAU); c2.fill(); } });
    A.blit(c, s, x, y + h); // 대포(플레이어 쪽으로)
    const a = e.st === 'shell' ? -.6 + Math.sin(T * 2) * .1 : -.25; c.save(); c.translate(x + 24, y + h - 50); c.rotate(Math.PI + a); shape(c, lin(c, 0, -5, 0, 5, [STEEL[0], STEEL[2]]), [-4, -5, 30, -3.6, 30, 3.6, -4, 5]); shape(c, '#2a2c34', [28, -4.6, 34, -4.6, 34, 4.6, 28, 4.6], true, .8); c.restore();
    blob(c, lin(c, 0, y + h - 58, 0, y + h - 42, [STEEL[0], STEEL[2]]), x + 24, y + h - 50, 8, 8); eyeGlow(c, x + 85, y + h - 61, 3, T);
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(70,66,80,${.55 - i * .1})`; c.beginPath(); c.arc(x + 40 + i * 6 + Math.sin(T * 4 + i) * 2, y + h - 66 - ((T * 26 + i * 8) % 40), 4 + i * 1.8, 0, TAU); c.fill(); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,170,90,.35)'; c.fillRect(x - 6, y + h - 22, 10, 14); c.restore(); };
  A.guardian = function (c, e, S, T, px) { const cx = e.x + e.w / 2, cy = e.y + e.h / 2, rage = e.hp < e.hpMax * .5, col = rage ? [255, 110, 150] : [200, 140, 255];
    c.save(); c.globalCompositeOperation = 'lighter'; const au = A.glow(px * .5, `rgba(${col},1)`, 70); c.globalAlpha = .45; c.drawImage(au.cv, cx - 70, cy - 70, 140, 140); c.restore();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + T * (rage ? .9 : .5), r = 34 + Math.sin(T * 2 + i) * 3; c.save(); c.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .75); c.rotate(a + Math.PI / 2);
      shape(c, lin(c, -4, -12, 4, 12, ['#e4e6f0', '#8a8e9c', '#3c3e4a']), [0, -13, 4.6, 0, 0, 13, -4.6, 0]); c.fillStyle = `rgba(${col},.8)`; c.fillRect(-.6, -9, 1.2, 18); c.restore(); }
    const s = A.sprite('guardCore', 70, 70, px, 35, 35, c2 => { shape(c2, lin(c2, -24, -30, 24, 30, ['#e8eaf2', '#9a9eac', '#4a4c58', '#22232a']), [0, -32, 20, -14, 24, 6, 10, 30, -10, 30, -24, 6, -20, -14]);
      shape(c2, lin(c2, 0, -24, 0, 18, ['#b8bcc8', '#5a5d6a']), [0, -22, 12, -8, 8, 14, -8, 14, -12, -8]); c2.strokeStyle = 'rgba(255,255,255,.6)'; c2.lineWidth = 1; c2.beginPath(); c2.moveTo(0, -30); c2.lineTo(-18, -13); c2.stroke();
      c2.strokeStyle = 'rgba(0,0,0,.35)'; c2.beginPath(); c2.moveTo(0, -22); c2.lineTo(0, 14); c2.moveTo(-12, -8); c2.lineTo(12, -8); c2.stroke(); });
    A.blit(c, s, cx, cy + Math.sin(T * 1.5) * 1.5); c.save(); c.globalCompositeOperation = 'lighter'; const k = .7 + .3 * Math.sin(T * 6); c.fillStyle = rad(c, cx, cy - 2, 14, ['rgba(255,255,255,1)', `rgba(${col},.9)`, 'rgba(0,0,0,0)']); c.beginPath(); c.arc(cx, cy - 2, 14 * k, 0, TAU); c.fill(); c.restore(); };

  // ════════════ 배경(겹겹이, 미리 그린 띠) ════════════
  // 띠 하나 = 폭 480×2(이어 붙임). 테마마다 먼 층·가운데 층·가까운 층
  const R = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  A.layer = function (theme, i, px) { return A.sprite('bg' + theme + i, 960, 270, px, 0, 0, c => { const r = R(theme.length * 97 + i * 13 + 7); LAYERS[theme](c, i, r); }); };
  const rockTex = (c, x0, y0, w, h, r, cols, n) => { for (let k = 0; k < n; k++) { const x = x0 + r() * w, y = y0 + r() * h, rr = 3 + r() * 12; c.fillStyle = cols[Math.floor(r() * cols.length)]; c.beginPath(); c.ellipse(x, y, rr, rr * (.5 + r() * .5), r() * 3, 0, TAU); c.fill(); } };
  const LAYERS = {
    mine(c, i, r) { if (i === 0) { const g = lin(c, 0, 0, 0, 270, ['#1e1612', '#2c2018', '#120d0a']); c.fillStyle = g; c.fillRect(0, 0, 960, 270); rockTex(c, 0, 0, 960, 270, r, ['rgba(60,44,32,.6)', 'rgba(30,22,16,.6)', 'rgba(80,60,42,.35)'], 420);
        for (let k = 0; k < 26; k++) { const x = r() * 960, y = 40 + r() * 170; c.strokeStyle = 'rgba(255,170,70,.55)'; c.lineWidth = 1 + r() * 1.5; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) c.lineTo(x + (j + 1) * (6 + r() * 8), y + (r() - .5) * 10); c.stroke(); c.fillStyle = 'rgba(255,200,110,.9)'; c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); } }
      else if (i === 1) { for (let x = 30; x < 960; x += 160) { const g = lin(c, x, 0, x + 12, 0, ['#8a6036', '#5a3c20', '#3a2614']); c.fillStyle = g; c.fillRect(x, 30, 12, 240); c.fillRect(x + 140, 30, 12, 240); c.fillStyle = lin(c, 0, 24, 0, 40, ['#9a6a3c', '#4a3018']); c.fillRect(x - 6, 24, 164, 14); c.strokeStyle = OUT; c.lineWidth = 1; c.strokeRect(x, 30, 12, 240); c.strokeRect(x - 6, 24, 164, 14);
          c.strokeStyle = '#2a1e14'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 76, 38); c.lineTo(x + 76, 60); c.stroke(); c.fillStyle = lin(c, 0, 60, 0, 74, ['#ffe7a8', '#ffb347']); c.beginPath(); c.roundRect ? c.roundRect(x + 71, 60, 10, 13, 3) : c.rect(x + 71, 60, 10, 13); c.fill(); c.strokeStyle = OUT; c.stroke();
          c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, x + 76, 66, 60, ['rgba(255,190,100,.45)', 'rgba(255,140,60,.12)', 'rgba(0,0,0,0)']); c.beginPath(); c.arc(x + 76, 66, 60, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } }
      else { c.fillStyle = '#0c0907'; for (let x = 0; x < 960; x += 40 + r() * 40) { const w = 20 + r() * 30, h = 14 + r() * 30; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w * .4, h); c.lineTo(x + w * .6, h * .7); c.lineTo(x + w, 0); c.fill(); } } },
    fortress(c, i, r) { if (i === 0) { c.fillStyle = lin(c, 0, 0, 0, 270, ['#16141f', '#242034', '#0e0c16']); c.fillRect(0, 0, 960, 270);
        for (let x = 0; x < 960; x += 120) { c.fillStyle = lin(c, x, 0, x + 110, 0, ['#2a2640', '#3a3456', '#22203a']); c.fillRect(x + 6, 20, 108, 230); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; c.strokeRect(x + 6, 20, 108, 230);
          for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(176,120,255,${.35 + r() * .4})`; c.fillRect(x + 20 + k * 22, 50, 10, 30); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 6, 120, 108, 4); c.fillRect(x + 6, 190, 108, 4); } }
      else if (i === 1) { for (let x = 0; x < 960; x += 80) { c.fillStyle = lin(c, x, 0, x + 14, 0, ['#5a5478', '#3a3456', '#24203a']); c.fillRect(x + 30, 0, 14, 270); c.strokeStyle = OUT; c.strokeRect(x + 30, 0, 14, 270); for (let y = 20; y < 270; y += 60) { blob(c, '#6a6488', x + 37, y, 6, 3); } }
        for (let k = 0; k < 6; k++) { const y = 30 + r() * 120; c.strokeStyle = '#4a4466'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, y); c.lineTo(960, y + (r() - .5) * 20); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5; c.stroke(); } }
      else { c.strokeStyle = '#0a0910'; c.lineWidth = 3; for (let x = 0; x < 960; x += 90 + r() * 80) { const L = 40 + r() * 80; c.beginPath(); for (let y = 0; y < L; y += 6) { c.moveTo(x + (y / 6 % 2) * 3, y); c.lineTo(x + 3 - (y / 6 % 2) * 3, y + 6); } c.stroke(); } } },
    train(c, i, r) { if (i === 0) { c.fillStyle = lin(c, 0, 0, 0, 270, ['#3a2a5a', '#c4565a', '#f29a5a', '#ffd28a']); c.fillRect(0, 0, 960, 270); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, 700, 150, 120, ['rgba(255,240,200,.9)', 'rgba(255,190,120,.35)', 'rgba(0,0,0,0)']); c.beginPath(); c.arc(700, 150, 120, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(255,220,200,.35)'; for (let k = 0; k < 10; k++) { const x = r() * 960, y = 20 + r() * 80; c.beginPath(); c.ellipse(x, y, 40 + r() * 60, 6 + r() * 6, 0, 0, TAU); c.fill(); } c.fillStyle = '#7a3a4a'; c.beginPath(); c.moveTo(0, 270); for (let x = 0; x <= 960; x += 60) c.lineTo(x, 150 + r() * 30); c.lineTo(960, 270); c.fill(); }
      else if (i === 1) { c.fillStyle = lin(c, 0, 120, 0, 270, ['#a9503a', '#6a2e24']); for (let x = -40; x < 960; x += 150 + r() * 80) { const w = 100 + r() * 80, top = 100 + r() * 50; c.beginPath(); c.moveTo(x, 270); c.lineTo(x + 10, top + 10); c.lineTo(x + 20, top); c.lineTo(x + w - 20, top); c.lineTo(x + w - 8, top + 14); c.lineTo(x + w, 270); c.fill(); c.strokeStyle = 'rgba(255,200,150,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 20, top); c.lineTo(x + w - 20, top); c.stroke(); for (let y = top + 20; y < 260; y += 18) { c.strokeStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.moveTo(x + 6, y); c.lineTo(x + w - 4, y); c.stroke(); } } }
      else { c.fillStyle = '#4a2018'; for (let x = 0; x < 960; x += 30 + r() * 40) { c.beginPath(); c.moveTo(x, 270); c.lineTo(x + 6, 238 - r() * 20); c.lineTo(x + 14, 270); c.fill(); } } },
    shaft(c, i, r) { if (i === 0) { c.fillStyle = lin(c, 0, 0, 960, 0, ['#0e0a08', '#1c1410', '#0e0a08']); c.fillRect(0, 0, 960, 270); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 5; k++) { const x = 100 + k * 190; c.fillStyle = lin(c, x, 0, x + 40, 270, ['rgba(255,210,140,.18)', 'rgba(255,210,140,0)']); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 30, 0); c.lineTo(x + 80, 270); c.lineTo(x + 20, 270); c.fill(); } c.globalCompositeOperation = 'source-over'; }
      else { for (const side of [0, 1]) { c.fillStyle = lin(c, side ? 720 : 240, 0, side ? 640 : 320, 0, ['#2c2018', '#4a382a', '#5a4434']); const X = side ? 720 : 240, J = []; for (let y = 0; y <= 270; y += 15) J.push([side ? 720 - (34 + r() * 26) : 240 + 34 + r() * 26, y]); J[J.length - 1][0] = J[0][0]; c.beginPath(); c.moveTo(X, 0); for (const [x, y] of J) c.lineTo(x, y); c.lineTo(X, 270); c.fill(); c.beginPath(); J.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); }
        rockTex(c, 240, 0, 60, 270, r, ['rgba(90,66,48,.8)', 'rgba(40,30,22,.8)'], 50); rockTex(c, 660, 0, 60, 270, r, ['rgba(90,66,48,.8)', 'rgba(40,30,22,.8)'], 50);
        for (let k = 0; k < 6; k++) { const y = 20 + k * 45, sd = k % 2; c.fillStyle = lin(c, 0, y, 0, y + 6, ['#9a6a3c', '#4a3018']); c.fillRect(sd ? 640 : 260, y, 60, 6); c.strokeStyle = OUT; c.lineWidth = 1; c.strokeRect(sd ? 640 : 260, y, 60, 6); c.fillStyle = 'rgba(255,200,110,.95)'; c.beginPath(); c.arc(sd ? 650 : 310, y + 12, 2.4, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, sd ? 650 : 310, y + 12, 34, ['rgba(255,180,90,.5)', 'rgba(0,0,0,0)']); c.beginPath(); c.arc(sd ? 650 : 310, y + 12, 34, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } } },
    canyon(c, i, r) { if (i === 0) { c.fillStyle = lin(c, 0, 0, 0, 270, ['#2a6a7a', '#3a8aa0', '#2a5a6a']); c.fillRect(0, 0, 960, 270); c.strokeStyle = 'rgba(200,240,255,.35)'; c.lineWidth = 2; for (let k = 0; k < 30; k++) { const x = 200 + r() * 560, y = r() * 270; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y); c.stroke(); } }
      else { for (const side of [0, 1]) { c.fillStyle = lin(c, side ? 720 : 240, 0, side ? 610 : 350, 0, ['#5a2a1a', '#a9503a', '#e08a5a']); const X = side ? 720 : 240, J = []; for (let y = 0; y <= 270; y += 18) J.push([side ? 720 - (50 + r() * 40) : 240 + 50 + r() * 40, Math.min(270, y)]); J.push([J[0][0], 270]); c.beginPath(); c.moveTo(X, 0); for (const [x, y] of J) c.lineTo(x, y); c.lineTo(X, 270); c.fill(); c.beginPath(); J.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
          for (let k = 0; k < 12; k++) { c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; const y = r() * 270; c.beginPath(); c.moveTo(side ? 720 : 240, y); c.lineTo(side ? 650 : 310, y + 6); c.stroke(); } for (let k = 0; k < 5; k++) { const y = r() * 270, x = side ? 660 + r() * 30 : 270 + r() * 30; c.fillStyle = '#3a8a4a'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.arc(x + 4, y + 2, 4, 0, TAU); c.fill(); } } } },
    sky(c, i, r) { if (i === 0) { c.fillStyle = lin(c, 0, 0, 0, 270, ['#2a4a9a', '#5f8fd0', '#a8c8ee']); c.fillRect(0, 0, 960, 270); c.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 60; k++) { c.globalAlpha = r() * .5; c.fillRect(r() * 960, r() * 120, 1.2, 1.2); } c.globalAlpha = 1; }
      else { for (let k = 0; k < 14; k++) { const x = r() * 960, y = r() * 270, s = (i === 1 ? 24 : 40) + r() * 30; c.fillStyle = i === 1 ? 'rgba(220,232,250,.55)' : 'rgba(255,255,255,.85)'; for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(x + (j - 3) * s * .35, y + Math.sin(j * 1.7) * s * .18, s * (.35 + (j % 3) * .1), 0, TAU); c.fill(); } c.fillStyle = 'rgba(120,150,200,.25)'; c.beginPath(); c.ellipse(x, y + s * .3, s * 1.1, s * .18, 0, 0, TAU); c.fill(); } } },
  };
  A.LAYERS_N = { mine: 3, fortress: 3, train: 2, shaft: 2, canyon: 2, sky: 3 };
  // 땅 무늬(반복)
  A.groundPat = function (c, theme, px) { const key = 'gp' + theme; const e = A.sprite(key, 64, 64, px, 0, 0, c2 => { const r = R(theme.length * 31);
      const base = { mine: ['#4a3626', '#2e2018'], fortress: ['#3a3456', '#24203a'], train: ['#5a5f6a', '#3a3e46'] }[theme] || ['#4a3626', '#2e2018'];
      c2.fillStyle = lin(c2, 0, 0, 0, 64, base); c2.fillRect(0, 0, 64, 64);
      if (theme === 'fortress') { c2.strokeStyle = 'rgba(0,0,0,.5)'; c2.lineWidth = 1; c2.strokeRect(1, 1, 31, 31); c2.strokeRect(33, 1, 30, 31); c2.strokeRect(1, 33, 62, 30); for (const [x, y] of [[4, 4], [28, 4], [36, 4], [60, 4], [4, 36], [60, 36]]) { c2.fillStyle = '#5a5478'; c2.beginPath(); c2.arc(x, y, 1.3, 0, TAU); c2.fill(); } }
      else rockTex(c2, 0, 0, 64, 64, r, ['rgba(255,255,255,.06)', 'rgba(0,0,0,.25)', 'rgba(120,90,60,.25)'], 40); });
    return c.createPattern(e.cv, 'repeat'); };
})();
