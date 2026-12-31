// 광맥전선2 2부 「바다의 노래」·3부 「첫 빛」: 미션 생성, 맵 연결성(걷기·배), 지도자 규칙, 단계 진행(세라 구출·노래·빛 돌·그림자 화합·빛 기둥·귀환), 해금, 결정성. node test/s2arc23.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const mk = (id, level = 'normal', carry, seed = 5) => { const G = RTS.createGame(RTS.campGameOpts(id, level, seed, RTS.defaultSettings(), carry, {})); G.lines = []; RTS.on(G, 'story', d => G.lines.push(d.who + ': ' + d.text)); return G; };
const mine = (G, t = 0) => G.ents.filter(e => e.team === t && !e.dead && D[e.def].kind === 'unit');
const L = (G, k) => G.byId[G.camp.flags[k]];
const put = (u, x, y) => { u.x = u.px = x; u.y = u.py = y; u.order = null; u.path = null; };
const clearFoes = G => { for (const e of G.ents) if (!e.dead && e.team >= 0 && G.teams[e.team].side === 1 && D[e.def].kind === 'unit') RTS.kill(G, e); };
const killIds = (G, ids) => { for (const i of ids || []) if (G.byId[i] && !G.byId[i].dead) RTS.kill(G, G.byId[i]); };
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const A2 = RTS.campGroup('s2arc2'), A3 = RTS.campGroup('s2arc3');
ok(A2 && A2.missions.length === 5 && A3 && A3.missions.length === 5, '2부·3부 5장씩');
const S2 = RTS.CAMPAIGN.groups.filter(g => g.s2).map(g => g.id); ok(S2.slice(-3).join() === 's2arc1,s2arc2,s2arc3', '목록 순서 ' + S2.join());

// 1. 모든 장·모든 난이도: 생성 후 30초, 한별·벨카(·세라) 살아 있음, 사람 편 기지
for (const M of A2.missions.concat(A3.missions)) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv); run(G, 30);
  ok(L(G, 'hero') && !L(G, 'hero').dead && L(G, 'belka') && !L(G, 'belka').dead, M.id + ' ' + lv + ' 한별·벨카'); ok(!G.over, M.id + ' ' + lv + ' 30초 진행 ' + (G.camp.result && G.camp.result.why));
  M.teams.forEach((T, i) => { if (T.role === 'mate' && T.base !== null) ok(C.hq(G, i), M.id + ' 동료 기지 ' + i); }); }
for (const id of ['s2b_3', 's2b_4', 's2b_5', 's2c_1', 's2c_2', 's2c_3', 's2c_4', 's2c_5']) { const G = mk(id); run(G, 1); ok(L(G, 'sera'), id + ' 세라'); }

// 2. 맵 연결성(지상): 걸어서 닿는가. 건물 목표는 바로 옆 칸
const reach = (G, a, b) => { const p = RTS.findPath(G, a.x, a.y, b), l = p[p.length - 1]; return l && Math.hypot(l[0] - b.x, l[1] - b.y) < 2.5; };
const empty = G => { for (const u of G.ents) if (D[u.def].kind === 'unit') u.dead = true; RTS.census(G); return G; };
const hqP = (G, t) => { const h = C.hq(G, t); return [h.x, h.y + 4]; };
const ROUTES = { s2b_2: () => [[8, 70], [40, 55.5], [64, 40], [70, 25.5], [112, 8]], s2b_4: () => [[8, 40], [34, 24], [40, 61.5], [66, 40], [92, 25.5], [94, 63.5], [118, 40]],
  s2c_2: () => [[8, 40], [34, 20], [70, 52], [104, 22], [128, 40]] };
for (const [id, pts] of Object.entries(ROUTES)) for (const seed of [1, 5, 9]) { const G = empty(mk(id, 'normal', undefined, seed)), P = pts();
  for (let i = 1; i < P.length; i++) ok(reach(G, { x: P[i - 1][0], y: P[i - 1][1] }, { x: P[i][0], y: P[i][1] }), `${id} 시드${seed} ${P[i - 1]} → ${P[i]}`); }
// 기지 미션: 내 본진에서 목표 지점까지
const BASE = { s2b_1: [[98, 91.5], [84, 43.5], 'foe'], s2b_5: [[55, 52], 'foe'], s2c_1: [[56, 48], [84, 49.5], [60, 27.5], 'foe'], s2c_3: [[56, 60], [16, 13.5], [96, 13.5]],
  s2c_4: [[78, 27.5], [98, 49.5], [104, 9.5], 'foe'], s2c_5: [[64, 44], [47, 76], [81, 76], [64, 70], 'foe'] };
for (const [id, pts] of Object.entries(BASE)) for (const seed of [1, 5, 9]) { const G = empty(mk(id, 'normal', undefined, seed)), [hx, hy] = hqP(G, 0);
  for (const q of pts) { const [x, y] = q === 'foe' ? hqP(G, C.foe(G)) : q; ok(reach(G, { x: hx, y: hy }, { x, y }), `${id} 시드${seed} 본진 → ${q === 'foe' ? '적 본진' : q}`); } }
// 배: 2부 1장은 본진 가까이 조선소 자리가 있고, 3장은 조선소에서 산호초 섬 셋 곁까지 물길로 닿는다
{ const G = mk('s2b_1'), h = C.hq(G, 0); let spot = null; for (let r = 4; r < 22 && !spot; r++) for (let a = 0; a < 32 && !spot; a++) { const tx = Math.round(h.x + Math.cos(a / 32 * 6.28) * r - 1.5), ty = Math.round(h.y + Math.sin(a / 32 * 6.28) * r - 1.5); if (RTS.canPlace(G, 0, 'p_dock', tx, ty, 0)) spot = [tx, ty, r]; }
  ok(spot, '2부 1장 본진 22칸 안에 조선소 자리 ' + spot); }
{ const G = mk('s2b_3'), dock = G.ents.find(e => e.team === 0 && e.def === 'p_dock' && !e.dead); ok(dock && dock.lv === 1, '3장 조선소(강화 1단계)');
  const w = RTS.asMv(D.p_boat, () => RTS.waterSpot(G, dock)); ok(w, '조선소 앞 물');
  for (const i of G.camp.flags.jelly) { const s = G.byId[i]; const p = RTS.asMv(D.p_boat, () => RTS.findPath(G, w.x, w.y, { x: s.x + 4, y: s.y })), l = p[p.length - 1]; ok(l && Math.hypot(l[0] - s.x, l[1] - s.y) < 6, '배로 해파리 곁 ' + [s.x, s.y] + ' → ' + (l && l.map(Math.round))); } }
{ const G = mk('s2b_4'); for (const id of G.camp.flags.deep) ok(G.byId[id], '4장 잿빛 조각'); ok(G.ents.some(e => e.def === 'w_kraken' && !e.dead && G.tiles[Math.floor(e.y) * G.w + Math.floor(e.x)] === 4), '심해 괴수는 깊은 물에'); ok(mine(G).filter(u => D[u.def].naval).length >= 5, '4장 함대'); }

// 2-1. 닿을 수 없는 목표(물 건너 섬): 길 찾기를 틱마다 되풀이하지 않는다(sim.js pathFor0의 3초 대기)
{ const G = mk('s2b_3'); run(G, 1); const j = G.byId[G.camp.flags.jelly[0]], u = RTS.spawn(G, 'p_rifle', 0, 40, 70); RTS.issue(G, u, { type: 'move', x: j.x, y: j.y }); const fp = RTS.findPath; let calls = 0; RTS.findPath = function (G2, x, y, goal) { if (Math.abs(x - u.x) < .01 && Math.abs(y - u.y) < .01 && Math.hypot(goal.x - j.x, goal.y - j.y) < 4) calls++; return fp.apply(this, arguments); };
  for (let i = 0; i < 10 * RTS.HZ; i++) { RTS.step(G); if (!u.order) RTS.issue(G, u, { type: 'move', x: j.x, y: j.y }); } RTS.findPath = fp; ok(calls < 60, '닿을 수 없는 섬으로 10초: 길 찾기 ' + calls + '번'); }
// 3. 지도자 규칙: 벨카·세라가 쓰러지면 실패
{ const G = mk('s2b_3'); run(G, 2); RTS.kill(G, L(G, 'sera')); run(G, 2); ok(G.over && !G.camp.result.win && /세라/.test(G.camp.result.why), '세라 쓰러짐 → 실패'); }
{ const G = mk('s2b_1'); run(G, 2); RTS.kill(G, L(G, 'belka')); run(G, 2); ok(G.over && !G.camp.result.win && /벨카/.test(G.camp.result.why), '벨카 쓰러짐 → 실패'); }

// 4. 2부 2장: 조각 → 섬(세라 합류) → 세라와 함께 출구
{ const G = mk('s2b_2'); run(G, 1); ok(!L(G, 'sera'), '처음엔 세라 없음'); killIds(G, G.camp.flags.cage); run(G, 2); ok(G.camp.stage === 1, '조각 둘 → 섬으로');
  clearFoes(G); put(L(G, 'hero'), 64, 40); run(G, 2); ok(L(G, 'sera') && G.camp.stage === 2, '세라 합류');
  for (const u of mine(G)) put(u, 111 + (u.id % 3) * .4, 9 + (u.id % 2) * .4); for (let i = 0; i < 6 && !G.over; i++) { clearFoes(G); run(G, 1); } ok(G.over && G.camp.result.win, '세라와 함께 숲 끝 → 성공'); }

// 5. 2부 3장: 잠항정 2척 → 해파리 → 성공. 5장: 산호 → 심장 → 세라 노래(적이 가까우면 멈춤)
{ const G = mk('s2b_3'); run(G, 1); const h = C.hq(G, 0); for (let i = 0; i < 2; i++) RTS.spawn(G, 'p_sub', 0, 60 + i, 60); run(G, 2); ok(G.camp.stage === 1, '잠항정 2척 ' + C.count(G, 0, 'p_sub') + ' 단계 ' + G.camp.stage);
  killIds(G, G.camp.flags.jelly); run(G, 2); ok(G.over && G.camp.result.win, '해파리 셋 → 성공'); }
{ const G = mk('s2b_5'); run(G, 1); killIds(G, G.camp.flags.coral); run(G, 2); ok(G.camp.stage === 1, '산호 셋 → 심장'); killIds(G, G.camp.flags.heart); run(G, 2); ok(G.camp.stage === 2, '심장 무너짐 → 노래');
  const s = L(G, 'sera'); put(s, 60, 52); clearFoes(G); C.spawnAt(G, C.npc(G), ['s_claw'], 62, 54); for (const e of G.ents) if (e.def === 's_claw' && e.team === C.npc(G)) { e.order = null; e.hp = 1e6; } run(G, 4); ok((G.camp.flags.song || 0) < 1, '적이 가까우면 노래가 쌓이지 않음');
  for (let i = 0; i < 30 && !G.over; i++) { clearFoes(G); put(s, 60, 52); run(G, 1); } ok(G.over && G.camp.result.win, '노래 20초 → 2부 끝'); }

// 6. 3부 1장: 맹세(세 지도자) → 버티기 → 진지. 2장: 빛 돌 셋 → 출구
{ const G = mk('s2c_1'); run(G, 1); put(L(G, 'hero'), 56, 48); put(L(G, 'belka'), 57, 48); run(G, 2); ok(G.camp.stage === 0, '둘만으로는 맹세 안 됨'); put(L(G, 'sera'), 55, 49); run(G, 2); ok(G.camp.stage === 1, '세 지도자 → 맹세'); }
{ const G = mk('s2c_2'); run(G, 1); const go = (x, y) => { for (const u of mine(G)) put(u, x + (u.id % 3) * .4, y + (u.id % 2) * .4); };
  for (const [x, y, st] of [[34, 20, 1], [70, 52, 2], [104, 22, 3]]) { go(x, y); for (let i = 0; i < 18 && G.camp.stage < st; i++) { clearFoes(G); run(G, 1); } ok(G.camp.stage === st, '빛 돌 ' + st); }
  go(127, 40); for (let i = 0; i < 4 && !G.over; i++) { clearFoes(G); run(G, 1); } ok(G.over && G.camp.result.win, '신전 입구 → 성공'); }

// 7. 3부 3장: 제단이 무너지면 실패. 4장: 사슬 셋 → 그림자들이 멈추고(같은 편) → 그림자 대장 곁 8초 → 성공
{ const G = mk('s2c_3'); run(G, 2); RTS.kill(G, G.byId[G.camp.flags.altar]); run(G, 2); ok(G.over && !G.camp.result.win, '제단 무너짐 → 실패 ' + G.camp.result.why); }
{ const G = mk('s2c_4'); run(G, 1); killIds(G, G.camp.flags.chains); run(G, 2); ok(G.camp.stage === 1 && G.teams[C.foe(G)].side === 0 && L(G, 'shadow'), '사슬 → 그림자 화합 단계');
  ok(!RTS.foe(G, 0, C.foe(G)), '그림자 개척단은 더 이상 적이 아님'); const s = L(G, 'shadow'), h = L(G, 'hero'); put(h, s.x + 1.5, s.y); for (let i = 0; i < 12 && !G.over; i++) { put(h, s.x + 1.5, s.y); run(G, 1); } ok(G.over && G.camp.result.win, '빛을 나눔 → 성공'); }

// 8. 최종장: 빛 기둥(지도자마다, 견습 지휘관 계급이 높으면 빨리) → 잿빛 군주 → 첫 빛 → 차원문으로 귀환
{ const N = RTS.S2_ARC23.lightNeed, G0 = mk('s2c_5'); ok(N(G0) === 12, '계급 없으면 12초'); G0.camp.flags.light = { i: 6, name: '빛의 지휘관' }; ok(N(G0) === 6, '빛의 지휘관 6초'); }
for (const rank of [0, 6]) { const G = mk('s2c_5'); G.camp.flags.light = { i: rank, name: 'x' }; run(G, 1); ok(G.lines.some(l => l.includes('지금 계급: x')), '계급 대사');
  const at = { hero: [64, 44], belka: [47, 76], sera: [81, 76] }; put(L(G, 'hero'), 47, 76); let t = 0; for (; t < 30 && G.camp.stage === 0; t++) { clearFoes(G); for (const k of ['belka', 'sera']) put(L(G, k), ...at[k]); put(L(G, 'hero'), 20, 100); run(G, 1); } ok(G.camp.stage === 0, '한별 없이 앎의 기둥은 안 밝혀짐');
  for (t = 0; t < 20 && G.camp.stage === 0; t++) { clearFoes(G); for (const k of Object.keys(at)) put(L(G, k), ...at[k]); run(G, 1); } ok(G.camp.stage === 1, `계급 ${rank}: 기둥 셋 ${t}초`); if (rank === 6) ok(t <= 8, '계급이 높으면 빨리');
  ok(G.camp.flags.lord && D[G.byId[G.camp.flags.lord[0]].def].name === '잿빛 군주', '잿빛 군주 등장'); killIds(G, G.camp.flags.lord); run(G, 2); ok(G.camp.stage === 2 && G.teams[C.foe(G)].side === 0, '첫 빛: 잿빛 군단 홀림이 풀림');
  run(G, 14); ok(G.camp.stage === 3 && G.camp.flags.portal, '차원문'); run(G, 60); ok(G.over && G.camp.result.win && G.camp.flags.inN > 3, '귀환 → 시즌2 끝 ' + G.camp.flags.inN); ok(RTS.campDef('s2c_5').s2end && RTS.S2END.story.length, '엔딩 화면 글'); }

// 9. 해금: 1부 5장 → 2부, 2부 5장 → 3부
{ const p = { done: { h3: { best: 1 }, s2_0: { best: 1 } } }; let s = RTS.campStatus(p); ok(!s.groupOpen(A2) && !s.groupOpen(A3), '처음엔 잠김');
  p.done.s2a_5 = { best: 1 }; s = RTS.campStatus(p); ok(s.groupOpen(A2) && !s.groupOpen(A3) && s.open('s2b_1') && !s.open('s2b_2'), '1부 끝 → 2부 1장');
  p.done.s2b_5 = { best: 1 }; s = RTS.campStatus(p); ok(s.groupOpen(A3) && s.open('s2c_1'), '2부 끝 → 3부');
  p.done.s2c_5 = { best: 1 }; ok(RTS.campStatus(p).s2.end, '3부 끝 → 시즌2 완결');
  ok(!RTS.campStatus({ done: { s2a_5: { best: 1 } } }).groupOpen(A2), '1편 최종장 전에는 안 보임'); }

// 10. 이어받기: 2부 1장 → 2장(특전사·철갑회 정찰대장)
{ const G = mk('s2b_1'); run(G, 2); const c = RTS.campDef('s2b_1').carryOut(G); ok(c.s2squad.length > 0 && c.s2squad.length <= 20, '1장 → 특전사 ' + c.s2squad.length); const G2 = mk('s2b_2', 'normal', c); ok(mine(G2).length >= c.s2squad.length, '2장 부대 이어받음'); }

// 11. 결정성·저장 복원
for (const id of ['s2b_4', 's2c_5']) { const a = mk(id, 'normal', undefined, 7), b = mk(id, 'normal', undefined, 7); run(a, 40); run(b, 40); ok(RTS.stateHash(a) === RTS.stateHash(b), id + ' 같은 시드 같은 결과');
  const s = RTS.serialize(a), c = RTS.deserialize(s); run(a, 20); run(c, 20); ok(RTS.stateHash(a) === RTS.stateHash(c), id + ' 저장 복원 뒤 같은 결과'); }
console.log('2부·3부 검사 통과', n);
