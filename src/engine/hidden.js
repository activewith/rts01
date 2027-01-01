// hidden.js — 숨은 상점과 1회용 특수 아이템(2027-01-01). DOM 없음, 시드 난수만 쓴다(두 기기 동일). 맵 데이터에 secret이 있는 자유 대전 맵에서만 움직인다.
//   secret: { at: [[x, y]…](후보, 반쪽만), items: [아이템 id…], who, hint, found } → 판마다 후보 하나와 그 맞은편에 한 곳씩 숨는다(양쪽이 공평하게).
//   찾기: 지상 유닛을 look칸 안에 세워 두고 lookSec초 살핀다. near칸 안에 가면 소리(hint)와 방향이 again초마다 들리고 작은 지도에 물음표가 생긴다. 비행 유닛으로는 찾지 못한다.
//   사기: 내 유닛이 buy칸 안에 있을 때. 아이템마다 한 판에 한 번. 쓰기: 내 유닛·건물 reach칸 안, 놓는 것(near hq)은 사령부 hq칸 밖.
//   상태 G.hid = { shops: [{ x, y, found: [팀], look: [초], heard: [팀] }], bag: [팀별 { id: 1 가짐 | 2 씀 }], zones: [{ k, team, x, y, r, until, left, seen }] }
RTS.HID = { look: 4.2, lookSec: 3, near: 13, again: 14, buy: 6, reach: 11, hq: 9, guard: 3 };
// 아이템: kind 'zone'(자리 효과) | 'unit'(부르기). place면 걸을 수 있는 땅에만, 사령부 가까이에는 못 놓는다
RTS.HID_ITEMS = {
  pit:    { name: '모래 구덩이', icon: '🕳️', cost: { ore: 150, gas: 50 }, kind: 'zone', zone: 'pit', r: 2.2, sec: 180, left: 6, place: 1, desc: '밟은 적이 12초 동안 빠져 허우적댄다. 적 6기까지, 3분' },
  worm:   { name: '모래벌레 알', icon: '🪱', cost: { ore: 250, gas: 125 }, kind: 'unit', unit: 'd_worm', n: 1, sec: 120, place: 1, desc: '땅속에 숨은 모래벌레를 묻어 둔다. 가까이 온 적을 솟아올라 문다. 2분' },
  storm:  { name: '모래폭풍 병', icon: '🌪️', cost: { ore: 200, gas: 100 }, kind: 'zone', zone: 'storm', r: 6, sec: 20, desc: '폭풍 속의 적은 느려지고 사거리가 반 아래로 준다. 20초' },
  mirage: { name: '신기루 거울', icon: '🪞', cost: { ore: 150, gas: 0 }, kind: 'unit', unit: 'mirage', n: 6, sec: 45, place: 1, desc: '가짜 병사 6기를 불러 적을 속인다. 공격은 거의 안 된다. 45초' },
  bog:    { name: '늪 구덩이', icon: '🕳️', cost: { ore: 150, gas: 50 }, kind: 'zone', zone: 'pit', r: 2.2, sec: 180, left: 6, place: 1, desc: '밟은 적이 12초 동안 늪에 빠진다. 적 6기까지, 3분' },
  egg:    { name: '괴수 알', icon: '🥚', cost: { ore: 350, gas: 150 }, kind: 'unit', unit: 'w_rex', n: 1, sec: 90, place: 1, desc: '거대 괴수가 깨어나 90초 동안 내 명령을 따른다' },
  gas:    { name: '독안개 주머니', icon: '☠️', cost: { ore: 200, gas: 100 }, kind: 'zone', zone: 'gas', r: 4.5, sec: 15, desc: '안개 속의 적 유닛이 1초마다 체력 6을 잃는다. 15초' },
  vine:   { name: '덩굴 씨앗', icon: '🌿', cost: { ore: 150, gas: 75 }, kind: 'zone', zone: 'vine', r: 4, sec: 8, desc: '덩굴이 자라 적을 8초 동안 묶는다. 묶인 적도 쏠 수는 있다' } };
RTS.HID_PIT = { sec: 12, free: 8, slow: .02, pull: .2, hp: .03, floor: .25 };
RTS.HID_MIRAGE = { pioneers: 'm_rifle', ironclad: 'm_blade', swarm: 'm_claw' };
(function () {
  const tell = (G, team, text, kind) => RTS.emit(G, 'notice', { team, text, kind }), near2 = (a, x, y, r) => (a.x - x) ** 2 + (a.y - y) ** 2 <= r * r;
  const ground = d => d.kind === 'unit' && !d.air && !d.naval && !d.hover;
  RTS.hidSpec = G => (!G.camp && RTS.defs.maps[G.mapId] && RTS.defs.maps[G.mapId].secret) || null;
  function init(G, S) { const free = S.at.filter(([x, y]) => !G.ents.some(e => !e.dead && RTS.defOf(e).size && (near2(e, x + .5, y + .5, 4) || near2(e, G.w - x - .5, G.h - y - .5, 4)))), L = free.length ? free : S.at, p = L[Math.floor(RTS.rand(G) * L.length)], f = () => G.teams.map(() => false), mk = (x, y) => ({ x, y, found: f(), heard: f(), look: G.teams.map(() => 0) });
    G.hid = { shops: [mk(p[0] + .5, p[1] + .5), mk(G.w - p[0] - .5, G.h - p[1] - .5)], bag: G.teams.map(() => ({})), zones: [] };
    for (const t of G.teams) if (!t.ai) tell(G, t.id, S.rumor, 'market'); }
  // 숨은 상점 바로 위에는 짓지 못한다(짓다가 까닭을 알게 되는 것도 단서)
  RTS.hidUnder = (G, tx, ty, w, h) => !!(G.hid && G.hid.shops.some(s => s.x > tx - RTS.HID.guard && s.x < tx + w + RTS.HID.guard && s.y > ty - RTS.HID.guard && s.y < ty + h + RTS.HID.guard));
  RTS.hidBlock = function (G, team, i, id) { const H = G.hid, S = RTS.hidSpec(G), I = RTS.HID_ITEMS[id], s = H && H.shops[i], t = G.teams[team]; if (!s || !I || !t || !S.items.includes(id)) return '살 수 없습니다'; if (!s.found[team]) return '아직 찾지 못한 상점입니다';
    if (H.bag[team][id]) return H.bag[team][id] === 1 ? '이미 가지고 있습니다' : '한 판에 한 번만 살 수 있습니다';
    if (!G.ents.some(e => e.team === team && !e.dead && !e.inside && RTS.defOf(e).kind === 'unit' && near2(e, s.x, s.y, RTS.HID.buy))) return '유닛을 상점 곁으로 보내세요';
    if (t.res.ore < I.cost.ore) return '광석이 부족합니다'; if (t.res.gas < I.cost.gas) return '에테르가 부족합니다'; return ''; };
  RTS.commands.hidBuy = function (G, team, c) { const why = RTS.hidBlock(G, team, c.shop, c.item); if (why) { tell(G, team, why, 'warn'); return; } const I = RTS.HID_ITEMS[c.item], t = G.teams[team];
    t.res.ore -= I.cost.ore; t.res.gas -= I.cost.gas; G.hid.bag[team][c.item] = 1; tell(G, team, `${I.name}: 얻었습니다. 아이템 단추를 누르고 쓸 곳을 고르세요`, 'ok'); };
  RTS.hidUseBlock = function (G, team, id, x, y) { const I = RTS.HID_ITEMS[id], H = G.hid; if (!I || !H || !H.bag[team] || H.bag[team][id] !== 1) return '가지고 있지 않습니다'; if (!(x > 0 && y > 0 && x < G.w && y < G.h)) return '그곳에는 쓸 수 없습니다';
    if (!G.ents.some(e => e.team === team && !e.dead && !e.inside && near2(e, x, y, RTS.HID.reach))) return '너무 멉니다. 내 유닛이나 건물 가까이에 쓰세요';
    if (I.place) { if (!RTS.walkable(G, Math.floor(x), Math.floor(y))) return '그곳에는 놓을 수 없습니다'; if (G.ents.some(e => !e.dead && e.team >= 0 && e.team !== team && RTS.defOf(e).dropoff && near2(e, x, y, RTS.HID.hq))) return '상대 사령부 바로 곁에는 놓을 수 없습니다'; }
    return ''; };
  RTS.commands.hidUse = function (G, team, c) { const why = RTS.hidUseBlock(G, team, c.item, c.x, c.y); if (why) { tell(G, team, why, 'warn'); return; } const I = RTS.HID_ITEMS[c.item], end = G.tick + I.sec * RTS.HZ; G.hid.bag[team][c.item] = 2;
    if (I.kind === 'zone') G.hid.zones.push({ k: I.zone, skin: c.item, team, x: c.x, y: c.y, r: I.r, at: G.tick, until: end, left: I.left || 0, seen: I.zone === 'pit' ? 0 : 1 });
    else { const def = I.unit === 'mirage' ? RTS.HID_MIRAGE[G.teams[team].faction] : I.unit; for (let k = 0; k < I.n; k++) { const a = k * 2.4, d = I.n > 1 ? .9 : 0, p = RTS.openSpot(G, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d) || { x: c.x, y: c.y }, u = RTS.spawn(G, def, team, p.x, p.y); u.goneAt = end; } }
    RTS.emit(G, 'hidUse', { team, item: c.item, x: c.x, y: c.y }); tell(G, team, `${I.name} 사용!`, 'ok'); };
  const buff = (G, u, id, mods) => { u.buffs = (u.buffs || []).filter(b => b.id !== id); u.buffs.push({ id, until: G.tick + Math.round(.6 * RTS.HZ), mods }); };
  function zones(G) { const P = RTS.HID_PIT, H = G.hid; for (const z of H.zones) for (const u of G.ents.slice()) { const d = RTS.defOf(u); if (u.dead || u.inside || d.kind !== 'unit' || !RTS.foe(G, z.team, u.team) || !near2(u, z.x, z.y, z.r + (z.k === 'pit' && u.pitAt ? 1 : 0))) continue;
      if (z.k === 'storm') buff(G, u, 'hstorm', { speed: .6, range: .45 });
      else if (z.k === 'gas') RTS.damage(G, u, 3 + RTS.stat(G, u, 'armor'), { team: z.team });
      else if (z.k === 'vine') { if (!d.air) { buff(G, u, 'hvine', { speed: .02 }); u.stuck = u.stuckN = 0; } } // 묶인 동안 '길이 막혔다'고 여겨 명령을 버리지 않게
      else if (z.k === 'pit') { if (!ground(d) || u.leaping || (u.pitFree || 0) > G.tick) continue;
        if (!u.pitAt) { if (z.left <= 0) continue; z.left--; z.seen = 1; u.pitAt = G.tick; if (u.team >= 0) tell(G, u.team, `${d.name}: 구덩이에 빠졌습니다!`, 'warn'); }
        buff(G, u, 'hpit', { speed: P.slow }); u.stuck = u.stuckN = 0; { const q = Math.hypot(u.x - z.x, u.y - z.y); if (q > .8) { const nx = u.x - (u.x - z.x) / q * P.pull, ny = u.y - (u.y - z.y) / q * P.pull; if (RTS.walkable(G, nx | 0, ny | 0)) { u.x = nx; u.y = ny; } } } /* 가운데로 끌려가 시간이 다 될 때까지 못 나온다 */ const mx = RTS.stat(G, u, 'hp'); if (u.hp > mx * P.floor) u.hp = Math.max(mx * P.floor, u.hp - mx * P.hp * .5);
        if (G.tick - u.pitAt >= P.sec * RTS.HZ) { u.pitAt = 0; u.pitFree = G.tick + P.free * RTS.HZ; u.buffs = u.buffs.filter(b => b.id !== 'hpit'); } } }
    for (const u of G.ents) if (u.pitAt && !H.zones.some(z => z.k === 'pit' && near2(u, z.x, z.y, z.r + 1))) u.pitAt = 0;
    H.zones = H.zones.filter(z => z.until > G.tick && !(z.k === 'pit' && z.left <= 0 && !G.ents.some(u => !u.dead && u.pitAt && near2(u, z.x, z.y, z.r + 1)))); }
  const DIRS = ['서쪽', '북서쪽', '북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽'];
  function search(G, S) { const K = RTS.HID; for (const s of G.hid.shops) for (const t of G.teams) { if (t.ai || s.found[t.id]) continue; let see = false, by = null, bd = 1e9;
      RTS.query(G, s.x, s.y, K.near, u => { const d = RTS.defOf(u); if (u.team !== t.id || u.dead || !ground(d)) return; const q = (u.x - s.x) ** 2 + (u.y - s.y) ** 2; if (q <= K.near * K.near && (q < bd || (q === bd && u.id < by.id))) { bd = q; by = u; } if (!u.path && !u.needPath && near2(u, s.x, s.y, K.look)) see = true; });
      s.again = s.again || G.teams.map(() => 0); if (by && !see && G.tick >= s.again[t.id]) { if (!s.heard[t.id]) tell(G, t.id, S.hint, 'market'); s.heard[t.id] = true; s.again[t.id] = G.tick + K.again * RTS.HZ; tell(G, t.id, `소리는 ${DIRS[Math.round(Math.atan2(s.y - by.y, s.x - by.x) / (Math.PI / 4)) + 4]}에서 난다. 작은 지도의 물음표 둘레를 살펴보자`, 'market'); }
      if (see && !s.look[t.id]) tell(G, t.id, '무언가 있다… 가만히 살펴보는 중', ''); s.look[t.id] = see ? s.look[t.id] + .5 : 0; if (s.look[t.id] < K.lookSec) continue;
      for (const o of G.teams) if (RTS.ally(G, t.id, o.id)) { s.found[o.id] = true; tell(G, o.id, S.foundText, 'ok'); } RTS.emit(G, 'hidFound', { team: t.id, x: s.x, y: s.y }); } }
  RTS.addSystem({ id: 'hidden', run(G) { const S = RTS.hidSpec(G); if (!S) return; if (!G.hid) init(G, S); if (G.tick % (RTS.HZ / 2)) return; search(G, S); zones(G); for (const e of G.ents) if (!e.dead && e.goneAt && G.tick >= e.goneAt) { RTS.emit(G, 'hidGone', { e }); RTS.kill(G, e, null, true); } } }, { before: 'cleanup' });
})();
