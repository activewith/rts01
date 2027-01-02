// hub.js — 커맨더 시리즈의 다른 게임(fight01.activewith.net 등)이 아이디·프로필·놀이 시간·부모 확인을 함께 쓰는 연결 창.
// 다른 게임이 이 쪽을 `index.html?hub=1`로 보이지 않는 iframe에 연다. 같은 activewith.net 아래라 브라우저 저장소(로그인·프로필·놀이 기록)가 엑스 커맨더와 같은 것이다.
// 여기서는 전투·시연 화면을 돌리지 않는다(app.js가 RTS.HUB를 보고 뺀다). 로그인·쉬는 시간·부모 확인처럼 사람이 볼 것이 생기면 {t:'show'}로 알려 iframe을 앞에 띄우게 한다.
// 받는 말: hello, start{id}(판 시작 허락), pl{s 논 초, f 초점, i 입력, v 판 중}, set{pid,v 기록}, open(프로필 창). 보내는 말: me, show, go{id}, no{id}, stop, bar, nt
globalThis.RTS = globalThis.RTS || {};
RTS.HUB = typeof window !== 'undefined' && typeof location !== 'undefined' && window.parent !== window && /[?&]hub=1\b/.test(location.search || '');
if (RTS.HUB) document.documentElement.classList.add('hub');
RTS.uiPart('hub', function (UI) {
  if (!RTS.HUB) return {};
  const { $, store, app } = UI, KEY = 'fist2', home = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const okFrom = o => /^https:\/\/[a-z0-9-]+\.activewith\.net$/.test(o) || (home && /^http:\/\/localhost(:\d+)?$/.test(o));
  let to = '', live = false, last = '', shown = null, bar = '';
  const send = m => { if (to) window.parent.postMessage(Object.assign({ hub: 1 }, m), to); };
  app.demo = true;
  app.fi = { open() {}, stop() { live = false; send({ t: 'stop' }); }, shown: () => true, live: () => live, hub: true };
  const up = () => ['k-svc', 'k-rest', 'k-learn', 'k-set'].some(i => !$(i).hidden) || !!document.getElementById('k-move') || !!document.querySelector('.k-dev');
  function tell(force) { if (!to) return; const a = (store.meta() || {}).acct;
    const m = { t: 'me', ready: !!app.svcSeen, pid: store.cur(), name: store.get('name') || '', avatar: store.get('avatar') || '', acct: a && a.sess ? a.id : '', free: UI.playFree(), info: $('k-games').hidden ? '' : $('k-games').textContent, rec: store.get(KEY) }, s = JSON.stringify(m);
    if (force || s !== last) { last = s; send(m); }
    const v = up(); if (force || v !== shown) { shown = v; send({ t: 'show', on: v }); }
    const b = $('k-playbar').hidden ? '' : $('k-playbar').textContent; if (force || b !== bar) { bar = b; send({ t: 'bar', x: b }); } }
  new window.MutationObserver(L => { for (const r of L) for (const n of r.addedNodes) if (n.textContent) send({ t: 'nt', x: n.textContent }); }).observe($('k-msgs'), { childList: true });
  addEventListener('message', e => { const m = e.data; if (e.source !== window.parent || !okFrom(e.origin) || !m || m.hub !== 1) return; to = e.origin;
    if (m.t === 'hello') tell(true);
    else if (m.t === 'start') { const id = m.id; if (!$('k-svc').hidden || !app.svcSeen) { tell(true); send({ t: 'no', id }); return; } const ok = UI.gameGate(() => { UI.gameCount(); send({ t: 'go', id }); }); tell(); if (ok === false) send({ t: 'no', id }); }
    else if (m.t === 'pl') { if (live && !m.v) setTimeout(() => UI.svcRun(), 50); /* 판이 끝나면 쓴 시간을 바로 서버에 */ live = !!m.v; if (m.f) dispatchEvent(new Event('focus')); else dispatchEvent(new Event('blur')); if (m.i) dispatchEvent(new Event('pointermove')); for (let s = Math.min(3, +m.s || 0); s > 0; s -= .25) app.played(Math.min(.25, s)); }
    else if (m.t === 'set') { if (m.pid === store.cur() && typeof m.v === 'string' && m.v.length < 20000) { store.set(KEY, m.v); last = ''; } }
    else if (m.t === 'open') { UI.profOpen(); tell(); } });
  setInterval(tell, 200);
  return {};
});
