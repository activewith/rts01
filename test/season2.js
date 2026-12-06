// 광맥전선2 도입부: 미션 생성, 맵 연결성, 주인공·특전사·전 유닛 비율, 미로 실패 규칙, 차원문 도착, 프롤로그 차원문 흐름, 부대 이어받기, 해금, 결정성. node test/season2.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'data/season2']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const mk = (id, level = 'normal', carry) => { const G = RTS.createGame(RTS.campGameOpts(id, level, 5, RTS.defaultSettings(), carry, {})); G.lines = []; RTS.on(G, 'story', d => G.lines.push(d.who + ': ' + d.text)); return G; };
const mine = (G, t = 0) => G.ents.filter(e => e.team === t && !e.dead && D[e.def].kind === 'unit');
const heroOf = G => G.byId[G.camp.flags.hero];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const S2 = RTS.CAMPAIGN.groups.filter(g => g.s2);
ok(S2.map(g => g.kind + g.missions.length).join() === 's2pro1,s2maze5,s2war4', '구성 ' + S2.map(g => g.kind + g.missions.length));

// 1. 모든 미션이 모든 난이도로 만들어지고 20초 돌아간다. 주인공은 ★2·특전사 보정·1.5배
for (const g of S2) for (const M of g.missions) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv); run(G, 20); const h = heroOf(G);
  ok(h && !h.dead && h.def === 'p_hero' && h.rank === 2, M.id + ' 주인공'); ok(!G.over, M.id + ' ' + lv + ' 20초 진행'); }
ok(Math.abs(D.p_hero.r / D.p_supcmd.r - 1.5) < .02, '주인공 크기 1.5배'); ok(D.p_hero.abilities.includes('fly') && D.p_hero.abilities.includes('stealth') && D.p_hero.abilities.includes('snipe'), '주인공 특수기능');

// 2. 맵 연결성: 미로 시작 → 출구, 진영 전투 기지 0 → 적 기지(지상 경로)
const reach = (G, a, b) => { const p = RTS.findPath(G, a.x, a.y, b), l = p[p.length - 1]; return l && Math.hypot(l[0] - b.x, l[1] - b.y) < 2.5; };
for (const [id, s, e] of [['s2_1', [10, 10], [66, 42]], ['s2_2', [10, 10], [74, 46]], ['s2_3', [10, 10], [58, 25]], ['s2_3', [58, 25], [82, 6]], ['s2_4', [10, 12], [122, 30]], ['s2_5', [10, 80], [40, 60]]]) {
  const G = mk(id); for (const u of mine(G)) u.dead = true; RTS.census(G); ok(reach(G, { x: s[0], y: s[1] }, { x: e[0], y: e[1] }), id + ' 출구까지 걸어서 닿음'); }
for (const id of ['s2_6', 's2_7', 's2_8', 's2_9']) { const G = mk(id), h = C.hq(G, 0); for (const t of G.teams.slice(1)) { const o = C.hq(G, t.id); if (o) ok(reach(G, { x: h.x, y: h.y + 3 }, { x: o.x, y: o.y + 3 }), id + ' 본진→적 본진 #' + t.id); } }

// 3. 프롤로그: 특전사부대(★2·보정) + 주인공, 모든 진영 기지·전 유닛 비율, 결계·심장 → 차원문 → 도착
let G = mk('s2_0'); const el = mine(G).filter(u => (u.buffs || []).some(b => b.id === 'elite'));
const want = Object.fromEntries(RTS.S2_SPECIAL.map(([d, k]) => [d, k])); want.p_hero = 1;
const got = {}; for (const u of el) got[u.def] = (got[u.def] || 0) + 1;
ok(JSON.stringify(got) === JSON.stringify(Object.assign({}, ...Object.keys(got).map(k => ({ [k]: want[k] })))) && Object.keys(want).every(k => got[k] === want[k]), '특전사부대 구성 ' + JSON.stringify(got));
ok(el.every(u => u.rank === 2), '특전사 ★2');
const r1 = el.find(u => u.def === 'p_rifle'), r0 = mine(G).find(u => u.def === 'p_rifle' && !(u.buffs || []).length); ok(r0 && RTS.stat(G, r1, 'hp') > RTS.stat(G, r0, 'hp') * 1.6, '특전사 체력이 일반보다 큼');
for (const t of [0, 1, 2]) { const f = G.teams[t].faction, roster = RTS.S2_ROSTER[f]; for (const [d, k] of roster) { const c = G.ents.filter(e => e.team === t && !e.dead && e.def === d && !(e.buffs || []).length).length; ok(c >= k, `프롤로그 #${t} ${d} ${c}/${k}`); }
  ok(G.ents.filter(e => e.team === t && !e.dead && D[e.def].kind === 'building').length >= 14, '프롤로그 기지 다 갖춤 #' + t); }
run(G, 30); ok(!G.over, '시작하자마자 끝나지 않음'); ok(G.camp.stage === 0, '결계 단계');
for (const id of G.camp.flags.wards) RTS.kill(G, G.byId[id]); run(G, 2); ok(G.camp.stage === 1, '심장 단계');
RTS.kill(G, G.byId[G.camp.flags.heart[0]]); run(G, 2); ok(G.camp.stage === 2 && !G.camp.flags.portal, '무덤 지켜보기');
run(G, 7); ok(G.camp.flags.portal && G.camp.stage === 3, '차원문 열림');
const hero = heroOf(G); hero.x = hero.px = 60; hero.y = hero.py = 60; run(G, 1); ok(!G.over, '주인공만으로는 도착 아님');
const wk = mine(G).find(u => D[u.def].gather); wk.x = wk.px = 60.5; wk.y = wk.py = 61; wk.order = null; hero.order = null; run(G, 1); ok(G.over && G.camp.result.win, '주인공+공병 도착 → 성공');
const carry = RTS.campDef('s2_0').carryOut(G); ok(carry.s2squad.length <= 12 && carry.s2squad.some(s => D[s.d].gather), '미로로 가는 소수 정예 ' + carry.s2squad.length);

// 4. 미로: 이어받은 부대, 주인공·공병 실패 규칙, 출구
G = mk('s2_1', 'normal', carry); ok(mine(G).length === carry.s2squad.length + 1, '이어받은 부대 + 주인공');
heroOf(G).hp = 0; RTS.kill(G, heroOf(G)); run(G, 1); ok(G.over && !G.camp.result.win && /한별/.test(G.camp.result.why), '주인공 쓰러짐 → 실패');
G = mk('s2_1'); for (const u of mine(G)) if (D[u.def].gather) RTS.kill(G, u); run(G, 1); ok(G.over && /공병/.test(G.camp.result.why), '공병 전멸 → 실패');
G = mk('s2_1'); const hh = heroOf(G), ww = mine(G).find(u => D[u.def].gather); for (const u of [hh, ww]) { u.x = u.px = 66; u.y = u.py = 42; u.order = null; } run(G, 1); ok(G.over && G.camp.result.win, '미로 1장 출구');
const c1 = RTS.campDef('s2_1').carryOut(G); ok(c1.s2squad.length === mine(G).length - 1, '살아남은 부대 이어감');
// 2장: 봉인석 → 출구
G = mk('s2_2'); ok(G.camp.flags.seals.length === 4, '봉인석 4'); for (const id of G.camp.flags.seals) RTS.kill(G, G.byId[id]); run(G, 1); ok(G.camp.stage === 1, '봉인 해제');
// 3장: 초계정 합류(물 위)
G = mk('s2_3'); const bo = mine(G).filter(u => u.def === 'p_boat' || u.def === 'p_transport'); ok(bo.length === 3 && bo.every(b => [4, 5].includes(G.tiles[(b.y | 0) * G.w + (b.x | 0)])), '고속정 2척·수송선 1척 물 위');
// 3장 맵: 시드가 달라도 등대 섬·출구가 걸어서 이어지고, 바로 출구로 가는 지름길(깊은 물을 건너지 않는 북쪽 길)은 없다
for (const sd of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 17]) { const g = RTS.createGame(RTS.campGameOpts('s2_3', 'normal', sd, RTS.defaultSettings(), null, {})); for (const u of g.ents) if (D[u.def].kind === 'unit') u.dead = true; RTS.census(g);
  ok(reach(g, { x: 10, y: 10 }, { x: 58, y: 25 }) && reach(g, { x: 58, y: 25 }, { x: 82, y: 6 }), '3장 시드 ' + sd + ' 등대·출구 연결');
  const ice = g.tiles.filter(v => v === 4).length; ok(ice > 900, '3장 깊은 물 ' + ice); }
// 3장 둑길: 남쪽 섬 병사는 수송선으로만(또는 운 좋게 이어진 시드) — 수송선이 태우고 내린다
G = mk('s2_3'); { const tr = mine(G).find(u => u.def === 'p_transport'), rf = mine(G).filter(u => u.def === 'p_rifle').slice(0, 2), L = RTS.nearestFree(G, tr.x, tr.y, 20), W = RTS.asMv(D.p_transport, () => RTS.nearestFree(G, L.x, L.y, 20));
  tr.x = tr.px = W.x; tr.y = tr.py = W.y; for (const r of rf) { r.x = r.px = L.x; r.y = r.py = L.y; r.order = null; } RTS.step(G);
  RTS.commands.ability(G, 0, { ids: [tr.id], ability: 'loadnear' }); ok((tr.load || []).length >= 2, '수송선 태우기 ' + (tr.load || []).length);
  for (let i = 0; i < 20; i++) RTS.step(G); ok(rf.every(r => r.inside === tr.id), '탄 병사는 수송선을 따라감'); ok(RTS.canBoard(G, heroOf(G), tr) || heroOf(G).inside, '대장 한별도 수송선에 탈 수 있음');
  ok(RTS.unloadAll(G, tr, false) && rf.every(r => !r.inside && [0, 2, 5].includes(G.tiles[(r.y | 0) * G.w + (r.x | 0)])), '수송선 내리기 → 땅'); }
// 4장: 5분 넘으면 실패
G = mk('s2_4'); for (const u of mine(G)) if (!D[u.def].hero && !D[u.def].gather) u.dead = true; heroOf(G).buffs.push({ id: 'god', until: 1e9, mods: { hp: 100 } }); heroOf(G).hp = 1e6;
for (const u of mine(G)) if (D[u.def].gather) { u.buffs.push({ id: 'god', until: 1e9, mods: { hp: 1000 } }); u.hp = 1e6; }
run(G, 302); ok(G.over && /무너/.test(G.camp.result.why), '4장 시간 초과 ' + (G.camp.result && G.camp.result.why));
// 5장: 빈터 도착 → 캡슐 → 기지 완공
G = mk('s2_5'); ok(G.primal, '원시 지구 표시'); const h5 = heroOf(G), w5 = mine(G).find(u => D[u.def].gather); for (const u of [h5, w5]) { u.x = u.px = 40; u.y = u.py = 60; u.order = null; } run(G, 1); ok(G.camp.stage === 1 && G.teams[0].res.ore >= 700, '빈터 → 보급 캡슐');
C.building(G, 0, 'p_hq', 40, 52); C.building(G, 0, 'p_barracks', 48, 60); C.building(G, 0, 'p_depot', 32, 60); C.building(G, 0, 'p_depot', 32, 64); run(G, 1); ok(G.over && G.camp.result.win, '기지 세우면 성공');

// 5. 진영 전투: 본진 무너뜨리기(대륙의 끝은 두 세력 모두)
G = mk('s2_9'); for (const e of G.ents) if (e.team === 1 && D[e.def].dropoff) RTS.kill(G, e); run(G, 1); ok(!G.over, '한 세력만으로는 끝나지 않음');
for (const e of G.ents) if (e.team === 2 && D[e.def].dropoff) RTS.kill(G, e); run(G, 1); ok(G.over && G.camp.result.win, '두 세력 본진 → 성공');
G = mk('s2_8'); ok(G.camp.flags.ponds.length === 3, '산란못 3'); RTS.kill(G, heroOf(G)); run(G, 1); ok(G.over && /한별/.test(G.camp.result.why), '진영 전투도 주인공 쓰러지면 실패');

// 5-1. 1편 최종장: 심장을 멈추면 → 홀림이 풀림 → 차원문이 열리는 장면 → 사람 부대가 걸어 들어감 → 성공(시즌2 첫 화면 표시용 s2intro)
G = mk('h3', 'hard'); ok(RTS.campDef('h3').s2intro, '최종장 → 시즌2 첫 화면');
for (const id of G.camp.flags.wards) RTS.kill(G, G.byId[id]); run(G, 2); RTS.kill(G, G.byId[G.camp.flags.heart[0]]); run(G, 2);
ok(!G.over && G.camp.stage === 2, '심장을 멈춰도 바로 끝나지 않음'); const fo = C.foe(G); ok(G.teams[fo].side === 0 && !RTS.foe(G, 0, fo), '홀림이 풀려 남은 적은 같은 편');
run(G, 5); ok(!G.camp.flags.portal, '대사 동안 아직 닫힘'); run(G, 6); ok(G.camp.flags.portal && G.camp.stage === 3, '무덤에서 차원문 열림');
const lines0 = G.lines.length; run(G, 20); ok(!G.over && !G.camp.flags.inN, '대사 동안 기다림'); run(G, 55);
ok(G.over && G.camp.result.win && G.camp.flags.inN > 0, '부대가 차원문으로 들어가면 성공 (들어간 수 ' + G.camp.flags.inN + ', 사람 유닛 ' + mine(G).length + ')');
ok(mine(G).filter(u => u.inside).length >= G.camp.flags.inN - 1 && G.camp.flags.inN > 0, '들어간 유닛은 사라짐 ' + mine(G).filter(u => u.inside).length + '/' + G.camp.flags.inN);

// 6. 해금
let st = RTS.campStatus({ done: {} }); const g = id => RTS.campGroup(id);
ok(!st.open('s2_0') && !st.visible(g('s2pro')) && !st.visible(g('s2maze')) && !st.visible(g('s2war')), '1편 최종장 전에는 광맥전선2가 보이지 않음');
st = RTS.campStatus({ done: { s2_0: {}, s2_1: {} } }); ok(!st.open('s2_2') && !st.visible(g('s2maze')), '최종장 없이 기록만 있어도 숨김');
st = RTS.campStatus({ done: { h3: { best: 1 } } }); ok(st.open('s2_0') && !st.open('s2_1') && !st.open('s2_6') && st.visible(g('s2maze')), '최종장 → 프롤로그만 열림(미로 묶음은 잠긴 채 보임)');
st = RTS.campStatus({ done: { h3: {}, s2_0: { best: 1 } } }); ok(st.open('s2_1') && !st.open('s2_2'), '프롤로그 → 미로 1장');
st = RTS.campStatus({ done: { h3: {}, s2_0: {}, s2_1: {}, s2_2: {}, s2_3: {}, s2_4: {}, s2_5: {} } }); ok(st.open('s2_6') && !st.open('s2_7'), '미로 끝 → 진영 전투');
ok(RTS.campStatus({ done: {} }).open('p1'), '전편 캠페인은 그대로');

// 7. 결정성·저장 복원(물 미로)
const mk0 = id => RTS.createGame(RTS.campGameOpts(id, 'normal', 5, RTS.defaultSettings(), undefined, {})); // 대사 기록(G.lines) 없이
const A = mk0('s2_3'); run(A, 120); let B = mk0('s2_3'); run(B, 60); B = RTS.deserialize(RTS.serialize(B)); run(B, 60); ok(RTS.serialize(A) === RTS.serialize(B), '결정성·저장 복원');
console.log(`광맥전선2 검사 통과 (${n}개)`);
