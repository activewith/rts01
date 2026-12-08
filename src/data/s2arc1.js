// s2arc1.js — 광맥전선2 1부 「불의 산」(2026-12). 도입부(원시 지구 진영 전투 4장) 다음의 본격 서사 첫 묶음.
// 특전사 양성(진영 전투) → 독충의 정글 → 빠져드는 늪 → 괴수의 계곡(철갑회 정찰대 구조) → 가장 높은 화산(열에너지 모으기). 철갑회와의 화합이 시작된다.
// 큰 줄기(프로젝트 문서 「광맥전선-이야기.md」): 다른 진영과의 화합으로 평화를 이루고 원래 차원으로 돌아간다. 1부 = 철갑회, 2부 = 포자군락, 3부 = 첫 빛·귀환.
// 게임 상태에는 G.camp(깃발·누적값)만 들어간다. 무작위는 RTS.rand(G)만 써서 저장·두 기기 결정성이 유지된다.
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp, K = RTS.S2K, me = 0;
  const { mk, ring, hero, heroOf, exitGoal, mazeRule, razeIds, marksOf, razeHq, squadFrom, squadOut, war, HERO, AIDE } = K;
  const SCOUT = '정찰대장 오르도-7', RUST = '녹슨 철갑회';

  // ════════════ 원시 지구의 짐승(정글·늪·화산) ════════════ 생산하지 않는다. 'npc' 팀(정글의 짐승)으로 나온다
  const beast = (o) => Object.assign({ kind: 'unit', supply: 0, cost: { ore: 0 }, time: 1, tags: ['bio'], wild: true, sight: 8 }, o);
  RTS.mod({ entities: {
    w_bug: beast({ name: '독충', abbr: '독', art: 'w_bug', r: .38, hp: 60, speed: 3.9, weapon: { damage: 7, range: .4, cooldown: .8, air: false }, desc: '정글의 독충. 떼로 몰려와 문다' }),
    w_spit: beast({ name: '독침벌레', abbr: '침', art: 'w_spit', r: .46, hp: 95, armor: 1, speed: 2.8, weapon: { damage: 10, range: 5, cooldown: 1.3, speed: 16, art: 'shell' }, desc: '독침을 쏘는 벌레. 멀리서 쏜다' }),
    w_raptor: beast({ name: '날쌘 공룡', abbr: '랩', art: 'w_raptor', r: .58, hp: 170, armor: 1, speed: 4.3, sight: 9, weapon: { damage: 14, range: .5, cooldown: .9, air: false }, desc: '무리 지어 사냥하는 작은 공룡. 아주 빠르다' }),
    w_rex: beast({ name: '거대 괴수', abbr: '괴', art: 'w_rex', r: 1.25, hp: 1400, armor: 3, speed: 2.6, sight: 9, weapon: { damage: 55, range: .8, cooldown: 1.6, splash: 1.2, air: false }, desc: '정글을 울리는 거대한 공룡. 한 번 물면 주변까지 휩쓴다' }),
    w_alpha: beast({ name: '우두머리 괴수', abbr: '왕', art: 'w_alpha', r: 1.7, hp: 4200, armor: 5, speed: 2.4, sight: 10, weapon: { damage: 90, range: 1, cooldown: 1.8, splash: 2, air: false }, boss: true, desc: '괴수의 계곡을 다스리는 우두머리. 철갑회 정찰대를 막아선 장본인' }),
    w_magma: beast({ name: '용암 괴수', abbr: '용', art: 'w_magma', r: .9, hp: 520, armor: 4, speed: 2.2, weapon: { damage: 22, range: 5, cooldown: 1.5, speed: 12, art: 'shell', splash: .8 }, tags: ['mech'], desc: '화산의 열을 먹고 사는 바위 괴수. 불덩이를 던진다' }),
  } });
  // 짐승 무리(무작위로 고른다): 이름 → 구성
  const PACKS = { bugs: ['w_bug', 'w_bug', 'w_bug', 'w_spit'], spit: ['w_spit', 'w_spit', 'w_bug', 'w_bug'], raptors: ['w_raptor', 'w_raptor', 'w_raptor'], rex: ['w_rex', 'w_raptor', 'w_raptor'], magma: ['w_magma', 'w_magma', 'w_bug'] };
  const pick = (G, arr) => arr[Math.floor(RTS.rand(G) * arr.length) % arr.length];
  // 무리 하나를 (x, y)에: 난이도 배율로 수를 늘리고 줄인다. tgt가 있으면 그쪽으로 공격 이동
  const pack = (G, kind, x, y, tgt) => { const L = PACKS[kind], n = C().n(G, L.length), list = []; for (let i = 0; i < n; i++) list.push(L[i % L.length]); return C().spawnAt(G, C().npc(G), list, x, y, tgt); };
  // spots 가운데 k곳을 무작위로 골라 무리를 둔다(kinds에서 무작위). 같은 시드면 두 기기·이어하기에서 같다
  const scatter = (G, spots, k, kinds) => { const S = spots.slice(); for (let i = 0; i < k && S.length; i++) { const j = Math.floor(RTS.rand(G) * S.length) % S.length, [x, y] = S.splice(j, 1)[0]; pack(G, pick(G, kinds), x, y); } };
  // 습격: 가장자리 spots 중 한 곳에서 한별(없으면 가장 가까운 내 것) 쪽으로
  const ambush = (G, spots, kinds, say) => { const [x, y] = pick(G, spots), tgt = heroOf(G) || C().nearest(G, undefined, { x, y }); if (!tgt) return; pack(G, pick(G, kinds), x, y, { x: tgt.x, y: tgt.y }); if (say) RTS.campSay(G, AIDE, say); };

  // ════════════ 맵 ════════════
  RTS.mod({ maps: {
    // 1장: 정글 가장자리의 훈련장(진영 전투)
    a1_camp: { name: '원시 지구 · 정글 가장자리', gen: 'free', camp: true, w: 112, h: 96, theme: 'jungle', desc: '캠페인 · 정글로 들어가기 전 마지막 빈터',
      bases: [{ x: 20, y: 76 }, { x: 92, y: 20 }, { x: 22, y: 22, ore: 6, vents: 1 }, { x: 90, y: 74, ore: 6, vents: 1 }, { x: 56, y: 48, ore: 5, vents: 1 }],
      rivers: [[0, 48, 34, 44, 3], [78, 52, 112, 48, 3]], fords: [[26, 40, 26, 52, 2.5], [86, 44, 86, 56, 2.5]],
      rocks: [[40, 30, 3.5], [72, 66, 3.5], [40, 66, 3], [72, 30, 3], [10, 48, 2.5], [102, 48, 2.5], [56, 86, 3], [56, 10, 3]] },
    // 2장: 빽빽한 정글. 바위 덩이·덩굴 벽 사이로 꼬불꼬불한 길, 가운데 빈터, 동쪽 끝이 출구
    a1_jungle: { name: '원시 지구 · 독충의 정글', gen: 'free', camp: true, w: 136, h: 72, theme: 'jungle', bases: [], desc: '캠페인 · 독충과 괴수가 사는 빽빽한 정글',
      walls: [[20, 0, 22, 44, 2.2], [44, 72, 42, 26, 2.2], [66, 0, 68, 38, 2.2], [90, 72, 88, 30, 2.2], [112, 0, 114, 46, 2.2]],
      rocks: [[10, 14, 3], [12, 60, 3.5], [32, 12, 3], [32, 56, 3], [56, 50, 3.5], [56, 14, 2.5], [78, 56, 3], [78, 16, 3], [100, 14, 3.5], [100, 58, 3], [124, 18, 3], [124, 60, 3]],
      rivers: [[54, 72, 60, 52, 2.5], [96, 0, 102, 22, 2.5]], fords: [[58, 60, 62, 64, 2]], clear: [[8, 36, 5], [64, 46, 5], [128, 40, 5]] },
    // 3장: 늪. 얕은 물과 깊은 웅덩이, 그 사이 땅에 숨은 구덩이
    a1_swamp: { name: '원시 지구 · 빠져드는 늪', gen: 'free', camp: true, w: 120, h: 80, theme: 'jungle', bases: [], desc: '캠페인 · 걸음마다 땅이 꺼지는 늪',
      water: [[30, 20, 8], [62, 60, 9], [90, 26, 8], [24, 64, 6], [104, 62, 6]],
      shallow: [[46, 38, 9], [76, 42, 9], [60, 22, 6], [94, 50, 6], [16, 40, 6], [34, 48, 5], [86, 66, 5]],
      rocks: [[48, 70, 3], [70, 10, 3], [112, 40, 2.5], [8, 22, 2.5]], clear: [[8, 70, 5], [112, 10, 5]] },
    // 4장: 화산 기슭의 계곡. 가운데 철갑회 추락지, 북쪽 고갯길을 우두머리 괴수가 막는다
    a1_valley: { name: '원시 지구 · 괴수의 계곡', gen: 'free', camp: true, w: 120, h: 96, theme: 'jungle', bases: [], desc: '캠페인 · 화산으로 가는 길목의 계곡',
      walls: [[0, 30, 40, 34, 3], [80, 34, 120, 30, 3], [40, 34, 46, 22, 2.5], [80, 34, 74, 22, 2.5], [46, 22, 52, 22, 2], [68, 22, 74, 22, 2]],
      rocks: [[24, 60, 4], [96, 60, 4], [60, 80, 3.5], [36, 84, 3], [86, 84, 3], [20, 14, 3], [100, 12, 3]],
      rivers: [[0, 72, 40, 66, 2.5]], fords: [[18, 64, 22, 74, 2]], clear: [[10, 86, 5], [60, 50, 7], [60, 16, 6], [110, 8, 4]] },
    // 5장: 가장 높은 화산. 가운데로 갈수록 높다(고지대 3단). 경사로: 서·동(0→1), 남·북(1→2), 서·동(2→3)
    a1_volcano: { name: '원시 지구 · 가장 높은 화산', gen: 'free', camp: true, w: 112, h: 112, theme: 'ochre', bases: [], desc: '캠페인 · 원시 지구에서 가장 높은 화산. 꼭대기에서 열이 뿜어져 나온다',
      highs: [[56, 56, 42, 1], [56, 56, 27, 2], [56, 56, 13, 3]], ramps: [[9, 56, 18, 56, 5], [56, 89, 56, 79, 5], [39, 56, 47, 56, 4]],
      rocks: [[12, 12, 3], [100, 100, 3], [14, 84, 2.5], [96, 26, 2.5], [6, 30, 2], [104, 80, 2]], clear: [[10, 100, 5]] },
  } });

  // ════════════ 이어받는 부대 ════════════
  // 1장 결과 → 특전사: ★2 유닛(일반)은 특전사가 되어 함께 간다. 원래 특전사(호위)·공병 3기·★1 유닛 일부도. 최대 20기
  const ARC_MAX = 20;
  const arcSquad = G => { const mine = G.ents.filter(e => e.team === me && !e.dead && E[e.def].kind === 'unit' && !E[e.def].hero && !e.cloneOf && !E[e.def].naval), out = [];
    const el = u => (u.buffs || []).some(b => b.id === 'elite'), val = u => (E[u.def].cost.ore || 0) + 2 * (E[u.def].cost.gas || 0);
    const add = (u, r, e) => { if (out.length < ARC_MAX) out.push({ d: u.def, r, el: e }); };
    mine.filter(el).forEach(u => add(u, u.rank || 0, 1));
    mine.filter(u => !el(u) && E[u.def].gather).slice(0, 3).forEach(u => add(u, 2, 1));
    mine.filter(u => !el(u) && !E[u.def].gather && (u.rank || 0) >= 2).sort((a, b) => val(b) - val(a)).forEach(u => add(u, 2, 1));
    mine.filter(u => !el(u) && !E[u.def].gather && (u.rank || 0) === 1).sort((a, b) => val(b) - val(a)).slice(0, 4).forEach(u => add(u, 1, 0));
    return { s2squad: out }; };
  const ranked = G => G.ents.filter(e => e.team === me && !e.dead && E[e.def].kind === 'unit' && !E[e.def].hero && (e.rank || 0) >= 2 && !(e.buffs || []).some(b => b.id === 'elite')).length;

  // ════════════ 늪 구덩이(3장) ════════════ 숨어 있다가 지상 유닛이 밟으면 빠져든다: 거의 못 움직이고 체력이 줄어든다(최대 체력 25%까지).
  //   내 공병이 2.2칸 안에 1.5초 붙어 있으면 밧줄로 끌어낸다(6초 동안 다시 빠지지 않음). 20초가 지나면 스스로 빠져나온다. 한 번 밟힌 구덩이는 지도에 표시된다.
  RTS.SINK = { slow: .08, hpPerSec: .03, floor: .25, pull: 2.2, pullSec: 1.5, free: 6, self: 20, };
  const sinkTick = G => { const P = RTS.SINK, F = G.camp.flags, pits = F.pits || [], dt = .5, HZ = RTS.HZ;
    for (const u of G.ents) { if (u.dead || u.inside || u.team !== me || E[u.def].kind !== 'unit' || E[u.def].air || E[u.def].naval || E[u.def].hover || u.leaping) continue;
      let pit = null; for (const q of pits) { const d2 = (u.x - q[0]) ** 2 + (u.y - q[1]) ** 2; if (!q[3] && d2 < (q[2] + 1.2) ** 2) q[3] = 1; if (d2 <= q[2] * q[2]) pit = q; }
      if (!pit || (u.sinkFree || 0) > G.tick) { if (!pit) { u.sinkAt = 0; u.sinkPull = 0; } continue; }
      if (!u.sinkAt) { u.sinkAt = G.tick; pit[3] = 1; RTS.emit(G, 'story', { who: AIDE, text: u.id === F.hero ? '대장님이 늪에 빠졌어요! 짧은 비행(E)으로 빠져나와요!' : '늪에 빠졌어요! 공병을 옆에 붙이면 끌어낼 수 있어요!' }); }
      u.buffs = (u.buffs || []).filter(b => b.id !== 'sink'); u.buffs.push({ id: 'sink', until: G.tick + Math.round(.6 * HZ), mods: { speed: P.slow } });
      const mx = RTS.stat(G, u, 'hp'); if (u.hp > mx * P.floor) u.hp = Math.max(mx * P.floor, u.hp - mx * P.hpPerSec * dt);
      const helper = G.ents.some(w => w.team === me && !w.dead && E[w.def].gather && w !== u && !w.sinkAt && (w.x - u.x) ** 2 + (w.y - u.y) ** 2 < P.pull * P.pull);
      u.sinkPull = helper ? (u.sinkPull || 0) + dt : 0;
      if (u.sinkPull >= P.pullSec || (G.tick - u.sinkAt) / HZ >= P.self) { u.sinkFree = G.tick + P.free * HZ; u.sinkAt = 0; u.sinkPull = 0; u.buffs = u.buffs.filter(b => b.id !== 'sink'); RTS.emit(G, 'story', { who: AIDE, text: helper ? '끌어냈어요! 얼른 구덩이 밖으로!' : '겨우 빠져나왔어요!' }); } } };
  const pitMarks = G => (G.camp.flags.pits || []).filter(p => p[3]).map(p => ({ x: p[0], y: p[1], r: p[2] + .4, label: '늪 구덩이' }));

  // 본진 없는 장: 치료·수리·★ 강화에 쓸 보급(광석 400·에테르 150). 의무병 치료도 자원을 쓴다
  const supply = G => { G.teams[me].res.ore += 400; G.teams[me].res.gas += 150; };
  // ════════════ 1부 「불의 산」 5장 ════════════
  const say2 = (a, b) => [[HERO, a], [AIDE, b]];
  const JUNGLE_EDGE = [[4, 6], [4, 66], [70, 4], [70, 68], [130, 6], [130, 66], [40, 36], [100, 36]];
  const arc = [
    war({ id: 's2a_1', title: '1장 · 특전사 양성', map: 'a1_camp',
      teams: [{ role: 'me', faction: 'pioneers', base: 0 }, { role: 'foe', faction: 'swarm', base: 1, name: '원시 포자군락', aiState: { noTribe: true } }, { role: 'npc', faction: 'swarm', name: '정글의 짐승' }],
      brief: ['싸움은 끝났지만, 이 땅의 주인은 아직 정해지지 않았다. 남쪽 정글 너머 가장 높은 화산에서 강한 열이 뿜어져 나온다는 신호가 잡혔다.', '정글과 늪을 건너려면 새 특전사가 필요하다. 병영·공창을 강화 2단계로 올리고 유닛을 ★2까지 강화해 8기를 키워라. 이 땅의 포자군락 본진도 무너뜨려야 한다.', '★2로 키운 유닛은 특전사가 되어 다음 장부터 함께 간다(최대 20기). 한별이 쓰러지면 실패.'],
      setup(G) { const h = C().hq(G, me); G.teams[me].res.ore += 300; G.teams[me].res.gas += 150; if (h) C().building(G, me, C().rid('pioneers', 'barracks'), h.x + 7, h.y - 1, 1);
        scatter(G, [[56, 30], [40, 48], [72, 48], [56, 70]], 2, ['bugs', 'raptors']); },
      stages: [{ say: [[HERO, '정글은 지금까지와 다르다. 새로 훈련한다.'], [AIDE, '병영은 1단계까지 올려 뒀어요! 2단계가 되면 ★2 강화가 열려요.'], [HERO, '★2까지 해낸 대원만 특전사로 데려간다.']],
        goals: [{ text: G => `★2 유닛 8기 키우기 (지금 ${ranked(G)}기, 원래 특전사 빼고)`, brief: '★2 유닛 8기 키우기', prog: G => [Math.min(8, ranked(G)), 8] }, razeHq(1, '원시 포자군락 본진 모두 무너뜨리기')] }],
      events: [{ every: 95, from: 120, run: (G, n) => ambush(G, [[56, 4], [108, 48], [4, 48]], n < 3 ? ['bugs'] : ['bugs', 'raptors'], n === 1 ? '정글에서 짐승들이 나와요! 냄새를 맡았나 봐요.' : '') }],
      win: [[HERO, '이제 진짜 특전사다.'], [AIDE, '장비를 챙겨요. 정글 안에는 독충이 우글거린대요!'], ['', '— ★2 대원이 특전사가 되어 정글로 향합니다 —']], carryOut: arcSquad }),

    mazeRule({ id: 's2a_2', title: '2장 · 독충의 정글', map: 'a1_jungle', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: null, noBase: true, name: '원시 포자군락' }, { role: 'npc', faction: 'swarm', name: '정글의 짐승' }],
      brief: ['빽빽한 정글. 덩굴 벽 사이로 길이 꼬불꼬불 이어진다. 독충 떼와 거대 괴수가 어디에 있는지는 들어가 봐야 안다.', '가운데 빈터를 거쳐 동쪽 끝으로 빠져나가라. 짐승은 아무 데서나 튀어나온다.', '한별과 공병 1기 이상이 함께 도착해야 한다. 한별이나 공병을 모두 잃으면 실패.'],
      setup(G, carry) { G.primal = true; hero(G, 8, 36); squadFrom(G, 10, 38, carry); supply(G);
        scatter(G, [[32, 34], [30, 62], [54, 30], [54, 62], [76, 40], [78, 64], [100, 28], [100, 46], [120, 30], [122, 54]], C().n(G, 7), ['bugs', 'bugs', 'spit', 'raptors', 'rex']); },
      stages: [
        { say: say2('여기서부터 정글이다. 대열을 지켜라.', '덩굴 벽은 못 지나가요. 길을 따라 가운데 빈터로!'), goals: [{ text: '정글 가운데 빈터에 닿기', key: 'glade', at: [64, 46, 6, '빈터'], test: G => C().near(G, 64, 46, 6) }] },
        { say: say2('반은 왔다.', '저 울음소리… 큰 게 있어요. 동쪽 끝이 출구예요!'), goals: [exitGoal('exit', 128, 40, 5, '동쪽 끝 정글 출구에 도착 (한별 + 공병)', '정글 출구')] }],
      events: [{ every: 55, from: 50, run: (G, n) => ambush(G, JUNGLE_EDGE, n < 3 ? ['bugs', 'spit'] : ['bugs', 'raptors', 'rex'], n === 1 ? '덤불이 흔들려요! 독충 떼예요!' : n === 3 ? '쿵… 쿵… 거대 괴수가 우리를 쫓아와요!' : '') }],
      win: say2('정글을 뚫었다.', '앞쪽은… 땅이 질척해요. 늪이에요.'), carryOut: squadOut }),

    mazeRule({ id: 's2a_3', title: '3장 · 빠져드는 늪', map: 'a1_swamp', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: null, noBase: true, name: '원시 포자군락' }, { role: 'npc', faction: 'swarm', name: '늪의 짐승' }],
      brief: ['안개 낀 늪. 단단해 보이는 땅도 갑자기 꺼진다. 숨은 늪 구덩이에 빠지면 거의 움직일 수 없고 체력이 줄어든다.', '공병을 빠진 대원 옆에 붙이면 밧줄로 끌어낸다. 한별은 짧은 비행(E)으로 빠져나올 수 있다. 한 번 빠진 구덩이는 지도에 표시된다.', '늪을 건너 북동쪽 끝에 닿아라. 한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { G.primal = true; hero(G, 8, 70); squadFrom(G, 10, 72, carry); supply(G);
        // 숨은 구덩이: 후보 자리 중 무작위로(수는 난이도 배율)
        const cand = [[20, 54], [28, 44], [40, 58], [44, 28], [52, 46], [58, 34], [66, 50], [70, 30], [78, 56], [84, 38], [96, 40], [100, 22], [104, 50], [38, 70], [60, 72], [74, 18], [88, 12], [14, 28]];
        const S = cand.slice(), n = Math.min(S.length, C().n(G, 11)); G.camp.flags.pits = [];
        for (let i = 0; i < n; i++) { const j = Math.floor(RTS.rand(G) * S.length) % S.length, [x, y] = S.splice(j, 1)[0]; G.camp.flags.pits.push([x, y, 1.6 + RTS.rand(G) * .8, 0]); }
        scatter(G, [[36, 36], [56, 54], [80, 30], [96, 60], [104, 30]], C().n(G, 4), ['bugs', 'spit', 'spit', 'raptors']); },
      stages: [{ say: [[HERO, '발밑을 조심해라.'], [AIDE, '거품이 올라오는 곳이 있어요. 빠지면 공병이 끌어낼게요!']], marks: pitMarks,
        goals: [exitGoal('exit', 112, 10, 5, '늪을 건너 북동쪽 끝에 도착 (한별 + 공병)', '늪 끝')] }],
      events: [{ every: .5, scale: false, run: sinkTick }, { every: 60, from: 45, run: (G, n) => ambush(G, [[4, 40], [60, 4], [118, 70], [60, 78]], ['bugs', 'spit'], n === 1 ? '늪에서 독침벌레가 기어 나와요!' : '') }],
      win: say2('늪을 건넜다. 모두 무사한가?', '저 앞 계곡에서 쇳소리가 나요. …철갑회 신호예요!'), carryOut: squadOut }),

    mazeRule({ id: 's2a_4', title: '4장 · 괴수의 계곡', map: 'a1_valley', players: 1, tribe: false, workerRule: true,
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: null, noBase: true, name: '원시 포자군락' }, { role: 'npc', faction: 'swarm', name: '계곡의 괴수' }],
      brief: ['화산으로 가는 길목의 계곡. 가운데에 녹슨 철갑회 수송기가 떨어져 있고, 괴수들이 그 둘레를 맴돈다.', '적이었던 녹슨 철갑회지만, 구조 신호는 구조 신호다. 추락지의 괴수를 몰아내고 정찰대를 구하라. 그다음 북쪽 고갯길을 막은 우두머리 괴수를 쓰러뜨려라.', '한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { G.primal = true; hero(G, 10, 86); squadFrom(G, 12, 88, carry); supply(G); const n = C().npc(G);
        G.camp.flags.siege = [].concat(pack(G, 'raptors', 56, 48), pack(G, 'bugs', 64, 52), pack(G, 'spit', 60, 44));
        const a = C().spawnAt(G, n, ['w_alpha'], 60, 14); G.camp.flags.alpha = a; pack(G, 'raptors', 54, 18); pack(G, 'raptors', 66, 18);
        scatter(G, [[30, 70], [90, 70], [24, 46], [96, 46], [60, 70]], C().n(G, 3), ['bugs', 'raptors', 'spit']); },
      stages: [
        { say: [[AIDE, '추락한 수송기예요! 안에서 신호가 와요. …"살려 달라"고요.'], [HERO, '적이었어도 지금은 구할 사람이다. 괴수를 몰아낸다!']], marks: marksOf('siege', '괴수'),
          goals: [razeIds('siege', '추락지를 둘러싼 괴수 물리치기', '괴수'), { text: '추락한 수송기에 닿기', key: 'wreck', at: [60, 50, 5, '추락지'], test: G => C().near(G, 60, 50, 5) }] },
        { enter: G => { const ids = []; for (const [d, x, y] of [['i_duelist', 60, 50], ['i_blade', 58, 52], ['i_blade', 62, 52], ['i_striker', 58, 48], ['i_striker', 62, 48], ['i_mender', 60, 53]]) { const u = mk(G, me, d, x, y, 1); if (u) { u.hp = RTS.stat(G, u, 'hp') * .45; ids.push(u.id); } }
            G.camp.flags.scouts = ids; },
          say: [[SCOUT, '…개척단? 왜… 우리를 구했지?'], [HERO, '다쳤으니까. 이유는 그거면 충분하다.'], [SCOUT, '우리 몸이 녹스는 건… 연산핵이 식어서다. 이 땅은 차갑고, 잿빛 조각이 우리를 화나게 만든다.'], [SCOUT, '화산 꼭대기의 열이면 연산핵을 다시 데울 수 있다. 하지만 우두머리 괴수가 길을 막고 있다.'], [HERO, '그럼 같이 간다. 길은 우리가 연다.']],
          marks: marksOf('alpha', '우두머리 괴수'), goals: [razeIds('alpha', '북쪽 고갯길의 우두머리 괴수 쓰러뜨리기', '우두머리')] },
        { say: [[SCOUT, '…강하군, 개척단.'], [AIDE, '고갯길이 열렸어요! 동북쪽으로 가면 화산이에요!']], goals: [exitGoal('exit', 110, 8, 4, '화산으로 가는 고갯길 끝에 도착 (한별 + 공병)', '고갯길')] }],
      events: [{ stage: 1, at: 50, run: G => RTS.campSay(G, SCOUT, '우두머리는 머리 쪽 갑옷이 단단하다. 둘러싸서 쳐라.') },
        { every: 70, from: 70, run: (G, n) => ambush(G, [[4, 50], [116, 50], [60, 92]], n < 2 ? ['raptors'] : ['raptors', 'rex'], n === 1 ? '계곡 옆에서 날쌘 공룡이 달려와요!' : '') }],
      win: [[SCOUT, '철갑회 정찰대는 너희를 따라 화산으로 간다.'], [HERO, '환영한다, 오르도-7.']], carryOut: squadOut }),

    mazeRule({ id: 's2a_5', title: '5장 · 가장 높은 화산', map: 'a1_volcano', players: 1, tribe: false, workerRule: true, music: 'boss',
      teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'foe', faction: 'swarm', base: null, noBase: true, name: '원시 포자군락' }, { role: 'npc', faction: 'swarm', name: '화산의 괴수' }],
      brief: ['원시 지구에서 가장 높은 화산. 산허리를 돌아 경사로로 한 층씩 올라가야 한다.', '층마다 있는 열 분출구 셋을 차례로 지켜 열에너지를 모아라(분출구 둘레에 내 부대가 있고 괴수가 없을 때만 모인다). 용암 괴수가 열을 노리고 몰려온다.', '꼭대기에서 모은 열로 철갑회의 식은 연산핵을 데워라. 한별과 공병 1기 이상을 지켜라.'],
      setup(G, carry) { hero(G, 10, 100); squadFrom(G, 12, 102, carry); supply(G);
        if (!G.ents.some(e => e.team === me && !e.dead && e.def.startsWith('i_'))) for (const [d, x, y] of [['i_duelist', 14, 98], ['i_mender', 15, 100]]) mk(G, me, d, x, y, 1); // 4장을 건너뛴 기록이면 정찰대장만이라도
        const n = C().npc(G); for (const [x, y] of [[26, 70], [58, 70], [56, 52]]) pack(G, 'magma', x, y); C().spawnAt(G, n, ['w_rex'], 30, 40); },
      stages: [
        { say: [[HERO, '저 꼭대기다.'], [SCOUT, '열 분출구가 층마다 있다. 첫 번째는 서남쪽 산허리다.']], goals: [{ text: '첫째 열 분출구 지키기 (1층)', key: 'heat1', need: 25, at: [26, 76, 5, '열 분출구 1'], acc: G => C().near(G, 26, 76, 5) && !C().foesNear(G, 26, 76, 6) }] },
        { say: [[AIDE, '열에너지 1/3! 남쪽 경사로로 2층에 올라가요.']], goals: [{ text: '둘째 열 분출구 지키기 (2층)', key: 'heat2', need: 30, at: [56, 72, 5, '열 분출구 2'], acc: G => C().near(G, 56, 72, 5) && !C().foesNear(G, 56, 72, 6) }] },
        { say: [[AIDE, '2/3! 서쪽 경사로로 꼭대기예요!'], [SCOUT, '꼭대기 분출구가 가장 뜨겁다. 괴수도 가장 많다.']], goals: [{ text: '꼭대기 열 분출구 지키기 (3층)', key: 'heat3', need: 35, at: [56, 56, 5, '꼭대기 분출구'], acc: G => C().near(G, 56, 56, 5) && !C().foesNear(G, 56, 56, 6) }] }],
      events: [{ every: 40, from: 30, run: (G, n) => { const S = [[26, 76], [56, 72], [56, 56]][Math.min(2, G.camp.stage)], tgt = { x: S[0], y: S[1] }; pack(G, n % 3 === 2 ? 'rex' : 'magma', 56 + (n % 2 ? 30 : -30), 20, tgt); if (n === 1) RTS.campSay(G, AIDE, '용암 괴수가 열을 노리고 와요!'); } },
        { stage: 2, at: 5, run: G => pack(G, 'magma', 70, 50, { x: 56, y: 56 }) }],
      win: [[SCOUT, '…따뜻하다. 녹이… 떨어진다.'], [SCOUT, '기억난다. 우리는 원래 부수려고 만들어진 게 아니었다. 지키려고 만들어졌다.'], [HERO, '그럼 이제 같이 지키자. 이 땅을, 서로를.'], [SCOUT, '철갑회는 오늘을 기억하겠다, 개척단.'], ['', '— 광맥전선2 1부 「불의 산」 끝 · 철갑회와의 화합이 시작되었다 —']], carryOut: squadOut }),
  ];
  RTS.CAMPAIGN.groups.push({ id: 's2arc1', kind: 's2arc1', s2: true, name: '1부 · 불의 산 (5장)', missions: arc });

  // 해금: 도입부 마지막 장(s2_9 대륙의 끝)을 깨면 1부가 열린다
  const st1 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st1(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false), g0 = s.groupOpen;
    s.s2.arc1 = !!(s.s2 && s.s2.open && done('s2_9'));
    s.groupOpen = g => g.kind === 's2arc1' ? s.s2.arc1 : g0(g);
    return s; };
  RTS.S2_ARC1 = { packs: PACKS, arcSquad, sinkTick };
})();
