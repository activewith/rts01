// account.js — 프로필·온라인 저장, 서비스 중단, 원격 보호자, 아이·부모 지정, 아이디·가족 관리.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'account')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('account', function (UI) {
  const {
    $, store, nlog, app, renderMenu, notice, liveGame, fmtSet, toggleSettings, esc, devOn, playRole, kidOn, playFree, idOn, parentOn, growLoad, heartOn, heartNow, heartName,
    heartWait, heartConfirm, learnCard, parOf
  } = UI;
  // ── 프로필·온라인 저장(2026-12, src/ui/sync.js) ── 첫 화면 '👤' 버튼. 프로필마다 캠페인·빛·하던 게임·이름이 따로. 보호자 설정·놀이 시간·횟수는 기기 단위
  const profAcctTag = () => { const m = store.meta(); return m && m.acct ? (m.acct.sess ? ' ☁' : ' ⚠') : ''; };
  const ERRS = { pin: '아이디 또는 PIN이 맞지 않습니다', id: '아이디는 영문 소문자·숫자·한글·_- 2~16자로 넣으세요', net: '서버에 닿지 않습니다. 인터넷 연결을 확인하세요', nourl: '서버 주소가 아직 설정되지 않았습니다', big: '기록이 너무 큽니다', exists: '이미 있는 아이디입니다', server: '서버 오류', nodb: '서버에 DB가 연결되지 않았습니다' };
  const syncErr = r => r.err === 'locked' ? `PIN을 여러 번 틀려 ${Math.ceil((r.wait || 600) / 60)}분 동안 잠겼습니다` : r.err === 'pin' && r.left != null ? `PIN이 맞지 않습니다 (남은 기회 ${r.left}번)` : (ERRS[r.err] || ('오류 ' + (r.err || r.http)));
  const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; };
  app.sync = RTS.Sync(store, {
    busy: () => liveGame() || !!app.net,
    applied: () => { try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} app.learnPass = {}; if (!liveGame()) renderMenu(); notice('온라인에 저장된 최신 기록으로 맞췄습니다', 'ok'); if (UI.Q('k-move') && UI.Q('pf-box')) profOpen(); },
    held: () => { if (!liveGame()) return; app.toMenu(); if (app.sp) app.sp.stop(); if (app.bk) app.bk.stop(); if (app.fi) app.fi.stop(); if (app.wk) app.wk.stop(); notice('다른 기기에서 이 부모 아이디로 게임을 시작해 이 기기의 게임을 멈췄습니다', 'warn', 8000); },
    lost: dev => { if (idOn()) { const a = (store.meta() || {}).acct || {}; notice(a.role === 'parent' ? '부모 아이디 로그인이 끝났습니다. 다시 로그인하세요' : `다른 기기${dev ? '(' + dev + ')' : ''}에서 이 아이디로 로그인해 이 기기는 로그아웃됐어요`, 'warn', 8000); setTimeout(() => svcApply({ stop: true, why: 'login' }), 0); return; } notice(`다른 기기${dev ? '(' + dev + ')' : ''}에서 같은 계정으로 접속해 이 기기는 온라인 연결이 끊겼습니다`, 'warn', 8000); if (!liveGame()) renderMenu(); if (UI.Q('k-move') && UI.Q('pf-box')) profOpen(); },
    status: t => { const e = UI.Q('pf-st'); if (e) e.textContent = t; } });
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
      if (first) { if (d.why === 'login') { UI.moveClose(true); $('k-learn').hidden = true; } if (app.G && !app.demo) app.toMenu(); if (app.sp) app.sp.stop(); if (app.bk) app.bk.stop(); if (app.fi) app.fi.stop(); if (app.wk) app.wk.stop(); if (app.setOpen) toggleSettings(); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); if (app.net) nlog('서비스 중단으로 나감(' + d.why + ')'); }
      svcShow(d); return; }
    if (!$('k-svc').hidden) { $('k-svc').hidden = true; $('k-svcp').innerHTML = ''; notice('다시 할 수 있어요', 'ok'); } }
  let perfNew = 0;
  let svcAgain = false;
  async function svcRun(manual) { if (svcBusy) { svcAgain = true; return; } svcBusy = true; svcAt = Date.now(); let d; const ack = cmdAck.slice();
    try { d = await app.svc.check(devOn(), { st: remoteState(), ack, reqId: RQ.id || undefined, np: store.list().length, perfSeen: +store.get('perfSrvSeen') || 0, visit: svcVisit ? undefined : 1,
      pid: store.cur(), profs: store.list().map(p => ({ id: p.id, name: p.name, acct: p.acct && p.acct.id || '' })), play: app.sync.acct() ? UI.playPack() : undefined }); } finally { svcBusy = false; app.svcSeen = true; if (svcAgain) { svcAgain = false; setTimeout(() => svcRun(), 200); } }
    if (d.retry) { setTimeout(() => svcRun(), 300); return d; } // 묻는 사이 로그인이 바뀌었다
    if (d.net) { UI.clkSet(d.now); if (d.idmNew) { UI.playSave(); if (!liveGame()) renderMenu(); } const n0 = $('k-games').textContent; famApply(d.me && d.me.set); UI.myPars = (d.me && d.me.pars) || []; if (d.play) UI.playAdopt(d.play); UI.gamesInfo(); if ($('k-games').textContent !== n0 && !liveGame() && !$('k-start').hidden) renderMenu(); } // 다른 기기에서 쓴 횟수·규칙을 첫 화면에도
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
  const remoteState = () => { try { const g = UI.gamesLoad(); return { v: RTS.BUILD, m: RTS.PERF.device().model, g: app.settings.gfx, role: playRole(), rest: playFree() ? 0 : UI.play.restUntil || 0, why: UI.play.why || '', ok: UI.play.restUntil && UI.pnow() >= UI.play.restUntil ? 1 : 0, left: UI.gamesLeftNum(), used: Math.round(UI.play.used || 0), lim: UI.limPlay() ? app.settings.playMin * 60 : 0, prof: store.get('name') || '', game: liveGame() ? 1 : 0, n: g.n, hm: heartState() }; } catch (e) { return {}; } };
  function remoteAfter(d) {
    app.devOnline = !!d.devOnline; if (app.devOnline) UI.perfUpload();
    if (devOn() && (d.perfNew || 0) !== perfNew) { if (d.perfNew > perfNew) notice(`📋 새 성능 기록 ${d.perfNew}건 — '성능 보고서 → 서버에서 받기'`, 'ok', 7000); perfNew = d.perfNew || 0; if (!liveGame()) renderMenu(); }
    if (devOn() && d.devOwn === false) { store.set('devMode', '0'); UI.devWas = false; adminPw = ''; notice(`다른 기기${d.ownerName ? '(' + d.ownerName + ')' : ''}에서 개발자 모드를 켜 이 기기의 개발자 모드가 꺼졌습니다`, 'warn', 8000); if (!liveGame()) renderMenu(); }
    const done = cmdDone();
    for (const c of d.cmds || []) { if (!done.includes(c.id)) { remoteExec(c); done.push(c.id); } if (!cmdAck.includes(c.id)) cmdAck.push(c.id); }
    while (done.length > 40) done.shift(); store.raw.set('cmdDone', JSON.stringify(done)); if (cmdAck.length) setTimeout(() => svcRun(), 500);
    if (RQ.id && d.reqState && d.reqState !== 'wait') { const st = d.reqState; if (st !== 'ok') { remoteWaitEnd(); if (st === 'no') { notice('부모님이 요청을 거절했어요', 'warn', 6000); if (RQ.g) remoteWaitDraw('부모님이 이번 요청은 거절했어요.', true); } } }
    if ((devOn() || parentOn()) && d.reqs !== undefined) { if (d.reqs > reqSeen) { notice(`📱 원격 승인 요청 ${d.reqs}건 — 첫 화면 '${parentOn() ? '👨‍👩‍👦 가족 관리' : '📱 원격 보호자'}'`, 'warn', 9000); } if (d.reqs !== reqSeen) { reqSeen = d.reqs; if (!liveGame()) renderMenu(); } } }
  function remoteExec(c) { const who = '부모님(원격)';
    if (c.kind === 'gate') { if (RQ.id && c.req === RQ.id && RQ.g) { const g = RQ.g; remoteWaitEnd(); $('k-learn').hidden = true; app.sfx('ok'); if (g.hm && c.val >= 100) { c.val -= 100; heartConfirm(); } notice('부모님이 원격으로 승인했어요', 'ok', 6000); g.done(g.o && g.o.choices && g.o.choices.length ? c.val : undefined); } return; }
    if (c.kind === 'restEnd') { if (!UI.restEndNow(who)) notice('부모님이 쉬는 시간 끝내기를 보냈지만 지금은 쉬는 시간이 아닙니다', 'ok'); return; }
    if (c.kind === 'more10') { UI.restMore(who); return; }
    if (c.kind === 'games') UI.gamesApply('원격 허락', c.val, null, true); }
  function remoteWaitEnd() { RQ = { id: '', g: null, at: 0 }; }
  function remoteWaitDraw(msg, end) { const el = $('k-learnp'); $('k-learn').hidden = false;
    el.innerHTML = `<h1>📱 부모님께 요청</h1><p class="k-sub">${esc(RQ.g ? RQ.g.text : '')}</p><p class="k-sub">${esc(msg)}</p>${end ? '' : '<p class="k-sub k-small">부모님 기기의 엑스 커맨더 ' + (idOn() ? '가족 관리' : '개발자 모드') + '에서 승인하면 바로 풀려요. 이 화면을 닫아도 요청은 30분 동안 남아요.</p>'}
      <div class="k-go">${end ? '' : '<button id="rq-cancel">요청 취소</button>'}<button id="rq-close">닫기</button></div>`;
    const c = el.querySelector('#rq-cancel'); if (c) c.onclick = () => { if (RQ.id) app.svc.reqCancel(RQ.id); remoteWaitEnd(); $('k-learn').hidden = true; notice('요청을 취소했어요', 'ok'); };
    el.querySelector('#rq-close').onclick = () => { $('k-learn').hidden = true; }; }
  async function remoteAsk(g) { if (!g) return; UI.hmTick = false; /* 아이가 미리 누른 체크는 원격 승인에 쓰지 않는다 */ const el = $('k-learnp'); el.innerHTML = '<h1>📱 부모님께 요청</h1><p class="k-sub">보내는 중…</p>';
    if (app.sync.acct() && app.sync.dirty()) await Promise.race([app.sync.push(true), new Promise(ok => setTimeout(ok, 2500))]); // 부모 화면에 방금까지의 성취도가 보이게
    // 했다고 한 마음 임무가 있으면 같은 요청에 묻는다: 값 100을 더한 선택지 = 임무도 확인
    const W = g.o.noHm || !heartOn() ? [] : heartWait(), C0 = g.o.choices && g.o.choices.length ? g.o.choices : [{ v: 0, label: '승인' }]; g.hm = W.length > 0; const ch = g.hm ? C0.slice(0, 2).flatMap(c => [{ v: c.v + 100, label: c.label + ' + ❤ 임무 확인' }, { v: c.v, label: c.label + '만' }]) : g.o.choices || [];
    const r = await app.svc.req({ kind: g.o.kind || 'gate', text: g.text + (g.hm ? ` · ❤ 마음 임무 ${W.map(x => `「${heartName(x.id)}」`).join(', ')} 했다고 해요` : ''), choices: ch });
    if (r.status !== 'ok') { el.innerHTML = `<h1>📱 부모님께 요청</h1><p class="l-res no">${esc(r.err === 'net' ? '인터넷에 연결되지 않아 보내지 못했어요' : app.svc.unsupported(r) || r.http === 404 ? '서버가 아직 원격 요청을 지원하지 않아요' : '보내지 못했어요 (' + (r.err || r.http) + ')')}</p><div class="k-go"><button id="rq-close">닫기</button></div>`; el.querySelector('#rq-close').onclick = () => { $('k-learn').hidden = true; }; return; }
    RQ = { id: r.id, g, at: Date.now() }; remoteWaitDraw(`${UI.myPars.length ? parOf(UI.myPars) + ' ' : ''}부모님 기기로 요청을 보냈어요. 기다리는 중…`); svcRun(); }
  // 관리자 암호 묻기(이 창에서 이미 맞혔으면 바로)
  function adminAsk(then, par) { if (adminPw || (par && parentOn())) { // par: 부모 아이디로 로그인했으면 관리자 암호 없이(서버도 부모 세션을 받는다)
    then(); return; } const box = document.createElement('div'); box.className = 'k-dev'; box.style.cssText = 'position:fixed;z-index:10000';
    box.innerHTML = `<div class="k-devbox"><h3>⛔ 관리자 확인</h3><p>개발자 모드 암호를 넣으세요. 서버에서 확인합니다.</p><input type="password" autocomplete="off" maxlength="40" placeholder="암호"><p class="k-deverr" hidden></p><div class="k-go"><button class="k-primary" data-d="ok">확인</button><button data-d="no">취소</button></div></div>`;
    document.body.appendChild(box); const inp = box.querySelector('input'), err = box.querySelector('.k-deverr'), btn = box.querySelector('[data-d="ok"]'); inp.focus();
    const go = async () => { const pw = inp.value.trim(); if (!pw || btn.disabled) return; btn.disabled = true; err.hidden = false; err.textContent = '서버에서 확인하는 중…'; const r = await app.svc.adminCheck(pw); btn.disabled = false;
      if (r.status === 'ok') { adminPw = pw; box.remove(); then(); return; } err.textContent = adminErr(r); inp.value = ''; inp.focus(); };
    btn.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; box.querySelector('[data-d="no"]').onclick = () => box.remove(); }
  // 부모님 암호 정하기(개발자 모드, 2026-12): 놀이 횟수를 미션으로 늘릴 때 부모님이 넣는 암호. 서버(Worker)에 해시로만 저장되어 모든 기기에 같이 적용되고, 이 기기에는 남지 않는다
  function parentPwOpen() { adminAsk(async () => { UI.moveBox('<b>🔑 부모님 암호</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.parentProbe();
    if (r.status !== 'ok') { UI.moveBox(`<b>🔑 부모님 암호</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; }
    UI.moveBox(`<div id="pp-box"><b>🔑 부모님 암호</b><p class="${r.set ? 'l-res ok' : 'l-res no'}">${r.set ? '✅ 부모님 암호가 정해져 있어요' : '아직 정해지지 않았어요 — 지금은 보호자 확인 문제로 확인합니다'}</p>
      <p class="k-small">아이가 부모님 미션을 끝내고 놀이 횟수를 늘릴 때 부모님이 넣는 암호입니다. 4~20자, 공백 없이. 서버에 해시로만 저장되어 모든 기기에 같이 적용되고, 이 기기에는 남지 않습니다. 5번 틀리면 10분 잠깁니다.</p>
      <input class="k-in" id="pp-1" type="password" autocomplete="off" maxlength="20" placeholder="새 부모님 암호" style="width:100%;box-sizing:border-box"><input class="k-in" id="pp-2" type="password" autocomplete="off" maxlength="20" placeholder="한 번 더" style="width:100%;box-sizing:border-box;margin-top:6px">
      <div class="k-go"><button class="k-primary" id="pp-save">${r.set ? '암호 바꾸기' : '암호 정하기'}</button>${r.set ? '<button id="pp-del">암호 지우기</button>' : ''}</div><p class="l-res no" id="pp-err"></p></div>`);
    const send = async (v, txt) => { const e = UI.Q('pp-err'); e.textContent = '저장하는 중…'; const w = await app.svc.adminParentPw(adminPw, v);
      if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = w.err === 'fmt' ? '4~20자, 공백 없이 넣으세요' : adminErr(w); return; } notice(txt, 'ok'); parentPwOpen(); };
    UI.Q('pp-save').onclick = () => { const a = UI.Q('pp-1').value, b = UI.Q('pp-2').value, e = UI.Q('pp-err'); if (!/^\S{4,20}$/.test(a)) { e.textContent = '4~20자, 공백 없이 넣으세요'; return; } if (a !== b) { e.textContent = '두 번 넣은 암호가 달라요'; return; } send(a, '부모님 암호를 정했습니다'); };
    const d = UI.Q('pp-del'); if (d) d.onclick = () => { if (confirm('부모님 암호를 지울까요? 지우면 보호자 확인 문제로 확인합니다.')) send('', '부모님 암호를 지웠습니다'); }; }, true); }
  // 서비스 중단·재개 메뉴: 전체 · 인터넷 끊김 규칙 · 계정 없는 프로필 · 개발자 모드 기기 제외 · 아이디별 · 기기별
  function svcAdmin() { adminAsk(async () => { UI.moveBox('<b>⛔ 서비스 중단·재개</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw);
    if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; UI.moveBox(`<b>⛔ 서비스 중단·재개</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; }
    const S = JSON.parse(JSON.stringify(r.state)); svcAdminDraw(S, r); }); }
  function svcAdminDraw(S, r) { const me = app.sync.dev, ids = new Map(), devs = new Map();
    for (const a of r.accts || []) ids.set(a.id, { id: a.id, sub: `${a.dev || ''}${a.at ? ' · ' + ago(a.at) : ''}` }); for (const id of Object.keys(S.ids)) if (!ids.has(id)) ids.set(id, { id, sub: '' });
    for (const d of r.devs || []) devs.set(d.dev, { dev: d.dev, name: d.name || d.dev, sub: `${d.acct ? '☁ ' + d.acct + ' · ' : ''}${ago(d.at)}` }); for (const [k, v] of Object.entries(S.devs)) if (!devs.has(k)) devs.set(k, { dev: k, name: v.name || k, sub: '' });
    const chk = (cls, key, on, label, sub) => `<label class="sv-row"><input type="checkbox" class="${cls}" data-k="${esc(key)}" ${on ? 'checked' : ''}><span><b>${esc(label)}</b>${sub ? ` <small>${esc(sub)}</small>` : ''}</span></label>`;
    UI.moveBox(`<div id="sv-box"><b>⛔ 서비스 중단·재개</b>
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
    const read = () => { S.msg = UI.Q('sv-msg').value.trim(); const o = document.querySelector('input[name="sv-off"]:checked'); if (o) S.offline = o.value; S.graceH = +UI.Q('sv-gh').value || 24;
      document.querySelectorAll('.sv-opt').forEach(c => { S[c.dataset.k] = c.checked; });
      const I = {}; document.querySelectorAll('.sv-id').forEach(c => { if (c.checked) I[c.dataset.k] = { msg: (S.ids[c.dataset.k] || {}).msg || '' }; }); S.ids = I;
      const D = {}; document.querySelectorAll('.sv-dev').forEach(c => { if (c.checked) D[c.dataset.k] = { name: (devs.get(c.dataset.k) || {}).name || '', msg: (S.devs[c.dataset.k] || {}).msg || '' }; }); S.devs = D; };
    const save = async () => { read(); const e = UI.Q('sv-err'); e.textContent = '저장하는 중…'; const w = await app.svc.adminSet(adminPw, S);
      if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = adminErr(w); return; }
      notice(w.state.stop ? '전체 서비스를 중단했습니다' : '서비스 설정을 저장했습니다', 'ok'); r.state = w.state; svcAdminDraw(JSON.parse(JSON.stringify(w.state)), r); svcRun(); };
    UI.Q('sv-all').onclick = () => { read(); S.stop = !S.stop; save(); }; UI.Q('sv-save').onclick = save;
    UI.Q('sv-add').onclick = () => { read(); const id = UI.Q('sv-addid').value.trim().toLowerCase(); if (!/^[a-z0-9가-힣_-]{2,16}$/.test(id)) { UI.Q('sv-err').textContent = '아이디는 영문 소문자·숫자·한글·_- 2~16자'; return; } S.ids[id] = { msg: '' }; svcAdminDraw(S, r); }; }
  // 아이·부모 지정(개발자 모드, 2026-12-24): 기기와 프로필을 아이/부모로. 규칙은 RTS.playRole(src/ui/svc.js)
  function roleOpen() { adminAsk(async () => { UI.moveBox('<b>👨‍👦 아이·부모 지정</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw), p = await app.svc.parentProbe();
    if (r.status !== 'ok' || !r.roles) { if (r.err === 'pw') adminPw = ''; UI.moveBox(`<b>👨‍👦 아이·부모 지정</b><p class="l-res no">${esc(r.status === 'ok' ? 'Worker가 옛 버전입니다. worker/rts01-sync.js를 다시 배포하세요' : adminErr(r))}</p>`); return; } roleDraw(r, !!p.set); }); }
  function roleDraw(r, pwSet, msg) { const R = r.roles, me = app.sync.dev, now = r.now || Date.now(), W = { devs: {}, accts: {}, profs: {} }, TAG = { child: '👦 제한 적용(끌 수 없음)', free: '👨 제한 없음', normal: '설정대로 제한' };
    const devs = (r.devs || []).slice(), known = new Set(devs.map(d => d.dev)); for (const k of Object.keys(R.devs)) if (!known.has(k)) devs.push({ dev: k, name: k, at: 0, profs: [] });
    const dv = d => d.dev in W.devs ? W.devs[d.dev] : R.devs[d.dev] || '', pk = (d, p) => d.dev + ':' + p.id;
    const pv = (d, p) => { if (p.acct) { const a = p.acct in W.accts ? W.accts[p.acct] : R.accts[p.acct]; if (a) return a; if (p.acct in W.accts) return ''; } const k = pk(d, p); return k in W.profs ? W.profs[k] : (R.profs[k] || {}).r || ''; };
    const eff = (d, p) => { const P = {}; for (const x of d.profs || []) { const v = pv(d, x); if (v) P[x.id] = v; } return RTS.playRole({ dev: dv(d), profs: P }, p.id); };
    const sel = (kind, i, j, v) => `<select class="k-in" data-r="${kind}" data-i="${i}" data-j="${j}" style="width:auto">${[['', '지정 안 함'], ['child', '👦 아이'], ['parent', '👨 부모']].map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const row = (a, b) => `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;margin:4px 0"><span>${a}</span>${b}</div>`;
    const draw = m => { const shown = devs.filter(d => dv(d) || R.devs[d.dev] || d.dev === me || now - d.at < 14 * 86400e3);
      UI.moveBox(`<div id="ro-box"><b>👨‍👦 아이·부모 지정</b>
      <p class="k-small">👦 <b>아이</b>: 놀이 시간·하루 횟수 제한이 항상 걸립니다. 설정이나 개발자 모드로 끌 수 없고, 연장은 부모님 암호나 원격 승인으로만 됩니다. 기기와 프로필 중 하나만 아이여도 아이입니다.<br>👨 <b>부모</b>: 부모 기기는 제한이 없습니다. 아이 프로필이 함께 있는 부모 기기에서는 부모로 지정한 프로필만 제한이 없습니다.<br>온라인 계정(☁)이 있는 프로필은 어느 기기에서 접속해도 지정이 따라갑니다.</p>
      ${pwSet ? '' : '<p class="l-res no">⚠ 부모님 암호가 아직 없습니다. 그동안 아이 기기의 확인은 계산 문제라 계산기로 풀 수 있습니다. 🔑 부모님 암호를 먼저 정하세요.</p>'}
      ${shown.map(d => { const i = devs.indexOf(d); return `<div class="rm-card">${row(`📱 <b>${esc(d.name || d.dev)}</b>${d.dev === me ? ' (이 기기)' : ''} <small>${esc(ago(d.at))}</small>`, sel('d', i, 0, dv(d)))}${(d.profs || []).map((p, j) => row(`&nbsp;👤 ${esc(p.name || '이름 없음')}${p.acct ? ' ☁ ' + esc(p.acct) : ''}<br><small>&nbsp;→ ${TAG[eff(d, p)]}</small>`, sel('p', i, j, pv(d, p)))).join('') || '<p class="k-small">프로필 목록은 이 기기가 새 버전으로 한 번 접속하면 보입니다.</p>'}</div>`; }).join('')}
      <h3 class="sv-h">지정하지 않은 기기</h3><label class="sv-row"><input type="checkbox" id="ro-unk" ${(W.unk || R.unk) === 'block' ? 'checked' : ''}><span><b>게임을 막기</b> <small>사이트 데이터 삭제·시크릿 창·다른 브라우저로 새 기기처럼 들어와 횟수를 새로 받는 것을 막습니다. 끄면 새 기기도 제한은 걸리지만 횟수는 새로 셉니다.</small></span></label>
      <div class="k-go"><button class="k-primary" id="ro-save">저장</button><button id="ro-re">새로고침</button></div><p class="l-res" id="ro-err">${esc(m || '')}</p></div>`);
      document.querySelectorAll('#ro-box select').forEach(s => s.onchange = () => { const d = devs[+s.dataset.i]; if (s.dataset.r === 'd') W.devs[d.dev] = s.value; else { const p = d.profs[+s.dataset.j]; if (p.acct) { W.accts[p.acct] = s.value; if (!s.value || s.value === 'parent') W.profs[pk(d, p)] = ''; } else W.profs[pk(d, p)] = s.value; } const y = UI.Q('k-move').scrollTop; draw(); UI.Q('k-move').scrollTop = y; });
      UI.Q('ro-unk').onchange = () => { W.unk = UI.Q('ro-unk').checked ? 'block' : 'limit'; };
      UI.Q('ro-re').onclick = () => roleOpen();
      UI.Q('ro-save').onclick = async () => { const e = UI.Q('ro-err'), mine = devs.find(d => d.dev === me); if ((W.unk || R.unk) === 'block' && !(mine ? dv(mine) : R.devs[me])) { e.textContent = '지정하지 않은 기기를 막으려면 먼저 이 기기를 아이나 부모로 지정하세요(이 기기도 막힙니다)'; return; }
        e.textContent = '저장하는 중…'; const w = await app.svc.adminRoles(adminPw, W); if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = w.http === 404 ? 'Worker가 옛 버전입니다. 다시 배포하세요' : adminErr(w); return; }
        r.roles = w.roles; await svcRun(); renderMenu(); roleDraw(r, pwSet, '저장했습니다. 다른 기기는 1~2분 안에(새로 열면 바로) 적용됩니다'); }; };
    draw(msg); }
  // 원격 보호자 화면(개발자 기기): 기다리는 요청 승인·거절, 기기마다 쉬는 시간 끝내기·10분 더·놀이 횟수 풀기
  // 접속 기기 목록(개발자 모드): 지금 접속(200초 안) · 최근 7일
  function devListOpen() { adminAsk(async () => { UI.moveBox('<b>📶 접속 기기</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw);
    if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; UI.moveBox(`<b>📶 접속 기기</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; }
    const now = r.now || Date.now(), me = app.sync.dev, card = d => { const st = d.st || {}; return `<div class="rm-card"><b>${esc(st.prof || '(프로필 이름 없음)')}${d.dev === me ? ' (이 기기)' : ''}</b> <small>${esc(ago(d.at))}</small><p>${esc(d.name || d.dev)}${st.m ? ' · ' + esc(st.m) : ''}${d.acct ? ' · ☁ ' + esc(d.acct) : ''}${d.np ? ` · 프로필 ${d.np}개` : ''}<br>버전 ${esc(st.v || '?')}${st.v && st.v !== RTS.BUILD ? ' (다름)' : ''}${st.g ? ` · 그래픽 ${st.g}단계` : ''}${st.game ? ' · 게임 중' : ''}</p></div>`; };
    const on = (r.devs || []).filter(d => now - d.at < 200e3), rest = (r.devs || []).filter(d => now - d.at >= 200e3 && now - d.at < 7 * 86400e3);
    UI.moveBox(`<div id="rm-box"><b>📶 접속 기기</b><h3 class="sv-h">지금 접속 ${on.length}대</h3>${on.map(card).join('') || '<p class="k-small">없습니다.</p>'}<h3 class="sv-h">최근 7일 ${rest.length}대</h3>${rest.map(card).join('') || '<p class="k-small">없습니다.</p>'}<div class="k-go"><button id="dl-re">새로고침</button></div></div>`);
    UI.Q('dl-re').onclick = () => devListOpen(); }); }
  function remoteOpen() { adminAsk(async () => { UI.moveBox('<b>📱 원격 보호자</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.adminGet(adminPw);
    if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; UI.moveBox(`<b>📱 원격 보호자</b><p class="l-res no">${esc(adminErr(r))}</p>`); return; } remoteDraw(r); }, true); }
  const stText = st => { if (!st) return ''; const now = Date.now(), L = []; if (st.prof) L.push('👤 ' + st.prof);
    if (st.rest && now < st.rest) L.push(`😴 쉬는 중 ${Math.ceil((st.rest - now) / 60e3)}분 남음${st.why === 'day' ? '(하루 최대)' : ''}`); else if (st.rest) L.push('🙋 쉬는 시간 끝 · 부모님 확인 기다림'); else if (st.lim) L.push(`🎮 놀이 ${Math.max(0, Math.ceil((st.lim - st.used) / 60))}분 남음${st.game ? ' · 게임 중' : ''}`);
    L.push(st.left < 0 ? '횟수 제한 풀림' : `남은 놀이 ${st.left}회`); if (Array.isArray(st.hm)) L.push(`❤ ${st.hm[0]}: ${['아직', '했다고 함(확인 전)', '확인 완료'][st.hm[1]] || ''}`); return L.join(' · '); };
  function remoteDraw(r) { const K = r.kids || {}, kidOf = a => K[a] ? `<p class="k-small">👦 ${esc(K[a].name || a)}${K[a].pars.length ? ' · 부모: ' + esc(parOf(K[a].pars)) : ' · ⚠ 연결된 부모 없음'}</p>${learnCard(K[a].learn, true)}` : ''; const me = app.sync.dev, now = r.now || Date.now(), pend = d => (r.pending || []).filter(p => p.dev === d).length;
    const reqs = (r.reqs || []).map(q => `<div class="rm-card"><b>${esc(q.name || q.dev)}${q.prof ? ' · ' + esc(q.prof) : ''}${q.acct ? ' · ☁ ' + esc(q.acct) : ''}</b> <small>${esc(ago(q.at))}</small><p>${esc(q.text || '')}</p>${kidOf(q.acct)}
      <div class="k-go">${(q.choices && q.choices.length ? q.choices.map(c => `<button class="k-primary" data-ok="${esc(q.id)}" data-dev="${esc(q.dev)}" data-v="${c.v}">${esc(c.label)}</button>`).join('') : `<button class="k-primary" data-ok="${esc(q.id)}" data-dev="${esc(q.dev)}">승인</button>`)}<button data-no="${esc(q.id)}" data-dev="${esc(q.dev)}">거절</button></div></div>`).join('');
    const devs = (r.devs || []).filter(d => now - d.at < 7 * 86400e3).map(d => `<div class="rm-card"><b>${esc(d.name || d.dev)}${d.dev === me ? ' (이 기기)' : ''}</b> <small>${esc(ago(d.at))}${d.acct ? ' · ☁ ' + esc(d.acct) : ''}${pend(d.dev) ? ` · 보낸 명령 ${pend(d.dev)}개 전달 대기` : ''}</small><p>${esc(stText(d.st))}</p>${kidOf(d.acct)}
      <div class="k-go"><button data-c="restEnd" data-dev="${esc(d.dev)}">쉬는 시간 끝내기</button><button data-c="more10" data-dev="${esc(d.dev)}">10분 더</button><button data-c="games" data-v="1" data-dev="${esc(d.dev)}">놀이 +1회</button><button data-c="games" data-v="-1" data-dev="${esc(d.dev)}">오늘 횟수 제한 풀기</button></div></div>`).join('');
    UI.moveBox(`<div id="rm-box"><b>📱 원격 보호자</b><p class="k-small"${idOn() ? ' hidden' : ''}>개발자 모드 기기: ${esc(r.owner ? r.owner.name : '없음')}${r.owner && r.owner.dev === me ? ' (이 기기)' : ''}</p>
      <h3 class="sv-h">기다리는 요청</h3>${reqs || '<p class="k-small">기다리는 요청이 없습니다(30분 지난 요청은 사라집니다).</p>'}
      <h3 class="sv-h">기기에 바로 보내기</h3><p class="k-small">${idOn() ? '아이가 지금 쓰는 기기를 고르세요.' : '놀이 시간·횟수는 기기마다 따로라서 기기를 고릅니다.'} 아이 기기가 켜져 있으면 1분 안에(쉬는 중이면 30초 안에), 꺼져 있으면 다음에 켤 때 적용됩니다(24시간 안).</p>${devs || '<p class="k-small">최근 7일 동안 연 기기가 없습니다.</p>'}
      <div class="k-go"><button id="rm-re">새로고침</button></div><p class="l-res no" id="rm-err"></p></div>`);
    const send = async (o, txt) => { const e = UI.Q('rm-err'); e.textContent = '보내는 중…'; const w = await app.svc.adminCmd(adminPw, o);
      if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; e.textContent = w.err === 'noreq' ? '이미 처리됐거나 취소된 요청입니다' : w.err === 'notmine' ? idErr(w) : adminErr(w); } else notice(txt, 'ok');
      const r2 = await app.svc.adminGet(adminPw); if (r2.status === 'ok' && UI.Q('rm-box')) remoteDraw(r2); };
    document.querySelectorAll('#rm-box [data-ok]').forEach(b => b.onclick = () => send({ dev: b.dataset.dev, req: b.dataset.ok, val: b.dataset.v !== undefined ? +b.dataset.v : 0 }, '승인했습니다. 아이 기기에서 몇 초 안에 풀립니다'));
    document.querySelectorAll('#rm-box [data-no]').forEach(b => b.onclick = () => send({ dev: b.dataset.dev, req: b.dataset.no, deny: 1 }, '거절했습니다'));
    document.querySelectorAll('#rm-box [data-c]').forEach(b => b.onclick = () => { if (!confirm(`${b.textContent} → 이 기기에 보낼까요?`)) return; send({ dev: b.dataset.dev, kind: b.dataset.c, val: b.dataset.v !== undefined ? +b.dataset.v : 0 }, `보냈습니다: ${b.textContent}`); });
    UI.Q('rm-re').onclick = () => remoteOpen(); }
  { const c = app.svc.cached(devOn()); if (c.stop) setTimeout(() => svcApply(c), 0); } // 켤 때: 저장된 상태로 먼저 막고, 서버 확인으로 바로 고친다
  setTimeout(() => svcRun(), 300);
  // 0시가 지나 개발자 모드가 꺼졌으면 알리고 첫 화면을 다시 그린다(관리자 암호도 잊는다). 게임 중이면 판이 끝난 뒤 메뉴에서 반영된다
  const devTimer = setInterval(() => { if (UI.devWas && !devOn()) { UI.devWas = false; adminPw = ''; store.set('devMode', '0'); notice('0시가 지나 개발자 모드가 꺼졌습니다', 'ok', 6000); if (!liveGame()) renderMenu(); svcRun(); } }, 30e3);
  // 확인 간격: 요청을 기다리는 중 5초 · 개발자 기기 20초 · 쉬는 중·막힘 30초 · 그 밖 90초(RTS.SVC_EVERY)
  const svcTimer = setInterval(() => { if (document.visibilityState !== 'visible') return; if ($('k-svc').hidden) { const nl = app.svc.needLogin(); if (nl) svcApply(nl); } if (RQ.id && Date.now() - RQ.at > 30 * 60e3) remoteWaitEnd();
    const gap = RQ.id ? 5e3 : devOn() ? 20e3 : parentOn() ? 30e3 : (kidOn() && !UI.clkOk) ? 15e3 : (UI.play.restUntil || !$('k-svc').hidden) ? 30e3 : RTS.SVC_EVERY; if (Date.now() - svcAt >= gap) svcRun(); }, 5e3);
  const svcVis = () => { if (document.visibilityState === 'visible') svcRun(); }, svcOnline = () => svcRun();
  document.addEventListener('visibilitychange', svcVis); window.addEventListener('online', svcOnline);
  function profSwitch(id, ok) { if (liveGame() || app.net) { notice('게임 중에는 프로필을 바꿀 수 없습니다', 'warn'); return; } const old = store.cur(); if (id === old) return;
    if (!ok && playRole(old) !== 'free' && playRole(id) === 'free') { UI.moveClose(); UI.restGate(() => profSwitch(id, true), '놀이 제한이 없는 부모님 프로필로 바꾸려면 보호자 확인 문제를 푸세요.', { kind: 'gate' }); return; }
    if (app.sync.dirty()) app.sync.push(true); store.use(id); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || { faction: 'pioneers', map: 'ridge', difficulty: 'normal' }; } catch (e) {} app.learnPass = {};
    renderMenu(); notice(`프로필: ${store.get('name') || '이름 없음'}`, 'ok'); app.sync.pull(true); svcRun(); try { store.dailyBackup(app.sync.devShort()); } catch (e) {} }
  async function bakOpen(a) { const L = store.backups(), cn = a && a.sess;
    const bkWhy = { move: '기기 옮기기 전', server: '온라인 기록 받기 전', restore: '되살리기 전', daily: '하루 자동' };
      UI.moveBox(`<div id="pf-box"><b>백업</b><p class="k-small">기록이 덮어써지기 전(기기 옮기기·온라인 기록 받기·되살리기)과 하루 한 번 자동으로 남깁니다. 프로필마다 최대 3개. 하던 게임은 백업하지 않습니다.</p>
        <h3 style="margin:8px 0 4px">이 기기</h3>${L.length ? L.map((b, i) => { const x = app.sync.summary(JSON.stringify({ ls: b.ls })); return `<div class="k-go" style="justify-content:space-between;align-items:center"><span><b>${esc(b.name)}</b><br><span class="k-small">${esc(bkWhy[b.why] || b.why)} · ${ago(b.at)} · 빛 ${x.light} · 깬 미션 ${x.done}</span></span><button data-lbk="${b.at}">되살리기</button></div>`; }).join('') : '<p class="k-small">아직 없습니다.</p>'}
        ${cn ? '<h3 style="margin:12px 0 4px">온라인(' + esc(a.id) + ')</h3><div id="pf-obk"><p class="k-small">불러오는 중…</p></div>' : ''}<p class="l-res no" id="pf-msg"></p><div class="k-go"><button id="pf-back">← 프로필</button></div></div>`);
      UI.Q('pf-back').onclick = () => profOpen();
      const ask = (txt, go) => { UI.moveClose(); UI.parentGate(() => { if (!confirm(txt)) { profOpen(); return; } go(); }, '백업을 되살리려면 보호자 확인 문제를 푸세요.'); };
      document.querySelectorAll('[data-lbk]').forEach(b => b.onclick = () => { if (liveGame() || app.net) return; const at = +b.dataset.lbk, bk = L.find(x => x.at === at);
        ask(`지금 프로필 기록을 「${bk.name}」 백업으로 되돌립니다. 지금 기록은 먼저 백업되고, 하던 게임은 지워집니다.`, () => { store.restore(at, app.sync.devShort()); app.sync.touch(); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} app.learnPass = {}; renderMenu(); profOpen('백업을 되살렸습니다'); }); });
      if (cn) { const r = await app.sync.backups(), el = UI.Q('pf-obk'); if (!el) return;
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
    UI.moveBox(`<div id="pf-box"><b>프로필</b><p class="k-small">프로필마다 캠페인 진행·빛·학습 기록·하던 게임이 따로 저장됩니다. 보호자 설정·놀이 시간·하루 횟수는 이 기기 전체에 걸립니다.</p>
      <div class="k-opts" style="flex-direction:column">${L.map(row).join('')}</div>
      <div class="k-go"><button id="pf-add">새 프로필</button><button id="pf-ren">이름 바꾸기</button><button id="pf-bk">백업 (${store.backups().length})</button>${L.length > 1 ? '<button id="pf-del">이 프로필 지우기</button>' : ''}</div>
      ${L.some(p => !RTS.profNameOk(p.name)) ? '<p class="k-small">⚠ 프로필 이름은 한글·영문·숫자 1~8자로 바꿔 주세요(백업 이름에 쓰입니다).</p>' : ''}
      <h3 style="margin:12px 0 4px">온라인 저장</h3>${online}<p class="l-res no" id="pf-msg">${esc(msg || '')}</p></div>`);
    const say = t => { const e = UI.Q('pf-msg'); if (e) e.textContent = t; };
    document.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { profSwitch(b.dataset.pf); if (store.cur() === b.dataset.pf) profOpen(); });
    const NAME_RULE = '한글·영문·숫자 1~8자(띄어쓰기·기호 없이)', nameTaken = (n, except) => store.list().some(p => p.id !== except && p.name === n);
    UI.Q('pf-add').onclick = () => { const n = (prompt('새 프로필 이름: ' + NAME_RULE) || '').trim(); if (!n) return; if (!RTS.profNameOk(n)) { say('이름은 ' + NAME_RULE + '로 지어 주세요'); return; } if (nameTaken(n)) { say('이미 있는 이름입니다'); return; } const id = store.add(n); profSwitch(id); profOpen(); };
    UI.Q('pf-ren').onclick = () => { const n = prompt('프로필 이름: ' + NAME_RULE, store.get('name') || ''); if (n == null) return; const t = n.trim(); if (!RTS.profNameOk(t)) { say('이름은 ' + NAME_RULE + '로 지어 주세요'); return; } if (nameTaken(t, store.cur())) { say('이미 있는 이름입니다'); return; } store.set('name', t); renderMenu(); profOpen(); };
    // 백업: 이 기기(프로필마다 최대 3개) + 온라인(연결된 계정, 최대 3개). 되살리기는 보호자 확인
    const bkBox = UI.Q('pf-bk'); if (bkBox) bkBox.onclick = () => bakOpen(a);
    const del = UI.Q('pf-del'); if (del) del.onclick = () => { if (liveGame() || app.net) return; const nm = store.get('name') || '이름 없음'; UI.moveClose();
      UI.parentGate(() => { if (!confirm(`「${nm}」 프로필의 이 기기 기록(캠페인·빛·하던 게임)을 지웁니다. 온라인에 저장된 기록은 남습니다. 지울까요?`)) { profOpen(); return; }
        store.remove(store.cur()); try { app.cfg = JSON.parse(store.get('cfg') || 'null') || app.cfg; } catch (e) {} renderMenu(); profOpen('지웠습니다'); }, '프로필을 지우려면 보호자 확인 문제를 푸세요.'); };
    const now = UI.Q('pf-now'); if (now) now.onclick = async () => { say(''); const r = await app.sync.pull(true); if (r.err && r.err !== 'other') say(syncErr(r)); else if (UI.Q('pf-box')) profOpen(); };
    const out = UI.Q('pf-out'); if (out) out.onclick = async () => { if (!confirm('이 프로필의 온라인 연결을 끊습니다. 이 기기 기록은 남고, 온라인 기록도 서버에 남습니다.')) return; await app.sync.logout(); svcRun(); renderMenu(); profOpen(); };
    const go = UI.Q('pf-in'); if (go) go.onclick = async () => { const id = UI.Q('pf-id').value.trim().toLowerCase(), pin = UI.Q('pf-pin').value.trim();
      if (!/^[a-z0-9가-힣_-]{2,16}$/.test(id)) { say(ERRS.id); return; } if (!/^\d{4,6}$/.test(pin)) { say('PIN은 숫자 4~6자리입니다'); return; }
      go.disabled = true; say('확인 중…'); const r = await app.sync.login(id, pin); go.disabled = false;
      if (r.status === 'new') { if (!confirm(`「${id}」 계정을 새로 만들고 이 프로필(${store.get('name') || '이름 없음'}) 기록을 올립니다.`)) { say(''); return; }
        const c = await app.sync.link(id, pin, r); if (c.status !== 'ok') { say(syncErr(c)); return; } renderMenu(); svcRun(); profOpen('계정을 만들고 기록을 올렸습니다'); return; }
      if (r.status !== 'ok') { say(syncErr(r)); return; }
      const sv = app.sync.summary(r.data), lc = app.sync.summary(JSON.stringify({ ls: store.pack() })), desc = x => `${x.name || '이름 없음'} · 빛 ${x.light} · 깬 미션 ${x.done}${x.save ? ' · 하던 게임 있음' : ''}`;
      UI.moveBox(`<div id="pf-box"><b>어느 기록을 쓸까요?</b><p>온라인 「${esc(id)}」: ${esc(desc(sv))}${sv.at ? ' · ' + ago(sv.at) + ' 저장' : ''}</p><p>이 기기 지금 프로필: ${esc(desc(lc))}</p>
        <div class="k-go"><button class="k-primary" id="pf-srv">온라인 기록 받기</button><button id="pf-loc">이 기기 기록으로 바꾸기</button></div><p class="k-small">고르지 않은 쪽 기록은 백업에 남습니다(이 기기 기록은 이 기기 백업, 온라인 기록은 온라인 백업).</p><p class="l-res no" id="pf-msg"></p></div>`);
      UI.Q('pf-srv').onclick = async () => { const c = await app.sync.link(id, pin, r, true); if (c.status !== 'ok') { say(syncErr(c)); return; } renderMenu(); svcRun(); profOpen('온라인 기록을 받았습니다'); const sv2 = store.get('save'); if (sv2 && !liveGame()) $('k-resume').hidden = false; };
      UI.Q('pf-loc').onclick = async () => { if (!confirm('온라인 기록을 이 기기 기록으로 덮어씁니다.')) return; const c = await app.sync.link(id, pin, r, false); if (c.status !== 'ok') { say(syncErr(c)); return; } renderMenu(); svcRun(); profOpen('이 기기 기록을 올렸습니다'); }; }; }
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
  function afterAcct() { UI.play = UI.playLoad(); UI.playLast = 0; UI.playEndAt = 0; app.parentOK = false; app.learnPass = {}; kidSet = null; $('k-restp').innerHTML = ''; $('k-restp').dataset.mode = ''; $('k-rest').hidden = true;
    try { app.cfg = JSON.parse(store.get('cfg') || 'null') || { faction: 'pioneers', map: 'ridge', difficulty: 'normal' }; } catch (e) {} reqSeen = 0; renderMenu(); UI.playTick(); try { store.dailyBackup(app.sync.devShort()); } catch (e) {} }
  // 지금 아이디에서 나가기. 부모는 이 기기 로그인을 끊고(아이가 눌러 들어가지 못하게), 아이는 로그인을 남겨 다시 고를 수 있게 한다(all이면 아이도 끊는다)
  async function acctLeave(all) { UI.playSave(); const a = app.sync.acct(); if (!a) return; if (app.sync.dirty()) await app.sync.push(true); if (all || a.role === 'parent') await app.sync.signOut(); }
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
      if (p.acct.role === 'child' && p.acct.sess) { b.disabled = true; await acctLeave(); store.use(p.id); $('k-svcp').innerHTML = ''; UI.moveClose(true); afterAcct(); app.sync.pull(true); svcRun(); return; }
      q('#li-id').value = p.acct.id; q('#li-pw').value = ''; q('#li-pw').focus(); });
    const go = async () => { const id = q('#li-id').value.trim().toLowerCase(), pw = q('#li-pw').value.trim(), btn = q('#li-go'), keep = !!(q('#li-keep') || {}).checked; if (btn.disabled) return; if (liveGame() || app.net) { say('게임을 끝낸 뒤 로그인하세요'); return; }
      if (!ID_RULE.test(id)) { say(idErr({ err: 'id' })); return; } if (!pw) { say('PIN 또는 암호를 넣으세요'); return; }
      btn.disabled = true; say('확인 중…'); const r = await app.sync.login(id, pw, keep); btn.disabled = false; if (r.status !== 'ok') { say(r.status === 'new' ? idErr({ err: 'noacct' }) : idErr(r)); if (q('#li-pw')) q('#li-pw').value = ''; return; }
      await idEnter(id, r); };
    q('#li-go').onclick = go; q('#li-pw').onkeydown = e => { if (e.key === 'Enter') go(); }; }
  // 로그인 성공 → 그 아이디의 프로필로. 서버에 기록이 없는 새 아이디이고 이 기기에 아이디 없는 기록이 있으면 그 기록을 옮길지 묻는다
  const loosePf = () => store.list().filter(p => !p.acct && store.hasProgress(p.id)), pfDesc = p => { const x = app.sync.summary(JSON.stringify({ ls: store.pack(p.id) })); return `${x.name || '이름 없음'} · 빛 ${x.light} · 깬 미션 ${x.done}${x.save ? ' · 하던 게임 있음' : ''}`; };
  async function idEnter(id, r) { const cur = app.sync.acct(); if (cur && cur.id !== id) await acctLeave();
    const own = store.findAcct(id), go = async pid => { UI.playSave(); UI.moveClose(true); const c = await app.sync.enter(id, r, pid); if (r.role && !store.get('name')) store.set('name', id.replace(/[^가-힣A-Za-z0-9]/g, '').slice(0, 8)); $('k-svcp').innerHTML = ''; afterAcct();
      if (r.short) notice('아이가 쓰는 기기라 30분 뒤 저절로 로그아웃됩니다', 'ok', 8000); else notice(`${store.get('name') || id} 로그인`, 'ok'); if (c && c.err) notice('기록을 아직 올리지 못했습니다. 인터넷이 되면 다시 올립니다', 'warn', 6000); svcRun(); };
    const fresh = () => { const e = store.list().find(p => !p.acct && !store.hasProgress(p.id)); return e ? e.id : store.add(''); };
    if (own) return go(own); const L = r.data ? [] : loosePf(); if (!L.length) return go(fresh());
    UI.moveBox(`<div id="pf-box"><b>이 기기의 기록을 옮길까요?</b><p>「${esc(id)}」 아이디에는 아직 기록이 없습니다. 이 기기에 있던 기록을 이 아이디로 옮길 수 있습니다.</p><div class="k-opts" style="flex-direction:column">${L.map(p => `<button class="k-opt" data-mv="${p.id}" style="text-align:left"><b>${esc(pfDesc(p))}</b></button>`).join('')}<button class="k-opt" data-mv="" style="text-align:left"><b>옮기지 않고 새로 시작</b></button></div></div>`);
    UI.Q('mv-close').hidden = true; document.querySelectorAll('#pf-box [data-mv]').forEach(b => b.onclick = () => go(b.dataset.mv || fresh())); }
  // 내 아이디 창(첫 화면 👤)
  function acctOpen(msg) { const a = app.sync.acct(); if (!a) { svcApply({ stop: true, why: 'login' }); return; } const par = a.role === 'parent', L = loosePf();
    UI.moveBox(`<div id="pf-box"><b>${par ? '👨 부모' : '👦 아이'} 아이디 「${esc(a.id)}」</b><p class="k-small">${a.at ? '마지막 저장 ' + ago(a.at) + ' · ' : ''}<span id="pf-st">${app.sync.dirty() ? '올릴 기록 있음' : '최신'}</span>${a.short && a.exp ? ` · ${Math.max(1, Math.ceil((a.exp - UI.pnow()) / 60e3))}분 뒤 자동 로그아웃` : ''}<br>${par ? '놀이 제한이 없습니다. 여러 기기에서 로그인할 수 있고, 게임은 한 번에 한 기기에서만 합니다.' : '기록·놀이 시간·횟수가 이 아이디를 따라갑니다. 한 기기에서만 로그인됩니다.' + (UI.myPars.length ? '<br>👨‍👩‍👦 연결된 부모: ' + esc(parOf(UI.myPars)) : '')}</p>
      <div class="k-go" style="flex-wrap:wrap"><button id="ac-now">지금 맞추기</button><button id="ac-ren">이름 바꾸기</button><button id="ac-bk">백업</button>${par ? '<button id="ac-pw">암호 바꾸기</button>' : ''}<button id="ac-out">로그아웃</button></div>
      ${L.length ? `<h3 style="margin:12px 0 4px">아이디 없는 이 기기 기록</h3><p class="k-small">이 아이디로 옮기면 지금 아이디 기록은 온라인 백업에 남습니다.</p>${L.map(p => `<div class="k-go" style="justify-content:space-between;align-items:center"><span class="k-small">${esc(pfDesc(p))}</span><button data-lo="${p.id}">옮기기</button></div>`).join('')}` : ''}
      <h3 style="margin:12px 0 4px">다른 아이디로 로그인</h3>${idForm()}<p class="l-res no" id="pf-msg">${esc(msg || '')}</p></div>`);
    const say = m => { const e = UI.Q('pf-msg'); if (e) e.textContent = m; }; idBind(UI.Q('pf-box'));
    UI.Q('ac-now').onclick = async () => { say('맞추는 중…'); if (par) await app.sync.claim(); const r = await app.sync.pull(true); if (UI.Q('pf-box')) acctOpen(r.err ? idErr(r) : ''); };
    UI.Q('ac-ren').onclick = () => { const n = prompt('이름: 한글·영문·숫자 1~8자(띄어쓰기·기호 없이)', store.get('name') || ''); if (n == null) return; if (!RTS.profNameOk(n.trim())) { say('이름은 한글·영문·숫자 1~8자로 지어 주세요'); return; } store.set('name', n.trim()); renderMenu(); acctOpen(); };
    UI.Q('ac-bk').onclick = () => bakOpen(a);
    UI.Q('ac-out').onclick = async () => { if (!confirm('로그아웃할까요? 기록은 서버에 저장됩니다.')) return; if (liveGame() || app.net) return; await acctLeave(true); UI.moveClose(true); svcApply({ stop: true, why: 'login' }); };
    const pw = UI.Q('ac-pw'); if (pw) pw.onclick = () => { UI.moveBox(`<div id="pf-box"><b>부모 암호 바꾸기</b><p class="k-small">${PASS_TXT}. 바꾸면 다른 기기의 부모 로그인은 모두 끊깁니다.</p>${['지금 암호', '새 암호', '새 암호 한 번 더'].map((x, i) => `<input class="k-in" id="np-${i}" type="password" autocomplete="off" maxlength="40" placeholder="${x}" style="width:100%;box-sizing:border-box;margin-top:6px">`).join('')}<div class="k-go"><button class="k-primary" id="np-go">바꾸기</button><button id="np-back">뒤로</button></div><p class="l-res no" id="pf-msg"></p></div>`);
      UI.Q('np-back').onclick = () => acctOpen(); UI.Q('np-go').onclick = async () => { const [o, n, m] = [0, 1, 2].map(i => UI.Q('np-' + i).value.trim()); if (!PASS_RULE.test(n)) { say(PASS_TXT); return; } if (n !== m) { say('새 암호 두 개가 다릅니다'); return; } say('바꾸는 중…'); const r = await app.sync.changePin(n, o); if (r.status === 'ok') acctOpen('암호를 바꿨습니다'); else say(idErr(r)); }; };
    document.querySelectorAll('#pf-box [data-lo]').forEach(b => b.onclick = () => { const pid = b.dataset.lo; UI.moveClose(true); UI.restGate(async () => { if (!confirm('이 기록을 지금 아이디로 옮길까요? 지금 아이디 기록은 백업에 남습니다.')) { acctOpen(); return; }
      store.backup('move', app.sync.devShort()); if (par) await app.sync.claim(); const me = store.cur(); store.unpack(store.pack(pid), me); store.remove(pid); store.raw.set('syncDirty.' + store.cur(), '1'); const r = await app.sync.push(true, true); afterAcct(); acctOpen(r.status === 'ok' ? '기록을 옮겼습니다' : idErr(r)); }, '이 기기 기록을 옮기려면 보호자 확인 문제를 푸세요.', { kind: 'gate' }); }); }
  // 부모: 게임을 시작하기 전에 이 기기를 '지금 하는 기기'로 하고, 다른 기기에서 더 한 기록이 있으면 먼저 받는다. 인터넷이 느리거나 끊겼으면 기다리지 않는다
  async function parentStart(go) { const a = app.sync.acct(); let done = false; const fin = () => { if (!done) { done = true; go(); } }; const to = setTimeout(fin, 2500);
    const r = await app.sync.claim(); if (!done && r && r.status === 'ok' && a && r.rev > a.rev) await app.sync.pull(true); clearTimeout(to); fin(); }
  // ── 가족 관리(부모 아이디) ──
  function famOpen(msg) { UI.moveBox('<b>👨‍👩‍👦 가족 관리</b><p class="k-small">불러오는 중…</p>'); app.svc.famList().then(r => { if (!UI.Q('k-move')) return; if (r.status !== 'ok') { UI.moveBox(`<b>👨‍👩‍👦 가족 관리</b><p class="l-res no">${esc(idErr(r))}</p>`); return; } famDraw(r, msg); }); }
  function famDraw(r, msg) { const kid = k => { const p = k.play && k.play.day === r.day ? k.play : null, rest = k.play && k.play.rest > r.now ? Math.ceil((k.play.rest - r.now) / 60e3) : 0;
      return `<div class="rm-card"><b>👦 ${esc(k.name || k.id)}</b> <small>(${esc(k.id)})${k.dev ? ' · ' + esc(k.dev) : ''} · ${esc(ago(k.at))}</small><p>오늘 ${p ? `${p.n}회 · ${Math.round((p.secs || 0) / 60)}분` : '아직 안 함'}${rest ? ` · 😴 쉬는 중 ${rest}분 남음` : ''} · 빛 ${k.light} · 깬 미션 ${k.done}${k.locked ? '<br>⚠ PIN을 여러 번 틀려 잠김' : ''}${k.cfg ? '' : '<br><small>규칙을 아직 저장하지 않아 기기 설정을 따릅니다</small>'}${k.pars ? `<br>👨‍👩‍👦 부모: ${k.pars.length ? esc(parOf(k.pars)) : '⚠ 아직 연결 안 됨'}` : ''}</p>${k.learn ? learnCard(k.learn) : ''}<div class="k-go">${k.pars ? (k.pars.length ? `<button data-par="${esc(k.id)}">부모 연결</button>` : `<button class="k-primary" data-link="${esc(k.id)}">내 아이로 연결</button>`) : ''}<button data-rule="${esc(k.id)}">규칙</button><button data-pin="${esc(k.id)}">PIN 바꾸기</button></div></div>`; };
    UI.moveBox(`<div id="fm-box"><b>👨‍👩‍👦 가족 관리</b>${r.pw ? '' : '<p class="l-res no">⚠ 부모님 암호가 없습니다. 그동안 아이 기기의 확인은 계산 문제라 계산기로 풀 수 있습니다.</p>'}
      <div class="k-go" style="flex-wrap:wrap"><button class="k-primary" id="fm-rm">📱 원격 승인${reqSeen ? ' (' + reqSeen + ')' : ''}</button><button id="fm-pw">🔑 부모님 암호</button></div>
      <h3 class="sv-h">아이</h3>${r.kids.map(kid).join('') || '<p class="k-small">아직 아이 아이디가 없습니다.</p>'}
      <h3 class="sv-h">아이 아이디 만들기</h3><div style="display:flex;gap:6px"><input class="k-in" id="fm-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="아이디" style="flex:1"><input class="k-in" id="fm-pin" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="PIN 4~6자리" style="flex:1"><button id="fm-new">만들기</button></div><p class="l-res no" id="fm-msg">${esc(msg || '')}</p></div>`);
    const say = m => { const e = UI.Q('fm-msg'); if (e) e.textContent = m; }; UI.Q('fm-rm').onclick = () => remoteOpen(); UI.Q('fm-pw').onclick = () => parentPwOpen();
    UI.Q('fm-new').onclick = async () => { const id = UI.Q('fm-id').value.trim().toLowerCase(), pin = UI.Q('fm-pin').value.trim(); if (!ID_RULE.test(id)) { say(idErr({ err: 'id' })); return; } if (!/^\d{4,6}$/.test(pin)) { say(idErr({ err: 'pinfmt' })); return; } say('만드는 중…'); const w = await app.svc.famNew(id, pin); if (w.status === 'ok') famOpen(`「${id}」 아이디를 만들었습니다. 아이 기기에서 로그인하세요`); else say(idErr(w)); };
    document.querySelectorAll('#fm-box [data-pin]').forEach(b => b.onclick = async () => { const pin = prompt(`「${b.dataset.pin}」의 새 PIN(숫자 4~6자리). 바꾸면 로그인된 기기는 로그아웃됩니다.`); if (pin == null) return; const w = /^\d{4,6}$/.test(pin.trim()) ? await app.svc.famKid(b.dataset.pin, { pin: pin.trim() }) : { err: 'pinfmt' }; say(w.status === 'ok' ? 'PIN을 바꿨습니다' : idErr(w)); });
    document.querySelectorAll('#fm-box [data-link]').forEach(b => b.onclick = async () => { if (!confirm(`「${b.dataset.link}」을(를) 내 아이로 연결할까요? 연결하면 다른 부모에게는 보이지 않습니다.`)) return; const w = await app.svc.famLink(b.dataset.link); if (w.status === 'ok') famOpen('연결했습니다'); else say(idErr(w)); });
    document.querySelectorAll('#fm-box [data-par]').forEach(b => b.onclick = () => famPar(r, r.kids.find(k => k.id === b.dataset.par)));
    document.querySelectorAll('#fm-box [data-rule]').forEach(b => b.onclick = () => famRule(r.kids.find(k => k.id === b.dataset.rule))); }
  // 아이와 연결된 부모: 다른 부모 더하기·빼기
  function famPar(r, k, msg) { UI.moveBox(`<div id="fm-box"><b>👨‍👩‍👦 ${esc(k.name || k.id)}의 부모</b><p class="k-small">연결된 부모만 이 아이의 성취도·규칙을 보고 원격으로 승인할 수 있습니다. 원격 요청도 연결된 부모에게만 갑니다.</p>
      ${k.pars.map(p => `<div class="k-go" style="justify-content:space-between;align-items:center"><span>👨 ${esc(p)}${p === r.me ? ' (나)' : ''}</span>${k.pars.length > 1 ? `<button data-un="${esc(p)}">연결 끊기</button>` : ''}</div>`).join('')}
      <div style="display:flex;gap:6px;margin-top:8px"><input class="k-in" id="fp-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="함께 볼 부모 아이디" style="flex:1"><button id="fp-add">연결</button></div><div class="k-go"><button id="fr-back">뒤로</button></div><p class="l-res no" id="fm-msg">${esc(msg || '')}</p></div>`);
    const done = async (w, txt) => { if (w.status !== 'ok') { UI.Q('fm-msg').textContent = idErr(w); return; } const q = await app.svc.famList(), x = q.status === 'ok' && q.kids.find(z => z.id === k.id); if (x) famPar(q, x, txt); else famOpen(txt); };
    UI.Q('fr-back').onclick = () => famOpen(); UI.Q('fp-add').onclick = async () => { const p = UI.Q('fp-id').value.trim().toLowerCase(); if (!ID_RULE.test(p)) { UI.Q('fm-msg').textContent = idErr({ err: 'id' }); return; } done(await app.svc.famLink(k.id, p), `「${p}」 부모를 연결했습니다`); };
    document.querySelectorAll('#fm-box [data-un]').forEach(b => b.onclick = async () => { if (!confirm(`「${b.dataset.un}」 부모의 연결을 끊을까요?`)) return; done(await app.svc.famUnlink(k.id, b.dataset.un), '연결을 끊었습니다'); }); }
  function famRule(k) { const C = Object.assign({}, k.cfg || {}), val = s => typeof C[s.id] === typeof s.def ? C[s.id] : s.def;
    UI.moveBox(`<div id="fm-box"><b>👦 ${esc(k.name || k.id)} 규칙</b><p class="k-small">어느 기기에서 로그인해도 이 규칙이 걸립니다. 놀이 시간 제한과 하루 횟수 제한은 항상 켜져 있습니다.</p><div style="text-align:left">${famItems().map(s => `<div class="s-row"><label for="fr-${s.id}"><b>${s.label}</b></label>${s.type === 'toggle' ? `<input type="checkbox" id="fr-${s.id}" ${val(s) ? 'checked' : ''}>` : `<input type="range" id="fr-${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" value="${val(s)}">`}<output id="fr-${s.id}-v">${fmtSet(s, val(s))}</output></div>`).join('')}</div>
      <div class="k-go"><button class="k-primary" id="fr-save">저장</button><button id="fr-back">뒤로</button></div><p class="l-res no" id="fm-msg"></p></div>`);
    const get = s => s.type === 'toggle' ? UI.Q('fr-' + s.id).checked : +UI.Q('fr-' + s.id).value; for (const s of famItems()) UI.Q('fr-' + s.id).oninput = () => { UI.Q('fr-' + s.id + '-v').textContent = fmtSet(s, get(s)); };
    UI.Q('fr-back').onclick = () => famOpen(); UI.Q('fr-save').onclick = async () => { const cfg = {}; for (const s of famItems()) cfg[s.id] = get(s); UI.Q('fm-msg').textContent = '저장하는 중…'; const w = await app.svc.famKid(k.id, { cfg }); if (w.status === 'ok') famOpen('규칙을 저장했습니다. 켜져 있는 기기는 2분 안에 적용됩니다'); else UI.Q('fm-msg').textContent = idErr(w); }; }
  // ── 아이디 방식 켜기·끄기(관리자) ──
  function idmOpen(msg) { adminAsk(async () => { UI.moveBox('<b>🪪 아이디 방식</b><p class="k-small">불러오는 중…</p>'); const r = await app.svc.ids(adminPw); if (r.status !== 'ok') { if (r.err === 'pw') adminPw = ''; UI.moveBox(`<b>🪪 아이디 방식</b><p class="l-res no">${esc(r.http === 404 ? 'Worker가 옛 버전입니다. worker/rts01-sync.js를 다시 배포하세요' : adminErr(r))}</p>`); return; } idmDraw(r, msg); }); }
  function idmDraw(r, msg) { const RN = { '': '정하지 않음', child: '👦 아이', parent: '👨 부모' }, sel = (id, v) => `<select class="k-in" data-role="${esc(id)}" style="width:auto">${Object.entries(RN).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const np = r.accts.filter(a => a.role === 'parent').length, nk = r.accts.filter(a => a.role === 'child').length, no = r.accts.filter(a => !a.role).length;
    const row = a => `<div class="rm-card" data-row="${esc(a.id)}"><b>${esc(a.id)}</b> <small>${esc(a.name || '')} · 빛 ${a.light} · 깬 미션 ${a.done} · ${esc(ago(a.at))}${a.role ? '' : ` · <b>아직 안 정함</b>${a.was ? ' (지금 지정: ' + RN[a.was] + ')' : ''}`}</small><div style="display:flex;gap:6px;margin-top:4px">${sel(a.id, a.role || a.was)}<input class="k-in" data-sec type="password" autocomplete="off" maxlength="40" placeholder="${a.pass ? '암호 그대로' : 'PIN 그대로'}" style="flex:1"><button data-save="${esc(a.id)}">저장</button></div>${a.role === 'child' && a.pars ? `<div style="display:flex;gap:6px;margin-top:4px;align-items:center"><small style="flex:1">👨‍👩‍👦 부모: ${a.pars.length ? esc(parOf(a.pars)) : '⚠ 연결 안 됨'}</small><button data-pars="${esc(a.id)}">부모 연결</button></div>` : ''}</div>`;
    UI.moveBox(`<div id="im-box"><b>🪪 아이디 방식 ${r.on ? '— 켜짐' : '— 꺼짐'}</b><p class="k-small">켜면 모든 기기가 아이디로 로그인해야 게임을 할 수 있습니다. 부모·아이 구분, 놀이 시간·횟수, 규칙이 기기가 아니라 아이디를 따라갑니다. 켜기 전에는 지금 방식 그대로입니다.</p>
      <p class="k-small">${np ? '✅' : '⬜'} 부모 아이디 ${np}개 · ${nk ? '✅' : '⬜'} 아이 아이디 ${nk}개${no ? ` · ⚠ 정하지 않은 아이디 ${no}개(켜면 로그인할 수 없음)` : ''}</p>
      <div class="k-go"><button class="${r.on ? '' : 'k-primary'}" id="im-on">${r.on ? '아이디 방식 끄기' : '아이디 방식 켜기'}</button></div>
      <h3 class="sv-h">아이디</h3><p class="k-small">부모로 바꾸려면 새 암호를 함께 넣으세요(${PASS_TXT}). 아이는 쓰던 PIN을 그대로 두면 됩니다.</p>${r.accts.map(row).join('')}
      <div class="rm-card" data-row=""><b>새 아이디</b><div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap"><input class="k-in" id="im-id" maxlength="16" autocomplete="off" autocapitalize="off" placeholder="아이디" style="flex:1">${sel('', 'parent')}<input class="k-in" data-sec type="password" autocomplete="off" maxlength="40" placeholder="암호 또는 PIN" style="flex:1"><button data-save="">만들기</button></div></div><p class="l-res no" id="im-msg">${esc(msg || '')}</p></div>`);
    const say = m => { const e = UI.Q('im-msg'); if (e) { e.textContent = m; e.scrollIntoView({ block: 'nearest' }); } }, send = async (o, ok) => { say('저장하는 중…'); const w = await app.svc.idsSet(adminPw, o); if (w.status !== 'ok') { if (w.err === 'pw') adminPw = ''; say(['pw', 'locked', 'net', 'nosecret'].includes(w.err) ? adminErr(w) : idErr(w)); return; } if ('on' in o) await svcRun(); if (UI.Q('k-move')) idmDraw(w, ok); };
    document.querySelectorAll('#im-box [data-save]').forEach(b => b.onclick = () => { const c = b.closest('[data-row]'), id = b.dataset.save || UI.Q('im-id').value.trim().toLowerCase(), role = c.querySelector('select').value, sec = c.querySelector('[data-sec]').value.trim(), o = { id, role }; if (!ID_RULE.test(id)) { say(idErr({ err: 'id' })); return; }
      if (!b.dataset.save && r.accts.some(a => a.id === id)) { say(idErr({ err: 'exists' })); return; } if (sec) o[role === 'parent' ? 'pass' : 'pin'] = sec; send(o, `「${id}」 저장했습니다`); });
    document.querySelectorAll('#im-box [data-pars]').forEach(b => b.onclick = () => { const a = r.accts.find(x => x.id === b.dataset.pars), v = prompt(`「${a.id}」의 부모 아이디(여럿이면 쉼표로). 부모 아이디: ${r.accts.filter(x => x.role === 'parent').map(x => x.id).join(', ') || '없음'}`, a.pars.join(', ')); if (v == null) return; send({ id: a.id, pars: v.split(',').map(x => x.trim()).filter(Boolean) }, `「${a.id}」 부모 연결을 저장했습니다`); });
    UI.Q('im-on').onclick = () => { if (!confirm(r.on ? '아이디 방식을 끌까요? 기기·프로필마다 정하던 예전 방식으로 돌아갑니다. 기록은 그대로입니다.' : `아이디 방식을 켤까요? 모든 기기가 로그인해야 합니다.${no ? ` 정하지 않은 아이디 ${no}개는 로그인할 수 없습니다.` : ''}${nk ? '' : ' 아이 아이디가 아직 없습니다.'}`)) return; send({ on: !r.on }, r.on ? '껐습니다' : '켰습니다'); }; }
  document.addEventListener('visibilitychange', () => { if (!app.sync) return; if (document.visibilityState === 'visible') app.sync.pull(); else app.sync.push(); });
  setTimeout(() => app.sync && app.sync.pull(true), 1500);
  const pushTimer = setInterval(() => { if (document.visibilityState === 'visible' && liveGame() && !app.net) app.sync.pushGame(); }, 180e3); // 게임 중에도 3분마다 올린다(1분마다 하는 자동 저장을 그대로)
  setTimeout(() => { try { store.dailyBackup(app.sync.devShort()); } catch (e) {} }, 3000); // 하루 한 번 자동 백업(이 기기, 지금 프로필)
  return {
    profAcctTag, adminErr, svcRun, remoteAsk, adminAsk, parentPwOpen, svcAdmin, roleOpen, devListOpen, remoteOpen, devTimer, svcTimer, svcVis, svcOnline, profSwitch, profOpen,
    famSet, parentStart, famOpen, idmOpen, pushTimer, get adminPw() { return adminPw; }, set adminPw(v) { adminPw = v; },
    get perfNew() { return perfNew; }, set perfNew(v) { perfNew = v; }, get reqSeen() { return reqSeen; }
  };
});
