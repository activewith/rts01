// 단계 해금(story/flow/kits.js)과 빛의 상점(engine/shop.js). node test/kits.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'engine/shop', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const E = RTS.defs.entities, C = RTS.camp; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }, run = (G, s) => { for (let i = 0; i < s * RTS.HZ && !G.over; i++) RTS.step(G); };
const mk = (id, o) => RTS.createGame(RTS.campGameOpts(id, 'normal', 5, RTS.defaultSettings(), {}, o || {}));
const FACS = ['pioneers', 'ironclad', 'swarm'], P5 = { pioneers: 'p', ironclad: 'i', swarm: 's' };
// 1. 1장에서 뽑을 수 있는 전투 유닛은 하나, 장마다 정확히 하나씩 늘어난다(5장은 합체와 함께)
for (const f of FACS) { let prev = 0; for (let k = 1; k <= 5; k++) { const G = mk(P5[f] + k), t = G.teams[0], units = RTS.defs.factions[f].ai.army.filter(a => !E[a.u].naval && !RTS.locked(t, a.u)).length;
    ok(units === k, `${f} ${k}장 유닛 ${units}`); ok(units === prev + 1, '하나씩'); prev = units;
    const L = RTS.kitNew(RTS.campDef(P5[f] + k)); ok(L.length && L.every(x => x.name && x.text !== undefined), f + k + ' 새로 여는 것 ' + L.map(x => x.name)); ok(L[0].def && E[L[0].def], '주인공 그림 ' + L[0].id);
    ok(RTS.locked(t, 'fuse1') === (k < 5) && RTS.locked(t, 'market') === (k < 4), '합체·거래소'); } }
// 2. 시작 부대에 아직 안 열린 유닛이 섞이지 않는다(이야기 속 수송 중장봇은 예외)
for (const f of FACS) for (let k = 1; k <= 5; k++) { const G = mk(P5[f] + k); for (const e of G.ents) if (e.team === 0 && !e.dead && !(k === 3 && e.id === G.camp.flags.convoy)) ok(!RTS.locked(G.teams[0], e.def), `${f}${k} 시작 부대 ${E[e.def].name}`); }
// 3. 장의 목표로 지어야 하는 건물은 열려 있다
for (const [id, d] of [['p1', 'p_barracks'], ['i1', 'i_forge'], ['i3', 'i_core'], ['s1', 's_pool'], ['p3', 'p_turret']]) ok(!RTS.locked(mk(id).teams[0], d), id + ' ' + d);
// 4. 잠긴 것은 명령도 듣지 않는다
{ const G = mk('i2'), t = G.teams[0], h = C.hq(G, 0); t.res.ore = t.res.gas = 5000; const b = C.building(G, 0, 'i_forge', h.x + 7, h.y + 3), core = C.building(G, 0, 'i_core', h.x - 7, h.y + 3); RTS.step(G);
  RTS.commands.train(G, 0, { building: b.id, unit: 'i_mender' }); ok(!b.prod.length, '정비봇은 3장부터'); RTS.commands.train(G, 0, { building: b.id, unit: 'i_striker' }); ok(b.prod.length === 1, '사수봇은 2장');
  RTS.commands.research(G, 0, { building: core.id, upgrade: 'i_wpn1' }); ok(!core.prod.length, '연구 잠김'); RTS.commands.levelup(G, 0, { building: h.id }); ok(!h.prod.length, '건물 강화 잠김');
  const u = RTS.spawn(G, 'i_blade', 0, h.x, h.y + 5); t.lvl = { i_forge: 2 }; ok(RTS.rankBlock(G, u) && !RTS.mergesOf(G, 0, 'i_blade', u).length, '★·합체 잠김'); const ore = t.res.ore; RTS.commands.trade(G, 0, { company: Object.keys(G.market.cos)[0], qty: 5 }); ok(t.res.ore === ore, '거래소 잠김'); }
// 5. 적 AI도 같은 단계: 2장 적은 2장까지의 건물만 짓고 멈추지 않는다
{ const G = mk('p4'); run(G, 420); const f = C.foe(G), B = G.ents.filter(e => e.team === f && !e.dead && E[e.def].kind === 'building'); ok(!B.some(e => RTS.locked(G.teams[f], e.def)), '잠긴 건물 없음'); ok(G.ents.filter(e => e.team === f && !e.dead && E[e.def].kind === 'unit' && !E[e.def].gather).length > 3, '적도 병력을 만든다'); }
// 6. 2인: ★2 → 큰 합체 → 변신 → 슈퍼 합체, 그 밖의 미션은 모두 열림
const lock = id => { const t = mk(id).teams[0]; return ['rank2', 'fuse2', 'morph', 'super'].map(k => +RTS.locked(t, k)).join(''); };
ok(['d1', 'd2', 'd3', 'd4', 'd5'].map(lock).join() === '0111,0011,0001,0000,0000', '2인 단계 ' + ['d1', 'd2', 'd3', 'd4', 'd5'].map(lock)); for (const id of ['x1', 'h1', 'h3', 's2_0', 's2_1']) ok(!(mk(id).teams[0].camp || {}).no, id + ' 모두 열림');
ok(!RTS.locked(RTS.createGame({ map: 'ridge', seed: 1, players: [{ faction: 'pioneers' }, { faction: 'swarm', ai: 'easy' }] }).teams[0], 'morph'), '자유 전투 모두 열림');
// 7. 저장 복원·결정성
{ const a = mk('p2'); run(a, 60); let b = mk('p2'); run(b, 30); b = RTS.deserialize(RTS.serialize(b)); run(b, 30); ok(RTS.serialize(a) === RTS.serialize(b), '저장 복원'); }
// 8. 상점: 5장을 깨야 열리고, 점수가 모자라면 못 사고, 계급용 빛은 줄지 않는다
{ const p = { done: {} }, g = { light: 100, know: 70, heart: 14 }; ok(RTS.shopBuy(g, p, 'pioneers', 'super1') === 'closed', '닫힘'); p.done.p5 = { learn: false }; ok(!RTS.shopOpen(p, 'pioneers'), '학습 관문이 남으면 아직'); p.done.p5 = { best: 1 };
  ok(RTS.shopOpen(p, 'pioneers') && !RTS.shopOpen(p, 'swarm'), '깬 진영만'); ok(RTS.shopBuy(g, p, 'pioneers', 'super1') === '' && g.light === 100 && RTS.shopLeft(g).know === 40 && RTS.shopLeft(g).heart === 8, '값 치르기'); ok(RTS.shopBuy(g, p, 'pioneers', 'super1') === 'have', '두 번 사지 않음');
  ok(RTS.shopBuy(g, p, 'pioneers', 'super2') === 'know', '앎 부족'); g.know = 200; ok(RTS.shopBuy(g, p, 'pioneers', 'super2') === 'heart', '마음 부족'); ok(RTS.shopBuy(g, p, 'pioneers', 'super2', { adult: true }) === '', '부모 기기는 마음 점수 없이');
  ok(!RTS.shopPerk(g, 'swarm') && RTS.shopPerk(g, 'pioneers').super1, '특전'); for (const f of FACS) for (const I of RTS.SHOP.items) { const d = RTS.shopDef(f, I.id); ok(E[d.from] && E[d.into], f + I.id); } }
// 9. 특전이 있으면 처치 수·★ 없이 슈퍼 합체·변신
for (const perk of [null, { super1: 1, morph: 1 }]) { const G = mk('p5', { perk }), h = C.hq(G, 0), t = G.teams[0]; t.res.ore = t.res.gas = 5000; const b = G.ents.find(e => e.team === 0 && e.def === 'p_barracks'); b.lv = 2; t.lvl = { p_barracks: 2 };
  const a = RTS.spawn(G, 'p_commando', 0, h.x + 4, h.y + 6), c = RTS.spawn(G, 'p_commando', 0, h.x + 5, h.y + 6); RTS.step(G); const m = RTS.mergesOf(G, 0, 'p_commando', a).filter(x => x.kills); ok(m.length === (perk ? 1 : 0), '슈퍼 합체 ' + !!perk); ok(!RTS.morphBlock(G, a) === !!perk, '변신 ' + !!perk);
  RTS.commands.merge(G, 0, { unit: a.id, recipe: 'superCommando' }); run(G, 90); ok(G.ents.some(e => e.team === 0 && !e.dead && e.def === 'p_supcmd') === !!perk, '합체 결과 ' + !!perk); }
console.log(`단계 해금·상점 검사 통과 (${n}개)`);
