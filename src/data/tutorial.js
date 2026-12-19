// tutorial.js — 처음 하는 사람을 위한 튜토리얼 「첫 지휘 훈련」(2026-12). 게임 계산은 캠페인 엔진 그대로(src/engine/campaign.js).
// 묶음 kind 'tut'는 캠페인 목록에 나오지 않고 첫 화면 '🎓 튜토리얼' 카드로만 시작한다. 늘 열려 있고 학습 관문이 없다(learn: 'none').
// 단계마다 tip: { title, touch, pc, hl } — 화면(app.js renderCoach)이 조작 안내 상자에 띄우고, hl(명령 카드 단축키·정의 id 또는 '#요소 id')을 반짝인다.
(function () {
  const C = () => RTS.camp, me = 0, LEAD = '대장 한별', AIDE = '기술병 미르';
  const nm = G => (G.camp.flags.nm || '견습 지휘관');
  const isUnit = e => RTS.defs.entities[e.def].kind === 'unit';
  // 내 유닛(일꾼 빼고)이 (x, y)에서 r 안에 몇 기
  const army = (G, x, y, r) => G.ents.filter(e => e.team === me && !e.dead && isUnit(e) && !RTS.defs.entities[e.def].gather && (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r).length;
  const have = (role, need, text) => ({ text, prog: G => [C().countRole(G, role, me), need] });
  const kill = (flag, text) => ({ text: G => `${text} (남은 ${C().alive(G, G.camp.flags[flag])})`, brief: text, prog: G => { const ids = G.camp.flags[flag] || []; return [ids.length - C().alive(G, ids), Math.max(1, ids.length)]; } });
  const weak = (G, ids, k) => { for (const i of ids) { const e = G.byId[i]; if (e) e.hp = Math.max(1, Math.round(e.hp * k)); } return ids; };
  const P1 = [14, 12], MEET = [13, 20], FOES = [15, 26], LAND = [12, 32], POST = [36, 32];

  const tut = {
    id: 'tut1', title: '튜토리얼 · 첫 지휘 훈련', map: 'cm_landing', faction: 'pioneers', tribe: false, players: 1, levels: ['easy'], learn: 'none', tut: true,
    teams: [{ role: 'me', faction: 'pioneers', base: null, noBase: true }, { role: 'npc', faction: 'ironclad', name: '철갑회 정찰대' }],
    brief: ['RTS(실시간 전략) 게임이 처음이라도 괜찮아요. 대장 한별과 함께 하나씩 배워요.', '유닛 고르기 → 이동 → 여러 유닛 고르기 → 공격 → 기지 세우기 → 일꾼·건물·병사 만들기 → 적 초소 부수기, 9단계예요.', '화면 위쪽 안내 상자를 따라 하면 됩니다. 반짝이는 버튼을 누르세요.'],
    setup(G) { C().spawnAt(G, me, ['p_rifle'], 7, 7); G.teams[me].res.ore = 0; },
    stages: [
      { say: G => [[LEAD, `반갑다, ${nm(G)}! 오늘부터 너는 우리 부대의 견습 지휘관이다.`], [LEAD, '먼저 병사 한 명을 움직여 보자. 금색 원까지 데려와라.']],
        tip: { title: '유닛 고르고 이동하기', touch: '① 소총병을 손가락으로 한 번 눌러 고르세요(발밑에 초록 원이 생겨요). ② 금색 원 안의 땅을 누르면 그리로 걸어가요.', pc: '① 소총병을 왼쪽 클릭해 고르세요. ② 금색 원 안을 오른쪽 클릭하면 그리로 걸어가요.' },
        goals: [{ text: '소총병을 금색 원까지 이동', key: 'mv', at: [P1[0], P1[1], 3, '여기로'], test: G => army(G, P1[0], P1[1], 3) > 0 }] },
      { enter(G) { G.camp.flags.mates = C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle'], 27, 8); },
        say: [[AIDE, '오른쪽에 길 잃은 소총병 4명이 있어요!'], [LEAD, '여러 명을 한꺼번에 골라 다섯 명 모두 집결지로 모아라.']],
        tip: { title: '여러 유닛 한꺼번에 고르기', touch: '방법 1: 오른쪽의 「전체 병력」 버튼을 누르면 병사가 모두 골라져요. 방법 2: 두 손가락을 화면에 대고 0.3초 기다렸다가(진동) 벌리면 그 상자 안이 골라져요. 그다음 집결지를 누르세요.', pc: '빈 땅에서 왼쪽 버튼을 누른 채 끌어 상자를 그리면 그 안의 유닛이 모두 골라져요. 그다음 집결지를 오른쪽 클릭하세요.', hl: ['#tb-army'] },
        goals: [{ text: '소총병 5명을 집결지에 모으기', prog: G => [Math.min(5, army(G, MEET[0], MEET[1], 4.5)), 5], at: [MEET[0], MEET[1], 4.5, '집결지'] }] },
      { enter(G) { G.camp.flags.foes = weak(G, C().spawnAt(G, C().npc(G), ['i_blade', 'i_blade'], FOES[0], FOES[1]), .45); },
        say: [[AIDE, '앞에 철갑회 칼날봇 2기가 길을 막고 있어요!'], [LEAD, '병사들을 고른 채 적을 누르면 공격한다. 모두 함께 싸워라.']],
        tip: { title: '공격하기', touch: '병사들을 고른 채 적(붉은 테두리)을 누르면 공격해요. 또는 「공격」 버튼을 누르고 적이 있는 쪽 땅을 누르면, 가는 길에 만나는 적을 모두 공격해요.', pc: '병사들을 고른 채 적을 오른쪽 클릭하면 공격해요. 또는 A키(공격 버튼)를 누른 뒤 땅을 왼쪽 클릭하면, 가는 길에 만나는 적을 모두 공격해요.', hl: ['A'] },
        goals: [kill('foes', '칼날봇 2기 물리치기')],
        marks: G => (G.camp.flags.foes || []).map(i => G.byId[i]).filter(e => e && !e.dead).map(e => ({ x: e.x, y: e.y, r: 2, label: '적' })) },
      { say: [[LEAD, '잘했다! 이제 착륙 신호기까지 가서 본대를 부르자.']],
        tip: { title: '목표 지점으로 가기', touch: '병사를 고르고 신호기(금색 원)를 누르세요. 화면을 한 손가락으로 끌면 지도를 움직일 수 있고, 오른쪽 아래 작은 지도(미니맵)를 눌러도 그곳으로 가요.', pc: '병사를 고르고 신호기를 오른쪽 클릭하세요. 화면 가장자리에 마우스를 대거나 방향키로 지도를 움직이고, 미니맵을 눌러도 그곳으로 가요.' },
        goals: [{ text: '착륙 신호기까지 이동', key: 'land', at: [LAND[0], LAND[1], 5, '착륙 신호기'], test: G => C().near(G, LAND[0], LAND[1], 5),
          done: G => { C().base(G, me, LAND[0], LAND[1], 3); G.teams[me].res.ore = 450; RTS.campSay(G, AIDE, '본대가 내려왔어요! 사령부와 공병 3명이 도착했습니다.'); } }] },
      { say: [[AIDE, '공병은 광석을 캐서 사령부로 날라요. 위쪽 숫자가 지금 가진 광석이에요.'], [LEAD, '공병이 많을수록 광석이 빨리 모인다. 사령부에서 공병을 2명 더 뽑아라.']],
        tip: { title: '일꾼(공병) 뽑기', touch: '① 사령부(큰 건물)를 누르세요. ② 아래 명령 칸에서 반짝이는 「공병」 버튼을 누르면 광석 50을 내고 뽑아요. 다 뽑히면 알아서 광석을 캐러 가요.', pc: '① 사령부를 클릭하세요. ② 오른쪽 아래 「공병」 버튼(W키)을 누르면 광석 50을 내고 뽑아요. 버튼에 마우스를 올리면 설명이 떠요.', hl: ['p_worker'] },
        goals: [have('worker', 5, '공병 5명 갖기')] },
      { say: [[AIDE, '위쪽의 「보급」 숫자 보이세요? 유닛을 더 뽑으려면 보급이 넉넉해야 해요.'], [LEAD, '보급고를 지으면 보급이 8 늘어난다. 공병에게 짓게 해라.']],
        tip: { title: '건물 짓기 — 보급고', touch: '① 공병 한 명을 누르세요. ② 「건설」 버튼 → 「보급고」 버튼을 누르세요. ③ 지을 자리를 누르면(초록색이면 지을 수 있어요) 공병이 가서 지어요.', pc: '① 공병을 클릭하세요. ② 「건설」(B) → 「보급고」(D)를 누르세요. ③ 지을 자리를 왼쪽 클릭하세요(초록색이면 가능, 빨간색이면 불가). 취소는 Esc나 오른쪽 클릭.', hl: ['B', 'p_depot'] },
        goals: [have('supply', 1, '보급고 1채 짓기')] },
      { say: [[LEAD, '좋아. 병사를 키우려면 병영이 필요하다. 같은 방법으로 병영을 지어라.']],
        tip: { title: '건물 짓기 — 병영', touch: '공병을 누르고 「건설」 → 「병영」 → 자리를 누르세요. 짓는 동안 건물 위 막대가 차요. 공병 여럿을 보내면 더 빨리 지어요.', pc: '공병을 클릭하고 「건설」(B) → 「병영」(B) → 자리를 왼쪽 클릭하세요. 짓는 중인 건물을 다른 공병으로 오른쪽 클릭하면 함께 지어요.', hl: ['B', 'p_barracks'] },
        goals: [have('barracks', 1, '병영 1채 짓기')] },
      { enter(G) { G.camp.flags.r0 = C().count(G, me, 'p_rifle'); if (G.teams[me].res.ore < 200) G.teams[me].res.ore = 200; },
        say: [[LEAD, '병영이 섰다! 소총병 3명을 새로 뽑아 부대를 키우자.']],
        tip: { title: '병사 뽑기', touch: '병영을 누르고 「소총병」 버튼을 3번 누르세요. 줄을 서서 차례로 나와요. 정보 칸의 아이콘을 누르면 대기 중인 것을 취소할 수 있어요.', pc: '병영을 클릭하고 「소총병」(R)을 3번 누르세요. 줄을 서서 차례로 나와요. 「취소」(X)는 마지막 대기를 취소해요.', hl: ['p_rifle'] },
        goals: [{ text: '소총병 3명 새로 뽑기', prog: G => [Math.max(0, C().count(G, me, 'p_rifle') - (G.camp.flags.r0 || 0)), 3] }] },
      { enter(G) { const t = C().npc(G), f = C().fac(G, t), b = C().building(G, t, C().rid(f, 'supply'), POST[0], POST[1]); if (b) b.hp = Math.round(b.hp * .6); G.camp.flags.post = b ? [b.id] : [];
          G.camp.flags.guard = weak(G, C().spawnAt(G, t, ['i_blade', 'i_blade'], POST[0] - 3, POST[1]), .5); },
        say: G => [[AIDE, '동쪽에 철갑회 초소가 있어요!'], [LEAD, `${nm(G)}, 마지막 훈련이다. 병사를 모두 모아 초소를 부숴라!`]],
        tip: { title: '부대 모아 공격하기', touch: '「전체 병력」으로 병사를 모두 고르고 → 「공격」 버튼 → 초소 쪽 땅을 누르세요. 「부대 1」 버튼을 길게 누르면 지금 고른 병사를 저장해 두고, 나중에 한 번 눌러 바로 불러올 수 있어요.', pc: '상자로 병사를 모두 고르고 → A키 → 초소를 왼쪽 클릭하세요. Ctrl+1을 누르면 지금 고른 병사가 1번 부대로 저장되고, 1을 누르면 바로 다시 골라져요.', hl: ['#tb-army', 'A'] },
        goals: [kill('post', '철갑회 초소 부수기')],
        marks: G => (G.camp.flags.post || []).map(i => G.byId[i]).filter(e => e && !e.dead).map(e => ({ x: e.x, y: e.y, r: 3, label: '초소' })) },
    ],
    win: G => [[LEAD, `훌륭하다, ${nm(G)}! 이것으로 첫 지휘 훈련을 마친다.`], [AIDE, '이제 시즌 1 캠페인 1장 「첫 착륙」에서 진짜 이야기를 시작해 보세요!']],
  };
  RTS.CAMPAIGN.groups.push({ id: 'tut', kind: 'tut', tut: true, name: '튜토리얼', missions: [tut] });
  RTS.TUT_ID = 'tut1';
  // 해금: 늘 열려 있고 캠페인 목록에는 보이지 않는다(첫 화면 카드로 시작)
  const st0 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st0(p), g0 = s.groupOpen, v0 = s.visible, o0 = s.open;
    s.groupOpen = g => g.tut ? true : g0(g); s.visible = g => g.tut ? false : v0(g); s.open = id => id === RTS.TUT_ID ? true : o0(id); s.tut = !!(p.done && p.done[RTS.TUT_ID]); return s; };
})();
