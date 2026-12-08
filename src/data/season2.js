// season2.js — 광맥전선2 「원시 지구」 도입부(2026-12). 개척단 이야기.
// 프롤로그(전편 최종장 다시: 주인공 한별 + 특전사부대, 모든 진영이 다 갖춘 채 시작) → 심장의 무덤에서 차원문 → 시즌2 화면(app.js)
// → 차원 미로 5장(주인공·공병 1기 이상을 잃으면 실패, 살아남은 부대는 다음 장으로) → 원시 지구 진영 전투 4장.
// 새 유닛: 주인공 한별(p_hero), 물 유닛(진영마다 수상·잠수 1종씩 + 조선소), 봉인석(n_seal). 물 규칙은 src/engine/water.js.
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp;
  // ════════════ 유닛·건물 ════════════
  const sup = E.p_supcmd;
  RTS.mod({ entities: {
    // 주인공: 슈퍼솔져 특수기능(비행·스텔스·저격)을 모두 갖고 빛난다. 크기 1.5배. 생산하지 않는다(미션이 내보낸다)
    p_hero: Object.assign({}, sup, { name: '대장 한별', abbr: '별', key: undefined, art: 'hero', r: Math.round(sup.r * 1.5 * 100) / 100, hp: Math.round(sup.hp * 2.6), armor: (sup.armor || 0) + 3, speed: Math.round(sup.speed * 1.12 * 100) / 100, sight: 12,
      supply: 0, cost: { ore: 0 }, time: 1, hero: true, glow: '#ffe28a', superOf: undefined, recipe: undefined, parts: undefined,
      weapon: Object.assign({}, sup.weapon, { damage: Math.round(sup.weapon.damage * 2.2), range: sup.weapon.range + 1 }),
      desc: '개척단의 대장. 짧은 비행·스텔스·저격을 모두 쓰고 몸에서 빛이 난다. 쓰러지면 미션 실패' }),
    // ── 물 유닛(water.js): naval = 물에서만 다님, sonar = 잠수 유닛을 드러냄, dive = 늘 잠수(쏜 직후 2.5초만 드러남) ──
    // 2026-12-06: 고속정(예전 초계정)을 크게, 수송선 추가(공격 없음·방어 높음·크기 고속정의 2배), 잠수 유닛은 생산하지 않고 합체로만(고속정 2 + 수송선 1)
    p_boat: { kind: 'unit', name: '고속정', abbr: '고', key: 'B', art: 'p_boat', naval: true, sonar: true, r: .85, hp: 180, armor: 1, speed: 3.7, sight: 10, supply: 2, cost: { ore: 100, gas: 25 }, time: 20, tags: ['mech'],
      weapon: { damage: 9, range: 6, cooldown: .7, speed: 26, art: 'tracer' }, desc: '빠른 수상 고속정. 지상·공중·물 위를 쏘고 음파 탐지기로 시야 안의 잠수 유닛을 드러낸다. 2척을 합체하면 잠항정' },
    p_transport: { kind: 'unit', name: '수송선', abbr: '수', key: 'T', art: 'p_transport', naval: true, transport: 6, maxR: .9, r: 1.7, hp: 520, armor: 5, speed: 2.7, sight: 9, supply: 2, cost: { ore: 125, gas: 25 }, time: 24, tags: ['mech'], abilities: ['loadnear', 'unload', 'tcloak'],
      desc: '지상 소형·중형 유닛 6기를 태워 물을 건넌다(유닛을 고른 채 수송선을 우클릭·탭, 주변 태우기 E, 모두 내리기 R). 공격하지 못하지만 방어가 높다. ★2 스텔스(F). 가라앉으면 탄 유닛이 다친다' },
    p_sub: { kind: 'unit', name: '잠항정', abbr: '잠', art: 'p_sub', naval: true, dive: true, r: 1.05, hp: 380, armor: 2, speed: 3.3, sight: 9, supply: 4, cost: { ore: 200, gas: 50 }, time: 26, tags: ['mech'], fused: true,
      weapon: { damage: 40, range: 5.5, cooldown: 1.8, air: false, speed: 9, art: 'shell' }, desc: '고속정 2척을 합체한 잠수정(조선소 강화 1단계). 잠항정 1 + 수송선 1을 합체하면 호버크래프트. 물속에 숨어 다니며 어뢰로 배와 물가의 지상 목표를 친다. 쏘고 나면 2.5초 동안 드러난다' },
    i_skiff: { kind: 'unit', name: '수상 드론정', abbr: '드', key: 'B', art: 'i_skiff', naval: true, sonar: true, r: .82, hp: 165, armor: 1, speed: 3.9, sight: 10, supply: 2, cost: { ore: 100, gas: 25 }, time: 20, tags: ['mech'],
      weapon: { damage: 8, range: 6, cooldown: .6, speed: 30, art: 'tracer' }, desc: '물 위를 미끄러지는 쌍동 경비 드론. 음파 탐지기로 잠수 유닛을 드러낸다. 2척을 합체하면 장어봇' },
    i_barge: { kind: 'unit', name: '수송 바지선', abbr: '바', key: 'T', art: 'i_barge', naval: true, transport: 6, maxR: .9, r: 1.64, hp: 560, armor: 5, speed: 2.6, sight: 9, supply: 2, cost: { ore: 125, gas: 25 }, time: 24, tags: ['mech'], abilities: ['loadnear', 'unload', 'tcloak'],
      desc: '철판 갑판의 수송 바지선. 지상 소형·중형 유닛 6기를 태운다(태우기 E, 내리기 R). 공격하지 못하지만 방어가 높다. ★2 스텔스(F)' },
    i_eel: { kind: 'unit', name: '장어봇', abbr: '장', art: 'i_eel', naval: true, dive: true, r: 1, hp: 380, armor: 3, speed: 3.2, sight: 9, supply: 4, cost: { ore: 200, gas: 50 }, time: 26, tags: ['mech'], fused: true,
      weapon: { damage: 36, range: 5, cooldown: 1.7, air: false, speed: 10, art: 'shell' }, desc: '수상 드론정 2척을 합체한 잠수 기계(부두 강화 1단계). 장어봇 1 + 바지선 1을 합체하면 부양 강습정. 전기 작살로 배와 물가 목표를 친다. 쏘고 나면 드러난다' },
    s_swimmer: { kind: 'unit', name: '헤엄충', abbr: '헤', key: 'B', art: 's_swimmer', naval: true, sonar: true, r: .8, hp: 150, speed: 3.8, sight: 9, supply: 1.5, cost: { ore: 75, gas: 25 }, time: 18, tags: ['bio'],
      weapon: { damage: 10, range: 5, cooldown: .8, speed: 20, art: 'shell' }, desc: '물 위를 헤엄치는 포자충. 물결로 잠수 유닛을 느낀다(탐지). 2기를 합체하면 심연충' },
    s_carrier: { kind: 'unit', name: '운반충', abbr: '운', key: 'T', art: 's_carrier', naval: true, transport: 6, maxR: .9, r: 1.6, hp: 500, armor: 4, speed: 2.8, sight: 9, supply: 2, cost: { ore: 100, gas: 25 }, time: 22, tags: ['bio'], abilities: ['loadnear', 'unload', 'tcloak'],
      desc: '등껍질 속에 지상 소형·중형 유닛 6기를 품고 헤엄친다(태우기 E, 내리기 R). 공격하지 못하지만 껍질이 단단하다. ★2 스텔스(F)' },
    s_lurker: { kind: 'unit', name: '심연충', abbr: '심', art: 's_lurker', naval: true, dive: true, r: 1.05, hp: 360, armor: 2, speed: 3.1, sight: 9, supply: 3, cost: { ore: 150, gas: 50 }, time: 24, tags: ['bio'], fused: true,
      weapon: { damage: 38, range: 5, cooldown: 1.8, air: false, splash: .8, speed: 9, art: 'shell' }, desc: '헤엄충 2기를 합체한 심연의 포자충(산란못 강화 1단계). 심연충 1 + 운반충 1을 합체하면 늪 활공충. 물 밑에 숨어 산성 덩어리로 배와 물가를 친다. 쏘고 나면 드러난다' },
    // 조선소: 물가(바닥판 둘레 3칸 안에 깊은 물 6칸 이상)에만 짓는다
    p_dock: { kind: 'building', name: '조선소', abbr: '조', key: 'N', art: 'p_dock', size: [3, 3], hp: 900, armor: 1, sight: 8, cost: { ore: 150 }, time: 34, requires: ['p_barracks'], coast: true, trains: ['p_boat', 'p_transport'], desc: '물가에 짓는다. 고속정·수송선 생산. 강화 1단계면 고속정 2 + 수송선 1 → 잠항정 합체' },
    i_dock: { kind: 'building', name: '부두', abbr: '부', key: 'N', art: 'i_dock', size: [3, 3], hp: 850, armor: 1, sight: 8, cost: { ore: 150 }, time: 34, requires: ['i_forge'], coast: true, trains: ['i_skiff', 'i_barge'], desc: '물가에 터를 잡는다. 수상 드론정·수송 바지선 생산. 강화 1단계면 드론정 2 + 바지선 1 → 장어봇 합체' },
    s_dock: { kind: 'building', name: '산란못', abbr: '산', key: 'N', art: 's_dock', size: [3, 3], hp: 800, sight: 8, cost: { ore: 125 }, time: 30, requires: ['s_pool'], coast: true, trains: ['s_swimmer', 's_carrier'], desc: '물가에 변태한다. 헤엄충·운반충 생산. 강화 1단계면 헤엄충 2 + 운반충 1 → 심연충 합체' },
    // 차원 미로의 봉인석: 부수면 길이 열린다(npc 팀 건물, 공격하지 않는다)
    n_seal: { kind: 'building', name: '봉인석', abbr: '봉', art: 'n_seal', size: [2, 2], hp: 1100, armor: 2, sight: 6, cost: { ore: 0 }, time: 1, desc: '차원 미로를 잠근 봉인. 모두 부수면 차원문이 열린다' },
    // 호버크래프트: 잠수 유닛 1 + 수송 1 합체. 수륙양용(def.hover) — 땅·얕은 물·깊은 물을 모두 다닌다. ★1 방어막, ★2 분리 공격(water.js RTS.HOVER)
    p_hover: { kind: 'unit', name: '호버크래프트', abbr: '호', art: 'p_hover', hover: true, half: 'p_hover_h', r: 1.25, hp: 780, armor: 4, speed: 3.6, sight: 10, supply: 6, cost: { ore: 325, gas: 75 }, time: 30, tags: ['mech'], fused: true, abilities: ['hshield', 'hsplit'],
      weapon: { damage: 24, range: 6, cooldown: .9, speed: 26, art: 'tracer' }, desc: '잠항정 1 + 수송선 1을 합체한 수륙양용 호버크래프트(조선소 강화 1단계). 땅과 물을 모두 다닌다. ★1 방어막(Q): 8초 동안 둘레 5칸 아군이 받는 피해 절반. ★2 분리 공격(W): 15초 동안 둘로 나뉘어 싸운 뒤 다시 합친다' },
    i_hover: { kind: 'unit', name: '부양 강습정', abbr: '부', art: 'i_hover', hover: true, half: 'i_hover_h', r: 1.25, hp: 800, armor: 5, speed: 3.5, sight: 10, supply: 6, cost: { ore: 325, gas: 75 }, time: 30, tags: ['mech'], fused: true, abilities: ['hshield', 'hsplit'],
      weapon: { damage: 22, range: 6, cooldown: .8, speed: 30, art: 'tracer' }, desc: '장어봇 1 + 수송 바지선 1을 합체한 부양 강습정(부두 강화 1단계). 땅과 물을 모두 다닌다. ★1 방어막(Q), ★2 분리 공격(W)' },
    s_hover: { kind: 'unit', name: '늪 활공충', abbr: '활', art: 's_hover', hover: true, half: 's_hover_h', r: 1.25, hp: 760, armor: 3, speed: 3.8, sight: 10, supply: 5, cost: { ore: 250, gas: 75 }, time: 28, tags: ['bio'], fused: true, abilities: ['hshield', 'hsplit'],
      weapon: { damage: 25, range: 5.5, cooldown: .95, splash: .6, speed: 20, art: 'shell' }, desc: '심연충 1 + 운반충 1을 합체한 늪 활공충(산란못 강화 1단계). 땅과 물을 모두 미끄러진다. ★1 방어막(Q), ★2 분리 공격(W)' },
  }, abilities: {
    hshield: { short: '방어막', name: '방어막', key: 'Q', target: 'self', cooldown: 30, desc: '★1. 8초 동안 둘레 5칸 안의 내 편 유닛·건물이 받는 피해가 절반이 된다. 30초 뒤 다시 쓸 수 있다',
      need: (G, u) => RTS.rankNeed(u, 1), use(G, u) { RTS.hoverShield(G, u); },
      ai(G, u) { if ((u.rank || 0) >= 1 && RTS.foesNearOf(G, u, 7) >= 2) RTS.commands.ability(G, u.team, { ids: [u.id], ability: 'hshield' }); } },
    hsplit: { short: '분리', name: '분리 공격', key: 'W', target: 'self', desc: '★2. 둘로 나뉘어(체력을 반씩, 각 공격력 65%) 15초 동안 싸운 뒤 남은 쪽 자리에서 다시 하나로 합친다(체력 = 남은 반쪽 합). 둘 다 쓰러지면 끝. 합친 뒤 35초 쉰다',
      need: (G, u) => RTS.rankNeed(u, 2), use(G, u) { return RTS.hoverSplit(G, u); },
      ai(G, u) { if ((u.rank || 0) >= 2 && RTS.foesNearOf(G, u, 6) >= 2) RTS.commands.ability(G, u.team, { ids: [u.id], ability: 'hsplit' }); } },
    tcloak: { short: '스텔스', name: '스텔스', key: 'F', target: 'self', cooldown: 30, desc: '★2. 12초 동안 모습을 감춘다(탄 유닛도 함께). 상대의 탐지 유닛 시야 안에서만 보인다. 첫 번째는 무료, 둘째부터 최대 체력 10%를 잃는다',
      need: (G, u) => RTS.rankNeed(u, 2) || RTS.hideNeed(G, u), use(G, u) { RTS.hidePay(G, u); u.cloakUntil = G.tick + RTS.HIDE.cloak * RTS.HZ; RTS.emit(G, 'cloak', { e: u }); },
      ai(G, u) { if ((u.rank || 0) >= 2 && u.hp < RTS.stat(G, u, 'hp') * .6 && RTS.foesNearOf(G, u, 7)) RTS.commands.ability(G, u.team, { ids: [u.id], ability: 'tcloak' }); } },
  }, merges: { // 물 유닛 합체(합체 건물 강화 1단계, lv): 수상 2 → 잠수, 잠수 1 + 수송 1 → 호버크래프트
    navalSub: { faction: 'pioneers', at: 'p_dock', lv: 1, parts: { p_boat: 2 }, into: 'p_sub' },
    navalEel: { faction: 'ironclad', at: 'i_dock', lv: 1, parts: { i_skiff: 2 }, into: 'i_eel' },
    navalLurk: { faction: 'swarm', at: 's_dock', lv: 1, parts: { s_swimmer: 2 }, into: 's_lurker' },
    navalHover: { faction: 'pioneers', at: 'p_dock', lv: 1, parts: { p_sub: 1, p_transport: 1 }, into: 'p_hover' },
    navalHoverI: { faction: 'ironclad', at: 'i_dock', lv: 1, parts: { i_eel: 1, i_barge: 1 }, into: 'i_hover' },
    navalHoverS: { faction: 'swarm', at: 's_dock', lv: 1, parts: { s_lurker: 1, s_carrier: 1 }, into: 's_hover' },
  } });
  delete E.p_hero.key; delete E.p_hero.superOf;
  // 분리 공격의 반쪽: 체력 절반, 공격력 RTS.HOVER.splitDmg배, 조금 빠름. 능력·보급·값 없음, 강화·합체 불가
  for (const id of ['p_hover', 'i_hover', 's_hover']) { const b = E[id], h = JSON.parse(JSON.stringify(b)); delete h.id; delete h.half; delete h.fused;
    Object.assign(h, { name: b.name + '(분리)', abbr: b.abbr, r: .85, hp: Math.round(b.hp / 2), speed: +(b.speed * 1.15).toFixed(2), abilities: [], supply: 0, cost: { ore: 0 }, splitHalf: true, art: id + '_h', desc: b.name + '이(가) 분리 공격으로 나뉜 반쪽. 15초 뒤 다시 합친다' });
    h.weapon.damage = Math.round(b.weapon.damage * RTS.HOVER.splitDmg * 10) / 10; RTS.mod({ entities: { [id + '_h']: h } }); }
  // 일꾼이 짓는 목록·진영 AI 생산 가중치(조선소가 있어야 고를 수 있다)·진영 원시 지구 적응
  E.p_worker.builds.push('p_dock'); E.i_worker.builds.push('i_dock'); E.s_drone.builds.push('s_dock');
  const F = RTS.defs.factions;
  F.pioneers.ai.army.push({ u: 'p_boat', w: 1.6 }, { u: 'p_transport', w: .5 }); F.ironclad.ai.army.push({ u: 'i_skiff', w: 1.6 }, { u: 'i_barge', w: .5 }); F.swarm.ai.army.push({ u: 's_swimmer', w: 1.6 }, { u: 's_carrier', w: .5 }); // 수송선은 AI가 합체 재료로 쓴다(잠수 유닛)
  // 원시 지구 적응(얕은 물): 개척단 방수 장비(생체 ×0.8), 포자군락은 물에 강하다(느려지지 않음), 철갑회는 기본(×0.6)
  F.pioneers.wade = .8; F.swarm.swim = true;
  RTS.CAMP_ARMY.pioneers.sea = ['p_boat', 'p_boat', 'p_sub']; RTS.CAMP_ARMY.ironclad.sea = ['i_skiff', 'i_skiff', 'i_eel']; RTS.CAMP_ARMY.swarm.sea = ['s_swimmer', 's_swimmer', 's_lurker'];

  // ════════════ 맵 ════════════
  // 차원 미로: 글자 그림(한 글자 = 4×4칸). '#' 벽, '~' 깊은 물, ',' 얕은 물. 출구(E)는 표식 자리. 테마 void(보라 결정)
  RTS.mod({ maps: {
    mz1: { name: '차원 미로 · 갈라진 문', gen: 'free', camp: true, w: 72, h: 48, theme: 'void', cell: 4, bases: [], beach: false, desc: '캠페인 · 첫 번째 차원 미로',
      grid: ['##################', '#....#.....#.....#', '#....#..#..#..#..#', '#..###..#.....#..#', '#.......####..#..#', '####.#....#...#..#', '#....#.#..#.###..#', '#.####.#..#...#..#', '#......#.....##..#', '#.######.#.......#', '#........#......E#', '##################'] },
    mz2: { name: '차원 미로 · 봉인의 회랑', gen: 'free', camp: true, w: 80, h: 56, theme: 'void', cell: 4, bases: [], beach: false, desc: '캠페인 · 봉인석 넷이 잠근 회랑',
      grid: ['####################', '#...#........#.....#', '#...#..####..#..#..#', '#......#..#.....#..#', '###.####..######...#', '#........#......#.##', '#.######.#.####.#..#', '#.#....#.#....#.#..#', '#.#.##.#.####.#.##.#', '#.#..#.......#.....#', '#.##.#########.###.#', '#....#...........#.#', '#....#.#########...#', '####################'] },
    // 3장(2026-12-06 새로 그림): 서쪽 기슭 → 둑길(얕은 물)로 호수를 건너 등대 섬 → 짧은 여울로 북동쪽 기슭의 출구. 남쪽 작은 섬은 수송선으로만 간다
    mz3: { name: '차원 미로 · 물의 차원', gen: 'free', camp: true, w: 88, h: 56, theme: 'void', cell: 4, bases: [], desc: '캠페인 · 물이 흐르는 차원. 둑길과 여울로 건넌다',
      grid: ['######################', '#......,~~~~~~~,,...E#', '#......,~~~~~~~~,....#', '#..##..,~~~~~~~~,,...#', '#.....,~~~~~~~~~~,...#', '#.....,~~~~~~...~~,..#', '#....,,,,,,,,......~,#',
        '#....,~~~~~~...##..~,#', '#...,,~~~~~~~......~~#', '#...,~~~~~~~~~~~~~~~~#', '#..,,~~~~~~~~~~~~~~~~#', '#..,~~~~~~,,~~~~~~~~~#', '#...,,~~~,,..,~~~~~~~#', '######################'],
      reefs: [[54, 14, 1.8], [64, 44, 2.2], [26, 46, 1.4], [76, 40, 1.6]], rocks: [[20, 30, 2.2], [9, 42, 1.8], [22, 47, 1.6], [76, 26, 1.4]], clear: [[82, 6, 3], [58, 25, 2.5], [10, 10, 4]] },
    mz4: { name: '차원 미로 · 무너지는 길', gen: 'free', camp: true, w: 128, h: 40, theme: 'void', cell: 4, bases: [], beach: false, desc: '캠페인 · 무너지는 긴 회랑',
      grid: ['################################', '#....#.....#......#.....#......#', '#....#..#..#..##..#..#..#..##..#', '#.......#.....#.......#.....#..#', '#..##...####..#..###..###...#..#', '#..#.......#.....#.......#.....#', '#..#..###..#..#..#..###..#..#..#', '#.....#.......#.....#.......#.E#', '#.....#.......#.....#.......#..#', '################################'] },
    // 원시 지구: 정글(jungle). 강·호수·바다가 있다
    s2_landing: { name: '원시 지구 · 첫 발자국', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 차원문이 열린 정글과 큰 강',
      bases: [{ x: 40, y: 60 }, { x: 92, y: 24 }, { x: 88, y: 78, ore: 6, vents: 1 }, { x: 20, y: 20, ore: 5, vents: 1 }],
      water: [[64, 96, 14], [108, 50, 9]], rivers: [[0, 40, 30, 36, 3.5], [30, 36, 58, 44, 3.5], [58, 44, 70, 70, 3.5], [70, 70, 64, 96, 4], [58, 44, 84, 46, 3], [84, 46, 108, 50, 3]],
      fords: [[44, 34, 44, 46, 2.5], [62, 52, 72, 54, 2.5], [96, 42, 96, 54, 2.5]], rocks: [[20, 76, 4], [76, 18, 3.5], [100, 88, 3], [30, 86, 3]], sand: [[6, 70, 6], [64, 86, 8]], clear: [[10, 80, 5]] },
    s2_delta: { name: '원시 지구 · 강 하구', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 세 갈래 강이 바다로 흘러드는 하구',
      bases: [{ x: 16, y: 80 }, { x: 96, y: 16 }, { x: 18, y: 26, ore: 6, vents: 1 }, { x: 94, y: 72, ore: 6, vents: 1 }, { x: 56, y: 48, ore: 5, vents: 1 }],
      water: [[112, 96, 22], [0, 0, 10], [0, 98, 10], [114, 0, 10]], rivers: [[0, 54, 40, 50, 3.5], [40, 50, 56, 60, 3.5], [56, 60, 92, 84, 4], [56, 36, 56, 60, 3.5], [56, 36, 50, 0, 3.5], [56, 60, 70, 96, 3.5]],
      fords: [[26, 46, 26, 60, 2.5], [44, 44, 50, 58, 2.5], [48, 30, 64, 30, 2.5], [66, 62, 74, 74, 2.5]], rocks: [[36, 82, 3.5], [78, 14, 3.5], [86, 40, 3], [24, 10, 3]], sand: [[96, 70, 7]] },
    s2_isles: { name: '원시 지구 · 화산 군도', gen: 'free', camp: true, w: 120, h: 80, theme: 'jungle', desc: '캠페인 · 바다 위 섬들. 한 곳의 모래톱만 걸어서 건넌다',
      grid: ['~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', '~~..........~~~~~~~~~~~~~~~~~~', '~.............~~~~~~~~~.....~~', '~..............~~~~~~.........~', '~...............~~~~...........', '~...............~~~~...........', '~..............,,,,,...........', '~~............~~~~~~~..........', '~~~~.........~~~~~~~~~........~', '~~~~~~....~~~~~~~~~~~~~~~...~~~', '~~~~~~~~~~~~~~...~~~~~~~~~~~~~~', '~~~~~~~~~~~~~.....~~~~~~~~~~~~~', '~~~~....~~~~~.....~~~~.......~~', '~~.........~~~...~~~..........~', '~...........~~~~~~~...........~', '~............~~~~~............~', '~............~~~~~~...........~', '~~..........~~~~~~~~.........~~', '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'],
      cell: 4, bases: [{ x: 22, y: 20, clear: 6 }, { x: 98, y: 18, clear: 6 }, { x: 98, y: 62, ore: 6, vents: 1, clear: 6 }, { x: 24, y: 62, ore: 6, vents: 1, clear: 6 }, { x: 62, y: 46, ore: 4, vents: 1, clear: 4 }], rocks: [[40, 28, 3], [84, 30, 2.5], [60, 46, 1.5]] },
    s2_mangrove: { name: '원시 지구 · 맹그로브 늪', gen: 'free', camp: true, w: 104, h: 104, theme: 'jungle', desc: '캠페인 · 얕은 웅덩이와 깊은 석호가 섞인 늪',
      bases: [{ x: 16, y: 88 }, { x: 88, y: 16 }, { x: 20, y: 24, ore: 6, vents: 1 }, { x: 84, y: 84, ore: 6, vents: 1 }, { x: 52, y: 52, ore: 5, vents: 1 }],
      water: [[34, 60, 8], [70, 44, 8], [52, 28, 6], [52, 78, 6], [86, 54, 5], [18, 50, 5]], shallow: [[44, 44, 7], [60, 60, 7], [30, 36, 5], [74, 68, 5], [40, 76, 5], [66, 28, 5]],
      rocks: [[36, 92, 3], [68, 12, 3], [92, 36, 3], [12, 68, 3]], sand: [[52, 52, 5]] },
    s2_rift: { name: '원시 지구 · 대륙의 끝', gen: 'free', camp: true, w: 128, h: 96, theme: 'jungle', desc: '캠페인 · 대륙 끝 절벽과 바다. 두 세력이 버티는 땅',
      bases: [{ x: 18, y: 50 }, { x: 108, y: 18 }, { x: 108, y: 80 }, { x: 44, y: 18, ore: 6, vents: 1 }, { x: 44, y: 82, ore: 6, vents: 1 }, { x: 80, y: 50, ore: 6, vents: 1 }],
      water: [[128, 50, 14], [64, 0, 9], [64, 96, 9]], rivers: [[64, 8, 64, 34, 3], [64, 66, 64, 88, 3], [90, 50, 116, 50, 3]], fords: [[56, 34, 72, 34, 2], [56, 66, 72, 66, 2]],
      walls: [[30, 30, 30, 40, 1.5], [30, 60, 30, 70, 1.5], [84, 30, 96, 34, 1.4], [84, 70, 96, 66, 1.4]], rocks: [[54, 50, 3], [94, 50, 2.5]], sand: [[120, 50, 6]] },
  } });

  // ════════════ 캠페인 도구 ════════════
  const P = G => G.camp.ps, me = 0, HERO = '대장 한별', AIDE = '기술병 미르', ALLY = '지휘관 벨카';
  const ELITE = { id: 'elite', until: 1e9, mods: { hp: 1.4, damage: 1.3, speed: 1.05 } }; // 특전사(능력치 최대): ★2 + 이 보정
  const mk = (G, team, def, x, y, rank, elite) => { const d = E[def], p = RTS.asMv(d, () => RTS.nearestFree(G, x, y, d.naval ? 40 : 10)); if (!p) return null; const u = RTS.spawn(G, def, team, p.x, p.y); if (rank) u.rank = rank; if (elite) u.buffs.push(Object.assign({}, ELITE, { mods: Object.assign({}, ELITE.mods) })); u.hp = RTS.stat(G, u, 'hp'); return u; };
  // 여러 유닛을 (x, y) 둘레 원으로: list = [[def, 수], …]
  const ring = (G, team, list, x, y, rank, elite) => { const ids = []; let k = 0; for (const [def, n] of list) for (let i = 0; i < n; i++, k++) { const a = k * 2.399, r = 1.6 + Math.sqrt(k) * 1.1; ids.push(mk(G, team, def, x + Math.cos(a) * r, y + Math.sin(a) * r, rank, elite).id); } return ids; };
  const hero = (G, x, y) => { const u = mk(G, me, 'p_hero', x, y, 2, true); G.camp.flags.hero = u.id; return u; };
  const heroOf = G => { const u = G.byId[G.camp.flags.hero]; return u && !u.dead ? u : null; };
  const nearOf = (u, x, y, r) => !!u && (u.x - x) ** 2 + (u.y - y) ** 2 <= r * r;
  const workerNear = (G, x, y, r) => G.ents.some(e => e.team === me && !e.dead && E[e.def].gather && (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r);
  const workers = G => G.ents.filter(e => e.team === me && !e.dead && E[e.def].gather).length;
  // 차원문 도착: 주인공과 공병 1기 이상이 그 자리에
  const exitGoal = (key, x, y, r, text, label) => ({ text, key, at: [x, y, r, label || '차원문'], test: G => nearOf(heroOf(G), x, y, r) && workerNear(G, x, y, r) });
  // 미로 규칙: 주인공 또는 공병 전부를 잃으면 바로 실패(stages의 fail 앞에 붙인다)
  const mazeRule = M => { M.stages.forEach(S => { const f0 = S.fail; S.fail = G => (!heroOf(G) ? `${HERO}이(가) 쓰러졌습니다` : M.workerRule && !workers(G) ? '공병이 모두 쓰러졌습니다' : '') || (f0 ? f0(G) : ''); }); return M; };
  const razeIds = (flag, text, label) => ({ text: G => `${text} (남은 ${C().alive(G, G.camp.flags[flag])})`, brief: text, prog: G => { const ids = G.camp.flags[flag] || []; return [ids.length - C().alive(G, ids), Math.max(1, ids.length)]; }, label: label || '목표' });
  const marksOf = (flag, label) => G => (G.camp.flags[flag] || []).map(i => G.byId[i]).filter(e => e && !e.dead).map(e => ({ x: e.x, y: e.y, r: 3.5, label }));
  const razeHq = (team, text) => ({ text: G => `${text} (남은 ${C().left(G, team, 'hq')})`, brief: text, prog: G => [C().left(G, team, 'hq') ? 0 : 1, 1] });
  const guards = (G, x, y, tier, n, team) => { const t = team === undefined ? C().npc(G) : team; return C().spawnAt(G, t, C().army(C().fac(G, t), tier, C().n(G, n)), x, y); };
  const tierOf = n => (n < 4 ? 1 : n < 7 ? 2 : 3);
  const wave = (G, team, from, tier, n, to, say) => { const t = team === undefined ? C().foe(G) : team, tgt = to || C().nearest(G, undefined, from); if (!tgt || t < 0) return;
    C().spawnAt(G, t, C().army(C().fac(G, t), tier, C().n(G, n)), from.x, from.y, tgt); if (say) RTS.campSay(G, AIDE, say); };
  // 다 갖춘 기지: 이미 있는 본진 둘레에 생산·연구·보급·방어 건물
  const fullBase = (G, team, lv) => { const h = C().hq(G, team); if (!h) return; const f = C().fac(G, team), R = (role, dx, dy) => C().building(G, team, C().rid(f, role), h.x + dx, h.y + dy, lv || 0);
    R('barracks', 7, -1); R('barracks', 7, 4); R('lab', -7, -3); R('factory', -7, 3); for (const [dx, dy] of [[0, 6], [3, 6], [-3, 6], [0, -6], [4, -6], [-4, -6]]) R('supply', dx, dy);
    for (const [dx, dy] of [[11, 0], [-11, 0], [0, 10], [0, -10]]) R('defense', dx, dy); };
  // 모든 유닛을 일정 비율로(강화 없음). 슈퍼 합체 유닛까지
  const ROSTER = { pioneers: [['p_rifle', 8], ['p_gren', 4], ['p_medic', 2], ['p_tank', 3], ['p_gunship', 2], ['p_commando', 2], ['p_titan', 1], ['p_supcmd', 1], ['p_supertitan', 1]],
    ironclad: [['i_blade', 8], ['i_striker', 4], ['i_mender', 2], ['i_colossus', 3], ['i_wasp', 2], ['i_duelist', 2], ['i_juggernaut', 1], ['i_supduel', 1], ['i_superjug', 1]],
    swarm: [['s_claw', 10], ['s_spitter', 4], ['s_nurse', 2], ['s_brute', 3], ['s_drake', 2], ['s_venom', 2], ['s_behemoth', 1], ['s_supvenom', 1], ['s_superbeh', 1]] };
  RTS.S2_ROSTER = ROSTER;
  // 특전사부대: 슈퍼솔져 2, 특공대 3, 척탄병 5, 소총병 10, 의무병 2, 공병 3 — ★2 + 특전사 보정
  const SPECIAL = [['p_supcmd', 2], ['p_commando', 3], ['p_gren', 5], ['p_rifle', 10], ['p_medic', 2], ['p_worker', 3]];
  RTS.S2_SPECIAL = SPECIAL;
  // 미로 부대: 앞 장에서 살아남은 부대(carry.s2squad)를 이어받는다. 없으면 기본 소수 정예
  const SQUAD0 = [['p_supcmd', 1], ['p_commando', 1], ['p_gren', 2], ['p_rifle', 3], ['p_medic', 1], ['p_worker', 2]];
  const squadFrom = (G, x, y, carry, extra) => { const list = carry && carry.s2squad && carry.s2squad.length ? carry.s2squad : SQUAD0.flatMap(([d, n]) => Array.from({ length: n }, () => ({ d, r: 2, el: 1 })));
    let k = 0; for (const s of list.concat(extra || [])) { if (!E[s.d] || E[s.d].hero) continue; const a = k * 2.399, r = 2 + Math.sqrt(k) * 1.1; k++; const u = mk(G, me, s.d, x + Math.cos(a) * r, y + Math.sin(a) * r, s.r || 0, s.el);
      if (!u && E[s.d].naval) (G.camp.flags.moored = G.camp.flags.moored || []).push(s); // 물이 없는 맵: 배는 다음 물 있는 장까지 기다린다
      if (u && E[s.d].gather) u.order = null; }
    if (!G.ents.some(e => e.team === me && !e.dead && E[e.def].gather)) mk(G, me, 'p_worker', x + 1, y + 1, 2, 1); }; // 공병이 없으면 하나는 붙여 준다(미로 규칙)
  // 프롤로그 뒤 미로로 가는 부대: 살아남은 특전사 중 소수 정예만(종류별 상한, 최대 12)
  const PICK = [['p_worker', 2], ['p_supcmd', 2], ['p_commando', 2], ['p_medic', 1], ['p_gren', 2], ['p_rifle', 3]];
  const squadPick = G => { const el = G.ents.filter(e => e.team === me && !e.dead && (e.buffs || []).some(b => b.id === 'elite') && !E[e.def].hero), out = [];
    for (const [d, n] of PICK) el.filter(e => e.def === d).slice(0, n).forEach(e => out.push({ d, r: e.rank || 0, el: 1 }));
    if (!out.some(s => E[s.d].gather)) out.push({ d: 'p_worker', r: 2, el: 1 }); return { s2squad: out }; };
  const squadOut = G => ({ s2squad: G.ents.filter(e => e.team === me && !e.dead && E[e.def].kind === 'unit' && !E[e.def].hero && !e.cloneOf).map(e => ({ d: e.def, r: e.rank || 0, el: (e.buffs || []).some(b => b.id === 'elite') ? 1 : 0 })).concat(G.camp.flags.moored || []) });
  const solo = (foe, extra) => [Object.assign({ role: 'me', faction: 'pioneers', base: null, noBase: true }, extra && extra.me), Object.assign({ role: 'foe', faction: foe, base: null, noBase: true, name: '차원의 그림자' }, extra && extra.foe), { role: 'npc', faction: (extra && extra.npc) || foe, name: '미로의 수호자' }];

  // ════════════ 프롤로그 ════════════
  const pro = [mazeRule({ id: 's2_0', title: '프롤로그 · 잿빛 심장, 다시', map: 'cm_core', music: 'boss', players: 1, tribe: false, s2intro: true,
    teams: [{ role: 'me', faction: 'pioneers', base: 0, name: '개척단' }, { role: 'mate', faction: 'ironclad', base: 1, name: '철갑회', allyAi: 'normal' }, { role: 'foe', faction: 'swarm', base: 2, name: '홀린 포자군락', aiState: { noTribe: true } }, { role: 'npc', faction: 'swarm', name: '잿빛 심장' }],
    brief: ['행성의 한가운데, 잿빛 심장이 다시 깨어났다. 이번엔 견습 지휘관이 모은 빛을 두른 대장 한별이 직접 특전사부대를 이끈다.', '모든 진영이 기지와 병력을 다 갖춘 채 시작한다(강화는 특전사부대만). 결계 넷을 부수고 심장을 멈춰라.', '대장 한별이 쓰러지면 실패한다.'],
    setup(G) { const n = C().npc(G), f = C().fac(G, n), heart = C().building(G, n, RTS.defs.factions[f].hq, 60, 60, 8); G.camp.flags.heart = heart ? [heart.id] : [];
      G.camp.flags.wards = [[50, 50], [70, 50], [50, 70], [70, 70]].map(([x, y]) => { const e = C().building(G, n, C().rid(f, 'defense'), x, y, 2); return e && e.id; }).filter(Boolean);
      guards(G, 60, 66, 2, 4);
      [0, 1, 2].forEach(t => { fullBase(G, t); const h = C().hq(G, t), cx = t === 2 ? 60 : h.x + (60 - h.x) * .22, cy = t === 2 ? 26 : h.y - 8; ring(G, t, ROSTER[C().fac(G, t)], cx, cy); G.teams[t].res.ore += 600; G.teams[t].res.gas += 300; });
      const h0 = C().hq(G, 0); hero(G, h0.x + 6, h0.y - 10); ring(G, me, SPECIAL, h0.x + 8, h0.y - 13, 2, true); },
    stages: [
      { say: [[HERO, '다시 여기다. 이번엔 끝을 낸다.'], [AIDE, '대장님, 특전사부대 준비 끝! 기지도 병력도 다 갖췄어요.'], [ALLY, '철갑회도 함께 간다. 결계부터 부숴라.']], marks: marksOf('wards', '결계'), goals: [razeIds('wards', '심장의 결계 넷 부수기', '결계')] },
      { say: [['잿빛 심장', '…또 왔구나… 빛나는 자여…'], [HERO, '심장을 멈춘다. 전원 돌격!']], marks: marksOf('heart', '잿빛 심장'), goals: [razeIds('heart', '잿빛 심장 멈추기', '잿빛 심장')] },
      { say: [['잿빛 심장', '…나는… 문이었다…'], [AIDE, '심장이 무너진 자리에서… 뭔가 빛나요!']], goals: [{ text: '무덤에서 무엇이 열리는지 지켜보기', key: 'opened', test: G => !!G.camp.flags.portal }] },
      { enter: G => RTS.emit(G, 'portal', { x: 60, y: 60 }), say: [[AIDE, '차원문이에요! 저 너머로 길이 이어져 있어요.'], [HERO, '내가 먼저 들어간다. 공병도 따라와!']], goals: [exitGoal('enter', 60, 60, 4, '대장 한별과 공병이 차원문으로 들어가기')] },
    ],
    events: [{ stage: 2, at: 6, run: G => { G.camp.flags.portal = [60, 60]; RTS.campSay(G, '', '— 심장의 무덤에서 차원문이 열렸다 —'); } },
      { every: 60, from: 120, run: (G, n) => { const npc = C().npc(G), h = G.byId[(G.camp.flags.heart || [])[0]]; if (!h || h.dead) return; const tgt = C().nearest(G, undefined, h); if (!tgt) return;
        if (G.ents.filter(e => e.team === npc && !e.dead && E[e.def].kind === 'unit').length > 24) return; C().spawnAt(G, npc, C().army('swarm', tierOf(n), Math.min(9, C().n(G, 2 + Math.floor(n * .4)))), 60, 72, tgt); RTS.campSay(G, '잿빛 심장', '…가라, 나의 아이들아…'); } }],
    win: [[HERO, '…빛이 우리를 끌어당긴다.'], ['', '— 광맥전선2 · 원시 지구 —']], workerRule: true, carryOut: squadPick })];

  // ════════════ 차원 미로 5장 ════════════
  const mzSay = (a, b) => [[HERO, a], [AIDE, b]];
  const maze = [
    mazeRule({ id: 's2_1', title: '1장 · 갈라진 문', map: 'mz1', players: 1, tribe: false, workerRule: true, teams: solo('swarm'),
      brief: ['차원문 너머는 끝없는 미로였다. 출구의 차원문을 찾아라.', '대장 한별과 공병 1기 이상이 함께 출구에 닿아야 한다. 둘 중 하나라도 모두 잃으면 실패.', '살아남은 부대는 다음 장으로 이어진다. 한별의 짧은 비행(E)으로 벽을 넘을 수 있다.'],
      setup(G, carry) { hero(G, 10, 10); squadFrom(G, 12, 12, carry); guards(G, 30, 18, 1, 3); guards(G, 46, 14, 1, 3); guards(G, 48, 30, 2, 3); guards(G, 60, 38, 2, 4); },
      stages: [{ say: mzSay('여긴… 하늘도 땅도 보랏빛이다.', '출구는 남동쪽 끝에서 느껴져요. 길이 꼬불꼬불해요!'), goals: [exitGoal('exit', 66, 42, 4, '출구 차원문에 도착 (한별 + 공병)')] }],
      events: [{ at: 70, run: G => wave(G, undefined, { x: 10, y: 10 }, 1, 4, null, '뒤에서 그림자들이 따라와요!') }, { every: 80, from: 150, run: (G, n) => wave(G, undefined, { x: 10, y: 10 }, tierOf(n), 3 + n) }],
      win: mzSay('하나 지났다.', '다음 문이 열려요. 모두 뛰어요!'), carryOut: squadOut }),
    mazeRule({ id: 's2_2', title: '2장 · 봉인의 회랑', map: 'mz2', players: 1, tribe: false, workerRule: true, teams: solo('ironclad', { npc: 'ironclad' }),
      brief: ['회랑 곳곳의 봉인석 넷이 출구를 잠갔다.', '봉인석을 모두 부수면 출구 차원문이 열린다. 봉인석마다 수호자가 지킨다.', '한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { hero(G, 10, 10); squadFrom(G, 12, 12, carry); const n = C().npc(G);
        G.camp.flags.seals = [[74, 6], [42, 30], [10, 46], [62, 46]].map(([x, y]) => { const e = C().building(G, n, 'n_seal', x, y); guards(G, x, y + 3, 2, 3); return e && e.id; }).filter(Boolean); guards(G, 30, 22, 1, 3); },
      stages: [{ say: mzSay('돌기둥이 빛난다. 저게 문을 잠근 거군.', '봉인석이 넷이에요. 지도에 표시했어요.'), marks: marksOf('seals', '봉인석'), goals: [razeIds('seals', '봉인석 넷 부수기', '봉인석')] },
        { say: mzSay('문이 열렸다!', '출구는 남동쪽이에요!'), goals: [exitGoal('exit', 74, 46, 4, '출구 차원문에 도착 (한별 + 공병)')] }],
      events: [{ every: 75, from: 90, run: (G, n) => wave(G, undefined, { x: 40, y: 6 }, tierOf(n), 3 + n, null, n === 1 ? '철갑 그림자들이 몰려와요!' : '') }],
      win: mzSay('둘 지났다.', '공기가 축축해요… 물소리가 들려요.'), carryOut: squadOut }),
    mazeRule({ id: 's2_3', title: '3장 · 물의 차원', map: 'mz3', players: 1, tribe: false, workerRule: true, teams: solo('swarm'),
      brief: ['물이 흐르는 차원. 지상 부대는 깊은 물을 건너지 못한다. 호수를 가로지르는 둑길(얕은 물)로 등대 섬에 가야 한다.', '고속정 2척과 수송선 1척이 합류한다. 수송선은 지상 부대를 6기까지 태워 물을 건넌다(유닛을 고른 채 수송선을 누르기, 내리기 R). 물속 심연충은 고속정의 음파 탐지나 ★1 의무병만 드러낸다.', '등대 섬을 지나 북동쪽 기슭의 출구로. 한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { hero(G, 10, 10); squadFrom(G, 12, 12, carry); mk(G, me, 'p_boat', 32, 14, 1, 1); mk(G, me, 'p_boat', 32, 20, 1, 1); mk(G, me, 'p_transport', 28, 34, 1, 1);
        mk(G, me, 'p_rifle', 46, 48, 1, 1); mk(G, me, 'p_rifle', 47, 49, 1, 1); // 남쪽 작은 섬에 고립된 소총병(수송선으로 구한다)
        const n = C().npc(G); C().spawnAt(G, n, ['s_swimmer', 's_swimmer'], 40, 8); C().spawnAt(G, n, ['s_lurker'], 40, 18); C().spawnAt(G, n, ['s_lurker'], 44, 30); C().spawnAt(G, n, ['s_lurker', 's_swimmer'], 28, 42);
        guards(G, 56, 30, 2, 3); guards(G, 72, 30, 1, 2); guards(G, 74, 10, 2, 3); guards(G, 80, 14, 1, 2); },
      stages: [{ say: [[HERO, '물이다… 배가 떠 있다!'], [AIDE, '깊은 물은 못 건너요. 가운데 둑길(밝은 물)로 가거나 수송선에 타요. 물속에 뭔가 있어요!'], [AIDE, '남쪽 작은 섬에 우리 소총병 둘이 갇혀 있어요. 수송선으로 데려와요!']],
          goals: [{ text: '등대 섬에 닿기', key: 'isle', at: [58, 25, 5, '등대'], test: G => C().near(G, 58, 25, 5) }] },
        { say: mzSay('출구가 보인다.', '북동쪽 기슭이에요! 섬 동쪽 여울로 건너요.'), goals: [exitGoal('exit', 82, 6, 4, '출구 차원문에 도착 (한별 + 공병)')] }],
      events: [{ every: 70, from: 80, run: (G, n) => { const t = C().foe(G), tgt = C().nearest(G, undefined, { x: 46, y: 6 }); if (!tgt) return; C().spawnAt(G, t, C().army('swarm', 'sea', C().n(G, 1 + Math.ceil(n / 2))), 46, 6, tgt); if (n === 1) RTS.campSay(G, AIDE, '물 위로 헤엄충이 와요! 고속정으로 막아요!'); } }],
      win: mzSay('셋 지났다.', '앞쪽 길이… 흔들려요. 무너지고 있어요!'), carryOut: squadOut }),
    mazeRule({ id: 's2_4', title: '4장 · 무너지는 길', map: 'mz4', players: 1, tribe: false, workerRule: true, teams: solo('ironclad', { npc: 'swarm' }),
      brief: ['미로가 뒤쪽부터 무너진다. 그림자 부대가 쉬지 않고 쫓아온다.', '5분 안에 동쪽 끝 출구에 닿아라. 시간이 지나면 길이 사라진다.', '한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { hero(G, 10, 12); squadFrom(G, 12, 14, carry); guards(G, 40, 20, 1, 3); guards(G, 70, 14, 2, 3); guards(G, 96, 22, 2, 4); },
      stages: [{ say: mzSay('달려! 뒤돌아보지 마라!', '동쪽 끝까지 5분이에요!'), goals: [exitGoal('exit', 122, 30, 4, '5분 안에 출구 차원문에 도착 (한별 + 공병)')],
        fail: G => RTS.campStageSec(G) > 300 ? '길이 무너졌습니다' : '' }],
      events: [{ every: 22, from: 15, run: (G, n) => wave(G, undefined, { x: 6, y: 20 }, tierOf(n), 2 + Math.floor(n / 2), null, n === 1 ? '뒤에서 쫓아와요! 멈추면 안 돼요!' : '') },
        { at: 150, run: G => RTS.campSay(G, AIDE, '절반 남았어요! 2분 30초!') }, { at: 240, run: G => RTS.campSay(G, AIDE, '1분! 서둘러요!') }],
      win: mzSay('빛이다… 바깥 공기다!', '대장님, 이건… 하늘이 파래요!'), carryOut: squadOut }),
    mazeRule({ id: 's2_5', title: '5장 · 원시 지구', map: 's2_landing', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: 1, name: '원시 포자군락', aiState: { hold: true, noTribe: true, noDip: true } }, { role: 'npc', faction: 'swarm', name: '정글의 짐승' }],
      brief: ['미로를 빠져나오자 거대한 양치식물과 강이 펼쳐졌다. 여기는… 원시 지구다.', '빈터를 찾아 기지를 세워라: 사령부·병영 하나·보급고 둘을 완공하면 성공.', '이곳에도 포자가 먼저 와 있다. 한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { G.primal = true; hero(G, 10, 80); squadFrom(G, 12, 82, carry); G.camp.flags.portal = [8, 80]; guards(G, 30, 70, 1, 3); guards(G, 60, 62, 1, 4); },
      stages: [
        { say: mzSay('이 냄새… 숲이다. 진짜 숲이야.', '빈터는 북동쪽, 강 건너기 전이에요. 얕은 여울로 건너요.'), goals: [exitGoal('site', 40, 60, 6, '빈터에 도착 (한별 + 공병)', '빈터')] },
        { enter: G => { const t = G.teams[me]; t.res.ore += 700; t.res.gas += 200; RTS.campSay(G, AIDE, '차원 보급 캡슐이 떨어졌어요! 광석 700, 에테르 200!'); },
          say: mzSay('여기에 기지를 세운다.', '사령부부터요. 그다음 병영 하나, 보급고 둘!'),
          goals: [{ text: '사령부 완공', prog: G => [Math.min(1, C().countRole(G, 'hq')), 1] }, { text: '병영 완공', prog: G => [Math.min(1, C().countRole(G, 'barracks')), 1] }, { text: '보급고 둘 완공', prog: G => [Math.min(2, C().countRole(G, 'supply')), 2] }] }],
      events: [{ stage: 1, every: 70, from: 90, run: (G, n) => wave(G, undefined, { x: 92, y: 24 }, 1, 2 + n, null, n === 1 ? '포자충이 정찰하러 와요!' : '') }],
      win: [[HERO, '여기서부터 다시 시작이다.'], [AIDE, '대장님… 저기 강 건너에, 다른 깃발도 보여요.'], ['', '— 차원 미로를 빠져나왔습니다 · 원시 지구 진영 전투가 열립니다 —']], carryOut: squadOut }),
  ];

  // ════════════ 원시 지구 진영 전투 4장 ════════════
  const ESCORT = [['p_commando', 1], ['p_rifle', 4], ['p_medic', 1]]; // 진영 전투에서 한별과 함께 시작하는 호위(특전사)
  const war = (o) => mazeRule(Object.assign({ players: 1, tribe: false }, o, { setup(G, carry) { G.primal = true; const h = C().hq(G, me); if (h) { hero(G, h.x + 5, h.y - 5); ring(G, me, ESCORT, h.x + 7, h.y - 6, 2, true); } if (o.setup) o.setup(G, carry); } }));
  const warM = [
    war({ id: 's2_6', title: '전투 1 · 강 하구', map: 's2_delta', teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'foe', faction: 'swarm', base: 1, name: '원시 포자군락', aiState: { noTribe: true } }, { role: 'npc', faction: 'swarm' }],
      brief: ['세 갈래 강이 바다로 흘러드는 하구. 포자군락이 북동쪽에 둥지를 틀었다.', '여울로 강을 건너거나 조선소를 지어 물길로 가라. 포자군락 생체는 물에서 느려지지 않는다.', '포자군락 본진을 모두 무너뜨려라. 한별이 쓰러지면 실패.'],
      stages: [{ say: [[HERO, '첫 싸움이다. 강을 우리 편으로 만든다.'], [AIDE, '물가에 조선소(공병 N)를 지으면 배를 만들 수 있어요.']], goals: [razeHq(1, '원시 포자군락 본진 모두 무너뜨리기')] }],
      win: [[HERO, '하구를 되찾았다.'], [AIDE, '남쪽 바다 건너 섬에서 연기가 올라요. 철갑회 깃발이에요!']] }),
    war({ id: 's2_7', title: '전투 2 · 화산 군도', map: 's2_isles', teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'foe', faction: 'ironclad', base: 1, name: '녹슨 철갑회', aiState: { noTribe: true } }, { role: 'npc', faction: 'ironclad' }],
      brief: ['바다 위 섬들. 걸어서 건널 수 있는 건 가운데 모래톱 한 곳뿐이다.', '조선소로 바다를 장악하고, 강습기나 배로 섬을 넘어라. 잠수 장어봇을 조심하라(초계정·★1 의무병이 드러낸다).', '녹슨 철갑회 본진을 모두 무너뜨려라. 한별이 쓰러지면 실패.'],
      stages: [{ say: [[ALLY + '(녹슨 자)', '…이 행성도 우리 것이다…'], [HERO, '여기까지 따라왔나. 바다에서 끝낸다.']], goals: [razeHq(1, '녹슨 철갑회 본진 모두 무너뜨리기')] }],
      win: [[HERO, '바다는 우리 것이다.'], [AIDE, '늪지대 쪽에서 이상한 물결이 일어요. 물 밑에 뭔가 많아요.']] }),
    war({ id: 's2_8', title: '전투 3 · 맹그로브 늪', map: 's2_mangrove', teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'foe', faction: 'swarm', base: 1, name: '늪의 포자군락', aiState: { noTribe: true }, boost: { easy: 1, normal: 1.1, hard: 1.2 } }, { role: 'npc', faction: 'swarm' }],
      brief: ['얕은 웅덩이와 깊은 석호가 뒤섞인 늪. 석호마다 심연충이 숨어 있다.', '늪 곳곳의 산란못 셋을 부수고 본진을 무너뜨려라.', '한별이 쓰러지면 실패.'],
      setup(G) { const n = C().npc(G); G.camp.flags.ponds = [[34, 52], [70, 36], [52, 70]].map(([x, y]) => { const e = C().building(G, n, 's_dock', x, y, 1); guards(G, x, y + 3, 2, 3); return e && e.id; }).filter(Boolean);
        C().spawnAt(G, n, ['s_lurker', 's_lurker'], 34, 60); C().spawnAt(G, n, ['s_lurker', 's_lurker'], 70, 44); },
      stages: [{ say: [[AIDE, '산란못이 셋이에요. 물속 심연충은 초계정이 있어야 보여요.'], [HERO, '눈을 먼저 키운다. 조선소부터!']], marks: marksOf('ponds', '산란못'), goals: [razeIds('ponds', '늪의 산란못 셋 부수기', '산란못')] },
        { say: [[HERO, '이제 본진이다.']], goals: [razeHq(1, '늪의 포자군락 본진 모두 무너뜨리기')] }],
      win: [[HERO, '늪이 조용해졌다.'], [AIDE, '대륙 끝에서 두 세력이 손을 잡았대요. 마지막 싸움이에요.']] }),
    war({ id: 's2_9', title: '전투 4 · 대륙의 끝', map: 's2_rift', music: 'boss',
      teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'foe', faction: 'ironclad', base: 1, name: '녹슨 철갑회', aiState: { noTribe: true } }, { role: 'foe', faction: 'swarm', base: 2, name: '원시 포자군락', aiState: { noTribe: true } }, { role: 'npc', faction: 'swarm' }],
      brief: ['대륙 끝, 녹슨 철갑회와 원시 포자군락이 함께 버틴다.', '두 세력의 본진을 모두 무너뜨려라. 바다와 강, 여울을 모두 써야 한다.', '한별이 쓰러지면 실패. 이 싸움이 시즌2 도입부의 끝이다.'],
      stages: [{ say: [[HERO, '이 땅에서 싸움을 끝낸다. 그다음은 함께 사는 법을 찾는다.'], [AIDE, '북동쪽 철갑회, 남동쪽 포자군락이에요!']], goals: [razeHq(1, '녹슨 철갑회 본진 모두 무너뜨리기'), razeHq(2, '원시 포자군락 본진 모두 무너뜨리기')] }],
      win: [[HERO, '…끝났다. 이제 이 행성, 아니 이 지구에서 무엇을 할지 정할 차례다.'], ['', '— 광맥전선2 · 원시 지구 도입부 끝 —'], ['', '— 다음 이야기 「1부 · 불의 산」이 열립니다 —']] }),
  ];

  // 다음 이야기 묶음(s2arc1.js 등)이 같은 도구를 쓴다
  RTS.S2K = { mk, ring, hero, heroOf, nearOf, workerNear, workers, exitGoal, mazeRule, razeIds, marksOf, razeHq, guards, tierOf, wave, squadFrom, squadOut, war, ESCORT, HERO, AIDE, ALLY, ELITE };
  RTS.CAMPAIGN.groups.push(
    { id: 's2pro', kind: 's2pro', s2: true, name: '프롤로그', missions: pro },
    { id: 's2maze', kind: 's2maze', s2: true, name: '차원 미로 (5장)', missions: maze },
    { id: 's2war', kind: 's2war', s2: true, name: '원시 지구 진영 전투 (4장)', missions: warM });
  // ════════════ 1편 최종장 → 2편으로 가는 이야기 ════════════
  // 최종장(h3)에서 심장을 멈추면 바로 끝나지 않는다: 홀림이 풀려 남은 세력은 싸움을 멈추고(같은 편), 심장의 무덤에서 차원문이 열리는 장면 → 대사
  // → 사람 부대가 차원문으로 걸어 들어가는 장면 → 성공. 결과 창 전에 시즌2 첫 화면(app.js showS2Intro)이 나오고, 그때부터 목록에 광맥전선2가 보인다.
  const FIN = RTS.campDef(RTS.S2_NEED || 'h3') || RTS.campDef('h3'), PX = 60, PY = 60;
  const humans = G => G.ents.filter(e => P(G).includes(e.team) && !e.dead && E[e.def].kind === 'unit' && !e.cloneOf);
  if (FIN) { FIN.s2intro = true; const lead = (G, t) => ({ pioneers: HERO, ironclad: ALLY, swarm: '여왕 세라' })[G.teams[t].faction];
    FIN.stages.push(
      { enter: G => { const f = C().foe(G), n = C().npc(G); // 홀림이 풀린다: 남은 적은 같은 편이 되어 멈추고, 심장의 아이들은 흩어진다
          if (f >= 0) { const t = G.teams[f]; t.side = 0; t.aiState.hold = true; for (const e of G.ents) if (e.team === f && !e.dead && E[e.def].kind === 'unit') { e.order = null; e.path = null; } }
          for (const e of G.ents) if (e.team === n && !e.dead && E[e.def].kind === 'unit') RTS.kill(G, e, null, true); },
        say: G => [['', '— 잿빛 심장이 멈췄다. 홀린 자들의 눈빛이 돌아온다 —'], [lead(G, P(G)[0]), '…무기를 내려라. 싸움은 끝났다.'], [AIDE, '잠깐만요, 심장이 무너진 자리에서… 빛이 새어 나와요!']],
        goals: [{ text: '심장의 무덤 지켜보기', key: 'opened', test: G => !!G.camp.flags.portal }] },
      { say: G => [['잿빛 심장', '…나는 이 행성의 꿈이자… 문이었다…'], ['잿빛 심장', '…저 너머에서… 너희를 부르는 소리가 들린다…'], [lead(G, P(G)[0]), '차원문… 어디로 이어진 거지?'], [AIDE, '모르겠어요. 하지만 저쪽에서 따뜻한 바람이 불어와요.'], [lead(G, P(G)[0]), '가자. 모두 함께.']],
        goals: [{ text: '차원문으로 들어가기', key: 'entered', test: G => G.camp.flags.inN > 0 && (humans(G).every(u => u.inside) || RTS.campStageSec(G) > 45) }] });
    FIN.events = (FIN.events || []).concat([
      { stage: 2, at: 11, run: G => { G.camp.flags.portal = [PX, PY]; // 대사 3줄(한 줄 3.5초 이상)을 본 뒤
        G.camp.flags.portalAt = G.tick; RTS.emit(G, 'portal', { x: PX, y: PY, open: true }); } },
      { stage: 3, at: 21, run: G => { for (const u of humans(G)) RTS.issue(G, u, { type: 'move', x: PX + (u.id % 5 - 2) * .3, y: PY + (u.id % 3 - 1) * .3 }); RTS.emit(G, 'portal', { x: PX, y: PY, march: true }); } },
      { stage: 3, every: .5, from: 21, scale: false, run: G => { let k = G.camp.flags.inN || 0; // 차원문 둘레에 닿은 유닛은 빛 속으로 사라진다
        for (const u of humans(G)) if (!u.inside && (u.x - PX) ** 2 + (u.y - PY) ** 2 < 2.6 * 2.6) { u.inside = u.id; /* 자기 자신을 '탄 곳'으로: 화면·공간 검색·행동에서 빠지고 수송 정리(super.js)에도 풀리지 않는다 */ u.order = null; u.path = null; k++; RTS.emit(G, 'portalIn', { x: u.x, y: u.y }); }
        G.camp.flags.inN = k; } }]);
    FIN.win = G => [[lead(G, P(G)[0]), '빛이… 우리를 끌어당긴다!'], ['', '— 잿빛 심장 · 끝. 그리고 새로운 이야기가 시작된다 —']]; }

  // 해금: 광맥전선2는 1편 최종장(RTS.S2_NEED, 히든 캠페인 「잿빛 심장」 마지막 장)을 깨야 목록에 나타난다(그 전에는 있는지도 보이지 않는다).
  //   그다음 프롤로그 → 미로(프롤로그를 깨면) → 진영 전투(미로 5장을 깨면). 각 묶음 안은 앞 장을 깨야 다음
  RTS.S2_NEED = 'h3';
  const st0 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st0(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false);
    const open = done(RTS.S2_NEED), proDone = open && done('s2_0'), mazeDone = proDone && done('s2_5'), g0 = s.groupOpen, v0 = s.visible;
    s.s2 = { open, proDone, mazeDone };
    s.groupOpen = g => g.s2 ? open && (g.kind === 's2pro' || (g.kind === 's2maze' && proDone) || (g.kind === 's2war' && mazeDone)) : g0(g);
    s.visible = g => g.s2 ? open : v0(g);
    s.open = id => { const M = RTS.campDef(id); if (!M) return false; const g = RTS.campGroup(M.group); if (!s.groupOpen(g)) return false; const i = g.missions.indexOf(M); return i === 0 || done(g.missions[i - 1].id); };
    return s; };
  // 시즌2 오프닝 화면 글(app.js)
  RTS.S2 = { title: '광맥전선 2', sub: '원시 지구', first: 's2_1',
    story: ['잿빛 심장이 무너진 자리에서 열린 차원문.', '견습 지휘관이 모아 준 빛을 두른 대장 한별과 특전사부대는 그 빛을 따라 문 너머로 뛰어들었다.', '끝없이 꼬인 차원 미로, 그 끝에서 그들을 기다린 것은…', '거대한 양치식물과 끓어오르는 화산, 푸른 바다 — 아주 먼 옛날의 지구였다.', '모든 빛이 처음 태어난 곳, 「첫 빛」이 이 땅 어딘가에 잠들어 있다.', '그리고 그곳에도, 이미 누군가 와 있었다. 차원문을 따라 넘어온 잿빛 조각과 함께.'] };
})();
