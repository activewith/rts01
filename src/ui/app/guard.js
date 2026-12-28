// guard.js — 마음의 빛 수련 화면, 보호자 확인(계산 문제·부모님 암호), 설정 화면의 보호자 묶음.
// 화면 부품(docs/구조.md): app.js가 RTS.usePart(UI, 'guard')로 붙인다. 밖의 이름은 아래 첫 줄에서 꺼내 쓰고, 나중에 생기거나 값이 바뀌는 것은 UI.이름으로 쓴다.
RTS.uiPart('guard', function (UI) {
  const {
    $, store, app, notice, esc, myName, campLoad, rolesNow, kidOn, parentOn, learnLv, growLoad, growSave, growAdd, growToday, growBonus, heartMount, heartGate, heartWrap,
    learnCard, remoteAsk
  } = UI;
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
      parentGate(() => { const q = growLoad(), k = UI.dayKey(Date.now()), arr = q.days[k] = q.days[k] || []; let n = 0;
        for (const m of L) { if (arr.includes(m.id)) continue; arr.push(m.id); q.log.push({ at: Date.now(), id: m.id, name: m.name, cat: m.cat, light: m.light }); growAdd(q, m.light, 'heart'); n += m.light; }
        growSave(q); app.sfx('research'); notice(`본부 확인 완료! 마음의 빛 +${n}`, 'ok', 5000); const m0 = L[0]; if (m0) setTimeout(() => storyFlash(G.cats[m0.cat].lead, m0.line), 300); growRender(); },
      '수련 확인(부모님): ' + L.map(m => m.name).join(', ') + ' — 정말 했다면 보호자 확인 문제를 풀어 주세요.'); }; }
  function storyFlash(who, text) { const el = $('k-growp'), d = document.createElement('div'); d.className = 'gr-say'; d.innerHTML = `<b>${esc(who)}</b><span>${esc(text)}</span>`; el.prepend(d); setTimeout(() => d.remove(), 5000); }
  // 보호자 화면: 성장 기록 보내기(지홍 성장프로젝트에 붙여 넣는 글). 학습 정답률·틀린 문제·로딩 학습·수련 기록
  function growReport() { const p = campLoad(), S = p.learnStat || {}, g = growLoad(), W = (p.learnWrong || []).slice(0, 15), now = Date.now(), r = RTS.growthRank(g.light);
    const lines = [`[엑스 커맨더 성장 기록 · ${new Date(now).toLocaleString(RTS.LOCALE)} · ${myName()} · 버전 ${RTS.BUILD || '?'}]`, `학습 수준 설정: ${RTS.LEARN_LEVELS[learnLv()]}`, `계급: ${r.name} · 빛 ${g.light}(앎 ${g.know || 0} · 마음 ${g.heart || 0})`,
      '과목별 정답(누적): ' + Object.keys(RTS.LEARN_SUBJECTS).map(k => S[k] && S[k].n ? `${RTS.LEARN_SUBJECTS[k]} ${S[k].ok}/${S[k].n}(${Math.round(S[k].ok / S[k].n * 100)}%)` : `${RTS.LEARN_SUBJECTS[k]} -`).join(', '),
      `로딩 학습(누적): ${g.lq ? `${g.lq.ok}/${g.lq.n}` : '-'}`, '최근 14일 수련(부모님 확인):'];
    for (let i = 13; i >= 0; i--) { const k = UI.dayKey(now - i * 864e5), L = g.days[k]; if (L && L.length) lines.push(`  ${k}: ` + L.map(id => (RTS.growMission(id) || { name: id }).name).join(', ')); }
    lines.push('최근 틀린 문제:'); for (const w of W) lines.push(`  ${UI.dayKey(w.at)} [${RTS.LEARN_SUBJECTS[w.sub] || w.sub}] ${w.q} → 고른 답 「${w.pick}」, 정답 「${w.ans}」`);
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
    if (!force && pwOnly()) { UI.pwGate(done, msg0.replace(/보호자 확인 문제를 (풀어 주세요|푸세요)/, '부모님 암호를 넣으세요'), o); return; } gateRemote = { done, text: (o && o.text) || msg0.replace(/\s*(—\s*)?(정말 했다면\s*)?보호자 확인 문제를 (풀어 주세요|푸세요)\.?\s*$/, ''), o: o || {} };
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
    return `<div class="s-presets"><button id="s-lock">다시 잠그기</button><button id="s-psend" title="이 기기의 보호자 설정(놀이 시간·게임 횟수·학습 미션)을 다른 기기에 복사합니다">다른 기기로 보호자 설정 보내기</button><button id="s-precv" title="다른 기기에서 보낸 보호자 설정을 이 기기에 받습니다">보호자 설정 받기</button><button id="s-growshare" title="학습 정답률·틀린 문제·마음의 빛 수련 기록을 글로 보냅니다(지홍 성장프로젝트에 붙여 넣기)">성장 기록 보내기</button></div><p class="k-small">${kidOn() ? '👦 아이로 지정된 기기(프로필)입니다. 놀이 시간·횟수 제한은 여기서 꺼도 항상 걸립니다. 시간과 횟수 숫자는 바꿀 수 있습니다' : '보호자 확인: 사칙연산·괄호 계산 문제(열 때마다 새 문제)'}</p><div class="p-report"><b>놀이 기록</b> <span>${esc(UI.playReport())}</span><br><b>놀이 횟수</b> <span>${esc(UI.gamesReport())}</span><br><b>학습 기록</b> <span>${esc(sub)}</span>
      <details${W.length ? '' : ' hidden'}><summary>최근 틀린 문제 ${W.length}개</summary><table>${W.map(w => `<tr><td>${day(w.at)}</td><td>${esc(RTS.LEARN_SUBJECTS[w.sub] || '')}</td><td>${esc(w.q)}</td><td>고른 답 「${esc(w.pick)}」 · 정답 「${esc(w.ans)}」</td></tr>`).join('')}</table><button id="s-clearwrong">틀린 문제 기록 지우기</button></details></div>`; }
  const learnStatText = () => { const p = campLoad(), S = p.learnStat || {}; const t = Object.keys(RTS.LEARN_SUBJECTS).filter(k => S[k] && S[k].n).map(k => `${RTS.LEARN_SUBJECTS[k]} ${S[k].ok}/${S[k].n}`); return t.length ? '학습 미션 맞힌 수: ' + t.join(' · ') : ''; };
  return {
    growOpen, growReport, pwOnly, parentGate, parentBar, learnStatText, get gateRemote() { return gateRemote; }, set gateRemote(v) { gateRemote = v; }
  };
});
