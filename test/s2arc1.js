// 광맥전선2 1부 「불의 산」: 미션 생성·진행, 맵 연결성(화산 고지대 포함), 짐승 무작위 배치(결정성), 특전사 이어받기, 늪 구덩이, 구조·우두머리, 열 분출구, 해금. node test/s2arc1.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'data/season2', 'data/s2arc1']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const mk = (id, level = 'normal', carry, seed = 5) => { const G = RTS.createGame(RTS.campGameOpts(id, level, seed, RTS.defaultSettings(), carry, {})); G.lines = []; RTS.on(G, 'story', d => G.lines.push(d.who + ': ' + d.text)); return G; };
const mine = (G, t = 0) => G.ents.filter(e => e.team === t && !e.dead && D[e.def].kind === 'unit');
const heroOf = G => G.byId[G.camp.flags.hero];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const A = RTS.campGroup('s2arc1'); ok(A && A.missions.length === 5 && A.s2, '1부 5장');

// 1. 모든 장이 모든 난이도로 만들어지고 30초 돌아간다(주인공 ★2)
for (const M of A.missions) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv); run(G, 30); const h = heroOf(G); ok(h && !h.dead && h.rank === 2, M.id + ' 주인공'); ok(!G.over, M.id + ' ' + lv + ' 30초 진행'); }

// 2. 맵 연결성(지상 경로). 화산: 시작 → 1·2·3층 분출구, 분출구 높이 1·2·3
const reach = (G, a, b) => { const p = RTS.findPath(G, a.x, a.y, b), l = p[p.length - 1]; return l && Math.hypot(l[0] - b.x, l[1] - b.y) < 2.5; };
for (const [id, pts] of [['s2a_2', [[8, 36], [64, 46], [128, 40]]], ['s2a_3', [[8, 70], [112, 10]]], ['s2a_4', [[10, 86], [60, 50], [60, 18], [110, 8]]], ['s2a_5', [[10, 100], [26, 76], [56, 72], [56, 56]]]]) for (const seed of [1, 5, 9]) {
  const G = mk(id, 'normal', undefined, seed); for (const u of G.ents) if (D[u.def].kind === 'unit') u.dead = true; RTS.census(G);
  for (let i = 1; i < pts.length; i++) ok(reach(G, { x: pts[i - 1][0], y: pts[i - 1][1] }, { x: pts[i][0], y: pts[i][1] }), `${id} 시드${seed} ${pts[i - 1]} → ${pts[i]} 걸어서 닿음`); }
{ const G = mk('s2a_5'); ok(G.elev, '화산 고지대'); ok([[26, 76, 1], [56, 72, 2], [56, 56, 3]].every(([x, y, l]) => RTS.lvl(G, x, y) === l), '분출구 높이 1·2·3층 ' + [[26, 76], [56, 72], [56, 56]].map(([x, y]) => RTS.lvl(G, x, y)));
  ok(RTS.lvl(G, 10, 100) === 0, '시작은 바닥'); }
{ const G = mk('s2a_1'), h = C.hq(G, 0), o = C.hq(G, 1); ok(reach(G, { x: h.x, y: h.y + 4 }, { x: o.x, y: o.y + 4 }), '1장 본진 → 적 본진'); }

// 3. 짐승: 무작위 배치는 시드마다 다르고, 같은 시드면 같다
const wild = G => G.ents.filter(e => !e.dead && D[e.def].wild).map(e => e.def + Math.round(e.x) + ',' + Math.round(e.y)).sort().join();
ok(wild(mk('s2a_2', 'normal', undefined, 3)) === wild(mk('s2a_2', 'normal', undefined, 3)), '같은 시드 같은 배치');
ok(wild(mk('s2a_2', 'normal', undefined, 3)) !== wild(mk('s2a_2', 'normal', undefined, 4)), '다른 시드 다른 배치');
ok(mk('s2a_2', 'hard').ents.filter(e => D[e.def].wild).length > mk('s2a_2', 'easy').ents.filter(e => D[e.def].wild).length, '어려울수록 짐승이 많다');
{ const G = mk('s2a_2'); run(G, 60); ok(G.ents.some(e => !e.dead && D[e.def].wild && e.order && e.order.type === 'amove'), '습격 무리가 공격 이동'); }

// 4. 1장: ★2 8기 + 적 본진 → 성공, 특전사 이어받기(★2 = 특전사, 공병 포함, 최대 20)
{ const G = mk('s2a_1'); run(G, 2); ok(G.camp.stage === 0, '1장 시작'); const h = C.hq(G, 0);
  for (let i = 0; i < 9; i++) { const u = RTS.spawn(G, i < 6 ? 'p_rifle' : 'p_tank', 0, h.x + 3 + i * .9, h.y + 5); u.rank = 2; }
  run(G, 1); ok(!G.over, '★2만으로는 아직'); for (const e of G.ents) if (e.team === 1 && !e.dead && D[e.def].kind === 'building') RTS.kill(G, e); run(G, 2); ok(G.over && G.camp.result.win, '★2 8기 + 본진 → 성공');
  const c = RTS.campDef('s2a_1').carryOut(G); ok(c.s2squad.length <= 20 && c.s2squad.filter(s => s.d === 'p_tank' && s.el).length === 3 && c.s2squad.some(s => D[s.d].gather && s.el), '이어받은 특전사 ' + c.s2squad.length);
  const G2 = mk('s2a_2', 'normal', c); const tanks = mine(G2).filter(u => u.def === 'p_tank'); ok(tanks.length === 3 && tanks.every(u => u.rank === 2 && u.buffs.some(b => b.id === 'elite')), '2장에 특전사 전차'); }

// 5. 늪 구덩이: 빠지면 느려지고 체력이 25%까지 준다, 공병이 끌어내면 풀린다, 지도 표시
{ const G = mk('s2a_3'); run(G, 1); const pit = G.camp.flags.pits[0], [px, py] = pit; ok(G.camp.flags.pits.length >= 5 && !pit[3], '숨은 구덩이 ' + G.camp.flags.pits.length);
  const u = mine(G).find(x => x.def === 'p_rifle' || x.def === 'p_gren'); for (const w of mine(G).filter(x => D[x.def].gather)) { w.x = w.px = 4; w.y = w.py = 76; w.order = null; }
  u.x = u.px = px; u.y = u.py = py; u.order = null; run(G, 1); ok(u.sinkAt && pit[3] && RTS.stat(G, u, 'speed') < D[u.def].speed * .2, '빠지면 느려지고 표시됨');
  run(G, 30); ok(u.hp >= RTS.stat(G, u, 'hp') * .249 && u.hp <= RTS.stat(G, u, 'hp') * .5, '체력이 25%에서 멈춤 ' + Math.round(u.hp));
  const v = mine(G).find(x => x !== u && !D[x.def].gather && !D[x.def].hero); v.x = v.px = px + .3; v.y = v.py = py; v.order = null; run(G, 2); ok(v.sinkAt, '두 번째 대원도 빠짐');
  const w = mine(G).find(x => D[x.def].gather); w.x = w.px = px + 1; w.y = w.py = py + 1.2; w.order = null; w.sinkFree = G.tick + 9999; run(G, 2.5); ok(!v.sinkAt && v.sinkFree > G.tick, '공병이 끌어냄');
  ok(RTS.campMarks(G).some(m => m.label === '늪 구덩이'), '구덩이 표식'); }

// 6. 4장: 추락지 괴수 → 구조(철갑회 정찰대가 내 편으로) → 우두머리 → 고갯길
{ const G = mk('s2a_4'); run(G, 1); ok(G.camp.stage === 0 && D[G.byId[G.camp.flags.alpha[0]].def].boss, '우두머리 있음');
  for (const i of G.camp.flags.siege) RTS.kill(G, G.byId[i]); const h = heroOf(G); h.x = h.px = 60; h.y = h.py = 50; h.order = null; run(G, 2);
  ok(G.camp.stage === 1 && mine(G).filter(u => u.def.startsWith('i_')).length >= 5, '정찰대 구조');
  RTS.kill(G, G.byId[G.camp.flags.alpha[0]]); run(G, 2); ok(G.camp.stage === 2, '우두머리 쓰러짐');
  const c = RTS.campDef('s2a_4').carryOut(G); ok(c.s2squad.some(s => s.d === 'i_duelist'), '정찰대장이 다음 장으로'); }

// 7. 5장: 분출구 셋을 차례로 지키면 성공(괴수가 가까우면 쌓이지 않음)
{ const G = mk('s2a_5'); run(G, 1); for (const e of G.ents) if (D[e.def].wild) RTS.kill(G, e);
  const go = (x, y) => { for (const u of mine(G)) { u.x = u.px = x + (u.id % 3) * .3; u.y = u.py = y + (u.id % 2) * .3; u.order = null; u.path = null; } };
  ok(mine(G).some(u => u.def.startsWith('i_')), '5장에 철갑회 정찰대');
  const stopWild = () => { for (const e of G.ents) if (D[e.def].wild) RTS.kill(G, e); };
  go(26, 76); for (let i = 0; i < 30 && G.camp.stage === 0; i++) { stopWild(); run(G, 1); } ok(G.camp.stage === 1, '분출구 1');
  go(56, 72); for (let i = 0; i < 35 && G.camp.stage === 1; i++) { stopWild(); run(G, 1); } ok(G.camp.stage === 2, '분출구 2');
  const p0 = G.camp.flags.heat3 || 0; go(56, 56); C.spawnAt(G, C.npc(G), ['w_alpha'], 57, 59); run(G, 2); ok((G.camp.flags.heat3 || 0) - p0 < 1, '괴수가 가까우면 쌓이지 않음');
  for (let i = 0; i < 45 && !G.over; i++) { stopWild(); run(G, 1); } ok(G.over && G.camp.result.win, '꼭대기 → 성공'); }

// 8. 해금: 도입부 마지막 장(s2_9)을 깨야 1부
let st = RTS.campStatus({ done: { h3: {}, s2_0: {}, s2_5: {} } }); ok(!st.groupOpen(A) && !st.open('s2a_1') && st.visible(A), 's2_9 전에는 잠김');
st = RTS.campStatus({ done: { h3: {}, s2_0: {}, s2_5: {}, s2_9: {} } }); ok(st.open('s2a_1') && !st.open('s2a_2'), 's2_9 → 1부 1장');
st = RTS.campStatus({ done: { s2_9: {} } }); ok(!st.visible(A) && !st.open('s2a_1'), '1편 최종장 없이는 숨김');

// 9. 결정성·저장 복원
{ const a = mk('s2a_3', 'normal', undefined, 7), b = mk('s2a_3', 'normal', undefined, 7); run(a, 40); run(b, 40); ok(RTS.stateHash(a) === RTS.stateHash(b), '같은 시드 같은 결과');
  const s = RTS.serialize(a), c = RTS.deserialize(s); run(a, 20); run(c, 20); ok(RTS.stateHash(a) === RTS.stateHash(c), '저장 복원 뒤 같은 결과'); }
console.log('1부 「불의 산」 검사 통과', n);
