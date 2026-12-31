// 물 지형: 배 길 찾기, 지상 유닛과 깊은 물, 얕은 물 속도, 조선소 물가 규칙·생산, 잠수·음파 탐지, AI 조선소, 결정성·저장 복원. node test/water.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const mkG = (map, seed = 3, ai = [null, null], fac = ['pioneers', 'swarm']) => RTS.createGame({ map, seed, camp: { id: 'none' }, starts: [0, 1], players: fac.map((f, i) => ({ faction: f, ai: ai[i] })) });
const T = (G, x, y) => G.tiles[(y | 0) * G.w + (x | 0)];
const find = (G, v, near) => { let best = null, bd = 1e9; for (let y = 2; y < G.h - 2; y++) for (let x = 2; x < G.w - 2; x++) { if (G.tiles[y * G.w + x] !== v) continue; let ok = true; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (G.tiles[(y + dy) * G.w + x + dx] !== v) ok = false; if (!ok) continue; const q = near ? (x - near.x) ** 2 + (y - near.y) ** 2 : 0; if (q < bd) { bd = q; best = { x: x + .5, y: y + .5 }; if (!near) return best; } } return best; };
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1. 맵: 물 타일과 물가
let G = mkG('s2_delta'); ok(G.water, '물 맵 표시'); ok(G.tiles.includes(4) && G.tiles.includes(5), '깊은 물·얕은 물');
// 2. 배: 물에서 생기고, 물길로만 간다
const w1 = find(G, 4, { x: 100, y: 88 }), w2 = find(G, 4, { x: 60, y: 70 }); ok(w1 && w2, '물 칸');
const boat = RTS.spawn(G, 'p_boat', 0, w1.x, w1.y); RTS.issue(G, boat, { type: 'move', x: w2.x, y: w2.y });
let dry = 0; for (let i = 0; i < 40 * RTS.HZ; i++) { RTS.step(G); const t = T(G, boat.x, boat.y); if (t !== 4 && t !== 5) dry++; }
ok(dry === 0, '배가 땅을 밟지 않음 ' + dry); ok(Math.hypot(boat.x - w2.x, boat.y - w2.y) < 2, '배 도착 ' + boat.x.toFixed(1) + ',' + boat.y.toFixed(1));
// 땅을 목표로 주면 가까운 물에 멈춘다
const land = find(G, 0, { x: 20, y: 80 }); RTS.issue(G, boat, { type: 'move', x: land.x, y: land.y }); run(G, 40); ok([4, 5].includes(T(G, boat.x, boat.y)), '배는 땅으로 올라가지 않음');
// 3. 지상 유닛은 깊은 물에 들어가지 않는다
G = mkG('s2_delta'); const sold = RTS.spawn(G, 'p_rifle', 0, land.x, land.y); let wet = 0; RTS.issue(G, sold, { type: 'move', x: w1.x, y: w1.y });
for (let i = 0; i < 60 * RTS.HZ; i++) { RTS.step(G); if (T(G, sold.x, sold.y) === 4) wet++; } ok(wet === 0, '지상 유닛 깊은 물 안 들어감');
// 4. 얕은 물에서는 느리다(철갑회 ×0.6, 개척단 생체 ×0.8, 포자군락 생체 ×1)
const sh = find(G, 5); ok(sh, '얕은 물 칸');
const speedAt = (fac, def, x, y) => { const g = mkG('s2_delta', 3, [null, null], [fac, 'swarm']), u = RTS.spawn(g, def, 0, x, y); return RTS.stat(g, u, 'speed') / RTS.HZ * RTS.wadeMul(g, u); };
ok(Math.abs(speedAt('ironclad', 'i_blade', sh.x, sh.y) / speedAt('ironclad', 'i_blade', land.x, land.y) - .6) < 1e-9, '철갑회 얕은 물 ×0.6');
ok(Math.abs(speedAt('pioneers', 'p_rifle', sh.x, sh.y) / speedAt('pioneers', 'p_rifle', land.x, land.y) - .8) < 1e-9, '개척단 생체 ×0.8');
ok(Math.abs(speedAt('pioneers', 'p_tank', sh.x, sh.y) / speedAt('pioneers', 'p_tank', land.x, land.y) - .6) < 1e-9, '개척단 기계 ×0.6');
ok(speedAt('swarm', 's_claw', sh.x, sh.y) === speedAt('swarm', 's_claw', land.x, land.y), '포자군락 생체는 그대로');
// 5. 건물: 얕은 물 위 금지, 조선소는 물가에만
G = mkG('s2_delta'); const h0 = RTS.camp.hq(G, 0);
ok(!RTS.canPlace(G, 0, 'p_depot', Math.floor(sh.x) - 1, Math.floor(sh.y) - 1), '얕은 물 위 건설 금지');
ok(!RTS.canPlace(G, 0, 'p_dock', Math.round(h0.x) + 4, Math.round(h0.y) - 8), '내륙 조선소 금지');
let coast = null; for (let r = 3; r < 30 && !coast; r++) for (let k = 0; k < 24 && !coast; k++) { const x = Math.round(h0.x + Math.cos(k / 24 * 6.283) * r), y = Math.round(h0.y + Math.sin(k / 24 * 6.283) * r); if (RTS.canPlace(G, 0, 'p_dock', x, y)) coast = { x, y }; }
ok(coast, '물가 조선소 자리');
const dock = RTS.spawn(G, 'p_dock', 0, coast.x + 1.5, coast.y + 1.5); dock.built = dock.buildT; dock.hp = RTS.stat(G, dock, 'hp'); G.teams[0].res.ore = 1000; G.teams[0].res.gas = 500;
RTS.command(G, 0, { type: 'train', building: dock.id, unit: 'p_boat' }); run(G, 30);
const made = G.ents.find(e => e.def === 'p_boat' && e.team === 0 && !e.dead); ok(made && [4, 5].includes(T(G, made.x, made.y)), '조선소에서 배가 물에 나옴');
// 6. 잠수: 상대에게 보이지 않고, 쏘면 드러나며, 음파 탐지(초계정)가 드러낸다
G = mkG('s2_delta'); const sub = RTS.spawn(G, 'p_sub', 0, w2.x, w2.y); run(G, 1);
ok(!RTS.seen(G, 1, sub), '잠수 숨음'); ok(RTS.seen(G, 0, sub), '내 편은 봄');
sub.firedAt = G.tick; ok(RTS.seen(G, 1, sub), '쏜 직후 드러남'); run(G, 3); ok(!RTS.seen(G, 1, sub), '다시 숨음');
const sk = RTS.spawn(G, 's_swimmer', 1, w2.x + 2, w2.y); run(G, 1); ok(RTS.seen(G, 1, sub), '헤엄충(음파)이 드러냄');
// 7. AI: 물이 있는 맵이면 조선소를 짓고 배를 만든다
G = mkG('s2_delta', 7, ['normal', 'normal']); run(G, 11 * 60);
const docks = G.ents.filter(e => !e.dead && D[e.def].coast), boats = G.ents.filter(e => !e.dead && D[e.def].naval);
console.log('AI 11분: 조선소', docks.map(e => e.def + '#' + e.team).join(' '), '배', boats.length);
ok(docks.length >= 1, 'AI 조선소'); ok(boats.length >= 1, 'AI 배 생산');
for (const b of boats) ok([4, 5].includes(T(G, b.x, b.y)), 'AI 배는 물 위 ' + b.def);
// 7-1. 수송선·합체(2026-12-06): 수상 2 → 잠수, 잠수 1 + 수송 1 → 호버크래프트(조선소 강화 1단계). 조선소에서는 잠수 유닛을 만들 수 없다
ok(!D.p_dock.trains.includes('p_sub') && D.p_dock.trains.includes('p_transport'), '조선소: 고속정·수송선만 생산');
ok(D.p_transport.transport === 6 && !D.p_transport.weapon && D.p_transport.armor >= 5 && Math.abs(D.p_transport.r / D.p_boat.r - 2) < .01, '수송선: 6자리·무기 없음·방어 높음·고속정 2배 크기');
const mergeRun = (g, ids, recipe) => { const m = RTS.defs.merges[recipe]; (g.teams[0].lvl = g.teams[0].lvl || {})[m.at] = 1; RTS.command(g, 0, { type: 'merge', unit: ids[0], recipe }); run(g, 80); return g.ents.find(e => e.def === m.into && e.team === 0 && !e.dead); };
for (const [f, b, t, sb, hv] of [['pioneers', 'p_boat', 'p_transport', 'p_sub', 'p_hover'], ['ironclad', 'i_skiff', 'i_barge', 'i_eel', 'i_hover'], ['swarm', 's_swimmer', 's_carrier', 's_lurker', 's_hover']]) {
  const g = mkG('s2_delta', 3, [null, null], [f, 'swarm']), w = find(g, 4, { x: 60, y: 70 }), ms = Object.values(RTS.defs.merges), m1 = ms.find(x => x.into === sb), m2 = ms.find(x => x.into === hv);
  ok(m1 && m1.parts[b] === 2 && Object.keys(m1.parts).length === 1 && RTS.mergeLv(m1) === 1, sb + ' = ' + b + ' 2');
  ok(m2 && m2.parts[sb] === 1 && m2.parts[t] === 1 && RTS.mergeLv(m2) === 1, hv + ' = ' + sb + ' 1 + ' + t + ' 1');
  const us = [RTS.spawn(g, b, 0, w.x, w.y), RTS.spawn(g, b, 0, w.x + 1, w.y)]; g.teams[0].res.ore = 3000; g.teams[0].res.gas = 1500;
  RTS.command(g, 0, { type: 'merge', unit: us[0].id, recipe: m1.id }); run(g, 1); ok(!g.merges || !g.merges.length, sb + ' 조선소 강화 없으면 거부');
  (g.teams[0].lvl = g.teams[0].lvl || {})[m1.at] = 1; const sub = mergeRun(g, [us[0].id], m1.id);
  ok(sub && us.every(e => e.dead) && [4, 5].includes(T(g, sub.x, sub.y)), sb + ' 합체 완료·물 위'); ok(sub && !RTS.seen(g, 1, sub), sb + ' 잠수');
  const tr = RTS.spawn(g, t, 0, sub.x + 1.5, sub.y); if (process.env.DBG) RTS.say = (G, tm, m) => console.log('SAY', m); const hov = mergeRun(g, [sub.id], m2.id); ok(hov && sub.dead && tr.dead, hv + ' 합체 완료');
  ok(hov && D[hov.def].hover && !D[hov.def].naval, hv + ' 수륙양용'); }
// 7-2. 호버크래프트: 물에서 땅으로 올라가고 다시 깊은 물로 간다
G = mkG('s2_delta'); { const wa = find(G, 4, { x: 60, y: 70 }), la = find(G, 0, { x: 40, y: 80 }), hv = RTS.spawn(G, 'p_hover', 0, wa.x, wa.y);
  RTS.issue(G, hv, { type: 'move', x: la.x, y: la.y }); run(G, 40); ok(Math.hypot(hv.x - la.x, hv.y - la.y) < 2.5 && T(G, hv.x, hv.y) === 0, '호버크래프트 땅에 올라감 ' + hv.x.toFixed(1) + ',' + hv.y.toFixed(1));
  RTS.issue(G, hv, { type: 'move', x: wa.x, y: wa.y }); run(G, 40); ok(Math.hypot(hv.x - wa.x, hv.y - wa.y) < 2.5 && T(G, hv.x, hv.y) === 4, '호버크래프트 깊은 물로 돌아감');
  ok(RTS.wadeMul(G, hv) === 1, '호버크래프트는 얕은 물에서 느려지지 않음');
  // ★1 방어막: 둘레 아군 피해 절반, 범위 밖·적은 그대로. ★ 없으면 쓸 수 없다
  hv.x = hv.px = la.x; hv.y = hv.py = la.y; hv.order = null; const ally = RTS.spawn(G, 'p_rifle', 0, la.x + 2, la.y), far = RTS.spawn(G, 'p_rifle', 0, la.x + 14, la.y); run(G, .1); ok(Math.hypot(ally.x - hv.x, ally.y - hv.y) < 4 && Math.hypot(far.x - hv.x, far.y - hv.y) > 6, '방어막 검사 자리');
  RTS.commands.ability(G, 0, { ids: [hv.id], ability: 'hshield' }); ok(!(hv.shieldUntil > G.tick), '★ 없으면 방어막 못 씀');
  hv.rank = 1; RTS.commands.ability(G, 0, { ids: [hv.id], ability: 'hshield' }); ok(hv.shieldUntil > G.tick, '★1 방어막');
  const h0 = ally.hp, f0 = far.hp; RTS.damage(G, ally, 20, null); RTS.damage(G, far, 20, null); ok(Math.abs((h0 - ally.hp) * 2 - (f0 - far.hp)) < 1.01, '방어막 안 피해 절반 ' + (h0 - ally.hp) + '/' + (f0 - far.hp));
  run(G, 9); const h1 = ally.hp; RTS.damage(G, ally, 20, null); ok(h1 - ally.hp > (h0 - ally.hp) * 0 + 5, '8초 뒤 방어막 끝');
  // ★2 분리 공격: 반쪽 2기 → 15초 뒤 합침(체력 = 남은 반쪽 합)
  RTS.commands.ability(G, 0, { ids: [hv.id], ability: 'hsplit' }); ok(!hv.split, '★1로는 분리 못 함');
  hv.rank = 2; const hp0 = hv.hp; RTS.commands.ability(G, 0, { ids: [hv.id], ability: 'hsplit' }); const halves = G.ents.filter(e => e.splitOf === hv.id && !e.dead);
  ok(hv.split && hv.inside === hv.id && halves.length === 2 && halves.every(h => h.def === 'p_hover_h' && Math.abs(h.hp - hp0 / 2) < 1), '분리: 반쪽 2기');
  ok(halves[0].id !== halves[1].id && D.p_hover_h.weapon.damage < D.p_hover.weapon.damage, '반쪽 공격력 낮음');
  const ser = RTS.deserialize(RTS.serialize(G)); run(ser, 16); ok(!ser.byId[hv.id].split && !ser.byId[hv.id].inside, '분리 중 저장 복원 후 합침');
  halves[0].hp -= 50; run(G, 16); ok(!hv.split && !hv.inside && !hv.dead && halves.every(h => h.dead) && Math.abs(hv.hp - (hp0 - 50)) < 1.5, '15초 뒤 합침 체력 ' + hv.hp.toFixed(0) + '/' + (hp0 - 50));
  ok(hv.cds.hsplit > G.tick, '합친 뒤 쉬는 시간');
  hv.cds.hsplit = 0; RTS.commands.ability(G, 0, { ids: [hv.id], ability: 'hsplit' }); for (const h of G.ents.filter(e => e.splitOf === hv.id && !e.dead)) RTS.kill(G, h, null); run(G, 1); ok(hv.dead, '반쪽 둘 다 쓰러지면 호버크래프트도'); }
// 7-3. 수송선 ★2 스텔스
G = mkG('s2_delta'); { const wa = find(G, 4, { x: 60, y: 70 }), tr = RTS.spawn(G, 'p_transport', 0, wa.x, wa.y); run(G, .1);
  RTS.commands.ability(G, 0, { ids: [tr.id], ability: 'tcloak' }); ok(!RTS.stealthed(G, tr), '★2 전에는 스텔스 없음');
  tr.rank = 2; RTS.commands.ability(G, 0, { ids: [tr.id], ability: 'tcloak' }); ok(RTS.stealthed(G, tr) && !RTS.seen(G, 1, tr), '★2 스텔스'); run(G, 13); ok(!RTS.stealthed(G, tr), '12초 뒤 드러남'); }
// 8. 결정성·저장 복원(배·잠수 포함)
const mk2 = () => mkG('s2_isles', 9, ['normal', 'normal'], ['pioneers', 'ironclad']);
const A = mk2(); run(A, 9 * 60); let B = mk2(); run(B, 4.5 * 60); B = RTS.deserialize(RTS.serialize(B)); run(B, 4.5 * 60);
ok(RTS.serialize(A) === RTS.serialize(B), '결정성·저장 복원');
console.log(`물 지형 검사 통과 (${n}개)`);
