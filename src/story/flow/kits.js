// kits.js — 시즌 1 캠페인의 단계 해금(2027-01-01): 1장은 기본 보병 하나, 장마다 새 유닛·건물·기술이 하나씩 늘고 5장에서 합체가 열린다.
//   KITS[진영][장] = 그 장에서 새로 열리는 것. 첫 항목이 그 장의 주인공이다. 유닛·건물·연구 id 또는 아래 FEATS의 기능.
//   2인 연합 전선(DUO)은 유닛이 모두 열린 채로 ★2 → 큰 합체 → 변신 → 슈퍼 합체 차례로 열린다. 히든·시즌 2·3·자유 전투·둘이 대전은 모두 열려 있다.
//   잠금은 팀 상태 t.camp.no(RTS.locked)에 들어가 저장·둘이 하기에서도 같다. 적과 동료 AI도 같은 단계만 쓴다(미션이 정해 둔 부대는 예외).
(function () {
  const KITS = {
    pioneers: [
      ['p_rifle', 'p_barracks', 'p_depot'],
      ['p_medic', 'p_extractor', 'p_lab'],
      ['p_gren', 'p_turret', 'p_stim'],
      ['p_tank', 'p_factory', 'lv1', 'rank1', 'p_wpn1', 'p_arm1', 'market'],
      ['fuse1', 'p_gunship', 'lv2', 'p_mech1', 'dip']],
    ironclad: [
      ['i_blade', 'i_forge', 'i_relay'],
      ['i_striker', 'i_extractor', 'i_turret'],
      ['i_mender', 'i_core', 'i_servo'],
      ['i_colossus', 'i_foundry', 'lv1', 'rank1', 'i_wpn1', 'i_arm1', 'market'],
      ['fuse1', 'i_wasp', 'lv2', 'i_heavy1', 'dip']],
    swarm: [
      ['s_claw', 's_pool', 's_pod'],
      ['s_spitter', 's_extractor', 's_spine'],
      ['s_nurse', 's_den', 's_rush'],
      ['s_brute', 's_nest', 'lv1', 'rank1', 's_claws', 's_carapace', 'market'],
      ['fuse1', 's_drake', 'lv2', 's_acid', 'dip']],
  };
  const DUO = [['rank2'], ['fuse2'], ['morph'], ['super'], []];
  const FEATS = { lv1: ['건물 강화 1단계', '건물의 체력·방어·생산 속도가 오른다. 건물을 고르고 「강화」'], lv2: ['건물 강화 2단계', '합체를 하려면 유닛을 만드는 건물이 2단계여야 한다'],
    rank1: ['유닛 강화 ★1', '유닛 하나하나를 더 튼튼하고 세게. 유닛을 고르고 「★1」'], rank2: ['유닛 강화 ★2', '가장 높은 유닛 강화'], market: ['거래소', '전쟁터 회사의 주식을 사고판다'], dip: ['자유상단', '떠돌이 상단을 찾아 동맹을 맺는다'],
    fuse1: ['합체', '유닛 여럿을 모아 더 센 유닛 하나로 바꾼다'], fuse2: ['큰 합체', '공장 유닛들이 모여 거대한 유닛이 된다'], morph: ['변신', '★2 합체 유닛이 다른 모습으로 바뀐다'], super: ['슈퍼 합체', '적을 많이 쓰러뜨린 합체 유닛 둘이 하나가 된다'] };
  RTS.KITS = KITS; RTS.KIT_DUO = DUO; RTS.KIT_FEATS = FEATS;
  // 미션의 단계: { duo, n(0부터) } 또는 null(모두 열림)
  RTS.kitStep = function (M) { const g = M && RTS.campGroup(M.group); if (!g || g.s2 || g.s3) return null; if (g.kind === 'solo') return { n: g.missions.indexOf(M) }; if (g.kind === 'duo') return { duo: true, n: g.missions.indexOf(M) }; return null; };
  // 이 단계에서 진영 f가 아직 못 쓰는 것
  RTS.kitNo = function (step, f) { const no = {}; if (!step) return no; DUO.slice(step.duo ? step.n + 1 : 0).forEach(L => L.forEach(k => { no[k] = 1; })); if (step.duo) return no; KITS[f].slice(step.n + 1).forEach(L => L.forEach(k => { no[k] = 1; }));
    for (const d of Object.values(RTS.defs.entities)) if (d.naval || d.coast) no[d.id] = 1; return no; }; // 배와 조선소는 1인 이야기에서 쓰지 않는다
  RTS.kitApply = function (G, M) { const s = RTS.kitStep(M); if (!s) return; for (const t of G.teams) if (KITS[t.faction]) t.camp = Object.assign(t.camp || {}, { no: RTS.kitNo(s, t.faction) }); };
  // 이 미션에서 새로 열리는 것(화면용): [{ id, name, text, def(그림이 있는 유닛·건물·합체 결과) }]
  RTS.kitNew = function (M, f) { const s = RTS.kitStep(M); if (!s) return []; const E = RTS.defs.entities, U = RTS.defs.upgrades, fac = M.faction || f || 'pioneers', at = r => RTS.CAMP_ROLE[r][fac];
    const into = (big, sup) => Object.values(RTS.defs.merges).find(m => m.faction === fac && !!m.kills === !!sup && m.at === at(big ? 'factory' : 'barracks'));
    return ((s.duo ? DUO : KITS[fac])[s.n] || []).map(id => { if (E[id]) return { id, name: E[id].name, text: E[id].desc || '', def: id }; if (U[id]) return { id, name: U[id].name, text: U[id].desc || '', def: null };
      const m = id === 'fuse1' || id === 'morph' ? into(false) : id === 'fuse2' ? into(true) : id === 'super' ? into(false, true) : null, F = FEATS[id], d = m && (id === 'morph' ? E[m.into].formTo : m.into);
      return { id, name: d ? `${F[0]}: ${E[d].name}` : F[0], text: m && id !== 'morph' ? `${Object.keys(m.parts).map(k => E[k].name + ' ' + m.parts[k]).join(' + ')} → ${E[m.into].name}. ${F[1]}` : F[1], def: d || null }; }); };
})();
