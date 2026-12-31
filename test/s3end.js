// 시즌 3 셋째 묶음(2인 「지워진 하루」·본편 「빛이 뿌리내린 날」)과 하얀 안개. node test/s3end.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23', 'data/season3', 'data/s3fac', 'data/s3end']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, HZ = RTS.HZ, run = (G, sec) => { for (let i = 0; i < sec * HZ && !G.over; i++) RTS.step(G); };
const mk = (id, level = 'normal', carry, seed = 5, mo) => { const M = RTS.campDef(id), G = RTS.createGame(RTS.campGameOpts(id, level, seed, RTS.defaultSettings(), carry, mo || (M.players === 2 ? { factions: ['pioneers'] } : {}))); G.lines = []; RTS.on(G, 'story', d => G.lines.push(d.who + ': ' + d.text)); run(G, .5); return G; };
const cmd = (G, c, t = 0) => { RTS.command(G, t, c); run(G, .3); }, F = G => G.camp.flags;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const TW = { pioneers: 'p_ltower', ironclad: 'i_ltower', swarm: 's_ltower' }, tower = (G, x, y, t = 0) => { for (const [a, b] of [[4, 2], [-4, 2], [4, -3], [-4, -3], [0, 4], [0, -4]]) { const e = C.building(G, t, TW[G.teams[t].faction], x + a, y + b); if (e) return e; } return null; };
const put = (u, x, y) => { u.x = u.px = x; u.y = u.py = y; u.order = null; u.path = null; }, cad = G => G.ents.find(e => e.team === 0 && !e.dead && D[e.def].cadet), clear = G => { const q = C.npc(G); for (const e of G.ents) if (e.team === q && !(F(G).boss || []).includes(e.id)) e.dead = true; };
const DU = RTS.campGroup('s3duo'), MA = RTS.campGroup('s3main'), all = DU.missions.concat(MA.missions);
ok(DU.missions.length === 5 && MA.missions.length === 5 && DU.kind === 's3duo' && MA.kind === 's3main', '묶음 둘, 다섯 장씩');
ok(DU.missions.every(M => M.players === 2) && MA.missions.every(M => M.players === 1), '2인 · 1인 구분');

// 1. 모든 장·난이도·진영 조합: 만들어지고 60초 동안 저절로 지거나 이기지 않는다. 견습 지휘관·빛 탑이 있다. 2인은 동료 팀이 있다
for (const M of DU.missions) for (const lv of RTS.campLevels(M)) for (const f of ['pioneers', 'ironclad', 'swarm']) { const G = mk(M.id, lv, undefined, 5, { factions: [f] }); run(G, 60); ok(!G.over, M.id + ' ' + lv + ' ' + f + ' 60초 진행'); ok(cad(G), M.id + ' 견습 지휘관'); ok(RTS.techOk(G.teams[0], D[TW[G.teams[0].faction]]), M.id + ' 빛 탑'); ok(G.teams.length === 4 && G.teams[1].faction !== G.teams[0].faction && G.teams[1].ai, M.id + ' AI 동료'); }
for (const M of MA.missions) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv); run(G, 60); ok(!G.over, M.id + ' ' + lv + ' 60초 진행'); ok(cad(G), M.id + ' 견습 지휘관'); }
// 2. 길: 시작 부대에서 모든 표식·웅덩이·동료 본진까지 걸어서 닿는다(시드 여섯)
for (const M of all) for (const seed of [1, 7, 21, 33, 58, 99]) { const G = mk(M.id, 'normal', undefined, seed), u = cad(G), seen = new Uint8Array(G.w * G.h), q = [(u.y | 0) * G.w + (u.x | 0)]; seen[q[0]] = 1;
  while (q.length) { const i = q.pop(), x = i % G.w, y = (i / G.w) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * G.w + X; if (X < 0 || Y < 0 || X >= G.w || Y >= G.h || seen[j] || !RTS.walkable(G, X, Y)) continue; seen[j] = 1; q.push(j); } }
  const pts = (F(G).ash || []).map(a => [a[0], a[1]]); for (const S of M.stages) for (const g of S.goals) { if (g.tablet) pts.push([g.tablet.x, g.tablet.y]); if (g.at) pts.push([g.at[0], g.at[1]]); } for (const e of G.ents) if (!e.dead && D[e.def].kind === 'unit' && e.team !== 1) pts.push([e.x, e.y]); if (M.players === 2) { const h = C.hq(G, 1); pts.push([h.x, h.y]); }
  const near = (x, y) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (seen[((y | 0) + b) * G.w + (x | 0) + a]) return true; return false; }; for (const [x, y] of pts) assert.ok(near(x, y), `${M.id} 시드 ${seed} (${x},${y}) 닿음`); n++; }

// 3. 끝까지 깰 수 있다: 목표를 하나씩 채우는 풀이(웅덩이마다 빛 탑, 기록판 읽기, 결정, 보스 쓰러뜨리기, 버티기)로 모든 장을 이긴다
const solve = (M, lv, fac) => { const G = mk(M.id, lv, undefined, 9, M.players === 2 ? { factions: [fac || 'pioneers'] } : {}); let guard = 0, last = -2, since = 0;
  while (!G.over && guard++ < 900) { const S = M.stages[G.camp.stage]; if (G.camp.stage !== last) { last = G.camp.stage; since = 0; } since++; for (const e of G.ents) if (e.team === 0 && !e.dead) e.hp = Math.max(e.hp, RTS.stat(G, e, 'hp')); for (const e of G.ents) if (e.team === 1 && !e.dead) e.hp = Math.max(e.hp, RTS.stat(G, e, 'hp'));
    if (!S) { run(G, 1); continue; } const c = cad(G); if (F(G).ask) cmd(G, { type: 's3act', kind: 'choice', ask: F(G).ask.id, v: 0 });
    for (const a of F(G).ash || []) if (!a[2] && G.camp.stage >= 0) { tower(G, a[0], a[1]); }
    for (const g of S.goals) { if (g.tablet && !F(G)[g.key] && c) { put(c, g.tablet.x, g.tablet.y + 1); run(G, 1); cmd(G, { type: 's3act', kind: 'tab', id: g.tablet.id }); } else if (g.at && g.test && c && !g.test(G)) { put(c, g.at[0], g.at[1]); run(G, 1); } }
    if (S.goals.some(g => g.prog && /멈추기/.test(typeof g.text === 'function' ? g.text(G) : g.text))) { for (const id of F(G).boss || []) { const b = G.byId[id]; if (b && !b.dead) RTS.damage(G, b, 1e9); } } if (G.camp.stage >= 0 && C.hq(G, 0)) { const h = C.hq(G, 0); if (!C.count(G, 0, C.rid(G.teams[0].faction, 'barracks')) && !F(G).ash) C.building(G, 0, C.rid(G.teams[0].faction, 'barracks'), h.x + 7, h.y - 1); }
    if (S.goals.some(g => g.prog && /병영/.test(typeof g.text === 'function' ? g.text(G) : g.text)) && h0(G)) { const h = h0(G); C.building(G, 0, 'p_barracks', h.x + 7, h.y - 1); }
    run(G, 2); } return G; };
const h0 = G => C.hq(G, 0);
for (const M of all) { const G = solve(M, 'easy'); ok(G.over && G.camp.result.win, M.id + ' 쉬움 풀이로 이긴다 (stage ' + G.camp.stage + ')'); }
{ const G = solve(RTS.campDef('s3d_2'), 'hard', 'swarm'); ok(G.over && G.camp.result.win, '2장 어려움 · 포자군락으로도 이긴다'); }
{ const G = solve(RTS.campDef('s3d_5'), 'normal', 'ironclad'); ok(G.over && G.camp.result.win, '2인 5장 철갑회로 이긴다'); }

// 4. 하얀 안개: 어두운 웅덩이 둘레로 퍼지고(5→9칸), 밝히면 줄어들며, 안의 우리 유닛은 느려진다
{ const G = mk('s3m_1'); const f = F(G); ok(f.fogOn && f.fog.length === 3 && f.fog.every(q => q.r >= 5), '안개 시작 반지름'); run(G, 40); ok(f.fog.every(q => q.r === RTS.S3.fog.max), '어두운 곳은 9칸까지 퍼진다');
  const a = f.ash[0], q0 = f.fog[0]; const u = G.ents.find(e => e.team === 0 && !e.dead && D[e.def].kind === 'unit' && !D[e.def].cadet); put(u, a[0] + 2, a[1]); run(G, 1); ok(u.buffs.some(b => b.id === 's3fog'), '안개 안에서는 느려진다'); const sp = RTS.stat(G, u, 'speed'), base = D[u.def].speed; ok(sp < base * .7, '속도 감소 ' + sp + '/' + base);
  put(u, a[0] + 20, a[1] + 20); run(G, 2); ok(!u.buffs.some(b => b.id === 's3fog' && b.until > G.tick), '안개 밖에서는 풀린다'); tower(G, a[0], a[1]); run(G, 12); ok(q0.r < .6, '밝히면 안개가 걷힌다'); }
// 5. 둘이 하기: 사람 동료의 빛 탑도 우리 빛. 기록판은 가까이 가면 저절로, 결정은 20초 뒤 첫째 보기로
{ const G = mk('s3d_1', 'normal', undefined, 5, { duo: true, factions: ['ironclad', 'swarm'] }); ok(G.camp.duo && G.camp.ps.length === 2 && !G.teams[1].ai, '둘이 하기 팀'); ok(G.ents.some(e => e.team === 1 && D[e.def].cadet), '동료도 견습 지휘관'); const a = F(G).ash[1]; ok(!RTS.S3K.litAt(G, a[0], a[1]), '처음엔 어둡다'); tower(G, a[0], a[1], 1); run(G, 1.5); ok(RTS.S3K.litAt(G, a[0], a[1]), '동료의 빛 탑이 밝힌다');
  for (const x of F(G).ash) tower(G, x[0], x[1], 1); const c = cad(G); put(c, 56, 44); run(G, 3); put(c, 56, 44); run(G, 4); ok(F(G).tab_match, '둘이 하기에서는 기록판이 저절로 해독된다 ' + G.camp.stage); }
{ const G = mk('s3m_3', 'normal', undefined, 5); ok(F(G).ask && F(G).ask.id === 'dream', '결정을 묻는다'); const g2 = mk('s3m_3'); cmd(g2, { type: 's3act', kind: 'choice', ask: 'dream', v: 1 }); run(g2, 2); ok(g2.camp.stage === 1 && F(g2).far === 0, '남쪽을 막기로 하면 둘째 단계'); }
// 6. 한별의 꿈: 한별이 쓰러지면 실패, 자기 자리를 떠나지 않는다
{ const G = mk('s3m_3'); cmd(G, { type: 's3act', kind: 'choice', ask: 'dream', v: 0 }); run(G, 2); const u = G.byId[F(G).hero]; ok(u && !u.dead && F(G).ward.length > 3, '한별과 동료 부대'); RTS.issue(G, u, { type: 'move', x: 20, y: 20 }); run(G, 3); ok(Math.hypot(u.x - 56, u.y - 56) < 3, '한별은 제자리'); RTS.damage(G, u, 1e9); run(G, 2); ok(G.over && !G.camp.result.win, '한별이 쓰러지면 실패'); }
// 7. 모두에게 맡기기: 가지 않은 곳은 80초 뒤 동료가 빛 탑을 세운다. 직접 간 곳은 건드리지 않는다
{ const G = mk('s3m_2'); ok(F(G).squad.length === 3 && F(G).squad.every(s => s.length >= 4), '동료 부대 셋'); clear(G); const c = cad(G); put(c, 22, 34); tower(G, F(G).ash[0][0], F(G).ash[0][1]); run(G, 90); ok(F(G).dele[0] === 0 && F(G).dele[1] && F(G).dele[2], '직접 간 곳 빼고 맡긴 곳은 동료가 세운다'); ok(F(G).ash.every(a => a[2]), '세 곳 모두 밝다'); }
// 8. 보스: 웅덩이를 밝히기 전에는 다시 맞춰지고, 밝히면 멈출 수 있다
for (const [id, def, pools] of [['s3d_5', 'g_keeper', 3], ['s3m_5', 'g_blank', 4]]) { const G = mk(id); clear(G); const b = G.byId[F(G).boss[0]]; ok(b.def === def, id + ' 보스'); b.hp = 10; run(G, 2); ok(b.hp > 10, id + ' 웅덩이가 어두우면 다시 맞춰진다'); for (const a of F(G).ash) tower(G, a[0], a[1]); run(G, 3); ok(G.camp.stage === 1, id + ' 모두 밝히면 둘째 단계'); b.hp = 10; run(G, 2); ok(b.hp < 200, id + ' 더는 안 맞춰진다 (' + b.hp + ')'); }
// 9. 해금: 철갑회·포자군락 중 하나를 깨면 2인, 2인을 깨면 본편
{ const p = { done: {} }; for (const M of RTS.campAll()) if (!/^s3(d|m)_/.test(M.id)) p.done[M.id] = { best: 1 }; const keep = { i: p.done.s3i_5, s: p.done.s3s_5 }; delete p.done.s3i_5; delete p.done.s3s_5; p.done[RTS.S3.replay.id] = { best: 0, sp: 1 }; let s = RTS.campStatus(p); ok(s.visible(DU) && !s.groupOpen(DU) && !s.open('s3d_1'), '철갑회·포자군락 5장 전에는 2인이 잠김');
  p.done.s3s_5 = keep.s; s = RTS.campStatus(p); ok(s.groupOpen(DU) && s.open('s3d_1') && !s.open('s3d_2') && !s.groupOpen(MA), '한 진영만 깨도 2인 1장이 열린다'); p.done.s3d_1 = { best: 1 }; ok(RTS.campStatus(p).open('s3d_2'), '앞 장을 깨면 다음 장');
  for (const id of ['s3d_2', 's3d_3', 's3d_4', 's3d_5']) p.done[id] = { best: 1 }; s = RTS.campStatus(p); ok(s.groupOpen(MA) && s.open('s3m_1') && !s.open('s3m_2') && s.s3.duoDone, '2인 5장을 깨면 본편'); }
// 10. 결정성·저장 가능
for (const id of ['s3d_4', 's3m_2', 's3m_5']) { const go = () => { const G = mk(id, 'normal', undefined, 12); run(G, 45); JSON.parse(JSON.stringify(F(G))); return G.ents.map(e => [e.id, e.def, e.x.toFixed(4), e.y.toFixed(4), e.hp].join()).join('|') + JSON.stringify(F(G)); }; ok(go() === go(), id + ' 같은 시드 = 같은 결과'); }
// 11. 습격 상한: 오래 두어도 파수꾼이 끝없이 늘지 않는다
for (const id of ['s3d_3', 's3m_1', 's3d_4']) { const G = mk(id, 'hard'); if (F(G).ask) cmd(G, { type: 's3act', kind: 'choice', ask: F(G).ask.id, v: 0 }); let mx = 0; const h = C.hq(G, 0); for (let i = 0; i < 500 * HZ && !G.over; i++) { if (i % HZ === 0) { if (h) h.hp = 1400; for (const e of G.ents) if (e.team === 0 || e.team === 1) e.hp = Math.max(e.hp, RTS.stat(G, e, 'hp')); mx = Math.max(mx, G.ents.filter(e => e.team === C.npc(G) && !e.dead).length); } RTS.step(G); } ok(mx <= 24, id + ' 파수꾼 최대 ' + mx); }
console.log('시즌 3 셋째 묶음 검사 통과', n);
