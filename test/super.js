// node test/super.js — 처치 수·힌트, 히든 슈퍼 합체, 비행·스텔스·저격·분신·은신·잠복(오염·땅속 이동·자동)·탐지, 합체 비용, 수호 오라, 수송, 저장 복원·결정성
const fs = require('fs'), path = require('path');
for (const f of ['engine/core','engine/map','engine/sim','engine/upgrade','engine/super','engine/market','engine/war','engine/diplomacy','engine/tribe','engine/ai','engine/net','data/content','data/settings']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const D = RTS.defs.entities, M = RTS.defs.merges;
function setup(faction = 'pioneers', seed = 3) {
  const G = RTS.createGame({ map: 'ridge', seed, settings: { randomStart: false }, players: [{ faction }, { faction: faction === 'pioneers' ? 'ironclad' : 'pioneers' }] });
  const msgs = []; RTS.on(G, 'notice', n => { if (n.team === 0) msgs.push(n.text); }); G._msgs = msgs; G.teams[0].res.ore = G.teams[0].res.gas = 99999; return G; }
const en0 = G => G.ents.find(e => e.team === 1 && RTS.defOf(e).kind === 'unit') || G.ents.find(e => e.team === 1);
const hq0 = G => G.ents.find(e => e.team === 0 && RTS.defOf(e).dropoff);
function building(G, id, dx = 6, dy = 0, team = 0) { const h = hq0(G), e = RTS.spawn(G, id, team, Math.round(h.x + dx) + D[id].size[0] / 2, Math.round(h.y + dy) + D[id].size[1] / 2); e.built = e.buildT; e.hp = RTS.stat(G, e, 'hp'); RTS.census(G); return e; }
const run = (G, n) => { for (let i = 0; i < n; i++) RTS.step(G); };
const cmd = (G, c, team = 0) => { RTS.command(G, team, c); RTS.step(G); };
const unit = (G, id, x, y, team = 0, rank = 0) => { const e = RTS.spawn(G, id, team, x, y); if (rank) { e.rank = rank; e.hp = RTS.stat(G, e, 'hp'); } return e; };

// 1) 처치 수와 힌트, 숨은 조리법
{ const G = setup(), h = hq0(G), a = unit(G, 'p_commando', h.x + 4, h.y + 7), b = unit(G, 'p_commando', h.x + 5, h.y + 7); building(G, 'p_barracks', 6, 4).lv = 2; RTS.census(G);
  let hint = null; RTS.on(G, 'superHint', x => { hint = x; });
  ok(!RTS.mergesOf(G, 0, 'p_commando', a).some(m => m.kills), '처치 수가 모자라면 슈퍼 합체가 메뉴에 없다');
  for (let i = 0; i < 9; i++) { const v = unit(G, 'i_blade', h.x + 4, h.y + 9, 1); RTS.kill(G, v, a); }
  ok(a.kills === 9 && !hint, '9킬: 아직 힌트 없음'); const v = unit(G, 'i_blade', h.x + 4, h.y + 9, 1); RTS.kill(G, v, a);
  ok(a.kills === 10 && hint && hint.e === a && hint.text.length > 5, `10킬: 힌트 대사 "${hint && hint.text}"`);
  ok(RTS.mergesOf(G, 0, 'p_commando', a).some(m => m.id === 'superCommando'), '10킬이면 메뉴에 슈퍼 합체');
  cmd(G, { type: 'merge', unit: a.id, recipe: 'superCommando' }); ok(!G.merges || !G.merges.length, '짝(10킬 같은 합체 유닛)이 없으면 시작하지 않는다');
  b.kills = 10; cmd(G, { type: 'merge', unit: a.id, recipe: 'superCommando' }); ok(G.merges && G.merges.length === 1, '둘 다 10킬이면 슈퍼 합체 시작');
  run(G, 300 + RTS.mergeTime(M.superCommando) * 20); const s = G.ents.find(e => e.def === 'p_supcmd' && !e.dead); ok(!!s && a.dead && b.dead && !s.kills, `슈퍼솔져 탄생(체력 ${D.p_supcmd.hp})`);
  const m2 = RTS.mergesOf(G, 0, 'p_titan', null); ok(!m2.some(m => m.kills), 'AI처럼 유닛 없이 물으면 숨은 조리법은 나오지 않는다'); }
// 2) 슈퍼솔져: 짧은 비행(막힌 칸 넘기), 스텔스(도끼), 저격
{ const G = setup(), h = hq0(G); let wall = null;
  for (let y = 4; y < G.h - 4 && !wall; y++) for (let x = 4; x < G.w - 8 && !wall; x++) if (RTS.walkable(G, x, y) && !RTS.walkable(G, x + 2, y) && !RTS.walkable(G, x + 3, y) && RTS.walkable(G, x + 6, y) && RTS.walkable(G, x + 7, y)) wall = [x, y];
  const u = unit(G, 'p_supcmd', wall[0] + .5, wall[1] + .5);
  ok(D.p_supcmd.name === '슈퍼솔져', '이름: 슈퍼솔져');
  cmd(G, { type: 'ability', ids: [u.id], ability: 'fly', x: wall[0] + 6.5, y: wall[1] + .5 }); run(G, 4); ok(u.leaping && u.leaping.fly && RTS.canHit({ air: true }, u) && !RTS.canHit({ air: false }, u), '나는 동안 대공 무기에만 맞는다');
  run(G, 40); ok(Math.abs(u.x - (wall[0] + 6.5)) < 1 && !u.leaping, `비행: 막힌 칸을 넘어 착지 (${u.x.toFixed(1)},${u.y.toFixed(1)})`); ok((u.cds.fly || 0) > G.tick, '비행 재사용 대기'); }
{ const G = setup(), h = hq0(G), u = unit(G, 'p_supcmd', h.x + 3, h.y + 8), e1 = unit(G, 'i_blade', h.x + 9, h.y + 8, 1); e1.order = null; e1.hp = 9999;
  cmd(G, { type: 'ability', ids: [u.id], ability: 'stealth' }); ok(!u.stealthAxe, '스텔스: ★0이면 못 쓴다');
  u.rank = 1; cmd(G, { type: 'ability', ids: [u.id], ability: 'stealth' }); ok(u.stealthAxe && RTS.stealthed(G, u) && RTS.weapon(u).range < 1, '★1 스텔스: 숨고 무기가 근접 도끼로 바뀜');
  cmd(G, { type: 'ability', ids: [u.id], ability: 'snipe', x: e1.x, y: e1.y }); ok(!u.aiming, '저격: ★1이면 못 쓴다');
  cmd(G, { type: 'ability', ids: [u.id], ability: 'stealth' }); ok(!u.stealthAxe && RTS.weapon(u).range > 3 && (u.cds.stealth || 0) > G.tick, '다시 누르면 풀리고 총으로 돌아오며 쉬는 시간');
  run(G, 4 * 20); u.rank = 2; cmd(G, { type: 'ability', ids: [u.id], ability: 'snipe', x: e1.x, y: e1.y }); ok(!u.aiming, '저격: 스텔스가 아니면 못 쓴다');
  const far = unit(G, 'i_blade', h.x + 3 + 16, h.y + 8, 1); far.order = null; const fh = far.hp = 400;
  cmd(G, { type: 'ability', ids: [u.id], ability: 'stealth' }); cmd(G, { type: 'ability', ids: [u.id], ability: 'snipe', x: far.x, y: far.y }); const x0 = u.x;
  ok(!!u.aiming, '★2 스텔스 중 저격: 조준 시작'); run(G, 20); ok(far.hp === fh && u.stealthAxe && Math.abs(u.x - x0) < .01, '조준 중에는 아직 쏘지 않고 움직이지 않는다'); run(G, 40);
  ok(fh - far.hp >= 150 && !u.stealthAxe, `저격: 16칸 밖 피해 ${fh - far.hp}, 쏜 뒤 스텔스 풀림`); ok((u.cds.snipe || 0) - G.tick > 30 * 20, '저격 재사용 대기 40초'); }
// 3) 은신·탐지
{ const G = setup('ironclad', 5), h = hq0(G), k = unit(G, 'i_supduel', h.x + 3, h.y + 8), en = unit(G, 'p_rifle', h.x + 6, h.y + 8, 1); k.rank = 1;
  cmd(G, { type: 'ability', ids: [k.id], ability: 'cloak' }); run(G, 4);
  ok(RTS.stealthed(G, k) && !RTS.seen(G, 1, k) && RTS.seen(G, 0, k), '은신: 상대에게 안 보이고 나에게는 보인다');
  ok(!RTS.scan(G, en, RTS.weapon(en), 8) || RTS.scan(G, en, RTS.weapon(en), 8).id !== k.id, '상대 유닛이 은신 유닛을 겨누지 못한다');
  const med = unit(G, 'p_medic', h.x + 7, h.y + 8, 1); run(G, 8); ok(!RTS.seen(G, 1, k), '★0 의무병은 탐지하지 못한다');
  med.rank = 1; run(G, 8); ok(RTS.seen(G, 1, k), '★1 의무병 시야 안이면 드러난다');
  med.x = h.x + 30; run(G, 8); ok(!RTS.seen(G, 1, k), '의무병이 멀어지면 다시 숨는다');
  run(G, 12 * 20); ok(!RTS.stealthed(G, k), '12초 뒤 은신 풀림'); }
// 3-1) 분신술(충전식), ★2 은신+분신
{ const G = setup('ironclad', 5), h = hq0(G), k = unit(G, 'i_supduel', h.x + 3, h.y + 8); RTS.step(G);
  ok(k.cloneCh === 1, '분신: 처음 1개 충전'); cmd(G, { type: 'ability', ids: [k.id], ability: 'clone' });
  let cl = G.ents.filter(e => e.def === 'i_supclone' && !e.dead); ok(cl.length === 1 && k.cloneCh === 0, '분신 1개 등장');
  ok(RTS.stat(G, cl[0], 'hp') === Math.round(D.i_supduel.hp * .5) && Math.abs(RTS.weapon(cl[0]).damage - D.i_supduel.weapon.damage * .5) < .2, `분신: 체력 ${RTS.stat(G, cl[0], 'hp')}, 공격력 ${RTS.weapon(cl[0]).damage} (본체 50%)`);
  ok(!!RTS.rankBlock(G, cl[0]) && (D.i_supclone.supply || 0) === 0, '분신: 보급 0, 강화 불가');
  cmd(G, { type: 'ability', ids: [k.id], ability: 'clone' }); ok(G.ents.filter(e => e.def === 'i_supclone' && !e.dead).length === 1, '충전이 없으면 못 쓴다');
  run(G, 31 * 20); ok(k.cloneCh === 2, `30초 뒤 2개 충전(최대 2): ${k.cloneCh}`); ok(!G.ents.some(e => e.def === 'i_supclone' && !e.dead), '분신은 20초 뒤 사라진다');
  run(G, 20 * 20); ok(k.cloneCh === 2, '★0~1 최대 2개'); k.rank = 2; run(G, 31 * 20); ok(k.cloneCh === 4, `★2 최대 4개: ${k.cloneCh}`);
  cmd(G, { type: 'ability', ids: [k.id], ability: 'cloak' }); cl = G.ents.filter(e => e.def === 'i_supclone' && !e.dead);
  ok(RTS.stealthed(G, k) && cl.length === 4 && cl.every(c => RTS.stealthed(G, c)), '★2 은신: 분신 4개가 함께 은신해 나온다'); }
// 4) 잠복
{ const G = setup('swarm', 7), h = hq0(G), v = unit(G, 's_supvenom', h.x + 3, h.y + 8); v.hp = 100;
  cmd(G, { type: 'ability', ids: [v.id], ability: 'burrow' }); const x0 = v.x; RTS.command(G, 0, { type: 'move', ids: [v.id], x: h.x + 10, y: h.y + 8 }); run(G, 60);
  ok(v.burrowed && Math.abs(v.x - x0) < .01 && v.hp > 100, `잠복: 움직이지 않고 회복(${Math.round(v.hp)})`); ok(!RTS.seen(G, 1, v), '잠복: 상대에게 안 보임');
  run(G, 40); cmd(G, { type: 'ability', ids: [v.id], ability: 'burrow' }); ok(!v.burrowed, '다시 누르면 나온다'); }
// 4-1) 숨기 대가: 첫 번째 무료, 둘째부터 체력, 연속 사용 금지(쉬는 시간 > 사용 시간)
{ const G = setup('ironclad', 5), h = hq0(G), k = unit(G, 'i_supduel', h.x + 3, h.y + 8, 0, 1), mx = RTS.stat(G, k, 'hp'), c = Math.ceil(mx * RTS.HIDE.cost);
  cmd(G, { type: 'ability', ids: [k.id], ability: 'cloak' }); ok(k.hp === mx && RTS.stealthed(G, k), '은신: 첫 번째는 체력을 잃지 않는다');
  run(G, 12 * 20); ok(!RTS.stealthed(G, k), '12초 뒤 풀림'); cmd(G, { type: 'ability', ids: [k.id], ability: 'cloak' }); ok(!RTS.stealthed(G, k), '은신: 끝난 직후 다시 쓸 수 없다');
  const rest = ((k.cds.cloak || 0) - G.tick) / 20; ok(rest > RTS.HIDE.cloak, `은신: 끝난 뒤 쉬는 시간 ${rest.toFixed(1)}초 > 사용 12초`);
  run(G, Math.ceil(rest * 20) + 1); cmd(G, { type: 'ability', ids: [k.id], ability: 'cloak' }); ok(RTS.stealthed(G, k) && k.hp === mx - c, `은신: 두 번째는 체력 -${c}`);
  run(G, 30 * 20 + 2); k.hp = c; cmd(G, { type: 'ability', ids: [k.id], ability: 'cloak' }); ok(!RTS.stealthed(G, k) && k.hp === c, '체력이 대가 이하면 숨지 못한다'); }
{ const G = setup('swarm', 7), h = hq0(G), v = unit(G, 's_supvenom', h.x + 3, h.y + 8), mx = RTS.stat(G, v, 'hp'), c = Math.ceil(mx * RTS.HIDE.cost);
  const b = () => cmd(G, { type: 'ability', ids: [v.id], ability: 'burrow' });
  b(); ok(v.burrowed && v.hp === mx, '잠복: 첫 번째 무료');
  run(G, 4 * 20); b(); ok(!v.burrowed, '잠복: 나옴'); const rest = ((v.cds.burrow || 0) - G.tick) / 20; ok(rest > 4, `잠복: 4초 숨은 뒤 쉬는 시간 ${rest.toFixed(1)}초`);
  b(); ok(!v.burrowed, '잠복: 쉬는 동안 다시 숨지 못한다');
  run(G, Math.ceil(rest * 20) + 1); v.hp = 200; b(); ok(v.burrowed && v.hp === 200 - c, `잠복: 두 번째는 체력 -${c}`);
  run(G, RTS.HIDE.burrowMax * 20 + 2); ok(!v.burrowed && ((v.cds.burrow || 0) - G.tick) / 20 > RTS.HIDE.burrowMax, `잠복: 최대 ${RTS.HIDE.burrowMax}초가 지나면 저절로 나오고 그보다 길게 쉰다`); }
// 4-2) 잠복 오염, ★1 땅속 이동, ★2 자동 잠복
{ const G = setup('swarm', 7), h = hq0(G), v = unit(G, 's_supvenom', h.x + 3, h.y + 8), en = unit(G, 'p_rifle', h.x + 5, h.y + 8, 1), al = unit(G, 's_claw', h.x + 2, h.y + 9);
  en.order = null; en.stunned = 1e9; al.stunned = 1e9; en.hp = 300; al.hp = 10; const e0 = en.hp, a0 = al.hp;
  cmd(G, { type: 'ability', ids: [v.id], ability: 'burrow' }); RTS.command(G, 0, { type: 'order', ids: [v.id], order: { type: 'move', x: h.x + 9, y: h.y + 8 } }); const x0 = v.x; run(G, 60);
  ok(Math.abs(v.x - x0) < .01, '★0 잠복: 움직이지 않는다'); ok(en.hp < e0 && en.hp > e0 - 20, `오염: 적 체력 ${e0} → ${en.hp}`); ok(al.hp > a0, `오염: 아군 회복 ${a0} → ${al.hp}`); }
{ const G = setup('swarm', 7), h = hq0(G), v = unit(G, 's_supvenom', h.x + 3, h.y + 8, 0, 1);
  cmd(G, { type: 'ability', ids: [v.id], ability: 'burrow' }); RTS.command(G, 0, { type: 'order', ids: [v.id], order: { type: 'move', x: h.x + 9, y: h.y + 8 } }); RTS.step(G); RTS.step(G); RTS.step(G);
  ok(v.burrowed && RTS.burrowMoving(v) && !RTS.stealthed(G, v) && RTS.seen(G, 1, v), '★1 땅속 이동: 움직이는 동안 겨눌 수 있다');
  let hit = 0, tot = 0; const hp = v.hp; for (let i = 0; i < 400; i++) { const b = v.hp; RTS.damage(G, v, 10, en0(G)); if (v.hp < b) { hit++; tot += b - v.hp; } v.hp = hp; }
  ok(hit > 50 && hit < 110 && tot / hit <= 5.01, `땅속 이동: 400번 중 ${hit}번 맞음(20%), 피해 ${(tot / hit).toFixed(1)}(절반 이하)`);
  const xs = v.x; run(G, 40); const sp = Math.hypot(v.x - xs, v.y - xs * 0 - v.y) ; ok(v.x > xs + .5 && v.x - xs < 2 * RTS.defOf(v).speed * .5, `땅속에서 느리게 이동(2초 ${(v.x - xs).toFixed(2)}칸)`); }
{ const G = setup('swarm', 7), h = hq0(G), v = unit(G, 's_supvenom', h.x + 3, h.y + 8, 0, 2), mx = RTS.stat(G, v, 'hp'); v.hides = 5;
  v.hp = mx * .18; RTS.step(G); RTS.step(G); ok(v.burrowed && v.burrowAuto && Math.abs(v.hp - mx * .18) < 5, '★2: 체력 20% 이하에서 자동 잠복(체력 대가 없음)');
  const h1 = v.hp; run(G, 100); ok(v.hp - h1 >= 29, `자동 잠복 회복 1.5배: 5초 +${Math.round(v.hp - h1)}`); }
// 4-3) 상위 업그레이드 비용·시간: ★ 1.3/1.6배, 합체 1.5배, 슈퍼 합체 2배, 합체 비용은 취소되면 돌려받음
{ const G = setup(), h = hq0(G), c1 = RTS.mergeCost(M.superCommando), c0 = RTS.mergeCost(M.commando || Object.values(M).find(m => !m.kills && m.faction === 'pioneers'));
  ok(c1.ore === 100 && c1.gas === 20, `슈퍼 합체 비용 광석 ${c1.ore}·에테르 ${c1.gas}(재료 값 40%)`); ok(c0.ore > 0, `합체 비용 광석 ${c0.ore}(재료 값 30%)`);
  ok(RTS.rankCost(D.p_rifle, 1).ore >= Math.round(D.p_rifle.cost.ore * .5), `★1 비용 ${RTS.rankCost(D.p_rifle, 1).ore}(예전 40% → 52%)`);
  const a = unit(G, 'p_commando', h.x + 4, h.y + 7), b = unit(G, 'p_commando', h.x + 12, h.y + 7); a.kills = b.kills = 10; building(G, 'p_barracks', 6, 4).lv = 2; RTS.census(G);
  const o0 = G.teams[0].res.ore; cmd(G, { type: 'merge', unit: a.id, recipe: 'superCommando' }); ok(G.teams[0].res.ore === o0 - 100, '슈퍼 합체 시작할 때 비용을 낸다');
  RTS.command(G, 0, { type: 'order', ids: [b.id], order: { type: 'move', x: h.x + 20, y: h.y + 7 } }); run(G, 5); ok(G.teams[0].res.ore === o0 && !(G.merges || []).length, '취소되면 비용을 돌려받는다'); }
// 5) 수호 오라
{ const G = setup(), h = hq0(G), t = unit(G, 'p_supertitan', h.x + 4, h.y + 9), r = unit(G, 'p_rifle', h.x + 6, h.y + 9), far = unit(G, 'p_rifle', h.x + 20, h.y + 9); run(G, 6);
  const a0 = r.hp, b0 = far.hp; RTS.damage(G, r, 20, null); RTS.damage(G, far, 20, null); ok(a0 - r.hp < b0 - far.hp, `오라 안 피해 ${a0 - r.hp} < 밖 ${b0 - far.hp}`);
  t.hp -= 100; const hp1 = t.hp; run(G, 40); ok(t.hp > hp1, '스스로 회복'); }
// 6) 수송: 변신 → 태우기 → 내리기, 수송선이 쓰러지면 탄 유닛이 나온다
{ const G = setup(), h = hq0(G), t = unit(G, 'p_supertitan', h.x + 4, h.y + 9); t.rank = 2; building(G, 'p_factory', 6, 4).lv = 2; RTS.census(G);
  cmd(G, { type: 'ability', ids: [t.id], ability: 'morph' }); run(G, 7 * 20); ok(t.def === 'p_supertitan_f' && D[t.def].air && D[t.def].transport === 8, '변신하면 하늘을 나는 수송선(8자리)');
  const us = []; for (let i = 0; i < 10; i++) us.push(unit(G, i < 9 ? 'p_rifle' : 'p_tank', t.x + (i % 3) * .6 - .6, t.y + 1 + Math.floor(i / 3) * .5));
  cmd(G, { type: 'ability', ids: [t.id], ability: 'loadnear' }); ok(t.load.length === 8 && us.filter(u => u.inside === t.id).length === 8, `주변 태우기: ${t.load.length}/8`);
  const inner = G.byId[t.load[0]]; let found = false; RTS.query(G, inner.x, inner.y, 1, o => { if (o === inner) found = true; }); ok(!found, '탄 유닛은 공간 검색에서 빠진다(공격받지 않음)');
  cmd(G, { type: 'ability', ids: [t.id], ability: 'morph' }); ok(t.def === 'p_supertitan_f' && G._msgs.includes('먼저 탄 유닛을 내려야 합니다') === false || !!RTS.morphBlock(G, t), '탄 유닛이 있으면 원래 모습으로 변신 못 함');
  RTS.command(G, 0, { type: 'move', ids: [t.id], x: t.x + 8, y: t.y }); run(G, 120); ok(Math.hypot(inner.x - t.x, inner.y - t.y) < .01, '탄 유닛이 수송선을 따라간다');
  cmd(G, { type: 'ability', ids: [t.id], ability: 'unload' }); ok(!t.load.length && us.filter(u => !u.inside).length === 10, '모두 내리기');
  const r2 = us[0]; RTS.command(G, 0, { type: 'board', ids: [r2.id], target: t.id }); run(G, 200); ok(r2.inside === t.id, '유닛을 고르고 수송선 지정: 걸어가서 탄다');
  const hp2 = r2.hp; RTS.kill(G, t, null); ok(!r2.inside && r2.hp < hp2 && !r2.dead, '수송선이 쓰러지면 피해를 입고 나온다'); }
// 7) 저장 복원·결정성(은신·수송 중)
{ const mk = () => { const G = setup('ironclad', 9), h = hq0(G), k = unit(G, 'i_supduel', h.x + 3, h.y + 8, 0, 1), j = unit(G, 'i_superjug_f', h.x + 5, h.y + 9); j.rank = 2; unit(G, 'i_blade', h.x + 5, h.y + 10); unit(G, 'p_medic', h.x + 8, h.y + 8, 1).rank = 1;
    RTS.command(G, 0, { type: 'ability', ids: [k.id], ability: 'cloak' }); RTS.command(G, 0, { type: 'ability', ids: [j.id], ability: 'loadnear' }); return G; };
  const A = mk(); run(A, 400); let B = mk(); run(B, 150); B = RTS.deserialize(RTS.serialize(B)); run(B, 250); ok(RTS.serialize(A) === RTS.serialize(B), '은신·수송 중 저장·복원 후 상태 동일'); }
console.log(fail ? `실패 ${fail}건` : '슈퍼 합체·특수 기능 검사 통과'); process.exit(fail ? 1 : 0);
