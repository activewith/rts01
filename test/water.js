// 물 지형: 배 길 찾기, 지상 유닛과 깊은 물, 얕은 물 속도, 조선소 물가 규칙·생산, 잠수·음파 탐지, AI 조선소, 결정성·저장 복원. node test/water.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'data/season2']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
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
// 7-1. 수송선·잠수 합체(2026-12-06): 조선소에서 잠항정은 만들 수 없고, 고속정 2 + 수송선 1을 합체(조선소 강화 1단계)
ok(!D.p_dock.trains.includes('p_sub') && D.p_dock.trains.includes('p_transport'), '조선소: 고속정·수송선만 생산');
ok(D.p_transport.transport === 6 && !D.p_transport.weapon && D.p_transport.armor >= 5 && Math.abs(D.p_transport.r / D.p_boat.r - 2) < .01, '수송선: 6자리·무기 없음·방어 높음·고속정 2배 크기');
for (const [f, b, t, sb] of [['pioneers', 'p_boat', 'p_transport', 'p_sub'], ['ironclad', 'i_skiff', 'i_barge', 'i_eel'], ['swarm', 's_swimmer', 's_carrier', 's_lurker']]) {
  const g = mkG('s2_delta', 3, [null, null], [f, 'swarm']), w = find(g, 4, { x: 60, y: 70 }), m = Object.values(RTS.defs.merges).find(x => x.into === sb);
  ok(m && m.parts[b] === 2 && m.parts[t] === 1 && RTS.mergeLv(m) === 1, sb + ' 합체 조리법');
  const us = [RTS.spawn(g, b, 0, w.x, w.y), RTS.spawn(g, b, 0, w.x + 1, w.y), RTS.spawn(g, t, 0, w.x, w.y + 1.5)]; g.teams[0].res.ore = 2000; g.teams[0].res.gas = 1000;
  RTS.command(g, 0, { type: 'merge', unit: us[0].id, recipe: m.id }); run(g, 1); ok(!g.merges || !g.merges.length, sb + ' 조선소 강화 없으면 거부');
  (g.teams[0].lvl = g.teams[0].lvl || {})[m.at] = 1; RTS.command(g, 0, { type: 'merge', unit: us[0].id, recipe: m.id }); run(g, 70);
  const out = g.ents.find(e => e.def === sb && e.team === 0 && !e.dead); ok(out && us.every(e => e.dead) && [4, 5].includes(T(g, out.x, out.y)), sb + ' 합체 완료·물 위');
  ok(out && !RTS.seen(g, 1, out), sb + ' 잠수'); }
// 8. 결정성·저장 복원(배·잠수 포함)
const mk2 = () => mkG('s2_isles', 9, ['normal', 'normal'], ['pioneers', 'ironclad']);
const A = mk2(); run(A, 9 * 60); let B = mk2(); run(B, 4.5 * 60); B = RTS.deserialize(RTS.serialize(B)); run(B, 4.5 * 60);
ok(RTS.serialize(A) === RTS.serialize(B), '결정성·저장 복원');
console.log(`물 지형 검사 통과 (${n}개)`);
