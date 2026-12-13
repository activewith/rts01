// special.js — 특별 작전 「빛의 원정」(2026-12): 시즌 2와 3 사이의 1인용 놀이.
// 견습 지휘관(플레이어 자신)이 잿빛 잔재가 남은 지역으로 직접 나가 싸운다. 손가락 하나로 끌어서 움직이고 총은 저절로 쏜다.
// 빛 조각을 모아 레벨이 오르면 그림 카드 3장 중 하나(무기·강화)를 고른다. 갇힌 동료(본편 개척단 유닛)를 구하면 함께 싸운다.
// 지역마다 시간이 다 되면 보스가 나오고, 보스를 쓰러뜨리면 장 완료. 땅에는 통과 못 하는 벽·바위·수정 기둥.
// 이 파일은 계산만 한다(DOM 없음). 그리기·입력은 src/ui/special.js. 좌표 단위는 '논리 단위'(화면 짧은 변 ≈ 360).
// 판은 저장하지 않으므로 결정성은 검사용(시드 난수)으로만 지킨다. 지형은 위치만으로 정해진다(어디로 가도 끝없이, 다시 와도 같은 자리).
(function () {
  const TAU = Math.PI * 2, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const SP = RTS.SP = {};
  const rnd = S => { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; return S.seed / 4294967296; };
  SP.rnd = rnd;

  // ════════════ 판 밖 강화(광석) ════════════
  SP.UPS = [
    { id: 'hp', name: '튼튼한 갑옷', icon: '🛡️', max: 3, text: ['시작 하트 +1', '시작 하트 +2', '시작 하트 +3'] },
    { id: 'pow', name: '빛 결정', icon: '💎', max: 3, text: ['모든 공격 +10%', '모든 공격 +20%', '모든 공격 +30%'] },
    { id: 'spd', name: '빠른 발', icon: '👟', max: 2, text: ['이동 +6%', '이동 +12%'] },
    { id: 'mag', name: '빛 자석', icon: '🧲', max: 2, text: ['빛 조각을 더 멀리서', '빛 조각을 훨씬 멀리서'] },
    { id: 'luck', name: '행운', icon: '🍀', max: 3, text: ['카드 다시 뽑기 1번', '카드 다시 뽑기 2번', '카드 다시 뽑기 3번'] }];
  SP.COST = [120, 260, 450];
  SP.upCost = lv => SP.COST[lv] || Infinity;
  SP.stats = function (up, o) { const u = up || {}, L = k => u[k] || 0, rank = (o && o.rank) || 0;
    return { hearts: 7 + L('hp') + (rank >= 2 ? 1 : 0) + (rank >= 4 ? 1 : 0), pow: 1 + .1 * L('pow'), spd: 1 + .06 * L('spd'), mag: 1 + .3 * L('mag'), rerolls: L('luck'), aegis: !!(o && o.badge), rank }; };
  SP.BADGE = { name: '빛의 가호', text: '판마다 첫 공격 한 번을 막고, 빛 원반을 들고 시작한다' };
  SP.LEVELS = { easy: { name: '쉬움', hp: .75, rate: .8, boss: .7, kill: .7 }, normal: { name: '보통', hp: 1, rate: 1, boss: 1, kill: 1 }, hard: { name: '어려움', hp: 1.3, rate: 1.2, boss: 1.35, kill: 1.3 } };

  // ════════════ 무기·강화·동료·적 ════════════
  SP.WEAPONS = {
    rifle: { icon: '🔫', name: '빛 소총', max: 5, desc: ['가까운 적을 저절로 쏜다', '위력 +40%', '두 발씩 쏜다', '더 빠르게 쏜다', '세 발 + 꿰뚫기'] },
    disc: { icon: '🌀', name: '빛 원반', max: 5, desc: ['내 둘레를 도는 빛 원반', '원반 2개', '원반이 더 크고 빠르게', '원반 3개', '원반 4개 + 위력 2배'] },
    bolt: { icon: '⚡', name: '번개', max: 5, desc: ['멀리 있는 적에게 번개', '번개가 3마리로 튄다', '더 자주 친다', '5마리로 튄다', '번개 두 줄기'] },
    bomb: { icon: '💥', name: '빛 폭탄', max: 5, desc: ['적이 많은 곳에 폭탄', '폭발이 더 크다', '더 자주 던진다', '두 개씩 던진다', '폭발 크게 + 위력 2배'] } };
  SP.PASSIVES = {
    boots: { icon: '👟', name: '빠른 신발', max: 3, desc: '빨리 달린다' }, magnet: { icon: '🧲', name: '빛 자석', max: 3, desc: '빛 조각을 멀리서 끌어온다' },
    armor: { icon: '🛡️', name: '튼튼한 갑옷', max: 3, desc: '하트 +1, 하트 하나 채움' }, focus: { icon: '🎯', name: '집중', max: 3, desc: '모든 무기가 더 빨리' },
    crystal: { icon: '💎', name: '빛 결정', max: 3, desc: '모든 공격 위력 +20%' } };
  SP.COMPS = { rifle: { icon: '🪖', name: '소총병', desc: '나를 따라오며 총을 쏜다' }, gren: { icon: '🧨', name: '척탄병', desc: '적 무리에 수류탄' }, medic: { icon: '⛑️', name: '의무병', desc: '20초마다 하트 하나 치료' },
    tank: { icon: '🚙', name: '포격전차', desc: '느리지만 큰 포탄' }, gunship: { icon: '🚁', name: '강습기', desc: '내 위를 돌며 쏜다' } };
  // fly: 지형을 넘는다. ghost: 반투명, 벽을 지난다
  SP.FOES = {
    crawl: { name: '잿빛 갑충', hp: 14, spd: 46, r: 11, xp: 1 }, bat: { name: '잿빛 박쥐', hp: 8, spd: 88, r: 9, xp: 1, fly: true },
    brute: { name: '잿빛 거인', hp: 80, spd: 30, r: 19, xp: 5 }, spit: { name: '포자 포수', hp: 26, spd: 36, r: 13, xp: 3 },
    roller: { name: '잿빛 굴림벌레', hp: 34, spd: 40, r: 13, xp: 3 }, wisp: { name: '잿빛 망령', hp: 22, spd: 52, r: 11, xp: 2, fly: true, ghost: true },
    elite: { name: '금빛 거인', hp: 300, spd: 34, r: 24, xp: 20, elite: true },
    driller: { name: '잿빛 굴착기', hp: 9000, spd: 42, r: 40, boss: true, dmg: 2 }, train: { name: '잿빛 포격 열차', hp: 11000, spd: 26, r: 46, boss: true, dmg: 2 }, guardian: { name: '잿빛 수호자', hp: 13000, spd: 34, r: 34, boss: true, dmg: 2, fly: true } };

  // ════════════ 장(지역) ════════════
  // mix: [시작 초, 적 종류, 비중]. cages: 구출할 동료 차례. 보스는 bossAt초에.
  SP.CHAPTERS = { pioneers: [
    { id: 'x1', title: '1장 · 잿빛 광산', theme: 'mine', boss: 'driller', bossAt: 240, hpMul: 1, cages: ['rifle', 'medic', 'gren'], kill: 350, mind: '욕심보다 사람이 먼저',
      blurb: '잿빛 잔재가 광산을 덮쳤다. 갇힌 동료들을 구하고, 광산 깊은 곳의 잿빛 굴착기를 멈춰라.',
      mix: [[0, 'crawl', 6], [35, 'bat', 3], [90, 'brute', 1], [130, 'spit', 1]],
      say: [['교관 한별', '견습 지휘관, 이번엔 네가 직접 나간다. 화면을 누른 채 끌면 움직이고, 총은 저절로 쏜다.'], ['기술병 미르', '빛 조각을 모으면 새 힘을 고를 수 있어요! 갇힌 동료가 보이면 옆에 잠깐 서 있어 주세요.']],
      bossSay: ['잿빛 목소리', '파낸다… 모두 내 것…'], winSay: ['교관 한별', '잘했다. 광석보다 사람이 먼저다. 그걸 잊지 마라.'] },
    { id: 'x2', title: '2장 · 협곡 열차 기지', theme: 'canyon', boss: 'train', bossAt: 270, hpMul: 1.1, cages: ['rifle', 'medic', 'gren', 'tank'], kill: 480, mind: '서두르지 말고 기다리기',
      blurb: '협곡의 열차 기지. 굴림벌레는 빨간 줄을 긋고 굴러온다. 잿빛 포격 열차의 포탄은 떨어질 자리를 보고 피하라.',
      mix: [[0, 'crawl', 5], [0, 'bat', 2], [25, 'roller', 2], [60, 'spit', 1.5], [100, 'brute', 1]],
      say: [['기술병 미르', '협곡 열차 기지예요. 굴림벌레는 빨간 줄을 긋고 똑바로 굴러와요. 줄 밖으로 비켜요!'], ['교관 한별', '서두르지 마라. 잘 보고 피하는 게 이기는 길이다.']],
      bossSay: ['잿빛 목소리', '더 빨리… 더 빨리…'], winSay: ['교관 한별', '기다릴 줄 알았기에 이긴 거다. 훌륭하다.'] },
    { id: 'x3', title: '3장 · 잿빛 하늘 요새', theme: 'fortress', boss: 'guardian', bossAt: 300, hpMul: 1.2, cages: ['rifle', 'medic', 'gren', 'tank', 'gunship'], kill: 620, mind: '나는 혼자가 아니야',
      blurb: '구름 위 잿빛 요새. 망령은 벽을 지나다닌다. 모든 동료를 모아 잿빛 수호자에게 맞서라.',
      mix: [[0, 'crawl', 4], [0, 'bat', 2], [0, 'wisp', 2], [40, 'roller', 1.5], [60, 'spit', 1.5], [80, 'brute', 1.2]],
      say: [['잿빛 목소리', '…너도 결국 혼자가 될 것이다…'], ['견습 지휘관', '나는 혼자가 아니야!'], ['교관 한별', '그래. 동료를 모두 모아 함께 싸워라.']],
      bossSay: ['잿빛 목소리', '…빛을 가진 자… 너는 혼자다…'], winSay: ['교관 한별', '혼자가 아니었기에 이긴 거다. 이제 너는 진짜 특별 작전대원이다.'] }] };
  SP.chapter = (fac, i) => (SP.CHAPTERS[fac] || [])[i];
  SP.MEDALS = [{ id: 'clear', name: '원정 완수 훈장', icon: '🎖️', text: '보스를 쓰러뜨렸다' }, { id: 'rescue', name: '구조 훈장', icon: '🤝', text: '갇힌 동료를 모두 구했다' },
    { id: 'brave', name: '용맹 훈장', icon: '⭐', text: '하트를 절반 넘게 남기고 이겼다' }, { id: 'hunt', name: '사냥꾼 훈장', icon: '💥', text: '잿빛 잔재를 많이 물리쳤다' }];
  SP.BONUS = { clear: [150, 200, 260], medal: 80 };
  SP.killGoal = (C, level) => Math.round(C.kill * (SP.LEVELS[level || 'normal'] || SP.LEVELS.normal).kill / 10) * 10;

  // ════════════ 지형: 통과 못 하는 벽·바위·수정 기둥 ════════════
  // 세계를 360칸 덩어리로 나누고 덩어리 좌표만으로 장애물을 만든다. 시작점 둘레 220은 비운다.
  const CH = SP.CH = 360;
  function chunkRnd(i, j, salt) { let s = ((Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(salt, 83492791)) >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  SP.chunkRnd = chunkRnd;
  const THEME_SALT = { mine: 1, canyon: 2, fortress: 3 };
  function rockOf(x, y, rad, sd) { const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, j = .82 + .3 * Math.abs(Math.sin(sd * 40 + i * 2.3)); pts.push([Math.cos(a) * rad * j, Math.sin(a) * rad * .7 * j]); } return { k: 'rock', x, y, r: rad, s: sd, pts }; }
  SP.obsOf = function (S, i, j) { const key = i + ',' + j; let L = S.chunks.get(key); if (L) return L; L = []; const r = chunkRnd(i, j, THEME_SALT[S.C.theme] || 0), th = S.C.theme;
    const n = r() < .18 ? 0 : r() < .55 ? 1 : 2;
    for (let k = 0; k < n; k++) { const x = i * CH + 60 + r() * (CH - 120), y = j * CH + 60 + r() * (CH - 120); if (hyp(x, y) < 220) continue; const q = r();
      if (q < .45) { const hor = r() < .55, len = 110 + r() * 110; L.push(hor ? { k: 'wall', x: x - len / 2, y: y - 18, w: len, h: 36, s: r() } : { k: 'wall', x: x - 18, y: y - len / 2, w: 36, h: len, s: r() }); }
      else if (q < .8) { if (th === 'canyon' && r() < .5) { L.push({ k: 'crate', x: x - 22, y: y - 18, w: 44, h: 36, s: r() }); if (r() < .5) L.push({ k: 'crate', x: x + 24, y: y - 12, w: 34, h: 30, s: r() }); }
        else { const m = 1 + Math.floor(r() * 3); for (let a = 0; a < m; a++) L.push(rockOf(x + (r() - .5) * 60, y + (r() - .5) * 44, 20 + r() * 16, r())); } }
      else L.push(th === 'fortress' && r() < .5 ? { k: 'pillar', x, y, r: 20, s: r() } : { k: 'crystal', x, y, r: 18, s: r() }); }
    S.chunks.set(key, L); if (S.chunks.size > 300) S.chunks.delete(S.chunks.keys().next().value); return L; };
  SP.obsNear = function (S, x, y, R) { const out = [], i0 = Math.floor((x - R) / CH), i1 = Math.floor((x + R) / CH), j0 = Math.floor((y - R) / CH), j1 = Math.floor((y + R) / CH);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const o of SP.obsOf(S, i, j)) out.push(o); return out; };
  const isBox = o => o.k === 'wall' || o.k === 'crate';
  // 원(e.x, e.y, 반지름 r)을 장애물 밖으로 밀어낸다. 부딪힌 쪽(법선)을 돌려준다
  function collide(S, e, r) { let nx = 0, ny = 0;
    for (const o of SP.obsNear(S, e.x, e.y, r + 70)) {
      if (isBox(o)) { if (e.x < o.x - r || e.x > o.x + o.w + r || e.y < o.y - r || e.y > o.y + o.h + r) continue; const px = cl(e.x, o.x, o.x + o.w), py = cl(e.y, o.y, o.y + o.h), dx = e.x - px, dy = e.y - py, d = hyp(dx, dy); if (d >= r) continue;
        if (d > .001) { e.x = px + dx / d * r; e.y = py + dy / d * r; nx += dx / d; ny += dy / d; }
        else { const a = e.x - o.x, b = o.x + o.w - e.x, c2 = e.y - o.y, d2 = o.y + o.h - e.y, m = Math.min(a, b, c2, d2); if (m === a) { e.x = o.x - r; nx--; } else if (m === b) { e.x = o.x + o.w + r; nx++; } else if (m === c2) { e.y = o.y - r; ny--; } else { e.y = o.y + o.h + r; ny++; } } }
      else { const R = o.r * (o.k === 'rock' ? .8 : 1) + r; if (Math.abs(e.x - o.x) > R || Math.abs(e.y - o.y) > R) continue; const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy); if (d >= R) continue; const ux = d > .001 ? dx / d : 1, uy = d > .001 ? dy / d : 0; e.x = o.x + ux * R; e.y = o.y + uy * R; nx += ux; ny += uy; } }
    return nx || ny ? { x: nx, y: ny } : null; }
  SP.collide = collide;
  SP.blocked = (S, x, y, r) => { const e = { x, y }; return !!collide(S, e, r); };
  const freeSpot = (S, x, y, r) => { const e = { x, y }; for (let i = 0; i < 4; i++) collide(S, e, r); return e; };

  // ════════════ 판 만들기 ════════════
  // o: { fac, ch, up, rank, badge, level, seed, view: { w, h } }
  SP.create = function (o) { const C = SP.chapter(o.fac, o.ch), st = SP.stats(o.up, o), L = SP.LEVELS[o.level || 'normal'] || SP.LEVELS.normal;
    const S = { o, C, st, L, t: 0, seed: (o.seed >>> 0) || 1, state: 'say', sayI: 0, ev: [], view: o.view || { w: 640, h: 360 }, chunks: new Map(),
      hero: { x: 0, y: 0, vx: 0, vy: 0, face: 1, hp: st.hearts, maxHp: st.hearts, inv: 0, walk: 0, fireT: 0, aim: 0 }, aegis: st.aegis,
      xp: 0, lvl: 1, need: 5, kills: 0, weapons: { rifle: 1 }, pas: {}, comps: [], foes: [], shots: [], ebul: [], gems: [], fx: [], cages: [], chests: [], marks: [],
      cd: { rifle: 0, disc: 0, bolt: 1, bomb: 1.5 }, spawnAcc: 0, nextCage: 30, cageN: 0, nextElite: 60, boss: null, bossWarn: false, pending: 0, discA: 0, discs: [], healT: 0,
      rescued: [], rerolls: st.rerolls, cards: null, minHp: st.hearts, lost: 0, nid: 1 };
    if (st.aegis) S.weapons.disc = 1;
    return S; };
  const ev = (S, k, d) => S.ev.push(Object.assign({ k }, d || {}));
  const P = (S, k) => S.pas[k] || 0, Wl = (S, k) => S.weapons[k] || 0;
  const dmgMul = S => S.st.pow * (1 + .2 * P(S, 'crystal')), cdMul = S => Math.pow(.88, P(S, 'focus'));
  SP.speed = S => 112 * S.st.spd * (1 + .12 * P(S, 'boots'));
  SP.pickR = S => 100 * S.st.mag * (1 + .4 * P(S, 'magnet'));
  const say = (S, who, text, t) => ev(S, 'say', { who, text, t: t || 3 });

  // ════════════ 한 걸음 ════════════
  // inp: { mx, my }(-1~1 이동 방향). 레벨 업 카드가 생기면 state = 'level'(SP.choose로 고른다)
  SP.step = function (S, inp, dt) { if (S.state !== 'play') return; inp = inp || {}; S.t += dt; const h = S.hero;
    let mx = inp.mx || 0, my = inp.my || 0; const ml = hyp(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    h.vx = mx * SP.speed(S); h.vy = my * SP.speed(S); h.x += h.vx * dt; h.y += h.vy * dt; collide(S, h, 11);
    if (Math.abs(mx) > .1) h.face = mx > 0 ? 1 : -1; if (hyp(mx, my) > .1) h.walk += dt * 11; h.inv = Math.max(0, h.inv - dt); h.fireT = Math.max(0, h.fireT - dt);
    spawn(S, dt); weapons(S, dt); comps(S, dt);
    for (const f of S.foes) foeStep(S, f, dt);
    for (const s of S.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0) continue;
      for (const f of S.foes) { if (f.dead || (s.hit && s.hit.has(f))) continue; if (Math.abs(f.x - s.x) > f.r + s.r || Math.abs(f.y - s.y) > f.r + s.r) continue; if (hyp(f.x - s.x, f.y - s.y) < f.r + s.r) { hurtFoe(S, f, s.dmg, s.vx, s.vy); if (s.aoe) { boom(S, s.x, s.y, s.aoe, s.dmg * .8); s.life = 0; break; } if (s.pierce > 0) { s.pierce--; (s.hit = s.hit || new Set()).add(f); } else { s.life = 0; break; } } } }
    S.shots = S.shots.filter(s => s.life > 0);
    for (const b of S.ebul) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (h.inv <= 0 && hyp(b.x - h.x, b.y - h.y - 8) < b.r + 10) { hurtHero(S, 1); b.life = 0; } }
    S.ebul = S.ebul.filter(b => b.life > 0);
    // 떨어질 자리 표시(포격): 시간이 되면 터진다
    for (const m of S.marks) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = true; ev(S, 'shell', { x: m.x, y: m.y, R: m.R }); if (h.inv <= 0 && hyp(h.x - m.x, h.y - m.y) < m.R + 8) hurtHero(S, 1); } }
    S.marks = S.marks.filter(m => m.t > -.4);
    for (const f of S.foes) if (!f.dead && h.inv <= 0 && hyp(f.x - h.x, f.y - h.y) < f.r + 11) { hurtHero(S, SP.FOES[f.type].dmg || 1); const d = hyp(f.x - h.x, f.y - h.y) || 1; if (!SP.FOES[f.type].boss) { f.x += (f.x - h.x) / d * 30; f.y += (f.y - h.y) / d * 30; } }
    if (S.state !== 'play') return;
    S.foes = S.foes.filter(f => !f.dead);
    const pr = SP.pickR(S); for (const m of S.gems) { const d = hyp(m.x - h.x, m.y - h.y); if (d < pr || m.pull) { m.pull = true; const k = Math.min(1, dt * 10); m.x += (h.x - m.x) * k; m.y += (h.y - m.y) * k; } if (d < 14) { m.got = true; gainXp(S, m.v); ev(S, 'gem'); } }
    S.gems = S.gems.filter(m => !m.got); if (S.gems.length > 260) { const extra = S.gems.splice(0, S.gems.length - 260); gainXp(S, extra.reduce((a, m) => a + m.v, 0) * .5); }
    for (const c of S.chests) if (hyp(c.x - h.x, c.y - h.y) < 24) { c.got = true; S.pending++; h.hp = Math.min(h.maxHp, h.hp + 2); ev(S, 'chest', { x: c.x, y: c.y }); }
    S.chests = S.chests.filter(c => !c.got);
    for (const c of S.cages) { const d = hyp(c.x - h.x, c.y - h.y); if (d < 42) { const was = c.prog; c.prog += dt; if (Math.floor(was * 8) !== Math.floor(c.prog * 8)) ev(S, 'cageTick', { p: c.prog }); } else c.prog = Math.max(0, c.prog - dt * .5);
      if (c.prog >= 1) { c.done = true; rescue(S, c); } }
    S.cages = S.cages.filter(c => !c.done);
    const medics = S.comps.filter(c => c.k === 'medic').length; if (medics) { S.healT += dt; if (S.healT >= 20 / medics && h.hp < h.maxHp) { S.healT = 0; h.hp++; ev(S, 'heal', { x: h.x, y: h.y }); } }
    for (const f of S.fx) { f.t += dt; if (f.k === 'lob' && f.t >= f.life && !f.done) { f.done = true; boom(S, f.x, f.y, f.R, f.dmg); } } S.fx = S.fx.filter(f => f.t < f.life);
    if (S.pending > 0) openLevel(S);
    if (S.boss && S.boss.dead && S.state === 'play') { S.state = 'won'; ev(S, 'won'); } };

  function spawn(S, dt) { const t = S.t, C = S.C, h = S.hero, bossAt = C.bossAt;
    if (!S.boss && t >= bossAt - 6 && !S.bossWarn) { S.bossWarn = true; ev(S, 'bossWarn', { name: SP.FOES[C.boss].name }); }
    if (!S.boss && t >= bossAt) { const a = rnd(S) * TAU, p = freeSpot(S, h.x + Math.cos(a) * 330, h.y + Math.sin(a) * 330, 30), b = mkFoe(S, C.boss, p.x, p.y); b.hp = b.maxHp = SP.FOES[C.boss].hp * S.L.boss; b.ai = { t: 2.5, mode: 'walk', n: 0 }; S.foes.push(b); S.boss = b; ev(S, 'boss', { name: SP.FOES[C.boss].name }); say(S, C.bossSay[0], C.bossSay[1], 4); }
    if (t >= S.nextElite && t < bossAt) { S.nextElite += 60; const p = ring(S, 1.15), e = mkFoe(S, 'elite', p.x, p.y); e.hp = e.maxHp = (300 + t * 1.2) * C.hpMul * S.L.hp; S.foes.push(e); ev(S, 'elite'); }
    if (t >= S.nextCage && S.cageN < C.cages.length && t < bossAt - 10) { S.nextCage += Math.max(40, (bossAt - 40) / C.cages.length); const k = C.cages[S.cageN++], a = rnd(S) * TAU, d = 300 + rnd(S) * 100, p = freeSpot(S, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 40); S.cages.push({ x: p.x, y: p.y, k, prog: 0 }); ev(S, 'cage', { k }); }
    const rate = (S.boss ? .9 : .9 + t / 75) * S.L.rate * (S.foes.length > 130 ? 0 : 1); S.spawnAcc += rate * dt;
    while (S.spawnAcc >= 1) { S.spawnAcc--; let tot = 0; const av = C.mix.filter(m => t >= m[0]); for (const m of av) tot += m[2]; let r = rnd(S) * tot, k = av[0][1]; for (const m of av) { r -= m[2]; if (r <= 0) { k = m[1]; break; } }
      const grp = k === 'bat' ? 3 : 1, p = ring(S, 1); for (let i = 0; i < grp; i++) { const f = mkFoe(S, k, p.x + (rnd(S) - .5) * 40, p.y + (rnd(S) - .5) * 40); f.hp = f.maxHp = SP.FOES[k].hp * (1 + t / 240) * C.hpMul * S.L.hp; S.foes.push(f); } } }
  const ring = (S, m) => { const a = rnd(S) * TAU, d = Math.max(S.view.w, S.view.h) * .62 * m, h = S.hero; return freeSpot(S, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 26); };
  const mkFoe = (S, type, x, y) => { const F = SP.FOES[type]; return { id: S.nid++, type, x, y, r: F.r, hp: F.hp, maxHp: F.hp, flash: 0, kx: 0, ky: 0, ph: rnd(S) * TAU, cd: 2 + rnd(S) * 2, dead: false }; };

  function foeStep(S, f, dt) { const h = S.hero, F = SP.FOES[f.type], dx = h.x - f.x, dy = h.y - f.y, d = hyp(dx, dy) || 1; f.flash = Math.max(0, f.flash - dt); f.ph += dt;
    if (F.boss) return bossStep(S, f, dt, dx, dy, d);
    let sp = F.spd, ux = dx / d, uy = dy / d;
    if (f.type === 'bat') { const w = Math.sin(f.ph * 5) * .6; ux = (dx / d) - (dy / d) * w; uy = (dy / d) + (dx / d) * w; const n = hyp(ux, uy); ux /= n; uy /= n; }
    if (f.type === 'spit') { if (d < 170) { ux = -ux; uy = -uy; sp *= .6; } else if (d < 220) sp = 0; f.cd -= dt; f.warn = f.cd < .8; if (f.cd <= 0 && d < 320) { f.cd = 3.2; S.ebul.push({ x: f.x, y: f.y, vx: dx / d * 95, vy: dy / d * 95, r: 7, life: 5, col: '#d0ff60' }); ev(S, 'spit'); } }
    // 굴림벌레: 다가오다가 멈춰 빨간 줄을 긋고(1초) 그 방향으로 빠르게 굴러간다
    if (f.type === 'roller') { f.cd -= dt; if (f.mode === 'aim') { sp = 0; if (f.cd <= 0) { f.mode = 'roll'; f.cd = 1.1; ev(S, 'roll'); } }
      else if (f.mode === 'roll') { ux = f.ax; uy = f.ay; sp = 260; if (f.cd <= 0) { f.mode = null; f.cd = 2.5 + rnd(S) * 2; } }
      else if (f.cd <= 0 && d < 240) { f.mode = 'aim'; f.cd = 1; f.ax = dx / d; f.ay = dy / d; } }
    f.x += (ux * sp + f.kx) * dt; f.y += (uy * sp + f.ky) * dt; f.kx *= Math.pow(.02, dt); f.ky *= Math.pow(.02, dt);
    if (!F.fly && (f.cf = !f.cf)) { const n = collide(S, f, f.r * .85); if (n) { if (f.mode === 'roll') { f.mode = null; f.cd = 2; } let tx = -n.y, ty = n.x; if (tx * ux + ty * uy < 0) { tx = -tx; ty = -ty; } const tn = hyp(tx, ty) || 1; f.x += tx / tn * sp * dt; f.y += ty / tn * sp * dt; } }
    if ((f.sep = (f.sep || 0) + dt) > .12) { f.sep = 0; for (const o of S.foes) { if (o === f || o.dead) continue; const ox = f.x - o.x, oy = f.y - o.y, od = Math.abs(ox) + Math.abs(oy); if (od < f.r + o.r && od > 0) { f.x += ox / od * 4; f.y += oy / od * 4; } } }
    if (d > Math.max(S.view.w, S.view.h) * 1.3 && !F.elite) { const p = ring(S, 1); f.x = p.x; f.y = p.y; f.mode = null; } }

  // 보스: 모든 공격은 미리 보여 준다(빨간 길·떨어질 자리·순간이동 자리)
  function bossStep(S, f, dt, dx, dy, d) { const a = f.ai, h = S.hero, F = SP.FOES[f.type], half = f.hp < f.maxHp / 2; a.t -= dt; f.flash = Math.max(0, f.flash - dt);
    const walk = k => { f.x += dx / d * F.spd * (k || 1) * dt; f.y += dy / d * F.spd * (k || 1) * dt; };
    if (f.type === 'driller') { // 굴착기: 걷기 → 돌진(빨간 길 1.3초) / 탄 고리. 벽을 뚫고 다닌다
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { if (rnd(S) < .55) { a.mode = 'aim'; a.t = 1.3; a.dx = dx / d; a.dy = dy / d; ev(S, 'aim'); } else { a.mode = 'ring'; a.t = .9; } } }
      else if (a.mode === 'aim') { if (a.t <= 0) { a.mode = 'dash'; a.t = .95; ev(S, 'dash'); } }
      else if (a.mode === 'dash') { f.x += a.dx * 400 * dt; f.y += a.dy * 400 * dt; if (a.t <= 0) { a.mode = 'walk'; a.t = 3 + rnd(S) * 1.5; } }
      else if (a.mode === 'ring' && a.t <= 0) { const n = half ? 16 : 12, o = rnd(S); for (let i = 0; i < n; i++) { const an = (i + o) / n * TAU; S.ebul.push({ x: f.x, y: f.y, vx: Math.cos(an) * 80, vy: Math.sin(an) * 80, r: 8, life: 6, col: '#ff7a5a' }); } ev(S, 'ring'); a.mode = 'walk'; a.t = 2.5 + rnd(S); } }
    else if (f.type === 'train') { // 포격 열차: 천천히 따라오며 포탄(떨어질 자리 원 1.4초 뒤 폭발), 가끔 갑충을 내보낸다
      walk(d > 160 ? 1 : .2); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { for (let i = 0; i < (half ? 6 : 4); i++) { const an = i / (half ? 6 : 4) * TAU, e = mkFoe(S, 'crawl', f.x + Math.cos(an) * 50, f.y + Math.sin(an) * 50); e.hp = e.maxHp = 30 * S.L.hp; S.foes.push(e); } ev(S, 'summon'); a.t = 2.2; }
        else { const n = half ? 5 : 3; for (let i = 0; i < n; i++) { const r2 = i === 0 ? 0 : 40 + rnd(S) * 70, an = rnd(S) * TAU; S.marks.push({ x: h.x + h.vx * .6 + Math.cos(an) * r2, y: h.y + h.vy * .6 + Math.sin(an) * r2, R: 34, t: 1.4, T: 1.4 }); } ev(S, 'cannon'); a.t = half ? 1.9 : 2.5; } } }
    else if (f.type === 'guardian') { // 수호자: 결정 6개가 둘레를 돈다(닿으면 아픔), 나선 탄, 순간이동(자리 표시 1.2초)
      f.spin = (f.spin || 0) + dt * (half ? 1.6 : 1.1);
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { a.mode = 'warp'; a.t = 1.2; const an = rnd(S) * TAU; a.wx = h.x + Math.cos(an) * 150; a.wy = h.y + Math.sin(an) * 150; ev(S, 'aim'); } else { a.mode = 'spiral'; a.t = 2.2; a.st = 0; } } }
      else if (a.mode === 'warp') { if (a.t <= 0) { f.x = a.wx; f.y = a.wy; ev(S, 'warp', { x: f.x, y: f.y }); a.mode = 'walk'; a.t = 2; } }
      else if (a.mode === 'spiral') { a.st -= dt; if (a.st <= 0) { a.st = half ? .14 : .2; const an = S.t * 3.2; for (const k of [0, Math.PI]) S.ebul.push({ x: f.x, y: f.y, vx: Math.cos(an + k) * 85, vy: Math.sin(an + k) * 85, r: 7, life: 6, col: '#c890ff' }); } if (a.t <= 0) { a.mode = 'walk'; a.t = 2.5; } }
      f.orbs = []; for (let i = 0; i < 6; i++) { const an = f.spin + i / 6 * TAU, x = f.x + Math.cos(an) * 78, y = f.y + Math.sin(an) * 78; f.orbs.push({ x, y }); if (h.inv <= 0 && hyp(h.x - x, h.y - y) < 20) hurtHero(S, 1); } } }

  function nearest(S, x, y, maxD, skip) { let b = null, bd = maxD; for (const f of S.foes) { if (f.dead || (skip && skip.has(f))) continue; const d = hyp(f.x - x, f.y - y); if (d < bd) { bd = d; b = f; } } return b; }
  SP.nearest = nearest;
  function weapons(S, dt) { const h = S.hero, cm = cdMul(S), dm = dmgMul(S), vw = S.view.w / 2, vh = S.view.h / 2;
    const rl = Wl(S, 'rifle'); if (rl) { S.cd.rifle -= dt; if (S.cd.rifle <= 0) { const t = nearest(S, h.x, h.y, 300); if (t) { S.cd.rifle = (rl >= 4 ? .38 : .52) * cm; const n = rl >= 5 ? 3 : rl >= 3 ? 2 : 1, a0 = Math.atan2(t.y - h.y + 20, t.x - h.x);
          for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .16; S.shots.push({ x: h.x + h.face * 14, y: h.y - 24, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 5, dmg: (rl >= 2 ? 14 : 10) * dm, life: .8, pierce: rl >= 5 ? 2 : 0, k: 'rifle', lv: rl }); }
          h.face = t.x > h.x ? 1 : -1; h.aim = a0; h.fireT = .09; ev(S, 'shot'); } } }
    const dl = Wl(S, 'disc'); S.discs = []; if (dl) { const n = [0, 1, 2, 2, 3, 4][dl], R = dl >= 3 ? 70 : 56, spd = dl >= 3 ? 3.6 : 2.8, dmg = (dl >= 5 ? 18 : 9) * dm; S.discA += spd * dt;
      for (let i = 0; i < n; i++) { const a = S.discA + i / n * TAU, x = h.x + Math.cos(a) * R, y = h.y - 14 + Math.sin(a) * R * .8; S.discs.push({ x, y });
        for (const f of S.foes) { if (f.dead || Math.abs(f.x - x) > f.r + 12 || Math.abs(f.y - y) > f.r + 12 || hyp(f.x - x, f.y - y) > f.r + 12) continue; if (S.t - (f.dHit || -9) > .45) { f.dHit = S.t; hurtFoe(S, f, dmg, f.x - h.x, f.y - h.y); } } } }
    const bl = Wl(S, 'bolt'); if (bl) { S.cd.bolt -= dt; if (S.cd.bolt <= 0) { S.cd.bolt = (bl >= 3 ? 1.6 : 2.3) * cm; for (let s = 0; s < (bl >= 5 ? 2 : 1); s++) { const vis = S.foes.filter(f => !f.dead && Math.abs(f.x - h.x) < vw && Math.abs(f.y - h.y) < vh); if (!vis.length) break;
          let cur = vis[Math.floor(rnd(S) * vis.length)]; const pts = [{ x: h.x, y: h.y - 40 }], hit = new Set(), n = bl >= 4 ? 5 : bl >= 2 ? 3 : 1;
          for (let i = 0; i < n && cur; i++) { hit.add(cur); pts.push({ x: cur.x, y: cur.y }); hurtFoe(S, cur, 22 * dm, 0, 0); cur = nearest(S, cur.x, cur.y, 140, hit); }
          S.fx.push({ k: 'bolt', pts, t: 0, life: .3 }); ev(S, 'bolt'); } } }
    const ml = Wl(S, 'bomb'); if (ml) { S.cd.bomb -= dt; if (S.cd.bomb <= 0) { S.cd.bomb = (ml >= 3 ? 2.2 : 3) * cm; for (let s = 0; s < (ml >= 4 ? 2 : 1); s++) { const t = densest(S); if (!t) break; const R = ml >= 5 ? 95 : ml >= 2 ? 72 : 55;
          S.fx.push({ k: 'lob', x0: h.x, y0: h.y - 30, x: t.x + (rnd(S) - .5) * 20 * s, y: t.y + (rnd(S) - .5) * 20 * s, t: 0, life: .55, R, dmg: (ml >= 5 ? 60 : 32) * dm }); } } } }
  function densest(S) { const h = S.hero, fs = S.foes.filter(f => !f.dead && Math.abs(f.x - h.x) < S.view.w / 2 && Math.abs(f.y - h.y) < S.view.h / 2); if (!fs.length) return null; let b = fs[0], bn = 0;
    for (let i = 0; i < Math.min(12, fs.length); i++) { const f = fs[Math.floor(rnd(S) * fs.length)]; let n = 0; for (const o of fs) if (Math.abs(o.x - f.x) < 70 && Math.abs(o.y - f.y) < 70) n++; if (n > bn) { bn = n; b = f; } } return b; }
  function boom(S, x, y, R, dmg) { for (const f of S.foes) if (!f.dead && hyp(f.x - x, f.y - y) < R + f.r) hurtFoe(S, f, dmg, f.x - x, f.y - y); S.fx.push({ k: 'boom', x, y, R, t: 0, life: .45 }); ev(S, 'boom'); }
  function comps(S, dt) { const h = S.hero, n = S.comps.length; S.comps.forEach((c, i) => { let tx, ty;
      if (c.k === 'gunship') { const a = S.t * 1.4 + i; tx = h.x + Math.cos(a) * 80; ty = h.y + Math.sin(a) * 50 - 10; }
      else { const m = S.comps.filter(q => q.k !== 'gunship'), j = m.indexOf(c), row = j % 2, col = (j - row) / 2; tx = h.x - h.face * (40 + col * 38) + (row ? 10 : -10); ty = h.y + (row ? 24 : -18); } // 주인공 뒤로 두 줄
      const sp = c.k === 'tank' ? 4 : 7; c.vx = (tx - c.x) * Math.min(1, dt * sp) / dt; c.x += (tx - c.x) * Math.min(1, dt * sp); c.y += (ty - c.y) * Math.min(1, dt * sp);
      if (c.k !== 'gunship') { collide(S, c, c.k === 'tank' ? 13 : 8); if (hyp(c.x - h.x, c.y - h.y) > 170) { const p = freeSpot(S, h.x - h.face * 20, h.y + 16, 10); c.x = p.x; c.y = p.y; } }
      if (Math.abs(c.vx) > 8) c.face = c.vx > 0 ? 1 : -1; c.walk = (c.walk || 0) + Math.min(1, hyp(tx - c.x, ty - c.y) / 20) * dt * 10; c.cd -= dt; c.fireT = Math.max(0, (c.fireT || 0) - dt);
      if (c.k === 'medic' || c.cd > 0) return; const t = nearest(S, c.x, c.y, c.k === 'tank' ? 340 : 260); if (!t) return; const a = Math.atan2(t.y - c.y, t.x - c.x), dm = dmgMul(S); c.face = t.x > c.x ? 1 : -1; c.fireT = .12;
      if (c.k === 'rifle') { c.cd = .75; S.shots.push({ x: c.x, y: c.y - 14, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 4, dmg: 9 * dm, life: .8, pierce: 0, k: 'comp', who: c.k }); }
      else if (c.k === 'gunship') { c.cd = .45; S.shots.push({ x: c.x, y: c.y - 30, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 4, dmg: 8 * dm, life: .8, pierce: 0, k: 'comp', who: c.k }); }
      else if (c.k === 'gren') { c.cd = 2; S.fx.push({ k: 'lob', x0: c.x, y0: c.y - 20, x: t.x, y: t.y, t: 0, life: .5, R: 50, dmg: 26 * dm }); }
      else if (c.k === 'tank') { c.cd = 2.4; S.shots.push({ x: c.x + c.face * 16, y: c.y - 12, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 7, dmg: 45 * dm, life: 1.2, pierce: 0, aoe: 48, k: 'tank' }); ev(S, 'cannonShot'); } }); }
  function hurtFoe(S, f, dmg, kx, ky) { if (f.dead) return; f.hp -= dmg; f.flash = .1; const d = hyp(kx, ky) || 1, F = SP.FOES[f.type]; if (!F.boss && !F.elite) { f.kx += kx / d * 120; f.ky += ky / d * 120; }
    if (f.hp <= 0) { f.dead = true; if (F.boss) { ev(S, 'bossDown', { x: f.x, y: f.y }); return; } S.kills++; const big = F.xp >= 5; for (let i = 0; i < (big ? 3 : 1); i++) S.gems.push({ x: f.x + (rnd(S) - .5) * 16, y: f.y + (rnd(S) - .5) * 16, v: big ? Math.ceil(F.xp / 3) : F.xp });
      ev(S, 'pop', { x: f.x, y: f.y, r: f.r, type: f.type }); if (F.elite) { S.chests.push({ x: f.x, y: f.y }); ev(S, 'chestDrop'); } } }
  function hurtHero(S, n) { const h = S.hero; h.inv = 1.3; if (S.aegis) { S.aegis = false; ev(S, 'aegis'); return; } h.hp -= n; S.lost += n; S.minHp = Math.min(S.minHp, h.hp); ev(S, 'hurt', { n }); if (h.hp <= 0) { S.state = 'dead'; ev(S, 'dead'); } }
  function gainXp(S, v) { S.xp += v; while (S.xp >= S.need) { S.xp -= S.need; S.lvl++; S.need = Math.round(4 + S.lvl * 3.2); S.pending++; } }
  function rescue(S, c) { S.comps.push({ k: c.k, x: c.x, y: c.y, cd: 1, face: 1 }); S.rescued.push(c.k); ev(S, 'rescue', { k: c.k, x: c.x, y: c.y }); }

  // ════════════ 레벨 업 카드 ════════════
  function openLevel(S) { const opts = [];
    for (const k in SP.WEAPONS) { const l = Wl(S, k); if (l < SP.WEAPONS[k].max && (l > 0 || Object.keys(S.weapons).length < 4)) opts.push({ t: 'w', k, l }); }
    for (const k in SP.PASSIVES) { const l = P(S, k); if (l < SP.PASSIVES[k].max) opts.push({ t: 'p', k, l }); }
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    let pick = opts.slice(0, 3); if (pick.length && !pick.some(o => o.t === 'w')) { const w = opts.find(o => o.t === 'w'); if (w) pick[pick.length - 1] = w; }
    if (!pick.length) pick = [{ t: 'heal' }, { t: 'ore' }];
    S.cards = pick; S.state = 'level'; ev(S, 'level', { lvl: S.lvl }); }
  SP.choose = function (S, i) { const o = S.cards && S.cards[i]; if (!o || S.state !== 'level') return; const h = S.hero;
    if (o.t === 'w') S.weapons[o.k] = o.l + 1; else if (o.t === 'p') { S.pas[o.k] = o.l + 1; if (o.k === 'armor') { h.maxHp++; h.hp = Math.min(h.maxHp, h.hp + 1); } } else if (o.t === 'heal') h.hp = h.maxHp; else if (o.t === 'ore') S.bonusOre = (S.bonusOre || 0) + 20;
    S.pending--; S.cards = null; S.state = 'play'; ev(S, 'chosen', o); };
  SP.reroll = function (S) { if (S.state !== 'level' || S.rerolls <= 0) return false; S.rerolls--; S.state = 'play'; openLevel(S); return true; };

  // ════════════ 결과 ════════════
  // 광석: 처치 ÷ 4 + 레벨 × 3 (+ 카드 광석). 이기면 완료 보너스·새 훈장. 지면 절반.
  SP.runOre = S => Math.round(S.kills / 4 + S.lvl * 3 + (S.bonusOre || 0));
  SP.finish = function (fac, ch, S, have, level) { const C = SP.chapter(fac, ch), got = new Set(have || []), won = S.state === 'won' || S.won;
    const ok = { clear: won, rescue: won && S.rescued.length >= C.cages.length, brave: won && S.hero.hp > S.hero.maxHp / 2, hunt: won && S.kills >= SP.killGoal(C, level) };
    const fresh = SP.MEDALS.filter(m => ok[m.id] && !got.has(m.id)).map(m => m.id), base = SP.runOre(S);
    return { ok, fresh, won, medals: [...got, ...fresh], ore: won ? base + SP.BONUS.clear[ch] + fresh.length * SP.BONUS.medal : Math.round(base / 2) }; };
  SP.badgeOf = (prog, fac) => (SP.CHAPTERS[fac] || []).every(c => prog.ch && prog.ch[c.id] && (prog.ch[c.id].medals || []).includes('clear'));
  SP.chOpen = (prog, fac, i) => i === 0 || !!(prog.ch && prog.ch[SP.CHAPTERS[fac][i - 1].id] && (prog.ch[SP.CHAPTERS[fac][i - 1].id].medals || []).includes('clear'));

  // ════════════ 검사용 자동 조종 ════════════
  // 가까운 적·탄·경고를 피하고, 동료·상자·빛 조각 쪽으로. 카드는 무기를 먼저.
  SP.bot = function (S) { const h = S.hero; let x = 0, y = 0;
    for (const f of S.foes) { const dx = h.x - f.x, dy = h.y - f.y; if (Math.abs(dx) > 160 || Math.abs(dy) > 160) continue; const d = hyp(dx, dy); if (d < 150) { const w = (SP.FOES[f.type].boss ? 6 : 1) / Math.max(20, d) ** 1.4; x += dx * w * 60; y += dy * w * 60; }
      if (f.type === 'roller' && f.mode === 'aim') { const px = -f.ay, py = f.ax, side = (h.x - f.x) * px + (h.y - f.y) * py >= 0 ? 1 : -1; x += px * side * 2; y += py * side * 2; }
      if (f.orbs) for (const o of f.orbs) { const ox = h.x - o.x, oy = h.y - o.y, od = hyp(ox, oy); if (od < 60) { x += ox / od * 3; y += oy / od * 3; } } }
    for (const b of S.ebul) { const dx = h.x - b.x, dy = h.y - b.y, d = hyp(dx, dy); if (d < 80) { x += dx / d * 2; y += dy / d * 2; } }
    for (const m of S.marks) { const dx = h.x - m.x, dy = h.y - m.y, d = hyp(dx, dy) || 1; if (d < m.R + 30) { x += dx / d * 4; y += dy / d * 4; } }
    if (S.boss && S.boss.ai && S.boss.ai.mode === 'aim' && S.boss.type === 'driller') { const a = S.boss.ai; x += -a.dy * 3; y += a.dx * 3; }
    const goal = S.cages[0] || S.chests[0]; if (goal) { const dx = goal.x - h.x, dy = goal.y - h.y, d = hyp(dx, dy) || 1; x += dx / d * 3; y += dy / d * 3; }
    let best = null, bd = 220; for (const m of S.gems) { const d = hyp(m.x - h.x, m.y - h.y); if (d < bd) { bd = d; best = m; } } if (best) { x += (best.x - h.x) / bd * 1.2; y += (best.y - h.y) / bd * 1.2; }
    // 벽에 막히면 옆으로
    const d = hyp(x, y); if (d < .05) return { mx: 0, my: 0 }; let mx = x / Math.max(1, d), my = y / Math.max(1, d);
    if (SP.blocked(S, h.x + mx * 14, h.y + my * 14, 11)) { const s2 = (h.botSide = h.botSide || (rnd(S) < .5 ? 1 : -1)); const t = mx; mx = -my * s2; my = t * s2; } else if (rnd(S) < .01) h.botSide = 0;
    return { mx, my }; };
  SP.botChoose = S => { const i = S.cards.findIndex(o => o.t === 'w'); return i >= 0 && rnd(S) < .7 ? i : 0; };
})();
