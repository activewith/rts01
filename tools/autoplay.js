// 자동 플레이(균형 확인용, 검사 아님): 사람 자리를 AI(보통)가 운영하고, 표식이 있으면 병력을 표식으로 보낸다.
// node tools/autoplay.js s2b_1,s2b_2 [normal|easy|hard] [시드] [최대 분]
// 본진 없는 장: 모든 유닛이 가장 가까운 표식으로 공격 이동. 기지전: 병력이 22기 모이면 표식으로. 지도자 목표(노래·맹세·기둥·그림자 대장)는 장마다 힌트.
const fs = require('fs'), path = require('path');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const D = RTS.defs.entities, C = RTS.camp;
const ids = (process.argv[2] || 's2b_1').split(','), level = process.argv[3] || 'normal', seed = +(process.argv[4] || 3), maxMin = +(process.argv[5] || 30);
const L = (G, k) => { const u = G.byId[G.camp.flags[k]]; return u && !u.dead ? u : null; };
const go = (G, u, x, y, attack) => RTS.issue(G, u, attack ? { type: 'amove', x, y } : { type: 'move', x, y });
const leaders = G => ['hero', 'belka', 'sera'].map(k => L(G, k)).filter(Boolean);
// 장·단계별 지도자 힌트: [[깃발, x, y]] — 표식에 지도자가 서 있어야 하는 목표
const HINT = {
  s2b_2: { 1: [['hero', 64, 40]] }, s2b_5: { 2: [['sera', 60, 52], ['hero', 59, 54], ['belka', 61, 54]] },
  s2c_1: { 0: [['hero', 56, 48], ['belka', 57, 48], ['sera', 55, 49]] },
  s2c_5: { 0: [['hero', 64, 44], ['belka', 47, 76], ['sera', 81, 76]] },
};
function think(G, M) { const st = Math.max(0, G.camp.stage), base = !!C.hq(G, 0), marks = RTS.campMarks(G), h = HINT[M.id] && HINT[M.id][st];
  const mine = G.ents.filter(e => e.team === 0 && !e.dead && D[e.def].kind === 'unit' && !e.inside && !e.cloneOf);
  const busy = new Set();
  if (h) for (const [k, x, y] of h) { const u = L(G, k); if (u) { busy.add(u.id); if (Math.hypot(u.x - x, u.y - y) > 2) go(G, u, x, y, false); else if (u.order) { u.order = null; u.path = null; } } }
  if (M.id === 's2c_4' && st === 1) { const s = L(G, 'shadow'), u = L(G, 'hero'); if (s && u) { busy.add(u.id); if (Math.hypot(u.x - s.x, u.y - s.y) > 1.6) go(G, u, s.x + 1, s.y, false); } }
  let tgt = null; if (marks.length && mine.length) { const ref = L(G, 'hero') || mine[0]; tgt = marks.slice().sort((a, b) => Math.hypot(a.x - ref.x, a.y - ref.y) - Math.hypot(b.x - ref.x, b.y - ref.y))[0]; }
  if (h && tgt == null) tgt = { x: h[0][1], y: h[0][2] };
  if (!tgt) return;
  const army = mine.filter(u => !busy.has(u.id) && !(D[u.def].gather && base) && (!D[u.def].naval || G.water));
  if (base && army.length < 22 && !h) { for (const u of leaders(G)) if (!busy.has(u.id)) { const hq = C.hq(G, 0); if (hq && Math.hypot(u.x - hq.x, u.y - hq.y) > 14) go(G, u, hq.x + 2, hq.y - 6, false); } return; }
  for (const u of army) if (!u.order || u.order.type !== 'amove' || Math.hypot(u.order.x - tgt.x, u.order.y - tgt.y) > 3) {
    if (D[u.def].naval) { go(G, u, tgt.x, tgt.y, true); continue; }
    go(G, u, tgt.x + ((u.id % 5) - 2) * .5, tgt.y + ((u.id % 3) - 1) * .5, true); }
}
for (const id of ids) { const M = RTS.campDef(id), t0 = Date.now();
  const G = RTS.createGame(RTS.campGameOpts(id, level, seed, RTS.defaultSettings(), {}, {})); const lead = () => { if (!G.teams[0].ai && C.hq(G, 0)) { G.teams[0].ai = 'normal'; G.teams[0].aiState = G.teams[0].aiState || {}; } }; lead(); // 본진이 도중에 생기는 장도 있다
  let last = -1, log = [];
  for (let i = 0; i < maxMin * 60 * RTS.HZ && !G.over; i++) { RTS.step(G); if (i % (RTS.HZ * 2) === 0) { lead(); think(G, M); }
    if (G.camp.stage !== last) { last = G.camp.stage; log.push(`${Math.round(i / RTS.HZ)}s→${last}`); }
    if (process.env.TRACE && i % (RTS.HZ * 120) === 0) console.log(Math.round(i / RTS.HZ / 60) + '분', [0, 1, 2, 3, 4].map(t => G.ents.filter(e => e.team === t && !e.dead && D[e.def].kind === 'unit').length).join('/'), 'hq', [0, 1, 2].map(t => !!C.hq(G, t)).join(','), 'res', Math.round(G.teams[0].res.ore)); }
  const r = G.camp.result || {}, mine = G.ents.filter(e => e.team === 0 && !e.dead && D[e.def].kind === 'unit').length;
  console.log(`${id} ${level} 시드${seed}: ${G.over ? (r.win ? '성공' : '실패 · ' + r.why) : '시간 초과(단계 ' + G.camp.stage + ')'} ${Math.round(G.tick / RTS.HZ / 6) / 10}분 · 내 유닛 ${mine} · ${log.join(' ')} · ${Math.round((Date.now() - t0) / 1000)}초`); }
