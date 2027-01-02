// 화면·입력·소리·게임 진행. 온라인은 방장 기기가 명령 순서를 정하고, 상대 기기는 같은 명령을 같은 틱에 재생한다.
{
const $ = id => document.getElementById(id), S = Sim;
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const btn = (t, f, c = '') => el('button', { textContent: t, className: c, onclick: f });
const view = new Art.View($('cv')), ov = $('ov');
// 엑스 커맨더 안의 번외 미니게임으로 열렸으면 기록·놀이 횟수·놀이 시간을 본 게임에 맡긴다(rts01의 src/ui/app/walk.js). 따로 열면 null
const Host = (() => { try { return parent !== window && parent.WalkHost || null; } catch (e) { return null; } })();
const store = { get() { try { return JSON.parse((Host ? Host.get('walk') : localStorage.getItem('walkcmd')) || '{}') || {}; } catch (e) { return {}; } }, set(p) { try { const v = JSON.stringify({ ...this.get(), ...p }); if (Host) Host.set('walk', v); else localStorage.setItem('walkcmd', v); } catch (e) {} } };
const gate = go => Host ? Host.start(go) : go(); // 판을 시작하기 전: 놀이 횟수·시간 확인
if (Host) { window.WALK_LOW = Host.low; Host.live = () => !!(G && G.kind !== 'demo' && !G.s.over); let at = 0; for (const k of ['pointerdown', 'pointermove', 'keydown']) addEventListener(k, () => { const n = Date.now(); if (n - at > 1000) { at = n; Host.input(); } }, { capture: true, passive: true }); }
let G = null; // 진행 중인 판 { kind, mode, map, s, me:[조작하는 선수], ... }
let link = null, sel = [0, 0], lastP = 0, mute = !!(Host && Host.muted || store.get().mute), toastT = 0;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ── 소리 ──
let ac = null;
addEventListener('pointerdown', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }, true);
function beep(f, d = .1, type = 'triangle', to = f, v = .12, at = 0) { if (!ac || mute || G && G.kind === 'demo') return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); }
const snd = { use: k => k === 3 ? (beep(160, .12, 'square', 60), beep(90, .14, 'sawtooth', 40, .08, .03)) : beep(330, .08, 'square', 440, .06), boing: () => beep(200, .22, 'sine', 620, .1), home: n => beep([660, 740, 830, 880, 990][n % 5], .16, 'triangle', [660, 740, 830, 880, 990][n % 5] * 1.5), lost: () => beep(220, .25, 'sawtooth', 70, .06), puff: () => beep(140, .1, 'sine', 90, .1), no: () => beep(150, .12, 'square', 120, .05), win: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, .2, 'triangle', f, .13, i * .13)), lose: () => [392, 330, 262].forEach((f, i) => beep(f, .25, 'triangle', f, .1, i * .18)) };
// 행군 반주(직접 만든 짧은 가락)
const tune = [0, -1, 0, 7, 5, 3, 5, -1, 3, -1, 3, 10, 8, 7, 5, -1, 0, -1, 0, 7, 8, 10, 12, -1, 10, 8, 7, 5, 3, 2, 0, -1]; let ti = 0;
setInterval(() => { if (!ac || mute || !G || G.kind === 'demo' || G.hold || G.s.over || document.hidden) return; const n = tune[ti++ % tune.length]; if (n >= 0) beep(330 * 2 ** (n / 12), .24, 'triangle', 330 * 2 ** (n / 12), .03); if (ti % 2 === 1) beep(ti % 4 === 1 ? 82 : 110, .09, 'square', 60, .03); }, 270);

// ── 판 시작 ──
const levelOf = (mode, map) => (mode === 'versus' ? ARENAS : STAGES)[map];
let facs = store.get().facs || [0, 1]; // 대결에서 고른 진영(빨강, 노랑)
const okFac = f => Array.isArray(f) && f.length === 2 && f.every(v => isInt(v, 0, 2));
function start(kind, mode, map, extra = {}) {
  const L = levelOf(mode, map), lv = mode === 'versus' ? { ...L, first: 90 } : { ...L, first: kind === 'solo' ? 30 : 360 };
  G = { kind, mode, map, L, s: S.create(lv, mode, mode === 'versus' ? extra.facs || facs : null), me: kind === 'local' ? [0, 1] : kind === 'guest' ? [1] : kind === 'demo' ? [] : [0], hold: kind === 'solo' ? 'ready' : '', acc: 0, fast: 1, pend: [], streak: 0, ...extra };
  sel = [mode === 'coop' ? 0 : 0, mode === 'coop' ? 3 : 0]; lastP = G.me[0] || 0;
  view.reset(); palettes(); bar(); layout();
  if (kind !== 'demo') { ov.hidden = true; brief(L); }
}
function demo() { let n = Math.floor(Math.random() * 3); start('demo', 'versus', n, { facs: [[0, 2], [1, 0], [2, 1]][n], ai: [AI.create('normal', 0), AI.create('normal', 1)] }); for (let i = 0; i < 500; i++) tick(); G.s.ev = []; }
function brief(L) { toast(L.tip + (innerHeight > innerWidth && innerWidth < 600 ? ' (가로로 돌리면 더 크게 보입니다)' : ''), 6000, true); }
const soloGame = i => gate(() => start('solo', 'solo', i));
function aiGame(map, lv) { gate(() => start('ai', 'versus', map, { lv, ai: [null, AI.create(lv, 1)] })); }
const localGame = (mode, i) => gate(() => start('local', mode, i));

function tick() {
  const s = G.s;
  if (G.ai) G.ai.forEach((a, p) => { const c = a && a.think(s); if (c) S.apply(s, p, ...c); });
  if (G.kind === 'guest') { for (const c of G.log) if (c[0] === s.tick) S.apply(s, c[1], c[2], c[3], c[4]); }
  S.step(s);
  if (link && link.hs && s.tick % 60 === 0) link.hs.set(s.tick, S.hash(s));
}
function issue(p, tool, x, y) {
  const s = G.s, why = S.check(s, p, tool, x, y);
  if (why || s.over) { toast(why || '끝난 판입니다'); snd.no(); return; }
  if (G.kind === 'guest') { const q = [++G.seq, tool, x, y]; G.pend.push({ q, x, y, tool, wait: true }); push(); return; }
  if (S.apply(s, p, tool, x, y) && G.log) { G.log.push([s.tick, p, tool, x, y]); push(); }
}
function fx() {
  const s = G.s, ev = s.ev; if (!ev.length) return; s.ev = [];
  if (ev.length > 60) return;
  for (const e of ev) {
    if (e.k === 'use') { snd.use(e.tool); if (!calm) view.burst(e.x, e.y, e.tool === 3 ? '#b98a52' : '#a9f6ff', e.tool === 3 ? 14 : 6); }
    else if (e.k === 'home') { snd.home(G.streak++); view.burst(e.x, e.y, Art.TEAM[e.box].c, 10); if (s.mode === 'versus') view.text(e.x, e.y - 1, '+' + e.pt, e.pt > 1 ? '#7fe9dc' : '#fff3d6'); }
    else if (e.k === 'ore') { beep(880, .15, 'triangle', 1320); view.burst(e.x, e.y, '#ffb52e', 14); view.text(e.x, e.y, '광석 +4', '#ffe49a'); }
    else if (e.k === 'lost') { snd.lost(); view.burst(e.x, Math.min(e.y, 13), e.why === 'deep' ? '#8fe4ee' : e.why === 'ash' ? '#6d6285' : Art.TEAM[e.team].c, 12); }
    else if (snd[e.k]) snd[e.k]();
  }
}

// ── 온라인 ──
// 방장 → {r:'h', p:손님 번호, g:[판 번호, 방식, 지도, 진영 둘], t:확정 틱, n:첫 명령 순번, c:[명령...], k:처리한 요청 순번, h:[틱, 검산값]}
// 손님 → {r:'g', m:내 번호, i:판 번호, a:받은 명령 수, q:[요청...]}
let beat = 0, lastPush = 0;
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
function push() {
  if (!link || !link.L) return; lastPush = performance.now(); beat++;
  if (link.host) {
    const o = { r: 'h', b: beat, p: link.guest || '', g: link.g };
    if (G && G.kind === 'host') {
      const a = Math.min(link.ack, G.log.length), c = G.log.slice(a, a + 70); let t = G.s.tick;
      if (a + 70 < G.log.length) t = G.log[a + 70][0]; // 덜 보낸 명령이 있으면 그 앞까지만 확정
      const ht = Math.floor(G.s.tick / 60) * 60;
      Object.assign(o, { t, n: a, c, k: G.req, h: [ht, link.hs.get(ht) || 0] });
    }
    link.L.send(o);
  } else link.L.send({ r: 'g', b: beat, m: link.id, i: G && G.kind === 'guest' ? G.gid : 0, a: G && G.kind === 'guest' ? G.log.length : 0, q: G && G.kind === 'guest' ? G.pend.slice(0, 20).map(x => x.q) : [] });
}
function hostHear(from, d) {
  if (d.r === 'h') { link.clash = true; return; }
  if (d.r !== 'g' || typeof d.m !== 'string' || d.m.length > 20) return;
  const now = performance.now();
  if (link.guest !== d.m) { if (link.guest && !link.gone && now - link.heard < 4000) return; link.guest = d.m; link.ack = 0; link.fresh = true; if (G && G.kind === 'host') G.req = 0; if (link.onGuest) link.onGuest(true); }
  link.peer = from; link.gone = false; link.heard = now;
  if (G && G.kind === 'host' && d.i === link.g[0]) {
    link.ready = true; if (isInt(d.a, 0, G.log.length)) link.ack = d.a;
    if (Array.isArray(d.q)) for (const q of d.q.slice(0, 20)) if (Array.isArray(q) && isInt(q[0], G.req + 1, 1e6)) { G.req = q[0]; if (S.apply(G.s, 1, q[1], q[2], q[3])) G.log.push([G.s.tick, 1, q[1], q[2], q[3]]); }
  } else link.ack = 0;
}
function guestHear(from, d) {
  if (d.r !== 'h') return;
  if (link.peer && link.peer !== from && performance.now() - link.heard < 4000) return;
  link.peer = from; link.heard = performance.now(); link.gone = false;
  if (d.p && d.p !== link.id) { if (!link.g) link.full = true; return; } if (!d.p) return; link.full = false;
  const g = d.g;
  if (!Array.isArray(g) || !isInt(g[0], 1, 2e9) || !okFac(g[3]) || !['coop', 'versus'].includes(g[1]) || !levelOf(g[1], g[2])) return;
  if (!link.g || link.g[0] !== g[0]) { link.g = g.slice(0, 4); link.hs = new Map(); const k = link, id = g[0]; gate(() => { if (link === k && k.g[0] === id) { start('guest', g[1], g[2], { gid: id, log: [], seq: 0, conf: 0, facs: g[3] }); push(); } }); }
  if (!G || G.kind !== 'guest' || G.gid !== g[0] || !isInt(d.n, 0, 1e5) || !Array.isArray(d.c)) return;
  if (d.n <= G.log.length) { for (let i = G.log.length - d.n; i < d.c.length; i++) { const c = d.c[i]; if (!Array.isArray(c) || c.length !== 5) return; G.log.push(c); } if (isInt(d.t, 0, 1e6)) G.conf = Math.max(G.conf, d.t); }
  if (isInt(d.k, 0, 1e6)) G.pend = G.pend.filter(x => x.q[0] > d.k || (x.done = x.done || performance.now() + 250) > performance.now());
  if (Array.isArray(d.h) && link.hs.has(d.h[0]) && d.h[1] && link.hs.get(d.h[0]) !== d.h[1] && !link.bad) { link.bad = true; toast('두 기기의 화면이 어긋났습니다. 양쪽 모두 새로고침해 주세요.', 9000); }
}
async function openRoom(host, code) {
  closeRoom(); const k = link = { host, code, g: null, id: Math.random().toString(36).slice(2, 12), ack: 0, hs: new Map(), heard: performance.now() };
  const L = await Net.open(code, host, { state: (p, d) => { if (link === k) (host ? hostHear : guestHear)(p, d); }, left: p => { if (link === k && p === k.peer) { k.gone = true; if (k.onGuest) k.onGuest(false); } }, down: m => { if (link === k) { k.gone = true; toast(m, 5000); } } });
  if (link !== k) { L.close(); return false; }
  if (host && Net.inClaude()) { await new Promise(r => setTimeout(r, 1200)); if (link !== k) { L.close(); return false; } if (k.clash) { L.close(); throw new Error('taken'); } }
  k.L = L; push(); return true;
}
function closeRoom() { if (link && link.L) link.L.close(); link = null; }
setInterval(() => { if (link && link.L && performance.now() - lastPush > 400) push(); }, 200);
function hostStart(mode, map) { const k = link; gate(() => { if (link && link === k) hostGo(mode, map); }); }
function hostGo(mode, map) { link.g = [1 + Math.floor(Math.random() * 1e9), mode, map, facs]; link.ack = 0; link.ready = false; link.hs = new Map(); start('host', mode, map, { log: [], req: 0 }); push(); }

// ── 반복 ──
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(200, now - last); last = now; if (!G) return;
  const s = G.s, t0 = s.tick; let al = 0, note = '';
  if (G.kind === 'guest') {
    const behind = G.conf - s.tick;
    if (!s.over) { if (link && (link.gone || now - link.heard > 3000)) note = '방장과 연결이 끊겼습니다. 기다리는 중…'; G.acc += dt * .03 * (behind > 12 ? 2 : behind < 3 ? .8 : 1); let n = behind > 90 ? 80 : 0; while ((G.acc >= 1 || n-- > 0) && s.tick < G.conf && !s.over) { if (G.acc >= 1) G.acc--; tick(); } if (G.acc > 1) G.acc = 1; al = Math.min(1, G.acc); }
  } else if (!G.hold) {
    if (G.kind === 'host' && !s.over) { if (!link.ready) note = '짝꿍의 화면을 준비하는 중…'; else if (link.gone || now - link.heard > 3000) note = '짝꿍과 연결이 끊겼습니다. 기다리는 중…'; }
    if (!note) { G.acc += dt * .03 * G.fast; let n = 0; while (G.acc >= 1 && !s.over) { G.acc--; tick(); if (++n > 12) { G.acc = 0; break; } } al = s.over ? 0 : Math.min(1, G.acc); }
    if (G.kind === 'host' && now - lastPush > 60) push();
  }
  if (link && G.kind === 'guest' && now - lastPush > 120) push();
  if (Host && s.tick > t0 && G.kind !== 'demo') Host.played(dt / 1000); // 실제로 진행한 시간만 놀이 시간으로
  if (note !== G.note) { G.note = note; if (note) toast(note, 1e9); else if (toastT) toast(''); }
  fx(); view.draw(s, al, now, [...G.pend, ...Object.values(ghosts)], G.L.bg); hud(s);
  if (s.over && !G.done) { G.done = true; if (G.kind === 'demo') setTimeout(() => { if (G && G.kind === 'demo') demo(); }, 1500); else { const g = G; setTimeout(() => { if (G === g) result(); }, 900); } }
}

// ── 위 표시줄과 도구함 ──
let hudSig = '';
function bar() { hudSig = ''; $('bPause').hidden = !['solo', 'ai', 'local'].includes(G.kind); $('bFast').hidden = G.kind !== 'solo'; $('bPause').textContent = G.hold === 'ready' ? '출발' : G.hold ? '계속' : '멈춤'; $('bPause').className = G.hold ? 'go' : ''; $('bFast').className = G.fast > 1 ? 'yel' : ''; $('bSnd').textContent = mute ? '소리 끔' : '소리'; $('app').style.visibility = ''; }
function hud(s) {
  const t = Math.max(0, Math.ceil((s.limit - s.tick) / 30)), soon = s.tick < s.first && !G.hold ? Math.ceil((s.first - s.tick) / 30) : 0;
  const k = [t, soon, s.score, s.saved, s.energy, s.toys.length, sel, G.kind].join(); if (k === hudSig) return; hudSig = k;
  const time = el('span', { className: 'num', textContent: soon && G.mode !== 'versus' ? '출발까지 ' + soon : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }), m = $('mid');
  const sc = n => el('span', { className: 's num' }, el('span', { className: 'dot' + (n ? ' y' : '') }), String(s.score[n]));
  if (G.mode === 'versus') m.replaceChildren(sc(0), time, sc(1)); else m.replaceChildren(el('span', { className: 'num', textContent: `도착 ${s.saved}/${s.need}` }), time);
  for (const p of G.me) { const P = $('p' + side(p)); const e = s.energy[p], mx = s.mode === 'versus' ? S.MAXE : s.mode === 'solo' ? G.L.energy[0] + G.L.energy[1] : G.L.energy[p]; P.querySelector('.en b').style.width = Math.min(100, e / mx * 100) + '%'; P.querySelector('.en .num').textContent = e; P.querySelectorAll('.tools button').forEach(b => { b.setAttribute('aria-pressed', String(+b.dataset.t === sel[p])); b.classList.toggle('poor', S.TOOLS[b.dataset.t].cost > e); }); }
}
const side = p => G.kind === 'local' ? p : 1;
function palettes() {
  $('p0').replaceChildren(); $('p1').replaceChildren(); $('p0').hidden = G.kind !== 'local'; $('p1').hidden = G.kind === 'demo';
  for (const p of G.me) {
    const P = $('p' + side(p)), box = el('div', { className: 'tools' }), en = el('div', { className: 'en' }, el('span', { textContent: '광석' }), el('i', {}, el('b')), el('span', { className: 'num' }));
    en.querySelector('b').style.background = G.mode === 'solo' ? 'var(--yel)' : p ? 'var(--yel)' : 'var(--red)';
    for (const t of S.TOOLS) if (S.canUse(G.s, p, t.id)) { const b = el('button', { title: t.name, ariaLabel: `${t.name}, 광석 ${t.cost}` }, Art.icon(t.id, 32), el('span', { className: 'nm', textContent: t.name }), el('span', { className: 'num', textContent: t.cost })); b.dataset.t = t.id; grab(b, p, t.id); box.append(b); }
    P.append(en, box);
  }
}

// ── 입력: 도구를 고르고 화면을 누르거나, 도구를 끌어다 놓는다 ──
const ghosts = {};
function snap(tool, x, y) { // 바닥이 필요한 도구는 가까운 바닥 위로 맞춘다
  if (tool === 0 || tool === 3) return [x, y];
  if (S.solid(G.s, x, y) && y > 0 && !S.solid(G.s, x, y - 1)) return [x, y - 1];
  for (let d = 0; d < 3; d++) if (!S.solid(G.s, x, y + d) && S.solid(G.s, x, y + d + 1)) return [x, y + d];
  return [x, y];
}
function aim(e, p, tool) {
  const up = e.pointerType === 'mouse' ? 0 : 34, r = $('cv').getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY - up < r.top - 10 || e.clientY - up > r.bottom) { delete ghosts[e.pointerId]; return; }
  let [x, y] = view.cell(e.clientX, e.clientY - up); [x, y] = snap(tool, Math.max(0, Math.min(25, x)), Math.max(0, Math.min(13, y)));
  ghosts[e.pointerId] = { x, y, tool, p, bad: !!S.check(G.s, p, tool, x, y) };
}
const can = () => G && !G.s.over && (!G.hold || G.kind === 'solo') && ov.hidden;
function track(node, e, p, tool, tap) {
  const game = G, sx = e.clientX, sy = e.clientY; let moved = tap;
  const mv = q => { if (q.pointerId !== e.pointerId) return; if (!moved && Math.hypot(q.clientX - sx, q.clientY - sy) > 12) moved = true; if (moved && G === game && can()) aim(q, p, tool); };
  const end = q => { if (q.pointerId !== e.pointerId) return; for (const [n, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) removeEventListener(n, f); const h = ghosts[e.pointerId]; delete ghosts[e.pointerId]; if (h && q.type === 'pointerup' && G === game && can()) issue(p, h.tool, h.x, h.y); };
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); if (tap) mv(e);
}
function grab(b, p, tool) { const pick = () => { sel[p] = tool; lastP = p; hudSig = ''; }; b.onclick = pick; b.addEventListener('pointerdown', e => { pick(); if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); if (can()) track(b, e, p, tool, false); }); }
$('cv').addEventListener('pointerdown', e => { if (!can() || e.button) return; e.preventDefault(); if ($('cv').hasPointerCapture(e.pointerId)) $('cv').releasePointerCapture(e.pointerId); track($('cv'), e, lastP, sel[lastP], true); });
$('cv').addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons && can() && G.me.length) { aim(e, lastP, sel[lastP]); } });
$('cv').addEventListener('pointerleave', e => { if (!e.buttons) delete ghosts[e.pointerId]; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!G || !ov.hidden || e.target.tagName === 'INPUT') return; if (/^[1-8]$/.test(e.key) && S.canUse(G.s, lastP, +e.key - 1)) { sel[lastP] = +e.key - 1; hudSig = ''; for (const k in ghosts) delete ghosts[k]; } else if (e.key === 'p' || e.key === 'P') $('bPause').click(); else if (e.key === 'f' || e.key === 'F') $('bFast').click(); });
$('bPause').onclick = () => { if (!G || $('bPause').hidden || G.s.over) return; G.hold = G.hold ? '' : 'pause'; bar(); };
$('bFast').onclick = () => { if (!G || $('bFast').hidden) return; G.fast = G.fast > 1 ? 1 : 2; bar(); };
$('bSnd').onclick = () => { mute = !mute; store.set({ mute }); bar(); };
$('bMenu').onclick = () => { if (G && link) return show('방에서 나갈까요?', [el('p', { textContent: '나가면 짝꿍의 판도 멈춥니다.' })], [btn('계속하기', () => { ov.hidden = true; }, 'yel'), btn('나가기', home)]); home(); };
function toast(t, ms = 1700, mir) { const o = $('toast'); clearTimeout(toastT); toastT = 0; if (t) { o.replaceChildren(...(mir ? [el('img', { src: Art.src('mir'), alt: '기술병 미르' })] : []), el('span', { textContent: t })); o.classList.toggle('mir', !!mir); } o.classList.toggle('on', !!t); if (t) toastT = setTimeout(() => { o.classList.remove('on'); toastT = 0; }, Math.min(ms, 2e9)); }
function layout() { const b = $('stage').getBoundingClientRect(), w = Math.min(b.width - 4, (b.height - 4) * S.W / S.H); if (w > 20) view.resize(w, w * S.H / S.W); }
new ResizeObserver(layout).observe($('stage'));
document.addEventListener('visibilitychange', () => { if (document.hidden && G && ['solo', 'ai', 'local'].includes(G.kind) && !G.hold && !G.s.over) { G.hold = 'pause'; bar(); } });

// ── 창 ──
function show(title, body, buttons, cls = '') { ov.className = cls; ov.hidden = false; for (const k in ghosts) delete ghosts[k]; ov.replaceChildren(el('div', { className: 'card' }, el('h2', { textContent: title }), ...body, el('div', { className: 'row' }, ...buttons))); }
const back = f => btn('뒤로', f);
function home() {
  closeRoom(); if (!G || G.kind !== 'demo') demo(); toast(''); ov.hidden = false; ov.className = 'title'; $('app').style.visibility = '';
  ov.replaceChildren(el('div', { className: 'home' }, ...(Host ? [el('small', { className: 'extra', textContent: '엑스 커맨더 번외 미니게임' })] : []), el('h1', { textContent: '워크 커맨더' }), el('p', { textContent: '스스로 걷는 견습 지휘관들을 빛의 관문까지 이끄세요.' }),
    el('div', { className: 'heroes', ariaHidden: 'true' }, ...[1, 0, 2].map(i => el('img', { src: Art.src('hero' + i), alt: '' }))),
    el('div', { className: 'list' }, btn('혼자 하기', soloMenu, 'go'), btn('온라인 2인', onlineMenu, 'yel'), btn('한 기기에서 둘이', () => pickMenu('local')), btn('AI와 대결', aiMenu), btn('놀이 방법', help), ...(Host ? [btn('엑스 커맨더로 돌아가기', () => { closeRoom(); Host.close(); })] : [])), document.createElement('claude-share')));
}
const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z" fill="${on ? '#ffc933' : '#0005'}" stroke="${on ? '#b97c0c' : '#fff6'}" stroke-width="1.4"/></svg>`;
function mapList(list, f, sub) { return el('div', { className: 'maps' }, ...list.map(([i, L]) => { const b = btn('', () => f(i)); b.append(L.name, el('small', { textContent: sub(i, L) })); return b; })); }
const all = a => a.map((L, i) => [i, L]), coops = () => all(STAGES).filter(x => x[1].coop);
function soloMenu() { const st = store.get().stars || {}; show('혼자 하기', [mapList(all(STAGES), soloGame, (i, L) => [...new Set(L.teams.map(k => S.FAC[k.f].name))].join('·') + (st[i] ? ', 별 ' + st[i] + '개' : ''))], [back(home)]); }
function aiMenu() { let lv = store.get().ai || 'easy'; const seg = el('div', { className: 'seg' }); const dr = () => seg.replaceChildren(...[['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움']].map(([k, t]) => { const b = btn(t, () => { lv = k; store.set({ ai: k }); dr(); }); b.setAttribute('aria-pressed', String(k === lv)); return b; })); dr(); show('AI와 대결', [seg, facPick('내 진영', 'AI 진영'), mapList(all(ARENAS), i => aiGame(i, lv), (i, L) => L.tip)], [back(home)]); }
function facPick(a, b) { // 진영 고르기(대결)
  const box = el('div', { className: 'facs' }), why = el('p'); const dr = () => { box.replaceChildren(...[a, b].map((t, n) => el('div', {}, el('span', { className: 'dot' + (n ? ' y' : '') }), t, ...S.FAC.map(F => { const c = btn('', () => { facs = facs.slice(); facs[n] = F.id; store.set({ facs }); why.textContent = F.name + ': ' + F.trait + '.'; dr(); }); c.append(el('img', { src: Art.src('hero' + F.id), alt: '' }), F.name); c.setAttribute('aria-pressed', String(facs[n] === F.id)); return c; })))); };
  why.textContent = S.FAC[facs[0]].name + ': ' + S.FAC[facs[0]].trait + '.'; dr(); return el('div', {}, box, why);
}
function pickMenu(kind) { // 한 기기 2인, 또는 방장의 지도 고르기
  let mode = (G && G.kind !== 'demo' && G.mode !== 'solo' && G.mode) || 'coop'; const body = el('div');
  const go = i => kind === 'host' ? hostStart(mode, i) : localGame(mode, i);
  const dr = () => { const seg = el('div', { className: 'seg' }, ...[['coop', '협동'], ['versus', '대결']].map(([k, t]) => { const b = btn(t, () => { mode = k; dr(); }); b.setAttribute('aria-pressed', String(k === mode)); return b; }));
    body.replaceChildren(seg, el('p', { textContent: mode === 'coop' ? '도구를 나눠 가집니다. 빨강은 강철 발판·도약대·완충 매트·빛 탑, 노랑은 드릴·신호·증기 분출구.' : '내 대원이 내 관문에 오면 1점, 상대 대원을 끌어오면 2점. 설치물은 20초 뒤 사라집니다.' }), ...(mode === 'versus' ? [facPick('빨강', '노랑')] : []), mapList(mode === 'coop' ? coops() : all(ARENAS), go, (i, L) => L.tip)); };
  dr(); show(kind === 'host' ? '무엇을 할까요?' : '한 기기에서 둘이', [body], [back(home)]);
}
function help() {
  const t = ['빈 곳에 놓는 발판. 한 칸 계단도 됩니다.', '앞으로 네 칸 뛰어넘습니다.', '높은 곳에서 떨어져도 안전합니다.', '바위와 광석을 뚫고 설치물을 치웁니다.', '왼쪽으로 돌려세웁니다.', '오른쪽으로 돌려세웁니다.', '일곱 칸까지 띄워 올립니다.', '둘레 네 칸의 잿빛을 맑은 샘으로 바꿉니다.'];
  show('놀이 방법', [el('p', { textContent: '대원은 스스로 걷고, 벽을 만나면 돌아섭니다. 도구를 고른 뒤 화면을 누르거나, 도구를 끌어다 놓으세요. 도구마다 광석이 듭니다.' }), el('div', { className: 'how' }, ...S.TOOLS.map(k => el('div', {}, Art.icon(k.id, 40), el('span', { textContent: `${k.name} (${k.cost}) — ${t[k.id]}` })))), ...S.FAC.map(F => el('p', { className: 'fac' }, el('img', { src: Art.src('hero' + F.id), alt: '' }), `${F.name} ${F.hero}: ${F.trait}.`)), el('p', { textContent: '깊은 물과 어두운 잿빛에 빠지거나 여섯 칸 이상 떨어지면 탈락합니다. 얕은 물과 잿빛 위에는 설치할 수 없습니다. 한 기기에서 둘이 동시에 놓을 때는 각자 도구를 끌어다 놓으세요.' })], [back(home)]);
}
function onlineMenu() {
  const inp = el('input', { inputMode: 'numeric', maxLength: 4, ariaLabel: '방 번호 네 자리', placeholder: '0000', autocomplete: 'off' }), msg = el('p', { role: 'alert' });
  const join = async b => { const c = inp.value.replace(/\D/g, ''); if (c.length !== 4) { msg.textContent = '방 번호 네 자리를 넣어 주세요.'; return; } b.disabled = true; msg.textContent = '방을 찾는 중…'; try { if (await openRoom(false, c)) waitHost(c); } catch (e) { closeRoom(); msg.textContent = e.message; b.disabled = false; } };
  const jb = btn('들어가기', () => join(jb), 'yel'); inp.onkeydown = e => { if (e.key === 'Enter') join(jb); };
  const mb = btn('새 방 만들기', async () => { mb.disabled = true; msg.textContent = '방을 만드는 중…'; for (let n = 0; n < 4; n++) { const c = String(1000 + Math.floor(Math.random() * 9000)); try { if (await openRoom(true, c)) lobby(c); return; } catch (e) { closeRoom(); if (e.message !== 'taken') { msg.textContent = e.message; break; } } } mb.disabled = false; }, 'go');
  show('온라인 2인', [el('p', { textContent: Net.inClaude() ? '두 사람 모두 Claude에 로그인해야 하고, 짝꿍은 이 게임에 초대받은 사람이어야 합니다.' : '한 사람이 방을 만들고, 짝꿍이 번호를 넣으면 이어집니다.' }), el('div', { className: 'row' }, mb), el('div', { className: 'row', style: 'align-items:center' }, inp, jb), msg], [back(home)]);
}
function lobby(code) {
  link.onGuest = on => { if (!on) return; if (!G || G.kind !== 'host') pickMenu('host'); };
  show('방을 만들었습니다', [el('p', { textContent: '짝꿍에게 이 번호를 알려 주세요.' }), el('div', { className: 'code', textContent: code }), el('p', { textContent: '짝꿍을 기다리는 중…' })], [btn('방 닫기', home)]);
  if (link.guest) link.onGuest(true);
}
function waitHost(code) {
  const p = el('p', { textContent: '방장이 놀이를 고르는 중…' }), k = link, t = setInterval(() => { if (link !== k || k.g) return clearInterval(t); p.textContent = k.full ? '이미 두 사람이 놀고 있는 방입니다.' : !k.peer && performance.now() - k.heard > 5000 ? '그 번호의 방에 아무도 없습니다. 번호를 확인해 주세요.' : '방장이 놀이를 고르는 중…'; }, 500);
  show('방 ' + code, [p], [btn('나가기', home)]);
}
function result() {
  const s = G.s, { kind, mode, map } = G, L = G.L; let title, body = [], won = false;
  if (mode === 'versus') {
    const mine = G.me.length === 1 ? G.me[0] : -1; won = mine < 0 || s.win === mine;
    title = s.win === 2 ? '비겼습니다' : mine < 0 ? (s.win ? '노랑 승리' : '빨강 승리') : won ? '이겼습니다' : '졌습니다';
    body = [el('p', { textContent: `빨강 ${s.score[0]}점, 노랑 ${s.score[1]}점. 끌어온 상대 대원은 빨강 ${s.stolen[0]}명, 노랑 ${s.stolen[1]}명입니다.` })];
  } else {
    won = s.win === 1; const total = s.teams.reduce((a, k) => a + k.n, 0), n = !won ? 0 : 1 + (s.saved === total) + (s.saved === total && s.spent <= L.par);
    title = won ? '훈련 완수' : '도착하지 못한 대원이 많습니다';
    body = [el('div', { className: 'stars', role: 'img', ariaLabel: `별 ${n}개`, innerHTML: [1, 2, 3].map(i => star(i <= n)).join('') }), el('p', { textContent: `${total}명 중 ${s.saved}명 도착(목표 ${s.need}), 광석 ${s.spent} 사용. 별 셋은 전원 도착에 광석 ${L.par} 이하입니다.` })];
    if (kind === 'solo' && won) { const st = store.get().stars || {}; st[map] = Math.max(st[map] || 0, n); store.set({ stars: st }); }
  }
  won ? snd.win() : snd.lose();
  const list = mode === 'versus' ? all(ARENAS) : mode === 'coop' ? coops() : all(STAGES), nx = list[list.findIndex(x => x[0] === map) + 1];
  const run = { solo: soloGame, ai: i => aiGame(i, G.lv), local: i => localGame(mode, i), host: i => hostStart(mode, i) }[kind];
  const b = kind === 'guest' ? [btn('나가기', home)] : [btn('다시', () => run(map), won ? '' : 'go')];
  if (run && nx && won) b.push(btn('다음: ' + nx[1].name, () => run(nx[0]), 'go'));
  if (kind === 'guest') body.push(el('p', { textContent: '방장이 다음 놀이를 고르는 중…' })); else b.push(btn('목록', () => ({ solo: soloMenu, ai: aiMenu, local: () => pickMenu('local'), host: () => pickMenu('host') }[kind])()));
  show(title, body, b);
}
addEventListener('pagehide', closeRoom);
window.__game = () => ({ G, link }); // 점검용
home(); requestAnimationFrame(frame);
}
