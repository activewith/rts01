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
    const passed = {};

    // ════════════ 메뉴 ════════════
    function menu(msg) { stopGame(); const p = load(), cid = p.cid, C = SP.CHARS[cid], up = p.up[cid] || {}, st = SP.stats(cid, up, opts(p, cid)), chs = SP.CHAPTERS[p.fac] || [], badge = SP.badgeOf(p, p.fac);
      root.hidden = false; root.className = 'sp-root sp-menu' + (api.low() ? ' low' : '');
      const card = id => { const c = SP.CHARS[id], s = SP.stats(id, p.up[id] || {}, opts(p, id)); return `<button class="sp-char${id === cid ? ' on' : ''}" data-cid="${id}"><canvas width="96" height="96" data-por="${id}"></canvas><b>${esc(c.name)}</b><small>${esc(c.blurb)}</small>
        <span class="sp-st">체력 ${s.hp} · ${esc(c.wpn.name)} · ${esc(c.sp.name)}</span>${id === 'cadet' ? `<span class="sp-st">빛 계급 ${api.rank() + 1}단계 보너스: 체력 +${(s.rank >= 2 ? 1 : 0) + (s.rank >= 4 ? 1 : 0)} · 특수기 충전 -${Math.round(4 * Math.min(6, s.rank))}%</span>` : ''}${badge ? `<span class="sp-st gold">✦ ${esc(c.badge.name)}: ${esc(c.badge.text)}</span>` : ''}</button>`; };
      const chRow = (c, i) => { const open = SP.chOpen(p, p.fac, i), d = p.ch[c.id] || {}, m = new Set(d.medals || []);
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
        <p class="sp-help">조작 — 태블릿: 화면 왼쪽을 누른 채 끌면 이동, 오른쪽 아래 <b>점프</b>(날 때는 <b>회피</b>)·<b>특수기</b>. 사격은 저절로 한다. 키보드: 방향키·WASD 이동, Space·K 점프, L·C 특수기, P·Esc 멈춤.</p></div>`;
      root.querySelectorAll('canvas[data-por]').forEach(cv => portrait(cv, cv.dataset.por));
      root.querySelector('#sp-back').onclick = () => close();
      root.querySelectorAll('[data-cid]').forEach(b => b.onclick = () => { api.unlock(); const q = load(); q.cid = b.dataset.cid; save(q); menu(); });
      root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const q = load(); q.level = b.dataset.lv; save(q); menu(); });
      root.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => { const q = load(); q.fac = b.dataset.fac; save(q); menu(); });
      root.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { api.unlock(); const q = load(), u = (q.up[q.cid] = q.up[q.cid] || {}), lv = u[b.dataset.up] || 0, cost = SP.upCost(lv); if (q.ore < cost) return; q.ore -= cost; u[b.dataset.up] = lv + 1; save(q); api.sfx('research'); menu(); });
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { api.unlock(); const i = +b.dataset.go, c = SP.chapter(p.fac, i), go = () => api.gate(() => { api.count(); startChapter(i); });
        if (api.learnOn() && !passed[c.id]) api.learn({ title: c.title + ' · 작전 암호 해독', step: [-.3, 0, .3][i] + (p.level === 'hard' ? .3 : p.level === 'easy' ? -.3 : 0), passText: '해독 완료! 출격', onPass: () => { passed[c.id] = true; go(); } }); else go(); }); }
    function close() { stopGame(); root.hidden = true; root.innerHTML = ''; api.music(); if (api.onClose) api.onClose(); }

    // ════════════ 게임 ════════════
    function startChapter(ch) { const p = load(); ui.run = { fac: p.fac, ch, sec: 0, cid: p.cid, level: p.level, score: null, hp: null, seed: (Date.now() & 0xffff) + 1 }; newSection(); }
    function newSection(retry) { const R = ui.run, p = load();
      const S = SP.create(Object.assign({ fac: R.fac, ch: R.ch, sec: R.sec, cid: R.cid, up: p.up[R.cid] || {}, level: R.level, seed: R.seed + R.sec * 977 + (R.tries || 0) * 31, carry: R.score }, opts(p, R.cid)));
      if (R.hp != null && !retry) S.p.hp = Math.min(S.st.hp, R.hp + 2); S.state = 'say'; S.sayI = 0; S.banner = 0; ui.G = S; ui.shake = 0; buildGame(); api.music(); }
    let cv, cx, scale = 1, ox = 0, oy = 0, last = 0, acc = 0;
    const inp = { x: 0, y: 0, jump: false, jumpHit: false, sp: false }, keys = {}, ptr = new Map(); let touchUI = 'ontouchstart' in window, stick = null;
    function buildGame() { root.hidden = false; root.className = 'sp-root sp-game'; root.innerHTML = `<canvas class="sp-cv"></canvas><div class="sp-over" hidden></div>`; cv = root.querySelector('canvas'); cx = cv.getContext('2d'); fit();
      cv.onpointerdown = pDown; cv.onpointermove = pMove; cv.onpointerup = cv.onpointercancel = pUp; cancelAnimationFrame(ui.raf); last = performance.now(); acc = 0; ui.raf = requestAnimationFrame(loop); }
    function fit() { if (!cv) return; const r = root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, api.low() ? 1 : 1.5); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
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
      if (S.state === 'play') { acc += dt; const i = readInput(); while (acc >= 1 / 60) { SP.step(S, i, 1 / 60); acc -= 1 / 60; i.jumpHit = false; i.sp = false; if (S.state !== 'play') break; } handleEvents(S); after(S); }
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

    // ════════════ 그리기 ════════════
    const THEME = { mine: ['#1d1512', '#3a2a20', '#5a4232', '#ffb347'], train: ['#f28c4a', '#c4562e', '#7a3a26', '#ffd28a'], fortress: ['#1a1824', '#2e2a3c', '#46405c', '#b08cff'],
      shaft: ['#140f0c', '#2c211a', '#4a382a', '#ffb347'], canyon: ['#7ab0d8', '#c97a46', '#8a4a2a', '#ffe0a0'], sky: ['#5f8fd0', '#a8c8ee', '#ffffff', '#c8b8ff'] };
    function draw(S, T) { const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
      const sh = ui.shake > 0 ? (Math.random() - .5) * 6 * ui.shake : 0; c.setTransform(scale, 0, 0, scale, ox + sh * scale, oy + sh * scale * .6);
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
      const camX = S.mode === 'side' && !S.boss ? S.cam.x : 0; bg(c, S, camX, T);
      c.save(); c.translate(-camX, 0);
      if (S.mode === 'side') terrain(c, S, camX, T);
      for (const w of S.warn) warnDraw(c, S, w, T);
      for (const it of S.items) item(c, it, T);
      for (const e of S.foes) foe(c, S, e, T);
      player(c, S, T);
      for (const b of S.pb) { c.strokeStyle = '#fff6c8'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); c.stroke(); c.fillStyle = 'rgba(255,230,140,.35)'; c.beginPath(); c.arc(b.x, b.y, 3.5, 0, TAU); c.fill(); }
      for (const b of S.eb) ebullet(c, b, T);
      for (const f of S.fx) fxDraw(c, f, S);
      c.restore(); c.restore(); hud(c, S, T); if (touchUI && S.state === 'play') controls(c, S); if (S.state === 'say') sayBox(c, S); }
    function bg(c, S, camX, T) { const th = THEME[S.sec.theme] || THEME.mine, vert = S.mode === 'vert';
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, th[0]); gr.addColorStop(1, th[1]); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      const tm = S.sec.theme;
      if (tm === 'mine' || tm === 'fortress') { for (let layer = 0; layer < 2; layer++) { const k = layer ? .5 : .25, off = -(camX * k) % 160; c.fillStyle = layer ? th[2] : th[1];
          for (let x = off - 160; x < W + 160; x += 160) { if (tm === 'mine') { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 40, 40 + layer * 20); c.lineTo(x + 90, 18); c.lineTo(x + 160, 0); c.fill(); c.fillStyle = layer ? '#6b4a2e' : th[1]; c.fillRect(x + 70, 30, 8, 200); c.fillRect(x + 50, 40 + layer * 10, 50, 6); c.fillStyle = layer ? th[2] : th[1];
              c.fillStyle = 'rgba(255,180,80,' + (.25 + .15 * Math.sin(T * 2 + x)) + ')'; c.beginPath(); c.arc(x + 120, 90 + layer * 50, 3 + layer, 0, TAU); c.fill(); c.fillStyle = layer ? th[2] : th[1]; }
            else { c.fillRect(x + 10, 20 + layer * 30, 120, 150); c.fillStyle = 'rgba(176,140,255,' + (.35 + .2 * Math.sin(T * 3 + x)) + ')'; c.fillRect(x + 60, 40 + layer * 30, 20, 4); c.fillRect(x + 30, 120 + layer * 20, 6, 30); c.fillStyle = layer ? th[2] : th[1]; } } } }
      else if (tm === 'train') { c.fillStyle = 'rgba(255,240,200,.5)'; c.beginPath(); c.arc(380, 70, 26, 0, TAU); c.fill();
        for (let layer = 0; layer < 3; layer++) { const k = [.15, .35, .6][layer], off = -((camX + S.t * 120 * (S.boss ? 1 : 0)) * k) % 200; c.fillStyle = ['#d9774a', '#a94e30', '#7a3a26'][layer];
          for (let x = off - 200; x < W + 200; x += 200) { c.beginPath(); c.moveTo(x, H); c.lineTo(x, 150 + layer * 25); c.lineTo(x + 50, 110 + layer * 30); c.lineTo(x + 120, 140 + layer * 25); c.lineTo(x + 200, 120 + layer * 30); c.lineTo(x + 200, H); c.fill(); } } }
      else { const sc = S.dist || S.t * 40; // 종스크롤: 벽·구름이 아래로 흐른다
        if (tm === 'sky') { for (let i = 0; i < 9; i++) { const y = ((i * 70 + sc * (.3 + (i % 3) * .2)) % (H + 80)) - 40, x = (i * 137) % W; c.fillStyle = `rgba(255,255,255,${.35 + (i % 3) * .15})`; cloud(c, x, y, 30 + (i % 4) * 12); }
          if (S.boss) { c.fillStyle = 'rgba(70,64,92,.85)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 30); for (let x = W; x >= 0; x -= 40) c.lineTo(x, 30 + (x / 40 % 2) * 14); c.fill(); } }
        else { for (const side of [0, 1]) { c.fillStyle = th[2]; c.beginPath(); c.moveTo(side ? W : 0, 0); for (let y = -40; y <= H + 40; y += 20) { const yy = y + (sc % 40), wv = 24 + 14 * Math.sin((y - Math.floor(sc / 40) * 40) * .05 + side * 3); c.lineTo(side ? W - wv : wv, yy); } c.lineTo(side ? W : 0, H); c.fill(); }
          if (tm === 'shaft') for (let i = 0; i < 6; i++) { const y = ((i * 60 + sc) % (H + 40)) - 20; c.fillStyle = 'rgba(255,180,80,.5)'; c.beginPath(); c.arc(i % 2 ? W - 20 : 20, y, 3, 0, TAU); c.fill(); c.fillStyle = '#6b4a2e'; c.fillRect(30, y + 10, W - 60, 3); }
          else for (let i = 0; i < 4; i++) { const y = ((i * 90 + sc * .5) % (H + 60)) - 30; c.fillStyle = 'rgba(120,180,220,.5)'; c.fillRect(W / 2 - 30 + Math.sin(i) * 40, y, 60, 2); } } } }
    function cloud(c, x, y, r) { c.beginPath(); c.arc(x, y, r * .6, 0, TAU); c.arc(x + r * .5, y + 4, r * .5, 0, TAU); c.arc(x - r * .5, y + 6, r * .45, 0, TAU); c.fill(); }
    function terrain(c, S, camX, T) { const th = THEME[S.sec.theme] || THEME.mine, tm = S.sec.theme, segs = S.boss ? [[0, W, GY]] : S.sec.ground;
      for (const [x0, x1, y] of segs) { if (x1 < camX - 10 || x0 > camX + W + 10) continue;
        if (tm === 'train') { c.fillStyle = '#5a5f6a'; c.fillRect(x0 + 4, y, x1 - x0 - 8, H - y); c.fillStyle = '#7d838f'; c.fillRect(x0, y, x1 - x0, 6); c.fillStyle = '#3a3e46'; for (let wx = x0 + 30; wx < x1 - 20; wx += 70) { c.beginPath(); c.arc(wx, H - 6, 10, 0, TAU); c.fill(); }
          c.fillStyle = 'rgba(255,220,150,.25)'; for (let wx = x0 + 20; wx < x1 - 30; wx += 40) c.fillRect(wx, y + 14, 22, 10); }
        else { c.fillStyle = th[2]; c.fillRect(x0, y, x1 - x0, H - y); c.fillStyle = tm === 'fortress' ? '#6a6288' : '#7a5a40'; c.fillRect(x0, y, x1 - x0, 4); c.fillStyle = 'rgba(0,0,0,.25)'; for (let gx = x0 + 12; gx < x1; gx += 26) c.fillRect(gx, y + 10 + (gx % 3) * 6, 10, 4);
          if (tm === 'fortress') { c.fillStyle = `rgba(176,140,255,${.4 + .2 * Math.sin(T * 3 + x0)})`; c.fillRect(x0 + 6, y + 2, x1 - x0 - 12, 1.5); } } }
      for (const [x, y, w] of S.sec.plats || []) { if (x + w < camX || x > camX + W) continue; c.fillStyle = tm === 'train' ? '#8a8f9a' : tm === 'fortress' ? '#5a5478' : '#8a6a48'; c.fillRect(x, y, w, 7); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, y + 7, w, 3); }
      if (S.locked) { c.fillStyle = `rgba(255,80,80,${.25 + .2 * Math.sin(T * 8)})`; c.fillRect(S.locked + W - 6, 0, 6, H); }
      if (!S.boss) { const fx = S.len - 30; c.fillStyle = '#ffe07a'; c.fillRect(fx, GY - 70, 3, 70); c.beginPath(); c.moveTo(fx + 3, GY - 70); c.lineTo(fx + 28, GY - 62); c.lineTo(fx + 3, GY - 54); c.fill(); } }
    function item(c, it, T) { if (it.k === 'ore') { const s = 4 + Math.sin(T * 6 + it.x) * .8; c.fillStyle = '#ffc04a'; c.beginPath(); c.moveTo(it.x, it.y - s * 1.4); c.lineTo(it.x + s, it.y); c.lineTo(it.x, it.y + s * 1.2); c.lineTo(it.x - s, it.y); c.fill(); c.fillStyle = 'rgba(255,240,200,.8)'; c.fillRect(it.x - 1, it.y - s, 2, 3); }
      else { c.fillStyle = '#4ae07a'; c.fillRect(it.x - 6, it.y - 2, 12, 4); c.fillRect(it.x - 2, it.y - 6, 4, 12); } }
    // 캐릭터(직접 그림): 개척단 파랑 갑옷, 한별은 금빛 망토·빛, 견습은 초록 목도리
    function player(c, S, T) { const p = S.p, hb = S.o.cid === 'hanbyeol'; if (p.inv > 0 && Math.floor(T * 20) % 2 && S.state === 'play') return; const x = p.x + p.w / 2, y = p.y;
      if (hb) { c.fillStyle = 'rgba(255,224,120,.22)'; c.beginPath(); c.arc(x, y + p.h / 2, 18, 0, TAU); c.fill(); }
      if (p.aegis) { c.strokeStyle = `rgba(150,220,255,${.5 + .3 * Math.sin(T * 5)})`; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + p.h / 2, 15, 0, TAU); c.stroke(); }
      if (S.mode === 'vert') { // 등 뒤에서 본 모습 + 추진기 불꽃
        const fl = 6 + Math.random() * 4; c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x - 5, y + 14); c.lineTo(x - 3, y + 14 + fl); c.lineTo(x - 1, y + 14); c.moveTo(x + 1, y + 14); c.lineTo(x + 3, y + 14 + fl); c.lineTo(x + 5, y + 14); c.fill();
        if (hb) { c.fillStyle = '#e0a830'; c.beginPath(); c.moveTo(x - 7, y + 3); c.lineTo(x + 7, y + 3); c.lineTo(x + 9, y + 16); c.lineTo(x - 9, y + 16); c.fill(); }
        c.fillStyle = '#2f6fb0'; c.fillRect(x - 6, y + 2, 12, 12); c.fillStyle = '#5a6a7a'; c.fillRect(x - 5, y + 4, 4, 9); c.fillRect(x + 1, y + 4, 4, 9); c.fillStyle = '#46c4ff'; c.beginPath(); c.arc(x, y + 1, 4.5, 0, TAU); c.fill();
        if (!hb) { c.fillStyle = '#5ad18a'; c.fillRect(x - 5, y + 4, 10, 2.5); } c.fillStyle = '#c8d4e0'; c.fillRect(x + 6, y - 2, 2.5, 9); return; }
      const f = p.face, run = p.ground && Math.abs(p.vx) > 5 ? Math.sin(T * 16) : 0;
      c.save(); c.translate(x, y); c.scale(f, 1);
      if (hb) { c.fillStyle = '#e0a830'; c.beginPath(); c.moveTo(-3, 5); c.lineTo(-11 - Math.abs(run) * 2, 19 + Math.sin(T * 5) * 1.5); c.lineTo(-2, 17); c.fill(); }
      c.fillStyle = '#2b3a4a'; c.fillRect(-4 + run * 2, 15, 3.5, 7); c.fillRect(1 - run * 2, 15, 3.5, 7); // 다리
      c.fillStyle = '#2f6fb0'; c.fillRect(-5, 6, 10, 10); c.fillStyle = '#46c4ff'; c.fillRect(-5, 9, 10, 2); // 몸
      if (!hb) { c.fillStyle = '#5ad18a'; c.fillRect(-6, 5, 9, 3); c.fillRect(-8, 6, 3, 6); }
      c.fillStyle = '#d8b48a'; c.beginPath(); c.arc(0, 2, 4.2, 0, TAU); c.fill(); c.fillStyle = '#2f6fb0'; c.beginPath(); c.arc(0, 1, 4.6, Math.PI, 0); c.fill(); c.fillStyle = '#9fe6ff'; c.fillRect(0.5, 0.5, 4, 2.4); // 머리·투구·바이저
      c.fillStyle = '#c8d4e0'; c.fillRect(2, 9, 10, 3); c.fillStyle = '#6a7684'; c.fillRect(3, 11, 3, 3); // 총
      if (S.st.air === 'hover' && !p.ground && S.mode === 'side') { c.fillStyle = `rgba(255,200,90,${.5 + Math.random() * .4})`; c.beginPath(); c.moveTo(-4, 16); c.lineTo(0, 24 + Math.random() * 4); c.lineTo(4, 16); c.fill(); }
      c.restore(); }
    // 잿빛 적: 회색 몸, 보라 눈빛
    const EYE = '#c890ff';
    function foe(c, S, e, T) { const x = e.x, y = e.y, w = e.w, h = e.h, flash = e.hit > 0; c.save();
      const body = flash ? '#c9cbd6' : '#7d7f8a', dark = flash ? '#8e909c' : '#4a4c56', eye = () => { c.fillStyle = EYE; c.shadowColor = EYE; c.shadowBlur = 6; };
      switch (e.type) {
        case 'cage': c.fillStyle = 'rgba(160,140,200,.25)'; c.fillRect(x, y, w, h); c.fillStyle = '#d8b48a'; c.beginPath(); c.arc(x + w / 2, y + 7, 3.5, 0, TAU); c.fill(); c.fillStyle = '#e0a830'; c.fillRect(x + w / 2 - 4, y + 11, 8, 8);
          c.strokeStyle = flash ? '#fff' : '#8a7ab0'; c.lineWidth = 1.6; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * w / 4, y); c.lineTo(x + i * w / 4, y + h); c.stroke(); } c.strokeRect(x, y, w, h);
          c.fillStyle = '#fff'; c.font = '7px sans-serif'; c.textAlign = 'center'; if (Math.floor(T * 2) % 2) c.fillText('살려줘요!', x + w / 2, y - 4); break;
        case 'soldier': case 'heavy': { const f = e.face || -1; c.translate(x + w / 2, y); c.scale(f, 1); c.fillStyle = dark; c.fillRect(-w / 2 + 2, h - 8, 4, 8); c.fillRect(w / 2 - 6, h - 8, 4, 8); c.fillStyle = body; c.fillRect(-w / 2, 6, w, h - 13); c.beginPath(); c.arc(0, 4, e.type === 'heavy' ? 6 : 4.5, 0, TAU); c.fill(); eye(); c.fillRect(1, 2, 4, 2); c.shadowBlur = 0; c.fillStyle = dark; c.fillRect(2, 10, e.type === 'heavy' ? 14 : 10, 4); break; }
        case 'crawler': c.fillStyle = body; c.beginPath(); c.ellipse(x + w / 2, y + h / 2 + 1, w / 2, h / 2, 0, 0, TAU); c.fill(); c.strokeStyle = dark; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const lx = x + 3 + i * 5, k = Math.sin(T * 20 + i) * 2; c.beginPath(); c.moveTo(lx, y + h - 2); c.lineTo(lx - 2 + k, y + h + 3); c.stroke(); } eye(); c.fillRect(x + (S.p.x < x ? 1 : w - 4), y + 3, 3, 2); break;
        case 'drone': case 'fighter': { const cx2 = x + w / 2, cy = y + h / 2; c.fillStyle = body; c.beginPath(); c.moveTo(cx2, y + (e.type === 'fighter' ? h : 0)); c.lineTo(x + w, cy); c.lineTo(cx2, y + (e.type === 'fighter' ? 0 : h)); c.lineTo(x, cy); c.fill(); c.fillStyle = dark; c.fillRect(x - 3, cy - 1, w + 6, 2); eye(); c.beginPath(); c.arc(cx2, cy, 2.5, 0, TAU); c.fill(); break; }
        case 'turret': case 'pod': c.fillStyle = dark; c.fillRect(x, y + h * .4, w, h * .6); c.fillStyle = body; c.beginPath(); c.arc(x + w / 2, y + h * .45, w * .42, Math.PI, 0); c.fill(); if (e.type === 'pod') { c.beginPath(); c.arc(x + w / 2, y + h / 2, w / 2, 0, TAU); c.fill(); } eye(); c.beginPath(); c.arc(x + w / 2, y + h * .4, 2.5, 0, TAU); c.fill(); break;
        case 'bomber': c.fillStyle = body; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2.6, 0, 0, TAU); c.fill(); c.fillStyle = dark; c.fillRect(x - 6, y + h / 2 - 2, w + 12, 4); eye(); for (const k of [-8, 0, 8]) { c.beginPath(); c.arc(x + w / 2 + k, y + h * .7, 2, 0, TAU); c.fill(); } break;
        case 'mine': { const bl = e.armed ? (Math.floor(T * 16) % 2 ? '#ff5050' : body) : body; c.fillStyle = bl; c.beginPath(); c.arc(x + w / 2, y + h / 2, w / 2 - 1, 0, TAU); c.fill(); c.strokeStyle = dark; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + T; c.beginPath(); c.moveTo(x + w / 2 + Math.cos(a) * 5, y + h / 2 + Math.sin(a) * 5); c.lineTo(x + w / 2 + Math.cos(a) * 9, y + h / 2 + Math.sin(a) * 9); c.stroke(); } eye(); c.beginPath(); c.arc(x + w / 2, y + h / 2, 2, 0, TAU); c.fill(); break; }
        case 'driller': { c.fillStyle = dark; c.fillRect(x + 6, y + h - 12, w - 12, 12); c.fillStyle = '#3a3c44'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + 12 + i * 13, y + h - 5, 5, 0, TAU); c.fill(); } c.fillStyle = body; c.fillRect(x + 10, y + 8, w - 22, h - 20);
          const d = (e.dir || -1) < 0 || S.p.x < x ? -1 : 1, tipX = d < 0 ? x - 18 : x + w + 18; c.fillStyle = flash ? '#fff' : '#9a9caa'; c.beginPath(); c.moveTo(d < 0 ? x + 10 : x + w - 12, y + 14); c.lineTo(tipX, y + h / 2); c.lineTo(d < 0 ? x + 10 : x + w - 12, y + h - 14); c.fill();
          c.strokeStyle = dark; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const k = ((T * 8 + i) % 4) / 4, px = (d < 0 ? x + 10 : x + w - 12) + (tipX - (d < 0 ? x + 10 : x + w - 12)) * k; c.beginPath(); c.moveTo(px, y + 14 + k * 11); c.lineTo(px, y + h - 14 - k * 11); c.stroke(); }
          eye(); c.fillRect(x + w / 2 - 6, y + 14, 12, 4); c.shadowBlur = 0; c.fillStyle = 'rgba(200,144,255,.4)'; c.beginPath(); c.arc(x + w / 2, y + 4, 6 + Math.sin(T * 4) * 2, 0, TAU); c.fill(); break; }
        case 'train': { c.fillStyle = dark; c.fillRect(x, y + 20, w, h - 20); c.fillStyle = body; c.fillRect(x + 6, y + 26, w - 12, h - 38); c.fillRect(x + 50, y, 26, 26); c.fillStyle = '#3a3c44'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + 14 + i * 22, y + h - 4, 8, 0, TAU); c.fill(); }
          c.fillStyle = flash ? '#fff' : '#9a9caa'; c.save(); c.translate(x + 18, y + 24); c.rotate(-.5 + Math.sin(T) * .1); c.fillRect(-26, -4, 30, 8); c.restore(); eye(); c.fillRect(x + 56, y + 8, 14, 5); c.shadowBlur = 0;
          c.fillStyle = 'rgba(80,80,90,.5)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + 63 + Math.sin(T * 3 + i) * 3, y - 8 - ((T * 20 + i * 10) % 30), 5 + i, 0, TAU); c.fill(); } break; }
        case 'guardian': { const cx2 = x + w / 2, cy = y + h / 2, k = e.hp < e.hpMax * .5; c.fillStyle = k ? 'rgba(255,90,120,.25)' : 'rgba(200,144,255,.25)'; c.beginPath(); c.arc(cx2, cy, 46 + Math.sin(T * 3) * 4, 0, TAU); c.fill();
          c.fillStyle = body; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + T * .5; c.save(); c.translate(cx2 + Math.cos(a) * 30, cy + Math.sin(a) * 22); c.rotate(a); c.fillRect(-4, -9, 8, 18); c.restore(); }
          c.beginPath(); c.moveTo(cx2, y); c.lineTo(x + w * .8, cy); c.lineTo(cx2, y + h); c.lineTo(x + w * .2, cy); c.fill(); eye(); c.beginPath(); c.arc(cx2, cy, 7 + Math.sin(T * 5), 0, TAU); c.fill(); break; } }
      c.restore();
      if (SP.FOES[e.type].boss) return; if (e.hp < e.hpMax && !SP.FOES[e.type].cage) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(e.x, e.y - 5, e.w, 2.5); c.fillStyle = '#ff7a7a'; c.fillRect(e.x, e.y - 5, e.w * Math.max(0, e.hp / e.hpMax), 2.5); } }
    function ebullet(c, b, T) { if (b.rock) { c.fillStyle = '#6a5a4a'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); return; }
      const col = b.missile ? '#ff8a5a' : b.shell ? '#ffb070' : '#e070ff'; c.fillStyle = col; c.globalAlpha = .35; c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r * .4, 0, TAU); c.fill(); }
    function warnDraw(c, S, w, T) { if (w.k === 'rock') { if (w.t < w.at) { c.fillStyle = `rgba(0,0,0,${.2 + .3 * w.t / w.at})`; c.beginPath(); c.ellipse(w.x, GY, 12, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#ff6a5a'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText('!', w.x, GY - 12); } }
      else if (w.k === 'mark') { c.strokeStyle = `rgba(255,120,80,${.5 + .4 * Math.sin(T * 12)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(w.x - 8, GY - 4); c.lineTo(w.x + 8, GY + 4); c.moveTo(w.x + 8, GY - 4); c.lineTo(w.x - 8, GY + 4); c.stroke(); }
      else if (w.k === 'beam') { if (w.t < w.at) { c.strokeStyle = `rgba(255,90,120,${.3 + .5 * (w.t / w.at)})`; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(w.x, 40); c.lineTo(w.x, H); c.stroke(); c.setLineDash([]); }
        else { c.fillStyle = 'rgba(255,120,160,.45)'; c.fillRect(w.x - w.w / 2, 40, w.w, H); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(w.x - 3, 40, 6, H); } } }
    function fxDraw(c, f, S) { const k = f.t / (f.life || .5);
      if (f.k === 'spark') { c.fillStyle = `rgba(255,240,180,${1 - k * 2})`; c.beginPath(); c.arc(f.x, f.y, 2 + k * 6, 0, TAU); c.fill(); }
      else if (f.k === 'boom' || f.k === 'bigboom') { const r = (f.r || 16) * (.5 + k); c.fillStyle = `rgba(255,${160 - k * 100 | 0},60,${1 - k})`; c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,220,${.8 - k})`; c.beginPath(); c.arc(f.x, f.y, r * .5, 0, TAU); c.fill();
        if (f.k === 'bigboom') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.arc(f.x + Math.cos(a) * r * 1.4, f.y + Math.sin(a) * r * 1.1, r * .35 * (1 - k), 0, TAU); c.fill(); } }
      else if (f.k === 'nova') { c.strokeStyle = `rgba(255,240,170,${1 - k})`; c.lineWidth = 6 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, f.r * (.3 + k * .8), 0, TAU); c.stroke(); c.fillStyle = `rgba(255,250,210,${.35 * (1 - k)})`; c.fill(); }
      else if (f.k === 'beam') { c.fillStyle = `rgba(255,250,200,${1 - k})`; if (f.dir === 'up') c.fillRect(f.x - 4, 0, 8, f.y); else if (f.dir === 'right') c.fillRect(f.x, f.y - 3, W + 400, 6); else c.fillRect(f.x - W - 400, f.y - 3, W + 400, 6); }
      else if (f.k === 'free') { c.fillStyle = `rgba(255,224,120,${1 - k})`; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText('구출!', f.x, f.y - 14 - k * 16); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.fillRect(f.x + Math.cos(a) * k * 20, f.y + Math.sin(a) * k * 20, 2, 2); } }
      else if (f.k === 'pick') { c.fillStyle = `rgba(255,220,120,${1 - k})`; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(f.k2 === 'heal' ? '+♥' : '+◆', f.x, f.y - k * 14); }
      else if (f.k === 'hurt') { c.strokeStyle = `rgba(255,80,80,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.arc(f.x, f.y, 6 + k * 14, 0, TAU); c.stroke(); }
      else if (f.k === 'ring') { c.strokeStyle = `rgba(150,220,255,${1 - k})`; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, 10 + k * 16, 0, TAU); c.stroke(); }
      else if (f.k === 'jet' || f.k === 'puff') { c.fillStyle = `rgba(255,${f.k === 'jet' ? 200 : 255},${f.k === 'jet' ? 100 : 255},${.6 - k})`; c.beginPath(); c.arc(f.x, f.y + k * 8, 3 + k * 4, 0, TAU); c.fill(); } }
    function hud(c, S, T) { c.setTransform(scale, 0, 0, scale, ox, oy); const p = S.p;
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(4, 4, 150, 30); c.font = 'bold 10px sans-serif'; c.textAlign = 'left';
      for (let i = 0; i < S.st.hp; i++) { c.fillStyle = i < p.hp ? '#ff5a6a' : 'rgba(255,255,255,.2)'; heart(c, 12 + i * 12, 13); } if (p.aegis) { c.fillStyle = '#9fe6ff'; c.fillText('🛡', 12 + S.st.hp * 12, 17); }
      c.fillStyle = '#ffc04a'; c.fillText('◆ ' + S.score.ore, 10, 30); c.fillStyle = '#fff'; c.fillText(`구조 ${S.score.cages}/3`, 60, 30);
      const k = 1 - p.spT / S.st.spCd, gx = 140, gy = 18; c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(gx, gy, 9, 0, TAU); c.stroke(); c.strokeStyle = k >= 1 ? '#ffe07a' : '#8ab4d8'; c.beginPath(); c.arc(gx, gy, 9, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke();
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.fillText(`${S.C.title.split(' · ')[0]} · ${S.sec.name}`, W / 2, 14);
      if (S.boss && S.bossE) { const b = S.bossE, f = Math.max(0, b.hp / b.hpMax); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(W / 2 - 75, 20, 150, 7); c.fillStyle = f < .5 ? '#ff6a8a' : '#c890ff'; c.fillRect(W / 2 - 75, 20, 150 * f, 7); c.fillStyle = '#fff'; c.font = '8px sans-serif'; c.fillText(SP.FOES[b.type].name, W / 2, 36); }
      if (S.mode === 'vert' && !S.boss) { const f = Math.min(1, S.dist / S.sec.len); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(W - 10, 40, 4, 150); c.fillStyle = '#ffe07a'; c.fillRect(W - 10, 190 - 150 * f, 4, 150 * f); }
      if (S.locked) { c.fillStyle = `rgba(255,120,120,${.6 + .3 * Math.sin(T * 6)})`; c.font = 'bold 11px sans-serif'; c.fillText('적을 모두 물리쳐라!', W / 2, 56); }
      else if (S.go > 0) { S.go -= 1 / 60; c.fillStyle = '#ffe07a'; c.font = 'bold 14px sans-serif'; c.fillText('앞으로 ▶', W / 2, 60); }
      if (S.banner > 0) { c.fillStyle = `rgba(255,224,120,${Math.min(1, S.banner)})`; c.font = 'bold 22px sans-serif'; c.fillText(S.boss ? '보스 출현!' : '작전 개시!', W / 2, H / 2 - 10); c.font = '11px sans-serif'; c.fillText(S.sec.name, W / 2, H / 2 + 8); }
      if (S.state === 'done') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, H / 2 - 24, W, 40); c.fillStyle = '#ffe07a'; c.font = 'bold 18px sans-serif'; c.fillText(S.boss ? '보스 격파!' : '구간 완료!', W / 2, H / 2 + 2); }
      if (!touchUI) { c.textAlign = 'right'; c.font = '8px sans-serif'; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('P: 멈춤', W - 30, 20); } c.textAlign = 'left';
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(BTN.pause.x, BTN.pause.y, BTN.pause.r - 3, 0, TAU); c.fill(); c.fillStyle = '#222'; c.fillRect(BTN.pause.x - 4, BTN.pause.y - 5, 3, 10); c.fillRect(BTN.pause.x + 1, BTN.pause.y - 5, 3, 10); }
    function heart(c, x, y) { c.beginPath(); c.moveTo(x, y + 4); c.bezierCurveTo(x - 7, y - 1, x - 3, y - 6, x, y - 2); c.bezierCurveTo(x + 3, y - 6, x + 7, y - 1, x, y + 4); c.fill(); }
    function controls(c, S) { c.setTransform(scale, 0, 0, scale, ox, oy); const b = BTN, sp = S.p.spT <= 0;
      c.fillStyle = 'rgba(255,255,255,.18)'; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(b.jump.x, b.jump.y, b.jump.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = sp ? 'rgba(255,224,120,.35)' : 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(b.sp.x, b.sp.y, b.sp.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText(S.mode === 'vert' ? '회피' : '점프', b.jump.x, b.jump.y + 4); c.font = 'bold 9px sans-serif'; c.fillText(sp ? '특수기' : Math.ceil(S.p.spT) + '초', b.sp.x, b.sp.y + 3);
      if (stick) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(stick.ox, stick.oy, 30, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy), m = Math.min(30, d); c.beginPath(); c.arc(stick.ox + (d ? dx / d * m : 0), stick.oy + (d ? dy / d * m : 0), 12, 0, TAU); c.fill(); }
      else { c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '9px sans-serif'; c.fillText('◀ 여기를 누르고 끌어서 이동 ▶', 90, H - 12); } }
    function sayBox(c, S) { c.setTransform(scale, 0, 0, scale, ox, oy); const L = S.sec.say || [], l = L[S.sayI]; if (!l) return;
      c.fillStyle = 'rgba(10,14,24,.85)'; c.fillRect(30, H - 70, W - 60, 56); c.strokeStyle = '#ffd968'; c.lineWidth = 1; c.strokeRect(30, H - 70, W - 60, 56); c.textAlign = 'left';
      c.fillStyle = '#ffd968'; c.font = 'bold 10px sans-serif'; c.fillText(l[0], 42, H - 54); c.fillStyle = '#fff'; c.font = '11px sans-serif'; wrap(c, l[1], 42, H - 38, W - 90, 14);
      c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '8px sans-serif'; c.textAlign = 'right'; c.fillText('누르면 다음 ▶', W - 40, H - 18); c.textAlign = 'left'; }
    function wrap(c, t, x, y, mw, lh) { let line = ''; for (const ch of t) { if (c.measureText(line + ch).width > mw) { c.fillText(line, x, y); line = ch; y += lh; } else line += ch; } c.fillText(line, x, y); }
    // 메뉴의 캐릭터 그림
    function portrait(cv2, cid) { const c = cv2.getContext('2d'), S = { p: { x: 42, y: 36, w: 12, h: 22, face: 1, ground: true, vx: 0, inv: 0, aegis: false }, o: { cid }, mode: 'side', st: { air: SP.CHARS[cid].air }, state: 'menu' };
      c.setTransform(2.4, 0, 0, 2.4, -60, -70); player(c, S, 0); }

    return { open: () => menu(), close, live: () => !!(ui.G && ['play', 'say', 'pause', 'done'].includes(ui.G.state)), track: () => (ui.G ? (ui.G.boss ? 'boss' : 'adventure') : 'pioneers'), shown: () => !root.hidden, stop: () => { if (!root.hidden) close(); },
      dbg: { ui, sec: (ch, sec) => { if (!ui.run) startChapter(ch); ui.run.ch = ch; ui.run.sec = sec; newSection(); } } }; // dbg: 화면 확인용
  };
})();
