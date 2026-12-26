// 오늘의 작전(2026-12-26): 날짜마다 하나씩 저절로 만들어지는 1인 미션. 저장된 미션 목록이 없고, 날짜(yyyy-mm-dd)만으로 늘 같은 미션이 나온다(모든 기기 동일).
// id: 'dy-2026-12-26', 네 번 실패해 보통으로 낮춘 것은 'dy-2026-12-26-n'(내용은 같고 난이도만 다르다). RTS.campDef가 이 id를 알아보고 RTS.dailyDef로 만든다.
// 틀 3가지: maze(새로 만든 미로에서 임무 둘 + 탈출) · base(기존 전장 + 임무 둘) · land(본진 없이 착륙 지점까지 간 뒤 기지 + 임무 하나). 여기에 진영·적·전장·「오늘의 조건」을 섞는다.
// 겹침 막기: 틀·내 진영·난이도·전장은 주머니에서 하나씩 꺼내는 방식(bag)이라 한 바퀴 돌 때까지 고르게 나온다.
(function () {
  const C = () => RTS.camp, E = RTS.defs.entities, me = 0, FN = f => RTS.defs.factions[f].name;
  const LEAD = { pioneers: '대장 한별', ironclad: '지휘관 벨카', swarm: '여왕 세라' }, AIDE = { pioneers: '기술병 미르', ironclad: '연산핵 오르도', swarm: '감응체 울림' };
  // ── 난수 ──
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  const rngOf = s => { let a = hash(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shuffle = (L, R) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const dayNo = day => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);
  const bag = (name, L, n) => shuffle(L, rngOf(name + Math.floor(n / L.length)))[n % L.length];

  // ── 난이도: 늘 어려움(2026-12-26, 너무 쉽다는 아들 의견). 캠페인 어려움(1.35배)에 도전 2단계를 더해 적 부대 약 1.67배·적 AI 한 등급 위 ──
  //   네 번 진 날만 보통(1배)으로 낮춘다
  const HARD = { name: '어려움', level: 'hard', chal: 2 }, EASE = { name: '보통', level: 'normal', chal: 0 }; RTS.DAILY_LV = [EASE, HARD];
  RTS.DAILY = { ver: 2, /* 내용을 새로 만들 때 올린다: id가 바뀌어 그날 작전도 새로 나오고, 옛 판 이어하기는 막힌다 */ ease: 4, keep: 120, medals: [[1, '첫 출동'], [3, '믿음직한 대원'], [7, '일주일 지휘관'], [15, '보름의 빛'], [30, '한 달의 전설'], [60, '꺼지지 않는 빛'], [100, '백 번의 새벽']] };

  // ── 전장: [맵, 내 기지, 적 기지] ──
  const FIELDS = [['cm_landing', 0, 1], ['cm_valley', 1, 0], ['cm_foundry', 0, 1], ['cm_frost', 0, 1], ['cm_marsh', 0, 1], ['cm_ruins', 0, 2], ['cm_core', 0, 2], ['a1_camp', 0, 1], ['c3_council', 0, 3], ['ti_3', 0, 1], ['c3_shadow', 0, 2], ['ti_5', 0, 1], ['cm_valley', 0, 1], ['cm_marsh', 1, 0], ['cm_landing', 1, 0]];
  RTS.DAILY_FIELDS = FIELDS;

  // ── 부대 ──
  const SQUAD = { pioneers: ['p_rifle', 'p_gren', 'p_rifle', 'p_medic', 'p_rifle', 'p_tank', 'p_gren', 'p_rifle', 'p_medic', 'p_rifle', 'p_gren', 'p_rifle'],
    ironclad: ['i_blade', 'i_striker', 'i_blade', 'i_mender', 'i_blade', 'i_colossus', 'i_striker', 'i_blade', 'i_mender', 'i_blade', 'i_striker', 'i_blade'],
    swarm: ['s_claw', 's_spitter', 's_claw', 's_nurse', 's_claw', 's_brute', 's_spitter', 's_claw', 's_nurse', 's_claw', 's_spitter', 's_claw', 's_claw', 's_claw', 's_claw'] };
  const squad = (G, n, x, y, rank) => { const ids = C().spawnAt(G, me, SQUAD[C().fac(G, me)].concat(SQUAD[C().fac(G, me)]).slice(0, C().fac(G, me) === 'swarm' ? Math.round(n * 1.25) : n), x, y); for (const i of ids) { const u = G.byId[i]; if (rank) { u.rank = rank; u.hp = RTS.stat(G, u, 'hp'); } } return ids; };
  const guards = (G, x, y, tier, n) => { const t = C().npc(G); return C().spawnAt(G, t, C().army(C().fac(G, t), tier, C().n(G, n)), x, y); };
  const boss = (G, x, y, goal, weak) => { const t = goal ? C().foe(G) : C().npc(G), id = C().spawnAt(G, t, C().army(C().fac(G, t), 'boss', 1), x, y, goal)[0], u = G.byId[id]; const k = RTS.campK(G); u.buffs.push({ id: 'dyboss', until: 1e9, mods: { hp: (.2 + .4 * k) * (weak || 1), damage: .5 + .3 * k } }); /* 혼자 다니는 우두머리: 부대 하나로 잡을 만하게(보통 체력 60%·어려움 74%) */ u.hp = RTS.stat(G, u, 'hp'); return id; };
  const mine = G => G.ents.filter(e => e.team === me && !e.dead && E[e.def].kind === 'unit');
  const nearN = (G, x, y, r) => mine(G).filter(e => !E[e.def].gather && (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r).length;
  const foeUnits = G => { const f = C().foe(G); return G.ents.filter(e => e.team === f && !e.dead && E[e.def].kind === 'unit' && !E[e.def].gather).length; };
  const tierOf = n => (n < 4 ? 1 : n < 8 ? 2 : 3);
  // 습격: 적 부대가 이미 많으면(18기 + 도전 단계) 쉰다. 느리게 해도 끝없이 쌓이지 않게
  const raid = (G, n, from, base, say) => { if (foeUnits(G) >= 18 + (G.camp.chal || 0)) return; const f = C().foe(G), to = C().nearest(G, undefined, from); if (!to) return; const L = C().army(C().fac(G, f), tierOf(n), Math.min(12, C().n(G, base + Math.floor(n * .5)))); C().spawnAt(G, f, L, from.x, from.y, to); if (say) RTS.campSay(G, say, `적 부대 ${L.length}기가 다가옵니다!`); };

  // ── 목표 ──
  const F = G => G.camp.flags;
  const pt = (G, k) => F(G).pts[k];
  const mk = (G, k, r, label) => ({ x: pt(G, k)[0], y: pt(G, k)[1], r, label });
  // 지점(k번째)에 닿기
  const reach = (key, k, r, text, done) => ({ text, key, test: G => C().near(G, pt(G, k)[0], pt(G, k)[1], r), done });
  const kill = (flag, text) => ({ text: G => `${text} (남은 ${C().alive(G, F(G)[flag])})`, brief: text, prog: G => { const L = F(G)[flag] || []; return [L.length - C().alive(G, L), Math.max(1, L.length)]; } });
  const live = (flag, label) => G => (F(G)[flag] || []).map(i => G.byId[i]).filter(e => e && !e.dead).map(e => ({ x: e.x, y: e.y, r: 3.5, label }));
  const hold = (key, k, need, text) => ({ text, key, need, acc: G => C().near(G, pt(G, k)[0], pt(G, k)[1], 6) && !C().foesNear(G, pt(G, k)[0], pt(G, k)[1], 6) });

  // ── 걸어서 닿는 지점 고르기 ── (sx, sy)에서 걸음 수를 재고, 비율 [a, b]인 빈터를 n개 고른다. 적 본진·내 본진·이미 고른 곳과 떨어진다
  const walkField = (G, sx, sy) => { const W = G.w, D = new Int32Array(W * G.h).fill(-1), s = RTS.nearestFree(G, sx, sy), Q = [Math.floor(s.y) * W + Math.floor(s.x)]; D[Q[0]] = 0; let mx = 0;
    for (let h = 0; h < Q.length; h++) { const i = Q[h], x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= G.h || D[j] >= 0 || !RTS.walkable(G, nx, ny)) continue; D[j] = D[i] + 1; mx = Math.max(mx, D[j]); Q.push(j); } }
    return { D, mx }; };
  const pickPts = (G, specs, from, avoid) => { const W = G.w, { D, mx } = walkField(G, from.x, from.y), cand = [], out = [];
    for (let y = 5; y < G.h - 5; y += 3) for (let x = 5; x < W - 5; x += 3) { let ok = D[y * W + x] >= 0; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2 && ok; dx++) { const t = RTS.tile(G, x + dx, y + dy); if (D[(y + dy) * W + x + dx] < 0 || t === 5 || t === 4) ok = false; } if (ok) cand.push([x, y, D[y * W + x] / mx]); }
    for (const [a, b] of specs) { let L = []; for (let relax = 0; relax < 5 && !L.length; relax++) { const s = 1 - relax * .2; L = cand.filter(c => c[2] >= a - relax * .12 && c[2] <= b + relax * .12 && avoid.every(p => Math.hypot(p[0] - c[0], p[1] - c[1]) >= p[2] * s) && out.every(p => Math.hypot(p[0] - c[0], p[1] - c[1]) >= 18 * s)); }
      const c = L.length ? L[Math.floor(RTS.rand(G) * L.length)] : cand[Math.floor(cand.length / 2)]; out.push([c[0], c[1]]); }
    return out; };

  // ── 미로 만들기 ── 방 cols×rows. 글자 그림 한 칸 = 4×4타일. 막힌 벽 몇 개를 더 터서 길이 둘 이상 생기게 한다
  const maze = (R, cols, rows) => { const W = cols * 2 + 1, H = rows * 2 + 1, g = Array.from({ length: H }, () => Array(W).fill('#')), seen = new Set(['0,0']), st = [[0, 0]]; g[1][1] = '.';
    const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (st.length) { const [x, y] = st[st.length - 1], L = DIR.filter(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < cols && y + dy < rows && !seen.has((x + dx) + ',' + (y + dy))); if (!L.length) { st.pop(); continue; }
      const [dx, dy] = L[Math.floor(R() * L.length)]; g[y * 2 + 1 + dy][x * 2 + 1 + dx] = '.'; g[(y + dy) * 2 + 1][(x + dx) * 2 + 1] = '.'; seen.add((x + dx) + ',' + (y + dy)); st.push([x + dx, y + dy]); }
    const wall = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (g[y][x] === '#' && (x + y) % 2 === 1) { const h = x % 2 === 0 && y % 2 === 1; if (h || (x % 2 === 1 && y % 2 === 0)) wall.push([x, y]); }
    for (const [x, y] of shuffle(wall, R).slice(0, Math.round(cols * rows * .1))) g[y][x] = '.';
    // 방마다 시작 방에서의 거리와 이어진 길 수
    const D = { '0,0': 0 }, Q = [[0, 0]], room = []; for (let i = 0; i < Q.length; i++) { const [x, y] = Q[i]; let deg = 0; for (const [dx, dy] of DIR) if (g[y * 2 + 1 + dy][x * 2 + 1 + dx] === '.') { deg++; const k = (x + dx) + ',' + (y + dy); if (D[k] === undefined) { D[k] = D[x + ',' + y] + 1; Q.push([x + dx, y + dy]); } } room.push({ x: x * 8 + 6, y: y * 8 + 6, d: D[x + ',' + y], deg }); }
    return { grid: g.map(r => r.join('')), w: W * 4, h: H * 4, room }; };

  // ── 오늘의 조건 ──
  const TWISTS = {
    elite: { name: '정예의 날', text: '우리 부대가 모두 별을 달고 나온다. 대신 수가 적다.' },
    boss: { name: '우두머리 출현', text: '시간이 지나면 거대한 우두머리가 직접 쳐들어온다.' },
    poor: { name: '빠듯한 보급', text: '시작 자원이 절반뿐이다. 아껴 써라.', base: true },
    rich: { name: '풍년 광맥', text: '광석이 넉넉하다. 하지만 적의 습격도 더 잦다.', base: true },
    rush: { name: '서둘러라', text: '제한 시간이 있다. 꾸물거리면 실패한다.' },
    calm: { name: '맑은 날', text: '특별한 조건이 없다. 실력으로 겨루자.' },
  };
  RTS.DAILY_TWISTS = TWISTS;

  // ── 임무 조각 ── base(기지 전장)용: { name, brief, need: 필요한 지점 [거리 비율], setup, stage(i) }. i = 그 조각의 첫 지점 번호
  const PART = {
    rescue: { first: true, name: '구조', brief: '적에게 붙잡힌 아군 부대를 찾아 구한다', pts: [[.3, .55]], setup(G, i) { guards(G, ...pt(G, i), 1, 4); }, stage: (i, a) => ({ say: [[a, '구조 신호가 잡혀요! 붙잡힌 동료들이 있어요.']], marks: G => F(G)['r' + i] ? [] : [mk(G, i, 4, '구조 신호')], goals: [reach('r' + i, i, 4, '붙잡힌 부대 구하기', G => { squad(G, 7, ...pt(G, i), 1); RTS.campSay(G, a, '모두 구했어요! 이제 함께 싸워요.'); })] }) },
    mine: { first: true, name: '채굴', brief: '적보다 먼저 광석을 모은다', pts: [], setup() {}, stage: (i, a, S) => ({ say: [[a, '광석부터 모아야 해요. 일꾼을 늘려요!']], goals: [{ text: '광석 1200 캐기', prog: G => [Math.floor(G.teams[me].stats.ore), 1200] }] }) },
    hold: { first: true, name: '거점', brief: '중요한 거점을 1분 동안 지킨다', pts: [[.35, .6]], setup(G, i) { guards(G, ...pt(G, i), 1, 4); }, stage: (i, a) => ({ say: [[a, '저 언덕을 차지해요. 둘레에 적이 없어야 시간이 가요.']], marks: G => [mk(G, i, 6, '거점')], goals: [hold('h' + i, i, 60, '거점 60초 지키기')] }) },
    raze: { name: '전초기지', brief: '적 전초기지의 건물을 모두 부순다', pts: [[.45, .7], [.55, .85]], setup(G, i) { const n = C().npc(G), f = C().fac(G, n); F(G).out = []; [0, 1].forEach(k => { const [x, y] = pt(G, i + k); ['defense', k ? 'lab' : 'barracks'].forEach((r, j) => { const e = C().building(G, n, C().rid(f, r), x + j * 4 - 2, y); if (e) F(G).out.push(e.id); }); guards(G, x, y + 3, 2, 5); }); }, stage: (i, a) => ({ say: [[a, '적 전초기지 두 곳을 찾았어요. 하나씩 무너뜨려요!']], marks: live('out', '전초기지'), goals: [kill('out', '전초기지 건물 모두 부수기')] }) },
    hunt: { name: '우두머리', brief: '적 우두머리를 찾아 쓰러뜨린다', pts: [[.6, .9]], setup(G, i) { const [x, y] = pt(G, i); F(G).boss = [boss(G, x, y)]; guards(G, x, y + 3, 1, 2); }, stage: (i, a) => ({ say: [[a, '저게 우두머리예요! 부대를 넉넉히 모아서 가요.']], marks: live('boss', '우두머리'), goals: [kill('boss', '우두머리 쓰러뜨리기')] }) },
    siege: { name: '버티기', brief: '몰려오는 적을 3분 30초 동안 막아 낸다', pts: [], setup() {}, stage: (i, a) => ({ siege: true, enter(G) { F(G).siege = 1; }, say: [[a, '적이 총공격을 시작해요! 기지를 지켜요!']], goals: [{ text: '3분 30초 버티기', prog: G => [Math.floor(RTS.campStageSec(G)), 210] }], fail: G => C().hq(G, me) ? '' : '본진이 무너졌습니다' }) },
    war: { name: '섬멸', brief: '적 본진을 모두 무너뜨린다', pts: [], war: true, setup(G) { const h = C().hq(G, C().foe(G)), n = C().npc(G), d = C().rid(C().fac(G, n), 'defense'), sx = h.x < G.w / 2 ? 1 : -1, sy = h.y < G.h / 2 ? 1 : -1; C().building(G, n, d, h.x + 3 * sx, h.y + 8 * sy); guards(G, h.x + 7 * sx, h.y + 7 * sy, 2, 4); }, stage: (i, a) => ({ enter: G => C().unhold(G), say: [[a, '이제 적 본진이에요. 힘을 모아 끝내요!']], marks: G => { const h = C().hq(G, C().foe(G)); return h ? [{ x: h.x, y: h.y, r: 5, label: '적 본진' }] : []; }, goals: [{ text: G => `적 본진 무너뜨리기 (남은 ${C().left(G, C().foe(G), 'hq')})`, brief: '적 본진 무너뜨리기', prog: G => [C().left(G, C().foe(G), 'hq') ? 0 : 1, 1] }] }) },
  };
  // 미로용 조각. 지점은 막다른 방
  const MPART = {
    keys: { name: '열쇠', brief: '흩어진 빛의 열쇠 세 개를 모은다', n: 3, setup(G, i) { for (let k = 0; k < 3; k++) guards(G, ...pt(G, i + k), 1, 3); }, stage: (i, a) => ({ say: [[a, '출구가 잠겼어요. 빛의 열쇠 세 개를 찾아야 해요!']], marks: G => [0, 1, 2].filter(k => !F(G)['k' + k]).map(k => mk(G, i + k, 3, '열쇠')), goals: [0, 1, 2].map(k => reach('k' + k, i + k, 3, `빛의 열쇠 ${k + 1} 찾기`, G => RTS.campSay(G, a, '열쇠를 찾았어요!'))) }) },
    rescue: { name: '구조', brief: '미로에 갇힌 동료들을 찾아 함께 나간다', n: 1, setup(G, i) { guards(G, ...pt(G, i), 2, 4); }, stage: (i, a) => ({ say: [[a, '동료들 목소리가 들려요. 막다른 길 쪽이에요!']], marks: G => F(G).mr ? [] : [mk(G, i, 3, '갇힌 동료')], goals: [reach('mr', i, 3, '갇힌 동료 구하기', G => { squad(G, 6, ...pt(G, i), 1); RTS.campSay(G, a, '동료들이 함께 가요!'); })] }) },
    seals: { name: '봉인석', brief: '출구를 막은 봉인석을 부순다', n: 2, setup(G, i) { F(G).seals = [0, 1].map(k => { const [x, y] = pt(G, i + k), e = C().building(G, C().npc(G), 'n_seal', x, y); guards(G, x, y, 1, 3); return e && e.id; }).filter(Boolean); }, stage: (i, a) => ({ say: [[a, '빛나는 봉인석이 문을 막고 있어요. 둘 다 부숴요!']], marks: live('seals', '봉인석'), goals: [kill('seals', '봉인석 부수기')] }) },
    beast: { name: '문지기', brief: '미로의 문지기 우두머리를 쓰러뜨린다', n: 1, setup(G, i) { F(G).boss = [boss(G, ...pt(G, i), null, .55)]; }, stage: (i, a) => ({ say: [[a, '커다란 발소리… 문지기예요! 다친 병사를 치료하고 가요.']], marks: live('boss', '문지기'), goals: [kill('boss', '문지기 쓰러뜨리기')] }) },
  };
  RTS.DAILY_PARTS = { base: PART, maze: MPART };

  // 시작 부대 수: 정예의 날은 적게(별 2개), 아니면 넉넉히
  const cache = {};
  RTS.dailyId = (day, eased) => 'dy-' + day + '-v' + RTS.DAILY.ver + (eased ? '-n' : '');
  RTS.dailyDay = id => String(id).slice(3, 13);
  RTS.dailyDef = function (id) { if (cache[id]) return cache[id]; const m = /^dy-(\d{4}-\d\d-\d\d)-v(\d+)(-n)?$/.exec(id); if (!m || +m[2] !== RTS.DAILY.ver || !isFinite(dayNo(m[1]))) return null;
    const day = m[1], n = dayNo(day), R = rngOf('daily2' + day), one = L => L[Math.floor(R() * L.length)], ks = Object.keys(cache); if (ks.length > 40) for (const k of ks) delete cache[k];
    const kind = bag('kind', ['maze', 'base', 'land', 'base', 'maze', 'base'], n), fac = bag('fac', ['pioneers', 'ironclad', 'swarm'], n), foe = one(['pioneers', 'ironclad', 'swarm'].filter(f => f !== fac)), lv = m[3] ? EASE : HARD;
    const twist = one(Object.keys(TWISTS).filter(k => kind === 'base' || (kind === 'land' ? k !== 'poor' : !TWISTS[k].base))), T = TWISTS[twist], a = AIDE[fac], L = LEAD[fac], el = twist === 'elite';
    const M = { id, daily: day, seed: 1 + hash('seed' + day) % 99991, players: 1, tribe: false, faction: fac, learn: 'before', levels: [lv.level], chal: lv.chal, lvName: lv.name, hardName: HARD.name, eased: !!m[3], canEase: true, kind, twist, music: undefined };
    let parts, stages, setup, limit = 0, field; const foeName = foe === 'pioneers' ? '길 잃은 개척단' : foe === 'ironclad' ? '홀린 철갑회' : '홀린 포자군락';
    if (kind === 'maze') {
      const mz = maze(R, 10 + Math.floor(R() * 2), 6 + Math.floor(R() * 2)), theme = one(['void', 'frost', 'dusk', 'ochre', 'moss']), rooms = mz.room.slice().sort((p, q) => q.d - p.d), exit = rooms[0], P = shuffle(Object.keys(MPART), R).slice(0, 3).sort((p, q) => (p === 'beast') - (q === 'beast')); // 문지기는 늘 마지막에
      parts = P.map(k => MPART[k]); const need = parts.reduce((s, p) => s + p.n, 0), far = mz.room.filter(r => r !== exit && r.d >= 4), ends = shuffle(far.filter(r => r.deg === 1), R).concat(shuffle(far.filter(r => r.deg > 1), R)), pts = [];
      for (const r of ends) if (pts.length < need && pts.every(p => Math.hypot(p.x - r.x, p.y - r.y) > 9)) pts.push(r); for (const r of ends) if (pts.length < need && !pts.includes(r)) pts.push(r);
      const map = 'dy_' + RTS.DAILY.ver + day; RTS.defs.maps[map] = { id: map, name: '오늘의 미로', gen: 'free', camp: true, daily: true, w: mz.w, h: mz.h, theme, cell: 4, bases: [], beach: false, desc: '오늘의 작전 · 날마다 바뀌는 미로', grid: mz.grid };
      M.map = map; field = '날마다 바뀌는 미로'; limit = twist === 'rush' ? 12 * 60 : 0; const ex = [exit.x, exit.y], others = mz.room.filter(r => r.d >= 3 && r !== exit && !pts.includes(r));
      const patrol = shuffle(others, R).slice(0, 5).map(r => [r.x, r.y]);
      M.teams = [{ role: 'me', faction: fac, base: null, noBase: true, name: FN(fac) }, { role: 'foe', faction: foe, base: null, noBase: true, name: foeName }, { role: 'npc', faction: foe, name: '미로의 수호자' }];
      setup = G => { F(G).pts = pts.map(p => [p.x, p.y]).concat([ex]); squad(G, el ? 12 : 16, 7, 7, el ? 2 : 1); let i = 0; for (const p of parts) { p.setup(G, i); i += p.n; } patrol.forEach(([x, y], k) => guards(G, x, y, 1, 2)); guards(G, ...ex, 2, 3); };
      let i = 0; stages = parts.map(p => { const s = p.stage(i, a); i += p.n; return s; }); const xi = need;
      stages.push({ say: [[a, '출구가 열렸어요! 모두 함께 나가요!'], [L, '한 명도 두고 가지 마라. 셋 이상 함께 나간다.']], marks: G => [mk(G, xi, 4, '출구')], goals: [{ text: '부대 3기 이상과 출구로 탈출', key: 'out', test: G => nearN(G, ...ex, 5) >= 3 }] });
      stages.forEach(s => { const f0 = s.fail; s.fail = G => mine(G).filter(e => !E[e.def].gather).length < 3 ? '함께 나갈 부대가 모자랍니다(3기 미만)' : f0 ? f0(G) : ''; });
      M.events = [{ every: 85, from: 120, run: (G, k) => { if (foeUnits(G) < 12) raid(G, k, { x: 7, y: 7 }, 3, k === 1 ? a : ''); } }];
      if (twist === 'boss') M.events.push({ at: 300, run: G => { boss(G, 7, 7, C().nearest(G, undefined, { x: 7, y: 7 })); RTS.campSay(G, a, '뒤에서 우두머리가 쫓아와요! 서둘러요!'); } });
    } else {
      const [map, b0, b1] = bag('field', FIELDS, n), spec = RTS.defs.maps[map], hb = spec.bases[b0], fb = spec.bases[b1]; M.map = map; field = spec.name.replace(/^.*· /, ''); limit = twist === 'rush' ? 20 * 60 : 0;
      const lasts = ['raze', 'hunt', 'siege', 'war'], P = kind === 'land' ? [one(lasts)] : shuffle(Object.keys(PART).filter(k => PART[k].first), R).slice(0, 1).concat(one(lasts)); parts = P.map(k => PART[k]); const war = parts.some(p => p.war);
      M.teams = [{ role: 'me', faction: fac, base: b0, noBase: kind === 'land', name: FN(fac) }, { role: 'foe', faction: foe, base: b1, name: foeName, aiState: { hold: true, noTribe: true, noDip: true } }, { role: 'npc', faction: foe, name: '적 수비대' }];
      const off = kind === 'land' ? 1 : 0, specs = parts.flatMap(p => p.pts);
      setup = G => { const P0 = pickPts(G, specs, hb, [[hb.x, hb.y, 20], [fb.x, fb.y, war ? 22 : 18]]); F(G).pts = P0;
        if (kind === 'land') { const s = pickPts(G, [[.22, .4]], hb, [[fb.x, fb.y, 34]].concat(P0.map(p => [p[0], p[1], 12])))[0]; squad(G, el ? 6 : 8, s[0], s[1], el ? 2 : 0); F(G).land = [hb.x, hb.y]; F(G).lg = guards(G, s[0] + (hb.x - s[0]) * .5, s[1] + (hb.y - s[1]) * .5, 1, 2); }
        else { squad(G, el ? 4 : 5, hb.x + (fb.x > hb.x ? 8 : -8), hb.y + (fb.y > hb.y ? 4 : -4), el ? 2 : 0); const r = G.teams[me].res; if (twist === 'poor') { r.ore = Math.round(r.ore / 2); r.gas = Math.round(r.gas / 2); } if (twist === 'rich') { r.ore += 700; r.gas += 200; } }
        let i = 0; for (const p of parts) { p.setup(G, i); i += p.pts.length; } };
      let i = 0; stages = parts.map(p => { const s = p.stage(i, a); i += p.pts.length; return s; });
      const sg = stages.findIndex(s => s.siege); if (sg >= 0) stages.splice(sg, 0, { say: [[a, '곧 총공격이 와요. 먼저 병력을 모아요!']], goals: [{ text: '싸울 부대 14기 갖추기', prog: G => [mine(G).filter(e => !E[e.def].gather).length, 14] }] });
      if (off) stages.unshift({ say: [[L, '착륙선이 멀리 떨어졌다. 착륙 지점까지 걸어가자.'], [a, '금색 원까지 가면 본대가 내려와요!']], marks: G => F(G).landed ? [] : [{ x: hb.x, y: hb.y, r: 5, label: '착륙 지점' }], goals: [{ text: '착륙 지점까지 이동', key: 'landed', test: G => C().near(G, hb.x, hb.y, 6), done: G => { C().base(G, me, hb.x, hb.y, 5); G.teams[me].res.ore += twist === 'rich' ? 900 : 350; RTS.campSay(G, a, '본대가 내려왔어요! 이제 기지를 세워요.'); } }] });
      const every = twist === 'rich' ? 85 : 115, from = { x: fb.x, y: fb.y }, sf = stages.findIndex(s => s.siege);
      M.events = [{ every, from: kind === 'land' ? 240 : 170, when: G => !!C().hq(G, me) && !F(G).siege, run: (G, k) => raid(G, k, from, 3, a) }];
      if (sf >= 0) M.events.push({ every: 34, from: 8, stage: sf, run: (G, k) => raid(G, k + 2, from, 5, k % 3 === 1 ? a : '') });
      if (twist === 'boss') M.events.push({ at: 420, run: G => { const to = C().nearest(G, undefined, from); if (to) { boss(G, from.x, from.y, to); RTS.campSay(G, a, '땅이 울려요! 적 우두머리가 직접 오고 있어요!'); } } });
    }
    if (limit) { stages.forEach(s => { const f0 = s.fail; s.fail = G => G.tick / RTS.HZ > limit ? `제한 시간 ${limit / 60}분이 지났습니다` : f0 ? f0(G) : ''; }); M.events.push({ at: limit - 120, run: G => RTS.campSay(G, a, '2분 남았어요! 서둘러요!') }); }
    const names = parts.map(p => p.name); if (kind === 'maze') names.push('탈출'); if (kind === 'land') names.unshift('착륙');
    M.mix = names.join(' + '); M.title = `${+day.slice(5, 7)}월 ${+day.slice(8)}일 · ${M.mix}`; M.field = field; M.twistName = T.name; M.limit = limit;
    M.brief = [`${L}의 오늘 명령. 전장은 「${field}」, 우리는 ${FN(fac)}, 상대는 ${foeName}이다.`, `임무: ${(kind === 'land' ? ['착륙 지점까지 걸어가 기지를 세운다'] : []).concat(parts.map(p => p.brief), kind === 'maze' ? ['출구로 탈출한다'] : []).join(' → ')}.`, `오늘의 조건 「${T.name}」: ${T.text}${limit ? ` 제한 시간은 ${limit / 60}분.` : ''}`];
    M.setup = setup; M.stages = stages; M.win = [[L, '훌륭하다. 오늘의 작전을 해냈다!'], [a, '내일은 또 다른 작전이 기다려요.']]; M.group = 'daily';
    return cache[id] = M; };

  // ── 기록 ── p.daily = { 날짜: { f: 실패 수, w: 1(성공), st: 별 비트, best: 틱 } } 최근 120일. 누적 성공은 p.dailyN(지운 날도 남는다)
  //   v: 그 기록의 작전 판. 판이 올라가면 그날 기록은 새로 시작하되, 이미 성공했던 날이면 o: 1을 남겨 연속일이 끊기지 않고 누적도 두 번 세지 않는다
  RTS.dailyRec = (p, day) => { const r = p.daily && p.daily[day], V = RTS.DAILY.ver; return r && (r.v || 1) === V ? r : Object.assign({ f: 0, v: V }, r && (r.w || r.o) ? { o: 1 } : {}); };
  const rec = (p, day) => { const D = p.daily = p.daily || {}, r = D[day] = RTS.dailyRec(p, day), ks = Object.keys(D).sort(); while (ks.length > RTS.DAILY.keep) delete D[ks.shift()]; return r; };
  // 네 번 이상 졌고 아직 못 깼으면 보통으로 낮춘다. 원래 보통인 날은 그대로
  RTS.dailyToday = (p, day) => { const r = RTS.dailyRec(p, day), M = RTS.dailyDef(RTS.dailyId(day)); return M.canEase && r.f >= RTS.DAILY.ease && !(r.w && !r.e) ? RTS.dailyId(day, true) : RTS.dailyId(day); };
  RTS.dailyRecord = (p, id, win, ticks, stars) => { const day = RTS.dailyDay(id), r = rec(p, day), first = win && !r.w; if (!win) { if (!r.w) r.f++; return { first: false, r }; }
    if (first) { if (!r.o) p.dailyN = (p.dailyN || 0) + 1; if (/-n$/.test(id)) r.e = 1; } r.w = 1; r.st = (r.st || 0) | (stars || 0); r.best = r.best ? Math.min(r.best, ticks) : ticks; return { first, r }; };
  // 누적·연속 성공(오늘 아직이면 어제까지)
  RTS.dailyStat = (p, day) => { const D = p.daily || {}, prev = d => new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10); const ok = d => D[d] && (D[d].w || D[d].o); let d = ok(day) ? day : prev(day), s = 0; while (ok(d)) { s++; d = prev(d); }
    const n = p.dailyN || 0, L = RTS.DAILY.medals; return { n, streak: s, medal: L.filter(m => n >= m[0]).pop() || null, next: L.find(m => n < m[0]) || null }; };
})();
