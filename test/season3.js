// 시즌 3 「빛의 대지」: 미션 생성·진행, 맵 연결성, 빛 탑·잿빛 웅덩이, 옛 기록판(명령 s3act), 지휘관 결정과 다음 장 시작, 첫 기록 재생, 해금. node test/season3.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23', 'data/season3']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const mk = (id, level = 'normal', carry, seed = 5) => { const G = RTS.createGame(RTS.campGameOpts(id, level, seed, RTS.defaultSettings(), carry, {})); G.lines = []; RTS.on(G, 'story', d => G.lines.push(d.who + ': ' + d.text)); return G; };
const cmd = (G, c) => { RTS.command(G, 0, c); run(G, .2); };
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const P = RTS.campGroup('s3pro'), S = RTS.campGroup('s3solo'); ok(P && S && P.s3 && S.s3 && P.missions.length === 1 && S.missions.length === 5, '시즌 3 묶음');
const all = P.missions.concat(S.missions);

// 1. 모든 장·난이도가 만들어지고 40초 돌아간다. 빛 탑은 시즌 3에서만 지을 수 있다
for (const M of all) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv); run(G, 40); ok(!G.over, M.id + ' ' + lv + ' 40초 진행'); ok(RTS.techOk(G.teams[0], D.p_ltower), M.id + ' 빛 탑 가능'); }
{ const G = RTS.createGame({ map: 'ridge', players: [{ faction: 'pioneers' }, { faction: 'ironclad', ai: 'normal' }], seed: 3 }); ok(!RTS.techOk(G.teams[0], D.p_ltower), '자유 전투에선 빛 탑 없음'); ok(D.p_worker.builds.includes('p_ltower') && D.p_ltower.campOnly, '공병 건설 목록(시즌 3 전용)'); }

// 2. 맵 연결성(지상 경로)
const reach = (G, a, b) => { const p = RTS.findPath(G, a[0], a[1], { x: b[0], y: b[1] }), l = p[p.length - 1]; return l && Math.hypot(l[0] - b[0], l[1] - b[1]) < 3; };
for (const [id, pts] of [['s3_0', [[26, 52], [44, 30], [80, 66]]], ['s3_1', [[22, 64], [42, 66], [30, 32], [60, 20], [82, 58], [94, 36]]], ['s3_2', [[22, 64], [70, 30], [100, 16], [92, 58]]],
  ['s3_3', [[8, 36], [60, 36], [60, 62], [60, 36], [122, 36]]], ['s3_4', [[20, 82], [46, 38], [74, 38], [60, 22]]], ['s3_5', [[22, 88], [56, 28], [86, 28], [70, 54], [70, 44]]]]) for (const seed of [1, 5, 9]) {
  const G = mk(id, 'normal', undefined, seed); for (const u of G.ents) if (D[u.def].kind === 'unit') u.dead = true; RTS.census(G);
  for (let i = 1; i < pts.length; i++) ok(reach(G, pts[i - 1], pts[i]), `${id} 시드${seed} ${pts[i - 1]} → ${pts[i]} 걸어서 닿음`); }

// 3. 빛 탑: 둘레 7칸 웅덩이를 밝힌다, 밝힌 웅덩이에서는 파수꾼이 나오지 않는다, 탑이 부서지면 다시 어둡다
{ const G = mk('s3_1'); run(G, 1); const A = G.camp.flags.ash; ok(A.length === 5 && A.every(a => !a[2]), '웅덩이 5 모두 어둠');
  const t = C.building(G, 0, 'p_ltower', A[0][0] + 4, A[0][1]); run(G, 1); ok(A[0][2] === 1 && A.filter(a => a[2]).length === 1, '탑 하나 → 웅덩이 하나 밝힘');
  const far = C.building(G, 0, 'p_ltower', A[1][0] + 9, A[1][1]); run(G, 1); ok(!A[1][2], '7칸 밖이면 그대로');
  const g0 = G.ents.filter(e => e.team === C.npc(G)).length; run(G, 120); ok(G.ents.filter(e => e.team === C.npc(G)).length > g0, '어두운 웅덩이에서 파수꾼이 나온다');
  RTS.kill(G, t); run(G, 1); ok(!A[0][2], '탑이 부서지면 다시 어둠'); }
// 1장 끝까지: 병영 + 탑 2 → 웅덩이 4 → 성공
{ const G = mk('s3_1'); run(G, 2); const h = C.hq(G, 0); C.building(G, 0, 'p_barracks', h.x + 7, h.y - 1); for (const a of G.camp.flags.ash.slice(0, 2)) C.building(G, 0, 'p_ltower', a[0] + 3, a[1]); run(G, 2); ok(G.camp.stage === 1, '1장 1단계 끝');
  for (const a of G.camp.flags.ash.slice(2, 4)) C.building(G, 0, 'p_ltower', a[0] + 3, a[1]); run(G, 2); ok(G.over && G.camp.result.win, '1장 성공'); }

// 4. 옛 기록판: 명령 s3act(tab)으로만 해독. 밝혀야 하는 기록판은 밝힌 뒤에만. 지금 단계에 없는 기록판은 무시
{ const G = mk('s3_2'); run(G, 2); ok(RTS.S3.prompts(G).some(q => q.kind === 'tab' && q.id === 'ruin' && q.lit), '2장 기록판 묻기');
  cmd(G, { type: 's3act', kind: 'tab', id: 'nope' }); ok(G.camp.stage === 0, '없는 기록판 무시'); cmd(G, { type: 's3act', kind: 'tab', id: 'ruin' }); run(G, 1); ok(G.camp.stage === 1 && G.camp.flags.tab_ruin, '해독 → 다음 단계');
  ok(G.lines.some(l => l.includes('도둑으로 오해')), '해독 대사'); for (const id of G.camp.flags.wardens) RTS.kill(G, G.byId[id]); run(G, 2); ok(G.over && G.camp.result.win, '2장 성공'); }
{ const G = mk('s3_4'); run(G, 2); const q = RTS.S3.prompts(G); ok(q.filter(x => x.kind === 'tab').length === 3 && q.every(x => !x.lit), '4장 기록판 셋, 모두 어둠');
  cmd(G, { type: 's3act', kind: 'tab', id: 'a' }); ok(!G.camp.flags.tab_a, '어두우면 해독 안 됨');
  for (const a of G.camp.flags.ash) C.building(G, 0, 'p_ltower', a[0] + 3, a[1] + 2); run(G, 1); ok(RTS.S3.prompts(G).every(x => x.lit), '밝힌 뒤 해독 가능');
  for (const id of ['a', 'b', 'c']) cmd(G, { type: 's3act', kind: 'tab', id }); run(G, 2); ok(G.over && G.camp.result.win, '4장 성공'); }

// 5. 지휘관 결정(3장): 묻고 → 한 번만 받는다. 데려오기면 대원 2 합류 + 다음 장 병력, 바로 가기면 다음 장 자원
const fork = v => { const G = mk('s3_3'); run(G, 1); const me = () => G.ents.filter(e => e.team === 0 && !e.dead && D[e.def].kind === 'unit');
  for (const u of me()) { u.x = u.px = 60 + (u.id % 3); u.y = u.py = 36 + (u.id % 2); u.order = null; } run(G, 2); ok(G.camp.stage === 1 && G.camp.flags.ask && G.camp.flags.ask.opts.length === 2, '갈림길에서 결정 묻기');
  ok(RTS.S3.prompts(G).some(q => q.kind === 'choice'), '화면에 결정 창'); cmd(G, { type: 's3act', kind: 'choice', ask: 'fork', v }); cmd(G, { type: 's3act', kind: 'choice', ask: 'fork', v: 1 - v }); run(G, 1);
  ok(G.camp.flags.ch_fork === v && !G.camp.flags.ask, '결정은 한 번만 ' + v + ' ' + G.camp.flags.ch_fork + ' ' + JSON.stringify(G.camp.flags.ask) + G.over); const n0 = me().length;
  if (v === 0) { for (const u of me()) { u.x = u.px = 60; u.y = u.py = 61; u.order = null; } for (const e of G.ents) if (e.team === C.npc(G) && Math.hypot(e.x - 60, e.y - 62) < 12) RTS.kill(G, e); run(G, 2); ok(me().length >= n0 + 2, '다친 대원 둘 합류'); }
  for (const u of me()) { u.x = u.px = 121; u.y = u.py = 36; u.order = null; } run(G, 3); ok(G.over && G.camp.result.win, '3장 성공 ' + v); return RTS.campDef('s3_3').carryOut(G); };
const cs = fork(0), cr = fork(1); ok(cs.s3fork === 'save' && cr.s3fork === 'rush', '결정 이어받기');
{ const a = mk('s3_4', 'normal', cs), b = mk('s3_4', 'normal', cr), u = G => G.ents.filter(e => e.team === 0 && D[e.def].kind === 'unit').length;
  ok(u(a) > u(b) && b.teams[0].res.ore > a.teams[0].res.ore, `데려오기 → 병력 ${u(a)}·광석 ${a.teams[0].res.ore} / 바로 가기 → 병력 ${u(b)}·광석 ${b.teams[0].res.ore}`); }

// 6. 5장: 웅덩이 셋이 어두운 동안 첫 기록은 다시 맞춰진다 → 밝히면 쓰러뜨릴 수 있다 → 마지막 기록판
{ const G = mk('s3_5'); run(G, 2); const B = G.byId[G.camp.flags.boss[0]], mx = RTS.stat(G, B, 'hp'); B.hp = mx * .3; run(G, 5); ok(B.hp > mx * .6, '어두운 동안 첫 기록 재생 ' + Math.round(B.hp / mx * 100) + '%');
  for (const a of G.camp.flags.ash) C.building(G, 0, 'p_ltower', a[0] + 3, a[1] + 3); run(G, 2); ok(G.camp.stage === 1, '웅덩이 셋 → 2단계'); B.hp = mx * .3; run(G, 3); ok(B.hp < mx * .35, '밝힌 뒤엔 재생 없음');
  RTS.kill(G, B); run(G, 2); ok(G.camp.stage === 2 && RTS.S3.prompts(G).some(q => q.id === 'gate'), '마지막 기록판'); cmd(G, { type: 's3act', kind: 'tab', id: 'gate' }); run(G, 2); ok(G.over && G.camp.result.win, '5장 성공'); }
// 프롤로그: 탑 → 한별 잠 → 파수꾼 막기
{ const G = mk('s3_0'); run(G, 1); const a = G.camp.flags.ash[0]; C.building(G, 0, 'p_ltower', a[0] + 3, a[1]); run(G, 25); ok(G.camp.stage === 2, '프롤로그 3단계'); const h = G.byId[G.camp.flags.hero]; ok(h && h.inside, '한별이 잠듦');
  for (const e of G.ents) if (e.team === C.npc(G)) RTS.kill(G, e); run(G, 2); ok(G.over && G.camp.result.win, '프롤로그 성공'); }

// 7. 결정성: 같은 시드·같은 명령이면 같은 상태
{ const h = id => { const G = mk(id, 'normal', undefined, 7); run(G, 90); return RTS.hash ? RTS.hash(G) : JSON.stringify(G.ents.map(e => [e.def, Math.round(e.x * 10), Math.round(e.y * 10), Math.round(e.hp)])); };
  for (const id of ['s3_1', 's3_5']) ok(h(id) === h(id), id + ' 결정성'); }

// 8. 해금: 시즌 2 최종장(s2c_5) 전에는 보이지 않는다 → 프롤로그 → 개척단 5장
{ const p = { done: {} }; let s = RTS.campStatus(p); ok(!s.visible(P) && !s.s3.open, '처음엔 안 보임');
  p.done.s2c_5 = { best: 1 }; s = RTS.campStatus(p); ok(s.visible(P) && s.groupOpen(P) && !s.groupOpen(S) && !s.open('s3_0') && !s.s3.spDone, '시즌 2 끝 → 먼저 특별 작전 다시 하기');
  p.done[RTS.S3.replay.id] = { best: 0, sp: 1 }; s = RTS.campStatus(p); ok(s.s3.spDone && s.open('s3_0') && !s.open('s3_1'), '단서 찾기 → 프롤로그');
  ok(RTS.S3.first === 's3_0' && RTS.S3.replay.fac === 'swarm' && RTS.S3.replay.ch === 2, '시작 장면 = 포자군락 3장');
  p.done.s3_0 = { best: 1 }; s = RTS.campStatus(p); ok(s.groupOpen(S) && s.open('s3_1') && !s.open('s3_2') && s.s3.proDone, '프롤로그 → 1장');
  p.done.s3_0 = { best: 1, learn: false }; ok(!RTS.campStatus(p).groupOpen(S), '학습 미션 남으면 안 열림'); }
// 9. 단서: 특별 작전 마지막 장(포자군락 3장)에 「기억의 열쇠」, 시즌 3 이야기가 그 돌을 잇는다
{ (0, eval)(fs.readFileSync(path.join(__dirname, '../src/engine/special.js'), 'utf8')); const SP = RTS.SP, Ch = SP.chapter(RTS.S3.replay.fac, RTS.S3.replay.ch);
  ok(Ch && Ch.id === 's3' && Ch === SP.CHAPTERS.swarm.slice(-1)[0] && SP.CLUES[Ch.clue] && SP.CLUES[Ch.clue].name === '기억의 열쇠', '마지막 장에 단서');
  ok(RTS.S3.story[0].includes('기억의 열쇠') && RTS.campDef('s3_0').brief[0].includes('기억의 열쇠') && RTS.campDef('s3_5').win.some(l => l[1].includes('기억의 열쇠')), '시즌 3 이야기에 단서'); }
// 습격 완화(2026-12-24): 웅덩이를 하나도 못 밝힌 느린 플레이도 견딘다. 빛 탑 없이 병력을 더 뽑지 않는 자동 본진이 12분 버틴다
for (const id of ['s3_1', 's3_2', 's3_5']) for (const [lv, live] of [['easy', 4], ['normal', 5]]) { const G = RTS.createGame(RTS.campGameOpts(id, lv, 7, RTS.defaultSettings(), {}, {})); G.teams[0].ai = 'beginner'; let mx = 0; for (let i = 0; i < 720 * RTS.HZ && !G.over; i++) { if (i % RTS.HZ === 0) { mx = Math.max(mx, (G.camp.flags.raid || []).filter(q => G.byId[q] && !G.byId[q].dead).length); if (G.ents.filter(e => e.team === 0 && !e.dead && RTS.defs.entities[e.def].kind === 'unit').length >= 22) G.teams[0].res.ore = Math.min(G.teams[0].res.ore, 40); } RTS.step(G); } ok(!G.over, `${id} ${lv} 12분 버팀`); ok(mx <= live, `${id} ${lv} 습격대 최대 ${mx}`); }
console.log('시즌 3 검사 통과', n);
