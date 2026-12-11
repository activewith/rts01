// special.js — 특별 작전 「빛의 훈장」(2026-12 개편): 사관학교 훈련. 시즌 2와 3 사이의 1인용 놀이.
// 견습 지휘관(플레이어 자신)이 교관 한별에게 훈련을 받는다. 진영마다 3장, 장마다 훈련 코스 2개 + 미로 시험 1개.
// 코스 종류: 사격장(gallery: 잿빛 표적만 탭) · 장애물 달리기(run: 저절로 달리고 탭하면 점프) · 신호 기억(memo: 깜빡인 순서대로 누르기) · 미로(maze: 칸 단위, 열쇠·문·레이저, 갇힌 동료 구하기).
// 조작은 손가락 하나(탭)만 쓴다. 동시에 두 곳을 누를 일이 없다. 반사신경보다 생각으로 푸는 쪽.
// 이 파일은 계산만 한다(DOM 없음). 그리기·입력은 src/ui/special.js. 화면 논리 크기 480×270, y는 아래로.
// 둘이 하기와 무관하고 판을 저장하지 않으므로 결정성은 검사용(시드 난수)으로만 지킨다.
(function () {
  const W = 480, H = 270, GY = 228;
  const SP = RTS.SP = { W, H, GY };

  // ════════════ 강화(광석으로) ════════════
  SP.UPS = [
    { id: 'hp', name: '튼튼한 갑옷', max: 3, text: ['하트 +1', '하트 +2', '하트 +3'] },
    { id: 'calm', name: '침착함', max: 2, text: ['표적이 더 오래 머물고 달리기가 조금 느려진다', '표적이 훨씬 오래 머물고 달리기가 더 느려진다'] },
    { id: 'memo', name: '기억 도우미', max: 3, text: ['신호 다시 보기 +1번', '신호 다시 보기 +2번', '신호 다시 보기 +3번'] },
    { id: 'guide', name: '길잡이', max: 3, text: ['미로 길 보기 +1번', '미로 길 보기 +2번', '미로 길 보기 +3번'] },
    { id: 'magnet', name: '빛 자석', max: 2, text: ['달리기에서 빛 조각을 끌어당긴다', '더 멀리서 끌어당긴다'] }];
  SP.COST = [120, 260, 450];
  SP.upCost = lv => SP.COST[lv] || Infinity;
  // 실제 능력치: 강화 + 빛 계급(성장 수련) + 특별 훈장
  SP.stats = function (up, o) { const u = up || {}, L = k => u[k] || 0, rank = (o && o.rank) || 0;
    return { hearts: 3 + L('hp') + (rank >= 2 ? 1 : 0) + (rank >= 4 ? 1 : 0), calm: L('calm'), replays: 1 + L('memo'), hints: 1 + L('guide'), magnet: [0, 40, 70][L('magnet')], aegis: !!(o && o.badge), rank }; };
  SP.BADGE = { name: '빛의 가호', text: '코스마다 첫 실수 한 번을 빛 방패가 막아 준다' };
  SP.LEVELS = {
    easy: { name: '쉬움', life: 1.3, speed: .86, goal: .8, mem: -1, laserOff: 1 },
    normal: { name: '보통', life: 1, speed: 1, goal: 1, mem: 0, laserOff: 0 },
    hard: { name: '어려움', life: .8, speed: 1.12, goal: 1.2, mem: 1, laserOff: 0, laserFast: true } };
  SP.KINDS = { gallery: { icon: '🎯', name: '사격장' }, run: { icon: '🏃', name: '장애물 달리기' }, memo: { icon: '💡', name: '신호 기억' }, maze: { icon: '🧭', name: '미로 시험' } };

  // ════════════ 장(개척단 3장) ════════════
  SP.CHAPTERS = { pioneers: [
    { id: 't1', title: '1장 · 기초 훈련', friend: '광부', blurb: '사관학교 첫날. 교관 한별에게 사격과 달리기를 배우고, 잿빛 잔재가 숨은 광산 미로에서 갇힌 광부들을 구한다.', mind: '욕심보다 사람이 먼저',
      secs: [
        { kind: 'gallery', theme: 'mine', name: '표적 사격', lvl: 1, time: 45, goal: 14,
          say: [['교관 한별', '견습 지휘관, 사관학교에 온 걸 환영한다. 오늘부터 내가 너의 교관이다.'], ['교관 한별', '회색 잿빛 표적만 눌러라. 파란 개척단 표적은 우리 편이니 누르면 안 된다!']] },
        { kind: 'run', theme: 'mine', name: '갱도 달리기', lvl: 1, len: 4600, speed: 130,
          say: [['기술병 미르', '이번엔 달리기예요! 몸은 저절로 달려요.'], ['기술병 미르', '화면을 톡 누르면 점프! 공중에서 한 번 더 누르면 한 번 더 뛰어요. 빛 조각도 모아요!']] },
        { kind: 'maze', theme: 'mine', name: '광산 미로', cols: 11, rows: 7, doors: 1, lasers: 1, seed: 1101,
          say: [['교관 한별', '첫 시험이다. 잿빛 잔재가 광산을 미로로 바꾸고 광부 세 분을 가뒀다.'], ['교관 한별', '가고 싶은 곳을 누르면 걸어간다. 열쇠로 문을 열고 출구(초록 깃발)로 나가라.'], ['기술병 미르', '광석보다 사람이 먼저예요! 광부님들을 꼭 구해 주세요.']] }] },
    { id: 't2', title: '2장 · 실전 훈련', friend: '기관사', blurb: '잿빛 신호를 읽는 법과 움직이는 표적 맞히기를 배운다. 시험은 협곡 열차 기지 미로. 서두르면 레이저에 막힌다.', mind: '서두르지 말고 기다리기',
      secs: [
        { kind: 'memo', theme: 'canyon', name: '신호 해독', lvl: 1, rounds: [2, 3, 4, 5],
          say: [['기술병 미르', '잿빛 잔재는 빛 신호로 이야기해요.'], ['기술병 미르', '불이 켜지는 순서를 잘 보고, 똑같은 순서로 눌러 주세요!']] },
        { kind: 'gallery', theme: 'train', name: '움직이는 표적', lvl: 2, time: 50, goal: 18,
          say: [['교관 한별', '이번 표적은 움직인다. 금빛 표적은 점수가 세 배다.'], ['교관 한별', '서두르지 마라. 잘 보고 누르는 게 빠른 것이다.']] },
        { kind: 'maze', theme: 'train', name: '열차 기지 미로', cols: 13, rows: 8, doors: 2, lasers: 3, seed: 2203,
          say: [['기술병 미르', '열차 기지에 기관사님 세 분이 갇혔어요!'], ['교관 한별', '레이저는 켜졌다 꺼졌다 한다. 꺼질 때까지 기다렸다 지나가라. 제자리를 누르면 한 걸음 기다린다.']] }] },
    { id: 't3', title: '3장 · 졸업 시험', friend: '정찰병', blurb: '구름 다리를 달리고 잿빛 수호자의 신호를 해독한다. 마지막 시험은 하늘 요새 미로. 혼자가 아니라 함께 나간다.', mind: '나는 혼자가 아니야',
      secs: [
        { kind: 'run', theme: 'sky', name: '구름 다리 달리기', lvl: 2, len: 5400, speed: 145,
          say: [['교관 한별', '졸업 시험이다. 구름 다리는 틈이 넓다. 두 번 뛰기를 잘 써라.']] },
        { kind: 'memo', theme: 'fortress', name: '잿빛 신호 해독', lvl: 2, rounds: [3, 4, 5, 6, 7],
          say: [['잿빛 목소리', '…너도 결국 혼자가 될 것이다…'], ['기술병 미르', '잿빛 수호자의 신호예요! 길어도 침착하게 따라 해요.']] },
        { kind: 'maze', theme: 'fortress', name: '하늘 요새 미로', cols: 15, rows: 9, doors: 2, lasers: 5, seed: 3307,
          say: [['잿빛 목소리', '…빛을 가진 자… 너는 혼자다…'], ['견습 지휘관', '나는 혼자가 아니야!'], ['교관 한별', '그래. 갇힌 정찰병들을 모두 데리고 함께 나가자.']] }] }] };
  SP.chapter = (fac, i) => (SP.CHAPTERS[fac] || [])[i];
  SP.MEDALS = [{ id: 'clear', name: '훈련 완수 훈장', icon: '🎖️', text: '장을 끝까지 마쳤다' }, { id: 'rescue', name: '구조 훈장', icon: '🤝', text: '미로에 갇힌 동료 셋을 모두 구했다' },
    { id: 'brave', name: '용맹 훈장', icon: '⭐', text: '한 번도 다시 하지 않고 마쳤다' }, { id: 'star', name: '우수 훈장', icon: '💯', text: '훈련 점수가 평균 80% 넘었다' }];
  SP.BONUS = { clear: [150, 200, 260], medal: 80 };

  // ════════════ 공통 ════════════
  const rnd = S => { S.seed = (S.seed * 1664525 + 1013904223) >>> 0; return S.seed / 4294967296; };
  SP.rnd = rnd;
  const ev = (S, k, d) => S.ev.push(Object.assign({ k }, d || {}));
  // 실수 한 번: 빛 방패가 있으면 막고, 없으면 하트 -1. 0이면 실패
  function hurt(S, why) { if (S.aegis) { S.aegis = false; ev(S, 'aegis'); return false; } S.hearts--; S.score.mist++; ev(S, 'hurt', { why }); if (S.hearts <= 0) { S.state = 'dead'; S.why = why; ev(S, 'dead'); } return true; }
  const win = S => { if (S.state !== 'play') return; S.state = 'won'; ev(S, 'won'); };

  // o: { fac, ch(0~2), sec(0~2), up, rank, badge, level, seed }
  SP.create = function (o) { const C = SP.chapter(o.fac, o.ch), sec = C.secs[o.sec], st = SP.stats(o.up, o), L = SP.LEVELS[o.level || 'normal'];
    const S = { o, C, sec, kind: sec.kind, st, L, t: 0, seed: (o.seed >>> 0) || 1, state: 'say', sayI: 0, hearts: st.hearts, aegis: st.aegis, ev: [],
      score: { ore: 0, good: 0, total: 0, mist: 0, cages: 0 } };
    INIT[sec.kind](S); return S; };
  SP.step = function (S, inp, dt) { if (S.state !== 'play') return; S.t += dt; STEP[S.kind](S, inp || {}, dt); };
  // 코스 점수 비율(0~1): 우수 훈장에 쓴다
  SP.ratio = S => S.score.total ? Math.min(1, S.score.good / S.score.total) : 1;
  const INIT = {}, STEP = {};

  // ════════════ 사격장 ════════════
  // 상자 뒤 자리에서 표적이 솟아오른다. 잿빛 표적(foe)을 누르면 맞힘, 개척단 표적(ally)을 누르면 실수. 금빛(gold, 2단계)은 3점.
  // 놓친 표적은 벌이 없다(아이용). 목표 수만큼 맞히면 통과, 시간이 끝나거나 하트가 다 떨어지면 실패.
  SP.SLOTS = [[180, 104], [262, 92], [344, 104], [426, 92], [200, 168], [300, 160], [400, 168], [250, 212], [350, 212], [440, 212]];
  INIT.gallery = S => { const c = S.sec; Object.assign(S, { tg: [], next: .8, left: c.time, goal: Math.round(c.goal * S.L.goal), hits: 0, nid: 1 }); };
  STEP.gallery = function (S, inp, dt) { const c = S.sec, lv2 = c.lvl >= 2;
    S.left -= dt; S.next -= dt;
    if (S.next <= 0) { S.next = (lv2 ? .75 : 1) / (S.L.goal > 1 ? 1.1 : 1) * (.8 + rnd(S) * .4);
      const used = new Set(S.tg.map(t => t.slot)), free = SP.SLOTS.map((s, i) => i).filter(i => !used.has(i));
      if (free.length) { const slot = free[Math.floor(rnd(S) * free.length)], [x, y] = SP.SLOTS[slot], r = rnd(S);
        const kind = r < .26 ? 'ally' : lv2 && r > .9 ? 'gold' : 'foe', life = (lv2 ? 1.8 : 2.4) * S.L.life * (1 + .14 * S.st.calm);
        const t = { id: S.nid++, slot, x, y, x0: x, kind, t: 0, life, vx: lv2 && rnd(S) < .55 ? (rnd(S) < .5 ? -1 : 1) * (30 + rnd(S) * 20) : 0, hit: 0 };
        S.tg.push(t); if (kind !== 'ally') S.score.total += kind === 'gold' ? 3 : 1; } }
    for (const t of S.tg) { t.t += dt; if (t.vx) { t.x += t.vx * dt; if (Math.abs(t.x - t.x0) > 26) { t.vx = -t.vx; t.x = t.x0 + Math.sign(t.x - t.x0) * 26; } } if (t.hit) t.hit += dt; }
    S.tg = S.tg.filter(t => (t.hit ? t.hit < .35 : t.t < t.life));
    for (const q of inp.taps || []) { let best = null, bd = 30; // 손가락 넓이를 감안해 넉넉히(반지름 18 + 12)
      for (const t of S.tg) { if (t.hit || t.t < .12) continue; const d = Math.hypot(q.x - t.x, q.y - (t.y - 14)); if (d < bd) { bd = d; best = t; } }
      ev(S, 'shot', { x: q.x, y: q.y, hit: !!best });
      if (!best) continue; best.hit = .001;
      if (best.kind === 'ally') { ev(S, 'ally', { x: best.x, y: best.y }); hurt(S, 'ally'); if (S.state !== 'play') return; }
      else { const v = best.kind === 'gold' ? 3 : 1; S.hits += v; S.score.good += v; S.score.ore += 2 * v; ev(S, 'hit', { x: best.x, y: best.y - 14, gold: best.kind === 'gold' }); } }
    if (S.hits >= S.goal) { S.score.ore += Math.round(Math.max(0, S.left)); win(S); }
    else if (S.left <= 0) { S.left = 0; S.state = 'dead'; S.why = 'time'; S.score.mist++; ev(S, 'dead'); } };

  // ════════════ 장애물 달리기 ════════════
  // 저절로 오른쪽으로 달린다. 탭 = 점프(공중에서 한 번 더 = 두 번 뛰기). 부딪히면 하트 -1(잠깐 무적, 멈추지 않음). 구덩이에 빠지면 하트 -1, 건너편에서 다시.
  // 장애물: crate(낮은 상자) · tall(높은 상자, 2단계: 두 번 뛰기) · bug(굴러오는 잿빛 갑충) · pit(구덩이). 빛 조각(gem)은 점수·광석.
  const RG = 900, JV = 360, JV2 = 320, PW = 18, PH = 34, PX = 96; // 한 번 뛰기: 높이 약 72, 공중 0.8초(아이도 맞추기 쉽게 느릿하게). 두 번 뛰기 약 130
  INIT.run = S => { const c = S.sec, lv2 = c.lvl >= 2, ob = [], gems = [];
    let x = 560; const end = c.len - 360;
    while (x < end) { const r = rnd(S); let w;
      if (r < .3) { ob.push({ k: 'crate', x, w: 24, h: 20 }); gems.push(...arc(x + 12, 3, 70)); w = 24; }
      else if (r < .5) { const pw = lv2 && rnd(S) < .5 ? 120 : 76; ob.push({ k: 'pit', x, w: pw }); gems.push(...arc(x + pw / 2, pw > 100 ? 5 : 3, pw > 100 ? 120 : 80)); w = pw; }
      else if (r < .68) { ob.push({ k: 'bug', x, x0: x, w: 22, h: 14, vx: -38 }); w = 22; }
      else if (r < .82 && lv2) { ob.push({ k: 'tall', x, w: 26, h: 82 }); gems.push(...arc(x + 13, 4, 130)); w = 26; }
      else { for (let i = 0; i < 5; i++) gems.push({ x: x + i * 26, y: GY - 16 }); w = 110; }
      x += w + (lv2 ? 190 : 230) + rnd(S) * (lv2 ? 110 : 140); }
    function arc(cx, n, hgt) { const out = []; for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : .5; out.push({ x: cx + (f - .5) * 70, y: GY - 30 - Math.sin(f * Math.PI) * hgt * .6 }); } return out; }
    Object.assign(S, { ob, gems: gems.map((g, i) => Object.assign(g, { id: i })), cam: 0, p: { x: PX, y: GY - PH, vy: 0, ground: true, jumps: 0, inv: 0, fall: false }, len: c.len,
      speed: c.speed * S.L.speed * (1 - .06 * S.st.calm) });
    S.score.total = S.gems.length; };
  SP.groundAtRun = (S, x) => { for (const o of S.ob) if (o.k === 'pit' && x > o.x + 4 && x < o.x + o.w - 4) return null; return GY; };
  STEP.run = function (S, inp, dt) { const p = S.p; p.inv = Math.max(0, p.inv - dt);
    if (!p.fall) p.x += S.speed * dt;
    if (inp.tap && !p.fall) { if (p.ground) { p.vy = -JV; p.ground = false; p.jumps = 1; ev(S, 'jump'); } else if (p.jumps < 2) { p.vy = -JV2; p.jumps = 2; ev(S, 'jump2'); } }
    p.vy += RG * dt; const ny = p.y + p.vy * dt, under = [p.x + 3, p.x + PW - 3].some(x => SP.groundAtRun(S, x) != null); // 발 한쪽이라도 땅 위면 선다(넉넉하게)
    if (!p.fall && under && p.vy >= 0 && ny + PH >= GY && p.y + PH <= GY + 1) { p.y = GY - PH; p.vy = 0; p.ground = true; p.jumps = 0; }
    else { p.y = ny; p.ground = false; if (!under && p.y + PH > GY + 4) p.fall = true; }
    if (p.fall && p.y > H + 30) { const pit = S.ob.find(o => o.k === 'pit' && p.x + PW > o.x - 10 && p.x < o.x + o.w + 10); p.fall = false; p.x = pit ? pit.x + pit.w + 8 : p.x + 40; p.y = GY - PH - 40; p.vy = 0; p.inv = 1.4;
      ev(S, 'fall'); hurt(S, 'fall'); if (S.state !== 'play') return; }
    for (const o of S.ob) { if (o.k === 'bug' && !o.dead) o.x = o.x - 38 * dt; if (o.k === 'pit' || o.dead) continue;
      if (p.x + PW - 3 > o.x && p.x + 3 < o.x + o.w && p.y + PH - 2 > GY - o.h && p.inv <= 0) { o.dead = true; p.inv = 1.2; ev(S, 'bump', { x: o.x + o.w / 2, y: GY - o.h / 2 }); hurt(S, 'bump'); if (S.state !== 'play') return; } }
    const mg = S.st.magnet, cx = p.x + PW / 2, cy = p.y + PH / 2;
    for (const g of S.gems) { if (g.got) continue; const d = Math.hypot(g.x - cx, g.y - cy);
      if (mg && d < mg + 20) { const k = Math.min(1, dt * 9); g.x += (cx - g.x) * k; g.y += (cy - g.y) * k; }
      if (Math.abs(g.x - cx) < 16 && Math.abs(g.y - cy) < 22) { g.got = true; S.score.good++; S.score.ore += 2; ev(S, 'gem', { x: g.x, y: g.y }); } }
    S.cam = p.x - PX;
    if (p.x >= S.len) { S.score.ore += 20; win(S); } };
  SP.RUN = { PW, PH, PX };

  // ════════════ 신호 기억 ════════════
  // 패드 4개(색 + 모양). 보여 주기 → 따라 누르기. 틀리면 하트 -1, 같은 순서를 다시 보여 준다. '다시 보기'는 정해진 횟수만큼.
  SP.PADS = [{ col: '#ff6a5a', mark: '▲', name: '빨강 세모' }, { col: '#5ab0ff', mark: '●', name: '파랑 동그라미' }, { col: '#ffd34a', mark: '★', name: '노랑 별' }, { col: '#6ad88a', mark: '■', name: '초록 네모' }];
  SP.padRect = i => ({ x: 132 + (i % 2) * 112, y: 44 + Math.floor(i / 2) * 104, w: 100, h: 92 });
  INIT.memo = S => { const lens = S.sec.rounds.map(n => Math.max(2, n + S.L.mem)); const seq = []; while (seq.length < lens[lens.length - 1]) seq.push(Math.floor(rnd(S) * 4));
    Object.assign(S, { lens, seq, round: 0, ph: 'ready', pt: 0, idx: 0, lit: -1, firstTry: true, replays: S.st.replays, on: S.sec.lvl >= 2 ? .44 : .6, off: S.sec.lvl >= 2 ? .16 : .22 });
    S.score.total = lens.length; };
  const memoShow = S => { S.ph = 'show'; S.pt = -.5; S.idx = 0; S.lit = -1; };
  STEP.memo = function (S, inp, dt) { S.pt += dt; const n = S.lens[S.round];
    if (S.ph === 'ready') { if (S.pt > .6) memoShow(S); return; }
    if (S.ph === 'show') { if (S.pt < 0) return; const per = S.on + S.off, i = Math.floor(S.pt / per), on = S.pt - i * per < S.on;
      if (i >= n) { S.ph = 'input'; S.idx = 0; S.lit = -1; ev(S, 'yourTurn'); return; }
      const l = on ? S.seq[i] : -1; if (l !== S.lit && l >= 0) ev(S, 'tone', { pad: l }); S.lit = l; return; }
    if (S.ph === 'ok' || S.ph === 'bad') { if (S.pt > (S.ph === 'ok' ? .9 : 1.1)) { if (S.ph === 'ok') { S.round++; S.firstTry = true; if (S.round >= S.lens.length) { S.score.ore += 10; win(S); return; } } memoShow(S); } return; }
    if (S.ph === 'input') { if (S.litT > 0) { S.litT -= dt; if (S.litT <= 0) S.lit = -1; }
      if (inp.replay && S.replays > 0) { S.replays--; ev(S, 'replay'); memoShow(S); return; }
      let pad = inp.pad; if (pad == null) for (const q of inp.taps || []) for (let i = 0; i < 4; i++) { const r = SP.padRect(i); if (q.x > r.x - 6 && q.x < r.x + r.w + 6 && q.y > r.y - 6 && q.y < r.y + r.h + 6) pad = i; }
      if (pad == null) return; S.lit = pad; S.litT = .25; ev(S, 'tone', { pad });
      if (pad === S.seq[S.idx]) { S.idx++; if (S.idx >= n) { S.ph = 'ok'; S.pt = 0; if (S.firstTry) S.score.good++; S.score.ore += 4 + n; ev(S, 'roundOk', { round: S.round }); } }
      else { S.firstTry = false; S.ph = 'bad'; S.pt = 0; ev(S, 'wrong', { pad, want: S.seq[S.idx] }); hurt(S, 'wrong'); } } };

  // ════════════ 미로 ════════════
  // 칸 미로(벽은 칸 사이). 시작 왼쪽 아래 → 출구 오른쪽 위. 길이 하나뿐인 미로(완전 미로)라 문이 길을 확실히 막는다.
  // 문(색)마다 같은 색 열쇠가 문 앞쪽 구역에 있다. 레이저는 정해진 박자로 켜졌다 꺼진다(걸음 = 한 박자). 켜진 레이저 칸에 들어가거나, 서 있는 칸의 레이저가 켜지면 하트 -1, 한 칸 뒤로.
  // 갇힌 동료 셋은 막다른 곳에 있다(구하기는 선택, 구조 훈장). 빛 구슬은 점수·광석. 출구는 늘 열려 있고, 동료가 남아 있으면 나갈지 묻는다.
  SP.DOOR_COL = ['#ffb43a', '#5ab0ff', '#e070ff'];
  const DIRS = { u: [0, -1, 1], d: [0, 1, 4], l: [-1, 0, 8], r: [1, 0, 2] }; // [dx, dy, 벽 비트]: 1위 2오른 4아래 8왼(비트가 서 있으면 그쪽이 열림)
  SP.DIRS = DIRS;
  function genMaze(cols, rows, seed) { const S = { seed }, open = new Uint8Array(cols * rows), seen = new Uint8Array(cols * rows), st = [0];
    seen[0] = 1; const id = (x, y) => y * cols + x;
    while (st.length) { const c = st[st.length - 1], x = c % cols, y = (c / cols) | 0, nb = [];
      for (const k in DIRS) { const [dx, dy] = DIRS[k], nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[id(nx, ny)]) nb.push(k); }
      if (!nb.length) { st.pop(); continue; }
      const k = nb[Math.floor(rnd(S) * nb.length)], [dx, dy, b] = DIRS[k], n = id(x + dx, y + dy); open[c] |= b; open[n] |= ({ 1: 4, 4: 1, 2: 8, 8: 2 })[b]; seen[n] = 1; st.push(n); }
    return open; }
  SP.canGo = (S, c, k) => { const [dx, dy, b] = DIRS[k], x = c % S.cols, y = (c / S.cols) | 0, nx = x + dx, ny = y + dy; if (!(S.open[c] & b) || nx < 0 || ny < 0 || nx >= S.cols || ny >= S.rows) return -1; return ny * S.cols + nx; };
  // 너비 우선 탐색: 막힌 칸(block)을 피해서 from에서 각 칸까지 거리와 이전 칸
  function bfs(S, from, block) { const n = S.cols * S.rows, dist = new Int32Array(n).fill(-1), prev = new Int32Array(n).fill(-1), q = [from]; dist[from] = 0;
    for (let i = 0; i < q.length; i++) { const c = q[i]; for (const k in DIRS) { const m = SP.canGo(S, c, k); if (m < 0 || dist[m] >= 0 || (block && block(m))) continue; dist[m] = dist[c] + 1; prev[m] = c; q.push(m); } }
    return { dist, prev }; }
  const pathTo = (b, to) => { if (b.dist[to] < 0) return null; const out = []; for (let c = to; c >= 0 && b.dist[c] > 0; c = b.prev[c]) out.push(c); return out.reverse(); };
  SP.mazeBfs = bfs; SP.mazePath = pathTo;
  INIT.maze = S => { const c = S.sec, cols = c.cols, rows = c.rows; S.cols = cols; S.rows = rows;
    S.open = genMaze(cols, rows, (c.seed * 7919 + ({ easy: 1, normal: 2, hard: 3 })[S.o.level || 'normal']) >>> 0);
    const start = (rows - 1) * cols, exit = cols - 1, main = [start].concat(pathTo(bfs(S, start), exit)), deg = c2 => Object.keys(DIRS).filter(k => SP.canGo(S, c2, k) >= 0).length;
    const used = new Set([start, exit]), doors = [], keys = [];
    const fr = c.doors === 1 ? [.5] : c.doors === 2 ? [.36, .7] : [];
    fr.forEach((f, i) => { let at = Math.max(2, Math.min(main.length - 3, Math.round(main.length * f))); while (used.has(main[at]) && at < main.length - 2) at++; doors.push({ cell: main[at], col: i, open: false }); used.add(main[at]); });
    // 열쇠 i: 문 i(과 뒤의 문)를 지나지 않고 갈 수 있고, 가능하면 문 i-1 너머(앞 문을 열어야 갈 수 있는 곳). 길에서 먼 막다른 곳을 고른다
    const onMain = new Set(main);
    doors.forEach((d, i) => { const block = m => doors.slice(i).some(x => x.cell === m), reach = bfs(S, start, block), before = i > 0 ? bfs(S, start, m => doors.slice(i - 1).some(x => x.cell === m)) : null;
      let best = -1, bs = -1; for (let m = 0; m < cols * rows; m++) { if (reach.dist[m] < 0 || used.has(m)) continue; if (before && before.dist[m] >= 0 && m !== start) continue;
        const sc = reach.dist[m] + (deg(m) === 1 ? 6 : 0) + (onMain.has(m) ? -8 : 0); if (sc > bs) { bs = sc; best = m; } }
      if (best < 0) for (let m = 0; m < cols * rows; m++) if (reach.dist[m] >= 0 && !used.has(m)) { best = m; break; }
      keys.push({ cell: best, col: i, got: false }); used.add(best); });
    // 갇힌 동료 셋: 남은 막다른 곳 중 시작에서 먼 곳부터, 서로 떨어지게
    const all = bfs(S, start), ends = []; for (let m = 0; m < cols * rows; m++) if (deg(m) === 1 && !used.has(m)) ends.push(m);
    ends.sort((a, b) => all.dist[b] - all.dist[a]); const cages = [];
    const far = (a, b) => Math.abs(a % cols - b % cols) + Math.abs(((a / cols) | 0) - ((b / cols) | 0));
    for (const m of ends) { if (cages.length >= 3) break; if (cages.every(x => far(x.cell, m) >= 4)) { cages.push({ cell: m, got: false }); used.add(m); } }
    for (const m of ends) { if (cages.length >= 3) break; if (!used.has(m)) { cages.push({ cell: m, got: false }); used.add(m); } }
    for (let m = cols * rows - 1; cages.length < 3 && m > 0; m--) if (!used.has(m)) { cages.push({ cell: m, got: false }); used.add(m); }
    // 레이저: 큰길(main) 위, 문·열쇠·시작·출구 옆이 아닌 곳에 고르게. 박자: 켜짐 on, 꺼짐 off 걸음
    const lasers = [], nl = c.lasers || 0;
    for (let i = 0; i < nl; i++) { let at = Math.round(main.length * (i + 1) / (nl + 1)); const ok = j => j > 1 && j < main.length - 2 && !used.has(main[j]) && !used.has(main[j - 1]) && !used.has(main[j + 1]);
      for (let k = 0; k < 6 && !ok(at); k++) at += k % 2 ? -k : k; if (!ok(at)) continue;
      lasers.push({ cell: main[at], on: S.L.laserFast ? 3 : 2, off: 2 + S.L.laserOff, ph: i }); used.add(main[at]); }
    const orbs = []; for (let m = 0; m < cols * rows; m++) if (!used.has(m) && !onMain.has(m) && rnd(S) < .22) orbs.push({ cell: m, got: false });
    Object.assign(S, { start, exit, main, doors, keys, cages, lasers, orbs, pc: start, prevc: start, turn: 0, walk: [], wt: 0, hintN: S.st.hints, hint: null, hist: [start], atExit: false, moveT: 0 });
    S.score.total = orbs.length; };
  SP.laserOn = (S, l, turn) => ((turn + l.ph) % (l.on + l.off)) < l.on;
  const laserAt = (S, c) => S.lasers.find(l => l.cell === c);
  const doorAt = (S, c) => S.doors.find(d => d.cell === c && !d.open);
  // 한 걸음(k: 'u'|'d'|'l'|'r'|'wait'). 결과: 'ok' | 'wall' | 'door' | 'hurt'
  function mazeMove(S, k) { if (S.state !== 'play') return 'wall';
    let to = S.pc; if (k !== 'wait') { to = SP.canGo(S, S.pc, k); if (to < 0) return 'wall'; const d = doorAt(S, to); if (d) { const key = S.keys.find(q => q.col === d.col); if (!key.got) { ev(S, 'locked', { col: d.col }); return 'door'; } d.open = true; ev(S, 'unlock', { col: d.col }); } }
    S.turn++; const l = laserAt(S, to);
    if (l && SP.laserOn(S, l, S.turn)) { ev(S, 'zap', { cell: to }); hurt(S, 'laser'); if (k === 'wait') { S.pc = S.prevc; } return 'hurt'; } // 서 있던 칸의 레이저가 켜지면 앞 칸으로 밀려난다
    if (to !== S.pc) { S.prevc = S.pc; S.pc = to; S.hist.push(to); if (S.hist.length > 40) S.hist.shift(); S.moveT = 0; ev(S, 'step'); }
    for (const q of S.keys) if (!q.got && q.cell === to) { q.got = true; S.score.ore += 5; ev(S, 'key', { col: q.col }); }
    for (const q of S.cages) if (!q.got && q.cell === to) { q.got = true; S.score.cages++; S.score.ore += 15; ev(S, 'rescue', { n: S.score.cages }); }
    for (const q of S.orbs) if (!q.got && q.cell === to) { q.got = true; S.score.good++; S.score.ore += 3; ev(S, 'orb'); }
    if (to === S.exit) { if (S.score.cages >= 3) { S.score.ore += 20; win(S); } else if (!S.atExit) { S.atExit = true; ev(S, 'exitAsk', { left: 3 - S.score.cages }); } } else S.atExit = false;
    return 'ok'; }
  SP.mazeMove = mazeMove;
  // 다음 박자에 켜질 레이저 칸으로는 저절로 걸어 들어가지 않는다(멈추고 기다리게)
  const safeNext = (S, to) => { const l = laserAt(S, to); return !l || !SP.laserOn(S, l, S.turn + 1); };
  // 칸을 누르면: 같은 줄·같은 칸이면 그 방향으로 그 칸까지(벽·문·켜질 레이저 앞에서 멈춤), 다른 곳이면 더 먼 쪽 방향으로 한 칸. 내 칸을 누르면 한 걸음 기다리기
  SP.mazeTapCell = function (S, tx, ty) { const x = S.pc % S.cols, y = (S.pc / S.cols) | 0, dx = tx - x, dy = ty - y;
    if (!dx && !dy) return [{ k: 'wait' }];
    const k = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'), n = (dx === 0 || dy === 0) ? Math.abs(dx || dy) : 1;
    return Array.from({ length: n }, (_, i) => ({ k, auto: i > 0 })); };
  STEP.maze = function (S, inp, dt) { S.moveT += dt; if (S.hint) { S.hint.t -= dt; if (S.hint.t <= 0) S.hint = null; }
    if (inp.leave && S.atExit) { S.score.ore += 10; win(S); return; }
    if (inp.hint && S.hintN > 0) { S.hintN--; S.hint = { cells: SP.mazeHint(S), t: 5 }; ev(S, 'hint'); }
    if (inp.dir) S.walk = [{ k: inp.dir }];
    if (inp.cell) S.walk = SP.mazeTapCell(S, inp.cell[0], inp.cell[1]).map(w => Object.assign(w, { tap: true }));
    S.wt -= dt; if (S.wt > 0 || !S.walk.length) return;
    const w = S.walk.shift();
    // 눌러서 걸을 때는 켜질 레이저로 들어가지 않는다. 첫 걸음이 막히면 대신 한 박자 기다린다(레이저가 꺼질 때까지 계속 누르면 된다)
    if (w.tap && w.k !== 'wait') { const to = SP.canGo(S, S.pc, w.k), d = to >= 0 && doorAt(S, to);
      if (to < 0 || (w.auto && d && !S.keys.find(q => q.col === d.col).got)) { S.walk.length = 0; return; }
      if (!safeNext(S, to)) { S.walk.length = 0; if (!w.auto) { ev(S, 'laserWait', { cell: to }); mazeMove(S, 'wait'); S.wt = .16; } return; } }
    const r = mazeMove(S, w.k); if (r !== 'ok') S.walk.length = 0; S.wt = .16; };
  // 길 보기: 아직 못 연 문이 길을 막으면 그 열쇠로, 아니면 출구로 가는 길(최대 10칸)
  SP.mazeHint = function (S) { const locked = S.doors.filter(d => !d.open), need = locked.find(d => !S.keys.find(q => q.col === d.col).got);
    let to = S.exit; if (need) to = S.keys.find(q => q.col === need.col).cell;
    const b = bfs(S, S.pc, m => locked.some(d => d.cell === m && !S.keys.find(q => q.col === d.col).got)); return (pathTo(b, to) || []).slice(0, 10); };

  // ════════════ 장 결과 ════════════
  // score: { ore, cages, deaths, ratios: [코스별 0~1] }
  SP.finish = function (fac, ch, score, have) { const got = new Set(have || []), avg = score.ratios && score.ratios.length ? score.ratios.reduce((a, b) => a + b, 0) / score.ratios.length : 0;
    const ok = { clear: true, rescue: score.cages >= 3, brave: !score.deaths, star: avg >= .8 }, fresh = SP.MEDALS.filter(m => ok[m.id] && !got.has(m.id)).map(m => m.id);
    return { ok, fresh, avg, medals: [...got, ...fresh], ore: Math.round(score.ore + SP.BONUS.clear[ch] + fresh.length * SP.BONUS.medal) }; };
  SP.badgeOf = (prog, fac) => (SP.CHAPTERS[fac] || []).every(c => prog.ch && prog.ch[c.id] && prog.ch[c.id].medals && prog.ch[c.id].medals.includes('clear'));
  SP.chOpen = (prog, fac, i) => i === 0 || !!(prog.ch && prog.ch[SP.CHAPTERS[fac][i - 1].id] && prog.ch[SP.CHAPTERS[fac][i - 1].id].medals);

  // ════════════ 검사용 자동 조종 ════════════
  // gallery: 보이는 잿빛·금빛 표적을 하나씩 누른다(개척단 표적은 안 누름). run: 앞 장애물·구덩이 앞에서 뛰고, 높은 것·넓은 구덩이는 두 번 뛴다. memo: 정답 패드. maze: 동료·열쇠·출구 순으로 길을 따라가며 레이저는 기다린다.
  SP.bot = function (S) { const inp = {};
    if (S.kind === 'gallery') { const t = S.tg.find(t => !t.hit && t.kind !== 'ally' && t.t > .3); if (t) inp.taps = [{ x: t.x, y: t.y - 14 }]; }
    else if (S.kind === 'run') { const p = S.p, front = p.x + PW;
      const v = S.speed, reach = o => o.k === 'pit' ? 4 : o.k === 'tall' ? v * .72 - 22 : v * .4 + (o.k === 'bug' ? 38 * .4 : 0) - 6 - o.w / 2;
      const o = S.ob.find(o => !o.dead && o.x + o.w > p.x - 2 && o.x - front < Math.max(2, reach(o)));
      if (o && p.ground) inp.tap = true;
      const air = S.ob.find(o => !o.dead && o.x + o.w > p.x && o.x < front + 60);
      if (air && !p.ground && p.jumps === 1 && p.vy > -30 && (air.k === 'tall' || (air.k === 'pit' && (air.w > 100 || p.vy > 150)))) inp.tap = true; }
    else if (S.kind === 'memo') { if (S.ph === 'input') inp.pad = S.seq[S.idx]; }
    else if (S.kind === 'maze') { if (S.walk.length || S.wt > 0) return inp;
      const locked = d => !d.open && !S.keys.find(q => q.col === d.col).got, b = bfs(S, S.pc, m => S.doors.some(d => d.cell === m && locked(d)));
      const goals = [...S.cages.filter(q => !q.got), ...S.keys.filter(q => !q.got)].map(q => q.cell).filter(m => b.dist[m] >= 0).sort((a, c) => b.dist[a] - b.dist[c]);
      const to = goals.length ? goals[0] : S.exit, path = pathTo(b, to); if (!path || !path.length) return inp;
      const nx = path[0], l = laserAt(S, nx), here = laserAt(S, S.pc);
      if (l && SP.laserOn(S, l, S.turn + 1)) { inp.dir = here && SP.laserOn(S, here, S.turn + 1) ? Object.keys(DIRS).find(k => SP.canGo(S, S.pc, k) === S.prevc) || 'wait' : 'wait'; return inp; }
      inp.dir = Object.keys(DIRS).find(k => SP.canGo(S, S.pc, k) === nx); }
    return inp; };
})();
