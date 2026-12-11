// special.js — 특별 작전 「빛의 훈장」(2026-12): 시즌 2와 3 사이의 1인용 액션 슈팅.
// 진영마다 3장, 장마다 횡스크롤(걸어서 싸움) → 종스크롤(날아서 싸움) → 보스. 지금은 개척단 3장.
// 캐릭터(대장 한별 / 견습 지휘관)를 골라 임무를 깨고, 훈장과 광석을 모아 능력을 강화한다.
// 이 파일은 계산만 한다(DOM 없음). 그리기·입력은 src/ui/special.js. 화면은 논리 크기 480×270, 좌표 y는 아래로.
// 둘이 하기와 무관하고 게임 상태를 저장하지 않으므로 결정성은 검사용(시드 난수)으로만 지킨다.
(function () {
  const W = 480, H = 270, GY = 230, GRAV = 900;
  const SP = RTS.SP = { W, H, GY };

  // ════════════ 캐릭터·강화 ════════════
  SP.CHARS = {
    hanbyeol: { name: '대장 한별', faction: 'pioneers', blurb: '빛을 두른 개척단 대장. 빠른 빛 소총, 꿰뚫는 저격, 공중에 떠 있는 짧은 비행', hp: 6, speed: 118, jump: 345, air: 'hover',
      wpn: { name: '빛 소총', int: .15, dmg: 1, spd: 440 }, sp: { kind: 'snipe', name: '빛 저격', cd: 6, dmg: 14 }, badge: { name: '빛의 날개', text: '짧은 비행이 두 배로 길어지고, 날아서 싸울 때 총알이 적을 꿰뚫는다' } },
    cadet: { name: '견습 지휘관', faction: 'pioneers', blurb: '바로 나. 처음 나가는 실전. 퍼지는 블래스터와 둘레를 쓸어 내는 빛 폭탄, 2단 점프. 모은 빛(계급)만큼 강해진다', hp: 5, speed: 112, jump: 340, air: 'double',
      wpn: { name: '훈련용 블래스터', int: .2, dmg: 1, spd: 400 }, sp: { kind: 'bomb', name: '빛 폭탄', cd: 8, dmg: 9, r: 95 }, badge: { name: '빛의 가호', text: '구간마다 첫 공격 한 번을 빛 방패가 막아 준다' } },
  };
  SP.UPS = [
    { id: 'pow', name: '무기 위력', max: 3, text: ['위력 +35%', '위력 +70% (견습: 3갈래)', '위력 +105%'] },
    { id: 'rate', name: '연사 속도', max: 3, text: ['연사 +15%', '연사 +30%', '연사 +45%'] },
    { id: 'hp', name: '체력', max: 3, text: ['체력 +1', '체력 +2', '체력 +3'] },
    { id: 'sp', name: '특수기', max: 3, text: ['충전 -15%·위력 +30%', '충전 -28%·위력 +60%', '충전 -39%·위력 +90%'] },
    { id: 'move', name: '움직임', max: 2, text: ['속도·점프 +8%', '속도·점프 +16%'] }];
  SP.COST = [120, 260, 450];
  // 실제 능력치: 캐릭터 + 강화 + (견습 지휘관) 빛 계급 + 특별 훈장
  SP.stats = function (cid, up, o) { const c = SP.CHARS[cid], u = up || {}, L = k => u[k] || 0, rank = (o && o.rank) || 0, badge = !!(o && o.badge);
    const st = { hp: c.hp + L('hp'), speed: c.speed * (1 + .08 * L('move')), jump: c.jump * (1 + .04 * L('move')), air: c.air, hover: (.6 + .15 * L('move')) * (badge && cid === 'hanbyeol' ? 2 : 1),
      int: c.wpn.int * Math.pow(.85, L('rate')), dmg: c.wpn.dmg * (1 + .35 * L('pow')), spd: c.wpn.spd, spread: cid === 'cadet' && L('pow') >= 2 ? 3 : 1,
      sp: c.sp.kind, spCd: c.sp.cd * Math.pow(.85, L('sp')), spDmg: c.sp.dmg * (1 + .3 * L('sp')), spR: c.sp.r || 0, pierce: badge && cid === 'hanbyeol', aegis: badge && cid === 'cadet', rank };
    if (cid === 'cadet') { st.hp += (rank >= 2 ? 1 : 0) + (rank >= 4 ? 1 : 0); st.spCd *= 1 - .04 * Math.min(6, rank); }
    return st; };

  // ════════════ 적 ════════════
  // hp, 닿으면 피해(touch), 처치 광석(ore), 크기(w,h)
  SP.FOES = {
    soldier: { name: '잿빛 병사', hp: 3, w: 14, h: 22, ore: 8 }, crawler: { name: '잿빛 갑충', hp: 2, w: 16, h: 10, ore: 6, touch: true }, drone: { name: '잿빛 드론', hp: 2, w: 16, h: 12, ore: 8, fly: true },
    turret: { name: '잿빛 포탑', hp: 6, w: 18, h: 16, ore: 12 }, heavy: { name: '잿빛 중장병', hp: 12, w: 20, h: 26, ore: 20, touch: true },
    fighter: { name: '잿빛 비행정', hp: 2, w: 16, h: 14, ore: 6 }, bomber: { name: '잿빛 폭격기', hp: 9, w: 34, h: 20, ore: 20 }, mine: { name: '잿빛 기뢰', hp: 3, w: 14, h: 14, ore: 6, touch: true }, pod: { name: '잿빛 포대', hp: 5, w: 18, h: 18, ore: 10 },
    cage: { name: '갇힌 광부', hp: 3, w: 18, h: 20, ore: 0, cage: true },
    driller: { name: '잿빛 굴착기', hp: 150, w: 74, h: 50, ore: 150, boss: true, touch: true }, train: { name: '잿빛 포격 열차', hp: 200, w: 96, h: 70, ore: 200, boss: true, touch: true },
    guardian: { name: '잿빛 수호자', hp: 220, w: 80, h: 64, ore: 250, boss: true, touch: true } };
  SP.LEVELS = { easy: { name: '쉬움', hp: .75, bs: .85, rate: .8 }, normal: { name: '보통', hp: 1, bs: 1, rate: 1 }, hard: { name: '어려움', hp: 1.3, bs: 1.15, rate: 1.2 } };

  // ════════════ 장(개척단 3장) ════════════
  // side: ground [[x0,x1,y]](사이는 구덩이), plats [[x,y,w]](위에서만 밟음), foes [[x,종류,y?]], cages [[x,y]], ore [[x,y]]
  // vert: len(올라갈 거리), speed, waves [{d, type, n, pat, x}]
  // boss: arena 'side'|'vert', boss 종류
  const g = (x0, x1, y) => [x0, x1, y || GY];
  SP.CHAPTERS = { pioneers: [
    { id: 'p1', title: '1장 · 잿빛 광산', blurb: '광산 깊은 곳의 잿빛 잔재가 굴착기를 홀려 광부들을 가뒀다. 갱도를 뚫고 들어가 광부를 구하고, 수직 갱도를 날아올라 굴착기를 멈춰라.', medalOre: 0,
      secs: [
        { mode: 'side', theme: 'mine', name: '갱도 돌파', len: 3000, locks: [900, 1900], ground: [g(0, 700), g(760, 1300), g(1300, 1700, 200), g(1760, 2300), g(2360, 3000)],
          plats: [[400, 180, 80], [880, 170, 80], [1480, 150, 70], [1950, 170, 80], [2580, 175, 80]],
          foes: [[520, 'soldier'], [640, 'crawler'], [820, 'soldier'], [990, 'drone', 120], [1120, 'turret'], [1250, 'soldier'], [1400, 'crawler'], [1560, 'soldier'], [1640, 'drone', 110], [1820, 'heavy'], [2000, 'soldier'], [2100, 'drone', 130],
            [2240, 'turret'], [2420, 'crawler'], [2480, 'crawler'], [2650, 'soldier'], [2760, 'heavy'], [2860, 'drone', 120]],
          cages: [[430, 180], [1500, 150], [2610, 175]], ore: [[300, 200], [600, 200], [910, 140], [1180, 200], [1620, 170], [2050, 200], [2330, 160], [2900, 200]],
          say: [['대장 한별', '견습 지휘관, 첫 실전이다. 무서우면 내 뒤에 서라.'], ['기술병 미르', '광부 세 분이 잿빛 우리에 갇혀 있어요! 우리를 쏘면 열려요.']] },
        { mode: 'vert', theme: 'shaft', name: '수직 갱도 탈출', len: 2400, speed: 55,
          waves: [{ d: 100, type: 'fighter', n: 4, pat: 'line' }, { d: 380, type: 'fighter', n: 5, pat: 'v' }, { d: 640, type: 'mine', n: 4, pat: 'rain' }, { d: 900, type: 'pod', n: 2, pat: 'sides' }, { d: 1100, type: 'fighter', n: 6, pat: 'sine' },
            { d: 1400, type: 'bomber', n: 1, pat: 'mid' }, { d: 1650, type: 'mine', n: 5, pat: 'rain' }, { d: 1850, type: 'fighter', n: 6, pat: 'v' }, { d: 2100, type: 'pod', n: 2, pat: 'sides' }],
          say: [['기술병 미르', '갱도가 무너져요! 등짐 추진기로 위로 날아올라요!']] },
        { mode: 'boss', arena: 'side', theme: 'mine', name: '잿빛 굴착기', boss: 'driller', plats: [[70, 160, 80], [330, 160, 80]],
          say: [['잿빛 굴착기', '…파낸다… 더 깊이… 모두 내 것…'], ['대장 한별', '욕심에 홀렸구나. 돌진할 때는 뛰어넘어라!']] }] },
    { id: 'p2', title: '2장 · 협곡 열차', blurb: '잿빛에 홀린 화물 열차가 광석을 싣고 협곡을 폭주한다. 열차 지붕을 건너 갇힌 기관사들을 구하고, 협곡 하늘에서 드론 떼를 뚫은 뒤 포격 기관차를 멈춰라.', medalOre: 0,
      secs: [
        { mode: 'side', theme: 'train', name: '열차 지붕', len: 3200, locks: [1000, 2250], ground: [g(0, 560, 220), g(610, 1180, 210), g(1230, 1800, 220), g(1850, 2420, 205), g(2470, 3200, 220)],
          plats: [[300, 165, 70], [820, 160, 80], [1500, 165, 70], [2100, 155, 80], [2750, 165, 80]],
          foes: [[420, 'soldier'], [520, 'drone', 110], [700, 'turret'], [880, 'soldier'], [1000, 'crawler'], [1100, 'drone', 120], [1300, 'heavy'], [1450, 'soldier'], [1600, 'drone', 100], [1700, 'turret'],
            [1900, 'soldier'], [2000, 'crawler'], [2050, 'crawler'], [2250, 'heavy'], [2380, 'drone', 120], [2550, 'soldier'], [2680, 'turret'], [2850, 'heavy'], [3000, 'drone', 110], [3080, 'soldier']],
          cages: [[330, 165], [1530, 165], [2780, 165]], ore: [[200, 190], [650, 160], [1050, 180], [1350, 150], [1950, 170], [2300, 150], [2600, 190], [3100, 190]],
          say: [['대장 한별', '열차 칸 사이는 뛰어서 건넌다. 떨어지면 다친다.'], ['기술병 미르', '기관사님들이 칸마다 갇혀 있어요!']] },
        { mode: 'vert', theme: 'canyon', name: '협곡 하늘', len: 2700, speed: 62,
          waves: [{ d: 80, type: 'fighter', n: 5, pat: 'sine' }, { d: 330, type: 'fighter', n: 6, pat: 'v' }, { d: 560, type: 'bomber', n: 1, pat: 'mid' }, { d: 820, type: 'pod', n: 2, pat: 'sides' }, { d: 1000, type: 'mine', n: 6, pat: 'rain' },
            { d: 1250, type: 'fighter', n: 7, pat: 'line' }, { d: 1500, type: 'bomber', n: 2, pat: 'pair' }, { d: 1800, type: 'fighter', n: 6, pat: 'sine' }, { d: 2050, type: 'pod', n: 3, pat: 'sides' }, { d: 2300, type: 'mine', n: 6, pat: 'rain' }],
          say: [['기술병 미르', '드론 떼가 기관차를 지켜요. 하늘로 돌아서 앞질러요!']] },
        { mode: 'boss', arena: 'side', theme: 'train', name: '잿빛 포격 열차', boss: 'train', plats: [[60, 150, 80], [220, 140, 70]],
          say: [['잿빛 포격 열차', '…멈추지 않는다… 더 빨리… 더 빨리…'], ['대장 한별', '조급함에 홀렸군. 포탄이 떨어질 자리를 보고 피해라!']] }] },
    { id: 'p3', title: '3장 · 잿빛 하늘 요새', blurb: '회색 대지 하늘 높이 잿빛 잔재가 모여 요새를 만들었다. 구름 위로 날아올라 요새에 들어가 갇힌 정찰병을 구하고, 요새의 심장 잿빛 수호자를 무너뜨려라.', medalOre: 0,
      secs: [
        { mode: 'vert', theme: 'sky', name: '구름 위로', len: 2600, speed: 60,
          waves: [{ d: 80, type: 'fighter', n: 6, pat: 'v' }, { d: 300, type: 'mine', n: 5, pat: 'rain' }, { d: 520, type: 'bomber', n: 1, pat: 'mid' }, { d: 760, type: 'fighter', n: 7, pat: 'sine' }, { d: 1000, type: 'pod', n: 3, pat: 'sides' },
            { d: 1250, type: 'bomber', n: 2, pat: 'pair' }, { d: 1550, type: 'fighter', n: 8, pat: 'line' }, { d: 1800, type: 'mine', n: 7, pat: 'rain' }, { d: 2050, type: 'fighter', n: 7, pat: 'v' }, { d: 2250, type: 'bomber', n: 2, pat: 'pair' }],
          say: [['대장 한별', '저 구름 위다. 함께 간다, 견습 지휘관.']] },
        { mode: 'side', theme: 'fortress', name: '요새 안', len: 3200, locks: [900, 2100], ground: [g(0, 600), g(660, 1150, 215), g(1210, 1700), g(1760, 2250, 210), g(2310, 2700), g(2760, 3200, 215)],
          plats: [[350, 175, 70], [900, 160, 80], [1450, 170, 70], [2000, 150, 80], [2500, 170, 70], [2950, 160, 80]],
          foes: [[420, 'soldier'], [520, 'turret'], [700, 'heavy'], [850, 'drone', 110], [960, 'soldier'], [1080, 'crawler'], [1250, 'turret'], [1350, 'soldier'], [1500, 'drone', 120], [1620, 'heavy'], [1800, 'soldier'],
            [1900, 'drone', 100], [2050, 'turret'], [2200, 'crawler'], [2240, 'crawler'], [2400, 'heavy'], [2550, 'soldier'], [2650, 'drone', 110], [2850, 'turret'], [2950, 'heavy'], [3100, 'soldier']],
          cages: [[380, 175], [1480, 170], [2980, 160]], ore: [[250, 200], [700, 180], [1150, 150], [1600, 200], [2150, 150], [2600, 200], [3050, 140]],
          say: [['기술병 미르', '요새 안에 우리 정찰병들이 갇혀 있대요!'], ['대장 한별', '모두 데리고 나간다. 하나도 두고 가지 않는다.']] },
        { mode: 'boss', arena: 'vert', theme: 'sky', name: '잿빛 수호자', boss: 'guardian',
          say: [['잿빛 수호자', '…빛을 가진 자… 너도 결국 혼자가 될 것이다…'], ['견습 지휘관', '나는 혼자가 아니야!'], ['대장 한별', '그래. 우리가 함께다. 고리 모양 탄막은 틈으로 빠져나가라!']] }] }] };
  SP.chapter = (fac, i) => (SP.CHAPTERS[fac] || [])[i];
  SP.MEDALS = [{ id: 'clear', name: '작전 완수 훈장', icon: '🎖️', text: '장을 끝까지 깼다' }, { id: 'rescue', name: '구조 훈장', icon: '🤝', text: '갇힌 동료 셋을 모두 구했다' },
    { id: 'brave', name: '용맹 훈장', icon: '⭐', text: '한 번도 쓰러지지 않고 깼다' }, { id: 'clean', name: '섬멸 훈장', icon: '💥', text: '적을 80% 넘게 물리쳤다' }];
  SP.BONUS = { clear: [150, 200, 260], medal: 80 };

  // ════════════ 판 만들기 ════════════
  // o: { fac, ch(0~2), sec(0~2), cid, up, rank, badge, level, seed, carry({ore,kills,spawned,cages,deaths}) }
  SP.create = function (o) { const C = SP.chapter(o.fac, o.ch), sec = C.secs[o.sec], st = SP.stats(o.cid, o.up, o), L = SP.LEVELS[o.level || 'normal'];
    const S = { o, C, sec, st, L, mode: sec.mode === 'boss' ? sec.arena : sec.mode, boss: sec.mode === 'boss', t: 0, seed: (o.seed >>> 0) || 1, cam: { x: 0 }, dist: 0, state: 'say', sayI: 0,
      p: { x: 60, y: GY - 28, w: 12, h: 28, vx: 0, vy: 0, hp: st.hp, face: 1, ground: true, inv: 1, fire: 0, spT: st.spCd * .5, jumps: 0, hover: 0, safeX: 60, aegis: st.aegis },
      pb: [], eb: [], foes: [], items: [], fx: [], warn: [], ev: [], spawnI: 0, waveI: 0, nextId: 1,
      score: Object.assign({ ore: 0, kills: 0, spawned: 0, cages: 0, deaths: 0, hits: 0 }, o.carry || {}) };
    if (S.mode === 'vert') { S.p.x = W / 2; S.p.y = H - 40; S.p.w = 14; S.p.h = 16; }
    if (sec.mode === 'side') { S.len = sec.len; for (const [x, y] of sec.cages || []) addFoe(S, 'cage', x, y - 20); for (const [x, y] of sec.ore || []) S.items.push({ k: 'ore', x, y, v: 10 }); }
    if (S.boss) { S.len = W; const b = addFoe(S, sec.boss, 0, 0); if (S.mode === 'side') { b.x = W - 110; b.y = GY - b.h; } else { b.x = W / 2 - b.w / 2; b.y = 20; } S.bossE = b; }
    return S; };
  const rnd = S => { S.seed = (S.seed * 1664525 + 1013904223) >>> 0; return S.seed / 4294967296; };
  SP.rnd = rnd;
  function addFoe(S, type, x, y, extra) { const F = SP.FOES[type], e = Object.assign({ id: S.nextId++, type, x, y, w: F.w, h: F.h, hp: F.hp * (F.cage ? 1 : S.L.hp), hpMax: F.hp * (F.cage ? 1 : S.L.hp), t: 0, cd: 1 + rnd(S) * 1.5, vx: 0, vy: 0, x0: x, y0: y, hit: 0 }, extra || {});
    S.foes.push(e); if (!F.cage && !F.boss && !e.summon) S.score.spawned++; return e; }
  const groundAt = (S, x) => { if (S.boss) return GY; for (const s of S.sec.ground || []) if (x >= s[0] && x <= s[1]) return s[2]; return null; };
  const groundUnder = (S, e) => { let best = null; for (const px of [e.x + 2, e.x + e.w - 2]) { const y = groundAt(S, px); if (y != null && (best == null || y < best)) best = y; } return best; };
  SP.groundAt = groundAt;
  const plats = S => S.sec.plats || [];
  const hitBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const shoot = (S, x, y, vx, vy, extra) => S.eb.push(Object.assign({ x, y, vx: vx * S.L.bs, vy: vy * S.L.bs, r: 3, t: 0 }, extra || {}));
  const aim = (S, e, spd, off) => { const p = S.p, cx = e.x + e.w / 2, cy = e.y + e.h / 2, dx = p.x + p.w / 2 - cx, dy = p.y + p.h / 2 - cy, a = Math.atan2(dy, dx) + (off || 0); shoot(S, cx, cy, Math.cos(a) * spd, Math.sin(a) * spd); };
  const fx = (S, k, x, y, extra) => { S.fx.push(Object.assign({ k, x, y, t: 0 }, extra || {})); if (S.fx.length > 140) S.fx.shift(); };
  const ev = (S, k, d) => S.ev.push(Object.assign({ k }, d || {}));

  // ════════════ 한 걸음 ════════════
  // inp: { x(-1~1), y(-1~1), jump(눌림 유지), jumpHit(이번에 누름), sp(이번에 누름) }
  SP.step = function (S, inp, dt) { if (S.state !== 'play') return; S.t += dt; inp = inp || {};
    const p = S.p, st = S.st;
    p.inv = Math.max(0, p.inv - dt); p.fire -= dt; p.spT = Math.max(0, p.spT - dt);
    if (S.mode === 'side') stepSide(S, inp, dt); else stepVert(S, inp, dt);
    // 사격(늘 자동)
    if (p.fire <= 0) { p.fire = st.int; const dirs = st.spread === 3 ? [-.18, 0, .18] : [0];
      let a; if (S.mode === 'vert') a = -Math.PI / 2; else if (inp.y < -.5) { const up = Math.abs(inp.x) > .3 ? -Math.PI / 4 : -Math.PI / 2; a = up === -Math.PI / 2 ? up : (p.face > 0 ? up : Math.PI - up); }
      else { a = p.face > 0 ? 0 : Math.PI; const t = SP.autoAim(S); if (t) a = t; } // 자동 조준: 앞쪽 60° 안의 가장 가까운 적(우리 포함)
      const ox = p.x + p.w / 2 + (S.mode === 'side' ? p.face * 10 : 0), oy = p.y + (S.mode === 'side' ? 11 : 0);
      for (const d of dirs) S.pb.push({ x: ox, y: oy, vx: Math.cos(a + d) * st.spd, vy: Math.sin(a + d) * st.spd, dmg: st.dmg, t: 0, pierce: st.pierce && S.mode === 'vert' ? 3 : 0, hitIds: [] });
      ev(S, 'shot'); }
    if (inp.sp && p.spT <= 0) special(S);
    // 탄
    const camX = S.mode === 'side' ? S.cam.x : 0;
    for (const b of S.pb) { b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; }
    S.pb = S.pb.filter(b => b.t < 1.6 && b.x > camX - 20 && b.x < camX + W + 20 && b.y > -20 && b.y < H + 20 && !b.dead);
    for (const b of S.eb) { b.vy += (b.g || 0) * dt; if (b.home && b.t < b.home) { const a0 = Math.atan2(b.vy, b.vx), a1 = Math.atan2(p.y + 10 - b.y, p.x + 6 - b.x); let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const s = Math.hypot(b.vx, b.vy), a = a0 + Math.max(-2 * dt, Math.min(2 * dt, d)); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; }
    S.eb = S.eb.filter(b => b.t < 7 && b.x > camX - 40 && b.x < camX + W + 40 && b.y > -60 && b.y < H + 30 && !b.dead);
    // 적
    for (const e of S.foes) { if (e.dead) continue; e.t += dt; e.hit = Math.max(0, e.hit - dt); foeAI(S, e, dt); }
    // 내 탄 → 적
    for (const b of S.pb) for (const e of S.foes) { if (e.dead || b.dead || b.hitIds.includes(e.id)) continue; if (b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) { hurt(S, e, b.dmg); b.hitIds.push(e.id); fx(S, 'spark', b.x, b.y); if (b.pierce > 0) b.pierce--; else b.dead = true; } }
    // 적 탄·몸 → 나
    const pb = { x: p.x + 2, y: p.y + 3, w: p.w - 4, h: p.h - 5 };
    for (const b of S.eb) if (!b.dead && b.x + b.r > pb.x && b.x - b.r < pb.x + pb.w && b.y + b.r > pb.y && b.y - b.r < pb.y + pb.h) { b.dead = true; damage(S, 1); }
    for (const e of S.foes) if (!e.dead && SP.FOES[e.type].touch && hitBox(pb, e)) damage(S, 1);
    for (const w of S.warn) { w.t += dt; if (w.k === 'beam' && w.t > w.at && w.t < w.at + w.dur && Math.abs(p.x + p.w / 2 - w.x) < w.w / 2 + 4) damage(S, 1); if (w.k === 'rock' && w.t > w.at && !w.done) { w.done = true; shoot(S, w.x, -10, 0, 320, { r: 9, rock: true, g: 300 }); } }
    S.warn = S.warn.filter(w => w.t < (w.at || 0) + (w.dur || 0) + .2);
    // 아이템
    for (const it of S.items) { if (it.dead) continue; if (it.fall) { it.vy = Math.min(220, (it.vy || -80) + 600 * dt); it.y += it.vy * dt; const gy = S.mode === 'side' ? (groundAt(S, it.x) || 400) : H + 50; if (it.y > gy - 8) { it.y = gy - 8; it.fall = false; } }
      if (S.mode === 'vert') it.y += (S.sec.speed || 0) * .5 * dt;
      if (Math.abs(it.x - (p.x + p.w / 2)) < 14 && Math.abs(it.y - (p.y + p.h / 2)) < 16) { it.dead = true; if (it.k === 'ore') { S.score.ore += it.v; ev(S, 'ore'); } else if (it.k === 'heal') { p.hp = Math.min(st.hp, p.hp + 1); ev(S, 'heal'); } fx(S, 'pick', it.x, it.y, { k2: it.k }); } }
    S.items = S.items.filter(it => !it.dead && it.y < H + 60);
    for (const f of S.fx) f.t += dt; S.fx = S.fx.filter(f => f.t < (f.life || .5));
    S.foes = S.foes.filter(e => !e.dead);
    // 끝
    if (p.hp <= 0) { S.state = 'dead'; S.score.deaths++; ev(S, 'dead'); return; }
    if (S.boss) { if (S.bossE.dead) { S.state = 'won'; S.eb = []; ev(S, 'bossDown'); } }
    else if (S.mode === 'side' && p.x >= S.len - 50) { S.state = 'won'; ev(S, 'secDone'); }
    else if (S.mode === 'vert' && S.dist >= S.sec.len && !S.foes.some(e => !e.dead)) { S.state = 'won'; ev(S, 'secDone'); } };

  SP.autoAim = function (S) { const p = S.p, ox = p.x + p.w / 2, oy = p.y + 11; let best = null, bd = 330;
    for (const e of S.foes) { if (e.dead) continue; const dx = e.x + e.w / 2 - ox, dy = e.y + e.h / 2 - oy, d = Math.hypot(dx, dy); if (d > bd || dx * p.face <= 0) continue; if (Math.abs(Math.atan2(dy, Math.abs(dx))) > (dy > 0 ? 1.3 : 1.05)) continue; bd = d; best = Math.atan2(dy, dx); }
    return best; };
  function damage(S, n) { const p = S.p; if (p.inv > 0) return; if (p.aegis) { p.aegis = false; p.inv = 1; ev(S, 'aegis'); fx(S, 'ring', p.x + 6, p.y + 10, { life: .5 }); return; }
    p.hp -= n; p.inv = 1.6; S.score.hits++; ev(S, 'hurt'); fx(S, 'hurt', p.x + 6, p.y + 10); }
  function hurt(S, e, d) { if (e.dead) return; e.hp -= d; e.hit = .08; if (e.hp > 0) return; e.dead = true; const F = SP.FOES[e.type], cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (F.cage) { S.score.cages++; fx(S, 'free', cx, cy, { life: 1.2 }); ev(S, 'rescue'); S.items.push({ k: 'ore', x: cx, y: cy, v: 30, fall: S.mode === 'side' }); return; }
    if (!F.boss && !e.summon) S.score.kills++; fx(S, F.boss ? 'bigboom' : 'boom', cx, cy, { life: F.boss ? 1.5 : .6, r: Math.max(e.w, e.h) }); ev(S, F.boss ? 'bigboom' : 'boom');
    const n = F.boss ? 10 : 1; for (let i = 0; i < n; i++) S.items.push({ k: 'ore', x: cx + (i - n / 2) * 8, y: cy, v: Math.round(F.ore / n), fall: S.mode === 'side' });
    if (!F.boss && rnd(S) < .06) S.items.push({ k: 'heal', x: cx, y: cy, fall: S.mode === 'side' }); }
  function special(S) { const p = S.p, st = S.st; p.spT = st.spCd; ev(S, 'special', { kind: st.sp });
    if (st.sp === 'snipe') { // 앞쪽(종스크롤은 위쪽) 한 줄을 꿰뚫는다
      const cx = p.x + p.w / 2, cy = p.y + 11; for (const e of S.foes) { if (e.dead) continue; const inLine = S.mode === 'vert' ? (Math.abs(e.x + e.w / 2 - cx) < e.w / 2 + 8 && e.y < p.y) : (Math.abs(e.y + e.h / 2 - cy) < e.h / 2 + 8 && (e.x + e.w / 2 - cx) * p.face > 0); if (inLine) hurt(S, e, st.spDmg); }
      fx(S, 'beam', cx, cy, { dir: S.mode === 'vert' ? 'up' : (p.face > 0 ? 'right' : 'left'), life: .35 }); }
    else { const cx = p.x + p.w / 2, cy = p.y + p.h / 2; for (const e of S.foes) if (!e.dead && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < st.spR + e.w / 2) hurt(S, e, st.spDmg);
      for (const b of S.eb) if (Math.hypot(b.x - cx, b.y - cy) < st.spR * 1.2) b.dead = true; fx(S, 'nova', cx, cy, { r: st.spR, life: .45 }); } }

  // ── 횡스크롤: 달리기·점프(짧은 비행/2단)·구덩이·발판 ──
  function stepSide(S, inp, dt) { const p = S.p, st = S.st, prevB = p.y + p.h;
    p.vx = (inp.x || 0) * st.speed; if (inp.x > .2) p.face = 1; else if (inp.x < -.2) p.face = -1;
    else { let nd = 260, nf = 0; for (const e of S.foes) { if (e.dead || SP.FOES[e.type].cage) continue; const d = Math.abs(e.x + e.w / 2 - p.x - p.w / 2); if (d < nd && d > 6) { nd = d; nf = Math.sign(e.x + e.w / 2 - p.x - p.w / 2); } } if (nf) p.face = nf; } // 가만히 있으면 가까운 적 쪽을 본다
    if (inp.jumpHit) { if (p.ground) { p.vy = -st.jump; p.ground = false; p.jumps = 1; p.hover = st.hover; ev(S, 'jump'); } else if (st.air === 'double' && p.jumps < 2) { p.vy = -st.jump * .9; p.jumps = 2; ev(S, 'jump'); fx(S, 'puff', p.x + 6, p.y + p.h); } }
    p.vy += GRAV * dt; if (st.air === 'hover' && inp.jump && !p.ground && p.vy > 0 && p.hover > 0) { p.vy = Math.min(p.vy, 30); p.hover -= dt; if (Math.floor(S.t * 20) % 3 === 0) fx(S, 'jet', p.x + 6, p.y + p.h); }
    // 가로: 높은 땅 턱에 막힘
    let nx = p.x + p.vx * dt; nx = Math.max(S.cam.x + 4, Math.min(S.len - p.w, nx));
    const front = groundAt(S, p.vx > 0 ? nx + p.w : nx); if (front != null && front < prevB - 8) nx = p.x; p.x = nx;
    // 세로
    let ny = p.y + p.vy * dt; p.ground = false; const gy = groundUnder(S, p);
    if (p.vy >= 0) { if (gy != null && prevB <= gy + 2 && ny + p.h >= gy) { ny = gy - p.h; p.vy = 0; p.ground = true; }
      for (const [x, y, w] of plats(S)) if (p.x + p.w > x && p.x < x + w && prevB <= y + 2 && ny + p.h >= y) { ny = y - p.h; p.vy = 0; p.ground = true; } }
    p.y = ny; if (p.ground) { p.jumps = 0; p.hover = st.hover; if (gy != null && p.y + p.h >= gy - 1) p.safeX = p.x; }
    if (p.y > H + 40) { damage(S, 1); p.inv = Math.max(p.inv, 1.3); p.x = Math.max(S.cam.x + 10, p.safeX - 30); const g2 = groundAt(S, p.x + 6); p.y = (g2 != null ? g2 : GY) - p.h - 40; p.vy = 0; ev(S, 'fall'); }
    if (!S.boss) { let lim = S.len - W; const lk = (S.sec.locks || []).find(x => !(S.unlocked || []).includes(x)); // 전투 구역: 화면이 멈추고 적을 다 물리쳐야 다시 흐른다
      if (lk != null && S.cam.x >= lk - 1) { if (S.foes.some(e => !e.dead && !SP.FOES[e.type].cage && e.x < lk + W + 40 && e.x + e.w > S.cam.x - 10)) { lim = lk; if (!S.locked) { S.locked = lk; ev(S, 'lock'); } } else { (S.unlocked = S.unlocked || []).push(lk); S.locked = 0; ev(S, 'unlock'); } }
      if (lk != null) lim = Math.min(lim, lk); p.x = Math.min(p.x, lim + W - p.w - 4);
      S.cam.x = Math.max(S.cam.x, Math.min(lim, p.x - 170)); // 앞으로만
      const sp = S.sec.foes || []; while (S.spawnI < sp.length && sp[S.spawnI][0] <= S.cam.x + W + 30) { const [x, type, y] = sp[S.spawnI++], F = SP.FOES[type]; const gy2 = groundAt(S, x) || GY; addFoe(S, type, x, F.fly ? (y || 120) : gy2 - F.h); } } }

  // ── 종스크롤: 자유 비행, 화면이 위로 흐른다 ──
  function stepVert(S, inp, dt) { const p = S.p, st = S.st, sp = st.speed * 1.35;
    p.x = Math.max(4, Math.min(W - p.w - 4, p.x + (inp.x || 0) * sp * dt)); p.y = Math.max(40, Math.min(H - p.h - 4, p.y + (inp.y || 0) * sp * dt));
    if (inp.jumpHit && !(p.dash > 0) && !(p.dashCd > 0)) { p.dash = .35; p.dashCd = 1.4; p.inv = Math.max(p.inv, .45); ev(S, 'dash'); } // 회피(점프 버튼)
    if (p.dash > 0) { p.dash -= dt; p.x = Math.max(4, Math.min(W - p.w - 4, p.x + (inp.x || 0) * sp * 1.6 * dt)); } p.dashCd = Math.max(0, (p.dashCd || 0) - dt);
    if (S.boss) return; S.dist += S.sec.speed * dt; const wv = S.sec.waves;
    while (S.waveI < wv.length && wv[S.waveI].d <= S.dist) spawnWave(S, wv[S.waveI++]); }
  function spawnWave(S, w) { const n = w.n, add = (x, y, ex) => addFoe(S, w.type, x, y, ex);
    for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : .5;
      if (w.pat === 'line') add(40 + f * (W - 100), -20 - i * 6);
      else if (w.pat === 'v') add(W / 2 - 10 + (i - (n - 1) / 2) * 34, -20 - Math.abs(i - (n - 1) / 2) * 18);
      else if (w.pat === 'sine') add(W / 2 - 8, -20 - i * 26, { amp: 120, ph: i * .4 });
      else if (w.pat === 'rain') add(30 + rnd(S) * (W - 60), -20 - i * 40);
      else if (w.pat === 'sides') add(i % 2 ? W - 60 : 40, -20 - Math.floor(i / 2) * 60);
      else if (w.pat === 'pair') add(i % 2 ? W * .68 : W * .22, -30);
      else add(W / 2 - 17, -30); } }

  // ── 적 행동 ──
  function foeAI(S, e, dt) { const p = S.p, F = SP.FOES[e.type], cx = e.x + e.w / 2, dx = p.x + p.w / 2 - cx, R = S.L.rate; e.cd -= dt * R;
    const onScreen = S.mode === 'side' ? (e.x + e.w > S.cam.x - 10 && e.x < S.cam.x + W + 10) : (e.y + e.h > 0);
    switch (e.type) {
      case 'cage': return;
      case 'soldier': { if (Math.abs(dx) < 300 && Math.abs(dx) > 120) { const nx = e.x + Math.sign(dx) * 42 * dt, g2 = groundAt(S, Math.sign(dx) > 0 ? nx + e.w : nx); if (g2 === e.y + e.h) e.x = nx; } e.face = Math.sign(dx) || 1;
        if (onScreen && e.cd <= 0 && Math.abs(dx) < 320) { e.cd = 1.9; shoot(S, cx + e.face * 8, e.y + 8, e.face * 150, 0); } return; }
      case 'crawler': { if (Math.abs(dx) < 320) { const nx = e.x + Math.sign(dx) * 95 * dt, g2 = groundAt(S, Math.sign(dx) > 0 ? nx + e.w : nx); if (g2 === e.y + e.h) e.x = nx; } return; }
      case 'heavy': { if (Math.abs(dx) < 320 && Math.abs(dx) > 60) { const nx = e.x + Math.sign(dx) * 24 * dt, g2 = groundAt(S, Math.sign(dx) > 0 ? nx + e.w : nx); if (g2 === e.y + e.h) e.x = nx; } e.face = Math.sign(dx) || 1;
        if (onScreen && e.cd <= 0) { e.cd = 2.8; for (const a of [-.25, 0, .25]) shoot(S, cx, e.y + 10, Math.cos(a) * 140 * e.face, Math.sin(a) * 140); } return; }
      case 'drone': { e.y = e.y0 + Math.sin(e.t * 2) * 18; if (Math.abs(dx) > 100) e.x += Math.sign(dx) * 30 * dt; if (onScreen && e.cd <= 0) { e.cd = 2.4; aim(S, e, 130); } return; }
      case 'turret': { if (onScreen && e.cd <= 0) { e.cd = 2.6; e.burst = 3; e.bt = 0; } if (e.burst > 0) { e.bt -= dt; if (e.bt <= 0) { e.bt = .16; e.burst--; aim(S, e, 160); } } return; }
      // 종스크롤
      case 'fighter': { e.y += 72 * dt; if (e.amp) e.x = e.x0 + Math.sin(e.t * 2.2 + e.ph) * e.amp; if (e.cd <= 0 && e.y > 10 && e.y < H * .6) { e.cd = 2.8; if (rnd(S) < .6) aim(S, e, 120); } if (e.y > H + 30) { e.dead = true; e.t = -1; } return; }
      case 'bomber': { if (e.t > 9) e.y += 60 * dt; else e.y = Math.min(e.y + 30 * dt, 50); e.x += Math.sin(e.t * .8) * 40 * dt; if (e.cd <= 0 && e.y > 10) { e.cd = 2.2; for (let i = -2; i <= 2; i++) aim(S, e, 110, i * .22); } if (e.y > H + 30) { e.dead = true; e.t = -1; } return; }
      case 'mine': { e.y += 46 * dt; e.x += Math.sign(dx) * 12 * dt; if (Math.hypot(dx, p.y - e.y) < 42 && !e.armed) e.armed = .5; if (e.armed) { e.armed -= dt; if (e.armed <= 0) { e.dead = true; fx(S, 'boom', cx, e.y + 7, { r: 40, life: .5 }); ev(S, 'boom'); if (Math.hypot(dx, p.y + 8 - e.y) < 40) damage(S, 1); } } if (e.y > H + 30) { e.dead = true; e.t = -1; } return; }
      case 'pod': { e.y += S.sec.speed * .9 * dt; if (e.cd <= 0 && e.y > 0 && e.y < H * .7) { e.cd = 2; aim(S, e, 135); } if (e.y > H + 30) { e.dead = true; e.t = -1; } return; }
      case 'driller': return bossDriller(S, e, dt);
      case 'train': return bossTrain(S, e, dt);
      case 'guardian': return bossGuardian(S, e, dt);
    } }
  // 보스는 체력 절반 아래에서 빨라진다(2단계)
  const phase = e => (e.hp < e.hpMax * .5 ? 1.35 : 1);
  function bossDriller(S, e, dt) { const p = S.p, k = phase(e) * S.L.rate; e.st = e.st || 'aim'; e.stT = (e.stT || 0) + dt * k;
    if (e.st === 'aim') { if (e.cd <= 0) { e.cd = 1.5; for (let i = -1; i <= 1; i++) aim(S, e, 125, i * .22); } if (e.stT > 3.5) { e.st = 'wind'; e.stT = 0; e.dir = p.x < e.x ? -1 : 1; ev(S, 'warn'); } }
    else if (e.st === 'wind') { e.x += Math.sin(e.stT * 60) * .8; if (e.stT > .8) { e.st = 'charge'; e.stT = 0; } }
    else if (e.st === 'charge') { e.x += e.dir * 250 * dt * phase(e); if (e.x < 10 || e.x > W - e.w - 10) { e.x = Math.max(10, Math.min(W - e.w - 10, e.x)); e.st = 'rocks'; e.stT = 0; ev(S, 'boom'); fx(S, 'shake', 0, 0, { life: .4 });
        const n = 4 + (phase(e) > 1 ? 2 : 0); for (let i = 0; i < n; i++) S.warn.push({ k: 'rock', x: 30 + rnd(S) * (W - 60), t: 0, at: .9 + i * .15 }); } }
    else if (e.st === 'rocks') { if (e.stT > 2.2) { e.st = 'aim'; e.stT = 0; e.cd = .4; } }
    e.y = GY - e.h; }
  function bossTrain(S, e, dt) { const p = S.p, k = phase(e) * S.L.rate; e.st = e.st || 'shell'; e.stT = (e.stT || 0) + dt * k; e.x = W - 110 + Math.sin(S.t * 1.5) * 6; e.y = GY - e.h;
    if (e.st === 'shell') { if (e.cd <= 0) { e.cd = 1.2; const tx = p.x + (rnd(S) - .5) * 60, dx = tx - (e.x + 10), tt = 1.3; shoot(S, e.x + 10, e.y + 8, dx / tt, -300 * .5 - 0, { g: 360, r: 5, shell: true }); S.warn.push({ k: 'mark', x: tx, t: 0, at: 0, dur: tt }); } if (e.stT > 5) { e.st = 'missile'; e.stT = 0; } }
    else if (e.st === 'missile') { if (e.cd <= 0) { e.cd = .8; shoot(S, e.x + 30, e.y + 4, -90, -60 - rnd(S) * 40, { home: 3, r: 4, missile: true }); } if (e.stT > 3.5) { e.st = 'drones'; e.stT = 0; } }
    else if (e.st === 'drones') { if (!e.sum) { e.sum = true; for (let i = 0; i < 2; i++) addFoe(S, 'drone', 120 + i * 140, 90 + i * 20, { summon: true }); } if (e.stT > 2.5) { e.st = 'shell'; e.stT = 0; e.sum = false; } } }
  function bossGuardian(S, e, dt) { const p = S.p, k = phase(e) * S.L.rate; e.st = e.st || 'ring'; e.stT = (e.stT || 0) + dt * k; e.x = W / 2 - e.w / 2 + Math.sin(S.t * .7) * 120; e.y = 22 + Math.sin(S.t * 1.3) * 8;
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (e.st === 'ring') { if (e.cd <= 0) { e.cd = 1.8; const n = phase(e) > 1 ? 18 : 12, off = rnd(S) * 6.28; for (let i = 0; i < n; i++) { const a = off + i / n * 6.28; shoot(S, cx, cy, Math.cos(a) * 95, Math.sin(a) * 95); } } if (e.stT > 5) { e.st = 'aim'; e.stT = 0; } }
    else if (e.st === 'aim') { if (e.cd <= 0) { e.cd = 1.1; for (let i = -1; i <= 1; i++) aim(S, e, 130, i * .2); } if (e.stT > 4) { e.st = 'beam'; e.stT = 0; } }
    else if (e.st === 'beam') { if (!e.beamed) { e.beamed = true; const n = phase(e) > 1 ? 2 : 1; for (let i = 0; i < n; i++) S.warn.push({ k: 'beam', x: Math.max(20, Math.min(W - 20, p.x + 7 + (i ? (rnd(S) < .5 ? -90 : 90) : 0))), w: 22, t: 0, at: 1, dur: .8 }); ev(S, 'warn'); }
      if (e.stT > 2.4) { e.st = 'orbs'; e.stT = 0; e.beamed = false; } }
    else if (e.st === 'orbs') { if (!e.orbed) { e.orbed = true; for (let i = 0; i < 3; i++) addFoe(S, 'mine', 60 + i * 170, -10, { summon: true }); } if (e.stT > 2) { e.st = 'ring'; e.stT = 0; e.orbed = false; } } }

  // ════════════ 결과·훈장·보상 ════════════
  // 장을 다 깼을 때: score(장 전체 누적) → 새 훈장, 받을 광석
  SP.finish = function (fac, ch, score, have) { const got = new Set(have || []), out = [];
    const ok = { clear: true, rescue: score.cages >= 3, brave: score.deaths === 0, clean: score.spawned > 0 && score.kills / score.spawned >= .8 };
    for (const m of SP.MEDALS) if (ok[m.id]) { if (!got.has(m.id)) out.push(m.id); got.add(m.id); }
    const ore = score.ore + (SP.BONUS.clear[ch] || 150) + out.length * SP.BONUS.medal; return { medals: [...got], fresh: out, ore, ok }; };
  // 진영의 특별 훈장: 그 진영 3장을 모두 깨면
  SP.badgeOf = (prog, fac) => (SP.CHAPTERS[fac] || []).every(c => prog.ch && prog.ch[c.id] && prog.ch[c.id].medals && prog.ch[c.id].medals.includes('clear'));
  SP.upCost = lv => SP.COST[lv] || Infinity;
  SP.chOpen = (prog, fac, i) => i === 0 || !!(prog.ch && prog.ch[SP.CHAPTERS[fac][i - 1].id] && prog.ch[SP.CHAPTERS[fac][i - 1].id].medals);

  // ════════════ 검사용 자동 조종 ════════════
  // 횡: 오른쪽으로 달리며 구덩이·턱·적 탄 앞에서 뛰고, 발판의 우리(갇힌 동료)를 위해 잠깐 멈춘다. 종: 적 탄을 피해 좌우로, 아래쪽에 머문다. 보스: 피하면서 쏜다
  SP.bot = function (S) { const p = S.p, inp = { x: 0, y: 0, jump: false, jumpHit: false, sp: false };
    const near = S.foes.filter(e => !e.dead && SP.FOES[e.type].cage !== true), danger = S.eb.filter(b => Math.abs(b.x - (p.x + 6)) < 60 && Math.abs(b.y - (p.y + 10)) < 60 && (S.mode === 'side' ? Math.sign(b.vx || 1) !== Math.sign((p.x + 6) - b.x) || true : b.vy > 0));
    if (S.mode === 'side') { inp.x = 1;
      const cage = S.foes.find(e => !e.dead && e.type === 'cage' && Math.abs(e.x - p.x) < 140);
      if (cage) { if (cage.x < p.x - 10) inp.x = -.6; else if (cage.x - p.x < 90) inp.x = 0; }
      const blocking = S.locked && S.foes.find(e => !e.dead && !SP.FOES[e.type].cage && e.x + e.w > S.cam.x - 10); if (blocking && blocking.x < p.x) inp.x = -.5; if (blocking && Math.abs(blocking.x - p.x) < 40 && blocking.y > p.y + 30) inp.x = 1;
      const ahead = p.x + p.w + 16, gHere = groundAt(S, p.x + 6), gA = groundAt(S, ahead);
      if (p.ground && (gA == null || (gHere != null && gA < gHere - 6))) inp.jumpHit = true;
      if (p.ground && S.eb.some(b => !b.g && Math.abs(b.y - (p.y + 12)) < 14 && (b.x - (p.x + 6)) * Math.sign(b.vx) < 0 && Math.abs(b.x - (p.x + 6)) < 55)) inp.jumpHit = true;
      if (S.eb.some(b => b.g && Math.abs(b.x - p.x) < 30 && b.vy > 0)) inp.x = -1;
      if (S.boss) { const b = S.bossE; inp.x = b.st === 'charge' ? 0 : (p.x > 120 ? -1 : (p.x < 60 ? 1 : 0)); if (b.st === 'charge' && Math.abs((b.x + (b.dir > 0 ? b.w : 0)) - p.x) < 70 && p.ground) inp.jumpHit = true; inp.jump = true;
        for (const w of S.warn) if (w.k === 'mark' && Math.abs(w.x - p.x) < 24) inp.x = w.x > p.x ? -1 : 1; p.face = 1; }
      inp.jump = inp.jump || !p.ground; }
    else { let fx2 = 0, fy = 0; for (const b of S.eb) { const dx = p.x + 7 - b.x, dy = p.y + 8 - b.y, d = Math.hypot(dx, dy); if (d < 70) { fx2 += dx / d / d * 900; fy += dy / d / d * 400; } }
      for (const w of S.warn) if (w.k === 'beam' && Math.abs(w.x - p.x - 7) < 40) fx2 += (p.x + 7 > w.x ? 1 : -1) * 3;
      const tgt = S.boss ? S.bossE : near.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (tgt && Math.abs(fx2) < .5) { const d = tgt.x + tgt.w / 2 - p.x - 7; fx2 = Math.abs(d) > 6 ? Math.sign(d) * Math.min(1, Math.abs(d) / 30) : 0; }
      inp.x = Math.max(-1, Math.min(1, fx2)); inp.y = Math.max(-1, Math.min(1, fy + (p.y < H - 70 ? .4 : 0))); if (danger.length > 3) inp.jumpHit = true; }
    if (near.some(e => Math.abs(e.x - p.x) < 200)) inp.sp = true; return inp; };
})();
