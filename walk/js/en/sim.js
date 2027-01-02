// 규칙 엔진: 정수만 쓰는 결정론적 시뮬레이션. 같은 명령 목록이면 어느 기기에서나 같은 결과가 나온다.
(function (root) {
const W = 26, H = 14, TPS = 30;
const EMPTY = 0, WOOD = 1, METAL = 2, BLOCK = 3, DEEP = 4, SHALLOW = 5, ASH = 6, ORE = 7;
const SPRING = 1, CUSHION = 2, SIGN_L = 4, SIGN_R = 5, FAN = 6, TOWER = 7; // 설치물 번호 = 도구 번호
const TOOLS = [
  { id: 0, name: "Steel Plate", cost: 1, role: 0 },
  { id: 1, name: "Jump Pad", cost: 3, role: 0 },
  { id: 2, name: "Crash Mat", cost: 1, role: 0 },
  { id: 3, name: "Drill", cost: 2, role: 1 },
  { id: 4, name: "Left Sign", cost: 2, role: 1 },
  { id: 5, name: "Right Sign", cost: 2, role: 1 },
  { id: 6, name: "Steam Vent", cost: 4, role: 1 },
  { id: 7, name: "Light Tower", cost: 3, role: 0 },
];
const FAN_UP = 7, MAXE = 10, LIGHT = 4, ORE_GAIN = 4, WADE = 33; // 얕은 물: 엑스커맨더와 같은 0.6배 속도(20 → 33틱)
// 진영 특성: fatal = 이만큼 떨어지면 탈락, ash = 어두운 잿빛 칸을 버티는 수, swim = 얕은 물에서 느려지지 않음
const FAC = [
  { id: 0, key: 'cadet', name: "Pioneers", hero: "Cadet Commander", fatal: 6, ash: 2, swim: false, trait: "Carries light and survives up to two dark ashen tiles" },
  { id: 1, key: 'iron', name: "Ironclad", hero: "Apprentice Knight", fatal: 99, ash: 0, swim: false, heavy: true, trait: "Survives any fall. In versus, gives up 1 and 2 points in turn when stolen" },
  { id: 2, key: 'spore', name: "Spore Colony", hero: "Apprentice Empath", fatal: 6, ash: 0, swim: true, trait: "Not slowed by shallow water. In versus, earns 2 ore for each arrival" },
];
const DUR = { walk: 20, climb: 20, fall: 7, rise: 9, jump: 9, turn: 8 };
const JUMP = [-1, -1, 0, 1];
const at = (x, y) => y * W + x;

// mode: 'solo' | 'coop' | 'versus'
function create(level, mode, facs) {
  const t = new Uint8Array(W * H);
  const rect = (list, v) => (list || []).forEach(([x, y, w, h]) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) t[at(i, j)] = v;
  });
  rect(level.wood, WOOD); rect(level.metal, METAL); rect(level.cut, EMPTY); rect(level.deep, DEEP); rect(level.shallow, SHALLOW); rect(level.ash, ASH); rect(level.ore, ORE);
  const s = {
    mode, tick: 0, t, g: new Uint8Array(W * H), exp: new Int32Array(W * H),
    teams: level.teams.map((k, n) => ({ f: facs ? facs[n] : k.f || 0, from: k.from, dir: k.dir, box: k.box, left: k.n, n: k.n })),
    first: level.first || 90, every: level.every || 42, limit: (level.time || 150) * TPS,
    need: level.need || 0, toys: [], score: [0, 0], saved: 0, lost: 0, stolen: [0, 0],
    energy: mode === 'solo' ? [level.energy[0] + level.energy[1], 0]
      : mode === 'coop' ? level.energy.slice() : [5, 5],
    spent: 0, over: false, win: -1, nid: 0, ev: [],
  };
  return s;
}
function clone(s) {
  return { ...s, t: s.t.slice(), g: s.g.slice(), exp: s.exp.slice(), teams: s.teams.map(k => ({ ...k })),
    toys: s.toys.map(m => ({ ...m })), score: s.score.slice(), stolen: s.stolen.slice(), energy: s.energy.slice(), ev: null };
}
const solidT = v => v === WOOD || v === METAL || v === BLOCK || v === ORE;
function solid(s, x, y) { return x < 0 || x >= W ? true : y < 0 ? true : y >= H ? false : solidT(s.t[at(x, y)]); }
function near(s, x, y) {
  return s.teams.some(k => (Math.abs(k.box[0] - x) <= 1 && Math.abs(k.box[1] - y) <= 1) ||
    (Math.abs(k.from[0] - x) <= 1 && Math.abs(k.from[1] - y) <= 1));
}
function canUse(s, p, tool) {
  return s.mode !== 'coop' || TOOLS[tool].role === p;
}
// 놓을 수 없으면 이유(문자열), 놓을 수 있으면 ''
function check(s, p, tool, x, y) {
  if (!Number.isInteger(tool) || !TOOLS[tool] || !Number.isInteger(x) || !Number.isInteger(y)) return "Invalid spot";
  if (x < 0 || y < 0 || x >= W || y >= H) return "Off the map";
  if (p !== 0 && p !== 1) return "Invalid player";
  if (!canUse(s, p, tool)) return "Your partner's tool";
  if (s.energy[p] < TOOLS[tool].cost) return "Not enough ore";
  const i = at(x, y), v = s.t[i];
  if (tool === 3) {
    if (s.g[i]) return '';
    if (v === METAL) return "Can't drill bedrock";
    if (v !== WOOD && v !== BLOCK && v !== ORE) return "Nothing to drill";
    return s.teams.some(k => (k.box[0] === x && k.box[1] + 1 === y) || (k.from[0] === x && k.from[1] + 1 === y)) ? "Start or goal floor" : '';
  }
  if (near(s, x, y)) return "Too close to a start or goal";
  if (solidT(v) || s.g[i]) return "Already blocked";
  if (v === SHALLOW) return "Can't build on water";
  if (v === ASH) return "Can't build on ash";
  if (tool === 0) {
    for (const m of s.toys) if ((m.x === x && m.y === y) || (m.px === x && m.py === y)) return "A cadet is there";
    return '';
  }
  if (v === DEEP) return "Deep water";
  if (!solid(s, x, y + 1)) return "Needs a floor";
  return '';
}
function apply(s, p, tool, x, y) {
  if (s.over || check(s, p, tool, x, y)) return false;
  const i = at(x, y);
  s.energy[p] -= TOOLS[tool].cost; s.spent += TOOLS[tool].cost;
  if (tool === 3) {
    if (s.g[i]) s.g[i] = 0;
    else { if (s.t[i] === ORE) { s.energy[p] = s.mode === 'versus' ? Math.min(MAXE, s.energy[p] + ORE_GAIN) : s.energy[p] + ORE_GAIN; if (s.ev) s.ev.push({ k: 'ore', x, y }); } s.t[i] = EMPTY; if (y > 0) s.g[at(x, y - 1)] = 0; }
    s.exp[i] = 0;
  } else {
    if (tool === 0) s.t[i] = BLOCK; else s.g[i] = tool;
    s.exp[i] = s.mode === 'versus' ? s.tick + 20 * TPS : 0;
  }
  if (s.ev) s.ev.push({ k: 'use', tool, x, y, p });
  return true;
}
function draft(s, x, y) { // (x,y)가 바람 기둥 안인지: 바닥의 선풍기까지 거리, 아니면 -1
  for (let d = 0; d <= FAN_UP; d++) {
    if (y + d >= H || solidT(s.t[at(x, y + d)])) return -1;
    if (s.g[at(x, y + d)] === FAN) return d;
  }
  return -1;
}
function lit(s, x, y) {
  for (let j = Math.max(0, y - LIGHT); j <= Math.min(H - 1, y + LIGHT); j++) for (let i = Math.max(0, x - LIGHT); i <= Math.min(W - 1, x + LIGHT); i++) if (s.g[at(i, j)] === TOWER) return true;
  return false;
}
function go(m, x, y, a) { m.px = m.x; m.py = m.y; m.x = x; m.y = y; m.a = a; m.d = m.c = DUR[a]; }
function gone(s, m, why) { m.dead = true; s.lost++; if (s.ev) s.ev.push({ k: 'lost', x: m.x, y: m.y, team: m.team, why }); }
const k2f = (s, m) => s.teams[m.team].f;
function decide(s, m) {
  const x = m.x, y = m.y, i = at(x, y);
  if (y >= H) return gone(s, m, 'fall');
  for (let b = 0; b < s.teams.length; b++) {
    const k = s.teams[b];
    if (k.box[0] === x && k.box[1] === y && (s.mode === 'versus' || b === m.team)) {
      m.dead = true; s.saved++;
      const steal = s.mode === 'versus' && b !== m.team, pt = steal && !(FAC[k2f(s, m)].heavy && s.stolen[b] % 2 === 0) ? 2 : 1;
      s.score[b] += pt; if (steal) s.stolen[b]++;
      if (s.mode === 'versus') s.energy[b] = Math.min(MAXE, s.energy[b] + (FAC[s.teams[b].f].swim ? 2 : 1));
      if (s.ev) s.ev.push({ k: 'home', x, y, team: m.team, box: b, pt });
      return;
    }
  }
  const F = FAC[s.teams[m.team].f];
  if (s.t[i] === DEEP) return gone(s, m, 'deep');
  if (s.t[i] === ASH && !lit(s, x, y)) { if (++m.ash > F.ash) return gone(s, m, 'ash'); } else m.ash = 0;
  if (m.j >= 0) { // 용수철로 나는 중
    const nx = x + m.dir, ny = y + JUMP[m.j];
    if (solid(s, x, y + 1) && m.j > 0) { m.j = -1; m.fell = 0; }
    else if (!solid(s, nx, ny) && ny < H) { m.j = m.j + 1 > 3 ? -1 : m.j + 1; m.fell = 0; return go(m, nx, ny, 'jump'); }
    else { m.j = -1; m.dir = -m.dir; }
  }
  const floor = solid(s, x, y + 1), g = s.g[i];
  if (floor && m.fell) {
    const hard = m.fell >= F.fatal && g !== CUSHION; m.fell = 0;
    if (hard) return gone(s, m, 'hit');
    if (s.ev && g === CUSHION) s.ev.push({ k: 'puff', x, y });
  }
  if (floor && g === SIGN_L) m.dir = -1;
  if (floor && g === SIGN_R) m.dir = 1;
  if (floor && g === SPRING) {
    if (!solid(s, x + m.dir, y - 1) && !solid(s, x, y - 1)) {
      m.j = 1; if (s.ev) s.ev.push({ k: 'boing', x, y }); return go(m, x + m.dir, y - 1, 'jump');
    }
  }
  const d = draft(s, x, y);
  if (d >= 0) {
    m.fell = 0;
    if (d > 0 && !solid(s, x + m.dir, y) && solid(s, x + m.dir, y + 1)) return go(m, x + m.dir, y, 'walk');
    if (d < FAN_UP && !solid(s, x, y - 1)) return go(m, x, y - 1, 'rise');
    if (!floor) {
      if (!solid(s, x + m.dir, y)) return go(m, x + m.dir, y, 'walk');
      m.dir = -m.dir; return go(m, x, y, 'turn');
    }
  } else if (!floor) { m.fell++; return go(m, x, y + 1, 'fall'); }
  const nx = x + m.dir;
  if (!solid(s, nx, y)) { go(m, nx, y, 'walk'); if (!F.swim && (s.t[i] === SHALLOW || s.t[at(nx, y)] === SHALLOW)) m.d = m.c = WADE; return; }
  if (!solid(s, nx, y - 1) && !solid(s, x, y - 1)) return go(m, nx, y - 1, 'climb');
  m.dir = -m.dir; go(m, x, y, 'turn');
}
function step(s) {
  if (s.over) return;
  s.tick++;
  if (s.tick >= s.first && (s.tick - s.first) % s.every === 0) s.teams.forEach((k, n) => {
    if (!k.left) return;
    k.left--; s.toys.push({ id: s.nid++, team: n, x: k.from[0], y: k.from[1], px: k.from[0], py: k.from[1], dir: k.dir, a: 'turn', d: 8, c: 8, j: -1, fell: 0, ash: 0, dead: false });
    if (s.ev) s.ev.push({ k: 'out', x: k.from[0], y: k.from[1], team: n });
  });
  if (s.mode === 'versus') {
    if (s.tick % 45 === 0) for (const p of [0, 1]) s.energy[p] = Math.min(MAXE, s.energy[p] + 1);
    if (s.tick % 15 === 0) for (let i = 0; i < W * H; i++) if (s.exp[i] && s.exp[i] <= s.tick) {
      s.exp[i] = 0;
      if (s.g[i]) s.g[i] = 0;
      else if (s.t[i] === BLOCK) { s.t[i] = EMPTY; if (i >= W && s.g[i - W]) { s.g[i - W] = 0; s.exp[i - W] = 0; } }
    }
  }
  let dead = false;
  for (const m of s.toys) { if (--m.c <= 0) decide(s, m); dead = dead || m.dead; }
  if (dead) s.toys = s.toys.filter(m => !m.dead);
  const wait = s.teams.reduce((a, k) => a + k.left, 0), live = wait + s.toys.length;
  if (s.mode === 'versus') {
    if (s.tick >= s.limit || !live) { s.over = true; s.win = s.score[0] === s.score[1] ? 2 : s.score[0] > s.score[1] ? 0 : 1; }
  } else if (s.tick >= s.limit || !live || s.saved + live < s.need) { s.over = true; s.win = s.saved >= s.need ? 1 : 0; }
}
function hash(s) {
  let h = s.tick | 0; const f = v => { h = Math.imul(h ^ v, 16777619) >>> 0; };
  for (const m of s.toys) { f(m.id); f(m.x); f(m.y); f(m.dir + 2); f(m.c); }
  for (let i = 0; i < W * H; i++) f(s.t[i] * 8 + s.g[i]);
  f(s.energy[0]); f(s.energy[1]); f(s.score[0]); f(s.score[1]); f(s.saved); return h;
}
root.Sim = { W, H, TPS, EMPTY, WOOD, METAL, BLOCK, DEEP, SHALLOW, ASH, ORE, TOWER, LIGHT, FAC, lit, SPRING, CUSHION, SIGN_L, SIGN_R, FAN, FAN_UP, MAXE, TOOLS, at, create, clone, solid, solidT, check, canUse, apply, step, hash, draft };
})(typeof window === 'undefined' ? globalThis : window);
