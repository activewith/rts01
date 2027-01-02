// walk.js — 번외 미니게임 「워크 커맨더」(스스로 걷는 부대 인도 퍼즐) 열고 닫기. 이야기 순서(story/flow)와 상관없이 늘 열려 있다.
// 게임은 저장소 맨 위 walk/ 폴더의 딸린 쪽(iframe)이다. walk01 저장소에서 만든 것이라 여기서 고치지 않는다(만드는 법: walk/README.md).
// 딸린 쪽은 globalThis.WalkHost로 기록·놀이 횟수·놀이 시간을 본 게임에 맡긴다.
RTS.uiPart('walk', function (UI) {
  const { root, store, app, unlock } = UI;
  let box = null, H = null;
  const busy = on => document.body.classList.toggle('sp-busy', on);
  function shut() { if (!box) return; box.remove(); box = H = null; busy(false); UI.applyMusic(); }
  function close() { shut(); UI.renderMenu(); }
  // 판을 시작할 때마다 놀이 횟수·시간을 확인한다. 막히면(오늘 놀이 끝·쉬는 시간) 닫고 본 게임의 안내 화면을 보인다
  function start(go) { const me = H; if (UI.gameGate(() => { if (H !== me) return; UI.gameCount(); go(); }) === false) close(); }
  function open() { if (box) return; unlock(); busy(true); box = document.createElement('div'); box.className = 'sp-root sp-game'; const frame = document.createElement('iframe'); frame.title = '번외 미니게임 「워크 커맨더」'; frame.allow = 'fullscreen; autoplay'; frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
    H = globalThis.WalkHost = { get: k => store.get(k), set: (k, v) => store.set(k, v), start, close, live: () => false, low: !!app.settings.lowSpec, muted: !!UI.muted, played: s => app.played(s), input: () => dispatchEvent(new Event('pointermove')) };
    frame.src = (RTS.LANG === 'en' ? 'walk/en.html' : 'walk/index.html') + '?v=' + RTS.BUILD; box.appendChild(frame); (root.querySelector('.k-game') || root).appendChild(box); frame.onload = () => { if (box) frame.contentWindow.focus(); }; UI.applyMusic(); }
  const card = () => `<button class="h-season h-sp h-wk" id="h-wk"><span class="h-sno">BONUS GAME</span><b>번외 「워크 커맨더」</b><span class="h-sb">이야기와 상관없는 미니게임. 스스로 걷는 견습 지휘관들 앞에 길을 놓아 빛의 관문까지 이끌어라. 혼자, 둘이 협동, 대결!</span><span class="h-sgo">놀러 가기 ▸</span></button>`;
  root.addEventListener('click', e => { if (e.target.closest && e.target.closest('#h-wk')) open(); });
  app.wk = { open, stop: shut, shown: () => !!box, live: () => !!(H && H.live()) };
  return { wkCard: card };
});
