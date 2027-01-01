// shop.js — 빛의 상점 규칙(2027-01-01). DOM 없음. 한 진영의 1인 캠페인 5장을 깨면 그 진영 칸이 열린다.
//   전장에서 채우기 어려운 조건(처치 수, ★2)을 앎(학습 문제 정답)과 마음(마음의 빛 수련) 점수로 대신한다. 처치 수로 여는 길도 그대로 남는다.
//   점수를 써도 계급(모은 빛 light)은 줄지 않는다: 쓴 양은 성장 기록 g.spentK·g.spentH에 따로 적고, 남은 점수 = 모은 양 − 쓴 양.
//   산 것은 g.shop[진영][특전] = 1. 게임에는 팀 t.perk로 들어간다(core.js createGame). 혼자 하기에만 쓰고 둘이 하기에는 쓰지 않는다(두 기기 조건이 같도록).
RTS.SHOP = { items: [
  { id: 'super1', know: 30, heart: 6 },
  { id: 'morph', know: 40, heart: 8 },
  { id: 'super2', know: 60, heart: 12 }] };
RTS.shopLeft = g => ({ know: Math.max(0, (g.know || 0) - (g.spentK || 0)), heart: Math.max(0, (g.heart || 0) - (g.spentH || 0)) });
RTS.shopOpen = function (p, fac) { const g = RTS.campGroup(fac), M = g && g.missions[g.missions.length - 1], d = M && p.done && p.done[M.id]; return !!(d && d.learn !== false); };
RTS.shopHas = (g, fac, id) => !!(g.shop && g.shop[fac] && g.shop[fac][id]);
// 못 사는 까닭: 'closed' | 'have' | 'know' | 'heart' | ''. o.dev: 개발자 모드(칸 모두 열림), o.adult: 부모 기기(마음의 빛 수련이 없으므로 마음 점수를 받지 않는다)
RTS.shopPrice = (I, o) => ({ know: I.know, heart: o && o.adult ? 0 : I.heart });
RTS.shopBlock = function (g, p, fac, id, o) { const I = RTS.SHOP.items.find(x => x.id === id), L = RTS.shopLeft(g); if (!I || (!(o && o.dev) && !RTS.shopOpen(p, fac))) return 'closed'; const c = RTS.shopPrice(I, o); if (RTS.shopHas(g, fac, id)) return 'have'; return L.know < c.know ? 'know' : L.heart < c.heart ? 'heart' : ''; };
RTS.shopBuy = function (g, p, fac, id, o) { const why = RTS.shopBlock(g, p, fac, id, o); if (why) return why; const c = RTS.shopPrice(RTS.SHOP.items.find(x => x.id === id), o);
  g.spentK = (g.spentK || 0) + c.know; g.spentH = (g.spentH || 0) + c.heart; g.shop = g.shop || {}; (g.shop[fac] = g.shop[fac] || {})[id] = 1; return ''; };
RTS.shopPerk = (g, fac) => g.shop && g.shop[fac] && Object.keys(g.shop[fac]).length ? Object.assign({}, g.shop[fac]) : null;
// 물건 설명에 쓸 정의: { from, into } 유닛 id
RTS.shopDef = function (fac, id) { const M = Object.values(RTS.defs.merges).filter(m => m.faction === fac), small = RTS.CAMP_ROLE.barracks[fac], big = RTS.CAMP_ROLE.factory[fac];
  if (id === 'morph') { const m = M.find(x => !x.kills && x.at === small); return { from: m.into, into: RTS.defs.entities[m.into].formTo }; }
  const m = M.find(x => x.kills && x.at === (id === 'super1' ? small : big)); return { from: Object.keys(m.parts)[0], into: m.into, kills: m.kills }; };
