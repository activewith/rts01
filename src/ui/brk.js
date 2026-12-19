// brk.js(화면) — 특별 작전 「광맥 깨기」 메뉴·그리기·입력. 계산은 src/engine/brk.js(RTS.BK).
// app.js가 RTS.BrkUI(host, api)로 만든다. api는 광맥 굴착과 같다: { get, set, gate, count, learn, learnOn, sfx, tone, music, unlock, low, dev, onClose }
// 조작: 화면 아무 곳이나 누른 채 좌우로 끌면 받침대가 따라온다(손가락 하나, 받침대가 손에 가리지 않게 끈 만큼만 움직인다). 톡 누르면 공 발사. 마우스: 움직이면 따라옴. 키보드: ←→·AD, 스페이스 발사, P·Esc 멈춤.
// 필드는 폭 360 고정, 높이는 화면 비율에 맞춰 480~640(엔진 create의 h).
(function () {
  const BK = RTS.BK, TAU = Math.PI * 2, hyp = Math.hypot;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const SPEAK = { '교관 한별': { face: 'hero_hanbyeol', col: '#ffd968' }, '기술병 미르': { face: 'face_mir', col: '#9fe0ff' }, '견습 지휘관': { face: 'hero_cadet', col: '#b8ff9a' }, '잿빛 목소리': { col: '#c8a8ff' } };
  const INTRO = ['잿빛 심장은 멈췄다. 그런데 무덤 밑 광맥 앞에 단단한 벽이 가로막고 있다.', '견습 지휘관은 빛 공을 튕겨 벽을 하나씩 깬다. 받침대를 끌어서 공을 받아 올려라. 떨어지는 캡슐을 받으면 힘이 생긴다.',
    '벽 뒤에는 무엇이 잠들어 있을까? (개발자 모드 시험판 · 광맥 굴착의 다른 방식)'];
  const IMG = n => (RTS.SP_IMG ? RTS.SP_IMG.get(n) : null);
  const META = n => (RTS.SP_IMG && RTS.SP_IMG.meta ? RTS.SP_IMG.meta(n) : null) || {};
  const BCOL = { 1: ['#b88a58', '#8a6238'], 2: ['#a8a8bc', '#70708a'], 3: ['#7a9cc8', '#46628c'], g: ['#5a4a6a', '#3a2e48'], c: ['#b88a58', '#7a4a38'] };
  const CCOL = { wide: '#3a8aff', multi: '#ff7ad0', pierce: '#ff9a3a', slow: '#5ad8ff', light: '#ffe03a', heart: '#ff5a6a' };

  RTS.BrkUI = function (host, api) {
    const root = document.createElement('div'); root.className = 'sp-root bk-root'; root.hidden = true; host.appendChild(root);
    const ui = { S: null, raf: 0, run: null, msgs: [], fx: [] };
    const load = () => { let p; try { p = JSON.parse(api.get('brk') || 'null'); } catch (e) {} p = p || {}; p.v = 1; p.ch = p.ch || {}; p.level = p.level || 'normal'; p.fac = 'pioneers'; return p; };
    const save = p => api.set('brk', JSON.stringify(p));
    const passed = {};
    const busy = on => { try { document.body.classList.toggle('sp-busy', on); } catch (e) {} };

    // ════════════ 메뉴 ════════════
    function menu(msg) { stopGame(); busy(false); const p = load(), chs = BK.CHAPTERS[p.fac];
      root.hidden = false; root.className = 'sp-root sp-menu bk-root' + (api.low() ? ' low' : '');
      const chRow = (c, i) => { const open = BK.chOpen(p, p.fac, i) || api.dev(), d = p.ch[c.id] || {}, m = new Set(d.stars || []), R = c.rounds;
        return `<div class="sp-ch${open ? '' : ' lock'}"><div class="sp-cht"><b>${esc(c.title)}</b><span class="sp-med">${BK.STARS.map(x => `<i class="${m.has(x.id) ? 'on' : ''}" title="${esc(x.name)}: ${esc(x.text)}">${x.icon}</i>`).join('')}</span></div>
          <p>${open ? esc(c.blurb) : '앞 장을 깨면 열립니다'}</p><p class="sp-secs">${R.length}판${R.some(r => r.boss) ? ' · 👑 두더지왕' : ''}${d.best ? ` · 최고 ${d.best}점` : ''}</p>
          ${open ? `<button class="k-primary" data-go="${i}">시작 ▸</button>` : ''}</div>`; };
      root.innerHTML = `<div class="sp-wrap"><div class="sp-head"><button id="bk-back">← 첫 화면</button><div><span class="sp-kick">SPECIAL OPERATION · 시험판</span><h1 style="word-break:keep-all">특별 작전 「광맥 깨기」</h1></div><span class="sp-ore">개척단</span></div>
        ${msg ? `<p class="sp-msg">${msg}</p>` : ''}
        <details class="sp-story" ${Object.keys(p.ch).length ? '' : 'open'}><summary>이야기</summary>${INTRO.map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <h3>도전</h3><div class="sp-lv">난이도 ${Object.keys(BK.LEVELS).map(k => `<button class="${k === p.level ? 'on' : ''}" data-lv="${k}">${BK.LEVELS[k].name}</button>`).join('')}</div>
        <div class="sp-chs">${chs.map(chRow).join('')}</div>
        <p class="sp-help">조작: 화면에 손가락을 대고 좌우로 끌면 받침대가 따라와요(손가락은 아래쪽 아무 곳에나). 톡 누르면 공이 나가요. 공이 받침대 가운데에 맞으면 곧게, 끝에 맞으면 비스듬히 가요. 떨어지는 캡슐을 받침대로 받으세요: ↔ 넓은 받침대 · ✦ 공 셋 · ➶ 벽을 뚫는 공 · ❄ 느린 공 · ⚡ 빛줄 쏘기 · ♥ 하트. 금 간 벽(빨간 금)을 깨면 잿빛 낙석이 떨어지니 피하세요. PC: 마우스·방향키, 스페이스 발사, P 멈춤.</p></div>`;
      root.querySelector('#bk-back').onclick = () => close();
      root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const q = load(); q.level = b.dataset.lv; save(q); menu(); });
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { api.unlock(); const i = +b.dataset.go, c = BK.chapter(p.fac, i), go = () => api.gate(() => { api.count(); start(i); });
        if (api.learnOn() && !passed[c.id] && !api.dev()) api.learn({ title: c.title + ' · 광맥 암호 해독', step: [-.3, 0, .3][i], passText: '해독 완료! 시작', onPass: () => { passed[c.id] = true; go(); } }); else go(); }); }
    function close() { stopGame(); busy(false); root.hidden = true; root.innerHTML = ''; api.music(); if (api.onClose) api.onClose(); }

    // ════════════ 판 ════════════
    let cv, cx, DPR = 1, FS = 1, FX = 0, FY = 0, last = 0, acc = 0, FH = 480;
    function start(ch) { const p = load(); if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low());
      ui.S = BK.create({ fac: p.fac, ch, level: p.level, h: viewH() }); ui.run = { ch, level: p.level }; ui.msgs = []; ui.fx = []; ui.shake = 0; ui.flash = 0; ui.banner = null; ui.tx = null; ui.launchReq = false; drag.on = false; buildGame(); api.music(); }
    // 화면 비율에 맞는 필드 높이(폭 360 기준)
    function viewH() { const r = root.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? Math.max(480, Math.min(640, Math.round(360 * r.height / r.width))) : 480; }
    function buildGame() { busy(true); root.hidden = false; root.className = 'sp-root sp-game bk-root';
      root.innerHTML = `<canvas class="sp-cv"></canvas><div class="sp-over" hidden></div>`; cv = root.querySelector('.sp-cv'); cx = cv.getContext('2d'); fit();
      cv.addEventListener('pointerdown', pDown); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
      root.onclick = e => { if (ui.S && ui.S.state === 'say' && performance.now() - (ui.sayAt || 0) > 250 && !e.target.closest('.sp-over')) advanceSay(); };
      ui.sayAt = performance.now(); cancelAnimationFrame(ui.raf); last = performance.now(); acc = 0; ui.raf = requestAnimationFrame(loop); }
    function fit() { if (!cv) return; const r = root.getBoundingClientRect(); DPR = api.low() ? .75 : Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR)); FH = ui.S ? ui.S.H : 480; FS = Math.min(cv.width / BK.W, cv.height / FH); FX = (cv.width - BK.W * FS) / 2; FY = (cv.height - FH * FS) / 2; }
    window.addEventListener('resize', fit);
    function stopGame() { cancelAnimationFrame(ui.raf); ui.raf = 0; ui.S = null; cv = null; }
    // ── 입력 ──
    const drag = { on: false, id: null, sx: 0, p0: 0 }, keys = {};
    const lp = e => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * (cv.width / r.width) - FX) / FS, y: ((e.clientY - r.top) * (cv.height / r.height) - FY) / FS }; };
    function pDown(e) { e.preventDefault(); api.unlock(); const S = ui.S; if (!S) return; const q = lp(e);
      if (S.state === 'say') { advanceSay(); return; } if (S.state !== 'play') return;
      if (hyp(q.x - (BK.W - 22), q.y - 17) < 20) { pause(); return; }
      ui.launchReq = true; drag.on = true; drag.id = e.pointerId; drag.sx = q.x; drag.p0 = S.px; if (e.pointerType === 'mouse') ui.tx = q.x; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    function pMove(e) { const S = ui.S; if (!S || S.state !== 'play') return; const q = lp(e);
      if (e.pointerType === 'mouse') { ui.tx = q.x; return; } // 마우스는 눌러 두지 않아도 따라온다
      if (!drag.on || e.pointerId !== drag.id) return; ui.tx = drag.p0 + (q.x - drag.sx); }
    function pUp(e) { if (e.pointerId === drag.id) drag.on = false; }
    window.addEventListener('keydown', e => { const S = ui.S; if (!S || root.hidden || !cv) return; const k = e.key.toLowerCase(); keys[k] = true;
      if (k === 'escape' || k === 'p') { if (S.state === 'play') pause(); e.preventDefault(); return; }
      if (S.state === 'say' && (k === ' ' || k === 'enter')) { advanceSay(); e.preventDefault(); return; }
      if (k === ' ') { ui.launchReq = true; e.preventDefault(); } if (k.startsWith('arrow')) e.preventDefault(); });
    window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.S && ui.S.state === 'play') pause(); });
    function inputVec() { if (ui.bot) return BK.bot(ui.S); let mx = 0; if (keys.arrowleft || keys.a) mx -= 1; if (keys.arrowright || keys.d) mx += 1; if (mx) ui.tx = null;
      const inp = { x: mx ? null : ui.tx, mx, launch: ui.launchReq }; ui.launchReq = false; return inp; }
    function advanceSay() { const S = ui.S; if (!S || S.state !== 'say') return; if (performance.now() - (ui.sayAt || 0) < 180) return; ui.sayAt = performance.now(); S.sayI++; api.sfx('click');
      if (S.sayI >= S.C.say.length) { S.state = 'play'; ui.launchReq = false; banner('1판 · 시작!', 1.4); } }
    const msg = (s, t, col) => { ui.msgs.push({ s, t: t || 2.5, col: col || '#fff' }); if (ui.msgs.length > 3) ui.msgs.shift(); };
    const banner = (s, t) => { ui.banner = { s, t: t || 1.6, T: t || 1.6 }; };
    function pause() { const S = ui.S; if (!S || S.state !== 'play') return; S.state = 'pause'; drag.on = false;
      overlay(`<h2>멈춤</h2><p class="sp-stats"><span>🧱 ${S.score}점</span><span>💎 ${S.gemsGot}</span><span>❤️ ${S.hearts}/${S.maxHearts}</span></p><div class="k-go"><button class="k-primary" data-o="go">계속</button><button data-o="retry">처음부터 다시</button><button data-o="menu">그만하기</button></div>`); }
    function overlay(html) { const el = root.querySelector('.sp-over'); if (!el) return; el.hidden = !html; el.innerHTML = html || '';
      el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { api.unlock(); const o = b.dataset.o; el.hidden = true; const S = ui.S;
        if (o === 'go') { S.state = 'play'; last = performance.now(); } else if (o === 'retry') start(ui.run.ch); else if (o === 'menu') menu(); else if (o === 'next') start(ui.run.ch + 1); else if (o === 'result' && ui.result) ui.result(); }); }
    function finishRun() { const S = ui.S; if (!S || S.done) return; S.done = true; const p = load(), C = S.C, d = p.ch[C.id] || {}, res = BK.finish(S, d.stars);
      p.ch[C.id] = { stars: res.won ? res.stars : (d.stars || []), best: Math.max(d.best || 0, S.score) }; save(p); drag.on = false;
      const show = () => { const next = res.won && ui.run.ch + 1 < BK.CHAPTERS[p.fac].length;
        if (res.won) { api.sfx('built'); overlay(`<h2>🧱 ${esc(C.title)} 완료!</h2><p class="sp-say"><b>${esc(C.win[0])}</b> "${esc(C.win[1])}"</p><p class="sp-stats"><span>🧱 ${S.score}점</span><span>💥 벽돌 ${S.broken}개</span><span>💎 ${S.gemsGot}/${S.gemsAll}</span><span>❤️ 놓친 공 ${S.lost}</span></p>
          <div class="sp-res">${BK.STARS.map(m => `<div class="${res.ok[m.id] ? 'on' : ''}${res.fresh.includes(m.id) ? ' new' : ''}"><span>${m.icon}</span><b>${esc(m.name)}</b><small>${esc(m.text)}</small></div>`).join('')}</div>
          <div class="k-go">${next ? '<button class="k-primary" data-o="next">다음 장 ▸</button>' : ''}<button ${next ? '' : 'class="k-primary"'} data-o="menu">목록으로</button><button data-o="retry">다시 하기</button></div>`); }
        else overlay(`<h2>하트를 모두 잃었다… 다시 해 볼까?</h2><p class="sp-stats"><span>🧱 ${S.score}점</span><span>${S.ri + 1}판까지</span></p><p class="sp-small">받침대 가운데로 받으면 공이 곧게 올라가요. 끝으로 받으면 비스듬히 가니, 가고 싶은 쪽 끝에 맞춰 보세요. 낙석은 피하고 캡슐은 받으세요.</p><div class="k-go"><button class="k-primary" data-o="retry">다시 도전</button><button data-o="menu">목록으로</button></div>`); };
      if (res.won && C.clue) { S.state = 'result'; overlay(`<h2>🔎 단서 발견: 차원문 조각</h2><p class="sp-say"><b>기술병 미르</b> 두더지왕이 지키던 자리 밑에서 빛나는 조각이 나왔어요. 첫 빛의 차원문과 같은 빛이에요!</p><p class="sp-say"><b>교관 한별</b> 잿빛이 땅속 깊이 숨겨 두려던 거로군. 이 조각이 가리키는 곳… 어쩌면 차원문 저편이다.</p><p class="sp-say"><b>견습 지휘관</b> (조각이 손 안에서 낮게 울린다. 아주 먼 곳의 뜨거운 바람 소리 같다.)</p><div class="k-go"><button class="k-primary" data-o="result">결과 보기</button></div>`); ui.result = show; }
      else show(); }

    // ── 한 프레임 ──
    function loop(now) { ui.raf = requestAnimationFrame(loop); const S = ui.S; if (!S || !cv) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (S.state === 'say' && performance.now() - (ui.sayAt || 0) > 7000) { ui.sayAt = 0; advanceSay(); }
      try { frame(S, now / 1000, dt); } catch (e) { ui.err = (ui.err || 0) + 1; if (ui.err < 4) console.error('광맥 깨기 프레임 오류', e); } }
    function frame(S, T, dt) {
      if (S.state === 'play') { acc += dt * (ui.speed || 1); let n = 0; while (acc >= 1 / 60 && n < 8 && S.state === 'play') { BK.step(S, inputVec(), 1 / 60); acc -= 1 / 60; n++; } if (n >= 8) acc = 0; events(S); }
      if (S.state === 'clear') { S.clearT = (S.clearT || 0) + dt; if (S.clearT > 1.6) { S.clearT = 0; BK.next(S); ui.tx = null; events(S); banner(`${S.ri + 1}판 · ${S.C.rounds[S.ri].boss ? '두더지왕이 온다!' : '시작!'}`, 1.6); } }
      if (S.state === 'won' || S.state === 'dead') { S.endT = (S.endT || 0) + dt; if (S.endT > 1.4) finishRun(); }
      for (const m of ui.msgs) m.t -= dt; ui.msgs = ui.msgs.filter(m => m.t > 0); ui.shake = Math.max(0, ui.shake - dt); ui.flash = Math.max(0, ui.flash - dt); if (ui.banner) { ui.banner.t -= dt; if (ui.banner.t <= 0) ui.banner = null; }
      draw(S, T, dt); }
    function events(S) { for (const e of S.ev) { const k = e.k;
        if (k === 'break') { api.tone(e.t === 'g' ? 1100 : 480 + Math.min(300, e.mult * 60) + (e.t === '3' ? -80 : 0), .05); ui.fx.push({ k: 'chip', x: e.x, y: e.y, t: 0, life: .5, col: BCOL[e.t][0] }); if (e.mult > 1) ui.fx.push({ k: 'txt', s: '+' + e.pts, x: e.x, y: e.y, t: 0, life: .8, col: '#ffe680' }); }
        else if (k === 'hit') api.tone(300, .04); else if (k === 'paddle') api.tone(220, .05); else if (k === 'bounce') api.tone(360, .03);
        else if (k === 'combo') msg(`🔥 ${e.n}연속! 점수 ×${e.mult}`, 1.8, '#ffb070');
        else if (k === 'gem') { api.tone(1320, .09); ui.fx.push({ k: 'txt', s: '+200 💎', x: e.x, y: e.y - 10, t: 0, life: 1, col: '#9ff0ff' }); }
        else if (k === 'cap') { api.sfx('ok'); msg(BK.CAPS[e.cap].icon + ' ' + BK.CAPS[e.cap].name, 1.6, CCOL[e.cap]); }
        else if (k === 'lose') { ui.flash = .45; api.sfx('warn'); msg('공을 놓쳤다! 하트 −1', 2, '#ff9a8a'); }
        else if (k === 'hurt') { ui.shake = .3; api.sfx('warn'); msg('🪨 낙석! 받침대가 잠깐 작아진다', 2, '#ffb080'); }
        else if (k === 'gemMiss') { if (!ui.toldGem) { ui.toldGem = 1; msg('💎 결정을 놓쳤어요. 받침대로 받아야 모아져요', 2.5, '#9ff0ff'); } }
        else if (k === 'shoot') api.tone(900, .03);
        else if (k === 'bossHit') { api.sfx('boom'); ui.shake = .25; ui.fx.push({ k: 'chip', x: e.x, y: e.y, t: 0, life: .5, col: '#c8b8a0' }); }
        else if (k === 'bossRock') { if (!ui.toldRock) { ui.toldRock = 1; msg('두더지왕이 낙석을 던진다! 피해라', 2.5, '#d8c8ff'); } }
        else if (k === 'bossDie') { api.sfx('bigboom'); ui.shake = .9; msg('👑 잿빛 두더지왕을 물리쳤다!', 3, '#ffd968'); for (let i = 0; i < 10; i++) ui.fx.push({ k: 'chip', x: e.x + (Math.random() - .5) * 80, y: e.y + (Math.random() - .5) * 30, t: 0, life: .8, col: '#e8d8ff' }); }
        else if (k === 'clear') { api.sfx('ok'); banner(e.last ? '완료!' : '판 클리어!', 1.6); }
        else if (k === 'dead') api.sfx('warn'); }
      S.ev.length = 0; }

    // ════════════ 그리기 ════════════
    function glow(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
    function label(c, s, x, y, sz, col, al) { c.font = `bold ${sz}px sans-serif`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); }
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function drawBg(c, S) { const g = c.createLinearGradient(0, 0, 0, S.H); g.addColorStop(0, '#1c1626'); g.addColorStop(1, '#2c2034'); c.fillStyle = g; c.fillRect(0, 0, BK.W, S.H);
      let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; c.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(r() * BK.W, r() * S.H, 1 + r() * 2.2, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(120,220,255,.07)'; for (let i = 0; i < 6; i++) { const x = r() * BK.W, y = BK.TOP + 20 + r() * (S.H - 120); c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 5, y); c.lineTo(x, y + 9); c.lineTo(x - 5, y); c.closePath(); c.fill(); } }
    function drawBrick(c, S, br, r, col, T) { const x = BK.MX + col * BK.BW, y = S.by0 + r * BK.BH, w = BK.BW - 2, h = BK.BH - 2, C = BCOL[br.t]; c.save(); c.translate(x + 1, y + 1);
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); c.fillStyle = g; rr(c, 0, 0, w, h, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(2, 1, w - 4, 2);
      if (br.t === '3') { c.fillStyle = 'rgba(20,30,50,.6)'; for (const sx of [4, w - 4]) { c.beginPath(); c.arc(sx, h / 2, 1.5, 0, TAU); c.fill(); } }
      if (br.t === 'g') { const k = .75 + .25 * Math.sin(T * 4 + col + r); c.fillStyle = '#9ff0ff'; c.globalAlpha = k; c.beginPath(); c.moveTo(w / 2, 1); c.lineTo(w / 2 + 7, h / 2); c.lineTo(w / 2, h - 1); c.lineTo(w / 2 - 7, h / 2); c.closePath(); c.fill(); c.globalAlpha = 1; c.fillStyle = '#fff'; c.fillRect(w / 2 - 1, 3, 2, 4); }
      if (br.t === 'c') { c.strokeStyle = '#ff6a5a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(w * .3, 1); c.lineTo(w * .45, h * .45); c.lineTo(w * .35, h * .6); c.lineTo(w * .6, h - 1); c.moveTo(w * .45, h * .45); c.lineTo(w * .75, h * .3); c.stroke(); }
      if (br.hp < br.max) { c.strokeStyle = 'rgba(20,10,20,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(w * .2, h * .2); c.lineTo(w * .4, h * .55); c.lineTo(w * .3, h * .8); c.moveTo(w * .4, h * .55); c.lineTo(w * .7, h * .4); if (br.hp === 1 && br.max === 3) { c.moveTo(w * .6, 1); c.lineTo(w * .55, h * .6); c.lineTo(w * .8, h - 1); } c.stroke(); }
      c.restore(); }
    function drawBoss(c, S, T) { const bs = S.boss; if (!bs || bs.hp <= 0) return; const x = bs.x, y = bs.y, w = bs.w, h = bs.h, hurt = bs.hurtT > 0; c.save(); c.translate(x, y + h / 2);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(3, h * .42, w * .5, h * .18, 0, 0, TAU); c.fill();
      const g = c.createRadialGradient(-w * .15, -h * .3, 4, 0, 0, w * .62); g.addColorStop(0, hurt ? '#fff' : '#b0a090'); g.addColorStop(.5, hurt ? '#ffd0c0' : '#6e5a50'); g.addColorStop(1, '#2e2420'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); c.fill();
      c.fillStyle = '#d8d0c0'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * w * .5, h * .18, 7, 13, sx * .6, 0, TAU); c.fill(); }
      c.fillStyle = '#ffd968'; c.beginPath(); c.moveTo(-w * .2, -h * .32); for (let i = 0; i < 5; i++) c.lineTo(-w * .2 + i * w * .1 + w * .05, -h * (i % 2 ? .46 : .62)); c.lineTo(w * .2, -h * .32); c.closePath(); c.fill();
      for (const sx of [-.17, .17]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(sx * w, -h * .05, 7, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#e83a2a'; c.beginPath(); c.arc(sx * w + Math.sin(T * 2) * 1.5, -h * .02, 4, 0, TAU); c.fill(); }
      c.fillStyle = '#2a1818'; c.beginPath(); c.ellipse(0, h * .17, 9, 6, 0, 0, TAU); c.fill(); c.restore();
      const bw = w + 10; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - bw / 2, y - 6, bw, 5); c.fillStyle = '#ffd968'; c.fillRect(x - bw / 2, y - 6, bw * bs.hp / bs.max, 5); }
    function drawPaddle(c, S, T) { const pw = BK.pw(S), x = S.px - pw / 2, y = S.PY, shr = S.tm.shrink > 0, wide = S.tm.wide > 0;
      c.save(); c.translate(S.px, y + 5); c.scale(1, .28); glow(c, 0, 0, pw * .62, wide ? '#5aa0ff' : '#ffe9a0', .16); c.restore(); const g = c.createLinearGradient(0, y, 0, y + BK.PH); g.addColorStop(0, shr ? '#c8c0b0' : '#fff0b8'); g.addColorStop(1, shr ? '#6e6658' : '#d89a30'); c.fillStyle = g; rr(c, x, y, pw, BK.PH, 5); c.fill();
      c.fillStyle = wide ? '#4a8aff' : '#ffffff'; c.globalAlpha = .75; c.fillRect(x + 6, y + 2, pw - 12, 2); c.globalAlpha = 1;
      for (const sx of [x + 3, x + pw - 3]) glow(c, sx, y + 5, 6, '#fff6c0', .7);
      if (S.tm.light > 0) { c.fillStyle = '#ffe03a'; for (const sx of [-.4, .4]) { c.fillRect(S.px + sx * pw - 2, y - 7, 4, 8); } } }
    function drawBall(c, S, b, T) { const pierce = S.tm.pierce > 0; b.tr = b.tr || []; if (!b.att) { b.tr.push([b.x, b.y]); if (b.tr.length > 7) b.tr.shift(); } else b.tr.length = 0;
      b.tr.forEach((p, i) => glow(c, p[0], p[1], BK.R * (.4 + i / 14), pierce ? '#ff9a3a' : '#bff4ff', .08 + i * .03)); glow(c, b.x, b.y, BK.R * 2.2, pierce ? '#ff9a3a' : '#9fe8ff', .25);
      const g = c.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, BK.R); g.addColorStop(0, '#ffffff'); g.addColorStop(1, pierce ? '#ff8a20' : '#5ac8ff'); c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, BK.R, 0, TAU); c.fill(); }
    function drawRock(c, r, T) { const s = 9; c.save(); c.translate(r.x, r.y); c.rotate(T * 3 + r.x); const g = c.createRadialGradient(-3, -3, 1, 0, 0, s * 1.1); g.addColorStop(0, '#c8c0d0'); g.addColorStop(.6, '#7a7288'); g.addColorStop(1, '#3e3848'); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, j = .84 + .16 * Math.sin(i * 2.7 + r.x); c.lineTo(Math.cos(a) * s * j, Math.sin(a) * s * j); } c.closePath(); c.fill(); c.restore(); }
    function drawCap(c, k, T) { if (k.k === 'gem') { const s = 7; glow(c, k.x, k.y, s * 1.8, '#78dcff', .25); c.fillStyle = '#9ff0ff'; c.beginPath(); c.moveTo(k.x, k.y - s); c.lineTo(k.x + s * .7, k.y); c.lineTo(k.x, k.y + s); c.lineTo(k.x - s * .7, k.y); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(k.x, k.y - s); c.lineTo(k.x + 2.5, k.y - 1); c.lineTo(k.x, k.y + 2); c.closePath(); c.fill(); return; }
      const col = CCOL[k.k]; glow(c, k.x, k.y, 17, col, .22); c.fillStyle = col; rr(c, k.x - 11, k.y - 7, 22, 14, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.stroke(); label(c, BK.CAPS[k.k].icon, k.x, k.y + .5, 11, '#fff'); }
    function draw(S, T, dt) { const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0a0810'; c.fillRect(0, 0, cv.width, cv.height);
      const sh = ui.shake > 0 ? (Math.random() - .5) * ui.shake * 8 : 0; c.setTransform(FS, 0, 0, FS, FX + sh * FS, FY + sh * FS * .6);
      c.save(); c.beginPath(); c.rect(0, 0, BK.W, S.H); c.clip(); drawBg(c, S);
      for (let r = 0; r < S.br.length; r++) for (let col = 0; col < BK.COLS; col++) { const br = S.br[r][col]; if (br) drawBrick(c, S, br, r, col, T); }
      drawBoss(c, S, T);
      for (const r of S.rocks) drawRock(c, r, T); for (const k of S.caps) drawCap(c, k, T);
      for (const s of S.shots) { c.strokeStyle = '#fff3a0'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y + 12); c.stroke(); }
      drawPaddle(c, S, T); for (const b of S.balls) drawBall(c, S, b, T);
      for (const f of ui.fx) { f.t += dt; const k = f.t / f.life;
        if (f.k === 'chip') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + f.x, d = 6 + k * 22; glow(c, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + k * k * 18, 2.4 * (1 - k) + .5, f.col, 1 - k); } }
        else if (f.k === 'txt') { c.globalAlpha = Math.max(0, 1 - k); label(c, f.s, f.x, f.y - k * 20, 11, f.col); c.globalAlpha = 1; } }
      ui.fx = ui.fx.filter(f => f.t < f.life); c.restore();
      if (ui.flash > 0) { c.fillStyle = `rgba(255,60,60,${ui.flash * .35})`; c.fillRect(0, 0, BK.W, S.H); }
      hud(S, c, T); if (S.state === 'say') sayBox(c, S, T);
      if (ui.banner) { const b = ui.banner, a = Math.min(1, b.t * 3, (b.T - b.t) * 4 + .2); c.globalAlpha = a; label(c, b.s, BK.W / 2, S.H * .42, 26, '#ffe680'); c.globalAlpha = 1; } }
    function heart(c, x, y, full) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-8.5, -.7, -3.9, -7.4, 0, -2.5); c.bezierCurveTo(3.9, -7.4, 8.5, -.7, 0, 5); c.fillStyle = full ? '#ff5a6a' : 'rgba(255,255,255,.15)'; c.fill(); c.restore(); }
    function hud(S, c, T) { const W = BK.W; c.fillStyle = 'rgba(8,6,14,.55)'; c.fillRect(0, 0, W, BK.TOP - 2);
      for (let i = 0; i < S.maxHearts; i++) heart(c, 13 + i * 16, 15, i < S.hearts);
      label(c, `${S.ri + 1}/${S.C.rounds.length}판`, W / 2 - 18, 15, 12, '#ffd968'); label(c, `🧱 ${S.score}`, W - 44, 15, 11, '#fff', 'right');
      c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(W - 22, 15, 12, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(W - 26, 10, 3, 10); c.fillRect(W - 21, 10, 3, 10);
      // 지금 켜져 있는 캡슐 효과
      let x = 8; const y = S.H - 14; for (const [k, key] of [['wide', 'wide'], ['pierce', 'pierce'], ['slow', 'slow'], ['light', 'light']]) { const t = S.tm[key]; if (t > 0) { c.fillStyle = CCOL[k]; rr(c, x, y - 8, 44, 16, 8); c.globalAlpha = .85; c.fill(); c.globalAlpha = 1; label(c, `${BK.CAPS[k].icon} ${Math.ceil(t)}`, x + 22, y, 10, '#fff'); x += 48; } }
      if (S.tm.shrink > 0) { label(c, `🪨 ${Math.ceil(S.tm.shrink)}`, W - 30, y, 10, '#ffb080'); }
      if (S.state === 'play' && S.balls.some(b => b.att) && !ui.bot) { if (Math.floor(T * 2) % 2 || S.t < 1) label(c, S.t < 8 && S.ri === 0 ? '👆 톡 누르면 발사 · 좌우로 끌면 받침대 이동' : '톡 누르면 발사', W / 2, S.PY - 34, 12, '#fff'); }
      ui.msgs.forEach((m, i) => { const yy = S.H * .62 - (ui.msgs.length - 1 - i) * 26; c.globalAlpha = Math.min(1, m.t * 2); c.font = 'bold 12px sans-serif'; const tw = Math.min(W - 40, c.measureText(m.s).width + 24); c.fillStyle = 'rgba(8,12,24,.85)'; rr(c, W / 2 - tw / 2, yy - 11, tw, 22, 7); c.fill(); label(c, m.s, W / 2, yy, 12, m.col); c.globalAlpha = 1; }); }
    function sayBox(c, S, T) { const l = S.C.say[S.sayI]; if (!l) return; const who = SPEAK[l[0]] || { col: '#fff' }; c.fillStyle = 'rgba(6,9,16,.5)'; c.fillRect(0, 0, BK.W, S.H); const bw = BK.W - 20, bx = 10, bh = 104, by = S.H - bh - 40;
      c.fillStyle = 'rgba(10,16,30,.95)'; rr(c, bx, by, bw, bh, 10); c.fill(); c.strokeStyle = who.col; c.lineWidth = 1.5; c.stroke();
      const im = who.face && IMG(who.face); c.save(); rr(c, bx + 10, by + 10, 56, 56, 8); c.clip(); c.fillStyle = '#1a2440'; c.fillRect(bx + 10, by + 10, 56, 56);
      if (im && im.naturalWidth) { const m = META(who.face), f = m.face || [.5, .2, .3], iw = im.naturalWidth, ih = im.naturalHeight, sz = f[2] * ih; c.drawImage(im, f[0] * iw - sz / 2, f[1] * ih - sz / 2, sz, sz, bx + 10, by + 10, 56, 56); } else glow(c, bx + 38, by + 38, 18, who.col, .6); c.restore();
      c.font = 'bold 12px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = who.col; c.fillText(l[0], bx + 76, by + 10);
      c.font = '13px sans-serif'; c.fillStyle = '#eef3fa'; let line = '', y = by + 30; for (const wd of l[1].split(' ')) { const t2 = line ? line + ' ' + wd : wd; if (c.measureText(t2).width > bw - 90 && line) { c.fillText(line, bx + 76, y); line = wd; y += 17; } else line = t2; } c.fillText(line, bx + 76, y);
      if (Math.floor(T * 2) % 2) { c.font = '11px sans-serif'; c.fillStyle = '#9fb0c8'; c.textAlign = 'right'; c.fillText('눌러서 계속 ▸', bx + bw - 10, by + bh - 16); } }

    return { open: () => { if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low()); menu(); }, close, live: () => !!(ui.S && ['play', 'say', 'pause', 'clear'].includes(ui.S.state)),
      track: () => (ui.S && ui.S.C.rounds[ui.S.ri] && ui.S.C.rounds[ui.S.ri].boss ? 'boss' : 'adventure'), shown: () => !root.hidden, stop: () => { if (!root.hidden) close(); },
      dbg: { ui, start, setBot: (on, speed) => { ui.bot = on; ui.speed = speed || 1; } } };
  };
})();
