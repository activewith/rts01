// flow.js — 특별 작전(광맥 깨기·빛의 원정) 열기와 시즌 사이 이어 주기. 규칙은 src/story/flow/gates.js.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'flow')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('flow', function (UI) {
  const { $, root, store, app, campLoad, campSave, devOn, growLoad, learnOpen, learnOn, notice, unlock, esc } = UI;
  // 주소에 ?special=1을 붙여 열면 빛의 원정을 미리 볼 수 있다(이 기기에 기억)
  try { if (/[?&]special=1/.test(location.search)) store.set('spOpen', '1'); } catch (e) {}
  const rec = k => { try { return JSON.parse(store.get(k) || 'null'); } catch (e) { return null; } };
  // 특별 작전 기록 → 캠페인 완료 표시. 첫 화면을 그릴 때마다 부른다(다른 기기에서 받아 온 기록도 맞춰진다)
  function flowRun() { const p = campLoad(); if (RTS.flowSync(p, rec('brk'), rec('special'))) campSave(p); return p; }
  const spShown = st => !!(RTS.SpecialUI && ((st.s2 && st.s2.end) || (st.s3 && st.s3.open) || store.get('spOpen') === '1' || devOn()));
  const bkShown = st => !!(RTS.BrkUI && ((st.s2 && (st.s2.need || st.s2.open)) || devOn()));
  const need = '<em class="h-need">다음 이야기로 가는 길</em> ';
  const spCards = st => ({
    bk: bkShown(st) ? `<button class="h-season h-sp h-dg h-bk" id="h-bk"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「광맥 깨기」</b><span class="h-sb">${st.s2 && st.s2.need && !st.s2.open ? need : ''}시즌 1과 2 사이. 빛 공을 튕겨 벽을 깨면 숨은 옛 벽화가 빛으로 드러난다. 모양이 변하는 빛 판으로 공을 받아 잿빛 굴착기를 멈춰라!</span><span class="h-sgo">출격 준비 ▸</span></button>` : '',
    sp: spShown(st) ? `<button class="h-season h-sp" id="h-sp"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「빛의 원정」</b><span class="h-sb">${st.s3 && st.s3.open && !st.s3.spDone ? need : ''}시즌 2와 3 사이. 견습 지휘관이 직접 나가 싸운다. 갇힌 동료를 구하고 지역의 잿빛 우두머리를 쓰러뜨려라. 손가락 하나로!</span><span class="h-sgo">출격 준비 ▸</span></button>` : '' });
  const common = () => ({ get: k => store.get(k), set: (k, v) => store.set(k, v), gate: go => UI.gameGate(go), count: () => UI.gameCount(), played: s => app.played(s), learn: o => learnOpen(o), learnOn: () => learnOn(),
    sfx: k => { if (UI.snd) UI.snd.sfx(k); }, tone: (f, d) => { if (UI.ac && !UI.muted) UI.tone(f, f * 1.002, d, 'triangle', .14); }, music: () => UI.applyMusic(), unlock: () => unlock(), low: () => !!app.settings.lowSpec, dev: () => devOn(), onClose: () => UI.renderMenu() });
  const host = () => root.querySelector('.k-game') || root;
  function spMake() { if (!app.sp) app.sp = RTS.SpecialUI(host(), Object.assign(common(), { rank: () => RTS.growthRank(growLoad().light).i, notice: (t, k) => notice(t, k), onS3: () => s3SpDone(),
    toS3: (fac, ch) => { const p = flowRun(), E = RTS.FLOW.exp, s = RTS.campStatus(p).s3; return fac === E.fac && ch === E.ch && !!(s && s.open && !s.proDone); } })); }
  function spOpen() { spMake(); app.sp.open(); UI.applyMusic(); }
  // 광맥 깨기: 마지막 장(차원문 조각)을 깨면 결과 창에서 바로 시즌 2 프롤로그로 간다
  function bkOpen() { if (!app.bk) app.bk = RTS.BrkUI(host(), Object.assign(common(), { toS2: () => { const s = RTS.campStatus(flowRun()).s2; return !!(s && s.open && !s.proDone); },
    onS2: () => { app.campSeason = 's2'; UI.campOpen(RTS.FLOW.brk.next); } }));
    app.bk.open(); UI.applyMusic(); }
  // 시즌 3 첫 장면: 빛의 원정 포자군락 3장 「여왕의 옛 둥지」 끝에서 「기억의 열쇠」를 찾는다 → 시즌 3 오프닝 → 프롤로그 「빛의 잠」. 앞의 두 장을 아직 안 깼으면 원정 목록을 연다
  function s3SpReplay() { const R = RTS.S3 && RTS.S3.replay; if (!R) return; const p = rec('special') || {}; $('k-camp').hidden = true; $('k-start').hidden = false;
    if (!RTS.SP.chOpen(p, R.fac, R.ch) && !devOn()) { store.set('special', JSON.stringify(Object.assign(p.v === 3 ? p : { v: 3, ore: p.ore || 0 }, { fac: R.fac }))); spOpen(); return; }
    UI.gameGate(() => { UI.gameCount(); spMake(); app.sp.replay(R.fac, R.ch); UI.applyMusic(); }); }
  function s3SpDone() { const p = flowRun(), R = RTS.S3.replay; if (!p.done[R.id]) p.done[R.id] = { best: 0, level: 'normal', sp: 1 }; campSave(p); UI.showS2Intro(null, false, RTS.S3); }
  app.s3SpReplay = s3SpReplay; // 검사용
  function s3StartHtml(p) { const ok = p.done[RTS.S3.replay.id], n = RTS.SP.CHAPTERS.swarm.filter(c => { const r = (rec('special') || {}).ch, d = r && r[c.id]; return d && (d.medals || []).includes('clear'); }).length;
    return `<h2>시작 · 단서를 찾아서</h2><div class="c-list"><button class="c-m" id="c-s3sp"><b>${esc(RTS.S3.replay.title)}</b><span>${ok ? '완료 · 둥지 밑에서 「기억의 열쇠」를 찾았다 · 눌러서 다시 하기' : `시즌 3은 특별 작전 「빛의 원정」 포자군락 세 장(${n}/3)을 깨야 시작된다. 마지막 장, 둥지 밑에 잠든 단서를 찾아라.`}</span></button></div>`; }
  return { spOpen, bkOpen, s3SpReplay, flowRun, spCards, s3StartHtml };
});
