// brk.js — 특별 작전 「광맥 깨기」(2026-12-20, 2026-12-23 빛 판 모양·장애물·벽화): 고전 벽돌깨기 방식의 1인 놀이. 계산만(DOM 없음). 그리기·입력은 src/ui/brk.js.
// 개척단 편: 빛 공을 받침대로 튕겨 광맥을 가로막은 벽을 깬다. 손가락 하나(끌기)만 쓴다. 3장 보스는 잿빛 굴착기(마지막에 차원문 조각).
// 판(필드)은 폭 W 고정, 높이 H(세로. 화면이 길면 최대 640까지 늘려 받침대 아래 빈 곳을 없앤다: create의 h). 벽돌은 9칸 × 줄 수. 공은 받침대에 맞은 자리에 따라 각이 달라진다(가운데는 곧게, 끝은 비스듬히).
// 벽돌: 1 흙(1번) · 2 돌(2번) · 3 쇠(3번) · g 광석(1번, 깨면 결정이 떨어짐) · c 금 간 벽(1번, 깨면 낙석이 떨어짐).
//       · e 불꽃 수정(1번, 깨면 둘레 8칸에 1번씩 피해, 이어 터짐).
// 빛 판 모양: 7~12초마다 저절로 바뀐다(BK.PLATE). 표면 높이 hAt의 기울기가 튕기는 각에 더해져 보이는 모양대로 튄다. 바뀌기 0.9초 전에 알리고, 공이 판 가까이 내려오는 동안은 미룬다.
// 장애물(rounds[].obs): bump 튕김 수정(안 부서짐) · cart 광차(3번 맞으면 캡슐을 쏟고 14초 뒤 다시) · gate 빛 문 한 쌍(들어가면 짝에서 나온다).
// 벽화(rounds[].mur): 깬 칸마다 뒤의 벽화가 드러난다(그림은 화면 쪽). 시즌 2 원시 지구의 예고.
// 캡슐(떨어지는 것을 받침대로 받는다): wide 넓은 받침대 · multi 공 셋 · pierce 관통 빛 공 · slow 느린 공 · light 빛줄 쏘기 · heart 하트.
// 낙석: 받침대에 맞으면 잠시 작아진다(어려움은 하트도 잃는다).
(function () {
  const BK = RTS.BK = {}, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const W = BK.W = 360, H = BK.H = 480, COLS = BK.COLS = 9, MX = BK.MX = 18, BW = BK.BW = 36, BH = BK.BH = 22, TOP = BK.TOP = 32, PY = BK.PY = H - 72, PH = BK.PH = 10, R = BK.R = 6, PW0 = BK.PW0 = 64, FOOT = BK.FOOT = 72; // FOOT: 필드 맨 아래에서 받침대까지(그 아래에 달리는 견습 지휘관을 그린다)
  const rnd = S => { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; return S.seed / 4294967296; };
  const ev = (S, k, d) => S.ev.push(Object.assign({ k }, d || {}));
  const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) || 1; };
  BK.LEVELS = { easy: { name: '쉬움', spd: .82, hearts: 5, pw: 1.25, boss: .7, hit: 0, drop: .26 }, normal: { name: '보통', spd: 1, hearts: 4, pw: 1, boss: 1, hit: 0, drop: .2 }, hard: { name: '어려움', spd: 1.2, hearts: 3, pw: .85, boss: 1.35, hit: 1, drop: .14 } };
  BK.BRICK = { 1: { hp: 1, pts: 50 }, 2: { hp: 2, pts: 100 }, 3: { hp: 3, pts: 150 }, g: { hp: 1, pts: 120 }, c: { hp: 1, pts: 80 }, e: { hp: 1, pts: 90 } };
  // 빛 판 모양: h(u) = 판 위로 솟는 높이 px(u = -1 왼쪽 끝 ~ 1 오른쪽 끝), d(u) = 기울기
  BK.PLATE = { flat: { name: '평평한 판', h: () => 0, d: () => 0 },
    dome: { name: '볼록한 판', tip: '공이 넓게 퍼진다', h: u => 6 * (1 - u * u), d: u => -12 * u },
    dish: { name: '오목한 판', tip: '공이 곧게 모인다', h: u => 6 * u * u, d: u => 12 * u },
    left: { name: '왼쪽으로 기운 판', tip: '공이 왼쪽으로 간다', h: u => 3.5 + 3.5 * u, d: () => 3.5 },
    right: { name: '오른쪽으로 기운 판', tip: '공이 오른쪽으로 간다', h: u => 3.5 - 3.5 * u, d: () => -3.5 },
    wave: { name: '물결 판', tip: '어디로 튈까?', h: u => 3 + 3 * Math.sin(Math.PI * u * 1.5), d: u => 4.5 * Math.PI * Math.cos(Math.PI * u * 1.5) * .6 } };
  BK.MURALS = { star: { name: '첫 빛', text: '모든 빛이 처음 태어난 별' }, dino: { name: '거대한 짐승', text: '목이 긴 짐승이 숲을 거닌다' }, fire: { name: '불의 산', text: '산꼭대기에서 불이 솟는다' }, sea: { name: '노래하는 바다', text: '바다 깊은 곳에서 누군가 노래한다' }, tree: { name: '가장 오래된 나무', text: '뿌리 밑에 빛이 잠들어 있다' }, gate: { name: '차원문', text: '문 저편, 아주 먼 옛날로' } };
  BK.CAPS = { wide: { icon: '↔', name: '넓은 받침대', w: 22 }, multi: { icon: '✦', name: '공 셋', w: 20 }, pierce: { icon: '➶', name: '관통 빛 공', w: 12 }, slow: { icon: '❄', name: '느린 공', w: 14 }, light: { icon: '⚡', name: '빛줄 쏘기', w: 16 }, heart: { icon: '♥', name: '하트', w: 8 } };
  BK.STARS = [{ id: 'clear', icon: '🧱', name: '광맥 뚫기', text: '장을 끝까지 깼다' }, { id: 'safe', icon: '❤️', name: '무사 귀환', text: '공을 한 번도 놓치지 않았다' }, { id: 'gems', icon: '💎', name: '결정 모으기', text: '떨어진 결정을 모두 받았다' }];
  // 장: rounds[].rows = 벽돌 모양(9칸). boss가 있으면 굴착기(rows는 방패 벽돌, 아래쪽에 놓인다)
  BK.CHAPTERS = { pioneers: [
    { id: 'b1', title: '1장 · 무덤 아래 첫 벽', blurb: '잿빛 심장이 멈춘 자리, 광맥을 가로막은 벽이 있다. 빛 공을 튕겨 벽을 깨라. 반짝이는 광석에서는 결정이 떨어진다.',
      rounds: [{ mur: 'star', plate: ['flat', 'dome', 'dish'], rows: ['.1111111.', '11g111g11', '.1111111.', '..11e11..', '...111...'] },
        { mur: 'dino', plate: ['flat', 'dome', 'dish'], obs: [['bump', 90, .42], ['bump', 270, .42]], rows: ['111111111', '1g11e11g1', '.2222222.', '.1111111.', '..1g1g1..', '...111...'] }],
      say: [['교관 한별', '잿빛 심장이 멈춘 자리 밑, 광맥을 가로막은 벽이 있다. 빛 공으로 깨뜨려라.'], ['기술병 미르', '손가락으로 받침대를 끌어서 공을 받아 올려요! 공이 떨어지면 하트가 하나 줄어요.'], ['견습 지휘관', '알겠습니다. 한 번도 안 놓칠게요!']],
      win: ['교관 한별', '좋다. 공에서 눈을 떼지 않는 것, 그게 기본이다.'] },
    { id: 'b2', title: '2장 · 깊은 광맥 지대', blurb: '벽이 더 단단하다. 금 간 벽을 깨면 잿빛 낙석이 떨어진다. 받침대로 받으면 잠시 작아지니 피하라.',
      rounds: [{ mur: 'fire', plate: ['flat', 'dome', 'dish', 'left', 'right'], obs: [['cart', 60, .4]], rows: ['2.2.2.2.2', '1c1c1c1c1', '2g2geg2g2', '.1.1.1.1.', '.3.....3.'] },
        { mur: 'sea', plate: ['flat', 'dome', 'dish', 'left', 'right'], obs: [['cart', 300, .28], ['bump', 180, .62, 90]], rows: ['333333333', '2c2g2g2c2', '.11e1e11.', '1.1.1.1.1', '.2.....2.', '..1...1..'] }],
      say: [['기술병 미르', '금이 간 벽돌을 깨면 잿빛 돌덩이가 떨어져요! 받침대가 잠깐 작아지니 피하세요.'], ['교관 한별', '떨어지는 캡슐은 받아라. 공이 셋으로 늘거나 벽을 꿰뚫는 빛 공이 되기도 한다.']],
      win: ['교관 한별', '낙석을 피하며 캡슐도 챙겼다. 광맥 앞에서 침착했다.'] },
    { id: 'b3', title: '3장 · 굴착기의 굴', blurb: '가장 깊은 곳, 잿빛 굴착기가 굴을 오가며 낙석을 던진다. 방패 벽돌 사이로 공을 올려 쓰러뜨리고 땅속의 비밀을 찾아라.',
      rounds: [{ mur: 'tree', plate: ['dome', 'dish', 'left', 'right', 'wave'], obs: [['gate', 50, .6], ['gate', 316, .22], ['bump', 180, .4, 60]], rows: ['.3.3.3.3.', '2g2cec2g2', '111111111', '.1.1.1.1.', '..2...2..'] },
        { boss: 1, mur: 'gate', plate: ['dome', 'dish', 'left', 'right', 'wave'], obs: [['gate', 44, .55], ['gate', 316, .2]], rows: ['.3.....3.', '.2.....2.', '.........'] }],
      say: [['잿빛 목소리', '…더 깊이… 아무도 못 오게…'], ['견습 지휘관', '거기 뭐가 숨어 있는지 내가 찾아낼 거야!'], ['교관 한별', '굴착기는 공을 여러 번 맞아야 쓰러진다. 낙석을 피하면서 위로 계속 올려라.']],
      win: ['기술병 미르', '굴착기가 있던 자리 밑에… 빛나는 조각이 있어요! 벽화 속 문이랑 같은 빛이에요!'], clue: 1 }] };
  BK.helpOf = fails => Math.min(4, Math.floor((fails || 0) / 3) * 2);
  BK.chapter = (fac, i) => (BK.CHAPTERS[fac] || [])[i];
  BK.chOpen = (prog, fac, i) => i === 0 || !!(prog.ch && prog.ch[BK.CHAPTERS[fac][i - 1].id] && (prog.ch[BK.CHAPTERS[fac][i - 1].id].stars || []).includes('clear'));
  BK.BOSS_HP = 18;

  // ════════════ 판 만들기 ════════════
  BK.create = function (o) { o = o || {}; const fac = o.fac || 'pioneers', C = BK.chapter(fac, o.ch || 0), L = BK.LEVELS[o.level || 'normal'], HP = L.hearts + (o.help || 0); // help: 같은 장을 세 번 질 때마다 하트 +2(최대 4). 시즌 2로 가는 필수 장이라 막히지 않게
    const gemsAll = C.rounds.reduce((n, r) => n + r.rows.join('').split('g').length - 1, 0);
    const S = { fac, C, L, level: o.level || 'normal', chi: o.ch || 0, seed: hashS(C.id + (o.level || 'normal')), t: 0, state: 'say', sayI: 0, ri: 0, hearts: HP, maxHearts: HP, lost: 0, score: 0, broken: 0, combo: 0, gemsGot: 0, gemsAll, murs: [], obs: [], pl: null, idle: 0, ev: [], H: cl(Math.round(o.h || H), H, 640), PY: cl(Math.round(o.h || H), H, 640) - 72,
      px: W / 2, br: [], left: 0, by0: 56, balls: [], caps: [], rocks: [], shots: [], boss: null, tm: { wide: 0, pierce: 0, slow: 0, light: 0, shrink: 0 }, shotT: 0, readyT: 0 };
    BK.round(S, 0); return S; };
  BK.round = function (S, ri) { const R0 = S.C.rounds[ri]; S.ri = ri; S.boss = null; S.caps = []; S.rocks = []; S.shots = []; S.tm = { wide: 0, pierce: 0, slow: 0, light: 0, shrink: 0 }; S.px = W / 2; S.combo = 0;
    S.by0 = R0.boss ? 132 : 56; S.br = R0.rows.map(row => [...row].map(ch => ch === '.' ? null : { t: ch, hp: BK.BRICK[ch].hp, max: BK.BRICK[ch].hp })); S.left = S.br.reduce((n, r) => n + r.filter(Boolean).length, 0);
    if (R0.boss) { const hp = Math.round(BK.BOSS_HP * S.L.boss); S.boss = { x: W / 2, y: 46, w: 100, h: 62, hp, max: hp, t: 0, ph: 0, rockT: 3, hurtT: 0 }; }
    const bot = S.by0 + S.br.length * BH; S.idle = 0;
    S.obs = (R0.obs || []).map(([k, x, f, amp]) => { const y = f > 1 ? f : bot + (S.PY - bot) * f; return k === 'bump' ? { k, x, x0: x, y, r: 13, amp: amp || 0, ph: 0, hit: 0 } : k === 'cart' ? { k, x, y, w: 50, h: 24, dir: 1, hp: 3, rest: 0, hit: 0 } : { k, x, y, r: 15, hit: 0 }; });
    const P = R0.plate || ['flat']; S.pl = { list: P, from: P[0], to: P[0], m: 1, wait: 6 + rnd(S) * 3, warn: 0, next: null };
    S.balls = [{ x: S.px, y: S.PY - R - 1, vx: 0, vy: 0, att: true, pk: {}, bt: 0 }]; S.readyT = 0; };
  const plAmp = S => S.level === 'easy' ? .8 : 1, ease = m => m * m * (3 - 2 * m);
  const plMix = (S, u, f) => { const p = S.pl, m = ease(p.m), A = BK.PLATE[p.from][f](u), B = BK.PLATE[p.to][f](u); return (A + (B - A) * m) * plAmp(S); };
  const hAt = BK.hAt = (S, u) => plMix(S, cl(u, -1, 1), 'h');
  function stepPlate(S, dt) { const p = S.pl; if (p.list.length < 2) return; if (p.m < 1) { p.m = Math.min(1, p.m + dt / .6); return; }
    if (p.next) { p.warn -= dt; if (p.warn <= 0 && !S.balls.some(b => !b.att && b.vy > 0 && b.y > S.PY - 150)) { p.from = p.to; p.to = p.next; p.next = null; p.m = 0; p.wait = 7 + rnd(S) * 5; ev(S, 'plate', { to: p.to }); } return; }
    p.wait -= dt; if (p.wait <= 0) { const L = p.list.filter(k => k !== p.to); p.next = L[Math.floor(rnd(S) * L.length)]; p.warn = .9; ev(S, 'plateWarn'); } }
  // 장애물 움직이기
  function stepObs(S, dt) { for (const o of S.obs) { o.hit = Math.max(0, o.hit - dt);
      if (o.k === 'bump' && o.amp) { o.ph += dt * .8 * S.L.spd; o.x = o.x0 + Math.sin(o.ph) * o.amp; }
      else if (o.k === 'cart') { if (o.rest > 0) { o.rest -= dt; if (o.rest <= 0) { o.hp = 3; o.dir = rnd(S) < .5 ? 1 : -1; o.x = o.dir > 0 ? -o.w : W + o.w; ev(S, 'cart'); } continue; }
        o.x += o.dir * 48 * S.L.spd * dt; if (o.x > W - o.w / 2 - 4 && o.dir > 0) o.dir = -1; else if (o.x < o.w / 2 + 4 && o.dir < 0) o.dir = 1; } } }
  function hitObs(S, b) { for (const o of S.obs) {
      if (o.k === 'bump') { const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy); if (d < o.r + R) { bounce(b, d > .01 ? { nx: dx / d, ny: dy / d, pen: o.r + R - d } : { nx: 0, ny: -1, pen: o.r + R }); const a = Math.atan2(b.vy, b.vx) + (rnd(S) - .5) * .3, sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; if (o.hit <= .1) { S.score += 10; ev(S, 'bump', { x: o.x, y: o.y }); } o.hit = .25; return true; } }
      else if (o.k === 'cart') { if (o.rest > 0) continue; const h = circRect(b, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); if (!h) continue; bounce(b, h); if (o.hit > 0) return true; o.hit = .25; o.hp--; S.score += 30;
        if (o.hp > 0) ev(S, 'cartHit', { x: o.x, y: o.y }); else { o.rest = 14; S.score += 300; const k = pickCap(S); S.caps.push({ k, x: cl(o.x, 14, W - 14), y: o.y, vy: 95 }); ev(S, 'cartBreak', { x: o.x, y: o.y }); } return true; }
      else if (S.t > (b.gt || 0) && Math.hypot(b.x - o.x, b.y - o.y) < o.r) { const q = S.obs.find(z => z.k === 'gate' && z !== o); if (!q) continue; ev(S, 'gate', { x: o.x, y: o.y, x2: q.x, y2: q.y }); b.x = q.x; b.y = q.y; b.gt = S.t + .7; b.jump = 1; o.hit = q.hit = .4; return false; } }
    return false; }
  BK.next = function (S) { if (S.state !== 'clear') return; BK.round(S, S.ri + 1); S.state = 'play'; };
  const pwOf = S => PW0 * S.L.pw * (S.tm.wide > 0 ? 1.5 : 1) * (S.tm.shrink > 0 ? .62 : 1);
  BK.pw = pwOf;
  const spOf = S => 250 * S.L.spd * (1 + Math.min(.4, S.broken * .004)) * (S.tm.slow > 0 ? .7 : 1);

  // ════════════ 한 걸음 ════════════
  function launch(S) { const sp = spOf(S); for (const b of S.balls) if (b.att) { const a = (rnd(S) - .5) * .6; b.att = false; b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; } ev(S, 'launch'); }
  function dmgBrick(S, r, c, d, ballRef) { const br = S.br[r] && S.br[r][c]; if (!br) return false; br.hp -= d; const x = MX + c * BW + BW / 2, y = S.by0 + r * BH + BH / 2;
    if (br.hp > 0) { ev(S, 'hit', { x, y, t: br.t }); return true; }
    S.br[r][c] = null; S.left--; S.broken++; S.idle = 0; S.combo++; const mult = 1 + Math.min(4, Math.floor(S.combo / 5)), pts = BK.BRICK[br.t].pts * mult; S.score += pts; ev(S, 'break', { x, y, t: br.t, pts, mult });
    if (S.combo % 5 === 0) ev(S, 'combo', { n: S.combo, mult });
    if (br.t === 'e') { ev(S, 'blast', { x, y }); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) dmgBrick(S, r + i, c + j, 1); }
    else if (br.t === 'g') S.caps.push({ k: 'gem', x, y, vy: 95 });
    else if (br.t === 'c') S.rocks.push({ x, y, vy: 105 });
    else if (rnd(S) < S.L.drop) { const k = pickCap(S); if (k) S.caps.push({ k, x, y, vy: 95 }); }
    return true; }
  function pickCap(S) { let tot = 0; const list = []; for (const k of Object.keys(BK.CAPS)) { if (k === 'heart' && S.hearts >= S.maxHearts) continue; list.push(k); tot += BK.CAPS[k].w; } let v = rnd(S) * tot; for (const k of list) { v -= BK.CAPS[k].w; if (v <= 0) return k; } return list[0]; }
  // 공과 직사각형: 겹치면 { nx, ny, pen } (밀어내는 방향)
  function circRect(b, rx, ry, rw, rh) { const qx = cl(b.x, rx, rx + rw), qy = cl(b.y, ry, ry + rh), dx = b.x - qx, dy = b.y - qy, d2 = dx * dx + dy * dy; if (d2 > R * R) return null;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); return { nx: dx / d, ny: dy / d, pen: R - d, d2 }; }
    const dl = b.x - rx, dr = rx + rw - b.x, dt = b.y - ry, db = ry + rh - b.y, m = Math.min(dl, dr, dt, db);
    if (m === dt) return { nx: 0, ny: -1, pen: R + m, d2: 0 }; if (m === db) return { nx: 0, ny: 1, pen: R + m, d2: 0 }; if (m === dl) return { nx: -1, ny: 0, pen: R + m, d2: 0 }; return { nx: 1, ny: 0, pen: R + m, d2: 0 }; }
  function bounce(b, h) { const dot = b.vx * h.nx + b.vy * h.ny; if (dot < 0) { b.vx -= 2 * dot * h.nx; b.vy -= 2 * dot * h.ny; } b.x += h.nx * h.pen; b.y += h.ny * h.pen; }
  function moveBall(S, b, h) { b.x += b.vx * h; b.y += b.vy * h; let bounced = false;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); bounced = true; } else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); bounced = true; }
    if (b.y < TOP + R) { b.y = TOP + R; b.vy = Math.abs(b.vy); bounced = true; }
    const pw = pwOf(S);
    if (b.vy > 0 && b.y + R >= S.PY - hAt(S, (b.x - S.px) / (pw / 2)) && b.y - R <= S.PY + PH && b.x >= S.px - pw / 2 - R * .6 && b.x <= S.px + pw / 2 + R * .6) { const off = cl((b.x - S.px) / (pw / 2), -1, 1), top = hAt(S, off), a = cl(off - plMix(S, off, 'd') * .05, -1.1, 1.1), sp = Math.hypot(b.vx, b.vy); b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; b.y = S.PY - top - R; S.combo = 0; ev(S, 'paddle', { x: b.x }); bounced = true; }
    const pierce = S.tm.pierce > 0;
    if (hitObs(S, b)) bounced = true;
    // 벽돌
    const c0 = Math.floor((b.x - R - MX) / BW), c1 = Math.floor((b.x + R - MX) / BW), r0 = Math.floor((b.y - R - S.by0) / BH), r1 = Math.floor((b.y + R - S.by0) / BH); let best = null, bc = 0, br0 = 0;
    for (let r = Math.max(0, r0); r <= Math.min(S.br.length - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) { if (!S.br[r][c]) continue; const hit = circRect(b, MX + c * BW, S.by0 + r * BH, BW, BH); if (!hit) continue;
      if (pierce) { const key = r * 16 + c; if (S.t - (b.pk[key] || -9) > .3) { b.pk[key] = S.t; dmgBrick(S, r, c, 1); } } else if (!best || hit.d2 < best.d2) { best = hit; bc = c; br0 = r; } }
    if (best) { dmgBrick(S, br0, bc, 1); bounce(b, best); bounced = true; }
    // 굴착기
    const bs = S.boss; if (bs && bs.hp > 0) { const hit = circRect(b, bs.x - bs.w / 2, bs.y, bs.w, bs.h); if (hit && S.t - b.bt > .25) { b.bt = S.t; hurtBoss(S, pierce ? 3 : 1); if (!pierce) bounce(b, hit); bounced = true; } }
    if (bounced) { // 너무 옆으로만 가면 위아래로 돌려 준다 + 속도 맞춤
      const sp = spOf(S), minv = .3 * sp; if (Math.abs(b.vy) < minv) { b.vy = (b.vy < 0 || b.vy === 0 ? -1 : 1) * minv; } const k = sp / Math.hypot(b.vx, b.vy); b.vx *= k; b.vy *= k; if (best || pierce) ev(S, 'bounce'); } }
  function hurtBoss(S, d) { const bs = S.boss; bs.hp -= d; bs.hurtT = .25; S.combo++; S.score += 150 * d; ev(S, 'bossHit', { x: bs.x, y: bs.y + bs.h / 2, hp: bs.hp, max: bs.max });
    if (bs.hp <= 0) { bs.hp = 0; S.score += 3000; ev(S, 'bossDie', { x: bs.x, y: bs.y + bs.h / 2 }); } }
  function loseBall(S) { S.hearts--; S.lost++; S.combo = 0; ev(S, 'lose'); S.tm.wide = S.tm.pierce = S.tm.slow = S.tm.light = 0;
    if (S.hearts <= 0) { S.state = 'dead'; ev(S, 'dead'); return; } S.balls = [{ x: S.px, y: S.PY - R - 1, vx: 0, vy: 0, att: true, pk: {}, bt: 0 }]; S.readyT = 0; }
  function catchCap(S, k) { const c = BK.CAPS[k]; ev(S, 'cap', { cap: k });
    if (k === 'wide') S.tm.wide = 12; else if (k === 'pierce') S.tm.pierce = 8; else if (k === 'slow') S.tm.slow = 9; else if (k === 'light') S.tm.light = 10; else if (k === 'heart') S.hearts = Math.min(S.maxHearts, S.hearts + 1);
    else if (k === 'multi') { const src = S.balls.find(b => !b.att); if (src && S.balls.length < 6) { const sp = Math.hypot(src.vx, src.vy), a0 = Math.atan2(src.vx, -src.vy); for (const da of [.4, -.4]) { const a = a0 + da; S.balls.push({ x: src.x, y: src.y, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, att: false, pk: {}, bt: 0 }); } } }
    if (k !== 'heart' && k !== 'gem') S.score += 100; }
  BK.step = function (S, inp, dt) { if (S.state !== 'play') return; inp = inp || {}; S.t += dt; for (const k in S.tm) if (S.tm[k] > 0) S.tm[k] = Math.max(0, S.tm[k] - dt);
    const pw = pwOf(S); if (inp.x != null) S.px += cl(inp.x - S.px, -1100 * dt, 1100 * dt); else if (inp.mx) S.px += inp.mx * 520 * dt; S.px = cl(S.px, pw / 2 + 2, W - pw / 2 - 2);
    const att = S.balls.some(b => b.att); if (att) { S.readyT += dt; for (const b of S.balls) if (b.att) { b.x = S.px; b.y = S.PY - hAt(S, 0) - R - 1; } if (inp.launch || S.readyT > 2.5) launch(S); }
    stepPlate(S, dt); stepObs(S, dt);
    // 마지막 몇 개가 오래 안 깨지면 한별이 빛줄기로 하나를 도와준다(아이가 지루해하지 않게)
    if (!att) S.idle += dt; if (!S.boss && S.left > 0 && S.left <= 4 && S.idle > 14) { S.idle = 6; out: for (let r = S.br.length - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) if (S.br[r][c]) { ev(S, 'aid', { x: MX + c * BW + BW / 2, y: S.by0 + r * BH + BH / 2 }); dmgBrick(S, r, c, 1); break out; } }
    const sp = spOf(S); for (const b of S.balls) if (!b.att) { const k = sp / (Math.hypot(b.vx, b.vy) || 1); b.vx *= k; b.vy *= k; }
    const n = 4, h = dt / n; for (let i = 0; i < n; i++) for (const b of S.balls) if (!b.att) moveBall(S, b, h);
    // 보스
    const bs = S.boss; if (bs && bs.hp > 0) { bs.t += dt; bs.hurtT = Math.max(0, bs.hurtT - dt); const half = bs.hp < bs.max / 2; bs.ph += dt * .9 * S.L.spd * (half ? 1.5 : 1); bs.x = W / 2 + Math.sin(bs.ph) * (W / 2 - bs.w / 2 - 16);
      bs.rockT -= dt; if (bs.rockT <= 0) { bs.rockT = (half ? 2.6 : 4.2) / Math.sqrt(S.L.spd); S.rocks.push({ x: bs.x, y: bs.y + bs.h, vy: 105 }); if (half) S.rocks.push({ x: cl(bs.x + (rnd(S) < .5 ? -50 : 50), 14, W - 14), y: bs.y + bs.h, vy: 95 }); ev(S, 'bossRock'); } }
    // 낙석
    for (const r of S.rocks) { r.y += r.vy * dt; if (!r.dead && r.y + 9 >= S.PY && r.y - 9 <= S.PY + PH && Math.abs(r.x - S.px) <= pw / 2 + 6) { r.dead = true; S.tm.shrink = 6; ev(S, 'hurt', { x: r.x }); if (S.L.hit) { S.hearts--; S.lost++; if (S.hearts <= 0) { S.state = 'dead'; ev(S, 'dead'); } } } if (r.y > S.H + 12) r.dead = true; }
    S.rocks = S.rocks.filter(r => !r.dead);
    // 캡슐
    for (const c of S.caps) { c.y += c.vy * dt; if (!c.dead && c.y + 8 >= S.PY && c.y - 8 <= S.PY + PH && Math.abs(c.x - S.px) <= pw / 2 + 8) { c.dead = true; if (c.k === 'gem') { S.gemsGot++; S.score += 200; ev(S, 'gem', { x: c.x, y: S.PY }); } else catchCap(S, c.k); } if (c.y > S.H + 12) { c.dead = true; if (c.k === 'gem') ev(S, 'gemMiss'); } }
    S.caps = S.caps.filter(c => !c.dead);
    // 빛줄
    if (S.tm.light > 0) { S.shotT -= dt; if (S.shotT <= 0) { S.shotT = .38; for (const s of [-.4, .4]) S.shots.push({ x: S.px + s * pw, y: S.PY - 4 }); ev(S, 'shoot'); } }
    for (const s of S.shots) { s.y -= 520 * dt; const r = Math.floor((s.y - S.by0) / BH), c = Math.floor((s.x - MX) / BW);
      if (r >= 0 && r < S.br.length && c >= 0 && c < COLS && S.br[r][c]) { dmgBrick(S, r, c, 1); s.dead = true; }
      else if (bs && bs.hp > 0 && s.y <= bs.y + bs.h && s.y >= bs.y && Math.abs(s.x - bs.x) <= bs.w / 2) { hurtBoss(S, 1); s.dead = true; } if (s.y < TOP) s.dead = true; }
    S.shots = S.shots.filter(s => !s.dead);
    // 공을 놓침
    if (S.state === 'play') { S.balls = S.balls.filter(b => b.att || b.y < S.H + R * 2); if (!S.balls.length) loseBall(S); }
    // 판 끝
    if (S.state === 'play' && (S.boss ? S.boss.hp <= 0 : S.left <= 0)) { const last = S.ri + 1 >= S.C.rounds.length, mur = S.C.rounds[S.ri].mur; if (mur) S.murs.push(mur); ev(S, 'clear', { last, mur }); S.state = last ? 'won' : 'clear'; S.score += 500 + S.hearts * 100; S.rocks = []; S.caps = S.caps.filter(c => c.k === 'gem'); S.shots = []; } };
  BK.finish = function (S, had) { const got = new Set(had || []), won = S.state === 'won', ok = { clear: won, safe: won && S.lost === 0, gems: won && S.gemsGot >= S.gemsAll };
    const fresh = BK.STARS.filter(s => ok[s.id] && !got.has(s.id)).map(s => s.id); return { won, ok, fresh, stars: [...got, ...fresh] }; };

  // ════════════ 검사용 자동 조종 ════════════
  // 내려오는 공이 떨어질 자리를 읽어(벽 튕김 포함) 받침대를 맞추고, 받는 자리를 조금씩 바꿔 공의 각을 다르게 한다
  BK.bot = function (S) { const mov = S.balls.filter(b => !b.att); let tx = S.px;
    if (mov.length) { const down = mov.filter(b => b.vy > 0).sort((a, b) => b.y - a.y)[0] || mov.sort((a, b) => b.y - a.y)[0]; let x = down.x;
      if (down.vy > 0) { const tt = (S.PY - R - down.y) / down.vy; x = down.x + down.vx * tt; const Lw = W - 2 * R, m = (((x - R) % (2 * Lw)) + 2 * Lw) % (2 * Lw); x = R + (m > Lw ? 2 * Lw - m : m); }
      tx = x + Math.sin(S.t * 1.7) * pwOf(S) * .32; }
    return { x: tx, launch: true }; };
})();
