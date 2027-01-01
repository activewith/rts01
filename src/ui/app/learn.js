// learn.js — 학습 문제 창, 빛(성장 기록), 오늘의 마음 임무, 학습 성취도 카드, 로딩 학습.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'learn')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('learn', function (UI) {
  const {
    $, store, app, R, unlock, notice, liveGame, esc, campLoad, campSave, campLv, parentOn, learnLv, renderHome
  } = UI;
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
  const growToday = () => growLoad().days[UI.dayKey(Date.now())] || [];
  const growBonus = () => { const B = RTS.GROWTH.bonus, light = growToday().reduce((a, id) => a + ((RTS.growMission(id) || {}).light || 0), 0);
    return { light, ore: Math.min(B.maxOre, B.ore * light), gas: Math.min(B.maxGas, B.gas * light) }; };
  // ── 오늘의 마음 임무(2026-12-26) ── 첫 화면·쉬는 화면·결과 창에 나온다. 아이가 '했어요'를 누르면 확인 대기(g.pend), 부모님 확인(쉬는 시간 끝·10분 더·암호·원격 어느 것이든)에서 한 번에 확인한다
  const heartOn = () => !parentOn(), heartDay = () => UI.dayKey(Date.now());
  const heartNow = g => { const day = heartDay(), sw = g.hsw === day; return { day, sw, m: RTS.heartOf(day, sw), done: (g.hd || {})[day] || '', pend: (g.pend || []).some(x => x.day === day) }; };
  const heartName = id => (RTS.growMission(id) || { name: '' }).name;
  const heartWait = g => (g || growLoad()).pend || []; // 확인 기다리는 임무(어제 것 포함, 최대 3개)
  function heartConfirm() { const g = growLoad(), h = heartNow(g), L = heartWait(g).length ? heartWait(g) : h.done ? [] : [{ day: h.day, id: h.m.id }]; if (!L.length) return; g.hd = g.hd || {}; const m0 = RTS.heartStat(g.hd, g.hn, h.day).medal; let n = 0;
    for (const x of L) { if (g.hd[x.day]) continue; const m = RTS.growMission(x.id); if (!m) continue; g.hd[x.day] = x.id; g.hn = (g.hn || 0) + 1; (g.days[x.day] = g.days[x.day] || []).push(x.id); g.log.push({ at: Date.now(), id: m.id, name: m.name, cat: m.cat, light: m.light }); growAdd(g, m.light, 'heart'); n += m.light; }
    g.pend = []; const ks = Object.keys(g.hd).sort(); while (ks.length > 120) delete g.hd[ks.shift()]; growSave(g); const s = RTS.heartStat(g.hd, g.hn, h.day); app.sfx('research');
    notice(`❤ 마음의 빛 +${n}! ${g.hd[h.day] ? `오늘은 지원병 ${RTS.HEART.troops}기가 함께 출격해요` : ''}`, 'ok', 7000); if (s.medal && (!m0 || m0[0] !== s.medal[0])) setTimeout(() => notice(`🎖 마음 훈장 「${s.medal[1]}」을 받았어요!`, 'ok', 8000), 900); heartRedraw(); }
  const heartRedraw = () => { document.querySelectorAll('.hm-box').forEach(heartMount); if (!liveGame() && !$('k-start').hidden && app.startView === 'home') renderHome(); };
  // 이번 주 도장 7칸(월~일)
  const heartWeek = g => { const t = new Date(), w = (t.getDay() + 6) % 7; return '월화수목금토일'.split('').map((c, i) => { const k = UI.dayKey(new Date(t.getFullYear(), t.getMonth(), t.getDate() - w + i, 12).getTime()), ok = (g.hd || {})[k]; return `<i class="${ok ? 'on' : ''}${i === w ? ' now' : ''}" title="${esc(ok ? heartName(ok) : '')}">${ok ? '❤' : c}</i>`; }).join(''); };
  function heartMount(el) { if (!el) return; if (!heartOn()) { el.hidden = true; el.innerHTML = ''; return; } el.hidden = false; const g = growLoad(), h = heartNow(g), m = h.done ? RTS.growMission(h.done) || h.m : h.m, c = RTS.GROWTH.cats[m.cat], s = RTS.heartStat(g.hd, g.hn, h.day), old = heartWait(g).filter(x => x.day !== h.day);
    el.className = `hm-box${h.done ? ' done' : h.pend ? ' wait' : ''}`;
    el.innerHTML = `<div class="hm-top"><b>❤ 오늘의 마음 임무</b><span class="hm-week">${heartWeek(g)}</span></div><div class="hm-name">${h.done ? '✓ ' : ''}${esc(m.name)}</div><p>${h.done ? `해냈어요! 오늘 혼자 하는 캠페인에 지원병 ${RTS.HEART.troops}기와 보급이 함께 가요.` : h.pend ? '잘했어요! 부모님이 확인하면 완성돼요. 쉬는 시간이 끝날 때 함께 확인받아도 돼요.' : `<b>${esc(c.lead)}</b> "${esc(m.ask)}"<br><small>${esc(m.how)}</small>`}</p>
      <small class="hm-stat">마음 임무 ${s.n}일${s.streak > 1 ? ` · 🔥 ${s.streak}일 연속` : ''}${s.medal ? ` · 🎖 ${esc(s.medal[1])}` : ''}${s.next ? ` · 다음 훈장까지 ${s.next[0] - s.n}일` : ''}${old.length ? ` · 어제 임무도 확인 기다리는 중` : ''}</small>
      ${h.done ? '' : `<div class="k-go">${h.pend ? `${RTS.SYNC_URL ? '<button class="k-primary" data-h="ask">📱 부모님께 알리기</button>' : ''}<button data-h="pw">🔑 부모님이 바로 확인</button><button data-h="undo">아직이에요</button>` : `<button class="k-primary" data-h="did">했어요!</button>${h.sw ? '' : '<button data-h="swap">다른 임무로</button>'}`}</div>`}`;
    const on = (k, f) => { const b = el.querySelector(`[data-h="${k}"]`); if (b) b.onclick = () => { unlock(); f(); }; }, save = f => { const q = growLoad(); f(q); growSave(q); app.sfx('click'); heartRedraw(); };
    on('did', () => save(q => { q.pend = heartWait(q).filter(x => x.day !== h.day).slice(-2).concat({ day: h.day, id: h.m.id }); })); on('undo', () => save(q => { q.pend = heartWait(q).filter(x => x.day !== h.day); })); on('swap', () => save(q => { q.hsw = h.day; }));
    const text = `❤ 오늘의 마음 임무 「${m.name}」 했어요 (확인: ${m.how})`; on('ask', () => UI.remoteAsk({ done: heartConfirm, text, o: { kind: 'heart', noHm: true } })); on('pw', () => UI.restGate(heartConfirm, `${text}. 정말 했다면 보호자 확인 문제를 푸세요.`, { kind: 'heart', noHm: true, text })); }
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
  function learnCard(src, brief) { const r = RTS.learnReport(src || learnSrc(), UI.dayKey(Date.now())), LV = RTS.LEARN_LEVELS, pct = x => Math.round(x.ok / x.n * 100), row = (name, x) => { const g = RTS.learnGrade(x.ok, x.n); return `<div class="lc-r"><span>${esc(name)}</span><span class="lc-b"><i style="width:${pct(x)}%"></i></span><span>${x.ok}/${x.n} · ${g ? g.id + '등급' : '적음'}</span></div>`; };
    const head = !r.all.n ? `<b>📚 아직 새 학습 기록이 없습니다</b><br><small>${r.total.n ? `예전 누적 정답 ${r.total.ok}/${r.total.n} (${pct(r.total)}%). ` : ''}문제를 ${RTS.LEARN_MIN}개 넘게 풀면 수준과 등급이 나옵니다.</small>`
      : `<b>📚 ${r.level === null ? '수준: 아직 판단하기 이릅니다' : `${LV[r.level]} 수준 (${RTS.LEARN_AGES[r.level]})${r.low ? ' — 아직 어려워함' : ''}`}</b><br>정답률 ${pct(r.all)}% (${r.all.ok}/${r.all.n})${r.grade ? ' · ' + r.grade.name : ''}`;
    const facts = [r.today.n ? `오늘 ${r.today.n}문제 중 ${r.today.ok}개 맞힘` : '오늘은 아직 안 풂', r.set === null ? '' : `문제 수준 설정: ${LV[r.set]}`, r.trend === null ? '' : `지난주보다 ${r.trend > 0 ? '▲ ' + r.trend + '%p' : r.trend < 0 ? '▼ ' + -r.trend + '%p' : '같음'}`].filter(Boolean).join(' · ');
    const tip = r.advice === 'up' ? `설정한 수준을 85% 넘게 맞힙니다. ${LV[r.set + 1]} 문제로 올려도 됩니다.` : r.advice === 'down' ? `설정한 수준의 절반도 못 맞힙니다. ${LV[r.set - 1]} 문제로 낮추는 것이 맞습니다.` : '';
    const more = r.all.n ? `<div>${Object.keys(RTS.LEARN_SUBJECTS).filter(k => r.subs[k]).map(k => row(RTS.LEARN_SUBJECTS[k], r.subs[k])).join('')}</div><div style="margin-top:6px">${r.lvs.map((x, i) => x.n ? row(LV[i].replace('(취학 전)', ''), x) : '').join('')}</div><small>최근 30일 게임 문제 기준. 수준은 ${RTS.LEARN_MIN}문제 이상 풀고 70% 넘게 맞힌 가장 높은 단계이며, 정식 학력 검사가 아닙니다.</small>` : '';
    return `<div class="lc"><div class="lc-h"><span class="lc-g ${r.grade ? r.grade.id : ''}">${r.grade ? r.grade.id : '–'}</span><span>${head}</span></div><div><small>${esc(facts)}</small></div>${tip ? `<div>💡 ${esc(tip)}</div>` : ''}${more ? `<details${brief ? '' : ' open'}><summary>과목별·수준별</summary>${more}</details>` : ''}</div>`; }
  const parOf = L => (L || []).join(', '); let myPars = []; // 이 아이와 연결된 부모 아이디(서버가 알려 준다)
  // 학습 문제 기록: 과목별 맞힌 수(learnStat)·틀린 문제(learnWrong). 캠페인 학습 관문과 로딩 학습이 같이 쓴다
  // typed: 숫자판으로 넣은 수(있으면 보기 대신 이것으로 채점). key: 문제 열쇠(지문 세트는 세트 열쇠) — 틀리면 복습용으로 남기고, 맞히면 복습 목록에서 뺀다
  function learnRecord(Q, i, tag, typed, key) { key = key || Q.key; const good = typed !== undefined ? typed === Q.num : i === Q.ans, p = campLoad(), st = (p.learnStat = p.learnStat || {})[Q.subject] = p.learnStat[Q.subject] || { ok: 0, n: 0 }; st.n++; if (good) st.ok++; RTS.learnLogAdd(p, UI.dayKey(Date.now()), Q.lv === undefined ? learnLv() : Q.lv, Q.subject, good, learnLv());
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
  // 머리(.lq-top: 닫기 ✕)와 꼬리(.lq-ft: 정답 설명·다음 질문·출격)는 창 위아래에 붙어 있다. 긴 지문이 창보다 길면 버튼이 화면 밖으로 밀려, 시간이 멈춘 채 게임이 굳은 것처럼 보였다(2027-01-01, A7 Lite 세로)
  function lqDraw() { const el = LQ.el, Q = LQ.Q; if (!el || !Q) return; const p = LQ.pick, ok = p === Q.ans;
    el.innerHTML = `<div class="lq-top"><div class="lq-head"><b>📡 ${esc(RTS.STORY.loadName)}</b><span>${esc(Q.tier.name)} · ${esc(Q.name)}${LQ.parts && LQ.parts.length > 1 ? ` · 지문 ${LQ.pi + 1}/${LQ.parts.length}` : ''}</span><button class="lq-x" title="닫기">✕</button></div>
      <div class="lq-bar"><i></i></div><p class="lq-state"></p></div>
      ${learnBody(Object.assign({}, Q, { title: LQ.pi === 0 && LQ.U ? LQ.U.title : '' }))}
      <div class="lq-ch">${Q.choices.map((c, i) => `<button class="k-opt${p !== undefined && i === Q.ans ? ' l-ok' : ''}${p === i && !ok ? ' l-no' : ''}" data-i="${i}" ${p !== undefined ? 'disabled' : ''}><b>${esc(c)}</b></button>`).join('')}</div>
      <div class="lq-ft">${p === undefined ? (LQ.done ? '<div class="k-go"><button class="lq-skip">건너뛰고 출격</button></div>' : '') : `<p class="l-res ${ok ? 'ok' : 'no'}">${ok ? '해독 성공! ' : `정답은 「${esc(Q.choices[Q.ans])}」. `}${esc(Q.why)}</p>${LQ.done ? `<div class="k-go">${lqMore() ? '<button class="lq-part">다음 질문</button>' : ''}<button class="k-primary lq-go">출격!</button></div>` : `<p class="k-small lq-wait">${LQ.ok}/${LQ.n} · ${lqMore() ? '같은 지문의 다음 질문…' : '다음 신호를 받는 중…'}</p>`}`}</div>`; if (LQ.drawn !== Q) { el.scrollTop = 0; LQ.drawn = Q; }
    el.querySelector('.lq-x').onclick = () => { stopRead(); lqClose(); }; const sk = el.querySelector('.lq-skip'); if (sk) sk.onclick = () => lqClose(); const go = el.querySelector('.lq-go'); if (go) go.onclick = () => lqClose(); const pq = el.querySelector('.lq-part'); if (pq) pq.onclick = () => lqPart(); bindRead(el, Q);
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (LQ.pick !== undefined) return; const i = +b.dataset.i; LQ.pick = i; LQ.n++; const good = learnRecord(Q, i, '로딩', undefined, LQ.U && LQ.U.key); if (good) LQ.ok++; app.sfx(good ? 'research' : 'warn'); lqDraw();
      if (!LQ.done) LQ.nt = setTimeout(() => { if (!LQ.el) return; if (LQ.loading) { if (lqMore()) lqPart(); else lqNext(); } else lqDraw(); }, good ? 2200 : 4500); });
    lqTick(); }
  return {
    learnStepOf, learnTag, stopRead, learnOpen, growLoad, growSave, growAdd, growToday, growBonus, heartOn, heartNow, heartName, heartWait, heartConfirm, heartMount, heartRow,
    heartGate, heartWrap, learnCard, parOf, LQ, lqFrame, lqClose, get hmTick() { return hmTick; }, set hmTick(v) { hmTick = v; },
    get myPars() { return myPars; }, set myPars(v) { myPars = v; }
  };
});
