// perf.js — 성능 기록 수집, 그래픽 자동 조절, 성능 보고서 보내기·목록.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'perf')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('perf', function (UI) {
  const {
    $, view, store, app, R, renderMenu, notice, allItems, setValue, renderSettings, esc, myName, netSend, devOn, adminErr, adminAsk
  } = UI;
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
  async function perfFetch() { const r = await app.svc.adminPerf(UI.adminPw); if (r.status !== 'ok') { if (r.err === 'pw') UI.adminPw = ''; notice(adminErr(r), 'warn'); return false; } srvPerf = r.list || []; store.set('perfSrvSeen', String(r.now || Date.now())); UI.perfNew = 0; return true; }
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
  return {
    PERF, perfCommit, perfFrame, perfHTML, perfUpload, perfPeerSend, perfPeerRecv, perfBind, perfListOpen, get autoMs() { return autoMs; }, set autoMs(v) { autoMs = v; },
    get errN() { return errN; }, set errN(v) { errN = v; }, get errLast() { return errLast; }, set errLast(v) { errLast = v; }
  };
});
