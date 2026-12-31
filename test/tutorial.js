// 튜토리얼 「첫 지휘 훈련」: 사람처럼 명령만 내려 9단계를 끝까지 깬다(시드 3개), 단계마다 안내 문구·반짝일 버튼, 해금(늘 열림·목록에 안 보임), 저장 복원. node test/tutorial.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23', 'data/season3', 'data/tutorial']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const M = RTS.campDef(RTS.TUT_ID);
assert(M && M.tut && M.learn === 'none' && M.stages.length === 9, '튜토리얼 9단계');
for (const S of M.stages) assert(S.tip && S.tip.title && S.tip.touch && S.tip.pc, '단계마다 터치·마우스 안내');
const st = RTS.campStatus({ done: {} }); assert(st.open(RTS.TUT_ID), '처음부터 열림'); assert(!st.visible(RTS.campGroup('tut')), '캠페인 목록에는 안 보임'); assert(!st.tut);
assert(RTS.campStatus({ done: { tut1: { best: 1, level: 'easy' } } }).tut, '완료 표시');
assert(st.open('p1') && !st.open('p2'), '다른 해금은 그대로');

const mine = (G, f) => G.ents.filter(e => e.team === 0 && !e.dead && f(e));
const army = G => mine(G, e => D[e.def].kind === 'unit' && !D[e.def].gather).map(e => e.id);
const cmd = (G, c) => RTS.command(G, 0, c);
const waitStage = (G, n, sec, why) => { for (let i = 0; i < sec * 2 && G.camp.stage < n && !G.over; i++) run(G, .5); assert.equal(G.camp.stage, n, why + ' (단계 ' + G.camp.stage + ', ' + JSON.stringify(RTS.campGoals(G)) + ')'); };
const place = (G, def) => { const w = mine(G, e => e.def === 'p_worker')[0], d = D[def];
  for (let r = 3; r < 14; r++) for (let a = 0; a < 16; a++) { const tx = Math.round(9 + Math.cos(a / 16 * 6.28) * r), ty = Math.round(32 + Math.sin(a / 16 * 6.28) * r);
    if (RTS.canPlace(G, 0, def, tx, ty)) { cmd(G, { type: 'place', def, ids: [w.id], tx, ty }); return; } } assert.fail('자리 없음 ' + def); };
for (const seed of [3, 11, 27]) {
  const G = RTS.createGame(RTS.campGameOpts(RTS.TUT_ID, 'easy', seed, RTS.defaultSettings(), {}, {})); G.camp.flags.nm = '시험'; const lines = []; RTS.on(G, 'story', d => lines.push(d.text));
  run(G, 1); assert.equal(G.camp.stage, 0); assert(lines.some(t => t.includes('시험')), '이름을 부른다'); assert.equal(army(G).length, 1);
  cmd(G, { type: 'order', ids: army(G), order: { type: 'move', x: 14, y: 12 } }); waitStage(G, 1, 30, '이동');
  run(G, 1); assert.equal(army(G).length, 5, '동료 4명 합류');
  cmd(G, { type: 'order', ids: army(G), order: { type: 'move', x: 13, y: 20 } }); waitStage(G, 2, 40, '집결');
  cmd(G, { type: 'order', ids: army(G), order: { type: 'amove', x: 15, y: 27 } }); waitStage(G, 3, 40, '공격');
  cmd(G, { type: 'order', ids: army(G), order: { type: 'move', x: 13, y: 29 } }); waitStage(G, 4, 40, '신호기');
  assert(C.hq(G, 0), '사령부 도착'); const hq = C.hq(G, 0);
  cmd(G, { type: 'train', building: hq.id, unit: 'p_worker' }); cmd(G, { type: 'train', building: hq.id, unit: 'p_worker' }); waitStage(G, 5, 60, '공병');
  place(G, 'p_depot'); waitStage(G, 6, 60, '보급고');
  place(G, 'p_barracks'); waitStage(G, 7, 90, '병영');
  const bk = mine(G, e => e.def === 'p_barracks')[0]; for (let i = 0; i < 3; i++) cmd(G, { type: 'train', building: bk.id, unit: 'p_rifle' }); waitStage(G, 8, 90, '소총병');
  // 저장 복원 뒤에도 같은 단계·표식
  { const G2 = RTS.deserialize(RTS.serialize(G)); assert.equal(G2.camp.stage, 8); assert.deepEqual(RTS.campGoals(G2).map(g => g.text), RTS.campGoals(G).map(g => g.text)); }
  assert(RTS.campMarks(G).some(m => m.label === '초소'), '초소 표식');
  cmd(G, { type: 'order', ids: army(G), order: { type: 'amove', x: 36, y: 32 } }); for (let i = 0; i < 120 && !G.over; i++) { run(G, 1); if (i % 10 === 9) { const p = (G.camp.flags.post || []).map(id => G.byId[id]).find(e => e && !e.dead); if (p) cmd(G, { type: 'order', ids: army(G), order: { type: 'attack', target: p.id } }); } }
  assert(G.over && G.camp.result && G.camp.result.win, '튜토리얼 성공 ' + seed + ' ' + JSON.stringify(RTS.campGoals(G)));
  console.log('ok   시드', seed, '완료', (G.tick / RTS.HZ / 60).toFixed(1) + '분', '남은 병력', army(G).length);
}
console.log('튜토리얼 검사 통과');
