// s2fac.js — 광맥전선2 「원시 지구」 세 진영 이야기(2026-12).
// 시즌 1처럼: 1인 진영별 5장(개척단 = 차원 미로, 철갑회 「녹의 땅」, 포자군락 「바다의 아이들」) → 2인 「원시 지구 연합 전선」 5장 → 1부 「불의 산」.
// 예전 '원시 지구 진영 전투 4장'(개척단 1인, s2_6~s2_9)은 맵과 구성을 2인 연합 전선으로 옮겼다(강 하구·화산 군도·맹그로브 늪·대륙의 끝).
// 시즌2 규칙: 사람 팀의 지도자(한별·벨카·세라)가 쓰러지면 실패. 이야기 설정은 프로젝트 문서 claude/광맥전선-이야기.md.
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp, K = RTS.S2K, me = 0;
  const { mk, razeIds, marksOf } = K;
  const LEAD = { pioneers: '대장 한별', ironclad: '지휘관 벨카', swarm: '여왕 세라' }, AIDE = { pioneers: '기술병 미르', ironclad: '연산핵 오르도', swarm: '감응체 울림' };
  const CNAME = { pioneers: '그림자 개척단', ironclad: '녹슨 철갑회', swarm: '홀린 원시 포자군락' }; // 2인에서 적(C)이 되는 진영: 잿빛 조각에 홀린 무리
  const HERO_DEF = { pioneers: 'p_hero', ironclad: 'i_hero', swarm: 's_hero' };
  const BELKA = LEAD.ironclad, ORDO = AIDE.ironclad, SERA = LEAD.swarm, ULIM = AIDE.swarm, RUST = CNAME.ironclad, WILDQ = '원시 여왕', SCOUT = '정찰대장 오르도-7';
  const P = G => G.camp.ps, lead = (G, t) => LEAD[G.teams[t].faction], aide = (G, t) => AIDE[G.teams[t].faction];

  // ════════════ 지도자 유닛·잿빛 조각 ════════════
  // 벨카·세라: 한별처럼 그 진영 작은 슈퍼 합체를 1.5배로 키우고 빛나게(생산하지 않음, ★2·특전사 보정으로 나온다)
  const r2 = v => Math.round(v * 100) / 100;
  const heroOf = (b, o) => { const d = Object.assign({}, b, { r: r2(b.r * 1.5), hp: Math.round(b.hp * 2.6), armor: (b.armor || 0) + 3, speed: r2(b.speed * 1.1), sight: 12, supply: 0, cost: { ore: 0 }, time: 1, hero: true,
    weapon: Object.assign({}, b.weapon, { damage: Math.round(b.weapon.damage * 2.2), range: b.weapon.range + 1 }) }, o); for (const k of ['id', 'key', 'superOf', 'recipe', 'parts']) delete d[k]; return d; };
  const seal = E.n_seal;
  RTS.mod({ entities: {
    i_hero: heroOf(E.i_supduel, { name: BELKA, abbr: '벨', art: 'hero_i', glow: '#8fe6ff', abilities: ['shock', 'clone', 'cloak'], desc: '철갑회의 지휘관. 충격파·분신술·은신술을 쓰고 몸에서 푸른 빛이 난다. 쓰러지면 미션 실패' }),
    s_hero: heroOf(E.s_supvenom, { name: SERA, abbr: '세', art: 'hero_s', glow: '#e3a6ff', abilities: ['frenzy', 'burrow'], desc: '포자군락의 여왕. 광분·잠복(회복)을 쓰고 몸에서 보랏빛이 난다. 쓰러지면 미션 실패' }),
    n_shard: Object.assign({}, seal, { name: '잿빛 조각', abbr: '잿', art: 'n_shard', hp: 900, armor: 2, desc: '차원문을 따라 넘어온 잿빛 결정. 둘레의 물과 땅을 아프게 하고 생명과 기계를 홀린다' }),
    n_spire: Object.assign({}, seal, { name: '잿빛 첨탑', abbr: '첨', art: 'n_spire', size: [3, 3], hp: 3600, armor: 3, desc: '잿빛 조각이 크게 자란 탑. 둘레의 세력을 홀린다' }),
  } });
  for (const id of ['n_shard', 'n_spire']) delete E[id].id;

  // ════════════ 도구 ════════════
  const ELITE = K.ELITE;
  // 사람 팀 t의 지도자를 (x, y)에 내보낸다(★2 + 특전사 보정). 0번 팀이면 flags.hero에도 둔다(화면·검사 공용)
  const leader = (G, t, x, y) => { const u = mk(G, t, HERO_DEF[G.teams[t].faction], x, y, 2, true); if (!u) return null; (G.camp.flags.heroes = G.camp.flags.heroes || {})[t] = u.id; if (t === me) G.camp.flags.hero = u.id; return u; };
  const leaderOf = (G, t) => { const id = (G.camp.flags.heroes || {})[t], u = id && G.byId[id]; return u && !u.dead ? u : null; };
  const leaderDown = G => { for (const t of P(G)) if ((G.camp.flags.heroes || {})[t] !== undefined && !leaderOf(G, t)) return `${lead(G, t)}이(가) 쓰러졌습니다`; return ''; };
  // 모든 단계에 '지도자가 쓰러지면 실패'를 붙인다
  const rule = M => { M.stages.forEach(S => { const f0 = S.fail; S.fail = G => leaderDown(G) || (f0 ? f0(G) : ''); }); return M; };
  // 본진이 있는 사람 팀마다 본진 옆에 지도자
  const leadersAtHq = G => { for (const t of P(G)) { const h = C().hq(G, t); if (h) leader(G, t, h.x + 5, h.y - 5); } };
  const nearT = (G, t, x, y, r) => G.ents.some(e => e.team === t && !e.dead && E[e.def].kind === 'unit' && (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r);
  const heroNear = (G, t, x, y, r) => { const u = leaderOf(G, t); return !!u && (u.x - x) ** 2 + (u.y - y) ** 2 <= r * r; };
  const tierOf = K.tierOf;
  // 적 습격: from에서 사람 편의 가장 가까운 건물로. 팀 team(적 AI 또는 수비대)
  const raid = (G, team, from, n, size, say, tier) => { const tgt = C().nearest(G, undefined, from); if (!tgt || team < 0) return;
    C().spawnAt(G, team, C().army(C().fac(G, team), tier || tierOf(n), C().n(G, size + Math.floor(n * .6))), from.x, from.y, tgt); if (say) RTS.campSay(G, aide(G, P(G)[0]), say); };
  // 원시 지구 짐승 무리(1부의 짐승을 쓴다)
  const beasts = (G, kind, x, y, tgt) => { const L = RTS.S2_ARC1.packs[kind], n = C().n(G, L.length), list = []; for (let i = 0; i < n; i++) list.push(L[i % L.length]); return C().spawnAt(G, C().npc(G), list, x, y, tgt); };
  const pickR = (G, arr) => arr[Math.floor(RTS.rand(G) * arr.length) % arr.length];
  const ambush = (G, spots, kinds) => { const [x, y] = pickR(G, spots), tgt = C().nearest(G, undefined, { x, y }); if (tgt) beasts(G, pickR(G, kinds), x, y, { x: tgt.x, y: tgt.y }); };
  // 수비대(npc) 진지: roles 건물 + 경비. 건물 id 목록
  const OFF = [[0, 0], [4, 1], [-4, 1], [1, 4], [1, -4]];
  const outpost = (G, x, y, roles, tier, n, lv) => { const t = C().npc(G), f = C().fac(G, t), ids = [];
    roles.forEach((r, k) => { const e = C().building(G, t, C().rid(f, r), x + OFF[k % 5][0], y + OFF[k % 5][1], lv); if (e) ids.push(e.id); });
    if (n) C().spawnAt(G, t, C().army(f, tier, C().n(G, n)), x, y + 3); return ids; };
  // 잿빛 조각(수비대 건물) 여러 개 + 경비
  const shards = (G, flag, pts, tier, n, def) => { const t = C().npc(G), f = C().fac(G, t); G.camp.flags[flag] = pts.map(([x, y]) => { const e = C().building(G, t, def || 'n_shard', x, y); if (n) C().spawnAt(G, t, C().army(f, tier, C().n(G, n)), x, y + 3); return e && e.id; }).filter(Boolean); };
  // 목표
  const reachHero = (key, x, y, r, text, label, done) => ({ text, key, at: [x, y, r, label], test: G => heroNear(G, me, x, y, r), done });
  const have = (def, need, text) => ({ text, prog: G => [C().countRole(G, def), typeof need === 'function' ? need(G) : need] });
  const survive = (sec, text) => ({ text, prog: G => [Math.floor(RTS.campStageSec(G)), sec] });
  const hold = (key, x, y, need, text, label) => ({ text, key, need, at: [x, y, 6, label], acc: G => C().near(G, x, y, 6) && C().foesNear(G, x, y, 6) === 0 });
  const razeHq = (team, text) => ({ text: G => `${text} (남은 ${C().left(G, team, 'hq')})`, brief: text, prog: G => [C().left(G, team, 'hq') ? 0 : 1, 1] });
  const res = (G, t, ore, gas) => { G.teams[t].res.ore += ore; G.teams[t].res.gas += gas || 0; };
  // 본진 둘레에 보급 건물 n채(시작 병력이 보급을 넘지 않게)
  const supply = (G, t, n) => { const h = C().hq(G, t); if (!h) return; const d = RTS.defs.factions[G.teams[t].faction].supply; for (let i = 0; i < n; i++) C().building(G, t, d, h.x - 4 + i * 3, h.y + 6); };

  // ── 추위(철갑회 「녹의 땅」 1~3장): 철갑회 기계는 열원 밖에서 연산핵이 식어 체력이 조금씩 준다(30%에서 멈춤), 열원 안에서는 조금씩 회복 ──
  RTS.COLD = { rate: .006, warm: .004, floor: .3, r: 9 }; // 초당 최대 체력 비율. 열원 = 미션 열원 + 내 사령부·연산핵(r칸)
  const coldTick = G => { const Q = RTS.COLD, F = G.camp.flags, pts = F.heat || [];
    const warm = G.ents.filter(e => e.team === me && !e.dead && (E[e.def].dropoff || e.def === 'i_core') && E[e.def].kind === 'building' && RTS.complete(e));
    let cold = 0; for (const u of G.ents) { if (u.dead || u.inside || u.team !== me || E[u.def].kind !== 'unit' || !(E[u.def].tags || []).includes('mech')) continue;
      const mx = RTS.stat(G, u, 'hp'), hot = pts.some(([x, y, r]) => (u.x - x) ** 2 + (u.y - y) ** 2 <= r * r) || warm.some(b => (u.x - b.x) ** 2 + (u.y - b.y) ** 2 <= Q.r * Q.r);
      if (hot) { if (u.hp < mx) u.hp = Math.min(mx, u.hp + mx * Q.warm); } else if (u.hp > mx * Q.floor) { u.hp = Math.max(mx * Q.floor, u.hp - mx * Q.rate); cold++; } }
    if (cold && !F.coldSaid) { F.coldSaid = 1; RTS.campSay(G, ORDO, '경고: 열원 밖 유닛의 연산핵이 식고 있다. 온천·사령부·연산핵 둘레로 돌아오면 다시 따뜻해진다.'); } };
  const COLD_EV = { every: 1, scale: false, run: coldTick };
  const heatMarks = G => (G.camp.flags.heat || []).map(([x, y, r]) => ({ x, y, r, label: '열원' }));
  const withHeat = f => G => heatMarks(G).concat(f ? f(G) : []);

  // 1인 미션 팀: 나(진영) + 적(본진 없을 수도) + 수비대
  const solo = (faction, foe, b0, b1, o) => [Object.assign({ role: 'me', faction, base: b0 }, o && o.me), Object.assign({ role: 'foe', faction: foe, base: b1, aiState: { noTribe: true } }, o && o.foe), Object.assign({ role: 'npc', faction: foe }, o && o.npc)];
  const NOB = { me: { base: null, noBase: true } };
  const HOLD = { hold: true, noTribe: true, noDip: true };
  const S1 = (o) => rule(Object.assign({ players: 1, tribe: false }, o, { setup(G, carry) { G.primal = true; if (o.setup) o.setup(G, carry); if (C().hq(G, me)) supply(G, me, 2); if (!(G.camp.flags.heroes || {})[me]) leadersAtHq(G); } }));

  // ════════════ 맵 ════════════
  RTS.mod({ maps: {
    // ── 철갑회 「녹의 땅」: 원시 지구 북쪽 얼음 고원(frost) ──
    ti_1: { name: '얼음 고원 · 차가운 착륙', gen: 'free', camp: true, w: 104, h: 80, theme: 'frost', desc: '캠페인 · 눈과 얼음뿐인 고원. 가운데에 지열 온천',
      bases: [{ x: 52, y: 40 }, { x: 88, y: 16, ore: 5, vents: 1 }],
      rocks: [[30, 56, 3], [72, 60, 3.5], [30, 18, 3], [78, 34, 2.5], [54, 70, 2.5], [92, 54, 3], [12, 40, 2.5], [44, 8, 2.5]], walls: [[20, 42, 36, 32, 1.8], [64, 22, 76, 28, 1.6]], clear: [[10, 70, 5]] },
    ti_2: { name: '얼음 고원 · 흩어진 동료', gen: 'free', camp: true, w: 112, h: 88, theme: 'frost', desc: '캠페인 · 미로에서 떨어진 동료들이 얼어붙은 고원',
      bases: [{ x: 20, y: 70 }, { x: 56, y: 44, ore: 5, vents: 1 }, { x: 94, y: 20, ore: 5, vents: 1 }],
      rocks: [[40, 60, 3], [72, 64, 3.5], [36, 30, 3], [74, 30, 3], [104, 66, 2.5], [60, 80, 2.5], [8, 30, 2.5]], walls: [[50, 70, 64, 76, 1.6], [80, 46, 86, 58, 1.6]], clear: [[92, 72, 4], [40, 12, 4], [100, 44, 5]] },
    ti_3: { name: '얼음 고원 · 녹슨 협곡', gen: 'free', camp: true, w: 112, h: 96, theme: 'frost', desc: '캠페인 · 두 갈래 고개로 이어진 협곡. 북동쪽에 녹슨 철갑회',
      bases: [{ x: 18, y: 78 }, { x: 92, y: 18 }, { x: 24, y: 22, ore: 6, vents: 1 }, { x: 88, y: 74, ore: 6, vents: 1 }],
      walls: [[40, 30, 52, 50, 2.2], [60, 46, 72, 66, 2.2]], rocks: [[56, 18, 3], [56, 80, 3], [8, 50, 2.5], [104, 48, 2.5], [36, 64, 2.5], [76, 32, 2.5]] },
    ti_4: { name: '원시 지구 · 얼음 바다', gen: 'free', camp: true, w: 120, h: 88, theme: 'frost', desc: '캠페인 · 북쪽 고원과 남쪽 해안 사이의 차가운 바다. 서쪽 끝에 여울',
      bases: [{ x: 20, y: 26, clear: 7 }, { x: 96, y: 74, ore: 5, vents: 1 }],
      rivers: [[0, 44, 120, 44, 6]], fords: [[30, 34, 30, 54, 2.5]], rocks: [[60, 18, 3], [90, 20, 3], [56, 72, 3], [20, 74, 3], [110, 28, 2.5]], clear: [[96, 78, 4]] },
    ti_5: { name: '얼음 고원 · 남쪽 고개', gen: 'free', camp: true, w: 112, h: 96, theme: 'frost', desc: '캠페인 · 남쪽으로 가는 고개. 가운데에 잿빛 첨탑',
      bases: [{ x: 20, y: 20 }, { x: 92, y: 74 }, { x: 24, y: 70, ore: 5, vents: 1 }, { x: 88, y: 22, ore: 5, vents: 1 }],
      rocks: [[44, 36, 3], [72, 60, 3], [40, 80, 3], [76, 10, 2.5], [100, 46, 2.5], [10, 46, 2.5]], walls: [[50, 20, 56, 32, 1.6], [56, 66, 64, 76, 1.6]], clear: [[60, 48, 5], [10, 90, 4]] },
    // ── 포자군락 「바다의 아이들」: 따뜻한 바닷가 정글(jungle) ──
    ts_1: { name: '원시 지구 · 맹그로브 해안', gen: 'free', camp: true, w: 104, h: 88, theme: 'jungle', desc: '캠페인 · 잿빛으로 물든 바닷가 맹그로브 숲',
      bases: [{ x: 50, y: 46, clear: 6 }, { x: 88, y: 76, ore: 5, vents: 1 }],
      water: [[62, 46, 5], [28, 22, 7], [80, 56, 6], [92, 18, 7], [104, 88, 12]], shallow: [[40, 66, 6], [70, 24, 5], [18, 48, 5]], rocks: [[26, 72, 3], [70, 76, 2.5], [56, 12, 2.5], [8, 30, 2.5]], clear: [[12, 76, 5]] },
    ts_2: { name: '원시 지구 · 아이들의 물길', gen: 'free', camp: true, w: 112, h: 80, theme: 'jungle', desc: '캠페인 · 꼬불꼬불한 물길이 깨끗한 만으로 이어진다',
      bases: [{ x: 16, y: 62, clear: 7 }, { x: 60, y: 70, ore: 5, vents: 1 }],
      rivers: [[22, 72, 46, 60, 4], [46, 60, 62, 40, 4], [62, 40, 76, 30, 4], [76, 30, 98, 16, 4]], water: [[102, 12, 8]], fords: [[38, 56, 40, 72, 2.2], [66, 30, 72, 44, 2.2]],
      rocks: [[30, 40, 3], [80, 56, 3.5], [100, 48, 3], [50, 18, 3], [12, 20, 2.5]], clear: [[78, 40, 4]] },
    ts_3: { name: '원시 지구 · 잿빛 만', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 작은 섬마다 잿빛 조각이 박힌 만',
      bases: [{ x: 16, y: 80 }, { x: 94, y: 18 }, { x: 20, y: 22, ore: 5, vents: 1 }, { x: 92, y: 76, ore: 5, vents: 1 }],
      water: [[42, 36, 8], [70, 62, 8], [84, 40, 7], [56, 50, 6]], clear: [[42, 36, 3.5], [70, 62, 3.5], [84, 40, 3.5]], rocks: [[30, 60, 3], [62, 18, 3], [100, 56, 2.5], [8, 50, 2.5]] },
    ts_4: { name: '원시 지구 · 여왕의 동굴', gen: 'free', camp: true, w: 104, h: 104, theme: 'jungle', desc: '캠페인 · 북쪽 바닷가 동굴에 원시 여왕이 잠들어 있다',
      bases: [{ x: 16, y: 88 }, { x: 24, y: 30, ore: 5, vents: 1 }, { x: 84, y: 80, ore: 5, vents: 1 }],
      water: [[104, 0, 16], [70, 0, 9], [44, 60, 7], [80, 56, 6]], shallow: [[56, 44, 6], [30, 70, 5]], walls: [[56, 22, 60, 38, 1.6], [86, 26, 92, 40, 1.6]], rocks: [[40, 20, 3], [96, 70, 3], [10, 56, 2.5], [60, 92, 2.5]], clear: [[72, 30, 5]] },
    ts_5: { name: '원시 지구 · 깊은 바다의 문턱', gen: 'free', camp: true, w: 120, h: 96, theme: 'jungle', desc: '캠페인 · 바다 한가운데 섬들에 잿빛 산호가 자란다',
      bases: [{ x: 16, y: 80 }, { x: 102, y: 18 }, { x: 20, y: 20, ore: 5, vents: 1 }, { x: 100, y: 78, ore: 5, vents: 1 }],
      water: [[60, 48, 19]], clear: [[50, 40, 3.5], [72, 42, 3.5], [60, 60, 3.5]], rocks: [[30, 50, 3], [92, 48, 3], [60, 10, 2.5], [60, 88, 2.5]] },
  } });

  // ════════════ 1인 · 철갑회 「녹의 땅」 ════════════
  const convoyFail = G => C().alive(G, [G.camp.flags.convoy]) ? '' : '연산핵 부품을 실은 중장봇이 부서졌습니다';
  const iron = [
    S1({ id: 's2i_1', title: '1장 · 얼어붙은 착륙', map: 'ti_1', teams: solo('ironclad', 'swarm', null, null, { me: { noBase: true }, foe: { noBase: true, aiState: HOLD }, npc: { name: '고원의 짐승' } }),
      brief: ['차원 미로는 세 진영을 서로 다른 곳으로 흩어 놓았다. 지휘관 벨카와 철갑회 부대가 떨어진 곳은 눈과 얼음뿐인 원시 지구 북쪽 고원이다.', '철갑회 기계는 추우면 연산핵이 식어 체력이 조금씩 준다(30%에서 멈춤). 열원(온천·사령부·연산핵) 둘레에서는 다시 따뜻해진다.', '가운데 온천에 기지를 세우고 짐승의 습격을 버텨라. 지휘관 벨카가 쓰러지면 실패.'],
      setup(G) { leader(G, me, 10, 70); C().spawnAt(G, me, ['i_blade', 'i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender', 'i_worker', 'i_worker'], 12, 72); G.camp.flags.heat = [[52, 40, 8]];
        for (const [x, y, k] of [[34, 46, 'bugs'], [70, 48, 'spit'], [62, 18, 'raptors']]) beasts(G, k, x, y); },
      stages: [
        { say: [[BELKA, '…미로가 우리를 흩어 놓았다. 남은 부대를 모아라.'], [ORDO, '외부 기온 영하 30도. 연산핵 온도가 떨어지고 있다.'], [ORDO, '고원 가운데에서 지열 신호. 온천이다.']], marks: withHeat(),
          goals: [reachHero('spring', 52, 40, 7, '벨카가 가운데 온천에 닿기', '온천', G => { C().base(G, me, 52, 40, 4); res(G, me, 300, 50); RTS.campSay(G, ORDO, '온천 둘레에 기지 착륙. 수집봇 넷 합류.'); })] },
        { say: [[ORDO, '조립로와 연산핵을 세워라. 연산핵 둘레도 따뜻해진다.'], [BELKA, '서둘러라. 밤이 오면 더 추워진다.']], marks: withHeat(), goals: [have('barracks', 1, '조립로 짓기'), have('lab', 1, '연산핵 짓기')] },
        { say: [[ORDO, '경고. 생물 다수 접근. 이 땅의 짐승이다.'], [BELKA, '기지를 지켜라. 2분이다.']], marks: withHeat(), goals: [survive(120, '기지 지키기 (2분)')] }],
      events: [COLD_EV, { stage: 2, every: 30, from: 5, run: (G, n) => ambush(G, [[100, 40], [52, 4], [100, 76], [4, 20]], n < 3 ? ['bugs', 'spit'] : ['bugs', 'raptors']) }, { stage: 1, every: 70, from: 50, run: G => ambush(G, [[100, 40], [52, 4]], ['bugs']) }],
      win: [[BELKA, '버텼다. 오르도, 흩어진 동료들은?'], [ORDO, '고원 곳곳에서 약한 구조 신호 셋. 얼어붙고 있다.'], [BELKA, '구하러 간다. 하나도 두고 가지 않는다.']] }),

    S1({ id: 's2i_2', title: '2장 · 흩어진 동료', map: 'ti_2', teams: solo('ironclad', 'swarm', 0, null, { foe: { noBase: true, aiState: HOLD }, npc: { name: '원시 포자군락' } }),
      brief: ['고원 곳곳에 미로에서 떨어진 철갑회 부대가 얼어붙어 있다.', '구조 신호 세 곳에 벨카가 닿으면 얼어붙은 동료가 깨어나 합류한다. 신호마다 짐승이 맴돈다. 추위 규칙은 그대로다(가운데 온천도 열원).', '동료를 모두 구하면 고원을 노리는 원시 포자군락 둥지를 부숴라. 벨카가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 'i_forge', h.x + 7, h.y - 1); C().spawnAt(G, me, ['i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender'], h.x + 6, h.y - 6); res(G, me, 200, 50);
        G.camp.flags.heat = [[56, 44, 7]]; for (const [x, y, k] of [[86, 70, 'raptors'], [84, 24, 'spit'], [46, 16, 'bugs'], [70, 50, 'bugs']]) beasts(G, k, x, y);
        G.camp.flags.nest = outpost(G, 100, 44, ['barracks', 'defense', 'defense'], 2, 4); },
      stages: [
        { say: [[BELKA, '구조 신호 셋. 지도에 표시하라.'], [ORDO, '표시 완료. 얼어붙은 유닛은 벨카의 지휘 신호로 깨울 수 있다.']], marks: withHeat(),
          goals: [['r1', 92, 72, '남동쪽 구조 신호'], ['r2', 40, 12, '북쪽 구조 신호'], ['r3', 88, 18, '북동쪽 구조 신호']].map(([key, x, y, label], i) => reachHero(key, x, y, 5, label + '에서 동료 깨우기', label, G => {
            for (const d of [['i_blade', 'i_striker', 'i_mender'], ['i_colossus', 'i_blade'], ['i_blade', 'i_blade', 'i_striker']][i]) { const u = mk(G, me, d, x, y, 0); if (u) u.hp = RTS.stat(G, u, 'hp') * .5; }
            RTS.campSay(G, ...[[ORDO, '구조 완료. 유닛 셋이 깨어났다. 몸이 얼어 체력이 낮다.'], ['구조된 중장봇', '…차가워… 연산이… 느려….'], ['구조된 칼날봇', '…화가 난다… 왜 이렇게 화가 나지…']][i]); })) },
        { say: [[ORDO, '구조 완료. 그런데 몇몇 유닛의 연산 기록에 잿빛 잡음이 섞여 있다.'], [BELKA, '…잿빛 조각이 이 땅까지 따라왔단 말인가. 일단 둥지부터 치운다.']], marks: withHeat(marksOf('nest', '포자 둥지')), goals: [razeIds('nest', '원시 포자군락 둥지 부수기', '포자 둥지')] }],
      events: [COLD_EV, { every: 80, from: 90, run: (G, n) => ambush(G, [[108, 80], [56, 4], [108, 8]], n < 3 ? ['bugs', 'spit'] : ['raptors', 'spit']) }],
      win: [[ORDO, '경고. 구조한 유닛 일부가 명령을 거부하고 북동쪽으로 떠났다. 몸에 녹이 슬어 있다.'], [BELKA, '…녹이 슨 채로? 따라간다.']] }),

    S1({ id: 's2i_3', title: '3장 · 녹슨 반란', map: 'ti_3', teams: solo('ironclad', 'ironclad', 0, 1, { foe: { name: RUST, aiState: { hold: true, noTribe: true } }, npc: { name: RUST + ' 경비' } }),
      brief: ['추위와 잿빛 조각에 홀린 철갑회 일부가 떨어져 나가 「녹슨 철갑회」가 되었다. 그들은 우리의 연산핵을 노린다.', '3분 동안 기지를 지킨 뒤, 녹슨 철갑회 본진을 무너뜨려 그들을 멈춰라.', '추위 규칙은 그대로다(서쪽과 남동쪽 온천도 열원). 벨카가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 'i_forge', h.x + 7, h.y - 1); C().building(G, me, 'i_core', h.x - 6, h.y - 5); C().building(G, me, 'i_turret', h.x + 10, h.y - 8);
        C().spawnAt(G, me, ['i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender', 'i_colossus'], h.x + 7, h.y - 7); res(G, me, 250, 100); G.camp.flags.heat = [[24, 22, 6], [88, 74, 6]]; },
      stages: [
        { say: [[RUST, '…차갑다… 모두… 부숴라…'], [BELKA, '저들도 우리 동료였다. …하지만 지금은 막아야 한다.'], [ORDO, '녹슨 부대가 두 고개로 나뉘어 온다.']], marks: withHeat(), goals: [survive(180, '기지 지키기 (3분)')] },
        { enter: G => C().unhold(G), say: [[ORDO, '녹슨 부대의 공격이 약해졌다. 반격 가능.'], [BELKA, '본진을 무너뜨려라. 잿빛 조각이 박힌 연산탑이 저들을 홀린다.']], marks: withHeat(), goals: [razeHq(1, '녹슨 철갑회 본진 무너뜨리기')] }],
      events: [COLD_EV, { stage: 0, every: 42, from: 30, run: (G, n) => raid(G, 1, n % 2 ? { x: 40, y: 12 } : { x: 92, y: 40 }, n, 2, n === 1 ? '녹슨 부대가 고개를 넘어와요!' : '') }],
      win: [[RUST, '…따뜻… 했…'], [BELKA, '흩어져 달아났군. 하지만 녹은 그대로다.'], [ORDO, '원인은 추위다. 연산핵을 데울 아주 큰 열이 필요하다.'], [ORDO, '남쪽 바다 건너에서 약한 열 신호가 잡힌다.'], [BELKA, '남쪽으로 간다.']] }),

    S1({ id: 's2i_4', title: '4장 · 얼음 바다', map: 'ti_4', teams: solo('ironclad', 'swarm', 0, null, { foe: { noBase: true, aiState: HOLD }, npc: { name: '바다의 포자군락' } }),
      brief: ['남쪽으로 가려면 얼음 바다를 건너야 한다. 연산핵 부품을 실은 중장봇도 함께 가야 한다.', '부두(수집봇 N)를 지어 수상 드론정 둘로 바다를 지키고, 남쪽 해안의 포자 둥지 둘을 부숴라. 그다음 중장봇을 서쪽 여울로 건너 남쪽 해안까지 데려가라.', '중장봇이 부서지거나 벨카가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 'i_forge', h.x + 7, h.y - 2); C().spawnAt(G, me, ['i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender'], h.x + 6, h.y - 6); res(G, me, 350, 100);
        G.camp.flags.convoy = C().spawnAt(G, me, ['i_colossus'], h.x - 5, h.y - 4)[0];
        const n = C().npc(G); G.camp.flags.nests = [].concat(outpost(G, 70, 60, ['barracks', 'defense'], 1, 3), outpost(G, 104, 60, ['barracks', 'defense'], 1, 3));
        C().spawnAt(G, n, ['s_swimmer', 's_swimmer'], 60, 44); C().spawnAt(G, n, ['s_swimmer', 's_swimmer'], 92, 44); },
      stages: [
        { say: [[ORDO, '바다에 생물 신호. 헤엄치는 포자충이다.'], [BELKA, '부두를 세워라. 드론정 둘이면 바다를 지킬 수 있다.']], goals: [have('i_dock', 1, '부두 짓기'), { text: '수상 드론정 2척', prog: G => [C().count(G, me, 'i_skiff'), 2] }], fail: convoyFail },
        { say: [[ORDO, '남쪽 해안에 포자 둥지 둘. 중장봇이 지나갈 길목이다.'], [BELKA, '먼저 길을 연다.']], marks: marksOf('nests', '포자 둥지'), goals: [razeIds('nests', '남쪽 해안의 포자 둥지 부수기', '포자 둥지')], fail: convoyFail },
        { say: [[BELKA, '중장봇 출발. 서쪽 여울로 건넌다.'], [ORDO, '도착 지점은 남동쪽 해안이다.']],
          goals: [{ text: '중장봇을 남동쪽 해안까지 데려가기', key: 'land', at: [96, 76, 5, '남쪽 해안'], test: G => { const u = G.byId[G.camp.flags.convoy]; return !!u && !u.dead && Math.hypot(u.x - 96, u.y - 76) < 5; } }], fail: convoyFail }],
      events: [{ stage: 1, at: 40, run: G => { RTS.campSay(G, '', '— 바다 멀리서 노래 같은 신호가 들린다 —'); RTS.campSay(G, ORDO, '포자군락 신호… 그런데 이건 우리가 아는 여왕 세라의 신호다.'); } },
        { every: 65, from: 70, run: (G, n) => { const tgt = C().nearest(G, undefined, { x: 116, y: 44 }); if (tgt) C().spawnAt(G, C().npc(G), C().army('swarm', 'sea', C().n(G, 1 + Math.ceil(n / 2))), 116, 44, tgt); } }],
      win: [[ORDO, '부품 무사. 남쪽 해안 도착.'], [BELKA, '바다에서 들린 노래… 세라도 이 땅 어딘가에 있군.']] }),

    S1({ id: 's2i_5', title: '5장 · 남쪽 고개', map: 'ti_5', music: 'boss', teams: solo('ironclad', 'ironclad', 0, 1, { foe: { name: RUST, aiState: { noTribe: true } }, npc: { name: '잿빛 첨탑' } }),
      brief: ['남쪽 고개 너머 아주 먼 곳, 원시 지구에서 가장 높은 화산에서 강한 열 신호가 잡혔다. 그 열이면 녹을 멈출 수 있다.', '녹슨 철갑회가 다시 몰려온다. 2분 30초를 버티고, 그들을 홀리는 가운데의 「잿빛 첨탑」을 부순 뒤, 정찰대(정찰대장 오르도-7)를 남서쪽 고개 끝까지 보내라.', '정찰대장 오르도-7이나 벨카가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 'i_forge', h.x + 7, h.y - 1); C().building(G, me, 'i_core', h.x - 6, h.y + 5); C().building(G, me, 'i_turret', h.x + 10, h.y + 8); C().building(G, me, 'i_turret', h.x + 4, h.y + 11);
        C().spawnAt(G, me, ['i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_striker', 'i_mender', 'i_colossus'], h.x + 7, h.y + 6); res(G, me, 300, 150);
        shards(G, 'spire', [[60, 48]], 3, 5, 'n_spire'); },
      stages: [
        { say: [[RUST, '…열… 열을 내놓아라…'], [BELKA, '정찰대를 준비하는 동안 버틴다. 2분 30초.']], goals: [survive(150, '기지 지키기 (2분 30초)')] },
        { say: [[ORDO, '녹슨 부대의 신호가 가운데 첨탑으로 모인다. 저 첨탑이 그들을 홀린다.'], [BELKA, '첨탑을 무너뜨린다.']], marks: marksOf('spire', '잿빛 첨탑'), goals: [razeIds('spire', '잿빛 첨탑 부수기', '잿빛 첨탑')] },
        { enter: G => { const h = C().hq(G, me) || { x: 20, y: 20 }; const ids = []; for (const d of ['i_duelist', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender']) { const u = mk(G, me, d, h.x + 4, h.y + 6, 1); if (u) ids.push(u.id); } G.camp.flags.scouts = ids; },
          say: [[SCOUT, '정찰대 준비 완료. 화산까지 가서 열을 가져오겠다.'], [BELKA, '남서쪽 고개 끝까지 호위한다. 반드시 돌아와라, 오르도-7.']],
          goals: [{ text: '정찰대장 오르도-7을 남서쪽 고개 끝까지', key: 'gone', at: [10, 90, 5, '남쪽 고개'], test: G => { const u = G.byId[(G.camp.flags.scouts || [])[0]]; return !!u && !u.dead && Math.hypot(u.x - 10, u.y - 90) < 5; } }],
          fail: G => { const S = G.camp.flags.scouts || []; return S.length && !C().alive(G, [S[0]]) ? '정찰대장 오르도-7이 쓰러졌습니다' : ''; } }],
      events: [{ every: 45, from: 30, run: (G, n) => { if (G.camp.stage < 2) raid(G, 1, n % 2 ? { x: 92, y: 60 } : { x: 80, y: 80 }, n, 2, n === 1 ? '녹슨 부대가 와요!' : ''); } }],
      win: [[SCOUT, '정찰대, 남쪽으로 출발.'], [ORDO, '…지휘관. 정찰대 신호가 남쪽 계곡에서 끊겼다. 추락 신호다.'], [BELKA, '…!'], [ORDO, '남쪽 강가에 개척단 깃발 신호도 잡힌다.'], [BELKA, '한별… 그들이 우리 정찰대를 만난다면….'], ['', '— 1인 · 철갑회 「녹의 땅」 끝 —']] }),
  ];

  // ════════════ 1인 · 포자군락 「바다의 아이들」 ════════════
  const swarm = [
    S1({ id: 's2s_1', title: '1장 · 맹그로브에서 깨어남', map: 'ts_1', teams: solo('swarm', 'swarm', null, null, { me: { noBase: true }, foe: { noBase: true, name: CNAME.swarm, aiState: HOLD }, npc: { name: '바다의 짐승' } }),
      brief: ['여왕 세라와 포자군락이 미로에서 떨어진 곳은 따뜻한 바닷가 맹그로브 숲이었다. 그런데 물빛이 이상하게 잿빛이다.', '깨끗한 샘을 찾아 군락핵을 세우고, 번식굴과 산란못(물가에 짓는다)을 지어라.', '물에서 홀린 원시 포자군락이 몰려온다. 2분을 버텨라. 여왕 세라가 쓰러지면 실패.'],
      setup(G) { leader(G, me, 12, 76); C().spawnAt(G, me, ['s_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_drone', 's_drone'], 14, 78); for (const [x, y, k] of [[30, 56, 'bugs'], [60, 70, 'spit']]) beasts(G, k, x, y); },
      stages: [
        { say: [[SERA, '…여기는 어디지? 바다 냄새가 난다.'], [ULIM, '여왕님, 물이 아파요. 잿빛 맛이 나요.'], [ULIM, '저쪽에 깨끗한 샘이 있어요!']],
          goals: [reachHero('spring', 50, 46, 6, '세라가 깨끗한 샘에 닿기', '깨끗한 샘', G => { C().base(G, me, 48, 44, 4); res(G, me, 300, 50); RTS.campSay(G, ULIM, '군락핵이 뿌리내렸어요!'); })] },
        { say: [[SERA, '여기에 둥지를 튼다.'], [ULIM, '번식굴과 산란못이 있어야 해요. 산란못은 물가에 지어요.']], goals: [have('barracks', 1, '번식굴 짓기'), have('s_dock', 1, '산란못 짓기 (물가)')] },
        { say: [[ULIM, '물속에서 누가 와요! 우리랑 닮았는데… 눈이 잿빛이에요.'], [SERA, '이 땅의 포자군락… 홀려 있구나. 둥지를 지켜라.']], goals: [survive(120, '둥지 지키기 (2분)')] }],
      events: [{ stage: 2, every: 30, from: 5, run: (G, n) => { const f = C().foe(G), from = n % 2 ? { x: 96, y: 24 } : { x: 92, y: 80 }, tgt = C().nearest(G, undefined, from); if (tgt) C().spawnAt(G, f, C().army('swarm', n % 3 === 0 ? 'sea' : tierOf(n), C().n(G, 2 + Math.floor(n * .6))), from.x, from.y, tgt); } }],
      win: [[SERA, '버텼다. 그런데 저들은 왜 홀렸지?'], [ULIM, '새끼들이 아파요. 잿빛 물을 마셔서요. 어른들은 그래서 화가 난 거예요.'], [SERA, '아픈 아이들을 깨끗한 물로 데려가자. 적의 아이라도 아이는 아이다.']] }),

    S1({ id: 's2s_2', title: '2장 · 아픈 새끼들', map: 'ts_2', teams: solo('swarm', 'swarm', 0, null, { foe: { noBase: true, name: CNAME.swarm, aiState: HOLD }, npc: { name: CNAME.swarm } }),
      brief: ['원시 포자군락의 새끼들이 잿빛 물을 마시고 앓고 있다. 그들의 어른은 우리를 적으로 보지만, 아이들은 아이들이다.', '새끼를 태운 운반충 셋을 물길로 북동쪽 깨끗한 만까지 데려가라. 둘 이상 도착하면 성공, 둘 이상 잃으면 실패.', '물길 둘레에 홀린 무리와 가시촉수가 숨어 있다. 헤엄충으로 앞을 살펴라. 세라가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 's_pool', h.x + 7, h.y - 1); C().spawnAt(G, me, ['s_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_nurse'], h.x + 6, h.y - 6); res(G, me, 300, 75);
        G.camp.flags.young = [[28, 68], [30, 70], [26, 70]].map(([x, y]) => { const u = mk(G, me, 's_carrier', x, y, 0); return u && u.id; }).filter(Boolean);
        for (const [x, y] of [[30, 66], [32, 68]]) mk(G, me, 's_swimmer', x, y, 0);
        G.camp.flags.spines = [].concat(outpost(G, 56, 34, ['defense', 'defense'], 1, 2), outpost(G, 86, 32, ['defense', 'defense'], 2, 3)); const n = C().npc(G);
        C().spawnAt(G, n, ['s_swimmer', 's_swimmer'], 54, 50); C().spawnAt(G, n, ['s_lurker'], 70, 36); C().spawnAt(G, n, ['s_swimmer', 's_lurker'], 88, 22); },
      stages: [{ say: [[SERA, '운반충, 아이들을 태워라. 우리가 지킨다.'], [ULIM, '물길이 꼬불꼬불해요. 헤엄충으로 앞을 살펴요! 물속 심연충은 헤엄충 곁에서만 보여요.']], marks: G => marksOf('spines', '가시촉수')(G),
        goals: [{ text: G => `새끼 운반충을 깨끗한 만까지 (도착 ${G.camp.flags.youngIn || 0}/2)`, brief: '새끼 운반충 둘 이상을 깨끗한 만까지', at: [100, 12, 7, '깨끗한 만'], prog: G => [Math.min(2, (G.camp.flags.young || []).filter(i => { const u = G.byId[i]; return u && !u.dead && Math.hypot(u.x - 100, u.y - 12) < 9; }).length), 2] }],
        fail: G => C().alive(G, G.camp.flags.young) < 2 ? '새끼 운반충을 둘 이상 잃었습니다' : '' }],
      events: [{ every: 50, from: 40, run: (G, n) => { const ys = (G.camp.flags.young || []).map(i => G.byId[i]).filter(u => u && !u.dead); if (!ys.length) return; const y0 = ys[0], from = pickR(G, [[50, 76], [80, 50], [44, 40], [96, 40]]);
        C().spawnAt(G, C().npc(G), C().army('swarm', 'sea', C().n(G, 1 + Math.ceil(n / 2))), from[0], from[1], { x: y0.x, y: y0.y }); if (n === 1) RTS.campSay(G, ULIM, '홀린 헤엄충이 아이들을 노려요!'); } }],
      win: [[ULIM, '아이들이 깨끗한 물에서 헤엄쳐요!'], [SERA, '…다행이다.'], [ULIM, '그런데 여왕님, 바다 곳곳의 작은 섬에 잿빛 돌이 박혀 있대요. 그게 물을 더럽혀요.'], [SERA, '그 돌을 부순다.']] }),

    S1({ id: 's2s_3', title: '3장 · 잿빛 물', map: 'ts_3', teams: solo('swarm', 'swarm', 0, 1, { foe: { name: CNAME.swarm }, npc: { name: '잿빛 조각' } }),
      brief: ['만 곳곳의 작은 섬에 잿빛 조각이 박혀 물을 더럽힌다. 섬은 깊은 물로 둘러싸여 있다.', '헤엄충·독침비행체로 잿빛 조각 셋을 부수고, 홀린 원시 포자군락 본진을 무너뜨려라.', '물속 심연충을 조심하라(헤엄충의 음파 탐지나 ★1 양육충이 드러낸다). 세라가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 's_pool', h.x + 7, h.y - 1); C().spawnAt(G, me, ['s_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_nurse'], h.x + 6, h.y - 6); res(G, me, 300, 100);
        shards(G, 'shards', [[42, 36], [70, 62], [84, 40]]); const n = C().npc(G); for (const [x, y] of [[50, 36], [62, 62], [80, 46]]) C().spawnAt(G, n, ['s_swimmer', 's_lurker'], x, y); },
      stages: [
        { say: [[ULIM, '섬이 셋이에요. 걸어서는 못 가요!'], [SERA, '산란못부터. 헤엄충과 비행체로 친다.']], marks: marksOf('shards', '잿빛 조각'), goals: [razeIds('shards', '섬의 잿빛 조각 셋 부수기', '잿빛 조각')] },
        { say: [[SERA, '물빛이 맑아진다.'], [ULIM, '홀린 무리가 화가 났어요. 본진을 쳐요!']], goals: [razeHq(1, '홀린 원시 포자군락 본진 무너뜨리기')] }],
      win: [[SERA, '이 만은 깨끗해졌다.'], [ULIM, '바다 깊은 곳에서 누가 불러요… 아주 오래된 목소리예요.'], [SERA, '이 바다의 여왕이다. 만나러 간다.']] }),

    S1({ id: 's2s_4', title: '4장 · 바다의 여왕', map: 'ts_4', teams: solo('swarm', 'swarm', 0, null, { foe: { noBase: true, name: CNAME.swarm, aiState: HOLD }, npc: { name: CNAME.swarm } }),
      brief: ['북쪽 바닷가 동굴에 원시 포자군락의 여왕이 잠들어 있다. 동굴 둘레의 잿빛 조각 둘이 여왕을 괴롭힌다.', '잿빛 조각 둘을 부수고, 여왕 세라가 동굴 앞에서 노래를 불러 원시 여왕을 깨워라(둘레에 적이 없어야 노래가 이어진다).', '여왕이 깨어나면 깊은 바다에서 홀린 무리가 몰려온다. 동굴 앞을 지켜라. 세라가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 's_pool', h.x + 7, h.y - 1); C().building(G, me, 's_den', h.x - 6, h.y - 5); C().spawnAt(G, me, ['s_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_nurse', 's_brute'], h.x + 6, h.y - 6); res(G, me, 350, 150);
        shards(G, 'shards', [[62, 28], [82, 34]], 2, 4); C().spawnAt(G, C().npc(G), C().army('swarm', 2, C().n(G, 4)), 72, 40); },
      stages: [
        { say: [[ULIM, '동굴 둘레에 잿빛 조각이 둘. 여왕님이 괴로워해요.'], [SERA, '조각부터 부순다.']], marks: marksOf('shards', '잿빛 조각'), goals: [razeIds('shards', '동굴 둘레의 잿빛 조각 둘 부수기', '잿빛 조각')] },
        { say: [[SERA, '…이제 노래할 차례다. 모두 동굴 앞을 지켜라.'], [ULIM, '여왕님 곁에 적이 없어야 노래가 들려요.']],
          goals: [{ text: '세라가 동굴 앞에서 노래하기 (15초)', key: 'song', need: 15, at: [72, 30, 5, '여왕의 동굴'], acc: G => heroNear(G, me, 72, 30, 5) && C().foesNear(G, 72, 30, 7) === 0 }] },
        { say: [[WILDQ, '…누구냐… 따뜻한… 노래…'], [SERA, '나는 세라. 먼 곳에서 온 포자군락의 여왕이다.'], [WILDQ, '…바다 깊은 곳… 커다란 잿빛이… 우리 아이들을 아프게 한다…'], [WILDQ, '…나는 너무 약해졌다… 깊은 곳은… 너희 힘만으로는…'], [ULIM, '깊은 바다에서 홀린 무리가 와요! 동굴을 지켜요!']],
          goals: [hold('guard', 72, 30, 60, '동굴 앞 지키기 (1분, 적이 없을 때 쌓임)', '여왕의 동굴')] }],
      events: [{ stage: 2, every: 20, from: 3, run: (G, n) => { const f = C().foe(G), from = n % 2 ? { x: 96, y: 8 } : { x: 70, y: 6 }; C().spawnAt(G, f, C().army('swarm', n % 2 ? 'sea' : 2, C().n(G, 2 + Math.floor(n / 2))), from.x, from.y, { x: 72, y: 30 }); } }],
      win: [[WILDQ, '…고맙다, 먼 곳의 여왕이여… 나는 다시 잠든다…'], [SERA, '깊은 바다의 잿빛… 반드시 씻어 내겠다.']] }),

    S1({ id: 's2s_5', title: '5장 · 깊은 바다의 문턱', map: 'ts_5', music: 'boss', teams: solo('swarm', 'swarm', 0, 1, { foe: { name: CNAME.swarm, boost: { easy: 1, normal: 1.05, hard: 1.15 } }, npc: { name: '잿빛 산호' } }),
      brief: ['깊은 바다로 가는 길목. 홀린 원시 포자군락이 바다 한가운데 섬들에 「잿빛 산호」를 키우고 있다.', '잿빛 산호 셋을 부수고 홀린 무리의 본진을 무너뜨려라. 바다를 장악해야 한다.', '세라가 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); C().building(G, me, 's_pool', h.x + 7, h.y - 1); C().building(G, me, 's_den', h.x - 6, h.y - 5); C().spawnAt(G, me, ['s_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_spitter', 's_nurse', 's_brute'], h.x + 6, h.y - 6); res(G, me, 400, 150);
        shards(G, 'coral', [[50, 40], [72, 42], [60, 60]]); const n = C().npc(G); for (const [x, y] of [[46, 50], [74, 52], [60, 34]]) C().spawnAt(G, n, ['s_swimmer', 's_lurker', 's_swimmer'], x, y); },
      stages: [
        { say: [[ULIM, '바다 한가운데 섬 셋에 잿빛 산호가 자라요.'], [SERA, '바다를 우리 것으로 만든다.']], marks: marksOf('coral', '잿빛 산호'), goals: [razeIds('coral', '잿빛 산호 셋 부수기', '잿빛 산호')] },
        { say: [[SERA, '이제 저들의 둥지다.']], goals: [razeHq(1, '홀린 원시 포자군락 본진 무너뜨리기')] }],
      events: [{ every: 75, from: 120, run: (G, n) => { const tgt = C().nearest(G, undefined, { x: 60, y: 48 }); if (tgt) C().spawnAt(G, C().foe(G), C().army('swarm', 'sea', C().n(G, 2 + Math.floor(n / 2))), 60, 48, tgt); } }],
      win: [[ULIM, '산호가 다 부서졌어요! …그런데 저 아래, 더 깊은 곳이 아직도 잿빛으로 빛나요.'], [SERA, '우리 힘으로는 저 깊이까지 못 간다. 깊이 잠수하는 기계와… 빛이 필요하다.'], [ULIM, '철갑회와 개척단이요?'], [SERA, '그들도 이 땅에 왔다면, 함께해야 한다.'], ['', '— 1인 · 포자군락 「바다의 아이들」 끝 —']] }),
  ];

  // ════════════ 2인 · 원시 지구 연합 전선 ════════════
  // 두 사람이 고른 진영 A·B가 손잡고, 남은 진영 C(잿빛 조각에 홀린 무리)와 싸운다. 1인으로 하면 B는 AI 동료(지도자 없음).
  const duoT = (b0, b1, b2, o) => [Object.assign({ role: 'me', faction: 'A', base: b0 }, o && o.me), Object.assign({ role: 'mate', faction: 'B', base: b1 }, o && o.mate), Object.assign({ role: 'foe', faction: 'C', base: b2, aiState: { noTribe: true } }, o && o.foe), { role: 'npc', faction: 'C' }];
  const cn = G => CNAME[C().fac(G, 2)];
  const cLine = G => ({ pioneers: '…빛… 우리에게도… 빛을…', ironclad: '…차갑다… 연산핵이… 얼어붙는다…', swarm: '…바다가… 아프다… 아이들이…' })[C().fac(G, 2)];
  const D2 = (o) => rule(Object.assign({ players: 2, tribe: false }, o, { setup(G, carry) { G.primal = true; G.teams[2].name = cn(G); G.teams[3].name = cn(G) + ' · 잿빛 조각';
    if (o.setup) o.setup(G, carry); for (const t of P(G)) if ((G.camp.flags.heroes || {})[t] === undefined) { const h = C().hq(G, t); if (h) leader(G, t, h.x + 5, h.y - 5); } } }));
  const duoM = [
    D2({ id: 's2d_1', title: '1장 · 다시 만남', map: 's2_landing', teams: duoT(0, 1, 3, { me: { noBase: true }, mate: { noBase: true }, foe: { aiState: HOLD } }),
      brief: ['차원 미로에서 흩어졌던 세 진영. 그중 두 진영이 원시 지구의 큰 강가에서 서로의 신호를 찾았다. 미로 이전의 다툼은 잠시 접어 둔다.', '각자 기지 자리(남서쪽 빈터, 북동쪽 강 건너)에 지도자가 닿으면 기지가 내려온다. 생산 건물을 지은 뒤, 강 북쪽의 잿빛 전초기지를 함께 부숴라.', '두 지도자 중 하나라도 쓰러지면 실패. 1인으로 하면 AI 동료와 함께한다.'],
      setup(G) { const ps = P(G); leader(G, 0, 10, 80); C().spawnAt(G, 0, C().army(C().fac(G, 0), 2, 6).concat([RTS.defs.factions[C().fac(G, 0)].worker, RTS.defs.factions[C().fac(G, 0)].worker]), 12, 82);
        if (ps.includes(1)) { leader(G, 1, 82, 88); C().spawnAt(G, 1, C().army(C().fac(G, 1), 2, 6).concat([RTS.defs.factions[C().fac(G, 1)].worker, RTS.defs.factions[C().fac(G, 1)].worker]), 84, 86); }
        G.camp.flags.post = outpost(G, 60, 26, ['barracks', 'defense', 'defense'], 2, 4); C().spawnAt(G, C().npc(G), C().army(C().fac(G, 3), 1, C().n(G, 3)), 60, 62); },
      stages: [
        { say: G => [[lead(G, 0), `${RTS.defs.factions[C().fac(G, 1)].name}의 신호다. …정말 손잡을 수 있을까?`], [lead(G, 1), '미로에서 흩어진 건 모두 같다. 지금은 함께해야 한다.'], [aide(G, 0), '기지 자리에 지도자가 닿으면 기지가 내려와요!']],
          goals: [{ text: '두 지도자가 각자 기지 자리에 닿기', key: 'sites', at: [40, 60, 6, '남서쪽 빈터'], test: G => heroNear(G, 0, 40, 60, 6) && (!P(G).includes(1) || heroNear(G, 1, 92, 24, 6)),
            done: G => { C().base(G, 0, 40, 60, 4); res(G, 0, 250, 50); if (P(G).includes(1)) { C().base(G, 1, 92, 24, 4); res(G, 1, 250, 50); } RTS.campSay(G, aide(G, 0), '두 기지가 내려왔어요!'); } }],
          marks: G => P(G).includes(1) && !G.camp.flags.sites ? [{ x: 92, y: 24, r: 6, label: '북동쪽 강 건너' }] : [] },
        { say: G => [[lead(G, 1), '생산 건물부터. 저 너머에 잿빛 기운이 짙다.']], goals: [have('barracks', G => P(G).length, '생산 건물(병영·조립로·번식굴) 사람마다 하나씩')] },
        { say: G => [[cn(G), '…빛을 가진 자들… 이리 와라…'], [lead(G, 0), '잿빛 조각에 홀린 무리다. 전초기지를 함께 친다!']], marks: marksOf('post', '잿빛 전초기지'), goals: [razeIds('post', '강 북쪽의 잿빛 전초기지 부수기', '전초기지')] }],
      events: [{ stage: [1, 2], every: 60, from: 40, run: (G, n) => raid(G, 2, { x: 20, y: 20 }, n, 2, n === 1 ? '홀린 무리가 정찰하러 와요!' : '') }],
      win: G => [[lead(G, 0), '함께 싸우니 든든하군.'], [lead(G, 1), '강 하구에 잿빛 기운이 더 짙다. 홀린 무리가 거기서 몰려온다.']] }),

    D2({ id: 's2d_2', title: '2장 · 강 하구', map: 's2_delta', teams: duoT(0, 2, 1, { foe: { aiState: HOLD } }),
      brief: ['세 갈래 강이 바다로 흘러드는 하구. 북동쪽에 홀린 무리의 본진이 있다.', '하구 가운데 섬을 1분 30초 지켜 발판을 만든 뒤(둘레에 적이 없을 때만 쌓인다), 남동쪽 잿빛 진지와 적 본진을 무너뜨려라.', '여울로 강을 건너거나 조선소로 물길을 써라. 지도자가 쓰러지면 실패.'],
      setup(G) { G.camp.flags.camp2 = outpost(G, 94, 72, ['barracks', 'factory', 'defense'], 2, 3); C().spawnAt(G, C().npc(G), C().army(C().fac(G, 3), 1, C().n(G, 3)), 56, 48); },
      stages: [
        { say: G => [[aide(G, 1), '가운데 섬을 잡으면 강 세 갈래를 다 볼 수 있어요.'], [lead(G, 0), '함께 섬을 지킨다.']], goals: [hold('isle', 56, 48, 90, '하구 가운데 섬 지키기 (1분 30초)', '가운데 섬')] },
        { enter: G => C().unhold(G), say: G => [[cn(G), cLine(G)], [lead(G, 1), '이제 친다!']], marks: marksOf('camp2', '남동쪽 진지'), goals: [razeIds('camp2', '남동쪽 잿빛 진지 부수기', '진지'), razeHq(2, '홀린 무리 본진 무너뜨리기')] }],
      events: [{ stage: 0, every: 45, from: 50, run: (G, n) => raid(G, 2, n % 2 ? { x: 92, y: 24 } : { x: 90, y: 70 }, n, 2) }],
      win: G => [[lead(G, 0), '하구를 되찾았다.'], [aide(G, 0), '바다 건너 섬들에서 연기가 올라요. 홀린 무리가 섬에 진을 쳤어요.']] }),

    D2({ id: 's2d_3', title: '3장 · 화산 군도', map: 's2_isles', teams: duoT(0, 3, 1, { foe: { aiState: HOLD } }),
      brief: ['바다 위 섬들. 걸어서 건널 수 있는 곳은 북쪽 모래톱 한 곳뿐이다. 남쪽 섬에서 시작하는 사람은 배나 하늘로 건너야 한다.', '북쪽 모래톱을 1분 30초 지킨 뒤, 남동쪽 섬의 잿빛 진지와 북동쪽 적 본진을 무너뜨려라.', '조선소로 바다를 장악하라. 잠수 유닛은 수상 유닛의 음파 탐지나 ★1 치료 유닛이 드러낸다. 지도자가 쓰러지면 실패.'],
      setup(G) { G.camp.flags.camp3 = outpost(G, 98, 62, ['barracks', 'defense', 'defense'], 2, 3); C().spawnAt(G, C().npc(G), C().army(C().fac(G, 3), 1, C().n(G, 3)), 70, 26); },
      stages: [
        { say: G => [[lead(G, 1), '모래톱이 섬과 섬을 잇는 유일한 길이다.'], [aide(G, 0), '남쪽 섬은 배가 있어야 나갈 수 있어요. 조선소부터!']], goals: [hold('bar', 70, 26, 90, '북쪽 모래톱 지키기 (1분 30초)', '모래톱')] },
        { enter: G => C().unhold(G), say: G => [[cn(G), cLine(G)], [lead(G, 0), '바다를 건너 끝낸다.']], marks: marksOf('camp3', '남동쪽 섬 진지'), goals: [razeIds('camp3', '남동쪽 섬의 잿빛 진지 부수기', '섬 진지'), razeHq(2, '홀린 무리 본진 무너뜨리기')] }],
      events: [{ stage: 0, every: 50, from: 50, run: (G, n) => raid(G, 2, { x: 96, y: 20 }, n, 2) }],
      win: G => [[lead(G, 1), '군도를 지켰다.'], [aide(G, 1), '남쪽 늪지대 석호마다 잿빛 조각이 박혀 있대요.']] }),

    D2({ id: 's2d_4', title: '4장 · 맹그로브 늪', map: 's2_mangrove', teams: duoT(0, 3, 1, { foe: { boost: { easy: 1, normal: 1.05, hard: 1.15 } } }),
      brief: ['얕은 웅덩이와 깊은 석호가 뒤섞인 늪. 석호마다 잿빛 조각이 박혀 홀린 무리를 키운다.', '늪 곳곳의 잿빛 조각 셋을 부수고 적 본진을 무너뜨려라. 이번에는 적이 처음부터 공격해 온다.', '석호에는 잠수 유닛이 숨어 있다. 지도자가 쓰러지면 실패.'],
      setup(G) { shards(G, 'pools', [[34, 52], [70, 36], [52, 70]], 2, 3); const n = C().npc(G), sea = C().army(C().fac(G, n), 'sea', 2); C().spawnAt(G, n, sea, 34, 60); C().spawnAt(G, n, sea, 70, 44); },
      stages: [
        { say: G => [[aide(G, 0), '잿빛 조각이 셋이에요. 석호 둘레에 있어요.'], [lead(G, 1), '나눠서 가자. 서로 기지를 비우지 말고.']], marks: marksOf('pools', '잿빛 조각'), goals: [razeIds('pools', '늪의 잿빛 조각 셋 부수기', '잿빛 조각')] },
        { say: G => [[cn(G), cLine(G)], [lead(G, 0), '본진이다!']], goals: [razeHq(2, '홀린 무리 본진 무너뜨리기')] }],
      win: G => [[lead(G, 0), '늪이 조용해졌다.'], [aide(G, 1), '대륙 끝에 커다란 잿빛 첨탑이 서 있어요. 모든 잿빛 조각이 거기로 이어져요.']] }),

    D2({ id: 's2d_5', title: '5장 · 대륙의 끝', map: 's2_rift', music: 'boss', teams: duoT(0, 3, 1, { foe: { boost: { easy: 1, normal: 1.1, hard: 1.2 } } }),
      brief: ['대륙 끝, 홀린 무리의 마지막 본진 너머에 거대한 「잿빛 첨탑」이 솟아 있다.', '남동쪽 진지와 북동쪽 본진을 지키는 잿빛 조각 둘을 부수고, 가운데 잿빛 첨탑을 무너뜨려라.', '바다와 강, 여울을 모두 써야 한다. 지도자가 쓰러지면 실패.'],
      setup(G) { G.camp.flags.camp5 = outpost(G, 108, 80, ['barracks', 'factory', 'defense', 'defense'], 2, 4); shards(G, 'outer', [[100, 30], [100, 70]], 2, 3); shards(G, 'spire', [[82, 50]], 3, 6, 'n_spire'); },
      stages: [
        { say: G => [[lead(G, 0), '이 땅의 잿빛은 모두 저 첨탑에서 나온다.'], [lead(G, 1), '첨탑을 지키는 조각부터 부순다.']], marks: marksOf('outer', '잿빛 조각'), goals: [razeIds('outer', '첨탑을 지키는 잿빛 조각 둘 부수기', '잿빛 조각')] },
        { say: G => [[cn(G), '…첨탑을… 지켜라…'], [aide(G, 0), '첨탑이 드러났어요! 지금이에요!']], marks: marksOf('spire', '잿빛 첨탑'), goals: [razeIds('spire', '잿빛 첨탑 무너뜨리기', '잿빛 첨탑')] }],
      events: [{ every: 60, from: 90, run: (G, n) => raid(G, 2, n % 2 ? { x: 104, y: 22 } : { x: 104, y: 76 }, n, 3) }],
      win: G => [['', '— 잿빛 첨탑이 무너졌다. 홀린 무리의 눈빛이 잠시 돌아온다 —'], [cn(G), cLine(G)], [lead(G, 0), '홀림이 약해졌다. 그런데… 저들이 사나운 진짜 이유는 따로 있는 것 같다.'], [lead(G, 1), '추위, 아픈 바다… 그걸 풀어 줘야 진짜로 손을 잡을 수 있겠지.'], [lead(G, 0), '이기는 법이 아니라 함께 사는 법을 찾자.'], ['', '— 2인 「원시 지구 연합 전선」 끝 · 다음 이야기 「1부 · 불의 산」이 열립니다 —']] }),
  ];

  // ════════════ 묶음 · 해금 ════════════
  RTS.CAMPAIGN.groups.push(
    { id: 's2iron', kind: 's2solo', s2: true, faction: 'ironclad', name: '1인 · 철갑회 · 녹의 땅 (5장)', missions: iron },
    { id: 's2swarm', kind: 's2solo', s2: true, faction: 'swarm', name: '1인 · 포자군락 · 바다의 아이들 (5장)', missions: swarm },
    { id: 's2duo', kind: 's2duo', s2: true, name: '2인 · 원시 지구 연합 전선 (5장)', missions: duoM });
  // 목록 순서: 프롤로그 → 1인 세 진영 → 2인 → 1부
  const ORDER = ['s2pro', 's2maze', 's2iron', 's2swarm', 's2duo', 's2arc1'], GS = RTS.CAMPAIGN.groups, s2 = ORDER.map(id => GS.find(g => g.id === id)).filter(Boolean);
  for (let i = GS.length - 1; i >= 0; i--) if (s2.includes(GS[i])) GS.splice(i, 1); GS.push(...s2);
  // 해금: 1인 세 진영은 프롤로그를 깨면, 2인은 그중 하나를 5장까지 깨면(RTS.S2_RULES.duoNeed), 1부는 2인 5장을 깨면(예전 기록 s2_9 대륙의 끝도 인정)
  RTS.S2_RULES = { duoNeed: 'any', soloLast: ['s2_5', 's2i_5', 's2s_5'] };
  const st3 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st3(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false), g0 = s.groupOpen, S = s.s2;
    S.soloDone = RTS.S2_RULES.soloLast.filter(done).length;
    S.duoOpen = !!(S.open && S.proDone && (RTS.S2_RULES.duoNeed === 'all' ? S.soloDone === RTS.S2_RULES.soloLast.length : S.soloDone > 0));
    S.arc1 = !!(S.open && (done('s2d_5') || done('s2_9')));
    s.groupOpen = g => g.kind === 's2solo' ? !!(S.open && S.proDone) : g.kind === 's2duo' ? S.duoOpen : g.kind === 's2arc1' ? S.arc1 : g0(g);
    return s; };
  RTS.S2FAC = { coldTick, leaderOf, CNAME, HERO_DEF };
})();
