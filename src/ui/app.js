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
      else { const y = d.air ? wy + .6 : wy, q = Math.hypot(e.x - wx, e.y - y); if (q < d.r + .28 && q < bd) { bd = q; best = e; } } }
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


  // ── 둘이 대전: 방 만들기/참가, 연결, 시작 ─────────────
  // 연결 수단: WebRTC(PeerJS). 처음 연결을 이어 줄 때만 PeerJS 공용 서버를 쓰고, 이후 게임 데이터는 두 기기가 직접 주고받는다.
  // 직접 연결이 안 되는 망(LTE·5G 등)에서는 TURN 중계 서버가 데이터를 대신 전달한다. 중계를 거쳐도 WebRTC 암호화(DTLS)는 그대로라 중계 서버는 내용을 볼 수 없다.
  // TURN_URL: Metered(Open Relay) 무료 계정의 자격 증명 주소. 비워 두면 PeerJS 기본 설정을 쓴다.
  //   형식: https://앱이름.metered.live/api/v1/turn/credentials?apiKey=키
  //   키가 공개 코드에 들어가 남이 쓸 수도 있다. 카드를 등록하지 않은 무료 계정이면 과금될 수 없고, 최악의 경우 그달 무료 사용량(500MB)이 바닥나 중계만 안 된다(직접 연결은 계속 된다).
  const TURN_URL = 'https://activewith.metered.live/api/v1/turn/credentials?apiKey=32e536f66c0e0d31bf2b6d5eda04ff5e39f0';
  const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  let ICE = null, iceAt = 0;
  // 중계 서버 목록을 받아 둔다(1시간 재사용). 실패하면 null → PeerJS 기본 설정으로 연결한다
  function iceLoad() {
    if (!TURN_URL) return Promise.resolve(null);
    if (ICE && Date.now() - iceAt < 3600e3) return Promise.resolve(ICE);
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => ctl && ctl.abort(), 5000);
    return fetch(TURN_URL, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('turn ' + r.status))))
      .then(list => { if (!Array.isArray(list) || !list.length) throw new Error('turn empty'); ICE = STUN.concat(list); iceAt = Date.now(); return ICE; })
      .catch(() => ICE).finally(() => clearTimeout(t));
  }
  const peerOpts = () => (ICE ? { debug: 0, config: { iceServers: ICE } } : { debug: 0 });
  // PeerJS 1.5의 JSON 연결은 메시지 하나가 16,300바이트(UTF-8)를 넘으면 보내지 않고 오류만 낸다(Message too big for JSON channel).
  // 한글은 1자 3바이트이므로 4천 자(최대 약 1만 2천 바이트 + 머리말)씩 나눈다. 예전 3만 자는 실제 PeerJS에서 한 조각도 가지 않아 재접속·기기 옮기기가 실패했다
  const NET_CHUNK = 4000;
  // 게임 화면을 만드는 동안(지형 굽기 등) 기기가 멈출 수 있다. 시작·재접속 직전에 'loading'을 보내면 상대는 이 시간까지 기다린다. A7 Lite 최종장에서 약 30초 멈춤을 측정함(연결 기록)
  const LOAD_GRACE = 90000;
  const PEER_SRC = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', PEER_PREFIX = 'kjh-rts01-';
  const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function peerLib() { return Promise.all([peerScript(), iceLoad()]).then(r => r[0]); }
  function peerScript() { if (window.Peer) return Promise.resolve(window.Peer); return new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = PEER_SRC; sc.onload = () => (window.Peer ? ok(window.Peer) : no(new Error('load'))); sc.onerror = () => no(new Error('load')); document.head.appendChild(sc); }); }
  const myName = () => (store.get('name') || '').trim().slice(0, 12) || '플레이어';
  function netOpen() { const rec = loadResume(); if (rec) { netRejoin(rec); return; } // 끊긴 대전이 있으면 방 만들기·참가 대신 바로 다시 접속한다(대기실·진영 선택·학습 미션을 거치지 않는다)
    if (app.net) netClose(true); app.net = { stage: 'choose', hc: ['none', 'none'], mode: ['coop', 'duel', 'camp'].includes(store.get('netMode')) ? store.get('netMode') : 'vs', campId: store.get('netCamp') || null, campLv: store.get('netCampLv') || 'normal', fac1: null, boost: RTS.COOP.boost }; $('k-start').hidden = true; $('k-net').hidden = false; renderNet(); }
  function netClose(bye) { const N = app.net; if (!N) return; nlog('둘이 하기 닫음' + (bye ? '(상대에게 알림)' : '')); voiceReset(); app.net = null; netLockFree(N); chat.list = []; $('k-chatbox').hidden = true; renderChat(); $('k-netchat').hidden = true; try { if (bye && N.conn && N.conn.open) N.conn.send({ t: 'bye' }); } catch (e) {} setTimeout(() => { try { N.conn && N.conn.close(); } catch (e) {} try { N.peer && N.peer.destroy(); } catch (e) {} }, 150); $('k-wait').hidden = true; awayHide(); $('k-net').hidden = true; }
  function netSend(m) { const N = app.net; if (N && N.conn && N.conn.open) N.conn.send(m); }
  function netStatus(text, bad) { if (!app.net) return; app.net.status = text; app.net.bad = !!bad; renderNet(); }
  function netFail(err) { const N = app.net; if (!N) return; const ty = err && err.type; nlog('연결 실패: ' + (ty || (err && err.message) || '?'));
    const msg = ty === 'peer-unavailable' ? '그 번호의 방이 없습니다. 방장 화면의 번호를 다시 확인하세요.' : ty === 'network' || ty === 'server-error' || ty === 'socket-error' || (err && err.message === 'load') ? '연결 서버에 닿지 않습니다. 인터넷 연결을 확인하세요.' : ty === 'browser-incompatible' ? '이 브라우저는 기기 간 연결을 지원하지 않습니다. Chrome을 쓰세요.' : '연결 오류: ' + (ty || (err && err.message) || '알 수 없음');
    if (N.match) { renderAway(); return; } if (N.stage === 'rejoin') { netStatus(msg, true); return; } if (N.L && app.G && !app.G.over) netLost(); else { N.stage = N.role === 'host' && N.stage === 'lobby' ? 'host' : N.stage; netStatus(msg, true); } }
  function wireConn(conn) { const N = app.net; N.conn = conn;
    conn.on('open', () => { if (app.net !== N) return; nlog('연결 열림(대기실) · ' + (conn.peer || '')); N.stage = 'lobby'; N.status = ''; if (N.role === 'guest') conn.send({ t: 'hello', name: myName(), build: RTS.BUILD, left: gamesLeftNum() }); else sendLobby(); renderNet(); setTimeout(perfPeerSend, 1500); });
    conn.on('data', m => { if (app.net === N && N.conn === conn) netMsg(m); });
    conn.on('close', () => { if (app.net !== N || N.conn !== conn) return; nlog('연결 닫힘 · 마지막 수신 ' + nlogAgo(N.lastRx)); voiceReset(); if (N.match) netAway('상대 기기와 연결이 끊겼습니다'); else { N.conn = null; N.stage = N.role === 'host' ? 'host' : 'choose'; netStatus('상대와 연결이 끊겼습니다.', true); } });
    conn.on('error', e => { nlog('연결 오류: ' + ((e && (e.type || e.message)) || '?')); if (N.conn === conn) netFail(e); }); }
  async function netHost() { const N = app.net; N.role = 'host'; N.stage = 'host'; netStatus('연결 준비 중…'); let Peer; try { Peer = await peerLib(); } catch (e) { return netFail(e); } if (app.net !== N) return;
    const tryCode = left => { N.code = String(1000 + Math.floor(Math.random() * 9000)); const peer = N.peer = new Peer(PEER_PREFIX + N.code, peerOpts());
      peer.on('open', () => { if (app.net === N) netStatus('상대 기기에서 이 번호를 입력하세요.'); });
      peer.on('call', call => onCall(N, call));
      peer.on('connection', conn => onConnection(N, conn));
      peer.on('error', err => { if (app.net !== N) return; nlog('연결 서버 오류(방장): ' + err.type); if (err.type === 'unavailable-id' && left > 0 && !N.match) { peer.destroy(); tryCode(left - 1); } else if (err.type === 'peer-unavailable') rejoinMiss(N); else netFail(err); });
      peer.on('disconnected', () => { if (app.net === N) nlog('연결 서버와 끊김 → 다시 붙기'); if (app.net === N && (!N.conn || N.match) && !peer.destroyed) try { peer.reconnect(); } catch (e) {} });
      peer.on('close', () => { if (app.net === N && N.peer === peer) N.peer = null; }); };
    tryCode(4); }
  async function netJoin(code) { const N = app.net; if (!/^\d{4}$/.test(code)) return netStatus('방 번호 숫자 4자리를 입력하세요.', true); { const rec = loadResume(); if (rec && rec.code === code) { netRejoin(rec); return; } } N.role = 'guest'; N.code = code; N.stage = 'joining'; netStatus('방을 찾는 중…'); let Peer; try { Peer = await peerLib(); } catch (e) { return netFail(e); } if (app.net !== N) return;
    const peer = N.peer = new Peer(peerOpts()); peerCommon(N, peer); peer.on('error', err => { if (app.net !== N) return; if (N.match) { if (err.type === 'peer-unavailable') rejoinMiss(N); else netFail(err); return; } N.stage = 'choose'; netFail(err); });
    peer.on('open', () => { if (app.net !== N) return; const conn = peer.connect(PEER_PREFIX + code, { reliable: true, serialization: 'json' }); wireConn(conn); setTimeout(() => { if (app.net === N && N.stage === 'joining') { N.stage = 'choose'; netStatus('방에 연결하지 못했습니다. 방 번호와 두 기기의 인터넷 연결을 확인하세요.', true); } }, 15000); }); }
  // 방장이 정하는 내용: 전장, 진영(상대는 다른 진영), 팀별 핸디캡
  // 두 사람은 서로 다른 진영을 고른다. 남은 진영이 중립세력(AI)이 된다. 협동이면 중립세력과 둘이 싸우고, 대전이면 셋이 서로 싸운다
  const lobbyOf = () => { const N = app.net, fs = Object.keys(RTS.defs.factions), mine = app.cfg.faction, coop = N.mode === 'coop', duel = N.mode === 'duel', other = N.fac1 && (N.fac1 !== mine || N.mode !== 'camp') ? N.fac1 : fs.find(x => x !== mine); /* 같은 진영도 고를 수 있다(캠페인은 이야기 때문에 서로 달라야 함) */
    const camp = N.mode === 'camp' && N.campId && RTS.campDef(N.campId) ? { id: N.campId, level: campLv(RTS.campDef(N.campId), N.campLv || 'normal') } : null;
    return { map: app.cfg.map, factions: [mine, other], hc: N.hc.slice(), names: [myName(), N.peerName || '상대'], build: RTS.BUILD, coop: coop || !!camp, duel: duel && !camp, camp, enemy: RTS.restFaction([mine, other]), boost: N.boost, level: RTS.COOP.level, fog: app.settings.fog !== false }; };
  function sendLobby() { if (app.net && app.net.role === 'host') netSend({ t: 'lobby', lobby: lobbyOf() }); }
  function netMsg(m) { const N = app.net; if (!m || typeof m !== 'object') return; N.lastRx = performance.now();
    if (m.t === 'turn') { if (N.L) N.L.receive(m); else if (!N.match && !N.resync) (N.early = N.early || []).push(m); return; }
    if (m.t === 'ping') return;
    if (m.t === 'loading') { N.peerLoad = performance.now(); nlog('상대 기기가 화면을 준비하는 중(최대 ' + LOAD_GRACE / 1000 + '초 기다림)'); return; }
    if (m.t === 'ready') { if (N.peerLoad) nlog('상대 기기 화면 준비 끝(' + ((performance.now() - N.peerLoad) / 1000).toFixed(1) + '초)'); N.peerLoad = 0; return; }
    if (m.t === 'sync' || m.t === 'sync-end' || m.t === 'rejoin-no') { rejoinMsg(N, m); return; }
    if (m.t === 'hello' && N.role === 'host') { N.peerName = String(m.name || '상대').slice(0, 12); N.peerBuild = String(m.build || '이전 버전'); N.peerLeft = m.left === undefined ? null : m.left; sendLobby(); renderNet(); return; }
    if (m.t === 'games') { N.peerLeft = m.left; renderNet(); return; } // 상대 기기의 오늘 남은 게임 수(무제한이면 -1)
    if (m.t === 'lobby' && N.role === 'guest') { if (N.match || N.resync) return; N.lobby = m.lobby; renderNet(); return; }
    if (m.t === 'rejoin') { onRejoinMsg(N, N.conn, m); return; } // 방 화면에서 남은 기기의 재연결을 받은 경우
    if (m.t === 'rejoin-flip') { if (N.match) acceptRejoin(N, N.conn, m); return; } // 내가 찾아간 쪽이 상태가 없는 기기였다: 내가 상태를 보낸다
    if (m.t === 'start' && N.role === 'guest') { netStart(m.opts, 1); return; }
    if (m.t === 'pause') { togglePause(!!m.on); return; }
    if (m.t === 'learn') { N.peerLearn = m.ok ? String(m.id) : null; renderNet(); return; }
    if (m.t === 'perf') { perfPeerRecv(m); return; } // 상대 기기 성능 보고서
    if (m.t === 'chat') { chatAdd(false, peerName(), String(m.text || '').slice(0, 80)); return; }
    if (m.t === 'voice') { notice(m.on ? peerName() + ' 님이 마이크를 켰습니다' + (voice.stream ? '' : ' · 음성 켜기로 내 마이크도 켤 수 있습니다') : peerName() + ' 님이 마이크를 껐습니다', 'ok'); return; }
    if (m.t === 'bye') { nlog('상대가 나감(bye)'); if (N.match && app.G && !app.G.over) netAway('상대가 대전 화면을 나갔습니다'); else { N.conn = null; N.stage = N.role === 'host' ? 'host' : 'choose'; netStatus('상대가 나갔습니다.', true); } } }
  function netBegin() { const N = app.net; if (timeUp()) { startRest(timeUp()); return; } if (!gamesLeftNum()) { gamesBlock(() => netBegin()); return; } if (N.peerLeft === 0) { notice('상대 기기의 오늘 놀이 횟수가 끝났습니다. 상대 기기에서 부모님 미션으로 풀어야 합니다', 'warn'); return; } const lb = lobbyOf(); if (lb.camp) { const o = RTS.campGameOpts(lb.camp.id, lb.camp.level, 1 + Math.floor(Math.random() * 99999), app.settings, campLoad().carry, { duo: true, chal: chalNow(campLoad()), factions: lb.factions, names: lb.names }); netSend({ t: 'start', opts: o }); netStart(o, 0); return; }
    const opts = RTS.netGameOpts({ map: lb.map, seed: 1 + Math.floor(Math.random() * 99999), settings: RTS.econSettings(app.settings, lb.camp ? 'std' : 'random'), factions: lb.factions, names: lb.names, hc: lb.hc, coop: lb.coop, duel: lb.duel, enemy: lb.enemy, boost: lb.boost, level: lb.level });
    netSend({ t: 'start', opts }); netStart(opts, 0); }
  function netStart(opts, team) { const N = app.net, o = JSON.parse(JSON.stringify(opts)); // 두 기기가 똑같은 값으로 만들도록 방장도 같은 직렬화를 거친다
    app.demo = false; app.team = team; app.speed = 1; app.paused = false; N.waitMs = 0;
    awayHide(); N.away = null; N.L = RTS.Lockstep({ team, send: netSend, onDesync }); N.match = true; N.team = team; N.lastRx = performance.now(); N.other = N.conn && N.conn.peer; netLockHold(N); saveResume(); nlog(`대전 시작 · ${N.role === 'host' ? '방장' : '참가'} · 방 ${N.code} · ${o.camp ? (RTS.campDef(o.camp.id) || {}).title || o.camp.id : o.coop ? '협동' : o.duel ? '1:1' : '서로 대전'} · 버전 ${RTS.BUILD} · ${app.settings.lowSpec ? '저사양' : '일반'} 화면`);
    for (const m of N.early || []) N.L.receive(m); N.early = null; gameCount(); if (N.role === 'guest') netSend({ t: 'games', left: gamesLeftNum() }); // 둘이 하기 판도 기기마다 센다

    $('k-net').hidden = true; $('k-again').hidden = true; netSend({ t: 'loading' }); N.loadSent = true; const NG = RTS.createGame(o); showGame(NG); fogWarn(NG); notice(o.camp ? `캠페인 시작: ${RTS.campDef(o.camp.id).title}. 동료 ${o.players[1 - team].name}와 함께` : o.coop ? `협동 시작. 동료 ${o.players[1 - team].name}와 함께 ${o.players[2].name}을 무찌르세요` : team === 0 ? '대전 시작. 상대: ' + o.players[1].name : '대전 시작. 상대: ' + o.players[0].name, 'ok'); }
  // ── 둘이 대전 재접속 ─────────────────────────────────
  // 한쪽 기기가 나가거나 연결이 끊기면, 남은 기기는 게임을 멈춘 채 기다린다(대전 중단으로 끝내지 않는다).
  // 나간 기기는 시작 화면의 '대전 다시 접속'으로 남은 기기의 peer에 다시 연결한다(방장이 나갔어도 같은 방식).
  // 남은 기기는 턴 경계에서 게임 상태를 보내고, 두 기기 모두 그 상태를 복원해 새 Lockstep으로 이어 간다.
  // 둘 다 화면에 남아 있는데 연결만 끊긴 경우에는 1번(참가자) 기기가 몇 초마다 다시 연결을 시도한다.
  const RESUME_MS = 30 * 60 * 1000;
  function saveResume() { const N = app.net; if (!N || !N.match || !N.conn) return; N.other = N.conn.peer;
    store.set('netResume', JSON.stringify({ code: N.code, team: N.team, role: N.role, other: N.other, build: RTS.BUILD, at: Date.now(), peerName: peerName() })); }
  function loadResume() { try { const r = JSON.parse(store.get('netResume') || 'null'); return r && r.build === RTS.BUILD && Date.now() - r.at < RESUME_MS && /^\d{4}$/.test(r.code) ? r : null; } catch (e) { return null; } }
  function dropResume() { store.del('netResume'); }
  // 내 기기를 다시 찾을 수 있는 예비 peer 이름: 방장은 방 번호 그대로, 참가자는 방 번호 + g
  const homeId = (N, role) => PEER_PREFIX + N.code + (role === 'host' ? '' : 'g');
  const rejoinIds = N => { const fb = homeId(N, N.role === 'host' ? 'guest' : 'host'); return N.other && N.other !== fb ? [N.other, fb] : [fb]; };
  function peerCommon(N, peer) {
    peer.on('open', id => { if (app.net === N) nlog('연결 서버 접속 · ' + id); });
    peer.on('error', err => { if (app.net === N) nlog('연결 서버 오류: ' + (err && err.type)); });
    peer.on('call', call => onCall(N, call));
    peer.on('connection', conn => onConnection(N, conn));
    peer.on('disconnected', () => { if (app.net === N) nlog('연결 서버와 끊김 → 다시 붙기'); if (app.net === N && (N.match || N.stage === 'rejoin') && !peer.destroyed) try { peer.reconnect(); } catch (e) {} });
    peer.on('close', () => { if (app.net === N && N.peer === peer) N.peer = null; }); }
  function onConnection(N, conn) {
    if (app.net !== N) { conn.on('open', () => conn.close()); return; }
    if (N.match || N.stage === 'rejoin') { wireRejoinIn(N, conn); return; } // 대전 중이거나 다시 접속하는 중: 재접속 연결만 받는다
    if (N.conn || N.role !== 'host') { conn.on('open', () => conn.close()); return; }
    wireConn(conn); }
  // 재접속용으로 들어온 연결. 'rejoin'(상대가 이어 하려 함) 또는 대전 중 방장에게 온 'hello'(상대가 방 번호로 참가함)를 받는다
  function wireRejoinIn(N, conn) {
    conn.on('data', m => { if (app.net !== N || !m) return; if (N.conn === conn) { netMsg(m); return; }
      if (m.t === 'rejoin' || m.t === 'hello') nlog(`들어온 연결: ${m.t} · 팀 ${m.team} · 상태 ${m.keep ? '있음' : '없음'} · ${conn.peer || ''}`);
      if (m.t === 'rejoin') onRejoinMsg(N, conn, m);
      else if (m.t === 'hello' && helloRejoin(N)) acceptRejoin(N, conn, { team: 1 - N.team, build: m.build, name: m.name }); });
    conn.on('close', () => { if (app.net !== N || N.conn !== conn) return; nlog('재접속 연결 닫힘 · 마지막 수신 ' + nlogAgo(N.lastRx)); voiceReset(); N.conn = null; N.resync = false;
      if (N.match && app.G && !app.G.over) netAway('상대 기기와 연결이 끊겼습니다'); else if (N.stage === 'rejoin') { netStatus('연결이 끊겼습니다. 다시 찾는 중…', true); rejoinMiss(N); } });
    conn.on('error', e => { if (e && e.type === 'message-too-big') notice('연결 오류: 보낼 데이터가 너무 큽니다', 'warn'); }); }
  // 대전 중인 방장에게 방 번호로 참가가 들어오면, 끊긴 상대가 다시 들어온 것으로 보고 바로 이어 간다(대기실을 거치지 않는다)
  const helloRejoin = N => N.match && N.role === 'host' && app.G && !app.G.over && !app.demo && (N.away || !N.conn || !N.conn.open || performance.now() - (N.lastRx || 0) > 3000);
  // 'rejoin' 받음: 내가 게임 상태를 가졌으면 보내 주고, 없으면(나도 다시 접속하는 중) 상대에게 상태를 보내 달라고 한다
  function onRejoinMsg(N, conn, m) { if (!conn) return;
    if (N.match) { acceptRejoin(N, conn, m); return; }
    const no = (why, over) => { nlog('재접속 거절: ' + why); try { conn.send({ t: 'rejoin-no', why, over }); } catch (e) {} setTimeout(() => { try { conn.close(); } catch (e) {} }, 400); };
    if (N.stage !== 'rejoin' || N.team === undefined) { no('상대 기기에 이어 할 대전 기록이 없습니다'); return; }
    if (!m.keep) { no('두 기기 모두 게임 상태가 없어 이어 할 수 없습니다', true); dropResume(); N.dead = true; netStatus('두 기기 모두 게임 상태가 없어 이어 할 수 없습니다. 새로 하기를 누르세요.', true); return; }
    if (m.build !== RTS.BUILD) { no('두 기기의 버전이 다릅니다. 새로고침해 같은 버전으로 맞추세요'); return; }
    if (m.team !== 1 - N.team) { no('이 대전의 참가자가 아닙니다'); return; }
    if ((N.conn && N.conn !== conn) || (N.tryConn && N.tryConn !== conn)) { try { conn.close(); } catch (e) {} return; } // 내가 건 연결이 진행 중이면 그쪽으로 받는다
    N.conn = conn; N.resync = true; N.syncBuf = []; N.lastRx = performance.now(); if (m.name) N.peerName = String(m.name).slice(0, 12);
    nlog('상대도 다시 접속 중 → 상대가 상태를 보내도록 요청(flip)'); conn.send({ t: 'rejoin-flip', team: N.team, build: RTS.BUILD, name: myName() }); netStatus('연결됨. 게임 상태를 받는 중…'); }
  function acceptRejoin(N, conn, m) {
    const G = app.G, over = !G || G.over || app.demo;
    // 지금 연결이 살아 있고 3초 안에 메시지를 받았으면 새 요청을 받지 않는다(같은 기기의 다른 창 등). 정말 끊겼으면 3초 뒤 다음 시도에서 받는다
    const live = N.conn && N.conn !== conn && N.conn.open && !N.away && !N.resync && performance.now() - (N.lastRx || 0) < 3000;
    const why = over ? '대전이 이미 끝났습니다' : live ? '이 대전은 다른 창에서 진행 중입니다. 이 창은 닫아 주세요' : m.build !== RTS.BUILD ? '두 기기의 버전이 다릅니다. 새로고침해 같은 버전으로 맞추세요' : m.team !== 1 - N.team ? '이 대전의 참가자가 아닙니다' : '';
    if (why) { nlog('재접속 거절: ' + why); try { conn.send({ t: 'rejoin-no', why, over }); } catch (e) {} setTimeout(() => { try { conn.close(); } catch (e) {} }, 400); return; }
    nlog('재접속 받음 → 게임 상태 보낼 준비');
    const old = N.conn; N.conn = conn; if (old && old !== conn) try { old.close(); } catch (e) {}
    if (N.tryConn && N.tryConn !== conn) { const t = N.tryConn; N.tryConn = null; try { t.close(); } catch (e) {} }
    if (!N.L && N.Lkeep) N.L = N.Lkeep; N.resync = false; N.syncBuf = null; // 재연결 시도 중 잠시 내려 둔 Lockstep을 되살린다(넘길 입력과 턴 경계까지 진행에 필요)
    if (m.name) N.peerName = String(m.name).slice(0, 12);
    voiceReset(); N.away = null; N.lastRx = performance.now(); app.paused = false; N.syncTo = { team: m.team };
    if (RTS.syncPoint(G)) doSync(); else renderAway(); // 멈춰 기다리던 기기는 항상 턴 경계에 있다. 아니면 루프가 경계까지 진행한 뒤 보낸다
  }
  function doSync() { const N = app.net, G = app.G, team = N.syncTo.team; N.syncTo = null;
    const n = G.tick / RTS.NET.TURN, carry = N.L ? N.L.carry() : [], json = RTS.serialize(G), CH = NET_CHUNK, parts = Math.ceil(json.length / CH);
    for (let i = 0; i < parts; i++) netSend({ t: 'sync', i, n: parts, d: json.slice(i * CH, (i + 1) * CH) });
    netSend({ t: 'sync-end', start: n, team }); nlog(`게임 상태 보냄 · ${parts}조각 · ${json.length}자 · 턴 ${n}`);
    resumeMatch(RTS.deserialize(json), N.team, n, carry); // 받는 쪽과 똑같이 복원한 상태에서 시작해야 두 기기가 같다
    notice(peerName() + ' 님이 다시 접속했습니다. 이어서 진행합니다', 'ok'); saveResume(); }
  function resumeMatch(G, team, start, carry) { const N = app.net;
    N.L = RTS.Lockstep({ team, send: netSend, onDesync, start, carry }); N.Lkeep = null; N.match = true; netLockHold(N); N.team = team; N.away = null; N.resync = false; N.syncTo = null; N.waitMs = 0; N.endShown = false;
    const keep = app.G && !app.demo && app.team === team ? { x: cam.x, y: cam.y, z: cam.z, sel: app.sel.slice(), out: app.outShown } : null;
    app.team = team; app.demo = false; app.speed = 1; app.paused = false; $('k-net').hidden = true; $('k-again').hidden = true;
    netSend({ t: 'loading' }); N.loadSent = true; showGame(G); if (keep) { cam.z = keep.z; cam.x = keep.x; cam.y = keep.y; clampCam(); app.sel = keep.sel.filter(i => G.byId[i]); app.outShown = keep.out; }
    renderAway(); updateSpeed(); }
  function netAway(why) { const N = app.net; if (!N || !N.match || !app.G || app.G.over) return; nlog('연결 끊김 창: ' + (why || '') + ' · 마지막 수신 ' + nlogAgo(N.lastRx) + ' · 게임 ' + Math.floor(app.G.tick / 20) + '초');
    const old = N.conn; N.conn = null; if (old) try { old.close(); } catch (e) {}
    voiceReset(); N.resync = false; N.syncTo = null; N.syncBuf = null; if (!N.L && N.Lkeep) N.L = N.Lkeep; if (!N.away) N.away = { at: performance.now() }; N.away.why = why || N.away.why; $('k-wait').hidden = true;
    ensurePeer(N); renderAway(); }
  // 연결 끊김 창 닫기. 둘이 하기를 끝내면(netClose) 반드시 부른다. renderAway는 대전 중 루프(netTick)에서만 불려서, 여기서 닫지 않으면 메뉴·둘이 하기 화면에 창이 남는다
  function awayHide() { const el = $('k-away'); el.hidden = true; el.dataset.sig = ''; el.innerHTML = ''; }
  function renderAway() { const N = app.net, el = $('k-away'); if (!N || !N.match || !N.away || (app.G && app.G.over)) { el.hidden = true; return; }
    const sec = Math.floor((performance.now() - N.away.at) / 1000), t = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    const sig = (N.away.why || '') + '|' + !!N.resync + '|' + (N.peer ? 1 : 0); if (el.hidden || el.dataset.sig !== sig) { el.dataset.sig = sig;
      el.innerHTML = `<b>${esc(peerName())} 님과 연결이 끊겼습니다</b><p>${esc(N.away.why || '')}</p><p>${N.resync ? '다시 연결하는 중…' : `상대가 시작 화면의 <b>대전 다시 접속</b>을 누르면 지금 상태에서 이어서 합니다.${N.team === 1 ? ' 이 기기도 몇 초마다 다시 연결을 시도합니다.' : ''}`}</p><p class="k-small">기다린 시간 <span id="k-awayt">${t}</span>${N.peer ? '' : ' · 연결 서버에 다시 붙는 중'}</p><div class="k-go"><button id="k-awaylog">연결 기록</button><button id="k-awayquit">대전 끝내기</button></div>`;
      el.querySelector('#k-awayquit').onclick = () => { dropResume(); app.toMenu(); }; el.querySelector('#k-awaylog').onclick = showNetLog; el.hidden = false; }
    else { const x = el.querySelector('#k-awayt'); if (x) x.textContent = t; } }
  // 남은 기기의 peer가 없어졌으면(연결 서버 오류 등) 예비 이름으로 다시 만든다. 나간 기기는 예비 이름으로도 찾아온다
  async function ensurePeer(N) { if (N.peer && !N.peer.destroyed) { if (N.peer.disconnected) try { N.peer.reconnect(); } catch (e) {} return; }
    if (N.making) return; N.making = true; let Peer; try { Peer = await peerLib(); } catch (e) { N.making = false; return; } if (app.net !== N) return;
    const peer = N.peer = new Peer(homeId(N, N.role), peerOpts()); peerCommon(N, peer);
    peer.on('open', () => { N.making = false; renderAway(); });
    peer.on('error', err => { if (app.net !== N) return; if (err.type === 'peer-unavailable') { rejoinMiss(N); return; } if (err.type === 'unavailable-id') { N.making = false; try { peer.destroy(); } catch (e) {} if (N.peer === peer) N.peer = null; setTimeout(() => { if (app.net === N && N.away) ensurePeer(N); }, 5000); } }); }
  // 다시 연결: 상대 peer(이전 연결 상대, 없으면 예비 이름)에 연결하고 'rejoin'을 보낸다
  function tryRejoin(N) { const P = N.peer; N.lastTry = performance.now(); if (N.dead) return; // 이어 할 수 없다고 확인됨(대전 끝남·두 기기 모두 상태 없음)
    if (!P || P.destroyed || !P.open) { if (N.stage === 'rejoin' && !P) netStatus('연결 서버에 접속하는 중…'); if (N.match) ensurePeer(N); return; }
    const ids = rejoinIds(N), id = ids[(N.tryI = (N.tryI || 0) + 1) % ids.length];
    nlog('다시 연결 시도 → ' + id); let conn; try { conn = P.connect(id, { reliable: true, serialization: 'json' }); } catch (e) { nlog('시도 실패: ' + (e && e.message)); return; } N.tryConn = conn;
    const to = setTimeout(() => { if (N.tryConn === conn) { nlog('다시 연결 8초 안에 안 열림'); N.tryConn = null; try { conn.close(); } catch (e) {} rejoinMiss(N); } }, 8000);
    conn.on('open', () => { if (app.net !== N || N.tryConn !== conn) return; clearTimeout(to); N.tryConn = null; nlog('다시 연결 열림 → 상태 요청');
      const old = N.conn; N.conn = conn; if (old && old !== conn) try { old.close(); } catch (e) {}
      if (N.L) N.Lkeep = N.L; N.L = null; N.resync = true; N.syncBuf = []; N.lastRx = performance.now(); // 받은 상태로 갈아탄다. 그 전까지는 게임을 진행하지 않는다
      conn.send({ t: 'rejoin', team: N.team, build: RTS.BUILD, name: myName(), keep: !!(N.match && app.G && !app.G.over) }); // keep: 나도 게임 상태를 가졌다(상대가 상태 없는 기기면 내가 보낸다)
      if (N.match) renderAway(); else netStatus('연결됨. 게임 상태를 받는 중…'); });
    conn.on('data', m => { if (app.net === N && N.conn === conn) netMsg(m); });
    conn.on('close', () => { if (app.net !== N || N.conn !== conn) return; nlog('다시 연결한 연결 닫힘'); N.conn = null; N.resync = false;
      if (N.match && app.G && !app.G.over) netAway('다시 연결하는 중에 끊겼습니다'); else if (N.stage === 'rejoin') { N.match = false; netStatus('연결이 끊겼습니다. 다시 찾는 중…', true); rejoinMiss(N); } });
    conn.on('error', () => {}); }
  function rejoinMiss(N) { if (app.net !== N) return; N.tryConn = null; N.miss = (N.miss || 0) + 1; if (N.miss <= 3 || N.miss % 10 === 0) nlog('상대 기기 못 찾음 (' + N.miss + '회)');
    if (N.stage === 'rejoin' && !N.match && !N.dead) { // 찾을 때까지 계속 시도한다. 상대 기기가 이 기기를 먼저 찾아와도 바로 이어진다
      if (N.miss < 6) netStatus(`상대 기기를 찾는 중… (${N.miss})`); else netStatus(`상대 기기를 아직 찾지 못했습니다 (${N.miss}회). 상대 기기에 대전 화면이 켜져 있는지 확인하세요. 찾으면 바로 이어집니다. 상대가 대전을 끝냈다면 이어서 할 수 없습니다.`, true);
      clearTimeout(N.missT); N.missT = setTimeout(() => { if (app.net === N && N.stage === 'rejoin' && !N.match && !N.conn && !N.tryConn) tryRejoin(N); }, N.miss < 6 ? 1500 : 4000); } }
  // 시작 화면에서 다시 접속(나간 기기). 게임 상태가 없으므로 상대에게서 받는다
  // ── 한 기기 한 창(2026-11-30): 같은 브라우저(크롬 탭·홈 화면 앱 창은 저장 공간을 같이 쓴다)에서 대전 중인 창이 잠금(Web Locks)을 쥔다.
  //    다른 창이 열리거나 숨어 있던 창이 다시 로드되어도 잠금이 잡혀 있으면 자동·수동 '대전 다시 접속'을 하지 않는다.
  //    (예전: 그 창이 다시 접속하면 상대 기기가 지금 쓰던 연결을 끊고 그쪽으로 붙어, 원래 창에 '연결 끊김'이 되풀이됐다)
  //    잠금은 창이 닫히거나 브라우저가 탭을 버리면 저절로 풀린다. 그때는 정상적인 다시 접속이다.
  const NET_LOCK = 'kjh-rts01:net';
  function netLockHold(N) { if (!N || N.lockOn || typeof navigator === 'undefined' || !navigator.locks) return; N.lockOn = true;
    navigator.locks.request(NET_LOCK, () => new Promise(res => { N.lockFree = res; if (app.net !== N) res(); })).catch(() => {}); }
  function netLockFree(N) { if (N && N.lockFree) { const f = N.lockFree; N.lockFree = null; f(); } }
  async function netLockBusy() { try { if (typeof navigator === 'undefined' || !navigator.locks || !navigator.locks.query) return false; const q = await navigator.locks.query(); return (q.held || []).some(l => l.name === NET_LOCK); } catch (e) { return false; } }
  async function netRejoin(rec, ok) { if (!ok && !app.net) { gameGate(() => { gameCount(); netRejoin(rec, true); }); return; } // 이어하기처럼: 열린 회차가 없으면 1회를 쓴다
    if (!(app.net && app.net.lockFree) && await netLockBusy()) { nlog('다시 접속 막음: 이 기기 다른 창이 대전 중(잠금)'); notice('이 기기의 다른 창(크롬 탭 또는 홈 화면 앱)에서 이미 대전 중입니다. 그 창으로 돌아가거나, 그 창을 닫은 뒤 다시 누르세요', 'warn', 9000); if (!app.net && !app.G) renderMenu(); return; }
    if (app.net) netClose(false);
    const N = app.net = { stage: 'rejoin', role: rec.role, code: rec.code, team: rec.team, other: rec.other, peerName: rec.peerName, hc: ['none', 'none'], mode: 'vs', boost: RTS.COOP.boost, miss: 0 };
    nlog(`대전 다시 접속 시작 · ${rec.role === 'host' ? '방장' : '참가'} · 방 ${rec.code}`); netLockHold(N); $('k-start').hidden = true; $('k-net').hidden = false; netStatus('연결 서버에 접속하는 중…');
    let Peer; try { Peer = await peerLib(); } catch (e) { return netFail(e); } if (app.net !== N) return;
    // 내 예비 이름(방장: 방 번호, 참가자: 방 번호+g)으로 연결 서버에 붙는다. 그러면 남은 기기가 몇 초마다 다시 연결을 시도할 때 이 기기를 찾아온다. 이름이 아직 잡혀 있으면 임의 이름
    const mk = id => { const peer = N.peer = id ? new Peer(id, peerOpts()) : new Peer(peerOpts()); peerCommon(N, peer);
      peer.on('open', () => { if (app.net === N && N.peer === peer && !N.match) { netStatus('상대 기기를 찾는 중…'); tryRejoin(N); } });
      peer.on('error', err => { if (app.net !== N) return; if (err.type === 'unavailable-id' && id) { try { peer.destroy(); } catch (e) {} if (N.peer === peer) mk(null); return; } if (err.type === 'peer-unavailable') rejoinMiss(N); else if (!N.match) netFail(err); }); };
    mk(homeId(N, N.role)); }
  function rejoinMsg(N, m) {
    if (m.t === 'sync') { if (!N.resync) { if (N.match) return; N.resync = true; N.syncBuf = []; } /* 방 번호로 참가했는데 방장이 대전 중이었다: 받은 상태로 바로 이어 간다 */ (N.syncBuf = N.syncBuf || [])[m.i] = m.d; N.syncParts = m.n; if (!N.match) netStatus(`게임 상태를 받는 중… ${Math.round(N.syncBuf.filter(x => x !== undefined).length / m.n * 100)}%`); return; }
    if (m.t === 'sync-end') { if (!N.resync || !N.syncBuf) return; const buf = N.syncBuf || []; N.syncBuf = null; let G = null;
      if (buf.length === N.syncParts && !buf.includes(undefined)) try { G = RTS.deserialize(buf.join('')); } catch (e) { G = null; }
      nlog(G ? `게임 상태 받음 · ${buf.length}조각` : `게임 상태 받기 실패 · 받은 조각 ${buf.filter(x => x !== undefined).length}/${N.syncParts || '?'}`);
      if (!G) { N.resync = false; try { N.conn.close(); } catch (e) {} if (N.match) netAway('게임 상태를 받지 못했습니다'); else netStatus('게임 상태를 받지 못했습니다. 다시 시도하세요.', true); return; }
      $('k-start').hidden = true; resumeMatch(G, m.team, m.start, []); notice('다시 접속했습니다. 대전을 이어 갑니다', 'ok'); saveResume(); return; }
    if (m.t === 'rejoin-no') { nlog('상대가 재접속 거절: ' + m.why); N.resync = false; if (m.over) { dropResume(); if (!N.match) N.dead = true; } try { N.conn.close(); } catch (e) {} N.conn = null;
      if (N.match && app.G && !app.G.over) { netAway(m.why); } else { N.stage = 'rejoin'; N.match = false; netStatus(m.why, true); } } }
  // 대전 중 매 프레임: 생존 신호, 무응답 감지, 재연결 시도, 재접속 기록 갱신
  function netTick(N, G) { const now = performance.now();
    if (N.conn && N.conn.open && now - (N.pingT || 0) > 2000) { N.pingT = now; netSend({ t: 'ping' }); }
    const limit = N.peerLoad && now - N.peerLoad < LOAD_GRACE ? LOAD_GRACE : 12000; // 상대가 '준비 중'을 알렸으면(지형 굽기 등으로 화면이 멈춤) 더 기다린다
    if (N.conn && !N.away && !N.resync && !N.syncTo && now - (N.lastRx || now) > limit) netAway('상대 기기가 응답하지 않습니다');
    if (N.syncTo && RTS.syncPoint(G)) doSync();
    if (N.away) { if (N.team === 1 && !N.tryConn && !N.conn && now - (N.lastTry || 0) > 5000) tryRejoin(N); if (app.frame % 30 === 0) renderAway(); }
    if (!N.away && N.conn && now - (N.saveT || 0) > 15000) { N.saveT = now; saveResume(); } }
  const onDesync = () => notice('두 기기의 게임 상태가 어긋났습니다. 두 기기 모두 새로고침한 뒤 방을 새로 만드세요.', 'warn');
  function netLost(why) { const N = app.net; if (!N || N.endShown) return; N.endShown = true; app.paused = true; $('k-wait').hidden = true;
    $('k-endt').textContent = '대전 중단'; $('k-ends').textContent = why || '상대 기기와 연결이 끊겼습니다.'; $('k-stats').innerHTML = ''; $('k-again').hidden = true; $('k-end').hidden = false; }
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
  // 학습 난이도 단계: 캠페인 진행·미션 난이도에 따라(RTS.learnStep). 표시: 「1~2학년 · 조금 어렵게」
  const learnStepOf = (id, lv) => { const M = RTS.campDef(id); return M ? RTS.learnStep(M, campLv(M, lv)) : 0; }, learnTag = (id, lv) => `${RTS.LEARN_LEVELS[learnLv()]} · ${RTS.learnStepName(learnStepOf(id, lv))}`;
  // 찍기 방지(설정 learnGuard): 0 끔, 1 틀리면 대기(learnWait초), 2 연속 2문제 정답, 3 둘 다. 대기 끝 시각은 저장해서 창을 닫았다 열어도 이어진다
  const guardMode = () => (app.settings.learnGuard === undefined ? 1 : app.settings.learnGuard), waitSec = () => app.settings.learnWait || 10;
  // 학습 개편(2026-12-16): 최근 출제 열쇠(learnSeen, 60개)는 다시 내지 않고, 하루 지난 틀린 문제(learnWrong의 key)는 수만 바꿔 복습으로 낸다.
  //   문장제는 절반을 숫자판으로 낸다(찍기 방지). 지문 세트는 문제 여럿이 한 묶음: 3문제 이상이면 하나 틀려도 통과. 🔊 읽어 주기(기기 한국어 음성)
  const learnSeenKeys = () => campLoad().learnSeen || [];
  const learnReviewKeys = () => { const now = Date.now(); return [...new Set((campLoad().learnWrong || []).filter(w => w.key && now - w.at > 20 * 3600e3).map(w => w.key))].slice(0, 10); };
  const learnAsk = (sub, step, o) => RTS.learnQuestion(sub, learnLv(), null, step, Object.assign({ seen: learnSeenKeys(), review: learnReviewKeys() }, o));
  function learnSeenAdd(key) { if (!key) return; const p = campLoad(), a = (p.learnSeen || []).filter(k => k !== key); a.push(key); p.learnSeen = a.slice(-60); campSave(p); }
  function readAloud(text) { const S = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null, ko = S ? S.getVoices().filter(v => RTS.VOICE_LANG.test(v.lang)) : [];
    if (!ko.length) { notice('이 기기에는 한국어 읽기 음성이 없어요.', 'warn', 3000); return; }
    const u = new SpeechSynthesisUtterance(String(text).replace(/[「」"“”…]/g, ' ').replace(/ − /g, ' 빼기 ').replace(/ \+ /g, ' 더하기 ').replace(/ × /g, ' 곱하기 ').replace(/ ÷ /g, ' 나누기 '));
    u.lang = RTS.LOCALE; u.voice = ko[0]; u.rate = .9; S.cancel(); S.speak(u); }
  const stopRead = () => { try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (e) {} };
  // 문제 본문(지문 + 문제 + 읽어 주기). 관문·로딩 학습이 같이 쓴다
  const learnBody = Q => `${Q.passage ? `<div class="l-passage">${Q.title ? `<b class="l-ttl">${esc(Q.title)}</b>` : ''}${esc(Q.passage)}</div>` : ''}<p class="l-q">${esc(Q.q)} <button class="l-read" title="읽어 주기">🔊</button></p>`;
  const bindRead = (el, Q) => { const b = el.querySelector('.l-read'); if (b) b.onclick = () => readAloud((Q.passage ? Q.passage + ' ' : '') + Q.q); };
  // o.sub: 과목(기본 'mix'), o.ask: learnQuestion 옵션 덧붙이기(예: { set: 1 } 지문 세트), o.hold: 게임 중에 열면 게임 시간을 멈춘다(시즌 3 기록판)
  function learnOpen(o) { const el = $('k-learnp'), L = { miss: 0, streak: 0 }, need = guardMode() & 2 ? 2 : 1; $('k-learn').hidden = false; unlock(); clearInterval(app.learnTick); if (o.hold) app.lqHold = true; const unhold = () => { if (o.hold) app.lqHold = false; };
    const waitLeft = () => Math.max(0, Math.ceil(((+store.get('learnWaitUntil') || 0) - Date.now()) / 1000));
    const hintOn = () => app.settings.learnHint !== false;
    const startPart = () => { const Q = L.Q = L.parts[L.pi]; L.done = false; L.pick = undefined; L.typed = '';
      L.cut = L.parts.length === 1 && L.miss >= 2 && hintOn() ? [0, 1, 2, 3].filter(i => i !== Q.ans).sort(() => Math.random() - .5).slice(0, 2) : [];
      L.inp = !!Q.input && !L.cut.length; draw(); };
    const next = () => { if (waitLeft() > 0) return; stopRead(); const U = learnAsk(o.sub || 'mix', o.step || 0, Object.assign({ input: .5 }, o.ask)); learnSeenAdd(U.key);
      L.U = U; L.parts = U.parts || [U]; L.pi = 0; L.right = 0; L.partNeed = L.parts.length >= 3 ? L.parts.length - 1 : L.parts.length; startPart(); };
    const answer = (i, typed) => { const Q = L.Q; if (L.done) return; const good = learnRecord(Q, i, null, typed, L.U.key); L.done = true; L.pick = typed !== undefined ? -1 : i; L.good = good; if (good) L.right++;
      app.sfx(good ? 'research' : 'warn');
      if (L.pi === L.parts.length - 1) { const unitOk = L.right >= L.partNeed; L.unitOk = unitOk; L.miss = unitOk ? 0 : L.miss + 1; L.streak = unitOk ? L.streak + 1 : 0;
        if (!unitOk && (guardMode() & 1)) store.set('learnWaitUntil', String(Date.now() + waitSec() * 1000)); }
      draw(); if (L.pi === L.parts.length - 1 && !L.unitOk && waitLeft()) { clearInterval(app.learnTick); app.learnTick = setInterval(() => { if ($('k-learn').hidden) { clearInterval(app.learnTick); return; } const b2 = el.querySelector('#l-next'), w = waitLeft(); if (!b2) return; if (w) b2.textContent = `${w}초 뒤 다른 문제`; else { b2.disabled = false; b2.textContent = '다른 문제'; clearInterval(app.learnTick); } }, 250); } };
    const draw = () => { const Q = L.Q, P = L.parts, multi = P.length > 1, last = L.pi === P.length - 1, wl = waitLeft(), answered = L.done;
      const passNow = answered && last && L.unitOk && L.streak >= need;
      const res = !answered ? '' : L.good ? `<p class="l-res ok">정답! ${esc(Q.why)}${last && L.unitOk && !passNow ? ' 한 묶음 더 맞히면 통과예요.' : ''}</p>` : `<p class="l-res no">아쉬워요. 정답은 「${esc(Q.choices[Q.ans])}」. ${esc(Q.why)}</p>`;
      const setRes = answered && last && multi ? `<p class="l-res ${L.unitOk ? 'ok' : 'no'}">지문 문제 ${L.right}/${P.length} 맞힘 — ${L.unitOk ? '통과 기준을 넘었어요!' : `${L.partNeed}개 이상 맞혀야 해요. 다른 지문으로 다시 해 봐요.`}${!L.unitOk && need > 1 ? ' 연속 정답이 처음부터 다시 시작돼요.' : ''}</p>` : '';
      const opts = L.inp ? `<div class="l-num"><span class="l-numv">${esc(L.typed) || '&nbsp;'}</span><span class="l-unit">${esc(Q.unit || '')}</span></div>
          ${answered ? '' : `<div class="l-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '←', 0, '확인'].map(k => `<button class="k-opt" data-k="${k}"><b>${k}</b></button>`).join('')}</div><p class="k-small l-alt"><a href="#" id="l-tochoice">보기에서 고를래요</a></p>`}`
        : `<div class="k-opts l-choices">${Q.choices.map((c, i) => `<button class="k-opt${answered && i === Q.ans ? ' l-ok' : ''}${answered && L.pick === i && i !== Q.ans ? ' l-no' : ''}" data-i="${i}" ${answered || L.cut.includes(i) ? 'disabled' : ''}><b>${esc(c)}</b></button>`).join('')}</div>`;
      const btn = !answered ? '' : !last ? `<button class="k-primary" id="l-part">다음 질문 (${L.pi + 2}/${P.length})</button>` : passNow ? `<button class="k-primary" id="l-pass">${esc(o.passText || '통과!')}</button>`
        : `<button class="k-primary" id="l-next" ${wl ? 'disabled' : ''}>${wl ? `${wl}초 뒤 다른 문제` : L.unitOk ? '다음 문제' : '다른 문제'}</button>`;
      el.innerHTML = `<h1>학습 미션</h1><p class="k-sub">${esc(o.title || '')}</p><p class="l-sub">${esc(Q.name)}${Q.kind === 'word' ? ' · 생각 문제' : ''} · ${esc(RTS.LEARN_LEVELS[learnLv()])} · 난이도 ${esc(RTS.learnStepName(o.step || 0))}${multi ? ` · 지문 문제 ${L.pi + 1}/${P.length} (${L.partNeed}개 이상 맞히면 통과)` : ''}${need > 1 ? ` · 연속 정답 ${L.streak}/${need}` : ''}${L.cut.length ? ' · 힌트: 보기 둘을 지웠어요' : ''}</p>
        ${learnBody(Object.assign({}, Q, { title: L.pi === 0 ? L.U.title : '' }))}${opts}${res}${setRes}
        <div class="k-go l-go">${btn}<button id="l-close">나중에</button></div>`;
      bindRead(el, Q);
      el.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => answer(+b.dataset.i); });
      el.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { const k = b.dataset.k, v = el.querySelector('.l-numv');
        if (k === '←') L.typed = L.typed.slice(0, -1); else if (k === '확인') { if (L.typed) answer(-1, +L.typed); return; } else if (L.typed.length < 5) L.typed = (L.typed === '0' ? '' : L.typed) + k;
        if (v) v.innerHTML = esc(L.typed) || '&nbsp;'; }; });
      const tc = el.querySelector('#l-tochoice'); if (tc) tc.onclick = e => { e.preventDefault(); L.inp = false; draw(); };
      const pt = el.querySelector('#l-part'); if (pt) pt.onclick = () => { stopRead(); L.pi++; startPart(); };
      const pass = el.querySelector('#l-pass'); if (pass) pass.onclick = () => { stopRead(); $('k-learn').hidden = true; unhold(); o.onPass(); };
      const nx = el.querySelector('#l-next'); if (nx) nx.onclick = next;
      el.querySelector('#l-close').onclick = () => { stopRead(); clearInterval(app.learnTick); $('k-learn').hidden = true; unhold(); if (o.onClose) o.onClose(); }; };
    const wl0 = waitLeft(); if (wl0) { // 틀린 뒤 기다리는 중에 다시 열면 남은 시간을 보여 준다
      el.innerHTML = `<h1>학습 미션</h1><p class="k-sub">${esc(o.title || '')}</p><p class="l-q">조금 쉬었다가 다시 풀어요.</p><p class="l-res" id="l-wait">${wl0}초 남았어요</p><div class="k-go"><button id="l-close">나중에</button></div>`;
      el.querySelector('#l-close').onclick = () => { clearInterval(app.learnTick); $('k-learn').hidden = true; unhold(); if (o.onClose) o.onClose(); };
      app.learnTick = setInterval(() => { const w = waitLeft(), t = el.querySelector('#l-wait'); if ($('k-learn').hidden) { clearInterval(app.learnTick); return; } if (w && t) t.textContent = `${w}초 남았어요`; else if (!w) { clearInterval(app.learnTick); next(); } }, 250); return; }
    next(); }
  app.learnOpen = learnOpen; // 검사·미리 보기용
  // ── 성장 수련(2026-12, src/data/growth.js) ── 빛 = 앎(학습 문제 정답) + 마음(게임 밖 행동 미션, 부모님 확인 문제). 기록 'grow'(기기 옮기기에 포함)
  const growLoad = () => { let g = {}; try { g = JSON.parse(store.get('grow') || '{}') || {}; } catch (e) {} return Object.assign({ light: 0, know: 0, heart: 0, log: [], days: {}, lq: { n: 0, ok: 0 } }, g); };
  const growSave = g => { if (g.log.length > 200) g.log = g.log.slice(-200); const ks = Object.keys(g.days).sort(); while (ks.length > 60) delete g.days[ks.shift()]; store.set('grow', JSON.stringify(g)); };
  function growAdd(g, n, kind) { const before = RTS.growthRank(g.light).i; g.light += n; g[kind] = (g[kind] || 0) + n; const r = RTS.growthRank(g.light); if (r.i > before) { const t0 = RTS.titleOf(before), t1 = RTS.titleOf(r.i); setTimeout(() => notice(t1.i > t0.i ? `계급이 올랐습니다: ${r.name}! 이제 게임 이름도 「${t1.en}」(${t1.ko})예요!` : `계급이 올랐습니다: ${r.name}!`, 'ok', t1.i > t0.i ? 9000 : 6000), 400); } }
  function growKnow(n) { const g = growLoad(); growAdd(g, n * RTS.GROWTH.knowLight, 'know'); growSave(g); }
  const growToday = () => growLoad().days[dayKey(Date.now())] || [];
  const growBonus = () => { const B = RTS.GROWTH.bonus, light = growToday().reduce((a, id) => a + ((RTS.growMission(id) || {}).light || 0), 0);
    return { light, ore: Math.min(B.maxOre, B.ore * light), gas: Math.min(B.maxGas, B.gas * light) }; };
  // ── 오늘의 마음 임무(2026-12-26) ── 첫 화면·쉬는 화면·결과 창에 나온다. 아이가 '했어요'를 누르면 확인 대기(g.pend), 부모님 확인(쉬는 시간 끝·10분 더·암호·원격 어느 것이든)에서 한 번에 확인한다
  const heartOn = () => !parentOn(), heartDay = () => dayKey(Date.now());
  const heartNow = g => { const day = heartDay(), sw = g.hsw === day; return { day, sw, m: RTS.heartOf(day, sw), done: (g.hd || {})[day] || '', pend: (g.pend || []).some(x => x.day === day) }; };
  const heartName = id => (RTS.growMission(id) || { name: '' }).name;
  const heartWait = g => (g || growLoad()).pend || []; // 확인 기다리는 임무(어제 것 포함, 최대 3개)
  function heartConfirm() { const g = growLoad(), h = heartNow(g), L = heartWait(g).length ? heartWait(g) : h.done ? [] : [{ day: h.day, id: h.m.id }]; if (!L.length) return; g.hd = g.hd || {}; const m0 = RTS.heartStat(g.hd, g.hn, h.day).medal; let n = 0;
    for (const x of L) { if (g.hd[x.day]) continue; const m = RTS.growMission(x.id); if (!m) continue; g.hd[x.day] = x.id; g.hn = (g.hn || 0) + 1; (g.days[x.day] = g.days[x.day] || []).push(x.id); g.log.push({ at: Date.now(), id: m.id, name: m.name, cat: m.cat, light: m.light }); growAdd(g, m.light, 'heart'); n += m.light; }
    g.pend = []; const ks = Object.keys(g.hd).sort(); while (ks.length > 120) delete g.hd[ks.shift()]; growSave(g); const s = RTS.heartStat(g.hd, g.hn, h.day); app.sfx('research');
    notice(`❤ 마음의 빛 +${n}! ${g.hd[h.day] ? `오늘은 지원병 ${RTS.HEART.troops}기가 함께 출격해요` : ''}`, 'ok', 7000); if (s.medal && (!m0 || m0[0] !== s.medal[0])) setTimeout(() => notice(`🎖 마음 훈장 「${s.medal[1]}」을 받았어요!`, 'ok', 8000), 900); heartRedraw(); }
  const heartRedraw = () => { document.querySelectorAll('.hm-box').forEach(heartMount); if (!liveGame() && !$('k-start').hidden && app.startView === 'home') renderHome(); };
  // 이번 주 도장 7칸(월~일)
  const heartWeek = g => { const t = new Date(), w = (t.getDay() + 6) % 7; return '월화수목금토일'.split('').map((c, i) => { const k = dayKey(new Date(t.getFullYear(), t.getMonth(), t.getDate() - w + i, 12).getTime()), ok = (g.hd || {})[k]; return `<i class="${ok ? 'on' : ''}${i === w ? ' now' : ''}" title="${esc(ok ? heartName(ok) : '')}">${ok ? '❤' : c}</i>`; }).join(''); };
  function heartMount(el) { if (!el) return; if (!heartOn()) { el.hidden = true; el.innerHTML = ''; return; } el.hidden = false; const g = growLoad(), h = heartNow(g), m = h.done ? RTS.growMission(h.done) || h.m : h.m, c = RTS.GROWTH.cats[m.cat], s = RTS.heartStat(g.hd, g.hn, h.day), old = heartWait(g).filter(x => x.day !== h.day);
    el.className = `hm-box${h.done ? ' done' : h.pend ? ' wait' : ''}`;
    el.innerHTML = `<div class="hm-top"><b>❤ 오늘의 마음 임무</b><span class="hm-week">${heartWeek(g)}</span></div><div class="hm-name">${h.done ? '✓ ' : ''}${esc(m.name)}</div><p>${h.done ? `해냈어요! 오늘 혼자 하는 캠페인에 지원병 ${RTS.HEART.troops}기와 보급이 함께 가요.` : h.pend ? '잘했어요! 부모님이 확인하면 완성돼요. 쉬는 시간이 끝날 때 함께 확인받아도 돼요.' : `<b>${esc(c.lead)}</b> "${esc(m.ask)}"<br><small>${esc(m.how)}</small>`}</p>
      <small class="hm-stat">마음 임무 ${s.n}일${s.streak > 1 ? ` · 🔥 ${s.streak}일 연속` : ''}${s.medal ? ` · 🎖 ${esc(s.medal[1])}` : ''}${s.next ? ` · 다음 훈장까지 ${s.next[0] - s.n}일` : ''}${old.length ? ` · 어제 임무도 확인 기다리는 중` : ''}</small>
      ${h.done ? '' : `<div class="k-go">${h.pend ? `${RTS.SYNC_URL ? '<button class="k-primary" data-h="ask">📱 부모님께 알리기</button>' : ''}<button data-h="pw">🔑 부모님이 바로 확인</button><button data-h="undo">아직이에요</button>` : `<button class="k-primary" data-h="did">했어요!</button>${h.sw ? '' : '<button data-h="swap">다른 임무로</button>'}`}</div>`}`;
    const on = (k, f) => { const b = el.querySelector(`[data-h="${k}"]`); if (b) b.onclick = () => { unlock(); f(); }; }, save = f => { const q = growLoad(); f(q); growSave(q); app.sfx('click'); heartRedraw(); };
    on('did', () => save(q => { q.pend = heartWait(q).filter(x => x.day !== h.day).slice(-2).concat({ day: h.day, id: h.m.id }); })); on('undo', () => save(q => { q.pend = heartWait(q).filter(x => x.day !== h.day); })); on('swap', () => save(q => { q.hsw = h.day; }));
    const text = `❤ 오늘의 마음 임무 「${m.name}」 했어요 (확인: ${m.how})`; on('ask', () => remoteAsk({ done: heartConfirm, text, o: { kind: 'heart', noHm: true } })); on('pw', () => restGate(heartConfirm, `${text}. 정말 했다면 보호자 확인 문제를 푸세요.`, { kind: 'heart', noHm: true, text })); }
  // 결과 창 한 줄: 아직 안 한 날만
  const heartRow = () => { if (!heartOn()) return ''; const h = heartNow(growLoad()); return h.done || h.pend ? '' : `<tr><td>❤ <b>${esc(RTS.GROWTH.cats[h.m.cat].lead)}</b>: 쉬는 시간에 「${esc(h.m.name)}」 해 볼래?<br><small>해내면 지원병 ${RTS.HEART.troops}기가 다음 출격에 함께 가요</small></td></tr>`; };
  // 부모님 확인 창의 체크 칸. 부모님이 다른 확인(쉬는 시간 끝 등)을 하면서 함께 확인한다. 저절로 체크되지 않는다
  let hmTick = false; $('k-learnp').addEventListener('change', e => { if (e.target.id === 'p-hm') hmTick = e.target.checked; });
  const heartGate = o => { if ((o && o.noHm) || !heartOn()) return ''; const g = growLoad(), W = heartWait(g), h = heartNow(g); if (!W.length && h.done) return ''; const said = W.length > 0, t = said ? W.map(x => `「${heartName(x.id)}」`).join(', ') : `「${h.m.name}」`;
    return `<label class="hm-gate"><input type="checkbox" id="p-hm" ${hmTick ? 'checked' : ''}><span>❤ 마음 임무 ${esc(t)} — ${said ? '<b>아이가 했다고 해요.</b> 맞으면 체크' : '아직 했다고 하지 않았어요. 했으면 체크'}<br><small>${esc(said ? (RTS.growMission(W[W.length - 1].id) || {}).how || '' : h.m.how)}</small></span></label>`; };
  const heartWrap = (done, o) => { if (done.hm || (o && o.noHm)) return done; hmTick = false; const f = v => { if (hmTick) { hmTick = false; heartConfirm(); } done(v); }; f.hm = 1; return f; };
  const myRankName = () => RTS.growthRank(growLoad().light).name;
  // 학습 성취도 카드(2026-12-26): 부모 확인 화면(암호·계산 문제·원격 승인)과 가족 관리에 같이 쓴다. src = { log, stat, lv }(없으면 이 기기의 지금 기록), brief: 과목·수준별 줄을 접는다
  const learnSrc = () => { const p = campLoad(); return { log: p.learnLog, stat: p.learnStat, lv: learnLv() }; };
  function learnCard(src, brief) { const r = RTS.learnReport(src || learnSrc(), dayKey(Date.now())), LV = RTS.LEARN_LEVELS, pct = x => Math.round(x.ok / x.n * 100), row = (name, x) => { const g = RTS.learnGrade(x.ok, x.n); return `<div class="lc-r"><span>${esc(name)}</span><span class="lc-b"><i style="width:${pct(x)}%"></i></span><span>${x.ok}/${x.n} · ${g ? g.id + '등급' : '적음'}</span></div>`; };
    const head = !r.all.n ? `<b>📚 아직 새 학습 기록이 없습니다</b><br><small>${r.total.n ? `예전 누적 정답 ${r.total.ok}/${r.total.n} (${pct(r.total)}%). ` : ''}문제를 ${RTS.LEARN_MIN}개 넘게 풀면 수준과 등급이 나옵니다.</small>`
      : `<b>📚 ${r.level === null ? '수준: 아직 판단하기 이릅니다' : `${LV[r.level]} 수준 (${RTS.LEARN_AGES[r.level]})${r.low ? ' — 아직 어려워함' : ''}`}</b><br>정답률 ${pct(r.all)}% (${r.all.ok}/${r.all.n})${r.grade ? ' · ' + r.grade.name : ''}`;
    const facts = [r.today.n ? `오늘 ${r.today.n}문제 중 ${r.today.ok}개 맞힘` : '오늘은 아직 안 풂', r.set === null ? '' : `문제 수준 설정: ${LV[r.set]}`, r.trend === null ? '' : `지난주보다 ${r.trend > 0 ? '▲ ' + r.trend + '%p' : r.trend < 0 ? '▼ ' + -r.trend + '%p' : '같음'}`].filter(Boolean).join(' · ');
    const tip = r.advice === 'up' ? `설정한 수준을 85% 넘게 맞힙니다. ${LV[r.set + 1]} 문제로 올려도 됩니다.` : r.advice === 'down' ? `설정한 수준의 절반도 못 맞힙니다. ${LV[r.set - 1]} 문제로 낮추는 것이 맞습니다.` : '';
    const more = r.all.n ? `<div>${Object.keys(RTS.LEARN_SUBJECTS).filter(k => r.subs[k]).map(k => row(RTS.LEARN_SUBJECTS[k], r.subs[k])).join('')}</div><div style="margin-top:6px">${r.lvs.map((x, i) => x.n ? row(LV[i].replace('(취학 전)', ''), x) : '').join('')}</div><small>최근 30일 게임 문제 기준. 수준은 ${RTS.LEARN_MIN}문제 이상 풀고 70% 넘게 맞힌 가장 높은 단계이며, 정식 학력 검사가 아닙니다.</small>` : '';
    return `<div class="lc"><div class="lc-h"><span class="lc-g ${r.grade ? r.grade.id : ''}">${r.grade ? r.grade.id : '–'}</span><span>${head}</span></div><div><small>${esc(facts)}</small></div>${tip ? `<div>💡 ${esc(tip)}</div>` : ''}${more ? `<details${brief ? '' : ' open'}><summary>과목별·수준별</summary>${more}</details>` : ''}</div>`; }
  const parOf = L => (L || []).join(', '); let myPars = []; // 이 아이와 연결된 부모 아이디(서버가 알려 준다)
  // 학습 문제 기록: 과목별 맞힌 수(learnStat)·틀린 문제(learnWrong). 캠페인 학습 관문과 로딩 학습이 같이 쓴다
  // typed: 숫자판으로 넣은 수(있으면 보기 대신 이것으로 채점). key: 문제 열쇠(지문 세트는 세트 열쇠) — 틀리면 복습용으로 남기고, 맞히면 복습 목록에서 뺀다
  function learnRecord(Q, i, tag, typed, key) { key = key || Q.key; const good = typed !== undefined ? typed === Q.num : i === Q.ans, p = campLoad(), st = (p.learnStat = p.learnStat || {})[Q.subject] = p.learnStat[Q.subject] || { ok: 0, n: 0 }; st.n++; if (good) st.ok++; RTS.learnLogAdd(p, dayKey(Date.now()), Q.lv === undefined ? learnLv() : Q.lv, Q.subject, good, learnLv());
    const pick = typed !== undefined ? typed + (Q.unit || '') + ' (직접 입력)' : Q.choices[i];
    if (!good) { (p.learnWrong = p.learnWrong || []).unshift({ at: Date.now(), sub: Q.subject, key, q: (tag ? `[${tag}] ` : '') + (Q.passage ? '[지문] ' : '') + Q.q, pick, ans: Q.choices[Q.ans] }); p.learnWrong.length = Math.min(p.learnWrong.length, 30); }
    else if (key && p.learnWrong) for (const w of p.learnWrong) if (w.key === key) delete w.key;
    campSave(p); if (good) growKnow(1); return good; }

  // ── 로딩 학습(2026-12) ── 기다리는 동안(지형 굽기, 둘이 하기 상대 기기 준비·입력 기다림) 문제를 낸다.
  //   예상 시간은 이 기기에서 같은 맵을 그린 시간(loadHist, 저장 그림을 쓴 경우는 빼고), 처음이면 맵 넓이로 어림. 예상 길이로 문제 종류·난이도를 고른다(RTS.LOADQ).
  //   혼자 하기: 문제 창이 떠 있는 동안 게임 시간을 멈춘다(app.lqHold). 둘이 하기: 멈추지 않는다(창만 띄움).
  const LQ = { G: null };
  const lqOn = () => app.settings.loadQuiz !== false && !app.demo && !(app.G && app.G.camp && app.G.camp.id === RTS.TUT_ID); // 튜토리얼은 조작 배우기에 집중(로딩 학습 없음)
  const lqHist = () => { try { return JSON.parse(store.get('loadHist') || '{}') || {}; } catch (e) { return {}; } };
  const lqKey = G => (/^dy_/.test(G.mapId) ? 'dy_maze' : G.mapId) + '|' + (app.settings.lowSpec ? 1 : 0);
  function lqEstimate(G) { const h = lqHist()[lqKey(G)]; if (h) return h; const B = RTS.LOADQ.base; return Math.round((app.settings.lowSpec ? B.low : B.normal) * G.w * G.h / 6400); }
  function lqRecord(G, ms) { const H = lqHist(), k = lqKey(G); H[k] = H[k] ? Math.round(H[k] * .5 + ms * .5) : Math.round(ms); store.set('loadHist', JSON.stringify(H)); }
  // 둘이 하기에서 문제 창을 띄우는 때(2026-12 고침): 상대가 '화면 준비 중'을 알렸거나 입력을 LQ_PEER_MS 넘게 기다릴 때만. 짧게 자주 끊기는 저사양 기기에서 창이 계속 뜨던 것을 줄이려고 기다림 기준을 6초로, 창이 닫힌 뒤에는 LQ_COOL ms 동안 다시 띄우지 않는다
  const LQ_PEER_MS = 6000, LQ_COOL = 120000;
  const lqPeerWait = () => { const N = app.net; return !!(N && N.match && (N.peerLoad || (N.waitMs || 0) > LQ_PEER_MS) && !N.away); };
  function lqFrame(G) { if (!R.terrainState) return; const ts = R.terrainState(), now = performance.now();
    if (LQ.G !== G) { lqClose(true); Object.assign(LQ, { G, t0: now, est: lqEstimate(G), asked: false, rec: false, n: 0, ok: 0 }); }
    if (!ts.busy && !LQ.rec) { LQ.rec = true; if (!(RTS.lastTerrain && RTS.lastTerrain.cached) && now - LQ.t0 > 400) lqRecord(G, now - LQ.t0); }
    const peer = lqPeerWait(), loading = ts.busy || peer; LQ.loading = loading;
    if (peer && !LQ.peerT) LQ.peerT = now; if (!peer) LQ.peerT = 0;
    if (loading && !LQ.el && lqOn() && now - LQ.t0 > 1200 && !G.over && (ts.busy || !app.net || now >= (LQ.cool || 0))) { const left = lqLeft(); if (RTS.loadTier(left).id !== 'none') lqOpen(); }
    if (LQ.el) lqTick(); }
  // 남은 예상 시간: 내 지형 굽기면 예상 - 지난 시간, 상대 기기 준비면 20초에서 지난 시간을 뺀다. 예상보다 오래 걸리면 최소 '번개' 길이
  const lqLeft = () => { const now = performance.now(); if (R.terrainState().busy) return Math.max(LQ.est - (now - LQ.t0), 5000); if (lqPeerWait()) return Math.max(20000 - (now - (LQ.peerT || now)), 5000); return 0; };
  function lqOpen() { const el = document.createElement('div'); el.className = 'k-lq'; el.id = 'k-lq'; $('k-stage').appendChild(el); LQ.el = el; LQ.done = false; if (!app.net) app.lqHold = true; unlock(); lqNext(); }
  function lqClose(silent) { clearTimeout(LQ.nt); if (LQ.el) { LQ.el.remove(); if (app.net) LQ.cool = performance.now() + LQ_COOL; } LQ.el = null; app.lqHold = false;
    if (!silent && LQ.n) { const g = growLoad(); g.lq = g.lq || { n: 0, ok: 0 }; g.lq.n += LQ.n; g.lq.ok += LQ.ok; growSave(g); notice(`${RTS.STORY.loadName} ${LQ.ok}/${LQ.n}${LQ.ok ? ` · 앎의 빛 +${LQ.ok}` : ''}`, 'ok', 4000); LQ.n = LQ.ok = 0; } }
  function lqNext() { const G = LQ.G, st = G && G.camp ? learnStepOf(G.camp.id, G.camp.level) : 0, ex = { seen: learnSeenKeys(), review: learnReviewKeys() };
    const U = RTS.loadQuestion(learnLv(), lqLeft(), null, st, ex) || RTS.loadQuestion(learnLv(), 6000, null, st, ex); learnSeenAdd(U.key);
    LQ.U = U; LQ.parts = U.parts || [U]; LQ.pi = 0; LQ.Q = Object.assign({ tier: U.tier }, LQ.parts[0]); LQ.pick = undefined; lqDraw(); }
  const lqMore = () => LQ.parts && LQ.pi < LQ.parts.length - 1;
  function lqPart() { stopRead(); LQ.pi++; LQ.Q = Object.assign({ tier: LQ.U.tier }, LQ.parts[LQ.pi]); LQ.pick = undefined; lqDraw(); }
  function lqTick() { const el = LQ.el; if (!el) return; const bar = el.querySelector('.lq-bar i'), hd = el.querySelector('.lq-state'), now = performance.now();
    if (bar) bar.style.width = Math.min(100, (now - LQ.t0) / Math.max(1, LQ.est) * 100) + '%';
    if (hd) hd.textContent = LQ.loading ? `화면 준비 중 · ${Math.round((now - LQ.t0) / 1000)}초` : '준비 끝! 출격할 수 있어요';
    if (!LQ.loading && !LQ.done) { LQ.done = true; if (app.net) { lqClose(); return; } /* 둘이 하기: 기다림이 끝나면 풀던 문제도 바로 닫는다(정답 낸 것은 기록됨) */ lqDraw(); if ((LQ.pick !== undefined && !lqMore()) || !LQ.Q) lqClose(); } }
  function lqDraw() { const el = LQ.el, Q = LQ.Q; if (!el || !Q) return; const p = LQ.pick, ok = p === Q.ans;
    el.innerHTML = `<div class="lq-head"><b>📡 ${esc(RTS.STORY.loadName)}</b><span>${esc(Q.tier.name)} · ${esc(Q.name)}${LQ.parts && LQ.parts.length > 1 ? ` · 지문 ${LQ.pi + 1}/${LQ.parts.length}` : ''}</span><button class="lq-x" title="닫기">✕</button></div>
      <div class="lq-bar"><i></i></div><p class="lq-state"></p>
      ${learnBody(Object.assign({}, Q, { title: LQ.pi === 0 && LQ.U ? LQ.U.title : '' }))}
      <div class="lq-ch">${Q.choices.map((c, i) => `<button class="k-opt${p !== undefined && i === Q.ans ? ' l-ok' : ''}${p === i && !ok ? ' l-no' : ''}" data-i="${i}" ${p !== undefined ? 'disabled' : ''}><b>${esc(c)}</b></button>`).join('')}</div>
      ${p === undefined ? (LQ.done ? '<div class="k-go"><button class="lq-skip">건너뛰고 출격</button></div>' : '') : `<p class="l-res ${ok ? 'ok' : 'no'}">${ok ? '해독 성공! ' : `정답은 「${esc(Q.choices[Q.ans])}」. `}${esc(Q.why)}</p>${LQ.done ? `<div class="k-go">${lqMore() ? '<button class="lq-part">다음 질문</button>' : ''}<button class="k-primary lq-go">출격!</button></div>` : `<p class="k-small lq-wait">${LQ.ok}/${LQ.n} · ${lqMore() ? '같은 지문의 다음 질문…' : '다음 신호를 받는 중…'}</p>`}`}`;
    el.querySelector('.lq-x').onclick = () => { stopRead(); lqClose(); }; const sk = el.querySelector('.lq-skip'); if (sk) sk.onclick = () => lqClose(); const go = el.querySelector('.lq-go'); if (go) go.onclick = () => lqClose(); const pq = el.querySelector('.lq-part'); if (pq) pq.onclick = () => lqPart(); bindRead(el, Q);
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (LQ.pick !== undefined) return; const i = +b.dataset.i; LQ.pick = i; LQ.n++; const good = learnRecord(Q, i, '로딩', undefined, LQ.U && LQ.U.key); if (good) LQ.ok++; app.sfx(good ? 'research' : 'warn'); lqDraw();
      if (!LQ.done) LQ.nt = setTimeout(() => { if (!LQ.el) return; if (LQ.loading) { if (lqMore()) lqPart(); else lqNext(); } else lqDraw(); }, good ? 2200 : 4500); });
    lqTick(); }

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
        <div class="h-row"><button id="h-prof" title="프로필 바꾸기·온라인 저장">${esc(store.get('avatar') || '👤')} ${esc(name || '프로필')}${!idOn() && store.list().length > 1 ? ` (${store.list().length})` : ''}${profAcctTag()}</button>${parentOn() ? `<button class="${reqSeen ? 'h-hot' : ''}" id="h-fam">👨‍👩‍👦 가족 관리${reqSeen ? ' (요청 ' + reqSeen + ')' : ''}</button>` : ''}${proxy('k-rejoin') ? `<button class="h-hot" data-px="k-rejoin">${esc($('k-rejoin').textContent)}</button>` : ''}${proxy('k-resume') ? '<button class="h-hot" data-px="k-resume">이어하기</button>' : ''}<button id="h-free">자유 전투</button><button data-px="k-netopen">둘이 하기</button><button data-px="k-setopen">설정</button>${idOn() ? '' : '<button data-px="k-moveopen">기기 옮기기</button>'}${proxy('k-install') ? '<button data-px="k-install">앱으로 설치</button>' : ''}</div>
        ${proxy('k-games') ? `<p class="h-note">${esc($('k-games').textContent)}</p>` : ''}${proxy('k-diag') ? `<p class="h-note warn">${esc($('k-diag').textContent)}</p>` : ''}
        <details class="h-story"><summary>이야기</summary>${S.intro.map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <p class="h-ver">${esc($('k-ver').textContent)}${devOn() ? '' : ' <button class="h-dev" id="h-dev">🛠 개발자 모드</button>'} <button class="h-dev" id="h-lang" lang="${RTS.LANG === 'en' ? 'ko' : 'en'}">🌐 ${RTS.LANG === 'en' ? RTS.LANG_KO : 'English'}</button></p>
        ${devOn() ? `<section class="h-devbox"><h3>🛠 개발자 모드 <small>켜짐</small></h3><p class="h-devon">모든 미션·시즌·특별 작전 장이 열려 있고 학습 문제를 건너뜁니다. ${kidOn() ? '이 기기(프로필)는 아이로 지정되어 놀이 시간·횟수 제한이 그대로 걸립니다' : '놀이 시간·횟수 제한도 이 기기에서는 걸리지 않습니다'}</p><div class="h-devbtns"><button class="h-dev" id="h-devs">📶 접속 기기</button><button class="h-dev" id="h-perf">📋 성능 보고서${perfNew ? ' (' + perfNew + ')' : ''}</button><button class="h-dev" id="h-idm">🪪 아이디 방식 ${idOn() ? '켜짐' : '꺼짐'}</button>${idOn() ? '' : '<button class="h-dev" id="h-role">👨‍👦 아이·부모 지정</button>'}<button class="h-dev" id="h-rmt">📱 원격 보호자${reqSeen ? ' (' + reqSeen + ')' : ''}</button><button class="h-dev" id="h-ppw">🔑 부모님 암호</button><button class="h-dev" id="h-svc">⛔ 서비스 중단·재개</button><button class="h-dev" id="h-dev">개발자 모드 끄기</button></div></section>` : ''}</div>`;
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
    el.querySelector('#h-dev').onclick = () => { unlock(); if (devOn()) { store.set('devMode', '0'); devWas = false; adminPw = ''; notice('개발자 모드를 껐습니다', 'ok'); renderMenu(); } else devAsk(); };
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
      if (r.status === 'ok') { adminPw = pw; store.set('devMode', devToday()); devWas = true; box.remove(); notice('개발자 모드를 켰습니다. 오늘 밤 0시에 저절로 꺼집니다', 'ok'); renderMenu(); svcRun(); return; }
      err.textContent = adminErr(r); inp.value = ''; inp.focus(); };
    box.querySelector('[data-d="ok"]').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); }; box.querySelector('[data-d="no"]').onclick = () => box.remove(); }
  // ── 프로필·온라인 저장(2026-12, src/ui/sync.js) ── 첫 화면 '👤' 버튼. 프로필마다 캠페인·빛·하던 게임·이름이 따로. 보호자 설정·놀이 시간·횟수는 기기 단위
  const profAcctTag = () => { const m = store.meta(); return m && m.acct ? (m.acct.sess ? ' ☁' : ' ⚠') : ''; };
  const ERRS = { pin: '아이디 또는 PIN이 맞지 않습니다', id: '아이디는 영문 소문자·숫자·한글·_- 2~16자로 넣으세요', net: '서버에 닿지 않습니다. 인터넷 연결을 확인하세요', nourl: '서버 주소가 아직 설정되지 않았습니다', big: '기록이 너무 큽니다', exists: '이미 있는 아이디입니다', server: '서버 오류', nodb: '서버에 DB가 연결되지 않았습니다' };
  const syncErr = r => r.err === 'locked' ? `PIN을 여러 번 틀려 ${Math.ceil((r.wait || 600) / 60)}분 동안 잠겼습니다` : r.err === 'pin' && r.left != null ? `PIN이 맞지 않습니다 (남은 기회 ${r.left}번)` : (ERRS[r.err] || ('오류 ' + (r.err || r.http)));
  const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; };
  app.sync = RTS.Sync(store, {
    busy: () => liveGame() || !!app.net,
    applied: () => { try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} app.learnPass = {}; if (!liveGame()) renderMenu(); notice('온라인에 저장된 최신 기록으로 맞췄습니다', 'ok'); if (Q('k-move') && Q('pf-box')) profOpen(); },
    held: () => { if (!liveGame()) return; app.toMenu(); if (app.sp) app.sp.stop(); if (app.bk) app.bk.stop(); notice('다른 기기에서 이 부모 아이디로 게임을 시작해 이 기기의 게임을 멈췄습니다', 'warn', 8000); },
    lost: dev => { if (idOn()) { const a = (store.meta() || {}).acct || {}; notice(a.role === 'parent' ? '부모 아이디 로그인이 끝났습니다. 다시 로그인하세요' : `다른 기기${dev ? '(' + dev + ')' : ''}에서 이 아이디로 로그인해 이 기기는 로그아웃됐어요`, 'warn', 8000); setTimeout(() => svcApply({ stop: true, why: 'login' }), 0); return; } notice(`다른 기기${dev ? '(' + dev + ')' : ''}에서 같은 계정으로 접속해 이 기기는 온라인 연결이 끊겼습니다`, 'warn', 8000); if (!liveGame()) renderMenu(); if (Q('k-move') && Q('pf-box')) profOpen(); },
    status: t => { const e = Q('pf-st'); if (e) e.textContent = t; } });
  // ── 서비스 중단·재개(2026-12, src/ui/svc.js) ── 막히면 쉬는 시간처럼 하던 게임을 저장하고 나가 덮개를 띄운다. 덮개의 '관리자'로 이 기기에서도 다시 열 수 있다
  let adminPw = '', svcLast = null, svcBusy = false;
  app.svc = RTS.Svc(store, app.sync);
  const adminErr = r => r.err === 'pw' ? `암호가 맞지 않습니다${r.left != null ? ` (남은 기회 ${r.left}번)` : ''}` : r.err === 'locked' ? `암호를 여러 번 틀려 ${Math.ceil((r.wait || 600) / 60)}분 동안 잠겼습니다` : r.err === 'net' ? '서버에 닿지 않습니다. 인터넷 연결을 확인하세요' : r.err === 'nosecret' ? 'Worker에 관리자 암호(ADMIN_PW)가 아직 설정되지 않았습니다' : r.err === 'nourl' ? '서버 주소가 설정되지 않았습니다' : app.svc.unsupported(r) ? 'Worker가 옛 버전입니다. worker/rts01-sync.js를 다시 배포하세요' : '오류 ' + (r.err || r.http);
  const SVC_WHY = { all: ['⛔ 점검 중', '지금은 엑스 커맨더를 쉬는 중이에요. 다시 열리면 바로 할 수 있어요.'], id: ['⛔ 이 아이디는 쉬는 중', '이 프로필의 아이디는 지금 게임을 할 수 없어요.'], dev: ['⛔ 이 기기는 쉬는 중', '이 기기에서는 지금 게임을 할 수 없어요.'],
    unk: ['👨‍👦 부모님 확인이 필요한 기기예요', '아직 아이·부모로 지정되지 않은 기기예요. 부모님이 개발자 모드 기기에서 지정하면 열려요.'],
    anon: ['☁ 온라인 계정이 필요해요', '온라인 계정(아이디·PIN)에 연결된 프로필만 할 수 있어요. 👤 프로필에서 연결하세요.'], offline: ['📡 인터넷 연결이 필요해요', '서비스 상태를 확인하지 못했어요. 인터넷에 연결한 뒤 다시 확인하세요.'] };
  function svcShow(d) { if (d.why === 'login') { idLoginShow(); return; } const el = $('k-svcp'), [h, t] = SVC_WHY[d.why] || SVC_WHY.all; $('k-svc').hidden = false;
    el.innerHTML = `<h1>${esc(h)}</h1><p class="k-sub">${esc(t)}</p>${d.msg ? `<p class="k-sub"><b>${esc(d.msg)}</b></p>` : ''}${d.stale ? '<p class="k-sub k-small">인터넷이 끊겨 마지막으로 받은 상태를 따릅니다.</p>' : ''}
      <p class="k-sub k-small">하던 게임은 저장되어 있어요(혼자 하기는 <b>이어하기</b>, 둘이 하기는 <b>대전 다시 접속</b>).</p>
      <div class="k-go"><button class="k-primary" id="sv-re">다시 확인</button>${d.why === 'anon' || d.why === 'id' ? '<button id="sv-prof">👤 프로필</button>' : ''}<button id="sv-adm">관리자</button></div>`; // 지정 안 된 기기면 '관리자'가 지정 화면을 연다
    el.querySelector('#sv-re').onclick = () => svcRun(true); el.querySelector('#sv-adm').onclick = () => d.why === 'unk' ? roleOpen() : svcAdmin();
    const pb = el.querySelector('#sv-prof'); if (pb) pb.onclick = () => profOpen(); }
  function svcApply(d) { svcLast = d;
    if (d.stop) { const first = $('k-svc').hidden;
      if (first) { if (d.why === 'login') { moveClose(true); $('k-learn').hidden = true; } if (app.G && !app.demo) app.toMenu(); if (app.sp) app.sp.stop(); if (app.bk) app.bk.stop(); if (app.setOpen) toggleSettings(); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); if (app.net) nlog('서비스 중단으로 나감(' + d.why + ')'); }
      svcShow(d); return; }
    if (!$('k-svc').hidden) { $('k-svc').hidden = true; $('k-svcp').innerHTML = ''; notice('다시 할 수 있어요', 'ok'); } }
  let perfNew = 0;
  let svcAgain = false;
  async function svcRun(manual) { if (svcBusy) { svcAgain = true; return; } svcBusy = true; svcAt = Date.now(); let d; const ack = cmdAck.slice();
    try { d = await app.svc.check(devOn(), { st: remoteState(), ack, reqId: RQ.id || undefined, np: store.list().length, perfSeen: +store.get('perfSrvSeen') || 0, visit: svcVisit ? undefined : 1,
      pid: store.cur(), profs: store.list().map(p => ({ id: p.id, name: p.name, acct: p.acct && p.acct.id || '' })), play: app.sync.acct() ? playPack() : undefined }); } finally { svcBusy = false; if (svcAgain) { svcAgain = false; setTimeout(() => svcRun(), 200); } }
    if (d.retry) { setTimeout(() => svcRun(), 300); return d; } // 묻는 사이 로그인이 바뀌었다
    if (d.net) { clkSet(d.now); if (d.idmNew) { playSave(); if (!liveGame()) renderMenu(); } const n0 = $('k-games').textContent; famApply(d.me && d.me.set); myPars = (d.me && d.me.pars) || []; if (d.play) playAdopt(d.play); gamesInfo(); if ($('k-games').textContent !== n0 && !liveGame() && !$('k-start').hidden) renderMenu(); } // 다른 기기에서 쓴 횟수·규칙을 첫 화면에도
    if (d.net) svcVisit = true; statShow(d.stats);
    if (d.net) { cmdAck = cmdAck.filter(x => !ack.includes(x)); remoteAfter(d); }
    svcApply(d); if (manual && d.stop) notice('아직 열리지 않았어요', 'warn'); return d; }
  // ── 원격 보호자(2026-12) ── 아이 기기: 보호자 확인 화면의 '📱 부모님 기기에 요청' → 개발자 모드 기기에서 승인하면 5초 안에 풀린다.
  //   개발자 기기는 요청 없이도 쉬는 시간 끝내기·10분 더·놀이 횟수 풀기를 보낼 수 있다(기기 단위: 놀이 시간·횟수는 기기마다 따로라서).
  //   개발자 모드는 한 기기만: 다른 기기에서 켜면 이 기기는 다음 확인 때 꺼진다.
  // ── 접속 통계(2026-12, Worker v5): 화면 왼쪽 아래 모서리에 아주 작게 — 지금 접속 기기 · 누적 접속 횟수 · 전체 프로필 수. 앱을 연 뒤 처음 서버에 닿을 때 누적 접속 1번
  let svcVisit = false;
  function statShow(s) { let el = document.getElementById('k-stat'); if (!s) { if (el) el.hidden = !el.textContent; return; }
    if (!el) { el = document.createElement('div'); el.id = 'k-stat'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
    const f = n => Number(n || 0).toLocaleString(RTS.LOCALE); el.textContent = `접속 ${f(s.on)} · 누적 ${f(s.visits)} · 프로필 ${f(s.profiles)}`; el.hidden = false; }
  let svcAt = 0, cmdAck = [], RQ = { id: '', g: null, at: 0 }, reqSeen = 0;
  const heartState = () => { if (!heartOn()) return undefined; const g = growLoad(), h = heartNow(g); return [heartName(h.done) || h.m.name, h.done ? 2 : h.pend ? 1 : 0]; };
  const cmdDone = () => { try { return JSON.parse(store.raw.get('cmdDone') || '[]'); } catch (e) { return []; } };
  const remoteState = () => { try { const g = gamesLoad(); return { v: RTS.BUILD, m: RTS.PERF.device().model, g: app.settings.gfx, role: playRole(), rest: playFree() ? 0 : play.restUntil || 0, why: play.why || '', ok: play.restUntil && pnow() >= play.restUntil ? 1 : 0, left: gamesLeftNum(), used: Math.round(play.used || 0), lim: limPlay() ? app.settings.playMin * 60 : 0, prof: store.get('name') || '', game: liveGame() ? 1 : 0, n: g.n, hm: heartState() }; } catch (e) { return {}; } };
  function remoteAfter(d) {
    app.devOnline = !!d.devOnline; if (app.devOnline) perfUpload();
    if (devOn() && (d.perfNew || 0) !== perfNew) { if (d.perfNew > perfNew) notice(`📋 새 성능 기록 ${d.perfNew}건 — '성능 보고서 → 서버에서 받기'`, 'ok', 7000); perfNew = d.perfNew || 0; if (!liveGame()) renderMenu(); }
    if (devOn() && d.devOwn === false) { store.set('devMode', '0'); devWas = false; adminPw = ''; notice(`다른 기기${d.ownerName ? '(' + d.ownerName + ')' : ''}에서 개발자 모드를 켜 이 기기의 개발자 모드가 꺼졌습니다`, 'warn', 8000); if (!liveGame()) renderMenu(); }
    const done = cmdDone();
    for (const c of d.cmds || []) { if (!done.includes(c.id)) { remoteExec(c); done.push(c.id); } if (!cmdAck.includes(c.id)) cmdAck.push(c.id); }
    while (done.length > 40) done.shift(); store.raw.set('cmdDone', JSON.stringify(done)); if (cmdAck.length) setTimeout(() => svcRun(), 500);
    if (RQ.id && d.reqState && d.reqState !== 'wait') { const st = d.reqState; if (st !== 'ok') { remoteWaitEnd(); if (st === 'no') { notice('부모님이 요청을 거절했어요', 'warn', 6000); if (RQ.g) remoteWaitDraw('부모님이 이번 요청은 거절했어요.', true); } } }
    if ((devOn() || parentOn()) && d.reqs !== undefined) { if (d.reqs > reqSeen) { notice(`📱 원격 승인 요청 ${d.reqs}건 — 첫 화면 '${parentOn() ? '👨‍👩‍👦 가족 관리' : '📱 원격 보호자'}'`, 'warn', 9000); } if (d.reqs !== reqSeen) { reqSeen = d.reqs; if (!liveGame()) renderMenu(); } } }
  function remoteExec(c) { const who = '부모님(원격)';
    if (c.kind === 'gate') { if (RQ.id && c.req === RQ.id && RQ.g) { const g = RQ.g; remoteWaitEnd(); $('k-learn').hidden = true; app.sfx('ok'); if (g.hm && c.val >= 100) { c.val -= 100; heartConfirm(); } notice('부모님이 원격으로 승인했어요', 'ok', 6000); g.done(g.o && g.o.choices && g.o.choices.length ? c.val : undefined); } return; }
    if (c.kind === 'restEnd') { if (!restEndNow(who)) notice('부모님이 쉬는 시간 끝내기를 보냈지만 지금은 쉬는 시간이 아닙니다', 'ok'); return; }
    if (c.kind === 'more10') { restMore(who); return; }
    if (c.kind === 'games') gamesApply('원격 허락', c.val, null, true); }
  function remoteWaitEnd() { RQ = { id: '', g: null, at: 0 }; }
  function remoteWaitDraw(msg, end) { const el = $('k-learnp'); $('k-learn').hidden = false;
    el.innerHTML = `<h1>📱 부모님께 요청</h1><p class="k-sub">${esc(RQ.g ? RQ.g.text : '')}</p><p class="k-sub">${esc(msg)}</p>${end ? '' : '<p class="k-sub k-small">부모님 기기의 엑스 커맨더 ' + (idOn() ? '가족 관리' : '개발자 모드') + '에서 승인하면 바로 풀려요. 이 화면을 닫아도 요청은 30분 동안 남아요.</p>'}
      <div class="k-go">${end ? '' : '<button id="rq-cancel">요청 취소</button>'}<button id="rq-close">닫기</button></div>`;
    const c = el.querySelector('#rq-cancel'); if (c) c.onclick = () => { if (RQ.id) app.svc.reqCancel(RQ.id); remoteWaitEnd(); $('k-learn').hidden = true; notice('요청을 취소했어요', 'ok'); };
    el.querySelector('#rq-close').onclick = () => { $('k-learn').hidden = true; }; }
  async function remoteAsk(g) { if (!g) return; hmTick = false; /* 아이가 미리 누른 체크는 원격 승인에 쓰지 않는다 */ const el = $('k-learnp'); el.innerHTML = '<h1>📱 부모님께 요청</h1><p class="k-sub">보내는 중…</p>';
    if (app.sync.acct() && app.sync.dirty()) await Promise.race([app.sync.push(true), new Promise(ok => setTimeout(ok, 2500))]); // 부모 화면에 방금까지의 성취도가 보이게
    // 했다고 한 마음 임무가 있으면 같은 요청에 묻는다: 값 100을 더한 선택지 = 임무도 확인
    const W = g.o.noHm || !heartOn() ? [] : heartWait(), C0 = g.o.choices && g.o.choices.length ? g.o.choices : [{ v: 0, label: '승인' }]; g.hm = W.length > 0; const ch = g.hm ? C0.slice(0, 2).flatMap(c => [{ v: c.v + 100, label: c.label + ' + ❤ 임무 확인' }, { v: c.v, label: c.label + '만' }]) : g.o.choices || [];
    const r = await app.svc.req({ kind: g.o.kind || 'gate', text: g.text + (g.hm ? ` · ❤ 마음 임무 ${W.map(x => `「${heartName(x.id)}」`).join(', ')} 했다고 해요` : ''), choices: ch });
    if (r.status !== 'ok') { el.innerHTML = `<h1>📱 부모님께 요청</h1><p class="l-res no">${esc(r.err === 'net' ? '인터넷에 연결되지 않아 보내지 못했어요' : app.svc.unsupported(r) || r.http === 404 ? '서버가 아직 원격 요청을 지원하지 않아요' : '보내지 못했어요 (' + (r.err || r.http) + ')')}</p><div class="k-go"><button id="rq-close">닫기</button></div>`; el.querySelector('#rq-close').onclick = () => { $('k-learn').hidden = true; }; return; }
    RQ = { id: r.id, g, at: Date.now() }; remoteWaitDraw(`${myPars.length ? parOf(myPars) + ' ' : ''}부모님 기기로 요청을 보냈어요. 기다리는 중…`); svcRun(); }
  // 관리자 암호 묻기(이 창에서 이미 맞혔으면 바로)
  function adminAsk(then, par) { if (adminPw || (par && parentOn())) { // par: 부모 아이디로 로그인했으면 관리자 암호 없이(서버도 부모 세션을 받는다)
    then(); return; } const box = document.createElement('div'); box.className = 'k-dev'; box.style.cssText = 'position:fixed;z-index:10000';
    box.innerHTML = `<div class="k-devbox"><h3>⛔ 관리자 확인</h3><p>개발자 모드 암호를 넣으세요. 서버에서 확인합니다.</p><input type="password" autocomplete="off" maxlength="40" placeholder="암호"><p class="k-deverr" hidden></p><div class="k-go"><button class="k-primary" data-d="ok">확인</button><button data-d="no">취소</button></div></div>`;
    document.body.appendChild(box); const inp = box.querySelector('input'), err = box.querySelector('.k-deverr'), btn = box.querySelector('[data-d="ok"]'); inp.focus();
    const go = async () => { const pw = inp.value.trim(); if (!pw || btn.disabled) return; btn.disabled = true; err.hidden = false; err.textContent = '서버에서 확인하는 중…'; const r = await app.svc.adminCheck(pw); btn.disabled = false;
      if (r.status === 'ok') { adminPw = pw; box.remove(); then(); return; } err.textContent = adminErr(r); inp.value = ''; inp.focus(); };
    btn.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; box.querySelector('[data-d="no"]').onclick = () => box.remove(); }
  // 부모님 암호 정하기(개발자 모드, 2026-12): 놀이 횟수를 미션으로 늘릴 때 부모님이 넣는 암호. 서버(Worker)에 해시로만 저장되어 모든 기기에 같이 적용되고, 이 기기에는 남지 않는다
  function parentPwOpen() { adminAsk(async () => { moveBox('<b>🔑 부모님 암호</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.parentProbe();
    if (r.status !== 'ok') { moveBox(`<b>🔑 부모님 암호</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; }
    moveBox(`<div id="pp-box"><b>🔑 부모님 암호</b><p class="${r.set ? 'l-res ok' : 'l-res no'}">${r.set ? '✅ 부모님 암호가 정해져 있어요' : '아직 정해지지 않았어요 — 지금은 보호자 확인 문제로 확인합니다'}</p>
      <p class="k-small">아이가 부모님 미션을 끝내고 놀이 횟수를 늘릴 때 부모님이 넣는 암호입니다. 4~20자, 공백 없이. 서버에 해시로만 저장되어 모든 기기에 같이 적용되고, 이 기기에는 남지 않습니다. 5번 틀리면 10분 잠깁니다.</p>
      <input class="k-in" id="pp-1" type="password" autocomplete="off" maxlength="20" placeholder="새 부모님 암호" style="width:100%;box-sizing:border-box"><input class="k-in" id="pp-2" type="password" autocomplete="off" maxlength="20" placeholder="한 번 더" style="width:100%;box-sizing:border-box;margin-top:6px">
      <div class="k-go"><button class="k-primary" id="pp-save">${r.set ? '암호 바꾸기' : '암호 정하기'}</button>${r.set ? '<button id="pp-del">암호 지우기</button>' : ''}</div><p class="l-res no" id="pp-err"></p></div>`);
    const send = async (v, txt) => { const e = Q('pp-err'); e.textContent = '저장하는 중…'; const w = await app.svc.adminParentPw(adminPw, v);
      if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = w.err === 'fmt' ? '4~20자, 공백 없이 넣으세요' : adminErr(w); return; } notice(txt, 'ok'); parentPwOpen(); };
    Q('pp-save').onclick = () => { const a = Q('pp-1').value, b = Q('pp-2').value, e = Q('pp-err'); if (!/^\S{4,20}$/.test(a)) { e.textContent = '4~20자, 공백 없이 넣으세요'; return; } if (a !== b) { e.textContent = '두 번 넣은 암호가 달라요'; return; } send(a, '부모님 암호를 정했습니다'); };
    const d = Q('pp-del'); if (d) d.onclick = () => { if (confirm('부모님 암호를 지울까요? 지우면 보호자 확인 문제로 확인합니다.')) send('', '부모님 암호를 지웠습니다'); }; }, true); }
  // 서비스 중단·재개 메뉴: 전체 · 인터넷 끊김 규칙 · 계정 없는 프로필 · 개발자 모드 기기 제외 · 아이디별 · 기기별
  function svcAdmin() { adminAsk(async () => { moveBox('<b>⛔ 서비스 중단·재개</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw);
    if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; moveBox(`<b>⛔ 서비스 중단·재개</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; }
    const S = JSON.parse(JSON.stringify(r.state)); svcAdminDraw(S, r); }); }
  function svcAdminDraw(S, r) { const me = app.sync.dev, ids = new Map(), devs = new Map();
    for (const a of r.accts || []) ids.set(a.id, { id: a.id, sub: `${a.dev || ''}${a.at ? ' · ' + ago(a.at) : ''}` }); for (const id of Object.keys(S.ids)) if (!ids.has(id)) ids.set(id, { id, sub: '' });
    for (const d of r.devs || []) devs.set(d.dev, { dev: d.dev, name: d.name || d.dev, sub: `${d.acct ? '☁ ' + d.acct + ' · ' : ''}${ago(d.at)}` }); for (const [k, v] of Object.entries(S.devs)) if (!devs.has(k)) devs.set(k, { dev: k, name: v.name || k, sub: '' });
    const chk = (cls, key, on, label, sub) => `<label class="sv-row"><input type="checkbox" class="${cls}" data-k="${esc(key)}" ${on ? 'checked' : ''}><span><b>${esc(label)}</b>${sub ? ` <small>${esc(sub)}</small>` : ''}</span></label>`;
    moveBox(`<div id="sv-box"><b>⛔ 서비스 중단·재개</b>
      <p class="${S.stop ? 'l-res no' : 'l-res ok'}">${S.stop ? '⛔ 지금 전체 중단 중' : '✅ 지금 운영 중'}${S.at ? ` · 마지막 변경 ${ago(S.at)}${S.by ? ' (' + esc(S.by) + ')' : ''}` : ''}</p>
      <h3 class="sv-h">전체</h3><div class="k-go"><button class="${S.stop ? '' : 'k-primary'}" id="sv-all">${S.stop ? '▶ 전체 재개' : '⛔ 전체 중단'}</button></div>
      <input class="k-in" id="sv-msg" maxlength="200" placeholder="안내 문구(선택, 막힌 화면에 보임)" value="${esc(S.msg || '')}" style="width:100%;box-sizing:border-box">
      <h3 class="sv-h">인터넷이 끊겼을 때</h3>${Object.entries(RTS.SVC_OFFLINE).map(([k, t]) => `<label class="sv-row"><input type="radio" name="sv-off" value="${k}" ${S.offline === k ? 'checked' : ''}><span>${esc(t)}${k === 'grace' ? ` · <input class="k-in" id="sv-gh" type="number" min="1" max="720" value="${S.graceH}" style="width:4.5em"> 시간` : ''}</span></label>`).join('')}
      <p class="k-small">마지막으로 받은 상태가 '중단'이면 인터넷이 끊겨도 계속 막힙니다. 규칙은 각 기기가 다음에 확인할 때 저장됩니다.</p>
      <h3 class="sv-h">그 밖</h3>${chk('sv-opt', 'anon', S.anon, '온라인 계정 없는 프로필 막기', '새 프로필을 만들어 아이디 중단을 피하지 못하게')}${chk('sv-opt', 'devFree', S.devFree, '개발자 모드를 켠 기기는 막지 않기', '')}
      <h3 class="sv-h">아이디별 중단</h3>${ids.size ? [...ids.values()].map(x => chk('sv-id', x.id, !!S.ids[x.id], x.id, x.sub)).join('') : '<p class="k-small">아직 온라인 계정이 없습니다.</p>'}
      <div class="k-netjoin"><input class="k-in" id="sv-addid" maxlength="16" autocapitalize="off" placeholder="아이디 직접 넣기"><button id="sv-add">추가</button></div>
      <h3 class="sv-h">기기별 중단</h3>${devs.size ? [...devs.values()].map(x => chk('sv-dev', x.dev, !!S.devs[x.dev], x.name + (x.dev === me ? ' (이 기기)' : ''), x.sub)).join('') : '<p class="k-small">아직 확인한 기기가 없습니다.</p>'}
      <p class="k-small">기기 목록은 최근 60일 동안 게임을 연 기기입니다. 사이트 데이터를 지우면 새 기기로 보입니다. 바꾼 내용은 각 기기에서 1~2분 안에(새로 여는 화면은 바로) 적용됩니다.</p>
      <div class="k-go"><button class="k-primary" id="sv-save">저장</button></div><p class="l-res no" id="sv-err"></p></div>`);
    const read = () => { S.msg = Q('sv-msg').value.trim(); const o = document.querySelector('input[name="sv-off"]:checked'); if (o) S.offline = o.value; S.graceH = +Q('sv-gh').value || 24;
      document.querySelectorAll('.sv-opt').forEach(c => { S[c.dataset.k] = c.checked; });
      const I = {}; document.querySelectorAll('.sv-id').forEach(c => { if (c.checked) I[c.dataset.k] = { msg: (S.ids[c.dataset.k] || {}).msg || '' }; }); S.ids = I;
      const D = {}; document.querySelectorAll('.sv-dev').forEach(c => { if (c.checked) D[c.dataset.k] = { name: (devs.get(c.dataset.k) || {}).name || '', msg: (S.devs[c.dataset.k] || {}).msg || '' }; }); S.devs = D; };
    const save = async () => { read(); const e = Q('sv-err'); e.textContent = '저장하는 중…'; const w = await app.svc.adminSet(adminPw, S);
      if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = adminErr(w); return; }
      notice(w.state.stop ? '전체 서비스를 중단했습니다' : '서비스 설정을 저장했습니다', 'ok'); r.state = w.state; svcAdminDraw(JSON.parse(JSON.stringify(w.state)), r); svcRun(); };
    Q('sv-all').onclick = () => { read(); S.stop = !S.stop; save(); }; Q('sv-save').onclick = save;
    Q('sv-add').onclick = () => { read(); const id = Q('sv-addid').value.trim().toLowerCase(); if (!/^[a-z0-9가-힣_-]{2,16}$/.test(id)) { Q('sv-err').textContent = '아이디는 영문 소문자·숫자·한글·_- 2~16자'; return; } S.ids[id] = { msg: '' }; svcAdminDraw(S, r); }; }
  // 아이·부모 지정(개발자 모드, 2026-12-24): 기기와 프로필을 아이/부모로. 규칙은 RTS.playRole(src/ui/svc.js)
  function roleOpen() { adminAsk(async () => { moveBox('<b>👨‍👦 아이·부모 지정</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw), p = await app.svc.parentProbe();
    if (r.status !== 'ok' || !r.roles) { if (r.err === 'pw') adminPw = ''; moveBox(`<b>👨‍👦 아이·부모 지정</b><p class="l-res no">${esc(r.status === 'ok' ? 'Worker가 옛 버전입니다. worker/rts01-sync.js를 다시 배포하세요' : adminErr(r))}</p>`); return; } roleDraw(r, !!p.set); }); }
  function roleDraw(r, pwSet, msg) { const R = r.roles, me = app.sync.dev, now = r.now || Date.now(), W = { devs: {}, accts: {}, profs: {} }, TAG = { child: '👦 제한 적용(끌 수 없음)', free: '👨 제한 없음', normal: '설정대로 제한' };
    const devs = (r.devs || []).slice(), known = new Set(devs.map(d => d.dev)); for (const k of Object.keys(R.devs)) if (!known.has(k)) devs.push({ dev: k, name: k, at: 0, profs: [] });
    const dv = d => d.dev in W.devs ? W.devs[d.dev] : R.devs[d.dev] || '', pk = (d, p) => d.dev + ':' + p.id;
    const pv = (d, p) => { if (p.acct) { const a = p.acct in W.accts ? W.accts[p.acct] : R.accts[p.acct]; if (a) return a; if (p.acct in W.accts) return ''; } const k = pk(d, p); return k in W.profs ? W.profs[k] : (R.profs[k] || {}).r || ''; };
    const eff = (d, p) => { const P = {}; for (const x of d.profs || []) { const v = pv(d, x); if (v) P[x.id] = v; } return RTS.playRole({ dev: dv(d), profs: P }, p.id); };
    const sel = (kind, i, j, v) => `<select class="k-in" data-r="${kind}" data-i="${i}" data-j="${j}" style="width:auto">${[['', '지정 안 함'], ['child', '👦 아이'], ['parent', '👨 부모']].map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const row = (a, b) => `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;margin:4px 0"><span>${a}</span>${b}</div>`;
    const draw = m => { const shown = devs.filter(d => dv(d) || R.devs[d.dev] || d.dev === me || now - d.at < 14 * 86400e3);
      moveBox(`<div id="ro-box"><b>👨‍👦 아이·부모 지정</b>
      <p class="k-small">👦 <b>아이</b>: 놀이 시간·하루 횟수 제한이 항상 걸립니다. 설정이나 개발자 모드로 끌 수 없고, 연장은 부모님 암호나 원격 승인으로만 됩니다. 기기와 프로필 중 하나만 아이여도 아이입니다.<br>👨 <b>부모</b>: 부모 기기는 제한이 없습니다. 아이 프로필이 함께 있는 부모 기기에서는 부모로 지정한 프로필만 제한이 없습니다.<br>온라인 계정(☁)이 있는 프로필은 어느 기기에서 접속해도 지정이 따라갑니다.</p>
      ${pwSet ? '' : '<p class="l-res no">⚠ 부모님 암호가 아직 없습니다. 그동안 아이 기기의 확인은 계산 문제라 계산기로 풀 수 있습니다. 🔑 부모님 암호를 먼저 정하세요.</p>'}
      ${shown.map(d => { const i = devs.indexOf(d); return `<div class="rm-card">${row(`📱 <b>${esc(d.name || d.dev)}</b>${d.dev === me ? ' (이 기기)' : ''} <small>${esc(ago(d.at))}</small>`, sel('d', i, 0, dv(d)))}${(d.profs || []).map((p, j) => row(`&nbsp;👤 ${esc(p.name || '이름 없음')}${p.acct ? ' ☁ ' + esc(p.acct) : ''}<br><small>&nbsp;→ ${TAG[eff(d, p)]}</small>`, sel('p', i, j, pv(d, p)))).join('') || '<p class="k-small">프로필 목록은 이 기기가 새 버전으로 한 번 접속하면 보입니다.</p>'}</div>`; }).join('')}
      <h3 class="sv-h">지정하지 않은 기기</h3><label class="sv-row"><input type="checkbox" id="ro-unk" ${(W.unk || R.unk) === 'block' ? 'checked' : ''}><span><b>게임을 막기</b> <small>사이트 데이터 삭제·시크릿 창·다른 브라우저로 새 기기처럼 들어와 횟수를 새로 받는 것을 막습니다. 끄면 새 기기도 제한은 걸리지만 횟수는 새로 셉니다.</small></span></label>
      <div class="k-go"><button class="k-primary" id="ro-save">저장</button><button id="ro-re">새로고침</button></div><p class="l-res" id="ro-err">${esc(m || '')}</p></div>`);
      document.querySelectorAll('#ro-box select').forEach(s => s.onchange = () => { const d = devs[+s.dataset.i]; if (s.dataset.r === 'd') W.devs[d.dev] = s.value; else { const p = d.profs[+s.dataset.j]; if (p.acct) { W.accts[p.acct] = s.value; if (!s.value || s.value === 'parent') W.profs[pk(d, p)] = ''; } else W.profs[pk(d, p)] = s.value; } const y = Q('k-move').scrollTop; draw(); Q('k-move').scrollTop = y; });
      Q('ro-unk').onchange = () => { W.unk = Q('ro-unk').checked ? 'block' : 'limit'; };
      Q('ro-re').onclick = () => roleOpen();
      Q('ro-save').onclick = async () => { const e = Q('ro-err'), mine = devs.find(d => d.dev === me); if ((W.unk || R.unk) === 'block' && !(mine ? dv(mine) : R.devs[me])) { e.textContent = '지정하지 않은 기기를 막으려면 먼저 이 기기를 아이나 부모로 지정하세요(이 기기도 막힙니다)'; return; }
        e.textContent = '저장하는 중…'; const w = await app.svc.adminRoles(adminPw, W); if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = w.http === 404 ? 'Worker가 옛 버전입니다. 다시 배포하세요' : adminErr(w); return; }
        r.roles = w.roles; await svcRun(); renderMenu(); roleDraw(r, pwSet, '저장했습니다. 다른 기기는 1~2분 안에(새로 열면 바로) 적용됩니다'); }; };
    draw(msg); }
  // 원격 보호자 화면(개발자 기기): 기다리는 요청 승인·거절, 기기마다 쉬는 시간 끝내기·10분 더·놀이 횟수 풀기
  // 접속 기기 목록(개발자 모드): 지금 접속(200초 안) · 최근 7일
  function devListOpen() { adminAsk(async () => { moveBox('<b>📶 접속 기기</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw);
    if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; moveBox(`<b>📶 접속 기기</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; }
    const now = r.now || Date.now(), me = app.sync.dev, card = d => { const st = d.st || {}; return `<div class="rm-card"><b>${esc(st.prof || '(프로필 이름 없음)')}${d.dev === me ? ' (이 기기)' : ''}</b> <small>${esc(ago(d.at))}</small><p>${esc(d.name || d.dev)}${st.m ? ' · ' + esc(st.m) : ''}${d.acct ? ' · ☁ ' + esc(d.acct) : ''}${d.np ? ` · 프로필 ${d.np}개` : ''}<br>버전 ${esc(st.v || '?')}${st.v && st.v !== RTS.BUILD ? ' (다름)' : ''}${st.g ? ` · 그래픽 ${st.g}단계` : ''}${st.game ? ' · 게임 중' : ''}</p></div>`; };
    const on = (r.devs || []).filter(d => now - d.at < 200e3), rest = (r.devs || []).filter(d => now - d.at >= 200e3 && now - d.at < 7 * 86400e3);
    moveBox(`<div id="rm-box"><b>📶 접속 기기</b><h3 class="sv-h">지금 접속 ${on.length}대</h3>${on.map(card).join('') || '<p class="k-small">없습니다.</p>'}<h3 class="sv-h">최근 7일 ${rest.length}대</h3>${rest.map(card).join('') || '<p class="k-small">없습니다.</p>'}<div class="k-go"><button id="dl-re">새로고침</button></div></div>`);
    Q('dl-re').onclick = () => devListOpen(); }); }
  function remoteOpen() { adminAsk(async () => { moveBox('<b>📱 원격 보호자</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw);
    if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; moveBox(`<b>📱 원격 보호자</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; } remoteDraw(r); }, true); }
  const stText = st => { if (!st) return ''; const now = Date.now(), L = []; if (st.prof) L.push('👤 ' + st.prof);
    if (st.rest && now < st.rest) L.push(`😴 쉬는 중 ${Math.ceil((st.rest - now) / 60e3)}분 남음${st.why === 'day' ? '(하루 최대)' : ''}`); else if (st.rest) L.push('🙋 쉬는 시간 끝 · 부모님 확인 기다림'); else if (st.lim) L.push(`🎮 놀이 ${Math.max(0, Math.ceil((st.lim - st.used) / 60))}분 남음${st.game ? ' · 게임 중' : ''}`);
    L.push(st.left < 0 ? '횟수 제한 풀림' : `남은 놀이 ${st.left}회`); if (Array.isArray(st.hm)) L.push(`❤ ${st.hm[0]}: ${['아직', '했다고 함(확인 전)', '확인 완료'][st.hm[1]] || ''}`); return L.join(' · '); };
  function remoteDraw(r) { const K = r.kids || {}, kidOf = a => K[a] ? `<p class="k-small">👦 ${esc(K[a].name || a)}${K[a].pars.length ? ' · 부모: ' + esc(parOf(K[a].pars)) : ' · ⚠ 연결된 부모 없음'}</p>${learnCard(K[a].learn, true)}` : ''; const me = app.sync.dev, now = r.now || Date.now(), pend = d => (r.pending || []).filter(p => p.dev === d).length;
    const reqs = (r.reqs || []).map(q => `<div class="rm-card"><b>${esc(q.name || q.dev)}${q.prof ? ' · ' + esc(q.prof) : ''}${q.acct ? ' · ☁ ' + esc(q.acct) : ''}</b> <small>${esc(ago(q.at))}</small><p>${esc(q.text || '')}</p>${kidOf(q.acct)}
      <div class="k-go">${(q.choices && q.choices.length ? q.choices.map(c => `<button class="k-primary" data-ok="${esc(q.id)}" data-dev="${esc(q.dev)}" data-v="${c.v}">${esc(c.label)}</button>`).join('') : `<button class="k-primary" data-ok="${esc(q.id)}" data-dev="${esc(q.dev)}">승인</button>`)}<button data-no="${esc(q.id)}" data-dev="${esc(q.dev)}">거절</button></div></div>`).join('');
    const devs = (r.devs || []).filter(d => now - d.at < 7 * 86400e3).map(d => `<div class="rm-card"><b>${esc(d.name || d.dev)}${d.dev === me ? ' (이 기기)' : ''}</b> <small>${esc(ago(d.at))}${d.acct ? ' · ☁ ' + esc(d.acct) : ''}${pend(d.dev) ? ` · 보낸 명령 ${pend(d.dev)}개 전달 대기` : ''}</small><p>${esc(stText(d.st))}</p>${kidOf(d.acct)}
      <div class="k-go"><button data-c="restEnd" data-dev="${esc(d.dev)}">쉬는 시간 끝내기</button><button data-c="more10" data-dev="${esc(d.dev)}">10분 더</button><button data-c="games" data-v="1" data-dev="${esc(d.dev)}">놀이 +1회</button><button data-c="games" data-v="-1" data-dev="${esc(d.dev)}">오늘 횟수 제한 풀기</button></div></div>`).join('');
    moveBox(`<div id="rm-box"><b>📱 원격 보호자</b><p class="k-small"${idOn() ? ' hidden' : ''}>개발자 모드 기기: ${esc(r.owner ? r.owner.name : '없음')}${r.owner && r.owner.dev === me ? ' (이 기기)' : ''}</p>
      <h3 class="sv-h">기다리는 요청</h3>${reqs || '<p class="k-small">기다리는 요청이 없습니다(30분 지난 요청은 사라집니다).</p>'}
      <h3 class="sv-h">기기에 바로 보내기</h3><p class="k-small">${idOn() ? '아이가 지금 쓰는 기기를 고르세요.' : '놀이 시간·횟수는 기기마다 따로라서 기기를 고릅니다.'} 아이 기기가 켜져 있으면 1분 안에(쉬는 중이면 30초 안에), 꺼져 있으면 다음에 켤 때 적용됩니다(24시간 안).</p>${devs || '<p class="k-small">최근 7일 동안 연 기기가 없습니다.</p>'}
      <div class="k-go"><button id="rm-re">새로고침</button></div><p class="l-res no" id="rm-err"></p></div>`);
    const send = async (o, txt) => { const e = Q('rm-err'); e.textContent = '보내는 중…'; const w = await app.svc.adminCmd(adminPw, o);
      if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = w.err === 'noreq' ? '이미 처리됐거나 취소된 요청입니다' : w.err === 'notmine' ? idErr(w) : adminErr(w); } else notice(txt, 'ok');
      const r2 = await app.svc.adminGet(adminPw); if (r2.status === 'ok' && Q('rm-box')) remoteDraw(r2); };
    document.querySelectorAll('#rm-box [data-ok]').forEach(b => b.onclick = () => send({ dev: b.dataset.dev, req: b.dataset.ok, val: b.dataset.v !== undefined ? +b.dataset.v : 0 }, '승인했습니다. 아이 기기에서 몇 초 안에 풀립니다'));
    document.querySelectorAll('#rm-box [data-no]').forEach(b => b.onclick = () => send({ dev: b.dataset.dev, req: b.dataset.no, deny: 1 }, '거절했습니다'));
    document.querySelectorAll('#rm-box [data-c]').forEach(b => b.onclick = () => { if (!confirm(`${b.textContent} → 이 기기에 보낼까요?`)) return; send({ dev: b.dataset.dev, kind: b.dataset.c, val: b.dataset.v !== undefined ? +b.dataset.v : 0 }, `보냈습니다: ${b.textContent}`); });
    Q('rm-re').onclick = () => remoteOpen(); }
  { const c = app.svc.cached(devOn()); if (c.stop) setTimeout(() => svcApply(c), 0); } // 켤 때: 저장된 상태로 먼저 막고, 서버 확인으로 바로 고친다
  setTimeout(() => svcRun(), 300);
  // 0시가 지나 개발자 모드가 꺼졌으면 알리고 첫 화면을 다시 그린다(관리자 암호도 잊는다). 게임 중이면 판이 끝난 뒤 메뉴에서 반영된다
  const devTimer = setInterval(() => { if (devWas && !devOn()) { devWas = false; adminPw = ''; store.set('devMode', '0'); notice('0시가 지나 개발자 모드가 꺼졌습니다', 'ok', 6000); if (!liveGame()) renderMenu(); svcRun(); } }, 30e3);
  // 확인 간격: 요청을 기다리는 중 5초 · 개발자 기기 20초 · 쉬는 중·막힘 30초 · 그 밖 90초(RTS.SVC_EVERY)
  const svcTimer = setInterval(() => { if (document.visibilityState !== 'visible') return; if ($('k-svc').hidden) { const nl = app.svc.needLogin(); if (nl) svcApply(nl); } if (RQ.id && Date.now() - RQ.at > 30 * 60e3) remoteWaitEnd();
    const gap = RQ.id ? 5e3 : devOn() ? 20e3 : parentOn() ? 30e3 : (kidOn() && !clkOk) ? 15e3 : (play.restUntil || !$('k-svc').hidden) ? 30e3 : RTS.SVC_EVERY; if (Date.now() - svcAt >= gap) svcRun(); }, 5e3);
  const svcVis = () => { if (document.visibilityState === 'visible') svcRun(); }, svcOnline = () => svcRun();
  document.addEventListener('visibilitychange', svcVis); window.addEventListener('online', svcOnline);
  function profSwitch(id, ok) { if (liveGame() || app.net) { notice('게임 중에는 프로필을 바꿀 수 없습니다', 'warn'); return; } const old = store.cur(); if (id === old) return;
    if (!ok && playRole(old) !== 'free' && playRole(id) === 'free') { moveClose(); restGate(() => profSwitch(id, true), '놀이 제한이 없는 부모님 프로필로 바꾸려면 보호자 확인 문제를 푸세요.', { kind: 'gate' }); return; }
    if (app.sync.dirty()) app.sync.push(true); store.use(id); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || { faction: 'pioneers', map: 'ridge', difficulty: 'normal' }; } catch (e) {} app.learnPass = {};
    renderMenu(); notice(`프로필: ${store.get('name') || '이름 없음'}`, 'ok'); app.sync.pull(true); svcRun(); try { store.dailyBackup(app.sync.devShort()); } catch (e) {} }
  async function bakOpen(a) { const L = store.backups(), cn = a && a.sess;
    const bkWhy = { move: '기기 옮기기 전', server: '온라인 기록 받기 전', restore: '되살리기 전', daily: '하루 자동' };
      moveBox(`<div id="pf-box"><b>백업</b><p class="k-small">기록이 덮어써지기 전(기기 옮기기·온라인 기록 받기·되살리기)과 하루 한 번 자동으로 남깁니다. 프로필마다 최대 3개. 하던 게임은 백업하지 않습니다.</p>
        <h3 style="margin:8px 0 4px">이 기기</h3>${L.length ? L.map((b, i) => { const x = app.sync.summary(JSON.stringify({ ls: b.ls })); return `<div class="k-go" style="justify-content:space-between;align-items:center"><span><b>${esc(b.name)}</b><br><span class="k-small">${esc(bkWhy[b.why] || b.why)} · ${ago(b.at)} · 빛 ${x.light} · 깬 미션 ${x.done}</span></span><button data-lbk="${b.at}">되살리기</button></div>`; }).join('') : '<p class="k-small">아직 없습니다.</p>'}
        ${cn ? '<h3 style="margin:12px 0 4px">온라인(' + esc(a.id) + ')</h3><div id="pf-obk"><p class="k-small">불러오는 중…</p></div>' : ''}<p class="l-res no" id="pf-msg"></p><div class="k-go"><button id="pf-back">← 프로필</button></div></div>`);
      Q('pf-back').onclick = () => profOpen();
      const ask = (txt, go) => { moveClose(); parentGate(() => { if (!confirm(txt)) { profOpen(); return; } go(); }, '백업을 되살리려면 보호자 확인 문제를 푸세요.'); };
      document.querySelectorAll('[data-lbk]').forEach(b => b.onclick = () => { if (liveGame() || app.net) return; const at = +b.dataset.lbk, bk = L.find(x => x.at === at);
        ask(`지금 프로필 기록을 「${bk.name}」 백업으로 되돌립니다. 지금 기록은 먼저 백업되고, 하던 게임은 지워집니다.`, () => { store.restore(at, app.sync.devShort()); app.sync.touch(); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} app.learnPass = {}; renderMenu(); profOpen('백업을 되살렸습니다'); }); });
      if (cn) { const r = await app.sync.backups(), el = Q('pf-obk'); if (!el) return;
        if (r.status !== 'ok') { el.innerHTML = `<p class="k-small">${esc(syncErr(r))}</p>`; return; }
        el.innerHTML = r.list.length ? r.list.map(x => `<div class="k-go" style="justify-content:space-between;align-items:center"><span><b>${esc(RTS.backupName(x.name, String(x.dev || '').split(' ')[0], x.at))}</b><br><span class="k-small">${ago(x.at)} · 빛 ${x.light} · 깬 미션 ${x.done}</span></span><button data-obk="${x.at}">되살리기</button></div>`).join('') : '<p class="k-small">아직 없습니다. 다른 기기에서 올리거나, 6시간마다 올릴 때 서버가 바꾸기 전 기록을 남깁니다.</p>';
        el.querySelectorAll('[data-obk]').forEach(b => b.onclick = () => { if (liveGame() || app.net) return; const at = +b.dataset.obk;
          ask('온라인 기록을 이 백업으로 되돌립니다. 지금 온라인 기록과 이 기기 기록은 먼저 백업되고, 하던 게임은 백업 시점 것으로 바뀝니다.', async () => { const c = await app.sync.restore(at); renderMenu(); profOpen(c.status === 'ok' ? '온라인 백업을 되살렸습니다' : syncErr(c)); }); }); } }
  function profOpen(msg) { if (idOn()) { acctOpen(msg); return; } const L = store.list(), cur = store.cur(), m = store.meta(), a = m.acct, on = app.sync.on();
    const row = p => `<button class="k-opt${p.id === cur ? ' on' : ''}" data-pf="${p.id}" style="text-align:left"><b>${p.id === cur ? '● ' : ''}${esc(p.name || '이름 없음')}</b>${p.acct ? `<span> ${p.acct.sess ? '☁ ' + esc(p.acct.id) : '⚠ ' + esc(p.acct.id) + ' 연결 끊김'}</span>` : ''}</button>`;
    let online;
    if (!on) online = `<p class="k-small">온라인 저장은 서버 주소를 설정하면 켜집니다. 그 전에는 이 기기 안에서만 프로필이 나뉩니다.</p>`;
    else if (a && a.sess) online = `<p>☁ <b>${esc(a.id)}</b> 계정에 연결됨${a.at ? ' · 마지막 저장 ' + ago(a.at) : ''} · <span id="pf-st">${app.sync.dirty() ? '올릴 기록 있음' : '최신'}</span></p><div class="k-go"><button id="pf-now">지금 맞추기</button><button id="pf-out">연결 끊기</button></div>`;
    else online = `${a ? `<p class="l-res no">다른 기기${a.lostTo ? '(' + esc(a.lostTo) + ')' : ''}에서 <b>${esc(a.id)}</b> 계정으로 접속해 이 기기는 연결이 끊겼습니다. 다시 연결하면 그 기기는 끊깁니다.</p>` : '<p class="k-small">아이디와 PIN(숫자 4~6자리)으로 이 프로필을 온라인에 저장합니다. 다른 기기에서 같은 아이디로 연결하면 기록을 이어받고, 먼저 연결한 기기는 끊깁니다. 없는 아이디면 새로 만듭니다.</p>'}
      <div class="k-netjoin"><input class="k-in" id="pf-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="아이디" value="${esc(a ? a.id : '')}"><input class="k-in" id="pf-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="PIN"><button class="k-primary" id="pf-in">연결</button></div>`;
    moveBox(`<div id="pf-box"><b>프로필</b><p class="k-small">프로필마다 캠페인 진행·빛·학습 기록·하던 게임이 따로 저장됩니다. 보호자 설정·놀이 시간·하루 횟수는 이 기기 전체에 걸립니다.</p>
      <div class="k-opts" style="flex-direction:column">${L.map(row).join('')}</div>
      <div class="k-go"><button id="pf-add">새 프로필</button><button id="pf-ren">이름 바꾸기</button><button id="pf-bk">백업 (${store.backups().length})</button>${L.length > 1 ? '<button id="pf-del">이 프로필 지우기</button>' : ''}</div>
      ${L.some(p => !RTS.profNameOk(p.name)) ? '<p class="k-small">⚠ 프로필 이름은 한글·영문·숫자 1~8자로 바꿔 주세요(백업 이름에 쓰입니다).</p>' : ''}
      <h3 style="margin:12px 0 4px">온라인 저장</h3>${online}<p class="l-res no" id="pf-msg">${esc(msg || '')}</p></div>`);
    const say = t => { const e = Q('pf-msg'); if (e) e.textContent = t; };
    document.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { profSwitch(b.dataset.pf); if (store.cur() === b.dataset.pf) profOpen(); });
    const NAME_RULE = '한글·영문·숫자 1~8자(띄어쓰기·기호 없이)', nameTaken = (n, except) => store.list().some(p => p.id !== except && p.name === n);
    Q('pf-add').onclick = () => { const n = (prompt('새 프로필 이름: ' + NAME_RULE) || '').trim(); if (!n) return; if (!RTS.profNameOk(n)) { say('이름은 ' + NAME_RULE + '로 지어 주세요'); return; } if (nameTaken(n)) { say('이미 있는 이름입니다'); return; } const id = store.add(n); profSwitch(id); profOpen(); };
    Q('pf-ren').onclick = () => { const n = prompt('프로필 이름: ' + NAME_RULE, store.get('name') || ''); if (n == null) return; const t = n.trim(); if (!RTS.profNameOk(t)) { say('이름은 ' + NAME_RULE + '로 지어 주세요'); return; } if (nameTaken(t, store.cur())) { say('이미 있는 이름입니다'); return; } store.set('name', t); renderMenu(); profOpen(); };
    // 백업: 이 기기(프로필마다 최대 3개) + 온라인(연결된 계정, 최대 3개). 되살리기는 보호자 확인
    const bkBox = Q('pf-bk'); if (bkBox) bkBox.onclick = () => bakOpen(a);
    const del = Q('pf-del'); if (del) del.onclick = () => { if (liveGame() || app.net) return; const nm = store.get('name') || '이름 없음'; moveClose();
      parentGate(() => { if (!confirm(`「${nm}」 프로필의 이 기기 기록(캠페인·빛·하던 게임)을 지웁니다. 온라인에 저장된 기록은 남습니다. 지울까요?`)) { profOpen(); return; }
        store.remove(store.cur()); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} renderMenu(); profOpen('지웠습니다'); }, '프로필을 지우려면 보호자 확인 문제를 푸세요.'); };
    const now = Q('pf-now'); if (now) now.onclick = async () => { say(''); const r = await app.sync.pull(true); if (r.err && r.err !== 'other') say(syncErr(r)); else if (Q('pf-box')) profOpen(); };
    const out = Q('pf-out'); if (out) out.onclick = async () => { if (!confirm('이 프로필의 온라인 연결을 끊습니다. 이 기기 기록은 남고, 온라인 기록도 서버에 남습니다.')) return; await app.sync.logout(); svcRun(); renderMenu(); profOpen(); };
    const go = Q('pf-in'); if (go) go.onclick = async () => { const id = Q('pf-id').value.trim().toLowerCase(), pin = Q('pf-pin').value.trim();
      if (!/^[a-z0-9가-힣_-]{2,16}$/.test(id)) { say(ERRS.id); return; } if (!/^\d{4,6}$/.test(pin)) { say('PIN은 숫자 4~6자리입니다'); return; }
      go.disabled = true; say('확인 중…'); const r = await app.sync.login(id, pin); go.disabled = false;
      if (r.status === 'new') { if (!confirm(`「${id}」 계정을 새로 만들고 이 프로필(${store.get('name') || '이름 없음'}) 기록을 올립니다.`)) { say(''); return; }
        const c = await app.sync.link(id, pin, r); if (c.status !== 'ok') { say(syncErr(c)); return; } renderMenu(); svcRun(); profOpen('계정을 만들고 기록을 올렸습니다'); return; }
      if (r.status !== 'ok') { say(syncErr(r)); return; }
      const sv = app.sync.summary(r.data), lc = app.sync.summary(JSON.stringify({ ls: store.pack() })), desc = x => `${x.name || '이름 없음'} · 빛 ${x.light} · 깬 미션 ${x.done}${x.save ? ' · 하던 게임 있음' : ''}`;
      moveBox(`<div id="pf-box"><b>어느 기록을 쓸까요?</b><p>온라인 「${esc(id)}」: ${esc(desc(sv))}${sv.at ? ' · ' + ago(sv.at) + ' 저장' : ''}</p><p>이 기기 지금 프로필: ${esc(desc(lc))}</p>
        <div class="k-go"><button class="k-primary" id="pf-srv">온라인 기록 받기</button><button id="pf-loc">이 기기 기록으로 바꾸기</button></div><p class="k-small">고르지 않은 쪽 기록은 백업에 남습니다(이 기기 기록은 이 기기 백업, 온라인 기록은 온라인 백업).</p><p class="l-res no" id="pf-msg"></p></div>`);
      Q('pf-srv').onclick = async () => { const c = await app.sync.link(id, pin, r, true); if (c.status !== 'ok') { say(syncErr(c)); return; } renderMenu(); svcRun(); profOpen('온라인 기록을 받았습니다'); const sv2 = store.get('save'); if (sv2 && !liveGame()) $('k-resume').hidden = false; };
      Q('pf-loc').onclick = async () => { if (!confirm('온라인 기록을 이 기기 기록으로 덮어씁니다.')) return; const c = await app.sync.link(id, pin, r, false); if (c.status !== 'ok') { say(syncErr(c)); return; } renderMenu(); svcRun(); profOpen('이 기기 기록을 올렸습니다'); }; }; }
  // ── 아이디 방식(2026-12-25, Worker v9) ── 서버가 켜면 모든 기기가 아이디로 로그인한다. 아이디 하나 = 프로필 하나, 역할(부모·아이)·놀이 시간·횟수·규칙은 아이디를 따라간다
  //   부모 아이디: 제한 없음, 가족 관리(아이 아이디·PIN·규칙·원격 승인·부모님 암호). 아이가 쓰는 기기에서는 30분 뒤 저절로 로그아웃. 아이 아이디: 한 기기에서만, 보호자 확인은 부모님 암호·원격 승인만
  //   관리자(개발자 모드 암호): 부모 아이디 만들기, 있는 아이디 역할 정하기, 켜고 끄기
  let kidSet = null; const famSet = () => idOn() && kidOn() && !!kidSet;
  // 부모가 정한 아이별 규칙을 이 기기 설정에 적용(설정 정의의 범위로 맞춘다)
  function famApply(set) { kidSet = set || null; if (!set || !kidOn()) return; let ch = false; for (const s of famItems()) { let v = set[s.id]; if (typeof v !== typeof s.def) continue; if (typeof v === 'number') v = Math.max(s.min, Math.min(s.max, v)); if (app.settings[s.id] !== v) { app.settings[s.id] = v; ch = true; } } if (ch) app.saveSettings(); }
  const famItems = () => (RTS.SETTINGS.find(g => g.parent) || { items: [] }).items.filter(s => s.id !== 'playLimit' && s.id !== 'gameLimit'); // 두 제한은 아이에게 늘 걸리므로 끄고 켜지 않는다
  const ID_RULE = /^[a-z0-9가-힣_-]{2,16}$/, PASS_RULE = /^\S{8,40}$/, PASS_TXT = '부모 암호는 8~40자(숫자만도 됨), 공백 없이 넣으세요';
  const idErr = r => ({ noacct: '없는 아이디입니다', norole: '아직 부모·아이가 정해지지 않은 아이디입니다. 관리자가 아이디 방식 화면에서 정해야 합니다', exists: '이미 있는 아이디입니다', pinfmt: '아이 PIN은 숫자 4~6자리입니다', passfmt: PASS_TXT, needparent: '부모 아이디가 하나 이상 있어야 합니다', noparent: '부모 아이디로 다시 로그인하세요', closed: '아이디는 부모가 만듭니다', notmine: '이 아이와 연결된 부모만 할 수 있습니다', nopar: '없는 부모 아이디입니다', lastpar: '부모가 한 명은 연결되어 있어야 합니다', id: '아이디는 영문 소문자·숫자·한글·_- 2~16자입니다' })[r.err]
    || (r.err === 'pin' && r.left != null ? `PIN 또는 암호가 맞지 않습니다 (남은 기회 ${r.left}번)` : r.err === 'locked' ? `여러 번 틀려 ${Math.ceil((r.wait || 600) / 60)}분 동안 잠겼습니다` : r.err === 'pin' ? '아이는 PIN(숫자 4~6자리), 부모는 암호를 넣으세요' : syncErr(r));
  function afterAcct() { play = playLoad(); playLast = 0; playEndAt = 0; app.parentOK = false; app.learnPass = {}; kidSet = null; $('k-restp').innerHTML = ''; $('k-restp').dataset.mode = ''; $('k-rest').hidden = true;
    try { app.cfg = JSON.parse(store.get('cfg') || 'null') || { faction: 'pioneers', map: 'ridge', difficulty: 'normal' }; } catch (e) {} reqSeen = 0; renderMenu(); playTick(); try { store.dailyBackup(app.sync.devShort()); } catch (e) {} }
  // 지금 아이디에서 나가기. 부모는 이 기기 로그인을 끊고(아이가 눌러 들어가지 못하게), 아이는 로그인을 남겨 다시 고를 수 있게 한다(all이면 아이도 끊는다)
  async function acctLeave(all) { playSave(); const a = app.sync.acct(); if (!a) return; if (app.sync.dirty()) await app.sync.push(true); if (all || a.role === 'parent') await app.sync.signOut(); }
  function idLoginShow() { const el = $('k-svcp'); $('k-svc').hidden = false; if (el.querySelector('#li-id')) return; // 입력하던 것을 지우지 않게
    el.innerHTML = `<h1>로그인</h1><p class="k-sub">아이디로 로그인하면 어느 기기에서나 이어서 할 수 있어요.</p>${idForm()}<div class="k-go"><button id="li-re">다시 확인</button><button id="sv-adm">관리자</button></div><p class="k-sub k-small">아이디가 없으면 부모님이 가족 관리에서 만들어 주세요.</p>`;
    idBind(el); el.querySelector('#li-re').onclick = () => svcRun(true); el.querySelector('#sv-adm').onclick = () => idmOpen(); }
  // 로그인 칸: 이 기기에서 쓴 아이디는 버튼으로. 로그인이 남아 있는 아이는 누르면 바로 바뀐다
  function idForm() { const L = store.list().filter(p => p.acct && p.acct.role && !(p.id === store.cur() && p.acct.sess)), kid = store.list().some(p => p.acct && p.acct.role === 'child');
    return `<div id="li-box">${L.length ? `<div class="k-go" style="flex-wrap:wrap">${L.map(p => `<button data-li="${p.id}">${p.acct.role === 'parent' ? '👨' : '👦'} ${esc(p.name || p.acct.id)}${p.name && p.name !== p.acct.id ? ` <small>(${esc(p.acct.id)})</small>` : ''}</button>`).join('')}</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px;max-width:320px;margin:10px auto"><input class="k-in" id="li-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="아이디"><input class="k-in" id="li-pw" type="password" maxlength="40" autocomplete="off" placeholder="PIN (부모는 암호)">
      ${kid ? '<label class="k-small" style="text-align:left"><input type="checkbox" id="li-keep"> 부모 아이디: 이 기기에서 로그인 유지 (끄면 30분 뒤 저절로 로그아웃)</label>' : ''}<button class="k-primary" id="li-go">로그인</button></div><p class="l-res no" id="li-msg"></p></div>`; }
  function idBind(el) { const q = s => el.querySelector(s), say = m => { const e = q('#li-msg'); if (e) e.textContent = m; };
    el.querySelectorAll('[data-li]').forEach(b => b.onclick = async () => { const p = store.list().find(x => x.id === b.dataset.li); if (!p || liveGame() || app.net) return;
      if (p.acct.role === 'child' && p.acct.sess) { b.disabled = true; await acctLeave(); store.use(p.id); $('k-svcp').innerHTML = ''; moveClose(true); afterAcct(); app.sync.pull(true); svcRun(); return; }
      q('#li-id').value = p.acct.id; q('#li-pw').value = ''; q('#li-pw').focus(); });
    const go = async () => { const id = q('#li-id').value.trim().toLowerCase(), pw = q('#li-pw').value.trim(), btn = q('#li-go'), keep = !!(q('#li-keep') || {}).checked; if (btn.disabled) return; if (liveGame() || app.net) { say('게임을 끝낸 뒤 로그인하세요'); return; }
      if (!ID_RULE.test(id)) { say(idErr({ err: 'id' })); return; } if (!pw) { say('PIN 또는 암호를 넣으세요'); return; }
      btn.disabled = true; say('확인 중…'); const r = await app.sync.login(id, pw, keep); btn.disabled = false; if (r.status !== 'ok') { say(r.status === 'new' ? idErr({ err: 'noacct' }) : idErr(r)); if (q('#li-pw')) q('#li-pw').value = ''; return; }
      await idEnter(id, r); };
    q('#li-go').onclick = go; q('#li-pw').onkeydown = e => { if (e.key === 'Enter') go(); }; }
  // 로그인 성공 → 그 아이디의 프로필로. 서버에 기록이 없는 새 아이디이고 이 기기에 아이디 없는 기록이 있으면 그 기록을 옮길지 묻는다
  const loosePf = () => store.list().filter(p => !p.acct && store.hasProgress(p.id)), pfDesc = p => { const x = app.sync.summary(JSON.stringify({ ls: store.pack(p.id) })); return `${x.name || '이름 없음'} · 빛 ${x.light} · 깬 미션 ${x.done}${x.save ? ' · 하던 게임 있음' : ''}`; };
  async function idEnter(id, r) { const cur = app.sync.acct(); if (cur && cur.id !== id) await acctLeave();
    const own = store.findAcct(id), go = async pid => { playSave(); moveClose(true); const c = await app.sync.enter(id, r, pid); if (r.role && !store.get('name')) store.set('name', id.replace(/[^가-힣A-Za-z0-9]/g, '').slice(0, 8)); $('k-svcp').innerHTML = ''; afterAcct();
      if (r.short) notice('아이가 쓰는 기기라 30분 뒤 저절로 로그아웃됩니다', 'ok', 8000); else notice(`${store.get('name') || id} 로그인`, 'ok'); if (c && c.err) notice('기록을 아직 올리지 못했습니다. 인터넷이 되면 다시 올립니다', 'warn', 6000); svcRun(); };
    const fresh = () => { const e = store.list().find(p => !p.acct && !store.hasProgress(p.id)); return e ? e.id : store.add(''); };
    if (own) return go(own); const L = r.data ? [] : loosePf(); if (!L.length) return go(fresh());
    moveBox(`<div id="pf-box"><b>이 기기의 기록을 옮길까요?</b><p>「${esc(id)}」 아이디에는 아직 기록이 없습니다. 이 기기에 있던 기록을 이 아이디로 옮길 수 있습니다.</p><div class="k-opts" style="flex-direction:column">${L.map(p => `<button class="k-opt" data-mv="${p.id}" style="text-align:left"><b>${esc(pfDesc(p))}</b></button>`).join('')}<button class="k-opt" data-mv="" style="text-align:left"><b>옮기지 않고 새로 시작</b></button></div></div>`);
    Q('mv-close').hidden = true; document.querySelectorAll('#pf-box [data-mv]').forEach(b => b.onclick = () => go(b.dataset.mv || fresh())); }
  // 내 아이디 창(첫 화면 👤)
  function acctOpen(msg) { const a = app.sync.acct(); if (!a) { svcApply({ stop: true, why: 'login' }); return; } const par = a.role === 'parent', L = loosePf();
    moveBox(`<div id="pf-box"><b>${par ? '👨 부모' : '👦 아이'} 아이디 「${esc(a.id)}」</b><p class="k-small">${a.at ? '마지막 저장 ' + ago(a.at) + ' · ' : ''}<span id="pf-st">${app.sync.dirty() ? '올릴 기록 있음' : '최신'}</span>${a.short && a.exp ? ` · ${Math.max(1, Math.ceil((a.exp - pnow()) / 60e3))}분 뒤 자동 로그아웃` : ''}<br>${par ? '놀이 제한이 없습니다. 여러 기기에서 로그인할 수 있고, 게임은 한 번에 한 기기에서만 합니다.' : '기록·놀이 시간·횟수가 이 아이디를 따라갑니다. 한 기기에서만 로그인됩니다.' + (myPars.length ? '<br>👨‍👩‍👦 연결된 부모: ' + esc(parOf(myPars)) : '')}</p>
      <div class="k-go" style="flex-wrap:wrap"><button id="ac-now">지금 맞추기</button><button id="ac-ren">이름 바꾸기</button><button id="ac-bk">백업</button>${par ? '<button id="ac-pw">암호 바꾸기</button>' : ''}<button id="ac-out">로그아웃</button></div>
      ${L.length ? `<h3 style="margin:12px 0 4px">아이디 없는 이 기기 기록</h3><p class="k-small">이 아이디로 옮기면 지금 아이디 기록은 온라인 백업에 남습니다.</p>${L.map(p => `<div class="k-go" style="justify-content:space-between;align-items:center"><span class="k-small">${esc(pfDesc(p))}</span><button data-lo="${p.id}">옮기기</button></div>`).join('')}` : ''}
      <h3 style="margin:12px 0 4px">다른 아이디로 로그인</h3>${idForm()}<p class="l-res no" id="pf-msg">${esc(msg || '')}</p></div>`);
    const say = m => { const e = Q('pf-msg'); if (e) e.textContent = m; }; idBind(Q('pf-box'));
    Q('ac-now').onclick = async () => { say('맞추는 중…'); if (par) await app.sync.claim(); const r = await app.sync.pull(true); if (Q('pf-box')) acctOpen(r.err ? idErr(r) : ''); };
    Q('ac-ren').onclick = () => { const n = prompt('이름: 한글·영문·숫자 1~8자(띄어쓰기·기호 없이)', store.get('name') || ''); if (n == null) return; if (!RTS.profNameOk(n.trim())) { say('이름은 한글·영문·숫자 1~8자로 지어 주세요'); return; } store.set('name', n.trim()); renderMenu(); acctOpen(); };
    Q('ac-bk').onclick = () => bakOpen(a);
    Q('ac-out').onclick = async () => { if (!confirm('로그아웃할까요? 기록은 서버에 저장됩니다.')) return; if (liveGame() || app.net) return; await acctLeave(true); moveClose(true); svcApply({ stop: true, why: 'login' }); };
    const pw = Q('ac-pw'); if (pw) pw.onclick = () => { moveBox(`<div id="pf-box"><b>부모 암호 바꾸기</b><p class="k-small">${PASS_TXT}. 바꾸면 다른 기기의 부모 로그인은 모두 끊깁니다.</p>${['지금 암호', '새 암호', '새 암호 한 번 더'].map((x, i) => `<input class="k-in" id="np-${i}" type="password" autocomplete="off" maxlength="40" placeholder="${x}" style="width:100%;box-sizing:border-box;margin-top:6px">`).join('')}<div class="k-go"><button class="k-primary" id="np-go">바꾸기</button><button id="np-back">뒤로</button></div><p class="l-res no" id="pf-msg"></p></div>`);
      Q('np-back').onclick = () => acctOpen(); Q('np-go').onclick = async () => { const [o, n, m] = [0, 1, 2].map(i => Q('np-' + i).value.trim()); if (!PASS_RULE.test(n)) { say(PASS_TXT); return; } if (n !== m) { say('새 암호 두 개가 다릅니다'); return; } say('바꾸는 중…'); const r = await app.sync.changePin(n, o); if (r.status === 'ok') acctOpen('암호를 바꿨습니다'); else say(idErr(r)); }; };
    document.querySelectorAll('#pf-box [data-lo]').forEach(b => b.onclick = () => { const pid = b.dataset.lo; moveClose(true); restGate(async () => { if (!confirm('이 기록을 지금 아이디로 옮길까요? 지금 아이디 기록은 백업에 남습니다.')) { acctOpen(); return; }
      store.backup('move', app.sync.devShort()); if (par) await app.sync.claim(); const me = store.cur(); store.unpack(store.pack(pid), me); store.remove(pid); store.raw.set('syncDirty.' + store.cur(), '1'); const r = await app.sync.push(true, true); afterAcct(); acctOpen(r.status === 'ok' ? '기록을 옮겼습니다' : idErr(r)); }, '이 기기 기록을 옮기려면 보호자 확인 문제를 푸세요.', { kind: 'gate' }); }); }
  // 부모: 게임을 시작하기 전에 이 기기를 '지금 하는 기기'로 하고, 다른 기기에서 더 한 기록이 있으면 먼저 받는다. 인터넷이 느리거나 끊겼으면 기다리지 않는다
  async function parentStart(go) { const a = app.sync.acct(); let done = false; const fin = () => { if (!done) { done = true; go(); } }; const to = setTimeout(fin, 2500);
    const r = await app.sync.claim(); if (!done && r && r.status === 'ok' && a && r.rev > a.rev) await app.sync.pull(true); clearTimeout(to); fin(); }
  // ── 가족 관리(부모 아이디) ──
  function famOpen(msg) { moveBox('<b>👨‍👩‍👦 가족 관리</b><p class="k-small">불러오는 중…</p>'); app.svc.famList().then(r => { if (!Q('k-move')) return; if (r.status !== 'ok') { moveBox(`<b>👨‍👩‍👦 가족 관리</b><p class="l-res no">${esc(idErr(r))}</p>`); return; } famDraw(r, msg); }); }
  function famDraw(r, msg) { const kid = k => { const p = k.play && k.play.day === r.day ? k.play : null, rest = k.play && k.play.rest > r.now ? Math.ceil((k.play.rest - r.now) / 60e3) : 0;
      return `<div class="rm-card"><b>👦 ${esc(k.name || k.id)}</b> <small>(${esc(k.id)})${k.dev ? ' · ' + esc(k.dev) : ''} · ${esc(ago(k.at))}</small><p>오늘 ${p ? `${p.n}회 · ${Math.round((p.secs || 0) / 60)}분` : '아직 안 함'}${rest ? ` · 😴 쉬는 중 ${rest}분 남음` : ''} · 빛 ${k.light} · 깬 미션 ${k.done}${k.locked ? '<br>⚠ PIN을 여러 번 틀려 잠김' : ''}${k.cfg ? '' : '<br><small>규칙을 아직 저장하지 않아 기기 설정을 따릅니다</small>'}${k.pars ? `<br>👨‍👩‍👦 부모: ${k.pars.length ? esc(parOf(k.pars)) : '⚠ 아직 연결 안 됨'}` : ''}</p>${k.learn ? learnCard(k.learn) : ''}<div class="k-go">${k.pars ? (k.pars.length ? `<button data-par="${esc(k.id)}">부모 연결</button>` : `<button class="k-primary" data-link="${esc(k.id)}">내 아이로 연결</button>`) : ''}<button data-rule="${esc(k.id)}">규칙</button><button data-pin="${esc(k.id)}">PIN 바꾸기</button></div></div>`; };
    moveBox(`<div id="fm-box"><b>👨‍👩‍👦 가족 관리</b>${r.pw ? '' : '<p class="l-res no">⚠ 부모님 암호가 없습니다. 그동안 아이 기기의 확인은 계산 문제라 계산기로 풀 수 있습니다.</p>'}
      <div class="k-go" style="flex-wrap:wrap"><button class="k-primary" id="fm-rm">📱 원격 승인${reqSeen ? ' (' + reqSeen + ')' : ''}</button><button id="fm-pw">🔑 부모님 암호</button></div>
      <h3 class="sv-h">아이</h3>${r.kids.map(kid).join('') || '<p class="k-small">아직 아이 아이디가 없습니다.</p>'}
      <h3 class="sv-h">아이 아이디 만들기</h3><div style="display:flex;gap:6px"><input class="k-in" id="fm-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="아이디" style="flex:1"><input class="k-in" id="fm-pin" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="PIN 4~6자리" style="flex:1"><button id="fm-new">만들기</button></div><p class="l-res no" id="fm-msg">${esc(msg || '')}</p></div>`);
    const say = m => { const e = Q('fm-msg'); if (e) e.textContent = m; }; Q('fm-rm').onclick = () => remoteOpen(); Q('fm-pw').onclick = () => parentPwOpen();
    Q('fm-new').onclick = async () => { const id = Q('fm-id').value.trim().toLowerCase(), pin = Q('fm-pin').value.trim(); if (!ID_RULE.test(id)) { say(idErr({ err: 'id' })); return; } if (!/^\d{4,6}$/.test(pin)) { say(idErr({ err: 'pinfmt' })); return; } say('만드는 중…'); const w = await app.svc.famNew(id, pin); if (w.status === 'ok') famOpen(`「${id}」 아이디를 만들었습니다. 아이 기기에서 로그인하세요`); else say(idErr(w)); };
    document.querySelectorAll('#fm-box [data-pin]').forEach(b => b.onclick = async () => { const pin = prompt(`「${b.dataset.pin}」의 새 PIN(숫자 4~6자리). 바꾸면 로그인된 기기는 로그아웃됩니다.`); if (pin == null) return; const w = /^\d{4,6}$/.test(pin.trim()) ? await app.svc.famKid(b.dataset.pin, { pin: pin.trim() }) : { err: 'pinfmt' }; say(w.status === 'ok' ? 'PIN을 바꿨습니다' : idErr(w)); });
    document.querySelectorAll('#fm-box [data-link]').forEach(b => b.onclick = async () => { if (!confirm(`「${b.dataset.link}」을(를) 내 아이로 연결할까요? 연결하면 다른 부모에게는 보이지 않습니다.`)) return; const w = await app.svc.famLink(b.dataset.link); if (w.status === 'ok') famOpen('연결했습니다'); else say(idErr(w)); });
    document.querySelectorAll('#fm-box [data-par]').forEach(b => b.onclick = () => famPar(r, r.kids.find(k => k.id === b.dataset.par)));
    document.querySelectorAll('#fm-box [data-rule]').forEach(b => b.onclick = () => famRule(r.kids.find(k => k.id === b.dataset.rule))); }
  // 아이와 연결된 부모: 다른 부모 더하기·빼기
  function famPar(r, k, msg) { moveBox(`<div id="fm-box"><b>👨‍👩‍👦 ${esc(k.name || k.id)}의 부모</b><p class="k-small">연결된 부모만 이 아이의 성취도·규칙을 보고 원격으로 승인할 수 있습니다. 원격 요청도 연결된 부모에게만 갑니다.</p>
      ${k.pars.map(p => `<div class="k-go" style="justify-content:space-between;align-items:center"><span>👨 ${esc(p)}${p === r.me ? ' (나)' : ''}</span>${k.pars.length > 1 ? `<button data-un="${esc(p)}">연결 끊기</button>` : ''}</div>`).join('')}
      <div style="display:flex;gap:6px;margin-top:8px"><input class="k-in" id="fp-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="함께 볼 부모 아이디" style="flex:1"><button id="fp-add">연결</button></div><div class="k-go"><button id="fr-back">뒤로</button></div><p class="l-res no" id="fm-msg">${esc(msg || '')}</p></div>`);
    const done = async (w, txt) => { if (w.status !== 'ok') { Q('fm-msg').textContent = idErr(w); return; } const q = await app.svc.famList(), x = q.status === 'ok' && q.kids.find(z => z.id === k.id); if (x) famPar(q, x, txt); else famOpen(txt); };
    Q('fr-back').onclick = () => famOpen(); Q('fp-add').onclick = async () => { const p = Q('fp-id').value.trim().toLowerCase(); if (!ID_RULE.test(p)) { Q('fm-msg').textContent = idErr({ err: 'id' }); return; } done(await app.svc.famLink(k.id, p), `「${p}」 부모를 연결했습니다`); };
    document.querySelectorAll('#fm-box [data-un]').forEach(b => b.onclick = async () => { if (!confirm(`「${b.dataset.un}」 부모의 연결을 끊을까요?`)) return; done(await app.svc.famUnlink(k.id, b.dataset.un), '연결을 끊었습니다'); }); }
  function famRule(k) { const C = Object.assign({}, k.cfg || {}), val = s => typeof C[s.id] === typeof s.def ? C[s.id] : s.def;
    moveBox(`<div id="fm-box"><b>👦 ${esc(k.name || k.id)} 규칙</b><p class="k-small">어느 기기에서 로그인해도 이 규칙이 걸립니다. 놀이 시간 제한과 하루 횟수 제한은 항상 켜져 있습니다.</p><div style="text-align:left">${famItems().map(s => `<div class="s-row"><label for="fr-${s.id}"><b>${s.label}</b></label>${s.type === 'toggle' ? `<input type="checkbox" id="fr-${s.id}" ${val(s) ? 'checked' : ''}>` : `<input type="range" id="fr-${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" value="${val(s)}">`}<output id="fr-${s.id}-v">${fmtSet(s, val(s))}</output></div>`).join('')}</div>
      <div class="k-go"><button class="k-primary" id="fr-save">저장</button><button id="fr-back">뒤로</button></div><p class="l-res no" id="fm-msg"></p></div>`);
    const get = s => s.type === 'toggle' ? Q('fr-' + s.id).checked : +Q('fr-' + s.id).value; for (const s of famItems()) Q('fr-' + s.id).oninput = () => { Q('fr-' + s.id + '-v').textContent = fmtSet(s, get(s)); };
    Q('fr-back').onclick = () => famOpen(); Q('fr-save').onclick = async () => { const cfg = {}; for (const s of famItems()) cfg[s.id] = get(s); Q('fm-msg').textContent = '저장하는 중…'; const w = await app.svc.famKid(k.id, { cfg }); if (w.status === 'ok') famOpen('규칙을 저장했습니다. 켜져 있는 기기는 2분 안에 적용됩니다'); else Q('fm-msg').textContent = idErr(w); }; }
  // ── 아이디 방식 켜기·끄기(관리자) ──
  function idmOpen(msg) { adminAsk(async () => { moveBox('<b>🪪 아이디 방식</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.ids(adminPw); if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; moveBox(`<b>🪪 아이디 방식</b><p class="l-res no">${esc(r.http === 404 ? 'Worker가 옛 버전입니다. worker/rts01-sync.js를 다시 배포하세요' : adminErr(r))}</p>`); return; } idmDraw(r, msg); }); }
  function idmDraw(r, msg) { const RN = { '': '정하지 않음', child: '👦 아이', parent: '👨 부모' }, sel = (id, v) => `<select class="k-in" data-role="${esc(id)}" style="width:auto">${Object.entries(RN).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const np = r.accts.filter(a => a.role === 'parent').length, nk = r.accts.filter(a => a.role === 'child').length, no = r.accts.filter(a => !a.role).length;
    const row = a => `<div class="rm-card" data-row="${esc(a.id)}"><b>${esc(a.id)}</b> <small>${esc(a.name || '')} · 빛 ${a.light} · 깬 미션 ${a.done} · ${esc(ago(a.at))}${a.role ? '' : ` · <b>아직 안 정함</b>${a.was ? ' (지금 지정: ' + RN[a.was] + ')' : ''}`}</small><div style="display:flex;gap:6px;margin-top:4px">${sel(a.id, a.role || a.was)}<input class="k-in" data-sec type="password" autocomplete="off" maxlength="40" placeholder="${a.pass ? '암호 그대로' : 'PIN 그대로'}" style="flex:1"><button data-save="${esc(a.id)}">저장</button></div>${a.role === 'child' && a.pars ? `<div style="display:flex;gap:6px;margin-top:4px;align-items:center"><small style="flex:1">👨‍👩‍👦 부모: ${a.pars.length ? esc(parOf(a.pars)) : '⚠ 연결 안 됨'}</small><button data-pars="${esc(a.id)}">부모 연결</button></div>` : ''}</div>`;
    moveBox(`<div id="im-box"><b>🪪 아이디 방식 ${r.on ? '— 켜짐' : '— 꺼짐'}</b><p class="k-small">켜면 모든 기기가 아이디로 로그인해야 게임을 할 수 있습니다. 부모·아이 구분, 놀이 시간·횟수, 규칙이 기기가 아니라 아이디를 따라갑니다. 켜기 전에는 지금 방식 그대로입니다.</p>
      <p class="k-small">${np ? '✅' : '⬜'} 부모 아이디 ${np}개 · ${nk ? '✅' : '⬜'} 아이 아이디 ${nk}개${no ? ` · ⚠ 정하지 않은 아이디 ${no}개(켜면 로그인할 수 없음)` : ''}</p>
      <div class="k-go"><button class="${r.on ? '' : 'k-primary'}" id="im-on">${r.on ? '아이디 방식 끄기' : '아이디 방식 켜기'}</button></div>
      <h3 class="sv-h">아이디</h3><p class="k-small">부모로 바꾸려면 새 암호를 함께 넣으세요(${PASS_TXT}). 아이는 쓰던 PIN을 그대로 두면 됩니다.</p>${r.accts.map(row).join('')}
      <div class="rm-card" data-row=""><b>새 아이디</b><div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><input class="k-in" id="im-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="아이디" style="flex:1">${sel('', 'parent')}<input class="k-in" data-sec type="password" autocomplete="off" maxlength="40" placeholder="암호 또는 PIN" style="flex:1"><button data-save="">만들기</button></div></div><p class="l-res no" id="im-msg">${esc(msg || '')}</p></div>`);
    const say = m => { const e = Q('im-msg'); if (e) { e.textContent = m; e.scrollIntoView({ block: 'nearest' }); } }, send = async (o, ok) => { say('저장하는 중…'); const w = await app.svc.idsSet(adminPw, o); if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; say(['pw', 'locked', 'net', 'nosecret'].includes(w.err) ? adminErr(w) : idErr(w)); return; } if ('on' in o) await svcRun(); if (Q('k-move')) idmDraw(w, ok); };
    document.querySelectorAll('#im-box [data-save]').forEach(b => b.onclick = () => { const c = b.closest('[data-row]'), id = b.dataset.save || Q('im-id').value.trim().toLowerCase(), role = c.querySelector('select').value, sec = c.querySelector('[data-sec]').value.trim(), o = { id, role }; if (!ID_RULE.test(id)) { say(idErr({ err: 'id' })); return; }
      if (!b.dataset.save && r.accts.some(a => a.id === id)) { say(idErr({ err: 'exists' })); return; } if (sec) o[role === 'parent' ? 'pass' : 'pin'] = sec; send(o, `「${id}」 저장했습니다`); });
    document.querySelectorAll('#im-box [data-pars]').forEach(b => b.onclick = () => { const a = r.accts.find(x => x.id === b.dataset.pars), v = prompt(`「${a.id}」의 부모 아이디(여럿이면 쉼표로). 부모 아이디: ${r.accts.filter(x => x.role === 'parent').map(x => x.id).join(', ') || '없음'}`, a.pars.join(', ')); if (v == null) return; send({ id: a.id, pars: v.split(',').map(x => x.trim()).filter(Boolean) }, `「${a.id}」 부모 연결을 저장했습니다`); });
    Q('im-on').onclick = () => { if (!confirm(r.on ? '아이디 방식을 끌까요? 기기·프로필마다 정하던 예전 방식으로 돌아갑니다. 기록은 그대로입니다.' : `아이디 방식을 켤까요? 모든 기기가 로그인해야 합니다.${no ? ` 정하지 않은 아이디 ${no}개는 로그인할 수 없습니다.` : ''}${nk ? '' : ' 아이 아이디가 아직 없습니다.'}`)) return; send({ on: !r.on }, r.on ? '껐습니다' : '켰습니다'); }; }
  document.addEventListener('visibilitychange', () => { if (!app.sync) return; if (document.visibilityState === 'visible') app.sync.pull(); else app.sync.push(); });
  setTimeout(() => app.sync && app.sync.pull(true), 1500);
  const pushTimer = setInterval(() => { if (document.visibilityState === 'visible' && liveGame() && !app.net) app.sync.pushGame(); }, 180e3); // 게임 중에도 3분마다 올린다(1분마다 하는 자동 저장을 그대로)
  setTimeout(() => { try { store.dailyBackup(app.sync.devShort()); } catch (e) {} }, 3000); // 하루 한 번 자동 백업(이 기기, 지금 프로필)
  app.home = () => { app.startView = 'home'; renderMenu(); };

  // ── 마음의 빛 수련 화면 ── 아이가 한 일을 고르고 → 부모님(본부 확인관)이 보호자 확인 문제로 확인 → 빛이 쌓인다
  function growOpen() { $('k-start').hidden = true; $('k-grow').hidden = false; growRender(); }
  function growRender(sel) { sel = sel || new Set(); const el = $('k-growp'), g = growLoad(), r = RTS.growthRank(g.light), G = RTS.GROWTH, S = RTS.STORY, done = new Set(growToday()), b = growBonus();
    const card = m => { const c = G.cats[m.cat], ok = done.has(m.id), on = sel.has(m.id), focus = G.focus.includes(m.id);
      return `<button class="gr-m${ok ? ' ok' : ''}${on ? ' on' : ''}${focus ? ' focus' : ''}" data-m="${m.id}" ${ok ? 'disabled' : ''} style="--c:${c.color}"><b>${ok ? '✓ ' : on ? '● ' : ''}${esc(m.name)}</b><span>${esc(m.how)} · 빛 +${m.light}${focus ? ' · 이번 주 목표' : ''}</span></button>`; };
    const day = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
    el.innerHTML = `<h1>${esc(S.growName)}</h1><p class="k-sub">잿빛을 이기는 빛은 게임 밖에서도 모인다. 하루에 하나면 충분하다.</p><div class="hm-box" id="gr-hm"></div>
      <div class="gr-rank"><b>${esc(r.name)}</b> · 빛 ✦ ${g.light} (앎 ${g.know || 0} · 마음 ${g.heart || 0})${r.next ? ` · 다음 계급 「${esc(G.ranks[r.i + 1][1])}」까지 ${r.next - g.light}` : ''}</div>
      <p class="k-sub k-small">오늘 확인받은 수련 ${done.size}개${b.ore ? ` · 본부 보급: 혼자 하는 캠페인 미션을 광석 +${b.ore} · 에테르 +${b.gas}으로 시작` : ` · 확인받은 빛 1마다 혼자 하는 캠페인 미션 시작 광석 +${G.bonus.ore} · 에테르 +${G.bonus.gas}(최대 ${G.bonus.maxOre} · ${G.bonus.maxGas})`}</p>
      <details class="gr-more" ${sel.size || app.grMore ? 'open' : ''}><summary>더 하고 싶은 날: 다른 수련 고르기</summary>
      ${G.focus.length ? `<h2>이번 주 목표</h2><div class="gr-list">${G.missions.filter(m => G.focus.includes(m.id)).map(card).join('')}</div>` : ''}
      ${Object.entries(G.cats).map(([k, c]) => `<h2 style="color:${c.color}">${esc(c.name)} <small>— ${esc(c.lead)}: "${esc(c.why)}"</small></h2><div class="gr-list">${G.missions.filter(m => m.cat === k && !G.focus.includes(m.id)).map(card).join('')}</div>`).join('')}
      <div class="k-go"><button class="k-primary" id="gr-ok" ${sel.size ? '' : 'disabled'}>${sel.size ? `${sel.size}개 다 했어요 · 부모님 확인` : '한 일을 고르세요'}</button></div></details>
      <div class="k-go"><button id="gr-back">첫 화면</button></div>
      ${g.log.length ? `<details class="gr-log"><summary>최근 수련 기록</summary><ul>${g.log.slice(-15).reverse().map(x => `<li>${day(x.at)} · ${esc(x.name)} (+${x.light})</li>`).join('')}</ul></details>` : ''}`;
    el.querySelectorAll('[data-m]').forEach(bt => bt.onclick = () => { const id = bt.dataset.m; if (sel.has(id)) sel.delete(id); else sel.add(id); app.sfx('click'); growRender(sel); });
    heartMount(el.querySelector('#gr-hm')); { const d = el.querySelector('.gr-more'); d.ontoggle = () => { app.grMore = d.open; }; }
    el.querySelector('#gr-back').onclick = () => { $('k-grow').hidden = true; $('k-start').hidden = false; app.home(); };
    el.querySelector('#gr-ok').onclick = () => { const L = G.missions.filter(m => sel.has(m.id)); if (!L.length) return;
      parentGate(() => { const q = growLoad(), k = dayKey(Date.now()), arr = q.days[k] = q.days[k] || []; let n = 0;
        for (const m of L) { if (arr.includes(m.id)) continue; arr.push(m.id); q.log.push({ at: Date.now(), id: m.id, name: m.name, cat: m.cat, light: m.light }); growAdd(q, m.light, 'heart'); n += m.light; }
        growSave(q); app.sfx('research'); notice(`본부 확인 완료! 마음의 빛 +${n}`, 'ok', 5000); const m0 = L[0]; if (m0) setTimeout(() => storyFlash(G.cats[m0.cat].lead, m0.line), 300); growRender(); },
      '수련 확인(부모님): ' + L.map(m => m.name).join(', ') + ' — 정말 했다면 보호자 확인 문제를 풀어 주세요.'); }; }
  function storyFlash(who, text) { const el = $('k-growp'), d = document.createElement('div'); d.className = 'gr-say'; d.innerHTML = `<b>${esc(who)}</b><span>${esc(text)}</span>`; el.prepend(d); setTimeout(() => d.remove(), 5000); }
  // 보호자 화면: 성장 기록 보내기(지홍 성장프로젝트에 붙여 넣는 글). 학습 정답률·틀린 문제·로딩 학습·수련 기록
  function growReport() { const p = campLoad(), S = p.learnStat || {}, g = growLoad(), W = (p.learnWrong || []).slice(0, 15), now = Date.now(), r = RTS.growthRank(g.light);
    const lines = [`[엑스 커맨더 성장 기록 · ${new Date(now).toLocaleString(RTS.LOCALE)} · ${myName()} · 버전 ${RTS.BUILD || '?'}]`, `학습 수준 설정: ${RTS.LEARN_LEVELS[learnLv()]}`, `계급: ${r.name} · 빛 ${g.light}(앎 ${g.know || 0} · 마음 ${g.heart || 0})`,
      '과목별 정답(누적): ' + Object.keys(RTS.LEARN_SUBJECTS).map(k => S[k] && S[k].n ? `${RTS.LEARN_SUBJECTS[k]} ${S[k].ok}/${S[k].n}(${Math.round(S[k].ok / S[k].n * 100)}%)` : `${RTS.LEARN_SUBJECTS[k]} -`).join(', '),
      `로딩 학습(누적): ${g.lq ? `${g.lq.ok}/${g.lq.n}` : '-'}`, '최근 14일 수련(부모님 확인):'];
    for (let i = 13; i >= 0; i--) { const k = dayKey(now - i * 864e5), L = g.days[k]; if (L && L.length) lines.push(`  ${k}: ` + L.map(id => (RTS.growMission(id) || { name: id }).name).join(', ')); }
    lines.push('최근 틀린 문제:'); for (const w of W) lines.push(`  ${dayKey(w.at)} [${RTS.LEARN_SUBJECTS[w.sub] || w.sub}] ${w.q} → 고른 답 「${w.pick}」, 정답 「${w.ans}」`);
    const text = lines.join('\n'), copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => notice('성장 기록을 복사했습니다', 'ok'), () => notice('보내지 못했습니다', 'warn'));
    if (navigator.share) return navigator.share({ title: '엑스 커맨더 성장 기록', text }).catch(e => { if (e && e.name !== 'AbortError') return copy(); }); return copy(); }
  // ── 보호자 확인(2026-12) ── PIN·패턴 대신 사칙연산+괄호 계산 문제. 열 때마다 새 문제(외워서 못 푼다). 틀리면 새 문제, 3번 틀리면 60초 대기(찍기 방지)
  //   예전 기기 PIN(kjh-rts:pin)은 쓰지 않으므로 지운다(유출된 PIN 무효화)
  try { store.del('pin'); } catch (e) {}
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function gateQ() { // 답: 100~9999 정수. 곱셈·나눗셈 먼저, 괄호 먼저를 알아야 풀 수 있는 식만
    for (let t = 0; t < 200; t++) { const k = rnd(0, 4); let q, v;
      if (k === 0) { const a = rnd(12, 48), b = rnd(13, 47), c = rnd(3, 9), e = rnd(3, 9), d = e * rnd(4, 12); q = `(${a} + ${b}) × ${c} − ${d} ÷ ${e}`; v = (a + b) * c - d / e; }
      else if (k === 1) { const a = rnd(45, 95), b = rnd(12, a - 15), c = rnd(3, 9), d = rnd(4, 9), e = rnd(11, 49); q = `(${a} − ${b}) × (${c} + ${d}) − ${e}`; v = (a - b) * (c + d) - e; }
      else if (k === 2) { const a = rnd(4, 9), b = rnd(14, 39), c = rnd(12, 38), d = rnd(25, 60), e = rnd(3, d - 12), f = rnd(2, 6); q = `${a} × (${b} + ${c}) − (${d} − ${e}) × ${f}`; v = a * (b + c) - (d - e) * f; }
      else if (k === 3) { const d = rnd(3, 9), r = rnd(16, 70), b = rnd(4, 9), c = rnd(6, 9), a = r * d - b * c, m = rnd(12, 60); if (a < 10) continue; q = `(${a} + ${b} × ${c}) ÷ ${d} + ${m}`; v = r + m; }
      else { const a = rnd(13, 29), b = rnd(3, 8), c = rnd(6, 9), d = rnd(21, 69), e = rnd(2, 5), f = rnd(3, 9); q = `{(${a} × ${b} − ${c}) + ${d}} × ${e} − ${f}`; v = (a * b - c + d) * e - f; }
      if (Number.isInteger(v) && v >= 100 && v <= 9999) return { q, v }; }
    return { q: '(37 + 26) × 8 − 54 ÷ 6', v: 495 }; }
  const gateBox = (title, sub, q, o) => { const el = $('k-learnp'); $('k-learn').hidden = false; el.innerHTML = `<h1>${esc(title)}</h1><p class="k-sub">${sub}</p>${heartGate(o)}${learnCard(null, true)}<p class="k-sub" style="font:700 26px var(--num);margin:14px 0">${q} = ?</p><div class="k-netjoin p-pin"><input class="k-in" id="p-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" placeholder="답"><button class="k-primary" id="p-ok">확인</button></div><p class="l-res no" id="p-msg"></p><div class="k-go">${RTS.SYNC_URL && gateRemote ? '<button id="p-remote">📱 부모님 기기에 요청</button>' : ''}<button id="p-cancel">취소</button></div>`;
    const inp = el.querySelector('#p-in'); setTimeout(() => inp.focus(), 50); el.querySelector('#p-cancel').onclick = () => { $('k-learn').hidden = true; };
    const rb = el.querySelector('#p-remote'); if (rb) rb.onclick = () => remoteAsk(gateRemote); return { el, inp, msg: t => { el.querySelector('#p-msg').textContent = t; inp.value = ''; inp.focus(); } }; };
  let gateMiss = 0, gateWait = 0, gateRemote = null;
  // o: 원격 승인 요청 정보 { kind, text, choices }. 확인 화면에 '📱 부모님 기기에 요청' 버튼이 붙고, 승인되면 done(val)을 부른다(직접 풀면 done())
  const pwOnly = () => { const R = rolesNow(); return kidOn() && !!(R && R.pw); }; // 아이 기기·프로필: 계산 문제(계산기로 풀 수 있음) 대신 부모님 암호·원격 승인만. 암호를 아직 안 정했으면 계산 문제
  function parentGate(done, sub, o, force) { if (parentOn()) { done(); return; } done = heartWrap(done, o); const msg0 = sub || '보호자 설정(학습 미션·놀이 시간)을 바꾸려면 보호자 확인 문제를 푸세요.';
    if (!force && pwOnly()) { pwGate(done, msg0.replace(/보호자 확인 문제를 (풀어 주세요|푸세요)/, '부모님 암호를 넣으세요'), o); return; } gateRemote = { done, text: (o && o.text) || msg0.replace(/\s*(—\s*)?(정말 했다면\s*)?보호자 확인 문제를 (풀어 주세요|푸세요)\.?\s*$/, ''), o: o || {} };
    if (Date.now() < gateWait) { const b = gateBox('보호자 확인', msg0, '⏳', o); b.inp.disabled = true; b.el.querySelector('#p-ok').disabled = true; b.msg(`여러 번 틀렸습니다. ${Math.ceil((gateWait - Date.now()) / 1000)}초 뒤에 다시 하세요`); return; }
    const Qz = gateQ(), b = gateBox('보호자 확인', msg0 + ' (곱셈·나눗셈과 괄호 안을 먼저 계산)', Qz.q, o);
    const go = () => { const t = b.inp.value.trim(); if (!/^\d+$/.test(t)) { b.msg('숫자로 답을 넣으세요'); return; }
      if (+t === Qz.v) { gateMiss = 0; $('k-learn').hidden = true; done(); return; }
      gateMiss++; if (gateMiss >= 3) { gateMiss = 0; gateWait = Date.now() + 60000; $('k-learn').hidden = true; notice('보호자 확인 문제를 3번 틀려 60초 동안 잠깁니다', 'warn'); return; }
      $('k-learn').hidden = true; parentGate(done, sub, o); setTimeout(() => { const m = document.querySelector('#p-msg'); if (m) m.textContent = '답이 맞지 않습니다. 새 문제입니다'; }, 0); };
    b.el.querySelector('#p-ok').onclick = go; b.inp.onkeydown = e => { if (e.key === 'Enter') go(); }; }
  // 설정 화면의 보호자 묶음 머리: 잠김이면 잠금 풀기, 풀렸으면 기록 보기
  function parentBar() { if (!app.parentOK) return `<div class="s-presets"><button class="k-primary" id="s-unlock">${pwOnly() ? '부모님 암호로' : '보호자 확인 문제로'} 잠금 풀기</button></div>`;
    const p = campLoad(), W = p.learnWrong || [], S = p.learnStat || {}, sub = Object.keys(RTS.LEARN_SUBJECTS).map(k => S[k] && S[k].n ? `${RTS.LEARN_SUBJECTS[k]} ${S[k].ok}/${S[k].n} (${Math.round(S[k].ok / S[k].n * 100)}%)` : `${RTS.LEARN_SUBJECTS[k]} 기록 없음`).join(' · ');
    const day = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
    return `<div class="s-presets"><button id="s-lock">다시 잠그기</button><button id="s-psend" title="이 기기의 보호자 설정(놀이 시간·게임 횟수·학습 미션)을 다른 기기에 복사합니다">다른 기기로 보호자 설정 보내기</button><button id="s-precv" title="다른 기기에서 보낸 보호자 설정을 이 기기에 받습니다">보호자 설정 받기</button><button id="s-growshare" title="학습 정답률·틀린 문제·마음의 빛 수련 기록을 글로 보냅니다(지홍 성장프로젝트에 붙여 넣기)">성장 기록 보내기</button></div><p class="k-small">${kidOn() ? '👦 아이로 지정된 기기(프로필)입니다. 놀이 시간·횟수 제한은 여기서 꺼도 항상 걸립니다. 시간과 횟수 숫자는 바꿀 수 있습니다' : '보호자 확인: 사칙연산·괄호 계산 문제(열 때마다 새 문제)'}</p><div class="p-report"><b>놀이 기록</b> <span>${esc(playReport())}</span><br><b>놀이 횟수</b> <span>${esc(gamesReport())}</span><br><b>학습 기록</b> <span>${esc(sub)}</span>
      <details${W.length ? '' : ' hidden'}><summary>최근 틀린 문제 ${W.length}개</summary><table>${W.map(w => `<tr><td>${day(w.at)}</td><td>${esc(RTS.LEARN_SUBJECTS[w.sub] || '')}</td><td>${esc(w.q)}</td><td>고른 답 「${esc(w.pick)}」 · 정답 「${esc(w.ans)}」</td></tr>`).join('')}</table><button id="s-clearwrong">틀린 문제 기록 지우기</button></details></div>`; }
  const learnStatText = () => { const p = campLoad(), S = p.learnStat || {}; const t = Object.keys(RTS.LEARN_SUBJECTS).filter(k => S[k] && S[k].n).map(k => `${RTS.LEARN_SUBJECTS[k]} ${S[k].ok}/${S[k].n}`); return t.length ? '학습 미션 맞힌 수: ' + t.join(' · ') : ''; };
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
  // ── 놀이 시간 규칙 ── 보호자 설정. 화면이 보이는 동안(메뉴 포함, 쉬는 화면 제외) 시간을 센다. 기록은 이 브라우저(kjh-rts:play)
  // 놀이 시간이 끝나면: '시간이 되면'은 마무리 시간 뒤, '판·미션이 끝나면'은 그 판이 끝날 때(최대 15분 넘김) 저장하고 쉬는 화면. 쉬는 동안은 게임을 할 수 없다
  // 앱을 닫아 둔 시간이 휴식 시간 이상이면 쉰 것으로 본다. 하루 최대 시간을 넘으면 다음 날 0시까지 쉰다. 보호자 확인 문제로 10분 연장·휴식 끝내기
  const PLAY_OVER_MAX = 15 * 60, PLAY_END_VIEW = 20; // 판 끝나면 방식의 최대 넘김(초), 판이 끝난 뒤 결과를 볼 시간(초)
  const limPlay = () => kidOn() || !!app.settings.playLimit, limGame = () => kidOn() || !!app.settings.gameLimit; // 아이로 지정되면 설정에서 꺼도 걸린다
  // 시계: 서버 시각과의 차이(clkOff)로 맞춘 시각을 쓴다. 기기 날짜·시각을 바꿔 쉬는 시간·하루 횟수를 넘기지 못하게.
  //   아이는 이 창에서 서버 시각을 확인하기 전(clkOk 거짓)에는 날이 바뀐 것·쉰 것으로 보지 않는다. 시계가 갑자기 뛰면(잠들었다 깨도) 다시 확인한다
  let clkOff = +store.get('clkOff') || 0, clkOk = false, clkD = Date.now(), clkP = performance.now();
  const pnow = () => Date.now() + clkOff;
  function clkSet(now) { if (!now) return; const o = now - Date.now(); clkOff = Math.abs(o) < 5000 ? 0 : o; store.set('clkOff', String(clkOff)); clkD = Date.now(); clkP = performance.now(); clkOk = true; }
  function clkTick() { const d = Date.now(), p = performance.now(); if (Math.abs((d - clkD) - (p - clkP)) > 5000 && clkOk) { clkOk = false; if (kidOn()) svcRun(); } clkD = d; clkP = p; }
  const sure = () => clkOk || !kidOn();
  const playLoad = () => { let p = {}; try { p = JSON.parse(store.get('play') || '{}') || {}; } catch (e) {} return Object.assign({ used: 0, restUntil: 0, why: '', active: 0, log: {}, dayExt: {}, warned: 0 }, p); };
  let play = playLoad(), playLast = 0, playEndAt = 0;
  const playSave = () => { const ks = Object.keys(play.log).sort(); while (ks.length > 14) delete play.log[ks.shift()]; for (const k of Object.keys(play.dayExt)) if (!(k in play.log)) delete play.dayExt[k]; store.set('play', JSON.stringify(play)); };
  const kstDay = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10); // 놀이 기록의 날짜는 한국 날짜(서버와 같게, 기기 시간대를 바꿔도 그대로)
  const today = () => { const k = kstDay(pnow()), h = store.get('playDay'); if (h && h !== k && !sure()) return h; if (h !== k) store.set('playDay', k); return k; };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const playBar = t => { const b = $('k-playbar'); if (!t) { b.hidden = true; return; } b.textContent = t; b.hidden = false; };
  function playReport() { const days = Object.keys(play.log).sort().slice(-7);
    const st = !limPlay() ? '놀이 시간 제한 꺼짐' : play.restUntil > pnow() ? `지금 쉬는 중(${mmss((play.restUntil - pnow()) / 1000)} 남음)` : `이번 회 ${Math.max(0, Math.floor(play.used / 60))}분 사용`;
    return `${st} · 최근 ${days.length ? days.map(k => `${+k.slice(5, 7)}/${+k.slice(8)} ${Math.round(play.log[k] / 60)}분`).join(', ') : '기록 없음'}`; }
  function startRest(why) { const S = app.settings, now = pnow(); if (app.net) nlog('놀이 시간 끝 → 쉬는 시간 시작(' + why + ')');
    if (app.G && !app.demo) app.toMenu(); // 혼자 하기는 저장, 둘이 하기는 다시 접속할 수 있게 나간다
    if (app.sp) app.sp.stop(); // 특별 작전: 하던 장은 저장하지 않고 닫는다
    if (app.bk) app.bk.stop();
    if (app.setOpen) toggleSettings();
    if (why === 'day') { play.restUntil = Date.parse(kstDay(now) + 'T00:00:00+09:00') + 864e5; } else play.restUntil = now + S.restMin * 60e3;
    play.why = why; play.used = 0; play.warned = 0; playEndAt = 0; playSave(); sessClose(); setTimeout(() => svcRun(), 0); playBar(''); $('k-restp').innerHTML = '';
    const ex = document.exitFullscreen; if (document.fullscreenElement && ex) document.exitFullscreen().catch(() => {}); showRest(now); }
  function endRest(extra) { play.restUntil = 0; play.why = ''; play.warned = 0; play.used = extra ? Math.max(0, app.settings.playMin * 60 - extra) : 0; play.active = pnow(); play.unv = 0; playSave(); $('k-rest').hidden = true; $('k-restp').innerHTML = ''; $('k-restp').dataset.mode = ''; }
  // 쉬는 시간 뒤 부모님 확인(2026-12, 보호자 설정 restConfirm, 기본 켬): 놀이 시간이 끝나 쉰 경우(하루 최대 제외) 쉬는 시간이 다 지나도 바로 풀리지 않고
  //   '부모님 확인' 화면에 머문다. 보호자 확인 문제를 풀어야 다시 논다. 상태는 play.restUntil이 남아 있는 것으로 저장되므로 새로고침·앱 다시 열기로 피할 수 없다
  const restNeedOK = () => app.settings.restConfirm !== false && play.why !== 'day';
  function showRestDone() { const el = $('k-restp'); $('k-rest').hidden = false; if (el.dataset.mode === 'done' && el.innerHTML) return; el.dataset.mode = 'done';
    el.innerHTML = `<h1>쉬는 시간 끝!</h1><p class="k-sub">잘 쉬었어요. 다시 놀려면 <b>부모님께 확인</b>을 받아야 해요.</p><p class="k-sub k-small">부모님이 확인 문제를 풀면 다시 ${app.settings.playMin}분 놀 수 있어요.</p><div class="hm-box" id="r-hm"></div>
      <div class="k-go"><button id="r-ok" class="k-primary">부모님 확인하고 다시 놀기</button></div>`;
    heartMount(el.querySelector('#r-hm')); el.querySelector('#r-ok').onclick = () => restGate(() => { endRest(0); notice('부모님이 확인했어요. 다시 놀 수 있어요', 'ok'); }, '쉬는 시간이 끝났어요. 다시 놀게 하려면 보호자 확인 문제를 푸세요.', { kind: 'restEnd' }); }
  // 보호자: 10분 더(쉬는 중이면 쉬는 시간을 끝내고 10분, 노는 중이면 남은 시간 +10분) · 쉬는 시간 끝내기. 원격 명령(more10·restEnd)도 같은 함수를 쓴다
  function restMore(who) { const k = today(), was = !!play.restUntil; if (play.why === 'day' || !play.restUntil) play.dayExt[k] = (play.dayExt[k] || 0) + 600;
    if (was) endRest(600); else { play.used -= 600; play.warned = 0; playSave(); } // 쓴 시간이 10분보다 적으면 음수(남은 시간 +10분 그대로)
    { const g = gamesLoad(); if (was) g.sess = { open: true, used: play.used, day: k, ext: 1 }; else if (g.sess.open) g.sess.used = play.used; gamesSave(g); gamesInfo(); } // 연장 10분은 횟수를 쓰지 않고, 그 안에 새 게임을 시작해도 남은 시간 그대로다
    svcRun(); notice(`${who || '보호자'}가 10분 연장했습니다`, 'ok', 6000); }
  function restEndNow(who) { if (!play.restUntil) return false; const S = app.settings; if (play.why === 'day') { const k = today(); play.dayExt[k] = (play.dayExt[k] || 0) + Math.max(0, (play.log[k] || 0) + 1800 - (S.dayMax * 60 + (play.dayExt[k] || 0))); }
    endRest(0); notice(`${who || '보호자'}가 쉬는 시간을 끝냈습니다`, 'ok', 6000); return true; }
  function showRest(now) { const el = $('k-restp'), S = app.settings, left = (play.restUntil - now) / 1000; $('k-rest').hidden = false;
    if (el.dataset.mode !== 'rest') { el.innerHTML = ''; el.dataset.mode = 'rest'; }
    if (!el.innerHTML) { const day = play.why === 'day';
      el.innerHTML = `<h1>쉬는 시간</h1><p class="k-sub">${day ? `오늘 놀 수 있는 시간(${S.dayMax}분)을 다 썼어요. 내일 다시 만나요.` : `${S.playMin}분 놀았으니 ${S.restMin}분 쉬어요. 눈을 쉬게 하고 몸을 움직여 보세요.`}</p>
        <div class="r-left" id="r-left"></div><p class="k-sub k-small">${day ? '내일 0시에 다시 열립니다.' : restNeedOK() ? '쉬는 시간이 끝나면 부모님 확인을 받고 다시 놀 수 있어요.' : '쉬는 시간이 끝나면 다시 놀 수 있어요.'} 하던 게임은 저장되어 있어요(혼자 하기는 <b>이어하기</b>, 둘이 하기는 <b>대전 다시 접속</b>).</p>
        <div class="hm-box" id="r-hm"></div>
        <div class="k-go"><button id="r-more">보호자: 10분 더 하기</button><button id="r-end">보호자: 쉬는 시간 끝내기</button></div>`;
      heartMount(el.querySelector('#r-hm')); el.querySelector('#r-more').onclick = () => restGate(() => restMore(), '10분 더 하려면 보호자 확인 문제를 푸세요.', { kind: 'more10' });
      el.querySelector('#r-end').onclick = () => restGate(() => restEndNow(), '쉬는 시간을 끝내려면 보호자 확인 문제를 푸세요.', { kind: 'restEnd' }); }
    const t = el.querySelector('#r-left'); if (t) t.textContent = left > 3600 ? `${Math.floor(left / 3600)}시간 ${Math.floor(left % 3600 / 60)}분` : mmss(left); }
  // 실제로 노는 시간만 센다(2026-12-26): 게임 루프가 전투를 진행한 프레임만 app.played로 더한다(전투·둘이 하기·특별 작전·광맥 깨기).
  //   메뉴·브리핑·학습 미션·설정·일시정지·카드 고르기·결과 화면·상대 기다림은 0, 화면이 멈춘 프레임은 0.25초까지만. 아래 세는 조건도 함께 맞아야 한다
  let playAcc = 0; app.played = s => { playAcc += Math.min(.25, Math.max(0, s)); };
  // 세는 조건(게임을 안 하는 시간은 빼기): 화면이 보이고(visibilityState), 이 창에 초점이 있고(다른 앱·창으로 가면 멈춤),
  // 마지막 터치·키 입력 뒤 PLAY_IDLE초 안(게임 중 PLAY_IDLE_GAME초), (PLAY_GAP은 서버 시각 확인 전 시간(play.unv) 계산에만 쓴다)
  const PLAY_IDLE = 120, PLAY_IDLE_GAME = 180, PLAY_GAP = 30; let playSaved = 0; let playInput = Date.now(), playFocus = true;
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { playInput = Date.now(); }, { capture: true, passive: true });
  addEventListener('focus', () => { if (!playFocus) play = playLoad(); playFocus = true; playInput = Date.now(); }); addEventListener('blur', () => { if (playFocus) playSave(); playFocus = false; }); addEventListener('pagehide', () => { if (document.visibilityState === 'visible') playSave(); });
  document.addEventListener('visibilitychange', () => { if (app.net) nlog(document.visibilityState === 'visible' ? '화면 다시 보임' : '화면 가려짐(다른 앱·화면 꺼짐·탭 전환)'); });
  window.addEventListener('pagehide', () => { if (app.net) nlog('페이지 닫힘·새로고침'); });
  window.addEventListener('offline', () => nlog('인터넷 끊김(기기)')); window.addEventListener('online', () => nlog('인터넷 다시 됨(기기)'));
  document.addEventListener('freeze', () => { if (app.net) nlog('브라우저가 탭을 얼림(freeze)'); }); document.addEventListener('resume', () => { if (app.net) nlog('탭 다시 깨어남(resume)'); });
  document.addEventListener('visibilitychange', () => { playLast = 0; if (document.visibilityState === 'visible') { play = playLoad(); playInput = Date.now(); } else playSave(); });
  app.playCounting = () => document.visibilityState === 'visible' && (playFocus || (document.hasFocus && document.hasFocus())) && Date.now() - playInput < (live() || (app.sp && app.sp.shown()) || (app.bk && app.bk.shown()) ? PLAY_IDLE_GAME : PLAY_IDLE) * 1000;
  function playTick() { clkTick(); const S = app.settings, now = pnow(), pn = performance.now(), gap = playLast ? (pn - playLast) / 1000 : 0, dt = gap <= PLAY_GAP ? gap : 0; playLast = pn;
    if (document.visibilityState !== 'visible') return; // 가려진 창은 아무것도 하지 않는다(다른 창이 쓰는 기록을 옛 값으로 덮지 않게)
    if (!(playFocus || (document.hasFocus && document.hasFocus()))) play = playLoad(); // 창 두 개: 초점이 없는 창은 저장된 기록을 따라간다
    const act = app.playCounting() ? playAcc : 0; playAcc = 0; gamesTick(act); // act = 이번 1초에 실제로 논 시간
    if (!limPlay() || playFree()) { if (!$('k-rest').hidden) $('k-rest').hidden = true; playBar(''); return; } // 개발자 모드 기기는 놀이 시간을 세지 않고 쉬는 시간도 걸지 않는다(2026-12-20). 끄면 원래대로
    if (play.restUntil) { if (now < play.restUntil) { showRest(now); return; } if (!restNeedOK() && !sure()) { showRest(play.restUntil); return; } if (restNeedOK()) { showRestDone(); return; } endRest(0); notice('쉬는 시간이 끝났어요. 다시 놀 수 있어요', 'ok'); return; }
    if (!app.playCounting()) { if (play.warned || play.used > S.playMin * 60 - 300) playBar(play.used < S.playMin * 60 ? `놀이 시간 멈춤 · ${mmss(S.playMin * 60 - play.used)} 남음` : ''); return; } // 안 하는 동안은 멈춘다
    if (sure()) { if (play.active && now - play.active - (play.unv || 0) >= S.restMin * 60e3) { const g = gamesLoad(); if (g.sess.open && g.sess.day && g.sess.day !== today()) sessClose(); play.used = sessUsedNow(); play.warned = 0; playSave(); } play.active = now; play.unv = 0; } else play.unv = (play.unv || 0) + dt * 1000; // 열린 놀이 회차가 있으면 그 회차에서 쓴 시간부터 이어 센다(30분 보장). 앱을 닫아 두었거나 화면을 꺼 둔 시간이 휴식 시간 이상이면 쉰 것으로 본다
    const k = today(); play.used += act; play.log[k] = (play.log[k] || 0) + act;
    const lim = S.playMin * 60, dayLim = S.dayMax ? S.dayMax * 60 + (play.dayExt[k] || 0) : Infinity, left = Math.min(lim - play.used, dayLim - play.log[k]), dayOut = play.log[k] >= dayLim;
    if (left <= 300 && !(play.warned & 1) && left > 60) { play.warned |= 1; notice(`놀이 시간이 5분 남았어요`, 'warn'); }
    if (left <= 60 && !(play.warned & 2) && left > 0) { play.warned |= 2; notice(`놀이 시간이 1분 남았어요. 마무리하세요`, 'warn'); }
    if (left > 0) { playBar(left <= 300 ? `놀이 시간 ${act ? '' : '멈춤 · '}${mmss(left)} 남음` : ''); if (pn - playSaved > 10e3) { playSaved = pn; playSave(); } return; }
    const why = dayOut ? 'day' : 'time', over = -left, g = live();
    if (!g) { if (app.G && !app.demo && app.G.over) { if (!playEndAt) playEndAt = now; if (now - playEndAt < PLAY_END_VIEW * 1000) { playBar(`결과를 보고 나면 쉬어요 · ${mmss(PLAY_END_VIEW - (now - playEndAt) / 1000)}`); playSave(); return; } } startRest(why); return; } // 메뉴에 있으면 바로 쉰다(판이 막 끝났으면 결과 볼 시간을 준다)
    if (S.playWhen === 1) { if (over >= PLAY_OVER_MAX) startRest(why); else playBar(`놀이 시간이 끝났어요. 이 판(미션)이 끝나면 쉬어요 · 최대 ${mmss(PLAY_OVER_MAX - over)}`); }
    else { const gr = S.playGrace * 60; if (over >= gr) startRest(why); else playBar(`마무리 시간 ${mmss(gr - over)} · 끝나면 저장하고 쉬어요`); }
    playSave(); }
  const playTimer = setInterval(playTick, 1000); setTimeout(playTick, 50);
  // ── 하루 놀이 횟수(2026-11) ── 보호자 설정 '하루 놀이 횟수 제한'(기본 3회). 1회 = '한 번에 놀 수 있는 시간'(기본 30분) 동안 노는 것.
  //   게임을 시작할 때 열린 회차가 없으면 1회를 쓰고 회차를 연다. 회차가 열려 있는 동안은 판을 몇 번 새로 시작해도 횟수를 더 쓰지 않는다(게임이 일찍 끝나도 30분은 보장).
  //   회차 시간은 놀이 시간과 같이 실제로 노는 동안만(메뉴·학습 미션·멈춤 제외) 센다. 회차 시간이 다 차거나 쉬는 시간이 시작되면 회차가 닫힌다.
  //   센다: 출격·다시 하기, 캠페인 미션 출발, 둘이 하기 판. 이어하기·대전 다시 접속도 열린 회차가 없으면 1회를 쓴다(2026-12-24). 기록 kjh-rts:games(기기마다 따로, 기기 옮기기로 옮기지 않음)
  //   다 쓰면 '오늘 놀이 끝' 화면 → 스스로 학습(하루 gameSelfMax번) 또는 부모님 미션(부모님이 확인해 암호를 넣음, 하루 gameExtraMax번)으로 1회씩 더. 기록은 보호자 설정에 보인다
  const gamesLoad = () => { let g = {}; try { g = JSON.parse(store.get('games') || '{}') || {}; } catch (e) {} const k = today(), log = Array.isArray(g.log) ? g.log : [], sess = g.sess && g.sess.open ? g.sess : { open: false, used: 0 };
    return g.day === k ? Object.assign({ n: 0, ext: 0, self: 0, bonus: 0, free: false }, g, { log, sess }) : { day: k, n: 0, ext: 0, self: 0, bonus: 0, free: false, log, sess }; }; // 날이 바뀌어도 열린 회차는 이어진다
  const gamesSave = g => { while (g.log.length > 30) g.log.shift(); store.set('games', JSON.stringify(g)); };
  const sessLen = () => app.settings.playMin * 60;
  // 하루 횟수(2026-12) = 기본 gameMax + 부모님 미션으로 늘린 만큼(최대 gameExtraMax) + 원격 보호자가 보낸 것(bonus, 개발자 기기가 직접 정한 것이라 상한 없음)
  const gamesExtra = g => Math.min(g.ext || 0, app.settings.gameExtraMax), gamesSelf = g => Math.min(g.self || 0, app.settings.gameSelfMax), gamesTotal = g => app.settings.gameMax + gamesSelf(g) + gamesExtra(g) + (g.bonus || 0);
  const gamesRest = g => { return !limGame() || g.free ? -1 : Math.max(0, gamesTotal(g) - g.n); }; // 남은 회차(열린 회차 제외), -1 = 제한 없음
  const gamesLeftNum = () => { if (playFree()) return -1; if (limPlay() && (play.restUntil || timeUp())) return 0; const g = gamesLoad(), r = gamesRest(g); return r < 0 ? -1 : r + (g.sess.open ? 1 : 0); }; // 지금 게임을 시작할 수 있으면 0보다 큼(-1 = 제한 없음)
  function gamesInfo() { const el = $('k-games'), S = app.settings, g = gamesLoad(), r = gamesRest(g); if (!el) return; el.hidden = !limGame() || playFree();
    const now = g.sess.open ? ` · 지금 회차 ${mmss(sessLen() - (limPlay() ? play.used : g.sess.used))} 남음` : '';
    el.textContent = r < 0 ? '오늘 놀이 횟수 제한이 풀렸어요' : `오늘 남은 놀이 ${r}회 (1회 ${S.playMin}분 · 하루 ${gamesTotal(g)}회 중 ${g.n}회 씀)${now}`; }
  app.gamesInfo = gamesInfo; setTimeout(gamesInfo, 60); setInterval(gamesInfo, 5000);
  function gamesReport() { const S = app.settings, g = gamesLoad(); if (!limGame()) return '하루 놀이 횟수 제한 꺼짐';
    const recent = g.log.slice(-5).map(x => `${+x.d.slice(5, 7)}/${+x.d.slice(8)} ${x.m}(${x.a < 0 ? '오늘 풀기' : '+' + x.a + '회'})`).join(', ');
    return `오늘 ${g.n}회 / 하루 ${S.gameMax}회(1회 ${S.playMin}분)${gamesSelf(g) ? ` + 스스로 학습 ${gamesSelf(g)}회` : ''}${gamesExtra(g) ? ` + 부모님 미션 ${gamesExtra(g)}회(최대 ${S.gameExtraMax}회)` : ''}${g.bonus ? ` + 원격 ${g.bonus}회` : ''}${g.free ? ' · 오늘 제한 풀림' : ''}${g.sess.open ? ` · 지금 회차 ${Math.max(0, Math.floor(g.sess.used / 60))}분 사용` : ''} · 부모님 미션: ${recent || '기록 없음'}`; }
  // 게임 시작: 열린 회차가 있으면 그대로, 없으면 1회를 쓰고 회차를 연다(놀이 시간도 이 회차에 맞춰 0부터 센다)
  //   놀이 시간은 0으로 되돌리지 않는다(2026-12-24): 예전에는 되돌려서 '10분 더' 뒤나 시간이 끝난 결과 화면에서 새 게임을 시작하면 30분이 새로 생겼다
  function gameCount() { if (playFree()) return; const g = gamesLoad(), S = app.settings; if (g.sess.open) { gamesInfo(); return; } // 제한 없음(부모·개발자 모드): 놀이 횟수를 쓰지 않는다
    g.n++; g.sess = { open: true, used: limPlay() ? play.used : 0, day: g.day }; gamesSave(g); playSave(); gamesInfo(); svcRun();
    const r = gamesRest(g), m = Math.max(1, Math.ceil((sessLen() - g.sess.used) / 60)); if (limGame() && r >= 0) notice(`놀이 ${g.n}회째 시작 (${m}분 남음) · ` + (r ? `오늘 남은 놀이 ${r}회` : '오늘 마지막 회차예요'), r ? 'ok' : 'warn'); }
  // 1초마다(playTick): 열린 회차의 시간을 센다
  function gamesTick(dt) { if (playFree()) return; const g = gamesLoad(); if (!g.sess.open) return; if (limPlay() && play.restUntil) { sessClose(); return; }
    if (!dt || !app.playCounting()) return; g.sess.used += dt;
    if (!limPlay() && g.sess.used >= sessLen()) { gamesSave(g); sessClose(); if (limGame()) notice('이번 놀이 회차 시간이 끝났어요. 지금 판은 마저 해도 되고, 새로 시작하면 다음 회차를 써요', 'warn'); return; } // 놀이 시간 제한이 켜져 있으면 회차는 쉬기 시작할 때 닫힌다
    gamesSave(g); }
  function sessClose() { const g = gamesLoad(); if (!g.sess.open) return; g.sess = { open: false, used: 0 }; gamesSave(g); gamesInfo(); }
  // 놀이 시간을 다 썼으면 그 까닭('time'·'day'), 아니면 ''. 마무리 시간·결과 화면에서 새 판을 시작하지 못하게
  function timeUp() { if (!limPlay() || playFree()) return ''; const S = app.settings, k = today(); if (S.dayMax && (play.log[k] || 0) >= S.dayMax * 60 + (play.dayExt[k] || 0)) return 'day'; return play.used >= S.playMin * 60 ? 'time' : ''; }
  // 아이 계정의 놀이 기록을 서버와 맞춘다(다른 기기에서 접속해도 횟수·쉬는 시간이 이어진다)
  function playPack() { if (playFree()) return undefined; const g = gamesLoad(); return { day: g.day, n: g.n, ext: g.ext || 0, self: g.self || 0, bonus: g.bonus || 0, free: !!g.free, secs: Math.floor(play.log[g.day] || 0), rest: play.restUntil || 0, why: play.why || '', used: Math.round(play.used || 0), open: !!g.sess.open, act: Math.floor(play.active || 0), restMs: app.settings.restMin * 60e3 }; }
  function playAdopt(p) { if (!kidOn() || !app.sync.acct() || app.sync.acct().id !== p.acct) return; const g = gamesLoad();
    if (g.day === p.day) { for (const k of ['n', 'ext', 'self', 'bonus']) g[k] = Math.max(g[k] || 0, p[k] || 0); if (p.free) g.free = true; play.log[p.day] = Math.max(play.log[p.day] || 0, p.secs || 0); }
    if (p.moved) { play.used = Math.max(play.used, p.used); if (p.rest > (play.restUntil || 0)) { if (live() || app.sp || app.bk) { if (live()) app.toMenu(); if (app.sp) app.sp.stop(); if (app.bk) app.bk.stop(); } play.restUntil = p.rest; play.why = p.why; $('k-restp').innerHTML = ''; }
      g.sess = !play.restUntil && p.open ? { open: true, used: play.used, day: g.day } : play.restUntil ? { open: false, used: 0 } : g.sess; }
    gamesSave(g); playSave(); }
  const sessUsedNow = () => { const g = gamesLoad(); return g.sess.open ? g.sess.used : 0; };
  function gameGate(go) { if (parentOn()) { parentStart(go); return true; } if (playFree()) { go(); return true; } if (limPlay() && play.restUntil) return false; const up = timeUp(); if (up) { startRest(up); return false; } if (gamesLeftNum() !== 0) { go(); return true; } gamesBlock(go); return false; }
  // 오늘 놀이 끝 화면(2026-12): 기본 횟수를 다 쓰면 더 놀 방법을 고른다 — ① 스스로 학습(하루 gameSelfMax번, 기본 1): 부모님과 미리 정해 둔 학습(학습지·책 읽기·글쓰기 등)을 하고 아이가 '다 했어요'를 누르면 1회, 부모님 확인 없음
  //   ② 부모님 미션(하루 gameExtraMax번, 기본 2): 부모님이 말로 낸 실천 미션(학습·심부름 등)을 하고 부모님이 확인해 부모님 암호를 넣으면 1회. 기본 2 + 스스로 1 + 부모님 2 = 하루 최대 5회. 암호는 개발자 모드에서 정하고 Worker가 맞는지만 알려 준다(pwGate)
  const SELF_STUDY = ['학습지 풀기', '책 읽기', '글쓰기', '그 밖에 부모님과 정한 학습'];
  function gamesBlock(go) { const el = $('k-learnp'), S = app.settings, g = gamesLoad(), lp = S.gameExtraMax - gamesExtra(g), ls = S.gameSelfMax - gamesSelf(g); $('k-learn').hidden = false;
    const close = () => { $('k-learn').hidden = true; };
    if (lp <= 0 && ls <= 0) { el.innerHTML = `<h1>오늘 놀이 끝</h1><p class="k-sub">오늘은 하루 최대 ${gamesTotal(g)}회(스스로 학습 ${S.gameSelfMax}번·부모님 미션 ${S.gameExtraMax}번 포함)를 모두 썼어요. 내일 또 놀 수 있어요. 하던 게임은 저장되어 있어요.</p><div class="k-go"><button class="k-primary" id="g-close">닫기</button></div>`;
      el.querySelector('#g-close').onclick = close; return; }
    el.innerHTML = `<h1>오늘 놀이 끝</h1><p class="k-sub">이 기기에서 오늘 기본 ${S.gameMax}회(1회 ${S.playMin}분)를 다 썼어요. 더 하고 싶으면 하나를 골라 끝내면 <b>1회</b>씩 더 놀 수 있어요.</p>
      <div class="k-go">${ls > 0 ? `<button class="k-primary" id="g-self">📚 스스로 학습 (오늘 ${ls}번 남음)</button>` : ''}${lp > 0 ? `<button class="k-primary" id="g-par">🙋 부모님 미션 (오늘 ${lp}번 남음)</button>` : ''}<button id="g-close">닫기</button></div>
      <p class="k-sub k-small">스스로 학습: 부모님과 미리 정한 학습을 스스로 해요 · 부모님 미션: 부모님이 말로 낸 미션을 하고 부모님이 확인해 줘요. 하던 게임은 저장되어 있어요.</p>`;
    el.querySelector('#g-close').onclick = close;
    const sb = el.querySelector('#g-self'); if (sb) sb.onclick = () => gamesSelfPick(go);
    const pb = el.querySelector('#g-par'); if (pb) pb.onclick = () => pwGate(() => gamesApply('부모님 미션', 1, go), '부모님이 미션을 확인했으면 부모님 암호를 넣으세요.',
      { kind: 'games', text: '부모님 미션 확인 → 놀이 1회 더', choices: [{ v: 1, label: '1회 더' }] }); }
  // 스스로 학습: 무엇을 했는지 고르고 '다 했어요'(부모님 확인 없음 — 아이가 스스로 하는 학습이라 약속에 맡긴다). 기록에 남아 보호자 설정에서 볼 수 있다
  function gamesSelfPick(go) { const el = $('k-learnp'); let pick = null; $('k-learn').hidden = false;
    el.innerHTML = `<h1>📚 스스로 학습</h1><p class="k-sub">부모님과 미리 정한 학습을 스스로 끝냈나요? 한 것을 고르고 눌러 주세요. 정직하게!</p><div class="g-miss">${SELF_STUDY.map((m, i) => `<button data-i="${i}">${esc(m)}</button>`).join('')}</div>
      <p class="k-sub k-small" id="g-pick">한 학습을 누르세요.</p><div class="k-go"><button class="k-primary" id="g-done" disabled>스스로 학습 다 했어요</button><button id="g-back">뒤로</button></div>`;
    el.querySelectorAll('.g-miss button').forEach(b => b.onclick = () => { pick = SELF_STUDY[+b.dataset.i]; el.querySelectorAll('.g-miss button').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('#g-pick').textContent = `「${pick}」 다 했으면 아래 버튼을 누르세요.`; el.querySelector('#g-done').disabled = false; app.sfx('click'); });
    el.querySelector('#g-back').onclick = () => gamesBlock(go); el.querySelector('#g-done').onclick = () => { if (pick) gamesApply('스스로 학습(' + pick + ')', 1, go, false, 'self'); }; }
  // 쉬는 시간 해소(2026-12): 부모님 암호가 정해져 있으면 '계산 문제'와 '부모님 암호' 중 고르게 하고, 없거나 서버를 쓸 수 없으면 계산 문제로 바로 간다
  async function restGate(done, sub, o) { if (parentOn()) { done(); return; } done = heartWrap(done, o); if (pwOnly()) { parentGate(done, sub, o); return; } const el = $('k-learnp'); $('k-learn').hidden = false; el.innerHTML = '<h1>부모님 확인</h1><p class="k-sub">확인하는 중…</p>'; const r = await app.svc.parentProbe();
    if (r.status !== 'ok' || !r.set) { parentGate(done, sub, o); return; }
    el.innerHTML = `<h1>부모님 확인</h1><p class="k-sub">${esc(sub.replace('보호자 확인 문제를 푸세요', '확인 방법을 고르세요'))}</p>${heartGate(o)}${learnCard(null, true)}<div class="k-go"><button class="k-primary" id="rg-math">🧮 계산 문제 풀기</button><button class="k-primary" id="rg-pw">🔑 부모님 암호 넣기</button><button id="rg-x">취소</button></div>`;
    el.querySelector('#rg-math').onclick = () => parentGate(done, sub, o); el.querySelector('#rg-pw').onclick = () => pwGate(done, sub.replace('보호자 확인 문제를 푸세요', '부모님 암호를 넣으세요'), o); el.querySelector('#rg-x').onclick = () => { $('k-learn').hidden = true; }; }
  // 부모님 암호 확인(2026-12): 서버(Worker)에 정해진 암호가 있으면 암호를 받는다(기기에는 암호를 저장하지 않는다). 아직 없거나 서버를 쓸 수 없으면(주소 없음·옛 Worker) 보호자 확인 문제로, 인터넷이 끊겼으면 안내하고 보호자 확인 문제를 고를 수 있다
  async function pwGate(done, sub, o) { done = heartWrap(done, o); const mathSub = sub.replace('부모님 암호를 넣으세요', '보호자 확인 문제를 푸세요'); const el = $('k-learnp'); $('k-learn').hidden = false; gateRemote = { done, text: (o && o.text) || sub, o: o || {} };
    el.innerHTML = '<h1>부모님 확인</h1><p class="k-sub">확인하는 중…</p>'; const r = await app.svc.parentProbe();
    const only = pwOnly();
    if (r.err === 'net' || (only && r.status !== 'ok')) { el.innerHTML = `<h1>부모님 확인</h1><p class="k-sub">인터넷에 연결해야 부모님 암호를 확인할 수 있어요.</p><div class="k-go"><button class="k-primary" id="pw-retry">다시 확인</button>${only ? '' : '<button id="pw-math">보호자 확인 문제로 확인</button>'}<button id="pw-cancel">취소</button></div>`;
      el.querySelector('#pw-retry').onclick = () => pwGate(done, sub, o); if (!only) el.querySelector('#pw-math').onclick = () => parentGate(done, mathSub, o); el.querySelector('#pw-cancel').onclick = () => { $('k-learn').hidden = true; }; return; }
    if (r.status !== 'ok' || !r.set) { parentGate(done, mathSub, o, true); return; } // 암호가 아직 없음(개발자 모드에서 정함) · 서버 없음 · 옛 Worker
    const draw = (msg, lock) => { el.innerHTML = `<h1>부모님 확인</h1><p class="k-sub">${esc(sub)}${myPars.length ? ` <small>(부모: ${esc(parOf(myPars))})</small>` : ''}</p>${heartGate(o)}${learnCard(null, true)}<div class="k-netjoin p-pin"><input class="k-in" id="pw-in" type="password" autocomplete="off" maxlength="20" placeholder="부모님 암호" ${lock ? 'disabled' : ''}><button class="k-primary" id="pw-ok" ${lock ? 'disabled' : ''}>확인</button></div><p class="l-res no" id="pw-msg">${esc(msg || '')}</p>
        <div class="k-go">${only ? '' : '<button id="pw-math2">🧮 계산 문제로 확인</button>'}${RTS.SYNC_URL ? '<button id="pw-remote">📱 부모님 기기에 요청</button>' : ''}<button id="pw-cancel">취소</button></div>`;
      if (!only) el.querySelector('#pw-math2').onclick = () => parentGate(done, mathSub, o);
      const inp = el.querySelector('#pw-in'), ok = el.querySelector('#pw-ok'); setTimeout(() => inp.focus(), 50);
      el.querySelector('#pw-cancel').onclick = () => { $('k-learn').hidden = true; }; const rb = el.querySelector('#pw-remote'); if (rb) rb.onclick = () => remoteAsk(gateRemote);
      const go = async () => { const pw = inp.value.trim(); if (!pw || ok.disabled) return; ok.disabled = true; el.querySelector('#pw-msg').textContent = '확인하는 중…'; const c = await app.svc.parentCheck(pw);
        if (c.status === 'ok') { $('k-learn').hidden = true; done(); return; }
        if (c.err === 'unset') { parentGate(done, mathSub, o, true); return; }
        draw(c.err === 'pw' ? `암호가 맞지 않습니다${c.left != null ? ` (남은 기회 ${c.left}번)` : ''}` : c.err === 'locked' ? `여러 번 틀려 ${Math.ceil((c.wait || 600) / 60)}분 동안 잠겼습니다` : c.err === 'net' ? '인터넷에 닿지 않습니다. 연결을 확인하세요' : '확인하지 못했어요 (' + (c.err || c.http) + ')', c.err === 'locked'); };
      ok.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; };
    draw(''); }
  // a > 0: 1회 늘리기 — kind 'self' = 스스로 학습(상한 gameSelfMax), 아니면 부모님 미션(상한 gameExtraMax) · 원격(remote)이면 상한 없이 bonus · a < 0: 오늘 제한 풀기(개발자 기기가 원격으로만)
  function gamesApply(mission, a, go, remote, kind) { const g = gamesLoad(), S = app.settings; remote = remote || mission === '원격 허락'; const key = kind === 'self' ? 'self' : 'ext', cap = kind === 'self' ? S.gameSelfMax : S.gameExtraMax;
    if (a < 0) g.free = true; else if (remote) g.bonus = (g.bonus || 0) + a; else if ((g[key] || 0) < cap) g[key] = (g[key] || 0) + 1; else { $('k-learn').hidden = true; notice(`오늘 ${kind === 'self' ? '스스로 학습' : '부모님 미션'}으로 늘릴 수 있는 ${cap}번을 모두 썼어요`, 'warn', 6000); return; }
    g.log.push({ d: g.day, m: mission, a: a < 0 ? a : remote ? a : 1 }); gamesSave(g); $('k-learn').hidden = true; gamesInfo();
    notice(a < 0 ? `「${mission}」 부모님이 오늘 제한을 풀어 주셨어요` : `「${mission}」 완료! 놀이 ${remote ? a : 1}회(${(remote ? a : 1) * S.playMin}분) 더 할 수 있어요`, 'ok', 6000); app.sfx('ok');
    if (app.net) netSend({ t: 'games', left: gamesLeftNum() }); if (go) go(); }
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
  // ── 기기 옮기기(2026-11) ── 계정·서버 없이 둘이 하기와 같은 직접 연결(PeerJS)로 이 기기의 기록을 다른 기기에 보낸다.
  //   보내는 기기: 4자리 번호를 띄우고 기다린다 → 받는 기기가 번호를 넣으면 버전을 확인하고 기록을 NET_CHUNK(4천 자)씩 나눠 보낸다 → 받았다는 답이 오면 이 기기의 '이어하기' 저장을 지운다(두 기기에서 같은 판이 갈라지지 않게).
  //   받는 기기: 기록을 덮어쓰고(이 기기 전용 설정은 그대로), 하던 게임이 있으면 바로 이어 한다.
  //   옮기는 것: 하던 게임(save), 캠페인 진행·학습 기록(camp2), 놀이 시간 기록(play), 틀리면 대기(learnWaitUntil), 메뉴 선택(cfg), 이름, 게임 설정(이 기기 전용 항목 제외).
  //   둘이 하기 대전 중인 판은 옮기지 않는다(그 판은 재접속으로 이어진다).
  const MOVE_KEYS = ['save', 'camp2', 'grow', 'special', 'brk', 'play', 'learnWaitUntil', 'cfg', 'name', 'netMode', 'netCamp', 'netCampLv'], MOVE_PRE = 'mv';
  const mv = { peer: null, conn: null }, Q = id => document.getElementById(id); // 창은 body에 붙이므로 문서 전체에서 찾는다
  function moveClose(quiet) { try { mv.conn && mv.conn.close(); } catch (e) {} try { mv.peer && mv.peer.destroy(); } catch (e) {} mv.peer = mv.conn = null; const el = Q('k-move'); if (el) el.remove(); if (quiet !== true && !$('k-svc').hidden) svcRun(); } // 막힌 화면에서 프로필을 연결·관리자 설정을 바꾼 뒤 닫으면 다시 확인
  function moveBox(html) { let el = Q('k-move'); if (!el) { el = document.createElement('div'); el.id = 'k-move'; el.className = 'k-away'; el.setAttribute('role', 'dialog'); el.style.cssText = 'position:fixed;z-index:9999;border-color:var(--accent,#7dffa8);background:rgba(10,16,26,.97);max-height:92vh;overflow:auto'; document.body.appendChild(el); }
    el.innerHTML = html + '<div class="k-go" style="margin-top:10px"><button id="mv-close">닫기</button></div>'; Q('mv-close').onclick = moveClose; return el; }
  function movePayload() { const ls = {}; for (const k of MOVE_KEYS) { const v = store.get(k); if (v != null) ls[k] = v; }
    const set = {}; for (const it of (RTS.SETTINGS || []).flatMap(g => g.items)) if (!it.client && app.settings[it.id] !== undefined) set[it.id] = app.settings[it.id]; return JSON.stringify({ v: 1, build: RTS.BUILD, ls, set }); }
  function moveApply(P) { playSave(); const mine = play; for (const k of MOVE_KEYS) if (P.ls[k] != null) store.set(k, P.ls[k]); else if (k === 'save') store.del('save');
    Object.assign(app.settings, P.set || {}); app.saveSettings(); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} play = playLoad(); playLast = 0;
    // 놀이 시간은 두 기기 중 엄한 쪽: 받는 기기의 쉬는 시간·쓴 시간을 지우지 못하게
    if (mine.restUntil > play.restUntil) { play.restUntil = mine.restUntil; play.why = mine.why; } play.used = Math.max(play.used, mine.used); play.active = Math.max(play.active, mine.active); play.dayExt = mine.dayExt; for (const k of Object.keys(mine.log)) play.log[k] = Math.max(play.log[k] || 0, mine.log[k]); playSave(); }
  function moveOpen() { if (app.net) return; moveBox(`<b>기기 옮기기</b><p>지금 프로필(${esc(store.get('name') || '이름 없음')})의 하던 게임, 캠페인 진행·학습 기록과 이 기기의 놀이 시간을 다른 기기로 옮깁니다. 받는 기기는 그 기기의 지금 프로필이 바뀝니다. 두 기기 모두 켜 두고 같은 버전(${esc(RTS.BUILD)})이어야 합니다.</p>
      <div class="k-go"><button class="k-primary" id="mv-send">이 기기에서 보내기</button><button id="mv-recv">다른 기기에서 가져오기</button></div><p class="k-small">게임 중이었다면 먼저 '메뉴'로 나와 저장한 뒤 보내세요.</p>`);
    Q('mv-send').onclick = moveSend; Q('mv-recv').onclick = moveRecvAsk; }
  async function moveSend() { moveBox('<b>연결 준비 중…</b>'); let Peer; try { Peer = await peerLib(); } catch (e) { moveBox('<b>연결 서버에 닿지 않습니다</b><p>인터넷 연결을 확인하세요.</p>'); return; }
    const has = !!store.get('save'), tryCode = left => { const code = String(1000 + Math.floor(Math.random() * 9000)), peer = mv.peer = new Peer(PEER_PREFIX + MOVE_PRE + code, peerOpts());
      peer.on('open', () => moveBox(`<b>번호 ${code}</b><p>다른 기기에서 <b>기기 옮기기 → 다른 기기에서 가져오기</b>를 누르고 이 번호를 넣으세요.</p><p class="k-small">${has ? '하던 게임도 함께 옮깁니다. 옮긴 뒤 이 기기의 이어하기 저장은 지워집니다.' : '하던 게임은 없습니다. 캠페인 진행·학습 기록·놀이 시간만 옮깁니다.'}</p>`));
      peer.on('error', err => { if (err && err.type === 'unavailable-id' && left > 0) { try { peer.destroy(); } catch (e) {} tryCode(left - 1); } else moveBox('<b>연결하지 못했습니다</b><p>' + esc((err && err.type) || '알 수 없는 오류') + '</p>'); });
      peer.on('connection', conn => { if (mv.conn) { conn.close(); return; } mv.conn = conn;
        conn.on('data', m => { if (!m || typeof m !== 'object') return;
          if (m.t === 'mvHello') { if (m.build !== RTS.BUILD) { conn.send({ t: 'mvNo', build: RTS.BUILD }); moveBox(`<b>버전이 다릅니다</b><p>이 기기 ${esc(RTS.BUILD)}, 받는 기기 ${esc(m.build)}. 두 기기를 모두 새로고침한 뒤 다시 하세요.</p>`); return; }
            const s = movePayload(), n = Math.ceil(s.length / NET_CHUNK); for (let i = 0; i < n; i++) conn.send({ t: 'mvPart', i, n, s: s.slice(i * NET_CHUNK, (i + 1) * NET_CHUNK) }); moveBox('<b>보내는 중…</b>'); }
          if (m.t === 'mvOk') { if (has) { store.del('save'); $('k-resume').hidden = true; } moveBox('<b>옮겼습니다</b><p>다른 기기에서 이어 하세요.</p>'); setTimeout(() => { try { mv.peer && mv.peer.destroy(); } catch (e) {} }, 800); } }); }); };
    tryCode(4); }
  function moveRecvAsk() { moveBox(`<b>다른 기기에서 가져오기</b><p>보내는 기기에 뜬 4자리 번호를 넣으세요. 이 기기의 캠페인 진행·학습 기록·놀이 시간은 보내는 기기 것으로 바뀝니다.</p>
      <p><input id="mv-code" inputmode="numeric" maxlength="4" style="font-size:22px;width:6em;text-align:center"></p><div class="k-go"><button class="k-primary" id="mv-go">가져오기</button></div>`);
    Q('mv-go').onclick = () => { const code = (Q('mv-code').value || '').replace(/\D/g, ''); if (code.length === 4) moveRecv(code); }; }
  async function moveRecv(code) { moveBox('<b>연결 중…</b>'); let Peer; try { Peer = await peerLib(); } catch (e) { moveBox('<b>연결 서버에 닿지 않습니다</b><p>인터넷 연결을 확인하세요.</p>'); return; }
    const peer = mv.peer = new Peer(peerOpts()), parts = [];
    peer.on('error', err => moveBox(err && err.type === 'peer-unavailable' ? '<b>그 번호의 기기가 없습니다</b><p>보내는 기기 화면의 번호를 다시 확인하세요.</p>' : '<b>연결하지 못했습니다</b><p>' + esc((err && err.type) || '알 수 없는 오류') + '</p>'));
    peer.on('open', () => { const conn = mv.conn = peer.connect(PEER_PREFIX + MOVE_PRE + code, { reliable: true });
      conn.on('open', () => conn.send({ t: 'mvHello', build: RTS.BUILD }));
      conn.on('data', m => { if (!m || typeof m !== 'object') return;
        if (m.t === 'mvNo') { moveBox(`<b>버전이 다릅니다</b><p>보내는 기기 ${esc(m.build)}, 이 기기 ${esc(RTS.BUILD)}. 두 기기를 모두 새로고침한 뒤 다시 하세요.</p>`); return; }
        if (m.t !== 'mvPart') return; parts[m.i] = m.s; if (parts.filter(x => x != null).length < m.n) return;
        let P; try { P = JSON.parse(parts.join('')); } catch (e) { moveBox('<b>받은 기록이 깨졌습니다</b><p>다시 해 보세요.</p>'); return; }
        // 받기 전에 무엇이 무엇으로 바뀌는지 보여 주고 확인받는다. 바뀌기 전 기록은 이 기기에 자동 백업(프로필 창 → 백업에서 되살림)
        const desc = x => `「${x.name || '이름 없음'}」 · 빛 ${x.light} · 깬 미션 ${x.done}${x.save ? ' · 하던 게임 있음' : ''}`, inc = app.sync.summary(JSON.stringify({ ls: P.ls })), here = app.sync.summary(JSON.stringify({ ls: store.pack() }));
        moveBox(`<b>이 기기 기록이 바뀝니다</b><p>이 기기 지금 프로필 ${esc(desc(here))}<br>→ 받은 기록 ${esc(desc(inc))}</p><p class="k-small">바뀌기 전 기록은 이 기기에 자동으로 백업됩니다(프로필 창 → 백업에서 되살릴 수 있음, 하던 게임은 백업하지 않음). 이 기기의 다른 프로필은 그대로입니다.</p>
          <div class="k-go"><button class="k-primary" id="mv-yes">가져오기</button></div>`);
        Q('mv-yes').onclick = () => { store.backup('move', app.sync.devShort()); moveApply(P); conn.send({ t: 'mvOk' }); const save = store.get('save');
          moveBox(`<b>가져왔습니다</b><p>${save ? '하던 게임을 이어 합니다.' : '캠페인 진행·학습 기록·놀이 시간을 가져왔습니다.'}</p><p class="k-small">바뀌기 전 기록은 프로필 창 → 백업에 있습니다.</p>`); renderMenu();
          if (save) setTimeout(() => { moveClose(); unlock(); gameGate(() => { gameCount(); app.loadState(save); }); }, 900); }; }); }); }
  $('k-moveopen').onclick = moveOpen;
  // ── 보호자 설정 보내기(2026-11) ── 기기 옮기기와 같은 직접 연결로 보호자 묶음 설정만 복사한다(하던 게임·캠페인 기록은 건드리지 않음).
  //   두 기기 모두 보호자 잠금을 푼 설정 화면에서만 할 수 있다. (2026-12 PIN 폐지 — 보호자 확인은 계산 문제)
  const PS_PRE = 'ps', parentIds = () => ((RTS.SETTINGS || []).find(g => g.parent) || { items: [] }).items.map(x => x.id);
  function psPayload() { const set = {}; for (const id of parentIds()) if (app.settings[id] !== undefined) set[id] = app.settings[id]; return { t: 'psData', set }; }
  function psApply(m) { const ids = parentIds();
    for (const k of Object.keys(m.set || {})) if (ids.includes(k) && typeof m.set[k] === typeof app.settings[k]) app.settings[k] = m.set[k]; app.saveSettings(); gamesInfo(); }
  async function psSend() { moveBox('<b>연결 준비 중…</b>'); let Peer; try { Peer = await peerLib(); } catch (e) { moveBox('<b>연결 서버에 닿지 않습니다</b><p>인터넷 연결을 확인하세요.</p>'); return; }
    const tryCode = left => { const code = String(1000 + Math.floor(Math.random() * 9000)), peer = mv.peer = new Peer(PEER_PREFIX + PS_PRE + code, peerOpts());
      peer.on('open', () => moveBox(`<b>번호 ${code}</b><p>받을 기기에서 <b>설정 → 보호자 잠금 풀기 → 보호자 설정 받기</b>를 누르고 이 번호를 넣으세요.</p><p class="k-small">보내는 것: 놀이 시간·게임 횟수·학습 미션 설정. 하던 게임과 기록은 보내지 않습니다.</p>`));
      peer.on('error', err => { if (err && err.type === 'unavailable-id' && left > 0) { try { peer.destroy(); } catch (e) {} tryCode(left - 1); } else moveBox('<b>연결하지 못했습니다</b><p>' + esc((err && err.type) || '알 수 없는 오류') + '</p>'); });
      peer.on('connection', conn => { if (mv.conn) { conn.close(); return; } mv.conn = conn;
        conn.on('data', m => { if (!m || typeof m !== 'object') return; if (m.t === 'psHello') conn.send(psPayload());
          if (m.t === 'psOk') { moveBox('<b>보냈습니다</b><p>받는 기기에 보호자 설정이 적용됐습니다.</p>'); setTimeout(() => { try { mv.peer && mv.peer.destroy(); } catch (e) {} }, 800); } }); }); };
    tryCode(4); }
  function psRecvAsk() { moveBox(`<b>보호자 설정 받기</b><p>보내는 기기에 뜬 4자리 번호를 넣으세요. 이 기기의 보호자 설정이 보내는 기기 것으로 바뀝니다.</p>
      <p><input id="ps-code" inputmode="numeric" maxlength="4" style="font-size:22px;width:6em;text-align:center"></p><div class="k-go"><button class="k-primary" id="ps-go">받기</button></div>`);
    Q('ps-go').onclick = () => { const code = (Q('ps-code').value || '').replace(/\D/g, ''); if (code.length === 4) psRecv(code); }; }
  async function psRecv(code) { moveBox('<b>연결 중…</b>'); let Peer; try { Peer = await peerLib(); } catch (e) { moveBox('<b>연결 서버에 닿지 않습니다</b><p>인터넷 연결을 확인하세요.</p>'); return; }
    const peer = mv.peer = new Peer(peerOpts());
    peer.on('error', err => moveBox(err && err.type === 'peer-unavailable' ? '<b>그 번호의 기기가 없습니다</b><p>보내는 기기 화면의 번호를 다시 확인하세요.</p>' : '<b>연결하지 못했습니다</b><p>' + esc((err && err.type) || '알 수 없는 오류') + '</p>'));
    peer.on('open', () => { const conn = mv.conn = peer.connect(PEER_PREFIX + PS_PRE + code, { reliable: true });
      conn.on('open', () => conn.send({ t: 'psHello' }));
      conn.on('data', m => { if (!m || m.t !== 'psData') return; psApply(m); conn.send({ t: 'psOk' }); moveBox(`<b>받았습니다</b><p>보호자 설정을 적용했습니다.</p>`); if (app.setOpen) renderSettings(); }); }); }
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
  // ── 성능 기록(perflog.js): 게임마다 계산(RTS.step)·그리기(R.draw)·그 밖 시간을 모아 이 기기 기록에 쌓는다. 권고는 설정 → 성능 기록 ──
  const PERF = RTS.PERF; PERF.simAcc = 0; let perfT = null, perfU = -1;
  if (!RTS.step.__perf) { const st0 = RTS.step; RTS.step = function () { const t0 = performance.now(); try { return st0.apply(this, arguments); } finally { PERF.simAcc += performance.now() - t0; } }; RTS.step.__perf = true; }
  const perfSet = () => Object.fromEntries(PERF.SET_KEYS.map(k => [k, app.settings[k] !== false && (k !== 'lowSpec' || !!app.settings.lowSpec)]));
  const perfList = () => { try { return JSON.parse(store.get('perf') || '[]'); } catch (e) { return []; } };
  function perfStart(G) { const U = R.ucache; perfT = PERF.Tracker({ ver: RTS.BUILD, set: perfSet(), what: G.camp ? '캠페인 ' + G.camp.id : app.net ? (G.coop ? '둘이 협동' : '둘이 대전') : '혼자 하기', map: G.mapId, duo: !!app.net, dev: PERF.device(), gfx: app.settings.gfx, auto: !!app.settings.gfxAuto, canvas: view.width + '×' + view.height, netType: (navigator.connection && navigator.connection.effectiveType) || '', diff: G.camp ? '' : app.cfg.difficulty, faction: G.teams[app.team] ? G.teams[app.team].faction : '', seed: G.seed, econ: (c => `뉴스 ${c.newsEvery} 변동 ${c.volatility} 배당 ${c.divRate} 인수 ${c.control} 타격 ${c.warScale} 함락 ${c.hqScale}`)(RTS.cfg(G)) });
    perfT.G = G; perfT.setKey = JSON.stringify(perfT.info.set); perfT.h0 = U.hits; perfT.m0 = U.miss; perfT.lt0 = longT.slice(); perfT.e0 = errN; perfT.entsMax = 0; perfT.fxMax = 0; perfU = -1; }
  // 자동 감지: 게임 중 20초마다 프레임을 보고 낮으면 한 단계 내린다(올리기는 판이 끝난 뒤). 지형을 굽는 동안과 판 시작 10초는 세지 않는다
  let gw = { G: null, skip: 0, ms: 0, n: 0, sim: 0, draw: 0 }, work = null, autoMs = 0, missPrev = 0, longT = [0, 0], errN = 0, errLast = '';
  try { if (typeof PerformanceObserver !== 'undefined') new PerformanceObserver(l => { for (const e of l.getEntries()) { longT[0]++; longT[1] += Math.round(e.duration); } }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  function gfxAuto(stat, when) { if (!app.settings.gfxAuto) return; const r = RTS.gfxAutoStep(app.settings, stat, when); if (!r) return; const down = r.gfx < app.settings.gfx; Object.assign(app.settings, r); RTS.gfxApply(app.settings); app.saveSettings();
    notice(`${down ? '프레임이 낮아' : '여유가 있어'} 그래픽을 ${r.gfx}단계로 ${down ? '낮췄습니다' : '올렸습니다'}(자동 감지)`, 'ok', 6000); }
  function gfxWatch(G, gap, sim, draw) { if (gw.G !== G) gw = { G, skip: 10000, ms: 0, n: 0, sim: 0, draw: 0 }; if (gap > 1000 || (R.terrainState && R.terrainState().busy)) return; if (gw.skip > 0) { gw.skip -= gap; return; }
    gw.ms += gap; gw.n++; gw.sim += sim; gw.draw += draw; if (gw.ms < 20000) return; const simAvg = gw.sim / gw.n, stat = { fps: gw.n / gw.ms * 1000, simBound: simAvg >= 8 && simAvg > gw.draw / gw.n }; gw.ms = gw.n = gw.sim = gw.draw = 0; gfxAuto(stat, 'live'); }
  function perfCommit(keepGfx) { const T = perfT; perfT = null; if (!T) return; const U = R.ucache, h = U.hits - T.h0, m = U.miss - T.m0; T.cache = { hit: h + m ? Math.round(h / (h + m) * 1000) / 1000 : 1, mb: Math.round(U.px * 4 / 1e6) };
    if (R.gl === false && app.settings.gl !== false && !app.settings.lowSpec) T.note('WebGL 꺼짐'); const rec = T.record({ entsMax: T.entsMax, fxMax: T.fxMax, heap: T.heap || 0, longTasks: [longT[0] - T.lt0[0], longT[1] - T.lt0[1]], errs: errN - T.e0, errLast: errN > T.e0 ? errLast : '' }); if (!rec) return;
    const L = perfList(); L.push(rec); while (L.length > PERF.GAMES) L.shift(); store.set('perf', JSON.stringify(L)); if (app.net) setTimeout(perfPeerSend, 500); // 둘이 하기: 판이 끝나면 상대 기기에 보고서를 보낸다
    if (app.devOnline) perfUpload(); if (!keepGfx) gfxAuto({ fps: rec.fps, fpsLow: rec.fpsLow, simBound: rec.sim[1] >= 10 && rec.sim[1] > rec.draw[1] }, 'end');
    const adv = PERF.advise(PERF.merge(PERF.pick(L, perfSet(), RTS.BUILD)), perfSet()).filter(a => a.kind === 'set' || a.kind === 'dev' || a.kind === 'tip'), seen = store.get('perfSeen') || '', ids = adv.map(a => a.id).join(',');
    if (adv.length && ids !== seen) { store.set('perfSeen', ids); setTimeout(() => notice('성능 권고가 있습니다 · 설정 → 성능 기록에서 확인하세요', 'ok', 9000), 1500); } }
  function perfFrame(G, gap, sim, draw, loopMs) { const last = work, miss = R.ucache.miss; work = { sim, draw, loop: loopMs, auto: autoMs, terrain: R.terrainSlice || 0, miss: miss - missPrev }; autoMs = 0; R.terrainSlice = 0; missPrev = miss;
    if (perfT && (perfT.G !== G || app.demo || G.over)) perfCommit(); if (app.demo || G.over || app.paused || app.setOpen || document.visibilityState !== 'visible') { work = null; return; }
    if (!perfT) perfStart(G); if (app.frame % 60 === 0 && JSON.stringify(perfSet()) !== perfT.setKey) { perfCommit(true); perfStart(G); } // 화면 설정을 바꾸면 새 기록으로
    if (app.frame % 30 === 0 || perfU < 0) { let n = 0; for (const e of G.ents) if (!e.dead && e.team >= 0 && RTS.defOf(e).kind === 'unit') n++; perfU = n; }
    if (app.frame % 120 === 0) { perfT.entsMax = Math.max(perfT.entsMax, G.ents.length); perfT.fxMax = Math.max(perfT.fxMax, (R.fx || []).length); const m = performance.memory; if (m) perfT.heap = Math.max(perfT.heap || 0, Math.round(m.usedJSHeapSize / 1e6)); }
    perfT.frame(gap, sim, draw, perfU, !!(app.net && app.net.waitMs > 0), loopMs, last); gfxWatch(G, gap, sim, draw); }
  app.perfCommit = perfCommit;
  function perfHTML() { const L = perfList(), set = perfSet(), m = PERF.merge(PERF.pick(L, set, RTS.BUILD)), adv = PERF.advise(m, set), tag = { ok: '좋음', set: '설정', tip: '할 일', dev: '개발', wait: '모으는 중' };
    const rows = L.slice(-5).reverse().map(r => `<tr><td>${new Date(r.at).toLocaleDateString(RTS.LOCALE, { month: 'numeric', day: 'numeric' })} ${new Date(r.at).toLocaleTimeString(RTS.LOCALE, { hour: '2-digit', minute: '2-digit' })}</td><td>${esc(r.what || '')}</td><td>${r.min}분</td><td>${r.fps}<small>/${r.fpsLow}</small></td><td>${r.sim[1]}</td><td>${r.draw[1]}</td><td>${r.unitsMax}</td></tr>`).join('');
    return `<section id="s-perf"${devOn() ? ' class="s-parent"' : ''}><details${app.perfOpen ? ' open' : ''}><summary>성능 기록${devOn() ? ' · 개발자' : ''}</summary><p class="s-note">개발자 기기가 접속해 있으면 판 기록(기기·프로필 이름 포함)을 자동으로 보냅니다. 게임마다 이 기기에서 얼마나 부드럽게 돌았는지 모아 권고를 만듭니다. 지금 버전(${esc(RTS.BUILD)})·지금 화면 설정과 같은 최근 ${PERF.RECENT}판을 합칩니다. '자동 감지'를 끈 경우에는 권고의 <b>적용</b>을 누를 수 있습니다. <b>보고서 보내기</b>로 카카오톡·Claude 앱 등에 보내 개발자(Claude)에게 붙여 넣으세요. 둘이 하기로 연결된 기기끼리는 보고서를 서로 주고받아, 어느 기기에서 보내도 두 기기 보고서가 함께 갑니다.</p>`
      + (m ? `<p class="s-note">묶은 기록 ${m.games}판 ${m.min}분 · 평균 <b>${m.fps}fps</b> · 느린 순간(하위 10%) ${m.fpsLow}fps · 계산 ${m.sim90}ms · 그리기 ${m.draw90}ms(상위 10%, 60fps 예산 16.7ms)</p>` : '')
      + adv.map((a, i) => `<div class="s-row"><label><b>[${tag[a.kind]}] ${esc(a.text)}</b><small>${esc(a.why)}</small></label>${a.set && !app.settings.gfxAuto ? `<button data-perf="${i}">적용</button>` : ''}</div>`).join('')
      + (rows ? `<table class="k-small" style="width:100%;margin:6px 0;text-align:right"><tr><th style="text-align:left">시각</th><th>방식</th><th>시간</th><th>fps/하위</th><th>계산</th><th>그리기</th><th>유닛</th></tr>${rows}</table>` : '<p class="s-note">아직 기록이 없습니다. 30초 이상 한 게임부터 남습니다.</p>')
      + perfPeerHTML()
      + `<div class="s-row"><label>보고서 메모(선택)<small>언제·어디서 느렸는지 적으면 분석에 도움이 됩니다.</small></label><input id="s-perfmemo" type="text" maxlength="300" placeholder="예: 최종장 보스 나올 때 끊김" style="flex:1;min-width:10em"></div>`
      + `<div class="k-go"><button id="s-perfshare">보고서 보내기</button><button id="s-perfclear">기록 지우기</button></div></details></section>`; }
  // ── 보고서 보내기·주고받기: 둘이 하기로 연결되면 두 기기가 서로 성능 보고서를 보낸다(대기실 연결 때, 대전 판이 끝날 때). 받은 보고서는 kjh-rts:perfPeer(기기마다 최신 1개, 최대 6기기).
  //    '보고서 보내기'는 이 기기 보고서 + 받은 보고서를 안드로이드 공유 창(카카오톡·Claude 앱 등)으로 보낸다. 공유 창이 없으면 복사한다.
  const PEER_MAX = 4000; // 한 메시지 글자 수(PeerJS JSON 메시지 16,300바이트 제한, 한글 3바이트)
  const perfPeers = () => { try { const a = JSON.parse(store.get('perfPeer') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const perfMine = () => PERF.report(perfList(), perfSet(), RTS.BUILD, PERF.device());
  // ── 자동 전송(2026-12-21): 개발자 기기가 접속 중일 때 아직 안 보낸 판 기록을 서버로(한 번에 5건) ──
  let upBusy = false;
  async function perfUpload() { if (upBusy || devOn()) return; const from = +store.get('perfUp') || 0, send = perfList().filter(r => r.at > from).slice(0, 5); if (!send.length) return; upBusy = true;
    try { const r = await app.svc.perfUp(send.map(x => Object.assign({ name: (store.get('name') || '') + ' · ' + app.sync.devName() }, x))); if (r.status === 'ok' && !r.offline) store.set('perfUp', String(send[send.length - 1].at)); } finally { upBusy = false; } }
  let srvPerf = []; // 개발자 모드: 서버에서 받은 자동 기록
  async function perfFetch() { const r = await app.svc.adminPerf(adminPw); if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; notice(adminErr(r), 'warn'); return false; } srvPerf = r.list || []; store.set('perfSrvSeen', String(r.now || Date.now())); perfNew = 0; return true; }
  function perfPeerSend() { if (!app.net || !app.net.conn || !app.net.conn.open || !perfList().length) return; const d = PERF.device();
    netSend({ t: 'perf', name: myName(), dev: d.model || '', ver: RTS.BUILD, at: Date.now(), text: perfMine().slice(0, PEER_MAX) }); }
  function perfPeerRecv(m) { const r = { name: String(m.name || '상대').slice(0, 12), dev: String(m.dev || '').slice(0, 40), ver: String(m.ver || '').slice(0, 12), at: +m.at || Date.now(), got: Date.now(), text: String(m.text || '').slice(0, PEER_MAX) };
    if (!r.text) return; const L = perfPeers().filter(x => !(x.dev === r.dev && x.name === r.name)); L.push(r); while (L.length > 6) L.shift(); store.set('perfPeer', JSON.stringify(L));
    if (app.setOpen) renderSettings(); }
  function perfPeerHTML() { const L = perfPeers(); if (!L.length) return '<p class="s-note">다른 기기 보고서: 아직 없습니다. 둘이 하기로 연결하면 서로 주고받습니다.</p>';
    return `<p class="s-note">받은 다른 기기 보고서(보고서 보내기에 함께 들어갑니다): ` + L.slice().reverse().map(r => `<b>${esc(r.name)}</b> ${esc(r.dev || '?')} · ${new Date(r.got).toLocaleString(RTS.LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`).join(' / ') + `</p>`; }
  function perfShare(memo) { const L = perfPeers(), d = PERF.device(), parts = [`[이 기기 · ${myName()} · ${d.model || '?'}]` + (memo ? `\n메모: ${memo}` : '') + '\n' + perfMine()];
    for (const r of L.slice().reverse()) parts.push(`[받은 보고서 · ${r.name} · ${r.dev || '?'} · 받은 시각 ${new Date(r.got).toLocaleString(RTS.LOCALE)}]\n${r.text}`);
    const text = parts.join('\n\n────────\n\n'), copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => notice('보고서를 복사했습니다', 'ok'), () => notice('보내지 못했습니다. 화면을 찍어 주세요', 'warn'));
    if (navigator.share) return navigator.share({ title: '엑스 커맨더 성능 보고서', text }).catch(e => { if (e && e.name !== 'AbortError') return copy(); });
    return copy(); }
  function perfBind(el) { const L = perfList(), set = perfSet(), adv = PERF.advise(PERF.merge(PERF.pick(L, set, RTS.BUILD)), set), gfx = allItems().find(x => x.id === 'gfx');
    el.querySelectorAll('[data-perf]').forEach(b => b.onclick = () => { const a = adv[+b.dataset.perf].set; setValue(gfx, a.depth === false || a.liveParts === false ? 1 : a.lowSpec ? 2 : 3); notice('적용했습니다. 다음 게임부터 새 설정으로 기록합니다', 'ok'); renderSettings(); });
    const dt = el.querySelector('#s-perf details'); if (dt) dt.ontoggle = () => { app.perfOpen = dt.open; };
    const sh = el.querySelector('#s-perfshare'); if (sh) sh.onclick = () => { const mi = el.querySelector('#s-perfmemo'); perfShare(mi ? mi.value.trim() : ''); };
    const cl = el.querySelector('#s-perfclear'); if (cl) cl.onclick = () => { store.del('perf'); store.del('perfSeen'); renderSettings(); }; }
  // ── 개발자 모드 → 📋 성능 보고서(2026-12): 종합·한 판 기록·받은 기록을 목록으로 보고, 하나씩 또는 골라서 한꺼번에 Claude 앱 등으로 보낸다 ──
  //    브라우저는 Claude에 직접 올릴 수 없어 안드로이드 공유 창(navigator.share)을 쓴다. 긴 묶음은 .txt 파일로 공유(받는 앱이 글을 자르지 않게), 공유 창이 없으면 복사.
  //    보낸 표시는 kjh-rts:perfSent { 키: 보낸 시각 }(최대 80개). 키: 한 판 'g'+기록 시각, 받은 기록 'p'+이름+기기+받은 시각
  const perfSent = () => { try { return JSON.parse(store.get('perfSent') || '{}') || {}; } catch (e) { return {}; } };
  function perfMark(keys) { const S = perfSent(), now = Date.now(); for (const k of keys) if (k) S[k] = now; const E = Object.entries(S).sort((a, b) => a[1] - b[1]); while (E.length > 80) E.shift(); store.set('perfSent', JSON.stringify(Object.fromEntries(E))); }
  function perfItems() { const d = PERF.device(), me = `${myName()} · ${d.model || '?'}`, out = [], L = perfList();
    if (L.length) out.push({ key: '', kind: '종합', title: `이 기기 종합 · ${me}`, sub: `지금 버전·설정과 같은 최근 ${PERF.RECENT}판 묶음 + 권고`, text: perfMine() });
    for (const r of L.slice().reverse()) out.push({ key: 'g' + r.at, kind: '한 판', title: `${new Date(r.at).toLocaleString(RTS.LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${r.what || '?'} · ${r.min}분`,
      sub: `${r.fps}fps(하위 ${r.fpsLow}) · 계산 ${r.sim[1]} · 그리기 ${r.draw[1]}ms · 유닛 최대 ${r.unitsMax}${r.ver !== RTS.BUILD ? ` · 예전 버전 ${r.ver}` : ''}`, text: `[이 기기 · ${me}]\n` + PERF.one(r, RTS.BUILD) });
    for (const x of srvPerf) out.push({ key: 's' + x.dev + x.at, kind: '자동 수신', title: `${x.r.name || x.dev} · ${new Date(x.at).toLocaleString(RTS.LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`, sub: `${(x.r.dev || {}).model || '?'} · ${x.r.what || '?'} · ${x.r.fps}fps(하위 ${x.r.fpsLow}) · 버전 ${x.r.ver}`, text: `[자동 수신 · ${x.r.name || x.dev}]\n` + PERF.one(x.r, RTS.BUILD) });
    for (const r of perfPeers().slice().reverse()) out.push({ key: 'p' + r.name + r.dev + r.got, kind: '받은 기록', title: `${r.name} · ${r.dev || '?'}`, sub: `둘이 하기로 받음 · ${new Date(r.got).toLocaleString(RTS.LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · 버전 ${r.ver || '?'}`, text: `[받은 보고서 · ${r.name} · ${r.dev || '?'}]\n${r.text}` });
    return out; }
  function perfSend(title, text, keys, after) { const stamp = new Date(), p2 = n => String(n).padStart(2, '0'), fname = `엑스커맨더-성능보고서-${String(stamp.getFullYear()).slice(2)}${p2(stamp.getMonth() + 1)}${p2(stamp.getDate())}-${p2(stamp.getHours())}${p2(stamp.getMinutes())}.txt`;
    const done = how => { perfMark(keys); notice(how, 'ok'); if (after) after(); };
    const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => done('복사했습니다. Claude에 붙여 넣으세요'), () => notice('보내지 못했습니다. 파일 저장을 쓰세요', 'warn'));
    let file = null; try { if (text.length > 3000 && typeof File !== 'undefined') file = new File([text], fname, { type: 'text/plain' }); } catch (e) { file = null; }
    if (navigator.share) { const data = file && navigator.canShare && navigator.canShare({ files: [file] }) ? { title, text: `${title} (첨부 파일)`, files: [file] } : { title, text };
      return navigator.share(data).then(() => done('보냈습니다'), e => { if (!e || e.name !== 'AbortError') return copy(); }); }
    return copy(); }
  function perfSave(text) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.href = u; a.download = '엑스커맨더-성능보고서.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); }
  function perfListOpen() { const old = document.querySelector('.k-plist'); if (old) old.remove();
    const box = document.createElement('div'); box.className = 'k-dev k-plist'; $('k-start').appendChild(box); const pick = new Set(); let first = true;
    const draw = () => { const items = perfItems(), S = perfSent(), mi0 = box.querySelector('.pl-memo'), keep = mi0 ? mi0.value : ''; if (first) { first = false; for (const it of items) if (it.key && !S[it.key]) pick.add(it.key); }
      const sentTxt = k => S[k] ? `<span class="pl-sent">보냄 ${new Date(S[k]).toLocaleString(RTS.LOCALE, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>` : '';
      const n = items.filter(it => pick.has(it.key || 'sum')).length;
      box.innerHTML = `<div class="k-devbox pl-box"><h3>📋 성능 보고서 (${items.length}건)</h3>
        <p class="pl-note">항목의 <b>보내기</b> → 공유 창에서 <b>Claude</b>를 고르세요. 여러 건은 골라서 <b>한꺼번에 보내기</b>(긴 글은 .txt 파일로 갑니다). Claude에게 "분석해서 업데이트해"라고 하면 됩니다.</p>
        ${items.length ? items.map((it, i) => `<div class="pl-row"><label class="pl-chk"><input type="checkbox" data-pk="${i}" ${pick.has(it.key || 'sum') ? 'checked' : ''}></label>
          <div class="pl-main"><b><span class="pl-kind">${esc(it.kind)}</span> ${esc(it.title)}</b><small>${esc(it.sub)}</small>${it.key ? sentTxt(it.key) : ''}<pre class="pl-text" data-pt="${i}" hidden>${esc(it.text)}</pre></div>
          <div class="pl-act"><button data-pv="${i}">보기</button><button class="k-primary" data-ps="${i}">보내기</button></div></div>`).join('')
        : '<p class="pl-note">아직 기록이 없습니다. 30초 이상 한 게임부터 남습니다.</p>'}
        <input class="pl-memo" type="text" maxlength="300" placeholder="메모(선택) 예: 아들 A7 Lite, 최종장에서 끊김">
        <div class="k-go pl-go"><button data-pa="srv">서버에서 받기 (자동 전송분)</button></div>
        <div class="k-go pl-go"><button data-pa="new">안 보낸 것만</button><button data-pa="all">전체</button><button data-pa="none">선택 해제</button></div>
        <div class="k-go pl-go"><button class="k-primary" data-pa="send" ${n ? '' : 'disabled'}>한꺼번에 보내기 (${n})</button><button data-pa="save" ${n ? '' : 'disabled'}>파일 저장</button><button data-pa="close">닫기</button></div></div>`;
      const memo = () => { const m = box.querySelector('.pl-memo'); return m ? m.value.trim() : ''; };
      box.querySelector('.pl-memo').value = keep;
      box.querySelectorAll('[data-pk]').forEach(c => c.onchange = () => { const k = items[+c.dataset.pk].key || 'sum'; if (c.checked) pick.add(k); else pick.delete(k); const m = memo(); draw(); box.querySelector('.pl-memo').value = m; });
      box.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => { const t = box.querySelector(`[data-pt="${b.dataset.pv}"]`); t.hidden = !t.hidden; b.textContent = t.hidden ? '보기' : '접기'; });
      box.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { const it = items[+b.dataset.ps], m = memo(); perfSend('엑스 커맨더 성능 보고서', (m ? `메모: ${m}\n` : '') + it.text, [it.key], draw); });
      const chosen = () => items.filter(it => pick.has(it.key || 'sum')), bundle = () => { const m = memo(); return PERF.bundle(chosen(), `보낸 기기: ${myName()} · ${PERF.device().model || '?'} · 지금 버전 ${RTS.BUILD}${m ? `\n메모: ${m}` : ''}`); };
      box.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => { const a = b.dataset.pa, m = memo();
        if (a === 'close') return box.remove();
        if (a === 'srv') return adminAsk(async () => { if (await perfFetch()) { for (const x of srvPerf) { const k = 's' + x.dev + x.at; if (!perfSent()[k]) pick.add(k); } draw(); notice(`자동 전송 기록 ${srvPerf.length}건`, 'ok'); renderMenu(); } });
        if (a === 'send') return perfSend('엑스 커맨더 성능 보고서 묶음', bundle(), chosen().map(it => it.key), draw);
        if (a === 'save') { perfSave(bundle()); perfMark(chosen().map(it => it.key)); return draw(); }
        pick.clear(); if (a === 'all') items.forEach(it => pick.add(it.key || 'sum')); if (a === 'new') items.forEach(it => { if (it.key && !S[it.key]) pick.add(it.key); }); draw(); box.querySelector('.pl-memo').value = m; }); };
    draw(); }
  let lastT = performance.now(), acc = 0, raf = 0, alive = true; const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(now) { if (!alive) return; const L0 = performance.now(); raf = requestAnimationFrame(loop); if (now - lastT > 3000 && app.net && app.net.match && document.visibilityState === 'visible') { nlog('화면이 ' + ((now - lastT) / 1000).toFixed(1) + '초 동안 멈춤(기기가 바쁘거나 잠들었음)'); app.net.lastRx = Math.max(app.net.lastRx || 0, performance.now()); } /* 내 기기가 멈췄던 것이다. 그동안 쌓인 메시지를 처리할 시간을 주고, 상대가 응답 없다고 판단하지 않는다 */ const gapRaw = now - lastT, dt = Math.min(250, now - lastT); lastT = now; app.frame++; diagBeat(); if (app.frame % 3600 === 0) { const s0 = performance.now(); autoSave(); autoMs = performance.now() - s0; } if (app.sp && app.sp.shown() && (!app.G || app.demo)) return; /* 특별 작전 화면이 덮고 있으면 뒤의 메뉴 배경 전투는 계산·그리기를 쉰다 */ const G = app.G; if (!G) return;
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
  const errRec = (msg, src, stack) => { errN++; errLast = String(msg || '').slice(0, 120) + (src ? ' (' + src + ')' : ''); const r = { at: Date.now(), msg: String(msg || '알 수 없는 오류').slice(0, 160), src: src || '', stack: String(stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 400), game: app.G && !app.demo ? diagWhat() : '' }; store.set('lastErr', JSON.stringify(r)); if (app.net) nlog('코드 오류: ' + r.msg + (r.src ? ' (' + r.src + ')' : '')); try { notice('오류: ' + r.msg + (r.src ? ' (' + r.src + ')' : ''), 'warn'); } catch (e) {} };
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
