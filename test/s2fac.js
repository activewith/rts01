// 광맥전선2 세 진영 이야기: 1인 철갑회·포자군락 5장, 2인 「원시 지구 연합 전선」 5장 — 생성·진행, 지도자 규칙, 맵 연결성, 추위, 구조·호위·노래, 2인 두 기기, 해금, 결정성. node test/s2fac.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp, run = (G, sec) => { for (let i = 0; i < sec * RTS.HZ && !G.over; i++) RTS.step(G); };
const mk = (id, level = 'normal', mode = {}, seed = 5) => { const G = RTS.createGame(RTS.campGameOpts(id, level, seed, RTS.defaultSettings(), undefined, mode)); G.lines = []; RTS.on(G, 'story', d => G.lines.push(d.who + ': ' + d.text)); return G; };
const mine = (G, t = 0) => G.ents.filter(e => e.team === t && !e.dead && D[e.def].kind === 'unit');
const lead = (G, t = 0) => G.byId[(G.camp.flags.heroes || {})[t]];
const put = (u, x, y) => { u.x = u.px = x; u.y = u.py = y; u.order = null; u.path = null; };
const killAll = (G, ids) => { for (const i of ids || []) { const e = G.byId[i]; if (e && !e.dead) RTS.kill(G, e); } };
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 0. 구성·순서
const S2 = RTS.CAMPAIGN.groups.filter(g => g.s2);
ok(S2.map(g => g.id + g.missions.length).join() === 's2pro1,s2maze5,s2iron5,s2swarm5,s2duo5,s2arc15', '시즌2 구성 ' + S2.map(g => g.id + g.missions.length));
ok(!RTS.campDef('s2_6') && !RTS.campDef('s2_9'), '예전 진영 전투 4장은 2인으로 옮김');
ok(D.i_hero.hero && D.s_hero.hero && Math.abs(D.i_hero.r / D.i_supduel.r - 1.5) < .02 && D.i_hero.glow && D.s_hero.glow, '벨카·세라 지도자 유닛');

// 1. 모든 미션 × 난이도: 만들어지고 20초 진행, 0번 팀 지도자 ★2·특전사 보정·진영에 맞는 유닛
const HD = { pioneers: 'p_hero', ironclad: 'i_hero', swarm: 's_hero' };
for (const id of ['s2iron', 's2swarm', 's2duo']) for (const M of RTS.campGroup(id).missions) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv); run(G, 20); const h = lead(G);
  ok(h && !h.dead && h.rank === 2 && h.buffs.some(b => b.id === 'elite') && h.def === HD[G.teams[0].faction], M.id + ' ' + lv + ' 지도자'); ok(!G.over, M.id + ' ' + lv + ' 20초 진행 ' + (G.camp.result && G.camp.result.why)); }

// 2. 2인: 두 기기(사람 둘) — 진영 조합마다 두 지도자, 적(C)은 남은 진영, 이름
const FS = [['pioneers', 'ironclad'], ['ironclad', 'swarm'], ['swarm', 'pioneers']];
for (const M of RTS.campGroup('s2duo').missions) for (const fa of FS) { const G = mk(M.id, 'normal', { duo: true, factions: fa }); run(G, 15);
  ok(lead(G, 0) && lead(G, 1) && lead(G, 0).def === HD[fa[0]] && lead(G, 1).def === HD[fa[1]], M.id + ' 두 지도자 ' + fa); ok(!G.over, M.id + ' 2인 진행');
  const cf = G.teams[2].faction; ok(!fa.includes(cf) && G.teams[2].name === RTS.S2FAC.CNAME[cf], M.id + ' 적 = ' + G.teams[2].name); }
{ const G = mk('s2d_3', 'normal', { duo: true, factions: ['pioneers', 'swarm'] }); RTS.kill(G, lead(G, 1)); run(G, 1); ok(G.over && !G.camp.result.win && /세라/.test(G.camp.result.why), '동료 지도자가 쓰러져도 실패'); }
{ const G = mk('s2d_2'); ok(!lead(G, 1) && G.teams[1].ai, '1인이면 동료는 AI(지도자 없음)'); }

// 3. 맵 연결성(지상): 중요한 지점끼리 걸어서
const reach = (G, a, b) => { const p = RTS.findPath(G, a[0], a[1], { x: b[0], y: b[1] }), l = p[p.length - 1]; return l && Math.hypot(l[0] - b[0], l[1] - b[1]) < 3; };
const LINKS = { s2i_1: [[10, 70], [52, 40]], s2i_2: [[22, 64], [92, 72], [88, 18], [40, 12], [100, 44]], s2i_3: [[18, 72], [92, 24]], s2i_4: [[20, 32], [30, 56], [96, 76]], s2i_5: [[20, 26], [60, 52], [10, 90]],
  s2s_1: [[12, 76], [50, 46]], s2s_3: [[16, 74], [94, 24]], s2s_4: [[16, 82], [72, 30]], s2s_5: [[16, 74], [102, 24]], s2d_1: [[10, 80], [40, 60], [20, 26], [60, 30]], s2d_2: [[16, 74], [56, 48]], s2d_5: [[18, 56], [44, 24], [82, 54]] };
for (const [id, pts] of Object.entries(LINKS)) for (const sd of [1, 5, 9]) { const G = mk(id, 'normal', {}, sd); for (const u of G.ents) if (D[u.def].kind === 'unit') u.dead = true; for (const e of G.ents) if (e.team !== 0 && D[e.def].kind === 'building') e.dead = true; RTS.census(G);
  for (let i = 1; i < pts.length; i++) ok(reach(G, pts[i - 1], pts[i]), `${id} 시드${sd} ${pts[i - 1]} → ${pts[i]}`); }
// 섬의 잿빛 조각(포자군락 3장·5장)은 걸어서 닿지 않는다(배·하늘로)
for (const id of ['s2s_3', 's2s_5']) { const G = mk(id), F = id === 's2s_3' ? 'shards' : 'coral'; ok(G.camp.flags[F].length === 3, id + ' 조각 3');
  for (const i of G.camp.flags[F]) { const e = G.byId[i], p = RTS.findPath(G, 16, 74, { x: e.x, y: e.y }), l = p[p.length - 1]; ok(!l || Math.hypot(l[0] - e.x, l[1] - e.y) > 3, id + ' 섬 조각은 걸어서 못 감'); } }
// 2인 3장: 남쪽 섬 시작은 걸어서 모래톱에 못 간다
{ const G = mk('s2d_3', 'normal', { duo: true, factions: ['pioneers', 'ironclad'] }); const h1 = C.hq(G, 1); ok(h1 && !reach(G, [h1.x, h1.y + 4], [70, 26]), '남쪽 섬은 배·하늘이 필요'); ok(reach(G, [22, 26], [70, 26]), '북서쪽 섬 → 모래톱 걸어서'); }
// 물이 필요한 곳: 부두·산란못을 지을 물가
{ const G = mk('s2i_4'); const h = C.hq(G, 0); let can = false; for (let y = h.y; y < h.y + 14 && !can; y++) for (let x = h.x - 8; x < h.x + 8 && !can; x++) if (RTS.canPlace(G, 0, 'i_dock', x, y, 0)) can = true; ok(can, '얼음 바다: 기지 앞 부두 자리'); }
{ const G = mk('s2s_1'); C.base(G, 0, 48, 44, 0); let can = false; for (let y = 34; y < 56 && !can; y++) for (let x = 40; x < 66 && !can; x++) if (RTS.canPlace(G, 0, 's_dock', x, y, 0)) can = true; ok(can, '맹그로브: 샘 옆 산란못 자리'); }
{ const G = mk('s2s_2'); const ys = G.camp.flags.young.map(i => G.byId[i]); ok(ys.length === 3 && ys.every(u => [4, 5].includes(RTS.tile(G, u.x | 0, u.y | 0))), '새끼 운반충 셋은 물 위');
  const p = RTS.MV = 1, path0 = RTS.findPath(G, ys[0].x, ys[0].y, { x: 100, y: 12 }); RTS.MV = 0; const l = path0[path0.length - 1]; ok(l && Math.hypot(l[0] - 100, l[1] - 12) < 4, '물길로 깨끗한 만까지 이어짐'); }

// 4. 추위: 열원 밖 기계는 체력이 줄고 30%에서 멈춘다, 열원 안은 회복
{ const G = mk('s2i_1'); const b = mine(G).find(u => u.def === 'i_blade'); put(b, 10, 40); run(G, 3); ok(b.hp < RTS.stat(G, b, 'hp'), '열원 밖에서 체력이 준다'); run(G, 160); ok(Math.abs(b.hp - RTS.stat(G, b, 'hp') * RTS.COLD.floor) < 1, '30%에서 멈춤 ' + Math.round(b.hp));
  put(b, 52, 41); run(G, 10); ok(b.hp > RTS.stat(G, b, 'hp') * .32, '온천에서 회복 ' + Math.round(b.hp)); ok(G.lines.some(l => /식고 있다/.test(l)), '추위 알림'); }
{ const G = mk('s2s_1'); const c = mine(G).find(u => u.def === 's_claw'); put(c, 90, 40); run(G, 20); ok(c.hp === RTS.stat(G, c, 'hp'), '포자군락은 추위 없음'); }

// 5. 진행
// 철갑회 1장: 온천 → 기지 → 조립로·연산핵 → 2분
{ const G = mk('s2i_1'); put(lead(G), 52, 42); run(G, 1); ok(G.camp.stage === 1 && C.hq(G, 0), '온천 → 기지');
  const h = C.hq(G, 0); C.building(G, 0, 'i_forge', h.x + 7, h.y); C.building(G, 0, 'i_core', h.x - 7, h.y); run(G, 1); ok(G.camp.stage === 2, '조립로·연산핵'); }
// 철갑회 2장: 구조 신호 셋 → 둥지
{ const G = mk('s2i_2'); for (const e of G.ents) if (D[e.def].wild) e.dead = true; RTS.census(G); const n0 = mine(G).length; for (const [x, y] of [[92, 72], [40, 12], [88, 18]]) { put(lead(G), x, y); run(G, 1); }
  ok(G.camp.stage === 1 && mine(G).length >= n0 + 8, '동료 구조 ' + (mine(G).length - n0)); killAll(G, G.camp.flags.nest); run(G, 1); ok(G.over && G.camp.result.win, '둥지 → 성공'); }
// 철갑회 4장: 중장봇이 부서지면 실패
{ const G = mk('s2i_4'); RTS.kill(G, G.byId[G.camp.flags.convoy]); run(G, 1); ok(G.over && !G.camp.result.win, '중장봇 부서짐 → 실패'); }
// 철갑회 5장: 버티기 → 첨탑 → 정찰대 출발, 오르도-7이 쓰러지면 실패
{ const G = mk('s2i_5'); run(G, 1); G.camp.t0 -= 151 * RTS.HZ; run(G, 1); ok(G.camp.stage === 1, '버티기 끝'); killAll(G, G.camp.flags.spire); run(G, 1); ok(G.camp.stage === 2 && G.camp.flags.scouts.length === 6, '정찰대 등장');
  const s = G.byId[G.camp.flags.scouts[0]]; ok(s.def === 'i_duelist', '정찰대장 = 쌍날기사'); put(s, 10, 90); run(G, 1); ok(G.over && G.camp.result.win, '정찰대 출발 → 성공'); }
{ const G = mk('s2i_5'); run(G, 1); G.camp.t0 -= 151 * RTS.HZ; run(G, 1); killAll(G, G.camp.flags.spire); run(G, 1); RTS.kill(G, G.byId[G.camp.flags.scouts[0]]); run(G, 1); ok(G.over && /오르도-7/.test(G.camp.result.why), '정찰대장 쓰러짐 → 실패'); }
// 포자군락 2장: 둘 도착 성공 / 둘 잃으면 실패
{ const G = mk('s2s_2'); const ys = G.camp.flags.young.map(i => G.byId[i]); for (const u of ys.slice(0, 2)) put(u, 100, 12); run(G, 1); ok(G.over && G.camp.result.win, '새끼 둘 도착 → 성공'); }
{ const G = mk('s2s_2'); for (const i of G.camp.flags.young.slice(0, 2)) RTS.kill(G, G.byId[i]); run(G, 1); ok(G.over && !G.camp.result.win && /새끼/.test(G.camp.result.why), '새끼 둘 잃음 → 실패'); }
// 포자군락 4장: 조각 → 노래(적이 가까우면 멈춤) → 동굴 지키기
{ const G = mk('s2s_4'); killAll(G, G.camp.flags.shards); run(G, 1); ok(G.camp.stage === 1, '조각 둘'); for (const e of G.ents) if (e.team !== 0 && D[e.def].kind === 'unit') e.dead = true; RTS.census(G);
  put(lead(G), 72, 31); run(G, 6); const s0 = G.camp.flags.song; C.spawnAt(G, C.npc(G), ['s_brute', 's_brute', 's_brute'], 75, 32); run(G, 1.5); ok(G.camp.flags.song - s0 < 1, '적이 있으면 노래 멈춤 ' + (G.camp.flags.song - s0));
  for (const e of G.ents) if (e.team !== 0 && D[e.def].kind === 'unit') RTS.kill(G, e); for (let i = 0; i < 14 && G.camp.stage === 1; i++) run(G, 1); ok(G.camp.stage === 2 && G.lines.some(l => /원시 여왕/.test(l)), '노래 → 원시 여왕이 깨어남'); }
// 2인 1장: 두 지도자가 각자 기지 자리에 → 두 기지
{ const G = mk('s2d_1', 'normal', { duo: true, factions: ['ironclad', 'swarm'] }); put(lead(G, 0), 40, 60); run(G, 1); ok(G.camp.stage === 0, '한 사람만으로는 아직'); put(lead(G, 1), 92, 24); run(G, 1);
  ok(G.camp.stage === 1 && C.hq(G, 0) && C.hq(G, 1), '두 기지 내려옴'); }
// 2인 5장: 조각 둘 → 첨탑 → 성공(1인 AI 동료)
{ const G = mk('s2d_5'); killAll(G, G.camp.flags.outer); run(G, 1); ok(G.camp.stage === 1, '첨탑 드러남'); killAll(G, G.camp.flags.spire); run(G, 1); ok(G.over && G.camp.result.win, '첨탑 → 성공'); }

// 6. 해금
const g = id => RTS.campGroup(id), st = d => RTS.campStatus({ done: d });
let s = st({ h3: {}, sp_brk: {} }); ok(s.open('s2_0') && !s.groupOpen(g('s2iron')) && !s.open('s2i_1') && s.visible(g('s2iron')), '프롤로그 전에는 1인 진영 잠김');
s = st({ h3: {}, s2_0: {} }); ok(s.open('s2_1') && s.open('s2i_1') && s.open('s2s_1') && !s.open('s2i_2') && !s.open('s2d_1'), '프롤로그 → 세 진영 1장');
s = st({ h3: {}, s2_0: {}, s2i_1: {}, s2i_2: {}, s2i_3: {}, s2i_4: {}, s2i_5: {} }); ok(s.open('s2d_1') && !s.open('s2d_2') && !s.open('s2a_1'), '한 진영 5장 → 2인');
s = st({ h3: {}, s2_0: {}, s2_5: {} }); ok(s.open('s2d_1'), '차원 미로 5장으로도 2인');
s = st({ h3: {}, s2_0: {}, s2i_5: { learn: false } }); ok(!s.open('s2d_1'), '학습 관문이 남으면 아직');
s = st({ h3: {}, s2_0: {}, s2_5: {}, s2d_1: {}, s2d_2: {}, s2d_3: {}, s2d_4: {}, s2d_5: {} }); ok(s.open('s2a_1') && !s.open('s2a_2'), '2인 5장 → 1부');
s = st({ h3: {}, s2_0: {}, s2_5: {}, s2_9: {} }); ok(s.open('s2a_1'), '예전 기록(대륙의 끝)도 1부 인정');
s = st({ s2_0: {}, s2i_5: {}, s2d_5: {} }); ok(!s.visible(g('s2iron')) && !s.visible(g('s2duo')) && !s.open('s2d_1'), '1편 최종장 없이는 숨김');
ok(RTS.campAll().filter(M => M.players === 2 && st({ h3: {}, s2_0: {}, s2s_5: {} }).open(M.id)).map(M => M.id).includes('s2d_1'), '둘이 하기 캠페인 목록에 2인 1장');

// 7. 결정성·저장 복원(추위 + 2인)
for (const [id, mode] of [['s2i_2', {}], ['s2d_2', { duo: true, factions: ['swarm', 'ironclad'] }]]) { const a = mk(id, 'normal', mode, 7), b = mk(id, 'normal', mode, 7); run(a, 50); run(b, 50); ok(RTS.stateHash(a) === RTS.stateHash(b), id + ' 같은 시드 같은 결과');
  const c = RTS.deserialize(RTS.serialize(a)); run(a, 30); run(c, 30); ok(RTS.stateHash(a) === RTS.stateHash(c), id + ' 저장 복원 뒤 같은 결과'); }
console.log(`세 진영 이야기 검사 통과 (${n}개)`);
