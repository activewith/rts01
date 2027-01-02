// fight.js — 특별 작전 「빛의 주먹」(2.5D 난투, 시즌 2와 3 사이) 열고 닫기.
// 게임은 저장소 맨 위 fight/ 폴더의 딸린 쪽(iframe)이다. fight01 저장소에서 만든 것이라 여기서 고치지 않는다(만드는 법: fight/README.md).
// 딸린 쪽은 globalThis.FightHost로 기록·놀이 횟수·놀이 시간·학습 문제를 본 게임에 맡긴다.
RTS.uiPart('fight', function (UI) {
  const { root, store, app, devOn, learnOpen, learnOn, notice, unlock } = UI;
  const passed = {}, rec = () => { try { return JSON.parse(store.get('fist') || 'null') || {}; } catch (e) { return {}; } };
  const CH = ['1장 · 잿빛 광산', '2장 · 협곡 열차', '3장 · 잿빛 하늘 요새'];
  let box = null, frame = null, H = null;
  const busy = on => document.body.classList.toggle('sp-busy', on);
  function shut() { if (!box) return; box.remove(); box = frame = H = null; busy(false); UI.applyMusic(); }
  function close() { shut(); UI.flowRun(); UI.renderMenu(); }
  // 장을 시작할 때마다: 학습 문제 → 놀이 횟수 확인 → 시작. 풀지 않고 닫으면 게임 쪽은 고르기 화면에 머문다
  function start(i, go) { const me = H, run = () => { if (H !== me) return; if (UI.gameGate(() => { UI.gameCount(); if (H === me) go(); }) === false) close(); };
    if (learnOn() && !passed[i] && !devOn()) learnOpen({ title: CH[i] + ' · 등불 암호 해독', step: [-.3, 0, .3][i], passText: '해독 완료! 시작', onPass: () => { passed[i] = true; run(); } }); else run(); }
  function open() { if (box) return; unlock(); busy(true); box = document.createElement('div'); box.className = 'sp-root sp-game'; frame = document.createElement('iframe'); frame.title = '특별 작전 「빛의 주먹」'; frame.allow = 'fullscreen; gamepad; autoplay'; frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
    H = globalThis.FightHost = { get: k => store.get(k), set: (k, v) => store.set(k, v), start, close, live: () => false, low: !!app.settings.lowSpec, muted: !!UI.muted, played: s => app.played(s), clear: () => UI.flowRun(), input: () => dispatchEvent(new Event('pointermove')),
      fail: () => { store.set('fist', JSON.stringify(Object.assign(rec(), { skip: 1 }))); notice('이 기기에서는 3D 화면을 쓸 수 없어 「빛의 주먹」을 건너뜁니다', 'warn', 7000); close(); } };
    frame.src = (RTS.LANG === 'en' ? 'fight/en.html' : 'fight/index.html') + '?v=' + RTS.BUILD; box.appendChild(frame); (root.querySelector('.k-game') || root).appendChild(box); frame.onload = () => { if (frame) frame.contentWindow.focus(); }; UI.applyMusic(); }
  const card = (show, first) => show ? `<button class="h-season h-sp h-dg" id="h-fi"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「빛의 주먹」</b><span class="h-sb">${first ? '<em class="h-need">다음 이야기로 가는 길</em> ' : ''}시즌 2와 3 사이. 빛의 등불이 깨져 총이 멈췄다. 남은 것은 두 주먹! 홀린 친구들을 깨우고 등불 조각 셋을 되찾아라.</span><span class="h-sgo">출격 준비 ▸</span></button>` : '';
  root.addEventListener('click', e => { if (e.target.closest && e.target.closest('#h-fi')) open(); });
  app.fi = { open, stop: shut, shown: () => !!box, live: () => !!(H && H.live()) };
  return { fiOpen: open, fiCard: card };
});
