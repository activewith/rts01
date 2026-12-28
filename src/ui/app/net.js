// net.js — 둘이 하기 연결: 방 만들기·참가, WebRTC(PeerJS) 메시지, 시작, 끊김과 재접속.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'net')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('net', function (UI) {
  const {
    $, store, nlog, nlogAgo, app, cam, renderMenu, clampCam, fogWarn, showGame, notice, togglePause, updateSpeed, showNetLog, renderNet, chatAdd, renderChat, voiceReset,
    onCall
  } = UI;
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
  function netClose(bye) { const N = app.net; if (!N) return; nlog('둘이 하기 닫음' + (bye ? '(상대에게 알림)' : '')); voiceReset(); app.net = null; netLockFree(N); UI.chat.list = []; $('k-chatbox').hidden = true; renderChat(); $('k-netchat').hidden = true; try { if (bye && N.conn && N.conn.open) N.conn.send({ t: 'bye' }); } catch (e) {} setTimeout(() => { try { N.conn && N.conn.close(); } catch (e) {} try { N.peer && N.peer.destroy(); } catch (e) {} }, 150); $('k-wait').hidden = true; awayHide(); $('k-net').hidden = true; }
  function netSend(m) { const N = app.net; if (N && N.conn && N.conn.open) N.conn.send(m); }
  function netStatus(text, bad) { if (!app.net) return; app.net.status = text; app.net.bad = !!bad; renderNet(); }
  function netFail(err) { const N = app.net; if (!N) return; const ty = err && err.type; nlog('연결 실패: ' + (ty || (err && err.message) || '?'));
    const msg = ty === 'peer-unavailable' ? '그 번호의 방이 없습니다. 방장 화면의 번호를 다시 확인하세요.' : ty === 'network' || ty === 'server-error' || ty === 'socket-error' || (err && err.message === 'load') ? '연결 서버에 닿지 않습니다. 인터넷 연결을 확인하세요.' : ty === 'browser-incompatible' ? '이 브라우저는 기기 간 연결을 지원하지 않습니다. Chrome을 쓰세요.' : '연결 오류: ' + (ty || (err && err.message) || '알 수 없음');
    if (N.match) { renderAway(); return; } if (N.stage === 'rejoin') { netStatus(msg, true); return; } if (N.L && app.G && !app.G.over) netLost(); else { N.stage = N.role === 'host' && N.stage === 'lobby' ? 'host' : N.stage; netStatus(msg, true); } }
  function wireConn(conn) { const N = app.net; N.conn = conn;
    conn.on('open', () => { if (app.net !== N) return; nlog('연결 열림(대기실) · ' + (conn.peer || '')); N.stage = 'lobby'; N.status = ''; if (N.role === 'guest') conn.send({ t: 'hello', name: myName(), build: RTS.BUILD, left: UI.gamesLeftNum() }); else sendLobby(); renderNet(); setTimeout(UI.perfPeerSend, 1500); });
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
    const camp = N.mode === 'camp' && N.campId && RTS.campDef(N.campId) ? { id: N.campId, level: UI.campLv(RTS.campDef(N.campId), N.campLv || 'normal') } : null;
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
    if (m.t === 'perf') { UI.perfPeerRecv(m); return; } // 상대 기기 성능 보고서
    if (m.t === 'chat') { chatAdd(false, UI.peerName(), String(m.text || '').slice(0, 80)); return; }
    if (m.t === 'voice') { notice(m.on ? UI.peerName() + ' 님이 마이크를 켰습니다' + (UI.voice.stream ? '' : ' · 음성 켜기로 내 마이크도 켤 수 있습니다') : UI.peerName() + ' 님이 마이크를 껐습니다', 'ok'); return; }
    if (m.t === 'bye') { nlog('상대가 나감(bye)'); if (N.match && app.G && !app.G.over) netAway('상대가 대전 화면을 나갔습니다'); else { N.conn = null; N.stage = N.role === 'host' ? 'host' : 'choose'; netStatus('상대가 나갔습니다.', true); } } }
  function netBegin() { const N = app.net; if (UI.timeUp()) { UI.startRest(UI.timeUp()); return; } if (!UI.gamesLeftNum()) { UI.gamesBlock(() => netBegin()); return; } if (N.peerLeft === 0) { notice('상대 기기의 오늘 놀이 횟수가 끝났습니다. 상대 기기에서 부모님 미션으로 풀어야 합니다', 'warn'); return; } const lb = lobbyOf(); if (lb.camp) { const o = RTS.campGameOpts(lb.camp.id, lb.camp.level, 1 + Math.floor(Math.random() * 99999), app.settings, UI.campLoad().carry, { duo: true, chal: UI.chalNow(UI.campLoad()), factions: lb.factions, names: lb.names }); netSend({ t: 'start', opts: o }); netStart(o, 0); return; }
    const opts = RTS.netGameOpts({ map: lb.map, seed: 1 + Math.floor(Math.random() * 99999), settings: RTS.econSettings(app.settings, lb.camp ? 'std' : 'random'), factions: lb.factions, names: lb.names, hc: lb.hc, coop: lb.coop, duel: lb.duel, enemy: lb.enemy, boost: lb.boost, level: lb.level });
    netSend({ t: 'start', opts }); netStart(opts, 0); }
  function netStart(opts, team) { const N = app.net, o = JSON.parse(JSON.stringify(opts)); // 두 기기가 똑같은 값으로 만들도록 방장도 같은 직렬화를 거친다
    app.demo = false; app.team = team; app.speed = 1; app.paused = false; N.waitMs = 0;
    awayHide(); N.away = null; N.L = RTS.Lockstep({ team, send: netSend, onDesync }); N.match = true; N.team = team; N.lastRx = performance.now(); N.other = N.conn && N.conn.peer; netLockHold(N); saveResume(); nlog(`대전 시작 · ${N.role === 'host' ? '방장' : '참가'} · 방 ${N.code} · ${o.camp ? (RTS.campDef(o.camp.id) || {}).title || o.camp.id : o.coop ? '협동' : o.duel ? '1:1' : '서로 대전'} · 버전 ${RTS.BUILD} · ${app.settings.lowSpec ? '저사양' : '일반'} 화면`);
    for (const m of N.early || []) N.L.receive(m); N.early = null; UI.gameCount(); if (N.role === 'guest') netSend({ t: 'games', left: UI.gamesLeftNum() }); // 둘이 하기 판도 기기마다 센다

    $('k-net').hidden = true; $('k-again').hidden = true; netSend({ t: 'loading' }); N.loadSent = true; const NG = RTS.createGame(o); showGame(NG); fogWarn(NG); notice(o.camp ? `캠페인 시작: ${RTS.campDef(o.camp.id).title}. 동료 ${o.players[1 - team].name}와 함께` : o.coop ? `협동 시작. 동료 ${o.players[1 - team].name}와 함께 ${o.players[2].name}을 무찌르세요` : team === 0 ? '대전 시작. 상대: ' + o.players[1].name : '대전 시작. 상대: ' + o.players[0].name, 'ok'); }
  // ── 둘이 대전 재접속 ─────────────────────────────────
  // 한쪽 기기가 나가거나 연결이 끊기면, 남은 기기는 게임을 멈춘 채 기다린다(대전 중단으로 끝내지 않는다).
  // 나간 기기는 시작 화면의 '대전 다시 접속'으로 남은 기기의 peer에 다시 연결한다(방장이 나갔어도 같은 방식).
  // 남은 기기는 턴 경계에서 게임 상태를 보내고, 두 기기 모두 그 상태를 복원해 새 Lockstep으로 이어 간다.
  // 둘 다 화면에 남아 있는데 연결만 끊긴 경우에는 1번(참가자) 기기가 몇 초마다 다시 연결을 시도한다.
  const RESUME_MS = 30 * 60 * 1000;
  function saveResume() { const N = app.net; if (!N || !N.match || !N.conn) return; N.other = N.conn.peer;
    store.set('netResume', JSON.stringify({ code: N.code, team: N.team, role: N.role, other: N.other, build: RTS.BUILD, at: Date.now(), peerName: UI.peerName() })); }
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
    notice(UI.peerName() + ' 님이 다시 접속했습니다. 이어서 진행합니다', 'ok'); saveResume(); }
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
      el.innerHTML = `<b>${esc(UI.peerName())} 님과 연결이 끊겼습니다</b><p>${esc(N.away.why || '')}</p><p>${N.resync ? '다시 연결하는 중…' : `상대가 시작 화면의 <b>대전 다시 접속</b>을 누르면 지금 상태에서 이어서 합니다.${N.team === 1 ? ' 이 기기도 몇 초마다 다시 연결을 시도합니다.' : ''}`}</p><p class="k-small">기다린 시간 <span id="k-awayt">${t}</span>${N.peer ? '' : ' · 연결 서버에 다시 붙는 중'}</p><div class="k-go"><button id="k-awaylog">연결 기록</button><button id="k-awayquit">대전 끝내기</button></div>`;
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
  async function netRejoin(rec, ok) { if (!ok && !app.net) { UI.gameGate(() => { UI.gameCount(); netRejoin(rec, true); }); return; } // 이어하기처럼: 열린 회차가 없으면 1회를 쓴다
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
  return {
    peerOpts, NET_CHUNK, PEER_PREFIX, esc, peerLib, myName, netOpen, netClose, netSend, netStatus, netHost, netJoin, lobbyOf, sendLobby, netBegin, loadResume, dropResume,
    doSync, awayHide, tryRejoin, netRejoin, netTick
  };
});
