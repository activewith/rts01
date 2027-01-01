// hidden.js — 숨은 상점 화면: 왼쪽 아래 단추(찾은 상점·가진 아이템)와 상점 창. 규칙은 src/engine/hidden.js.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'hidden')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('hidden', function (UI) {
  const { $, app, notice } = UI; let bar = null, box = null, open = false, sig = '', bsig = '', at = 0;
  const S = G => G && G.hid && app.team >= 0 && !app.demo ? RTS.hidSpec(G) : null, cost = c => `광석 ${c.ore}` + (c.gas ? ` · 에테르 ${c.gas}` : '');
  function make() { if (bar) return; bar = document.createElement('div'); bar.className = 'k-hid'; bar.id = 'k-hid'; box = document.createElement('aside'); box.className = 'k-ex k-hidbox'; box.id = 'k-hidbox'; box.setAttribute('aria-label', '숨은 상점'); box.hidden = true; $('k-stage').append(bar, box); }
  const near = (G, i) => { const s = G.hid.shops[i]; return G.ents.some(e => e.team === app.team && !e.dead && !e.inside && RTS.defOf(e).kind === 'unit' && Math.hypot(e.x - s.x, e.y - s.y) <= RTS.HID.buy); };
  function hidTick() { const G = app.G, P = S(G); if (!P) { if (bar) { bar.hidden = true; box.hidden = true; } open = false; sig = bsig = ''; return; } make();
    const me = app.team, H = G.hid, known = H.shops.map((s, i) => i).filter(i => H.shops[i].found[me]), have = P.items.filter(id => H.bag[me][id] === 1), q = [known, have, app.mode && app.mode.item].join('|'); bar.hidden = !known.length && !have.length;
    if (q !== sig) { sig = q; bar.innerHTML = (known.length ? `<button type="button" data-open="1" title="${P.name}">🏺<small>상점</small></button>` : '') + have.map(id => { const I = RTS.HID_ITEMS[id]; return `<button type="button" data-use="${id}" class="${app.mode && app.mode.item === id ? 'on' : ''}" title="${I.name}: ${I.desc}">${I.icon}<small>${I.name}</small></button>`; }).join('');
      bar.querySelectorAll('button').forEach(b => { b.onclick = () => { if (b.dataset.open) { open = !open; bsig = ''; if (open && app.exOpen) $('k-exbtn').click(); if (open && app.dipOpen) $('k-dipbtn').click(); } else { open = false; app.mode = app.mode && app.mode.item === b.dataset.use ? null : { type: 'target', item: b.dataset.use }; } app.sfx('click'); hidTick(); }; }); }
    if (!known.length || app.exOpen || app.dipOpen) open = false; box.hidden = !open; if (!open) return; const hot = known.find(i => near(G, i)); at = hot === undefined ? known[0] : hot;
    const rows = P.items.map(id => [id, RTS.hidBlock(G, me, at, id)]), k = [at, known, rows].join('|'); if (k === bsig) return; bsig = k; // 바뀔 때만 다시 만든다(누르는 중에 단추가 사라지지 않게)
    box.innerHTML = `<div class="x-head"><h2>${P.name}</h2><button type="button" data-x="1" aria-label="상점 닫기">닫기</button></div><p class="d-help">이 전장에서만 파는 1회용 물건입니다. 한 가지를 한 판에 한 번만 살 수 있고, 내 유닛이 상점 곁에 있어야 합니다.</p><div class="hid-go">${known.map(i => `<button type="button" data-go="${i}">${known.length > 1 ? `${i + 1}번 ` : ''}상점 보기</button>`).join('')}</div>` +
      rows.map(([id, why]) => { const I = RTS.HID_ITEMS[id]; return `<div class="d-row hid-row"><b>${I.icon} ${I.name}</b><small>${I.desc}</small><div class="d-line"><span>${cost(I.cost)}</span><button type="button" data-buy="${id}"${why ? ' disabled' : ''}>${why || '사기'}</button></div></div>`; }).join('');
    box.querySelector('[data-x]').onclick = () => { open = false; hidTick(); }; box.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { const s = H.shops[+b.dataset.go]; app.centerOn(s.x, s.y); }; });
    box.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => { app.send({ type: 'hidBuy', shop: at, item: b.dataset.buy }); app.sfx('click'); }; }); }
  // 쓸 곳을 골랐을 때. 쓸 수 없는 곳이면 고르기를 끝내지 않는다
  function hidUse(m, x, y) { const why = RTS.hidUseBlock(app.G, app.team, m.item, x, y); if (why) { notice(why, 'warn'); return; } app.send({ type: 'hidUse', item: m.item, x, y }); app.mode = null; app.sfx('ok'); }
  function hidMini(c, ox, oy, sc) { const G = app.G, me = app.team; if (!S(G)) return; for (const s of G.hid.shops) if (s.found[me]) { c.fillStyle = '#ffd36b'; c.strokeStyle = '#2a1a08'; c.lineWidth = 1; c.beginPath(); c.arc(ox + s.x * sc, oy + s.y * sc, 3.2, 0, 7); c.fill(); c.stroke(); } }
  return { hidTick, hidUse, hidMini };
});
