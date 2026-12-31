// app.js — DOM UI, 입력, 사운드, 게임 루프. RTS.mount(el, opts) 하나로 어디에든 붙는다.
// 월드 연동: const g = RTS.mount(div, {onEnd: r => {...}}); g.start({faction,map,difficulty}); g.destroy();
const HTML = `
<div class="k-game">
  <header class="k-top" id="k-top">
    <div class="k-res"><span class="k-chip ore" title="광석"><i></i><b id="k-ore">0</b></span><span class="k-chip gas" title="에테르"><i></i><b id="k-gas">0</b></span><span class="k-chip sup" title="보급"><i></i><b id="k-sup">0/0</b></span></div>
    <div class="k-clock" id="k-clock">00:00</div>
    <div class="k-tools">
      <button id="k-exbtn" class="k-ex-open" title="거래소 (M)">거래소</button>
      <button id="k-dipbtn" class="k-ex-open" title="자유상단 (N)">상단</button>
      <button id="k-idle" title="쉬는 일꾼 선택 (.)">쉬는 일꾼 <b id="k-idlen">0</b></button>
      <button id="k-boxbtn" class="k-touch" title="터치 범위 선택(두 손가락을 0.3초 대고 있다가 벌려도 됩니다)">범위 선택</button>
      <button id="k-chatbtn" hidden title="채팅 (Enter)">채팅</button><button id="k-voicebtn" hidden title="음성 채팅: 내 마이크 켜고 끄기">음성 켜기</button><button id="k-speed" title="게임 속도">1배속</button>
      <button id="k-pause" title="일시정지 (F2)">정지</button>
      <button id="k-mute" title="소리">소리 끔</button>
      <button id="k-setbtn" title="설정">설정</button>
      <button id="k-menu">메뉴</button>
    </div>
  </header>
  <div class="k-stage" id="k-stage"><canvas id="k-view" tabindex="0" aria-label="전장"></canvas><div class="k-tbar" id="k-tbar" hidden aria-label="터치 보조"><button id="tb-add" title="켜면 탭·범위 선택이 지금 선택에 더해집니다(Shift)">더하기</button><button id="tb-queue" title="켜면 명령이 차례로 예약됩니다(Shift)">예약</button><button id="tb-army" title="일꾼을 뺀 내 병력 모두 선택">전체 병력</button><button id="tb-home" title="사령부로 화면 이동(누를 때마다 다음 사령부)">본진</button><div class="tb-grp"><button data-g="1">1</button><button data-g="2">2</button><button data-g="3">3</button><button data-g="4">4</button></div></div><div class="k-msgs" id="k-msgs" aria-live="polite"></div><aside class="k-obj" id="k-obj" hidden aria-label="미션 목표"></aside><div class="k-story" id="k-story" hidden aria-live="polite"></div><aside class="k-tribe" id="k-tribe" hidden aria-label="잿빛 부족"></aside><div class="k-mode" id="k-modebar" hidden></div><div class="k-paused" id="k-paused" hidden>일시정지</div><div class="k-wait" id="k-wait" hidden>상대 기기를 기다리는 중</div><div class="k-away" id="k-away" hidden role="alert"></div><div class="k-away" id="k-exitask" hidden role="alertdialog" aria-label="게임 나가기 확인"></div><div class="k-chatlog" id="k-chatlog" aria-live="polite"></div><form class="k-chatbox" id="k-chatbox" hidden><div class="k-quick" id="k-quick"></div><div class="k-chatrow"><input class="k-in" id="k-chatin" maxlength="80" autocomplete="off" enterkeyhint="send" placeholder="메시지 입력 후 Enter" aria-label="채팅 메시지"><button type="submit">보내기</button><button type="button" id="k-chatx">닫기</button></div></form><aside class="k-ex" id="k-ex" hidden aria-label="거래소"></aside><aside class="k-ex" id="k-dip" hidden aria-label="자유상단"></aside></div>
  <footer class="k-bottom" id="k-bottom">
    <div class="k-mapbox"><canvas id="k-mini" width="176" height="176" aria-label="미니맵"></canvas></div>
    <div class="k-info" id="k-info"></div>
    <div class="k-card" id="k-card"></div>
  </footer>
  <div class="k-tip" id="k-tip" hidden></div><div class="k-tip k-htip" id="k-htip" hidden role="tooltip"></div><div class="k-pop" id="k-pop" hidden role="menu"></div>
  <section class="k-overlay k-start home" id="k-start">
    <div class="k-home" id="k-home"></div>
    <div class="k-panel">
      <div class="k-go" style="margin:0"><button id="k-homeback">← 첫 화면</button></div>
      <h1>자유 전투</h1>
      <p class="k-sub">광석과 에테르를 캐고, 채취회사에 투자해 자금을 불리세요. 상대의 건물을 전부 무너뜨리면 이깁니다.</p>
      <h2>진영</h2><div class="k-opts" id="k-fac"></div>
      <h2>상대 진영</h2><div class="k-opts k-four" id="k-foe"></div>
      <h2>전장</h2><div class="k-opts" id="k-map"></div>
      <h2>상대 AI</h2><div class="k-opts k-three" id="k-dif"></div>
      <div class="k-go"><button class="k-primary" id="k-play">출격</button><button id="k-campopen" title="진영별 이야기 미션을 차례로 깹니다. 다 깨면 2인 캠페인이 열립니다">캠페인</button><button id="k-netopen" title="다른 기기와 대전하거나 협동(인터넷 연결 필요)">둘이 하기</button><button id="k-resume" hidden>이어하기</button><button id="k-rejoin" hidden title="끊긴 둘이 대전에 다시 들어갑니다">대전 다시 접속</button><button id="k-moveopen" title="하던 게임과 캠페인 진행·학습 기록·놀이 시간을 다른 기기로 옮깁니다(두 기기 모두 켜져 있고 인터넷 연결 필요)">기기 옮기기</button><button id="k-setopen">설정</button><button id="k-install" hidden title="홈 화면에 아이콘을 만들어 주소창 없이 전체화면으로 엽니다">앱으로 설치</button></div>
      <p class="k-sub k-small" id="k-games" hidden></p>
      <p class="k-sub k-small" id="k-insthelp" hidden></p>
      <details class="k-help"><summary>조작법</summary><dl>
        <dt>좌클릭·드래그</dt><dd>선택 / 범위 선택. 더블클릭은 같은 유닛 전체 선택</dd>
        <dt>우클릭</dt><dd>이동, 공격, 채취, 건설 재개. 건물은 집결지 지정. Shift는 명령 예약</dd>
        <dt>A · S · H · P</dt><dd>공격 이동 · 정지 · 위치 고수 · 순찰</dd>
        <dt>B</dt><dd>일꾼 건설 메뉴. 명령 카드의 글자가 단축키입니다</dd>
        <dt>Ctrl 또는 Alt + 숫자</dt><dd>부대 지정. 숫자로 호출, 두 번 누르면 이동. Shift + 숫자는 추가</dd>
        <dt>방향키·화면 가장자리·휠</dt><dd>카메라 이동과 확대. F2 일시정지, Esc 취소</dd>
        <dt>M</dt><dd>거래소. 회사당 100주를 사고팔고, 기준 주식을 모으면 인수해 거점을 차지합니다</dd>
        <dt>N</dt><dd>자유상단. 맵에 숨은 지부를 찾아 조건을 채우고 동맹금을 걸어 신청합니다. 거절되면 동맹금을 잃습니다</dd>
        <dt>회사 거점 공격</dt><dd>우클릭으로 공격하면 주가가 내리고, 무너지면 40초간 가동이 멈추며 배당도 끊깁니다</dd>
        <dt>터치</dt><dd>한 손가락은 지도 이동, 탭은 선택 또는 명령. 범위 선택 버튼을 켜면 드래그로 묶습니다</dd>
        <dt>길게 누르기</dt><dd>내 유닛·건물을 0.5초 누르면 강화·합체 메뉴가 뜹니다. 명령 카드의 U(강화)·J(합체)와 같습니다</dd>
        <dt>강화·합체</dt><dd>건물은 강화 2단계까지. 유닛 ★는 만든 건물의 단계까지. 건물 2단계에서 재료 유닛을 합체해 새 유닛을 만듭니다</dd>
      </dl></details>
      <p class="k-ver" id="k-diag" hidden style="color:var(--warn);white-space:normal"></p><p class="k-ver" id="k-ver"></p>
    </div>
  </section>
  <section class="k-overlay k-set" id="k-set" hidden aria-label="설정"></section>
  <section class="k-overlay k-start k-camp" id="k-camp" hidden aria-label="캠페인"><div class="k-panel" id="k-campp"></div></section>
  <section class="k-overlay k-start k-grow" id="k-grow" hidden aria-label="마음의 빛 수련"><div class="k-panel" id="k-growp"></div></section>
  <section class="k-overlay k-rest" id="k-rest" hidden aria-label="쉬는 시간"><div class="k-panel" id="k-restp" role="dialog" aria-modal="true"></div></section>
  <section class="k-overlay k-rest k-svc" id="k-svc" hidden aria-label="서비스 중단"><div class="k-panel" id="k-svcp" role="dialog" aria-modal="true"></div></section>
  <div class="k-playbar" id="k-playbar" hidden aria-live="polite"></div>
  <section class="k-overlay k-learn" id="k-learn" hidden aria-label="학습 미션"><div class="k-panel" id="k-learnp" role="dialog" aria-modal="true"></div></section>
  <section class="k-overlay k-start k-net" id="k-net" hidden aria-label="둘이 대전"><div class="k-panel"><div class="k-netp" id="k-netp"></div><div class="k-netchat" id="k-netchat" hidden><h2>대화</h2><div class="k-chatlog lobby" id="n-chatlog" aria-live="polite"></div><form class="k-chatrow" id="n-chatform"><input class="k-in" id="n-chatin" maxlength="80" autocomplete="off" enterkeyhint="send" placeholder="메시지 입력" aria-label="채팅 메시지"><button type="submit">보내기</button></form><div class="k-quick" id="n-quick"></div><div class="k-go"><button id="n-voice">음성 켜기</button></div><p class="k-small">음성 채팅은 두 기기가 같은 방에 있으면 소리가 되울려 삐 소리가 날 수 있습니다. 이어폰을 쓰거나 다른 방에서 하세요.</p></div></div></section>
  <section class="k-overlay k-end" id="k-end" hidden><div class="k-panel"><h1 id="k-endt"></h1><p class="k-sub" id="k-ends"></p><table id="k-stats"></table><div class="k-go"><button class="k-primary" id="k-next" hidden>다음 미션</button><button class="k-primary" id="k-again">다시 하기</button><button id="k-tomenu">메뉴로</button></div></div></section>
  <audio id="k-voiceout" autoplay playsinline></audio>
</div>`;

RTS.mount = function (root, opts = {}) {
  root.innerHTML = HTML;
  const $ = id => root.querySelector('#' + id), view = $('k-view'), mini = $('k-mini'), TS = 32;
  // UI: 화면 부품(src/ui/app/*.js)이 함께 쓰는 이름 창구. 부품이 app.js의 이름을 쓰려면 여기에 넣는다. 부품이 내보낸 이름은 usePart가 더한다(docs/구조.md)
  const UI = {
    get $() { return $; }, get view() { return view; }, get store() { return store; }, get nlog() { return nlog; }, get nlogAgo() { return nlogAgo; },
    get app() { return app; }, get R() { return R; }, get cam() { return cam; }, get unlock() { return unlock; }, get renderMenu() { return renderMenu; },
    get clampCam() { return clampCam; }, get fogWarn() { return fogWarn; }, get showGame() { return showGame; }, get notice() { return notice; },
    get liveGame() { return liveGame; }, get fmtSet() { return fmtSet; }, get allItems() { return allItems; }, get setValue() { return setValue; },
    get renderSettings() { return renderSettings; }, get toggleSettings() { return toggleSettings; }, get togglePause() { return togglePause; },
    get updateSpeed() { return updateSpeed; }, get campLoad() { return campLoad; }, get campSave() { return campSave; }, get campLv() { return campLv; },
    get devOn() { return devOn; }, get rolesNow() { return rolesNow; }, get playRole() { return playRole; }, get kidOn() { return kidOn; },
    get playFree() { return playFree; }, get idOn() { return idOn; }, get parentOn() { return parentOn; }, get devWas() { return devWas; }, set devWas(v) { devWas = v; },
    get learnLv() { return learnLv; }, get renderHome() { return renderHome; }, get chalNow() { return chalNow; }, get showNetLog() { return showNetLog; },
    get renderNet() { return renderNet; }, get chat() { return chat; }, get peerName() { return peerName; }, get chatAdd() { return chatAdd; },
    get renderChat() { return renderChat; }, get voice() { return voice; }, get voiceReset() { return voiceReset; }, get onCall() { return onCall; },
    get live() { return live; }
  };
  // 기록 저장소: 프로필마다 따로인 키(RTS.PROFILE_KEYS)는 지금 프로필 자리로 간다(src/ui/sync.js)
  let LS0 = null; try { LS0 = localStorage; } catch (e) {} if (!LS0) LS0 = { getItem: () => null, setItem() {}, removeItem() {} };
  const store = RTS.makeStore(LS0);
  // ── 연결 기록(2026-11-30) ── 둘이 하기에서 언제, 왜 끊겼는지 기기마다 남긴다(이 브라우저 'netLog', 최근 300줄). 연결 끊김 창·둘이 하기 화면의 '연결 기록'으로 본다
  const NLOG_MAX = 300; let nlogBuf = null;
  function nlog(m) { try { if (!nlogBuf) { try { nlogBuf = JSON.parse(store.get('netLog') || '[]'); } catch (e) { nlogBuf = []; } if (!Array.isArray(nlogBuf)) nlogBuf = []; }
    nlogBuf.push([Date.now(), String(m).slice(0, 200)]); if (nlogBuf.length > NLOG_MAX) nlogBuf.splice(0, nlogBuf.length - NLOG_MAX); store.set('netLog', JSON.stringify(nlogBuf)); } catch (e) {} }
  function nlogText() { if (!nlogBuf) { try { nlogBuf = JSON.parse(store.get('netLog') || '[]'); } catch (e) {} if (!Array.isArray(nlogBuf)) nlogBuf = []; } const p = n => String(n).padStart(2, '0'); let day = '';
    return nlogBuf.map(([t, m]) => { const d = new Date(t), dd = `${d.getMonth() + 1}/${d.getDate()}`, head = dd !== day ? (day = dd, `── ${dd} ──\n`) : ''; return head + `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${m}`; }).join('\n'); }
  const nlogAgo = t => t ? ((performance.now() - t) / 1000).toFixed(1) + '초 전' : '없음';
  const app = { G: null, team: -1, sel: [], groups: {}, mode: null, menu: 'main', box: null, frame: 0, speed: 1, paused: false, demo: true, mouse: { x: 0, y: 0, wx: 0, wy: 0, inside: false }, boxTouch: false, cfg: JSON.parse(store.get('cfg') || 'null') || { faction: 'pioneers', map: 'ridge', difficulty: 'normal' }, settings: Object.assign(RTS.defaultSettings(), JSON.parse(store.get('settings') || '{}')) };
  app.store = store; app.saveSettings = () => store.set('settings', JSON.stringify(app.settings));
  // ── 그래픽 단계(2026-12-21): 새 기기는 성능 추정으로 1 또는 5에서 시작하고 '자동 감지'가 조절한다. GPU·계산 측정값은 한 번 재서 남긴다(성능 기록용)
  { let D = null, had = {}; try { D = JSON.parse(store.get('devInfo') || 'null'); had = JSON.parse(store.get('settings') || '{}'); } catch (e) {}
    if (!D) { const slow = !!(RTS.lowSpecGuess && RTS.lowSpecGuess()); D = { slow, gpu: RTS.gpuName || '', cpu: RTS.cpuBench || 0 }; store.set('devInfo', JSON.stringify(D)); } else { RTS.gpuName = D.gpu; RTS.cpuBench = D.cpu; }
    if (had.gfx === undefined) { app.settings.gfx = had.lowSpec || D.slow ? 1 : 5; if (app.settings.gfx === 1) app.lowAutoMsg = '느린 기기로 판단해 그래픽 1단계(최저사양)로 시작합니다. 설정에서 바꿀 수 있습니다'; }
    if (store.get('gfxVer') !== RTS.BUILD) { app.settings.gfxCap = 5; store.set('gfxVer', RTS.BUILD); } // 새 버전이면 올려 보기를 다시 허용
    RTS.gfxApply(app.settings); app.saveSettings(); }
  const R = app.R = RTS.Renderer(view, app), cam = R.cam;
  // 내 입력: 혼자 할 때는 바로 큐에, 둘이 할 때는 lockstep을 거쳐 두 기기에 같은 턴에 들어간다
  const send = c => { if (!app.G) return; if (app.net && (app.net.L || app.net.match)) { if (app.net.L) app.net.L.local(c); } else RTS.command(app.G, app.team, c); };

  // ── 소리: WebAudio 합성. 파일 없음 ─────────────────────
  let ac = null, music = null, snd = null, muted = store.get('mute') === '1'; const last = {};
  const unlock = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); if (ac && !music && RTS.Music) { music = RTS.Music(ac); applyMusic(); }
    if (ac && !snd && RTS.Sound) snd = RTS.Sound(ac, () => ({ sfx: muted ? 0 : app.settings.volume / 100, speech: muted ? 0 : (app.settings.speech === undefined ? 100 : app.settings.speech) / 100, low: !!app.settings.lowSpec })); if (snd && !app.clipsAsked) { app.clipsAsked = true; snd.preload(Object.values(RTS.VOICE_FILES).map(f => RTS.VOICE_BASE + f)); } };
  // 배경음악: 메뉴·대기실은 잔잔한 곡, 게임 중에는 전투 곡. 음성 채팅으로 상대 목소리가 들어오는 동안은 음악을 줄인다
  // 상대 음성·캐릭터 대사 중에는 음악을 줄인다
  function applyMusic() { if (!music) return; const duck = (voice.inCall ? .4 : 1) * (snd && snd.talking() ? .55 : 1); music.setVolume(muted || document.getElementById('k-vrec') ? 0 : app.settings.music / 100 * .9 * duck); music.setMode(app.settings.music > 0 ? (app.bk && app.bk.shown() ? app.bk.track() : app.dg && app.dg.shown() ? app.dg.track() : app.sp && app.sp.shown() ? app.sp.track() : app.G && !app.demo && !app.G.over ? musicTrack(app.G) : 'menu') : 'off'); }
  // 곡 고르기: 캠페인은 미션의 music, 없으면 지금 단계 목표 종류(지점 이동 → 탐험, 버티기·지키기 → 방어), 그 밖에는 내 진영 곡
  function musicTrack(G) { const me = G.teams[app.team], fac = me && RTS.MUSIC_SONGS[me.faction] ? me.faction : 'game'; if (!G.camp) return fac; const M = RTS.campDef(G.camp.id); if (!M) return fac; if (M.music) return M.music;
    const S = M.stages[Math.max(0, G.camp.stage)]; if (!S) return fac; const goals = S.goals.filter(g => { const [c, n] = g.key ? [G.camp.flags[g.key] || 0, g.acc ? (typeof g.need === 'function' ? g.need(G) : g.need) : 1] : g.prog(G); return c < n; });
    if (goals.some(g => g.acc || /버티기|지키기/.test(typeof g.text === 'string' ? g.text : ''))) return 'defense'; if (goals.some(g => g.at && !g.acc)) return 'adventure'; return fac; }
  function tone(f, f2, dur, type, vol) { vol *= app.settings.volume / 100; if (vol <= 0) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(ac.destination); o.start(); o.stop(t + dur); }
  app.sfx = function (k, at) { if (muted || !ac || app.demo) return; if (at && !R.onScreen(at.x, at.y)) return; const n = performance.now(); if (n - (last[k] || 0) < 70) return; last[k] = n;
    if (snd) { const t = at && at.team !== undefined && app.G && app.G.teams[at.team], f = t ? t.faction : app.G && app.G.teams[app.team] ? app.G.teams[app.team].faction : null; snd.sfx(k, f); return; } // 진영별 무기 소리(src/ui/sound.js)
    ({ shot: () => tone(900, 220, .05, 'square', .018), slash: () => tone(500, 180, .06, 'sawtooth', .02), thump: () => tone(190, 60, .14, 'triangle', .07), boom: () => tone(120, 34, .22, 'sawtooth', .05), bigboom: () => tone(90, 24, .55, 'sawtooth', .1), click: () => tone(640, 760, .05, 'sine', .04), warn: () => { tone(330, 250, .16, 'square', .03); }, ok: () => { tone(520, 780, .12, 'sine', .05); } }[k] || (() => {}))(); };

  // ── 메뉴 ──────────────────────────────────────────────
  function opts3(el, items, key, pre) { el.innerHTML = ''; for (const it of items) { const b = document.createElement('button'); b.id = (pre || 'k-opt-') + it.id; b.className = 'k-opt' + (app.cfg[key] === it.id ? ' on' : ''); b.setAttribute('aria-pressed', app.cfg[key] === it.id); b.innerHTML = `<b>${it.name}</b>${it.blurb ? `<span>${it.blurb}</span>` : ''}`; b.onclick = () => { app.cfg[key] = it.id; store.set('cfg', JSON.stringify(app.cfg)); renderMenu(); if (key === 'map') demo(); }; el.appendChild(b); } }
  function renderMenu() { gamesInfo(); const d = RTS.defs, rec = loadResume(); $('k-rejoin').hidden = !rec; if (rec) $('k-rejoin').textContent = `대전 다시 접속 (방 ${rec.code})`; opts3($('k-fac'), Object.values(d.factions), 'faction'); opts3($('k-foe'), [{ id: 'random', name: '무작위', blurb: '남은 두 진영 중' }, ...Object.values(d.factions).map(f => ({ id: f.id, name: f.name, blurb: f.id === app.cfg.faction ? '같은 진영 · 색으로 구분' : '' }))], 'foe', 'k-foe-'); opts3($('k-map'), Object.values(d.maps).filter(m => !m.camp).map(m => ({ id: m.id, name: m.name, blurb: m.desc })), 'map'); opts3($('k-dif'), Object.values(d.difficulties), 'difficulty'); $('k-resume').hidden = !store.get('save'); renderHome(); if (app.sync) app.sync.push(); }

  function bind(G) { app.G = G; app.outShown = false; app.selVoice = undefined; R.bubbles = []; RTS.teamPalette(G).forEach((c, i) => { RTS.TEAM[i] = c; }); R.attach(G); app.sel = []; app.mode = null; app.menu = 'main'; app.hudSig = ''; app.msgs = []; R.fogReady = false; $('k-msgs').innerHTML = ''; app.exOpen = false; app.exRows = null; $('k-ex').hidden = true; app.dipOpen = false; app.dipSig = ''; app.stakes = {}; $('k-dip').hidden = true; $('k-tribe').hidden = true; app.tribeSig = ''; app.tribeArm = null;
    RTS.on(G, 'notice', n => { if (n.team === app.team) notice(n.text, n.kind); });
    storyReset(); RTS.on(G, 'story', d => storyPush(d)); app.objSig = ''; $('k-obj').hidden = true; $('k-next').hidden = true; $('k-again').textContent = '다시 하기';
    RTS.on(G, 'attacked', ({ e }) => { if (e.team !== app.team) return; app.heat = 1; const n = G.tick; if (n - (app.alarmT || -999) > 200) { app.alarmT = n; app.alarmAt = { x: e.x, y: e.y }; notice((RTS.defOf(e).kind === 'building' ? '기지가' : '병력이') + ' 공격받고 있습니다', 'warn'); app.sfx('alarm'); R.pings.push({ x: e.x, y: e.y, life: 60, max: 60, c: '#ff5a48' }); } });
    RTS.on(G, 'built', ({ e }) => { if (e.team === app.team) app.sfx('built'); });
    RTS.on(G, 'trained', ({ e }) => { if (e.team === app.team) app.sfx('trained', e); }); RTS.on(G, 'researched', ({ team }) => { if (team === app.team) app.sfx('research'); });
    RTS.on(G, 'morph', d => { const e = d && (d.e || d.b); if (e && e.team === app.team) app.sfx('morph'); }); RTS.on(G, 'heal', d => { const e = d && (d.e || d.t); if (e && e.team === app.team) app.sfx('heal', e); });
    RTS.on(G, 'campStage', d => { if (d.stage > 0 && music) music.sting('stage'); });
    RTS.on(G, 'portal', d => { if (app.demo) return; const z = R.cam.z, W = R.canvas ? R.canvas.width : innerWidth, H = R.canvas ? R.canvas.height : innerHeight; // 차원문 장면: 카메라를 차원문으로
      R.cam.x = d.x * 32 - W / 2 / z; R.cam.y = d.y * 32 - H * .42 / z; if (d.open) { R.shake = 10; if (music) music.sting('stage'); if (app.sfx) app.sfx('merge'); } });
    RTS.on(G, 'portalIn', d => { if (R.fxAt) R.fxAt('portalIn', d.x, d.y); });
    RTS.on(G, 'merged', ({ e, from }) => { if (e.team !== app.team) return; app.sfx('merge'); if (from.some(i => app.sel.includes(i))) app.sel = [...app.sel.filter(i => !from.includes(i)), e.id]; });
    RTS.on(G, 'leveled', ({ e }) => { if (e.team === app.team) app.sfx('ok'); }); closePop();
    RTS.on(G, 'gameover', o => { if (!app.demo) finish(o); else setTimeout(demo, 2500); });
  }
  function centerOn(x, y) { cam.x = x * TS - view.width / cam.z / 2; cam.y = y * TS - view.height / cam.z / 2; clampCam(); }
  app.centerOn = (x, y) => centerOn(x, y); // 검사·화면 확인용
  function clampCam() { const G = app.G; if (!G) return; const vw = view.width / cam.z, vh = view.height / cam.z, W = G.w * TS, H = G.h * TS;
    cam.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, cam.x)); cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, cam.y)); }
  function demo() { app.demo = true; app.team = -1; const fs = Object.keys(RTS.defs.factions);
    const G = RTS.createGame({ map: app.cfg.map, seed: 40 + (Date.now() % 1000), nofog: true, settings: app.settings, players: [{ faction: fs[0], ai: 'hard' }, { faction: fs[1], ai: 'hard' }] });
    for (let i = 0; i < 20 * 100; i++) RTS.step(G); // 메뉴 뒤 배경이 이미 진행 중인 기지가 되도록 미리 돌린다
    bind(G); cam.z = 1; root.querySelector('.k-game').classList.add('demo'); layout(); const base = G.ents.find(e => e.team === 0 && RTS.defOf(e).dropoff) || { x: G.w / 2, y: G.h / 2 }; centerOn(base.x - (view.width > 900 ? 5 : 0), base.y); }
  app.start = function (cfg) { gameCount(); Object.assign(app.cfg, cfg || {}); const f = Object.keys(RTS.defs.factions).filter(x => x !== app.cfg.faction), foe = RTS.defs.factions[app.cfg.foe] ? app.cfg.foe : f[Math.floor(Math.random() * f.length)]; /* 상대 AI 진영: 고른 진영(같은 진영도 됨), 무작위면 남은 진영 중 */ app.demo = false; app.team = 0; app.speed = 1; app.paused = false;
    const set = RTS.econSettings(app.settings, 'random'), G = RTS.createGame({ map: app.cfg.map, seed: Date.now() % 100000, settings: set, players: [{ faction: app.cfg.faction }, { faction: foe, ai: app.cfg.difficulty, name: foe === app.cfg.faction ? '상대 ' + RTS.defs.factions[foe].name : undefined }] });
    showGame(G); fogWarn(G); if (!app.settings.econOn) notice(econText(set), 'ok', 7000); };
  const econText = o => `이번 판 경제(무작위): 뉴스 ${o.newsEvery}초 · 주가 변동 ${o.volatility}% · 배당 ${o.divRate}% · 인수 ${o.control}주 · 전투 타격 ${o.warScale}% · 함락 충격 ${o.hqScale}%`;
  // 전장의 안개 설정이 꺼져 있으면 맵 전체가 보인다. 막지는 않고 알리기만 한다(왕초보 난이도·핸디캡 맵 공개는 의도된 것이라 제외).
  const FOG_OFF_MSG = host => '전장의 안개가 꺼져 있어 맵 전체가 보입니다. ' + (host ? '설정 → 게임 → 전장의 안개에서 켜면 다음 판부터 적용됩니다.' : '방장 기기의 설정 → 게임 → 전장의 안개에서 켤 수 있습니다.');
  function fogWarn(G) { if (G && G.cfg && G.cfg.fog === false) notice(FOG_OFF_MSG(!app.net || app.net.role === 'host'), 'warn', 9000); }
  function showGame(G) { hideHover(); bind(G); $('k-chatbtn').hidden = $('k-voicebtn').hidden = !app.net; $('k-chatbox').hidden = true; renderChat(); app.heat = 0; $('k-start').hidden = true; $('k-end').hidden = true; root.querySelector('.k-game').classList.remove('demo'); layout();
    cam.z = view.width < 700 ? .8 : 1; const hq = G.ents.find(e => e.team === app.team && RTS.defOf(e).dropoff); if (hq) { centerOn(hq.x, hq.y); app.sel = [hq.id]; }
    else { const my = G.ents.filter(e => e.team === app.team && !e.dead && RTS.defOf(e).kind === 'unit'); if (my.length) { centerOn(my.reduce((a, e) => a + e.x, 0) / my.length, my.reduce((a, e) => a + e.y, 0) / my.length); app.sel = my.map(e => e.id); } } // 본진 없이 시작하는 캠페인: 내 부대를 보고 모두 선택
    updateSpeed(); }
  app.toMenu = () => { $('k-exitask').hidden = true; stopRead(); lqClose(true); /* 로딩 학습 창이 메뉴 위에 남지 않게 */ if (S3UI.tab) $('k-learn').hidden = true; { const sc = $('k-s3c'); if (sc) sc.remove(); } if (S3UI.busy) { S3UI.busy = S3UI.tab = false; app.lqHold = false; } if (app.net) { if (app.net.match && (app.net.away || (app.G && app.G.over))) dropResume(); netClose(true); } else if (app.G && !app.demo && !app.G.over) store.set('save', RTS.serialize(app.G)); $('k-again').hidden = false; $('k-end').hidden = true; $('k-start').hidden = false; app.startView = 'home'; renderMenu(); demo(); };
  app.saveState = () => (app.G && !app.demo ? RTS.serialize(app.G) : null);
  app.loadState = json => { const G = RTS.deserialize(json); if (G.camp && !RTS.campDef(G.camp.id)) { store.del('save'); $('k-resume').hidden = true; notice('예전 테스트용 캠페인 저장은 이어 할 수 없습니다', 'warn'); return; } app.demo = false; app.team = 0; showGame(G); };
  // 회사 지분 합계: mates=true면 동료, false면 상대 팀들
  const sharesOf = (G, c, me, mates) => c.shares.reduce((s, n, i) => s + (i !== me && RTS.ally(G, me, i) === mates ? n : 0), 0);
  function finish(o, out) { perfCommit(); const G = app.G, a = G.teams[app.team], m = Math.floor(G.tick / 1200), s = Math.floor(G.tick / 20) % 60;
    if (G.camp) { campFinish(G, m, s); return; }
    const win = !out && (G.coop ? o.side === a.side : o.winner === app.team), foes = G.teams.filter(t => !RTS.ally(G, app.team, t.id)), b = foes[0] || G.teams.find(t => t.id !== app.team);
    const cols = [a, ...RTS.allyTeams(G, app.team), ...foes], neu = G.teams.find(t => t.ai && t.boost), neuTxt = neu ? `${neu.name} ${RTS.defs.factions[neu.faction].name} (${RTS.defs.difficulties[neu.ai].name} AI의 ${Math.round(neu.boost * 100)}%)` : '';
    store.del('save'); if (music && !out) music.sting(win ? 'win' : 'lose'); $('k-endt').textContent = win ? '승리' : '패배';
    $('k-ends').textContent = `${m}분 ${s}초 · ` + (out ? `${G.coop ? '협동' : '서로 대전'} · 내 건물과 유닛이 모두 없어졌습니다. 게임은 계속 진행되며 관전할 수 있습니다` : G.coop ? `협동 · ${neuTxt}` : neu ? `서로 대전(1:1:1) · ${neuTxt}` : b.ai ? `${b.name} AI ${RTS.defs.difficulties[b.ai].name}` : `${b.name} (사람)`);
    if (app.net) { $('k-again').hidden = true; app.net.endShown = true; if (!out) dropResume(); }
    if (out) $('k-tomenu').textContent = '관전 계속'; else $('k-tomenu').textContent = '메뉴로';
    const row = (l, f) => `<tr><th scope="row">${l}</th>${cols.map(t => `<td>${f(t)}</td>`).join('')}</tr>`;
    $('k-stats').innerHTML = `<thead><tr><th></th>${cols.map(t => `<td>${esc(t.name)}</td>`).join('')}</tr></thead>` + row('캔 광석', t => t.stats.ore) + row('캔 에테르', t => t.stats.gas) + row('누적 배당', t => Math.round(t.stats.div || 0)) + row('전쟁 피해액', t => Math.round(t.stats.warLoss || 0)) + row('약탈 획득', t => Math.round(t.stats.loot || 0)) + row('생산한 유닛', t => t.stats.made) + row('파괴한 수', t => t.stats.kills) + row('잃은 수', t => t.stats.lost);
    $('k-end').hidden = false; if (opts.onEnd && !out) opts.onEnd({ win, ticks: G.tick, stats: a.stats, cfg: app.cfg }); }

  // ── 메시지와 HUD ──────────────────────────────────────
  app.notice = (t, k) => notice(t, k);
  function notice(text, kind, ms) { const box = $('k-msgs'), d = document.createElement('div'); if (box.lastChild && box.lastChild.textContent === text) return; d.textContent = text; d.className = 'k-msg ' + (kind || ''); box.appendChild(d); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => d.remove(), ms || 3800); if (kind === 'warn') app.sfx('warn'); }
  const cost = c => Object.keys(c || {}).map(k => `<span class="c-${k}">${k === 'ore' ? '광석' : '에테르'} ${c[k]}</span>`).join(' ');
  function selected() { return app.sel.map(i => app.G.byId[i]).filter(e => e && !e.dead); }
  function leader(list) { const own = list.filter(e => e.team === app.team); if (!own.length) return null; return own.slice().sort((a, b) => cardRank(b) - cardRank(a))[0]; }
  const cardRank = e => { const d = RTS.defOf(e); return (d.abilities ? 3 : 0) + (d.gather ? 2 : 0) + (d.kind === 'unit' ? 1 : 0); };

  function cardItems() { const G = app.G, list = selected(), L = leader(list), t = G.teams[app.team], items = [];
    if (app.mode) { items.push({ key: 'Escape', label: 'Esc', text: '취소', name: '취소', desc: modeText(app.mode) + ' — 누르면 그만둡니다(키보드 Esc, 우클릭과 같음)', ok: true, run: () => { app.mode = null; } }); return items; } // 키보드가 없는 기기에서도 고르기 모드를 그만둘 수 있게
    if (list.length === 1 && list[0].tribeHall && G.tribe) { const why = RTS.tribeBlock(G, app.team); items.push({ key: 'N', text: '외교', name: '잿빛 부족 외교', desc: why || '공병(일꾼)을 선택하고 이 회당을 우클릭하면 외교 미션 2개를 받습니다. 2개 성공 동맹, 1개 중립, 0개 적대', ok: !why, why, run: () => notice('공병을 선택하고 회당을 우클릭하세요', 'ok') }); return items; }
    if (list.length === 1 && list[0].branch) { items.push({ key: 'N', text: '상단', name: '자유상단 열기', desc: '동맹과 거래 메뉴를 엽니다', ok: true, run: () => { if (!app.dipOpen) toggleDip(); } }); return items; }
    if (list.length === 1 && list[0].company) { const id = list[0].company, c = G.market.cos[id], tr = (qty, key, text, name) => items.push({ key, text, name, desc: qty > 0 ? `예상 비용 광석 ${Math.ceil(RTS.quote(G, c, Math.min(qty, c.free)).total)}` : `예상 수령 광석 ${Math.floor(RTS.quote(G, c, -Math.min(-qty, c.shares[app.team] || 0)).total)} (수수료 ${RTS.cfg(G).fee}%)`, ok: true, run: () => trade(id, qty) });
      tr(5, 'Q', '+5', '5주 매수'); tr(20, 'W', '+20', '20주 매수'); tr(-5, 'E', '-5', '5주 매도'); tr(-100, 'R', '전량', '보유 주식 전량 매도'); return items; }
    if (!L) return items;
    const d = RTS.defOf(L), f = t.faction, ids = list.filter(e => e.def === L.def).map(e => e.id), allIds = list.filter(e => RTS.defOf(e).kind === 'unit').map(e => e.id);
    const ent = (id, act) => { const u = RTS.defs.entities[id], tech = RTS.techOk(t, u); return { def: id, key: u.key, img: R.icon(id, app.team, f), name: u.name, desc: u.desc, cost: u.cost, sub: u.supply ? '보급 ' + u.supply * (u.count || 1) + (u.count > 1 ? ` · ${u.count}기` : '') : '', ok: tech, why: tech ? '' : '필요: ' + u.requires.map(r => RTS.defs.entities[r]?.name || RTS.defs.upgrades[r]?.name).join(', '), run: act }; };
    if (!RTS.complete(L)) { items.push({ key: 'X', text: '취소', name: '건설 취소', desc: L.morphFrom ? '비용의 75%를 돌려받고 일꾼이 돌아옵니다' : '비용의 75%를 돌려받습니다', ok: true, run: () => send({ type: 'cancel', building: L.id }) }); return items; }
    if (app.menu === 'build' && d.builds) { for (const id of d.builds) if (!(RTS.defs.entities[id].campOnly && !RTS.techOk(t, RTS.defs.entities[id]))) items.push(ent(id, () => { app.mode = { type: 'place', def: id }; app.menu = 'main'; })); items.push({ key: 'Escape', label: 'Esc', text: '뒤로', name: '뒤로', ok: true, run: () => { app.menu = 'main'; } }); return items; }
    if (d.kind === 'unit') {
      const tgt = (order, text, key, name, desc) => ({ key, text, name, desc, ok: true, run: () => setMode({ type: 'target', order }) });
      items.push(tgt('amove', '공격', 'A', '공격 이동', '이동하면서 만나는 적을 공격합니다'));
      items.push({ key: 'S', text: '정지', name: '정지', ok: true, run: () => send({ type: 'order', ids: allIds, order: null, stop: true }) });
      items.push({ key: 'H', text: '고수', name: '위치 고수', desc: '자리를 지키며 사거리 안만 공격합니다', ok: true, run: () => send({ type: 'order', ids: allIds, order: { type: 'hold' } }) });
      items.push(tgt('patrol', '순찰', 'P', '순찰', '현재 위치와 지정 지점을 왕복합니다'));
      if (list.some(u => RTS.defOf(u).kind === 'unit' && RTS.weapon(u))) items.push(tgt('escort', '호위', 'G', '호위', '지킬 내 유닛(부족 수송차 포함)을 누릅니다. 따라다니며 그 둘레 7칸 안의 적을 공격합니다. 부족 수송차는 병력을 고른 채 누르기만 해도 호위합니다'));
      for (const id of d.abilities || []) { const ab = RTS.defs.abilities[id], need = ab.need ? ab.need(G, L) : '', unlocked = (!ab.requires || t.upgrades[ab.requires]) && !need, cd = Math.max(0, ((L.cds[id] || 0) - G.tick) / 20);
        items.push({ key: ab.key, text: ab.short || ab.name.slice(0, 2), name: ab.name + (ab.id === 'siege' && L.sieged ? ' 해제' : '') + (ab.id === 'morph' && RTS.formPair(d) ? ': ' + RTS.defs.entities[RTS.formPair(d)].name : ''), desc: ab.desc + (ab.id === 'morph' && RTS.formPair(d) ? (d.formOf ? ` — 원래 모습(${RTS.defs.entities[d.formOf].name})으로 돌아갑니다` : ` — ${RTS.defs.entities[d.formTo].name}: ${RTS.defs.entities[d.formTo].formTxt}`) : ''), ok: !!unlocked, cool: cd > 0 ? Math.ceil(cd) : 0, why: unlocked ? '' : need || '연구 필요: ' + RTS.defs.upgrades[ab.requires].name, run: () => ab.target === 'point' ? setMode({ type: 'target', ability: id, radius: 2.5 }) : send({ type: 'ability', ids, ability: id }) }); }
      items.push(...upgradeItems(L, ids));
      if (d.builds) items.push({ key: 'B', text: '건설', name: '건설', desc: '건물을 고릅니다', ok: true, run: () => { app.menu = 'build'; } });
      if (d.gather) items.push({ key: 'D', text: '철거', name: '건물 철거', desc: `철거할 내 건물을 누릅니다. 비용은 건물 값의 ${pct(RTS.SERVICE.demo)}%(돌려받지 않음), 시간은 건설 시간의 ${pct(RTS.SERVICE.demoTime)}%(${RTS.SERVICE.demoTimeMin}~${RTS.SERVICE.demoTimeMax}초). 생산 중인 건물은 철거할 수 없습니다. 건물을 길게 눌러도 됩니다`, ok: true, run: () => { setMode({ type: 'target', svc: 'demolish' }); notice('철거할 내 건물을 누르세요', 'ok'); } });
      if (d.repair) items.push({ key: 'R', text: '수리', name: '수리', desc: `수리할 내 기계 유닛이나 건물을 누릅니다(우클릭도 됨). 체력을 가득 채우면 그 유닛 값의 ${pct(RTS.SERVICE.repair)}%가 듭니다`, ok: true, run: () => { setMode({ type: 'target', svc: 'repair' }); notice('수리할 기계 유닛을 누르세요', 'ok'); } });
    } else {
      for (const id of (d.trains || []).filter(id => !(RTS.defs.entities[id].campOnly && !(t.camp && t.camp[RTS.defs.entities[id].campOnly])))) items.push(ent(id, () => { const q = ids.map(i => G.byId[i]).sort((a, b) => a.prod.length - b.prod.length)[0]; send({ type: 'train', building: q.id, unit: id }); }));
      for (const id of d.researches || []) { const u = RTS.defs.upgrades[id]; if (t.upgrades[id] || t.research[id]) continue; const tech = RTS.techOk(t, u); items.push({ up: id, key: u.key, text: u.short || u.name.slice(0, 2), name: u.name, desc: u.desc, cost: u.cost, ok: tech, why: tech ? '' : '필요: ' + u.requires.map(r => RTS.defs.entities[r]?.name).join(', '), run: () => send({ type: 'research', building: L.id, upgrade: id }) }); }
      items.push(...upgradeItems(L));
      if (L.prod.length) items.push({ key: 'X', text: '취소', name: '마지막 대기 취소', desc: '비용을 돌려받습니다', ok: true, run: () => send({ type: 'cancel', building: L.id }) });
    }
    return items; }
  // 강화·합체 항목: 명령 카드와 길게 누르기 팝업이 같이 쓴다. ids: 함께 강화할 같은 종류 유닛(선택 묶음)
  const pct = v => Math.round(v * 100);
  function upgradeItems(L, ids) { const G = app.G, t = G.teams[app.team], d = RTS.defOf(L), D = RTS.defs.entities, out = [];
    if (!t || L.team !== app.team) return out;
    if (d.kind === 'building') { if (!RTS.canLevel(d) || !RTS.complete(L)) return out; const lv = (L.lv || 0) + 1;
      if (lv > RTS.LEVEL.max) { out.push({ key: 'U', text: '강화', pl: '강화 완료', name: '강화 완료', desc: `강화 ${L.lv}단계: ` + RTS.levelFx(d, L.lv).join(' · '), ok: false, why: '이미 최고 단계입니다' }); return out; }
      const why = RTS.levelBlock(G, L), fx = RTS.levelFx(d, lv).join(' · '), unlock = lv === 2 ? Object.values(RTS.defs.merges).filter(m => m.at === L.def).map(m => D[m.into].name) : [], un = unlock.length ? ` · 합체 해금: ${unlock.join(', ')}` : '';
      out.push({ key: 'U', text: '강화', pl: `강화 ${lv}단계`, name: `${d.name} 강화 ${lv}단계`, desc: `${fx}${un} · ${RTS.levelTime(d, lv)}초`, note: fx + un, cost: RTS.levelCost(d, lv), ok: !why, why, run: () => send({ type: 'levelup', building: L.id }) });
      return out; }
    if (d.kind !== 'unit' || d.uncontrollable) return out;
    const r = (L.rank || 0) + 1;
    if (RTS.producerOf(L.def) && r <= RTS.RANK.max) { const group = (ids || [L.id]).map(i => G.byId[i]).filter(u => u && !u.dead && u.team === app.team && u.def === L.def && (u.rank || 0) === (L.rank || 0)), n = group.length || 1, why = RTS.rankBlock(G, L), fx = `체력 +${pct(RTS.RANK.hp)}% · 공격 +${pct(RTS.RANK.dmg)}%`;
      out.push({ key: 'U', text: '★' + r, pl: `강화 ★${r}` + (n > 1 ? ` (${n}기)` : ''), name: `${d.name} 강화 ★${r}` + (n > 1 ? ` · ${n}기` : ''), desc: `${fx}, ${RTS.rankTime ? RTS.rankTime(d, r) + '초 걸림(그동안도 싸울 수 있음)' : '즉시 적용'}` + (n > 1 ? ' · 비용은 한 기 기준' : ''), note: fx + (n > 1 ? ' · 비용은 한 기 기준' : ''), cost: RTS.rankCost(d, r), ok: !why, why, run: () => send({ type: 'rankup', ids: (group.length ? group : [L]).map(u => u.id) }) }); }
    if (!d.gather) RTS.mergesOf(G, app.team, L.def, L).forEach((m, i) => { const into = D[m.into], parts = Object.keys(m.parts).map(k => `${D[k].name} ${m.parts[k]}`).join(' + ');
      let why = RTS.mergeBlock(G, L, m); if (!why) { const miss = RTS.mergePick(G, L, m).miss; if (miss.length) why = `재료 부족(${RTS.MERGE.range}칸 안): ` + miss.map(([k, c]) => D[k].name + ' ' + c + '기').join(', '); }
      const sec = RTS.mergeTime(m); out.push({ key: 'JK'[i] || '', img: R.icon(m.into, app.team, t.faction), text: '합체', pl: `합체 → ${into.name}`, name: `합체: ${into.name}`, desc: `${parts} → 체력 ${into.hp}, 공격 ${into.weapon.damage}, 사거리 ${into.weapon.range}. 재료가 모인 뒤 ${sec}초 걸립니다(그동안 다른 명령을 주면 취소, 비용은 시작할 때 내고 취소되면 돌려받음)`, note: `${parts} · 체력 ${into.hp} · ${sec}초`, cost: RTS.mergeCost ? RTS.mergeCost(m) : null, ok: !why, why, run: () => send({ type: 'merge', unit: L.id, recipe: m.id }) }); });
    return out; }
  // 길게 누르기 팝업 메뉴
  function popItems(e) { if (!app.G || app.demo || e.team !== app.team || e.dead) return []; const items = upgradeItems(e, app.sel.includes(e.id) ? app.sel : [e.id]);
    const d = RTS.defOf(e); if (d.kind === 'building' && !e.company && !e.branch && RTS.complete(e)) { const why = RTS.demoBlock(app.G, e, app.team) || (demoWorker(e) ? '' : '철거할 일꾼이 없습니다');
      items.push({ pl: e.demoPaid ? '철거 이어 하기' : '철거', note: `${Math.round(RTS.demoTicks(d) / RTS.HZ)}초 · 가까운 일꾼이 갑니다`, cost: e.demoPaid ? null : RTS.demoCost(d), ok: !why, why, run: () => { const w = demoWorker(e); if (w) send({ type: 'demolish', ids: [w.id], building: e.id }); } }); }
    return items.length ? items.concat({ pl: '정보 보기', ok: true, info: true }) : []; }
  // 철거하러 갈 일꾼: 선택한 일꾼 중 가장 가까운 것, 없으면 짐 없는 채취 일꾼 중 가장 가까운 것
  function demoWorker(b) { const G = app.G, mine = G.ents.filter(w => !w.dead && w.team === app.team && RTS.defOf(w).gather), near = l => l.sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0];
    return near(mine.filter(w => app.sel.includes(w.id))) || near(mine.filter(w => !w.cargo && (!w.order || w.order.type === 'gather'))) || near(mine); }
  function closePop() { if (!app.pop) return; app.pop = null; $('k-pop').hidden = true; }
  function openPop(e, sx, sy) { hideHover(); const G = app.G, t = G.teams[app.team], d = RTS.defOf(e), items = popItems(e); if (!items.length) return;
    if (!app.sel.includes(e.id)) app.sel = [e.id]; app.menu = 'main'; app.pop = { id: e.id }; app.sfx('click');
    const P = $('k-pop'), title = d.name + (e.lv ? ` · 강화 ${e.lv}단계` : '') + (e.rank ? ' ' + '★'.repeat(e.rank) : '');
    P.innerHTML = `<h3>${esc(title)}</h3>` + items.map((it, i) => `<button data-i="${i}" role="menuitem" class="${it.ok ? '' : 'off'}${it.cost && !RTS.canPay(t, it.cost) ? ' poor' : ''}"><b>${esc(it.pl)}</b>${it.cost ? `<span class="k-popc">${cost(it.cost)}</span>` : ''}${!it.ok && it.why ? `<small class="why">${esc(it.why)}</small>` : it.note ? `<small>${esc(it.note)}</small>` : ''}</button>`).join('');
    P.querySelectorAll('button').forEach(b => { b.onclick = ev => { ev.stopPropagation(); const it = items[+b.dataset.i]; closePop();
      if (it.info) { const x = app.G.byId[e.id]; if (x) { showHover(x, sx, sy); htip.long = false; } return; }
      if (!it.ok) { notice(it.why || '아직 사용할 수 없습니다', 'warn'); return; } unlock(); app.sfx('click'); it.run(); app.cardSig = ''; }; });
    P.hidden = false; const r = view.getBoundingClientRect(), k = r.width / view.width, sr = $('k-stage').getBoundingClientRect(), rr = root.getBoundingClientRect();
    const px = sx * k + r.left - rr.left, py = sy * k + r.top - rr.top, W = P.offsetWidth, H = P.offsetHeight, top = sr.top - rr.top + 6, bot = sr.bottom - rr.top - 6;
    let x = px - W / 2, y = py - H - 26; if (y < top) y = Math.min(bot - H, py + 26);
    P.style.left = Math.max(sr.left - rr.left + 6, Math.min(sr.right - rr.left - W - 6, x)) + 'px'; P.style.top = Math.max(top, y) + 'px'; }
  function setMode(m) { app.mode = m; }
  function trade(company, qty) { send({ type: 'trade', company, qty }); app.sfx('click'); app.cardSig = ''; }
  // ── 거래소 패널: 행은 한 번 만들고 값만 갱신해 클릭이 끊기지 않게 한다 ──
  function buildExchange() { const G = app.G, el = $('k-ex'); el.innerHTML = `<div class="x-head"><h2>거래소</h2><span id="x-next"></span><button id="x-close" aria-label="거래소 닫기">닫기</button></div><div class="x-sum"><span>평가액 <b id="x-value">0</b></span><span>누적 배당 <b id="x-div">0</b></span><span>신용 <b id="x-credit">100%</b></span></div><div id="x-rows"></div><div class="x-war" id="x-war"></div><div class="x-news" id="x-news"></div>`;
    const rows = $('x-rows'); app.exRows = {};
    for (const c of Object.values(G.market.cos)) { const d = RTS.defs.companies[c.id], r = document.createElement('div'); r.className = 'x-row ' + d.resource;
      r.innerHTML = `<div class="x-top"><button class="x-name" title="거점으로 이동"><b>${d.name}</b><small>${d.blurb}</small></button><svg viewBox="0 0 90 28" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><div class="x-price"><b></b><small></small></div></div><div class="x-stake" title="51주 이상이면 경영권"><i class="me"></i><i class="foe"></i><s></s></div><div class="x-meta"><span class="x-own"></span><span class="x-pay"></span></div><div class="x-btn"><button data-q="5">+5</button><button data-q="20">+20</button><button data-q="-5">-5</button><button data-q="-100">전량 매도</button></div>`;
      r.querySelectorAll('.x-btn button').forEach(b => { b.onclick = () => { unlock(); trade(c.id, +b.dataset.q); updateExchange(); }; });
      r.querySelector('.x-name').onclick = () => { const e = G.byId[c.site]; if (e) { centerOn(e.x, e.y); app.sel = [e.id]; } };
      rows.appendChild(r); app.exRows[c.id] = r; }
    $('x-close').onclick = toggleExchange; }
  function updateExchange() { const G = app.G; if (!app.exRows) buildExchange(); const t = G.teams[app.team]; let value = 0;
    for (const c of Object.values(G.market.cos)) { const r = app.exRows[c.id], mine = c.shares[app.team], theirs = sharesOf(G, c, app.team, false), h = c.hist, ref = h[Math.max(0, h.length - 13)], ch = (c.price / ref - 1) * 100, e = G.byId[c.site], down = e && e.downUntil > G.tick, min = Math.min(...h, c.price), max = Math.max(...h, c.price), span = Math.max(.01, max - min); value += mine * c.price;
      const pts = [...h, c.price].map((v, i, a) => `${(i / Math.max(1, a.length - 1) * 90).toFixed(1)},${(26 - (v - min) / span * 24).toFixed(1)}`).join(' '), line = r.querySelector('polyline'); line.setAttribute('points', pts); line.setAttribute('stroke', ch >= 0 ? '#ff6a5a' : '#5aa8ff');
      r.querySelector('.x-price b').textContent = c.price.toFixed(1); const sm = r.querySelector('.x-price small'); sm.textContent = (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%'; sm.className = ch >= 0 ? 'up' : 'dn';
      r.querySelector('.x-stake s').style.left = RTS.cfg(G).control + '%'; r.querySelector('.me').style.background = RTS.TEAM[app.team].main; r.querySelector('.foe').style.background = RTS.TEAM[foe.id].main; r.querySelector('.me').style.width = mine + '%'; r.querySelector('.foe').style.width = theirs + '%';
      const k = c.owner < 0 ? 1 : c.owner === app.team ? RTS.cfg(G).ctrlBonus / 100 : RTS.cfg(G).minority / 100, unit = RTS.defs.companies[c.id].resource === 'ore' ? '광석' : '에테르';
      r.querySelector('.x-own').textContent = `내 ${mine}주 · ${G.coop ? `동료 ${sharesOf(G, c, app.team, true)}주 · ` : ''}상대 ${theirs}주 · 시장 ${c.free}주` + (c.owner === app.team ? ' · 내 경영권' : c.owner >= 0 ? (RTS.ally(G, app.team, c.owner) ? ' · 동료 경영권' : ' · 상대 경영권') : '');
      r.querySelector('.x-pay').textContent = down ? '가동 중단: 배당 없음' : `주당 ${(RTS.dividend(G, c) * k).toFixed(1)} ${unit}`; r.querySelector('.x-pay').classList.toggle('bad', !!down);
      r.querySelectorAll('.x-btn button').forEach(b => { const q = +b.dataset.q; b.disabled = q > 0 ? !c.free || t.res.ore < c.price : !mine; }); }
    $('x-value').textContent = Math.round(value); $('x-div').textContent = Math.round(t.stats.div || 0); $('x-next').textContent = '다음 배당 ' + Math.max(0, Math.ceil((G.market.nextDiv - G.tick) / 20)) + '초';
    $('x-credit').textContent = Math.round((t.credit ?? 1) * 100) + '%';
    const W = G.war, bases = Object.entries(W ? W.bases : {}).filter(([, b]) => b.team === app.team).sort((x, y) => y[1].main - x[1].main);
    $('x-war').innerHTML = `<h3>내 기지 경제</h3>` + (bases.map(([, b]) => { const hot = G.tick - b.lastHit < 200; return `<div class="x-base${hot ? ' hot' : ''}"><b>${b.main ? '본진' : '위성 기지'}</b><span>가치 ${b.value}</span><span>자원 ${Math.round(b.res)}</span><span>피해 배수 ${RTS.baseGrade(G, b).toFixed(2)}</span><span class="${b.eff < 1 ? 'low' : ''}">효율 ${Math.round(b.eff * 100)}%${hot ? ' · 교전 중' : ''}</span></div>`; }).join('') || '<p>사령부가 없습니다.</p>') + `<p>누적 피해 ${Math.round(t.stats.warLoss || 0)} · 약탈 ${Math.round(t.stats.loot || 0)}</p>`;
    const sig = G.market.news.map(n => n.t).join(); if (sig !== app.newsSig) { app.newsSig = sig; $('x-news').innerHTML = G.market.news.map(n => `<p><time>${String(Math.floor(n.t / 1200)).padStart(2, '0')}:${String(Math.floor(n.t / 20) % 60).padStart(2, '0')}</time>${n.text}</p>`).join('') || '<p>아직 시장 소식이 없습니다.</p>'; } }
  // ── 자유상단 패널: 상태가 바뀔 때만 다시 만들어 슬라이더가 끊기지 않게 한다 ──
  function toggleDip() { app.dipOpen = !app.dipOpen; if (app.dipOpen && app.exOpen) toggleExchange(); $('k-dip').hidden = !app.dipOpen; $('k-dipbtn').classList.toggle('on', app.dipOpen); if (app.dipOpen) { app.dipSig = ''; updateDip(); } }
  function updateDip() { const G = app.G, D = RTS.DIP, el = $('k-dip'), me = app.team, list = Object.values(G.dip.list);
    const sig = list.map(b => [b.found[me], b.ally].join()).join('|');
    if (sig !== app.dipSig) { app.dipSig = sig; el.innerHTML = `<div class="x-head"><h2>자유상단</h2><span id="d-rate"></span><button id="d-close" aria-label="자유상단 닫기">닫기</button></div><p class="d-help">지부 위치는 게임마다 바뀝니다. 유닛을 보내 찾아야 거래와 동맹이 열리고, 먼저 찾으면 수락 확률이 ${RTS.cfg(G).firstBonus}% 오릅니다.</p><div id="d-rows"></div>`;
      const rows = $('d-rows'); list.forEach(b => { const d = RTS.defs.branches[b.id], r = document.createElement('div'); r.className = 'd-row'; r.id = 'd-' + b.id; const mineA = b.ally === me;
        if (!b.found[me]) r.innerHTML = `<b>미발견 지부</b><small>맵 어딘가에 있습니다. 유닛을 보내 찾으세요.</small>`;
        else { r.innerHTML = `<div class="d-top"><button class="x-name d-go"><b>${d.name}</b></button><em class="d-state"></em></div><small>혜택: ${d.perkText}</small><small class="d-need"></small>` +
          (mineA ? `<div class="d-line"><span class="d-stake"></span><button class="d-fund">출자 +100</button></div>` : b.ally >= 0 ? '' : `<label class="d-slide" for="d-stake-${b.id}"><span class="d-amt"></span><input type="range" id="d-stake-${b.id}" min="${D.min}" max="${D.full}" step="50"><span class="d-pct"></span></label><button class="d-apply"></button>`) +
          (b.ally >= 0 && !mineA ? '' : `<div class="d-line d-barter"><button class="d-buy"></button><button class="d-sell"></button></div>`);
          r.querySelector('.d-go').onclick = () => { const e = G.byId[b.site]; if (e) { centerOn(e.x, e.y); app.sel = [e.id]; } };
          const sl = r.querySelector('input'); if (sl) { sl.value = app.stakes[b.id] || 200; sl.oninput = () => { app.stakes[b.id] = +sl.value; updateDip(); }; }
          const ap = r.querySelector('.d-apply'); if (ap) ap.onclick = () => { unlock(); send({ type: 'ally', branch: b.id, stake: +sl.value }); app.sfx('click'); };
          const fu = r.querySelector('.d-fund'); if (fu) fu.onclick = () => send({ type: 'fund', branch: b.id, amount: 100 });
          const bu = r.querySelector('.d-buy'), se = r.querySelector('.d-sell'); if (bu) { bu.onclick = () => send({ type: 'barter', branch: b.id, buy: true }); se.onclick = () => send({ type: 'barter', branch: b.id, buy: false }); } }
        rows.appendChild(r); }); $('d-close').onclick = toggleDip; }
    const sp = RTS.tradeSpread(G, me), rate = G.dip.rate, t = G.teams[me]; const rt = $('d-rate'); if (rt) rt.textContent = `시세 에테르 1 = 광석 ${rate.toFixed(2)}`;
    for (const b of list) { const r = $('d-' + b.id), d = RTS.defs.branches[b.id]; if (!r || !b.found[me]) continue;
      const st = r.querySelector('.d-state'); st.textContent = b.ally === me ? '내 동맹' : b.ally >= 0 ? '상대 동맹' : b.lockUntil > G.tick ? '복구 중' : '중립'; st.className = 'd-state ' + (b.ally === me ? 'ok' : b.ally >= 0 ? 'bad' : '');
      const nd = r.querySelector('.d-need'), ok = d.check(G, t); nd.textContent = `조건: ${d.need} ${ok ? '(충족)' : '(미달)'}`; nd.classList.toggle('bad', !ok);
      const sl = r.querySelector('input'); if (sl) { const s = +sl.value; r.querySelector('.d-amt').textContent = '동맹금 ' + s; r.querySelector('.d-pct').textContent = '수락 ' + Math.round(RTS.allyChance(G, me, b.id, s) * 100) + '%'; const block = RTS.allyBlock(G, me, b.id, s), ap = r.querySelector('.d-apply'); ap.disabled = !!block; ap.textContent = block || `동맹 신청 (거절 시 ${Math.round(s * RTS.cfg(G).rejectLoss / 100)} 손실)`; }
      const ds = r.querySelector('.d-stake'); if (ds) ds.textContent = `출자금 ${b.stake} · 30초당 광석 ${(b.stake * RTS.cfg(G).stakeYield / 100).toFixed(0)}`;
      const bu = r.querySelector('.d-buy'); if (bu) { bu.textContent = `광석 ${Math.ceil(D.lot * rate * (1 + sp))} → 에테르 ${D.lot}`; r.querySelector('.d-sell').textContent = `에테르 ${D.lot} → 광석 ${Math.floor(D.lot * rate * (1 - sp))}`; } } }
  function toggleExchange() { app.exOpen = !app.exOpen; if (app.exOpen && app.dipOpen) toggleDip(); $('k-ex').hidden = !app.exOpen; $('k-exbtn').classList.toggle('on', app.exOpen); if (app.exOpen) updateExchange(); }
  function renderCard() { const G = app.G, el = $('k-card'), items = app.card = cardItems(), t = G.teams[app.team];
    const sig = items.map(i => i.key + i.name + i.ok + (i.cool || 0) + (i.cost ? RTS.canPay(t, i.cost) : '')).join('|');
    if (sig === app.cardSig) return; app.cardSig = sig; el.innerHTML = '';
    items.forEach((it, i) => { const b = document.createElement('button'); b.id = 'k-cmd-' + i; b.className = 'k-cmd' + (it.ok ? '' : ' off') + (it.cost && !RTS.canPay(t, it.cost) ? ' poor' : ''); b.innerHTML = (it.img ? `<img src="${it.img}" alt="">` : `<em>${it.text}</em>`) + `<kbd>${it.label || it.key}</kbd>` + (it.cool ? `<u>${it.cool}</u>` : '');
      b.setAttribute('aria-label', it.name); b.onclick = () => { unlock(); useItem(it); }; b.onmouseenter = () => tip(b, it); b.onmouseleave = () => { $('k-tip').hidden = true; }; el.appendChild(b); }); }
  function useItem(it) { if (!it.ok) { notice(it.why || '아직 사용할 수 없습니다', 'warn'); return; } app.sfx('click'); it.run(); app.cardSig = ''; renderCard(); $('k-tip').hidden = true; }
  function tip(b, it) { const T = $('k-tip'), r = b.getBoundingClientRect(), rr = root.getBoundingClientRect(); if (it.def || it.up) { T.innerHTML = tipHTML(it.up ? { up: it.up } : { def: it.def, how: true }); T.hidden = false; T.style.right = Math.max(8, rr.right - r.right) + 'px'; T.style.bottom = (rr.bottom - r.top + 8) + 'px'; return; } T.innerHTML = `<b>${it.name}</b>${it.cost ? `<p>${cost(it.cost)} ${it.sub || ''}</p>` : ''}${it.desc ? `<p>${it.desc}</p>` : ''}${it.why ? `<p class="why">${it.why}</p>` : ''}`; T.hidden = false; T.style.right = Math.max(8, rr.right - r.right) + 'px'; T.style.bottom = (rr.bottom - r.top + 8) + 'px'; }
  function renderInfo() { const G = app.G, el = $('k-info'), list = selected(); app.sel = list.map(e => e.id);
    let h = ''; if (!list.length) { const sig0 = 'none'; if (app.infoSig !== sig0) { el.innerHTML = '<p class="k-empty">유닛이나 건물을 선택하세요.</p>'; app.infoSig = sig0; } return; }
    const e = list[0], d = RTS.defOf(e), f = e.team >= 0 ? G.teams[e.team].faction : 'pioneers';
    if (list.length === 1 && e.tribeHall && G.tribe) { const T = G.tribe, r = T.rel[app.team]; h = `<div class="k-one"><img src="${R.icon(e.def, RTS.TRIBE, f)}" alt=""><div><h3>잿빛 부족 회당</h3><p class="k-hp">${Math.ceil(e.hp)} / ${d.hp}</p><p class="k-st">${RTS.tribeRelName(r)} · ${r === 'ally' ? (T.req && T.req[app.team] ? '요청: ' + RTS.TRIBE_REQS[T.req[app.team]].name : '부족 패널에서 요청을 고르세요') : r === 'hostile' ? '주기적으로 습격해 옵니다' : '공병으로 우클릭해 외교'}</p></div></div>`;
    } else if (list.length === 1 && e.branch) { const b = G.dip.list[e.branch], d2 = RTS.defs.branches[e.branch]; h = `<div class="k-one"><img src="${R.icon(e.def, -1, f)}" alt=""><div><h3>${d2.name}</h3><p class="k-st">${b.ally < 0 ? '중립 지부' : b.ally === app.team ? '내 동맹' : RTS.ally(G, app.team, b.ally) ? '동료 동맹' : '상대 동맹'} · ${d2.perkText}</p></div></div>`;
    } else if (list.length === 1 && e.company) { const c = G.market.cos[e.company], co = RTS.defs.companies[e.company], hp = d.hp, dn = e.downUntil > G.tick;
      h = `<div class="k-one"><img src="${R.icon(e.def, -1, f)}" alt=""><div><h3>${co.name}</h3><p class="k-hp">${Math.ceil(e.hp)} / ${hp}${dn ? ' · 가동 중단' : ''}</p><p class="k-st">주가 ${c.price.toFixed(1)} · 내 지분 ${c.shares[app.team]}주 · ${c.owner < 0 ? '경영권 없음' : c.owner === app.team ? '내 경영권' : RTS.ally(G, app.team, c.owner) ? '동료 경영권' : '상대 경영권'}</p></div></div>`;
    } else if (list.length === 1) { const max = e.team >= 0 || e.team === RTS.TRIBE ? RTS.stat(G, e, 'hp') : 0, w = RTS.weapon(e), stats = [];
      if (d.resource) stats.push(`남은 양 ${e.amount}`);
      if (w) stats.push(`공격 ${Math.round(RTS.wStat(G, e, w, 'damage'))}`, `사거리 ${+RTS.wStat(G, e, w, 'range').toFixed(1)}`);
      if (e.team >= 0) stats.push(`방어 ${Math.round(RTS.stat(G, e, 'armor'))}`); if (e.cargo) stats.push(`운반 ${e.cargo}`);
      if (e.demoPaid) stats.push(`철거 중 ${Math.floor((e.demo || 0) / RTS.demoTicks(RTS.defOf(e)) * 100)}%`);
      if (e.morphing) { const m = e.morphing; stats.push(`변신 중 → ${RTS.defs.entities[m.to].name} ${Math.floor((G.tick - m.at) / (m.until - m.at) * 100)}% (받는 피해 +${Math.round((RTS.MORPH.dmgTaken - 1) * 100)}%)`); }
      if (e.ranking) stats.push(`★${e.ranking.r} 강화 중 ${Math.floor((G.tick - e.ranking.at) / (e.ranking.until - e.ranking.at) * 100)}%`);
      if (d.fused || d.superOf || d.formOf) stats.push(`처치 ${e.kills || 0}`); if (d.transport) stats.push(`탑승 ${(e.load || []).length}/${d.transport}`); if (e.burrowed) stats.push(`잠복 ${Math.max(0, Math.ceil(RTS.HIDE.burrowMax - (G.tick - (e.burrowAt || 0)) / RTS.HZ))}초`); if ((d.abilities || []).includes('clone')) stats.push(`분신 ${e.cloneCh || 0}/${RTS.cloneMax(e)}`); if (e.expire) stats.push(`남은 시간 ${Math.max(0, Math.ceil((e.expire - G.tick) / RTS.HZ))}초`); if (e.stealthAxe) stats.push('스텔스 · 도끼 액셀'); if (e.aiming) stats.push(`저격 조준 ${Math.round(100 * (G.tick - e.aiming.at) / (e.aiming.until - e.aiming.at))}%`); if (e.burrowAuto) stats.push('자동 잠복(회복 1.5배)'); if ((d.abilities || []).some(a => a === 'cloak' || a === 'burrow' || a === 'stealth') && RTS.hideCost) { const hc = RTS.hideCost(G, e); stats.push(hc ? `다음 숨기 체력 -${hc}` : '다음 숨기 무료'); } if ((e.cloakUntil || 0) > G.tick) stats.push(`${e.stealthAxe ? '스텔스' : '은신'} ${Math.ceil((e.cloakUntil - G.tick) / RTS.HZ)}초`); if (d.aura && !e.morphing) stats.push('수호 오라');
      if (d.heal && (e.rank || 0) >= (RTS.DETECT ? RTS.DETECT.rank : 1)) stats.push('탐지');
      if (e.merging) { const j = RTS.mergeJob(G, e); stats.push(j && j.at ? `합체 중 ${Math.floor((G.tick - j.at) / j.total * 100)}%` : '합체 재료 모으는 중'); } let prod = ''; if (e.prod && e.prod.length) { const p = e.prod[0], u = p.kind === 'unit' ? RTS.defs.entities[p.id] : p.kind === 'level' ? { name: `강화 ${p.lv}단계` } : RTS.defs.upgrades[p.id]; prod = `<div class="k-prod"><span>${u.name}${!p.started ? ' · 보급 부족' : ''}</span><i><s style="width:${Math.round(p.t / p.total * 100)}%"></s></i><span>대기 ${e.prod.length}/5</span></div>`; }
      else if (e.built !== undefined && !RTS.complete(e)) prod = `<div class="k-prod"><span>건설 중</span><i><s style="width:${Math.round(e.built / e.buildT * 100)}%"></s></i></div>`;
      h = `<div class="k-one">${d.resource ? '' : `<img src="${R.icon(e.def, e.team, f)}" alt="">`}<div><h3>${d.name}${e.lv ? ` <small class="k-lv">강화 ${e.lv}단계</small>` : ''}${e.rank ? ` <small class="k-lv">${'★'.repeat(e.rank)}</small>` : ''}</h3>${max ? `<p class="k-hp">${Math.ceil(e.hp)} / ${Math.round(max)}</p>` : ''}<p class="k-st">${stats.join(' · ')}</p>${prod}</div></div>`;
    } else { const sum = {}; h = '<div class="k-many">' + list.slice(0, 32).map(u => { const k = Math.max(0, u.hp / RTS.stat(G, u, 'hp')); return `<button data-id="${u.id}" title="${RTS.defOf(u).name}"><img src="${R.icon(u.def, u.team, f)}" alt=""><i style="width:${Math.round(k * 100)}%;background:${k > .55 ? 'var(--ok)' : k > .28 ? 'var(--warn)' : 'var(--bad)'}"></i></button>`; }).join('') + '</div>'; }
    if (h !== app.infoSig) { el.innerHTML = h; app.infoSig = h; el.querySelectorAll('.k-many button').forEach(manyBtn); } }
  // 여러 기 선택 창의 아이콘: 탭 = 그 유닛만, 두 번 탭(또는 Ctrl) = 같은 종류만 남김, 길게 누르기(또는 Shift) = 선택에서 뺌
  let manyT = null, manyLong = false, manyLast = { id: 0, t: 0 };
  function manyBtn(b) { const id = +b.dataset.id;
    b.onpointerdown = () => { manyLong = false; clearTimeout(manyT); manyT = setTimeout(() => { manyLong = true; app.sel = app.sel.filter(i => i !== id); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} }, 500); };
    b.onpointerup = b.onpointerleave = () => clearTimeout(manyT);
    b.onclick = e => { if (manyLong) { manyLong = false; return; } const u = app.G.byId[id]; if (!u) return; const now = performance.now(), dbl = manyLast.id === id && now - manyLast.t < 350; manyLast = { id, t: now };
      if (e.shiftKey) app.sel = app.sel.filter(i => i !== id); else if (dbl || e.ctrlKey || e.metaKey) app.sel = app.sel.filter(i => app.G.byId[i] && app.G.byId[i].def === u.def); else app.sel = [id]; }; }
  function renderHud() { const G = app.G, t = G.teams[app.team]; if (!t) return; if (app.exOpen) updateExchange(); if (app.dipOpen) updateDip();
    $('k-ore').textContent = Math.floor(t.res.ore); $('k-gas').textContent = Math.floor(t.res.gas); $('k-sup').textContent = Math.ceil(t.sup) + '/' + t.cap; $('k-sup').parentNode.classList.toggle('full', t.sup >= t.cap);
    const s = Math.floor(G.tick / 20); $('k-clock').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    const idle = G.ents.filter(e => e.team === app.team && RTS.defOf(e).gather && !e.order); $('k-idlen').textContent = idle.length; app.idle = idle;
    renderTribe(); renderInfo(); renderCard(); if (htip.shown) { const x = app.G.byId[htip.id]; if (!x || x.dead || !canSee(x)) hideHover(); else { const h = tipHTML({ ent: x }); if (h !== htip.sig) { htip.sig = h; $('k-htip').innerHTML = h; } } } const m = app.mode, mb = $('k-modebar');
    if (m) { mb.hidden = false; const txt = modeText(m) + ' · ✕ 취소'; if (mb.textContent !== txt) mb.textContent = txt; } else mb.hidden = true; }
  // 고르기 모드 안내문(화면 아래 띠·명령 카드 취소 버튼 설명)
  function modeText(m) { return m.type === 'place' ? RTS.defs.entities[m.def].name + ' 건설 위치를 고르세요'
    : m.svc === 'demolish' ? '철거할 내 건물을 누르세요' : m.svc === 'repair' ? '수리할 대상을 누르세요'
    : m.ability ? RTS.defs.abilities[m.ability].name + ' 지점을 고르세요' : m.order === 'amove' ? '공격 지점을 누르세요 (부족을 누르면 강제 공격)'
    : m.order === 'escort' ? '호위할 내 유닛을 누르세요' : m.order === 'patrol' ? '순찰 지점을 고르세요' : '지점을 고르세요'; }
  function cancelMode() { if (!app.mode) return; app.mode = null; app.cardSig = ''; app.sfx('click'); }
  // 잿빛 부족 상태와 외교 미션 진행도. 부족을 발견한 뒤에만 보인다
  function renderTribe() { const G = app.G, T = G.tribe, el = $('k-tribe'), me = app.team; if (!T || me < 0 || !T.found[me]) { if (!el.hidden) { el.hidden = true; app.tribeSig = ''; } return; }
    const r = T.dead ? 'gone' : T.rel[me], L = T.missions[me], wait = T.wait[me] > G.tick ? Math.ceil((T.wait[me] - G.tick) / 20) : 0;
    let h = `<div class="tr-top"><b>잿빛 부족</b><em class="tr-${r}">${T.dead ? '회당 무너짐' : RTS.tribeRelName(r)}</em><button type="button" class="tr-go" aria-label="회당 보기">보기</button></div>`;
    if (L) { const key = L.map(m => m.q + m.until).join('|'), A = app.tAns && app.tAns.key === key ? app.tAns : (app.tAns = { key, i: -1, v: '' });
      if (!(L[A.i] && L[A.i].q !== undefined && L[A.i].done === null)) { A.i = L.findIndex(m => m.q !== undefined && m.done === null); A.v = ''; }
      h += L.map((m, i) => { const d = RTS.defs.tribeMissions[m.id], [cur, need] = RTS.missionProg(G, me, m), left = Math.max(0, Math.ceil((m.until - G.tick) / 20)), st = m.done === true ? '성공' : m.done === false ? '실패' : left + '초';
        if (d.quiz) { const ask = m.q.endsWith('?') ? `${m.q}<br>그 답만큼 광석을 보내라` : `광석을 <b>${m.q}</b>만큼 보내라`, tries = RTS.TRIBE_RULES.quizTries, chance = '●'.repeat(Math.max(0, tries - m.tries)) + '○'.repeat(Math.min(tries, m.tries));
          return `<div class="tr-m tr-q ${m.done === true ? 'ok' : m.done === false ? 'bad' : ''}${i === A.i ? ' sel' : ''}" data-i="${i}"><div class="tr-h"><span>${d.name}</span><span>${st}</span></div><p class="tr-ask">${ask}</p><small>${m.done === null ? '기회 ' + chance : m.done ? '정답 ' + m.ans : '답 ' + m.ans}</small></div>`; }
        return `<div class="tr-m ${m.done === true ? 'ok' : m.done === false ? 'bad' : ''}"><div class="tr-h"><span>${d.name}</span><span>${st}</span></div><p>${d.text}</p><i><s style="width:${Math.round(cur / need * 100)}%"></s></i><small>${Math.floor(cur)} / ${need}${d.unit || ''}</small></div>`; }).join('');
      if (A.i >= 0) h += `<div class="tr-ans"><output>${A.v || '?'}</output><span>보낼 광석</span></div><div class="tr-pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '←', '보내기'].map(k => `<button type="button" data-k="${k}"${k === '보내기' ? ' class="go"' : ''}>${k}</button>`).join('')}</div>`; }
    else if (!T.dead && r === 'neutral') h += `<p class="tr-n">${wait ? `다시 외교까지 ${wait}초` : (RTS.tribeBlock(G, me) || '공병을 선택하고 회당을 우클릭하면 미션 2개를 받습니다. 2개 성공 동맹 · 1개 중립 · 0개 적대')}</p>`;
    if (r === 'ally') { const Q = RTS.TRIBE_REQS, R = RTS.TRIBE_RULES, cur = T.req && T.req[me];
      if (T.pick && T.pick[me] && !L) h += `<p class="tr-n">${cur ? '새 요청을 고르세요 (지금: ' + Q[cur].name + ')' : '동맹 성공! 부족에게 할 요청을 하나 고르세요'}</p>` + Object.keys(Q).map(k => `<button type="button" class="tr-req${k === cur ? ' on' : ''}" data-r="${k}"><b>${Q[k].name}</b><small>${Q[k].text()}</small></button>`).join('');
      else if (cur) { h += `<div class="tr-cur">요청 <b>${Q[cur].name}</b></div><p class="tr-n">${Q[cur].text()}</p>`;
        if (cur === 'share') h += `<small>창고 광석 ${Math.floor(T.stock.ore)} · 에테르 ${Math.floor(T.stock.gas)} / 받은 양 광석 ${T.got[me].ore} · 에테르 ${T.got[me].gas}</small>`;
        if (cur === 'defend') h += `<small>지어 준 방어탑 ${T.towers[me]} / ${R.towerMax}</small>`;
        if (!L) { const why = RTS.tribeRenewBlock(G, me); h += `<button type="button" class="tr-renew"${why ? ' disabled' : ''}>요청 바꾸기 (동맹 문제 2개)</button>${why ? `<small>${why}</small>` : ''}`; } } }
    if (r === 'hostile' && !L) h += `<p class="tr-n">주기적으로 습격해 옵니다. 회당을 무너뜨리면 광석 +${RTS.TRIBE_RULES.loot}</p>`;
    if (h === app.tribeSig) return; app.tribeSig = h; el.innerHTML = h; el.hidden = false;
    el.querySelector('.tr-go').onclick = () => { const e = G.byId[T.hall]; if (e) { centerOn(e.x, e.y); app.sel = [e.id]; } };
    // 숫자판: 패널이 1초마다 다시 그려지므로 click 대신 pointerdown으로 받는다
    el.querySelectorAll('.tr-req').forEach(b => { b.onpointerdown = ev => { ev.preventDefault(); send({ type: 'tribeReq', req: b.dataset.r }); }; });
    const rn = el.querySelector('.tr-renew'); if (rn) rn.onpointerdown = ev => { ev.preventDefault(); if (!rn.disabled) send({ type: 'tribeRenew' }); };
    el.querySelectorAll('.tr-q').forEach(b => { b.onpointerdown = () => { const L = T.missions[me], i = +b.dataset.i; if (app.tAns && L && L[i] && L[i].done === null && app.tAns.i !== i) { app.tAns.i = i; app.tAns.v = ''; renderTribe(); } }; });
    el.querySelectorAll('.tr-pad button').forEach(b => { b.onpointerdown = ev => { ev.preventDefault(); const A = app.tAns, k = b.dataset.k; if (!A || A.i < 0) return;
      if (k === '←') A.v = A.v.slice(0, -1); else if (k === '보내기') { if (!A.v) { notice('숫자를 먼저 누르세요', 'warn'); return; } send({ type: 'tribeAnswer', mission: A.i, value: +A.v }); A.v = ''; } else if (A.v.length < 4) A.v = (A.v === '0' ? '' : A.v) + k;
      renderTribe(); }; }); }
  function renderMini() { const G = app.G, c = mini.getContext('2d'), W = mini.width, H = mini.height, sc = Math.min(W / G.w, H / G.h), ox = (W - G.w * sc) / 2, oy = (H - G.h * sc) / 2; app.miniT = { sc, ox, oy };
    c.fillStyle = '#0a0f18'; c.fillRect(0, 0, W, H); const b = R.terrain(); if (b) c.drawImage(b, ox, oy, G.w * sc, G.h * sc);
    const t = G.teams[app.team], fogged = t && !G.nofog;
    for (const e of G.ents) { const d = RTS.defOf(e), x = ox + e.x * sc, y = oy + e.y * sc; if ((e.branch || e.team === RTS.TRIBE) && !RTS.branchKnown(G, app.team, e)) continue;
      if (e.inside || (e.team >= 0 && e.team !== app.team && RTS.seen && !RTS.seen(G, app.team, e))) continue; // 수송선 안·숨은 유닛
      if (fogged && !d.site && e.team !== app.team && !(e.team < 0 ? t.seen[(e.y | 0) * G.w + (e.x | 0)] : RTS.visibleTo(G, app.team, e.x, e.y))) continue;
      c.fillStyle = e.team === RTS.TRIBE ? RTS.TEAM[RTS.TRIBE].main : d.site && e.team < 0 ? '#eef2f7' : e.team < 0 ? (d.resource === 'ore' ? '#ffc247' : '#ea7be0') : RTS.TEAM[e.team].main; const s = d.site || e.tribeHall ? 5 : d.size && e.team !== -1 ? 4 : 2.4; c.fillRect(x - s / 2, y - s / 2, s, s); }
    const TM = G.tribe && G.tribe.missions[app.team]; if (TM) for (const q of TM) if (q.id === 'scout' && q.done === null) { c.strokeStyle = '#9dffb5'; c.lineWidth = 1.5; c.beginPath(); c.arc(ox + q.x * sc, oy + q.y * sc, 5 * sc + 2, 0, Math.PI * 2); c.stroke(); }
    if (G.camp) for (const q of RTS.campMarks(G)) { c.strokeStyle = '#ffd36b'; c.lineWidth = 2; c.beginPath(); c.arc(ox + q.x * sc, oy + q.y * sc, Math.max(3, (q.r || 4) * sc), 0, Math.PI * 2); c.stroke(); }
    if (fogged) { c.fillStyle = 'rgba(8,12,22,.72)'; const step = 2; for (let y = 0; y < G.h; y += step) for (let x = 0; x < G.w; x += step) { if (!t.vis[y * G.w + x]) { c.globalAlpha = t.seen[y * G.w + x] ? .45 : 1; c.fillRect(ox + x * sc, oy + y * sc, sc * step + .6, sc * step + .6); } } c.globalAlpha = 1;
      for (const id of Object.keys(R.ghosts)) { const g = R.ghosts[id]; c.fillStyle = RTS.TEAM[g.team].main; c.fillRect(ox + g.x * sc - 2, oy + g.y * sc - 2, 4, 4); } }
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(ox + cam.x / TS * sc, oy + cam.y / TS * sc, view.width / cam.z / TS * sc, view.height / cam.z / TS * sc); }

  // ── 입력 ──────────────────────────────────────────────
  const toWorld = (sx, sy) => [(sx / cam.z + cam.x) / TS, (sy / cam.z + cam.y) / TS];
  // 확대·축소: 화면 점 (sx, sy)의 월드 위치(wx, wy, 타일)가 그 자리에 남도록 배율 z를 바꾼다. 범위 ZOOM
  const ZOOM = [.5, 2];
  function zoomAt(z, sx, sy, wx, wy) { cam.z = Math.max(ZOOM[0], Math.min(ZOOM[1], z)); cam.x = wx * TS - sx / cam.z; cam.y = wy * TS - sy / cam.z; clampCam(); }
  // 두 손가락: 손가락 사이 거리 비율로 배율, 두 손가락 가운데 점을 따라 화면이 움직인다. 두 손가락이 닿은 뒤로는 모든 손가락을 뗄 때까지 탭·선택 명령을 내지 않는다
  const touches = new Map(), pinch = { on: false, lock: false };
  const ptAt = e => { const r = view.getBoundingClientRect(), k = view.width / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
  function pinchState() { const [a, b] = [...touches.values()]; return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  // 두 손가락을 0.3초 가만히 대고 있으면 '범위 선택': 두 손가락이 상자의 두 모서리. 그 전에 움직이면 확대·축소(예전과 같음)
  const SPAN_MS = 300, SPAN_PX = 10;
  function spanBox() { const [a, b] = [...touches.values()]; app.box = { x0: a.x, y0: a.y, x1: b.x, y1: b.y }; }
  function pinchStart() { const p = pinchState(); [pinch.wx, pinch.wy] = toWorld(p.x, p.y); clearTimeout(pinch.spanT); pinch.p0 = [...touches.values()].map(q => ({ ...q })); pinch.moved = false; pinch.span = false;
    pinch.spanT = setTimeout(() => { if (touches.size === 2 && !pinch.moved && app.G && !app.demo) { pinch.span = true; pinch.on = false; spanBox(); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} } }, SPAN_MS); Object.assign(pinch, { on: true, lock: true, d0: p.d, z0: cam.z });
    drag.on = false; app.box = null; clearTimeout(htip.timer); htip.long = false; hideHover(); closePop(); }
  function setMouse(e) { const r = view.getBoundingClientRect(), k = view.width / r.width; app.mouse.x = (e.clientX - r.left) * k; app.mouse.y = (e.clientY - r.top) * k; [app.mouse.wx, app.mouse.wy] = toWorld(app.mouse.x, app.mouse.y); }
  app.placeTile = id => { const d = RTS.defs.entities[id]; return [Math.round(app.mouse.wx - d.size[0] / 2), Math.round(app.mouse.wy - d.size[1] / 2)]; };
  const canSee = e => !e.inside && (e.team === app.team || (RTS.seen ? RTS.seen(app.G, app.team, e) : true)) && (e.team === app.team || (e.team < 0 ? RTS.branchKnown(app.G, app.team, e) : RTS.visibleTo(app.G, app.team, e.x, e.y)));
  function pick(wx, wy) { const G = app.G; let best = null, bd = 1e9;
    for (const e of G.ents) { if (e.dead || e.ext || !canSee(e)) continue; const d = RTS.defOf(e); // 추출기가 선 분출구는 건너뛴다
      if (d.size) { const r = RTS.rectOf(e), top = R.b3Top ? R.b3Top(d) : 0; if (wx >= r.x0 && wx <= r.x0 + r.w && wy >= r.y0 && wy <= r.y0 + r.h && bd > 1) { bd = 1; best = e; }
        else if (top && wx >= r.x0 && wx <= r.x0 + r.w && wy >= r.y0 - top && wy < r.y0 && bd > 1.2) { bd = 1.2; best = e; } } // 3/4 시점 건물의 솟은 부분도 누르면 고른다(유닛이 우선)
      else { const y = d.air ? wy + .6 : wy, up = R.unitTop ? Math.max(0, R.unitTop(d) - d.r) : 0, dy = y < e.y ? Math.max(0, e.y - y - up) : y - e.y, q = Math.hypot(e.x - wx, dy) + (dy ? 0 : (e.y - y) * .15); if (q < d.r + .28 && q < bd) { bd = q; best = e; } } } // 서 있는 그림이라 머리 쪽을 눌러도 고른다
    return best; }
  function selectBox(b, add) { const G = app.G, [x0, y0] = toWorld(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1)), [x1, y1] = toWorld(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
    const inBox = G.ents.filter(e => e.team === app.team && !e.dead && RTS.defOf(e).kind === 'unit' && !RTS.defOf(e).uncontrollable && e.x >= x0 && e.x <= x1 && e.y >= y0 && e.y <= y1); const army = inBox.filter(e => !RTS.defOf(e).gather), chosen = army.length ? army : inBox;
    if (!chosen.length && !add) return; app.sel = add ? [...new Set([...app.sel, ...chosen.map(e => e.id)])] : chosen.map(e => e.id); app.menu = 'main'; app.mode = null; }
  function spread(ids, x, y) { const n = ids.length, cols = Math.ceil(Math.sqrt(n)), out = {}; const s = .95; ids.forEach((id, i) => { const row = (i / cols) | 0, col = i % cols; out[id] = { x: x + (col - (cols - 1) / 2) * s, y: y + (row - (cols - 1) / 2) * s }; }); return out; }
  // 우클릭 명령 + 유닛 대답(공격 대상이면 공격 대답)
  function context(wx, wy, queue) { const ok = contextRaw(wx, wy, queue); if (ok) { const G = app.G, t = pick(wx, wy), u = selected().find(e => e.team === app.team && RTS.defOf(e).kind === 'unit'); if (u) unitVoice(u, t && t.team >= 0 && RTS.foe(G, app.team, t.team) ? 'attack' : 'move'); } return ok; }
  // 유닛 대답: 말풍선(모든 진영) + 소리. 개척단은 녹음 파일 → 기기 음성 → 합성 말소리 순서, 다른 진영은 합성 말소리
  function unitVoice(u, kind) { if (app.settings.unitVoice === false || !snd || !snd.ackFree()) return; const d = RTS.defOf(u), f = app.G.teams[u.team].faction, size = (d.r || .5) / .5;
    const L = RTS.pickLine(u.def, f, kind, app.lastLine); if (!L) return; app.lastLine = L.id; R.say(u.id, L.text, f);
    snd.ackHold(Math.max(1.1, L.text.length * .1 + .5)); // 말풍선과 소리가 연달아 쏟아지지 않게
    const v = muted ? 0 : (app.settings.speech === undefined ? 100 : app.settings.speech) / 100; if (!(v > 0)) return;
    if (L.person) { const file = RTS.VOICE_FILES[L.id]; if (file && snd.clip(RTS.VOICE_BASE + file, 1)) return;
      if (app.settings.unitTTS !== false && RTS.speakUnit(L.text, size, Math.min(1, v))) return; }
    snd.ack(f, size, kind, true); }
  function contextRaw(wx, wy, queue) { const G = app.G, list = selected().filter(e => e.team === app.team); if (!list.length) return false;
    const units = list.filter(e => RTS.defOf(e).kind === 'unit'), blds = list.filter(e => RTS.defOf(e).kind === 'building'), t = pick(wx, wy), ids = units.map(e => e.id); let color = '#7dffa8';
    if (blds.length && !units.length) { const res = t && (RTS.defOf(t).resource === 'ore' || (t.team === app.team && RTS.defOf(t).placeOn)); send({ type: 'rally', ids: blds.map(e => e.id), x: wx, y: wy, ent: res ? t.id : 0 }); R.pings.push({ x: wx, y: wy, life: 20, max: 20, c: color }); return true; }
    if (!units.length) return false;
    if (t && t.team === app.team && RTS.defOf(t).transport && !t.dead) { const riders = units.filter(e => e !== t && !RTS.defOf(e).air && !RTS.defOf(e).transport); if (riders.length) { send({ type: 'board', ids: riders.map(e => e.id), target: t.id }); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: color }); return true; } } // 수송선에 태우기(super.js)
    if (t && t.team === RTS.TRIBE && G.tribe) { const T = G.tribe, workers = units.filter(e => RTS.defOf(e).gather);
      if (t.tribeHall && workers.length && !RTS.foe(G, app.team, RTS.TRIBE) && T.rel[app.team] !== 'ally') { // 공병 → 회당: 외교 미션 받기
        const why = RTS.tribeBlock(G, app.team); if (why) { notice(why, 'warn'); return true; }
        const w = workers.slice().sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
        send({ type: 'order', ids: [w.id], order: { type: 'envoy', target: t.id }, queue }); notice('공병이 회당으로 외교하러 갑니다', 'ok'); R.pings.push({ x: t.x, y: t.y, life: 24, max: 24, c: '#9dffb5' }); return true; }
      if (T.rel[app.team] === 'ally') { // 동맹 부족: 실수로 눌러도 공격하지 않는다. 그 자리로 이동만 한다
        if (performance.now() - (app.allyWarn || 0) > 4000) { app.allyWarn = performance.now(); notice('동맹 부족입니다. 공격하려면 공격(A) 버튼을 누른 뒤 부족을 누르세요', 'ok'); }
        send({ type: 'order', ids, order: { type: 'move', x: wx, y: wy }, spread: spread(ids, wx, wy), queue }); R.pings.push({ x: wx, y: wy, life: 20, max: 20, c: color }); return true; }
      if (!RTS.foe(G, app.team, RTS.TRIBE)) { // 중립 부족은 한 번 더 눌러야 공격한다
        const arm = app.tribeArm; if (!arm || arm.id !== t.id || performance.now() - arm.at > 3000) { app.tribeArm = { id: t.id, at: performance.now() }; notice('한 번 더 누르면 부족을 공격합니다. 공격하면 적대 관계가 됩니다', 'warn'); return true; }
        app.tribeArm = null; }
      send({ type: 'order', ids, order: { type: 'attack', target: t.id }, queue }); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#ff5a48' }); return true; }
    if (t && t.team !== app.team && (t.team >= 0 || t.company) && !RTS.ally(G, app.team, t.team)) { send({ type: 'order', ids, order: { type: 'attack', target: t.id }, queue }); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#ff5a48' }); return true; }
    if (t && t.def === 't_cart' && t.team === app.team) { const g = units.filter(e => RTS.weapon(e) && !RTS.defOf(e).gather).map(e => e.id); if (g.length) { send({ type: 'order', ids: g, order: { type: 'escort', target: t.id }, queue }); notice(`${g.length}기가 수송차를 호위합니다`, 'ok'); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#8fd3ff' }); return true; } }
    const workers = units.filter(e => RTS.defOf(e).gather).map(e => e.id), rest = ids.filter(i => !workers.includes(i));
    const fixers = units.filter(e => RTS.defOf(e).repair && !RTS.repairBlock(G, e, t)).map(e => e.id);
    if (t && fixers.length) { send({ type: 'order', ids: fixers, order: { type: 'repair', target: t.id }, queue }); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#7dffa8' }); return true; }
    const gas = t && t.team === app.team && RTS.defOf(t).placeOn && RTS.complete(t), ore = t && RTS.defOf(t).resource === 'ore';
    if (t && (gas || ore) && workers.length) { send({ type: 'order', ids: workers, order: { type: 'gather', node: t.id }, queue }); if (rest.length) send({ type: 'order', ids: rest, order: { type: 'move', x: wx, y: wy }, spread: spread(rest, wx, wy), queue }); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#ffc247' }); return true; }
    if (t && t.team === app.team && !RTS.complete(t) && workers.length) { send({ type: 'order', ids: workers, order: { type: 'build', site: t.id }, queue }); return true; }
    send({ type: 'order', ids, order: { type: 'move', x: wx, y: wy }, spread: spread(ids, wx, wy), queue }); R.pings.push({ x: wx, y: wy, life: 20, max: 20, c: color }); return true; }
  function execMode(wx, wy, shift) { const G = app.G, m = app.mode, ids = selected().filter(e => e.team === app.team && RTS.defOf(e).kind === 'unit').map(e => e.id);
    if (m.type === 'place') { const [tx, ty] = app.placeTile(m.def), w = selected().filter(e => RTS.defOf(e).gather).sort((a, b) => (a.order && a.order.type === 'build' ? 1 : 0) - (b.order && b.order.type === 'build' ? 1 : 0)); send({ type: 'place', ids: w.map(e => e.id), def: m.def, tx, ty, queue: shift }); if (!shift) app.mode = null; return; }
    if (m.svc) { const t = pick(wx, wy), ws = selected().filter(e => e.team === app.team && RTS.defOf(e).gather);
      if (m.svc === 'demolish') { const why = t ? RTS.demoBlock(G, t, app.team) : '철거할 내 건물을 누르세요'; if (why) { notice(why, 'warn'); return; } send({ type: 'demolish', ids: ws.map(e => e.id), building: t.id, queue: shift }); }
      else { const fx = ws.filter(e => RTS.defOf(e).repair), why = fx.length ? RTS.repairBlock(G, fx[0], t) : '수리할 수 있는 일꾼이 없습니다'; if (why) { notice(why, 'warn'); return; } send({ type: 'order', ids: fx.map(e => e.id), order: { type: 'repair', target: t.id }, queue: shift }); }
      R.pings.push({ x: wx, y: wy, life: 20, max: 20, c: m.svc === 'demolish' ? '#ffb347' : '#7dffa8' }); if (!shift) app.mode = null; return; }
    if (m.order === 'escort') { const t = pick(wx, wy); if (!t || t.dead || RTS.defOf(t).kind !== 'unit' || !(t.team === app.team || RTS.ally(G, app.team, t.team)) || ids.includes(t.id) && ids.length === 1) { notice('호위할 내 유닛(또는 수송차)을 누르세요', 'warn'); return; }
      send({ type: 'order', ids: ids.filter(i => i !== t.id), order: { type: 'escort', target: t.id }, queue: shift }); R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#8fd3ff' }); if (!shift) app.mode = null; return; }
    if (m.order === 'amove' && G.tribe && ids.length) { const t = pick(wx, wy); // 강제 공격: 동맹·중립 잿빛 부족은 공격(A)을 누른 뒤 직접 눌러야만 공격한다
      if (t && !t.dead && t.team === RTS.TRIBE && !RTS.foe(G, app.team, RTS.TRIBE)) { const was = G.tribe.rel[app.team];
        send({ type: 'order', ids, order: { type: 'attack', target: t.id }, queue: shift }); notice(`강제 공격: 잿빛 부족과 ${was === 'ally' ? '동맹이 깨지고 ' : ''}적대 관계가 됩니다`, 'warn');
        R.pings.push({ x: t.x, y: t.y, life: 20, max: 20, c: '#ff5a48' }); if (!shift) app.mode = null; return; } }
    if (m.ability) send({ type: 'ability', ids, ability: m.ability, x: wx, y: wy, one: true });
    else send({ type: 'order', ids, order: { type: m.order, x: wx, y: wy }, spread: spread(ids, wx, wy), queue: shift });
    R.pings.push({ x: wx, y: wy, life: 20, max: 20, c: '#ff5a48' }); if (!shift) app.mode = null; }

  // ── 풍선 도움말: 유닛·건물·연구의 이름, 능력치, 비용, 필요 조건, 만드는 방법 ──
  const RES_NAME = { ore: '광석', gas: '에테르' };
  const nameOf = id => RTS.defs.entities[id]?.name || RTS.defs.upgrades[id]?.name || id;
  const sec = n => (n % 1 ? n.toFixed(1) : n) + '초';
  // 이 유닛·건물·연구를 어디서 어떻게 만드는지: 만드는 쪽 정의와 단축키 경로
  function howTo(id) { const D = RTS.defs.entities, out = [];
    for (const b of Object.values(D)) {
      if ((b.trains || []).includes(id)) out.push(`${b.name} 선택 → ${D[id].key ? D[id].key + ' 키' : '버튼'}`);
      if ((b.builds || []).includes(id)) out.push(`${b.name} 선택 → B(건설) → ${D[id].key || ''}`);
      if ((b.researches || []).includes(id)) out.push(`${b.name} 선택 → ${RTS.defs.upgrades[id].key} 키`); }
    return out; }
  function needList(d, t) { return (d.requires || []).map(r => { const ok = t && (t.have[r] > 0 || t.upgrades[r]); return `<span class="${t ? (ok ? 'ok' : 'no') : ''}">${t ? (ok ? '✓ ' : '✗ ') : ''}${nameOf(r)}</span>`; }).join(' · '); }
  const costTxt = c => Object.keys(c || {}).map(k => `<span class="c-${k}">${RES_NAME[k]} ${c[k]}</span>`).join(' ');
  function tipHTML(src) { const G = app.G, me = app.team, t = G && G.teams[me], D = RTS.defs.entities; let h = '', e = null, d, id;
    const row = (k, v) => v === '' || v == null ? '' : `<tr><th>${k}</th><td>${v}</td></tr>`;
    if (src.up) { const u = RTS.defs.upgrades[src.up], done = t && t.upgrades[src.up], doing = t && t.research[src.up];
      h += `<b>${u.name}</b><small class="t-kind">연구${done ? ' · 완료' : doing ? ' · 진행 중' : ''}</small><p>${u.desc || ''}</p><table>`
        + row('비용', costTxt(u.cost)) + row('시간', u.time ? sec(u.time) : '') + row('필요', needList(u, t)) + row('방법', howTo(src.up).join('<br>')) + '</table>';
      return h; }
    if (src.ent) { e = src.ent; id = e.def; d = D[id]; } else { id = src.def; d = D[id]; }
    const own = e ? (e.team === me ? '내 것' : e.team === RTS.TRIBE && G.tribe ? '잿빛 부족 · ' + RTS.tribeRelName(G.tribe.rel[me] || 'neutral') : e.team < 0 ? '중립' : RTS.ally(G, me, e.team) ? '동료' : '상대') : '';
    if (e && e.branch) { const b = G.dip.list[e.branch], bd = RTS.defs.branches[e.branch];
      return `<b>${bd.name}</b><small class="t-kind">자유상단 지부 · ${b.ally < 0 ? '중립' : b.ally === me ? '내 동맹' : RTS.ally(G, me, b.ally) ? '동료 동맹' : '상대 동맹'}</small><table>${row('혜택', bd.perkText)}${row('동맹 조건', bd.need)}${row('체력', Math.ceil(e.hp) + ' / ' + d.hp)}</table><p>N 키로 자유상단을 열어 거래하거나 동맹을 신청합니다.</p>`; }
    if (e && e.company) { const c = G.market.cos[e.company], co = RTS.defs.companies[e.company];
      return `<b>${co.name}</b><small class="t-kind">회사 거점 · ${RES_NAME[co.resource]}</small><p>${co.blurb}</p><table>${row('주가', c.price.toFixed(1))}${row('지분', `나 ${c.shares[me] || 0} · ${G.coop ? `동료 ${sharesOf(G, c, me, true)} · ` : ''}상대 ${sharesOf(G, c, me, false)} · 시장 ${c.free}`)}${row('경영권', c.owner < 0 ? '없음' : c.owner === me ? '나' : RTS.ally(G, me, c.owner) ? '동료' : '상대')}${row('체력', Math.ceil(e.hp) + ' / ' + d.hp + (e.downUntil > G.tick ? ' · 가동 중단' : ''))}</table><p>M 키 거래소에서 사고팝니다. ${RTS.cfg(G).control}주 이상이면 경영권을 얻습니다. 공격하면 주가가 내립니다.</p>`; }
    if (d.kind === 'resource') return `<b>${d.name}</b><small class="t-kind">자원</small><p>${d.desc || ''}</p><table>${row('남은 양', e ? e.amount : d.amount)}</table>`;
    const isUnit = d.kind === 'unit', mineE = !e || e.team === me;
    h += `<b>${d.name}</b><small class="t-kind">${isUnit ? '유닛' : '건물'}${own ? ' · ' + own : ''}${e && !isUnit && !RTS.complete(e) ? ' · 건설 중' : ''}</small>`;
    if (d.desc) h += `<p>${d.desc}</p>`;
    h += '<table>';
    if (e && e.team >= 0) h += row('체력', `${Math.ceil(e.hp)} / ${Math.round(RTS.stat(G, e, 'hp'))}`); else if (d.hp) h += row('체력', d.hp);
    const w = e ? RTS.weapon(e) : d.weapon, st = (n, base) => e && e.team >= 0 ? RTS.wStat(G, e, w, n) : base;
    if (w) h += row('공격', `${Math.round(st('damage', w.damage))} · 사거리 ${+st('range', w.range).toFixed(1)} · ${w.air === false ? '지상만' : '지상·공중'}${w.splash ? ' · 범위' : ''}`);
    if (d.siegeWeapon && !(e && e.sieged)) h += row('포격 모드', `공격 ${d.siegeWeapon.damage} · 사거리 ${d.siegeWeapon.range} · 범위`);
    const arm = e && e.team >= 0 ? RTS.stat(G, e, 'armor') : d.armor || 0; if (arm) h += row('방어', Math.round(arm));
    if (d.heal) h += row('치료', `${d.heal.amount} · 사거리 ${d.heal.range} · ${d.heal.tag === 'bio' ? '보병' : '기계'} · 대상 값의 ${Math.round(RTS.SERVICE.heal * 100)}%/가득`) + (t ? row('최대 수', `${RTS.healerCap(G, me)}기 (지금 ${RTS.healerCount(G, me)}기)`) : '');
    if (d.repair) h += row('수리', `기계 ${d.repair.amount}/${d.repair.cooldown}초 · 대상 값의 ${Math.round(RTS.SERVICE.repair * 100)}%/가득`);
    if (d.gather) h += row('철거', `건물 값의 ${Math.round(RTS.SERVICE.demo * 100)}% · 돌려받지 않음`);
    if (isUnit && d.speed) h += row('속도', +(e && e.team >= 0 ? RTS.stat(G, e, 'speed') : d.speed).toFixed(1));
    if (d.provides) h += row('보급 제공', '+' + (e && e.team >= 0 ? RTS.provides(e) : d.provides));
    if (!isUnit && RTS.canLevel(d) && mineE) h += row('강화', e ? `${e.lv || 0} / ${RTS.LEVEL.max}단계${e.lv ? ' · ' + RTS.levelFx(d, e.lv).join(' · ') : ''}` : `최대 ${RTS.LEVEL.max}단계`);
    if (isUnit && e && e.rank) h += row('강화', '★'.repeat(e.rank) + ` · 체력 +${pct(RTS.RANK.hp * e.rank)}% · 공격 +${pct(RTS.RANK.dmg * e.rank)}%`);
    const fm = d.fused && Object.values(RTS.defs.merges).find(m => m.into === id); if (fm) h += row('합체 재료', Object.keys(fm.parts).map(k => `${D[k].name} ${fm.parts[k]}`).join(' + ')) + row('합체 조건', `${D[fm.at].name} 강화 2단계 · ${RTS.mergeTime(fm)}초`);
    if (mineE && !d.fused) { h += row('비용', costTxt(d.cost) + (d.supply ? ` · 보급 ${d.supply * (d.count || 1)}` + (d.count > 1 ? ` (한 번에 ${d.count}기)` : '') : '')) + row(isUnit ? '생산 시간' : '건설 시간', d.time ? sec(d.time) : '') + row('필요', needList(d, t));
      if (!e || !isUnit || src.how) h += row('만드는 법', howTo(id).join('<br>')); }
    h += '</table>';
    if (mineE && d.trains && d.trains.length) h += `<p class="t-h">생산</p><ul>` + d.trains.filter(u => !D[u].campOnly || (t && t.camp && t.camp[D[u].campOnly])).map(u => { const x = D[u], ok = !t || RTS.techOk(t, x); return `<li class="${ok ? '' : 'no'}"><kbd>${x.key}</kbd>${x.name} ${costTxt(x.cost)}${ok ? '' : ` <em>필요: ${(x.requires || []).map(nameOf).join(', ')}</em>`}</li>`; }).join('') + '</ul>';
    if (mineE && d.builds && d.builds.length && e) h += `<p class="t-h">건설 (B)</p><ul>` + d.builds.map(u => { const x = D[u], ok = !t || RTS.techOk(t, x); return `<li class="${ok ? '' : 'no'}"><kbd>${x.key}</kbd>${x.name} ${costTxt(x.cost)}${ok ? '' : ` <em>필요: ${(x.requires || []).map(nameOf).join(', ')}</em>`}</li>`; }).join('') + '</ul>';
    if (mineE && d.researches && d.researches.length) h += `<p class="t-h">연구</p><ul>` + d.researches.map(u => { const x = RTS.defs.upgrades[u], done = t && t.upgrades[u], doing = t && t.research[u], ok = !t || RTS.techOk(t, x); return `<li class="${done ? 'done' : ok ? '' : 'no'}"><kbd>${x.key}</kbd>${x.name} — ${x.desc}${done ? ' <em>완료</em>' : doing ? ' <em>진행 중</em>' : ' ' + costTxt(x.cost)}${!done && !ok ? ` <em>필요: ${x.requires.map(nameOf).join(', ')}</em>` : ''}</li>`; }).join('') + '</ul>';
    const ms = Object.values(RTS.defs.merges).filter(m => m.at === id); if (mineE && ms.length) h += `<p class="t-h">합체</p><ul>` + ms.map(m => `<li class="${e && (e.lv || 0) >= RTS.mergeLv(m) ? '' : 'no'}">(강화 ${RTS.mergeLv(m)}단계) ${Object.keys(m.parts).map(k => `${D[k].name} ${m.parts[k]}`).join(' + ')} → <b>${D[m.into].name}</b></li>`).join('') + '</ul>';
    if (d.abilities && d.abilities.length) h += `<p class="t-h">능력</p><ul>` + d.abilities.map(a => { const ab = RTS.defs.abilities[a], ok = !ab.requires || (t && t.upgrades[ab.requires]); return `<li class="${ok ? '' : 'no'}"><kbd>${ab.key}</kbd>${ab.name} — ${ab.desc}${ok ? '' : ` <em>연구 필요: ${nameOf(ab.requires)}</em>`}</li>`; }).join('') + '</ul>';
    return h; }
  // 화면 위 풍선: 마우스는 0.35초 멈추면, 터치는 0.5초 길게 누르면 뜬다
  const htip = { id: 0, at: 0, el: null, shown: false, timer: 0, long: false };
  function hideHover() { clearTimeout(htip.timer); htip.timer = 0; htip.id = 0; if (htip.shown) { $('k-htip').hidden = true; htip.shown = false; } }
  function showHover(e, sx, sy) { const T = $('k-htip'), r = view.getBoundingClientRect(), k = r.width / view.width, sr = $('k-stage').getBoundingClientRect(), rr = root.getBoundingClientRect();
    T.innerHTML = tipHTML({ ent: e }); T.hidden = false; htip.shown = true; htip.id = e.id; htip.sig = '';
    const px = sx * k + r.left - rr.left, py = sy * k + r.top - rr.top, W = T.offsetWidth, H = T.offsetHeight, maxX = sr.right - rr.left - 6, maxY = sr.bottom - rr.top - 6;
    let x = px + 18, y = py + 18; if (x + W > maxX) x = px - W - 14; if (y + H > maxY) y = py - H - 14; T.style.left = Math.max(6, x) + 'px'; T.style.top = Math.max(sr.top - rr.top + 6, y) + 'px'; }
  function hoverAt(sx, sy, delay) { if (!app.G || app.demo) return; const [wx, wy] = toWorld(sx, sy), e = pick(wx, wy);
    if (!e) { hideHover(); return; } if (htip.shown && htip.id === e.id) { showHover(e, sx, sy); return; }
    if (htip.shown) hideHover(); clearTimeout(htip.timer); htip.pend = e.id; htip.timer = setTimeout(() => { const x = app.G.byId[htip.pend]; if (x && !x.dead && canSee(x)) showHover(x, sx, sy); }, delay); }
  const drag = {};
  view.addEventListener('contextmenu', e => e.preventDefault());
  view.addEventListener('pointerenter', e => { setMouse(e); app.mouse.inside = true; }); // 위치를 먼저 잡아야 (0,0)으로 남은 좌표 때문에 가장자리 스크롤이 일어나지 않는다
  view.addEventListener('pointerleave', () => { app.mouse.inside = false; hideHover(); });
  view.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { touches.set(e.pointerId, ptAt(e)); if (touches.size >= 2) { if (!app.demo && app.G && !app.G.over) { view.setPointerCapture(e.pointerId); if (touches.size === 2) pinchStart(); } return; } if (pinch.lock) return; }
    unlock(); view.focus({ preventScroll: true }); setMouse(e); if (app.demo || app.G.over || performance.now() - (app.popShut || 0) < 80) return; view.setPointerCapture(e.pointerId); const touch = e.pointerType === 'touch', wx = app.mouse.wx, wy = app.mouse.wy;
    hideHover(); closePop(); htip.long = false; if (!app.mode && e.button === 0) { const sx = app.mouse.x, sy = app.mouse.y; htip.timer = setTimeout(() => { if (drag.on && !drag.moved && !app.box) { const [x, y] = toWorld(sx, sy), t = pick(x, y); if (t && popItems(t).length) { openPop(t, sx, sy); htip.long = true; } else if (t && touch) { showHover(t, sx, sy); htip.long = true; } } }, 500); }
    app.mouse.inside = true; if (e.button === 2) { if (app.mode) { app.mode = null; return; } context(wx, wy, e.shiftKey); return; }
    Object.assign(drag, { on: true, touch, sx: app.mouse.x, sy: app.mouse.y, cx: cam.x, cy: cam.y, moved: false, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey }); });
  view.addEventListener('pointermove', e => { if (e.pointerType === 'touch' && touches.has(e.pointerId)) { touches.set(e.pointerId, ptAt(e)); if (pinch.span && touches.size >= 2) { spanBox(); return; } if (!pinch.moved && pinch.p0 && [...touches.values()].some((q, i) => pinch.p0[i] && Math.hypot(q.x - pinch.p0[i].x, q.y - pinch.p0[i].y) > SPAN_PX)) pinch.moved = true; if (pinch.on && pinch.moved && touches.size >= 2) { const p = pinchState(); zoomAt(pinch.z0 * p.d / pinch.d0, p.x, p.y, pinch.wx, pinch.wy); return; } if (pinch.lock) return; }
    setMouse(e); if (!drag.on) { if (e.pointerType === 'mouse' && !app.mode) hoverAt(app.mouse.x, app.mouse.y, 350); else hideHover(); return; } const dx = app.mouse.x - drag.sx, dy = app.mouse.y - drag.sy; if (Math.hypot(dx, dy) > 6) { drag.moved = true; if (!htip.long) hideHover(); }
    if (!drag.moved || app.mode) return; if (drag.touch && !app.boxTouch) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); } else app.box = { x0: drag.sx, y0: drag.sy, x1: app.mouse.x, y1: app.mouse.y }; });
  const touchEnd = e => { if (e.pointerType !== 'touch') return false; if (pinch.span && touches.size === 2 && app.box) { selectBox(app.box, !!app.touchAdd); app.box = null; pinch.span = false; } touches.delete(e.pointerId); clearTimeout(pinch.spanT); if (!pinch.lock) return false;
    if (touches.size < 2) pinch.on = false; if (touches.size === 2) pinchStart(); if (!touches.size) pinch.lock = false; return true; };
  view.addEventListener('pointercancel', e => { if (touchEnd(e)) return; if (e.pointerType === 'touch') { drag.on = false; app.box = null; clearTimeout(htip.timer); } });
  view.addEventListener('pointerup', e => { if (touchEnd(e)) return; setMouse(e); if (!drag.on) return; drag.on = false; clearTimeout(htip.timer); if (htip.long) { htip.long = false; return; } /* 길게 눌러 메뉴·도움말을 연 뒤에는 탭 명령을 내지 않는다 */ const G = app.G, wx = app.mouse.wx, wy = app.mouse.wy, now = performance.now();
    if (app.box) { selectBox(app.box, drag.shift || (drag.touch && !!app.touchAdd)); app.box = null; if (drag.touch) { app.boxTouch = false; $('k-boxbtn').classList.remove('on'); } return; }
    const tq = drag.touch && !!app.touchQueue; // 터치 보조 줄: 더하기(Shift 선택), 예약(Shift 명령)
    if (app.mode) { execMode(wx, wy, drag.shift || tq); return; } // 고르기 모드: 끌어서 위치를 맞춘 뒤 떼도 실행(건설 미리보기가 손가락을 따라간다)
    if (drag.moved && drag.touch) return;
    if (drag.touch && app.touchAdd) drag.shift = true;
    const t = pick(wx, wy);
    if (drag.touch && t && t.team === app.team && RTS.defOf(t).transport && selected().some(s => s.team === app.team && s !== t && RTS.defOf(s).kind === 'unit' && !RTS.defOf(s).air) && context(wx, wy, tq)) return; // 터치: 유닛을 고른 채 내 수송선을 탭하면 태우기
    if (drag.touch && selected().some(s => s.team === app.team) && (!t || t.team !== app.team || (RTS.defOf(t).kind === 'building' && selected().some(s => RTS.defOf(s).gather) && (!RTS.complete(t) || RTS.defOf(t).placeOn))) && context(wx, wy, tq)) return; /* 터치: 일꾼을 고른 채 내 추출기를 탭하면 선택이 아니라 채취 명령 */
    if (!t) { app.sel = []; app.menu = 'main'; return; }
    app.menu = 'main'; const dbl = now - (app.lastClick || 0) < 320 && app.lastPick === t.def; app.lastClick = now; app.lastPick = t.def;
    if ((dbl || drag.ctrl) && t.team === app.team) { const vw = view.width / cam.z / TS, vh = view.height / cam.z / TS, x0 = cam.x / TS, y0 = cam.y / TS; app.sel = G.ents.filter(e => e.team === app.team && e.def === t.def && e.x >= x0 && e.x <= x0 + vw && e.y >= y0 && e.y <= y0 + vh).map(e => e.id); return; }
    if (drag.shift && t.team === app.team && RTS.defOf(t).kind === 'unit') { app.sel = app.sel.includes(t.id) ? app.sel.filter(i => i !== t.id) : [...app.sel, t.id]; return; }
    app.sel = [t.id]; });
  view.addEventListener('wheel', e => { e.preventDefault(); hideHover(); if (app.demo) return; setMouse(e); if (!e.deltaY) return; zoomAt(cam.z * Math.pow(1.1, Math.max(-3, Math.min(3, -e.deltaY / (e.deltaMode ? 3 : 100)))), app.mouse.x, app.mouse.y, app.mouse.wx, app.mouse.wy); [app.mouse.wx, app.mouse.wy] = toWorld(app.mouse.x, app.mouse.y); }, { passive: false });
  const miniEv = e => { const r = mini.getBoundingClientRect(), k = mini.width / r.width, T = app.miniT; if (!T) return null; return [((e.clientX - r.left) * k - T.ox) / T.sc, ((e.clientY - r.top) * k - T.oy) / T.sc]; };
  $('k-modebar').addEventListener('click', e => { e.stopPropagation(); cancelMode(); });
  mini.addEventListener('contextmenu', e => { e.preventDefault(); const p = miniEv(e); if (p) context(p[0], p[1], e.shiftKey); });
  mini.addEventListener('pointerdown', e => { if (e.button !== 0 || app.demo) return; const p = miniEv(e); if (!p) return; if (app.mode && app.mode.type === 'target') { execMode(p[0], p[1], e.shiftKey); return; } mini.setPointerCapture(e.pointerId); centerOn(p[0], p[1]); app.miniDrag = true; });
  mini.addEventListener('pointermove', e => { if (app.miniDrag) { const p = miniEv(e); if (p) centerOn(p[0], p[1]); } });
  mini.addEventListener('pointerup', () => { app.miniDrag = false; });
  const keys = {}; let lastDigit = 0, lastDigitT = 0;
  const onKey = e => { const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA') && tg.type !== 'range' && tg.type !== 'checkbox') { if (e.key === 'Escape' && tg.id === 'k-chatin') closeChat(); return; }
    if (app.setOpen) { if (e.key === 'Escape') toggleSettings(); return; } const live = app.G && !app.demo && !app.G.over; keys[e.key] = true; if (!live) return; const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (k.startsWith('Arrow')) { e.preventDefault(); return; }
    if (k === 'Enter' && app.net && app.net.conn) { e.preventDefault(); openChat(); return; }
    if (k === 'F2') { e.preventDefault(); togglePause(); return; }
    if (/^[0-9]$/.test(k)) { e.preventDefault(); const list = selected().filter(u => u.team === app.team).map(u => u.id);
      if (e.ctrlKey || e.metaKey || e.altKey) { app.groups[k] = list; notice(`${k}번 부대 지정`, 'ok'); }
      else if (e.shiftKey) app.groups[k] = [...new Set([...(app.groups[k] || []), ...list])];
      else { const g = (app.groups[k] || []).filter(i => app.G.byId[i]); if (!g.length) return; app.sel = g; app.menu = 'main'; const n = performance.now(); if (lastDigit === k && n - lastDigitT < 320) { const u = app.G.byId[g[0]]; centerOn(u.x, u.y); } lastDigit = k; lastDigitT = n; } return; }
    if (k === 'Escape' && app.mode) { app.mode = null; return; }
    if (k === '.') { if (app.idle && app.idle.length) { const u = app.idle[0]; app.sel = [u.id]; centerOn(u.x, u.y); } return; }
    if (k === ' ' ) { e.preventDefault(); if (app.alarmAt) centerOn(app.alarmAt.x, app.alarmAt.y); return; }
    if (e.ctrlKey || e.metaKey) return;
    if (k === 'M') { e.preventDefault(); toggleExchange(); return; }
    if (k === 'N') { e.preventDefault(); toggleDip(); return; }
    const it = (app.card || []).find(i => i.key === k); if (it) { e.preventDefault(); useItem(it); } };
  const offKey = e => { keys[e.key] = false; };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', offKey);
  // ── 설정 메뉴: RTS.SETTINGS를 읽어 자동 생성한다. 게임 중에는 일시정지되고 바로 적용된다 ──
  const liveGame = () => (app.G && !app.demo && !app.G.over) || !!(app.sp && app.sp.live()) || !!(app.bk && app.bk.live()); // 특별 작전 중에도 게임 중으로 본다(쉬는 시간 '판이 끝나면', 프로필 바꾸기 막기)
  const fmtSet = (s, v) => s.type === 'toggle' ? (v ? '켬' : '끔') : s.labels ? s.labels[v - s.min] : s.zero && v === 0 ? s.zero : v + (s.unit || '');
  const ECON_KEYS = () => ['newsEvery', 'volatility', 'divRate', 'control', 'warScale', 'hqScale', ...RTS.ECON.map(x => x.id)], allItems = () => RTS.SETTINGS.flatMap(g => g.items);
  function setValue(s, v) { app.settings[s.id] = v;
    if (s.id === 'gfx') { app.settings.gfxAuto = false; RTS.gfxApply(app.settings); } if (s.id === 'gfxAuto' && v) app.settings.gfxCap = 5;
    store.set('settings', JSON.stringify(app.settings)); if (s.id === 'music') applyMusic(); if (s.id === 'voiceVol') $('k-voiceout').volume = v / 100;
    if (liveGame() && !app.net && !s.client && !s.startOnly) { const cfg = RTS.cfg(app.G); if (!ECON_KEYS().includes(s.id)) cfg[s.id] = v; else if (app.settings.econOn) { const o = RTS.econSettings(app.settings, 'std'); for (const k of ECON_KEYS()) cfg[k] = o[k]; } } }
  function renderSettings() { const el = $('k-set'), live = liveGame(), src = id => live && !allItems().find(x => x.id === id).client ? (RTS.cfg(app.G)[id] ?? app.settings[id]) : app.settings[id];
    const groups = RTS.SETTINGS.filter(g => !g.parent || app.parentOK), shown = g => g.econ && !app.settings.econOn ? g.items.slice(0, 1) : g.items; // 보호자 묶음은 잠금을 풀었을 때만, 경제 세부는 '직접 하기'일 때만
    el.innerHTML = `<div class="s-panel"><div class="s-head"><h2>설정</h2><button id="s-close">닫기</button></div><p class="s-note">${live && app.net ? '둘이 대전 중에는 게임 규칙을 바꿀 수 없습니다. 화면과 소리만 바꿀 수 있고, 게임은 계속 진행됩니다.' : live ? '게임이 멈춰 있습니다. 바꾼 값은 이번 판에 바로 적용되며, 새 게임 전용 항목은 다음 판부터 적용됩니다.' : '여기서 고른 값은 이 브라우저에 저장되고 나와 AI에게 똑같이 적용됩니다.'}</p>` +
      groups.map(g => `<section${g.parent ? ' class="s-parent"' : ''}><h3>${g.group}${g.parent ? ' <small>· 잠금 풀림</small>' : ''}</h3>${g.note ? `<p class="s-note">${g.note}</p>` : ''}${g.parent ? parentBar() : ''}${shown(g).map(s => { const fam = s.parent && famSet(), locked = s.parent && (!app.parentOK || fam), off = locked || (live && (s.startOnly || (app.net && !s.client))), v = src(s.id), id = 's-' + s.id;
        return `<div class="s-row${off ? ' off' : ''}"><label for="${id}"><b>${s.label}</b>${s.desc ? `<small>${s.desc}</small>` : ''}${fam ? '<small>👨‍👩‍👦 부모 아이디의 가족 관리에서 바꿉니다</small>' : off && !locked ? '<small>다음 판부터 적용</small>' : ''}</label>` + (s.type === 'toggle' ? `<input type="checkbox" id="${id}" data-s="${s.id}" ${v ? 'checked' : ''} ${off ? 'disabled' : ''}>` : `<input type="range" id="${id}" data-s="${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}" ${off ? 'disabled' : ''}>`) + `<output id="${id}-v">${fmtSet(s, v)}</output></div>` + (s.id === 'gfxAuto' && v && app.settings.gfx < 5 ? `<div class="k-go"><button id="s-gfxup">▲ 한 단계 올려 고정 (${app.settings.gfx + 1}단계)</button></div>` : ''); }).join('')}</section>`).join('') + perfHTML() + `<div class="s-foot">${app.parentOK ? '' : '<button id="s-unlock">🔒 보호자 설정 (놀이 시간·학습 미션)</button> '}<button id="s-reset">기본값으로 되돌리기</button></div></div>`;
    el.querySelectorAll('[data-s]').forEach(i => { const s = RTS.SETTINGS.flatMap(g => g.items).find(x => x.id === i.dataset.s); i.oninput = () => { const v = s.type === 'toggle' ? i.checked : +i.value; setValue(s, v); $('s-' + s.id + '-v').textContent = fmtSet(s, v); if (s.id === 'econOn' || s.id === 'gfxAuto') renderSettings(); else if (s.id === 'gfx') { const c = $('s-gfxAuto'); if (c && c.checked) { c.checked = false; $('s-gfxAuto-v').textContent = '끔'; const u = el.querySelector('#s-gfxup'); if (u) u.parentNode.remove(); } } }; });
    const up = el.querySelector('#s-gfxup'); if (up) up.onclick = () => { setValue(allItems().find(x => x.id === 'gfx'), app.settings.gfx + 1); renderSettings(); };
    perfBind(el);
    if (live && app.net) $('s-reset').disabled = true; $('s-reset').onclick = () => applySettings(RTS.defaultSettings(), false); $('s-close').onclick = toggleSettings;
    const un = el.querySelector('#s-unlock'); if (un) un.onclick = () => parentGate(() => { app.parentOK = true; renderSettings(); });
    const ps = el.querySelector('#s-psend'); if (ps) ps.onclick = () => psSend(); const gs = el.querySelector('#s-growshare'); if (gs) gs.onclick = () => growReport(); const pr = el.querySelector('#s-precv'); if (pr) pr.onclick = () => psRecvAsk();
    const lk = el.querySelector('#s-lock'); if (lk) lk.onclick = () => { app.parentOK = false; renderSettings(); };
    const cw = el.querySelector('#s-clearwrong'); if (cw) cw.onclick = () => { const p = campLoad(); p.learnWrong = []; campSave(p); renderSettings(); }; }
  function applySettings(vals, keepOther) { for (const s of RTS.SETTINGS.flatMap(g => g.items)) { if (keepOther && (s.client || s.startOnly)) continue; if (s.parent && (!app.parentOK || famSet())) continue; setValue(s, vals[s.id]); } renderSettings(); } // 보호자 잠금 항목은 잠금이 풀렸을 때만 되돌린다
  function toggleSettings() { app.setOpen = !app.setOpen; $('k-set').hidden = !app.setOpen; if (app.setOpen) renderSettings(); else { app.parentOK = false; app.exRows = null; updateSpeed(); } } // 설정을 닫으면 보호자 잠금이 다시 걸린다
  function togglePause(remote) { if (app.net && remote === undefined) { netSend({ t: 'pause', on: !app.paused }); } else if (remote !== undefined) { if (app.paused === remote) return; notice(remote ? '상대가 일시정지했습니다' : '상대가 게임을 재개했습니다'); } app.paused = !app.paused; $('k-paused').hidden = !app.paused; $('k-pause').textContent = app.paused ? '재개' : '정지'; }
  function updateSpeed() { $('k-speed').textContent = app.speed === 1 ? '1배속' : app.speed + '배속'; $('k-mute').textContent = muted ? '소리 켬' : '소리 끔'; $('k-paused').hidden = !app.paused; }
  $('k-setbtn').onclick = toggleSettings; $('k-setopen').onclick = toggleSettings; $('k-exbtn').onclick = toggleExchange; $('k-dipbtn').onclick = toggleDip; $('k-pause').onclick = () => togglePause(); $('k-speed').onclick = () => { if (app.net) { notice('둘이 대전은 1배속으로만 진행합니다'); return; } app.speed = app.speed === 1 ? 1.5 : app.speed === 1.5 ? 2 : 1; updateSpeed(); };
  $('k-mute').onclick = () => { unlock(); muted = !muted; store.set('mute', muted ? '1' : '0'); updateSpeed(); applyMusic(); };
  $('k-menu').onclick = () => app.toMenu(); $('k-tomenu').onclick = () => { if (app.outShown && app.G && !app.G.over) { $('k-end').hidden = true; return; } if (app.net && app.G && app.G.camp && app.G.over) { netToLobby(); return; } app.toMenu(); }; /* 전멸 후 관전 계속 */ $('k-again').onclick = () => { unlock(); if (app.G && app.G.camp) { const id = app.G.camp.id, M = RTS.campDef(id); campOpen(M && M.daily ? RTS.dailyToday(campLoad(), M.daily) : id); } else gameGate(() => app.start()); }; $('k-next').onclick = () => { unlock(); const id = app.G.camp.id, n = RTS.campNext(id); if (!n) return;
    if (app.learnAfter === id && RTS.campLearnPending(campLoad(), id)) { learnOpen({ title: RTS.campDef(id).title + ' · 다음 미션 열기', step: learnStepOf(id, campLoad().level), passText: '통과! 다음 미션으로', onPass: () => { campSave(RTS.campLearnDone(campLoad(), id)); app.learnAfter = null; campOpen(n.id); } }); return; }
    campOpen(n.id); }; $('k-campopen').onclick = () => { unlock(); app.campSeason = 's1'; campOpen(); }; $('k-homeback').onclick = () => app.home(); $('k-play').onclick = () => { unlock(); gameGate(() => { store.del('save'); app.start(); }); };
  $('k-netopen').onclick = () => { unlock(); gameGate(() => netOpen()); };
  $('k-rejoin').onclick = () => { unlock(); const r = loadResume(); if (r) netRejoin(r); else renderMenu(); };
  $('k-resume').onclick = () => { unlock(); if (store.get('save')) gameGate(() => { const s = store.get('save'); if (!s) { renderMenu(); return; } gameCount(); app.loadState(s); }); };
  $('k-idle').onclick = () => { if (app.idle && app.idle.length) { app.sel = app.idle.map(e => e.id); const u = app.idle[0]; centerOn(u.x, u.y); } };
  $('k-boxbtn').onclick = () => { app.boxTouch = !app.boxTouch; $('k-boxbtn').classList.toggle('on', app.boxTouch); };


  // ── 둘이 하기 연결: 방 만들기·참가, WebRTC(PeerJS) 메시지, 시작, 끊김과 재접속 → src/ui/app/net.js ──
  const {
    esc, myName, netOpen, netClose, netSend, netStatus, netHost, netJoin, lobbyOf, sendLobby, netBegin, loadResume, dropResume, doSync, awayHide, tryRejoin, netRejoin,
    netTick
  } = RTS.usePart(UI, 'net');
  // ── 캠페인: 미션 목록·브리핑·목표 창·대사·진행 저장(이 브라우저 + 진행 코드) ──
  // ── 캠페인 화면 ─────────────────────────────────────
  // 진행 기록은 이 브라우저의 localStorage 'camp2'. 진행 코드(KJH2-…)로 다른 기기에 옮긴다. 해금 규칙은 RTS.campStatus(src/engine/campaign.js)
  const campLoad = () => { try { const p = JSON.parse(store.get('camp2') || '{}'); return Object.assign({ done: {}, carry: {}, level: 'normal', fac: 'pioneers' }, p); } catch (e) { return { done: {}, carry: {}, level: 'normal', fac: 'pioneers' }; } };
  const campSave = p => store.set('camp2', JSON.stringify(p));
  const campCode = p => 'KJH2-' + btoa(unescape(encodeURIComponent(JSON.stringify({ done: p.done, carry: p.carry, level: p.level }))));
  const campParse = code => { try { const t = String(code).trim(); if (!t.startsWith('KJH2-')) return null; const p = JSON.parse(decodeURIComponent(escape(atob(t.slice(5))))); return p && typeof p.done === 'object' ? p : null; } catch (e) { return null; } };
  const campFmt = t => `${Math.floor(t / 1200)}분 ${Math.floor(t / 20) % 60}초`;
  const campLv = (M, lv) => { const L = RTS.campLevels(M); return L.includes(lv) ? lv : L[Math.min(1, L.length - 1)]; };
  const goalBrief = g => g.brief || (typeof g.text === 'function' ? '목표 달성' : g.text);
  // ── 학습 미션(src/data/learn.js) ── 맞히면 통과. 틀리면 설명을 보고 새 문제. 두 번 연속 틀리면 보기 둘을 지워 준다. 기록은 진행 기록의 learnStat
  // ── 개발자 모드(2026-12): 첫 화면 '개발자 모드' → 암호. 이 기기에서 모든 캠페인 미션·시즌·특별 작전 장이 열리고 학습 관문을 건너뛴다 ──
  //   암호는 Worker 비밀값 ADMIN_PW로 확인한다(코드에 암호·해시를 두지 않는다). 인터넷이 되어야 켤 수 있다. 맞으면 이 창이 열려 있는 동안 관리자 메뉴에 다시 묻지 않는다
  //   켠 날 0시가 지나면 저절로 꺼진다(2026-12-13): devMode에 켠 날짜(이 기기 시각, yyyy-mm-dd)를 넣고 오늘과 같을 때만 켜진 것으로 본다. 예전 값 '1'은 꺼진 것으로 본다
  const devToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const devOn = () => store.get('devMode') === devToday(); app.devOn = devOn;
  // 아이·부모 지정(2026-12, RTS.playRole): 마지막으로 받은 지정을 기기에 저장해 인터넷이 끊겨도 따른다
  const rolesNow = () => { const c = app.svc && app.svc.cache(), R = c && c.res && c.res.roles || null; if (!store.idm()) return R; const a = (store.meta() || {}).acct; return { idm: 1, me: a && a.sess ? a.role || '' : '', pw: !!(R && R.pw) }; }, playRole = id => RTS.playRole(rolesNow(), id || store.cur());
  const kidOn = () => playRole() === 'child', playFree = () => { const x = playRole(); return x === 'free' || (x !== 'child' && devOn()); }; // playFree: 놀이 시간·횟수를 세지 않는다
  const idOn = () => store.idm(), parentOn = () => idOn() && playRole() === 'free'; // 아이디 방식(2026-12-25): 로그인한 아이디가 부모인지
  app.playRole = playRole; let devWas = devOn();
  if (!RTS._devWrapped) { RTS._devWrapped = true; const st9 = RTS.campStatus; RTS.campStatus = function (p) { const s = st9(p); if (!(RTS._devOn && RTS._devOn())) return s;
      s.groupOpen = () => true; s.open = id => !!RTS.campDef(id); s.visible = () => true; s.duoOpen = s.hidOpen = s.deepOpen = true; s.hint = false;
      s.s2 = s.s2 || {}; for (const k of Object.keys(s.s2)) if (typeof s.s2[k] === 'boolean') s.s2[k] = true; Object.assign(s.s2, { open: true, proDone: true, mazeDone: true, arc1: true, arc2: true, arc3: true, end: true }); s.s3 = { open: true, spDone: true, proDone: true, soloDone: true, ironDone: true, swarmDone: true }; return s; }; }
  RTS._devOn = devOn;
  const learnOn = () => app.settings.learn !== false && !devOn(), learnLv = () => (app.settings.learnLevel === undefined ? 1 : app.settings.learnLevel);
  app.learnPass = {};
  // ── 학습 문제 창, 빛(성장 기록), 오늘의 마음 임무, 학습 성취도 카드, 로딩 학습 → src/ui/app/learn.js ──
  const {
    learnStepOf, learnTag, stopRead, learnOpen, growLoad, growToday, growBonus, heartNow, heartMount, heartRow, LQ, lqFrame, lqClose
  } = RTS.usePart(UI, 'learn');

  // ── 시즌 3 장치(2026-12-16, src/data/season3.js) ── 옛 기록판: 내 유닛이 닿으면 긴 지문 문제(통과하면 명령 s3act로 해독). 지휘관 결정: 고르기 창.
  //   둘 다 떠 있는 동안 게임 시간을 멈춘다(혼자 하기). 학습 미션을 끈 기기(개발자 모드 포함)는 기록판을 바로 해독한다. '나중에'를 누르면 10초 동안 다시 묻지 않는다
  const S3UI = { G: null, busy: false, snooze: {}, warned: {} };
  function s3Frame(G) { if (!RTS.S3 || !G || !G.camp || app.net) return; if (S3UI.G !== G) { if (S3UI.busy && S3UI.tab) { $('k-learn').hidden = true; app.lqHold = false; } Object.assign(S3UI, { G, busy: false, tab: false, snooze: {}, warned: {} }); const old = $('k-s3c'); if (old) old.remove(); }
    if (G.over || S3UI.busy || !$('k-learn').hidden || LQ.el) return; const list = RTS.S3.prompts(G); if (!list.length) return; const now = performance.now(), D = RTS.defs.entities;
    for (const q of list) { if (q.kind === 'choice') { s3Choice(q); return; }
      if ((S3UI.snooze[q.id] || 0) > now) continue;
      if (!G.ents.some(e => e.team === app.team && !e.dead && !e.inside && D[e.def].kind === 'unit' && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 <= q.r * q.r)) continue;
      if (!q.lit) { S3UI.snooze[q.id] = now + 8000; notice(`기록판 「${q.title}」이 잿빛에 덮여 있어요. 둘레를 빛 탑으로 먼저 밝혀요`, 'warn', 4500); continue; }
      s3Tablet(G, q); return; } }
  function s3Tablet(G, q) { if (!learnOn()) { send({ type: 's3act', kind: 'tab', id: q.id }); notice(`옛 기록판 「${q.title}」을 해독했습니다`, 'ok', 3000); return; }
    S3UI.busy = true; S3UI.tab = true; const st = learnStepOf(G.camp.id, G.camp.level);
    learnOpen({ title: `옛 기록판 「${q.title}」 해독 — 다 읽어야 기록이 열려요`, step: st, sub: Math.random() < .6 ? 'ko' : 'life', ask: { set: 1 }, hold: true, passText: '기록판 해독!',
      onPass: () => { S3UI.busy = S3UI.tab = false; if (app.G === G) send({ type: 's3act', kind: 'tab', id: q.id }); }, onClose: () => { S3UI.busy = S3UI.tab = false; S3UI.snooze[q.id] = performance.now() + 10000; } }); }
  function s3Choice(q) { S3UI.busy = true; app.lqHold = true; unlock(); const el = document.createElement('div'); el.className = 'k-lq k-s3c'; el.id = 'k-s3c';
    el.innerHTML = `<div class="lq-head"><b>⚑ ${esc(q.head || '지휘관 결정')}</b><span>견습 지휘관</span></div><p class="l-q">${esc(q.q)}</p><div class="s3-opts">${q.opts.map((t, i) => `<button class="k-opt" data-c="${i}"><b>${esc(t)}</b></button>`).join('')}</div><p class="k-small">${esc(q.note || '정답은 없어요. 고른 길에 끝까지 책임지면 돼요.')}</p>`;
    $('k-stage').appendChild(el); el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { send({ type: 's3act', kind: 'choice', ask: q.id, v: +b.dataset.c }); el.remove(); app.lqHold = false; S3UI.busy = false; app.sfx('research'); }); }
  app.s3Frame = s3Frame; // 검사용
  // ── 첫 화면(2026-12) ── 시작 화면(k-start) 안의 홈. 자유 전투를 누르면 예전 시작 패널(진영·전장·AI)로 바뀐다
  app.startView = 'home';
  // ── 특별 작전 「빛의 원정」(2026-12, src/engine/special.js·src/ui/special.js) ── 시즌 2를 다 깨면 첫 화면에 카드가 생긴다. 주소에 ?special=1을 붙여 열면 미리 볼 수 있다(이 기기에 기억)
  try { if (/[?&]special=1/.test(location.search)) store.set('spOpen', '1'); } catch (e) {}
  const spShown = st => !!(RTS.SpecialUI && ((st.s2 && st.s2.end) || store.get('spOpen') === '1' || devOn()));
  function spMake() { if (!app.sp) app.sp = RTS.SpecialUI(root.querySelector('.k-game') || root, {
      get: k => store.get(k), set: (k, v) => store.set(k, v), rank: () => RTS.growthRank(growLoad().light).i, gate: go => gameGate(go), count: () => gameCount(), played: s => app.played(s), learn: o => learnOpen(o), learnOn: () => learnOn(),
      sfx: k => { if (snd) snd.sfx(k); }, tone: (f, d) => { if (ac && !muted) tone(f, f * 1.002, d, 'triangle', .14); }, music: () => applyMusic(), notice: (t, k) => notice(t, k), unlock: () => unlock(), low: () => !!app.settings.lowSpec, dev: () => devOn(), onClose: () => renderMenu(), onS3: () => s3SpDone() }); }
  function spOpen() { spMake(); app.sp.open(); applyMusic(); }
  // 특별 작전 「광맥 깨기」(2026-12-20, 벽돌깨기 방식): 시즌 2가 열렸거나 개발자 모드면 첫 화면 시즌 1 카드 뒤에 카드
  const bkShown = st => !!(RTS.BrkUI && ((st.s2 && st.s2.open) || devOn()));
  function bkOpen() { if (!app.bk) app.bk = RTS.BrkUI(root.querySelector('.k-game') || root, {
      get: k => store.get(k), set: (k, v) => store.set(k, v), gate: go => gameGate(go), count: () => gameCount(), played: s => app.played(s), learn: o => learnOpen(o), learnOn: () => learnOn(),
      sfx: k => { if (snd) snd.sfx(k); }, tone: (f, d) => { if (ac && !muted) tone(f, f * 1.002, d, 'triangle', .14); }, music: () => applyMusic(), unlock: () => unlock(), low: () => !!app.settings.lowSpec, dev: () => devOn(), onClose: () => renderMenu() });
    app.bk.open(); applyMusic(); }
  // 시즌 3 첫 장면(2026-12-16): 특별 작전 마지막 장(포자군락 3장 「여왕의 옛 둥지」)을 다시 하고, 둥지 밑에서 「기억의 열쇠」를 찾는다 → 시즌 3 오프닝 → 프롤로그 「빛의 잠」
  function s3SpReplay() { const R = RTS.S3 && RTS.S3.replay; if (!R) return; gameGate(() => { gameCount(); $('k-camp').hidden = true; $('k-start').hidden = false; spMake(); app.sp.replay(R.fac, R.ch); applyMusic(); }); }
  function s3SpDone() { const p = campLoad(), R = RTS.S3.replay; if (!p.done[R.id]) p.done[R.id] = { best: 0, level: 'normal', sp: 1 }; campSave(p); showS2Intro(null, false, RTS.S3); }
  app.s3SpReplay = s3SpReplay; // 검사용
  // ── 튜토리얼 「첫 지휘 훈련」(2026-12, src/data/tutorial.js) ── 첫 화면 카드 → 지휘관 등록(프로필 이름·휘장) → 9단계 훈련. 처음 온 사람(깬 미션·빛·이름 없음)에게는 카드를 크게 보인다
  const TUT_AV = ['🦁', '🐯', '🦅', '🐺', '🐉', '🦊', '🐻', '🚀', '⚡', '🛡️', '⭐', '🔥'];
  const tutFresh = () => { const p = campLoad(), g = growLoad(); return !Object.keys(p.done || {}).length && !(g.light > 0) && !store.get('name'); };
  function tutCard(st) { if (!RTS.TUT_ID) return ''; const done = st.tut, big = !done && tutFresh();
    return `<button class="h-tut${big ? ' big' : ''}${done ? ' done' : ''}" id="h-tut"><span class="h-tico" aria-hidden="true">🎓</span><span><b>${big ? '처음이세요? 튜토리얼부터!' : '튜토리얼 · 첫 지휘 훈련'}</b><small>${done ? '완료 · 조작이 헷갈리면 다시 해 보세요' : '고르기·이동·공격·건설·생산을 9단계로 배워요. 지휘관 프로필도 여기서 만들어요'}</small></span><span class="h-sgo">${done ? '다시 하기 ▸' : '시작 ▸'}</span></button>`; }
  function tutOpen() { const cur = store.get('name') || '', used = !tutFresh(); let av = store.get('avatar') || TUT_AV[0], mode = used ? 'keep' : 'this';
    const draw = msg => { moveBox(`<div id="pf-box" class="tut-reg"><b>🎓 지휘관 등록</b><p class="k-small">튜토리얼을 시작하기 전에 지휘관 프로필을 정해요. 이름은 대장 한별이 불러 주고, 캠페인 기록·빛이 이 프로필에 쌓여요.</p>
      ${used ? `<div class="k-opts" style="flex-direction:column"><button class="k-opt${mode === 'keep' ? ' on' : ''}" data-tm="keep" style="text-align:left"><b>지금 프로필로 하기</b><span> ${esc(av)} ${esc(cur || '이름 없음')} · 기록은 그대로</span></button>${idOn() ? '' : `<button class="k-opt${mode === 'new' ? ' on' : ''}" data-tm="new" style="text-align:left"><b>새 프로필 만들기</b><span> 처음 하는 사람(동생·친구)을 위한 새 기록</span></button>`}</div>` : ''}
      ${mode === 'keep' ? '' : `<h3 style="margin:10px 0 4px">이름</h3><input class="k-in" id="tu-name" maxlength="8" autocomplete="off" placeholder="한글·영문·숫자 1~8자" value="${esc(mode === 'this' ? cur : '')}">`}
      <h3 style="margin:10px 0 4px">휘장</h3><div class="tu-av">${TUT_AV.map(a => `<button class="k-opt${a === av ? ' on' : ''}" data-av="${a}" aria-label="휘장 ${a}">${a}</button>`).join('')}</div>
      <p class="l-res no" id="pf-msg">${esc(msg || '')}</p><div class="k-go"><button class="k-primary" id="tu-go" style="font-size:17px;padding:10px 28px">등록하고 훈련 시작</button></div></div>`);
      document.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { mode = b.dataset.tm; draw(); });
      document.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { av = b.dataset.av; const n = Q('tu-name'), keep = n ? n.value : null; draw(); if (keep != null && Q('tu-name')) Q('tu-name').value = keep; });
      Q('tu-go').onclick = () => { if (liveGame() || app.net) return; if (mode !== 'keep') { const n = (Q('tu-name').value || '').trim();
          if (!RTS.profNameOk(n)) { draw('이름은 한글·영문·숫자 1~8자(띄어쓰기·기호 없이)로 지어 주세요'); return; }
          if (store.list().some(p => p.name === n && (mode === 'new' || p.id !== store.cur()))) { draw('이미 있는 이름입니다'); return; }
          if (mode === 'new') { const id = store.add(n); profSwitch(id); } else store.set('name', n); }
        store.set('avatar', av); moveClose(); renderMenu(); gameGate(() => campStart(RTS.TUT_ID)); }; };
    draw(); }
  // 조작 안내 상자: 튜토리얼 단계의 tip(터치/마우스 문구)과 반짝이는 버튼
  function renderCoach(G, M) { let el = $('k-coach'); const S = M && M.tut && !G.over ? M.stages[Math.max(0, G.camp.stage)] : null;
    if (!S || !S.tip) { if (el) el.hidden = true; document.querySelectorAll('.k-hl').forEach(b => b.classList.remove('k-hl')); return; }
    if (!el) { el = document.createElement('div'); el.id = 'k-coach'; el.className = 'k-coach'; $('k-stage').appendChild(el); el.onclick = e => { if (e.target.closest('[data-cc]')) { app.coachMin = !app.coachMin; app.coachSig = ''; } }; }
    const touch = tbTouch, sig = G.camp.stage + '|' + touch + '|' + !!app.coachMin;
    if (sig !== app.coachSig) { app.coachSig = sig; const n = G.camp.stage + 1, all = M.stages.length;
      el.innerHTML = `<div class="cc-head"><b>🎓 ${n}/${all} · ${esc(S.tip.title)}</b><button data-cc aria-label="안내 접기">${app.coachMin ? '펼치기' : '접기'}</button></div>${app.coachMin ? '' : `<p>${esc(touch ? S.tip.touch : S.tip.pc)}</p><div class="cc-bar"><i style="width:${Math.round((n - 1) / all * 100)}%"></i></div>`}`; }
    el.hidden = false;
    const hl = S.tip.hl || [], cards = document.querySelectorAll('#k-card .k-cmd');
    cards.forEach((b, i) => { const it = app.card && app.card[i]; b.classList.toggle('k-hl', !!(it && (hl.includes(it.def) || (hl.includes(it.key) && !it.def)))); });
    for (const h of hl) if (h[0] === '#') { const b = document.querySelector(h); if (b) b.classList.add('k-hl'); } }
  // 제목이 화면보다 넓으면 글자를 줄인다(2026-12-20: 갤럭시 S23 울트라 세로 화면에서 굵은 제목 글꼴 때문에 첫 화면이 오른쪽으로 잘림). 글꼴이 늦게 와도 다시 맞춘다
  function fitTitle(h) { if (!h) return; const go = () => { h.style.fontSize = ''; let fs = parseFloat(getComputedStyle(h).fontSize), n = 0; while (h.scrollWidth > h.clientWidth + 1 && fs > 18 && n++ < 30) { fs -= 2; h.style.fontSize = fs + 'px'; } };
    go(); requestAnimationFrame(go); try { document.fonts && document.fonts.ready.then(go); } catch (e) {} }
  window.addEventListener('resize', () => fitTitle(document.querySelector('.k-home .h-logo h1')));
  function renderHome() { const el = $('k-home'); if (!el) return; const sec = $('k-start'); sec.classList.toggle('home', app.startView === 'home'); if (app.startView !== 'home') return;
    const g = growLoad(), r = RTS.growthRank(g.light), tt = RTS.titleOf(r.i), S = RTS.STORY, st = RTS.campStatus(campLoad()), s2 = !!(st.s2 && st.s2.open), today = growToday().length, name = store.get('name') || '';
    try { document.title = tt.en; } catch (e) {}
    const pct = r.next ? Math.round((g.light - r.base) / (r.next - r.base) * 100) : 100, low = app.settings.lowSpec ? ' low' : '';
    const proxy = id => { const b = $(id); return b && !b.hidden; };
    const seasonCard = s => `<button class="h-season h-${s.id}" data-season="${s.id}"><span class="h-sno">SEASON ${s.no}</span><b>${esc(s.name)}</b><span class="h-sb">${esc(s.blurb)}</span><span class="h-sgo">이야기 시작 ▸</span></button>`;
    el.className = 'k-home' + low;
    el.innerHTML = `<div class="h-motes" aria-hidden="true">${Array.from({ length: app.settings.lowSpec ? 0 : 16 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${-(i * 1.7) % 11}s;animation-duration:${9 + (i % 5) * 2}s"></i>`).join('')}</div>
      <div class="h-wrap">
        <div class="h-logo"><span class="h-kicker">KJH WORLD · REAL-TIME STRATEGY</span><h1 class="h-t${tt.i}"><span class="h-gem" aria-hidden="true"></span>${esc(tt.en)}</h1><p>${RTS.LANG === 'en' ? '' : esc(tt.ko) + ' · '}${esc(S.tag)}</p>${tt.nextRank != null ? `<p class="h-tnext">「${esc(RTS.TITLES[tt.i + 1][2])}」까지 빛 ✦ ${RTS.GROWTH.ranks[tt.nextRank][0] - g.light}</p>` : ''}</div>
        <button class="h-rank" id="h-grow" title="${esc(S.growName)}"><span class="h-badge">${r.i + 1}</span><span class="h-rk"><b>${esc(name ? name + ' · ' : '')}${esc(r.name)}</b><span class="h-meter"><i style="width:${pct}%"></i></span><small>빛 ✦ ${g.light} (앎 ${g.know || 0} · 마음 ${g.heart || 0})${r.next ? ` · 다음 계급까지 ${r.next - g.light}` : ' · 최고 계급'}${today ? ` · 오늘 수련 ${today}개 확인` : ''}</small></span><span class="h-growgo">${esc(S.growName)} ▸</span></button>
        <div class="hm-box" id="h-heart" hidden></div>
        <div class="h-seasons">${dailyShown(st) ? dailyCard() : ''}${seasonCard(S.seasons[0])}${bkShown(st) ? `<button class="h-season h-sp h-dg h-bk" id="h-bk"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「광맥 깨기」</b><span class="h-sb">시즌 1과 2 사이. 빛 공을 튕겨 벽을 깨면 숨은 옛 벽화가 빛으로 드러난다. 모양이 변하는 빛 판으로 공을 받아 잿빛 굴착기를 멈춰라!</span><span class="h-sgo">출격 준비 ▸</span></button>` : ''}${s2 ? seasonCard(S.seasons[1]) : ''}${spShown(st) ? `<button class="h-season h-sp" id="h-sp"><span class="h-sno">SPECIAL OPERATION</span><b>특별 작전 「빛의 원정」</b><span class="h-sb">시즌 2와 3 사이. 견습 지휘관이 직접 나가 싸운다. 갇힌 동료를 구하고 지역의 잿빛 우두머리를 쓰러뜨려라. 손가락 하나로!</span><span class="h-sgo">출격 준비 ▸</span></button>` : ''}${st.s3 && st.s3.open && S.seasons[2] ? seasonCard(S.seasons[2]) : ''}</div>
        ${tutCard(st)}
        <div class="h-row"><button id="h-prof" title="프로필 바꾸기·온라인 저장">${esc(store.get('avatar') || '👤')} ${esc(name || '프로필')}${!idOn() && store.list().length > 1 ? ` (${store.list().length})` : ''}${profAcctTag()}</button>${parentOn() ? `<button class="${UI.reqSeen ? 'h-hot' : ''}" id="h-fam">👨‍👩‍👦 가족 관리${UI.reqSeen ? ' (요청 ' + UI.reqSeen + ')' : ''}</button>` : ''}${proxy('k-rejoin') ? `<button class="h-hot" data-px="k-rejoin">${esc($('k-rejoin').textContent)}</button>` : ''}${proxy('k-resume') ? '<button class="h-hot" data-px="k-resume">이어하기</button>' : ''}<button id="h-free">자유 전투</button><button data-px="k-netopen">둘이 하기</button><button data-px="k-setopen">설정</button>${idOn() ? '' : '<button data-px="k-moveopen">기기 옮기기</button>'}${proxy('k-install') ? '<button data-px="k-install">앱으로 설치</button>' : ''}</div>
        ${proxy('k-games') ? `<p class="h-note">${esc($('k-games').textContent)}</p>` : ''}${proxy('k-diag') ? `<p class="h-note warn">${esc($('k-diag').textContent)}</p>` : ''}
        <details class="h-story"><summary>이야기</summary>${S.intro.map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <p class="h-ver">${esc($('k-ver').textContent)}${devOn() ? '' : ' <button class="h-dev" id="h-dev">🛠 개발자 모드</button>'} <button class="h-dev" id="h-lang" lang="${RTS.LANG === 'en' ? 'ko' : 'en'}">🌐 ${RTS.LANG === 'en' ? RTS.LANG_KO : 'English'}</button></p>
        ${devOn() ? `<section class="h-devbox"><h3>🛠 개발자 모드 <small>켜짐</small></h3><p class="h-devon">모든 미션·시즌·특별 작전 장이 열려 있고 학습 문제를 건너뜁니다. ${kidOn() ? '이 기기(프로필)는 아이로 지정되어 놀이 시간·횟수 제한이 그대로 걸립니다' : '놀이 시간·횟수 제한도 이 기기에서는 걸리지 않습니다'}</p><div class="h-devbtns"><button class="h-dev" id="h-devs">📶 접속 기기</button><button class="h-dev" id="h-perf">📋 성능 보고서${UI.perfNew ? ' (' + UI.perfNew + ')' : ''}</button><button class="h-dev" id="h-idm">🪪 아이디 방식 ${idOn() ? '켜짐' : '꺼짐'}</button>${idOn() ? '' : '<button class="h-dev" id="h-role">👨‍👦 아이·부모 지정</button>'}<button class="h-dev" id="h-rmt">📱 원격 보호자${UI.reqSeen ? ' (' + UI.reqSeen + ')' : ''}</button><button class="h-dev" id="h-ppw">🔑 부모님 암호</button><button class="h-dev" id="h-svc">⛔ 서비스 중단·재개</button><button class="h-dev" id="h-dev">개발자 모드 끄기</button></div></section>` : ''}</div>`;
    el.querySelectorAll('[data-season]').forEach(b => b.onclick = () => { unlock(); app.campSeason = b.dataset.season; campOpen(); });
    el.querySelectorAll('[data-px]').forEach(b => b.onclick = () => { unlock(); $(b.dataset.px).click(); });
    el.querySelector('#h-free').onclick = () => { unlock(); app.startView = 'free'; renderMenu(); };
    fitTitle(el.querySelector('.h-logo h1'));
    heartMount(el.querySelector('#h-heart')); const dyb = el.querySelector('#h-daily'); if (dyb) dyb.onclick = () => { unlock(); campOpen(RTS.dailyToday(campLoad(), dayKey(Date.now()))); };
    const spb = el.querySelector('#h-sp'); if (spb) spb.onclick = () => { unlock(); spOpen(); };
    const bkb = el.querySelector('#h-bk'); if (bkb) bkb.onclick = () => { unlock(); bkOpen(); };
    const tub = el.querySelector('#h-tut'); if (tub) tub.onclick = () => { unlock(); tutOpen(); };
    el.querySelector('#h-grow').onclick = () => { unlock(); growOpen(); }; el.querySelector('#h-prof').onclick = () => { unlock(); profOpen(); };
    el.querySelector('#h-lang').onclick = () => { const to = RTS.LANG === 'en' ? 'ko' : 'en'; try { localStorage.setItem('kjh-rts:lang', to); } catch (e) {} location.replace((to === 'en' ? 'en.html' : './index.html') + location.search); }; // 고른 언어는 이 브라우저에 남는다. 고르지 않으면 기기 언어(build.js 머리 스크립트)
    el.querySelector('#h-dev').onclick = () => { unlock(); if (devOn()) { store.set('devMode', '0'); devWas = false; UI.adminPw = ''; notice('개발자 모드를 껐습니다', 'ok'); renderMenu(); } else devAsk(); };
    const dvb = el.querySelector('#h-devs'); if (dvb) dvb.onclick = () => { unlock(); devListOpen(); };
    const pfb = el.querySelector('#h-perf'); if (pfb) pfb.onclick = () => { unlock(); perfListOpen(); };
    const svb = el.querySelector('#h-svc'); if (svb) svb.onclick = () => { unlock(); svcAdmin(); };
    const ppb = el.querySelector('#h-ppw'); if (ppb) ppb.onclick = () => { unlock(); parentPwOpen(); };
    const idb = el.querySelector('#h-idm'); if (idb) idb.onclick = () => { unlock(); idmOpen(); }; const fmb = el.querySelector('#h-fam'); if (fmb) fmb.onclick = () => { unlock(); famOpen(); };
    const rob = el.querySelector('#h-role'); if (rob) rob.onclick = () => { unlock(); roleOpen(); };
    const rmb = el.querySelector('#h-rmt'); if (rmb) rmb.onclick = () => { unlock(); remoteOpen(); }; }
  function devAsk() { const box = document.createElement('div'); box.className = 'k-dev'; box.innerHTML = `<div class="k-devbox"><h3>🛠 개발자 모드</h3><p>시험용으로 모든 캠페인 미션·시즌·특별 작전 장을 열고, 학습 문제를 건너뜁니다. 이 기기에만 적용됩니다.</p>
      <input type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="암호"><p class="k-deverr" hidden>암호가 맞지 않습니다</p><div class="k-go"><button class="k-primary" data-d="ok">켜기</button><button data-d="no">취소</button></div></div>`;
    $('k-start').appendChild(box); const inp = box.querySelector('input'); inp.focus();
    const err = box.querySelector('.k-deverr'), btn = box.querySelector('[data-d="ok"]');
    const ok = async () => { const pw = inp.value.trim(); if (!pw || btn.disabled) return; btn.disabled = true; err.hidden = false; err.textContent = '서버에서 확인하는 중…';
      const r = await app.svc.adminCheck(pw, true); btn.disabled = false;
      if (r.status === 'ok') { UI.adminPw = pw; store.set('devMode', devToday()); devWas = true; box.remove(); notice('개발자 모드를 켰습니다. 오늘 밤 0시에 저절로 꺼집니다', 'ok'); renderMenu(); svcRun(); return; }
      err.textContent = adminErr(r); inp.value = ''; inp.focus(); };
    box.querySelector('[data-d="ok"]').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); }; box.querySelector('[data-d="no"]').onclick = () => box.remove(); }
  // ── 프로필·온라인 저장, 서비스 중단, 원격 보호자, 아이·부모 지정, 아이디·가족 관리 → src/ui/app/account.js ──
  const {
    profAcctTag, adminErr, svcRun, parentPwOpen, svcAdmin, roleOpen, devListOpen, remoteOpen, devTimer, svcTimer, svcVis, svcOnline, profSwitch, profOpen, famSet, famOpen,
    idmOpen, pushTimer
  } = RTS.usePart(UI, 'account');
  app.home = () => { app.startView = 'home'; renderMenu(); };

  // ── 마음의 빛 수련 화면, 보호자 확인(계산 문제·부모님 암호), 설정 화면의 보호자 묶음 → src/ui/app/guard.js ──
  const {
    growOpen, growReport, parentGate, parentBar, learnStatText
  } = RTS.usePart(UI, 'guard');
  function campOpen(brief) { $('k-start').hidden = true; $('k-end').hidden = true; $('k-camp').hidden = false; renderCamp(brief || null); }
  // 도전 단계(2026-12-26): 설정에서 끄면 0. 별: 진행 기록 done[id].st(비트), 예전에 깬 미션은 별 1개
  const chalNow = p => app.settings.chal === false ? 0 : RTS.chalOf(p), starOf = r => r && !r.sp ? (r.st || 0) | 1 | (r.hard ? 2 : 0) : 0, starHtml = b => `<span class="c-star">${RTS.CAMP_STARS.map(s => b & s[0] ? '★' : '<s>☆</s>').join('')}</span>`, chalTxt = c => (c > 0 ? '+' : '') + c;
  const starSum = p => { let n = 0, m = 0; for (const M of RTS.campAll()) if (!M.tut && p.done[M.id]) { n += RTS.starN(starOf(p.done[M.id])); m += 3; } return [n, m]; };
  const chalInfo = c => `적 부대 ${c ? `${c > 0 ? '+' : ''}${Math.round(c * RTS.CHAL.k * 100)}%` : '기본'} · 적 AI 성능 ${c ? `${c > 0 ? '+' : ''}${Math.round(c * RTS.CHAL.boost * 100)}%` : '기본'}`;
  // 오늘의 작전(2026-12-26, src/data/daily.js): 날마다 하나. 네 번 지면 보통으로. 도전 단계와는 따로 센다
  const DAILY_STARS = [[1, '승리', '작전 성공'], [2, '정면 돌파', '난이도를 낮추지 않고 성공'], [4, '부대 지키기', '잃은 수가 처치한 수의 절반 이하로 성공']], dailyShown = st => st.soloDone > 0 || devOn();
  const dailyInfo = (M, p) => { const r = RTS.dailyRec(p, M.daily), left = RTS.DAILY.ease - r.f; return `<p class="k-sub"><b>${esc(M.lvName)}</b>${M.eased ? ` <small>(원래 ${esc(M.hardName)} — ${RTS.DAILY.ease}번 도전해서 낮췄어요)</small>` : ''}</p><p class="k-sub k-small">${r.w ? '오늘 작전은 이미 성공했어요. 별을 더 모으려면 다시 할 수 있어요.' : r.f ? `오늘 ${r.f}번 도전했어요.${M.canEase && !M.eased ? ` ${left}번 더 지면 보통으로 낮아져요.` : ''}` : '첫 도전! 지도와 조건은 오늘 하루 똑같아요. 지면 작전을 바꿔서 다시 해 보세요.'}</p>
        <h2>별 ${starHtml(r.st || 0)}</h2><ul class="c-goals">${DAILY_STARS.map(s => `<li>${(r.st || 0) & s[0] ? '★' : '☆'} <b>${s[1]}</b> · ${s[2]}</li>`).join('')}</ul>`; };
  const dailyMedal = s => `성공 ${s.n}일${s.streak > 1 ? ` · 🔥 ${s.streak}일 연속` : ''}${s.medal ? ` · 🎖 ${s.medal[1]}` : ''}${s.next ? ` · 다음 훈장까지 ${s.next[0] - s.n}일` : ''}`;
  function dailyCard() { const p = campLoad(), day = dayKey(Date.now()), M = RTS.campDef(RTS.dailyToday(p, day)), r = RTS.dailyRec(p, day);
    return `<button class="h-season h-daily" id="h-daily"><span class="h-sno">오늘의 작전 · ${esc(M.title.split(' · ')[0])}</span><b>${esc(M.mix)}</b><span class="h-sb">${esc(M.field)} · ${esc(RTS.defs.factions[M.faction].name)} · ${esc(M.lvName)} · 「${esc(M.twistName)}」<br>${esc(dailyMedal(RTS.dailyStat(p, day)))}</span><span class="h-sgo">${r.w ? `${starHtml(r.st || 1)} 오늘 성공! 내일 새 작전` : r.f ? `${r.f}번 도전 · 다시 출격 ▸` : '출격 준비 ▸'}</span></button>`; }
  function dailyFinish(G, M, win, m, s) { const p = campLoad(), d0 = RTS.dailyStat(p, M.daily).medal, got = RTS.campStars(G, 0), s0 = RTS.dailyRec(p, M.daily).st || 0, x = RTS.dailyRecord(p, M.id, win, G.tick, got); campSave(p); const D = RTS.dailyStat(p, M.daily), T = G.teams[0].stats, rows = [];
    const hr = heartRow(); if (win) { rows.push(`${starHtml(got)} ${DAILY_STARS.map(z => `${got & z[0] ? '★' : '☆'} ${z[1]}`).join(' · ')}${got & ~s0 ? ` — <b>새 별 ${RTS.starN(got & ~s0)}개!</b>` : ''}<br><small>처치 ${T.kills} · 손실 ${T.lost}</small>`, esc(dailyMedal(D))); if (x.first && D.medal && (!d0 || d0[0] !== D.medal[0])) rows.unshift(`<b>🎖 새 훈장 「${esc(D.medal[1])}」</b>`); rows.push('내일은 새로운 작전이 열려요.'); }
    else { const f = x.r.f, eased = !x.r.w && M.canEase && f >= RTS.DAILY.ease; rows.push(x.r.w ? '오늘 작전은 이미 성공했어요. 별은 그대로예요.' : !M.canEase || M.eased ? `오늘 ${f}번 도전. 난이도는 보통이에요. 작전을 바꿔 다시 해 봐요!` : eased ? `<b>${f}번 도전했어요. 이제 난이도가 보통으로 낮아져요.</b>` : `오늘 ${f}번 도전. ${RTS.DAILY.ease - f}번 더 지면 보통으로 낮아져요.`); }
    $('k-endt').textContent = win ? '작전 성공' : '작전 실패'; $('k-ends').textContent = `오늘의 작전 · ${m}분 ${s}초 · ${M.lvName}${!win && G.camp.result && G.camp.result.why ? ' · ' + G.camp.result.why : ''}`; $('k-stats').innerHTML = `<tbody>${rows.map(z => `<tr><td>${z}</td></tr>`).join('')}${hr}</tbody>`;
    $('k-next').hidden = true; app.learnAfter = null; $('k-again').hidden = false; $('k-again').textContent = win ? '다시 하기' : '다시 도전'; $('k-tomenu').textContent = '메뉴로';
    const t0 = performance.now(), show = () => { if (app.G !== G) return; if (app.storyT && performance.now() - t0 < 25000) { setTimeout(show, 500); return; } $('k-end').hidden = false; }; setTimeout(show, 1500); }
  function renderCamp(brief) { const el = $('k-campp'), p = campLoad(), st = RTS.campStatus(p), d = RTS.defs;
    if (brief) { const M = RTS.campDef(brief), g = RTS.campGroup(M.group), lv = campLv(M, p.level), L = RTS.campLevels(M), open = M.daily ? true : st.open(brief), two = M.players === 2;
      const gate = learnOn() && open && RTS.learnGate(M) === 'before' && !app.learnPass[brief], pend = RTS.campLearnPending(p, brief) && learnOn(); // 출발 전 학습 관문 / 성공 뒤 남은 관문
      el.innerHTML = `<h1${M.daily ? ' style="font-size:clamp(26px,5vw,38px)"' : ''}>${esc(M.title)}</h1><p class="k-sub">${esc(g.name)}</p><div class="c-brief">${M.brief.map(x => `<p>${esc(x)}</p>`).join('')}</div>
        ${pend ? `<div class="c-learn"><b>학습 미션이 남았습니다</b><p>이 미션은 성공했어요. 학습 미션을 통과하면 다음 미션이 열립니다.</p><button class="k-primary" id="c-learn2">학습 미션 풀기</button></div>` : ''}
        <h2>목표</h2>${gate ? `<div class="c-learn"><b>학습 미션을 통과하면 목표가 보이고 출발할 수 있어요</b><p>수학·국어·통합교과 중 한 문제 (${esc(learnTag(brief, lv))})</p><button class="k-primary" id="c-learn">학습 미션 풀기</button></div>` : `<ul class="c-goals">${M.stages.map((s, k) => `<li>${k === 0 ? '' : '그다음 · '}${s.goals.map(x => esc(goalBrief(x))).join(', ')}</li>`).join('')}</ul>`}${!gate && learnOn() && RTS.learnGate(M) === 'after' && !RTS.campLearnPending(p, brief) && !p.done[brief] ? '<p class="k-sub k-small">이 미션은 성공한 뒤 학습 미션을 풀면 다음 미션이 열립니다.</p>' : ''}
        <h2>난이도</h2>${L.length > 1 ? `<div class="k-opts k-three" id="c-lv">${L.map(k => `<button class="k-opt${lv === k ? ' on' : ''}" data-v="${k}"><b>${RTS.CAMP_LEVELS[k].name}</b><span>적 ${esc(d.difficulties[RTS.chalAi(RTS.CAMP_LEVELS[k].ai, M.tut ? 0 : chalNow(p))].name)} AI</span></button>`).join('')}</div>` : M.daily ? dailyInfo(M, p) : `<p class="k-sub">${RTS.CAMP_LEVELS[L[0]].name} (고정)</p>`}
        ${M.tut || M.daily ? '' : `<h2>도전 단계 ${chalTxt(chalNow(p))} <small>/ 최고 ${RTS.CHAL.max}</small></h2><p class="k-sub">${chalInfo(chalNow(p))}${app.settings.chal === false ? ' · 자동 조절 꺼짐' : ' · 이기면 한 단계 오르고, 지면 한 단계 내려가요'}</p><h2>별 ${starHtml(starOf(p.done[brief]))}</h2><ul class="c-goals">${RTS.CAMP_STARS.map(s => `<li>${starOf(p.done[brief]) & s[0] ? '★' : '☆'} <b>${s[1]}</b> · ${s[2]}</li>`).join('')}</ul>`}
        ${two ? `<h2>내 진영 (1인으로 할 때 · 동료와 적은 남은 진영)</h2><div class="k-opts k-three" id="c-fac">${Object.values(d.factions).map(f => `<button class="k-opt${p.fac === f.id ? ' on' : ''}" data-v="${f.id}"><b>${esc(f.name)}</b></button>`).join('')}</div>` : ''}
        ${two ? `<p class="k-sub k-small">여기서 출발하면 AI 동료와 함께 혼자 합니다. 둘이 하려면 두 기기에서 <b>둘이 하기</b> → 방식 <b>캠페인</b>에서 고릅니다.</p>` : ''}
        <div class="k-go">${open && !gate ? `<button class="k-primary" id="c-go">${two ? '1인으로 출발 (AI 동료)' : '출발'}</button>` : ''}<button id="c-back">${M.daily ? '첫 화면' : '목록'}</button></div>`;
      el.querySelectorAll('#c-lv button').forEach(b => { b.onclick = () => { const q = campLoad(); q.level = b.dataset.v; campSave(q); renderCamp(brief); }; });
      el.querySelectorAll('#c-fac button').forEach(b => { b.onclick = () => { const q = campLoad(); q.fac = b.dataset.v; campSave(q); renderCamp(brief); }; });
      const go = el.querySelector('#c-go'); if (go) go.onclick = () => gameGate(() => campStart(brief)); el.querySelector('#c-back').onclick = () => { if (M.daily) { $('k-camp').hidden = true; $('k-start').hidden = false; app.home(); } else renderCamp(null); };
      const lb = el.querySelector('#c-learn'); if (lb) lb.onclick = () => learnOpen({ title: M.title + ' · ' + RTS.STORY.gateBefore, step: learnStepOf(brief, lv), passText: '통과! 목표 보기', onPass: () => { app.learnPass[brief] = true; if (M.daily) app.learnPass[RTS.dailyId(M.daily, true)] = true; /* 난이도를 낮춰도 같은 날은 다시 안 푼다 */ renderCamp(brief); } });
      const lb2 = el.querySelector('#c-learn2'); if (lb2) lb2.onclick = () => learnOpen({ title: M.title + ' · ' + RTS.STORY.gateAfter, step: learnStepOf(brief, lv), passText: '통과! 다음 미션 열기', onPass: () => { campSave(RTS.campLearnDone(campLoad(), brief)); const n = RTS.campNext(brief); notice('다음 미션이 열렸습니다', 'ok'); renderCamp(n && RTS.campStatus(campLoad()).open(n.id) ? n.id : null); } }); return; }
    const item = (M, ok) => { const r = p.done[M.id]; return `<button class="c-m${ok ? '' : ' lock'}" data-id="${M.id}" ${ok ? '' : 'disabled'}><b>${esc(M.title)}${r && !M.tut ? ' ' + starHtml(starOf(r)) : ''}</b><span>${r && r.learn === false && learnOn() ? '<em class="c-pend">학습 미션 남음 · 눌러서 풀기</em> · ' : ''}${r ? `완료 · 최고 ${campFmt(r.best)} (${esc((RTS.CAMP_LEVELS[r.level] || {}).name || '')}${r.hard && r.level !== 'hard' ? ', 어려움도 깸' : ''})` : ok ? esc(M.brief[0]) : '앞 미션을 깨면 열립니다'}</span></button>`; };
    let h = `<h1>캠페인 · ${esc(RTS.CAMPAIGN.name)}</h1><p class="k-sub">진영마다 5장. 한 진영을 끝까지 깨면 2인 캠페인 「연합 전선」이 열립니다(혼자면 AI 동료와 함께).${learnOn() ? ` 미션마다 학습 미션 하나(${esc(RTS.LEARN_LEVELS[learnLv()])}, 설정에서 바꿈).` : ''}</p>${learnStatText() ? `<p class="k-sub k-small">${esc(learnStatText())}</p>` : ''}`;
    let s2h = false;
    const season = app.campSeason || 's1';
    if (season === 's2') h = `<h1>${esc(RTS.S2.title)}</h1><p class="k-sub">시즌 2 · ${esc(RTS.S2.sub)}. 세 진영의 새 이야기: 1인 진영별 5장 → 2인 연합 전선 5장 → 1부 「불의 산」 → 2부 「바다의 노래」 → 3부 「첫 빛」(최종장). 지도자(한별·벨카·세라)가 쓰러지면 실패합니다.${learnOn() ? ` 미션마다 학습 미션 하나(${esc(RTS.LEARN_LEVELS[learnLv()])}).` : ''}</p>${learnStatText() ? `<p class="k-sub k-small">${esc(learnStatText())}</p>` : ''}${st.s2 && st.s2.proDone ? `<div class="k-go" style="justify-content:flex-start"><button id="c-s2intro">시즌2 오프닝 다시 보기</button>${st.s2.end ? '<button id="c-s2end">시즌2 엔딩 다시 보기</button>' : ''}</div>` : ''}`;
    else h = h.replace(`<h1>캠페인 · ${esc(RTS.CAMPAIGN.name)}</h1>`, `<h1>시즌 1 · ${esc(RTS.CAMPAIGN.name)}</h1>`);
    if (season === 's2' || season === 's3') s2h = true;
    if (season === 's3') h = `<h1>${esc(RTS.S3.title)}</h1><p class="k-sub">시즌 3 · ${esc(RTS.S3.sub)}. 한별이 빛의 잠에 들고, 견습 지휘관이 직접 지휘한다. 빛 탑(일꾼 → 건설 → Q)으로 잿빛 웅덩이를 밝혀 땅을 되살리고, 옛 기록판을 해독하라. 프롤로그 → 개척단 「첫 지휘」 → 철갑회 「약속의 기억」·포자군락 「노래의 기억」(순서 자유) → 둘이 하는 「지워진 하루」 → 본편 「빛이 뿌리내린 날」(하얀 안개) 순서로 이어진다.${learnOn() ? ` 미션마다 학습 미션 하나(${esc(RTS.LEARN_LEVELS[learnLv()])}).` : ''}</p>${learnStatText() ? `<p class="k-sub k-small">${esc(learnStatText())}</p>` : ''}${st.s3 && st.s3.spDone ? '<div class="k-go" style="justify-content:flex-start"><button id="c-s3intro">시즌3 오프닝 다시 보기</button></div>' : ''}`
      + `<h2>시작 · 단서를 찾아서</h2><div class="c-list"><button class="c-m" id="c-s3sp"><b>${esc(RTS.S3.replay.title)}</b><span>${p.done[RTS.S3.replay.id] ? '완료 · 둥지 밑에서 「기억의 열쇠」를 찾았다 · 눌러서 다시 하기' : '시즌 3은 여기서 시작한다. 특별 작전의 마지막 장을 다시 하고, 둥지 밑에 잠든 단서를 찾아라.'}</span></button></div>`;
    { const [n, m] = starSum(p); if (m) h += `<p class="k-sub"><span class="c-star">★</span> 깬 미션에서 모은 별 ${n}/${m} · 도전 단계 ${chalTxt(chalNow(p))}</p>`; }
    for (const g of RTS.CAMPAIGN.groups) {
      if ((g.s3 ? 's3' : g.s2 ? 's2' : 's1') !== season) continue;
      if (g.s2 && !s2h && st.visible(g)) { s2h = true; h += `<h1 class="c-s2" style="margin-top:28px;font-size:30px;line-height:1.25;background:linear-gradient(90deg,#ffe08a,#7fe0a0);-webkit-background-clip:text;background-clip:text;color:transparent">${esc(RTS.S2.title)} · ${esc(RTS.S2.sub)}</h1><p class="k-sub">세 진영의 새 이야기. 1편 최종장을 깨서 열렸습니다. 시즌2에서는 지도자(한별·벨카·세라)가 쓰러지면 실패합니다.</p>${st.s2 && st.s2.proDone ? `<div class="k-go" style="justify-content:flex-start"><button id="c-s2intro">시즌2 오프닝 다시 보기</button>${st.s2.end ? '<button id="c-s2end">시즌2 엔딩 다시 보기</button>' : ''}</div>` : ''}`; }
      if (g.kind === 'hidden' && st.hint && !st.hidOpen) { h += `<h2>？？？</h2><p class="k-sub c-hint">2인 캠페인 마지막 장 끝에서 누군가 속삭였다. "…아직 부족하다." — 가장 어려운 길로 끝까지 가 보자.</p>`; continue; }
      if (!st.visible(g)) continue;
      const gOpen = st.groupOpen(g);
      h += `<h2>${esc(g.name)}${(g.kind !== 'solo' && !g.s2 && !g.s3) || g.kind === 's2duo' || g.kind === 's3duo' ? ' <small>(1인·2인)</small>' : ''}</h2>`;
      if (!gOpen) { h += `<p class="k-sub k-small">${g.kind === 's2maze' || g.kind === 's2solo' || g.kind === 's3solo' ? '프롤로그를 깨면 열립니다' : g.kind === 's3fac' ? '개척단 「첫 지휘」 5장을 깨면 열립니다' : g.kind === 's3duo' ? '철갑회 「약속의 기억」 또는 포자군락 「노래의 기억」 5장을 깨면 열립니다' : g.kind === 's3main' ? '2인 「지워진 하루」 5장을 깨면 열립니다' : g.kind === 's2duo' ? '시즌2 1인 이야기(개척단·철갑회·포자군락) 중 하나를 5장까지 깨면 열립니다' : g.kind === 's2arc1' ? '2인 「원시 지구 연합 전선」 5장을 깨면 열립니다' : g.kind === 's2arc2' ? '1부 「불의 산」 5장을 깨면 열립니다' : g.kind === 's2arc3' ? '2부 「바다의 노래」 5장을 깨면 열립니다' : g.kind === 'duo' ? (RTS.CAMP_RULES.duoNeed === 'all' ? '세 진영의 5장을 모두 깨면 열립니다' : '아무 진영이나 5장까지 깨면 열립니다') : '잠겨 있습니다'}</p>`; continue; }
      h += `<div class="c-list">${g.missions.map(M => item(M, st.open(M.id))).join('')}</div>`; }
    h += `<details class="c-code"><summary>진행 코드 (다른 기기로 옮기기)</summary><p class="k-sub k-small">진행 상황은 이 브라우저에 저장됩니다. 다른 기기에서 이어 하려면 아래 코드를 복사해 그 기기에 붙여 넣으세요. 2인 미션은 함께 한 두 기기 모두에 기록됩니다.</p>
        <textarea class="k-in" id="c-code" rows="2" readonly>${esc(campCode(p))}</textarea><div class="k-netjoin"><input class="k-in" id="c-in" placeholder="받은 진행 코드 붙여 넣기" autocomplete="off"><button id="c-load">불러오기</button></div></details>
      <div class="k-go"><button id="c-menu">첫 화면</button></div>`;
    el.innerHTML = h;
    el.querySelectorAll('.c-m').forEach(b => { b.onclick = () => renderCamp(b.dataset.id); });
    const s2b = el.querySelector('#c-s2intro'); if (s2b) s2b.onclick = () => showS2Intro(null); const s3b = el.querySelector('#c-s3intro'); if (s3b) s3b.onclick = () => showS2Intro(null, true, RTS.S3); const s3s = el.querySelector('#c-s3sp'); if (s3s) s3s.onclick = () => { unlock(); s3SpReplay(); }; const s2e = el.querySelector('#c-s2end'); if (s2e) s2e.onclick = () => showS2Intro(null, true, RTS.S2END);
    el.querySelector('#c-code').onfocus = e => e.target.select();
    el.querySelector('#c-load').onclick = () => { const q = campParse(el.querySelector('#c-in').value); if (!q) { notice('진행 코드가 올바르지 않습니다', 'warn'); return; } campSave(Object.assign(campLoad(), q)); notice('진행 상황을 불러왔습니다', 'ok'); renderCamp(null); };
    el.querySelector('#c-menu').onclick = () => { $('k-camp').hidden = true; $('k-start').hidden = false; app.home(); }; }
  app.campStart = id => campStart(id); app.openCamp = id => { $('k-start').hidden = true; $('k-camp').hidden = false; renderCamp(id || null); }; // 검사·바로가기용
  function campStart(id) { gameCount(); const p = campLoad(), M = RTS.campDef(id); app.demo = false; app.team = 0; app.speed = 1; app.paused = false; $('k-camp').hidden = true;
    const G = RTS.createGame(RTS.campGameOpts(id, campLv(M, p.level), M.daily ? M.seed : Date.now() % 100000, RTS.econSettings(app.settings, 'std'), p.carry, Object.assign({ chal: M.daily ? M.chal : chalNow(p) }, M.players === 2 ? { factions: [p.fac] } : {})));
    if (M.tut && G.camp) G.camp.flags.nm = store.get('name') || '견습 지휘관'; // 튜토리얼 대사가 부르는 이름(게임 상태라 이어하기에도 남는다)
    if (M.light && G.camp && M.players !== 2) { const r = RTS.growthRank(growLoad().light); G.camp.flags.light = { i: r.i, name: r.name }; } // 최종장 빛 기둥: 견습 지휘관 계급만큼 빨리 밝혀진다(게임 상태에 넣어 저장·이어하기에도 남는다)
    const bonus = growBonus(); if (bonus.ore && G.teams[0]) { G.teams[0].res.ore += bonus.ore; G.teams[0].res.gas += bonus.gas; } // 본부 보급: 오늘 부모님이 확인한 마음의 빛 수련(혼자 하는 캠페인만)
    const hg = growLoad(), hh = heartNow(hg), hm = !M.tut && hh.done && RTS.growMission(hh.done), u0 = hm && (G.ents.find(e => e.team === 0 && !e.dead && RTS.defs.entities[e.def].kind === 'unit' && !RTS.defs.entities[e.def].gather) || RTS.camp.hq(G, 0)); // 마음 임무를 해낸 날: 지원병
    if (u0) for (const i of RTS.camp.spawnAt(G, 0, RTS.camp.army(G.teams[0].faction, 1, RTS.HEART.troops), u0.x + 2, u0.y + 2)) { const u = G.byId[i]; u.rank = 1; u.hp = RTS.stat(G, u, 'hp'); }
    showGame(G); if (u0) setTimeout(() => { if (app.G === G) storyPush({ who: RTS.GROWTH.cats[hm.cat].lead, text: `「${hm.name}」, 해냈구나! 네 마음의 빛을 보고 지원병이 함께 왔다.` }); }, 400); if (bonus.ore) notice(`본부 보급: 오늘의 마음의 빛 수련으로 광석 +${bonus.ore} · 에테르 +${bonus.gas}`, 'ok', 5000); }
  // 미션이 끝났을 때: 이긴 경우 기록·이어지는 값 저장, 새로 열린 것 알림. 둘이 하기면 두 기기 모두 자기 브라우저에 기록한다
  function campFinish(G, m, s) { const C = G.camp, M = RTS.campDef(C.id), win = !!(C.result && C.result.win), next = RTS.campNext(C.id), net = !!app.net;
    store.del('save'); let news = []; if (music) music.sting(win ? 'win' : 'lose'); if (M.daily) { dailyFinish(G, M, win, m, s); return; }
    const later = win && learnOn() && !net && RTS.learnGate(M) === 'after';
    let starGot = 0, starNew = 0, chalMsg = '';
    if (!M.tut && app.settings.chal !== false) { const p = campLoad(), c0 = RTS.chalOf(p); p.chal = RTS.chalAfter(p, win); campSave(p); chalMsg = p.chal === c0 ? `도전 단계 ${chalTxt(c0)} 그대로${win ? ' (최고 단계!)' : ''}` : win ? `⚔ 도전 단계 ${chalTxt(c0)} → ${chalTxt(p.chal)}: 다음 적은 더 강해요` : `도전 단계 ${chalTxt(c0)} → ${chalTxt(p.chal)}: 다음에는 조금 쉬워져요. 다시 도전!`; }
    if (win) { const p = campLoad(), before = RTS.campStatus(p); { const s0 = starOf(p.done[C.id]), got = M.tut ? 0 : RTS.campStars(G, app.team); RTS.campRecord(p, C.id, C.level, G.tick, later, got); starGot = got; starNew = starOf(p.done[C.id]) & ~s0; }
      if (M.carryOut) { const o = M.carryOut(G) || {}; for (const k of Object.keys(o)) if (o[k] !== null && o[k] !== undefined) p.carry[k] = o[k]; }
      campSave(p); const after = RTS.campStatus(p);
      if (M.tut) news.push('튜토리얼 완료! 첫 화면 → 시즌 1 「잿빛 심장」 → 1장 「첫 착륙」에서 진짜 이야기를 시작하세요');
      if (!before.duoOpen && after.duoOpen) news.push('2인 캠페인 「연합 전선」이 열렸습니다 (혼자는 AI 동료와, 둘이는 둘이 하기 → 캠페인)');
      if (!before.hidOpen && after.hidOpen) news.push('히든 미션 「심연의 문」이 열렸습니다!');
      if (!before.hint && after.hint && !after.hidOpen) news.push('힌트: 어려움 난이도로 이 미션을 깨 보세요. 무언가 열릴지도…');
      if (!before.deepOpen && after.deepOpen) news.push('히든 캠페인 「잿빛 심장」이 열렸습니다!');
      if (before.s2 && !before.s2.open && after.s2 && after.s2.open) news.push(`새 이야기 ${RTS.S2.title} 「${RTS.S2.sub}」가 열렸습니다! 캠페인 목록 맨 아래를 보세요`);
      if (M.s2intro && C.id !== RTS.S2_NEED && !(before.s2 && before.s2.proDone)) news.push(`${RTS.S2.title} 「${RTS.S2.sub}」 차원 미로가 열렸습니다!`);
      if (M.s2intro && C.id !== RTS.S2_NEED && !(before.s2 && before.s2.proDone)) news.push('철갑회 「녹의 땅」 · 포자군락 「바다의 아이들」 이야기도 열렸습니다!');
      if (before.s2 && !before.s2.duoOpen && after.s2 && after.s2.duoOpen) news.push('2인 「원시 지구 연합 전선」이 열렸습니다 (1인은 AI 동료와, 2인은 둘이 하기 → 캠페인)');
      if (before.s2 && !before.s2.arc1 && after.s2 && after.s2.arc1) news.push('1부 「불의 산」이 열렸습니다!');
      if (before.s2 && !before.s2.arc2 && after.s2 && after.s2.arc2) news.push('2부 「바다의 노래」가 열렸습니다!');
      if (before.s2 && !before.s2.arc3 && after.s2 && after.s2.arc3) news.push('3부 「첫 빛」이 열렸습니다! 시즌2의 마지막 이야기입니다');
      if (RTS.S3 && !(before.s3 && before.s3.open) && after.s3 && after.s3.open) news.push(`시즌 3 「${RTS.S3.sub}」가 열렸습니다! 첫 화면에서 고르세요`);
      if (RTS.S3 && before.s3 && !before.s3.proDone && after.s3 && after.s3.proDone) news.push('1인 · 개척단 「첫 지휘」 5장이 열렸습니다!');
      if (RTS.S3 && before.s3 && !before.s3.soloDone && after.s3 && after.s3.soloDone) news.push('철갑회 「약속의 기억」 · 포자군락 「노래의 기억」 이야기가 열렸습니다! 어느 쪽부터 해도 좋아요');
      if (RTS.S3 && before.s3 && !before.s3.duoOpen && after.s3 && after.s3.duoOpen) news.push('2인 「지워진 하루」 5장이 열렸습니다! 혼자 해도 동료는 AI가 맡아요');
      if (RTS.S3 && before.s3 && !before.s3.duoDone && after.s3 && after.s3.duoDone) news.push('본편 「빛이 뿌리내린 날」 5장이 열렸습니다!');
      if (RTS.S3 && before.s3 && !before.s3.mainDone && after.s3 && after.s3.mainDone) news.push('시즌 3 본편을 모두 깼습니다!');
      if (before.s2 && !before.s2.end && after.s2 && after.s2.end) news.push(`${RTS.S2.title} 「${RTS.S2.sub}」를 모두 깼습니다! 시즌2 엔딩은 캠페인 목록에서 다시 볼 수 있어요`, '첫 화면에 특별 작전 「빛의 훈장」이 열렸습니다!'); }
    const pendNow = later && RTS.campLearnPending(campLoad(), C.id), st = RTS.campStatus(campLoad()), canNext = win && next && (st.open(next.id) || pendNow) && !net;
    if (pendNow) news.unshift('다음 미션으로 가려면 학습 미션을 통과하세요');
    $('k-endt').textContent = win ? '미션 성공' : '미션 실패';
    $('k-ends').textContent = `${M.title} · ${m}분 ${s}초 · ${(RTS.CAMP_LEVELS[C.level] || {}).name || ''}${C.chal ? ' · 도전 ' + chalTxt(C.chal) : ''}${C.duo ? ' · 2인' : ''}` + (!win && C.result && C.result.why ? ' · ' + C.result.why : '');
    const starRow = win && !M.tut ? [`<tr><td>${starHtml(starGot)} ${RTS.CAMP_STARS.map(s => `${starGot & s[0] ? '★' : '☆'} ${s[1]}`).join(' · ')}${starNew ? ' — <b>새 별 ' + RTS.starN(starNew) + '개!</b>' : ''}<br><small>처치 ${G.teams[app.team || 0].stats.kills} · 손실 ${G.teams[app.team || 0].stats.lost}</small></td></tr>`] : [];
    const rows = starRow.concat(chalMsg ? [`<tr><td>${esc(chalMsg)}</td></tr>`] : [], news.map(t => `<tr><td><b>${esc(t)}</b></td></tr>`)).concat(win && next ? [`<tr><td>다음 이야기: <b>${esc(next.title)}</b>${net ? ' (대기실에서 고르세요)' : ''}</td></tr>`] : win && !next && !M.tut ? ['<tr><td>이 이야기를 모두 깼습니다.</td></tr>'] : []);
    if (!M.tut) { const hr = heartRow(); if (hr) rows.push(hr); }
    $('k-stats').innerHTML = rows.length ? `<tbody>${rows.join('')}</tbody>` : '';
    $('k-next').hidden = !canNext; $('k-next').textContent = pendNow ? '학습 미션 풀고 다음으로' : '다음 미션'; app.learnAfter = pendNow ? C.id : null; $('k-again').hidden = net; $('k-again').textContent = win ? '다시 하기' : '다시 도전'; $('k-tomenu').textContent = net ? '대기실로' : '메뉴로';
    if (net) app.net.endShown = true;
    const t0 = performance.now(), show = () => { if (app.G !== G) return; if (app.storyT && performance.now() - t0 < 25000) { setTimeout(show, 500); return; } if (win && M.s2intro) showS2Intro(() => { $('k-end').hidden = false; }, net); else if (win && M.s2end) showS2Intro(() => { $('k-end').hidden = false; }, true, RTS.S2END); else if (win && M.s3intro && RTS.S3) showS2Intro(() => { $('k-end').hidden = false; }, net, RTS.S3); else $('k-end').hidden = false; }; setTimeout(show, 1500); } // 마지막 대사를 다 본 뒤 결과 창(프롤로그를 깨면 시즌2 오프닝 먼저)
  // 시즌2 오프닝(2026-12): 로고·부제·짧은 이야기 → 시작(차원 미로 1장 브리핑) / 닫기(onClose, 없으면 그냥 닫음)
  function showS2Intro(onClose, noStart, data) { const S = data || RTS.S2, old = $('k-s2'); if (old) old.remove(); const el = document.createElement('div'); el.id = 'k-s2';
    el.style.cssText = 'animation:s2flash 1.6s ease-out;position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;color:#eef6e8;background:radial-gradient(ellipse at 50% 120%,#2d5a2a 0%,#173018 35%,#081008 70%),#050805;overflow:auto';
    el.innerHTML = `<style>@keyframes s2flash{0%{box-shadow:inset 0 0 0 100vmax #fff}100%{box-shadow:inset 0 0 0 100vmax rgba(255,255,255,0)}}#k-s2 .s2l{opacity:0;transform:translateY(8px);animation:s2in .9s ease forwards}@keyframes s2in{to{opacity:1;transform:none}}#k-s2 h1{font-size:clamp(40px,9vw,88px);margin:0;letter-spacing:.06em;background:linear-gradient(180deg,#fff3c4,#ffc94a 55%,#b9781c);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 18px rgba(255,190,80,.35))}#k-s2 .s2s{font-size:clamp(18px,4vw,30px);color:#9fe8a8;letter-spacing:.4em;margin:6px 0 26px}#k-s2 p{max-width:640px;margin:6px auto;font-size:17px;line-height:1.6;color:#d8e8d0}</style>
      <div class="s2l" style="animation-delay:.1s;font-size:13px;letter-spacing:.5em;color:#ffd968">${esc(S.tag || 'SEASON 2')}</div>${S.season === 's3' ? '<style>#k-s2{background:radial-gradient(ellipse at 50% 120%,#7a6a3a 0%,#3a3a44 35%,#12141a 70%),#0a0b0e!important}#k-s2 .s2s{color:#ffe9a8!important}#k-s2 p{color:#e6e2d4!important}</style>' : ''}
      <h1 class="s2l" style="animation-delay:.3s">${esc(S.title)}</h1><div class="s2l s2s" style="animation-delay:.9s">${esc(S.sub)}</div>
      ${S.story.map((t, i) => `<p class="s2l" style="animation-delay:${1.6 + i * 1.1}s">${esc(t)}</p>`).join('')}
      <div class="k-go s2l" style="animation-delay:${1.8 + S.story.length * 1.1}s;margin-top:26px;gap:14px"><button class="k-primary" id="s2-go" ${noStart || (data && !data.season) ? 'hidden' : ''} style="font-size:20px;padding:12px 44px;background:linear-gradient(180deg,#ffd968,#c98a1c);color:#1a1206;border:0;border-radius:8px;font-weight:700">시작</button><button id="s2-close" style="font-size:16px;padding:12px 24px;border-radius:8px">${onClose ? '결과 보기' : '닫기'}</button></div>`;
    document.body.appendChild(el); if (music) music.sting('stage');
    el.querySelector('#s2-close').onclick = () => { el.remove(); if (onClose) onClose(); };
    el.querySelector('#s2-go').onclick = () => { el.remove(); app.campSeason = S.season || 's2'; if (app.G && !app.demo) app.toMenu(); $('k-end').hidden = true; $('k-start').hidden = true; $('k-camp').hidden = false; renderCamp(RTS.campStatus(campLoad()).open(S.first) ? S.first : null); }; }
  app.showS2Intro = showS2Intro;
  // 둘이 하기 캠페인이 끝난 뒤: 연결을 유지한 채 대기실로 돌아간다(방장이 다음 미션을 고른다)
  function netToLobby() { const N = app.net; if (!N) { app.toMenu(); return; } N.L = null; N.match = false; N.away = null; N.myLearn = N.peerLearn = N.sentLearn = null; /* 다음 미션은 학습 미션을 다시 푼다 */ dropResume(); awayHide(); N.stage = N.conn && N.conn.open ? 'lobby' : (N.role === 'host' ? 'host' : 'choose');
    $('k-end').hidden = true; $('k-net').hidden = false; if (N.role === 'host') sendLobby(); renderNet(); demo(); }
  // 대기실 캠페인 방식: 방장 기기에서 열린 2인용 미션(2인 캠페인·히든)
  // 둘이 하기 캠페인 학습 관문: 두 기기 모두 지금 고른 미션의 학습 문제를 통과해야 방장이 시작할 수 있다. 학습 미션을 끈 기기는 바로 통과
  const netLearnMe = id => !learnOn() || app.net.myLearn === id, netLearnPeer = id => app.net.peerLearn === id;
  function netLearnSync(id) { const N = app.net; if (!id || !N) return; if (netLearnMe(id) && N.sentLearn !== id) { N.sentLearn = id; netSend({ t: 'learn', id, ok: true }); } }
  const netLearnBox = id => { if (!id) return ''; const me = netLearnMe(id), peer = netLearnPeer(id), pn = esc(peerName());
    return `<h2>학습 미션</h2><p class="k-sub">나 ${me ? '✓ 통과' : '· 아직'} · ${pn} ${peer ? '✓ 통과' : '· 아직'}${!me || !peer ? ' — 두 사람 모두 통과하면 시작할 수 있어요' : ''}</p>${me ? '' : `<div class="k-go"><button class="k-primary" id="n-learn">학습 미션 풀기 (${esc(learnTag(id, (app.net.role === 'host' ? lobbyOf().camp : app.net.lobby && app.net.lobby.camp || {}).level))})</button></div>`}`; };
  const netCampList = () => { const st = RTS.campStatus(campLoad()); return RTS.campAll().filter(M => M.players === 2 && st.open(M.id)); };
  function renderObj() { const G = app.G, el = $('k-obj'); if (!G || !G.camp || app.demo) { if (!el.hidden) el.hidden = true; const cc = $('k-coach'); if (cc && !cc.hidden) renderCoach(G || {}, null); return; }
    const M = RTS.campDef(G.camp.id), L = RTS.campGoals(G), h = `<b>${esc(M.title)}</b>` + L.map(g => `<p class="${g.done ? 'ok' : ''}">${g.done ? '✓' : '·'} ${esc(g.text)}${g.need > 1 ? ` <small>${Math.floor(g.cur)}/${g.need}</small>` : ''}</p>`).join('');
    if (h !== app.objSig) { app.objSig = h; el.innerHTML = h; } el.hidden = false; renderCoach(G, M); }
  // 대사: 한 줄씩 차례로 띄운다. 누르면 다음 줄
  function storyReset() { app.storyQ = []; clearTimeout(app.storyT); app.storyT = 0; if (snd) snd.stopTalk(); try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (e) {} RTS.ttsStory = false; const el = $('k-story'); el.hidden = true; el.onclick = () => storyNext(); }
  function storyPush(d) { app.storyQ.push(d); if (!app.storyT) storyNext(); }
  function storyNext() { const el = $('k-story'); clearTimeout(app.storyT); const d = app.storyQ.shift(); if (!d) { el.hidden = true; app.storyT = 0; return; }
    el.innerHTML = (d.who ? `<b>${esc(d.who)}</b>` : '') + `<span>${esc(d.text)}</span>`; el.hidden = false; app.storyT = setTimeout(storyNext, Math.max(3500, d.text.length * 110)); storyVoice(d); }
  // 대사 음성: 설정 '대사 읽기'가 켜져 있고 기기에 한국어 음성이 있으면 기기 음성, 아니면 캐릭터 합성 음성(src/ui/sound.js)
  function storyVoice(d) { if (!d.who || muted || !ac) return; const G = app.G, f = G && G.teams[app.team] ? G.teams[app.team].faction : null, v = (app.settings.speech === undefined ? 100 : app.settings.speech) / 100;
    if (v <= 0) return; if (app.settings.tts && RTS.speakTTS(d.who, d.text, f, Math.min(1, v))) return; if (snd) { const sec = snd.say(d.who, d.text, f); applyMusic(); if (sec > 0) setTimeout(applyMusic, sec * 1000 + 100); } }
  function showNetLog() { const byId = id => document.getElementById(id); let el = byId('k-nlog'); if (!el) { el = document.createElement('div'); el.id = 'k-nlog'; el.className = 'k-away'; el.setAttribute('role', 'dialog'); el.style.cssText = 'position:fixed;z-index:10000;width:min(96%,560px);border-color:var(--accent,#7dffa8)'; document.body.appendChild(el); }
    el.innerHTML = `<b>연결 기록 (이 기기 · 버전 ${esc(RTS.BUILD)})</b><p class="k-small">두 기기에서 모두 열어 사진을 찍어 주세요. 최근 ${NLOG_MAX}줄까지 남습니다.</p><pre id="k-nlogt" style="max-height:52vh;overflow:auto;white-space:pre-wrap;font-size:12px;line-height:1.4;text-align:left;margin:6px 0;padding:6px;background:rgba(0,0,0,.35)">${esc(nlogText())}</pre><div class="k-go"><button id="nl-copy">복사</button><button id="nl-clear">지우기</button><button id="nl-close">닫기</button></div>`;
    const pre = byId('k-nlogt'); pre.scrollTop = pre.scrollHeight;
    byId('nl-close').onclick = () => el.remove();
    byId('nl-copy').onclick = () => { const t = nlogText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => notice('연결 기록을 복사했습니다', 'ok'), () => notice('복사하지 못했습니다. 화면을 찍어 주세요', 'warn')); };
    byId('nl-clear').onclick = () => { nlogBuf = []; store.del('netLog'); nlog('기록 지움'); showNetLog(); }; }
  function renderNet() { const N = app.net, el = $('k-netp'); if (!N) return; const d = RTS.defs, st = N.status ? `<p class="k-netst${N.bad ? ' bad' : ''}" role="status">${esc(N.status)}</p>` : '';
    const opt = (id, on, b, sub) => `<button class="k-opt${on ? ' on' : ''}" aria-pressed="${on}" data-v="${id}"><b>${esc(b)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`;
    const coopNow = N.stage === 'lobby' && (N.role === 'host' ? N.mode === 'coop' : !!(N.lobby && N.lobby.coop)), duelNow = N.stage === 'lobby' && (N.role === 'host' ? N.mode === 'duel' : !!(N.lobby && N.lobby.duel));
    const campNow = N.stage === 'lobby' && (N.role === 'host' ? N.mode === 'camp' : !!(N.lobby && N.lobby.camp));
    let h = `<h1>${N.stage === 'rejoin' ? '대전 다시 접속' : campNow ? '캠페인 (둘이)' : coopNow ? '둘이 협동' : duelNow ? '1:1 대전' : N.stage === 'lobby' ? '서로 대전' : '둘이 하기'}</h1>`;
    if (N.stage === 'rejoin') {
      h += `<p class="k-sub">방 <b>${esc(N.code)}</b> 대전에 다시 들어갑니다. ${esc(N.peerName || '상대')} 님 기기에 대전 화면이 켜져 있어야 합니다. 상대 기기를 찾으면 설정 없이 바로 상대 기기의 지금 상태에서 이어서 합니다.</p>${st}`;
    } else if (N.stage === 'choose' || N.stage === 'joining') { const rec = loadResume();
      if (rec) h += `<div class="k-go"><button class="k-primary" id="n-rejoin">진행 중이던 대전 다시 접속 (방 ${esc(rec.code)})</button></div>`;
      h += `<p class="k-sub">두 기기에서 이 화면을 열고, 한쪽은 방을 만들고 다른 쪽은 방 번호로 들어갑니다. 집 밖(다른 와이파이·LTE)의 기기와도 됩니다. 두 기기 모두 Chrome이나 삼성 인터넷을 쓰세요.</p>
        <h2>내 이름</h2><input class="k-in" id="n-name" maxlength="12" value="${esc(myName())}" autocomplete="off">
        <div class="k-go"><button class="k-primary" id="n-host">방 만들기</button></div>
        <h2>참가하기</h2><div class="k-netjoin"><input class="k-in" id="n-code" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="방 번호 4자리" value="${esc(N.code && N.role === 'guest' ? N.code : '')}"><button id="n-join" ${N.stage === 'joining' ? 'disabled' : ''}>참가</button></div>${st}`;
    } else if (N.stage === 'host') {
      h += `<p class="k-sub">상대 기기에서 <b>둘이 하기 → 참가하기</b>를 누르고 아래 번호를 입력하게 하세요.</p><div class="k-code" aria-label="방 번호">${N.code ? esc(N.code) : '----'}</div>${st}`;
    } else if (N.role === 'host') { const CL = netCampList(); if (N.mode === 'camp' && (!N.campId || !CL.some(M => M.id === N.campId))) { N.campId = CL.length ? CL[CL.length - 1].id : null; setTimeout(sendLobby, 0); } // 기본 미션을 정했으면 참가자에게도 알린다
      const lb = lobbyOf(), other = d.factions[lb.factions[1]].name, pn = esc(N.peerName || '상대'), camp = N.mode === 'camp', coop = lb.coop && !camp, duel = lb.duel, CM = lb.camp && RTS.campDef(lb.camp.id);
      h += `<p class="k-sub">연결됨 · 상대: <b>${pn}</b></p>
        <h2>방식</h2><div class="k-opts" id="n-mode">${opt('duel', duel, '1:1 대전', '중립세력 없이 둘만 맞붙는다')}${opt('vs', !coop && !duel && !camp, '서로 대전', '모든 세력과 맞붙는다 (1:1:1)')}${opt('coop', coop, '둘이 협동', '동맹해서 중립세력을 무찌른다')}${CL.length ? opt('camp', camp, '캠페인', '2인 캠페인 미션을 함께 깬다') : ''}</div>
        ${CL.length ? '' : '<p class="k-sub k-small">캠페인 방식은 이 기기에서 1인 캠페인 한 진영을 5장까지 깨면 열립니다.</p>'}`;
      if (camp) { h += `<h2>미션</h2><div class="k-opts" id="n-camp">${CL.map(M => opt(M.id, lb.camp && lb.camp.id === M.id, M.title, RTS.campGroup(M.group).name + (campLoad().done[M.id] ? ' · 완료' : ''))).join('')}</div>
        ${CM ? `<h2>난이도</h2>${RTS.campLevels(CM).length > 1 ? `<div class="k-opts k-three" id="n-camplv">${RTS.campLevels(CM).map(k => opt(k, lb.camp.level === k, RTS.CAMP_LEVELS[k].name, k === 'hard' && CM.id === 'd5' ? '히든의 열쇠' : '')).join('')}</div>` : `<p class="k-sub">${RTS.CAMP_LEVELS[lb.camp.level].name} (고정)</p>`}<div class="c-brief">${CM.brief.map(x => `<p>${esc(x)}</p>`).join('')}</div>${netLearnBox(lb.camp.id)}` : ''}
        <h2>내 진영</h2><div class="k-opts k-three" id="n-fac">${Object.values(d.factions).map(f => opt(f.id, lb.factions[0] === f.id, f.name)).join('')}</div>
        <h2>${pn} 진영</h2><div class="k-opts k-three" id="n-fac1">${Object.values(d.factions).map(f => opt(f.id, lb.factions[1] === f.id, f.name, '')).join('')}</div>
        <p class="k-sub k-small">적: <b>${esc(d.factions[lb.enemy].name)}</b> (남은 진영, 잿빛 심장에 홀린 세력) · 진행 기록은 두 기기 모두에 남습니다.</p>${st}`; }
      else h += `
        <h2>전장</h2><div class="k-opts" id="n-map">${Object.values(d.maps).filter(m => !m.camp).map(m => opt(m.id, lb.map === m.id, m.name)).join('')}</div>
        <h2>내 진영</h2><div class="k-opts k-three" id="n-fac">${Object.values(d.factions).map(f => opt(f.id, lb.factions[0] === f.id, f.name)).join('')}</div>
        <h2>${pn} 진영</h2><div class="k-opts k-three" id="n-fac1">${Object.values(d.factions).map(f => opt(f.id, lb.factions[1] === f.id, f.name, '')).join('')}</div>
        ${duel ? '<p class="k-sub k-small">중립세력 없음 · 상대를 전멸시키면 승리</p>' : `<p class="k-sub k-small">중립세력: <b>${esc(d.factions[lb.enemy].name)}</b> (남은 진영) · ${coop ? '둘이 함께 상대한다' : '두 사람 모두와 싸운다. 마지막까지 남는 쪽이 승리'}</p>
        <h2>중립세력 강도 (보통 AI 대비)</h2><div class="k-opts k-four" id="n-boost">${RTS.COOP.boosts.map(k => opt(String(k), N.boost === k, Math.round(k * 100) + '%', k === RTS.COOP.boost ? '기본' : '')).join('')}</div>`}
        <h2>내 핸디캡</h2><div class="k-opts k-four" id="n-hc0">${Object.values(RTS.HANDICAPS).map(x => opt(x.id, N.hc[0] === x.id, x.name, x.blurb)).join('')}</div>
        <h2>${esc(N.peerName || '상대')} 핸디캡</h2><div class="k-opts k-four" id="n-hc1">${Object.values(RTS.HANDICAPS).map(x => opt(x.id, N.hc[1] === x.id, x.name, x.blurb)).join('')}</div>
        ${lb.factions[0] === lb.factions[1] ? '<p class="k-sub k-small">두 사람이 같은 진영입니다. 상대 기기 쪽은 다른 색으로 보입니다.</p>' : ''}<p class="k-sub k-small">게임 규칙은 이 기기의 설정 메뉴 값을 그대로 씁니다.</p>${st}`;
    } else { const lb = N.lobby;
      h += `<p class="k-sub">연결됨 · 방 ${esc(N.code)}. 방장이 시작하면 바로 시작합니다.</p>` + (lb && lb.camp && RTS.campDef(lb.camp.id) ? `<dl class="k-netsum"><dt>방식</dt><dd>캠페인</dd><dt>미션</dt><dd>${esc(RTS.campDef(lb.camp.id).title)}</dd><dt>난이도</dt><dd>${esc(RTS.CAMP_LEVELS[lb.camp.level].name)}</dd><dt>내 진영</dt><dd>${esc(d.factions[lb.factions[1]]?.name)}</dd><dt>${esc(lb.names[0])} 진영</dt><dd>${esc(d.factions[lb.factions[0]]?.name)}</dd><dt>적</dt><dd>${esc(d.factions[lb.enemy]?.name)}</dd></dl>${netLearnBox(lb.camp.id)}` : lb ? `<dl class="k-netsum"><dt>방식</dt><dd>${lb.coop ? '둘이 협동' : lb.duel ? '1:1 대전' : '서로 대전 (1:1:1)'}</dd>${lb.duel ? '' : `<dt>중립세력</dt><dd>${esc(d.factions[lb.enemy]?.name)} · 보통 AI의 ${Math.round((lb.boost || 1) * 100)}%</dd>`}<dt>전장</dt><dd>${esc(d.maps[lb.map]?.name || lb.map)}</dd><dt>내 진영</dt><dd>${esc(d.factions[lb.factions[1]]?.name)}</dd><dt>${esc(lb.names[0])} 진영</dt><dd>${esc(d.factions[lb.factions[0]]?.name)}</dd><dt>내 핸디캡</dt><dd>${esc(RTS.HANDICAPS[lb.hc[1]]?.name)} · ${esc(RTS.HANDICAPS[lb.hc[1]]?.blurb)}</dd><dt>${esc(lb.names[0])} 핸디캡</dt><dd>${esc(RTS.HANDICAPS[lb.hc[0]]?.name)}</dd></dl>` : '<p class="k-sub">방장 설정을 받는 중…</p>') + st; }
    const vb = verState(N); if (N.stage === 'lobby' && vb) h += `<p class="k-netst bad" role="alert">${vb}</p>`;
    const fogOff = N.stage === 'lobby' && (N.role === 'host' ? app.settings.fog === false : !!(N.lobby && N.lobby.fog === false)); // 방장 기기 설정이 두 기기에 적용된다
    if (fogOff) h += `<p class="k-netst bad" role="alert">${FOG_OFF_MSG(N.role === 'host')}</p>`;
    const campId = N.stage === 'lobby' ? (N.role === 'host' ? (N.mode === 'camp' && lobbyOf().camp ? lobbyOf().camp.id : null) : N.lobby && N.lobby.camp ? N.lobby.camp.id : null) : null; if (campId) netLearnSync(campId);
    const learnWait = campId && !(netLearnMe(campId) && netLearnPeer(campId));
    if (N.stage === 'lobby' && N.role === 'host' && N.peerLeft === 0) h += `<p class="k-netst bad" role="alert">상대 기기의 오늘 놀이 횟수가 끝났습니다. 상대 기기에서 부모님 미션을 하고 풀면 시작할 수 있습니다.</p>`;
    if (N.stage === 'lobby' && !gamesLeftNum()) h += `<p class="k-netst bad" role="alert">이 기기의 오늘 놀이 횟수가 끝났습니다. <button id="n-games">부모님 미션으로 풀기</button></p>`;
    h += `<div class="k-go">${N.role === 'host' && N.stage === 'lobby' ? `<button class="k-primary" id="n-go" ${vb || learnWait ? 'disabled' : ''}>시작</button>` : ''}${N.stage === 'rejoin' && !N.conn && !N.tryConn && !N.dead ? '<button class="k-primary" id="n-retry">다시 시도</button>' : ''}${N.stage === 'rejoin' ? '<button id="n-fresh" title="끊긴 대전 기록을 지우고 방 만들기·참가 화면으로 갑니다">새로 하기</button>' : ''}<button id="n-back">나가기</button></div>`;
    h += `<p class="k-small" style="text-align:center;margin-top:8px"><button id="n-log" class="k-link">연결 기록 보기</button></p>`;
    el.innerHTML = h;
    const on = (id, f) => { const x = el.querySelector('#' + id); if (x) x.onclick = f; };
    on('n-log', showNetLog); on('n-back', () => { netClose(true); $('k-start').hidden = false; app.home(); });
    on('n-fresh', () => { dropResume(); netClose(true); netOpen(); });
    on('n-retry', () => { if (N.peer && N.peer.open) { N.miss = 0; clearTimeout(N.missT); netStatus('상대 기기를 찾는 중…'); tryRejoin(N); } else netRejoin({ code: N.code, team: N.team, role: N.role, other: N.other, peerName: N.peerName }); }); on('n-rejoin', () => { const r = loadResume(); if (r) netRejoin(r); });
    on('n-learn', () => { const id = campId; if (!id) return; const nc = app.net && (app.net.role === 'host' ? lobbyOf().camp : app.net.lobby && app.net.lobby.camp); learnOpen({ title: RTS.campDef(id).title + ' · 출발 전', step: learnStepOf(id, nc && nc.level), passText: '통과! 준비 완료', onPass: () => { if (!app.net) return; app.net.myLearn = id; netLearnSync(id); renderNet(); } }); });
    on('n-host', () => { saveName(); netHost(); }); on('n-join', () => { saveName(); netJoin(el.querySelector('#n-code').value.trim()); }); on('n-go', () => { unlock(); netBegin(); }); on('n-games', () => gamesBlock(() => renderNet()));
    const code = el.querySelector('#n-code'); if (code) code.onkeydown = e => { if (e.key === 'Enter') { saveName(); netJoin(code.value.trim()); } };
    const pickers = { 'n-map': v => { app.cfg.map = v; store.set('cfg', JSON.stringify(app.cfg)); }, 'n-fac': v => { const lb = lobbyOf(); if (v === lb.factions[1] && N.mode === 'camp') N.fac1 = lb.factions[0]; app.cfg.faction = v; store.set('cfg', JSON.stringify(app.cfg)); }, 'n-hc0': v => { N.hc[0] = v; }, 'n-hc1': v => { N.hc[1] = v; },
      'n-mode': v => { N.mode = v; store.set('netMode', v); }, 'n-camp': v => { N.campId = v; store.set('netCamp', v); }, 'n-camplv': v => { N.campLv = v; store.set('netCampLv', v); }, 'n-fac1': v => { if (v === app.cfg.faction && N.mode === 'camp') { app.cfg.faction = lobbyOf().factions[1]; store.set('cfg', JSON.stringify(app.cfg)); } N.fac1 = v; }, 'n-boost': v => { N.boost = +v; } };
    for (const id of Object.keys(pickers)) el.querySelectorAll('#' + id + ' [data-v]').forEach(b => { b.onclick = () => { pickers[id](b.dataset.v); sendLobby(); renderNet(); }; });
    $('k-netchat').hidden = N.stage !== 'lobby'; renderChat(); renderVoice(); }
  // 두 기기 버전 비교: 다르면 계산이 어긋나므로 시작을 막는다. 빈 문자열이면 같음
  function verState(N) { const other = N.role === 'host' ? N.peerBuild : N.lobby && (N.lobby.build || '이전 버전'); if (!other || other === RTS.BUILD) return '';
    return `두 기기의 게임 버전이 다릅니다 (이 기기 ${esc(RTS.BUILD || '?')}, 상대 ${esc(other)}). 두 기기 모두 게임 탭을 닫고 다시 연 뒤 방을 새로 만드세요.`; }
  function saveName() { const i = $('k-netp').querySelector('#n-name'); if (i) store.set('name', i.value.trim().slice(0, 12)); }
  // ── 둘이 대전 채팅: 게임 명령(lockstep)과 별도로 연결에 바로 보낸다. 게임 계산에는 영향이 없다 ──
  const QUICK = ['공격!', '도와줘', '잠깐만', '잘했어', 'ㅋㅋㅋ', '좋은 게임!', '한 판 더?'];
  const chat = { list: [] };
  const peerName = () => { const N = app.net; return (N && (N.peerName || (N.role !== 'host' && N.lobby && N.lobby.names[0]))) || '상대'; };
  function chatAdd(mine, name, text) { if (!text) return; chat.list.push({ mine, name, text, at: performance.now() }); if (chat.list.length > 60) chat.list.shift(); renderChat(); setTimeout(renderChat, 9100);
    if (!mine && ac && !muted) { tone(880, 880, .07, 'sine', .05); setTimeout(() => tone(1320, 1320, .09, 'sine', .04), 90); } }
  function chatSend(text) { text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 80); if (!text || !app.net || !app.net.conn || !app.net.conn.open) return false; netSend({ t: 'chat', text }); chatAdd(true, myName(), text); return true; }
  const chatLine = m => `<p class="${m.mine ? 'me' : 'peer'}"><b>${esc(m.mine ? '나' : m.name)}</b>${esc(m.text)}</p>`;
  function renderChat() { const now = performance.now(), open = !$('k-chatbox').hidden;
    $('k-chatlog').innerHTML = chat.list.filter(m => open || now - m.at < 9000).slice(-6).map(chatLine).join('');
    const nl = $('n-chatlog'); nl.innerHTML = chat.list.slice(-40).map(chatLine).join('') || '<p class="k-empty">메시지가 여기에 표시됩니다.</p>'; nl.scrollTop = nl.scrollHeight; }
  function openChat() { if (!app.net || !app.net.conn) return; $('k-chatbox').hidden = false; $('k-chatbtn').classList.add('on'); renderChat(); if (matchMedia('(pointer:fine)').matches) $('k-chatin').focus(); }
  function closeChat() { $('k-chatbox').hidden = true; $('k-chatbtn').classList.remove('on'); $('k-chatin').blur(); if (app.G && !app.demo) view.focus({ preventScroll: true }); renderChat(); }
  $('k-chatbtn').onclick = () => ($('k-chatbox').hidden ? openChat() : closeChat()); $('k-chatx').onclick = closeChat;
  $('k-chatbox').onsubmit = e => { e.preventDefault(); const i = $('k-chatin'); if (chatSend(i.value)) i.value = ''; closeChat(); };
  $('n-chatform').onsubmit = e => { e.preventDefault(); const i = $('n-chatin'); if (chatSend(i.value)) i.value = ''; };
  for (const [id, after] of [['k-quick', closeChat], ['n-quick', null]]) for (const q of QUICK) { const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.onclick = () => { chatSend(q); if (after) after(); }; $(id).appendChild(b); }

  // ── 둘이 대전 음성: 각자 자기 마이크를 한 방향 통화로 보낸다(켜는 쪽이 걸고, 받는 쪽은 듣기만). 그래서 켜고 끄기가 서로 독립이다 ──
  const voice = { stream: null, out: null, inCall: null, needTap: false };
  function renderVoice() { const on = !!voice.stream, txt = on ? '마이크 끄기' : '음성 켜기', ttl = (on ? '내 마이크 켜짐' : '내 마이크 꺼짐') + ' · ' + (voice.inCall ? '상대 음성 들림' : '상대 마이크 꺼짐');
    for (const id of ['k-voicebtn', 'n-voice']) { const b = $(id); b.textContent = txt; b.classList.toggle('on', on); b.title = ttl; } applyMusic(); }
  async function voiceToggle() { const N = app.net; if (!N || !N.conn || !N.peer) return; unlock();
    if (voice.stream) { voiceStop(true); notice('마이크를 껐습니다'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { notice('이 브라우저에서는 마이크를 쓸 수 없습니다. https 주소인지, Chrome인지 확인하세요.', 'warn'); return; }
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (e) { notice(e && e.name === 'NotAllowedError' ? '마이크 권한이 거부되었습니다. 주소창 왼쪽 자물쇠 → 권한에서 마이크를 허용하세요.' : e && e.name === 'NotFoundError' ? '이 기기에서 마이크를 찾지 못했습니다.' : '마이크를 열 수 없습니다: ' + ((e && (e.name || e.message)) || '알 수 없음'), 'warn'); return; }
    if (app.net !== N || !N.conn) { st.getTracks().forEach(t => t.stop()); return; }
    voice.stream = st; const call = voice.out = N.peer.call(N.conn.peer, st, { metadata: { kind: 'voice' } });
    if (call) { call.on('close', () => { if (voice.out === call) voiceStop(false); }); call.on('error', () => { if (voice.out === call) { voiceStop(false); notice('음성 연결에 실패했습니다', 'warn'); } }); }
    netSend({ t: 'voice', on: true }); notice('마이크를 켰습니다', 'ok'); renderVoice(); }
  function voiceStop(tell) { const c = voice.out; voice.out = null; if (c) try { c.close(); } catch (e) {} if (voice.stream) voice.stream.getTracks().forEach(t => t.stop()); voice.stream = null; if (tell) netSend({ t: 'voice', on: false }); renderVoice(); }
  function voiceReset() { voiceStop(false); const c = voice.inCall; voice.inCall = null; if (c) try { c.close(); } catch (e) {} $('k-voiceout').srcObject = null; voice.needTap = false; renderVoice(); }
  function onCall(N, call) { if (app.net !== N || !N.conn || call.peer !== N.conn.peer) { try { call.close(); } catch (e) {} return; }
    const old = voice.inCall; voice.inCall = call; if (old) try { old.close(); } catch (e) {}
    call.on('stream', s => { if (voice.inCall !== call) return; const a = $('k-voiceout'); a.srcObject = s; a.volume = app.settings.voiceVol / 100;
      const p = a.play(); if (p) p.then(() => { voice.needTap = false; }).catch(() => { voice.needTap = true; notice('화면을 한 번 누르면 상대 음성이 들립니다', 'warn'); }); renderVoice(); });
    call.on('close', () => { if (voice.inCall === call) { voice.inCall = null; $('k-voiceout').srcObject = null; renderVoice(); } });
    call.on('error', () => {}); call.answer(); renderVoice(); }
  $('k-voicebtn').onclick = voiceToggle; $('n-voice').onclick = voiceToggle;
  // 아무 곳이나 처음 누르면 소리를 연다(브라우저 자동 재생 제한). 막혔던 상대 음성도 이때 다시 튼다
  // ── 놀이 시간·쉬는 시간, 하루 놀이 횟수, 쉬는 시간 끝 부모님 확인 → src/ui/app/playtime.js ──
  const {
    dayKey, playTimer, gamesLeftNum, gamesInfo, gameCount, gameGate, gamesBlock
  } = RTS.usePart(UI, 'playtime');
  // ── 실수로 나가기 방지 ──────────────────────────────
  // ① 전체화면: 브라우저는 탭(사용자 동작) 없이는 전체화면을 허락하지 않는다. 그래서 게임 중 화면을 누르거나 시작 버튼을 누를 때 들어간다(설정 '게임 중 전체화면')
  // ② 뒤로가기: 게임 중 첫 탭에 기록 한 칸을 넣어 두고, 뒤로가기(태블릿 버튼·제스처·브라우저 버튼)가 오면 '나가기 확인' 창을 띄운다(설정 '나가기 확인')
  // ③ 닫기·새로고침: 확인 창(PC에서 주로 뜬다). ④ PC 전체화면에서 Esc는 길게 눌러야 풀린다(Keyboard Lock, 크롬·엣지)
  // ── 터치 보조 줄(2026-11): 터치 기기에서 게임 중 오른쪽에 뜬다(설정 '터치 보조 버튼'). 마우스·키보드에만 있던 조작을 버튼으로
  //   더하기(Shift 선택) · 예약(Shift 명령) 켜고 끄기, 전체 병력, 본진(사령부 차례로), 부대 1~4(길게 = 지금 선택을 저장, 탭 = 불러오기, 두 번 탭 = 그 부대로 화면 이동)
  let tbTouch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !tbTouch) { tbTouch = true; tbShow(); } }, { capture: true, passive: true });
  function tbShow() { const el = $('k-tbar'); if (!el) return; el.hidden = !(tbTouch && app.settings.touchBar !== false && app.G && !app.demo && !app.G.over); $('tb-add').classList.toggle('on', !!app.touchAdd); $('tb-queue').classList.toggle('on', !!app.touchQueue); }
  app.tbShow = tbShow; setInterval(tbShow, 700);
  $('tb-add').onclick = () => { app.touchAdd = !app.touchAdd; tbShow(); };
  $('tb-queue').onclick = () => { app.touchQueue = !app.touchQueue; tbShow(); };
  $('tb-army').onclick = () => { if (!app.G) return; app.sel = app.G.ents.filter(e => e.team === app.team && !e.dead && RTS.defOf(e).kind === 'unit' && !RTS.defOf(e).gather && !RTS.defOf(e).heal && !RTS.defOf(e).cart).map(e => e.id); app.menu = 'main'; };
  let homeI = 0; $('tb-home').onclick = () => { if (!app.G) return; const hs = app.G.ents.filter(e => e.team === app.team && !e.dead && RTS.defOf(e).dropoff && RTS.complete(e)); if (!hs.length) return; const h = hs[homeI++ % hs.length]; centerOn(h.x, h.y); };
  document.querySelectorAll('#k-tbar [data-g]').forEach(b => { const k = b.dataset.g; let t = null, long = false, last = 0;
    b.onpointerdown = () => { long = false; clearTimeout(t); t = setTimeout(() => { long = true; const list = selected().filter(u => u.team === app.team).map(u => u.id); if (!list.length) return; app.groups[k] = list; notice(`${k}번 부대 지정`, 'ok'); try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} }, 550); };
    b.onpointerup = b.onpointerleave = () => clearTimeout(t);
    b.onclick = () => { if (long) { long = false; return; } const g = (app.groups[k] || []).filter(i => app.G && app.G.byId[i]); if (!g.length) { notice(`${k}번 부대가 없습니다. 유닛을 고르고 이 버튼을 길게 누르세요`); return; } const now = performance.now();
      app.sel = g; app.menu = 'main'; if (now - last < 350) { const u = app.G.byId[g[0]]; centerOn(u.x, u.y); } last = now; }; });
  // ── 기기 옮기기, 보호자 설정 보내기·받기(두 기기 직접 연결) → src/ui/app/move.js ──
  const {
    Q, moveClose, moveBox, psSend, psRecvAsk
  } = RTS.usePart(UI, 'move');
  // ⑤ 혼자 하기 자동 저장: 60초마다, 탭이 가려지거나 닫힐 때. 시작 화면의 '이어하기'로 돌아온다
  const live = () => !!(app.G && !app.demo && !app.G.over);
  const dm = q => !!(window.matchMedia && matchMedia('(display-mode: ' + q + ')').matches);
  const installed = () => dm('fullscreen') || dm('standalone') || !!navigator.standalone;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function goFull() { if (app.settings.fullscreen === false || fsEl() || dm('fullscreen')) return; const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; if (!f) return;
    try { const pr = f.call(el, { navigationUI: 'hide' }); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
  let backArmed = false;
  function armBack() { if (backArmed || app.settings.exitGuard === false || !live()) return; try { history.pushState({ kjhGuard: 1 }, ''); backArmed = true; } catch (e) {} }
  const onPop = () => { if (!backArmed) return; backArmed = false; if (live() && app.settings.exitGuard !== false) exitAsk(); }; // 게임 중이 아니면 그대로 둔다(한 번 더 누르면 나간다)
  function exitAsk() { const el = $('k-exitask'), solo = !app.net, was = app.paused; if (solo) { app.paused = true; updateSpeed(); }
    el.innerHTML = `<b>게임을 나갈까요?</b><p>${solo ? '지금까지 진행은 저장되어 시작 화면의 <b>이어하기</b>로 돌아올 수 있습니다.' : '나가도 상대 기기는 기다리며, 다시 들어오면 이어서 합니다.'}</p><div class="k-go"><button class="k-primary" id="k-exitno">계속하기</button><button id="k-exityes">메뉴로 나가기</button></div>`;
    el.hidden = false; el.querySelector('#k-exitno').focus();
    el.querySelector('#k-exitno').onclick = () => { el.hidden = true; if (solo && app.G && !app.net) { app.paused = was; updateSpeed(); } armBack(); goFull(); };
    el.querySelector('#k-exityes').onclick = () => { el.hidden = true; if (solo) app.paused = was; app.toMenu(); }; }
  const autoSave = () => { if (live() && !app.net) try { store.set('save', RTS.serialize(app.G)); } catch (e) {} };
  const onBefore = e => { if (!live()) return; autoSave(); if (app.settings.exitGuard === false) return; e.preventDefault(); e.returnValue = ''; };
  const onVis = () => { if (document.visibilityState === 'hidden') { autoSave(); if (liveGame() && !app.net) app.sync.pushGame(); } };
  const onFs = () => { const kb = navigator.keyboard; if (!kb || !kb.lock) return; if (fsEl()) kb.lock(['Escape']).catch(() => {}); else try { kb.unlock(); } catch (e) {} };
  const guardTap = e => { if (live() || (e.target && e.target.closest && e.target.closest('.k-primary'))) goFull(); armBack(); };
  root.addEventListener('pointerup', guardTap, true); window.addEventListener('keyup', guardTap, true);
  window.addEventListener('popstate', onPop); window.addEventListener('beforeunload', onBefore); window.addEventListener('pagehide', autoSave); document.addEventListener('visibilitychange', onVis); document.addEventListener('fullscreenchange', onFs);
  // 앱으로 설치: 크롬이 설치 창을 줄 수 있으면 그 창을, 아니면 메뉴에서 설치하는 법을 보인다
  let instEvt = null; const onInst = e => { e.preventDefault(); instEvt = e; }; window.addEventListener('beforeinstallprompt', onInst);
  $('k-install').hidden = installed();
  $('k-install').onclick = () => { if (instEvt) { const ev = instEvt; instEvt = null; ev.prompt(); return; } const h = $('k-insthelp'); h.hidden = !h.hidden;
    h.textContent = /iPad|iPhone/.test(navigator.userAgent) ? '사파리 아래 공유 버튼 → 홈 화면에 추가를 누르세요.' : '크롬(또는 삼성 인터넷) 오른쪽 위 ⋮ 메뉴 → 「홈 화면에 추가」 또는 「앱 설치」를 누르세요. 만든 아이콘으로 열면 주소창 없이 전체화면으로 열립니다. 갤럭시 「앱 고정」(설정 → 보안 및 개인정보 보호 → 기타 보안 설정)을 함께 쓰면 홈·최근 앱 버튼도 막힙니다.'; };
  const anyTap = () => { unlock(); if (voice.needTap) { const p = $('k-voiceout').play(); if (p) p.then(() => { voice.needTap = false; }).catch(() => {}); } };
  root.addEventListener('pointerdown', anyTap, true);
  root.addEventListener('pointerdown', e => { if (app.pop && !$('k-pop').contains(e.target)) { closePop(); app.popShut = performance.now(); } }, true); // 팝업을 닫는 탭은 명령으로 쓰지 않는다
  window.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); }, true); window.addEventListener('keydown', anyTap, true);
  $('k-ver').textContent = '버전 ' + (RTS.BUILD || '개발');

  // ── 새 버전 알림(2026-12) ──────────────────────────────
  // 태블릿이 탭·홈 화면 앱을 오래 열어 두면 옛 버전에 머문다(서비스 워커는 없지만 페이지를 다시 읽지 않으면 그대로).
  // 사이트의 index.html을 캐시 없이 받아 RTS.BUILD를 비교하고, 다르면 게임 밖(메뉴·캠페인 목록·대기실)에서 위쪽 띠로 알린다.
  // 확인 때: 처음 연 뒤 3초, 화면이 다시 보일 때, 10분마다(1분 안 중복은 건너뜀). 누르면 ?v=새버전 주소로 다시 열어 캐시를 피한다.
  const UPD = { every: 10 * 60e3, gap: 60e3, at: 0, ver: null };
  const updOk = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && !!RTS.BUILD && typeof fetch === 'function';
  const updBusy = () => !!(app.G && !app.demo && !app.G.over) || !!(app.net && app.net.match);
  function updCheck() { if (!alive || !updOk() || Date.now() - UPD.at < UPD.gap) return; UPD.at = Date.now();
    fetch(location.pathname + '?vchk=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
      const m = /\.BUILD = '([0-9a-f]{7})'/.exec(t || ''); if (m && m[1] !== RTS.BUILD) { UPD.ver = m[1]; updShow(); } }).catch(() => {}); }
  function updGo() { const q = (location.search || '').replace(/^\?/, '').split('&').filter(x => x && !/^(v|vchk)=/.test(x)); q.push('v=' + UPD.ver);
    location.replace(location.pathname + '?' + q.join('&') + (location.hash || '')); }
  function updShow() { let el = $('k-upd'); if (!UPD.ver) return;
    if (!el) { el = document.createElement('div'); el.id = 'k-upd'; el.className = 'k-upd'; root.appendChild(el); }
    el.innerHTML = `<span>새 버전이 있습니다 (지금 ${esc(RTS.BUILD)} → ${esc(UPD.ver)})</span><button id="k-updgo">지금 새로고침</button><button id="k-updx" aria-label="닫기">✕</button>`;
    el.querySelector('#k-updgo').onclick = updGo; el.querySelector('#k-updx').onclick = () => { el.hidden = true; UPD.shut = UPD.ver; };
    el.hidden = updBusy() || UPD.shut === UPD.ver; }
  const updTimer = setInterval(() => { const el = $('k-upd'); if (el && UPD.ver) el.hidden = updBusy() || UPD.shut === UPD.ver; if (Date.now() - UPD.at >= UPD.every) updCheck(); }, 5000);
  const updVis = () => { if (document.visibilityState === 'visible') updCheck(); };
  document.addEventListener('visibilitychange', updVis);
  setTimeout(updCheck, 3000);

  // ── 루프 ──────────────────────────────────────────────
  function layout() { const r = $('k-stage').getBoundingClientRect(), W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height)); if (view.width !== W || view.height !== H) { view.width = W; view.height = H; clampCam(); } }
  const ro = new ResizeObserver(layout); ro.observe($('k-stage'));
  // ── 성능 기록 수집, 그래픽 자동 조절, 성능 보고서 보내기·목록 → src/ui/app/perf.js ──
  const {
    PERF, perfCommit, perfFrame, perfHTML, perfBind, perfListOpen
  } = RTS.usePart(UI, 'perf');
  let lastT = performance.now(), acc = 0, raf = 0, alive = true; const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(now) { if (!alive) return; const L0 = performance.now(); raf = requestAnimationFrame(loop); if (now - lastT > 3000 && app.net && app.net.match && document.visibilityState === 'visible') { nlog('화면이 ' + ((now - lastT) / 1000).toFixed(1) + '초 동안 멈춤(기기가 바쁘거나 잠들었음)'); app.net.lastRx = Math.max(app.net.lastRx || 0, performance.now()); } /* 내 기기가 멈췄던 것이다. 그동안 쌓인 메시지를 처리할 시간을 주고, 상대가 응답 없다고 판단하지 않는다 */ const gapRaw = now - lastT, dt = Math.min(250, now - lastT); lastT = now; app.frame++; diagBeat(); if (app.frame % 3600 === 0) { const s0 = performance.now(); autoSave(); UI.autoMs = performance.now() - s0; } if (app.sp && app.sp.shown() && (!app.G || app.demo)) return; /* 특별 작전 화면이 덮고 있으면 뒤의 메뉴 배경 전투는 계산·그리기를 쉰다 */ const G = app.G; if (!G) return;
    if (app.net && (app.net.L || app.net.match) && !app.demo) { // 둘이 대전: 양쪽 입력이 모인 턴만 진행. 늦은 쪽이 따라잡도록 한 프레임에 최대 6틱
      const N = app.net; if (N.match) netTick(N, G);
      if (N.L && !app.paused && !G.over && app.G === G) { acc += dt; const per = 1000 / RTS.HZ; let n = 0, stuck = false; while (acc >= per && n < 6) { if (N.syncTo && RTS.syncPoint(G)) { doSync(); break; } if (!N.L.advance(G)) { stuck = true; acc = Math.min(acc, per * 3); break; } acc -= per; n++; }
        if (stuck) { N.waitMs = (N.waitMs || 0) + dt; if (N.waitMs > 3000 && !N.waitLog) { N.waitLog = 1; nlog('상대 입력을 3초 넘게 기다리는 중 · 마지막 수신 ' + nlogAgo(N.lastRx)); } } else { if (N.waitLog && N.waitMs > 3000) nlog('상대 입력 도착(' + (N.waitMs / 1000).toFixed(1) + '초 기다림)'); N.waitLog = 0; N.waitMs = 0; app.played(dt / 1000); } $('k-wait').hidden = !(N.waitMs > 700) || !!N.away || !!N.resync; }
      else { acc = 0; $('k-wait').hidden = true; } }
    else if (!app.paused && !app.lqHold && !G.over && (app.demo || !app.setOpen)) { acc += dt * (app.demo ? 1.5 : app.speed); const per = 1000 / RTS.HZ; let n = 0; while (acc >= per && n < 6) { RTS.step(G); acc -= per; n++; } if (n === 6) acc = 0; if (!app.demo) app.played(dt / 1000); }
    if (app.demo) { if (!reduce) { const fight = G.ents.find(e => e.firedAt > G.tick - 20 && RTS.defOf(e).kind === 'unit'); if (fight) { const tx = fight.x * TS - view.width / 2, ty = fight.y * TS - view.height / 2; cam.x += (tx - cam.x) * .006; cam.y += (ty - cam.y) * .006; clampCam(); } } }
    else { const m = app.mouse, sp = 14 / cam.z, e = 12; let dx = 0, dy = 0; if (keys.ArrowLeft) dx = -sp; if (keys.ArrowRight) dx = sp; if (keys.ArrowUp) dy = -sp; if (keys.ArrowDown) dy = sp;
      if (app.settings.edgeScroll && m.inside && !drag.on && matchMedia('(pointer:fine)').matches) { if (m.x < e) dx = -sp; else if (m.x > view.width - e) dx = sp; if (m.y < e) dy = -sp; else if (m.y > view.height - e) dy = sp; }
      if (dx || dy) { cam.x += dx; cam.y += dy; clampCam(); [m.wx, m.wy] = toWorld(m.x, m.y); }
      view.style.cursor = app.mode ? 'crosshair' : 'default';
      if (app.frame % 12 === 0) { renderHud(); renderObj(); { const sg = app.sel.join(); if (sg !== app.selVoice) { const u = app.sel.length && G.byId[app.sel[0]]; if (app.selVoice !== undefined && u && !u.dead && u.team === app.team && RTS.defOf(u).kind === 'unit') unitVoice(u, 'select'); app.selVoice = sg; } } // 고른 유닛 대답 // 셋 이상 게임에서 나만 전멸하면 패배를 알리고 관전으로 남는다(두 기기 계산은 계속 돌아야 한다)
        if (G.teams.length > 2 && !G.over && !app.outShown && G.teams[app.team] && (G.camp ? !G.ents.some(e => e.team === app.team && !e.dead) : G.teams[app.team].alive === 0)) { app.outShown = true; if (G.camp) notice('내 부대가 모두 쓰러졌습니다. 동료가 남아 있으면 미션은 계속됩니다', 'warn'); else finish(null, true); } } }
    if (app.frame % 15 === 0 && !app.demo) renderMini();
    if (music && app.frame % 12 === 0) { if (!app.demo && !G.over) { if (G.ents.some(e => e.team === app.team && e.firedAt > G.tick - 8)) app.heat = Math.max(app.heat || 0, .75); app.heat = (app.heat || 0) * .965; music.setIntensity(Math.max(app.heat, Math.min(.3, G.tick / 20 / 900))); } if (app.frame % 36 === 0) applyMusic(); }
    const simMs = PERF.simAcc; PERF.simAcc = 0; const d0 = performance.now(); R.draw(Math.min(1, acc / (1000 / RTS.HZ))); const drawMs = performance.now() - d0; if (R.terrainState && app.frame % 30 === 0) { const ts = R.terrainState(); if (ts.busy && app.terrainNote !== G && !LQ.el) { app.terrainNote = G; notice('지형을 그리는 중입니다. 잠시 거친 바닥으로 보이고 화면이 조금 끊길 수 있습니다', 'ok', 6000); } } if (!app.demo && app.frame % 6 === 0) { lqFrame(G); s3Frame(G); } if (app.net && app.net.loadSent) { app.net.loadSent = false; netSend({ t: 'ready' }); } perfFrame(G, gapRaw, simMs, drawMs, performance.now() - L0); } // 첫 화면(지형 굽기 포함)을 다 그렸다: 상대에게 기다림을 끝내게 한다
  // ── 진단 ── 태블릿처럼 개발자 도구가 없는 기기에서도 원인을 알 수 있게 기록한다.
  // ① 코드 오류: 화면 알림 + 저장(lastErr) ② 게임 중 탭이 강제로 다시 열림(메모리 부족 등): 게임 중이면 5초마다 표식(alive)을 남기고, 정상으로 끝나거나 직접 닫으면 지운다. 다음에 열 때 표식이 남아 있으면 시작 화면에 알린다
  const errRec = (msg, src, stack) => { UI.errN++; UI.errLast = String(msg || '').slice(0, 120) + (src ? ' (' + src + ')' : ''); const r = { at: Date.now(), msg: String(msg || '알 수 없는 오류').slice(0, 160), src: src || '', stack: String(stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 400), game: app.G && !app.demo ? diagWhat() : '' }; store.set('lastErr', JSON.stringify(r)); if (app.net) nlog('코드 오류: ' + r.msg + (r.src ? ' (' + r.src + ')' : '')); try { notice('오류: ' + r.msg + (r.src ? ' (' + r.src + ')' : ''), 'warn'); } catch (e) {} };
  const onErr = e => errRec(e.message || (e.error && e.error.message), (e.filename || '').split('/').pop() + ':' + (e.lineno || 0) + ':' + (e.colno || 0), e.error && e.error.stack);
  const onRej = e => { const r = e.reason; errRec('처리 안 된 오류: ' + (r && r.message || r), '', r && r.stack); };
  window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
  function diagWhat() { const G = app.G, N = app.net; return (G.camp ? (RTS.campDef(G.camp.id) || {}).title || G.camp.id : N ? '둘이 하기' : '혼자 하기') + (N ? (N.role === 'host' ? ' · 방장' : ' · 참가') : '') + ' · ' + Math.floor(G.tick / 1200) + '분 ' + Math.floor(G.tick / 20) % 60 + '초 진행' + (app.settings.lowSpec ? ' · 저사양 모드' : ' · 저사양 모드 꺼짐'); }
  function diagBeat() { const G = app.G, on = G && !app.demo && !G.over; if (on) { if (app.frame % 150 === 0 || !app.aliveOn) { store.set('alive', JSON.stringify({ at: Date.now(), what: diagWhat() })); app.aliveOn = true; } } else if (app.aliveOn) { store.del('alive'); app.aliveOn = false; } }
  const onHide = () => { store.del('alive'); app.aliveOn = false; perfCommit(); }; window.addEventListener('pagehide', onHide); // 새로고침·닫기는 강제 종료가 아니다
  { let a = null, er = null; try { a = JSON.parse(store.get('alive') || 'null'); er = JSON.parse(store.get('lastErr') || 'null'); } catch (e) {} store.del('alive');
    const fresh = x => x && Date.now() - x.at < 30 * 60 * 1000, ago = x => Math.max(0, Math.round((Date.now() - x.at) / 60000)) + '분 전';
    const L = []; if (fresh(a)) nlog('지난 게임이 정상으로 끝나지 않고 화면이 다시 열림(' + a.what + ') · 메모리 부족 등'); if (fresh(a)) L.push(`지난 게임이 정상으로 끝나지 않고 화면이 다시 열렸습니다(${a.what}, ${ago(a)}). 브라우저가 메모리 부족 등으로 탭을 다시 연 것일 수 있습니다.`);
    if (fresh(er)) L.push(`최근 오류(${ago(er)}): ${er.msg}${er.src ? ' · ' + er.src : ''}${er.game ? ' · ' + er.game : ''}`);
    if (L.length) { const el = $('k-diag'); el.textContent = L.join(' / '); el.hidden = false; el.title = er && er.stack || ''; } }
  renderMenu(); layout(); demo(); raf = requestAnimationFrame(loop);
  // 둘이 하기 중에 탭이 닫혔다 다시 열렸으면(새로고침·메모리 부족 등) 시작 화면을 거치지 않고 바로 다시 접속한다
  // ── 대사 녹음 모드(2026-11-30): 주소 뒤에 ?rec=voice 를 붙여 연다. 개척단 유닛 대사 48줄을 순서대로 기기 TTS로 읽는다.
  //    기기의 화면 녹화(소리: 미디어 소리)로 녹음해 올리면, 줄 사이 무음으로 잘라 voice/<유닛>-<종류>-<번호>.mp3 로 만든다.
  //    처음에 '삐' 한 번(기준점), 줄 사이 2.2초 무음, 끝에 '삐삐'. 화면에 지금 줄 번호·파일 이름·대사가 보인다.
  function voiceRec() { const S = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null, list = [];
    for (const u of Object.keys(RTS.UNIT_LINES)) if (u.startsWith('p_')) for (const k of RTS.VOICE_KINDS) (RTS.UNIT_LINES[u][k] || []).forEach((t, i) => list.push({ id: `${u}-${k}-${i + 1}`, t }));
    const el = document.createElement('div'); el.id = 'k-vrec'; el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b1220;color:#e8eef7;font:15px "IBM Plex Sans KR",sans-serif;padding:18px;overflow:auto';
    el.innerHTML = `<h2 style="margin:0 0 8px">대사 녹음 모드 · 개척단 ${list.length}줄</h2><p style="margin:4px 0;color:#9fb0c8">① 음성을 고른다 ② 기기 화면 녹화를 켠다(소리: 미디어 소리) ③ 시작 ④ 끝나면('삐삐') 녹화를 멈추고 파일을 Claude에게 보낸다. 녹음 중에는 다른 소리를 끈다.</p>
      <p>음성 <select id="vr-voice" style="font-size:15px;max-width:70vw"></select> 속도 <input id="vr-rate" type="range" min="0.7" max="1.3" step="0.05" value="1"> <span id="vr-rv">1.00</span></p>
      <p><button id="vr-go" style="font-size:18px;padding:8px 22px">시작</button> <button id="vr-stop" style="font-size:18px;padding:8px 22px">멈춤</button> <button id="vr-test" style="font-size:15px;padding:8px 14px">한 줄 들어 보기</button> <button id="vr-close" style="font-size:15px;padding:8px 14px">닫기</button></p>
      <div id="vr-now" style="font-size:26px;min-height:72px;margin:10px 0;color:#ffd27a"></div><ol id="vr-list" style="color:#9fb0c8;line-height:1.6"></ol>`;
    document.body.appendChild(el); const q = id => el.querySelector('#' + id), sel = q('vr-voice');
    q('vr-list').innerHTML = list.map(x => `<li><code>${x.id}</code> ${esc(x.t)}</li>`).join('');
    const fill = () => { if (!S) { sel.innerHTML = '<option>이 브라우저는 음성 읽기를 지원하지 않습니다</option>'; return; } const vs = S.getVoices().filter(v => RTS.VOICE_LANG.test(v.lang)); const cur = sel.value;
      sel.innerHTML = vs.length ? vs.map(v => `<option value="${esc(v.name)}">${esc(v.name)}${v.localService ? '' : ' (온라인)'}</option>`).join('') : '<option value="">한국어 음성이 없습니다</option>'; if (cur) sel.value = cur; };
    fill(); if (S) S.onvoiceschanged = fill;
    q('vr-rate').oninput = () => { q('vr-rv').textContent = (+q('vr-rate').value).toFixed(2); };
    let run = 0; const wait = ms => new Promise(r => setTimeout(r, ms));
    const beep = (n) => { try { const A = new (window.AudioContext || window.webkitAudioContext)(); for (let i = 0; i < n; i++) { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 1000; g.gain.value = .25; o.connect(g); g.connect(A.destination); o.start(A.currentTime + i * .35); o.stop(A.currentTime + i * .35 + .18); } setTimeout(() => A.close(), 1500); } catch (e) {} };
    const say = t => new Promise(res => { if (!S) return res(); const u = new SpeechSynthesisUtterance(t), v = S.getVoices().find(x => x.name === sel.value); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = RTS.LOCALE; u.rate = +q('vr-rate').value; u.pitch = 1; u.volume = 1;
      let done = false; const fin = () => { if (!done) { done = true; res(); } }; u.onend = fin; u.onerror = fin; setTimeout(fin, 8000); S.speak(u); });
    q('vr-test').onclick = () => { S && S.cancel(); say(list[1].t); };
    q('vr-go').onclick = async () => { const me = ++run; S && S.cancel(); const now = q('vr-now'); if (music) music.setVolume(0);
      for (let c = 3; c > 0; c--) { if (run !== me) return; now.textContent = `${c}초 뒤 시작`; await wait(1000); }
      beep(1); await wait(1500);
      for (let i = 0; i < list.length; i++) { if (run !== me) return; const x = list[i]; now.innerHTML = `${i + 1}/${list.length} · <code>${x.id}</code><br>${esc(x.t)}`; await say(x.t); await wait(2200); }
      if (run !== me) return; beep(2); now.textContent = `끝 · ${list.length}줄 · 음성: ${sel.value || '기본'} · 녹화를 멈추세요`; };
    q('vr-stop').onclick = () => { run++; S && S.cancel(); q('vr-now').textContent = '멈춤'; };
    q('vr-close').onclick = () => { run++; S && S.cancel(); el.remove(); };
  }
  if (typeof location !== 'undefined' && /[?&]rec=voice\b/.test(location.search)) setTimeout(voiceRec, 300);
  if (!opts.autostart) { const r = loadResume(); if (r) setTimeout(() => { if (alive && !app.net && (app.demo || !app.G)) netRejoin(r); }, 300); }
  if (opts.autostart) app.start(opts.autostart);
  app.destroy = () => { clearInterval(devTimer); clearInterval(pushTimer); clearInterval(svcTimer); document.removeEventListener('visibilitychange', svcVis); window.removeEventListener('online', svcOnline); clearInterval(playTimer); clearInterval(updTimer); document.removeEventListener('visibilitychange', updVis); if (app.net) netClose(true); if (music) music.stop(); window.removeEventListener('keydown', anyTap, true); window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej); window.removeEventListener('pagehide', onHide); root.removeEventListener('pointerup', guardTap, true); window.removeEventListener('keyup', guardTap, true); window.removeEventListener('popstate', onPop); window.removeEventListener('beforeunload', onBefore); window.removeEventListener('pagehide', autoSave); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('beforeinstallprompt', onInst); alive = false; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', offKey); root.innerHTML = ''; };
  return app;
};
