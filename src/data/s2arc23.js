// s2arc23.js — 광맥전선2 2부 「바다의 노래」 5장 · 3부 「첫 빛」 5장(2026-12). 시즌2의 끝.
// 2부: 철갑회와 다시 만난 한별이 여왕 세라를 찾아, 철갑회의 잠수 기계와 함께 바다 깊은 곳의 「잿빛 바다심장」을 씻어 낸다 → 포자군락과 화합.
// 3부: 세 진영이 맹세하고, 빛의 길을 따라 「첫 빛」의 신전으로. 잿빛 폭풍을 막고, 그림자 개척단에게도 빛을 나눠 화합한 뒤,
//      잿빛 군주를 무너뜨려 첫 빛을 깨운다. 첫 빛이 연 차원문으로 회색 대지에 돌아간다(최종장 = 귀환).
// 이야기 설정은 프로젝트 문서 claude/광맥전선-이야기.md. 게임 상태에는 G.camp(깃발·누적값)만 들어간다. 무작위는 RTS.rand(G)만.
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp, K = RTS.S2K, me = 0;
  const { mk, hero, heroOf, exitGoal, mazeRule, razeIds, marksOf, razeHq, squadFrom, squadOut, war, HERO, AIDE } = K;
  const BELKA = '지휘관 벨카', SERA = '여왕 세라', ORDO = '연산핵 오르도', ULIM = '감응체 울림', SCOUT = '정찰대장 오르도-7', WILDQ = '원시 여왕', SHADOW = '그림자 대장', LIGHT = '첫 빛', LORD = '잿빛 군주';
  const SHADOW_COLOR = { main: '#8c7fb0', dark: '#3a3150', light: '#ddd6f0' }, GRAY_COLOR = { main: '#9a9ca6', dark: '#44464e', light: '#e2e3e8' }; // 팀 색(render.js teamPalette)

  // ════════════ 새 유닛·건물 ════════════
  const spire = E.n_spire, seal = E.n_seal;
  RTS.mod({ entities: {
    // 심해 괴수: 깊은 물에서만 다니는 거대한 촉수 짐승(짐승 팀, 생산 불가)
    w_kraken: { kind: 'unit', name: '심해 괴수', abbr: '심', art: 'w_kraken', naval: true, wild: true, r: 1.4, hp: 1100, armor: 3, speed: 2.8, sight: 9, supply: 0, cost: { ore: 0 }, time: 1, tags: ['bio'],
      weapon: { damage: 40, range: 2.4, cooldown: 1.4, splash: 1, air: false }, desc: '바다 깊은 곳 잿빛에 홀린 거대한 촉수 괴수. 배와 물가를 휘감아 부순다' },
    n_seaheart: Object.assign({}, spire, { name: '잿빛 바다심장', abbr: '심', art: 'n_seaheart', size: [4, 4], hp: 6000, armor: 4, desc: '바다 깊은 곳에서 자란 거대한 잿빛 덩어리. 바다를 아프게 하고 괴수를 홀린다' }),
    n_lord: Object.assign({}, spire, { name: LORD, abbr: '군', art: 'n_lord', size: [5, 5], hp: 9000, armor: 5, sight: 10, desc: '잿빛 조각이 모두 모여 첫 빛을 덮은 것. 잿빛 심장이 남긴 마지막 꿈' }),
    n_altar: Object.assign({}, seal, { name: '첫 빛 제단', abbr: '제', art: 'n_altar', size: [3, 3], hp: 4500, armor: 3, sight: 9, desc: '첫 빛이 잠든 신전의 제단. 무너지면 첫 빛의 길이 끊긴다' }),
    p_shadow: Object.assign({}, E.p_hero, { name: SHADOW, abbr: '그', art: 'hero', glow: '#9b8cc8', desc: '잿빛 조각이 개척단의 다툼·조급함 같은 기억으로 만든 그림자. 빛을 찾아 헤맨다' }),
  } });
  for (const id of ['n_seaheart', 'n_lord', 'n_altar', 'p_shadow']) { delete E[id].id; delete E[id].key; }

  // ════════════ 맵 ════════════
  RTS.mod({ maps: {
    // ── 2부 「바다의 노래」 ──
    b2_coast: { name: '원시 지구 · 남쪽 해안', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 벨카의 철갑회가 기지를 세운 남쪽 바닷가',
      bases: [{ x: 66, y: 78 }, { x: 22, y: 22 }, { x: 98, y: 12 }, { x: 22, y: 74, ore: 6, vents: 1 }, { x: 52, y: 42, ore: 5, vents: 1 }],
      water: [[122, 52, 28], [92, 70, 8]], rocks: [[40, 60, 3], [76, 26, 3], [36, 30, 2.5], [60, 92, 2.5], [8, 48, 2.5]], clear: [[98, 88, 4], [84, 40, 4]] },
    b2_mangrove: { name: '원시 지구 · 노래하는 맹그로브', gen: 'free', camp: true, w: 120, h: 80, theme: 'jungle', bases: [], desc: '캠페인 · 바닷물이 드나드는 맹그로브 숲. 어디선가 노래가 들린다',
      water: [[30, 24, 7], [92, 60, 8], [60, 68, 6], [100, 28, 6]], shallow: [[50, 40, 10], [76, 44, 8], [24, 50, 6]],
      rocks: [[14, 30, 2.5], [44, 70, 2.5], [80, 14, 2.5], [112, 50, 2.5]], clear: [[8, 70, 5], [64, 40, 5], [112, 8, 5], [40, 52, 3], [70, 22, 3]] },
    b2_reef: { name: '원시 지구 · 산호초 만', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 산호초 섬마다 잿빛 해파리가 붙은 만',
      bases: [{ x: 40, y: 82 }, { x: 16, y: 20 }, { x: 100, y: 88 }, { x: 14, y: 58, ore: 5, vents: 1 }, { x: 60, y: 12, ore: 5, vents: 1 }],
      water: [[76, 46, 26]], clear: [[66, 40, 3.5], [88, 52, 3.5], [78, 28, 3]], rocks: [[30, 40, 3], [20, 92, 2.5], [104, 8, 2.5]] },
    b2_deep: { name: '원시 지구 · 깊은 바다', gen: 'free', camp: true, w: 128, h: 80, theme: 'jungle', bases: [], desc: '캠페인 · 끝없는 바다. 작은 섬들을 잇는 여울만 걸어서 건넌다',
      water: [[64, 40, 80]], fords: [[10, 40, 34, 24, 2.5], [34, 24, 66, 40, 2.5], [10, 40, 40, 58, 2.5], [40, 58, 66, 40, 2.5], [66, 40, 92, 22, 2.5], [66, 40, 94, 60, 2.5], [92, 22, 118, 40, 2.5], [94, 60, 118, 40, 2.5]],
      clear: [[10, 40, 7], [34, 24, 5], [40, 58, 5], [66, 40, 6], [92, 22, 5], [94, 60, 5], [118, 40, 6]] },
    b2_heart: { name: '원시 지구 · 바다의 심장', gen: 'free', camp: true, w: 120, h: 104, theme: 'jungle', desc: '캠페인 · 바다 한가운데 섬에서 거대한 잿빛이 맥동한다',
      bases: [{ x: 16, y: 90 }, { x: 16, y: 14 }, { x: 104, y: 90 }, { x: 104, y: 14, ore: 5, vents: 1 }, { x: 14, y: 52, ore: 5, vents: 1 }],
      water: [[60, 52, 30]], fords: [[28, 52, 54, 52, 2.6], [57, 47, 47, 39, 2.2], [63, 47, 73, 39, 2.2], [60, 58, 60, 70, 2.2]], clear: [[60, 52, 7], [46, 38, 3.5], [74, 38, 3.5], [60, 72, 3.5]], rocks: [[40, 96, 2.5], [80, 8, 2.5], [100, 52, 3]] },
    // ── 3부 「첫 빛」 ──
    c3_council: { name: '원시 지구 · 맹세의 돌', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 오래된 돌이 선 빈터. 세 진영이 처음으로 한자리에 모인다',
      bases: [{ x: 18, y: 78 }, { x: 18, y: 18 }, { x: 94, y: 80 }, { x: 94, y: 16 }, { x: 56, y: 88, ore: 5, vents: 1 }],
      rivers: [[0, 48, 30, 48, 2.5], [82, 48, 112, 48, 2.5]], fords: [[18, 42, 18, 54, 2.2], [94, 42, 94, 54, 2.2]],
      rocks: [[40, 30, 3], [72, 66, 3], [40, 66, 3], [72, 30, 3]], clear: [[56, 48, 6], [84, 46, 4], [60, 24, 4]] },
    c3_path: { name: '원시 지구 · 빛의 길', gen: 'free', camp: true, w: 136, h: 72, theme: 'jungle', bases: [], desc: '캠페인 · 오래된 빛 돌이 길을 따라 놓인 정글',
      walls: [[21, 72, 22, 34, 2.2], [53, 0, 54, 36, 2.2], [87, 72, 88, 36, 2.2], [117, 0, 118, 30, 2.2]],
      rocks: [[10, 12, 3], [10, 62, 3], [40, 60, 3], [70, 12, 3], [100, 62, 3], [128, 12, 3], [128, 64, 2.5]], clear: [[8, 40, 5], [34, 20, 5], [70, 52, 5], [104, 22, 5], [128, 40, 5]] },
    c3_temple: { name: '원시 지구 · 첫 빛의 신전', gen: 'free', camp: true, w: 112, h: 112, theme: 'jungle', desc: '캠페인 · 첫 빛이 잠든 신전 터. 북쪽 하늘에서 잿빛 폭풍이 몰려온다',
      bases: [{ x: 56, y: 86 }, { x: 22, y: 44 }, { x: 90, y: 44 }, { x: 22, y: 96, ore: 5, vents: 1 }, { x: 90, y: 96, ore: 5, vents: 1 }],
      rocks: [[40, 30, 3], [72, 30, 3], [8, 70, 2.5], [104, 70, 2.5], [56, 22, 2.5]], clear: [[56, 56, 6], [16, 10, 4], [96, 10, 4]] },
    c3_shadow: { name: '원시 지구 · 그림자 골짜기', gen: 'free', camp: true, w: 120, h: 96, theme: 'jungle', desc: '캠페인 · 그림자 개척단이 숨어 사는 골짜기',
      bases: [{ x: 16, y: 80 }, { x: 16, y: 18 }, { x: 100, y: 22 }, { x: 60, y: 84, ore: 5, vents: 1 }, { x: 60, y: 44, ore: 5, vents: 1 }],
      walls: [[36, 30, 46, 50, 2], [74, 50, 84, 70, 2]], rocks: [[30, 62, 3], [90, 80, 3], [104, 60, 2.5], [8, 50, 2.5]], clear: [[78, 24, 3.5], [98, 46, 3.5], [104, 6, 3]] },
    c3_final: { name: '원시 지구 · 첫 빛', gen: 'free', camp: true, w: 128, h: 128, theme: 'jungle', desc: '캠페인 · 대륙 한가운데 가장 오래된 나무. 그 아래에 첫 빛이 잠들어 있다',
      bases: [{ x: 18, y: 110 }, { x: 18, y: 18 }, { x: 110, y: 110 }, { x: 110, y: 18 }, { x: 64, y: 116, ore: 5, vents: 1 }, { x: 64, y: 12, ore: 5, vents: 1 }],
      rocks: [[40, 40, 3], [88, 88, 3], [40, 88, 3], [88, 40, 3], [8, 64, 2.5], [120, 64, 2.5]], clear: [[64, 64, 8], [64, 44, 4], [47, 76, 4], [81, 76, 4]] },
  } });

  // ════════════ 도구 ════════════
  // 지도자(벨카·세라)를 내 부대로: ★2 + 특전사 보정. 깃발 belka·sera에 id
  const LDEF = { belka: ['i_hero', BELKA], sera: ['s_hero', SERA] };
  const leader = (G, k, x, y) => { const u = mk(G, me, LDEF[k][0], x, y, 2, true); if (u) G.camp.flags[k] = u.id; return u; };
  const ldr = (G, k) => { const u = G.byId[G.camp.flags[k === 'hero' ? 'hero' : k]]; return u && !u.dead ? u : null; };
  const nearK = (G, k, x, y, r) => { const u = ldr(G, k); return !!u && (u.x - x) ** 2 + (u.y - y) ** 2 <= r * r; };
  // 지도자 규칙: 한별(mazeRule)에 더해, 나온 적 있는 벨카·세라가 쓰러지면 실패
  const rule = M => { M.stages.forEach(S => { const f0 = S.fail; S.fail = G => { for (const k of ['belka', 'sera']) if (G.camp.flags[k] !== undefined && !ldr(G, k)) return `${LDEF[k][1]}이(가) 쓰러졌습니다`; return f0 ? f0(G) : ''; }; }); return M; };
  const R = o => rule(mazeRule(o)), W = o => rule(war(o));
  const res = (G, t, ore, gas) => { G.teams[t].res.ore += ore; G.teams[t].res.gas += gas || 0; };
  const supply = G => res(G, me, 400, 150);
  const npcName = (G, name) => { const n = C().npc(G); if (n >= 0) G.teams[n].name = name; };
  // 수비대 진지(건물 + 경비), 잿빛 조각
  const OFF = [[0, 0], [4, 1], [-4, 1], [1, 4], [1, -4]];
  const outpost = (G, x, y, roles, tier, n, team) => { const t = team === undefined ? C().npc(G) : team, f = C().fac(G, t), ids = [];
    roles.forEach((r, k) => { const e = C().building(G, t, C().rid(f, r), x + OFF[k % 5][0], y + OFF[k % 5][1]); if (e) ids.push(e.id); });
    if (n) C().spawnAt(G, t, C().army(f, tier, C().n(G, n)), x, y + 3); return ids; };
  const shards = (G, flag, pts, def, guard) => { const t = C().npc(G); G.camp.flags[flag] = pts.map(([x, y]) => { const e = C().building(G, t, def || 'n_shard', x, y); if (guard) C().spawnAt(G, t, guard, x, y + 3); return e && e.id; }).filter(Boolean); };
  const have = (def, need, text) => ({ text, prog: G => [C().count(G, me, def), need] });
  const survive = (sec, text) => ({ text, prog: G => [Math.floor(RTS.campStageSec(G)), sec] });
  const sing = (key, k, x, y, need, text, label) => ({ text, key, need, at: [x, y, 5, label], acc: G => nearK(G, k, x, y, 5) && C().foesNear(G, x, y, 7) === 0 });
  const pickR = (G, arr) => arr[Math.floor(RTS.rand(G) * arr.length) % arr.length];
  // 짐승(1부)·심해 괴수·바다 무리
  const beasts = (G, kind, x, y, tgt) => { const L = RTS.S2_ARC1.packs[kind], n = C().n(G, L.length), list = []; for (let i = 0; i < n; i++) list.push(L[i % L.length]); return C().spawnAt(G, C().npc(G), list, x, y, tgt); };
  const target = (G, from) => heroOf(G) || C().nearest(G, undefined, from);
  // 심해 괴수는 한꺼번에 최대 2마리(어려움 3)까지만: 쌓이면 물가 기지가 감당하지 못한다(자동 플레이 2부 5장: 28분에 28마리)
  const kraken = (G, x, y, n) => { const alive = G.ents.filter(e => e.def === 'w_kraken' && !e.dead).length; if (alive >= (G.camp.level === 'hard' ? 3 : 2)) return []; const t = target(G, { x, y }); return C().spawnAt(G, C().npc(G), Array(n || 1).fill('w_kraken'), x, y, t && { x: t.x, y: t.y }); };
  const sea = (G, team, x, y, n) => { const t = C().nearest(G, undefined, { x, y }); if (t) C().spawnAt(G, team, C().army(C().fac(G, team), 'sea', C().n(G, n)), x, y, { x: t.x, y: t.y }); };
  const raid = (G, team, from, tier, n, say, who) => { const t = C().nearest(G, undefined, from); if (!t || team < 0) return; C().spawnAt(G, team, C().army(C().fac(G, team), tier, C().n(G, n)), from.x, from.y, { x: t.x, y: t.y }); if (say) RTS.campSay(G, who || AIDE, say); };
  const tierOf = K.tierOf;
  // 2부·3부 공통: 본진 옆에 지도자들
  const leadersAt = (G, ks) => { const h = C().hq(G, me) || heroOf(G); if (!h) return; ks.forEach((k, i) => leader(G, k, h.x + 3 + i * 2, h.y - 8)); };
  // 홀림이 풀린다(1편 최종장과 같은 방식): team의 남은 유닛·건물은 같은 편이 되어 멈춘다
  const free = (G, team) => { if (team < 0) return; const t = G.teams[team]; t.side = 0; if (t.aiState) t.aiState.hold = true; for (const e of G.ents) if (e.team === team && !e.dead && E[e.def].kind === 'unit') { e.order = null; e.path = null; } };

  // ════════════════════════ 2부 「바다의 노래」 ════════════════════════
  const SWARM_W = '홀린 원시 포자군락';
  const arc2 = [
    W({ id: 's2b_1', title: '1장 · 남쪽 해안', map: 'b2_coast',
      teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'mate', faction: 'ironclad', base: 1, name: '철갑회' }, { role: 'foe', faction: 'swarm', base: 2, name: SWARM_W, aiState: { hold: true, noTribe: true } }, { role: 'npc', faction: 'swarm', name: '바다의 무리' }],
      brief: ['불의 산의 열로 연산핵을 데운 정찰대장 오르도-7이 한별을 남쪽 바닷가로 이끈다. 그곳에 지휘관 벨카의 철갑회가 기지를 세웠다.', '바다에서는 잿빛 물을 마시고 사나워진 포자군락이 몰려온다. 조선소를 지어 고속정 둘을 띄우고, 바다 쪽 공격을 2분 버틴 뒤, 해안의 포자 둥지 둘을 부숴라.', '이번 장부터 지휘관 벨카도 함께 싸운다. 한별이나 벨카가 쓰러지면 실패.'],
      setup(G) { G.teams[me].res.ore += 250; G.teams[me].res.gas += 100; leadersAt(G, ['belka']); const h = C().hq(G, me); if (h) mk(G, me, 'i_duelist', h.x + 8, h.y - 9, 1);
        G.camp.flags.nests = [].concat(outpost(G, 98, 88, ['barracks', 'defense'], 2, 3), outpost(G, 84, 40, ['barracks', 'defense'], 2, 3)); },
      stages: [
        { say: [[SCOUT, '지휘관! 정찰대가 돌아왔습니다.'], [BELKA, '오르도-7… 녹이 없어졌군.'], [SCOUT, '개척단이 우리를 구했습니다. 화산의 열도 함께 가져왔고요.'], [BELKA, '…한별. 철갑회는 받은 것을 반드시 갚는다.'], [HERO, '갚지 않아도 된다. 대신 함께 가자.'], [AIDE, '바다 쪽이 수상해요. 조선소부터 지어요! (공병 N)']],
          goals: [have('p_dock', 1, '조선소 짓기 (물가)'), have('p_boat', 2, '고속정 2척')] },
        { say: [['', '— 바다 멀리서 노래 같은 신호가 들린다 —'], [BELKA, '…이 노래. 포자군락 여왕 세라의 신호다.'], [AIDE, '그런데 바다에서 오는 건 화난 포자충들이에요! 기지를 지켜요!']], goals: [survive(120, '바다 쪽 공격 버티기 (2분)')] },
        { enter: G => C().unhold(G), say: [[BELKA, '저들은 아픈 바다에서 왔다. 둥지를 치우되, 필요 이상으로 해치지 마라.'], [HERO, '해안의 둥지 둘. 길만 연다.']], marks: marksOf('nests', '포자 둥지'), goals: [razeIds('nests', '해안의 포자 둥지 둘 부수기', '포자 둥지')] }],
      events: [{ stage: 1, every: 28, from: 4, run: (G, n) => { sea(G, C().npc(G), 108, 54, 2 + Math.floor(n / 2)); if (n % 2 === 0) raid(G, C().foe(G), { x: 96, y: 20 }, tierOf(n), 2, n === 2 ? '북동쪽 해안에서도 와요!' : ''); } },
        { stage: 2, every: 60, from: 30, run: (G, n) => sea(G, C().npc(G), 108, 54, 2 + n) }],
      win: [[SERA, '…들리는가… 빛나는 자여…'], [AIDE, '대장님! 노래 신호가 또렷해졌어요. 서쪽 맹그로브 숲이에요!'], [BELKA, '세라가 갇혀 있는 모양이다. 내 부대 일부를 붙이겠다.']], carryOut: RTS.S2_ARC1.arcSquad }),

    R({ id: 's2b_2', title: '2장 · 세라의 노래', map: 'b2_mangrove', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: null, noBase: true, name: SWARM_W }, { role: 'npc', faction: 'swarm', name: SWARM_W }],
      brief: ['바닷물이 드나드는 맹그로브 숲. 노래는 숲 한가운데 섬에서 들려온다.', '여왕 세라를 가둔 잿빛 조각 둘을 부수고, 한별이 섬에 닿아 세라를 구하라. 그다음 세라와 함께 북동쪽 끝으로 빠져나가라.', '한별·벨카와 공병 1기 이상, 그리고 구한 뒤의 세라를 지켜라.'],
      setup(G, carry) { G.primal = true; hero(G, 8, 70); leader(G, 'belka', 10, 66); squadFrom(G, 10, 72, carry); supply(G);
        shards(G, 'cage', [[40, 52], [70, 22]], 'n_shard', ['s_claw', 's_claw', 's_spitter']); const n = C().npc(G);
        G.camp.flags.siege = C().spawnAt(G, n, C().army('swarm', 2, C().n(G, 5)), 64, 44); C().spawnAt(G, n, ['s_swimmer', 's_lurker'], 30, 30); C().spawnAt(G, n, ['s_swimmer', 's_swimmer'], 92, 52); },
      stages: [
        { say: [[HERO, '노래가 저 섬에서 들린다.'], [BELKA, '섬 둘레에 잿빛 결정이 박혀 있다. 저것이 여왕을 묶어 두고 있다.']], marks: marksOf('cage', '잿빛 조각'), goals: [razeIds('cage', '세라를 가둔 잿빛 조각 둘 부수기', '잿빛 조각')] },
        { say: [[SERA, '…빛이… 가까워졌다…'], [HERO, '섬으로 간다!']],
          goals: [{ text: '한별이 숲 한가운데 섬에 닿기', key: 'met', at: [64, 40, 5, '세라의 섬'], test: G => nearK(G, 'hero', 64, 40, 5),
            done: G => { leader(G, 'sera', 64, 40); for (const d of ['s_claw', 's_claw', 's_claw', 's_nurse']) mk(G, me, d, 66, 42, 1); RTS.campSay(G, ULIM, '여왕님! 빛나는 분이 오셨어요!'); } }] },
        { say: [[SERA, '고맙다, 빛나는 자여. 이 바다는 아프다. 아이들이 잿빛 물을 마시고 앓는다.'], [SERA, '바다 깊은 곳에 커다란 잿빛이 있다. 우리 힘만으로는 그 깊이까지 못 간다.'], [BELKA, '깊이 잠수하는 기계라면 우리가 만든다.'], [HERO, '그럼 셋이 함께 간다. 먼저 이 숲을 빠져나가자.']],
          goals: [exitGoal('exit', 112, 8, 5, '북동쪽 끝에 도착 (한별 + 공병)', '숲 끝'), { text: '세라도 함께 도착', key: 'seraOut', test: G => nearK(G, 'sera', 112, 8, 7) }] }],
      events: [{ every: 55, from: 45, run: (G, n) => { const [x, y] = pickR(G, [[4, 30], [60, 4], [118, 70], [96, 76]]), t = target(G, { x, y }); if (t) C().spawnAt(G, C().npc(G), C().army('swarm', n < 3 ? 1 : 2, C().n(G, 3 + Math.floor(n / 2))), x, y, { x: t.x, y: t.y }); if (n === 1) RTS.campSay(G, AIDE, '덤불 속에서 홀린 포자충이 와요!'); } }],
      win: [[ULIM, '여왕님, 바닷가에 우리 둥지 자리가 있어요!'], [SERA, '철갑회의 잠수 기계, 개척단의 빛… 그리고 우리 노래. 이제 바다로 간다.']], carryOut: squadOut }),

    W({ id: 's2b_3', title: '3장 · 잠수 기계', map: 'b2_reef',
      teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'mate', faction: 'ironclad', base: 1, name: '철갑회' }, { role: 'foe', faction: 'swarm', base: 2, name: SWARM_W, aiState: { noTribe: true } }, { role: 'npc', faction: 'swarm', name: '잿빛 해파리' }],
      brief: ['깊은 바다로 가려면 물속을 다니는 배가 필요하다. 산호초 섬마다 붙은 「잿빛 해파리」가 물을 더럽히고, 물속에는 홀린 심연충이 숨어 있다.', '조선소(강화 1단계로 지어 두었다)에서 고속정을 뽑고, 고속정 2척을 모아 길게 눌러 합체하면 잠항정이 된다. 잠항정 2척을 만들고 산호초의 잿빛 해파리 셋을 부숴라.', '한별·벨카·세라가 쓰러지면 실패.'],
      setup(G) { res(G, me, 500, 200); leadersAt(G, ['belka', 'sera']); C().building(G, me, 'p_dock', 56, 66, 1);
        shards(G, 'jelly', [[66, 40], [88, 52], [78, 28]]); const n = C().npc(G); for (const [x, y] of [[72, 46], [82, 40], [70, 32]]) C().spawnAt(G, n, ['s_lurker', 's_swimmer'], x, y); },
      stages: [
        { say: [[BELKA, '철갑회 부두에서도 장어봇을 만들겠다. 개척단은 잠항정을 맡아라.'], [AIDE, '고속정 2척을 조선소 근처에 모아서 길게 누르고 「합체」! 잠항정이 돼요.']], goals: [have('p_sub', 2, '잠항정 2척 만들기 (고속정 2척 합체)')] },
        { say: [[SERA, '물속 아이들이 울고 있다. 해파리를 떼어 내라.'], [AIDE, '잠항정은 물속에 숨어서 다녀요. 섬 가까이 가서 쏴요!']], marks: marksOf('jelly', '잿빛 해파리'), goals: [razeIds('jelly', '산호초의 잿빛 해파리 셋 부수기', '잿빛 해파리')] }],
      events: [{ every: 70, from: 90, run: (G, n) => { sea(G, C().foe(G), 96, 56, 2 + Math.floor(n / 2)); if (n === 1) RTS.campSay(G, SERA, '홀린 헤엄충이 온다. 아직 우리를 적으로 안다.'); } }],
      win: [[ULIM, '물빛이 맑아져요!'], [BELKA, '잠수 기계 준비 완료. 이제 깊은 바다다.'], [SERA, '바다 깊은 곳으로 가는 물길을 안다. 따라와라.']], carryOut: squadOut }),

    R({ id: 's2b_4', title: '4장 · 깊은 바다', map: 'b2_deep', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: null, noBase: true, name: SWARM_W }, { role: 'npc', faction: 'swarm', name: '심해의 무리' }],
      brief: ['끝없는 바다. 작은 섬들을 잇는 여울만 걸어서 건널 수 있다. 바다 밑에서는 잿빛에 홀린 심해 괴수가 깨어났다.', '함대(잠항정·고속정·수송선)로 바다를 지키며, 섬 셋에 박힌 잿빛 조각을 부숴라. 그다음 동쪽 끝 섬, 깊은 바다의 문턱에 닿아라.', '한별·벨카·세라와 공병 1기 이상을 지켜라.'],
      setup(G, carry) { G.primal = true; hero(G, 8, 40); leader(G, 'belka', 10, 36); leader(G, 'sera', 10, 44); squadFrom(G, 12, 40, carry); supply(G);
        for (const [d, x, y] of [['p_sub', 20, 32], ['p_sub', 20, 48], ['p_boat', 18, 28], ['p_boat', 18, 52], ['p_transport', 22, 40], ['i_eel', 24, 30]]) mk(G, me, d, x, y, 1); for (let i = 0; i < 2; i++) mk(G, me, 'p_worker', 6, 38 + i * 2, 0); // 여울에서 심해 괴수에게 공병을 잃기 쉬워 둘 더
        shards(G, 'deep', [[40, 58], [92, 22], [94, 60]], 'n_shard', ['s_claw', 's_spitter', 's_claw']); const n = C().npc(G);
        for (const [x, y] of [[52, 18], [52, 66], [80, 40], [106, 20]]) C().spawnAt(G, n, ['s_lurker', 's_swimmer'], x, y); C().spawnAt(G, n, ['w_kraken'], 80, 70); },
      stages: [
        { say: [[SERA, '이 바다 밑에 커다란 잿빛이 있다. 섬마다 박힌 조각이 그 뿌리다.'], [BELKA, '함대는 물을, 우리는 여울을 맡는다.'], [AIDE, '심해 괴수는 물에서만 다녀요! 여울 한가운데선 조심해요!']], marks: marksOf('deep', '잿빛 조각'), goals: [razeIds('deep', '섬 셋의 잿빛 조각 부수기', '잿빛 조각')] },
        { say: [[SERA, '뿌리가 끊겼다. 깊은 곳의 잿빛이 화가 났다.'], [HERO, '동쪽 끝 섬으로!']], goals: [exitGoal('exit', 118, 40, 5, '동쪽 끝 섬(깊은 바다의 문턱)에 도착 (한별 + 공병)', '바다의 문턱')] }],
      events: [{ every: 50, from: 40, run: (G, n) => { const [x, y] = pickR(G, [[52, 8], [52, 72], [80, 8], [80, 72], [110, 70]]); if (n % 3 === 2) kraken(G, x, y); else { const t = target(G, { x, y }); if (t) C().spawnAt(G, C().npc(G), C().army('swarm', 'sea', C().n(G, 2 + Math.floor(n / 2))), x, y, { x: t.x, y: t.y }); }
        if (n === 3) RTS.campSay(G, AIDE, '바다가 출렁여요! 심해 괴수예요!'); } }, { stage: 1, at: 3, run: G => { kraken(G, 106, 70); kraken(G, 106, 10); } }],
      win: [[SERA, '여기서부터가 진짜 깊은 바다다.'], [WILDQ, '…먼 곳의 여왕이여… 너희가 왔구나…'], [SERA, '원시 여왕의 목소리다. 바다의 심장 가까이에서 우리를 기다린다.']], carryOut: squadOut }),

    W({ id: 's2b_5', title: '5장 · 바다의 심장', map: 'b2_heart', music: 'boss',
      teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'mate', faction: 'ironclad', base: 1, name: '철갑회' }, { role: 'foe', faction: 'swarm', base: 2, name: SWARM_W, aiState: { hold: true, noTribe: true }, boost: { easy: 1, normal: 1.05, hard: 1.15 } }, { role: 'npc', faction: 'swarm', name: '잿빛 바다심장' }],
      brief: ['바다 한가운데 섬에서 「잿빛 바다심장」이 맥동한다. 바다를 아프게 하고 원시 포자군락과 심해 괴수를 홀리는 뿌리다.', '심장을 지키는 잿빛 산호 셋을 부수고 바다심장을 무너뜨려라. 서쪽 여울로 심장의 섬까지, 섬에서 산호 섬마다 여울로 걸어갈 수 있다.', '마지막으로 세라가 심장이 있던 자리에서 노래해 바다를 씻어 내야 한다. 한별·벨카·세라가 쓰러지면 실패.'],
      setup(G) { res(G, me, 400, 200); leadersAt(G, ['belka', 'sera']); const n = C().npc(G);
        shards(G, 'coral', [[46, 38], [74, 38], [60, 72]], 'n_shard', ['s_lurker']); G.camp.flags.heart = [C().building(G, n, 'n_seaheart', 60, 52).id]; C().spawnAt(G, n, C().army('swarm', 3, C().n(G, 5)), 58, 56); },
      stages: [
        { say: [[WILDQ, '…저 심장이… 우리 아이들을… 아프게 한다…'], [SERA, '원시 여왕이여, 조금만 버텨라.'], [BELKA, '산호 셋이 심장을 지킨다. 산호부터.']], marks: marksOf('coral', '잿빛 산호'), goals: [razeIds('coral', '잿빛 산호 셋 부수기', '잿빛 산호')] },
        { enter: G => C().unhold(G), say: [['잿빛 바다심장', '…깊은… 어둠… 혼자… 차갑다…'], [HERO, '심장이 드러났다. 모두 함께!'], [AIDE, '홀린 포자군락이 심장을 지키러 몰려와요!']], marks: marksOf('heart', '잿빛 바다심장'), goals: [razeIds('heart', '잿빛 바다심장 무너뜨리기', '바다심장')] },
        { say: [[ULIM, '심장이 무너졌어요! 그런데 바다는 아직 잿빛이에요.'], [SERA, '이제 내 차례다. 모두, 내가 노래하는 동안 지켜 다오.']], goals: [sing('song', 'sera', 60, 52, 20, '세라가 심장이 있던 자리에서 노래하기 (20초, 둘레에 적이 없을 때)', '바다의 노래')] }],
      events: [{ every: 90, from: 60, run: (G, n) => { kraken(G, n % 2 ? 40 : 80, 52, 1); if (n === 1) RTS.campSay(G, AIDE, '심해 괴수가 바다심장을 지키러 와요!'); } },
        { stage: 1, every: 75, from: 40, run: (G, n) => raid(G, C().foe(G), { x: 100, y: 84 }, tierOf(n), 2) }, { stage: 2, every: 15, from: 4, run: (G, n) => { if (n <= 3) kraken(G, n % 2 ? 44 : 76, n % 2 ? 66 : 38, 1); } }],
      win: [['', '— 노래가 바다로 번져 나간다. 잿빛이 녹아내리고, 물빛이 푸르게 돌아온다 —'], [WILDQ, '…아이들이… 웃는다…'], [WILDQ, '먼 곳의 여왕이여, 빛나는 자여, 쇠의 지휘관이여. 원시 포자군락은 오늘을 잊지 않으리라.'], [SERA, '이제 우리는 한 바다의 아이들이다.'],
        [WILDQ, '…너희가 찾는 「첫 빛」은 대륙 한가운데, 가장 오래된 나무 아래 잠들어 있다. 하지만 잿빛 조각들도 그곳으로 모여들고 있다…'], ['', '— 광맥전선2 2부 「바다의 노래」 끝 · 포자군락과 화합했다 —']] }),
  ];

  // ════════════════════════ 3부 「첫 빛」 ════════════════════════
  const SH = '그림자 개척단', GRAY = '잿빛 군단';
  // 같은 진영(개척단)이라 색이 같으므로 그림자·잿빛 팀은 색을 따로 준다(render.js teamPalette가 t.color를 쓴다)
  const tint = (G, team, color) => { if (team >= 0 && G.teams[team]) G.teams[team].color = color; };
  const three = (b0, b1, b2, foe, npc) => [{ role: 'me', faction: 'pioneers', base: b0 }, { role: 'mate', faction: 'ironclad', base: b1, name: '철갑회' }, { role: 'mate', faction: 'swarm', base: b2, name: '원시 포자군락' }, foe, npc];
  const shLine = G => pickR(G, ['…빛… 우리에게도… 빛을…', '…왜 너희만… 빛나지…', '…차갑다… 우리는 버려진 기억…']);
  // 빛 기둥에 필요한 시간(초): 견습 지휘관 계급(마음의 빛 수련·학습으로 모은 빛, app.js가 flags.light에 넣는다)마다 1초씩 줄어든다(12 → 최소 6)
  const lightNeed = G => Math.max(6, 12 - ((G.camp.flags.light || {}).i || 0));
  const shLineFixed = ['', '…빛 돌을… 밝히지 마라…', '…그 빛을… 우리에게…'];
  // 귀환할 유닛: 내 팀(배 제외)
  const homeward = G => G.ents.filter(e => e.team === me && !e.dead && E[e.def].kind === 'unit' && !e.cloneOf && !E[e.def].naval);
  const altarFail = G => (C().alive(G, [G.camp.flags.altar]) ? '' : '첫 빛 제단이 무너졌습니다');
  const arc3 = [
    W({ id: 's2c_1', title: '1장 · 세 진영의 맹세', map: 'c3_council',
      teams: three(0, 1, 2, { role: 'foe', faction: 'pioneers', base: 3, name: SH, aiState: { hold: true, noTribe: true } }, { role: 'npc', faction: 'pioneers', name: SH + ' 진지' }),
      brief: ['개척단·철갑회·포자군락이 처음으로 한자리에 모였다. 빈터 한가운데 「맹세의 돌」 앞에서 세 지도자가 손을 잡기로 했다.', '한별·벨카·세라가 모두 맹세의 돌에 닿아라. 그런데 개척단을 닮은 검은 부대가 다가온다. 2분 30초를 버틴 뒤, 그들의 진지 둘을 부숴라.', '한별·벨카·세라가 쓰러지면 실패.'],
      setup(G) { res(G, me, 300, 100); leadersAt(G, ['belka', 'sera']); tint(G, 3, SHADOW_COLOR); tint(G, 4, SHADOW_COLOR);
        G.camp.flags.camps = [].concat(outpost(G, 84, 46, ['barracks', 'defense'], 2, 3), outpost(G, 60, 24, ['barracks', 'defense'], 2, 3)); },
      stages: [
        { say: [[HERO, '맹세의 돌이다. 모두 모이자.'], [BELKA, '철갑회는 개척단에게 빚을 졌다.'], [SERA, '포자군락은 개척단과 철갑회에게 바다를 빚졌다.']],
          goals: [{ text: '한별·벨카·세라가 맹세의 돌에 닿기', key: 'oath', at: [56, 48, 5, '맹세의 돌'], test: G => ['hero', 'belka', 'sera'].every(k => nearK(G, k, 56, 48, 5)) }] },
        { say: [[HERO, '우리는 서로를 이기려고 온 게 아니다. 함께 살려고 왔다.'], [BELKA, '지킨다. 이 땅과, 서로를.'], [SERA, '노래한다. 모두의 아이들을 위해.'], ['', '— 세 진영이 맹세했다 —'], [AIDE, '대장님! 북동쪽에서… 우리 개척단 같은 부대가 와요. 그런데 온통 검은색이에요!'], [SH, '…빛… 우리에게도… 빛을…']],
          goals: [survive(150, '그림자 부대의 공격 버티기 (2분 30초)')] },
        { enter: G => C().unhold(G), say: [[HERO, '…저들은 우리 그림자다. 잿빛 조각이 우리 기억으로 만든.'], [SERA, '다툼, 조급함, 욕심… 잿빛이 좋아하는 것들이지.'], [BELKA, '일단 진지부터 치운다.']], marks: marksOf('camps', '그림자 진지'), goals: [razeIds('camps', '그림자 개척단 진지 둘 부수기', '그림자 진지')] }],
      events: [{ stage: 1, every: 32, from: 6, run: (G, n) => raid(G, C().foe(G), n % 2 ? { x: 94, y: 24 } : { x: 70, y: 10 }, tierOf(n), 3, n === 2 ? shLine(G) : '', SH) }],
      win: [[SH, '…빛을… 왜… 나누지 않지…'], [HERO, '…나눌 수 있다면 나누고 싶다.'], [WILDQ, '첫 빛으로 가는 길에 오래된 빛 돌이 놓여 있다. 그 돌을 밝히며 가라.']], carryOut: RTS.S2_ARC1.arcSquad }),

    R({ id: 's2c_2', title: '2장 · 빛의 길', map: 'c3_path', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'pioneers', base: null, noBase: true, name: SH }, { role: 'npc', faction: 'pioneers', name: SH }],
      brief: ['첫 빛으로 가는 정글 길. 오래된 「빛 돌」 셋이 길을 따라 놓여 있다. 빛 돌을 밝혀야 다음 길이 보인다.', '빛 돌 둘레에 내 부대가 있고 적이 없을 때 빛이 차오른다. 그림자 부대와 짐승이 빛을 막으러 온다.', '빛 돌 셋을 차례로 밝히고 동쪽 끝으로 가라. 한별·벨카·세라와 공병 1기 이상을 지켜라.'],
      setup(G, carry) { G.primal = true; hero(G, 8, 40); leader(G, 'belka', 10, 36); leader(G, 'sera', 10, 44); squadFrom(G, 12, 40, carry); supply(G); tint(G, 1, SHADOW_COLOR); tint(G, 2, SHADOW_COLOR);
        const n = C().npc(G); for (const [x, y] of [[40, 14], [62, 60], [96, 18], [112, 50]]) C().spawnAt(G, n, C().army('pioneers', 2, C().n(G, 3)), x, y); beasts(G, 'raptors', 76, 30); },
      stages: [['stone1', 34, 20, '첫째 빛 돌'], ['stone2', 70, 52, '둘째 빛 돌'], ['stone3', 104, 22, '셋째 빛 돌']].map(([key, x, y, label], i) => ({
        say: [[[HERO, '첫째 빛 돌이다. 북쪽으로 돌아서 간다.'], [AIDE, '빛 돌이 밝혀졌어요! 다음은 남쪽이에요.'], [AIDE, '둘째도 밝혔어요! 셋째는 북쪽 끝이에요.']][i], i === 0 ? [SERA, '빛 돌 곁에 오래 머물면 빛이 차오른다.'] : [SH, shLineFixed[i]]],
        goals: [{ text: `${label} 밝히기 (둘레에 적이 없을 때)`, key, need: 14, at: [x, y, 5, label], acc: G => C().near(G, x, y, 5) && C().foesNear(G, x, y, 7) === 0 }] }))
        .concat([{ say: [[AIDE, '빛 돌 셋이 모두 밝혀졌어요! 빛이 동쪽을 가리켜요.'], [HERO, '첫 빛의 신전이다. 가자!']], goals: [exitGoal('exit', 128, 40, 5, '동쪽 끝 신전 입구에 도착 (한별 + 공병)', '신전 입구')] }]),
      events: [{ every: 45, from: 40, run: (G, n) => { const [x, y] = pickR(G, [[4, 6], [4, 66], [70, 4], [70, 68], [130, 6], [130, 66]]), t = target(G, { x, y }); if (!t) return;
        if (n % 3 === 2) beasts(G, pickR(G, ['raptors', 'bugs']), x, y, { x: t.x, y: t.y }); else C().spawnAt(G, C().npc(G), C().army('pioneers', n < 3 ? 1 : 2, C().n(G, 3 + Math.floor(n / 2))), x, y, { x: t.x, y: t.y }); } }],
      win: [[SERA, '…따뜻한 기운이 땅속에서 올라온다.'], [BELKA, '신전이다. 그런데 북쪽 하늘이… 잿빛이다.']], carryOut: squadOut }),

    W({ id: 's2c_3', title: '3장 · 잿빛 폭풍', map: 'c3_temple',
      teams: three(0, 1, 2, { role: 'foe', faction: 'pioneers', base: null, noBase: true, name: SH, aiState: { hold: true, noTribe: true } }, { role: 'npc', faction: 'pioneers', name: '잿빛 폭풍' }),
      brief: ['첫 빛의 신전 터. 가운데 「첫 빛 제단」이 있고, 둘레에 방어포탑 셋을 세워 두었다. 잿빛 조각들이 첫 빛을 덮으려고 폭풍처럼 몰려온다.', '세 진영이 함께 제단을 3분 동안 지켜라. 그다음 북쪽에서 폭풍을 일으키는 잿빛 첨탑 둘을 무너뜨려라.', '제단이 무너지거나 한별·벨카·세라가 쓰러지면 실패.'],
      setup(G) { res(G, me, 400, 150); leadersAt(G, ['belka', 'sera']); tint(G, 3, SHADOW_COLOR); tint(G, 4, GRAY_COLOR); G.camp.flags.altar = C().building(G, me, 'n_altar', 56, 56).id; const df = RTS.defs.factions.pioneers.defense; for (const [x, y] of [[50, 52], [62, 52], [56, 62]]) C().building(G, me, df, x, y); for (const k of ['hero', 'belka', 'sera']) { const u = G.byId[G.camp.flags[k]]; if (u) { u.x = u.px = 56 + (k === 'belka' ? -3 : k === 'sera' ? 3 : 0); u.y = u.py = 60; } }
        const n = C().npc(G); G.camp.flags.storm = [[16, 10], [96, 10]].map(([x, y]) => C().building(G, n, 'n_spire', x, y).id); for (const [x, y] of [[16, 14], [96, 14]]) C().spawnAt(G, n, C().army('pioneers', 3, C().n(G, 4)), x, y); },
      stages: [
        { say: [[SERA, '제단 아래에서 무언가 숨 쉰다. 첫 빛이다.'], [BELKA, '세 방향에서 온다. 철갑회는 서쪽, 포자군락은 동쪽을 맡는다.'], [HERO, '개척단은 가운데. 제단을 지킨다!']], goals: [survive(180, '첫 빛 제단 지키기 (3분)')], fail: altarFail },
        { say: [[AIDE, '폭풍이 약해졌어요! 북쪽 첨탑 둘이 폭풍을 일으켜요!'], [HERO, '첨탑을 무너뜨린다.']], marks: marksOf('storm', '잿빛 첨탑'), goals: [razeIds('storm', '북쪽의 잿빛 첨탑 둘 무너뜨리기', '잿빛 첨탑')], fail: altarFail }],
      events: [{ stage: 0, every: 30, from: 15, run: (G, n) => { const F = [[56, 4], [6, 8], [106, 8]][n % 3], tgt = G.byId[G.camp.flags.altar]; const t = C().npc(G);
          C().spawnAt(G, t, C().army('pioneers', tierOf(n), C().n(G, 3 + Math.floor(n / 2))), F[0], F[1], tgt && !tgt.dead ? { x: tgt.x, y: tgt.y } : undefined); if (n === 1) RTS.campSay(G, AIDE, '잿빛 폭풍 속에서 그림자 부대가 나와요!'); if (n % 4 === 0) beasts(G, 'rex', F[0], F[1], tgt && { x: tgt.x, y: tgt.y }); } },
        { stage: 1, every: 50, from: 20, run: (G, n) => raid(G, C().npc(G), { x: 56, y: 6 }, 2, 3 + n) }],
      win: [[LIGHT, '…………'], [SERA, '…들었나? 제단 아래에서… 누군가 우리를 불렀다.'], [HERO, '첫 빛이다. 그런데 그림자 부대가 아직 남았다.'], [BELKA, '그림자 골짜기. 저들이 숨는 곳이다.']] }),

    W({ id: 's2c_4', title: '4장 · 그림자의 눈물', map: 'c3_shadow',
      teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'mate', faction: 'ironclad', base: 1, name: '철갑회' }, { role: 'foe', faction: 'pioneers', base: 2, name: SH, aiState: { noTribe: true }, boost: { easy: 1, normal: 1.05, hard: 1.15 } }, { role: 'npc', faction: 'pioneers', name: '잿빛 사슬' }],
      brief: ['그림자 골짜기. 그림자 개척단은 잿빛 조각이 개척단의 다툼·조급함·욕심 같은 기억으로 만든 그림자다. 그들을 묶은 「잿빛 사슬」 셋이 골짜기에 박혀 있다.', '사슬 셋을 부수면 그림자들이 싸움을 멈춘다. 그때 한별이 그림자 대장에게 다가가 빛을 나눠라(곁에 8초 머물기).', '이기는 것이 아니라 함께 사는 법을 찾는 싸움이다. 한별·벨카·세라가 쓰러지면 실패.'],
      setup(G) { res(G, me, 350, 150); leadersAt(G, ['belka', 'sera']); tint(G, 2, SHADOW_COLOR); tint(G, 3, GRAY_COLOR);
        shards(G, 'chains', [[78, 24], [98, 46], [104, 6]], 'n_shard', C().army('pioneers', 2, 2)); },
      stages: [
        { say: [[SH, '…빛을 가진 자들… 우리를 또 버리러 왔나…'], [HERO, '버리러 온 게 아니다.'], [SERA, '사슬이 저들을 묶고 있다. 저 사슬이 화를 부풀린다.']], marks: marksOf('chains', '잿빛 사슬'), goals: [razeIds('chains', '잿빛 사슬 셋 부수기', '잿빛 사슬')] },
        { enter: G => { const f = C().foe(G), h = C().hq(G, f) || { x: 100, y: 22 }; free(G, f); const n = C().npc(G); free(G, n);
            const u = mk(G, f, 'p_shadow', h.x - 4, h.y + 5, 2); if (u) { G.camp.flags.shadow = u.id; u.order = null; } },
          say: [['', '— 사슬이 끊어지자 그림자들이 무기를 내린다 —'], [SHADOW, '…왜… 우리를 부수지 않지?'], [HERO, '너희도 우리였으니까.'], [AIDE, '그림자 대장이 본진 앞에 서 있어요. 대장님이 직접 가요!']],
          goals: [{ text: '한별이 그림자 대장 곁에 머물기 (8초)', key: 'share', need: 8, acc: G => { const s = ldr(G, 'shadow'), h = heroOf(G); return !!s && !!h && (s.x - h.x) ** 2 + (s.y - h.y) ** 2 <= 16; } }],
          marks: G => { const s = ldr(G, 'shadow'); return s ? [{ x: s.x, y: s.y, r: 4, label: SHADOW }] : []; } }],
      events: [{ stage: 0, every: 70, from: 100, run: (G, n) => raid(G, C().foe(G), { x: 96, y: 30 }, tierOf(n + 2), 3, n === 1 ? shLine(G) : '', SH) }],
      win: [[SHADOW, '…따뜻하다.'], [SHADOW, '우리는 너희가 싸울 때, 서두를 때, 더 갖고 싶을 때 남긴 마음이었다. 잿빛이 그걸 모아 우리를 만들었다.'], [HERO, '그 마음도 우리 것이다. 버리지 않고, 다스리며 함께 가겠다.'], [SHADOW, '…그렇다면 그림자 개척단도 첫 빛으로 가겠다.'], ['', '— 그림자 개척단과 화합했다 —']] }),

    W({ id: 's2c_5', title: '5장 · 첫 빛 (최종장)', map: 'c3_final', music: 'boss', light: true, s2end: true,
      teams: three(0, 1, 2, { role: 'foe', faction: 'pioneers', base: 3, name: GRAY, aiState: { noTribe: true }, boost: { easy: 1, normal: 1.1, hard: 1.2 } }, { role: 'npc', faction: 'pioneers', name: LORD }),
      brief: ['대륙 한가운데 가장 오래된 나무. 그 아래 잠든 첫 빛을, 모든 잿빛 조각이 모여 만든 「잿빛 군주」가 덮으려 한다.', '나무 둘레의 빛 기둥 셋을 밝혀라: 앎의 기둥(북)은 한별, 지킴의 기둥(서남)은 벨카, 생명의 기둥(동남)은 세라가 곁에 머물러야 밝혀진다. 견습 지휘관이 모은 빛이 많을수록 빨리 밝혀진다.', '기둥이 모두 밝혀지면 잿빛 군주가 드러난다. 무너뜨리고 첫 빛을 깨워라. 한별·벨카·세라가 쓰러지면 실패.'],
      setup(G) { res(G, me, 500, 200); leadersAt(G, ['belka', 'sera']); tint(G, 3, GRAY_COLOR); tint(G, 4, GRAY_COLOR);
        const h = C().hq(G, me); if (h) { const s = mk(G, me, 'p_shadow', h.x + 10, h.y - 6, 2); if (s) G.camp.flags.shadow = s.id; }
        const n = C().npc(G); for (const [x, y] of [[64, 50], [52, 72], [76, 72]]) C().spawnAt(G, n, C().army('pioneers', 3, C().n(G, 3)), x, y); },
      stages: [
        { say: G => { const L = G.camp.flags.light || { i: 0, name: '견습 지휘관' }; return [[HERO, '저 나무 아래다.'], [LORD, '…빛나는 자들… 또 왔구나… 이번에는 놓치지 않는다…'], [AIDE, `견습 지휘관이 모아 준 빛(지금 계급: ${L.name})이 기둥에 스며들어요! 계급이 높을수록 빛 기둥이 빨리 밝혀져요.`], [BELKA, '기둥 셋. 지도자마다 하나씩이다.']]; },
          goals: [['know', 'hero', 64, 44, '앎의 기둥 (한별)'], ['guard', 'belka', 47, 76, '지킴의 기둥 (벨카)'], ['life', 'sera', 81, 76, '생명의 기둥 (세라)']].map(([key, k, x, y, label]) => ({ text: `${label} 밝히기`, key, need: 12, at: [x, y, 4, label],
            acc: G => nearK(G, k, x, y, 4) && C().foesNear(G, x, y, 6) === 0 })).map(g => Object.assign(g, { need: lightNeed })) },
        { enter: G => { const n = C().npc(G); G.camp.flags.lord = [C().building(G, n, 'n_lord', 64, 64).id]; C().spawnAt(G, n, C().army('pioneers', 'boss', C().n(G, 1)).concat(C().army('pioneers', 3, C().n(G, 5))), 64, 70); },
          say: [['', '— 빛 기둥 셋이 하늘로 솟는다. 나무 아래 잿빛이 갈라지며 거대한 형체가 드러난다 —'], [LORD, '…나는 잿빛 심장이 남긴 꿈… 홀로 남은 외로움…'], [HERO, '외로웠다면 함께하면 된다. 하지만 첫 빛을 덮게 둘 수는 없다!']], marks: marksOf('lord', LORD), goals: [razeIds('lord', '잿빛 군주 무너뜨리기', LORD)] },
        { enter: G => { free(G, C().foe(G)); for (const e of G.ents) if (e.team === C().npc(G) && !e.dead && E[e.def].kind === 'unit') RTS.kill(G, e, null, true); },
          say: [['', '— 잿빛 군주가 무너지고, 나무 아래에서 하얀 빛이 솟아오른다 —'], [LIGHT, '…오래 기다렸다, 빛을 모은 아이들아.'], [LIGHT, '잿빛 심장도 처음엔 나의 작은 조각이었다. 혼자 오래 남아 외로워졌을 뿐.'], [LIGHT, '너희가 서로를 아끼는 마음으로, 이제 그 외로움도 쉴 수 있다.'], ['', '— 첫 빛이 퍼져 나가며 원시 지구의 잿빛 조각이 모두 씻겨 나간다 —']],
          goals: [{ text: '첫 빛 지켜보기', key: 'opened', test: G => !!G.camp.flags.portal }] },
        { say: [[LIGHT, '이제 너희가 온 곳으로 돌아가라. 회색 대지에도 빛이 필요하다.'], [SERA, '…원시 여왕과 아이들은 여기 남는다. 이 바다는 이제 그들의 것이다.'], [BELKA, '오르도-7과 철갑회 일부도 남겠다. 이 땅을 지키려고 만들어졌으니.'], [SHADOW, '…그림자는 빛 곁에 있어야 한다. 우리도 함께 간다.'], [HERO, '모두, 차원문으로!']],
          goals: [{ text: '차원문으로 들어가기', key: 'home', test: G => (G.camp.flags.inN || 0) > 0 && (homeward(G).every(u => u.inside) || RTS.campStageSec(G) > 50) }] }],
      events: [{ stage: 0, every: 45, from: 30, run: (G, n) => raid(G, C().foe(G), { x: 106, y: 22 }, tierOf(n + 2), 3) }, { stage: 1, every: 40, from: 20, run: (G, n) => raid(G, C().foe(G), { x: 100, y: 28 }, 3, 3 + n) },
        { stage: 2, at: 12, run: G => { G.camp.flags.portal = [64, 64]; G.camp.flags.portalAt = G.tick; RTS.emit(G, 'portal', { x: 64, y: 64, open: true }); } },
        { stage: 3, at: 18, run: G => { for (const u of homeward(G)) RTS.issue(G, u, { type: 'move', x: 64 + (u.id % 5 - 2) * .3, y: 64 + (u.id % 3 - 1) * .3 }); RTS.emit(G, 'portal', { x: 64, y: 64, march: true }); } },
        { stage: 3, every: .5, from: 18, scale: false, run: G => { let k = G.camp.flags.inN || 0; for (const u of homeward(G)) if (!u.inside && (u.x - 64) ** 2 + (u.y - 64) ** 2 < 2.8 * 2.8) { u.inside = u.id; u.order = null; u.path = null; k++; RTS.emit(G, 'portalIn', { x: u.x, y: u.y }); } G.camp.flags.inN = k; } }],
      win: [[HERO, '빛이… 우리를 집으로 데려간다.'], [AIDE, '대장님, 견습 지휘관에게 꼭 전해 주세요. 그 빛이 없었으면 여기까지 못 왔다고요!'], ['', '— 광맥전선2 「원시 지구」 끝 —']] }),
  ];
  RTS.CAMPAIGN.groups.push(
    { id: 's2arc2', kind: 's2arc2', s2: true, name: '2부 · 바다의 노래 (5장)', missions: arc2 },
    { id: 's2arc3', kind: 's2arc3', s2: true, name: '3부 · 첫 빛 (5장 · 최종장)', missions: arc3 });

  // 해금: 2부는 1부 5장(s2a_5)을, 3부는 2부 5장(s2b_5)을 깨면 열린다
  const st4 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st4(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false), g0 = s.groupOpen, S = s.s2;
    S.arc2 = !!(S.open && done('s2a_5')); S.arc3 = !!(S.arc2 && done('s2b_5')); S.end = !!(S.arc3 && done('s2c_5'));
    s.groupOpen = g => g.kind === 's2arc2' ? S.arc2 : g.kind === 's2arc3' ? S.arc3 : g0(g);
    return s; };
  // 시즌2 엔딩 화면 글(app.js showS2Intro)
  RTS.S2END = { title: '엑스 커맨더 2', sub: '원시 지구 · 끝', tag: 'THE END',
    story: ['첫 빛이 연 차원문을 지나, 대장 한별과 특전사부대는 회색 대지로 돌아왔다. 지휘관 벨카와 여왕 세라, 그리고 그림자 개척단도 함께였다.', '원시 지구에는 평화가 남았다. 원시 여왕과 아이들은 푸른 바다에서 헤엄치고, 정찰대장 오르도-7은 화산 곁에서 그 땅을 지킨다.', '잿빛은 다툼과 조급함과 욕심을 먹고 자랐다. 그것을 이긴 것은 무기가 아니라, 서로를 아끼고 끝까지 배우는 마음 — 빛이었다.', '견습 지휘관이 모아 준 빛은, 이제 회색 대지를 밝히기 시작한다.'] };
  RTS.S2_ARC23 = { lightNeed, homeward, leader };
})();
