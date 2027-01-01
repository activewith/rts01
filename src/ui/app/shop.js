// shop.js — 빛의 상점 화면. 규칙은 src/engine/shop.js.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'shop')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('shop', function (UI) {
  const { $, root, app, notice, unlock, esc, campLoad, growLoad, growSave, devOn } = UI;
  const KEEP = { pioneers: '기술병 미르', ironclad: '연산핵 오르도', swarm: '감응체 울림' }, SLOT = { pioneers: 0, ironclad: 1, swarm: 3 }, D = RTS.defs.entities;
  const HI = { pioneers: '대장님이 네 공부와 마음 수련 기록을 보고 창고를 열어 주셨어요!', ironclad: '기록 확인. 견습 지휘관에게 설계도 열람을 허가한다.', swarm: '여왕님이 네 빛을 알아보셨어요. 무리의 비밀을 나눠 줄게요.' };
  const sum = (all, used) => `모은 ${all || 0} · 쓴 ${used || 0}`; // 첫 화면 계급의 숫자는 모은 양이라, 쓴 양도 함께 보여 준다
  const opt = () => ({ dev: devOn(), adult: !UI.heartOn() });
  let el = null, fac = null;
  const opened = p => Object.keys(KEEP).filter(f => devOn() || RTS.shopOpen(p, f));
  const shopShown = () => opened(campLoad()).length > 0;
  function shopCard() { if (!shopShown()) return ''; const L = RTS.shopLeft(growLoad());
    return `<button class="h-tut h-shop" id="h-shop"><span class="h-tico" aria-hidden="true">🏪</span><span><b>빛의 상점</b><small>쓸 수 있는 앎 ${L.know} · 마음 ${L.heart} — 배운 것과 바른 행동으로 특별한 기술을 얻어요</small></span><span class="h-sgo">들어가기 ▸</span></button>`; }
  function text(f, id) { const x = RTS.shopDef(f, id), a = D[x.from].name, b = D[x.into].name;
    if (id === 'morph') return ['빠른 변신', `합체 유닛이 ★2가 아니어도 바로 변신한다. 예: ${a} → ${b}`, '원래 조건: 유닛 강화 ★2'];
    return [`설계도: ${b}`, `${a} 둘만 있으면 언제든 「${b}」 합체를 할 수 있다`, `원래 조건: 둘 다 적 ${x.kills}기 처치`]; }
  function shopOpen(f) { if (!el) { el = document.createElement('section'); el.className = 'k-overlay k-start k-shop'; el.id = 'k-shop'; el.setAttribute('aria-label', '빛의 상점'); (root.querySelector('.k-game') || root).appendChild(el); }
    const L = opened(campLoad()); fac = L.includes(f) ? f : L.includes(fac) ? fac : L[0]; if (!fac) return; $('k-start').hidden = true; $('k-end').hidden = true; el.hidden = false; render(); }
  function close() { el.hidden = true; $('k-start').hidden = false; app.home(); }
  function render(msg) { const p = campLoad(), g = growLoad(), L = RTS.shopLeft(g), F = RTS.defs.factions, open = opened(p);
    const item = I => { const [name, what, was] = text(fac, I.id), x = RTS.shopDef(fac, I.id), have = RTS.shopHas(g, fac, I.id), why = RTS.shopBlock(g, p, fac, I.id, opt()), c = RTS.shopPrice(I, opt()), bar = (n, need, cls, label) => `<div class="sh-bar ${cls}"><span>${label} ${Math.min(n, need)}/${need}</span><i style="width:${Math.min(100, Math.round(n / need * 100))}%"></i></div>`;
      return `<div class="sh-it${have ? ' have' : ''}"><img src="${UI.R.icon(x.into, SLOT[fac], fac)}" alt="" width="84" height="84"><div class="sh-tx"><b>${esc(name)}</b><p>${esc(what)}</p><small>${esc(was)}</small>${have ? '' : bar(L.know, c.know, 'k', '앎') + (c.heart ? bar(L.heart, c.heart, 'h', '마음') : '')}</div>
        <button class="${have ? '' : 'k-primary'}" data-buy="${I.id}" ${why ? 'disabled' : ''}>${have ? '✓ 가짐' : why === 'know' ? `앎 ${c.know - L.know} 더` : why === 'heart' ? `마음 ${c.heart - L.heart} 더` : '얻기'}</button></div>`; };
    el.innerHTML = `<div class="k-panel"><h1>🏪 빛의 상점</h1><div class="sh-pts"><span class="k">앎 <b>${L.know}</b> 남음<small>${sum(g.know, g.spentK)}</small></span><span class="h">마음 <b>${L.heart}</b> 남음<small>${sum(g.heart, g.spentH)}</small></span></div>
      <div class="k-opts k-three">${Object.keys(KEEP).map(f => `<button class="k-opt${f === fac ? ' on' : ''}" data-f="${f}" ${open.includes(f) ? '' : 'disabled'}><b>${esc(F[f].name)}</b><span>${open.includes(f) ? '열림' : '1인 5장을 깨면 열려요'}</span></button>`).join('')}</div>
      <p class="sh-hi"><b>${esc(KEEP[fac])}</b> ${esc(msg || HI[fac])}</p>${RTS.SHOP.items.map(item).join('')}
      <p class="k-sub k-small">앎은 학습 문제를 맞히면, 마음은 마음의 빛 수련을 부모님께 확인받으면 모여요. 여기서 써도 계급은 내려가지 않아요. 전장에서 원래 조건을 채워도 똑같이 쓸 수 있어요. 얻은 기술은 혼자 하는 게임(캠페인·자유 전투)에서 ${esc(F[fac].name)}으로 할 때 켜집니다.</p>
      <div class="k-go">${UI.heartOn() ? '<button id="sh-grow">마음의 빛 수련 하러 가기</button>' : ''}<button id="sh-back">첫 화면</button></div></div>`;
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { unlock(); fac = b.dataset.f; render(); });
    el.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { unlock(); const q = growLoad(), id = b.dataset.buy; if (RTS.shopBuy(q, campLoad(), fac, id, opt())) { render(); return; } growSave(q); if (app.sfx) app.sfx('research'); notice(`${text(fac, id)[0]} — 얻었습니다!`, 'ok', 5000); render('네가 모은 빛으로 얻은 거예요. 다음 싸움에서 바로 써 보세요!'); });
    const gr = el.querySelector('#sh-grow'); if (gr) gr.onclick = () => { el.hidden = true; UI.growOpen(); };
    el.querySelector('#sh-back').onclick = () => close(); }
  // 게임 시작 옵션: 내 진영의 특전
  const shopPerk = f => RTS.shopPerk(growLoad(), f);
  return { shopCard, shopOpen, shopPerk };
});
