// dig.js(화면) — 특별 작전 「광맥 굴착」 메뉴·그리기·입력. 계산은 src/engine/dig.js(RTS.DG).
// app.js가 RTS.DigUI(host, api)로 만든다. api는 특별 작전(빛의 원정)과 같다: { get, set, gate, count, learn, learnOn, sfx, tone, music, unlock, low, dev, onClose }
// 조작: 화면 아무 곳이나 누른 채 끌면 그쪽으로 판다(떠 있는 조이스틱). 오른쪽 아래 「빛 펌프」 단추를 누르고 있으면 펌프. 키보드: 방향키·WASD, 스페이스·Z 펌프, P·Esc 멈춤.
// 땅(흙·굴·광맥 결정)은 판 그림 캔버스에 그려 두고 칸이 바뀔 때만 다시 그린다(태블릿 부담 줄이기).
(function () {
  const DG = RTS.DG, TAU = Math.PI * 2, hyp = Math.hypot;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const SPEAK = { '교관 한별': { face: 'hero_hanbyeol', col: '#ffd968' }, '기술병 미르': { face: 'face_mir', col: '#9fe0ff' }, '견습 지휘관': { face: 'hero_cadet', col: '#b8ff9a' }, '잿빛 목소리': { col: '#c8a8ff' } };
  const INTRO = ['잿빛 심장은 멈췄다. 그런데 무덤 밑 땅속에서 아직 무언가 갉아 대는 소리가 난다.', '견습 지휘관은 빛 펌프 하나를 들고 직접 땅을 파 내려간다. 잿빛 벌레를 빛으로 부풀려 터뜨리고, 바위를 떨어뜨려 길을 열어라.',
    '가장 깊은 곳에는 무엇이 잠들어 있을까? (시즌 1과 시즌 2 사이의 특별 작전)'];
  // 층마다 흙 색(위 → 아래)
  const LAYER = [['#8a6a48', '#6e5236'], ['#7a4e34', '#5e3a26'], ['#5e3e46', '#462c36'], ['#3e2e4e', '#2c203a']];
  const IMG = n => (RTS.SP_IMG ? RTS.SP_IMG.get(n) : null);
  const META = n => (RTS.SP_IMG && RTS.SP_IMG.meta ? RTS.SP_IMG.meta(n) : null) || {};

  RTS.DigUI = function (host, api) {
    const root = document.createElement('div'); root.className = 'sp-root dg-root'; root.hidden = true; host.appendChild(root);
    const ui = { S: null, raf: 0, run: null, msgs: [], fx: [] };
    const load = () => { let p; try { p = JSON.parse(api.get('dig') || 'null'); } catch (e) {} p = p || {}; p.v = 1; p.ch = p.ch || {}; p.level = p.level || 'normal'; p.fac = 'pioneers'; return p; };
    const save = p => api.set('dig', JSON.stringify(p));
    const passed = {};
    const busy = on => { try { document.body.classList.toggle('sp-busy', on); } catch (e) {} };

    // ════════════ 메뉴 ════════════
    function menu(msg) { stopGame(); busy(false); const p = load(), chs = DG.CHAPTERS[p.fac];
      root.hidden = false; root.className = 'sp-root sp-menu dg-root' + (api.low() ? ' low' : '');
      const chRow = (c, i) => { const open = DG.chOpen(p, p.fac, i) || api.dev(), d = p.ch[c.id] || {}, m = new Set(d.stars || []), R = c.rounds;
        return `<div class="sp-ch${open ? '' : ' lock'}"><div class="sp-cht"><b>${esc(c.title)}</b><span class="sp-med">${DG.STARS.map(x => `<i class="${m.has(x.id) ? 'on' : ''}" title="${esc(x.name)}: ${esc(x.text)}">${x.icon}</i>`).join('')}</span></div>
          <p>${open ? esc(c.blurb) : '앞 장을 깨면 열립니다'}</p><p class="sp-secs">${R.length}판 · 적 ${R.map(r => (r.boss ? '👑' : '') + '🪲'.repeat(r.c || 0) + '🔥'.repeat(r.f || 0)).join(' / ')} · 바위 ${c.rocks} · 💎 ${c.gems}개씩${d.best ? ` · 최고 ${d.best}점` : ''}</p>
          ${open ? `<button class="k-primary" data-go="${i}">굴착 시작 ▸</button>` : ''}</div>`; };
      root.innerHTML = `<div class="sp-wrap"><div class="sp-head"><button id="dg-back">← 첫 화면</button><div><span class="sp-kick">SPECIAL OPERATION · 시험판</span><h1>특별 작전 「광맥 굴착」</h1></div><span class="sp-ore">개척단</span></div>
        ${msg ? `<p class="sp-msg">${msg}</p>` : ''}
        <details class="sp-story" ${Object.keys(p.ch).length ? '' : 'open'}><summary>이야기</summary>${INTRO.map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <h3>굴착</h3><div class="sp-lv">난이도 ${Object.keys(DG.LEVELS).map(k => `<button class="${k === p.level ? 'on' : ''}" data-lv="${k}">${DG.LEVELS[k].name}</button>`).join('')}</div>
        <div class="sp-chs">${chs.map(chRow).join('')}</div>
        <p class="sp-help">조작: 화면을 누른 채 끌면 그쪽으로 땅을 파요. 오른쪽 아래 <b>빛 펌프</b>를 누르고 있으면 바라보는 쪽 굴로 빛줄이 나가 벌레가 부풀어 펑! (흙에 막혀요) 벌레가 눈만 남으면 흙을 뚫고 와요. 바위 밑을 파면 떨어져요 — 여러 마리를 깔면 큰 점수. 불벌레가 빨갛게 빛나면 줄을 바꿔 피해요. PC: 방향키·WASD, 스페이스 펌프, P 멈춤.</p></div>`;
      root.querySelector('#dg-back').onclick = () => close();
      root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const q = load(); q.level = b.dataset.lv; save(q); menu(); });
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { api.unlock(); const i = +b.dataset.go, c = DG.chapter(p.fac, i), go = () => api.gate(() => { api.count(); start(i); });
        if (api.learnOn() && !passed[c.id] && !api.dev()) api.learn({ title: c.title + ' · 굴착 암호 해독', step: [-.3, 0, .3][i], passText: '해독 완료! 굴착 시작', onPass: () => { passed[c.id] = true; go(); } }); else go(); }); }
    function close() { stopGame(); busy(false); root.hidden = true; root.innerHTML = ''; api.music(); if (api.onClose) api.onClose(); }

    // ════════════ 판 ════════════
    let cv, cx, DPR = 1, SC = 1, VW = 640, VH = 360, last = 0, acc = 0, board = null, boardKey = '', CS = 20, OX = 0, OY = 0;
    function start(ch) { const p = load(); if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low());
      ui.S = DG.create({ fac: p.fac, ch, level: p.level }); ui.run = { ch, level: p.level }; ui.msgs = []; ui.fx = []; ui.shake = 0; ui.flash = 0; ui.banner = null; joy.on = false; pumpKey = false; pumpPtr = null; buildGame(); api.music(); }
    function buildGame() { busy(true); root.hidden = false; root.className = 'sp-root sp-game dg-root';
      root.innerHTML = `<canvas class="sp-cv"></canvas><div class="sp-over" hidden></div>`; cv = root.querySelector('.sp-cv'); cx = cv.getContext('2d'); board = null; fit();
      cv.addEventListener('pointerdown', pDown); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
      root.onclick = e => { if (ui.S && ui.S.state === 'say' && performance.now() - (ui.sayAt || 0) > 250 && !e.target.closest('.sp-over')) advanceSay(); };
      ui.sayAt = performance.now(); cancelAnimationFrame(ui.raf); last = performance.now(); acc = 0; ui.raf = requestAnimationFrame(loop); }
    function fit() { if (!cv) return; const r = root.getBoundingClientRect(); DPR = api.low() ? .75 : Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR)); SC = Math.min(cv.width, cv.height) / 360; VW = cv.width / SC; VH = cv.height / SC;
      const top = 30, side = 8; CS = Math.floor(Math.min((VW - side * 2) / DG.W, (VH - top - 6) / DG.H)); OX = Math.round((VW - CS * DG.W) / 2); OY = Math.round(top + (VH - top - 6 - CS * DG.H) / 2); board = null; }
    window.addEventListener('resize', fit);
    function stopGame() { cancelAnimationFrame(ui.raf); ui.raf = 0; ui.S = null; cv = null; }
    // ── 입력 ──
    const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }, keys = {}; let pumpKey = false, pumpPtr = null;
    const PB = () => ({ x: VW - 52, y: VH - 52, r: 40 }), lp = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width) / SC, y: (e.clientY - r.top) * (cv.height / r.height) / SC }; };
    function pDown(e) { e.preventDefault(); api.unlock(); const S = ui.S; if (!S) return; const q = lp(e);
      if (S.state === 'say') { advanceSay(); return; } if (S.state !== 'play') return;
      if (hyp(q.x - (VW - 22), q.y - 18) < 22) { pause(); return; }
      const b = PB(); if (hyp(q.x - b.x, q.y - b.y) < b.r + 10) { pumpPtr = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (er) {} return; }
      if (joy.on) return; joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = q.x; joy.oy = joy.y = q.y; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    function pMove(e) { if (!joy.on || e.pointerId !== joy.id) return; const q = lp(e); joy.x = q.x; joy.y = q.y; }
    function pUp(e) { if (e.pointerId === joy.id) joy.on = false; if (e.pointerId === pumpPtr) pumpPtr = null; }
    window.addEventListener('keydown', e => { const S = ui.S; if (!S || root.hidden || !cv) return; const k = e.key.toLowerCase(); keys[k] = true;
      if (k === 'escape' || k === 'p') { if (S.state === 'play') pause(); e.preventDefault(); return; }
      if (S.state === 'say' && (k === ' ' || k === 'enter')) { advanceSay(); e.preventDefault(); return; }
      if (k === ' ' || k === 'z' || k === 'j') { pumpKey = true; e.preventDefault(); } if (k.startsWith('arrow')) e.preventDefault(); });
    window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === ' ' || k === 'z' || k === 'j') pumpKey = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.S && ui.S.state === 'play') pause(); });
    function inputVec() { if (ui.bot) return DG.bot(ui.S); let x = 0, y = 0;
      if (joy.on) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = hyp(dx, dy); if (d > 10) { x = dx / d; y = dy / d; } }
      if (keys.arrowleft || keys.a) x = -1; if (keys.arrowright || keys.d) x = 1; if (keys.arrowup || keys.w) y = -1; if (keys.arrowdown || keys.s) y = 1;
      return { mx: x, my: y, pump: pumpKey || pumpPtr !== null }; }
    function advanceSay() { const S = ui.S; if (!S || S.state !== 'say') return; if (performance.now() - (ui.sayAt || 0) < 180) return; ui.sayAt = performance.now(); S.sayI++; api.sfx('click');
      if (S.sayI >= S.C.say.length) { S.state = 'play'; banner('1판 · 굴착 시작!', 1.6); } }
    const msg = (s, t, col) => { ui.msgs.push({ s, t: t || 2.5, col: col || '#fff' }); if (ui.msgs.length > 3) ui.msgs.shift(); };
    const banner = (s, t) => { ui.banner = { s, t: t || 1.6, T: t || 1.6 }; };
    function pause() { const S = ui.S; if (!S || S.state !== 'play') return; S.state = 'pause'; joy.on = false; pumpPtr = null;
      overlay(`<h2>멈춤</h2><p class="sp-stats"><span>⛏️ ${S.score}점</span><span>💎 ${S.gemsGot}</span><span>❤️ ${S.hearts}/${S.maxHearts}</span></p><div class="k-go"><button class="k-primary" data-o="go">계속</button><button data-o="retry">처음부터 다시</button><button data-o="menu">굴착 그만하기</button></div>`); }
    function overlay(html) { const el = root.querySelector('.sp-over'); if (!el) return; el.hidden = !html; el.innerHTML = html || '';
      el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { api.unlock(); const o = b.dataset.o; el.hidden = true; const S = ui.S;
        if (o === 'go') { S.state = 'play'; last = performance.now(); } else if (o === 'retry') start(ui.run.ch); else if (o === 'menu') menu(); else if (o === 'next') start(ui.run.ch + 1); else if (o === 'result' && ui.result) ui.result(); }); }
    function finishRun() { const S = ui.S; if (!S || S.done) return; S.done = true; const p = load(), C = S.C, d = p.ch[C.id] || {}, res = DG.finish(S, d.stars);
      p.ch[C.id] = { stars: res.won ? res.stars : (d.stars || []), best: Math.max(d.best || 0, S.score) }; save(p); joy.on = false; pumpPtr = null;
      const show = () => { const next = res.won && ui.run.ch + 1 < DG.CHAPTERS[p.fac].length;
        if (res.won) { api.sfx('built'); overlay(`<h2>⛏️ ${esc(C.title)} 완료!</h2><p class="sp-say"><b>${esc(C.win[0])}</b> "${esc(C.win[1])}"</p><p class="sp-stats"><span>⛏️ ${S.score}점</span><span>💥 ${S.pops}마리</span><span>🪨 바위로 ${S.crush}마리</span><span>💎 ${S.gemsGot}/${S.gemsAll}</span><span>❤️ 잃은 하트 ${S.lost}</span></p>
          <div class="sp-res">${DG.STARS.map(m => `<div class="${res.ok[m.id] ? 'on' : ''}${res.fresh.includes(m.id) ? ' new' : ''}"><span>${m.icon}</span><b>${esc(m.name)}</b><small>${esc(m.text)}</small></div>`).join('')}</div>
          <div class="k-go">${next ? '<button class="k-primary" data-o="next">다음 장 ▸</button>' : ''}<button ${next ? '' : 'class="k-primary"'} data-o="menu">목록으로</button><button data-o="retry">다시 하기</button></div>`); }
        else overlay(`<h2>하트를 모두 잃었다… 다시 해 볼까?</h2><p class="sp-stats"><span>⛏️ ${S.score}점</span><span>${S.ri + 1}판까지</span></p><p class="sp-small">바위 밑을 파서 떨어뜨리면 한 번에 여러 마리를 잡을 수 있어요. 눈만 남은 벌레는 흙을 뚫고 오니 미리 피하세요.</p><div class="k-go"><button class="k-primary" data-o="retry">다시 굴착</button><button data-o="menu">목록으로</button></div>`); };
      if (res.won && C.clue) { S.state = 'result'; overlay(`<h2>🔎 단서 발견: 차원문 조각</h2><div class="dg-clue"></div><p class="sp-say"><b>기술병 미르</b> 두더지왕이 지키던 자리 밑에서 빛나는 조각이 나왔어요. 첫 빛의 차원문과 같은 빛이에요!</p><p class="sp-say"><b>교관 한별</b> 잿빛이 땅속 깊이 숨겨 두려던 거로군. 이 조각이 가리키는 곳… 어쩌면 차원문 저편이다.</p><p class="sp-say"><b>견습 지휘관</b> (조각이 손 안에서 낮게 울린다. 아주 먼 곳의 뜨거운 바람 소리 같다.)</p><div class="k-go"><button class="k-primary" data-o="result">결과 보기</button></div>`); ui.result = show; }
      else show(); }

    // ── 한 프레임 ──
    function loop(now) { ui.raf = requestAnimationFrame(loop); const S = ui.S; if (!S || !cv) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (S.state === 'say' && performance.now() - (ui.sayAt || 0) > 7000) { ui.sayAt = 0; advanceSay(); }
      try { frame(S, now / 1000, dt); } catch (e) { ui.err = (ui.err || 0) + 1; if (ui.err < 4) console.error('광맥 굴착 프레임 오류', e); } }
    function frame(S, T, dt) {
      if (S.state === 'play') { acc += dt * (ui.speed || 1); let n = 0; while (acc >= 1 / 60 && n < 8 && S.state === 'play') { DG.step(S, inputVec(), 1 / 60); acc -= 1 / 60; n++; } if (n >= 8) acc = 0; events(S); }
      if (S.state === 'clear') { S.clearT = (S.clearT || 0) + dt; if (S.clearT > 1.8) { S.clearT = 0; DG.next(S); board = null; events(S); if (S.state === 'play') banner(`${S.ri + 1}판 · ${S.C.rounds[S.ri].boss ? '두더지왕이 온다!' : '굴착 시작!'}`, 1.8); } }
      if (S.state === 'won' || S.state === 'dead') { S.endT = (S.endT || 0) + dt; if (S.endT > 1.4) finishRun(); }
      for (const m of ui.msgs) m.t -= dt; ui.msgs = ui.msgs.filter(m => m.t > 0); ui.shake = Math.max(0, ui.shake - dt); ui.flash = Math.max(0, ui.flash - dt); if (ui.banner) { ui.banner.t -= dt; if (ui.banner.t <= 0) ui.banner = null; }
      draw(S, T, dt); }
    function events(S) { for (const e of S.ev) { const k = e.k;
        if (k === 'dig') board = null; else if (k === 'gem') { board = null; api.tone(1320, .08); ui.fx.push({ k: 'txt', s: '+100 💎', x: e.x, y: e.y, t: 0, life: .9, col: '#9ff0ff' }); }
        else if (k === 'shoot') api.sfx('zap'); else if (k === 'pump') api.tone(300 + e.n * 90, .07);
        else if (k === 'pop') { api.sfx(e.boss ? 'bigboom' : 'boom'); ui.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, life: .45, big: e.boss }); ui.fx.push({ k: 'txt', s: '+' + e.pts, x: e.x, y: e.y - .3, t: 0, life: 1, col: '#ffe680' }); if (e.boss) { ui.shake = .8; msg('👑 잿빛 두더지왕을 물리쳤다!', 3, '#ffd968'); } }
        else if (k === 'crushed') { api.sfx('boom'); ui.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, life: .45 }); ui.fx.push({ k: 'txt', s: '바위! +1000', x: e.x, y: e.y - .3, t: 0, life: 1.1, col: '#ffb070' }); }
        else if (k === 'multi') { msg(`🪨 바위 하나로 ${e.n}마리! 보너스 +${e.pts}`, 3, '#ffb070'); }
        else if (k === 'rockBreak') { ui.shake = Math.max(ui.shake, .2); ui.fx.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: .5 }); board = null; }
        else if (k === 'wobble') api.tone(120, .15);
        else if (k === 'hurt') { ui.flash = .5; ui.shake = .4; api.sfx('warn'); msg('아야! 하트를 잃었다', 2, '#ff9a8a'); }
        else if (k === 'fireAim') { if (!ui.toldFire) { ui.toldFire = 1; msg('🔥 불벌레가 빨갛게 빛나면 줄을 바꿔 피해!', 3, '#ffb080'); } }
        else if (k === 'fire') api.sfx('boom');
        else if (k === 'ghost') { if (!ui.toldGhost) { ui.toldGhost = 1; msg('👀 눈만 남은 벌레는 흙을 뚫고 온다! 굴로 나오면 다시 펌프로', 3.2, '#d8c8ff'); } }
        else if (k === 'summon') msg('두더지왕이 갑충을 불렀다!', 2, '#d8c8ff'); else if (k === 'bossHit') { ui.shake = .6; msg('🪨 바위가 두더지왕에게 명중! 크게 다쳤다', 3, '#ffd968'); }
        else if (k === 'clear') { api.sfx('ok'); banner(e.last ? '굴착 완료!' : '판 클리어!', 1.8); }
        else if (k === 'dead') api.sfx('warn'); }
      S.ev.length = 0; }

    // ════════════ 그리기 ════════════
    const P = (x, y) => [OX + (x + .5) * CS, OY + (y + .5) * CS]; // 칸 → 화면(칸 가운데)
    function glow(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
    function label(c, s, x, y, sz, col, al) { c.font = `bold ${sz}px sans-serif`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); }
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    // 판 그림: 하늘 · 층별 흙(점무늬) · 굴(이웃과 이어서) · 광맥 결정
    function drawBoard(S) { const k = SC * DPR > 0 ? 1 : 1, w = Math.ceil(CS * DG.W * SC), h = Math.ceil(CS * DG.H * SC); const oc = board && board.cv || document.createElement('canvas'); oc.width = w; oc.height = h; const c = oc.getContext('2d'); c.setTransform(SC, 0, 0, SC, 0, 0);
      const W = DG.W, H = DG.H; let g = c.createLinearGradient(0, 0, 0, CS); g.addColorStop(0, '#2a3a6a'); g.addColorStop(1, '#6a5a7a'); c.fillStyle = g; c.fillRect(0, 0, W * CS, CS);
      for (let y = 1; y < H; y++) { const Lc = LAYER[DG.layer(y) - 1]; for (let x = 0; x < W; x++) { c.fillStyle = (x + y) % 2 ? Lc[0] : Lc[1]; c.fillRect(x * CS, y * CS, CS + .5, CS + .5); } }
      let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < W * H * 2; i++) { c.beginPath(); c.arc(r() * W * CS, CS + r() * (H - 1) * CS, .8 + r() * 1.6, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,240,210,.08)'; for (let i = 0; i < W * H; i++) { c.fillRect(r() * W * CS, CS + r() * (H - 1) * CS, 2, 1); }
      c.fillStyle = '#5a8a3a'; c.fillRect(0, CS - 3, W * CS, 4); // 땅 위 풀
      for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (S.g[y][x] === 0) { const m = CS * .14, x0 = x * CS + m, y0 = y * CS + m, s = CS - m * 2; c.fillStyle = '#140e16';
          rr(c, x0, y0, s, s, CS * .28); c.fill(); if (x + 1 < W && S.g[y][x + 1] === 0) c.fillRect(x0 + s / 2, y0, CS, s); if (y + 1 < H && S.g[y + 1][x] === 0) c.fillRect(x0, y0 + s / 2, s, CS); if (y === 1) c.fillRect(x0, y0 - m - 2, s, m + 4); }
      for (const key of S.gems) { const [x, y] = key.split(',').map(Number), px = (x + .5) * CS, py = (y + .5) * CS, s = CS * .26; c.fillStyle = 'rgba(120,220,255,.25)'; c.beginPath(); c.arc(px, py, s * 1.6, 0, TAU); c.fill();
        c.fillStyle = '#9ff0ff'; c.beginPath(); c.moveTo(px, py - s); c.lineTo(px + s * .7, py); c.lineTo(px, py + s); c.lineTo(px - s * .7, py); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(px, py - s); c.lineTo(px + s * .3, py - s * .1); c.lineTo(px, py + s * .2); c.closePath(); c.fill(); }
      board = { cv: oc }; }
    function drawRock(c, r, T) { const [x, y] = P(r.x, r.st === 'fall' ? r.y : r.cy), s = CS * .46, wob = r.st === 'wob' ? Math.sin(T * 40) * CS * .06 : 0;
      c.save(); c.translate(x + wob, y); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(2, s * .8, s, s * .3, 0, 0, TAU); c.fill(); const g = c.createRadialGradient(-s * .3, -s * .4, 2, 0, 0, s * 1.1); g.addColorStop(0, '#c8c0d0'); g.addColorStop(.6, '#7a7288'); g.addColorStop(1, '#3e3848'); c.fillStyle = g;
      c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, j = .86 + .14 * Math.sin(i * 2.7 + r.x); c.lineTo(Math.cos(a) * s * j, Math.sin(a) * s * j * .92); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,24,40,.6)'; c.lineWidth = 1.2; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(-s * .2, -s * .2, s * .45, Math.PI * 1.1, Math.PI * 1.6); c.stroke(); c.restore(); }
    function drawFoe(c, f, T) { const [x, y] = P(f.x, f.y), F = DG.FOES[f.type], boss = !!F.boss, inf = f.inf || 0, k = 1 + inf * (boss ? .1 : .2), s = CS * (boss ? .62 : .38) * k, ghost = f.mode === 'ghost';
      c.save(); c.translate(x, y + (ghost ? Math.sin(T * 5 + f.ph) * CS * .08 : 0)); if (f.face < 0) c.scale(-1, 1);
      if (ghost) { c.globalAlpha = .45; c.strokeStyle = '#d8c8ff'; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.ellipse(0, 0, s, s * .8, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; eyes(c, s, inf, T); c.restore(); return; }
      const aim = f.mode === 'aim', body = f.type === 'fire' ? (aim ? `hsl(${8 + 6 * Math.sin(T * 30)},90%,55%)` : '#b0605a') : boss ? '#6e5a50' : '#8a82a0';
      if (inf) glow(c, 0, 0, s * 1.15, '#fff0d0', .15 * inf);
      if (!inf) { c.strokeStyle = 'rgba(30,20,30,.8)'; c.lineWidth = 2; const st = Math.sin(T * 14 + f.ph) * s * .15; for (const sx of [-.5, 0, .5]) { c.beginPath(); c.moveTo(sx * s, s * .5); c.lineTo(sx * s - st, s * .95); c.stroke(); } }
      const g = c.createRadialGradient(-s * .3, -s * .35, 1, 0, 0, s * 1.1); g.addColorStop(0, inf ? '#ffffff' : '#e8e0f0'); g.addColorStop(.35, body); g.addColorStop(1, boss ? '#2e2420' : '#3a3048'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, s, s * (inf ? .95 : .78), 0, 0, TAU); c.fill();
      if (f.type === 'fire' && !inf) { c.fillStyle = 'rgba(255,200,160,.55)'; c.beginPath(); c.ellipse(-s * .3, -s * .7, s * .45, s * .2, -.4 + Math.sin(T * 30) * .2, 0, TAU); c.fill(); }
      if (boss) { c.fillStyle = '#ffd968'; c.beginPath(); c.moveTo(-s * .45, -s * .7); for (let i = 0; i < 5; i++) c.lineTo(-s * .45 + i * s * .225 + s * .11, -s * (i % 2 ? .85 : 1.12)); c.lineTo(s * .45, -s * .7); c.closePath(); c.fill(); c.fillStyle = '#d8d0c0'; for (const sx of [.75, .95]) { c.beginPath(); c.ellipse(s * sx, s * .35, s * .12, s * .22, .5, 0, TAU); c.fill(); } }
      eyes(c, s, inf, T, boss); c.restore();
      if (boss && f.need) { const w = CS * 1.6; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - w / 2, y - s - 10, w, 4); c.fillStyle = '#ffd968'; c.fillRect(x - w / 2, y - s - 10, w * inf / f.need, 4); } }
    function eyes(c, s, inf, T, boss) { const big = inf ? 1.25 : 1; for (const ex of [.18, .52]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex * s, -s * .15, s * .17 * big, s * .21 * big, 0, 0, TAU); c.fill(); c.fillStyle = boss ? '#e83a2a' : '#2a1838'; c.beginPath(); c.arc(ex * s + s * .05, -s * .13, s * .09 * (inf ? .7 : 1), 0, TAU); c.fill(); }
      if (inf >= 3) { c.strokeStyle = '#2a1838'; c.lineWidth = 1.5; c.beginPath(); c.arc(s * .35, s * .3, s * .14, 0, TAU); c.stroke(); } }
    function drawHero(c, S, T) { const p = S.p, [x, y] = P(p.x, p.y), blink = p.inv > 0 && Math.floor(T * 12) % 2; if (blink) return; const im = IMG('hero_cadet');
      c.save(); c.translate(x, y); if ((p.face || 1) < 0) c.scale(-1, 1); const bob = p.moving ? Math.abs(Math.sin(p.walk)) * CS * .06 : 0;
      if (p.dig) { for (let i = 0; i < 3; i++) glow(c, CS * (.4 + Math.random() * .2), CS * (.1 + Math.random() * .3 - .2), CS * .07, '#c8a070', .7); } // 흙 튀김
      if (im && im.naturalWidth) { const hh = CS * 1.18, ww = hh * im.naturalWidth / im.naturalHeight; c.drawImage(im, -ww / 2, CS * .5 - hh - bob, ww, hh); }
      else { c.fillStyle = '#3affd0'; rr(c, -CS * .26, -CS * .18 - bob, CS * .52, CS * .6, CS * .14); c.fill(); c.fillStyle = '#ffd9b0'; c.beginPath(); c.arc(0, -CS * .3 - bob, CS * .2, 0, TAU); c.fill(); c.fillStyle = '#ffd968'; c.beginPath(); c.arc(0, -CS * .36 - bob, CS * .22, Math.PI, TAU); c.fill(); glow(c, CS * .1, -CS * .46 - bob, CS * .08, '#fff8c0', .9); }
      c.restore(); }
    function draw(S, T, dt) { const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0a0810'; c.fillRect(0, 0, cv.width, cv.height);
      const sh = ui.shake > 0 ? (Math.random() - .5) * ui.shake * 8 : 0; c.setTransform(SC, 0, 0, SC, sh * SC, sh * SC * .6);
      if (!board) drawBoard(S); c.save(); c.setTransform(1, 0, 0, 1, (OX + sh) * SC, (OY + sh * .6) * SC); c.drawImage(board.cv, 0, 0); c.restore();
      for (const r of S.rocks) drawRock(c, r, T);
      // 불: 흙도 지나간다
      for (const fl of S.flames) { const [x0, y] = P(fl.x0, fl.y), [x1] = P(fl.x1, fl.y), k = fl.t / .65; const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(.5, 'rgba(255,140,40,.85)'); g.addColorStop(1, 'rgba(255,60,20,.2)'); c.fillStyle = g; c.beginPath(); c.moveTo(x0, y - CS * .15); c.quadraticCurveTo((x0 + x1) / 2, y - CS * .45 * (1.2 - k * .4), x1, y); c.quadraticCurveTo((x0 + x1) / 2, y + CS * .45, x0, y + CS * .15); c.fill(); }
      for (const f of S.foes) { if (f.type === 'fire' && f.mode === 'aim') { const [x, y] = P(f.x, f.y); c.globalAlpha = .25 + .2 * Math.sin(T * 25); c.fillStyle = '#ff3a2a'; c.fillRect(f.face > 0 ? x : x - CS * 3.3, y - CS * .4, CS * 3.3, CS * .8); c.globalAlpha = 1; } drawFoe(c, f, T); }
      // 빛 펌프 줄
      if (S.harp) { const h = S.harp, p = S.p, [x0, y0] = P(p.x, p.y), x1 = x0 + h.dx * h.len * CS, y1 = y0 + h.dy * h.len * CS; c.strokeStyle = 'rgba(120,230,255,.45)'; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#eaffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); glow(c, x1, y1, h.st === 'stuck' ? 6 + Math.sin(T * 30) * 2 : 4, '#bff4ff', .9); }
      drawHero(c, S, T);
      for (const f of ui.fx) { f.t += dt; const k = f.t / f.life, [x, y] = P(f.x, f.y);
        if (f.k === 'pop') { c.strokeStyle = `rgba(255,240,200,${1 - k})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, CS * (.4 + k * (f.big ? 2 : 1)), 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; glow(c, x + Math.cos(a) * CS * k * 1.2, y + Math.sin(a) * CS * k * 1.2, 2.5, '#e8d8ff', 1 - k); } }
        else if (f.k === 'dust') { glow(c, x, y + CS * .3, CS * (.4 + k), '#b8a088', .5 * (1 - k)); }
        else if (f.k === 'txt') { c.globalAlpha = Math.max(0, 1 - k); label(c, f.s, x, y - k * CS * .8, 11, f.col); c.globalAlpha = 1; } }
      ui.fx = ui.fx.filter(f => f.t < f.life);
      c.setTransform(SC, 0, 0, SC, 0, 0); if (ui.flash > 0) { c.fillStyle = `rgba(255,60,60,${ui.flash * .4})`; c.fillRect(0, 0, VW, VH); }
      hud(S, c, T); if (S.state === 'say') sayBox(c, S, T);
      if (ui.banner) { const b = ui.banner, a = Math.min(1, b.t * 3, (b.T - b.t) * 4 + .2); c.globalAlpha = a; label(c, b.s, VW / 2, VH * .42, 26, '#ffe680'); c.globalAlpha = 1; } }
    function heart(c, x, y, full) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-8.5, -.7, -3.9, -7.4, 0, -2.5); c.bezierCurveTo(3.9, -7.4, 8.5, -.7, 0, 5); c.fillStyle = full ? '#ff5a6a' : 'rgba(255,255,255,.15)'; c.fill(); c.restore(); }
    function hud(S, c, T) { for (let i = 0; i < S.maxHearts; i++) heart(c, 14 + i * 18, 15, i < S.hearts);
      label(c, `${S.C.title} · ${S.ri + 1}/${S.C.rounds.length}판`, VW / 2, 15, 12, '#ffd968'); label(c, `⛏️ ${S.score}  💎 ${S.gemsGot}  🪲 ${S.foes.length}`, VW - 52, 15, 11, '#fff', 'right');
      c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(VW - 22, 15, 12, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(VW - 26, 10, 3, 10); c.fillRect(VW - 21, 10, 3, 10);
      if (S.state === 'play' || S.state === 'pause') { const b = PB(), on = pumpPtr !== null || pumpKey; c.globalAlpha = on ? .85 : .55; c.fillStyle = on ? '#3ac8ff' : '#1a4a6a'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#bff4ff'; c.lineWidth = 2.5; c.stroke(); label(c, '빛 펌프', b.x, b.y - 4, 12, '#fff'); label(c, on ? '꾹~' : '누르고 있기', b.x, b.y + 12, 8, '#cfefff'); }
      if (joy.on) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(joy.ox, joy.oy, 34, 0, TAU); c.stroke(); const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = hyp(dx, dy), k = d > 34 ? 34 / d : 1; c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(joy.ox + dx * k, joy.oy + dy * k, 14, 0, TAU); c.fill(); }
      else if (S.state === 'play' && S.t < 6 && S.ri === 0) label(c, '👆 끌어서 땅 파기 · 오른쪽 아래 빛 펌프 꾹', VW / 2, VH - 18, 13, '#fff');
      ui.msgs.forEach((m, i) => { const y = VH - 46 - (ui.msgs.length - 1 - i) * 26; c.globalAlpha = Math.min(1, m.t * 2); c.font = 'bold 12px sans-serif'; const tw = Math.min(VW - 120, c.measureText(m.s).width + 24); c.fillStyle = 'rgba(8,12,24,.85)'; rr(c, VW / 2 - tw / 2, y - 11, tw, 22, 7); c.fill(); label(c, m.s, VW / 2, y, 12, m.col); c.globalAlpha = 1; }); }
    function sayBox(c, S, T) { const l = S.C.say[S.sayI]; if (!l) return; const who = SPEAK[l[0]] || { col: '#fff' }; c.fillStyle = 'rgba(6,9,16,.45)'; c.fillRect(0, 0, VW, VH); const bw = Math.min(VW - 20, 560), bx = VW / 2 - bw / 2, bh = 84, by = VH - bh - 12;
      c.fillStyle = 'rgba(10,16,30,.95)'; rr(c, bx, by, bw, bh, 10); c.fill(); c.strokeStyle = who.col; c.lineWidth = 1.5; c.stroke();
      const im = who.face && IMG(who.face); c.save(); rr(c, bx + 10, by + 10, 64, 64, 8); c.clip(); c.fillStyle = '#1a2440'; c.fillRect(bx + 10, by + 10, 64, 64);
      if (im && im.naturalWidth) { const m = META(who.face), f = m.face || [.5, .2, .3], iw = im.naturalWidth, ih = im.naturalHeight, sz = f[2] * ih; c.drawImage(im, f[0] * iw - sz / 2, f[1] * ih - sz / 2, sz, sz, bx + 10, by + 10, 64, 64); } else glow(c, bx + 42, by + 42, 20, who.col, .6); c.restore();
      c.font = 'bold 12px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = who.col; c.fillText(l[0], bx + 86, by + 10);
      c.font = '14px sans-serif'; c.fillStyle = '#eef3fa'; let line = '', y = by + 30; for (const wd of l[1].split(' ')) { const t2 = line ? line + ' ' + wd : wd; if (c.measureText(t2).width > bw - 100 && line) { c.fillText(line, bx + 86, y); line = wd; y += 18; } else line = t2; } c.fillText(line, bx + 86, y);
      if (Math.floor(T * 2) % 2) { c.font = '11px sans-serif'; c.fillStyle = '#9fb0c8'; c.textAlign = 'right'; c.fillText('눌러서 계속 ▸', bx + bw - 10, by + bh - 16); } }

    return { open: () => { if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low()); menu(); }, close, live: () => !!(ui.S && ['play', 'say', 'pause', 'clear'].includes(ui.S.state)),
      track: () => (ui.S && ui.S.C.rounds[ui.S.ri] && ui.S.C.rounds[ui.S.ri].boss ? 'boss' : 'adventure'), shown: () => !root.hidden, stop: () => { if (!root.hidden) close(); },
      dbg: { ui, start, setBot: (on, speed) => { ui.bot = on; ui.speed = speed || 1; } } };
  };
})();
