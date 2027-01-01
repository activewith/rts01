// ─────────────────────────────────────────────────────────────
// core.js — 네임스페이스, 데이터 레지스트리, 모드 API, 난수, 게임 생성
// 규칙: engine/ 폴더는 DOM을 쓰지 않는다. Node에서도 그대로 돌아간다.
// 좌표 단위는 타일(float). 시뮬레이션은 20틱/초 고정이며 결정적이다.
// ─────────────────────────────────────────────────────────────
const RTS = (globalThis.RTS = globalThis.RTS || {});
RTS.version = '0.1.0';
RTS.LANG = RTS.LANG || 'ko'; // 화면 언어: build.js가 묶음 맨 앞에 넣는다('ko' = index.html, 'en' = en.html). 계산에는 쓰지 않는다
RTS.LOCALE = RTS.LANG === 'en' ? 'en-US' : 'ko-KR'; RTS.VOICE_LANG = RTS.LANG === 'en' ? /^en/i : /^ko/i;
RTS.HZ = 20;
RTS.defs = { terrain: {}, entities: {}, upgrades: {}, abilities: {}, factions: {}, maps: {}, mapgens: {}, difficulties: {}, companies: {}, marketEvents: {}, branches: {}, tribeMissions: {}, merges: {} };
RTS.TRIBE = -2;       // 잿빛 부족(AI 중립 세력)의 팀 번호. -1은 자원·거점 같은 비활성 중립
RTS.orders = {};      // 유닛 명령 핸들러: RTS.orders.move = (G,u,o)=>...
RTS.systems = [];     // 틱 파이프라인: [{id, run(G)}]
// 팀마다 아직 안 열린 것(t.camp.no: 캠페인 단계 해금, story/flow/kits.js)과 산 특전(t.perk: 상점, engine/shop.js)
RTS.locked = (t, k) => !!(t && t.camp && t.camp.no && t.camp.no[k]);
RTS.hasPerk = (t, k) => !!(t && t.perk && t.perk[k]);
RTS.commands = {};    // 플레이어 입력 처리기: RTS.commands.train = (G,team,cmd)=>...

// 콘텐츠 추가는 전부 이 함수 하나로 한다. 같은 id는 덮어쓴다.
RTS.mod = function (pack) {
  for (const k of Object.keys(pack)) {
    if (!RTS.defs[k]) throw new Error('알 수 없는 콘텐츠 종류: ' + k);
    for (const id of Object.keys(pack[k])) RTS.defs[k][id] = Object.assign({ id }, pack[k][id]);
  }
  RTS._prod = null; // 유닛→생산 건물 캐시(upgrade.js)
};
// 기존 정의 일부만 수정: RTS.patch('entities','p_rifle',{hp:60})
RTS.patch = (kind, id, change) => Object.assign(RTS.defs[kind][id], change);
// 시스템 삽입: RTS.addSystem({id:'weather',run}, {before:'movement'})
RTS.addSystem = function (sys, pos = {}) {
  const ref = pos.before || pos.after;
  const i = ref ? RTS.systems.findIndex(s => s.id === ref) : -1;
  if (i < 0) RTS.systems.push(sys); else RTS.systems.splice(pos.before ? i : i + 1, 0, sys);
};

RTS.rand = G => { // mulberry32. 상태가 G.rng에 있어 저장/리플레이가 재현된다.
  G.rng = (G.rng + 0x6D2B79F5) | 0;
  let t = G.rng; t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

RTS.on = (G, type, fn) => { (G._ls[type] = G._ls[type] || []).push(fn); };
RTS.emit = (G, type, data) => { (G._ls[type] || []).forEach(f => f(data, G)); };

// 설정값. 옛 저장 파일에 없는 항목은 기본값으로 채운다.
RTS.cfg = G => G.cfg || (G.cfg = RTS.defaultSettings());
RTS.createGame = function (opts) {
  // opts: {map, seed, players:[{faction, ai:null|'easy'|'normal'|'hard', name}]}
  const G = { tick: 0, rng: (opts.seed || 1) | 0, nextId: 1, ents: [], byId: {}, teams: [], cmds: [], projectiles: [],
    over: null, mapId: opts.map, seed: opts.seed || 1, cfg: Object.assign(RTS.defaultSettings(), opts.settings), _ls: {} };
  const easy = opts.camp ? null : opts.players.map(p => p.ai && RTS.defs.difficulties[p.ai]).find(d => d && d.reveal); // 캠페인은 왕초보의 맵 공개·방어탑을 쓰지 않는다
  G.coop = !!opts.coop; // 둘이 협동: 사람 둘(편 0)이 동맹해 중립세력 AI(편 1)와 싸운다
  G.nofog = !!opts.nofog || !G.cfg.fog || !!easy;
  const spec = RTS.defs.maps[opts.map];
  const m = RTS.defs.mapgens[spec.gen](spec, G);
  G.w = m.w; G.h = m.h; G.tiles = m.tiles; G.bases = m.bases; G.siteSpots = m.sites || []; G.postSpots = m.posts || []; G.tribeSpot = m.tribe || null; G.tribeFixed = !!m.tribeFixed; if (m.elev) G.elev = m.elev; G.water = m.tiles.some(v => v === 4 || v === 5); // 물이 있는 맵(water.js)
  RTS.initRuntime(G);
  opts.players.forEach((p, i) => {
    const size = G.w * G.h;
    const t = { id: i, faction: p.faction, ai: p.ai || null, name: p.name || RTS.defs.factions[p.faction].name,
      res: { ore: G.cfg.startOre, gas: G.cfg.startGas }, sup: 0, cap: 0, have: {}, upgrades: {}, research: {}, inc: 1, mods: {}, aiState: {},
      stats: { kills: 0, lost: 0, ore: 0, gas: 0, made: 0 }, vis: new Array(size).fill(0), seen: new Array(size).fill(0) };
    if (p.side !== undefined) t.side = p.side; // 같은 편끼리는 동맹(RTS.ally)
    if (p.npc) t.npc = true; // 캠페인 수비대: AI 없이 제자리를 지키는 팀(시야 계산·조작 없음)
    if (p.perk) t.perk = Object.assign({}, p.perk); // 상점 특전(engine/shop.js)
    if (p.noBase) t.noBase = true; // 캠페인: 본진 없이 부대만으로 시작
    if (p.ai) { t.boost = p.boost || 1; t.inc = RTS.defs.difficulties[p.ai].income * t.boost; } // boost: 중립세력 AI 성능 배율
    const hc = p.hc && RTS.HANDICAPS && RTS.HANDICAPS[p.hc]; // 2인 대전 팀별 핸디캡
    if (hc && hc.id !== 'none') { t.hc = hc.id; t.res.ore += hc.ore || 0; t.res.gas += hc.gas || 0; t.inc *= hc.income || 1; if (hc.reveal) t.reveal = true; }
    G.teams.push(t);
  });
  // 자원이 절벽·암벽에 걸친 자리면(고지대 가장자리는 시드마다 흔들린다) 4칸 안의 가장 가까운 빈 땅으로 옮긴다
  const nodeFree = (n, x, y) => { const s = RTS.defs.entities[n.def].size; for (let b = y; b < y + s[1]; b++) for (let a = x; a < x + s[0]; a++) if (a < 0 || b < 0 || a >= G.w || b >= G.h || !RTS.terrainPass[G.tiles[b * G.w + a]]) return false;
    return m.nodes.every(o => { const q = RTS.defs.entities[o.def].size; return o === n || x >= o.tx + q[0] || o.tx >= x + s[0] || y >= o.ty + q[1] || o.ty >= y + s[1]; }); };
  for (const n of m.nodes) { if (nodeFree(n, n.tx, n.ty)) continue; let best = null, bd = 99; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.hypot(dx, dy); if (d < bd && nodeFree(n, n.tx + dx, n.ty + dy)) { bd = d; best = [n.tx + dx, n.ty + dy]; } } if (best) [n.tx, n.ty] = best; }
  m.nodes.forEach(n => {
    const e = RTS.spawn(G, n.def, -1, n.tx + RTS.defs.entities[n.def].size[0] / 2, n.ty + RTS.defs.entities[n.def].size[1] / 2);
    e.amount = RTS.defs.entities[n.def].amount;
  });
  if (opts.camp) { if (opts.starts) { for (const b of G.bases) delete b.start; opts.starts.forEach((k, i) => { if (k !== null && k !== undefined && G.bases[k]) G.bases[k].start = i; }); } } // 캠페인: 미션이 팀마다 기지를 정한다
  else RTS.pickStarts(G, spec, G.coop ? 2 : G.teams.length);
  const starts = G.bases.filter(b => b.start !== undefined), spots = opts.camp ? null : G.coop ? RTS.coopBases(G) : G.teams.length > 2 ? RTS.ffaBases(G) : null;
  G.teams.forEach((t, i) => {
    const b = spots ? spots[i] : starts.find(s => s.start === i), f = RTS.defs.factions[t.faction];
    if (!b || t.npc || t.noBase) return;
    b.owner = i;
    const hs = RTS.defs.entities[f.hq].size, hq = RTS.spawn(G, f.hq, i, Math.round(b.x - hs[0] / 2) + hs[0] / 2, Math.round(b.y - hs[1] / 2) + hs[1] / 2); hq.built = hq.buildT; hq.hp = RTS.stat(G, hq, 'hp');
    const ore = RTS.nearestNode(G, b.x, b.y, 'ore', 30);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const w = RTS.spawn(G, f.worker, i, b.x + Math.cos(a) * 3, b.y + Math.sin(a) * 3);
      RTS.issue(G, w, { type: 'gather', node: ore.id });
    }
  });
  if (easy && easy.towers) G.teams.forEach(t => { if (!t.ai) RTS.giveTowers(G, t, easy.towers); });
  G.teams.forEach(t => { const hc = t.hc && RTS.HANDICAPS[t.hc]; if (hc && hc.towers) RTS.giveTowers(G, t, hc.towers); });
  const campM = opts.camp && RTS.campDef && RTS.campDef(opts.camp.id);
  RTS.initMarket(G); RTS.initDip(G); if (RTS.initTribe && !(campM && campM.tribe === false)) RTS.initTribe(G); RTS.initWar(G); RTS.census(G);
  if (campM) RTS.initCampaign(G, opts.camp);
  RTS.census(G); RTS.updateFog(G, true);
  return G;
};

// 시작 위치 고르기: 후보(spawn) 중에서 n곳을 무작위로 고른다. 고른 곳끼리는 spawnGap(기본: 맵 긴 변 × 0.38) 이상 떨어져야 한다.
// 고른 기지에 start 0,1,(2)를 붙이고 나머지 후보는 확장 기지가 된다. 셋이 싸울 때 세 곳을 못 고르면 두 곳만 고르고 셋째는 ffaBases가 정한다.
// 설정 randomStart를 끄거나 후보가 모자라면 맵 기본 자리(start 0과 맞은편)를 쓴다.
RTS.pickStarts = function (G, spec, n) {
  const sp = G.bases.filter(b => b.spawn), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), gap = spec.spawnGap || Math.max(G.w, G.h) * .38;
  if (!RTS.cfg(G).randomStart || sp.length < 3) return;
  const sets = [], k = Math.min(n, 3);
  const walk = (from, cur) => { if (cur.length === k) { sets.push(cur.slice()); return; } for (let i = from; i < sp.length; i++) if (cur.every(c => d(c, sp[i]) >= gap)) { cur.push(sp[i]); walk(i + 1, cur); cur.pop(); } };
  walk(0, []); if (!sets.length && k === 3) { sets.length = 0; const k2 = 2; const w2 = (from, cur) => { if (cur.length === k2) { sets.push(cur.slice()); return; } for (let i = from; i < sp.length; i++) if (cur.every(c => d(c, sp[i]) >= gap)) { cur.push(sp[i]); w2(i + 1, cur); cur.pop(); } }; w2(0, []); }
  if (!sets.length) return;
  let pick = sets[Math.floor(RTS.rand(G) * sets.length)];
  if (G.coop) { const s0 = sp[Math.floor(RTS.rand(G) * sp.length)]; pick = [s0, sp.filter(b => b !== s0).sort((a, b) => d(b, s0) - d(a, s0))[0]]; } // 협동: 중립세력은 가장 먼 후보
  if (!G.coop) for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(RTS.rand(G) * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; } // 누가 어느 자리인지도 무작위
  for (const b of G.bases) delete b.start; pick.forEach((b, i) => { b.start = i; });
};
// 협동 시작 위치: 0번 사람 = 시작 기지 0, 중립세력(2번) = 맞은편 시작 기지 1,
// 1번 사람 = 시작 기지 0에서 가장 가까운 확장 기지(광맥 있는 곳). 두 사람이 같은 쪽에서 함께 막는다.
RTS.coopBases = function (G) {
  const s0 = G.bases.find(b => b.start === 0), s1 = G.bases.find(b => b.start === 1);
  const rest = G.bases.filter(b => b.start === undefined && RTS.nearestNode(G, b.x, b.y, 'ore', 12));
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mine = rest.filter(b => d(b, s0) < d(b, s1) * .8); // 중립세력보다 내 쪽에 가까운 기지만
  (mine.length ? mine : rest).sort((a, b) => d(a, s0) - d(b, s0));
  return [s0, (mine.length ? mine : rest)[0], s1];
};
// 셋이 서로 싸울 때: 0·1번은 시작 기지, 2번(중립세력)은 두 시작 기지와의 거리 차이가 가장 작은 확장 기지.
// 대칭 맵에서는 같은 점수의 기지가 짝으로 나오므로 그중 무작위로 고른다(평균적으로 공평).
RTS.ffaBases = function (G) {
  const s0 = G.bases.find(b => b.start === 0), s1 = G.bases.find(b => b.start === 1), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rest = G.bases.filter(b => b.start === undefined && RTS.nearestNode(G, b.x, b.y, 'ore', 12)).map(b => ({ b, k: Math.round(Math.abs(d(b, s0) - d(b, s1))) }));
  const s2 = G.bases.find(b => b.start === 2); if (s2) return [s0, s1, s2]; // pickStarts가 세 자리를 고른 경우
  const best = Math.min(...rest.map(r => r.k)), pick = rest.filter(r => r.k === best);
  return [s0, s1, pick[Math.floor(RTS.rand(G) * pick.length)].b];
};
// 같은 편이면 동맹. 편(side)이 없는 일반 게임에서는 자기 팀만 해당한다.
RTS.ally = (G, a, b) => { if (a === b) return true; if (a < 0 || b < 0) return false; const x = G.teams[a], y = G.teams[b]; return !!(x && y && x.side !== undefined && x.side === y.side); };
RTS.allyTeams = (G, a) => G.teams.filter(t => t.id !== a && RTS.ally(G, a, t.id));

// 왕초보: 본진 둘레에 완공된 방어탑을 [최소,최대] 사이 무작위 개수만큼 세운다.
// 적이 올 방향(맵 중앙 쪽)부터 채우고, 광맥·분출구 근처와 사령부→광맥 일꾼 동선은 비워 둔다.
RTS.giveTowers = function (G, t, range) {
  const f = RTS.defs.factions[t.faction], id = f.defense; if (!id) return 0;
  const d = RTS.defs.entities[id], hq = G.ents.find(e => e.team === t.id && e.def === f.hq); if (!hq) return 0;
  const want = range[0] + Math.floor(RTS.rand(G) * (range[1] - range[0] + 1));
  const ore = RTS.nearestNode(G, hq.x, hq.y, 'ore', 30), base = Math.atan2(G.h / 2 - hq.y, G.w / 2 - hq.x) + (RTS.rand(G) - .5) * .8; // 맵 중앙(적 방향)부터 채운다
  const segD = (px, py) => { if (!ore) return 99; const ax = ore.x - hq.x, ay = ore.y - hq.y, L = ax * ax + ay * ay || 1, k = Math.max(0, Math.min(1, ((px - hq.x) * ax + (py - hq.y) * ay) / L)); return Math.hypot(px - hq.x - ax * k, py - hq.y - ay * k); };
  let n = 0;
  for (let r = 5; r <= 16 && n < want; r += 1) for (let k = 0; k < 32 && n < want; k++) {
    const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI * 2 / 32, cx = hq.x + Math.cos(a) * r, cy = hq.y + Math.sin(a) * r;
    const tx = Math.round(cx - d.size[0] / 2), ty = Math.round(cy - d.size[1] / 2), mx = tx + d.size[0] / 2, my = ty + d.size[1] / 2;
    if (!RTS.canPlace(G, t.id, id, tx, ty, 1)) continue;
    if (RTS.nearestNode(G, mx, my, 'ore', 4) || RTS.nearestNode(G, mx, my, 'gas', 4) || segD(mx, my) < 3) continue;
    if (G.ents.some(e => e.def === id && e.team === t.id && Math.hypot(e.x - mx, e.y - my) < 3.5)) continue;
    const e = RTS.spawn(G, id, t.id, mx, my); e.built = e.buildT; e.hp = RTS.stat(G, e, 'hp'); n++;
  }
  return n;
};

RTS.initRuntime = function (G) {
  G._occ = new Int32Array(G.w * G.h);
  G._cols = Math.ceil(G.w / 4); G._rows = Math.ceil(G.h / 4);
  G._grid = Array.from({ length: G._cols * G._rows }, () => []);
  G._pathQ = 0;
};

RTS.step = function (G) {
  if (G.over) return;
  G.tick++;
  RTS.rebuildGrid(G); // 공간 해시는 저장되지 않으므로 틱 시작마다 상태에서 다시 만든다(저장 복원 직후에도 같은 결과)
  for (const s of RTS.systems) s.run(G);
};

// 저장은 '_' 로 시작하지 않는 모든 필드를 JSON으로 직렬화한다.
RTS.serialize = G => JSON.stringify(G, (k, v) => (k[0] === '_' ? undefined : v));
RTS.deserialize = function (json) {
  const G = JSON.parse(json); G._ls = {}; if (G.camp && RTS.campDef) RTS.campDef(G.camp.id); // 오늘의 작전 미로 맵은 미션을 만들 때 생긴다
  G.cfg = Object.assign(RTS.defaultSettings(), G.cfg); RTS.initRuntime(G);
  G.byId = {}; for (const e of G.ents) { G.byId[e.id] = e; const d = RTS.defs.entities[e.def]; if (d.size) RTS.occupy(G, e, e.id); }
  return G;
};
