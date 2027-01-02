// flow.js — 특별 작전(광맥 깨기·빛의 원정) 열기와 시즌 사이 이어 주기. 규칙은 src/story/flow/gates.js.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'flow')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('flow', function (UI) {
  const { $, root, store, app, campLoad, campSave, devOn, growLoad, learnOpen, learnOn, notice, unlock, esc } = UI;
  // 주소에 ?special=1을 붙여 열면 빛의 원정을 미리 볼 수 있다(이 기기에 기억)
  try { if (/[?&]special=1/.test(location.search)) store.set('spOpen', '1'); } catch (e) {}
  const rec = k => { try { return JSON.parse(store.get(k) || 'null'); } catch (e) { return null; } };
  // 특별 작전 기록 → 캠페인 완료 표시. 첫 화면을 그릴 때마다 부른다(다른 기기에서 받아 온 기록도 맞춰진다)
  function flowRun() { const p = campLoad(); if (RTS.flowSync(p, rec('brk'), rec('special'), rec('fist'))) campSave(p); return p; }
  const spShown = st => !!(RTS.SpecialUI && ((st.s2 && st.s2.end) || (st.s3 && st.s3.open) || store.get('spOpen') === '1' || devOn()));
  const bkShown = st => !!(RTS.BrkUI && ((st.s2 && (st.s2.need || st.s2.open)) || devOn()));
  const need = '<em class="h-need">다음 이야기로 가는 길</em> ';
  // 시즌 2 다음은 「빛의 주먹」(src/ui/app/fight.js) → 「빛의 원정」. 개발자 모드·미리 보기는 순서를 따지지 않는다
  const fistFirst = () => !devOn() && store.get('spOpen') !== '1' && RTS.fistNeed(campLoad(), rec('special'), rec('fist'));
  const fistGo = () => { if (!fistFirst()) return false; notice('먼저 특별 작전 「빛의 주먹」에서 등불을 되찾아야 합니다', 'info', 5000); UI.fiOpen(); return true; };
  const spCards = st => ({
    bk: bkShown(st) ? `<button class="h-season h-sp h-dg h-bk" id="h-bk"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「광맥 깨기」</b><span class="h-sb">${st.s2 && st.s2.need && !st.s2.open ? need : ''}시즌 1과 2 사이. 빛 공을 튕겨 벽을 깨면 숨은 옛 벽화가 빛으로 드러난다. 모양이 변하는 빛 판으로 공을 받아 잿빛 굴착기를 멈춰라!</span><span class="h-sgo">출격 준비 ▸</span></button>` : '',
    sp: UI.fiCard(spShown(st), fistFirst()) + (spShown(st) ? `<button class="h-season h-sp" id="h-sp"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「빛의 원정」</b><span class="h-sb">${st.s3 && st.s3.open && !st.s3.spDone && !fistFirst() ? need : ''}시즌 2와 3 사이. 견습 지휘관이 직접 나가 싸운다. 갇힌 동료를 구하고 지역의 잿빛 우두머리를 쓰러뜨려라. 손가락 하나로!</span><span class="h-sgo">출격 준비 ▸</span></button>` : '') });
  const common = () => ({ get: k => store.get(k), set: (k, v) => store.set(k, v), gate: go => UI.gameGate(go), count: () => UI.gameCount(), played: s => app.played(s), learn: o => learnOpen(o), learnOn: () => learnOn(),
    sfx: k => { if (UI.snd) UI.snd.sfx(k); }, tone: (f, d) => { if (UI.ac && !UI.muted) UI.tone(f, f * 1.002, d, 'triangle', .14); }, music: () => UI.applyMusic(), unlock: () => unlock(), low: () => !!app.settings.lowSpec, dev: () => devOn(), onClose: () => UI.renderMenu() });
  const host = () => root.querySelector('.k-game') || root;
  function spMake() { if (!app.sp) app.sp = RTS.SpecialUI(host(), Object.assign(common(), { rank: () => RTS.growthRank(growLoad().light).i, notice: (t, k) => notice(t, k), onS3: () => s3SpDone(),
    toS3: (fac, ch) => { const p = flowRun(), E = RTS.FLOW.exp, s = RTS.campStatus(p).s3; return fac === E.fac && ch === E.ch && !!(s && s.open && !s.proDone); } })); }
  function spOpen() { if (fistGo()) return; spMake(); app.sp.open(); UI.applyMusic(); }
  // 광맥 깨기: 마지막 장(차원문 조각)을 깨면 결과 창에서 바로 시즌 2 프롤로그로 간다
  function bkOpen() { if (!app.bk) app.bk = RTS.BrkUI(host(), Object.assign(common(), { toS2: () => { const s = RTS.campStatus(flowRun()).s2; return !!(s && s.open && !s.proDone); },
    onS2: () => { app.campSeason = 's2'; UI.campOpen(RTS.FLOW.brk.next); } }));
    app.bk.open(); UI.applyMusic(); }
  // 시즌 3 첫 장면: 빛의 원정 포자군락 3장 「여왕의 옛 둥지」 끝에서 「기억의 열쇠」를 찾는다 → 시즌 3 오프닝 → 프롤로그 「빛의 잠」. 앞의 두 장을 아직 안 깼으면 원정 목록을 연다
  function s3SpReplay() { const R = RTS.S3 && RTS.S3.replay; if (!R || fistGo()) return; const p = rec('special') || {}; $('k-camp').hidden = true; $('k-start').hidden = false;
    if (!RTS.SP.chOpen(p, R.fac, R.ch) && !devOn()) { store.set('special', JSON.stringify(Object.assign(p.v === 3 ? p : { v: 3, ore: p.ore || 0 }, { fac: R.fac }))); spOpen(); return; }
    UI.gameGate(() => { UI.gameCount(); spMake(); app.sp.replay(R.fac, R.ch); UI.applyMusic(); }); }
  function s3SpDone() { const p = flowRun(), R = RTS.S3.replay; if (!p.done[R.id]) p.done[R.id] = { best: 0, level: 'normal', sp: 1 }; campSave(p); UI.showS2Intro(null, false, RTS.S3); }
  app.s3SpReplay = s3SpReplay; // 검사용
  function s3StartHtml(p) { const ok = p.done[RTS.S3.replay.id], n = RTS.SP.CHAPTERS.swarm.filter(c => { const r = (rec('special') || {}).ch, d = r && r[c.id]; return d && (d.medals || []).includes('clear'); }).length;
    return `<h2>시작 · 단서를 찾아서</h2><div class="c-list"><button class="c-m" id="c-s3sp"><b>${esc(RTS.S3.replay.title)}</b><span>${ok ? '완료 · 둥지 밑에서 「기억의 열쇠」를 찾았다 · 눌러서 다시 하기' : `시즌 3은 특별 작전 「빛의 원정」 포자군락 세 장(${n}/3)을 깨야 시작된다. 마지막 장, 둥지 밑에 잠든 단서를 찾아라.`}</span></button></div>`; }
  // 단계 해금(story/flow/kits.js): 브리핑의 '이번 장에서 새로 쓰는 것', 결과 창의 '다음 장에서 열리는 것'
  const pic = (id, f) => { const t = { pioneers: 0, ironclad: 1, swarm: 3 }[f]; return id ? `<img src="${UI.R.icon(id, t, f)}" alt="" width="52" height="52">` : '<i class="c-newi" aria-hidden="true">✦</i>'; };
  function kitHtml(M, fac) { const L = RTS.kitNew(M, fac), f = M.faction || fac; if (!L.length) return ''; const [a, ...r] = L;
    return `<h2>이번 장에서 새로 쓰는 것</h2><div class="c-new">${pic(a.def, f)}<p><b>${esc(a.name)}</b><span>${esc(a.text)}</span></p></div>${r.length ? `<p class="k-sub k-small c-newr">함께 열림: ${r.map(x => `<span title="${esc(x.text)}">${esc(x.name)}</span>`).join(' · ')}</p>` : ''}`; }
  function kitRow(M, fac) { const L = RTS.kitNew(M, fac); return L.length ? `<tr><td>다음 장에서 열리는 것: <b>${esc(L[0].name)}</b>${L.length > 1 ? ' · ' + L.slice(1).map(x => esc(x.name)).join(' · ') : ''}</td></tr>` : ''; }
  // 미션을 이겼을 때 새로 열린 것 알림. before·after: 기록 전후의 RTS.campStatus, p: 진행 기록
  function campNews(M, before, after, p) { const news = [];
      if (M.tut) news.push('튜토리얼 완료! 첫 화면 → 시즌 1 「잿빛 심장」 → 1장 「첫 착륙」에서 진짜 이야기를 시작하세요');
      if (!before.duoOpen && after.duoOpen) news.push('2인 캠페인 「연합 전선」이 열렸습니다 (혼자는 AI 동료와, 둘이는 둘이 하기 → 캠페인)');
      { const F = M.faction && RTS.campGroup(M.faction), k = 'shopNews'; if (F && F.missions[F.missions.length - 1] === M && RTS.shopOpen(p, M.faction) && !(p[k] || []).includes(M.faction)) { (p[k] = p[k] || []).push(M.faction); campSave(p); news.push(`🏪 빛의 상점에 ${RTS.defs.factions[M.faction].name} 칸이 열렸습니다! 첫 화면에서 들어가 보세요`); } }
      if (!before.hidOpen && after.hidOpen) news.push('히든 미션 「심연의 문」이 열렸습니다!');
      if (!before.hint && after.hint && !after.hidOpen) news.push('힌트: 어려움 난이도로 이 미션을 깨 보세요. 무언가 열릴지도…');
      if (!before.deepOpen && after.deepOpen) news.push('히든 캠페인 「잿빛 심장」이 열렸습니다!');
      if (before.s2 && !before.s2.open && after.s2 && after.s2.open) news.push(`새 이야기 ${RTS.S2.title} 「${RTS.S2.sub}」가 열렸습니다! 캠페인 목록 맨 아래를 보세요`);
      if (before.s2 && !before.s2.need && after.s2 && after.s2.need && !after.s2.open) news.push('특별 작전 「광맥 깨기」가 열렸습니다! 세 장을 깨면 다음 시즌으로 이어집니다');
      if (M.s2intro && !(before.s2 && before.s2.proDone)) news.push(`${RTS.S2.title} 「${RTS.S2.sub}」 차원 미로가 열렸습니다!`);
      if (M.s2intro && !(before.s2 && before.s2.proDone)) news.push('철갑회 「녹의 땅」 · 포자군락 「바다의 아이들」 이야기도 열렸습니다!');
      if (before.s2 && !before.s2.duoOpen && after.s2 && after.s2.duoOpen) news.push('2인 「원시 지구 연합 전선」이 열렸습니다 (1인은 AI 동료와, 2인은 둘이 하기 → 캠페인)');
      if (before.s2 && !before.s2.arc1 && after.s2 && after.s2.arc1) news.push('1부 「불의 산」이 열렸습니다!');
      if (before.s2 && !before.s2.arc2 && after.s2 && after.s2.arc2) news.push('2부 「바다의 노래」가 열렸습니다!');
      if (before.s2 && !before.s2.arc3 && after.s2 && after.s2.arc3) news.push('3부 「첫 빛」이 열렸습니다! 시즌2의 마지막 이야기입니다');
      if (RTS.S3 && !(before.s3 && before.s3.open) && after.s3 && after.s3.open) news.push(`시즌 3 「${RTS.S3.sub}」가 보입니다. 단서를 찾으면 시작할 수 있어요`);
      if (RTS.S3 && before.s3 && !before.s3.proDone && after.s3 && after.s3.proDone) news.push('1인 · 개척단 「첫 지휘」 5장이 열렸습니다!');
      if (RTS.S3 && before.s3 && !before.s3.soloDone && after.s3 && after.s3.soloDone) news.push('철갑회 「약속의 기억」 · 포자군락 「노래의 기억」 이야기가 열렸습니다! 어느 쪽부터 해도 좋아요');
      if (RTS.S3 && before.s3 && !before.s3.duoOpen && after.s3 && after.s3.duoOpen) news.push('2인 「지워진 하루」 5장이 열렸습니다! 혼자 해도 동료는 AI가 맡아요');
      if (RTS.S3 && before.s3 && !before.s3.duoDone && after.s3 && after.s3.duoDone) news.push('본편 「빛이 뿌리내린 날」 5장이 열렸습니다!');
      if (RTS.S3 && before.s3 && !before.s3.mainDone && after.s3 && after.s3.mainDone) news.push('시즌 3 본편을 모두 깼습니다!');
      if (before.s2 && !before.s2.end && after.s2 && after.s2.end) news.push(`${RTS.S2.title} 「${RTS.S2.sub}」를 모두 깼습니다! 시즌2 엔딩은 캠페인 목록에서 다시 볼 수 있어요`, '첫 화면에 특별 작전 「빛의 주먹」이 열렸습니다! 세 장을 깨면 「빛의 원정」으로, 그다음 시즌 3으로 이어집니다');
    return news; }
  return { spOpen, bkOpen, s3SpReplay, flowRun, spCards, s3StartHtml, kitHtml, kitRow, campNews };
});
