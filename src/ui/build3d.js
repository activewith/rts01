// build3d.js — 건물 그림 도구(화면 전용). 건물은 입체 모형으로 그린다: 아래 RTS.buildArt, 그림은 models/b_*.js(2027-01). 여기 도형(box·cone…)은 이야기용 결정·심장(s2art.js)이 쓴다.
// 그림 하나 = { H: 바닥판 위로 솟는 최대 높이(px), base(c, w, d, P, s), live(c, w, d, P, s) }
//   base: 움직이지 않는 부분. render.js의 건물 저장소가 (그림, 팀 색, 진영, 피해 단계, 배율)마다 한 번 그려 둔다. 그림자도 이때 함께 만든다.
//   live: 움직이는 작은 부품(회전 레이더, 깜빡이는 등, 맥동, 포탑 머리). 매 프레임 base 위에 직접 그린다. 가볍게 유지한다.
// 좌표: 바닥판 왼쪽 위가 (0,0), 바닥판은 (0,0)~(w,d). z(높이)는 화면에서 위쪽(-y). 빛은 왼쪽 위, 그림자는 오른쪽 아래 바닥으로.
// s: t(프레임), busy(생산·연구 중), hp, facing(포탑), m(재질), glow(x,y,반경,색,세기), emit('smoke'|'steam'|'spark', x, y)
(function () {
  const TAU = Math.PI * 2, KY = .58, SX = .8, SY = .42; // 납작한 원 비율, 그림자 방향(높이 1당)
  let SH = null, LIVE = false; // base를 그리는 동안 그림자 캔버스(검정으로 채움). live에서는 null
  const nop = () => {}, GL = s => s.glow || nop, EM = s => s.emit || nop;
  const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const MIX = {}; function mix(a, b, t) { const k = a + b + t; if (MIX[k]) return MIX[k]; const A = hex2(a), B = hex2(b); return (MIX[k] = '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')); }
  const lit = (col, k) => (k > 0 ? mix(col, '#ffffff', k) : mix(col, '#000000', -k));
  // ── 그림자(바닥에 떨어지는 모양) ──
  function shPoly(pts) { if (!SH) return; SH.beginPath(); pts.forEach((p, i) => (i ? SH.lineTo(p[0], p[1]) : SH.moveTo(p[0], p[1]))); SH.closePath(); SH.fill(); }
  function shRect(x, y, w, d, z) { const dx = z * SX, dy = z * SY; shPoly([[x, y], [x + w, y], [x + w + dx, y + dy], [x + w + dx, y + d + dy], [x + dx, y + d + dy], [x, y + d]]); }
  function shCirc(x, y, rx, ry, z) { if (!SH) return; const n = Math.max(1, Math.ceil(z / 3)); for (let i = 0; i <= n; i++) { const k = i / n; SH.beginPath(); SH.ellipse(x + z * SX * k, y + z * SY * k, rx, ry, 0, 0, TAU); SH.fill(); } }
  // ── 기본 도형 ──
  function box(c, x, y, w, d, z0, h, col, o) { o = o || {}; shRect(x, y, w, d, z0 + h); const top = y - z0 - h, fy = y + d - z0 - h;
    let g = c.createLinearGradient(0, fy, 0, fy + h); g.addColorStop(0, lit(col, -.12)); g.addColorStop(1, lit(col, -.45)); c.fillStyle = g; c.fillRect(x, fy, w, h); // 남쪽 벽
    g = c.createLinearGradient(x, top, x + w, top + d); g.addColorStop(0, lit(col, .2)); g.addColorStop(1, lit(col, -.06)); c.fillStyle = o.top || g; c.fillRect(x, top, w, d); // 윗면
    c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.moveTo(x + .5, fy); c.lineTo(x + .5, top + .5); c.lineTo(x + w, top + .5); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.moveTo(x, fy + .5); c.lineTo(x + w, fy + .5); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeRect(x, top, w, d + h);
    return { x, top, fy, w, d, h, bot: fy + h }; }
  function cyl(c, x, y, r, z0, h, col) { shCirc(x, y, r, r * KY, z0 + h); const yb = y - z0, yt = yb - h;
    let g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, lit(col, .05)); g.addColorStop(.32, lit(col, .25)); g.addColorStop(1, lit(col, -.55)); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - r, yt); c.lineTo(x - r, yb); c.ellipse(x, yb, r, r * KY, 0, Math.PI, 0, true); c.lineTo(x + r, yt); c.closePath(); c.fill();
    g = c.createLinearGradient(x - r, yt - r * KY, x + r, yt + r * KY); g.addColorStop(0, lit(col, .3)); g.addColorStop(1, lit(col, -.1)); c.fillStyle = g; c.beginPath(); c.ellipse(x, yt, r, r * KY, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(x - r, yt); c.lineTo(x - r, yb); c.ellipse(x, yb, r, r * KY, 0, Math.PI, 0, true); c.lineTo(x + r, yt); c.stroke(); return yt; }
  // 움직이는 부품으로 그리는 돔(live)은 (반지름, 색, 유리)마다 한 번 그린 그림을 찍는다
  const DMC = {}; function dome(c, x, y, r, z0, col, glass) { if (LIVE) { const rq = Math.round(r * 2) / 2, key = rq + col + (glass ? 1 : 0); let cv = DMC[key];
      if (!cv) { const sc = 2, pw = Math.ceil(rq * 2 + 4) * sc, ph = Math.ceil(rq * 1.6 + 4) * sc; cv = DMC[key] = document.createElement('canvas'); cv.width = pw; cv.height = ph; const u = cv.getContext('2d'); u.setTransform(sc, 0, 0, sc, (rq + 2) * sc, (rq * .95 + 2) * sc); domeDraw(u, 0, 0, rq, col, glass); cv.ox = rq + 2; cv.oy = rq * .95 + 2; cv.sc = sc; }
      c.drawImage(cv, x - cv.ox, y - z0 - cv.oy, cv.width / cv.sc, cv.height / cv.sc); return; }
    shCirc(x, y, r, r * KY, z0 + r * .9); domeDraw(c, x, y - z0, r, col, glass); }
  function domeDraw(c, x, yb, r, col, glass) { const g = c.createRadialGradient(x - r * .35, yb - r * .55, r * .08, x, yb - r * .2, r * 1.15);
    g.addColorStop(0, glass ? '#ffffff' : lit(col, .45)); g.addColorStop(.38, col); g.addColorStop(1, lit(col, -.6)); c.fillStyle = g;
    c.beginPath(); c.ellipse(x, yb, r, r * KY, 0, 0, Math.PI); c.ellipse(x, yb, r, r * .92, 0, Math.PI, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.stroke(); }
  const hexPts = (x, y, r) => Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r * KY]);
  function hexPrism(c, x, y, r, z0, h, col) { shCirc(x, y, r, r * KY, z0 + h); const yb = y - z0, P = hexPts(x, yb, r), T = hexPts(x, yb - h, r);
    [[0, -.55], [1, -.3], [2, -.16]].forEach(([i, k]) => { const a = P[i], b = P[i + 1]; c.fillStyle = lit(col, k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] - h); c.lineTo(a[0], a[1] - h); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.stroke(); });
    const g = c.createLinearGradient(x - r, yb - h - r * KY, x + r, yb - h + r * KY); g.addColorStop(0, lit(col, .25)); g.addColorStop(1, lit(col, -.08)); c.fillStyle = g;
    c.beginPath(); T.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(T[3][0], T[3][1]); c.lineTo(T[4][0], T[4][1]); c.lineTo(T[5][0], T[5][1]); c.stroke(); return yb - h; }
  function blob(c, x, y, rx, ry, col, z = 0, sh = 0) { if (sh) shCirc(x, y + ry * .3, rx, ry * .8, sh); const yy = y - z, g = c.createRadialGradient(x - rx * .35, yy - ry * .5, rx * .08, x, yy, Math.max(rx, ry) * 1.1);
    g.addColorStop(0, lit(col, .42)); g.addColorStop(.5, col); g.addColorStop(1, lit(col, -.62)); c.fillStyle = g; c.beginPath(); c.ellipse(x, yy, rx, ry, 0, 0, TAU); c.fill(); }
  function cone(c, x, y, r, z0, h, col) { shPoly([[x - r, y], [x + r, y], [x + h * SX + 1, y + h * SY], [x + h * SX - 1, y + h * SY]]); const yb = y - z0, g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, lit(col, .25)); g.addColorStop(1, lit(col, -.5)); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - r, yb); c.quadraticCurveTo(x - r * .3, yb - h * .6, x, yb - h); c.quadraticCurveTo(x + r * .3, yb - h * .6, x + r, yb); c.ellipse(x, yb, r, r * KY, 0, 0, Math.PI); c.fill(); }
  // 빛 번짐: 색마다 한 번 만든 방사형 그림을 늘려 찍는다(매 프레임 그라데이션을 만들지 않게)
  const GLC = {}; function glowSprite(col) { if (GLC[col]) return GLC[col]; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (GLC[col] = cv); }
  function glow(c, x, y, r, col, a = .6) { const o = c.globalCompositeOperation, ga = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = ga * Math.max(0, Math.min(1, a)); c.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = o; c.globalAlpha = ga; }
  function lamp(c, s, x, y, col, period, phase = 0, r = 1.8) { const on = ((s.t + phase + (s.id || 0) * 7) % period) < period * .5; c.fillStyle = on ? col : '#2a2f3a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    if (on) { glow(c, x, y, r * 6, col, .7); GL(s)(x, y, 16, col, .5); } }
  function smokeAt(s, x, y, every) { if ((s.t + (s.id || 0) * 5) % every === 0) EM(s)('smoke', x, y); }

  const A = {};
  // ══ 입체 모형 건물(2027-01) ══ 유닛과 같은 시점·빛(model3d.js)으로 비스듬히 돌려 세운 건물. 앞벽·옆벽·지붕이 함께 보인다.
  // RTS.buildArt('그림 이름', { size: [칸 가로, 세로], plan: [모형 바닥 길이, 폭], ground: 바닥 무늬, draw(m, s, P), live(L, s, P), up: live가 위로 더 솟는 px, gun: 쏘는 높이 px })
  //   모형 좌표: x 오른쪽, y 앞(보는 쪽), z 위. 바닥 가운데가 원점. 그림은 바닥판 안에 들어가고 높은 부분만 위로 솟는다 → 막힌 칸과 보이는 모양이 맞는다
  //   L(움직이는 부품): at(x,y,z) 화면 자리, lamp, glow(빛 번짐 + 둘레 밝힘), smoke·steam·spark, head(모형 이름, x, y, z, 크기) 포탑 머리(s.facing을 따라 돈다)
  const YAW = .46, ZS = 1.2, heads = new Map();
  const GROUND = { pave: ['#3c4048', .42], iron: ['#2c2724', .46], flesh: ['#4a1f3c', .5], dirt: ['#4a3826', .42], stone: ['#4c4a50', .42] };
  function hull(pts) { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const H = []; for (const p of L) { while (H.length > 1 && X(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return half(pts).concat(half(pts.slice().reverse())); }
  function groundPad(c, w, d, kind) { const G = GROUND[kind]; if (!G) return; let q = (w * 31 + d * 17) | 0; const r = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647; c.fillStyle = G[0]; // 둘레가 고르지 않은 바닥: 막힌 칸이 어디까지인지 보여 준다
    for (const [k, a] of [[0, G[1] * .55], [3, G[1]]]) { c.globalAlpha = a; c.beginPath(); const n = 28, P8 = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, ct = Math.cos(t), st = Math.sin(t), e = 1 / Math.pow(Math.pow(Math.abs(ct), 5) + Math.pow(Math.abs(st), 5), .2), j = 1 - r() * (kind === 'flesh' ? .1 : .05); P8.push([w / 2 + ct * e * (w / 2 - k) * j, d / 2 + st * e * (d / 2 - k) * j]); } P8.forEach((p, i) => { const b = P8[(i + 1) % n], mx = (p[0] + b[0]) / 2, my = (p[1] + b[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }); c.closePath(); c.fill(); }
    c.globalAlpha = .3; for (let i = 0; i < w * d / 260; i++) { c.fillStyle = r() > .5 ? '#000' : '#fff'; c.globalAlpha = .05 + r() * .1; c.fillRect(6 + r() * (w - 14), 6 + r() * (d - 14), 1 + r() * 3, 1 + r() * 1.4); } c.globalAlpha = 1; }
  RTS.buildArt = function (name, o) { o.zs = o.zs || ZS; const w0 = o.size[0] * 32, d0 = o.size[1] * 32, yaw = o.yaw === undefined ? YAW : o.yaw, dh = (Math.abs(Math.sin(yaw)) * o.plan[0] + Math.cos(yaw) * o.plan[1]) * .56, oy = o.oy === undefined ? d0 - 3 - dh / 2 : o.oy;
    const top = RTS.modelScene(o, { t: 0, hp: 1 }, { main: '#808080', dark: '#404040', light: '#c0c0c0' }, yaw, 1).B, Art = { tex: false, model: true, H: Math.ceil(Math.max(4, -(oy + top[1]) + 3, (o.up || 0))), gun: o.gun, box: [w0 / 2 + top[0], oy + top[1], w0 / 2 + top[2], oy + top[3]] };
    Art.base = (c, w, d, P, s) => { groundPad(c, w, d, o.ground); const shp = [], R = RTS.modelScene(o, s, P, yaw, 1, shp); c.save(); c.translate(w / 2, oy); for (const it of R.out) it[1](c); c.restore(); for (const g of R.lights) GL(s)(w / 2 + g[0], oy + g[1], g[2], g[3], g[4]);
      if (SH) { SH.save(); SH.translate(w / 2, oy); for (const p of shp) shPoly(hull(p)); SH.restore(); } };
    Art.live = (c, w, d, P, s) => { if (!o.live) return; const at = (x, y, z) => { const q = RTS.modelPr(yaw, x, y, z * o.zs); return [w / 2 + q[0], oy + q[1]]; };
      const L = { c, t: s.t || 0, at, lamp(x, y, z, col, period, ph, r) { const q = at(x, y, z); lamp(c, s, q[0], q[1], col, period, ph || 0, r); }, glow(x, y, z, r, col, a) { const q = at(x, y, z); glow(c, q[0], q[1], r, col, a); GL(s)(q[0], q[1], r * 1.9, col, Math.min(.6, a)); },
        smoke(x, y, z, every) { const q = at(x, y, z); smokeAt(s, q[0], q[1], every); }, puff(kind, x, y, z, every) { if (L.t % every === 0) { const q = at(x, y, z); EM(s)(kind, q[0], q[1]); } },
        head(model, x, y, z, size) { const M = c.getTransform(), k = Math.min(2, Math.max(.5, Math.round(Math.hypot(M.a, M.b) * 2) / 2)), fb = ((Math.round((s.facing || 0) / TAU * 16) % 16) + 16) % 16, key = model + P.main + fb + '/' + k; let g = heads.get(key); if (!g) { if (heads.size > 160) heads.clear(); g = RTS.modelSprite(model, { t: 0, w: 0, faction: s.faction }, P, fb * TAU / 16, size, k); heads.set(key, g); } const q = at(x, y, z); c.drawImage(g.cv, q[0] + g.x, q[1] + g.y, g.w, g.h); } };
      o.live(L, s, P); };
    // 공사 중: 바닥 네 귀퉁이에 세운 비계가 지은 만큼 올라가고, 기중기가 돈다
    Art.scaffold = (c, prog, t) => { const X = o.plan[0] / 2 - 1, Y = o.plan[1] / 2 - 1, zt = Math.max(10, -(top[1]) / .83 * .8 * prog), pt = (x, y, z) => { const q = RTS.modelPr(yaw, x, y, z); return [w0 / 2 + q[0], oy + q[1]]; }, ln = (a, b, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }, V = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]];
      c.save(); c.lineCap = 'round'; for (const [col, lw] of [['#2c2414', 3], ['#e6bf62', 1.5]]) { for (const [x, y] of V.concat([[0, Y], [X, 0]])) ln(pt(x, y, 0), pt(x, y, zt + 4), col, lw); for (let z = 9; z <= zt + 1; z += 12) for (const i of [1, 2]) ln(pt(...V[i], z), pt(...V[(i + 1) % 4], z), col, lw * .8); }
      const b = pt(-X, -Y, zt + 16), a = Math.sin(t * .02) * .8 + .5, e = [b[0] + Math.cos(a) * w0 * .5, b[1] + Math.sin(a) * 12 - 4]; for (const [col, lw] of [['#2c2414', 4.4], ['#f0b43a', 2.6]]) { ln(pt(-X, -Y, 0), b, col, lw); ln([b[0] - 7, b[1] + 3], e, col, lw); } const dr = 12 + Math.sin(t * .05) * 4; ln(e, [e[0], e[1] + dr], '#1c1e22', .9); c.fillStyle = '#8b95a5'; c.fillRect(e[0] - 3.5, e[1] + dr, 7, 4.6); c.strokeStyle = '#1c1e22'; c.strokeRect(e[0] - 3.5, e[1] + dr, 7, 4.6); c.restore(); };
    A[name] = Art; };

  RTS.BUILD3D = A;
  RTS.B3H = { box, cyl, dome, hexPrism, blob, cone, glow, lamp, lit, mix }; // 다른 파일(s2art.js)이 새 건물 그림을 그릴 때 쓰는 도형
  // base를 그릴 때 그림자를 shCtx(검정)에 함께 그린다
  RTS.b3dBase = function (art, c, shCtx, w, d, P, s) { SH = shCtx; if (SH) SH.fillStyle = '#000'; try { art.base(c, w, d, P, s); } finally { SH = null; } };
  RTS.b3dLive = function (art, c, w, d, P, s) { SH = null; LIVE = true; try { art.live(c, w, d, P, s); } finally { LIVE = false; } };
  // (예전 buildart.js에서 옮김) 3/4 건물 저장 그림에 덧그리는 피해 표현과, 공사 중 비계
  // ── 피해 표현: 체력에 따라 균열·그을음, 많이 다치면 구멍과 불씨 ──
  RTS.artDamage = function (c, w, h, s) { const hp = s.hp ?? 1; if (hp >= .66) return; let q = ((s.id || 1) * 2654435761) >>> 0; const r = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
    const n = hp < .33 ? 7 : 3; for (let i = 0; i < n; i++) { const x0 = 10 + r() * (w - 20), y0 = 10 + r() * (h - 20); c.fillStyle = 'rgba(15,10,8,.4)'; c.beginPath(); c.ellipse(x0, y0, 5 + r() * 9, 4 + r() * 6, r() * 3, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1.2; let x = x0, y = y0; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - .5) * 16; y += (r() - .5) * 12; c.lineTo(x, y); } c.stroke(); }
    if (hp < .33) for (let i = 0; i < 2; i++) { const x = 14 + r() * (w - 28), y = 14 + r() * (h - 28), k = .6 + .4 * Math.sin(s.t * .3 + i * 2); c.fillStyle = '#0b0807'; c.beginPath(); c.moveTo(x - 6, y - 3); c.lineTo(x + 2, y - 6); c.lineTo(x + 7, y + 1); c.lineTo(x, y + 6); c.lineTo(x - 5, y + 4); c.closePath(); c.fill();
      c.fillStyle = `rgba(255,${110 + k * 60 | 0},30,${.55 + .4 * k})`; circ(c, x, y, 2.6, c.fillStyle); (s.glow || nop)(x, y, 20, '#ff7a2a', .22 * k); if (s.t % 24 === i * 12) (s.emit || nop)('spark', x, y); } };
  // ── 공사 중: 비계와 기중기 ──
  RTS.artScaffold = function (c, w, h, prog, t, top) { c.save(); c.strokeStyle = 'rgba(214,190,120,.85)'; c.lineWidth = 1.6; const y0 = top;
    for (let x = 3; x <= w - 3; x += 16) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, h - 3); c.stroke(); }
    for (let y = h - 3; y >= y0; y -= 12) { c.beginPath(); c.moveTo(3, y); c.lineTo(w - 3, y); c.stroke(); }
    c.strokeStyle = 'rgba(214,190,120,.45)'; c.lineWidth = 1; for (let x = 3; x < w - 16; x += 16) { c.beginPath(); c.moveTo(x, h - 3); c.lineTo(x + 16, Math.max(y0, h - 15)); c.stroke(); }
    const mx = w - 8, my = 8, a = -2.4 + Math.sin(t * .02) * .9, L = Math.min(w, h) * .8; // 기중기
    c.fillStyle = '#d9a23b'; c.fillRect(mx - 3, my - 3, 6, 6); c.strokeStyle = '#d9a23b'; c.lineWidth = 3; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a) * L, my + Math.sin(a) * L * .7 + L * .35); c.stroke();
    const hx = mx + Math.cos(a) * L * .85, hy = my + Math.sin(a) * L * .6 + L * .3; c.strokeStyle = '#222'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx, hy + 8 + Math.sin(t * .05) * 3); c.stroke(); c.fillStyle = '#59677b'; c.fillRect(hx - 3, hy + 8 + Math.sin(t * .05) * 3, 6, 4);
    c.restore(); };
})();
