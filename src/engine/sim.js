// sim.js — 엔티티, 스탯, 명령, 이동, 전투, 생산, 승패. 규칙 대부분은 여기 있다.
const D = () => RTS.defs.entities;
const defOf = e => RTS.defs.entities[e.def];
RTS.defOf = defOf;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

RTS.spawn = function (G, defId, team, x, y) {
  const d = D()[defId];
  const e = { id: G.nextId++, def: defId, team, x, y, px: x, py: y, hp: d.hp || 1, facing: 1.57, cd: 0, order: null, queue: [], buffs: [], cds: {} };
  if (d.kind === 'building') { e.buildT = Math.round((d.time || 10) * RTS.HZ); e.built = 0; e.prod = []; e.rally = null; e.hp = Math.max(1, d.hp * .1); }
  if (d.kind === 'unit') { e.cargo = 0; e.cargoType = null; e.path = null; e.pathI = 0; e.dest = null; e.destEnt = 0; e.needPath = false; e.stuck = 0; e.stuckN = 0; }
  G.ents.push(e); G.byId[e.id] = e;
  if (d.size) { RTS.occupy(G, e, e.id); // 새 건물이 지형과 함께 둘러싼 곳에 유닛이 갇히지 않게 밖으로 내보낸다
    const r = RTS.rectOf(e); for (const u of G.ents) if (u !== e && !u.dead && D()[u.def].kind === 'unit' && u.x > r.x0 - 3 && u.x < r.x0 + r.w + 3 && u.y > r.y0 - 3 && u.y < r.y0 + r.h + 3) RTS.unpocket(G, u); }
  if (d.kind === 'unit' && team >= 0) e.hp = RTS.stat(G, e, 'hp');
  return e;
};
RTS.complete = e => defOf(e).kind !== 'building' || e.built >= e.buildT;

// ── 스탯: 정의값 + 업그레이드(team.mods 캐시) + 버프 ──────────
function modded(G, teamId, d, name, base) {
  const t = G.teams[teamId]; if (!t) return base;
  const key = d.id + ':' + name;
  let m = t.mods[key];
  if (!m) { m = { add: 0, mul: 1 };
    for (const uid of Object.keys(t.upgrades)) for (const fx of RTS.defs.upgrades[uid].effects || []) {
      if (fx.stat !== name || !(fx.tag === '*' || fx.id === d.id || (d.tags || []).includes(fx.tag))) continue;
      m.add += fx.add || 0; m.mul *= fx.mul || 1;
    }
    t.mods[key] = m; }
  return (base + m.add) * m.mul;
}
RTS.stat = function (G, e, name) {
  const d = defOf(e); let v = modded(G, e.team, d, name, d[name] || 0);
  if (e.lv) { if (name === 'hp') v *= 1 + RTS.LEVEL.hp * e.lv; else if (name === 'armor') v += RTS.LEVEL.armor * e.lv; } // 건물 강화(upgrade.js)
  if (e.rank && name === 'hp') v *= 1 + RTS.RANK.hp * e.rank; // 유닛 강화 ★
  for (const b of e.buffs || []) if (b.mods && b.mods[name]) v *= b.mods[name];
  return v;
};
RTS.weapon = e => { const d = defOf(e); return (e.sieged && d.siegeWeapon) || d.weapon || null; };
RTS.wStat = function (G, e, w, name) {
  let v = modded(G, e.team, defOf(e), name, w[name] || 0);
  if (e.lv) { if (name === 'damage') v *= 1 + RTS.LEVEL.dmg * e.lv; else if (name === 'range') v += RTS.LEVEL.range * e.lv; }
  if (e.rank && name === 'damage') v *= 1 + RTS.RANK.dmg * e.rank;
  for (const b of e.buffs || []) if (b.mods && b.mods[name]) v *= b.mods[name];
  return v;
};
RTS.edgeDist = function (a, b) { // a 중심에서 b 가장자리까지
  const da = defOf(a), db = defOf(b), ra = da.r || 0;
  if (db.size) { const r = RTS.rectOf(b), cx = Math.max(r.x0, Math.min(a.x, r.x0 + r.w)), cy = Math.max(r.y0, Math.min(a.y, r.y0 + r.h)); return Math.max(0, Math.hypot(a.x - cx, a.y - cy) - ra); }
  return Math.max(0, dist(a, b) - ra - (db.r || 0));
};
// 적대 판정. 같은 팀과 -1(자원·거점)은 적이 아니다. 잿빛 부족(RTS.TRIBE)은 플레이어마다 관계가 다르다(tribe.js)
RTS.foe = (G, a, b) => { if (a === b || a === -1 || b === -1) return false; if (G.coop && RTS.ally(G, a, b)) return false; if (a === RTS.TRIBE || b === RTS.TRIBE) return !!(G.tribe && RTS.tribeFoe && RTS.tribeFoe(G, a === RTS.TRIBE ? b : a)); return true; };
RTS.canHit = (w, t) => { const air = !!defOf(t).air || !!(t.leaping && t.leaping.fly); /* 짧은 비행 중이면 공중 유닛처럼 대공 무기에만 맞는다 */ return air ? w.air !== false : w.ground !== false; };
// 숨은 유닛(은신·잠복, super.js): 그 팀의 탐지 유닛(★1 이상 치료 유닛) 범위 안이거나 같은 편일 때만 보이고 겨눌 수 있다. t.det = 이번 틱에 탐지한 팀 목록
RTS.stealthed = (G, t) => !!(t.burrowed || (t.cloakUntil || 0) > G.tick);
RTS.seen = (G, team, t) => !RTS.stealthed(G, t) || team === t.team || (RTS.ally && RTS.ally(G, team, t.team)) || !!(t.det && t.det.includes(team));

// ── 명령 ───────────────────────────────────────────────────
RTS.issue = function (G, u, order, queue) {
  if (queue && (u.order || u.queue.length)) { u.queue.push(order); return; }
  releaseNode(G, u); u.queue.length = 0; u.order = order; u.stuckN = 0;
  if (!order) stopMove(u);
};
function nextOrder(G, u) { releaseNode(G, u); u.order = u.queue.shift() || null; if (!u.order) stopMove(u); }
function stopMove(u) { u.path = null; u.dest = null; u.destEnt = 0; u.needPath = false; }
RTS.stopMove = stopMove;
function moveTo(G, u, x, y) {
  // 막힌 칸을 누르면 pathFor가 u.dest를 옆 빈칸으로 바꾼다. 처음 부탁받은 자리(u.ask)와도 견주지 않으면 틱마다 길을 다시 찾는다(2027-01, A7 Lite 1초 멈춤의 원인)
  if (u.dest && !u.destEnt && (Math.abs(u.dest.x - x) + Math.abs(u.dest.y - y) < .2 || (u.ask && Math.abs(u.ask[0] - x) + Math.abs(u.ask[1] - y) < .2))) return;
  u.ask = [x, y]; u.dest = { x, y }; u.destEnt = 0; u.needPath = true;
}
function moveToEnt(G, u, t) {
  const fixed = !!defOf(t).size;
  if (u.destEnt === t.id && (u.path || u.needPath) && (fixed || G.tick - (u.pathT || 0) < 14)) return;
  if (u.destEnt === t.id && G.tick - (u.pathT || 0) < 10) return;
  u.dest = { x: t.x, y: t.y }; u.destEnt = t.id; u.needPath = true;
}
RTS.goTo = moveToEnt;
RTS.moveToPt = (G, u, x, y) => moveTo(G, u, x, y);
RTS.engage = (G, u, t, chase) => engage(G, u, t, chase);
// 호위: 대상(내 유닛·동료·부족 수송차)을 따라다니며, 대상 7칸 안의 적이나 나를 노리는 적을 공격한다. 대상이 사라지면 끝
RTS.ESCORT = { guard: 7, leash: 10, near: 2.2 };
RTS.orders.escort = function (G, u, o) { const t = G.byId[o.target], E = RTS.ESCORT;
  if (!t || t.dead || t === u || !(t.team === u.team || RTS.ally(G, u.team, t.team))) { nextOrder(G, u); return; }
  const w = RTS.weapon(u), dt = Math.hypot(u.x - t.x, u.y - t.y);
  if (w && dt < E.leash) { let best = null, bd = 1e9;
    if ((G.tick + u.id) % 4 === 0 || !u.tgt) { RTS.query(G, t.x, t.y, E.guard, f => { if (f.dead || !RTS.foe(G, u.team, f.team) || f.downUntil > G.tick || !RTS.canHit(w, f) || !RTS.seen(G, u.team, f)) return; const d = Math.hypot(f.x - t.x, f.y - t.y); if (d < E.guard && d < bd) { bd = d; best = f; } });
      if (!best) best = RTS.scan(G, u, w, RTS.wStat(G, u, w, 'range')); u.tgt = best ? best.id : 0; }
    else { const c = G.byId[u.tgt]; if (c && !c.dead && Math.hypot(c.x - t.x, c.y - t.y) < E.guard + 2) best = c; }
    if (best && engage(G, u, best, true)) return; }
  const a = (u.id * 2.39996) % (Math.PI * 2), gx = t.x + Math.cos(a) * E.near, gy = t.y + Math.sin(a) * E.near;
  if (Math.hypot(u.x - gx, u.y - gy) > 1.1) { if (!u.dest || u.destEnt || Math.hypot(u.dest.x - gx, u.dest.y - gy) > 1.5 && (G.tick + u.id) % 8 === 0 || !u.path && !u.needPath) moveTo(G, u, gx, gy); }
  else stopMove(u); };
const arrived = u => !u.path && !u.needPath;
function releaseNode(G, u) { if (u.claim) { const n = G.byId[u.claim]; if (n && n.busy === u.id) n.busy = 0; u.claim = 0; } }

RTS.command = (G, team, cmd) => G.cmds.push(Object.assign({ team }, cmd));
const mine = (G, team, ids) => ids.map(i => G.byId[i]).filter(e => e && !e.dead && e.team === team);
function say(G, team, text, kind) { RTS.emit(G, 'notice', { team, text, kind }); }
const canPay = (t, c = {}) => Object.keys(c).every(k => (t.res[k] || 0) >= c[k]);
const pay = (t, c = {}, s = 1) => { for (const k of Object.keys(c)) t.res[k] = (t.res[k] || 0) - c[k] * s; };
RTS.canPay = canPay; RTS.pay = pay; RTS.say = say;
RTS.techOk = (t, d) => !RTS.locked(t, d.id) && (d.requires || []).every(r => t.have[r] > 0 || t.upgrades[r]) && (!d.campOnly || !!(t.camp && t.camp[d.campOnly])); // campOnly: 캠페인이 팀에 켠 것만(시즌 3 빛 탑 = t.camp.s3light)
function lack(G, team, t, c = {}) { for (const k of Object.keys(c)) if ((t.res[k] || 0) < c[k]) { say(G, team, k === 'ore' ? '광석이 부족합니다' : '에테르가 부족합니다', 'warn'); return true; } return false; }
RTS.lack = lack;

// 자리를 지키는 유닛: 포격 모드, 고정 포대로 변신한 유닛. 어떤 명령으로도 움직이지 않는다(moveUnits에서도 막는다)
const fixed = u => !!(u.sieged || defOf(u).immobile);
RTS.commands.order = function (G, team, c) {
  if (c.order && c.order.type === 'escort' && mine(G, team, c.ids).some(fixed)) say(G, team, '자리를 지키는 포격 모드 유닛은 호위할 수 없습니다. 포격 모드를 먼저 푸세요', 'warn');
  for (const u of mine(G, team, c.ids)) {
    if (defOf(u).kind !== 'unit' || defOf(u).uncontrollable) continue;
    if (!c.order) { RTS.issue(G, u, null); continue; }
    if (fixed(u) && ['move', 'patrol', 'amove', 'escort', 'board'].includes(c.order.type)) continue;
    if (u.morphing) continue;
    const pos = c.spread && c.spread[u.id];
    const o = Object.assign({}, c.order, pos ? { x: pos.x, y: pos.y } : null);
    if (o.type === 'patrol') { o.ax = u.x; o.ay = u.y; }
    RTS.issue(G, u, o, c.queue);
  }
};
RTS.commands.train = function (G, team, c) {
  const t = G.teams[team], b = G.byId[c.building], d = D()[c.unit];
  if (!b || b.dead || b.team !== team || !RTS.complete(b) || b.prod.length >= 5 || !RTS.techOk(t, d)) return;
  if (d.heal && RTS.healerCount(G, team) + (d.count || 1) > RTS.healerCap(G, team)) { say(G, team, `치료 유닛은 최대 ${RTS.healerCap(G, team)}기까지입니다`, 'warn'); return; }
  if (b.demoPaid) { say(G, team, '철거 중인 건물입니다', 'warn'); return; }
  if (lack(G, team, t, d.cost)) return;
  pay(t, d.cost); b.prod.push({ kind: 'unit', id: c.unit, t: 0, total: Math.round(d.time * RTS.HZ), started: false });
};
RTS.commands.research = function (G, team, c) {
  const t = G.teams[team], b = G.byId[c.building], u = RTS.defs.upgrades[c.upgrade];
  if (!b || b.dead || b.team !== team || !RTS.complete(b) || t.upgrades[u.id] || t.research[u.id] || !RTS.techOk(t, u)) return;
  if (lack(G, team, t, u.cost)) return;
  pay(t, u.cost); t.research[u.id] = 1; b.prod.push({ kind: 'upgrade', id: u.id, t: 0, total: Math.round(u.time * RTS.HZ), started: true });
};
RTS.commands.cancel = function (G, team, c) {
  const t = G.teams[team], b = G.byId[c.building]; if (!b || b.team !== team) return;
  if (!RTS.complete(b)) { pay(t, defOf(b).cost, -.75); const w = b.morphFrom; RTS.kill(G, b, null, true);
    if (w && D()[w.def]) { // 포자군락: 변태 중 취소하면 들어간 일꾼이 그 자리로 돌아온다(체력 비율·★·처치 수 유지)
      const p = RTS.nearestFree(G, b.x, b.y), u = RTS.spawn(G, w.def, team, p.x, p.y); u.rank = w.rank; if (w.kills) u.kills = w.kills; u.hp = Math.max(1, RTS.stat(G, u, 'hp') * w.hp);
      if (RTS.unpocket) RTS.unpocket(G, u); const n = RTS.nearestNode(G, u.x, u.y, 'ore', 16); if (n) RTS.issue(G, u, { type: 'gather', node: n.id }); RTS.emit(G, 'unmorph', { e: u, x: b.x, y: b.y }); }
    return; }
  const p = b.prod.pop(); if (!p) return;
  pay(t, p.kind === 'unit' ? D()[p.id].cost : p.kind === 'level' ? RTS.levelCost(D()[p.id], p.lv) : RTS.defs.upgrades[p.id].cost, -1);
  if (p.kind === 'upgrade') delete t.research[p.id];
};
RTS.commands.rally = function (G, team, c) { for (const b of mine(G, team, c.ids)) b.rally = { x: c.x, y: c.y, ent: c.ent || 0 }; };
RTS.commands.ability = function (G, team, c) {
  const ab = RTS.defs.abilities[c.ability];
  for (const u of mine(G, team, c.ids)) {
    if (!(defOf(u).abilities || []).includes(ab.id) || !RTS.abilityReady(G, u, ab)) continue;
    if (ab.target === 'point') { RTS.issue(G, u, { type: 'cast', ability: ab.id, x: c.x, y: c.y }); if (c.one) break; }
    else RTS.useAbility(G, u, ab, c);
  }
};
RTS.abilityReady = (G, u, ab) => (u.cds[ab.id] || 0) <= G.tick && (!ab.requires || G.teams[u.team].upgrades[ab.requires]) && !(ab.need && ab.need(G, u));
RTS.useAbility = function (G, u, ab, c) { if (ab.use(G, u, c) !== false && ab.cooldown) u.cds[ab.id] = G.tick + Math.round(ab.cooldown * RTS.HZ); RTS.emit(G, 'ability', { e: u, ab }); };
RTS.addBuff = function (G, u, id, sec, mods) { u.buffs = u.buffs.filter(b => b.id !== id); u.buffs.push({ id, until: G.tick + Math.round(sec * RTS.HZ), mods }); };

RTS.canPlace = function (G, team, defId, tx, ty, margin = 0) {
  const d = D()[defId], [w, h] = d.size;
  if (d.placeOn) { const v = G.ents.find(e => e.def === d.placeOn && !e.dead && Math.round(e.x - 1) === tx && Math.round(e.y - 1) === ty); return v && !v.ext ? v : null; }
  for (let y = -margin; y < h + margin; y++) for (let x = -margin; x < w + margin; x++) if (!RTS.walkable(G, tx + x, ty + y) || (G.water && RTS.tile(G, tx + x, ty + y) === 5)) return null; // 얕은 물 위에도 짓지 못한다
  if (d.coast && !RTS.coastOk(G, tx, ty, w, h)) return null; // 조선소류: 물가에만(water.js)
  if (d.dropoff) for (const e of G.ents) if (e.team === -1 && !e.dead && RTS.edgeDist({ def: 'none_', x: tx + w / 2, y: ty + h / 2 }, e) < Math.max(w, h) / 2 + 1.5) return null;
  return true;
};
D().none_ = { id: 'none_', r: 0 };
RTS.commands.place = function (G, team, c) {
  const t = G.teams[team], d = D()[c.def], ws = mine(G, team, c.ids);
  if (!ws.length || !RTS.techOk(t, d)) return;
  const ok = RTS.canPlace(G, team, c.def, c.tx, c.ty);
  if (!ok) { say(G, team, '이 위치에는 건설할 수 없습니다', 'warn'); return; }
  const shut = RTS.placeBlock(G, c.def, c.tx, c.ty); if (shut) { say(G, team, shut, 'warn'); return; }
  if (lack(G, team, t, d.cost)) return;
  pay(t, d.cost);
  const site = RTS.spawn(G, c.def, team, c.tx + d.size[0] / 2, c.ty + d.size[1] / 2);
  if (d.placeOn) { site.vent = ok.id; ok.ext = site.id; }
  RTS.issue(G, ws[0], { type: 'build', site: site.id }, c.queue);
};

// ── 유닛 행동 핸들러. 새 명령은 RTS.orders.xxx 추가로 끝난다. ──
function fire(G, u, w, t) {
  u.facing = Math.atan2(t.y - u.y, t.x - u.x);
  u.cd = Math.round(RTS.wStat(G, u, w, 'cooldown') * RTS.HZ);
  u.firedAt = G.tick;
  let dmg = RTS.wStat(G, u, w, 'damage');
  if (G.elev && RTS.lvlOf(G, t) < 99 && RTS.lvlOf(G, t) > RTS.lvlOf(G, u)) dmg *= RTS.UPHILL; // 고지대 공격 불리
  RTS.emit(G, 'shot', { e: u, t, w });
  if (!w.speed) RTS.hit(G, t, t.x, t.y, dmg, w, u);
  else G.projectiles.push({ x: u.x, y: u.y, sx: u.x, sy: u.y, tx: t.x, ty: t.y, target: t.id, dmg, speed: w.speed, team: u.team, wdef: u.def, sieged: !!u.sieged, src: u.id, art: w.art || 'bolt' });
}
RTS.hit = function (G, t, x, y, dmg, w, src) {
  const team = src.team; let got = false;
  if (w.splash) RTS.query(G, x, y, w.splash, o => {
    if (o.dead || !RTS.foe(G, team, o.team) || !RTS.canHit(w, o)) return;
    const d = RTS.edgeDist({ def: 'none_', x, y }, o);
    if (d <= w.splash) { if (o === t) got = true; RTS.damage(G, o, dmg * (d < w.splash / 2 ? 1 : .5), src); }
  }); if (w.splash && t && !got && !t.dead && t.team !== team) RTS.damage(G, t, dmg, src); // 직접 겨눈 대상: 공간 해시에 없는 중립 거점, 아직 적이 아닌 부족
  if (!w.splash && t && !t.dead) RTS.damage(G, t, dmg + ((w.vs || {})[(defOf(t).tags || []).find(k => (w.vs || {})[k])] || 0), src);
  RTS.emit(G, 'impact', { x, y, w, team });
};
RTS.damage = function (G, t, dmg, src) {
  if (t.dead) return;
  if (G.coop && src && src.team !== t.team && RTS.ally(G, src.team, t.team)) return; // 협동: 동맹은 맞지 않는다
  if (t.morphing) dmg *= RTS.MORPH.dmgTaken; // 변신 중에는 더 아프다
  const hpBefore = t.hp; t.hp -= Math.max(1, dmg - RTS.stat(G, t, 'armor')); t.hitAt = G.tick;
  if (t.branch) { if (t.hp <= 0) RTS.branchDown(G, t); else if (t.team >= 0) RTS.emit(G, 'attacked', { e: t, src }); return; }
  if (defOf(t).site) { RTS.siteHit(G, t, dmg, src); return; }
  if (t.team >= 0) { RTS.emit(G, 'attacked', { e: t, src }); RTS.warDamage(G, t, hpBefore - Math.max(0, t.hp), src); if (RTS.tribeAllyHit) RTS.tribeAllyHit(G, t, src); if (RTS.tribeAllyStrike && src && src.team >= 0) RTS.tribeAllyStrike(G, t, src); }
  else if (t.team === RTS.TRIBE && RTS.tribeHit) RTS.tribeHit(G, t, src);
  if (src && !src.dead && defOf(t).kind === 'unit' && !t.order && RTS.weapon(t) && !defOf(t).passive) t.order = { type: 'amove', x: t.x, y: t.y };
  if (t.hp <= 0) RTS.kill(G, t, src);
};
RTS.kill = function (G, e, src, silent) {
  if (e.dead) return; e.dead = true;
  const d = defOf(e);
  if (d.size) { RTS.occupy(G, e, 0); if (e.vent) { const v = G.byId[e.vent]; if (v && !v.dead) { v.ext = 0; RTS.occupy(G, v, v.id); } } }
  if (d.kind === 'unit') releaseNode(G, e);
  if (e.team >= 0 && !silent) G.teams[e.team].stats.lost++;
  if (src && src.team >= 0 && !silent) G.teams[src.team].stats.kills++;
  if (d.kind === 'building') for (const p of e.prod || []) if (p.kind === 'upgrade') delete G.teams[e.team].research[p.id];
  if (!silent) RTS.emit(G, 'death', { e });
  if ((e.team === RTS.TRIBE || e.def === 't_cart') && RTS.tribeDeath) RTS.tribeDeath(G, e, src);
  if (d.dropoff && e.team >= 0 && !silent && RTS.complete(e) && !G.ents.some(o => !o.dead && o.team === e.team && defOf(o).dropoff && RTS.complete(o))) RTS.warFall(G, e.team);
};

RTS.scan = function (G, u, w, r) {
  let best = null, bs = -1e9;
  RTS.query(G, u.x, u.y, r, t => {
    if (t.dead || !RTS.foe(G, u.team, t.team) || t.downUntil > G.tick || !RTS.canHit(w, t) || !RTS.seen(G, u.team, t)) return;
    const d = RTS.edgeDist(u, t); if (d > r) return;
    const td = defOf(t), s = (td.weapon ? (td.kind === 'unit' ? 3 : 2.4) : td.kind === 'unit' ? 2 : 1) * 100 - d * 8;
    if (s > bs) { bs = s; best = t; }
  });
  return best;
};
function engage(G, u, t, chase) {
  const w = RTS.weapon(u); if (!w || !RTS.canHit(w, t) || u.burrowed || !RTS.seen(G, u.team, t)) return false;
  const rng = RTS.wStat(G, u, w, 'range');
  if (RTS.edgeDist(u, t) <= rng + .05) {
    stopMove(u); u.facing = Math.atan2(t.y - u.y, t.x - u.x);
    if (u.cd <= 0) fire(G, u, w, t);
    return true;
  }
  if (chase && fixed(u)) return false; // 포격 모드·고정 포대는 쫓아가지 않는다
  if (chase) moveToEnt(G, u, t);
  return chase;
}
function autoTarget(G, u) {
  const w = RTS.weapon(u); if (!w) return null;
  const cur = u.tgt && G.byId[u.tgt];
  if (cur && !cur.dead && RTS.seen(G, u.team, cur) && RTS.edgeDist(u, cur) <= (defOf(u).aggro || 8) + 2 && (G.tick + u.id) % 12) return cur;
  if ((G.tick + u.id) % 6 && !cur) return null;
  const t = RTS.scan(G, u, w, Math.max(defOf(u).aggro || 8, RTS.wStat(G, u, w, 'range')));
  u.tgt = t ? t.id : 0; return t;
}
function tryHeal(G, u, chase) {
  const h = defOf(u).heal; if (!h) return false;
  const cur = u.tgt && G.byId[u.tgt];
  let t = cur && !cur.dead && cur.team === u.team && cur.hp < RTS.stat(G, cur, 'hp') ? cur : null;
  if (!t && (G.tick + u.id) % 8 === 0) {
    let bd = 1e9;
    RTS.query(G, u.x, u.y, 8, o => { if (o.dead || o.id === u.id || o.team !== u.team || defOf(o).kind !== 'unit' || !(defOf(o).tags || []).includes(h.tag) || o.hp >= RTS.stat(G, o, 'hp')) return; const d = dist(u, o); if (d < bd) { bd = d; t = o; } });
    u.tgt = t ? t.id : 0;
  }
  if (!t) return false;
  if (RTS.edgeDist(u, t) <= h.range) { stopMove(u); u.facing = Math.atan2(t.y - u.y, t.x - u.x);
    if (u.cd <= 0) { u.cd = Math.round(h.cooldown * RTS.HZ); RTS.healOnce(G, u, t, h.amount, RTS.SERVICE.heal, '치료'); } return true; } // 치료는 대상 생산비의 일부를 쓴다(RTS.SERVICE)
  if (chase) { moveToEnt(G, u, t); return true; }
  return false;
}
Object.assign(RTS.orders, {
  move(G, u, o) { moveTo(G, u, o.x, o.y); if (arrived(u) && u.dest === null) nextOrder(G, u); else if (arrived(u)) { u.dest = null; nextOrder(G, u); } },
  amove(G, u, o) {
    if (tryHeal(G, u, true)) return;
    const t = autoTarget(G, u);
    if (t && engage(G, u, t, true)) return;
    if (Math.hypot(u.x - o.x, u.y - o.y) < .8) { nextOrder(G, u); return; }
    if (o.until > G.tick && arrived(u) && Math.hypot(u.x - o.x, u.y - o.y) < 5) return; // until: 그때까지 도착한 자리를 지킨다(부족 원군)
    moveTo(G, u, o.x, o.y); if (arrived(u)) { u.dest = null; nextOrder(G, u); }
  },
  patrol(G, u, o) { const t = autoTarget(G, u); if (t && engage(G, u, t, true)) return;
    moveTo(G, u, o.x, o.y); if (arrived(u) || Math.hypot(u.x - o.x, u.y - o.y) < .8) { u.dest = null; [o.x, o.ax] = [o.ax, o.x]; [o.y, o.ay] = [o.ay, o.y]; } },
  hold(G, u) { stopMove(u); const t = autoTarget(G, u); if (t) engage(G, u, t, false); },
  attack(G, u, o) { const t = G.byId[o.target]; if (!t || t.dead || t.downUntil > G.tick || !RTS.seen(G, u.team, t)) { stopMove(u); nextOrder(G, u); return; } engage(G, u, t, true); },
  cast(G, u, o) { const ab = RTS.defs.abilities[o.ability];
    if (Math.hypot(u.x - o.x, u.y - o.y) > ab.range) { moveTo(G, u, o.x, o.y); return; }
    stopMove(u); if (RTS.abilityReady(G, u, ab)) RTS.useAbility(G, u, ab, o); nextOrder(G, u); },
  gather(G, u, o) {
    const d = defOf(u); let n = G.byId[o.node];
    const stuff = n && !n.dead && (n.amount > 0 || (n.vent && RTS.complete(n) && G.byId[n.vent].amount > 0));
    if (n && !n.dead && n.vent && !RTS.complete(n)) { moveToEnt(G, u, n); return; } // 공사 중 추출기는 곁에서 기다린다
    if (!stuff && (o.phase || 'go') === 'go') { const prev = n || u; const r = RTS.nearestNode(G, prev.x, prev.y, 'ore', 14, n && n.vent ? 0 : 0); if (!r) { nextOrder(G, u); return; } o.node = r.id; return; }
    o.phase = o.phase || (u.cargo >= d.carry ? 'back' : 'go');
    if (o.phase === 'go') {
      moveToEnt(G, u, n);
      if (RTS.edgeDist(u, n) < .55) {
        stopMove(u);
        if (n.busy && n.busy !== u.id && G.byId[n.busy] && !G.byId[n.busy].dead) { // 사용 중이면 옆 광맥으로
          if (!n.vent && (G.tick + u.id) % 10 === 0) { const r = RTS.nearestNode(G, u.x, u.y, 'ore', 5, n.id, true); if (r) o.node = r.id; } return; }
        n.busy = u.id; u.claim = n.id; o.phase = 'mine'; o.t = Math.round((n.vent ? 1.5 : 2.2) * RTS.HZ);
        u.facing = Math.atan2(n.y - u.y, n.x - u.x);
      } else if (arrived(u) && G.tick - (u.pathT || 0) > 12) u.destEnt = 0;
    } else if (o.phase === 'mine') {
      if (!n || n.dead || (n.vent && !G.byId[n.vent])) { o.phase = u.cargo ? 'back' : 'go'; u.claim = 0; return; } // 캐는 중에 광맥·추출기가 사라진 경우
      if (--o.t > 0) { u.mining = G.tick; return; }
      const src = n.vent ? G.byId[n.vent] : n, take = Math.min(src.amount, n.vent ? 4 : 5);
      src.amount -= take; u.cargo = take; u.cargoType = n.vent ? 'gas' : 'ore';
      releaseNode(G, u); o.phase = 'back';
      if (src.amount <= 0 && !n.vent) { RTS.kill(G, n, null, true); }
    } else {
      const drop = RTS.nearestDrop(G, u);
      if (!drop) { return; }
      moveToEnt(G, u, drop);
      if (RTS.edgeDist(u, drop) < .55) {
        stopMove(u); const t = G.teams[u.team], amt = u.cargo * t.inc * RTS.baseEff(G, drop);
        t.res[u.cargoType] = (t.res[u.cargoType] || 0) + amt; t.stats[u.cargoType] += u.cargo; u.cargo = 0; o.phase = 'go';
      } else if (arrived(u) && G.tick - (u.pathT || 0) > 12) u.destEnt = 0;
    }
  },
  build(G, u, o) {
    const s = G.byId[o.site];
    if (!s || s.dead || RTS.complete(s)) {
      if (s && !s.dead && defOf(s).placeOn) { RTS.issue(G, u, { type: 'gather', node: s.id }); return; }
      nextOrder(G, u); if (!u.order && !G.teams[u.team].ai) { const n = RTS.nearestNode(G, u.x, u.y, 'ore', 16); if (n) u.order = { type: 'gather', node: n.id }; } return; }
    moveToEnt(G, u, s);
    if (RTS.edgeDist(u, s) < .7) { stopMove(u);
      const fac = RTS.defs.factions[G.teams[u.team].faction];
      if (fac.morph) { s.active = true; s.morphFrom = { def: u.def, hp: u.hp / Math.max(1, RTS.stat(G, u, 'hp')), rank: u.rank || 0, kills: u.kills || 0 }; RTS.emit(G, 'morph', { e: u, site: s }); RTS.kill(G, u, null, true); return; } // 포자군락: 일꾼이 건물로 변태(소모)
      if (fac.selfBuild) { s.active = true; if (defOf(s).placeOn) { RTS.issue(G, u, { type: 'gather', node: s.id }); return; } nextOrder(G, u); if (!u.order) { const n = RTS.nearestNode(G, u.x, u.y, 'ore', 16); if (n) u.order = { type: 'gather', node: n.id }; } }
      else { s.builder = G.tick; u.building = G.tick; }
    } else if (arrived(u) && G.tick - (u.pathT || 0) > 12) u.destEnt = 0;
  },
});
RTS.nearestNode = function (G, x, y, type, maxD, skip, freeOnly) {
  let best = null, bd = maxD * maxD;
  for (const e of G.ents) {
    if (e.team !== -1 || e.dead || e.id === skip || defOf(e).resource !== type || (freeOnly && e.busy)) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; }
  }
  return best;
};
RTS.nearestDrop = function (G, u) {
  let best = null, bd = 1e12;
  for (const e of G.ents) { if (e.team !== u.team || e.dead || !defOf(e).dropoff || !RTS.complete(e)) continue; const d = (e.x - u.x) ** 2 + (e.y - u.y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
};

// 추출 건물이 완공되면 가까운 광석 일꾼 3명을 자동 배치한다. 공사를 맡던 일꾼도 3명에 포함된다.
function assignGas(G, b) {
  const crew = G.ents.filter(u => u.team === b.team && !u.dead && defOf(u).gather), busy = crew.filter(u => u.order && (u.order.site === b.id || u.order.node === b.id)).length;
  const free = crew.filter(u => u.order && u.order.type === 'gather' && !G.byId[u.order.node]?.vent && !u.cargo).sort((x, y) => dist(x, b) - dist(y, b));
  for (const u of free.slice(0, Math.max(0, 3 - busy))) RTS.issue(G, u, { type: 'gather', node: b.id });
}

// 추출기가 완공되면 가까운 일꾼을 3명까지 자동 배치한다
function staffExtractor(G, x) {
  const near = G.ents.filter(u => u.team === x.team && !u.dead && defOf(u).gather), on = near.filter(u => u.order && (u.order.node === x.id || u.order.site === x.id)).length;
  near.filter(u => u.order && u.order.type === 'gather' && G.byId[u.order.node] && !G.byId[u.order.node].vent).sort((a, b) => dist(a, x) - dist(b, x)).slice(0, Math.max(0, 3 - on)).forEach(u => RTS.issue(G, u, { type: 'gather', node: x.id }));
}
// ── 건물 틱 ────────────────────────────────────────────────
function runBuilding(G, b) {
  const d = defOf(b), t = G.teams[b.team];
  if (!t) { if (d.weapon) { if (b.cd > 0) b.cd--; const tg = autoTarget(G, b); if (tg && RTS.edgeDist(b, tg) <= RTS.wStat(G, b, d.weapon, 'range') && b.cd <= 0) fire(G, b, d.weapon, tg); } return; } // 잿빛 부족 건물: 사격만 한다
  if (b.built < b.buildT) {
    const f = RTS.defs.factions[t.faction], on = f.selfBuild || f.morph ? b.active : b.builder === G.tick || b.builder === G.tick - 1;
    if (on) { b.built++; b.hp = Math.min(RTS.stat(G, b, 'hp'), b.hp + d.hp * .9 / b.buildT);
      if (b.built >= b.buildT) { RTS.emit(G, 'built', { e: b }); if (d.placeOn && !t.ai) staffExtractor(G, b); say(G, b.team, d.name + ' 건설 완료', 'ok'); if (d.placeOn) assignGas(G, b); } }
    return;
  }
  if (d.weapon) { if (b.cd > 0) b.cd--; const w = d.weapon, tg = autoTarget(G, b); if (tg && RTS.edgeDist(b, tg) <= RTS.wStat(G, b, w, 'range') && b.cd <= 0) fire(G, b, w, tg); }
  const p = b.prod[0]; if (!p) return;
  if (!p.started) {
    const need = (D()[p.id].supply || 0) * (D()[p.id].count || 1); // count: 한 번에 여러 기(포자군락 갈퀴충 2기)
    if (t.sup + need > t.cap) { if (G.tick % 100 === 0) say(G, b.team, '보급이 부족합니다. 보급 건물을 지으세요', 'warn'); return; }
    p.started = true; t.sup += need;
  }
  p.t += RTS.prodRate(b); if (p.t < p.total) return; // 강화한 건물은 생산·연구가 빠르다
  b.prod.shift();
  if (p.kind === 'level') { RTS.levelDone(G, b, p.lv); return; }
  if (p.kind === 'upgrade') { t.upgrades[p.id] = 1; delete t.research[p.id]; t.mods = {}; say(G, b.team, RTS.defs.upgrades[p.id].name + ' 연구 완료', 'ok'); RTS.emit(G, 'researched', { team: b.team, id: p.id }); return; }
  const r = RTS.rectOf(b), side = b.rally ? Math.atan2(b.rally.y - b.y, b.rally.x - b.x) : 1.57;
  const ud = D()[p.id];
  const pos = ud.air ? { x: b.x, y: b.y } : ud.naval ? RTS.asMv(ud, () => RTS.waterSpot(G, b)) : RTS.openSpot(G, b.x + Math.cos(side) * (r.w / 2 + .7), b.y + Math.sin(side) * (r.h / 2 + .7)); // 배는 조선소 둘레 물에서 나온다
  for (let k = 0; k < (ud.count || 1); k++) { const q = k ? RTS.asMv(ud, () => RTS.openSpot(G, pos.x + .6, pos.y + .6)) : pos; trainedOne(G, b, t, p.id, ud, q); }
}
function trainedOne(G, b, t, id, ud, pos) {
  const u = RTS.spawn(G, id, b.team, pos.x, pos.y); t.stats.made++;
  RTS.emit(G, 'trained', { e: u });
  if (ud.gather) { const n = (b.rally && b.rally.ent && G.byId[b.rally.ent]) || RTS.nearestNode(G, b.x, b.y, 'ore', 16); if (n && !n.dead) u.order = { type: 'gather', node: n.id }; else if (b.rally) u.order = { type: 'move', x: b.rally.x, y: b.rally.y }; }
  else if (b.rally) u.order = { type: 'amove', x: b.rally.x, y: b.rally.y };
}

// ── 이동 ───────────────────────────────────────────────────
function pathFor(G, u) { const o = RTS.MV; RTS.MV = RTS.mvOf(defOf(u)); try { pathFor0(G, u); } finally { RTS.MV = o; } } // 배는 물길로(water.js)
function pathFor0(G, u) {
  const d = defOf(u); u.needPath = false; u.pathT = G.tick; u.stuck = 0;
  const t = u.destEnt && G.byId[u.destEnt];
  if (d.air) { u.path = [[u.dest.x, u.dest.y]]; u.pathI = 0; return; }
  if (t && t.dead) { stopMove(u); return; }
  if (RTS.unpocket(G, u)) u.needPath = false; // 건물과 지형 사이 갇힌 곳이면 먼저 밖으로 꺼낸다(그대로 두면 벽 앞까지만 가고 멈춘다)
  let goal;
  if (t && defOf(t).size) { const r = RTS.rectOf(t); goal = { x0: Math.round(r.x0) - 1, y0: Math.round(r.y0) - 1, x1: Math.round(r.x0) + r.w, y1: Math.round(r.y0) + r.h }; }
  else { const f = RTS.nearestFree(G, u.dest.x, u.dest.y); if (!f) { stopMove(u); return; } u.dest = f; goal = f; } // 맵 밖을 눌러 갈 곳이 없으면 멈춘다
  if (!goal.x0 && goal.x0 !== 0 && RTS.lineClear(G, u.x, u.y, goal.x, goal.y)) { u.path = [[goal.x, goal.y]]; u.pathI = 0; return; }
  // 닿을 수 없는 목표(물 건너 섬의 건물 등)는 맵 전체를 훑는 탐색이라 비싸다. 같은 목표를 3초 안에 다시 찾으면 탐색하지 않고 제자리에 둔다(2026-12, 2부 5장에서 틱당 20ms+)
  const key = (t ? 'e' + t.id : Math.round(goal.x) + ',' + Math.round(goal.y)) + ':' + RTS.MV, gx = goal.x0 !== undefined ? (goal.x0 + goal.x1) / 2 : goal.x, gy = goal.y0 !== undefined ? (goal.y0 + goal.y1) / 2 : goal.y;
  if (u.unreach && u.unreach[0] === key && G.tick < u.unreach[1]) { // 3초 동안은 지난번에 닿을 수 있던 가장 가까운 곳으로만(가까운 목표라 탐색이 싸다)
    if (Math.hypot(u.x - u.unreach[2], u.y - u.unreach[3]) < 1.5) { u.path = null; return; } u.path = RTS.findPath(G, u.x, u.y, { x: u.unreach[2], y: u.unreach[3] }); u.pathI = 0; if (!u.path.length) u.path = null; return; }
  u.path = RTS.findPath(G, u.x, u.y, goal); u.pathI = 0;
  const end = u.path[u.path.length - 1], far = goal.x0 !== undefined ? (end ? Math.max(goal.x0 - end[0], end[0] - goal.x1, goal.y0 - end[1], end[1] - goal.y1, 0) : 9) : (end ? Math.hypot(end[0] - gx, end[1] - gy) : 9);
  if (far > 3 && RTS.walledOut(G, u)) { u.needPath = true; u.path = null; return; }
  if (far > 3) { const ex = end ? end[0] : u.x, ey = end ? end[1] : u.y; u.unreach = [key, G.tick + 3 * RTS.HZ, ex, ey]; } else if (u.unreach) u.unreach = null;
  if (!u.path.length) u.path = null;
}
const movable = u => !(u.morphing || (u.burrowed && ((u.rank || 0) < 1 || u.burrowAuto || !(defOf(u).abilities || []).includes('burrow'))) || u.leaping || u.aiming);
function moveUnits(G) {
  // 길 찾기는 틱마다 훑은 칸 수로 나눠 한다(RTS.PATH.tick, 두 기기가 같다). 많은 유닛에게 먼 길을 한꺼번에 시키면 나머지는 다음 틱에 찾는다. 시작 유닛을 돌려 가며 골고루
  const want = G.ents.filter(u => u.needPath && !u.dead && !u.inside && defOf(u).kind === 'unit'); if (want.length) { let left = RTS.PATH.tick; const k0 = G.tick * 7 % want.length; for (let i = 0; i < want.length && left > 0 && i < 30; i++) { const u = want[(k0 + i) % want.length]; if (fixed(u) || !movable(u)) continue; const c0 = RTS.PATH.cells; pathFor(G, u); left -= 40 + RTS.PATH.cells - c0; } }
  for (const u of G.ents) {
    if (u.dead || defOf(u).kind !== 'unit' || u.inside) continue;
    u.px = u.x; u.py = u.y; if (fixed(u) || !movable(u)) { u.path = null; u.needPath = false; continue; } // 고정 유닛(변신한 포격 요새 등)은 움직이지 않는다
    if (!u.path || u.stunned > G.tick) continue;
    const wp = u.path[u.pathI], dx = wp[0] - u.x, dy = wp[1] - u.y, d = Math.hypot(dx, dy), step = RTS.stat(G, u, 'speed') / RTS.HZ * (G.water ? RTS.wadeMul(G, u) : 1); // 얕은 물을 걸으면 느리다
    if (d <= step) { u.x = wp[0]; u.y = wp[1]; if (++u.pathI >= u.path.length) u.path = null; }
    else { u.x += dx / d * step; u.y += dy / d * step; u.facing = Math.atan2(dy, dx); }
  }
  separate(G);
  for (const u of G.ents) { // 막힘 감지
    if (u.dead || !u.path) continue;
    const moved = Math.hypot(u.x - u.px, u.y - u.py), step = RTS.stat(G, u, 'speed') / RTS.HZ;
    if (moved < step * .3) u.stuck++; else u.stuck = Math.max(0, u.stuck - 1);
    const last = u.path[u.path.length - 1];
    if (u.stuck > 12 && !u.destEnt && Math.hypot(last[0] - u.x, last[1] - u.y) < 2.4) { u.path = null; continue; } // 무리 도착
    if (u.stuck > 30) { u.stuck = 0; u.stuckN++; if (u.stuckN > 3) { if (!RTS.unpocket(G, u)) { u.path = null; u.stuckN = 0; } } else u.needPath = true; } // 갇힌 곳에 끼였으면 밖으로 꺼내 다시 길을 찾는다
  }
}
const stays = u => !!(fixed(u) || (u.order && u.order.type === 'hold'));
function separate(G) {
  RTS.rebuildGrid(G);
  for (const a of G.ents) {
    const da = defOf(a); if (a.dead || da.kind !== 'unit') continue;
    const noPush = a.order && a.order.type === 'gather';
    if (noPush && da.gather) { fixPos(G, a); continue; }
    RTS.query(G, a.x, a.y, 1.2, b => {
      if (b === a || b.dead || b.id < a.id) return;
      const db = defOf(b); if (db.kind !== 'unit' || !!da.air !== !!db.air || !!da.naval !== !!db.naval) return;
      if (db.gather && b.order && b.order.type === 'gather') return;
      const min = (da.r + db.r) * .95, dx = b.x - a.x, dy = b.y - a.y; let dd = Math.hypot(dx, dy);
      if (dd >= min) return;
      const nx = dd > .01 ? dx / dd : Math.cos(a.id), ny = dd > .01 ? dy / dd : Math.sin(a.id), push = (min - dd) * .5;
      // 자리를 지키는 유닛(위치 고수·포격 모드·고정 포대)은 밀리지 않는다. 둘 다 지키는 중에 겹쳤으면(겹친 채 포격 모드로 바꿈) 떨어질 때까지만 서로 민다
      const ha = stays(a), hb = stays(b), both = ha && hb;
      if (!ha || both) { a.x -= nx * push; a.y -= ny * push; }
      if (!hb || both) { b.x += nx * push; b.y += ny * push; }
    });
    fixPos(G, a);
  }
}
function fixPos(G, u) { const o = RTS.MV; RTS.MV = RTS.mvOf(defOf(u)); try { fixPos0(G, u); } finally { RTS.MV = o; } }
function fixPos0(G, u) {
  if (defOf(u).air) { u.x = Math.max(.5, Math.min(G.w - .5, u.x)); u.y = Math.max(.5, Math.min(G.h - .5, u.y)); return; }
  if (RTS.walkable(G, u.x | 0, u.y | 0)) return;
  if (RTS.walkable(G, u.px | 0, u.y | 0)) { u.x = u.px; return; }
  if (RTS.walkable(G, u.x | 0, u.py | 0)) { u.y = u.py; return; }
  if (RTS.walkable(G, u.px | 0, u.py | 0)) { u.x = u.px; u.y = u.py; return; }
  const f = RTS.openSpot(G, u.x, u.y); u.x = f.x; u.y = f.y;
}

// ── 시스템 파이프라인 등록 ─────────────────────────────────
RTS.census = function (G) {
  for (const t of G.teams) { t.sup = 0; t.cap = 0; t.have = {}; t.lvl = {}; t.alive = 0; }
  for (const e of G.ents) {
    if (e.dead || e.team < 0) continue;
    const d = defOf(e), t = G.teams[e.team];
    if (d.site) continue; // 회사 거점은 승패와 보급에 포함하지 않는다
    if (d.kind === 'unit') t.sup += d.supply || 0;
    else { t.alive++;
      for (const p of e.prod) if (p.kind === 'unit' && p.started) t.sup += (D()[p.id].supply || 0) * (D()[p.id].count || 1);
      if (RTS.complete(e)) { t.have[e.def] = (t.have[e.def] || 0) + 1; t.cap += RTS.provides(e); if (e.lv && e.lv > (t.lvl[e.def] || 0)) t.lvl[e.def] = e.lv; } }
  }
  for (const t of G.teams) t.cap = Math.min(t.cap + RTS.allyPerk(G, t.id, 'supply'), RTS.cfg(G).supplyCap);
};
RTS.systems.push(
  { id: 'commands', run(G) { const q = G.cmds; G.cmds = []; for (const c of q) (RTS.commands[c.type] || (() => {}))(G, c.team, c); } },
  { id: 'census', run: G => RTS.census(G) },
  { id: 'ai', run(G) { for (const t of G.teams) if (t.ai) RTS.aiThink(G, t); } },
  { id: 'regen', run(G) { // 진영 regen: 1초마다 완공 건물과 유닛의 체력을 회복한다(포자군락)
    if (G.tick % RTS.HZ) return; const R = G.teams.map(t => RTS.defs.factions[t.faction].regen || 0); if (!R.some(Boolean)) return;
    for (const e of G.ents) { if (e.dead || e.team < 0 || !R[e.team] || (e.buildT && e.built < e.buildT)) continue; const m = RTS.stat(G, e, 'hp'); if (e.hp < m) e.hp = Math.min(m, e.hp + R[e.team]); } } },
  { id: 'entities', run(G) {
    for (const e of G.ents) {
      if (e.dead) continue;
      const d = defOf(e); if (d.kind === 'resource') continue;
      if (e.buffs.length) e.buffs = e.buffs.filter(b => b.until > G.tick);
      if (d.site) continue; // 거점 상태는 market 시스템이 관리한다
      if (d.kind === 'building') { runBuilding(G, e); continue; }
      if (e.cd > 0) e.cd--;
      if (e.stunned > G.tick || e.inside) continue; // 수송기 안의 유닛은 아무것도 하지 않는다(super.js)
      if (e.morphing) { if (G.tick >= e.morphing.until) RTS.morphDone(G, e); continue; } // 변신 중: 아무것도 하지 않는다
      if (d.regen && G.tick % RTS.HZ === 0) e.hp = Math.min(RTS.stat(G, e, 'hp'), e.hp + d.regen);
      if (e.order) RTS.orders[e.order.type](G, e, e.order);
      else if (!d.passive) { if (tryHeal(G, e, true)) continue;
        if (e.sieged || d.immobile) { const t = autoTarget(G, e); if (t) engage(G, e, t, false); continue; }
        const t = autoTarget(G, e); if (t) e.order = { type: 'amove', x: e.x, y: e.y }; }
    }
  } },
  { id: 'movement', run: moveUnits },
  { id: 'projectiles', run(G) {
    G.projectiles = G.projectiles.filter(p => {
      const t = G.byId[p.target]; if (t && !t.dead) { p.tx = t.x; p.ty = t.y; }
      const d = Math.hypot(p.tx - p.x, p.ty - p.y), step = p.speed / RTS.HZ;
      if (d > step) { p.x += (p.tx - p.x) / d * step; p.y += (p.ty - p.y) / d * step; return true; }
      const de = D()[p.wdef], w = (p.sieged && de.siegeWeapon) || de.weapon;
      RTS.hit(G, t, p.tx, p.ty, p.dmg, w, G.byId[p.src] || { team: p.team, dead: true });
      return false;
    });
  } },
  { id: 'cleanup', run(G) {
    if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => { if (e.dead) delete G.byId[e.id]; return !e.dead; }); }
  } },
  { id: 'fog', run: G => RTS.updateFog(G) },
  { id: 'victory', run(G) {
    if (G.tick % 10 || G.camp) return; // 캠페인은 campaign 시스템이 승패를 정한다
    RTS.census(G);
    const live = G.teams.filter(t => t.alive > 0);
    if (G.coop) { // 협동: 편 단위로 판정. 사람 둘 중 하나만 남아도 계속한다
      const sides = [...new Set(live.map(t => t.side))];
      if (sides.length <= 1) { G.over = { winner: live[0] ? live[0].id : -1, side: sides.length ? sides[0] : -1, tick: G.tick }; RTS.emit(G, 'gameover', G.over); }
      return;
    }
    if (live.length <= 1) { G.over = { winner: live[0] ? live[0].id : -1, tick: G.tick }; RTS.emit(G, 'gameover', G.over); }
  } },
);
