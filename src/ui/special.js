// special.js(화면) — 특별 작전 「빛의 훈장」의 메뉴·그리기·입력. 계산은 src/engine/special.js(RTS.SP).
// app.js가 RTS.SpecialUI(host, api)로 만든다. api: { get(k), set(k,v), rank(), gate(go), count(), learn(o), learnOn(), sfx(k), music(), notice(t,k), unlock(), low() }
// 화면은 논리 크기 480×270을 화면에 맞춰 키운다. 터치: 왼쪽 아무 곳이나 눌러 끌면 이동, 오른쪽 아래 점프(종스크롤은 회피)·특수기, 오른쪽 위 멈춤. 사격은 늘 자동.
(function () {
  const SP = RTS.SP, W = SP.W, H = SP.H, GY = SP.GY, TAU = Math.PI * 2;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const FAC = [{ id: 'pioneers', name: '개척단', open: true }, { id: 'ironclad', name: '철갑회', open: false }, { id: 'swarm', name: '포자군락', open: false }];
  const INTRO = ['첫 빛의 차원문으로 회색 대지에 돌아온 개척단. 잿빛 심장은 멈췄지만, 회색 대지 곳곳에는 아직 잿빛 잔재가 남아 기계와 짐승을 홀리고 있다.',
    '본부는 특별 작전대를 꾸렸다. 이번에는 견습 지휘관이 화면 밖에서 지휘하는 것이 아니라, 대장 한별과 함께 직접 나가 싸운다.',
    '임무를 깨면 「빛의 훈장」을 받는다. 개척단 세 장을 모두 깨면 개척단 특별 훈장이 주어진다.'];

  RTS.SpecialUI = function (host, api) {
    const root = document.createElement('div'); root.className = 'sp-root'; root.hidden = true; host.appendChild(root);
    const ui = { G: null, run: null, raf: 0 };
    const load = () => { let p; try { p = JSON.parse(api.get('special') || 'null'); } catch (e) {} p = p || {}; p.ore = p.ore || 0; p.up = p.up || {}; p.ch = p.ch || {}; p.cid = p.cid || 'cadet'; p.level = p.level || 'easy'; p.fac = p.fac || 'pioneers'; return p; };
    const save = p => api.set('special', JSON.stringify(p));
    const opts = (p, cid) => ({ rank: api.rank(), badge: SP.badgeOf(p, SP.CHARS[cid].faction) });
    const passed = {}, porMode = {};

    // ════════════ 메뉴 ════════════
    function menu(msg) { stopGame(); const p = load(), cid = p.cid, C = SP.CHARS[cid], up = p.up[cid] || {}, st = SP.stats(cid, up, opts(p, cid)), chs = SP.CHAPTERS[p.fac] || [], badge = SP.badgeOf(p, p.fac);
      root.hidden = false; root.className = 'sp-root sp-menu' + (api.low() ? ' low' : '');
      const card = id => { const c = SP.CHARS[id], s = SP.stats(id, p.up[id] || {}, opts(p, id)); return `<div class="sp-char${id === cid ? ' on' : ''}" data-cid="${id}"><div class="sp-por"><canvas width="440" height="560" data-por="${id}"></canvas><span class="sp-poses">${[['idle', '서기'], ['run', '달리기'], ['aim', '사격'], ['jump', '비행']].map(([m, n]) => `<button data-pose="${m}" data-pid="${id}" class="${(porMode[id] || 'idle') === m ? 'on' : ''}">${n}</button>`).join('')}</span>${id === cid ? '<i class="sp-pick">출격 캐릭터</i>' : ''}</div><div class="sp-info"><b>${esc(c.name)}</b><small>${esc(c.blurb)}</small>
        <span class="sp-st">체력 ${s.hp} · ${esc(c.wpn.name)} · ${esc(c.sp.name)}</span>${id === 'cadet' ? `<span class="sp-st">빛 계급 ${api.rank() + 1}단계 보너스: 체력 +${(s.rank >= 2 ? 1 : 0) + (s.rank >= 4 ? 1 : 0)} · 특수기 충전 -${Math.round(4 * Math.min(6, s.rank))}%</span>` : ''}${badge ? `<span class="sp-st gold">✦ ${esc(c.badge.name)}: ${esc(c.badge.text)}</span>` : ''}${id === cid ? '' : '<button class="sp-sel">이 캐릭터로 출격</button>'}</div></div>`; };
      const chRow = (c, i) => { const open = SP.chOpen(p, p.fac, i) || api.dev(), d = p.ch[c.id] || {}, m = new Set(d.medals || []);
        return `<div class="sp-ch${open ? '' : ' lock'}"><div class="sp-cht"><b>${esc(c.title)}</b><span class="sp-med">${SP.MEDALS.map(x => `<i class="${m.has(x.id) ? 'on' : ''}" title="${esc(x.name)}: ${esc(x.text)}">${x.icon}</i>`).join('')}</span></div>
          <p>${open ? esc(c.blurb) : '앞 장을 깨면 열립니다'}</p><p class="sp-secs">${c.secs.map(s => `${s.mode === 'side' ? '🏃 걸어서' : s.mode === 'vert' ? '🚀 날아서' : '👾 보스'} · ${esc(s.name)}`).join(' → ')}</p>
          ${open ? `<button class="k-primary" data-go="${i}">출격 ▸</button>` : ''}</div>`; };
      const upRow = u => { const lv = up[u.id] || 0, cost = SP.upCost(lv), max = lv >= u.max;
        return `<div class="sp-up"><b>${esc(u.name)}</b><span class="sp-pips">${Array.from({ length: u.max }, (_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span><small>${max ? '최고 단계' : esc(u.text[lv])}</small><button data-up="${u.id}" ${max || p.ore < cost ? 'disabled' : ''}>${max ? '완료' : `◆ ${cost}`}</button></div>`; };
      root.innerHTML = `<div class="sp-wrap"><div class="sp-head"><button id="sp-back">← 첫 화면</button><div><span class="sp-kick">SPECIAL OPERATION</span><h1>특별 작전 「빛의 훈장」</h1></div><span class="sp-ore">◆ 광석 ${p.ore}</span></div>
        ${msg ? `<p class="sp-msg">${msg}</p>` : ''}
        <details class="sp-story"${Object.keys(p.ch).length ? '' : ' open'}><summary>이야기</summary>${INTRO.map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <div class="sp-tabs">${FAC.map(f => `<button class="${f.id === p.fac ? 'on' : ''}" data-fac="${f.id}" ${f.open ? '' : 'disabled'}>${esc(f.name)}${f.open ? (SP.badgeOf(p, f.id) ? ' ✦' : '') : ' 🔒 곧 열림'}</button>`).join('')}</div>
        <h3>캐릭터</h3><div class="sp-chars">${Object.keys(SP.CHARS).filter(id => SP.CHARS[id].faction === p.fac).map(card).join('')}</div>
        <h3>능력 강화 · ${esc(C.name)}</h3><div class="sp-ups">${SP.UPS.map(upRow).join('')}</div>
        <h3>임무</h3><div class="sp-lv">난이도 ${Object.keys(SP.LEVELS).map(k => `<button class="${k === p.level ? 'on' : ''}" data-lv="${k}">${SP.LEVELS[k].name}</button>`).join('')}</div>
        <div class="sp-chs">${chs.map(chRow).join('')}</div>
        ${api.dev() ? `<div class="sp-dev"><b>🛠 개발자 도구</b><button data-dev="ore">◆ 광석 +5000</button><button data-dev="max">${esc(C.name)} 강화 모두 최고</button><button data-dev="badge">특별 훈장 받기(세 장 완료 처리)</button><button data-dev="reset">특별 작전 기록 지우기</button>
          ${chs.map((c, i) => c.secs.map((sc, j) => `<button data-devsec="${i},${j}">${i + 1}-${j + 1} ${esc(sc.name)}</button>`).join('')).join('')}</div>` : ''}
        <p class="sp-help">조작 — 태블릿: 화면 왼쪽을 누른 채 끌면 이동, 오른쪽 아래 <b>점프</b>(날 때는 <b>회피</b>)·<b>특수기</b>. 사격은 저절로 한다. 키보드: 방향키·WASD 이동, Space·K 점프, L·C 특수기, P·Esc 멈춤.</p></div>`;
      pors.length = 0; root.querySelectorAll('canvas[data-por]').forEach((cv, i) => pors.push({ cv, id: cv.dataset.por, ph: i * 1.7, mode: () => porMode[cv.dataset.por] || 'idle' })); portraitLoop();
      root.querySelectorAll('[data-pose]').forEach(b => b.onclick = ev => { ev.stopPropagation(); porMode[b.dataset.pid] = b.dataset.pose; root.querySelectorAll(`[data-pid="${b.dataset.pid}"]`).forEach(x => x.classList.toggle('on', x === b)); });
      root.querySelector('#sp-back').onclick = () => close();
      root.querySelectorAll('[data-cid]').forEach(b => b.onclick = () => { api.unlock(); const q = load(); if (q.cid === b.dataset.cid) return; q.cid = b.dataset.cid; save(q); menu(); });
      root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const q = load(); q.level = b.dataset.lv; save(q); menu(); });
      root.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => { const q = load(); q.fac = b.dataset.fac; save(q); menu(); });
      root.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { api.unlock(); const q = load(), u = (q.up[q.cid] = q.up[q.cid] || {}), lv = u[b.dataset.up] || 0, cost = SP.upCost(lv); if (q.ore < cost) return; q.ore -= cost; u[b.dataset.up] = lv + 1; save(q); api.sfx('research'); menu(); });
      root.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => { const q = load(), k = b.dataset.dev;
        if (k === 'ore') q.ore += 5000; else if (k === 'max') { q.up[q.cid] = {}; for (const u of SP.UPS) q.up[q.cid][u.id] = u.max; } else if (k === 'badge') { for (const c of SP.CHAPTERS[q.fac] || []) q.ch[c.id] = { medals: (q.ch[c.id] && q.ch[c.id].medals || []).concat('clear').filter((x, i, a) => a.indexOf(x) === i), best: 0 }; } else if (k === 'reset') { save({ cid: q.cid, level: q.level, fac: q.fac }); menu('기록을 지웠습니다'); return; }
        save(q); menu(); });
      root.querySelectorAll('[data-devsec]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.devsec.split(',').map(Number); startChapter(i); ui.run.sec = j; newSection(); });
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { api.unlock(); const i = +b.dataset.go, c = SP.chapter(p.fac, i), go = () => api.gate(() => { api.count(); startChapter(i); });
        if (api.learnOn() && !passed[c.id]) api.learn({ title: c.title + ' · 작전 암호 해독', step: [-.3, 0, .3][i] + (p.level === 'hard' ? .3 : p.level === 'easy' ? -.3 : 0), passText: '해독 완료! 출격', onPass: () => { passed[c.id] = true; go(); } }); else go(); }); }
    function close() { stopGame(); cancelAnimationFrame(porRaf); root.hidden = true; root.innerHTML = ''; api.music(); if (api.onClose) api.onClose(); }

    // ════════════ 게임 ════════════
    function startChapter(ch) { const p = load(); ui.run = { fac: p.fac, ch, sec: 0, cid: p.cid, level: p.level, score: null, hp: null, seed: (Date.now() & 0xffff) + 1 }; newSection(); }
    function newSection(retry) { const R = ui.run, p = load();
      const S = SP.create(Object.assign({ fac: R.fac, ch: R.ch, sec: R.sec, cid: R.cid, up: p.up[R.cid] || {}, level: R.level, seed: R.seed + R.sec * 977 + (R.tries || 0) * 31, carry: R.score }, opts(p, R.cid)));
      if (ui.theme !== S.sec.theme) { RTS.SPART.flush(); ui.theme = S.sec.theme; }
      if (R.hp != null && !retry) S.p.hp = Math.min(S.st.hp, R.hp + 2); S.state = 'say'; S.sayI = 0; S.banner = 0; ui.G = S; ui.shake = 0; buildGame(); api.music(); }
    let cv, cx, scale = 1, ox = 0, oy = 0, last = 0, acc = 0;
    const inp = { x: 0, y: 0, jump: false, jumpHit: false, sp: false }, keys = {}, ptr = new Map(); let touchUI = 'ontouchstart' in window, stick = null;
    function buildGame() { cancelAnimationFrame(porRaf); root.hidden = false; root.className = 'sp-root sp-game'; root.innerHTML = `<canvas class="sp-cv"></canvas><div class="sp-over" hidden></div>`; cv = root.querySelector('canvas'); cx = cv.getContext('2d'); fit();
      cv.onpointerdown = pDown; cv.onpointermove = pMove; cv.onpointerup = cv.onpointercancel = pUp; cancelAnimationFrame(ui.raf); last = performance.now(); acc = 0; ui.raf = requestAnimationFrame(loop); }
    function fit() { if (!cv) return; const r = root.getBoundingClientRect(), dpr = api.low() ? .7 : Math.min(window.devicePixelRatio || 1, 1.5); /* 저사양: 화면보다 작게 그려 늘린다(칠하는 양이 절반) */ cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      scale = Math.min(cv.width / W, cv.height / H); ox = (cv.width - W * scale) / 2; oy = (cv.height - H * scale) / 2; }
    window.addEventListener('resize', fit);
    function stopGame() { cancelAnimationFrame(ui.raf); ui.raf = 0; ui.G = null; cv = null; }
    const toLogic = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return { x: ((e.clientX - r.left) * k - ox) / scale, y: ((e.clientY - r.top) * k - oy) / scale }; };
    const BTN = { jump: { x: W - 52, y: H - 50, r: 32 }, sp: { x: W - 124, y: H - 38, r: 24 }, pause: { x: W - 18, y: 16, r: 13 } };
    const inBtn = (q, b) => Math.hypot(q.x - b.x, q.y - b.y) < b.r + 6;
    function pDown(e) { e.preventDefault(); api.unlock(); if (e.pointerType === 'touch') touchUI = true; const q = toLogic(e), S = ui.G; if (!S) return;
      if (S.state === 'say') { advanceSay(); return; }
      if (inBtn(q, BTN.pause)) { pause(); return; }
      if (touchUI && inBtn(q, BTN.jump)) { ptr.set(e.pointerId, 'jump'); inp.jump = true; inp.jumpHit = true; return; }
      if (touchUI && inBtn(q, BTN.sp)) { ptr.set(e.pointerId, 'sp'); inp.sp = true; return; }
      if (q.x < W * .6) { ptr.set(e.pointerId, 'stick'); stick = { id: e.pointerId, ox: q.x, oy: q.y, x: q.x, y: q.y }; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); } }
    function pMove(e) { if (stick && e.pointerId === stick.id) { const q = toLogic(e); stick.x = q.x; stick.y = q.y; } }
    function pUp(e) { const k = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (k === 'jump') inp.jump = false; if (stick && e.pointerId === stick.id) stick = null; }
    const KEYS = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'dn', s: 'dn', S: 'dn', ' ': 'jump', k: 'jump', K: 'jump', x: 'jump', X: 'jump', l: 'sp', L: 'sp', c: 'sp', C: 'sp' };
    window.addEventListener('keydown', e => { if (!ui.G || root.hidden) return; const k = KEYS[e.key]; if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { pause(); e.preventDefault(); return; }
      if (ui.G.state === 'say' && (k === 'jump' || e.key === 'Enter')) { advanceSay(); e.preventDefault(); return; } if (!k) return; e.preventDefault(); if (e.repeat) return; keys[k] = true; if (k === 'jump') inp.jumpHit = true; if (k === 'sp') inp.sp = true; touchUI = false; });
    window.addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) keys[k] = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.G && ui.G.state === 'play') pause(); });
    function readInput() { let x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.dn ? 1 : 0) - (keys.u ? 1 : 0);
      if (stick) { const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy), m = Math.min(1, d / 34); if (d > 4) { x = dx / d * m; y = dy / d * m; } if (ui.G.mode === 'side') { x = Math.abs(x) < .25 ? 0 : Math.sign(x) * Math.min(1, Math.abs(x) * 1.4); } }
      inp.x = x; inp.y = y; inp.jump = inp.jump || !!keys.jump; return inp; }
    function advanceSay() { const S = ui.G, L = S.sec.say || []; S.sayI++; api.sfx('click'); if (S.sayI >= L.length) { S.state = 'play'; S.banner = 1.6; } }
    function pause() { const S = ui.G; if (!S || S.state !== 'play') return; S.state = 'pause'; overlay(`<h2>멈춤</h2><div class="k-go"><button class="k-primary" data-o="go">계속</button><button data-o="retry">이 구간 다시</button><button data-o="quit">작전 그만하기</button></div>`); }
    function overlay(html) { const el = root.querySelector('.sp-over'); if (!el) return; el.hidden = !html; el.innerHTML = html || '';
      el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { api.unlock(); const o = b.dataset.o; el.hidden = true;
        if (o === 'go') { ui.G.state = 'play'; last = performance.now(); } else if (o === 'retry') { ui.run.tries = (ui.run.tries || 0) + 1; if (ui.G.state !== 'dead') ui.run.score = Object.assign({}, ui.G.o.carry || {}); newSection(true); }
        else if (o === 'quit') menu('작전을 그만뒀습니다. 이번 장에서 모은 광석은 받지 못했어요.'); else if (o === 'menu') menu(); else if (o === 'next') startChapter(ui.run.ch + 1); }); }
    // ── 한 프레임 ──
    function loop(now) { ui.raf = requestAnimationFrame(loop); const S = ui.G; if (!S || !cv) return; let dt = Math.min(.05, (now - last) / 1000); last = now;
      if (S.state === 'play') { acc += dt; const i = readInput(); ui.lastInp = { x: i.x, y: i.y, jump: i.jump }; while (acc >= 1 / 60) { SP.step(S, i, 1 / 60); acc -= 1 / 60; i.jumpHit = false; i.sp = false; if (S.state !== 'play') break; } handleEvents(S); after(S); }
      if (S.banner > 0) S.banner -= dt; ui.shake = Math.max(0, ui.shake - dt); draw(S, now / 1000); }
    let shotN = 0;
    function handleEvents(S) { for (const e of S.ev) { const k = e.k;
        if (k === 'shot') { if (++shotN % 3 === 0) api.sfx('gun'); } else if (k === 'boom') api.sfx('boom'); else if (k === 'bigboom' || k === 'bossDown') { api.sfx('bigboom'); ui.shake = .6; } else if (k === 'hurt' || k === 'fall') { api.sfx('thump'); ui.shake = .25; }
        else if (k === 'ore') api.sfx('click'); else if (k === 'heal' || k === 'aegis') api.sfx('heal'); else if (k === 'rescue') api.sfx('ok'); else if (k === 'special') api.sfx(e.kind === 'snipe' ? 'zap' : 'bigboom');
        else if (k === 'lock' || k === 'warn') api.sfx('warn'); else if (k === 'unlock') { api.sfx('ok'); S.go = 2; } else if (k === 'dead') api.sfx('bigboom'); }
      S.ev.length = 0; }
    function after(S) { const R = ui.run;
      if (S.state === 'dead') { R.score = Object.assign({}, S.o.carry || {}, { deaths: S.score.deaths }); overlay(`<h2>쓰러졌다…</h2><p>${esc(SP.CHARS[R.cid].name)}가 쓰러졌습니다. 이 구간 처음부터 다시 할 수 있어요.<br><small>쓰러지면 이번 장의 용맹 훈장은 받을 수 없어요.</small></p><div class="k-go"><button class="k-primary" data-o="retry">이 구간 다시</button><button data-o="quit">작전 그만하기</button></div>`); }
      else if (S.state === 'won') { S.state = 'done'; R.score = Object.assign({}, S.score); R.hp = S.p.hp; api.sfx('ok');
        setTimeout(() => { if (ui.G !== S) return; if (R.sec < S.C.secs.length - 1) { R.sec++; R.tries = 0; newSection(); } else chapterDone(); }, 1600); } }
    function chapterDone() { const R = ui.run, p = load(), C = SP.chapter(R.fac, R.ch), d = p.ch[C.id] || {}, had = SP.badgeOf(p, R.fac);
      const res = SP.finish(R.fac, R.ch, R.score, d.medals); p.ch[C.id] = { medals: res.medals, best: Math.max(d.best || 0, R.score.ore) }; p.ore += res.ore; save(p);
      const nowBadge = SP.badgeOf(p, R.fac), next = R.ch + 1 < (SP.CHAPTERS[R.fac] || []).length;
      api.sfx('built'); ui.G.state = 'result';
      overlay(`<h2>${esc(C.title)} 완료!</h2><div class="sp-res">${SP.MEDALS.map(m => `<div class="${res.ok[m.id] ? 'on' : ''}${res.fresh.includes(m.id) ? ' new' : ''}"><span>${m.icon}</span><b>${esc(m.name)}</b><small>${esc(m.text)}${res.fresh.includes(m.id) ? ' · 새 훈장 +' + SP.BONUS.medal : res.ok[m.id] ? ' · 이미 받음' : ''}</small></div>`).join('')}</div>
        <p>구조 ${R.score.cages}/3 · 물리친 적 ${R.score.kills}/${R.score.spawned} · 쓰러짐 ${R.score.deaths}번</p><p class="sp-gain">◆ 광석 +${res.ore} (모은 광석 ${R.score.ore} + 완료 보너스 ${SP.BONUS.clear[R.ch]}${res.fresh.length ? ' + 새 훈장 ' + res.fresh.length * SP.BONUS.medal : ''})</p>
        ${nowBadge && !had ? `<div class="sp-badge"><b>✦ 개척단 특별 훈장 「빛의 훈장」</b><p>대장 한별 — ${esc(SP.CHARS.hanbyeol.badge.name)}: ${esc(SP.CHARS.hanbyeol.badge.text)}<br>견습 지휘관 — ${esc(SP.CHARS.cadet.badge.name)}: ${esc(SP.CHARS.cadet.badge.text)}</p><p>대장 한별: "잘했다, 견습 지휘관. 이제 너는 화면 밖의 지휘관이 아니라, 함께 싸운 동료다."</p></div>` : ''}
        <div class="k-go">${next ? '<button class="k-primary" data-o="next">다음 장 ▸</button>' : ''}<button ${next ? '' : 'class="k-primary"'} data-o="menu">강화·목록으로</button></div>`); }

    // ════════════ 그리기(2026-12 개편, 그림은 src/ui/spart.js) ════════════
    const ART = RTS.SPART, PXK = 39 / 48; // 주인공 키 = 논리 34px
    const parts = []; // 화면 전용 입자(폭발 파편·연기·불씨·먼지)
    const addP = (x, y, n, o) => { for (let i = 0; i < n; i++) { if (parts.length > (api.low() ? 120 : 320)) parts.shift(); const a = Math.random() * TAU, sp = (o.sp || 80) * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.sin(a) * sp + (o.vy || 0), g: o.g || 0, life: (o.life || .6) * (.6 + Math.random() * .6), t: 0, r: (o.r || 2) * (.6 + Math.random() * .8), col: o.col, k: o.k || 'spark', grow: o.grow || 0 }); } };
    function burst(x, y, big) { addP(x, y, big ? 40 : 14, { sp: big ? 160 : 110, life: .55, r: 1.6, col: [255, 200, 110], k: 'spark' }); addP(x, y, big ? 16 : 6, { sp: big ? 50 : 30, life: big ? 1.6 : 1, r: big ? 7 : 4, grow: big ? 14 : 8, col: [70, 66, 78], k: 'smoke', vy: -20 });
      addP(x, y, big ? 14 : 5, { sp: big ? 180 : 120, life: 1, r: 1.8, col: [120, 120, 130], k: 'debris', g: 420 }); }
    function draw(S, T) { const c = cx, px = scale * PXK; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
      const sh = ui.shake > 0 ? (Math.random() - .5) * 7 * ui.shake : 0; c.setTransform(scale, 0, 0, scale, ox + sh * scale, oy + sh * scale * .6);
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.imageSmoothingEnabled = true;
      const camX = S.mode === 'side' && !S.boss ? S.cam.x : (S.boss && S.sec.theme === 'train' ? S.t * 160 : 0); bg(c, S, camX, T);
      c.save(); c.translate(S.mode === 'side' && !S.boss ? -camX : 0, 0);
      if (S.mode === 'side') terrain(c, S, S.boss ? 0 : camX, T);
      for (const w of S.warn) warnDraw(c, S, w, T);
      for (const it of S.items) item(c, it, T);
      for (const e of S.foes) { ART.foe(c, e, S, T, scale); if (!SP.FOES[e.type].boss && !SP.FOES[e.type].cage && e.hp < e.hpMax) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(e.x - 1, e.y - 6, e.w + 2, 3.5); c.fillStyle = e.hp / e.hpMax < .35 ? '#ff6a6a' : '#ffd060'; c.fillRect(e.x, e.y - 5.4, e.w * Math.max(0, e.hp / e.hpMax), 2.2); } }
      player(c, S, T, px);
      c.globalCompositeOperation = 'lighter'; const gP = ART.glow(scale, 'rgba(255,236,150,1)', 6);
      const lowG = api.low(); for (const b of S.pb) { c.strokeStyle = 'rgba(255,250,220,.95)'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .022, b.y - b.vy * .022); c.stroke(); if (!lowG) c.drawImage(gP.cv, b.x - 6, b.y - 6, 12, 12); }
      for (const b of S.eb) ebullet(c, b, T);
      c.globalCompositeOperation = 'source-over';
      for (const f of S.fx) fxDraw(c, f, S, T);
      stepParts(c, S, T);
      c.restore(); fore(c, S, camX, T); c.restore();
      if (S.flash > 0) { c.fillStyle = `rgba(255,255,240,${S.flash})`; c.fillRect(0, 0, W, H); S.flash = Math.max(0, S.flash - .04); }
      hud(c, S, T); if (touchUI && S.state === 'play') controls(c, S); if (S.state === 'say') sayBox(c, S, T); }
    // 배경: 미리 그린 띠를 겹겹이(가로 = 시차, 세로 = 위에서 아래로 흐름)
    // 그림 파일 배경(art/sp/bg_*.webp): 가로 = 화면 높이에 맞춰 좌우를 뒤집어 번갈아 이어 붙임(시차), 세로 = 화면 폭에 맞춰 위아래로 뒤집어 이어 붙여 흐름
    const BGIMG = { mine: 'bg_mine', train: 'bg_train', fortress: 'bg_fortress', shaft: 'bg_shaft', canyon: 'bg_canyon', sky: 'bg_sky' };
    function bgImg(c, S, camX, vert) { const im = RTS.SP_IMG && RTS.SP_IMG.get(vert ? ({ mine: 'bg_shaft', train: 'bg_canyon' }[S.sec.theme] || BGIMG[S.sec.theme]) : BGIMG[S.sec.theme]); if (!im) return false;
      const iw = im.naturalWidth, ih = im.naturalHeight;
      if (vert) { const dw = W, dh = W * ih / iw, y0 = ((S.dist || S.t * 40) * .5) % (dh * 2) - dh * 2;
        for (let k = 0; k < 6; k++) { const y = y0 + k * dh; if (y > H || y + dh < 0) continue; if (k % 2) { c.save(); c.translate(0, y + dh); c.scale(1, -1); c.drawImage(im, 0, -.75, dw, dh + 1.5); c.restore(); } else c.drawImage(im, 0, y - .75, dw, dh + 1.5); } }
      else { const dh = H, dw = H * iw / ih, off = ((camX * .3) % (dw * 2) + dw * 2) % (dw * 2);
        for (let k = 0; k < 4; k++) { const x = -off + k * dw; if (x > W || x + dw < 0) continue; if (k % 2) { c.save(); c.translate(x + dw, 0); c.scale(-1, 1); c.drawImage(im, -.75, 0, dw + 1.5, dh); c.restore(); } else c.drawImage(im, x - .75, 0, dw + 1.5, dh); } }
      return true; }
    function bg(c, S, camX, T) { const th = S.sec.theme, n = ART.LAYERS_N[th] || 2, vert = S.mode === 'vert';
      const back = th === 'mine' ? '#120d0a' : th === 'fortress' ? '#0e0c16' : '#000'; c.fillStyle = back; c.fillRect(0, 0, W, H);
      const low = api.low(), pic = bgImg(c, S, camX, vert); for (let i = 0; i < n && !pic; i++) { if (!vert && i === 2) continue; if (low && i === 0 && n > 1) continue; const L = ART.layer(th, i, low ? scale * .6 : scale); // 저사양: 먼 층 생략, 띠 해상도 낮춤
        if (vert) { if (th === 'sky' && i === 0) { c.drawImage(L.cv, -240, 0, 960, 270); continue; } // 하늘 바탕은 고정
          const sp = [.15, .55, 1.1][i], y0 = ((S.dist || S.t * 40) * sp) % 540 - 540; // 위아래로 뒤집은 띠를 번갈아 이어 붙인다(이음매가 안 보인다)
          for (let k = 0; k < 4; k++) { const y = y0 + k * 270; if (y > H || y + 270 < 0) continue; if (k % 2) { c.save(); c.translate(0, y + 270); c.scale(1, -1); c.drawImage(L.cv, -240, -.75, 960, 271.5); c.restore(); } else c.drawImage(L.cv, -240, y - .75, 960, 271.5); } } // 띠끼리 살짝 겹쳐 틈(가는 선)을 없앤다
        else { const sp = [.12, .4][i], off = (camX * sp) % 960; for (const k of [0, 1]) c.drawImage(L.cv, -off + k * 960, 0, 960, 270); } }
      // 떠다니는 먼지·불씨·빛가루
      const col = th === 'mine' || th === 'shaft' ? '255,190,110' : th === 'fortress' ? '200,150,255' : th === 'train' || th === 'canyon' ? '255,220,170' : '255,255,255';
      for (let i = 0; i < (api.low() ? 10 : 26); i++) { const x = ((i * 97.3 - camX * (.2 + (i % 4) * .15)) % W + W) % W, y = ((i * 53.7 + (vert ? (S.dist || 0) * (.6 + (i % 3) * .3) : T * (6 + i % 5) * (th === 'mine' ? -1 : 1))) % H + H) % H;
        c.fillStyle = `rgba(${col},${.25 + (i % 4) * .1})`; c.fillRect(x, y, 1 + (i % 3) * .5, 1 + (i % 3) * .5); } }
    function fore(c, S, camX, T) { if (S.mode !== 'side' || api.low()) return; const n = ART.LAYERS_N[S.sec.theme]; if (n < 3) return; const L = ART.layer(S.sec.theme, 2, scale), off = (camX * 1.25) % 960;
      c.globalAlpha = .9; for (const k of [0, 1]) c.drawImage(L.cv, -off + k * 960, 0, 960, 270); c.globalAlpha = 1;
      if (S.sec.theme === 'mine' || S.sec.theme === 'fortress') { const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } }
    function terrain(c, S, camX, T) { const th = S.sec.theme, segs = S.boss ? [[0, W, GY]] : S.sec.ground, pat = ART.groundPat(c, th, scale);
      for (const [x0, x1, y] of segs) { if (x1 < camX - 10 || x0 > camX + W + 10) continue;
        if (th === 'train') { const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#6a707c'); g.addColorStop(1, '#2a2e36'); c.fillStyle = g; c.fillRect(x0 + 4, y + 4, x1 - x0 - 8, H - y - 18);
          c.fillStyle = '#8a909c'; c.fillRect(x0, y, x1 - x0, 5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0, y, x1 - x0, 1); c.strokeStyle = '#0b1018'; c.lineWidth = 1; c.strokeRect(x0 + 4, y + 4, x1 - x0 - 8, H - y - 18);
          for (let wx = x0 + 18; wx < x1 - 24; wx += 34) { c.fillStyle = 'rgba(255,214,140,.55)'; c.fillRect(wx, y + 12, 20, 9); c.strokeStyle = '#2a2e36'; c.strokeRect(wx, y + 12, 20, 9); }
          c.fillStyle = '#3a2e2a'; c.fillRect(x0 + 2, y + 28, x1 - x0 - 4, 3); for (let wx = x0 + 26; wx < x1 - 16; wx += 64) { const ang = (S.t * 12 + wx) % TAU; c.fillStyle = '#1c1e24'; c.beginPath(); c.arc(wx, H - 9, 9, 0, TAU); c.fill(); c.strokeStyle = '#6a707c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(wx, H - 9); c.lineTo(wx + Math.cos(ang) * 8, H - 9 + Math.sin(ang) * 8); c.stroke(); }
          c.fillStyle = '#2a1a14'; c.fillRect(x1 - 2, y + 20, 6, 4); continue; }
        c.fillStyle = pat; c.save(); c.translate(0, 0); c.fillRect(x0, y, x1 - x0, H - y); c.restore();
        const g = c.createLinearGradient(0, y, 0, y + 30); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = g; c.fillRect(x0, y + 6, x1 - x0, H - y);
        if (th === 'fortress') { c.fillStyle = '#6a6290'; c.fillRect(x0, y, x1 - x0, 4); c.fillStyle = `rgba(190,140,255,${.55 + .3 * Math.sin(T * 3 + x0)})`; c.fillRect(x0 + 4, y + 5, x1 - x0 - 8, 1.4); }
        else { c.fillStyle = '#8a6a48'; c.fillRect(x0, y, x1 - x0, 3); c.fillStyle = 'rgba(255,220,160,.35)'; c.fillRect(x0, y, x1 - x0, 1); for (let gx = x0 + 6; gx < x1 - 4; gx += 11) { c.fillStyle = '#5a4430'; c.beginPath(); c.arc(gx, y + 1, 2 + (gx % 3), Math.PI, TAU); c.fill(); } }
        c.strokeStyle = '#0b1018'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, H); c.lineTo(x0, y); c.lineTo(x1, y); c.lineTo(x1, H); c.stroke(); }
      for (const [x, y, w] of S.sec.plats || []) { if (x + w < camX || x > camX + W) continue; const g = c.createLinearGradient(0, y, 0, y + 9);
        if (th === 'fortress') { g.addColorStop(0, '#7a72a0'); g.addColorStop(1, '#3a3456'); } else if (th === 'train') { g.addColorStop(0, '#9aa0ac'); g.addColorStop(1, '#4a4e58'); } else { g.addColorStop(0, '#b08a5a'); g.addColorStop(1, '#5a3c20'); }
        c.fillStyle = g; c.fillRect(x, y, w, 9); c.strokeStyle = '#0b1018'; c.lineWidth = 1; c.strokeRect(x, y, w, 9); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 1, y + 1, w - 2, 1);
        c.fillStyle = 'rgba(0,0,0,.35)'; for (let q = x + 6; q < x + w - 4; q += 12) c.fillRect(q, y + 3, 1.2, 5); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 3, y + 9, w - 6, 3); }
      if (S.locked) { const lx = S.locked + W - 8; c.save(); c.globalCompositeOperation = 'lighter'; const gr = c.createLinearGradient(lx - 20, 0, lx + 8, 0); gr.addColorStop(0, 'rgba(255,60,80,0)'); gr.addColorStop(1, `rgba(255,70,90,${.45 + .25 * Math.sin(T * 8)})`); c.fillStyle = gr; c.fillRect(lx - 20, 0, 28, H); c.restore(); }
      if (!S.boss) { const fx = S.len - 34, gy2 = SP.groundAt(S, fx) || GY; c.fillStyle = '#c8ccd6'; c.fillRect(fx, gy2 - 62, 2.5, 62); const wv = Math.sin(T * 6) * 2; c.fillStyle = '#3a8ee6'; c.beginPath(); c.moveTo(fx + 2.5, gy2 - 62); c.quadraticCurveTo(fx + 14, gy2 - 64 + wv, fx + 26, gy2 - 58 + wv); c.lineTo(fx + 26, gy2 - 46 + wv); c.quadraticCurveTo(fx + 14, gy2 - 52 + wv, fx + 2.5, gy2 - 48); c.fill(); c.fillStyle = '#ffd968'; c.beginPath(); c.arc(fx + 14, gy2 - 54 + wv * .6, 3, 0, TAU); c.fill(); } }
    function item(c, it, T) { const b = Math.sin(T * 5 + it.x) * 1.2; c.save(); c.translate(it.x, it.y + b);
      if (!api.low()) { c.globalCompositeOperation = 'lighter'; const gl = ART.glow(scale, it.k === 'ore' ? 'rgba(255,190,80,1)' : 'rgba(90,255,140,1)', 10); c.globalAlpha = .55 + .2 * Math.sin(T * 6); c.drawImage(gl.cv, -10, -10, 20, 20); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      if (it.k === 'ore') { c.rotate(Math.sin(T * 2 + it.x) * .25); const g = c.createLinearGradient(-4, -6, 4, 6); g.addColorStop(0, '#fff2c0'); g.addColorStop(.4, '#ffc04a'); g.addColorStop(1, '#a8641c'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -6.5); c.lineTo(4.4, -1.2); c.lineTo(2.6, 5.2); c.lineTo(-2.6, 5.2); c.lineTo(-4.4, -1.2); c.closePath(); c.fill(); c.strokeStyle = '#5a3410'; c.lineWidth = .8; c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(-1, -5); c.lineTo(1.6, -1.6); c.lineTo(-1.6, -1); c.fill(); }
      else { c.fillStyle = '#e8fff0'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.strokeStyle = '#1a6a3a'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#2fcf6f'; c.fillRect(-4, -1.4, 8, 2.8); c.fillRect(-1.4, -4, 2.8, 8); }
      c.restore(); }
    // 주인공: 몸(저장 그림) + 팔·총(조준) + 빛
    function player(c, S, T, px) { const p = S.p, id = S.o.cid, flick = p.inv > 0 && Math.floor(T * 20) % 2 && S.state === 'play', fl = p.fire > S.st.int * .55 ? 1 : 0;
      const cxp = p.x + p.w / 2;
      if (!api.low()) { c.save(); c.globalCompositeOperation = 'lighter'; const gl = ART.glow(scale, id === 'hanbyeol' ? 'rgba(255,214,110,1)' : 'rgba(120,230,255,1)', 26); c.globalAlpha = .35 + .1 * Math.sin(T * 3); c.drawImage(gl.cv, cxp - 26, p.y + p.h / 2 - 26, 52, 52); c.restore(); }
      if (flick) c.globalAlpha = .45;
      if (S.mode === 'vert') { c.save(); c.translate(cxp, p.y + 9); c.scale(1.3, 1.3); ART.drawFly(c, id, T, (ui.lastInp || {}).x || 0, fl); c.restore(); }
      else { const pose = !p.ground ? { air: S.st.air === 'hover' && (ui.lastInp || {}).jump && p.vy >= 0 && p.hover > 0 ? 'hover' : p.vy < 0 ? 'jump' : 'fall', t: T } : Math.abs(p.vx) > 5 ? { run: (S.t * 1.7) % 1, t: T } : { t: T };
        const b = ART.body(id, pose, px), k = PXK; c.save(); c.translate(cxp, p.y + p.h); c.scale(p.face * k, k); c.drawImage(b.cv, -b.S * .5, -b.S * .86, b.S, b.S);
        let aim = 0; const inp = ui.lastInp || {}; if (inp.y < -.5) aim = Math.abs(inp.x) > .3 ? -Math.PI / 4 : -Math.PI / 2 + .1; else { const a = SP.autoAim(S); if (a != null) { aim = p.face > 0 ? a : Math.PI - a; if (aim > Math.PI) aim -= TAU; aim = Math.max(-1.3, Math.min(.8, aim)); } }
        ART.arms(c, id, b.sh, aim, fl ? .6 : 0, fl); c.restore();
        if (pose.air === 'hover') { c.save(); c.globalCompositeOperation = 'lighter'; for (const q of [-3, 3]) { const L = 10 + Math.random() * 5; const g = c.createLinearGradient(0, p.y + p.h, 0, p.y + p.h + L); g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(cxp + q * p.face - 2, p.y + p.h - 2); c.lineTo(cxp + q * p.face, p.y + p.h + L); c.lineTo(cxp + q * p.face + 2, p.y + p.h - 2); c.fill(); } c.restore(); } }
      c.globalAlpha = 1;
      if (p.aegis) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(150,230,255,${.55 + .3 * Math.sin(T * 5)})`; c.lineWidth = 1.6; c.beginPath(); c.arc(cxp, p.y + p.h / 2 - 2, 19, 0, TAU); c.stroke(); c.restore(); } }
    function ebullet(c, b, T) { if (b.rock) { c.globalCompositeOperation = 'source-over'; const g = c.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, b.r); g.addColorStop(0, '#9a8a7a'); g.addColorStop(1, '#3a2e24'); c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.strokeStyle = '#0b1018'; c.lineWidth = 1; c.stroke(); c.globalCompositeOperation = 'lighter'; return; }
      const col = b.missile ? 'rgba(255,140,90,1)' : b.shell ? 'rgba(255,190,110,1)' : 'rgba(230,120,255,1)', r = b.r + 5, g = ART.glow(scale, col, 9); c.drawImage(g.cv, b.x - r, b.y - r, r * 2, r * 2);
      if (b.missile) { c.strokeStyle = 'rgba(255,200,150,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .06, b.y - b.vy * .06); c.stroke(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r * .55, 0, TAU); c.fill(); }
    function fxDraw(c, f, S, T) { const k = f.t / (f.life || .5);
      if (!f.seen) { f.seen = true; if (f.k === 'boom') burst(f.x, f.y, false); else if (f.k === 'bigboom') { burst(f.x, f.y, true); S.flash = .5; } else if (f.k === 'spark') addP(f.x, f.y, 3, { sp: 90, life: .25, r: 1.2, col: [255, 240, 180] }); else if (f.k === 'free') addP(f.x, f.y, 16, { sp: 70, life: .9, r: 1.6, col: [255, 224, 120], vy: -40 }); else if (f.k === 'hurt') addP(f.x, f.y, 8, { sp: 80, life: .4, r: 1.6, col: [255, 90, 90] }); }
      c.save(); c.globalCompositeOperation = 'lighter';
      if (f.k === 'boom' || f.k === 'bigboom') { const r = (f.r || 16) * (.6 + k * 1.1) * (f.k === 'bigboom' ? 1.6 : 1); const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); g.addColorStop(0, `rgba(255,255,220,${1 - k})`); g.addColorStop(.35, `rgba(255,190,80,${.9 * (1 - k)})`); g.addColorStop(1, 'rgba(255,80,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
        c.strokeStyle = `rgba(255,230,180,${.6 * (1 - k)})`; c.lineWidth = 2 * (1 - k) + .5; c.beginPath(); c.arc(f.x, f.y, r * 1.3, 0, TAU); c.stroke(); }
      else if (f.k === 'nova') { const r = f.r * (.25 + k * .85); const g = c.createRadialGradient(f.x, f.y, r * .6, f.x, f.y, r); g.addColorStop(0, 'rgba(255,250,210,0)'); g.addColorStop(.85, `rgba(255,240,170,${.8 * (1 - k)})`); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + k; c.strokeStyle = `rgba(255,255,230,${1 - k})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(f.x + Math.cos(a) * r * .5, f.y + Math.sin(a) * r * .5); c.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); c.stroke(); } }
      else if (f.k === 'beam') { const a = 1 - k, wdt = 10 * a + 2; const g = f.dir === 'up' ? c.createLinearGradient(f.x - wdt, 0, f.x + wdt, 0) : c.createLinearGradient(0, f.y - wdt, 0, f.y + wdt); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(.5, `rgba(255,255,240,${a})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g;
        if (f.dir === 'up') c.fillRect(f.x - wdt, 0, wdt * 2, f.y); else if (f.dir === 'right') c.fillRect(f.x, f.y - wdt, W + 400, wdt * 2); else c.fillRect(f.x - W - 400, f.y - wdt, W + 400, wdt * 2); }
      else if (f.k === 'hurt') { c.strokeStyle = `rgba(255,90,90,${1 - k})`; c.lineWidth = 2.5; c.beginPath(); c.arc(f.x, f.y, 8 + k * 18, 0, TAU); c.stroke(); }
      else if (f.k === 'ring') { c.strokeStyle = `rgba(150,230,255,${1 - k})`; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, 12 + k * 20, 0, TAU); c.stroke(); }
      else if (f.k === 'jet' || f.k === 'puff') { c.fillStyle = `rgba(255,${f.k === 'jet' ? 200 : 255},${f.k === 'jet' ? 110 : 255},${.6 - k})`; c.beginPath(); c.arc(f.x, f.y + k * 8, 3 + k * 5, 0, TAU); c.fill(); }
      c.restore();
      if (f.k === 'free' || f.k === 'pick') { c.font = `bold ${f.k === 'free' ? 11 : 8}px sans-serif`; c.textAlign = 'center'; c.lineWidth = 2.5; c.strokeStyle = `rgba(0,0,0,${.7 * (1 - k)})`; const txt = f.k === 'free' ? '구출!' : f.k2 === 'heal' ? '+♥' : '+◆', yy = f.y - 14 - k * 18; c.strokeText(txt, f.x, yy); c.fillStyle = `rgba(255,224,120,${1 - k})`; c.fillText(txt, f.x, yy); } }
    function stepParts(c, S, T) { const dt = 1 / 60; for (const q of parts) { q.t += dt; q.vy += q.g * dt; q.vx *= .98; q.vy *= q.k === 'smoke' ? .96 : .99; q.x += q.vx * dt; q.y += q.vy * dt; if (q.k === 'debris' && S.mode === 'side' && q.y > GY && q.vy > 0) { q.vy *= -.35; q.vx *= .6; q.y = GY; } }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
      for (const q of parts) { const a = 1 - q.t / q.life, [r, g, b] = q.col;
        if (q.k === 'smoke') { c.fillStyle = `rgba(${r},${g},${b},${.45 * a})`; c.beginPath(); c.arc(q.x, q.y, q.r + q.grow * (1 - a), 0, TAU); c.fill(); }
        else if (q.k === 'debris') { c.fillStyle = `rgba(${r},${g},${b},${a})`; c.fillRect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r); }
        else { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${r},${g},${b},${a})`; c.lineWidth = q.r; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .03, q.y - q.vy * .03); c.stroke(); c.restore(); } } }
    function warnDraw(c, S, w, T) { if (w.k === 'rock') { if (w.t < w.at) { c.fillStyle = `rgba(0,0,0,${.2 + .3 * w.t / w.at})`; c.beginPath(); c.ellipse(w.x, GY, 12, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#ff6a5a'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText('!', w.x, GY - 12); } }
      else if (w.k === 'mark') { c.strokeStyle = `rgba(255,120,80,${.5 + .4 * Math.sin(T * 12)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(w.x - 8, GY - 4); c.lineTo(w.x + 8, GY + 4); c.moveTo(w.x + 8, GY - 4); c.lineTo(w.x - 8, GY + 4); c.stroke(); }
      else if (w.k === 'beam') { if (w.t < w.at) { c.strokeStyle = `rgba(255,90,120,${.3 + .5 * (w.t / w.at)})`; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(w.x, 40); c.lineTo(w.x, H); c.stroke(); c.setLineDash([]); }
        else { c.fillStyle = 'rgba(255,120,160,.45)'; c.fillRect(w.x - w.w / 2, 40, w.w, H); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(w.x - 3, 40, 6, H); } } }
    function hud(c, S, T) { c.setTransform(scale, 0, 0, scale, ox, oy); const p = S.p, id = S.o.cid;
      // 왼쪽 위: 얼굴·체력·광석·구조·특수기
      const pg = c.createLinearGradient(0, 4, 0, 40); pg.addColorStop(0, 'rgba(20,30,50,.85)'); pg.addColorStop(1, 'rgba(8,12,22,.85)'); c.fillStyle = pg; c.beginPath(); c.moveTo(4, 4); c.lineTo(160, 4); c.lineTo(152, 40); c.lineTo(4, 40); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,217,104,.6)'; c.lineWidth = 1; c.stroke();
      c.save(); c.beginPath(); c.arc(22, 22, 14, 0, TAU); c.fillStyle = id === 'hanbyeol' ? '#3a2a10' : '#10283a'; c.fill(); c.clip(); if (!ART.faceImg(c, id, 8, 8, 28, 28)) { c.translate(20, 32); c.scale(1.45, 1.45); ART.head(c, id, 0, -9, T); } c.restore(); c.strokeStyle = '#ffd968'; c.lineWidth = 1.4; c.beginPath(); c.arc(22, 22, 14, 0, TAU); c.stroke();
      for (let i = 0; i < S.st.hp; i++) heart(c, 44 + i * 11, 15, i < p.hp, T);
      if (p.aegis) { c.fillStyle = '#9fe6ff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'left'; c.fillText('🛡', 44 + S.st.hp * 11, 19); }
      c.font = 'bold 10px sans-serif'; c.textAlign = 'left'; c.fillStyle = '#ffc04a'; c.fillText('◆ ' + S.score.ore, 40, 34); c.fillStyle = '#cfe6ff'; c.fillText(`구조 ${S.score.cages}/3`, 86, 34);
      const k = 1 - p.spT / S.st.spCd, gx = 138, gy = 21, rdy = k >= 1; c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 3.5; c.beginPath(); c.arc(gx, gy, 10, 0, TAU); c.stroke();
      c.strokeStyle = rdy ? `rgba(255,224,120,${.75 + .25 * Math.sin(T * 8)})` : '#8ab4d8'; c.beginPath(); c.arc(gx, gy, 10, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); c.stroke(); c.fillStyle = rdy ? '#ffe07a' : '#8ab4d8'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(id === 'hanbyeol' ? '저격' : '폭탄', gx, gy + 3);
      c.font = 'bold 9px sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; const ttl = `${S.C.title} · ${S.sec.name}`; c.strokeText(ttl, W / 2, 13); c.fillStyle = '#fff'; c.fillText(ttl, W / 2, 13);
      if (S.boss && S.bossE) { const b = S.bossE, f = Math.max(0, b.hp / b.hpMax), bw = 140; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(W / 2 - bw / 2 - 2, 18, bw + 4, 10); const g = c.createLinearGradient(0, 20, 0, 26); g.addColorStop(0, f < .5 ? '#ff9ab0' : '#e2b8ff'); g.addColorStop(1, f < .5 ? '#c02a5a' : '#7a3ac8'); c.fillStyle = g; c.fillRect(W / 2 - bw / 2, 20, bw * f, 6); c.strokeStyle = '#ffd968'; c.lineWidth = .8; c.strokeRect(W / 2 - bw / 2 - 2, 18, bw + 4, 10);
        c.font = 'bold 8px sans-serif'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2.5; c.strokeText(SP.FOES[b.type].name, W / 2, 38); c.fillStyle = '#fff'; c.fillText(SP.FOES[b.type].name, W / 2, 38); }
      if (S.mode === 'vert' && !S.boss) { const f = Math.min(1, S.dist / S.sec.len); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(W - 11, 44, 5, 150); const g = c.createLinearGradient(0, 194, 0, 44); g.addColorStop(0, '#ffb347'); g.addColorStop(1, '#ffe07a'); c.fillStyle = g; c.fillRect(W - 11, 194 - 150 * f, 5, 150 * f); }
      const big = (t, y, col, sz) => { c.font = `900 ${sz}px sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(t, W / 2, y); c.fillStyle = col; c.fillText(t, W / 2, y); };
      if (S.locked) big('적을 모두 물리쳐라!', 60, `rgba(255,130,130,${.7 + .3 * Math.sin(T * 6)})`, 12); else if (S.go > 0) { S.go -= 1 / 60; big('앞으로 ▶▶', 62, '#ffe07a', 15); }
      if (S.banner > 0) { const a = Math.min(1, S.banner); c.globalAlpha = a; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, H / 2 - 30, W, 46); big(S.boss ? '⚠ 보스 출현 ⚠' : '작전 개시!', H / 2 - 4, S.boss ? '#ff7a8a' : '#ffe07a', 24); c.font = 'bold 11px sans-serif'; c.fillStyle = '#fff'; c.fillText(S.sec.name, W / 2, H / 2 + 11); c.globalAlpha = 1; }
      if (S.state === 'done') { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, H / 2 - 26, W, 44); big(S.boss ? '보스 격파!' : '구간 완료!', H / 2 + 4, '#ffe07a', 22); }
      if (!touchUI) { c.textAlign = 'right'; c.font = '8px sans-serif'; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('P: 멈춤', W - 34, 20); } c.textAlign = 'left';
      c.fillStyle = 'rgba(20,30,50,.8)'; c.beginPath(); c.arc(BTN.pause.x, BTN.pause.y, BTN.pause.r - 2, 0, TAU); c.fill(); c.strokeStyle = '#ffd968'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#fff'; c.fillRect(BTN.pause.x - 4, BTN.pause.y - 5, 3, 10); c.fillRect(BTN.pause.x + 1, BTN.pause.y - 5, 3, 10); }
    function heart(c, x, y, full, T) { const s = full ? 1 + .06 * Math.sin(T * 5) : 1; c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 4.4); c.bezierCurveTo(-7.4, -.6, -3.4, -6.4, 0, -2.2); c.bezierCurveTo(3.4, -6.4, 7.4, -.6, 0, 4.4); c.closePath();
      if (full) { const g = c.createLinearGradient(0, -5, 0, 4); g.addColorStop(0, '#ff9aa6'); g.addColorStop(1, '#d0203a'); c.fillStyle = g; } else c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(); c.strokeStyle = '#0b1018'; c.lineWidth = .8; c.stroke(); if (full) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-2.2, -2, 1.3, .8, -.5, 0, TAU); c.fill(); } c.restore(); }
    function controls(c, S) { c.setTransform(scale, 0, 0, scale, ox, oy); const b = BTN, sp = S.p.spT <= 0;
      c.fillStyle = 'rgba(255,255,255,.18)'; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(b.jump.x, b.jump.y, b.jump.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = sp ? 'rgba(255,224,120,.35)' : 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(b.sp.x, b.sp.y, b.sp.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText(S.mode === 'vert' ? '회피' : '점프', b.jump.x, b.jump.y + 4); c.font = 'bold 9px sans-serif'; c.fillText(sp ? '특수기' : Math.ceil(S.p.spT) + '초', b.sp.x, b.sp.y + 3);
      if (stick) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(stick.ox, stick.oy, 30, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy), m = Math.min(30, d); c.beginPath(); c.arc(stick.ox + (d ? dx / d * m : 0), stick.oy + (d ? dy / d * m : 0), 12, 0, TAU); c.fill(); }
      else { c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '9px sans-serif'; c.fillText('◀ 여기를 누르고 끌어서 이동 ▶', 90, H - 12); } }
    // 대사: 말하는 사람 얼굴과 함께
    const SPEAK = { '대장 한별': 'hanbyeol', '견습 지휘관': 'cadet', '기술병 미르': 'cadet' };
    function sayBox(c, S, T) { c.setTransform(scale, 0, 0, scale, ox, oy); const L = S.sec.say || [], l = L[S.sayI]; if (!l) return; const who = SPEAK[l[0]], foeTalk = !who;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, H);
      const g = c.createLinearGradient(0, H - 78, 0, H - 10); g.addColorStop(0, 'rgba(18,26,44,.95)'); g.addColorStop(1, 'rgba(8,12,22,.95)'); c.fillStyle = g; c.beginPath(); c.moveTo(24, H - 78); c.lineTo(W - 24, H - 78); c.lineTo(W - 16, H - 70); c.lineTo(W - 16, H - 10); c.lineTo(16, H - 10); c.lineTo(16, H - 70); c.closePath(); c.fill(); c.strokeStyle = foeTalk ? '#c890ff' : '#ffd968'; c.lineWidth = 1.2; c.stroke();
      c.save(); c.beginPath(); c.rect(22, H - 74, 58, 60); c.fillStyle = foeTalk ? '#1c1030' : '#10203a'; c.fill(); c.clip();
      if (who && ART.faceImg(c, l[0] === '기술병 미르' ? 'mir' : who, 22, H - 74, 58, 60)) { /* 그림 파일 얼굴 */ }
      else if (who) { c.translate(51, H - 12); c.scale(2.3, 2.3); ART.head(c, who, 0, -14, T); if (l[0] === '기술병 미르') { c.fillStyle = 'rgba(255,170,60,.35)'; c.fillRect(-12, -26, 24, 24); } }
      else { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(200,140,255,.6)'; c.beginPath(); c.arc(51, H - 44, 16 + Math.sin(T * 4) * 2, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(51, H - 44, 5, 0, TAU); c.fill(); }
      c.restore(); c.strokeStyle = foeTalk ? '#c890ff' : '#ffd968'; c.strokeRect(22, H - 74, 58, 60);
      c.textAlign = 'left'; c.fillStyle = foeTalk ? '#e0b8ff' : '#ffd968'; c.font = 'bold 11px sans-serif'; c.fillText(l[0], 90, H - 58); c.fillStyle = '#fff'; c.font = '12px sans-serif'; wrap(c, l[1], 90, H - 40, W - 120, 15);
      c.fillStyle = `rgba(255,255,255,${.5 + .3 * Math.sin(T * 5)})`; c.font = '8px sans-serif'; c.textAlign = 'right'; c.fillText('누르면 다음 ▶', W - 26, H - 16); c.textAlign = 'left'; }
    function wrap(c, t, x, y, mw, lh) { let line = ''; for (const ch of t) { if (c.measureText(line + ch).width > mw) { c.fillText(line, x, y); line = ch; y += lh; } else line += ch; } c.fillText(line, x, y); }
    // 메뉴 전신 초상(움직임)
    let porRaf = 0; const pors = [];
    function portraitLoop() { cancelAnimationFrame(porRaf); const tick = now => { const T = now / 1000; for (const q of pors) { if (!q.cv.isConnected) continue; const c = q.cv.getContext('2d'); ART.portrait(c, q.id, q.cv.width, q.cv.height, T + q.ph, q.mode()); } if (pors.some(q => q.cv.isConnected)) porRaf = requestAnimationFrame(tick); }; porRaf = requestAnimationFrame(tick); }
    return { open: () => { if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low()); menu(); }, close, live: () => !!(ui.G && ['play', 'say', 'pause', 'done'].includes(ui.G.state)), track: () => (ui.G ? (ui.G.boss ? 'boss' : 'adventure') : 'pioneers'), shown: () => !root.hidden, stop: () => { if (!root.hidden) close(); },
      dbg: { ui, sec: (ch, sec) => { if (!ui.run) startChapter(ch); ui.run.ch = ch; ui.run.sec = sec; newSection(); } } }; // dbg: 화면 확인용
  };
})();
