// 특별 작전 「빛의 훈장」 사관학교 훈련: 장·코스 구성, 자동 조종으로 9코스 × 3난이도 × 여러 시드 통과, 미로(완전 미로·문이 길을 막음·열쇠 위치·동료·레이저 박자·누르기 걷기),
// 사격장(아군 표적 실수·시간 초과), 달리기(부딪힘·구덩이·자석), 신호(틀림·다시 보기), 능력치·강화·계급·특별 훈장(빛 방패), 훈장·보상, 장 열림. node test/special.js
const fs = require('fs'), path = require('path'), assert = require('assert'); global.RTS = global.RTS || {};
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/engine/special.js'), 'utf8'));
const SP = RTS.SP; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mk = (o, play = true) => { const S = SP.create(Object.assign({ fac: 'pioneers', ch: 0, sec: 0, up: {}, level: 'normal', seed: 5 }, o)); if (play) S.state = 'play'; return S; };
const run = (S, inp, maxT = 400) => { let t = 0; while (S.state === 'play' && t < maxT) { SP.step(S, inp ? inp(S, t) : SP.bot(S), 1 / 60); t += 1 / 60; S.ev.length = 0; } return t; };
const CH = SP.CHAPTERS.pioneers;
ok(CH.length === 3 && CH.every(c => c.secs.length === 3 && c.secs[2].kind === 'maze'), '개척단 3장 × (훈련 2 + 미로 시험)');
ok(['gallery', 'run', 'memo'].every(k => CH.some(c => c.secs.some(s => s.kind === k))), '훈련 세 종류가 모두 나온다');
ok(CH.every(c => c.secs.every(s => (s.say || []).length >= 1)), '코스마다 대사');

// 1. 자동 조종(아이처럼 실수하지는 않지만 무적은 아님)으로 모든 코스 통과
for (const level of ['easy', 'normal', 'hard']) for (let ch = 0; ch < 3; ch++) for (let sec = 0; sec < 3; sec++) for (const seed of [3, 11, 29]) {
  const S = mk({ ch, sec, level, seed }), t = run(S); ok(S.state === 'won', `${level} ${ch + 1}-${sec + 1} ${S.sec.name} 시드 ${seed}: ${S.state} (${t.toFixed(0)}초, 하트 ${S.hearts})`);
  if (S.kind === 'maze') ok(S.score.cages === 3, `${level} ${ch + 1}-3 동료 셋 구출`);
  ok(SP.ratio(S) >= 0 && SP.ratio(S) <= 1 && S.score.ore > 0, '점수 비율·광석'); }

// 2. 미로 구조
for (let ch = 0; ch < 3; ch++) for (const level of ['easy', 'normal', 'hard']) { const S = mk({ ch, sec: 2, level }), N = S.cols * S.rows, c = S.sec;
  const all = SP.mazeBfs(S, S.start); ok([...all.dist].every(d => d >= 0), `${ch + 1}장 ${level}: 모든 칸에 갈 수 있다`);
  let edges = 0; for (let m = 0; m < N; m++) { if (S.open[m] & 2) edges++; if (S.open[m] & 4) edges++; } ok(edges === N - 1, '완전 미로(길이 하나뿐) → 문이 길을 확실히 막는다');
  for (let m = 0; m < N; m++) for (const k in SP.DIRS) { const to = SP.canGo(S, m, k); if (to >= 0) ok(SP.canGo(S, to, { u: 'd', d: 'u', l: 'r', r: 'l' }[k]) === m, '벽은 양쪽이 같다'); }
  ok(S.doors.length === c.doors && S.keys.length === c.doors, `문 ${c.doors}개, 열쇠 ${c.doors}개`);
  S.doors.forEach((d, i) => { const block = m => S.doors.slice(i).some(x => x.cell === m), b = SP.mazeBfs(S, S.start, block);
    ok(b.dist[S.exit] < 0, `${ch + 1}장 문 ${i + 1}을 열지 않으면 출구에 못 간다`); ok(b.dist[S.keys[i].cell] >= 0, `열쇠 ${i + 1}은 문 ${i + 1} 앞쪽에 있다`);
    if (i > 0) { const b0 = SP.mazeBfs(S, S.start, m => S.doors.slice(i - 1).some(x => x.cell === m)); ok(b0.dist[S.keys[i].cell] < 0, `열쇠 ${i + 1}은 문 ${i} 너머(차례대로)`); } });
  ok(S.cages.length === 3 && new Set(S.cages.map(q => q.cell)).size === 3, '갇힌 동료 셋');
  const used = [S.start, S.exit, ...S.doors.map(d => d.cell), ...S.keys.map(q => q.cell), ...S.cages.map(q => q.cell), ...S.lasers.map(l => l.cell), ...S.orbs.map(o => o.cell)]; ok(new Set(used).size === used.length, '칸마다 물건 하나');
  ok(S.lasers.length >= Math.min(c.lasers, 1) && S.lasers.length <= c.lasers, `레이저 ${S.lasers.length}/${c.lasers}`);
  const S2 = mk({ ch, sec: 2, level, seed: 999 }); ok(S2.open.join() === S.open.join(), '같은 장·난이도면 같은 미로(시드와 무관하게 설계된 판)'); }
{ const a = mk({ ch: 0, sec: 2, level: 'easy' }), b = mk({ ch: 0, sec: 2, level: 'hard' }); ok(a.open.join() !== b.open.join(), '난이도마다 다른 미로'); }

// 3. 미로 규칙: 문·열쇠, 레이저, 출구, 누르기 걷기
{ const S = mk({ ch: 0, sec: 2 }), d = S.doors[0], b = SP.mazeBfs(S, S.start), path = SP.mazePath(b, d.cell);
  for (const m of path.slice(0, -1)) { const k = Object.keys(SP.DIRS).find(k => SP.canGo(S, S.pc, k) === m); S.lasers = []; SP.mazeMove(S, k); }
  const k = Object.keys(SP.DIRS).find(k => SP.canGo(S, S.pc, k) === d.cell), before = S.pc; ok(SP.mazeMove(S, k) === 'door' && S.pc === before && !d.open, '열쇠 없으면 문이 안 열린다');
  S.keys[0].got = true; ok(SP.mazeMove(S, k) === 'ok' && S.pc === d.cell && d.open, '열쇠가 있으면 문이 열리고 지나간다'); }
{ const S = mk({ ch: 1, sec: 2 }), l = S.lasers[0]; ok(l, '2장 미로에 레이저');
  const seq = Array.from({ length: 8 }, (_, t) => SP.laserOn(S, l, t)); ok(seq.includes(true) && seq.includes(false), '레이저는 켜졌다 꺼졌다 한다 ' + seq.map(x => x ? 1 : 0).join(''));
  const i = S.main.indexOf(l.cell), prev = S.main[i - 1]; S.pc = prev; S.prevc = prev; const k = Object.keys(SP.DIRS).find(k => SP.canGo(S, prev, k) === l.cell);
  while (!SP.laserOn(S, l, S.turn + 1)) S.turn++; const h0 = S.hearts; ok(SP.mazeMove(S, k) === 'hurt' && S.hearts === h0 - 1 && S.pc === prev, '켜진 레이저로 들어가면 하트 -1, 제자리');
  // 눌러서 걸으면 켜질 레이저 앞에서 기다린다(하트를 잃지 않는다)
  S.turn = 0; while (!SP.laserOn(S, l, S.turn + 1)) S.turn++; const h1 = S.hearts, t0 = S.turn, x = l.cell % S.cols, y = (l.cell / S.cols) | 0;
  SP.step(S, { cell: [x, y] }, 1 / 60); ok(S.hearts === h1 && S.pc === prev && S.turn === t0 + 1, '누르기 걷기: 켜진 레이저 앞에서 한 박자 기다림');
  for (let j = 0; j < 30 && S.pc !== l.cell; j++) { SP.step(S, { cell: [x, y] }, 1 / 60); for (let q = 0; q < 12; q++) SP.step(S, {}, 1 / 60); }
  ok(S.pc === l.cell && S.hearts === h1, '계속 누르면 레이저가 꺼졌을 때 지나간다'); }
{ const S = mk({ ch: 0, sec: 2 }); S.pc = S.exit; S.cages.forEach(q => q.got = false); S.score.cages = 0; const nb = Object.keys(SP.DIRS).find(k => SP.canGo(S, S.exit, k) >= 0), back = SP.canGo(S, S.exit, nb);
  S.pc = back; S.doors.forEach(d => d.open = true); const k = Object.keys(SP.DIRS).find(k => SP.canGo(S, back, k) === S.exit); SP.mazeMove(S, k);
  ok(S.atExit && S.state === 'play', '동료가 남으면 출구에서 바로 끝나지 않고 묻는다'); SP.step(S, { leave: true }, 1 / 60); ok(S.state === 'won', '나가기를 누르면 끝'); }
{ const S = mk({ ch: 0, sec: 2 }), x = S.pc % S.cols, y = (S.pc / S.cols) | 0;
  ok(SP.mazeTapCell(S, x, y)[0].k === 'wait', '내 칸 누르기 = 기다리기'); ok(SP.mazeTapCell(S, x + 3, y).length === 3 && SP.mazeTapCell(S, x + 3, y)[0].k === 'r', '같은 줄 = 그 칸까지'); ok(SP.mazeTapCell(S, x + 2, y - 4).length === 1 && SP.mazeTapCell(S, x + 2, y - 4)[0].k === 'u', '다른 곳 = 먼 쪽으로 한 칸');
  const h = SP.mazeHint(S); ok(h.length > 0 && h.length <= 10, '길 보기: 다음 길 최대 10칸'); const hn = S.hintN; SP.step(S, { hint: true }, 1 / 60); ok(S.hint && S.hintN === hn - 1, '길 보기 횟수 줄어듦');
  const tk = SP.mazeHint(S), b = SP.mazeBfs(S, S.pc); ok(SP.mazePath(b, S.keys[0].cell).slice(0, 10).join() === tk.join(), '열쇠가 없으면 길 보기는 열쇠로 안내'); }

// 4. 사격장
{ const S = mk({ ch: 0, sec: 0 }); run(S, () => ({}), 6); const t = S.tg.find(q => q.kind === 'ally') || (() => { for (let i = 0; i < 2000 && !S.tg.some(q => q.kind === 'ally'); i++) SP.step(S, {}, 1 / 60); return S.tg.find(q => q.kind === 'ally'); })();
  ok(t, '아군 표적이 나온다'); t.t = Math.max(t.t, .2); const h = S.hearts; SP.step(S, { taps: [{ x: t.x, y: t.y - 14 }] }, 1 / 60); ok(S.hearts === h - 1, '아군 표적을 누르면 하트 -1'); }
{ const S = mk({ ch: 0, sec: 0 }); run(S, () => ({})); ok(S.state === 'dead' && S.why === 'time', '아무것도 안 누르면 시간 초과로 실패'); }
{ const S = mk({ ch: 0, sec: 0 }); SP.step(S, { taps: [{ x: 5, y: 5 }] }, 1 / 60); ok(S.hearts === S.st.hearts, '빈 곳을 눌러도 벌이 없다'); }
{ const a = mk({ ch: 0, sec: 0, level: 'easy' }), b = mk({ ch: 0, sec: 0, level: 'hard' }); ok(a.goal < b.goal, '쉬움은 목표가 적다'); run(a, () => ({}), 3); run(b, () => ({}), 3); const la = a.tg[0], lb = b.tg[0]; ok(la && lb && la.life > lb.life, '쉬움은 표적이 오래 머문다');
  const c = mk({ ch: 0, sec: 0, up: { calm: 2 } }); run(c, () => ({}), 3); const d = mk({ ch: 0, sec: 0 }); run(d, () => ({}), 3); ok(c.tg[0].life > d.tg[0].life, '침착함 강화: 표적이 오래 머문다'); }

// 5. 달리기
{ const S = mk({ ch: 0, sec: 1 }); const t = run(S, () => ({})); ok(S.state === 'dead' && S.score.mist >= S.st.hearts, `안 뛰면 부딪혀 실패 (${t.toFixed(0)}초)`); }
{ const S = mk({ ch: 0, sec: 1 }), pit = S.ob.find(o => o.k === 'pit'); ok(pit, '구덩이가 있다'); S.p.x = pit.x + 10; const h = S.hearts; run(S, () => ({}), 3); ok(S.hearts < h && S.p.x > pit.x + pit.w, '구덩이에 빠지면 하트 -1, 건너편에서 다시'); }
{ const S = mk({ ch: 0, sec: 1 }); SP.step(S, { tap: true }, 1 / 60); ok(!S.p.ground && S.p.jumps === 1, '탭 = 점프'); for (let i = 0; i < 10; i++) SP.step(S, {}, 1 / 60); SP.step(S, { tap: true }, 1 / 60); ok(S.p.jumps === 2, '공중에서 한 번 더 = 두 번 뛰기'); const v = S.p.vy; SP.step(S, { tap: true }, 1 / 60); ok(S.p.jumps === 2 && S.p.vy > v, '세 번은 못 뛴다'); }
ok(CH[2].secs[0].kind === 'run' && mk({ ch: 2, sec: 0 }).ob.some(o => o.k === 'tall'), '3장 달리기에는 두 번 뛰어야 넘는 높은 상자');
ok(!mk({ ch: 0, sec: 1 }).ob.some(o => o.k === 'tall'), '1장 달리기에는 높은 상자가 없다');
{ const a = mk({ ch: 0, sec: 1, up: { magnet: 2 } }), b = mk({ ch: 0, sec: 1 }); run(a); run(b); ok(a.score.good >= b.score.good, `빛 자석: 빛 조각을 더 많이 ${a.score.good} ≥ ${b.score.good}`); }
{ const a = mk({ ch: 0, sec: 1, level: 'easy' }), b = mk({ ch: 0, sec: 1, up: { calm: 2 } }), c = mk({ ch: 0, sec: 1 }); ok(a.speed < c.speed && b.speed < c.speed, '쉬움·침착함은 달리기가 느리다'); }

// 6. 신호 기억
{ const S = mk({ ch: 1, sec: 0 }); ok(S.lens.join() === '2,3,4,5', '1단계 길이 2~5'); ok(mk({ ch: 1, sec: 0, level: 'easy' }).lens[0] === 2 && mk({ ch: 1, sec: 0, level: 'hard' }).lens.join() === '3,4,5,6', '난이도에 따라 길이(최소 2)');
  const wrong = S => { for (let i = 0; i < 900 && S.ph !== 'bad'; i++) SP.step(S, S.ph === 'input' ? { pad: (S.seq[S.idx] + 1) % 4 } : {}, 1 / 60); };
  wrong(S); ok(S.hearts === S.st.hearts - 1 && S.ph === 'bad', '틀리면 하트 -1');
  for (let i = 0; i < 900 && S.round < 1; i++) SP.step(S, S.ph === 'input' ? { pad: S.seq[S.idx] } : {}, 1 / 60); ok(S.round >= 1 && S.score.good === 0, '틀린 단계는 다시 맞혀도 첫 시도 점수 없음');
  const r0 = S.replays; for (let i = 0; i < 600 && S.ph !== 'input'; i++) SP.step(S, {}, 1 / 60); SP.step(S, { replay: true }, 1 / 60); ok(S.replays === r0 - 1 && S.ph === 'show', '다시 보기: 다시 보여 주고 횟수 -1'); }
ok(mk({ ch: 1, sec: 0, up: { memo: 3 } }).replays === 4, '기억 도우미 강화: 다시 보기 1 + 3');

// 7. 능력치·특별 훈장(빛 방패)
{ const s = SP.stats({}, { rank: 0 }); ok(s.hearts === 3 && s.replays === 1 && s.hints === 1 && !s.aegis, '기본 능력치');
  ok(SP.stats({ hp: 3 }, { rank: 5 }).hearts === 8, '갑옷 +3, 계급 보너스 +2'); ok(SP.stats({}, { badge: true }).aegis, '특별 훈장 = 빛 방패');
  const S = mk({ ch: 1, sec: 0, badge: true }); for (let i = 0; i < 900 && S.ph !== 'bad'; i++) SP.step(S, S.ph === 'input' ? { pad: (S.seq[S.idx] + 1) % 4 } : {}, 1 / 60); ok(S.hearts === S.st.hearts && !S.aegis, '빛 방패가 첫 실수를 막는다'); }
ok(SP.upCost(0) === 120 && SP.upCost(2) === 450 && SP.upCost(3) === Infinity, '강화 비용');

// 8. 훈장·보상·열림
{ const r = SP.finish('pioneers', 0, { ore: 100, cages: 3, deaths: 0, ratios: [1, .9, .8] }, []); ok(r.fresh.length === 4 && r.ore === 100 + 150 + 4 * 80, '훈장 넷 + 보상');
  const r2 = SP.finish('pioneers', 1, { ore: 50, cages: 2, deaths: 1, ratios: [.5, .6, .7] }, ['clear']); ok(r2.ok.clear && !r2.ok.rescue && !r2.ok.brave && !r2.ok.star && !r2.fresh.length && r2.ore === 50 + 200, '이미 받은 훈장은 보너스 없음, 조건 미달은 못 받음'); }
{ const p = { ch: {} }; ok(SP.chOpen(p, 'pioneers', 0) && !SP.chOpen(p, 'pioneers', 1), '1장만 열림'); p.ch.t1 = { medals: ['clear'] }; ok(SP.chOpen(p, 'pioneers', 1) && !SP.badgeOf(p, 'pioneers'), '1장을 마치면 2장'); p.ch.t2 = p.ch.t3 = { medals: ['clear'] }; ok(SP.badgeOf(p, 'pioneers'), '세 장 모두 → 특별 훈장'); }
// 9. 결정성
{ const a = mk({ ch: 1, sec: 1, seed: 77 }), b = mk({ ch: 1, sec: 1, seed: 77 }); run(a); run(b); ok(JSON.stringify(a.score) === JSON.stringify(b.score), '같은 시드면 같은 결과'); }
console.log('special ok', n);
