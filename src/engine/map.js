// map.js — 타일, 점유, 경로탐색(A*), 시야선, 공간 해시, 시야(안개), 기본 맵 생성기
RTS.tile = (G, x, y) => (x < 0 || y < 0 || x >= G.w || y >= G.h ? 1 : G.tiles[y * G.w + x]);
RTS.walkable = (G, x, y) => {
  if (x < 0 || y < 0 || x >= G.w || y >= G.h) return false;
  const i = y * G.w + x;
  return (RTS.MV === 2 ? RTS.amphiPass : RTS.MV ? RTS.navalPass : RTS.terrainPass)[G.tiles[i]] && !G._occ[i];
};
RTS.terrainPass = [true, false, true, false, false, true]; // 0 땅, 1 암벽, 2 모래, 3 고지대 절벽(지나갈 수 없음), 4 깊은 물(배만), 5 얕은 물(지상은 느리게, 배도 다님)
// 물(2026-12, water.js): 배(def.naval)를 움직이는 동안만 RTS.MV = 1로 두고 navalPass로 통행을 판정한다. 길 찾기·빈칸 찾기·위치 고치기가 모두 walkable을 거치므로 함께 바뀐다.
RTS.navalPass = [false, false, false, false, true, true];
RTS.amphiPass = [true, false, true, false, true, true]; // 수륙양용(def.hover, 호버크래프트 2026-12-06): 땅·모래·깊은 물·얕은 물 모두. RTS.MV = 2
RTS.MV = 0;
RTS.mvOf = d => (d && d.hover ? 2 : d && d.naval ? 1 : 0);
RTS.asMv = (d, fn) => { const o = RTS.MV; RTS.MV = RTS.mvOf(d); try { return fn(); } finally { RTS.MV = o; } };
// 고지대: G.elev[i] = 높이 단계×4. 경사로 칸은 아래 단계×4 + 0~4(위로 갈수록 큼). 4 미만이면 게임 판정에서 아래 단계로 본다.
// 높이가 없는 맵(G.elev 없음)은 모두 0단계다. 공중 유닛은 높이 규칙을 받지 않는다.
RTS.lvl = (G, x, y) => { if (!G.elev) return 0; const xi = x | 0, yi = y | 0; return xi < 0 || yi < 0 || xi >= G.w || yi >= G.h ? 0 : G.elev[yi * G.w + xi] >> 2; };
RTS.lvlOf = (G, e) => (RTS.defs.entities[e.def].air ? 99 : RTS.lvl(G, e.x, e.y));
RTS.UPHILL = .75; // 낮은 곳에서 높은 곳의 지상 대상을 쏘면 피해 ×0.75

RTS.rectOf = e => { const s = RTS.defs.entities[e.def].size; return { x0: e.x - s[0] / 2, y0: e.y - s[1] / 2, w: s[0], h: s[1] }; };
RTS.occupy = function (G, e, val) {
  const r = RTS.rectOf(e);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const tx = Math.round(r.x0) + x, ty = Math.round(r.y0) + y;
    if (tx >= 0 && ty >= 0 && tx < G.w && ty < G.h) G._occ[ty * G.w + tx] = val;
  }
};

// 가장 가까운 통행 가능 타일 (나선 탐색)
RTS.nearestFree = function (G, x, y, maxR = 12) {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (RTS.walkable(G, cx, cy)) return { x, y };
  for (let r = 1; r <= maxR; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !RTS.walkable(G, cx + dx, cy + dy)) continue;
      const d = (cx + dx + .5 - x) ** 2 + (cy + dy + .5 - y) ** 2;
      if (d < bd) { bd = d; best = { x: cx + dx + .5, y: cy + dy + .5 }; }
    }
    if (best) return best;
  }
  return { x, y };
};

// 갇힌 곳 판정: (x,y) 칸에서 4방향으로 이어진 빈칸이 lim개보다 적으면 갇힌 곳(건물과 지형 사이 등)이다.
// 갇혔으면 true. 막힌 칸이면 false(그 경우는 fixPos·nearestFree가 처리한다)
const PK = { n: 0 };
RTS.pocketAt = function (G, x, y, lim = 30) {
  if (!RTS.walkable(G, x, y)) return false;
  const W = G.w, N = W * G.h; if (PK.n !== N) { PK.n = N; PK.m = new Int32Array(N); PK.q = new Int32Array(N); PK.g = 0; }
  const g = ++PK.g, M = PK.m, Q = PK.q; let h = 0, t = 0; const s = y * W + x; M[s] = g; Q[t++] = s;
  while (h < t) { if (t >= lim) return false; const i = Q[h++], cx = i % W, cy = (i / W) | 0;
    for (let k = 0; k < 4; k++) { const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (!RTS.walkable(G, nx, ny)) continue; const j = ny * W + nx; if (M[j] === g) continue; M[j] = g; Q[t++] = j; } }
  return true;
};
// 갇히지 않은 가장 가까운 빈칸. 유닛을 내보내거나 새로 놓을 때 쓴다
RTS.openSpot = function (G, x, y, maxR = 14) {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (RTS.walkable(G, cx, cy) && !RTS.pocketAt(G, cx, cy)) return { x, y };
  for (let r = 1; r <= maxR; r++) { const ring = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !RTS.walkable(G, cx + dx, cy + dy)) continue;
      ring.push([(cx + dx + .5 - x) ** 2 + (cy + dy + .5 - y) ** 2, cx + dx, cy + dy]); }
    ring.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
    for (const [, tx, ty] of ring) if (!RTS.pocketAt(G, tx, ty)) return { x: tx + .5, y: ty + .5 }; }
  return RTS.nearestFree(G, x, y, maxR);
};
// 지상 유닛이 갇힌 곳에 있으면 가까운 열린 곳으로 옮긴다. 옮겼으면 true
RTS.unpocket = function (G, u) { const d = RTS.defs.entities[u.def]; if (d.naval || d.hover) return false; // 배는 갇힘 판정을 하지 않는다(물길은 좁아도 된다)
  if (d.kind !== 'unit' || d.air || d.immobile || u.inside || u.dead || !RTS.pocketAt(G, u.x | 0, u.y | 0)) return false;
  const f = RTS.openSpot(G, u.x, u.y); if (RTS.pocketAt(G, f.x | 0, f.y | 0)) return false;
  u.x = u.px = f.x; u.y = u.py = f.y; u.stuck = 0; u.stuckN = 0; if (u.dest) u.needPath = true; return true; };

// 길을 막는 자리(2027-01): 일꾼이 새로 지을 건물을 (tx,ty,w,h)에 놓으면 길이 막히거나 입구가 좁아지는지. 막으면 까닭 글, 괜찮으면 null
//   ① 경사로와 그 둘레 2칸 ② 지형 사이 좁은 입구: 지형만 보고, 건물 둘레 2칸까지 막혔다고 쳤을 때 양쪽이 끊기는 곳(곁에 3칸 넓이가 남아야 한다)
//   ③ 지금 있는 건물까지 보고, 놓으면 양쪽이 끊기는 곳(끊긴 쪽이 30칸 이상). 30칸보다 작은 틈은 유닛을 꺼내 주므로(unpocket) 막지 않는다
RTS.PLACE = { ramp: 2, gap: 2, room: 40, pocket: 30, steps: 42 };
const PB = { n: 0 };
function splits(G, x0, y0, x1, y1, open, room) { // 네모 [x0,x1)×[y0,y1)을 막으면, 그 안을 거쳐 이어져 있던 둘레 칸들이 서로 끊기는가
  const W = G.w, N = W * G.h; if (PB.n !== N) { PB.n = N; PB.m = new Int32Array(N); PB.q = new Int32Array(N); PB.d = new Int32Array(N); PB.g = 0; }
  const M = PB.m, Q = PB.q, S = PB.d, inBox = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1, ok = (x, y) => x >= 0 && y >= 0 && x < W && y < G.h && open(y * W + x);
  // 네모 안 칸들을 이어진 덩이로 나누고, 덩이마다 맞닿은 바깥 칸을 모은다
  const done = new Set();
  for (let by = y0; by < y1; by++) for (let bx = x0; bx < x1; bx++) { const s0 = by * W + bx; if (done.has(s0) || !ok(bx, by)) continue; const box = [s0], edge = []; done.add(s0);
    for (let h = 0; h < box.length; h++) { const cx = box[h] % W, cy = (box[h] / W) | 0;
      for (let k = 0; k < 4; k++) { const nx = cx + (k === 0) - (k === 1), ny = cy + (k === 2) - (k === 3); if (!ok(nx, ny)) continue; const j = ny * W + nx; if (inBox(nx, ny)) { if (!done.has(j)) { done.add(j); box.push(j); } } else if (!edge.includes(j)) edge.push(j); } }
    // 바깥 칸에서 네모를 밟지 않고 번져 간다. 첫 덩이에 닿지 않는 넓은 곳이 또 있으면 끊긴 것
    const sizes = [], g0 = PB.g + 1; let big = 0;
    for (const e of edge) { if (M[e] >= g0) continue; const g = ++PB.g; let h = 0, t = 0; M[e] = g; S[e] = 0; Q[t++] = e;
      while (h < t) { const i = Q[h++], cx = i % W, cy = (i / W) | 0; if (S[i] >= RTS.PLACE.steps) continue;
        for (let k = 0; k < 4; k++) { const nx = cx + (k === 0) - (k === 1), ny = cy + (k === 2) - (k === 3); if (inBox(nx, ny) || !ok(nx, ny)) continue; const j = ny * W + nx; if (M[j] >= g0) continue; M[j] = g; S[j] = S[i] + 1; Q[t++] = j; } }
      sizes.push(t); if (t >= room) big++; }
    if (big > 1) return true; }
  return false; }
RTS.placeBlock = function (G, defId, tx, ty) { const d = RTS.defs.entities[defId]; if (!d.size || d.placeOn) return null; const [w, h] = d.size, K = RTS.PLACE, W = G.w, T = RTS.terrainPass;
  if (G.elev) for (let y = ty - K.ramp; y < ty + h + K.ramp; y++) for (let x = tx - K.ramp; x < tx + w + K.ramp; x++) if (x >= 0 && y >= 0 && x < W && y < G.h && (G.elev[y * W + x] & 3)) return '경사로 입구에는 건설할 수 없습니다';
  if (RTS.hidUnder && RTS.hidUnder(G, tx, ty, w, h)) return '땅 밑이 비어 있는지 지을 수 없습니다. 무언가 있는 걸까?';
  if (!d.coast && splits(G, tx - K.gap, ty - K.gap, tx + w + K.gap, ty + h + K.gap, i => T[G.tiles[i]], K.room)) return '좁은 입구에는 건설할 수 없습니다';
  if (splits(G, tx, ty, tx + w, ty + h, i => T[G.tiles[i]] && !G._occ[i], K.pocket)) return '길이 막혀 건설할 수 없습니다';
  return null; };

// 건물에 둘러싸여 나갈 수 없는 넓은 곳(30칸 이상 400칸 미만)에서 꺼내기: 길을 못 찾은 유닛만 부른다. 지형으로 이어진 쪽으로만 나가므로 절벽·물을 건너지 않는다
RTS.walledOut = function (G, u) { const W = G.w, LIM = 400, T = RTS.terrainPass, s = (u.y | 0) * W + (u.x | 0), K = [1, -1, W, -W], at = i => i >= 0 && i < W * G.h; if (RTS.MV || !RTS.walkable(G, u.x | 0, u.y | 0)) return false;
  const inn = new Set([s]), q = [s]; for (let h = 0; h < q.length; h++) { if (q.length >= LIM) return false; for (const k of K) { const j = q[h] + k; if (!at(j) || inn.has(j) || Math.abs(j % W - q[h] % W) > 1 || !RTS.walkable(G, j % W, (j / W) | 0)) continue; inn.add(j); q.push(j); } }
  const far = new Set([s]), p = [s]; for (let h = 0; h < p.length && p.length < 1600; h++) { const i = p[h]; if (!inn.has(i) && !G._occ[i] && !RTS.pocketAt(G, i % W, (i / W) | 0, LIM)) { u.x = u.px = i % W + .5; u.y = u.py = ((i / W) | 0) + .5; u.stuck = u.stuckN = 0; u.unreach = null; return true; }
    for (const k of K) { const j = i + k; if (!at(j) || far.has(j) || Math.abs(j % W - i % W) > 1 || !T[G.tiles[j]]) continue; far.add(j); p.push(j); } }
  return false; };

RTS.lineClear = function (G, x0, y0, x1, y1, r = .32) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  if (len < .01) return true;
  const n = Math.ceil(len / .25), px = -dy / len * r, py = dx / len * r;
  for (let i = 1; i <= n; i++) {
    const x = x0 + dx * i / n, y = y0 + dy * i / n;
    if (!RTS.walkable(G, Math.floor(x + px), Math.floor(y + py)) || !RTS.walkable(G, Math.floor(x - px), Math.floor(y - py))) return false;
  }
  return true;
};

// 이진 힙 A*. goal = {x,y} 또는 {x0,y0,x1,y1} 타일 사각형
const AS = { size: 0 };
function asInit(n) { if (AS.size === n) return; AS.size = n; AS.g = new Float32Array(n); AS.from = new Int32Array(n); AS.stamp = new Int32Array(n); AS.closed = new Int32Array(n); AS.gen = 0; }
RTS.PATH = { tick: 9000, cells: 0 }; // tick: 한 틱에 길 찾기로 훑는 칸 수, cells: 지금까지 훑은 칸 수(차이만 쓴다)
RTS.findPath = function (G, sx, sy, goal) {
  const w = G.w, n = w * G.h; asInit(n);
  const gen = ++AS.gen, start = Math.floor(sy) * w + Math.floor(sx);
  const rect = goal.x0 !== undefined;
  if (!rect && !RTS.walkable(G, Math.floor(goal.x), Math.floor(goal.y))) { const q = RTS.nearestFree(G, goal.x, goal.y, 6); if (RTS.walkable(G, Math.floor(q.x), Math.floor(q.y))) goal = q; } // 막힌 칸이 목표면 가까운 빈칸으로(헛된 전체 탐색 방지)
  const gx = rect ? (goal.x0 + goal.x1) / 2 : Math.floor(goal.x), gy = rect ? (goal.y0 + goal.y1) / 2 : Math.floor(goal.y);
  const H = (x, y) => { const a = Math.abs(x - gx), b = Math.abs(y - gy); return (a + b) + (1.414 - 2) * Math.min(a, b); };
  const isGoal = (x, y) => rect ? (x >= goal.x0 && x <= goal.x1 && y >= goal.y0 && y <= goal.y1) : (x === gx && y === gy);
  // 이진 힙: 형식 배열에 직접 넣고 빼며 배열을 새로 만들지 않는다(구조 분해 교환은 느리다)
  if (!AS.hi || AS.hi.length < n * 8) { AS.hi = new Int32Array(n * 8); AS.hf = new Float64Array(n * 8); }
  const HI = AS.hi, HF = AS.hf; let hn = 0;
  const push = (i, p) => { if (hn >= HI.length) return; let c = hn++; while (c > 0) { const q = (c - 1) >> 1; if (HF[q] <= p) break; HI[c] = HI[q]; HF[c] = HF[q]; c = q; } HI[c] = i; HF[c] = p; };
  const pop = () => { const top = HI[0], li = HI[--hn], lf = HF[hn]; let c = 0;
    if (hn > 0) { for (;;) { const l = 2 * c + 1, r = l + 1; let m = -1, mf = lf; if (l < hn && HF[l] < mf) { m = l; mf = HF[l]; } if (r < hn && HF[r] < mf) { m = r; mf = HF[r]; } if (m < 0) break; HI[c] = HI[m]; HF[c] = HF[m]; c = m; }
      HI[c] = li; HF[c] = lf; }
    return top; };
  AS.g[start] = 0; AS.stamp[start] = gen; AS.from[start] = -1; push(start, 0);
  let best = start, bestH = 1e9, found = -1, visited = 0;
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  while (hn > 0 && visited < Math.max(7000, n * 1.6)) { // 큰 맵은 탐색 한도를 넓힌다(본진 입구가 반대쪽이라 돌아가는 긴 경로는 맵 전체를 훑는다)
    const cur = pop();
    if (AS.closed[cur] === gen) continue; AS.closed[cur] = gen; visited++;
    const cx = cur % w, cy = (cur / w) | 0;
    if (isGoal(cx, cy)) { found = cur; break; }
    const h = H(cx, cy); if (h < bestH) { bestH = h; best = cur; }
    for (let d = 0; d < 8; d++) {
      const nx = cx + DX[d], ny = cy + DY[d];
      if (!RTS.walkable(G, nx, ny)) continue;
      if (d >= 4 && (!RTS.walkable(G, nx, cy) || !RTS.walkable(G, cx, ny))) continue; // 모서리 끼기 금지
      const ni = ny * w + nx, cost = AS.g[cur] + (d >= 4 ? 1.414 : 1);
      if (AS.stamp[ni] !== gen || cost < AS.g[ni]) { AS.stamp[ni] = gen; AS.g[ni] = cost; AS.from[ni] = cur; AS.closed[ni] = 0; push(ni, cost + H(nx, ny) * 1.02); }
    }
  }
  RTS.PATH.cells += visited; // 훑은 칸 수(sim.js가 틱마다 나눠 쓰는 데 쓴다)
  const end = found >= 0 ? found : best, pts = [];
  for (let c = end; c !== -1; c = AS.from[c]) pts.push([c % w + .5, ((c / w) | 0) + .5]);
  pts.reverse();
  if (found >= 0 && !rect) pts[pts.length - 1] = [goal.x, goal.y];
  const out = []; let ax = sx, ay = sy, i = 0; // 끈 당기기 평활화
  while (i < pts.length) {
    let j = Math.min(pts.length - 1, i + 40); // 앞쪽 40칸까지만 본다(긴 경로에서 계산량이 제곱으로 늘지 않게)
    while (j > i && !RTS.lineClear(G, ax, ay, pts[j][0], pts[j][1])) j--;
    out.push(pts[j]); ax = pts[j][0]; ay = pts[j][1]; i = j + 1;
  }
  return out;
};

// 공간 해시 — 매 틱 재구성. 저장되지 않는다.
RTS.rebuildGrid = function (G) {
  for (const c of G._grid) c.length = 0;
  for (const e of G.ents) { if (e.dead || e.team === -1 || e.inside) continue; G._grid[(Math.min(G._rows - 1, e.y >> 2)) * G._cols + Math.min(G._cols - 1, e.x >> 2)].push(e); }
};
RTS.query = function (G, x, y, r, fn) {
  const pad = r + 3, x0 = Math.max(0, (x - pad) >> 2), x1 = Math.min(G._cols - 1, (x + pad) >> 2), y0 = Math.max(0, (y - pad) >> 2), y1 = Math.min(G._rows - 1, (y + pad) >> 2);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const c = G._grid[cy * G._cols + cx]; for (let i = 0; i < c.length; i++) fn(c[i]); }
};

// 시야: 8틱마다 사람 팀만 계산. vis=현재 보임, seen=한 번이라도 봄
RTS.updateFog = function (G, force) {
  if (G.nofog || (!force && G.tick % 8)) return;
  for (const t of G.teams) {
    if (t.ai || t.npc) continue;
    if (t.reveal) { if (!t.vis[0] || force) { t.vis.fill(1); t.seen.fill(1); } continue; } // 핸디캡: 이 팀만 맵 전체 공개
    t.vis.fill(0); const tribeEyes = RTS.tribeAlly && RTS.tribeAlly(G, t.id); // 잿빛 부족 동맹이면 부족 시야를 공유한다
    for (const e of G.ents) {
      if ((e.team !== t.id && !(tribeEyes && e.team === RTS.TRIBE) && !(G.coop && e.team >= 0 && RTS.ally(G, t.id, e.team))) || e.dead) continue; // 협동: 동료 시야 공유
      // 고지대: 지상 유닛·건물은 자기보다 높은 단계를 보지 못하고, 높은 곳에 있으면 단계당 시야 +1
      const EL = G.elev, ul = EL ? RTS.lvlOf(G, e) : 99, r = (RTS.defs.entities[e.def].sight || 8) + (ul < 99 ? ul : 0), cx = e.x | 0, cy = e.y | 0, R = r * r;
      for (let y = Math.max(0, cy - r); y <= Math.min(G.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(G.w - 1, cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= R) { const i = y * G.w + x; if (EL && (EL[i] >> 2) > ul) continue; t.vis[i] = 1; t.seen[i] = 1; }
      }
    }
  }
};
RTS.visibleTo = (G, teamId, x, y) => { const t = G.teams[teamId]; return G.nofog || !t || !!t.vis[(y | 0) * G.w + (x | 0)]; };

// 기본 맵 생성기: 데이터(암벽 원/선, 기지 위치)만 받아 180도 회전 대칭으로 찍는다.
RTS.defs.mapgens.symmetric = function (spec, G) {
  const w = spec.w, h = spec.h, tiles = new Array(w * h).fill(0);
  const rng = () => RTS.rand(G);
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) { tiles[y * w + x] = v; tiles[(h - 1 - y) * w + (w - 1 - x)] = v; } };
  const disc = (cx, cy, r, v) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, v); };
  const line = (a, b, c, d, t, v) => { const n = Math.ceil(Math.hypot(c - a, d - b)); for (let i = 0; i <= n; i++) disc(a + (c - a) * i / n, b + (d - b) * i / n, t + (v === 1 ? rng() * .9 : 0), v); };
  for (const [x, y, r] of spec.sand || []) disc(x, y, r, 2);
  for (const [x, y, r] of spec.rocks || []) { disc(x, y, r, 1); for (let i = 0; i < 6; i++) { const a = rng() * 6.28; disc(x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8, r * .45, 1); } }
  for (const [a, b, c, d, t] of spec.walls || []) line(a, b, c, d, t, 1);
  const half = spec.bases;
  for (const b of half) disc(b.x, b.y, 10, 0);
  for (const [a, b, c, d, t] of spec.lanes || []) line(a, b, c, d, t, 0);
  for (const [x, y, r, v] of spec.swamp || []) { disc(x, y, r, v); for (let i = 0; i < 5; i++) { const a = i * 1.26 + rng(); disc(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75, r * (.35 + rng() * .25), v); } } // 늪: 얕은 물 5·깊은 물 4(story/wild)
  for (const [x, y] of (spec.secret || {}).at || []) disc(x + .5, y + .5, 2.6, 0); // 숨은 상점 후보 자리(hidden.js)
  for (let x = 0; x < w; x++) { set(x, 0, 1); }
  for (let y = 0; y < h; y++) { set(0, y, 1); }
  const nodes = [], bases = [], sites = [], posts = [];
  for (const [x, y] of spec.posts || []) { disc(x, y, 3.5, 0); posts.push({ x, y }); posts.push({ x: w - x, y: h - y }); }
  for (const [x, y] of spec.sites || []) { disc(x, y, 3.5, 0); sites.push({ x, y }); sites.push({ x: w - x, y: h - y }); }
  let tribe = null; // 잿빛 부족 회당 자리: 대칭 중심선 위. 둘레를 비우고 필요하면 둑길(tribeLanes)을 낸다
  if (spec.tribe) { for (const [a, b, c, d, t] of spec.tribeLanes || []) line(a, b, c, d, t, 0); disc(spec.tribe[0], spec.tribe[1], 6.5, 0); tribe = { x: spec.tribe[0], y: spec.tribe[1] }; }
  const elev = spec.highs ? RTS.raiseHighs(spec, w, h, tiles, rng) : null;
  const cx = w / 2, cy = h / 2;
  half.forEach((b, i) => {
    const dir = b.dir !== undefined ? b.dir : Math.atan2(b.y - cy, b.x - cx);
    // spawn: 시작 위치 후보(맞은편도 후보). 후보는 광맥 8·분출구 2를 갖는다. 실제 시작 자리는 RTS.pickStarts가 고른다
    const sp = b.spawn || b.start !== undefined;
    bases.push({ x: b.x, y: b.y, start: b.start, spawn: sp || undefined }); bases.push({ x: w - b.x, y: h - b.y, start: b.start !== undefined ? 1 : undefined, spawn: sp || undefined });
    const add = (def, tx, ty, fw, fh) => { nodes.push({ def, tx, ty }); nodes.push({ def, tx: w - tx - fw, ty: h - ty - fh }); };
    const ore = (b.spawn ? 0 : b.ore) || 8;
    for (let k = 0; k < ore; k++) { const a = dir + (k - (ore - 1) / 2) * .36, d = 6.6 + (k % 2) * .9; add('ore_node', Math.round(b.x + Math.cos(a) * d - 1), Math.round(b.y + Math.sin(a) * d - .5), 2, 1); }
    add('vent', Math.round(b.x + Math.cos(dir + 2.05) * 7.5 - 1), Math.round(b.y + Math.sin(dir + 2.05) * 7.5 - 1), 2, 2);
    if (!b.oneVent || b.spawn) add('vent', Math.round(b.x + Math.cos(dir - 2.05) * 7.5 - 1), Math.round(b.y + Math.sin(dir - 2.05) * 7.5 - 1), 2, 2);
  });
  return { w, h, tiles, bases, nodes, sites, posts, tribe, elev };
};
// 캠페인 전용 맵 생성기: 대칭 없이 데이터 그대로 찍는다. bases는 순서대로 G.bases가 되고(미션이 starts로 팀마다 고른다),
// ore(광맥 수, 기본 8)·vents(분출구 수, 기본 2)·dir(자원 방향, 기본 맵 가운데 반대쪽). sites·posts도 대칭 복제하지 않는다.
// tribe: [x, y]면 잿빛 부족 회당을 그 자리에 고정한다.
RTS.defs.mapgens.free = function (spec, G) {
  const w = spec.w, h = spec.h, tiles = new Array(w * h).fill(0), rng = () => RTS.rand(G);
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) tiles[y * w + x] = v; };
  const disc = (cx, cy, r, v) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, v); };
  const line = (a, b, c, d, t, v) => { const n = Math.ceil(Math.hypot(c - a, d - b)) || 1; for (let i = 0; i <= n; i++) disc(a + (c - a) * i / n, b + (d - b) * i / n, t + (v === 1 ? rng() * .9 : 0), v); };
  if (spec.grid) RTS.gridTiles(spec, tiles); // 글자 그림(미로·물 맵): 한 글자 = cell×cell 칸
  for (const [x, y, r] of spec.sand || []) disc(x, y, r, 2);
  for (const [x, y, r] of spec.rocks || []) { disc(x, y, r, 1); for (let i = 0; i < 6; i++) { const a = rng() * 6.28; disc(x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8, r * .45, 1); } }
  for (const [a, b, c, d, t] of spec.walls || []) line(a, b, c, d, t, 1);
  // 물(2026-12): 깊은 물 원 · 강(rivers: 선) · 얕은 물(shallow: 원, fords: 선). 물가가 반듯한 원·네모로 보이지 않게 노이즈로 흔든다(organic, 2026-12-06).
  //   흔들면 좁은 여울이 끊길 수 있으므로, 흔들지 않은 판(ref)에서 이어져 있던 곳은 흔든 판에서도 이어지게 고친다(RTS.keepLinks).
  const hasWater = spec.grid ? /[~,]/.test(spec.grid.join('')) : !!((spec.water || []).length || (spec.rivers || []).length || (spec.shallow || []).length || (spec.fords || []).length);
  const organic = hasWater && spec.organic !== false, N = organic ? RTS.waterNoise(w, h, rng, spec.cell || 4) : null;
  const pre = organic ? tiles.slice() : null;
  const rest = (T, wob) => { const S = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) T[y * w + x] = v; };
    const D = (cx, cy, r, v, amp) => { const a = wob ? amp : 0; for (let y = Math.floor(cy - r - a); y <= cy + r + a; y++) for (let x = Math.floor(cx - r - a); x <= cx + r + a; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const rr = r + (a ? a * N.n[y * w + x] : 0); if ((x - cx) ** 2 + (y - cy) ** 2 <= rr * rr) S(x, y, v); } };
    const Ln = (a, b, c, d, t, v, amp) => { const n = Math.ceil(Math.hypot(c - a, d - b)) || 1; for (let i = 0; i <= n; i++) D(a + (c - a) * i / n, b + (d - b) * i / n, t, v, amp); };
    if (wob && spec.grid) RTS.warpGrid(spec, T, pre, N);
    for (const [x, y, r] of spec.water || []) D(x, y, r, 4, Math.min(2.6, r * .3));
    for (const [a, b, c, d, t] of spec.rivers || []) Ln(a, b, c, d, t, 4, Math.min(1.6, t * .45));
    for (const [x, y, r] of spec.shallow || []) D(x, y, r, 5, Math.min(2.2, r * .3));
    for (const [a, b, c, d, t] of spec.fords || []) Ln(a, b, c, d, t, 5, Math.min(1.2, t * .4));
    for (const [x, y, r] of spec.reefs || []) D(x, y, r, 1, Math.min(1, r * .4)); // 물속 암초(지나갈 수 없음)
    for (const b of spec.bases) D(b.x, b.y, b.clear === undefined ? 10 : b.clear, 0, 0);
    for (const [a, b, c, d, t] of spec.lanes || []) Ln(a, b, c, d, t, 0, 0);
    for (const [x, y, r] of spec.clear || []) D(x, y, r, 0, 0); // 미션 지점 둘레 비우기
    if (spec.beach !== false) RTS.beachRim(w, h, T); // 깊은 물 둘레의 땅 한 칸은 얕은 물(물가)
    for (let x = 0; x < w; x++) { S(x, 0, 1); S(x, h - 1, 1); } for (let y = 0; y < h; y++) { S(0, y, 1); S(w - 1, y, 1); } };
  if (organic) { const ref = pre.slice(); rest(ref, false); rest(tiles, true); RTS.keepLinks(w, h, ref, tiles); } else rest(tiles, false);
  const elev = spec.highs ? RTS.raiseHighs(spec, w, h, tiles, rng) : null; // 고지대(2026-12, 화산 맵): 대칭 생성기와 같은 규칙(가운데 대칭)
  const nodes = [], bases = [], sites = [], posts = [], cx = w / 2, cy = h / 2;
  for (const [x, y] of spec.posts || []) { disc(x, y, 3.5, 0); posts.push({ x, y }); }
  for (const [x, y] of spec.sites || []) { disc(x, y, 3.5, 0); sites.push({ x, y }); }
  let tribe = null; if (spec.tribe) { disc(spec.tribe[0], spec.tribe[1], 6.5, 0); tribe = { x: spec.tribe[0], y: spec.tribe[1] }; }
  for (const b of spec.bases) {
    const dir = b.dir !== undefined ? b.dir : Math.atan2(b.y - cy, b.x - cx);
    bases.push({ x: b.x, y: b.y });
    const add = (def, tx, ty) => nodes.push({ def, tx, ty }), ore = b.ore === undefined ? 8 : b.ore, vents = b.vents === undefined ? 2 : b.vents;
    for (let k = 0; k < ore; k++) { const a = dir + (k - (ore - 1) / 2) * .36, d = 6.6 + (k % 2) * .9; add('ore_node', Math.round(b.x + Math.cos(a) * d - 1), Math.round(b.y + Math.sin(a) * d - .5)); }
    if (vents > 0) add('vent', Math.round(b.x + Math.cos(dir + 2.05) * 7.5 - 1), Math.round(b.y + Math.sin(dir + 2.05) * 7.5 - 1));
    if (vents > 1) add('vent', Math.round(b.x + Math.cos(dir - 2.05) * 7.5 - 1), Math.round(b.y + Math.sin(dir - 2.05) * 7.5 - 1));
  }
  return { w, h, tiles, bases, nodes, sites, posts, tribe, tribeFixed: !!tribe, elev };
};
// 고지대 만들기(대칭). highs: [x, y, 반경, 단계] 원(가장자리를 노이즈로 흔든다, 뒤에 온 것이 덮는다).
// ramps: [아래쪽 x, y, 위쪽 x, y, 폭] 선분 둘레를 경사로로 만든다. 그 밖에서 단계가 바뀌는 경계의 높은 쪽 한 칸은 절벽(3)이 된다.
RTS.raiseHighs = function (spec, w, h, tiles, rng) {
  const N = w * h, L = new Array(N).fill(0), ramp = new Array(N).fill(-1), rk = new Array(N).fill(0);
  const both = (x, y, fn) => { if (x >= 0 && y >= 0 && x < w && y < h) { fn(y * w + x); fn((h - 1 - y) * w + (w - 1 - x)); } };
  for (const [hx, hy, r, lv] of spec.highs) {
    const p1 = rng() * 6.28, p2 = rng() * 6.28, a1 = .06 + rng() * .05, a2 = .03 + rng() * .04;
    for (let y = Math.floor(hy - r * 1.2); y <= hy + r * 1.2; y++) for (let x = Math.floor(hx - r * 1.2); x <= hx + r * 1.2; x++) {
      const dx = x + .5 - hx, dy = y + .5 - hy, a = Math.atan2(dy, dx), R = r * (1 + a1 * Math.sin(3 * a + p1) + a2 * Math.sin(5 * a + p2));
      if (dx * dx + dy * dy <= R * R) both(x, y, i => { L[i] = lv; });
    }
  }
  const Lat = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : L[Math.floor(y) * w + Math.floor(x)]);
  for (const [ax, ay, bx, by, wd] of spec.ramps || []) {
    // 가장자리가 노이즈로 흔들리므로, 아래쪽 점에서 위쪽 방향으로 걸어가며 실제 경계를 찾아 그 둘레 5칸을 경사로로 만든다
    const ul = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / ul, uy = (by - ay) / ul, lo = Lat(ax, ay);
    let hi = Lat(bx, by); if (hi <= lo) for (let k = ul; k < ul + 8 && hi <= lo; k += .5) hi = Math.max(hi, Lat(ax + ux * k, ay + uy * k));
    let ke = ul; for (let k = 0; k < ul + 8; k += .25) if (Lat(ax + ux * k, ay + uy * k) >= hi) { ke = k; break; }
    const x0 = ax + ux * (ke - 3.5), y0 = ay + uy * (ke - 3.5), x1 = ax + ux * (ke + 1.5), y1 = ay + uy * (ke + 1.5), low = Math.min(lo, hi);
    const vx = x1 - x0, vy = y1 - y0, len = Math.hypot(vx, vy) || 1;
    for (let y = Math.floor(Math.min(y0, y1) - wd - 1); y <= Math.max(y0, y1) + wd + 1; y++) for (let x = Math.floor(Math.min(x0, x1) - wd - 1); x <= Math.max(x0, x1) + wd + 1; x++) {
      const px = x + .5 - x0, py = y + .5 - y0, k = Math.max(0, Math.min(1, (px * vx + py * vy) / (len * len)));
      const up = k, j = y * w + x; // 아래쪽 0 → 위쪽 1
      if (Math.hypot(px - vx * k, py - vy * k) <= wd && x >= 0 && y >= 0 && x < w && y < h) { const q = Math.max(0, Math.min(4, Math.round(up * 4))); ramp[j] = low; rk[j] = q; tiles[j] = 0; const m = (h - 1 - y) * w + (w - 1 - x); ramp[m] = low; rk[m] = q; tiles[m] = 0; }
    }
  }
  const E = new Array(N);
  for (let i = 0; i < N; i++) E[i] = ramp[i] >= 0 ? ramp[i] * 4 + rk[i] : L[i] * 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (ramp[i] >= 0 || !L[i]) continue;
    let cliff = false;
    for (let dy = -1; dy <= 1 && !cliff; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx; if (ramp[j] >= 0 ? ramp[j] + 1 < L[i] : L[j] < L[i]) { cliff = true; break; } }
    if (cliff) tiles[i] = 3; }
  // 경사로 옆면(2027-01): 걸을 수 있는 두 칸의 높이가 2보다 크게 차이 나면(낮은 땅 ↔ 경사로 위쪽, 경사로 아래쪽 ↔ 높은 땅) 경사로가 아닌 칸을 절벽으로 막는다. 경사로 폭은 그대로
  const side = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (ramp[i] < 0 || tiles[i] === 1 || tiles[i] === 3) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (ramp[j] < 0 && Math.abs(E[i] - E[j]) > 2) side.push(j); } }
  for (const j of side) if (tiles[j] !== 1) tiles[j] = 3;
  return E;
};


// ── 물가 노이즈(2026-12-06): 반듯한 원·4칸 네모 물가를 자연스럽게 흔든다. 시드 난수만 쓴다 ──
// n: -1~1(원 반지름 흔들기), dx·dy: 칸 단위 좌표 비틀기(글자 그림 물가). 성긴 격자 두 겹을 부드럽게 보간
RTS.waterNoise = function (w, h, rng, cell) { const N = w * h, n = new Float32Array(N), dx = new Float32Array(N), dy = new Float32Array(N);
  const layer = (step) => { const gw = Math.ceil(w / step) + 2, gh = Math.ceil(h / step) + 2, g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = rng() * 2 - 1;
    return (x, y) => { const fx = x / step, fy = y / step, xi = fx | 0, yi = fy | 0; let u = fx - xi, v = fy - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = yi * gw + xi;
      return g[i] * (1 - u) * (1 - v) + g[i + 1] * u * (1 - v) + g[i + gw] * (1 - u) * v + g[i + gw + 1] * u * v; }; };
  const a1 = layer(9), a2 = layer(3.5), b1 = layer(8), b2 = layer(3), c1 = layer(8), c2 = layer(3), amp = cell * .62;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; n[i] = Math.max(-1, Math.min(1, a1(x, y) * .75 + a2(x, y) * .4));
    dx[i] = (b1(x, y) * .8 + b2(x, y) * .35) * amp; dy[i] = (c1(x, y) * .8 + c2(x, y) * .35) * amp; }
  return { n, dx, dy }; };
// 글자 그림 물가 비틀기: 물('~', ',')이 닿은 경계만 비틀어 다시 찍는다. 암벽('#')과, 바위·모래로 이미 바뀐 칸은 건드리지 않는다
RTS.warpGrid = function (spec, T, pre, N) { const c = spec.cell || 1, w = spec.w, h = spec.h, G = spec.grid, CH = RTS.GRID_CH;
  const ch = (x, y) => { const gy = Math.floor(y / c), gx = Math.floor(x / c); const row = G[Math.max(0, Math.min(G.length - 1, gy))] || ''; return row[Math.max(0, Math.min(row.length - 1, gx))] || '.'; };
  const val = k => (CH[k] === undefined ? 0 : CH[k]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, b = ch(x, y); if (b === '#' || T[i] !== pre[i] || T[i] !== val(b)) continue;
    const q = ch(x + .5 + N.dx[i], y + .5 + N.dy[i]); if (q === '#' || q === b) continue; if (!/[~,]/.test(b) && !/[~,]/.test(q)) continue; T[i] = val(q); } };
// 연결 지키기: ref(흔들기 전)에서 이어져 있던 땅(지상 유닛)·물길(배)이 T(흔든 뒤)에서 끊기면, 가장 짧은 길로 다시 잇는다.
//   지상: 막은 깊은 물을 얕은 물로. 배: 막은 땅을 얕은 물로. 암벽은 건드리지 않는다
RTS.keepLinks = function (w, h, ref, T) { const N = w * h, P = [[true, false, true, false, false, true], [false, false, false, false, true, true]];
  for (const mode of [0, 1]) { const pass = P[mode];
    const lab = (A) => { const L = new Int32Array(N).fill(-1); let k = 0; const q = new Int32Array(N);
      for (let s = 0; s < N; s++) { if (L[s] >= 0 || !pass[A[s]]) continue; let hd = 0, tl = 0; q[tl++] = s; L[s] = k;
        while (hd < tl) { const i = q[hd++], x = i % w, y = (i / w) | 0; for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ex, ny = y + ey; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (L[j] < 0 && pass[A[j]]) { L[j] = k; q[tl++] = j; } } } k++; }
      return L; };
    for (let guard = 0; guard < 40; guard++) { const LR = lab(ref), LT = lab(T), size = {}; for (let i = 0; i < N; i++) if (LR[i] >= 0) size[LR[i]] = (size[LR[i]] || 0) + 1;
      let fixed = false;
      for (const rc of Object.keys(size)) { if (size[rc] < 12) continue; const parts = {}; for (let i = 0; i < N; i++) if (LR[i] === +rc && LT[i] >= 0) parts[LT[i]] = (parts[LT[i]] || 0) + 1;
        const ks = Object.keys(parts).filter(k => parts[k] >= 4).sort((a, b) => parts[b] - parts[a]); if (ks.length < 2) continue;
        // 0-1 BFS: 가장 큰 조각에서 출발해 다른 조각에 닿을 때까지. 통행 칸은 비용 0, 막힌 칸(암벽 제외)은 1
        const main = +ks[0], other = new Set(ks.slice(1).map(Number)), dist = new Int32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), dq = []; let head = 0;
        for (let i = 0; i < N; i++) if (LT[i] === main) { dist[i] = 0; dq.push(i); }
        let hit = -1; const buf = [];
        while (head < dq.length || buf.length) { if (head >= dq.length) { dq.push(...buf); buf.length = 0; }
          const i = dq[head++]; if (LT[i] >= 0 && other.has(LT[i])) { hit = i; break; } const x = i % w, y = (i / w) | 0;
          for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ex, ny = y + ey; if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue; const j = ny * w + nx, t = T[j]; if (t === 1 || t === 3) continue;
            const c = pass[t] ? 0 : 1, nd = dist[i] + c; if (nd < dist[j]) { dist[j] = nd; prev[j] = i; (c ? buf : dq).push(j); } } }
        if (hit < 0) continue;
        for (let i = hit; i >= 0 && LT[i] !== main; i = prev[i]) if (!pass[T[i]]) { T[i] = 5; const x = i % w, y = (i / w) | 0; // 한 칸 길은 좁으니 옆 칸도 넓힌다
          for (const [ex, ey] of [[1, 0], [0, 1]]) { const j = (y + ey) * w + x + ex; if (j < N && !pass[T[j]] && T[j] !== 1 && T[j] !== 3 && x + ex < w - 1 && y + ey < h - 1) T[j] = 5; } }
        fixed = true; break; }
      if (!fixed) break; } } };
// 글자 그림 → 타일. '#' 암벽, '~' 깊은 물, ',' 얕은 물, 's' 모래, 그 밖(공백·'.' 등)은 땅. 그림이 맵보다 작으면 나머지는 땅
RTS.GRID_CH = { '#': 1, '~': 4, ',': 5, s: 2, '^': 3 };
RTS.gridTiles = function (spec, tiles) { const c = spec.cell || 1, w = spec.w, h = spec.h;
  spec.grid.forEach((row, gy) => { for (let gx = 0; gx < row.length; gx++) { const v = RTS.GRID_CH[row[gx]]; if (v === undefined) continue;
    for (let y = gy * c; y < Math.min(h, gy * c + c); y++) for (let x = gx * c; x < Math.min(w, gx * c + c); x++) tiles[y * w + x] = v; } }); };
// 물가: 깊은 물(4) 바로 옆(8방향) 땅·모래 칸을 얕은 물(5)로
RTS.beachRim = function (w, h, tiles) { const mark = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (tiles[i] !== 0 && tiles[i] !== 2) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tiles[i + dy * w + dx] === 4) { mark.push(i); dy = dx = 2; } }
  for (const i of mark) tiles[i] = 5; };
