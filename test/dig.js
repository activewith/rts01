// 특별 작전 「광맥 굴착」: 지도(같은 장·판이면 같은 지도), 땅 파기·광맥 결정, 빛 펌프로 부풀려 터뜨리기·쪼그라듦, 바위 떨어뜨리기(적 깔기·나도 다침),
// 불벌레 불, 눈만 남은 벌레(흙 통과), 자동 조종으로 장 깨기, 결과 별·장 열림. node test/dig.js
const fs = require('fs'), path = require('path'), assert = require('assert'); global.RTS = global.RTS || {};
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/engine/dig.js'), 'utf8'));
const DG = RTS.DG; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mk = o => { const S = DG.create(Object.assign({ ch: 0, level: 'normal' }, o)); S.state = 'play'; return S; };
const run = (S, maxT = 600) => { let t = 0; while (t < maxT && !['won', 'dead'].includes(S.state)) { if (S.state === 'clear') { DG.next(S); continue; } DG.step(S, DG.bot(S), 1 / 60); S.ev.length = 0; t += 1 / 60; } return t; };
const CH = DG.CHAPTERS.pioneers;
ok(CH.length === 3 && CH.every(c => c.rounds.length === 2 && c.say.length && c.win), '개척단 3장 · 장마다 2판');
ok(CH[2].rounds[1].boss && CH[2].clue, '3장 마지막 판은 두더지왕, 단서');

// 1. 지도
{ const a = mk({}), b = mk({}); ok(JSON.stringify(a.g) === JSON.stringify(b.g) && a.foes.length === b.foes.length, '같은 장·판이면 같은 지도');
  ok(a.g[0].every(v => v === 0), '0행은 땅 위'); ok(a.foes.length === CH[0].rounds[0].c, '1판 적 수'); ok(a.rocks.length === CH[0].rocks && a.gems.size === CH[0].gems, '바위·결정 수');
  ok(a.foes.every(f => a.g[f.y][f.x] === 0), '적은 굴 속에서 시작'); ok(a.rocks.every(r => a.g[r.cy + 1][r.x] === 1), '바위 밑은 흙'); }

// 2. 땅 파기·결정
{ const S = mk({}); S.foes = []; S.foes.push({ id: 99, type: 'crawl', x: 0, y: 11, dx: 0, dy: 0, mode: 'walk', inf: 0, need: 99, stun: 99, ghostT: 99 }); const p = S.p; const y0 = p.y;
  for (let i = 0; i < 60; i++) DG.step(S, { mx: 0, my: 1 }, 1 / 60); ok(p.y > y0 + 1 && S.g[Math.round(p.y)][p.x] === 0, '아래로 파 내려간다 ' + p.y.toFixed(2));
  const sp1 = p.y - y0; ok(sp1 < 3.4 && sp1 > 1.8, '흙을 팔 때는 느리다 ' + sp1.toFixed(2));
  const key = [...S.gems][0], [gx, gy] = key.split(',').map(Number); S.p.x = gx; S.p.y = gy - 1; S.g[gy - 1][gx] = 0; for (let i = 0; i < 40; i++) DG.step(S, { mx: 0, my: 1 }, 1 / 60); ok(!S.gems.has(key) && S.gemsGot === 1, '광맥 결정을 캔다');
  // 꺾을 때 칸 가운데에 맞춘다
  S.p.x = 8; S.p.y = 3.5; S.g[3][8] = S.g[4][8] = 0; DG.step(S, { mx: 1, my: 0 }, 1 / 60); ok(S.p.x === 8 && S.p.y !== 3.5, '옆으로 꺾기 전에 줄을 맞춘다'); }

// 3. 빛 펌프
{ const S = mk({}); const p = S.p, f = S.foes[0]; S.foes = [f]; f.x = p.x + 2; f.y = p.y; f.stun = 99; for (let x = p.x; x <= f.x; x++) S.g[p.y][x] = 0; p.fx = 1; p.fy = 0;
  let pumped = 0; for (let i = 0; i < 60 * 3 && !f.dead; i++) { DG.step(S, { pump: true }, 1 / 60); for (const e of S.ev) if (e.k === 'pump') pumped++; S.ev.length = 0; }
  ok(f.dead && pumped === 4, '누르고 있으면 4번에 터진다 ' + pumped); ok(S.state === 'clear', '적을 모두 물리치면 판 끝'); }
{ const S = mk({}); const p = S.p, f = S.foes[0]; S.foes = [f, S.foes[1]]; S.foes[1].stun = 99; f.x = p.x - 2; f.y = p.y; f.stun = 99; for (let x = f.x; x <= p.x; x++) S.g[p.y][x] = 0; p.fx = -1;
  for (let i = 0; i < 40; i++) DG.step(S, { pump: true }, 1 / 60); ok(f.inf >= 1 && !f.dead, '펌프 중'); const k = f.inf; for (let i = 0; i < 60 * 3; i++) DG.step(S, {}, 1 / 60); ok(f.inf < k, '떼면 쪼그라든다');
  S.g[p.y][p.x - 1] = 1; f.inf = 0; for (let i = 0; i < 40; i++) DG.step(S, { pump: true }, 1 / 60); ok(f.inf === 0, '흙에 막히면 펌프가 안 닿는다'); }

// 4. 바위
{ const S = mk({}); const r = S.rocks[0], f = S.foes[0]; S.foes = [f, S.foes[1]]; S.foes[1].stun = 99; S.p.x = 0; S.p.y = 0; S.p.inv = 99;
  for (let y = r.cy + 1; y < r.cy + 4 && y < DG.H; y++) S.g[y][r.x] = 0; f.x = r.x; f.y = Math.min(DG.H - 1, r.cy + 2); f.stun = 99; f.mode = 'walk';
  let crushed = false; for (let i = 0; i < 120; i++) { DG.step(S, {}, 1 / 60); if (S.ev.some(e => e.k === 'crushed')) crushed = true; S.ev.length = 0; } ok(crushed && f.dead, '바위가 떨어져 적을 깐다'); ok(!S.rocks.includes(r), '떨어진 바위는 부서진다'); }
{ const S = mk({}); const r = S.rocks[0]; S.foes.forEach(f => f.stun = 99); S.g[r.cy + 1][r.x] = 0; S.p.x = r.x; S.p.y = r.cy + 1; S.p.inv = 0;
  for (let i = 0; i < 30; i++) DG.step(S, {}, 1 / 60); ok(r.st === 'rest', '바로 밑에 서 있으면 떨어지지 않는다(피할 틈)');
  S.g[r.cy + 2][r.x] = 0; S.g[Math.min(DG.H - 1, r.cy + 3)][r.x] = 0; S.p.y = r.cy + 2; const h0 = S.hearts; for (let i = 0; i < 120; i++) DG.step(S, {}, 1 / 60); ok(S.hearts === h0 - 1, '바위에 깔리면 하트를 잃는다'); }

// 5. 불벌레·눈만 남은 벌레
{ const S = mk({ ch: 1 }); const fire = S.foes.find(f => f.type === 'fire'); ok(fire, '2장에는 불벌레'); S.foes = [fire]; const p = S.p; fire.x = p.x + 3; fire.y = p.y; fire.cd = 0; fire.ghostT = 99; p.inv = 0;
  let hit = false; for (let i = 0; i < 120; i++) { DG.step(S, {}, 1 / 60); if (S.ev.some(e => e.k === 'hurt')) hit = true; S.ev.length = 0; } ok(hit, '같은 줄이면 불(흙도 지난다)에 다친다'); }
{ const S = mk({}); const f = S.foes[0]; S.foes = [f]; f.ghostT = 0; S.p.inv = 99; DG.step(S, {}, 1 / 60); ok(f.mode === 'ghost', '시간이 지나면 눈만 남는다');
  const d0 = Math.hypot(f.x - S.p.x, f.y - S.p.y); for (let i = 0; i < 60; i++) DG.step(S, {}, 1 / 60); ok(Math.hypot(f.x - S.p.x, f.y - S.p.y) < d0 - .5, '흙을 뚫고 다가온다'); }

// 6. 자동 조종으로 장 깨기(쉬움은 세 장 모두, 보통은 1·2장)
for (const [lv, ch] of [['easy', 0], ['easy', 1], ['easy', 2], ['normal', 0], ['normal', 1]]) { const S = mk({ ch, level: lv }); const t = run(S); ok(S.state === 'won', `${lv} ${ch + 1}장: ${S.state} ${t.toFixed(0)}초 하트 ${S.hearts}/${S.maxHearts}`); ok(S.pops >= CH[ch].rounds.reduce((a, r) => a + (r.c || 0) + (r.f || 0), 0), '적을 모두 물리침 ' + S.pops); }
{ const S = mk({ ch: 0 }); let t = 0; while (t < 120 && S.state === 'play') { DG.step(S, { mx: 0, my: 0 }, 1 / 60); t += 1 / 60; } ok(S.state === 'dead', '가만히 있으면 결국 쓰러진다'); }

// 7. 결과
{ const S = mk({}); S.state = 'won'; S.lost = 0; S.gemsGot = S.gemsAll; const r = DG.finish(S, []); ok(r.ok.clear && r.ok.safe && r.ok.gems && r.fresh.length === 3, '별 셋');
  S.lost = 1; const r2 = DG.finish(S, ['clear']); ok(!r2.ok.safe && !r2.fresh.includes('clear'), '이미 받은 별은 새로 아님');
  ok(DG.chOpen({ ch: {} }, 'pioneers', 0) && !DG.chOpen({ ch: {} }, 'pioneers', 1) && DG.chOpen({ ch: { g1: { stars: ['clear'] } } }, 'pioneers', 1), '앞 장을 깨면 다음 장'); }
console.log('dig ok', n);
