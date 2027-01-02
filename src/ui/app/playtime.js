// playtime.js — 놀이 시간·쉬는 시간, 하루 놀이 횟수, 쉬는 시간 끝 부모님 확인.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'playtime')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('playtime', function (UI) {
  const {
    $, store, nlog, app, notice, toggleSettings, esc, netSend, kidOn, playFree, parentOn, heartMount, heartGate, heartWrap, learnCard, parOf, svcRun, remoteAsk, parentStart,
    pwOnly, parentGate
  } = UI;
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
    if (app.fi) app.fi.stop();
    if (app.wk) app.wk.stop();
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
  app.playCounting = () => document.visibilityState === 'visible' && (playFocus || (document.hasFocus && document.hasFocus())) && Date.now() - playInput < (UI.live() || (app.sp && app.sp.shown()) || (app.bk && app.bk.shown()) || (app.fi && app.fi.shown()) || (app.wk && app.wk.shown()) ? PLAY_IDLE_GAME : PLAY_IDLE) * 1000;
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
    const why = dayOut ? 'day' : 'time', over = -left, g = UI.live() || !!(app.fi && app.fi.hub && app.fi.live());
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
    if (p.moved) { play.used = Math.max(play.used, p.used); if (p.rest > (play.restUntil || 0)) { if (UI.live() || app.sp || app.bk || app.fi || app.wk) { if (UI.live()) app.toMenu(); if (app.sp) app.sp.stop(); if (app.bk) app.bk.stop(); if (app.fi) app.fi.stop(); if (app.wk) app.wk.stop(); } play.restUntil = p.rest; play.why = p.why; $('k-restp').innerHTML = ''; }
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
  async function pwGate(done, sub, o) { done = heartWrap(done, o); const mathSub = sub.replace('부모님 암호를 넣으세요', '보호자 확인 문제를 푸세요'); const el = $('k-learnp'); $('k-learn').hidden = false; UI.gateRemote = { done, text: (o && o.text) || sub, o: o || {} };
    el.innerHTML = '<h1>부모님 확인</h1><p class="k-sub">확인하는 중…</p>'; const r = await app.svc.parentProbe();
    const only = pwOnly();
    if (r.err === 'net' || (only && r.status !== 'ok')) { el.innerHTML = `<h1>부모님 확인</h1><p class="k-sub">인터넷에 연결해야 부모님 암호를 확인할 수 있어요.</p><div class="k-go"><button class="k-primary" id="pw-retry">다시 확인</button>${only ? '' : '<button id="pw-math">보호자 확인 문제로 확인</button>'}<button id="pw-cancel">취소</button></div>`;
      el.querySelector('#pw-retry').onclick = () => pwGate(done, sub, o); if (!only) el.querySelector('#pw-math').onclick = () => parentGate(done, mathSub, o); el.querySelector('#pw-cancel').onclick = () => { $('k-learn').hidden = true; }; return; }
    if (r.status !== 'ok' || !r.set) { parentGate(done, mathSub, o, true); return; } // 암호가 아직 없음(개발자 모드에서 정함) · 서버 없음 · 옛 Worker
    const draw = (msg, lock) => { el.innerHTML = `<h1>부모님 확인</h1><p class="k-sub">${esc(sub)}${UI.myPars.length ? ` <small>(부모: ${esc(parOf(UI.myPars))})</small>` : ''}</p>${heartGate(o)}${learnCard(null, true)}<div class="k-netjoin p-pin"><input class="k-in" id="pw-in" type="password" autocomplete="off" maxlength="20" placeholder="부모님 암호" ${lock ? 'disabled' : ''}><button class="k-primary" id="pw-ok" ${lock ? 'disabled' : ''}>확인</button></div><p class="l-res no" id="pw-msg">${esc(msg || '')}</p>
        <div class="k-go">${only ? '' : '<button id="pw-math2">🧮 계산 문제로 확인</button>'}${RTS.SYNC_URL ? '<button id="pw-remote">📱 부모님 기기에 요청</button>' : ''}<button id="pw-cancel">취소</button></div>`;
      if (!only) el.querySelector('#pw-math2').onclick = () => parentGate(done, mathSub, o);
      const inp = el.querySelector('#pw-in'), ok = el.querySelector('#pw-ok'); setTimeout(() => inp.focus(), 50);
      el.querySelector('#pw-cancel').onclick = () => { $('k-learn').hidden = true; }; const rb = el.querySelector('#pw-remote'); if (rb) rb.onclick = () => remoteAsk(UI.gateRemote);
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
  return {
    limPlay, pnow, clkSet, playLoad, playSave, dayKey, playReport, startRest, restMore, restEndNow, playTick, playTimer, gamesLoad, gamesLeftNum, gamesInfo, gamesReport,
    gameCount, timeUp, playPack, playAdopt, gameGate, gamesBlock, restGate, pwGate, gamesApply, get clkOk() { return clkOk; },
    get play() { return play; }, set play(v) { play = v; }, get playLast() { return playLast; }, set playLast(v) { playLast = v; },
    get playEndAt() { return playEndAt; }, set playEndAt(v) { playEndAt = v; }
  };
});
