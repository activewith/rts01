// water.js — 물 지형(2026-12, 광맥전선2 「원시 지구」). DOM 없음, 시드 난수만 쓴다(두 기기 동일).
// 타일 4 = 깊은 물(배만 다닌다), 5 = 얕은 물(지상 유닛은 느리게 걷고 배도 다닌다, 건물은 못 짓는다). 맵 데이터는 water·rivers·shallow·fords·grid(map.js).
// 배(def.naval): RTS.MV = 1인 동안 물만 통행(map.js). 길 찾기·위치 고치기·생산 자리가 모두 이 판정을 따른다.
// 잠수(def.dive): 늘 숨어 있다(은신과 같은 규칙, RTS.seen). 쏘고 나면 surface초 동안 드러난다. 탐지 = ★1 치료 유닛 또는 음파 탐지(def.sonar) 유닛.
// 조선소(def.coast): 바닥판 둘레 coastR칸 안에 깊은 물이 coastN칸 이상 있어야 짓는다. 배는 그 둘레 물에서 나온다.
RTS.WATER = { wade: .6, coastR: 3, coastN: 6, surface: 2.5 };
// 얕은 물 속도 배율: 공중·배·물에 강한 유닛(def.amphib, 포자군락 생체는 진영 규칙 swim)은 그대로
RTS.wadeMul = function (G, u) { const d = RTS.defOf(u); if (d.air || d.naval || d.amphib) return 1; if (RTS.tile(G, u.x | 0, u.y | 0) !== 5) return 1;
  const f = u.team >= 0 && G.teams[u.team] && RTS.defs.factions[G.teams[u.team].faction], bio = (d.tags || []).includes('bio');
  return f && bio ? (f.swim ? 1 : f.wade || RTS.WATER.wade) : RTS.WATER.wade; }; // 진영 규칙: swim(생체가 물에서 느려지지 않음), wade(생체의 얕은 물 속도 배율)
RTS.coastOk = function (G, tx, ty, w, h) { const R = RTS.WATER.coastR; let n = 0;
  for (let y = ty - R; y < ty + h + R; y++) for (let x = tx - R; x < tx + w + R; x++) if (RTS.tile(G, x, y) === 4 && ++n >= RTS.WATER.coastN) return true;
  return false; };
// 조선소 둘레에서 가장 가까운 물 칸(배가 나올 자리). RTS.MV = 1에서 부른다
RTS.waterSpot = function (G, b) { const r = RTS.rectOf(b), cx = b.x, cy = b.y; let best = null, bd = 1e9;
  for (let y = Math.floor(r.y0) - 4; y <= r.y0 + r.h + 4; y++) for (let x = Math.floor(r.x0) - 4; x <= r.x0 + r.w + 4; x++) { if (!RTS.walkable(G, x, y)) continue;
    const q = (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2; if (q < bd) { bd = q; best = { x: x + .5, y: y + .5 }; } }
  return best || RTS.nearestFree(G, cx, cy, 10); };
// 잠수 유닛은 늘 숨는다(쏜 직후만 드러남). 음파 탐지 유닛도 탐지 유닛이다
(function () {
  const st0 = RTS.stealthed; RTS.stealthed = (G, t) => st0(G, t) || (!!RTS.defOf(t).dive && !t.inside && G.tick - (t.firedAt === undefined ? -1e9 : t.firedAt) > RTS.WATER.surface * RTS.HZ);
  const det0 = RTS.detector; RTS.detector = (G, e) => det0(G, e) || (!!RTS.defOf(e).sonar && !e.inside);
})();

// ── AI: 물이 있는 맵이면 본진 근처 물가에 조선소를 하나 짓는다. 배 생산은 진영 ai.army 가중치(조선소가 있을 때만 고를 수 있다)로 기존 생산 흐름을 탄다 ──
RTS.NAVAL = { pioneers: 'p_dock', ironclad: 'i_dock', swarm: 's_dock' };
RTS.NAVAL_AI = { after: 240, near: 34, water: 30, save: 60 }; // 몇 초 뒤부터, 본진에서 몇 칸 안, 그 안에 깊은 물이 몇 칸 이상이면, 값을 모으는 최대 초
(function () {
  const think0 = RTS.aiThink;
  RTS.aiThink = function (G, t) { think0(G, t); if (!G.water || !t.ai || (G.tick + t.id * 3) % RTS.aiDiff(t).interval) return; RTS.aiNaval(G, t); };
})();
RTS.aiNaval = function (G, t) { const dock = RTS.NAVAL[t.faction], D = RTS.defs.entities, A = RTS.NAVAL_AI, S = t.aiState; S.navalNeed = null; if (!dock || !D[dock] || S.hold) return;
  if (G.tick < A.after * RTS.HZ || !RTS.techOk(t, D[dock])) return;
  if (G.ents.some(e => e.team === t.id && !e.dead && e.def === dock)) return;
  const home = G.byId[S.home]; if (!home || home.dead) return;
  if (S.dockNo && G.tick < S.dockNo) return; // 자리가 없었으면 한동안 다시 찾지 않는다
  if (!RTS.canPay(t, D[dock].cost)) { if (!S.navalSince) S.navalSince = G.tick; if (G.tick - S.navalSince < A.save * RTS.HZ) S.navalNeed = D[dock].cost; else if (G.tick - S.navalSince > A.save * 3 * RTS.HZ) S.navalSince = 0; return; } // 병력 생산·투자를 아껴 값을 모은다(ai.js keep)
  S.navalSince = 0;
  let water = 0; for (let y = (home.y | 0) - A.near; y <= home.y + A.near; y += 2) for (let x = (home.x | 0) - A.near; x <= home.x + A.near; x += 2) if (RTS.tile(G, x, y) === 4) water++;
  if (water * 4 < A.water) { S.dockNo = G.tick + 120 * RTS.HZ; return; }
  const d = D[dock]; let spot = null;
  for (let r = 4; r <= A.near && !spot; r++) for (let k = 0; k < 16 && !spot; k++) { const a = k / 16 * Math.PI * 2, x = Math.round(home.x + Math.cos(a) * r - d.size[0] / 2), y = Math.round(home.y + Math.sin(a) * r - d.size[1] / 2);
    if (RTS.canPlace(G, t.id, dock, x, y, 0)) spot = { x, y }; }
  if (!spot) { S.dockNo = G.tick + 120 * RTS.HZ; return; }
  const w = G.ents.filter(e => e.team === t.id && !e.dead && D[e.def].gather && !(e.order && e.order.type === 'build')).sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y) || a.id - b.id)[0];
  if (w) RTS.command(G, t.id, { type: 'place', ids: [w.id], def: dock, tx: spot.x, ty: spot.y }); };
