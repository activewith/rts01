// 그림: 방 배경, 블록, 견습 지휘관, 도구. 견습 지휘관과 배경은 엑스커맨더(activewith/rts01) 그림이다.
(function (root) {
const U = 40, { W, H, at } = Sim, VW = W * U, VH = H * U;
const TEAM = [{ c: '#ff5544', d: '#8f1d12', l: '#ff9a82' }, { c: '#ffcf33', d: '#8a5c05', l: '#ffe89a' }];
const INK = '#2b1a12';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function fs(g, f, s, lw) { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = lw || 2; g.stroke(); } }
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');

const IMG = {}; let imgN = 0; // 엑스커맨더의 견습 지휘관·배경 그림
const src = n => (root.WALK_ART && root.WALK_ART[n]) || 'img/' + n + '.webp'; // 엑스 커맨더 안에서는 그쪽 그림(art/sp)을 함께 쓴다
const names = ['run0', 'run1', 'run2', 'mine', 'canyon', 'fortress', 'mir'];
const ready = Promise.all(names.map(n => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[n] = i; imgN++; ok(); }; i.onerror = () => ok(); i.src = src(n); })));
const TH = {
  mine: { r: ['#8a6238', '#7d5730', '#956b40'], e: '#3a2413', top: '#c99a5c', s: '#5d3f22', sky: '#2a1a10', veil: 'rgba(20,11,4,.42)', w: ['#2c8fa8', '#135066'] },
  canyon: { r: ['#b9603a', '#a95431', '#c66c43'], e: '#55230f', top: '#eaa169', s: '#7d3a1e', sky: '#8a4530', veil: 'rgba(54,18,14,.30)', w: ['#33b3ab', '#14706f'] },
  fortress: { r: ['#4f5068', '#46475e', '#595a74'], e: '#1b1a2a', top: '#9a8fd0', s: '#323248', sky: '#1d1c2b', veil: 'rgba(12,10,24,.40)', w: ['#4a78d8', '#24397c'] },
};
function room(g, bg) {
  const th = TH[bg], im = IMG[bg]; g.fillStyle = th.sky; g.fillRect(0, 0, VW, VH);
  if (im) { const k = Math.max(VW / im.width, (VH + 60) / im.height), w = im.width * k, h = im.height * k; g.drawImage(im, (VW - w) / 2, 0, w, h); }
  g.fillStyle = th.veil; g.fillRect(0, 0, VW, VH);
}
function rock(g, x, y, c, th, n, l, r) { // 깎인 바위 면: 왼쪽 위에서 빛이 든다
  const X = x * U, Y = y * U, k = (x * 7 + y * 13 + x * y) % 7, j = i => ((x * 31 + y * 17 + i * 23) % 11) - 5;
  g.fillStyle = c; g.fillRect(X, Y, U + .5, U + .5);
  g.fillStyle = 'rgba(255,240,214,.10)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 24 + j(1), Y); g.lineTo(X + 17 + j(2), Y + 18 + j(3)); g.lineTo(X, Y + 25 + j(4)); g.fill();
  g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(X + U, Y + U); g.lineTo(X + 12 + j(5), Y + U); g.lineTo(X + 21 + j(6), Y + 22 + j(7)); g.lineTo(X + U, Y + 15 + j(8)); g.fill();
  if (k < 3) { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X + 6, Y + 12 + j(1)); g.lineTo(X + 17 + j(2), Y + 20); g.lineTo(X + 31, Y + 17 + j(3)); g.stroke(); }
  g.fillStyle = th.e; if (l) g.fillRect(X, Y, 2.5, U); if (r) g.fillRect(X + U - 2.5, Y, 2.5, U);
  if (n) { g.fillStyle = th.e; g.fillRect(X, Y, U, 2); g.fillStyle = th.top; g.beginPath(); g.moveTo(X, Y + 2); g.lineTo(X + U, Y + 2); g.lineTo(X + U, Y + 7); for (let i = 4; i >= 0; i--) g.lineTo(X + i * 10, Y + 8 + ((x * 5 + i * 7) % 4)); g.fill(); }
}
function tile(g, x, y, v, n, th, l, r) {
  const X = x * U, Y = y * U; th = th || TH.mine;
  if (v === 1) rock(g, x, y, th.r[(x * 5 + y * 3) % 3], th, n, l, r);
  else if (v === 7) { rock(g, x, y, th.r[1], th, n, l, r); const gl = g.createRadialGradient(X + 20, Y + 22, 2, X + 20, Y + 22, 24); gl.addColorStop(0, 'rgba(255,190,70,.75)'); gl.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = gl; g.fillRect(X, Y, U, U);
    for (const [a, b, h, w] of [[20, 35, 27, 6], [10, 34, 15, 5], [30, 34, 18, 5]]) { g.beginPath(); g.moveTo(X + a - w, Y + b); g.lineTo(X + a - w, Y + b - h * .6); g.lineTo(X + a, Y + b - h); g.lineTo(X + a + w, Y + b - h * .6); g.lineTo(X + a + w, Y + b); g.closePath(); fs(g, '#f7a928', '#6e3d06', 1.8); g.fillStyle = '#ffe49a'; g.beginPath(); g.moveTo(X + a - w + 1.5, Y + b - 2); g.lineTo(X + a - w + 1.5, Y + b - h * .6); g.lineTo(X + a, Y + b - h + 3); g.lineTo(X + a, Y + b - 2); g.fill(); } }
  else if (v === 2) { // 암벽: 매끈하고 어두운 판 + 볼트
    g.fillStyle = '#39454f'; g.fillRect(X, Y, U + .5, U + .5); g.fillStyle = '#4b5965'; g.fillRect(X + 3, Y + (n ? 10 : 3), U - 6, U - (n ? 14 : 7)); g.strokeStyle = '#232c34'; g.lineWidth = 2; g.strokeRect(X + 3, Y + (n ? 10 : 3), U - 6, U - (n ? 14 : 7));
    g.fillStyle = '#2b353e'; for (const a of [9, 31]) for (const b of [n ? 17 : 10, 30]) { g.beginPath(); g.arc(X + a, Y + b, 2.4, 0, 7); g.fill(); } if (n) { g.fillStyle = '#11181d'; g.fillRect(X, Y, U, 2); g.fillStyle = '#9fb4c2'; g.fillRect(X, Y + 2, U, 5); g.fillStyle = '#6fe3f2'; g.fillRect(X + 15, Y + 3, 10, 3); }
  } else if (v === 3) { rr(g, X + 1, Y + 1, U - 2, U - 2, 4); fs(g, '#b8c6cf', '#26333c', 2.5); g.fillStyle = '#f5b13d'; g.fillRect(X + 3, Y + 3, U - 6, 7); g.fillStyle = '#26333c'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X + 6 + i * 11, Y + 10); g.lineTo(X + 11 + i * 11, Y + 3); g.lineTo(X + 16 + i * 11, Y + 3); g.lineTo(X + 11 + i * 11, Y + 10); g.fill(); } g.strokeStyle = '#7d919e'; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 7, Y + 15); g.lineTo(X + 33, Y + 34); g.moveTo(X + 33, Y + 15); g.lineTo(X + 7, Y + 34); g.stroke(); }
  else if (v === 4) { const q = g.createLinearGradient(0, Y, 0, Y + U); q.addColorStop(0, th.w[0]); q.addColorStop(1, th.w[1]); g.fillStyle = q; g.fillRect(X, Y + 11, U + .5, U - 11); }
}
function spot(g, x, y, c, kind) {
  const X = x * U + 20, Y = y * U + 40;
  if (kind === 'from') { // 출발: 착륙 포드
    g.fillStyle = '#1b2329'; g.fillRect(X - 24, Y - 5, 9, 5); g.fillRect(X + 15, Y - 5, 9, 5);
    g.beginPath(); g.moveTo(X - 26, Y - 6); g.lineTo(X - 23, Y - 40); g.quadraticCurveTo(X, Y - 74, X + 23, Y - 40); g.lineTo(X + 26, Y - 6); g.closePath(); fs(g, '#d5dfe4', '#26333c', 3);
    g.beginPath(); g.moveTo(X - 22, Y - 43); g.quadraticCurveTo(X, Y - 73, X + 22, Y - 43); g.closePath(); fs(g, c.c, c.d, 2); rr(g, X - 13, Y - 37, 26, 33, [13, 13, 2, 2]); fs(g, '#0d1418', '#6fe3f2', 2.5);
  } else { // 도착: 빛의 관문
    const q = g.createRadialGradient(X, Y - 24, 2, X, Y - 24, 40); q.addColorStop(0, 'rgba(150,245,255,.6)'); q.addColorStop(1, 'rgba(150,245,255,0)'); g.fillStyle = q; g.fillRect(X - 40, Y - 64, 80, 64);
    g.beginPath(); g.ellipse(X, Y - 25, 15, 24, 0, 0, 7); fs(g, '#c6fbff', null); g.beginPath(); g.ellipse(X, Y - 25, 9, 17, 0, 0, 7); fs(g, '#fff', null);
    g.lineWidth = 8; g.strokeStyle = '#26333c'; g.beginPath(); g.arc(X, Y - 28, 22, Math.PI, 0); g.moveTo(X - 22, Y - 28); g.lineTo(X - 22, Y); g.moveTo(X + 22, Y - 28); g.lineTo(X + 22, Y); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = c.c; g.stroke(); rr(g, X - 7, Y - 58, 14, 11, 3); fs(g, c.c, c.d, 2);
  }
}
function gadget(g, k, time) { // 40×40 칸 안에 그린다
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  if (k === 0) tile(g, 0, 0, 3);
  else if (k === 1) { rr(g, 4, 34, 32, 6, 2); fs(g, '#55646f', '#1b2329', 2); g.strokeStyle = '#1b2329'; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 34); g.lineTo(28, 23); g.moveTo(28, 34); g.lineTo(10, 23); g.stroke(); g.strokeStyle = '#b8c6cf'; g.lineWidth = 2; g.stroke(); rr(g, 3, 15, 34, 8, 3); fs(g, '#3fc06a', '#14532c', 2); g.strokeStyle = '#eafff0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14, 11); g.lineTo(20, 5); g.lineTo(26, 11); g.stroke(); }
  else if (k === 2) { rr(g, 1, 24, 38, 16, 8); fs(g, '#f08a35', '#6d3208', 2.5); g.strokeStyle = '#ffd3a6'; g.lineWidth = 2; g.beginPath(); for (const x of [13, 20, 27]) { g.moveTo(x, 27); g.lineTo(x, 37); } g.stroke(); }
  else if (k === 3) { rr(g, 12, 3, 16, 13, 3); fs(g, '#f5b13d', '#5f3d05', 2.5); g.strokeStyle = '#1b2329'; g.lineWidth = 4; g.beginPath(); g.moveTo(6, 8); g.lineTo(34, 8); g.stroke(); g.beginPath(); g.moveTo(11, 17); g.lineTo(29, 17); g.lineTo(20, 38); g.closePath(); fs(g, '#c8d5dc', '#26333c', 2.5); g.lineWidth = 2; g.strokeStyle = '#55646f'; g.beginPath(); g.moveTo(14, 23); g.lineTo(26, 20); g.moveTo(17, 30); g.lineTo(23, 27); g.stroke(); }
  else if (k === 4 || k === 5) { const s = k === 4 ? -1 : 1; g.fillStyle = '#26333c'; g.fillRect(17, 24, 6, 16); g.fillRect(12, 36, 16, 4); g.translate(20, 14); g.scale(s, 1); rr(g, -18, -12, 36, 24, 5); fs(g, '#0e2b33', '#6fe3f2', 2.5); g.beginPath(); g.moveTo(-10, 0); g.lineTo(9, 0); g.moveTo(3, -6); g.lineTo(9, 0); g.lineTo(3, 6); g.strokeStyle = '#a9f6ff'; g.lineWidth = 4; g.stroke(); }
  else if (k === 6) { g.beginPath(); g.moveTo(3, 40); g.lineTo(11, 27); g.lineTo(29, 27); g.lineTo(37, 40); g.closePath(); fs(g, '#55646f', '#1b2329', 2.5); g.beginPath(); g.ellipse(20, 27, 10, 3.5, 0, 0, 7); fs(g, '#ff8a3a', '#1b2329', 2); g.strokeStyle = '#f2fbff'; g.lineWidth = 3; g.beginPath(); for (const [x, p] of [[13, 0], [20, 2], [27, 4]]) { const o = Math.sin(time / 130 + p) * 2; g.moveTo(x, 21); g.quadraticCurveTo(x + 5 + o, 15, x, 10); g.quadraticCurveTo(x - 4 - o, 6, x + o, 2); } g.stroke(); }
  else if (k === 7) { const q = g.createRadialGradient(20, 9, 1, 20, 9, 18); q.addColorStop(0, 'rgba(255,246,190,.95)'); q.addColorStop(1, 'rgba(255,246,190,0)'); g.fillStyle = q; g.fillRect(0, -9, 40, 36); g.beginPath(); g.moveTo(9, 40); g.lineTo(16, 17); g.lineTo(24, 17); g.lineTo(31, 40); g.closePath(); fs(g, '#d5dfe4', '#26333c', 2.5); g.strokeStyle = '#3fc06a'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 29); g.lineTo(26, 29); g.stroke(); const r = 7 + Math.sin(time / 200) * .8; g.beginPath(); g.moveTo(20, 9 - r - 2); g.lineTo(20 + r, 9); g.lineTo(20, 9 + r + 2); g.lineTo(20 - r, 9); g.closePath(); fs(g, '#fff6c4', '#b98a1a', 2); }
  g.restore();
}
function icon(k, px) { const d = Math.min(3, window.devicePixelRatio || 1), c = mk(px * d, px * d), g = c.getContext('2d'); g.scale(px * d / 40, px * d / 40); gadget(g, k, 0); c.style.width = c.style.height = px + 'px'; c.setAttribute('aria-hidden', 'true'); return c; }

function View(canvas) {
  const g = canvas.getContext('2d'); let scale = 1, bg = null, bgKey = '', layer = null, sig = '', spr = null, parts = [], texts = [];
  // 진영·방향·칸마다 지금 화면 크기로 미리 줄여 둔다(저사양 기기에서 매번 큰 그림을 줄이지 않도록)
  const SZ = [[50, 1], [50, 1], [41, 2]]; // 그리는 키, 발밑 여백
  const spriteSheet = () => { spr = [0, 1, 2].map(f => { const im = IMG['run' + f]; if (!im) return null; const fw = im.width / 4, h = SZ[f][0], w = fw / im.height * h; return { w, h, fr: [0, 1, 2, 3].map(i => [1, -1].map(dir => { const c = mk(w * scale, h * scale), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; if (dir < 0) { q.translate(c.width, 0); q.scale(-1, 1); } q.drawImage(im, i * fw, 0, fw, im.height, 0, 0, c.width, c.height); return c; })) }; }); };
  ready.then(() => { if (spr) spriteSheet(); bg = layer = null; });
  this.resize = (w, h) => { const d = Math.min(root.WALK_LOW ? 1 : 2, window.devicePixelRatio || 1); w = Math.round(w); h = Math.round(h); const nw = Math.round(w * d), nh = Math.round(h * d); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; if (canvas.width === nw && canvas.height === nh && spr) return; canvas.width = nw; canvas.height = nh; scale = nw / VW; bg = layer = null; spriteSheet(); };
  this.cell = (cx, cy) => { const b = canvas.getBoundingClientRect(); return [Math.floor((cx - b.left) / b.width * W), Math.floor((cy - b.top) / b.height * H)]; };
  this.reset = () => { layer = null; parts = []; texts = []; };
  this.burst = (x, y, col, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3; parts.push({ x: x * U + 20, y: y * U + 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, l: 30, c: col, r: 2 + Math.random() * 3 }); } if (parts.length > 160) parts.splice(0, parts.length - 160); };
  this.text = (x, y, s, c) => texts.push({ x: x * U + 20, y: y * U, s, c, l: 50 });
  this.draw = (s, al, time, ghosts, ph = 'mine') => {
    const th = TH[ph];
    if (!bg || bgKey !== ph) { bg = bg || mk(canvas.width, canvas.height); const q = bg.getContext('2d'); q.setTransform(scale, 0, 0, scale, 0, 0); room(q, ph); bgKey = ph; layer = null; }
    const ns = s.t.join('');
    if (!layer || sig !== ns) {
      layer = layer || mk(canvas.width, canvas.height); const q = layer.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(bg, 0, 0); q.setTransform(scale, 0, 0, scale, 0, 0);
      q.fillStyle = 'rgba(3,20,24,.35)'; for (let i = 0; i < W * H; i++) if (Sim.solidT(s.t[i])) q.fillRect((i % W) * U + 5, (i / W | 0) * U + 7, U, U);
      for (let i = 0; i < W * H; i++) if (s.t[i] && s.t[i] !== 5 && s.t[i] !== 6) { const x = i % W, o = k => s.t[k] !== 1 && s.t[k] !== 7; tile(q, x, i / W | 0, s.t[i], i < W || !Sim.solidT(s.t[i - W]), th, x > 0 && o(i - 1), x < W - 1 && o(i + 1)); }
      s.teams.forEach((k, n) => { spot(q, ...k.from, TEAM[n], 'from'); spot(q, ...k.box, TEAM[n], 'box'); }); sig = ns;
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0); g.setTransform(scale, 0, 0, scale, 0, 0);
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = i / W | 0;
      const v = s.t[i], X = x * U, Y = y * U;
      if (v === 4 && s.t[i - W] !== 4) { g.fillStyle = 'rgba(225,252,255,.75)'; g.beginPath(); g.moveTo(X, Y + 15); for (let k = 0; k <= 4; k++) g.lineTo(X + k * 10, Y + 11 + Math.sin(time / 300 + x * 4 + k) * 2.5); g.lineTo(X + U, Y + 15); g.fill(); }
      else if (v === 5) { g.fillStyle = th.w[0]; g.globalAlpha = .62; g.beginPath(); g.moveTo(X, Y + U + 3); for (let k = 0; k <= 4; k++) g.lineTo(X + k * 10, Y + 25 + Math.sin(time / 350 + x * 4 + k) * 1.8); g.lineTo(X + U, Y + U + 3); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(235,255,255,.8)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 4; k++) g.lineTo(X + k * 10, Y + 25 + Math.sin(time / 350 + x * 4 + k) * 1.8); g.stroke(); }
      else if (v === 6) { const on = Sim.lit(s, x, y);
        if (on) { g.fillStyle = '#58c7b4'; g.fillRect(X, Y + 35, U, 9); g.strokeStyle = '#4fbf5b'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 5; k++) { g.moveTo(X + 4 + k * 8, Y + 38); g.lineTo(X + 3 + k * 8 + Math.sin(time / 500 + k) * 2, Y + 27 + k * 3 % 5); } g.stroke(); g.fillStyle = x % 2 ? '#fff6c4' : '#f0a8ff'; g.beginPath(); g.arc(X + 13 + x * 5 % 15, Y + 27, 3, 0, 7); g.fill(); }
        else { g.fillStyle = 'rgba(190,120,255,.20)'; g.fillRect(X, Y + 12, U, 28); g.fillStyle = '#120d1c'; g.strokeStyle = '#c79bff'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 4; k++) g.lineTo(X + k * 10, Y + 30 + Math.sin(time / 420 + x * 4 + k) * 2); g.stroke(); g.beginPath(); g.moveTo(X, Y + 44); for (let k = 0; k <= 4; k++) g.lineTo(X + k * 10, Y + 31 + Math.sin(time / 420 + x * 4 + k) * 2); g.lineTo(X + U, Y + 44); g.fill(); g.fillStyle = '#b3a6d6'; for (let k = 0; k < 3; k++) { const q = (time / 2600 + k / 3 + x * .37) % 1; g.globalAlpha = (1 - q) * .55; g.beginPath(); g.ellipse(X + 8 + k * 12 + Math.sin(q * 5 + k) * 4, Y + 32 - q * 34, 6 + q * 6, 4 + q * 5, 0, 0, 7); g.fill(); } g.globalAlpha = 1; } }
      const k = s.g[i], left = s.exp[i] ? s.exp[i] - s.tick : 999;
      if (s.t[i] === 3 && left < 90 && (time / 120 | 0) % 2) { g.fillStyle = 'rgba(242,81,62,.5)'; g.fillRect(x * U, y * U, U, U); }
      if (!k) continue;
      if (k === 7) { const q = g.createRadialGradient(X + 20, Y + 10, 8, X + 20, Y + 10, 180); q.addColorStop(0, 'rgba(255,244,190,.34)'); q.addColorStop(1, 'rgba(255,244,190,0)'); g.fillStyle = q; g.fillRect(X - 160, Y - 170, 360, 360); }
      if (k === 6) { let n = 0; while (n < Sim.FAN_UP && !Sim.solid(s, x, y - n - 1)) n++; g.fillStyle = 'rgba(190,245,238,.13)'; g.fillRect(x * U + 4, (y - n) * U, U - 8, n * U + 20); g.strokeStyle = 'rgba(220,255,250,.6)'; g.lineWidth = 2; g.beginPath(); for (let q = 0; q < 3; q++) { const Y = (y + .4) * U - ((time / 7 + q * (n * U / 3)) % (n * U + 1)); g.moveTo(x * U + 10 + q * 10, Y); g.lineTo(x * U + 10 + q * 10, Y - 14); } g.stroke(); }
      if (left < 90 && (time / 120 | 0) % 2) g.globalAlpha = .35; g.save(); g.translate(x * U, y * U); gadget(g, k, time); g.restore(); g.globalAlpha = 1;
    }
    for (const m of s.toys) {
      const q = 1 - Math.max(0, m.c - al) / m.d; let x = m.px + (m.x - m.px) * q, y = m.py + (m.y - m.py) * q;
      if (m.a === 'climb') { y = m.py + (m.y - m.py) * Math.min(1, q * 2); x = m.px + (m.x - m.px) * Math.max(0, q * 2 - 1); }
      const air = m.a === 'fall' || m.a === 'rise' || m.a === 'jump', f = air ? 2 : Math.floor((s.tick + al + m.id * 5) / 5) % 4, F = s.teams[m.team].f, S = spr[F], bx = x * U + 20, by = y * U + 40;
      g.fillStyle = TEAM[m.team].c; g.globalAlpha = air ? .35 : .85; g.beginPath(); g.ellipse(bx, by, 13, 3.6, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      if (S) g.drawImage(S.fr[f][m.dir < 0 ? 1 : 0], bx - S.w / 2, by - S.h + SZ[F][1], S.w, S.h); else { g.fillStyle = '#d5dfe4'; g.fillRect(bx - 8, by - 34, 16, 32); }
      g.beginPath(); g.moveTo(bx - 5, by - 58); g.lineTo(bx + 5, by - 58); g.lineTo(bx, by - 51); g.closePath(); fs(g, TEAM[m.team].c, TEAM[m.team].d, 1.5);
    }
    s.teams.forEach((k, n) => { const X = k.box[0] * U + 20, Y = k.box[1] * U - 26 + Math.sin(time / 260) * 4; g.beginPath(); g.moveTo(X - 9, Y - 11); g.lineTo(X + 9, Y - 11); g.lineTo(X, Y); g.closePath(); fs(g, '#fff3d6', TEAM[n].d, 2.5); });
    for (const h of ghosts || []) {
      g.save(); g.globalAlpha = h.wait ? .5 : .8; g.translate(h.x * U, h.y * U); gadget(g, h.tool, 0); g.globalAlpha = 1; rr(g, 0, 0, U, U, 6); g.setLineDash([7, 5]); g.strokeStyle = h.bad ? '#ff5a46' : '#eafff2'; g.lineWidth = 3.5; g.stroke(); if (h.bad) { g.beginPath(); g.moveTo(8, 8); g.lineTo(32, 32); g.moveTo(32, 8); g.lineTo(8, 32); g.setLineDash([]); g.stroke(); } g.restore();
      if (h.tool === 7 && !h.bad) { g.fillStyle = 'rgba(255,244,190,.16)'; g.strokeStyle = 'rgba(255,244,190,.8)'; g.lineWidth = 2; const x0 = Math.max(0, h.x - 4), y0 = Math.max(0, h.y - 4), x1 = Math.min(W, h.x + 5), y1 = Math.min(H, h.y + 5); g.fillRect(x0 * U, y0 * U, (x1 - x0) * U, (y1 - y0) * U); g.strokeRect(x0 * U, y0 * U, (x1 - x0) * U, (y1 - y0) * U); }
      if (h.tool === 6 && !h.bad) { g.fillStyle = 'rgba(190,245,238,.22)'; let n = 0; while (n < 7 && !Sim.solid(s, h.x, h.y - n - 1)) n++; g.fillRect(h.x * U + 4, (h.y - n) * U, U - 8, n * U); }
    }
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .22; p.l--; g.globalAlpha = Math.max(0, p.l / 30); g.fillStyle = p.c; g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); } parts = parts.filter(p => p.l > 0); g.globalAlpha = 1;
    g.textAlign = 'center'; g.font = '26px "Do Hyeon", sans-serif'; for (const t of texts) { t.y -= .8; t.l--; g.globalAlpha = Math.min(1, t.l / 20); g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(t.s, t.x, t.y); g.fillStyle = t.c; g.fillText(t.s, t.x, t.y); } texts = texts.filter(t => t.l > 0); g.globalAlpha = 1;
  };
}
root.Art = { View, icon, TEAM, IMG, ready, src };
})(window);
