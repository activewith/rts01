// dig.js — 특별 작전 「광맥 굴착」(2026-12-20, 시즌 1과 2 사이): 고전 땅파기 게임 방식의 1인 놀이. 계산만(DOM 없음). 그리기·입력은 src/ui/dig.js.
// 개척단 편: 잿빛 심장을 멈춘 뒤, 보스 무덤 밑 땅속에 숨은 잿빛 잔재를 파 내려가며 물리친다. 마지막 장에서 차원문 조각을 찾는다(시즌 2의 발단).
// 땅은 칸(W×H). 0행은 땅 위(하늘). 칸 값: 0 굴(지나갈 수 있음) · 1 흙. 바위는 따로(rocks) 두고 쉬는 바위 칸은 막힌다.
// 견습 지휘관: 끄는 방향으로 움직이며 흙을 파고 지나간다(파는 중엔 느림). 꺾을 때는 칸 가운데에 맞춰 꺾는다.
// 빛 펌프: 바라보는 쪽 굴로 빛줄을 쏘아 잿빛 벌레에 꽂고, 누르고 있으면 부풀어 4번에 터진다. 떼면 줄이 빠지고 벌레는 천천히 쪼그라든다.
// 바위: 밑을 파면 흔들리다 떨어진다. 깔리면 적은 한 번에 터지고(보너스) 나는 하트를 잃는다.
// 적: 갑충(굴을 따라 다니다 시간이 지나면 눈만 남아 흙을 뚫고 나에게 온다) · 불벌레(같은 줄에 서면 멈춰 불을 뿜는다, 불은 흙을 지난다) · 3장 보스 두더지왕.
(function () {
  const DG = RTS.DG = {}, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const W = DG.W = 17, H = DG.H = 12;
  const rnd = S => { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; return S.seed / 4294967296; };
  DG.rnd = rnd;
  DG.LEVELS = { easy: { name: '쉬움', spd: .82, ghost: 1.35, hearts: 4 }, normal: { name: '보통', spd: 1, ghost: 1, hearts: 3 }, hard: { name: '어려움', spd: 1.18, ghost: .75, hearts: 3 } };
  DG.FOES = { crawl: { name: '잿빛 갑충', need: 4, spd: 2 }, fire: { name: '잿빛 불벌레', need: 4, spd: 1.8 }, mole: { name: '잿빛 두더지왕', need: 9, spd: 1.05, boss: true } };
  // 장: rounds = 판마다 적 수(c 갑충, f 불벌레, boss 두더지왕). rocks·gems = 바위·광맥 결정 수
  DG.CHAPTERS = { pioneers: [
    { id: 'g1', title: '1장 · 무덤 아래 첫 굴', rocks: 4, gems: 8, sp: 1, rounds: [{ c: 3 }, { c: 3, f: 1 }],
      blurb: '잿빛 심장이 멈춘 자리, 보스 무덤 밑 땅속에 잿빛 벌레가 숨어 있다. 땅을 파 내려가 빛 펌프로 물리쳐라.',
      say: [['교관 한별', '잿빛 심장은 멈췄지만 무덤 밑 땅속이 아직 시끄럽다. 견습 지휘관, 직접 파 내려가 봐라.'], ['기술병 미르', '화면을 끌면 그쪽으로 땅을 파요. 오른쪽 아래 빛 펌프를 누르고 있으면 벌레가 부풀어서 펑! 바위 밑을 파면 바위가 떨어져요.']],
      win: ['교관 한별', '좋다. 서두르지 않고 한 마리씩. 그게 굴착의 기본이다.'] },
    { id: 'g2', title: '2장 · 깊은 광맥 지대', rocks: 5, gems: 10, sp: 1.08, rounds: [{ c: 4, f: 1 }, { c: 4, f: 2 }],
      blurb: '더 깊은 광맥 지대. 불벌레는 같은 줄에 서면 멈춰서 불을 뿜는다. 불은 흙도 지나간다 — 줄을 바꿔 피하라.',
      say: [['기술병 미르', '불벌레가 멈춰서 빨갛게 빛나면 불을 뿜기 직전이에요! 위나 아래 줄로 피해요.'], ['교관 한별', '바위 하나로 여러 마리를 잡으면 큰 점수다. 머리를 써라.']],
      win: ['교관 한별', '불 앞에서 겁먹지 않고 길을 바꿨다. 잘했다.'] },
    { id: 'g3', title: '3장 · 두더지왕의 굴', rocks: 6, gems: 12, sp: 1.16, rounds: [{ c: 4, f: 2 }, { boss: 1, c: 2 }],
      blurb: '가장 깊은 곳, 잿빛 두더지왕이 땅을 갉으며 다가온다. 펌프 9번 또는 바위로 쓰러뜨리고 땅속의 비밀을 찾아라.',
      say: [['잿빛 목소리', '…더 깊이… 아무도 못 오게…'], ['견습 지휘관', '거기 뭐가 숨어 있는지 내가 찾아낼 거야!'], ['교관 한별', '두더지왕은 펌프를 오래 버틴다. 바위를 떨어뜨리면 크게 다친다.']],
      win: ['기술병 미르', '두더지왕이 있던 자리 밑에… 빛나는 조각이 있어요! 차원문이랑 같은 빛이에요!'], clue: 1 }] };
  DG.chapter = (fac, i) => (DG.CHAPTERS[fac] || [])[i];
  DG.STARS = [{ id: 'clear', icon: '⛏️', name: '굴착 완료', text: '장을 끝까지 깼다' }, { id: 'safe', icon: '❤️', name: '무사 귀환', text: '하트를 하나도 잃지 않았다' }, { id: 'gems', icon: '💎', name: '광맥 수집', text: '광맥 결정을 모두 캤다' }];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const inB = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
  const cell = (S, x, y) => inB(x, y) ? S.g[y][x] : 1;
  DG.cell = cell;
  const rockAt = (S, x, y) => S.rocks.some(r => r.st !== 'fall' && r.x === x && r.cy === y);
  const open = (S, x, y) => inB(x, y) && S.g[y][x] === 0 && !rockAt(S, x, y); // 적이 걸어갈 수 있는 굴
  const ev = (S, k, d) => S.ev.push(Object.assign({ k }, d || {}));
  const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) || 1; };

  // ════════════ 판 만들기 ════════════
  // o: { fac, ch, level }. 판(round)의 지도는 장·판 번호로 늘 같다(아이가 외워서 잘할 수 있게)
  DG.create = function (o) { const fac = o.fac || 'pioneers', C = DG.chapter(fac, o.ch || 0), L = DG.LEVELS[o.level || 'normal'] || DG.LEVELS.normal;
    const S = { o, fac, C, L, ch: o.ch || 0, ri: 0, state: 'say', sayI: 0, ev: [], t: 0, score: 0, hearts: L.hearts + (o.bonus || 0), maxHearts: L.hearts + (o.bonus || 0), lost: 0, gemsGot: 0, gemsAll: 0, pops: 0, crush: 0, seed: 1 };
    DG.round(S, 0); return S; };
  DG.round = function (S, ri) { const R = S.C.rounds[ri]; S.ri = ri; S.seed = hashS(S.C.id + ':' + ri); S.t = 0;
    S.g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, () => y === 0 ? 0 : 1));
    const px = Math.floor(W / 2), py = 5; for (let y = 1; y <= py; y++) S.g[y][px] = 0; for (let x = px - 1; x <= px + 1; x++) S.g[py][x] = 0; // 땅 위에서 내려오는 첫 굴
    S.p = { x: px, y: py, fx: 1, fy: 0, inv: 1.5, walk: 0, moving: false, dig: false };
    S.foes = []; S.rocks = []; S.gems = new Set(); S.harp = null; S.harpCd = 0; S.fx = []; S.flames = []; S.nid = 1;
    const taken = new Set(); for (let y = 1; y <= py; y++) taken.add(px + ',' + y); for (let x = px - 2; x <= px + 2; x++) for (let y = py - 1; y <= py + 1; y++) taken.add(x + ',' + y);
    const pocket = (type, far) => { for (let k = 0; k < 200; k++) { const hor = rnd(S) < .55, x = 2 + Math.floor(rnd(S) * (W - 4)), y = (type === 'mole' ? H - 2 : 3 + Math.floor(rnd(S) * (H - 4)));
        const cells = hor ? [[x - 1, y], [x, y], [x + 1, y]] : [[x, y - 1], [x, y], [x, y + 1]]; if (cells.some(([a, b]) => !inB(a, b) || b < 2 || b > H - 1 || taken.has(a + ',' + b))) continue;
        if (Math.abs(x - px) + Math.abs(y - py) < far) continue; for (const [a, b] of cells) { S.g[b][a] = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) taken.add((a + i) + ',' + (b + j)); }
        S.foes.push(mkFoe(S, type, x, y)); return; } };
    if (R.boss) pocket('mole', 5); for (let i = 0; i < (R.f || 0); i++) pocket('fire', 6); for (let i = 0; i < (R.c || 0); i++) pocket('crawl', 5);
    for (let k = 0, n = 0; k < 400 && n < S.C.rocks; k++) { const x = 1 + Math.floor(rnd(S) * (W - 2)), y = 2 + Math.floor(rnd(S) * (H - 5)); if (taken.has(x + ',' + y) || taken.has(x + ',' + (y + 1)) || S.g[y][x] !== 1 || S.g[y + 1][x] !== 1 || x === px) continue;
      if (S.rocks.some(r => Math.abs(r.x - x) + Math.abs(r.cy - y) < 3)) continue; S.rocks.push({ x, cy: y, y, st: 'rest', t: 0 }); taken.add(x + ',' + y); n++; }
    for (let k = 0, n = 0; k < 400 && n < S.C.gems; k++) { const x = Math.floor(rnd(S) * W), y = 2 + Math.floor(rnd(S) * (H - 2)); const key = x + ',' + y; if (S.g[y][x] !== 1 || rockAt(S, x, y) || S.gems.has(key)) continue; S.gems.add(key); n++; }
    S.gemsAll += S.gems.size; S.roundGems = S.gems.size;
    if (ri > 0) { S.state = 'play'; ev(S, 'round', { ri }); } };
  function mkFoe(S, type, x, y) { const F = DG.FOES[type]; return { id: S.nid++, type, x, y, dx: rnd(S) < .5 ? 1 : -1, dy: 0, mode: 'walk', inf: 0, defT: 0, ghostT: (11 + rnd(S) * 7) * S.L.ghost * (F.boss ? 99 : 1), cd: 2 + rnd(S) * 2, stun: 0, need: F.need, face: 1, ph: rnd(S) * 6 }; }

  // ════════════ 한 걸음 ════════════
  // inp: { mx, my }(-1~1), pump(누르고 있음)
  DG.step = function (S, inp, dt) { if (S.state !== 'play') return; inp = inp || {}; S.t += dt; const p = S.p; p.inv = Math.max(0, p.inv - dt);
    let wx = 0, wy = 0; if (Math.abs(inp.mx || 0) > .3 || Math.abs(inp.my || 0) > .3) { if (Math.abs(inp.mx) >= Math.abs(inp.my)) wx = Math.sign(inp.mx); else wy = Math.sign(inp.my); }
    const pumping = !!(S.harp && S.harp.st === 'stuck');
    if ((wx || wy) && !(pumping && inp.pump)) { if (S.harp) S.harp = null; movePlayer(S, wx, wy, dt); } else { p.moving = false; p.dig = false; }
    harpoon(S, !!inp.pump && !(p.moving), dt);
    for (const f of S.foes) foeStep(S, f, dt);
    rocks(S, dt);
    for (const fl of S.flames) { fl.t -= dt; if (fl.on && p.inv <= 0 && Math.abs(p.y - fl.y) < .55 && p.x > Math.min(fl.x0, fl.x1) - .3 && p.x < Math.max(fl.x0, fl.x1) + .3) hurt(S); }
    S.flames = S.flames.filter(fl => fl.t > 0);
    for (const f of S.foes) if (!f.dead && !f.inf && f.stun <= 0 && p.inv <= 0 && hyp(f.x - p.x, f.y - p.y) < (DG.FOES[f.type].boss ? 1.05 : .62)) hurt(S);
    S.foes = S.foes.filter(f => !f.dead);
    if (S.state === 'play' && !S.foes.length) { S.state = 'clear'; ev(S, 'clear', { ri: S.ri, last: S.ri >= S.C.rounds.length - 1 }); } };
  // 다음 판(UI가 판 끝 장면 뒤에 부른다). 마지막 판이면 이긴 것
  DG.next = function (S) { if (S.state !== 'clear') return; if (S.ri + 1 < S.C.rounds.length) DG.round(S, S.ri + 1); else { S.state = 'won'; ev(S, 'won'); } };

  function movePlayer(S, wx, wy, dt) { const p = S.p; if (wx) { p.fx = wx; p.fy = 0; p.face = wx; } else { p.fx = 0; p.fy = wy; }
    // 꺾을 때: 다른 축이 칸 가운데가 아니면 먼저 가운데로 맞춘다
    const rx = Math.round(p.x), ry = Math.round(p.y); let ax = wx, ay = wy, align = false;
    if (wx && Math.abs(p.y - ry) > 1e-6) { ax = 0; ay = Math.sign(ry - p.y); align = true; } else if (wy && Math.abs(p.x - rx) > 1e-6) { ay = 0; ax = Math.sign(rx - p.x); align = true; }
    const tx = ax ? (ax > 0 ? Math.floor(p.x + 1e-6) + 1 : Math.ceil(p.x - 1e-6) - 1) : rx, ty = ay ? (ay > 0 ? Math.floor(p.y + 1e-6) + 1 : Math.ceil(p.y - 1e-6) - 1) : ry;
    if (!inB(tx, ty) || rockAt(S, tx, ty)) { p.moving = false; p.dig = false; return; } // 막힘(바위·끝): 칸 가운데에 선다
    const digging = S.g[ty][tx] === 1, sp = (digging ? 2.4 : 3.4) * (S.o.speedUp || 1); p.dig = digging; p.moving = true; p.walk += dt * 10;
    let step = sp * dt; if (align) step = Math.min(step, ax ? Math.abs(rx - p.x) : Math.abs(ry - p.y));
    if (ax) p.x += ax * step; else p.y += ay * step; p.x = cl(p.x, 0, W - 1); p.y = cl(p.y, 0, H - 1);
    if (Math.abs(p.x - Math.round(p.x)) < 1e-4) p.x = Math.round(p.x); if (Math.abs(p.y - Math.round(p.y)) < 1e-4) p.y = Math.round(p.y);
    // 몸이 반 넘게 들어간 칸은 굴이 된다(광맥 결정이면 캔다)
    const cx = Math.round(p.x), cy = Math.round(p.y); if (S.g[cy][cx] === 1) { S.g[cy][cx] = 0; S.score += 10; ev(S, 'dig', { x: cx, y: cy }); }
    const key = cx + ',' + cy; if (S.gems.has(key)) { S.gems.delete(key); S.gemsGot++; S.score += 100; ev(S, 'gem', { x: cx, y: cy }); } }

  // 빛 펌프: 나가는 중(out) → 꽂힘(stuck) / 빗나감. 줄 길이 최대 3.2칸, 흙·바위에 막힌다
  function harpoon(S, held, dt) { const p = S.p; S.harpCd = Math.max(0, S.harpCd - dt);
    if (!held) { if (S.harp) { S.harp = null; S.harpCd = .12; } return; }
    if (!S.harp) { if (S.harpCd > 0) return; const dx = p.fy ? 0 : (p.fx || 1), dy = p.fy; S.harp = { dx, dy, len: 0, st: 'out', tgt: null, pumpT: 0 }; ev(S, 'shoot'); return; }
    const h = S.harp;
    if (h.st === 'out') { h.len += 13 * dt; const tx = p.x + h.dx * h.len, ty = p.y + h.dy * h.len;
      for (const f of S.foes) if (!f.dead && (f.mode !== 'ghost' || cell(S, Math.round(f.x), Math.round(f.y)) === 0) && hyp(f.x - tx, f.y - ty) < (DG.FOES[f.type].boss ? .85 : .55)) { h.st = 'stuck'; h.tgt = f; h.len = hyp(f.x - p.x, f.y - p.y); pump(S, f); h.pumpT = .32; return; }
      const cx = Math.round(tx), cy = Math.round(ty); if (h.len > 3.2 || !inB(cx, cy) || (h.len > .5 && (S.g[cy][cx] === 1 || rockAt(S, cx, cy)))) { h.st = 'miss'; h.missT = .15; ev(S, 'miss'); } return; }
    if (h.st === 'miss') { h.missT -= dt; if (h.missT <= 0) { S.harp = null; S.harpCd = .25; } return; }
    if (h.st === 'stuck') { const f = h.tgt; if (!f || f.dead) { S.harp = null; return; } h.len = hyp(f.x - p.x, f.y - p.y); h.pumpT -= dt; if (h.pumpT <= 0) { h.pumpT = .32; pump(S, f); } } }
  function pump(S, f) { f.inf++; f.defT = DG.FOES[f.type].boss ? 1.6 : 1; if (f.mode === 'ghost') { f.mode = 'walk'; f.x = Math.round(f.x); f.y = Math.round(f.y); f.dx = f.dy = 0; f.ghostT = (10 + rnd(S) * 6) * S.L.ghost; } ev(S, 'pump', { n: f.inf, need: f.need }); if (f.inf >= f.need) pop(S, f, false); }
  // 깊을수록 점수가 크다(1~4층)
  DG.layer = y => 1 + Math.min(3, Math.floor((y - 1) / ((H - 1) / 4)));
  function pop(S, f, crushed) { f.dead = true; S.pops++; const L = DG.layer(Math.round(f.y)), F = DG.FOES[f.type]; const pts = F.boss ? 5000 : crushed ? 1000 : 200 * L * (f.type === 'fire' && f.y === S.p.y ? 2 : 1);
    S.score += pts; if (crushed) S.crush++; if (S.harp && S.harp.tgt === f) S.harp = null; ev(S, crushed ? 'crushed' : 'pop', { x: f.x, y: f.y, pts, type: f.type, boss: !!F.boss }); }
  function hurt(S) { const p = S.p; if (p.inv > 0) return; S.hearts--; S.lost++; p.inv = 2.2; S.harp = null; ev(S, 'hurt', { x: p.x, y: p.y });
    for (const f of S.foes) if (hyp(f.x - p.x, f.y - p.y) < 3) f.stun = 1.6; // 숨 돌릴 틈
    S.flames = []; if (S.hearts <= 0) { S.state = 'dead'; ev(S, 'dead'); } }

  function foeStep(S, f, dt) { const p = S.p, F = DG.FOES[f.type], sp = F.spd * S.L.spd * S.C.sp; f.ph += dt;
    if (f.inf > 0) { if (!(S.harp && S.harp.tgt === f)) { f.defT -= dt; if (f.defT <= 0) { f.inf--; f.defT = F.boss ? 1.6 : .9; } } return; } // 부푼 동안은 멈춤
    if (f.stun > 0) { f.stun -= dt; return; }
    if (f.type === 'mole') return moleStep(S, f, dt, sp);
    if (f.mode === 'ghost') { const dx = p.x - f.x, dy = p.y - f.y, d = hyp(dx, dy) || 1; f.x += dx / d * 1.1 * S.L.spd * dt; f.y += dy / d * 1.1 * S.L.spd * dt; f.y = Math.max(0, f.y); f.gT += dt; if (dx) f.face = Math.sign(dx);
      const cx = Math.round(f.x), cy = Math.round(f.y); if (f.gT > 1.5 && cy >= 1 && open(S, cx, cy) && hyp(f.x - cx, f.y - cy) < .12) { f.x = cx; f.y = cy; f.mode = 'walk'; f.ghostT = (10 + rnd(S) * 6) * S.L.ghost; f.dx = 0; f.dy = 0; ev(S, 'unghost'); } return; }
    if (f.type === 'fire') { f.cd -= dt;
      if (f.mode === 'aim') { f.t -= dt; if (f.t <= 0) { f.mode = 'breath'; f.t = .65; const x1 = f.x + f.face * 3.2; S.flames.push({ x0: f.x + f.face * .4, x1: cl(x1, -.4, W - .6), y: f.y, t: .65, on: true, face: f.face }); ev(S, 'fire'); } return; }
      if (f.mode === 'breath') { f.t -= dt; if (f.t <= 0) { f.mode = 'walk'; f.cd = 2.8 + rnd(S) * 1.5; } return; }
      const aligned = Math.abs(f.y - Math.round(f.y)) < .05 && Math.abs(f.x - Math.round(f.x)) < .05;
      if (f.cd <= 0 && aligned && Math.abs(p.y - f.y) < .4 && Math.abs(p.x - f.x) < 4.2) { f.mode = 'aim'; f.t = .85; f.face = Math.sign(p.x - f.x) || f.face; ev(S, 'fireAim'); return; } }
    f.ghostT -= dt; if (f.ghostT <= 0 && Math.abs(f.x - Math.round(f.x)) < .05 && Math.abs(f.y - Math.round(f.y)) < .05) { f.mode = 'ghost'; f.gT = 0; ev(S, 'ghost'); return; }
    walkGrid(S, f, sp, dt); }
  // 굴을 따라 걷기: 칸 가운데에서 갈 길을 고른다(되돌아가기는 막다른 곳에서만, 절반은 나 쪽으로)
  function walkGrid(S, f, sp, dt) { const p = S.p; let rem = sp * dt;
    if ((f.dx && Math.abs(f.y - Math.round(f.y)) > 1e-6) || (f.dy && Math.abs(f.x - Math.round(f.x)) > 1e-6) || (!f.dx && !f.dy)) { f.x = cl(Math.round(f.x), 0, W - 1); f.y = cl(Math.round(f.y), 1, H - 1); } // 칸 줄에서 벗어났으면 맞춘다
    for (let guard = 0; guard < 4 && rem > 1e-6; guard++) { const atC = Math.abs(f.x - Math.round(f.x)) < 1e-6 && Math.abs(f.y - Math.round(f.y)) < 1e-6;
      if (atC) { f.x = Math.round(f.x); f.y = Math.round(f.y); const opts = DIRS.filter(([dx, dy]) => f.y + dy >= 1 && open(S, f.x + dx, f.y + dy)); if (!opts.length) { f.dx = f.dy = 0; return; }
        let c = opts.filter(([dx, dy]) => !(dx === -f.dx && dy === -f.dy)); if (!c.length) c = opts;
        let pick; if (rnd(S) < .5) { pick = c.slice().sort((a, b) => hyp(f.x + a[0] - p.x, f.y + a[1] - p.y) - hyp(f.x + b[0] - p.x, f.y + b[1] - p.y))[0]; } else pick = c[Math.floor(rnd(S) * c.length)];
        if ((f.dx || f.dy) && c.some(([dx, dy]) => dx === f.dx && dy === f.dy) && rnd(S) < .45) pick = [f.dx, f.dy]; f.dx = pick[0]; f.dy = pick[1]; if (f.dx) f.face = f.dx; }
      if (!f.dx && !f.dy) return; const tx = f.dx ? (f.dx > 0 ? Math.floor(f.x + 1e-6) + 1 : Math.ceil(f.x - 1e-6) - 1) : f.x, ty = f.dy ? (f.dy > 0 ? Math.floor(f.y + 1e-6) + 1 : Math.ceil(f.y - 1e-6) - 1) : f.y;
      const d = Math.abs(tx - f.x) + Math.abs(ty - f.y), m = Math.min(d, rem); f.x += f.dx * m; f.y += f.dy * m; rem -= m; if (m >= d - 1e-9) { f.x = tx; f.y = ty; } } }
  // 두더지왕: 늘 흙을 갉으며 나에게 다가온다(지나간 칸은 굴). 7초마다 갑충을 부른다. 부푼 게 빨리 줄지 않고, 바위에 맞으면 크게 다친다(필요 펌프 −4)
  function moleStep(S, f, dt, sp) { const p = S.p, dx = p.x - f.x, dy = p.y - f.y; f.cd -= dt;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(f.y - Math.round(f.y)) < .05) { f.y = Math.round(f.y); f.x += Math.sign(dx) * Math.min(Math.abs(dx), sp * dt); f.face = Math.sign(dx) || f.face; }
    else if (Math.abs(f.x - Math.round(f.x)) < .05) { f.x = Math.round(f.x); f.y += Math.sign(dy) * Math.min(Math.abs(dy), sp * dt); }
    else f.x += Math.sign(Math.round(f.x) - f.x) * Math.min(Math.abs(Math.round(f.x) - f.x), sp * dt);
    f.y = Math.max(1, f.y); const cx = Math.round(f.x), cy = Math.round(f.y); if (inB(cx, cy) && S.g[cy][cx] === 1 && !rockAt(S, cx, cy)) { S.g[cy][cx] = 0; if (S.gems.delete(cx + ',' + cy)) S.gemsAll--; }
    if (f.cd <= 0) { f.cd = 7; const alive = S.foes.filter(o => !o.dead && o.type === 'crawl').length; if (alive < 3) { const n = mkFoe(S, 'crawl', cx, cy); n.ghostT = 3; n.mode = 'ghost'; n.gT = 0; S.foes.push(n); ev(S, 'summon', { x: cx, y: cy }); } } }

  // 바위: 쉼 → (밑이 굴이고 내가 바로 밑에 없으면) 흔들림 0.5초 → 떨어짐(초당 7칸) → 흙·바닥에 닿으면 부서짐
  function rocks(S, dt) { const p = S.p;
    for (const r of S.rocks) {
      if (r.st === 'rest') { const below = r.cy + 1; if (below < H && S.g[below][r.x] === 0 && !rockAt(S, r.x, below) && !(Math.abs(p.x - r.x) < .7 && Math.abs(p.y - below) < .9)) { r.st = 'wob'; r.t = .5; ev(S, 'wobble'); } }
      else if (r.st === 'wob') { r.t -= dt; if (r.t <= 0) { r.st = 'fall'; r.kills = 0; } }
      else if (r.st === 'fall') { r.y += 7 * dt; const next = Math.floor(r.y) + 1;
        for (const f of S.foes) if (!f.dead && Math.abs(f.x - r.x) < .6 && f.y > r.y - .3 && f.y < r.y + .9) { if (DG.FOES[f.type].boss) { if (!f.hitBy || f.hitBy !== r) { f.hitBy = r; f.need = Math.max(f.inf + 1, f.need - 4); f.stun = 2; ev(S, 'bossHit', { x: f.x, y: f.y }); } } else { pop(S, f, true); r.kills++; } }
        if (p.inv <= 0 && Math.abs(p.x - r.x) < .6 && p.y > r.y - .2 && p.y < r.y + .85) hurt(S);
        if (next >= H || S.g[next][r.x] === 1 || S.rocks.some(o => o !== r && o.st !== 'fall' && o.x === r.x && o.cy === next)) { r.y = Math.min(r.y, next - 1); r.st = 'gone'; if (r.kills >= 2) { const b = r.kills * 500; S.score += b; ev(S, 'multi', { n: r.kills, pts: b, x: r.x, y: r.y }); } ev(S, 'rockBreak', { x: r.x, y: r.y }); } } }
    S.rocks = S.rocks.filter(r => r.st !== 'gone'); }

  // ════════════ 결과 ════════════
  DG.finish = function (S, had) { const got = new Set(had || []), won = S.state === 'won', ok = { clear: won, safe: won && S.lost === 0, gems: won && S.gemsGot >= S.gemsAll };
    const fresh = DG.STARS.filter(s => ok[s.id] && !got.has(s.id)).map(s => s.id); return { won, ok, fresh, stars: [...got, ...fresh] }; };
  DG.chOpen = (prog, fac, i) => i === 0 || !!(prog.ch && prog.ch[DG.CHAPTERS[fac][i - 1].id] && (prog.ch[DG.CHAPTERS[fac][i - 1].id].stars || []).includes('clear'));

  // ════════════ 검사용 자동 조종 ════════════
  // 가장 가까운 적과 같은 줄·칸에 맞춰 서서 펌프. 불벌레 앞·가까운 적은 피한다
  DG.bot = function (S) { const p = S.p, live = S.foes.filter(f => !f.dead); if (!live.length) return { mx: 0, my: 0 };
    if (S.harp && S.harp.st === 'stuck' && !live.some(f => f !== S.harp.tgt && !f.inf && f.stun <= 0 && hyp(f.x - p.x, f.y - p.y) < 1.4)) return { mx: 0, my: 0, pump: true };
    const threat = (x, y) => { let m = 9; for (const f of live) { if (f.inf || f.stun > 0) continue; m = Math.min(m, hyp(f.x - x, f.y - y) - (DG.FOES[f.type].boss ? .4 : 0)); }
      for (const fl of S.flames) if (Math.abs(fl.y - y) < .7) m = Math.min(m, .2); for (const f of live) if (f.type === 'fire' && f.mode === 'aim' && Math.abs(f.y - y) < .7 && Math.abs(f.x - x) < 4) m = Math.min(m, .4);
      for (const r of S.rocks) if (r.st !== 'rest' && Math.abs(r.x - x) < .8 && y > r.y - .2) m = Math.min(m, .3); return m; };
    const t = live.filter(f => f.mode !== 'ghost').sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0] || live[0];
    const dx = t.x - p.x, dy = t.y - p.y, ax = Math.abs(dx), ay = Math.abs(dy), here = threat(p.x, p.y);
    const clear = (x0, y0, x1, y1) => { if (y0 === y1) { for (let x = x0; x !== x1; x += Math.sign(x1 - x0)) if (S.g[y0][x] !== 0) return false; return true; } for (let y = y0; y !== y1; y += Math.sign(y1 - y0)) if (S.g[y][x0] !== 0) return false; return true; };
    if (here > 1.2 && t.mode !== 'ghost') { const lineH = ay < .15 && ax < 3.1 && clear(Math.round(p.x), Math.round(p.y), Math.round(t.x), Math.round(p.y)), lineV = ax < .15 && ay < 3.1 && clear(Math.round(p.x), Math.round(p.y), Math.round(p.x), Math.round(t.y));
      if (lineH || lineV) { const fx = lineH ? Math.sign(dx) : 0, fy = lineV ? Math.sign(dy) : 0; if (p.fx === fx && p.fy === fy) return { mx: 0, my: 0, pump: true }; return { mx: fx, my: fy }; } }
    let best = null, bs = -1e9; for (const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) { const x = p.x + mx * .7, y = p.y + my * .7; if (!inB(Math.round(x), Math.round(y)) || rockAt(S, Math.round(x), Math.round(y))) continue;
      const th = threat(x, y), goal = -hyp(t.x - x, t.y - y) * .25, sc = (th < 1.6 ? th * 4 : 6.4) + goal + (mx || my ? 0 : -.3) + (my && ay > .15 ? .2 : 0); if (sc > bs) { bs = sc; best = [mx, my]; } }
    return { mx: best[0], my: best[1] }; };
})();
