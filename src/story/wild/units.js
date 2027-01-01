// story/wild/units.js — 숨은 상점에서 부르는 것들. 생산하지 않고 보급을 쓰지 않으며, 시간이 지나면 사라진다(e.goneAt, engine/hidden.js). 괴수 알은 정글 괴수 w_rex(s2arc1.js)를 쓴다
(function () {
  const E = RTS.defs.entities, fake = (id, name) => Object.assign({}, E[id], { name, supply: 0, cost: { ore: 0 }, hp: Math.round(E[id].hp * .5), abilities: [], requires: [], fake: true, weapon: Object.assign({}, E[id].weapon, { damage: 1 }), desc: '신기루가 만든 가짜 병사. 금방 사라진다' });
  RTS.mod({ entities: {
    // dive: 늘 숨어 있다가 쏜 뒤 2.5초만 드러난다(water.js). 탐지 유닛에게는 보인다
    d_worm: { kind: 'unit', supply: 0, cost: { ore: 0 }, time: 1, tags: ['bio'], wild: true, name: '모래벌레', abbr: '벌', art: 'd_worm', r: .95, hp: 800, armor: 2, speed: 0, sight: 8, dive: true, immobile: true, aggro: 5, weapon: { damage: 42, range: 4, cooldown: 1.5, splash: 1, air: false }, desc: '땅속에 숨어 있다가 가까이 온 적을 솟아올라 문다. 움직이지 않는다' },
    m_rifle: fake('p_rifle', '신기루 소총병'), m_blade: fake('i_blade', '신기루 칼날봇'), m_claw: fake('s_claw', '신기루 갈퀴충') } });
  for (const k of ['m_rifle', 'm_blade', 'm_claw']) E[k].count = 1;
})();
