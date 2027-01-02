// move.js — 기기 옮기기, 보호자 설정 보내기·받기(두 기기 직접 연결).
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'move')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('move', function (UI) {
  const {
    $, store, app, unlock, renderMenu, renderSettings, peerOpts, NET_CHUNK, PEER_PREFIX, esc, peerLib, svcRun, playLoad, playSave, gamesInfo, gameCount, gameGate
  } = UI;
  // ── 기기 옮기기(2026-11) ── 계정·서버 없이 둘이 하기와 같은 직접 연결(PeerJS)로 이 기기의 기록을 다른 기기에 보낸다.
  //   보내는 기기: 4자리 번호를 띄우고 기다린다 → 받는 기기가 번호를 넣으면 버전을 확인하고 기록을 NET_CHUNK(4천 자)씩 나눠 보낸다 → 받았다는 답이 오면 이 기기의 '이어하기' 저장을 지운다(두 기기에서 같은 판이 갈라지지 않게).
  //   받는 기기: 기록을 덮어쓰고(이 기기 전용 설정은 그대로), 하던 게임이 있으면 바로 이어 한다.
  //   옮기는 것: 하던 게임(save), 캠페인 진행·학습 기록(camp2), 놀이 시간 기록(play), 틀리면 대기(learnWaitUntil), 메뉴 선택(cfg), 이름, 게임 설정(이 기기 전용 항목 제외).
  //   둘이 하기 대전 중인 판은 옮기지 않는다(그 판은 재접속으로 이어진다).
  const MOVE_KEYS = ['save', 'camp2', 'grow', 'special', 'brk', 'fist', 'fist2', 'walk', 'play', 'learnWaitUntil', 'cfg', 'name', 'netMode', 'netCamp', 'netCampLv'], MOVE_PRE = 'mv';
  const mv = { peer: null, conn: null }, Q = id => document.getElementById(id); // 창은 body에 붙이므로 문서 전체에서 찾는다
  function moveClose(quiet) { try { mv.conn && mv.conn.close(); } catch (e) {} try { mv.peer && mv.peer.destroy(); } catch (e) {} mv.peer = mv.conn = null; const el = Q('k-move'); if (el) el.remove(); if (quiet !== true && !$('k-svc').hidden) svcRun(); } // 막힌 화면에서 프로필을 연결·관리자 설정을 바꾼 뒤 닫으면 다시 확인
  function moveBox(html) { let el = Q('k-move'); if (!el) { el = document.createElement('div'); el.id = 'k-move'; el.className = 'k-away'; el.setAttribute('role', 'dialog'); el.style.cssText = 'position:fixed;z-index:9999;border-color:var(--accent,#7dffa8);background:rgba(10,16,26,.97);max-height:92vh;overflow:auto'; document.body.appendChild(el); }
    el.innerHTML = html + '<div class="k-go" style="margin-top:10px"><button id="mv-close">닫기</button></div>'; Q('mv-close').onclick = moveClose; return el; }
  function movePayload() { const ls = {}; for (const k of MOVE_KEYS) { const v = store.get(k); if (v != null) ls[k] = v; }
    const set = {}; for (const it of (RTS.SETTINGS || []).flatMap(g => g.items)) if (!it.client && app.settings[it.id] !== undefined) set[it.id] = app.settings[it.id]; return JSON.stringify({ v: 1, build: RTS.BUILD, ls, set }); }
  function moveApply(P) { playSave(); const mine = UI.play; for (const k of MOVE_KEYS) if (P.ls[k] != null) store.set(k, P.ls[k]); else if (k === 'save') store.del('save');
    Object.assign(app.settings, P.set || {}); app.saveSettings(); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} UI.play = playLoad(); UI.playLast = 0;
    // 놀이 시간은 두 기기 중 엄한 쪽: 받는 기기의 쉬는 시간·쓴 시간을 지우지 못하게
    if (mine.restUntil > UI.play.restUntil) { UI.play.restUntil = mine.restUntil; UI.play.why = mine.why; } UI.play.used = Math.max(UI.play.used, mine.used); UI.play.active = Math.max(UI.play.active, mine.active); UI.play.dayExt = mine.dayExt; for (const k of Object.keys(mine.log)) UI.play.log[k] = Math.max(UI.play.log[k] || 0, mine.log[k]); playSave(); }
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
  return {
    Q, moveClose, moveBox, psSend, psRecvAsk
  };
});
