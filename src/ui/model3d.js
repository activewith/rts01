// model3d.js — 유닛 입체 모형(2027-01). 유닛을 도형(공·막대·상자·판)으로 만든 모형으로 정의하고, 비스듬히 앞에서 내려다본 모습으로 그린다.
// 예전 유닛 그림은 바로 위에서 본 그림을 눌러 쌓은 것이라 머리·몸·다리가 겹쳐 무엇인지 알아보기 어려웠다. 모형은 어느 방향을 보아도 정면·옆·뒷모습이 저절로 나온다.
// 모형 등록: RTS.model('그림 이름', { r: 모형을 그릴 때 기준으로 삼은 유닛 반지름(px), anim: 서 있어도 움직이면 true, draw(m, s, P) })
//   좌표: x 앞, y 왼쪽(+)·오른쪽(-), z 위. 땅이 z = 0. 크기는 확대 1배의 px.
//   m.ball(x, y, z, r | [rx, ry, rz], 색)      공·달걀꼴        m.limb([x,y,z], [x,y,z], 굵기1, 굵기2, 색)  둥근 막대(팔·다리·포신)
//   m.box(x, y, z, 길이, 폭, 높이, 색, { t: [윗면 길이 비율, 윗면 폭 비율] })  상자(가운데가 x, y, z)     m.poly([[x,y,z]…], 색)  판(날개·칼날)
//   m.glow(x, y, z, r, 색)  빛나는 점        m.at([x, y, z], [좌우 돌림, 위아래 숙임, 기울임], () => …)  부분을 옮기고 돌려 그리기        m.both(k => …)  왼쪽(1)·오른쪽(-1)
//   s: { w 걸음 각도(0~2π, 서 있으면 0), mv 움직이는 중, fire 쏘는 중, tint 종류, faction, cargo, sieged, low }, P: 팀 색 { main, dark, light }
(function () {
  const TAU = Math.PI * 2, KY = .56, KZ = .83, LX = -.48, LY = .42, LZ = .77; // KY·KZ: 앞뒤·높이가 화면 세로로 보이는 비율. L: 빛(왼쪽 위 앞)
  const DEF = {}; RTS.model = (name, d) => { DEF[name] = d; }; RTS.hasModel = name => !!DEF[name];
  RTS.modelAlias = (name, from, o) => { const b = DEF[from]; DEF[name] = Object.assign({}, b, o); };
  const hx = {}; const rgb = c => hx[c] || (hx[c] = c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const shc = {}; // 색 × 밝기(-1 검정 ~ 1 하양). 40단계로 끊어 기억한다
  const sh = (c, k) => { const q = Math.round(Math.max(-1, Math.min(1, k)) * 40), id = c + q; return shc[id] || (shc[id] = 'rgb(' + rgb(c).map(v => Math.round(q > 0 ? v + (255 - v) * q / 40 : v * (1 + q / 40))).join(',') + ')'); };
  const mul = (A, B) => { const R = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return R; };
  const rot = (yaw, pitch, roll) => { const c = Math.cos, n = Math.sin; let R = [c(yaw), -n(yaw), 0, n(yaw), c(yaw), 0, 0, 0, 1]; if (pitch) R = mul(R, [c(pitch), 0, -n(pitch), 0, 1, 0, n(pitch), 0, c(pitch)]); if (roll) R = mul(R, [1, 0, 0, 0, c(roll), -n(roll), 0, n(roll), c(roll)]); return R; }; // pitch +면 앞이 들린다
  // 모형을 도형 목록으로 푼다. facing: 화면 각도(0 오른쪽, π/2 아래)
  function build(d, s, P, facing, sc) {
    const out = []; let M = rot(facing, 0, 0), T = [0, 0, 0]; M = M.map(v => v * sc); // y축은 화면 아래가 +라 왼쪽·오른쪽이 뒤집히지만 유닛은 좌우가 거의 같다
    const tf = p => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + T[0], M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + T[1], M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + T[2]];
    const pr = p => [p[0], p[1] * KY - p[2] * KZ], dep = p => p[1] * KZ + p[2] * KY, B = [1e9, 1e9, -1e9, -1e9];
    const grow = (x, y, r) => { if (x - r < B[0]) B[0] = x - r; if (y - r < B[1]) B[1] = y - r; if (x + r > B[2]) B[2] = x + r; if (y + r > B[3]) B[3] = y + r; };
    const scl = () => Math.hypot(M[0], M[3], M[6]);
    const m = { s, P, sh, t: s.t || 0,
      ball(x, y, z, r, col, o) { const c = tf([x, y, z]), R = Array.isArray(r) ? r : [r, r, r], ax = [0, 1, 2].map(i => [M[i] * R[i], M[3 + i] * R[i], M[6 + i] * R[i]]), q = pr(c);
        const rx = Math.hypot(ax[0][0], ax[1][0], ax[2][0]), ry = Math.hypot(...ax.map(a => a[1] * KY - a[2] * KZ)), sk = ax.reduce((n, a) => n + a[0] * (a[1] * KY - a[2] * KZ), 0) / (rx || 1); // 기운 달걀꼴: 가로 폭, 세로 폭, 비틀림
        grow(q[0], q[1], Math.max(rx, ry)); const h = Math.sqrt(Math.max(.01, ry * ry - sk * sk));
        out.push([dep(c) + (o && o.d || 0) * sc, u => { u.save(); u.transform(rx, sk, 0, h, q[0], q[1]); const g = u.createRadialGradient(-.38, -.46, .05, -.1, -.12, 1.12); g.addColorStop(0, sh(col, .55)); g.addColorStop(.35, sh(col, .12)); g.addColorStop(.75, sh(col, -.3)); g.addColorStop(1, sh(col, -.62)); u.fillStyle = g; u.beginPath(); u.arc(0, 0, 1, 0, TAU); u.fill(); u.restore(); }]); },
      limb(a, b, r1, r2, col, o) { const A = tf(a), E = tf(b), p = pr(A), q = pr(E), k = scl(); r1 *= k; r2 *= k; grow(p[0], p[1], r1); grow(q[0], q[1], r2); const an = Math.atan2(q[1] - p[1], q[0] - p[0]);
        out.push([Math.max(dep(A), dep(E)) * .5 + (dep(A) + dep(E)) * .25 + (o && o.d || 0) * sc, u => { const nx = -Math.sin(an), ny = Math.cos(an), w = Math.max(r1, r2), up = nx * -.5 + ny * -.86 > 0 ? 1 : -1, g = u.createLinearGradient(p[0] + nx * w * up, p[1] + ny * w * up, p[0] - nx * w * up, p[1] - ny * w * up);
          g.addColorStop(0, sh(col, .12)); g.addColorStop(.25, sh(col, .38)); g.addColorStop(.6, sh(col, -.16)); g.addColorStop(1, sh(col, -.6)); u.fillStyle = g; u.beginPath(); u.arc(p[0], p[1], r1, an + Math.PI / 2, an - Math.PI / 2); u.arc(q[0], q[1], r2, an - Math.PI / 2, an + Math.PI / 2); u.closePath(); u.fill(); }]); },
      box(x, y, z, l, w, h, col, o) { o = o || {}; const t = o.t || [1, 1], hl = l / 2, hw = w / 2, hh = h / 2, ox = o.sx || 0, V = [[-hl, -hw, -hh], [hl, -hw, -hh], [hl, hw, -hh], [-hl, hw, -hh], [-hl * t[0] + ox, -hw * t[1], hh], [hl * t[0] + ox, -hw * t[1], hh], [hl * t[0] + ox, hw * t[1], hh], [-hl * t[0] + ox, hw * t[1], hh]].map(v => tf([v[0] + x, v[1] + y, v[2] + z]));
        const Q = V.map(pr), F = [[4, 5, 6, 7], [3, 2, 1, 0], [1, 2, 6, 5], [3, 0, 4, 7], [2, 3, 7, 6], [0, 1, 5, 4]], L = []; for (const q of Q) grow(q[0], q[1], .5);
        F.forEach((f, i) => { const a = V[f[0]], b = V[f[1]], c = V[f[2]], e = V[f[3]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - b[0], e[1] - b[1], e[2] - b[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...n) || 1; n = n.map(k => k / ln);
          if (n[1] * KZ + n[2] * KY > .01) L.push([f, n[0] * LX + n[1] * LY + n[2] * LZ, i]); });
        const c = tf([x, y, z]); out.push([dep(c) + (o.d || 0) * sc, u => { u.lineJoin = 'round'; for (const [f, k, i] of L) { u.beginPath(); f.forEach((v, j) => (j ? u.lineTo(Q[v][0], Q[v][1]) : u.moveTo(Q[v][0], Q[v][1]))); u.closePath(); u.fillStyle = sh(i === 0 && o.top || i === 2 && o.front || col, k * .62 - .3); u.fill(); u.strokeStyle = 'rgba(0,0,0,.38)'; u.lineWidth = .7; u.stroke(); if (i === 0) { u.strokeStyle = 'rgba(255,255,255,.28)'; u.lineWidth = .6; u.stroke(); } } }]); },
      poly(pts, col, o) { o = o || {}; const V = pts.map(tf), Q = V.map(pr); let k = 0; for (const q of Q) grow(q[0], q[1], .5); { const a = V[0], b = V[1], c = V[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], ln = Math.hypot(...n) || 1; k = (n[0] * LX + n[1] * LY + n[2] * LZ) / ln; if (n[1] * KZ + n[2] * KY < 0) k = -k; }
        out.push([V.reduce((n, v) => n + dep(v), 0) / V.length + (o.d || 0) * sc, u => { u.globalAlpha = o.a || 1; u.beginPath(); Q.forEach((q, j) => (j ? u.lineTo(q[0], q[1]) : u.moveTo(q[0], q[1]))); u.closePath(); u.fillStyle = sh(col, k * .5 - .08); u.fill(); u.strokeStyle = o.line || 'rgba(0,0,0,.4)'; u.lineWidth = .7; u.stroke(); u.globalAlpha = 1; }]); },
      glow(x, y, z, r, col, o) { const c = tf([x, y, z]), q = pr(c), k = r * scl(); grow(q[0], q[1], k); out.push([dep(c) + (o && o.d || 2) * sc, u => { u.fillStyle = sh(col, .1); u.beginPath(); u.arc(q[0], q[1], k, 0, TAU); u.fill(); u.fillStyle = sh(col, .75); u.beginPath(); u.arc(q[0] - k * .15, q[1] - k * .15, k * .55, 0, TAU); u.fill(); }]); },
      at(p, a, fn) { const M0 = M, T0 = T; T = tf(p); M = mul(M, rot(a[0] || 0, a[1] || 0, a[2] || 0)); fn(m); M = M0; T = T0; },
      both(fn) { fn(1); fn(-1); } };
    d.draw(m, s, P); out.sort((a, b) => a[0] - b[0]); return { out, B }; }
  // 그림 한 장: { cv, x, y, w, h } — 유닛 발밑(0, 0)에서 (x, y)만큼 옮겨 w × h로 찍는다. k: 화면 배율, size: 유닛 반지름(px)
  RTS.modelAnim = name => !!(DEF[name] && DEF[name].anim);
  RTS.modelTop = name => { const d = DEF[name]; if (d.top === undefined) d.top = -build(d, { t: 0, w: 0, tint: 0 }, { main: '#808080', dark: '#404040', light: '#c0c0c0' }, 1, 1).B[1] / d.r; return d.top; }; // 화면에서 솟는 높이 ÷ 반지름
  RTS.modelR = name => DEF[name] && DEF[name].r;
  const work = { cv: null };
  RTS.modelSprite = function (name, s, P, facing, size, k) { const d = DEF[name], R = build(d, s, P, facing, size / d.r), pad = 2.2, x0 = Math.floor(R.B[0] - pad), y0 = Math.floor(R.B[1] - pad), w = Math.ceil(R.B[2] + pad) - x0, h = Math.ceil(R.B[3] + pad) - y0;
    const cv = document.createElement('canvas'), pw = cv.width = Math.max(1, Math.ceil(w * k)), ph = cv.height = Math.max(1, Math.ceil(h * k)), u = cv.getContext('2d'); u.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); for (const it of R.out) it[1](u);
    // 둘레 어두운 테두리: 어떤 바닥 위에서도 모양이 또렷하게
    const wk = work.cv || (work.cv = document.createElement('canvas')); if (wk.width < pw || wk.height < ph) { wk.width = Math.max(wk.width, pw); wk.height = Math.max(wk.height, ph); } const g = wk.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#080a10'; g.fillRect(0, 0, pw, ph); g.globalCompositeOperation = 'source-over';
    u.setTransform(1, 0, 0, 1, 0, 0); u.globalCompositeOperation = 'destination-over'; const e = Math.max(.8, k * .95); for (const [dx, dy] of [[1, .4], [-1, -.4], [-.4, 1], [.4, -1]]) u.drawImage(wk, 0, 0, pw, ph, dx * e, dy * e, pw, ph);
    return { cv, x: x0, y: y0, w: pw / k, h: ph / k }; };
  // 아이콘(칸 S×S): 앞을 비스듬히 본 모습을 칸에 맞춘다
  RTS.modelIcon = function (c, name, s, P, S) { const d = DEF[name], a = RTS.modelSprite(name, s, P, 1.05, d.r, 1), k = Math.min((S - 4) / a.w, (S - 4) / a.h), b = RTS.modelSprite(name, s, P, 1.05, d.r * k, 1); c.drawImage(b.cv, (S - b.w) / 2, (S - b.h) / 2); };
  // 옮기고 돌리고 뒤집어 둔 화면에 모형을 세워 그린다(특별 작전). 앞 방향과 크기만 읽고, 그림의 가운데가 원점에 온다
  const pics = new Map();
  RTS.drawModelAt = function (c, name, P, t, tint, moving, fac) { if (!RTS.hasModel(name)) return false; const M = c.getTransform(), k = Math.hypot(M.a, M.b) || 1, a = Math.atan2(M.b, M.a), fb = Math.round(a / Math.PI * 8), ph = moving ? Math.floor((t || 0) / 3) % 6 : 0;
    const r = RTS.modelR(name) * .8, q = Math.min(3, Math.max(1, Math.round(k * 2) / 2)), key = [name, P.main, tint || 0, fb, moving ? ph : -1, q].join('|'); let g = pics.get(key);
    if (!g) { if (pics.size > 260) pics.clear(); g = RTS.modelSprite(name, { t: ph * 3, w: moving ? ph / 6 * Math.PI * 2 : 0, mv: !!moving, tint: tint || 0, faction: fac || 'ironclad' }, P, fb * Math.PI / 8 + (fb % 8 === 0 ? (Math.cos(a) < 0 ? -.35 : .35) : 0), r, q); pics.set(key, g); }
    c.save(); c.setTransform(k, 0, 0, k, M.e, M.f); c.drawImage(g.cv, -g.w / 2, -g.h / 2, g.w, g.h); c.restore(); return true; };
})();
