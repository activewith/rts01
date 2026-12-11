// special.js(화면) — 특별 작전 「빛의 훈장」 사관학교 훈련의 메뉴·그리기·입력. 계산은 src/engine/special.js(RTS.SP).
// app.js가 RTS.SpecialUI(host, api)로 만든다. api: { get(k), set(k,v), rank(), gate(go), count(), learn(o), learnOn(), sfx(k), tone(f,dur), music(), notice(t,k), unlock(), low(), dev(), onClose() }
// 화면은 논리 크기 480×270을 화면에 맞춰 키운다. 조작은 손가락 하나: 누르기(탭)만. 키보드: Space·Enter(점프·대사 넘기기), 방향키(미로), 1~4(신호), H(길 보기), R(다시 보기), P·Esc(멈춤).
// 캐릭터 그림은 서 있는 일러스트(art/sp/hero_*.webp) 한 장만 쓴다. 달리기·점프·사격은 그 그림을 기울이고 늘이고 흔들어서 표현한다(관절 코드 그림은 쓰지 않는다).
(function () {
  const SP = RTS.SP, W = SP.W, H = SP.H, GY = SP.GY, TAU = Math.PI * 2;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const FAC = [{ id: 'pioneers', name: '개척단', open: true }, { id: 'ironclad', name: '철갑회', open: false }, { id: 'swarm', name: '포자군락', open: false }];
  const INTRO = ['첫 빛의 차원문으로 회색 대지에 돌아온 개척단. 잿빛 심장은 멈췄지만, 곳곳에 아직 잿빛 잔재가 남아 기계와 사람을 홀리고 있다.',
    '본부는 견습 지휘관을 특별 작전대원으로 키우기로 했다. 대장 한별이 교관이 되어 사관학교 훈련장에서 직접 가르친다.',
    '장마다 훈련 코스 두 개를 마치고 미로 시험을 통과하면 「빛의 훈장」을 받는다. 개척단 세 장을 모두 마치면 개척단 특별 훈장이 주어진다.'];
  const BG = { mine: 'bg_mine', train: 'bg_train', canyon: 'bg_canyon', sky: 'bg_sky', fortress: 'bg_fortress' };
  const THEME = { mine: { floor: '#3a2e26', floor2: '#2c231d', wall: '#8a7660', wall2: '#4a3c30', ground: '#4a3a2c', top: '#8a6a48' }, train: { floor: '#3c3430', floor2: '#2e2826', wall: '#a07a52', wall2: '#5a4430', ground: '#5a4a3a', top: '#c09a62' },
    canyon: { floor: '#4a3428', floor2: '#3a281e', wall: '#c08a5a', wall2: '#6a4a30', ground: '#6a4a32', top: '#d8a06a' }, sky: { floor: '#2a3a5a', floor2: '#22304a', wall: '#c8d8f0', wall2: '#6a7a9a', ground: '#b8cce8', top: '#ffffff' },
    fortress: { floor: '#2c2840', floor2: '#231f34', wall: '#9a8ac8', wall2: '#4a3a70', ground: '#4a4068', top: '#a898e0' } };
  const SPEAK = { '교관 한별': { face: 'hanbyeol', col: '#ffd968' }, '기술병 미르': { face: 'mir', col: '#9fe0ff' }, '견습 지휘관': { face: 'cadet', col: '#b8ff9a' }, '잿빛 목소리': { face: null, col: '#c8a8ff' } };
  const FACE = { hanbyeol: 'hero_hanbyeol', cadet: 'hero_cadet', mir: 'face_mir' };
  const MUZZLE = { hero_cadet: [.9, .5], hero_hanbyeol: [.93, .47] }; // 서기 그림에서 총구 자리(가로·세로 비율)
  const IMG = n => (RTS.SP_IMG ? RTS.SP_IMG.get(n) : null);
  const imgSrc = n => { const m = RTS.SP_ART_FILES && RTS.SP_ART_FILES[n]; return m ? (RTS.ART_BASE || RTS.VOICE_BASE || '') + (m.s || m.f) : ''; };
  const PADF = [392, 523.25, 659.25, 783.99]; // 신호 패드 소리(솔·도·미·솔)

  RTS.SpecialUI = function (host, api) {
    const root = document.createElement('div'); root.className = 'sp-root'; root.hidden = true; host.appendChild(root);
    const ui = { G: null, run: null, raf: 0 };
    // 저장: 'special'(프로필·기기 옮기기 목록에 들어 있는 키). v2 = 2026-12 훈련 개편. 슈팅 시절 기록(v 없음)은 광석만 남기고 강화·장 기록은 새로 시작한다
    const load = () => { let p; try { p = JSON.parse(api.get('special') || 'null'); } catch (e) {} p = p || {}; if (p.v !== 2) p = { v: 2, ore: p.ore || 0 }; p.ore = p.ore || 0; p.up = p.up || {}; p.ch = p.ch || {}; p.level = p.level || 'easy'; p.fac = p.fac || 'pioneers'; return p; };
    const save = p => api.set('special', JSON.stringify(Object.assign(p, { v: 2 })));
    const opts = p => ({ rank: api.rank(), badge: SP.badgeOf(p, p.fac) });
    const passed = {};
    const tone = (f, d) => { if (api.tone) api.tone(f, d || .25); };

    // ════════════ 메뉴 ════════════
    function menu(msg) { stopGame(); const p = load(), st = SP.stats(p.up, opts(p)), chs = SP.CHAPTERS[p.fac] || [], badge = SP.badgeOf(p, p.fac), rk = api.rank();
      root.hidden = false; root.className = 'sp-root sp-menu' + (api.low() ? ' low' : '');
      const hero = (n, role, name, line) => `<div class="sp-hero"><div class="sp-hpic">${imgSrc(n) ? `<img src="${esc(imgSrc(n))}" alt="${esc(name)}" draggable="false">` : '<span class="sp-noimg">🪖</span>'}</div><div class="sp-hinfo"><span class="sp-role">${esc(role)}</span><b>${esc(name)}</b><small>${esc(line)}</small></div></div>`;
      const chRow = (c, i) => { const open = SP.chOpen(p, p.fac, i) || api.dev(), d = p.ch[c.id] || {}, m = new Set(d.medals || []);
        return `<div class="sp-ch${open ? '' : ' lock'}"><div class="sp-cht"><b>${esc(c.title)}</b><span class="sp-med">${SP.MEDALS.map(x => `<i class="${m.has(x.id) ? 'on' : ''}" title="${esc(x.name)}: ${esc(x.text)}">${x.icon}</i>`).join('')}</span></div>
          <p>${open ? esc(c.blurb) : '앞 장을 마치면 열립니다'}</p><p class="sp-secs">${c.secs.map(s => `${SP.KINDS[s.kind].icon} ${esc(s.name)}`).join(' → ')}</p>
          ${open ? `<button class="k-primary" data-go="${i}">훈련 시작 ▸</button>` : ''}</div>`; };
      const upRow = u => { const lv = p.up[u.id] || 0, cost = SP.upCost(lv), max = lv >= u.max;
        return `<div class="sp-up"><b>${esc(u.name)}</b><span class="sp-pips">${Array.from({ length: u.max }, (_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span><small>${max ? '최고 단계' : esc(u.text[lv])}</small><button data-up="${u.id}" ${max || p.ore < cost ? 'disabled' : ''}>${max ? '완료' : '◆ ' + cost}</button></div>`; };
      root.innerHTML = `<div class="sp-wrap"><div class="sp-head"><button id="sp-back">← 첫 화면</button><div><span class="sp-kick">SPECIAL OPERATION · 사관학교</span><h1>특별 작전 「빛의 훈장」</h1></div><span class="sp-ore">◆ 광석 ${p.ore}</span></div>
        ${msg ? `<p class="sp-msg">${msg}</p>` : ''}
        <details class="sp-story"${Object.keys(p.ch).length ? '' : ' open'}><summary>이야기</summary>${INTRO.map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <div class="sp-tabs">${FAC.map(f => `<button class="${f.id === p.fac ? 'on' : ''}" data-fac="${f.id}" ${f.open ? '' : 'disabled'}>${esc(f.name)}${f.open ? (SP.badgeOf(p, f.id) ? ' ✦' : '') : ' 🔒 곧 열림'}</button>`).join('')}</div>
        <div class="sp-heroes">${hero('hero_cadet', '나', '견습 지휘관', `하트 ${st.hearts} · 신호 다시 보기 ${st.replays}번 · 미로 길 보기 ${st.hints}번${rk >= 2 ? ` · 빛 계급 보너스 하트 +${(rk >= 2 ? 1 : 0) + (rk >= 4 ? 1 : 0)}` : ''}${badge ? ' · ✦ ' + SP.BADGE.name : ''}`)}
          ${hero('hero_hanbyeol', '교관', '대장 한별', '개척단 대장. 사관학교 훈련장에서 견습 지휘관을 직접 가르친다.')}</div>
        <h3>훈련 장비 강화</h3><div class="sp-ups">${SP.UPS.map(upRow).join('')}</div>
        <h3>훈련</h3><div class="sp-lv">난이도 ${Object.keys(SP.LEVELS).map(k => `<button class="${k === p.level ? 'on' : ''}" data-lv="${k}">${SP.LEVELS[k].name}</button>`).join('')}</div>
        <div class="sp-chs">${chs.map(chRow).join('')}</div>
        ${api.dev() ? `<div class="sp-dev"><b>🛠 개발자 도구</b><button data-dev="ore">◆ 광석 +5000</button><button data-dev="max">강화 모두 최고</button><button data-dev="badge">특별 훈장 받기(세 장 완료 처리)</button><button data-dev="reset">특별 작전 기록 지우기</button>
          ${chs.map((c, i) => c.secs.map((sc, j) => `<button data-devsec="${i},${j}">${i + 1}-${j + 1} ${SP.KINDS[sc.kind].icon} ${esc(sc.name)}</button>`).join('')).join('')}</div>` : ''}
        <p class="sp-help">조작은 손가락 하나로 톡! — 🎯 사격장: 회색 잿빛 표적만 누르기 · 🏃 달리기: 누르면 점프(공중에서 한 번 더) · 💡 신호: 불 켜진 순서대로 누르기 · 🧭 미로: 가고 싶은 칸을 누르기(내 칸을 누르면 기다리기). 키보드: Space 점프, 방향키 미로, 1~4 신호, P 멈춤.</p></div>`;
      root.querySelector('#sp-back').onclick = () => close();
      root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const q = load(); q.level = b.dataset.lv; save(q); menu(); });
      root.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => { const q = load(); q.fac = b.dataset.fac; save(q); menu(); });
      root.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { api.unlock(); const q = load(), lv = q.up[b.dataset.up] || 0, cost = SP.upCost(lv); if (q.ore < cost) return; q.ore -= cost; q.up[b.dataset.up] = lv + 1; save(q); api.sfx('research'); menu(); });
      root.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => { const q = load(), k = b.dataset.dev;
        if (k === 'ore') q.ore += 5000; else if (k === 'max') { q.up = {}; for (const u of SP.UPS) q.up[u.id] = u.max; }
        else if (k === 'badge') { for (const c of SP.CHAPTERS[q.fac] || []) q.ch[c.id] = { medals: [...new Set(((q.ch[c.id] || {}).medals || []).concat('clear'))] }; }
        else if (k === 'reset') { api.set('special', ''); return menu('특별 작전 기록을 지웠습니다.'); }
        save(q); menu(); });
      root.querySelectorAll('[data-devsec]').forEach(b => b.onclick = () => { api.unlock(); const [i, j] = b.dataset.devsec.split(',').map(Number); startChapter(i); ui.run.sec = j; newSection(); });
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { api.unlock(); const i = +b.dataset.go, c = SP.chapter(p.fac, i), go = () => api.gate(() => { api.count(); startChapter(i); });
        if (api.learnOn() && !passed[c.id] && !api.dev()) api.learn({ title: c.title + ' · 작전 암호 해독', step: [-.3, 0, .3][i] + (p.level === 'hard' ? .3 : p.level === 'easy' ? -.3 : 0), passText: '해독 완료! 출발', onPass: () => { passed[c.id] = true; go(); } }); else go(); }); }
    function close() { stopGame(); root.hidden = true; root.innerHTML = ''; api.music(); if (api.onClose) api.onClose(); }

    // ════════════ 진행 ════════════
    function startChapter(ch) { const p = load(); ui.run = { fac: p.fac, ch, sec: 0, level: p.level, seed: (Date.now() & 0xffff) + 1, tries: 0, score: { ore: 0, cages: 0, deaths: 0, ratios: [] } }; newSection(); }
    function newSection() { const R = ui.run, p = load();
      const S = SP.create(Object.assign({ fac: R.fac, ch: R.ch, sec: R.sec, up: p.up, level: R.level, seed: R.seed + R.sec * 977 + R.tries * 31 }, opts(p)));
      S.state = 'say'; S.sayI = 0; S.banner = 0; ui.G = S; ui.fx = []; ui.shot = null; ui.shake = 0; ui.flash = 0; buildGame(); api.music(); }
    let cv, cx, scale = 1, ox = 0, oy = 0, last = 0, acc = 0;
    const inp = {}, keys = {};
    function buildGame() { root.hidden = false; root.className = 'sp-root sp-game'; root.innerHTML = `<canvas class="sp-cv"></canvas><div class="sp-over" hidden></div>`; cv = root.querySelector('canvas'); cx = cv.getContext('2d'); fit();
      cv.onpointerdown = pDown; cancelAnimationFrame(ui.raf); last = performance.now(); acc = 0; ui.raf = requestAnimationFrame(loop); }
    function fit() { if (!cv) return; const r = root.getBoundingClientRect(), dpr = api.low() ? .75 : Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      scale = Math.min(cv.width / W, cv.height / H); ox = (cv.width - W * scale) / 2; oy = (cv.height - H * scale) / 2; }
    window.addEventListener('resize', fit);
    function stopGame() { cancelAnimationFrame(ui.raf); ui.raf = 0; ui.G = null; cv = null; }
    const toLogic = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return { x: ((e.clientX - r.left) * k - ox) / scale, y: ((e.clientY - r.top) * k - oy) / scale }; };
    const PAUSE = { x: W - 17, y: 15, r: 12 };
    // 화면 단추(논리 좌표): 신호 다시 보기, 미로 길 보기·나가기
    const BTN = { replay: { x: 366, y: 210, w: 104, h: 34 }, hint: { x: 8, y: 196, w: 100, h: 30 }, leave: { x: 8, y: 232, w: 100, h: 30 } };
    const inRect = (q, b) => q.x > b.x - 4 && q.x < b.x + b.w + 4 && q.y > b.y - 4 && q.y < b.y + b.h + 4;
    function pDown(e) { e.preventDefault(); api.unlock(); const q = toLogic(e), S = ui.G; if (!S) return;
      if (S.state === 'say') { advanceSay(); return; }
      if (S.state !== 'play') return;
      if (Math.hypot(q.x - PAUSE.x, q.y - PAUSE.y) < PAUSE.r + 8) { pause(); return; }
      if (S.kind === 'run') inp.tap = true;
      else if (S.kind === 'memo') { if (inRect(q, BTN.replay)) inp.replay = true; else (inp.taps = inp.taps || []).push(q); }
      else if (S.kind === 'maze') { if (inRect(q, BTN.hint)) inp.hint = true; else if (S.atExit && inRect(q, BTN.leave)) inp.leave = true; else { const c = mazeCellAt(S, q); if (c) inp.cell = c; } }
      else (inp.taps = inp.taps || []).push(q); }
    const KDIR = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r', W: 'u', S: 'd', A: 'l', D: 'r' };
    window.addEventListener('keydown', e => { const S = ui.G; if (!S || root.hidden || !cv) return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { pause(); e.preventDefault(); return; }
      if (S.state === 'say' && (e.key === ' ' || e.key === 'Enter')) { advanceSay(); e.preventDefault(); return; }
      if (S.state !== 'play' || e.repeat) return;
      if (S.kind === 'run' && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp')) { inp.tap = true; e.preventDefault(); }
      else if (S.kind === 'memo' && /^[1-4]$/.test(e.key)) inp.pad = +e.key - 1; else if (S.kind === 'memo' && (e.key === 'r' || e.key === 'R')) inp.replay = true;
      else if (S.kind === 'maze') { if (KDIR[e.key]) { inp.dir = KDIR[e.key]; e.preventDefault(); } else if (e.key === ' ') { inp.dir = 'wait'; e.preventDefault(); } else if (e.key === 'h' || e.key === 'H') inp.hint = true; else if (e.key === 'Enter' && S.atExit) inp.leave = true; } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.G && ui.G.state === 'play') pause(); });
    function advanceSay() { const S = ui.G, L = S.sec.say || []; S.sayI++; api.sfx('click'); if (S.sayI >= L.length) { S.state = 'play'; S.banner = 1.4; ev0(S); } }
    const ev0 = S => { if (S.kind === 'memo') S.pt = -.6; };
    function pause() { const S = ui.G; if (!S || S.state !== 'play') return; S.state = 'pause'; overlay(`<h2>멈춤</h2><div class="k-go"><button class="k-primary" data-o="go">계속</button><button data-o="retry">이 코스 다시</button><button data-o="quit">훈련 그만하기</button></div>`); }
    function overlay(html) { const el = root.querySelector('.sp-over'); if (!el) return; el.hidden = !html; el.innerHTML = html || '';
      el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { api.unlock(); const o = b.dataset.o; el.hidden = true;
        if (o === 'go') { ui.G.state = 'play'; last = performance.now(); } else if (o === 'retry') { ui.run.tries++; if (ui.G.state !== 'dead') ui.run.score.deaths++; newSection(); }
        else if (o === 'quit') menu('훈련을 그만뒀습니다. 이번 장에서 모은 광석은 받지 못했어요.'); else if (o === 'menu') menu(); else if (o === 'next') startChapter(ui.run.ch + 1); }); }
    // ── 한 프레임 ──
    function loop(now) { ui.raf = requestAnimationFrame(loop); const S = ui.G; if (!S || !cv) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (S.state === 'play') { acc += dt; let first = true; while (acc >= 1 / 60) { SP.step(S, first ? inp : {}, 1 / 60); if (first) for (const k in inp) delete inp[k]; first = false; acc -= 1 / 60; if (S.state !== 'play') break; } handleEvents(S); after(S); }
      if (S.banner > 0) S.banner -= dt; ui.shake = Math.max(0, ui.shake - dt); ui.flash = Math.max(0, ui.flash - dt); draw(S, now / 1000, dt); }
    function fxAdd(k, x, y, o) { ui.fx.push(Object.assign({ k, x, y, t: 0, life: .7 }, o || {})); if (ui.fx.length > 80) ui.fx.shift(); }
    function handleEvents(S) { for (const e of S.ev) { const k = e.k;
        if (k === 'shot') { api.sfx('gun'); ui.shot = { x: e.x, y: e.y, t: 0, hit: e.hit }; }
        else if (k === 'hit') { api.sfx(e.gold ? 'research' : 'boom'); fxAdd('burst', e.x, e.y, { gold: e.gold }); fxAdd('text', e.x, e.y - 10, { s: e.gold ? '+3' : '+1', col: e.gold ? '#ffd968' : '#b8ff9a' }); }
        else if (k === 'ally') { api.sfx('warn'); fxAdd('text', e.x, e.y - 40, { s: '아군이에요!', col: '#ff9a8a', life: 1.1 }); fxAdd('cross', e.x, e.y - 14); }
        else if (k === 'hurt') { api.sfx('thump'); ui.shake = .3; ui.flash = .35; } else if (k === 'aegis') { api.sfx('heal'); fxAdd('text', W / 2, 70, { s: '빛 방패가 막았다!', col: '#9fe0ff', life: 1.2, abs: true }); }
        else if (k === 'jump') api.sfx('click'); else if (k === 'jump2') { api.sfx('click'); fxAdd('ring', S.p.x + 9, S.p.y + 34); } else if (k === 'gem') { tone(880 + (S.score.good % 5) * 110, .08); fxAdd('spark', e.x, e.y); }
        else if (k === 'bump') { fxAdd('burst', e.x, e.y); } else if (k === 'fall') {}
        else if (k === 'tone') tone(PADF[e.pad], .3); else if (k === 'wrong') { api.sfx('warn'); } else if (k === 'roundOk') api.sfx('ok'); else if (k === 'yourTurn') {} else if (k === 'replay') api.sfx('click');
        else if (k === 'step') {} else if (k === 'key') { api.sfx('research'); fxAdd('text', 0, 0, { s: '열쇠를 얻었다!', col: SP.DOOR_COL[e.col], abs: true, x: W / 2 + 50, y: 60, life: 1.2 }); }
        else if (k === 'unlock') api.sfx('built'); else if (k === 'locked') { api.sfx('warn'); fxAdd('text', 0, 0, { s: '같은 색 열쇠가 필요해요', col: SP.DOOR_COL[e.col], abs: true, x: W / 2 + 50, y: 60, life: 1.2 }); }
        else if (k === 'rescue') { api.sfx('ok'); fxAdd('text', 0, 0, { s: `${S.C.friend}를 구했다! (${e.n}/3)`, col: '#ffe07a', abs: true, x: W / 2 + 50, y: 60, life: 1.4 }); }
        else if (k === 'orb') tone(1046, .08); else if (k === 'zap') api.sfx('zap'); else if (k === 'laserWait') { tone(330, .12); fxAdd('text', 0, 0, { s: '레이저가 꺼질 때까지 기다려요', col: '#ff9a8a', abs: true, x: W / 2 + 50, y: 60, life: 1 }); }
        else if (k === 'hint') api.sfx('research'); else if (k === 'exitAsk') api.sfx('warn'); else if (k === 'dead') api.sfx('bigboom'); }
      S.ev.length = 0; }
    const WHY = { ally: '아군 표적을 너무 많이 눌렀어요.', time: '시간이 다 됐어요.', bump: '하트를 모두 썼어요.', fall: '하트를 모두 썼어요.', wrong: '신호를 너무 많이 틀렸어요.', laser: '레이저에 너무 많이 맞았어요.' };
    function after(S) { const R = ui.run;
      if (S.state === 'dead') { S.state = 'failed'; R.score.deaths++; overlay(`<h2>다시 해 볼까요?</h2><p>${esc(WHY[S.why] || '하트를 모두 썼어요.')}<br>이 코스를 처음부터 다시 할 수 있어요.<br><small>다시 하면 이번 장의 용맹 훈장은 받을 수 없어요.</small></p><div class="k-go"><button class="k-primary" data-o="retry">다시 하기</button><button data-o="quit">훈련 그만하기</button></div>`); }
      else if (S.state === 'won') { S.state = 'done'; const ratio = SP.ratio(S); R.score.ore += S.score.ore; R.score.ratios.push(ratio); if (S.kind === 'maze') R.score.cages = S.score.cages; api.sfx('ok'); S.doneT = 0; S.stars = ratio >= .8 ? 3 : ratio >= .5 ? 2 : 1;
        setTimeout(() => { if (ui.G !== S) return; if (R.sec < S.C.secs.length - 1) { R.sec++; R.tries = 0; newSection(); } else chapterDone(); }, 2200); } }
    function chapterDone() { const R = ui.run, p = load(), C = SP.chapter(R.fac, R.ch), d = p.ch[C.id] || {}, had = SP.badgeOf(p, R.fac);
      const res = SP.finish(R.fac, R.ch, R.score, d.medals); p.ch[C.id] = { medals: res.medals, best: Math.max(d.best || 0, R.score.ore) }; p.ore += res.ore; save(p);
      const nowBadge = SP.badgeOf(p, R.fac), next = R.ch + 1 < (SP.CHAPTERS[R.fac] || []).length;
      api.sfx('built'); ui.G.state = 'result';
      overlay(`<h2>${esc(C.title)} 완료!</h2><div class="sp-res">${SP.MEDALS.map(m => `<div class="${res.ok[m.id] ? 'on' : ''}${res.fresh.includes(m.id) ? ' new' : ''}"><span>${m.icon}</span><b>${esc(m.name)}</b><small>${esc(m.text)}${res.fresh.includes(m.id) ? ' · 새 훈장 +' + SP.BONUS.medal : ''}</small></div>`).join('')}</div>
        <p>구조 ${R.score.cages}/3 · 훈련 점수 ${Math.round(res.avg * 100)}% · 다시 한 번 ${R.score.deaths}번</p><p class="sp-gain">◆ 광석 +${res.ore} (모은 광석 ${R.score.ore} + 완료 보너스 ${SP.BONUS.clear[R.ch]}${res.fresh.length ? ' + 새 훈장 ' + res.fresh.length * SP.BONUS.medal : ''})</p>
        <p class="sp-mind">오늘의 마음: <b>${esc(C.mind)}</b></p>
        ${nowBadge && !had ? `<div class="sp-badge"><b>✦ 개척단 특별 훈장 「빛의 훈장」</b><p>${esc(SP.BADGE.name)}: ${esc(SP.BADGE.text)}</p><p>교관 한별: "잘했다, 견습 지휘관. 이제 너는 진짜 특별 작전대원이다."</p></div>` : ''}
        <div class="k-go">${next ? '<button class="k-primary" data-o="next">다음 장 ▸</button>' : ''}<button ${next ? '' : 'class="k-primary"'} data-o="menu">강화·목록으로</button></div>`); }

    // ════════════ 그리기 공통 ════════════
    function draw(S, T, dt) { const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
      const sh = ui.shake > 0 ? (Math.random() - .5) * 6 * ui.shake : 0; c.setTransform(scale, 0, 0, scale, ox + sh * scale, oy);
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
      ({ gallery: drawGallery, run: drawRun, memo: drawMemo, maze: drawMaze })[S.kind](c, S, T, dt);
      drawFx(c, S, dt); c.restore();
      c.setTransform(scale, 0, 0, scale, ox, oy);
      if (ui.flash > 0) { c.fillStyle = `rgba(255,60,60,${ui.flash * .5})`; c.fillRect(0, 0, W, H); }
      hud(c, S, T);
      if (S.state === 'say') sayBox(c, S, T);
      if (S.banner > 0 && S.state === 'play') banner(c, S.banner > .7 ? '준비…' : '시작!', S.banner);
      if (S.state === 'done') { S.doneT = (S.doneT || 0) + dt; doneCard(c, S, T); } }
    function cover(c, im, x, y, w, h, dim) { const iw = im.naturalWidth, ih = im.naturalHeight, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k; c.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h); if (dim) { c.fillStyle = `rgba(6,8,16,${dim})`; c.fillRect(x, y, w, h); } }
    function bgFill(c, S, dim) { const im = IMG(BG[S.sec.theme]); if (im) cover(c, im, 0, 0, W, H, dim); else { const t = THEME[S.sec.theme], g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.wall2); g.addColorStop(1, t.floor2); c.fillStyle = g; c.fillRect(0, 0, W, H); } }
    // 서기 그림 한 장으로 그린다: (x, 발 y), 키 h. o: { rot(라디안), sx, sy(늘이기), alpha, flip }. 그림이 아직 없으면 간단한 실루엣
    function drawHero(c, n, x, y, h, o) { o = o || {}; const im = IMG(n); c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); if (o.alpha != null) c.globalAlpha = o.alpha;
      if (im) { const w = h * im.naturalWidth / im.naturalHeight; c.drawImage(im, -w / 2, -h, w, h); }
      else { c.fillStyle = n === 'hero_hanbyeol' ? '#3a6ab0' : '#d8e0ea'; c.beginPath(); c.ellipse(0, -h * .62, h * .17, h * .3, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -h * .9, h * .1, 0, TAU); c.fill(); }
      c.restore(); }
    const heroW = (n, h) => { const im = IMG(n); return im ? h * im.naturalWidth / im.naturalHeight : h * .6; };
    function faceImg(c, who, bx, by, bw, bh) { const n = FACE[who], im = n && IMG(n); if (!im) return false; const m = (RTS.SP_IMG.meta(n)) || {}, f = m.face || [.5, .2, .3];
      const iw = im.naturalWidth, ih = im.naturalHeight, sz = f[2] * ih, k = Math.max(bw, bh) / sz, sw = bw / k, sh = bh / k; c.drawImage(im, f[0] * iw - sw / 2, f[1] * ih - sh / 2, sw, sh, bx, by, bw, bh); return true; }
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function label(c, s, x, y, size, col, align) { c.font = `bold ${size}px sans-serif`; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineWidth = Math.max(2, size / 4); c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); }
    function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a == null ? 1 : a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }
    function heart(c, x, y, full, T) { const s = full ? 1 + .06 * Math.sin(T * 5) : 1; c.save(); c.translate(x, y); c.scale(s * 1.15, s * 1.15); c.beginPath(); c.moveTo(0, 4.4); c.bezierCurveTo(-7.4, -.6, -3.4, -6.4, 0, -2.2); c.bezierCurveTo(3.4, -6.4, 7.4, -.6, 0, 4.4); c.fillStyle = full ? '#ff5a6a' : 'rgba(255,255,255,.15)'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(); c.restore(); }
    function hud(c, S, T) { c.fillStyle = 'rgba(6,9,16,.55)'; rr(c, 4, 4, 18 + S.st.hearts * 15 + (S.aegis ? 16 : 0), 22, 8); c.fill();
      for (let i = 0; i < S.st.hearts; i++) heart(c, 16 + i * 15, 15, i < S.hearts, T); if (S.aegis) glow(c, 20 + S.st.hearts * 15, 15, 9, 'rgba(140,220,255,.9)');
      const R = ui.run, prog = `${SP.KINDS[S.kind].icon} ${S.sec.name}  ${R.sec + 1}/3`; c.fillStyle = 'rgba(6,9,16,.55)'; c.font = 'bold 11px sans-serif'; const tw = c.measureText(prog).width + 20; rr(c, W / 2 - tw / 2, 4, tw, 20, 8); c.fill(); label(c, prog, W / 2, 14.5, 11, '#ffd968');
      label(c, '◆ ' + (R.score.ore + S.score.ore), W - 40, 15, 11, '#ffc04a', 'right');
      c.fillStyle = 'rgba(6,9,16,.6)'; c.beginPath(); c.arc(PAUSE.x, PAUSE.y, PAUSE.r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(PAUSE.x - 4.5, PAUSE.y - 5, 3, 10); c.fillRect(PAUSE.x + 1.5, PAUSE.y - 5, 3, 10); }
    function banner(c, s, t) { const a = Math.min(1, t * 3); c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(6,9,16,.5)'; c.fillRect(0, H / 2 - 26, W, 52); label(c, s, W / 2, H / 2, 30, '#ffd968'); c.restore(); }
    function doneCard(c, S, T) { const k = Math.min(1, S.doneT * 3); c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(6,9,16,.7)'; c.fillRect(0, 0, W, H); label(c, '코스 통과!', W / 2, 100, 30, '#b8ff9a');
      for (let i = 0; i < 3; i++) { const on = i < S.stars, s = Math.min(1, Math.max(0, S.doneT * 3 - .6 - i * .35)); c.save(); c.translate(W / 2 + (i - 1) * 44, 150); c.scale(s * 1.4, s * 1.4); star(c, 0, 0, 12, on ? '#ffd968' : 'rgba(255,255,255,.18)'); c.restore(); }
      label(c, S.kind === 'maze' ? `구한 ${S.C.friend} ${S.score.cages}/3` : `점수 ${Math.round(SP.ratio(S) * 100)}%`, W / 2, 196, 14, '#fff'); c.restore(); }
    function star(c, x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(); }
    function sayBox(c, S, T) { const L = S.sec.say || [], l = L[S.sayI]; if (!l) return; const who = SPEAK[l[0]] || { col: '#fff' };
      c.fillStyle = 'rgba(6,9,16,.35)'; c.fillRect(0, 0, W, H);
      const bx = 10, by = H - 86, bw = W - 20, bh = 78; c.fillStyle = 'rgba(10,16,30,.94)'; rr(c, bx, by, bw, bh, 10); c.fill(); c.strokeStyle = who.col; c.lineWidth = 1.5; c.stroke();
      c.save(); rr(c, bx + 10, by + 9, 60, 60, 8); c.clip(); c.fillStyle = '#1a2440'; c.fillRect(bx + 10, by + 9, 60, 60);
      if (!(who.face && faceImg(c, who.face, bx + 10, by + 9, 60, 60))) { c.fillStyle = who.face ? '#3a4a6a' : '#3a2a5a'; c.beginPath(); c.arc(bx + 40, by + 39, 20, 0, TAU); c.fill(); if (!who.face) { glow(c, bx + 40, by + 37, 16, 'rgba(200,140,255,.9)'); } }
      c.restore(); c.font = 'bold 12px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = who.col; c.fillText(l[0], bx + 80, by + 10);
      c.font = '13px sans-serif'; c.fillStyle = '#eef3fa'; wrap(c, l[1], bx + 80, by + 28, bw - 96, 17);
      if (Math.floor(T * 2) % 2) { c.font = '10px sans-serif'; c.fillStyle = '#9fb0c8'; c.textAlign = 'right'; c.fillText('눌러서 계속 ▸', bx + bw - 10, by + bh - 14); } }
    function wrap(c, t, x, y, mw, lh) { let line = ''; for (const ch of t) { if (c.measureText(line + ch).width > mw) { c.fillText(line, x, y); line = ch; y += lh; } else line += ch; } c.fillText(line, x, y); }
    function drawFx(c, S, dt) { for (const f of ui.fx) { f.t += dt; const k = f.t / f.life; if (k >= 1) continue; const x = f.abs ? f.x : f.x - (S.kind === 'run' ? S.cam : 0), y = f.y;
        if (f.k === 'text') { c.save(); c.globalAlpha = 1 - Math.max(0, k - .6) / .4; label(c, f.s, x, y - k * 16, 12, f.col); c.restore(); }
        else if (f.k === 'burst') { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + f.x, d = 6 + k * 26; c.fillStyle = f.gold ? `rgba(255,220,110,${1 - k})` : `rgba(255,190,120,${1 - k})`; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.4 * (1 - k) + .5, 0, TAU); c.fill(); } glow(c, x, y, 18 * (1 - k) + 4, 'rgba(255,230,160,.9)', 1 - k); }
        else if (f.k === 'spark') glow(c, x, y, 10 * (1 - k) + 2, 'rgba(140,240,255,1)', 1 - k);
        else if (f.k === 'ring') { c.strokeStyle = `rgba(160,230,255,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 6 + k * 20, 2 + k * 6, 0, 0, TAU); c.stroke(); }
        else if (f.k === 'cross') { c.strokeStyle = `rgba(255,80,80,${1 - k})`; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 12, y - 12); c.lineTo(x + 12, y + 12); c.moveTo(x + 12, y - 12); c.lineTo(x - 12, y + 12); c.stroke(); } }
      ui.fx = ui.fx.filter(f => f.t < f.life); }

    // ════════════ 사격장 ════════════
    function drawGallery(c, S, T, dt) { bgFill(c, S, .45); const th = THEME[S.sec.theme];
      // 사격선(바닥)
      c.fillStyle = 'rgba(10,12,20,.55)'; c.fillRect(0, 238, W, 32); c.fillStyle = '#ffd968'; c.fillRect(0, 238, W, 2);
      const order = SP.SLOTS.map((s, i) => i).sort((a, b) => SP.SLOTS[a][1] - SP.SLOTS[b][1]);
      for (const i of order) { const [sx, sy] = SP.SLOTS[i], t = S.tg.find(q => q.slot === i);
        if (t) target(c, t, T); crate(c, sx, sy, th); }
      // 견습 지휘관(왼쪽 아래): 숨쉬기 + 쏠 때 반동
      const sh = ui.shot; if (sh) sh.t += dt; const rec = sh && sh.t < .12 ? 1 - sh.t / .12 : 0, hh = 132, hx = 52, hy = 268;
      drawHero(c, 'hero_cadet', hx - rec * 3, hy, hh, { sy: 1 + .012 * Math.sin(T * 2.4), rot: -rec * .04 });
      if (sh && sh.t < .14) { const mz = MUZZLE.hero_cadet, w = heroW('hero_cadet', hh), mx = hx - w / 2 + mz[0] * w - rec * 3, my = hy - hh + mz[1] * hh, a = 1 - sh.t / .14;
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(140,230,255,${a})`; c.lineWidth = 3; c.beginPath(); c.moveTo(mx, my); c.lineTo(sh.x, sh.y); c.stroke(); c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 1; c.stroke(); c.restore();
        glow(c, mx, my, 12, 'rgba(160,240,255,1)', a); if (!sh.hit) glow(c, sh.x, sh.y, 8, 'rgba(160,240,255,.8)', a); }
      // 남은 시간·목표
      const tl = Math.max(0, S.left / S.sec.time); c.fillStyle = 'rgba(6,9,16,.6)'; rr(c, 150, 248, 260, 14, 7); c.fill(); c.fillStyle = tl < .25 ? '#ff7a6a' : '#7ad0ff'; rr(c, 152, 250, 256 * tl, 10, 5); c.fill();
      label(c, `⏱ ${Math.ceil(S.left)}초`, 140, 255, 11, '#fff', 'right'); label(c, `🎯 ${Math.min(S.hits, S.goal)} / ${S.goal}`, 420, 255, 12, '#b8ff9a', 'left'); }
    function crate(c, x, y, th) { const w = 66, h = 26, X = x - w / 2, Y = y; const g = c.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#8a6a42'); g.addColorStop(1, '#4a3420'); c.fillStyle = g; rr(c, X, Y, w, h, 3); c.fill();
      c.strokeStyle = '#2a1c10'; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = 'rgba(255,220,160,.25)'; c.beginPath(); c.moveTo(X + 3, Y + 2.5); c.lineTo(X + w - 3, Y + 2.5); c.stroke();
      c.fillStyle = '#9aa2ae'; c.fillRect(X + 6, Y, 4, h); c.fillRect(X + w - 10, Y, 4, h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X, Y + h - 4, w, 4); }
    function target(c, t, T) { const pop = Math.min(1, t.t / .14), out = t.hit ? Math.max(0, 1 - t.hit / .3) : Math.min(1, (t.life - t.t) / .15), up = 32 * Math.min(pop, out);
      const x = t.x, y = t.y - up + 18, r = 17;
      c.save(); c.beginPath(); c.rect(t.x0 - 70, t.y - 60, 140, 60); c.clip(); // 상자 위로만 보인다
      c.fillStyle = '#5a4a3a'; c.fillRect(x - 2, y, 4, 30); // 막대
      if (t.kind === 'ally') { c.fillStyle = '#1d4a8a'; c.beginPath(); c.arc(x, y - 4, r, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = '#9fd0ff'; c.stroke(); star(c, x, y - 4, 10, '#ffd968'); c.font = 'bold 7px sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('아군', x, y + 9); }
      else if (t.kind === 'gold') { const g = c.createRadialGradient(x - 4, y - 8, 2, x, y - 4, r); g.addColorStop(0, '#fff6c0'); g.addColorStop(1, '#c08a10'); c.fillStyle = g; c.beginPath(); c.arc(x, y - 4, r, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = '#6a4a00'; c.stroke(); glow(c, x, y - 4, 26, 'rgba(255,220,100,.7)', .6 + .3 * Math.sin(T * 8)); eye(c, x, y - 4, T, '#ff6a2a'); }
      else { const g = c.createRadialGradient(x - 4, y - 8, 2, x, y - 4, r); g.addColorStop(0, '#b8b4c4'); g.addColorStop(1, '#4a4658'); c.fillStyle = g; c.beginPath(); c.arc(x, y - 4, r, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = '#26222e'; c.stroke();
        c.strokeStyle = 'rgba(40,30,60,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y - 4, r * .65, 0, TAU); c.stroke(); eye(c, x, y - 4, T, '#c878ff'); }
      // 남은 시간 고리(얼마나 오래 머무는지 보이게)
      if (!t.hit && t.kind !== 'ally') { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 4, r + 3, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - t.t / t.life)); c.stroke(); }
      c.restore(); }
    function eye(c, x, y, T, col) { c.fillStyle = '#1a1424'; c.beginPath(); c.ellipse(x, y, 7, 4.6, 0, 0, TAU); c.fill(); glow(c, x, y, 9, col, .9); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + Math.sin(T * 3) * 1.5, y, 1.8, 0, TAU); c.fill(); }

    // ════════════ 장애물 달리기 ════════════
    function drawRun(c, S, T, dt) { const th = THEME[S.sec.theme], cam = S.cam, im = IMG(BG[S.sec.theme]);
      if (im) { const iw = im.naturalWidth, ih = im.naturalHeight, k = Math.max(W * 1.25 / iw, H / ih), sw = W / k, sh = H / k, pan = Math.min(1, S.p.x / S.len); c.drawImage(im, (iw - sw) * pan, (ih - sh) / 2, sw, sh, 0, 0, W, H); c.fillStyle = 'rgba(6,8,16,.25)'; c.fillRect(0, 0, W, H); } // 배경은 25% 넓게 잘라 코스를 지나는 만큼 천천히 옆으로 민다(이음매 없음)
      else bgFill(c, S, 0);
      // 땅(구덩이는 빈칸)
      const pits = S.ob.filter(o => o.k === 'pit' && o.x - cam < W + 20 && o.x + o.w - cam > -20);
      const g = c.createLinearGradient(0, GY, 0, H); g.addColorStop(0, th.ground); g.addColorStop(1, '#100c0a'); c.fillStyle = g; c.fillRect(0, GY, W, H - GY);
      c.fillStyle = th.top; c.fillRect(0, GY, W, 3); c.fillStyle = 'rgba(0,0,0,.18)'; for (let x = -((cam) % 32); x < W; x += 32) c.fillRect(x, GY + 8, 16, 3);
      const sky = S.sec.theme === 'sky'; for (const p of pits) { const x = p.x - cam; c.fillStyle = sky ? 'rgba(30,60,120,.85)' : '#05060a'; c.fillRect(x, GY, p.w, H - GY); if (!sky) { c.fillStyle = 'rgba(255,90,60,.25)'; c.fillRect(x, H - 6, p.w, 6); } c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x - 3, GY, 3, H - GY); c.fillRect(x + p.w, GY, 3, H - GY); }
      // 결승 깃발
      const fx2 = S.len - cam; if (fx2 < W + 40) { c.fillStyle = '#ddd'; c.fillRect(fx2, GY - 90, 3, 90); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#222'; c.fillRect(fx2 + 3 + i * 9, GY - 90 + j * 9 + Math.sin(T * 6 + i) * 1.5, 9, 9); } label(c, '도착', fx2 + 20, GY - 100, 11, '#b8ff9a'); }
      for (const o of S.ob) { if (o.dead || o.k === 'pit') continue; const x = o.x - cam; if (x > W + 30 || x + o.w < -30) continue;
        if (o.k === 'crate') crate2(c, x, GY - o.h, o.w, o.h); else if (o.k === 'tall') { for (let i = 0; i < 3; i++) crate2(c, x, GY - o.h + i * o.h / 3, o.w, o.h / 3); c.fillStyle = 'rgba(255,90,90,.9)'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('두 번!', x + o.w / 2, GY - o.h - 6); }
        else if (o.k === 'bug') bug(c, x, GY, o, T); }
      for (const gm of S.gems) { if (gm.got) continue; const x = gm.x - cam; if (x < -10 || x > W + 10) continue; const b = Math.sin(T * 5 + gm.id) * 1.5; glow(c, x, gm.y + b, 9, 'rgba(120,230,255,.8)', .7);
        c.fillStyle = '#bff4ff'; c.beginPath(); c.moveTo(x, gm.y + b - 6); c.lineTo(x + 4.5, gm.y + b); c.lineTo(x, gm.y + b + 6); c.lineTo(x - 4.5, gm.y + b); c.closePath(); c.fill(); c.strokeStyle = '#2a8ab0'; c.lineWidth = 1; c.stroke(); }
      // 주인공: 서기 그림을 달릴 때는 통통 튀고 앞으로 기울이고, 뛸 때는 늘이고, 내려올 때 눌린다
      const p = S.p, RUN = SP.RUN, px = p.x - cam + RUN.PW / 2, feet = p.y + RUN.PH, h = 54, flick = p.inv > 0 && Math.floor(T * 16) % 2;
      let rot = .06, sx = 1, sy = 1, bob = 0;
      if (p.ground) { const ph = T * 12; bob = -Math.abs(Math.sin(ph)) * 2.5; rot = .07 + Math.sin(ph) * .035; sy = 1 - Math.abs(Math.cos(ph)) * .03; if (Math.random() < .3) ui.fx.push({ k: 'spark', x: p.x + 2, y: GY - 2, t: .3, life: .5 }); }
      else { rot = p.vy < 0 ? .16 : .02; sy = p.vy < 0 ? 1.06 : .97; sx = p.vy < 0 ? .95 : 1.02; if (p.jumps === 2 && p.vy < 100) { glow(c, px - 8, feet - 26, 12, 'rgba(255,170,80,1)', .8); glow(c, px - 10, feet - 18, 7, 'rgba(255,240,180,1)', .8); } }
      if (!p.fall && p.ground) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(px, GY + 1, 12, 3, 0, 0, TAU); c.fill(); }
      else if (!p.fall && S.ob.every(o => o.k !== 'pit' || px < o.x - cam || px > o.x + o.w - cam)) { const k = Math.max(.3, 1 - (GY - feet) / 120); c.fillStyle = `rgba(0,0,0,${.3 * k})`; c.beginPath(); c.ellipse(px, GY + 1, 12 * k, 3 * k, 0, 0, TAU); c.fill(); }
      if (!flick) drawHero(c, 'hero_cadet', px, feet + 2 + bob, h, { rot, sx, sy });
      // 진행 막대
      const pr = Math.min(1, p.x / S.len); c.fillStyle = 'rgba(6,9,16,.6)'; rr(c, 120, 30, 240, 8, 4); c.fill(); c.fillStyle = '#b8ff9a'; rr(c, 121, 31, 238 * pr, 6, 3); c.fill(); c.save(); c.beginPath(); c.arc(120 + 240 * pr, 34, 7, 0, TAU); c.fillStyle = '#10283a'; c.fill(); c.clip(); faceImg(c, 'cadet', 113 + 240 * pr, 27, 14, 14); c.restore();
      label(c, `💎 ${S.score.good}/${S.score.total}`, 370, 34, 11, '#bff4ff', 'left');
      if (S.t < 4 && S.state === 'play') label(c, '화면을 톡! 누르면 점프', W / 2, 70, 15, '#fff'); }
    function crate2(c, x, y, w, h) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#a07a4a'); g.addColorStop(1, '#5a3e22'); c.fillStyle = g; c.fillRect(x, y, w, h); c.strokeStyle = '#2a1c10'; c.lineWidth = 1.5; c.strokeRect(x, y, w, h);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h); c.moveTo(x + w, y); c.lineTo(x, y + h); c.strokeStyle = 'rgba(42,28,16,.7)'; c.lineWidth = 1.2; c.stroke(); }
    function bug(c, x, gy, o, T) { const cxp = x + o.w / 2, wig = Math.sin(T * 18 + o.x0) * 1.5; c.strokeStyle = '#2a2236'; c.lineWidth = 1.5; for (const q of [-7, 0, 7]) { c.beginPath(); c.moveTo(cxp + q, gy - 6); c.lineTo(cxp + q - 3 + (q ? wig : -wig), gy); c.stroke(); }
      const g = c.createLinearGradient(0, gy - 16, 0, gy - 4); g.addColorStop(0, '#9a94aa'); g.addColorStop(1, '#3a3448'); c.fillStyle = g; c.beginPath(); c.ellipse(cxp, gy - 8, 12, 8, 0, Math.PI, TAU); c.fill(); c.fillRect(cxp - 12, gy - 8, 24, 3); c.strokeStyle = '#1a1424'; c.lineWidth = 1; c.stroke();
      glow(c, cxp - 9, gy - 8, 6, 'rgba(200,120,255,1)', .9); c.fillStyle = '#fff'; c.beginPath(); c.arc(cxp - 9, gy - 8, 1.4, 0, TAU); c.fill(); }

    // ════════════ 신호 기억 ════════════
    function drawMemo(c, S, T) { bgFill(c, S, .62);
      // 왼쪽: 견습 지휘관, 오른쪽: 미르 얼굴 + 안내
      drawHero(c, 'hero_cadet', 62, 266, 150, { sy: 1 + .012 * Math.sin(T * 2.4) });
      for (let i = 0; i < 4; i++) { const r = SP.padRect(i), P = SP.PADS[i], lit = S.lit === i, k = lit ? 1 : 0;
        c.save(); c.translate(r.x + r.w / 2, r.y + r.h / 2); c.scale(1 + k * .05, 1 + k * .05);
        c.fillStyle = lit ? P.col : 'rgba(20,26,40,.9)'; rr(c, -r.w / 2, -r.h / 2, r.w, r.h, 14); c.fill(); c.lineWidth = 3; c.strokeStyle = P.col; c.stroke();
        if (!lit) { c.globalAlpha = .35; c.fillStyle = P.col; rr(c, -r.w / 2 + 6, -r.h / 2 + 6, r.w - 12, r.h - 12, 10); c.fill(); c.globalAlpha = 1; }
        c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = lit ? '#fff' : P.col; c.fillText(P.mark, 0, 2); c.restore();
        if (lit) glow(c, r.x + r.w / 2, r.y + r.h / 2, 80, P.col, .55); }
      // 단계 점
      const n = S.lens.length; for (let i = 0; i < n; i++) { c.fillStyle = i < S.round ? '#b8ff9a' : i === S.round ? '#ffd968' : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(W / 2 - (n - 1) * 8 + i * 16, 32, 5, 0, TAU); c.fill(); }
      const len = S.lens[S.round] || 0, msg = S.ph === 'show' || S.ph === 'ready' ? '잘 봐요…' : S.ph === 'input' ? `따라 눌러요! ${S.idx} / ${len}` : S.ph === 'ok' ? '좋아요! 👍' : '앗, 다시 보여 줄게요';
      c.save(); rr(c, 362, 52, 110, 140, 10); c.fillStyle = 'rgba(10,16,30,.85)'; c.fill(); c.strokeStyle = '#9fe0ff'; c.lineWidth = 1.2; c.stroke(); c.restore();
      c.save(); rr(c, 387, 60, 60, 60, 8); c.clip(); c.fillStyle = '#1a2440'; c.fillRect(387, 60, 60, 60); faceImg(c, 'mir', 387, 60, 60, 60); c.restore();
      label(c, '기술병 미르', 417, 132, 10, '#9fe0ff'); c.font = 'bold 12px sans-serif'; c.fillStyle = S.ph === 'bad' ? '#ff9a8a' : S.ph === 'ok' ? '#b8ff9a' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'top'; wrapC(c, msg, 417, 148, 100, 15);
      const b = BTN.replay, can = S.ph === 'input' && S.replays > 0; c.globalAlpha = can ? 1 : .4; c.fillStyle = '#2a4a7a'; rr(c, b.x, b.y, b.w, b.h, 9); c.fill(); c.strokeStyle = '#9fe0ff'; c.stroke(); label(c, `👀 다시 보기 ${S.replays}`, b.x + b.w / 2, b.y + b.h / 2, 12, '#fff'); c.globalAlpha = 1; }
    function wrapC(c, t, x, y, mw, lh) { const words = t.split(' '); let line = ''; for (const w of words) { const s = line ? line + ' ' + w : w; if (c.measureText(s).width > mw && line) { c.fillText(line, x, y); line = w; y += lh; } else line = s; } c.fillText(line, x, y); }

    // ════════════ 미로 ════════════
    function mazeGeom(S) { const L = 116, top = 30, cs = Math.floor(Math.min((W - L - 8) / S.cols, (H - top - 6) / S.rows)); return { cs, x0: L + Math.floor((W - L - 4 - cs * S.cols) / 2), y0: top + Math.floor((H - top - 4 - cs * S.rows) / 2) }; }
    function mazeCellAt(S, q) { const g = mazeGeom(S), x = Math.floor((q.x - g.x0) / g.cs), y = Math.floor((q.y - g.y0) / g.cs); if (x < 0 || y < 0 || x >= S.cols || y >= S.rows) return null; return [x, y]; }
    function drawMaze(c, S, T, dt) { bgFill(c, S, .7); const th = THEME[S.sec.theme], g = mazeGeom(S), cs = g.cs, C = S.cols, cxy = m => [g.x0 + (m % C) * cs + cs / 2, g.y0 + ((m / C) | 0) * cs + cs / 2];
      // 바닥
      // 바닥·벽은 바뀌지 않으므로 한 번 그려 두고 붙인다(그리는 양 줄이기)
      if (!ui.mz || ui.mz.S !== S || ui.mz.k !== scale) { const k = scale, oc = document.createElement('canvas'); oc.width = Math.ceil(W * k); oc.height = Math.ceil(H * k); const o = oc.getContext('2d'); o.setTransform(k, 0, 0, k, 0, 0);
        o.fillStyle = 'rgba(0,0,0,.45)'; rr(o, g.x0 - 6, g.y0 - 6, cs * C + 12, cs * S.rows + 12, 8); o.fill();
        for (let m = 0; m < C * S.rows; m++) { const x = g.x0 + (m % C) * cs, y = g.y0 + ((m / C) | 0) * cs; o.fillStyle = ((m % C) + ((m / C) | 0)) % 2 ? th.floor : th.floor2; o.fillRect(x, y, cs, cs); }
        o.lineCap = 'round'; o.strokeStyle = th.wall2; o.lineWidth = Math.max(3, cs * .16) + 2; mazeWalls(o, S, g); o.strokeStyle = th.wall; o.lineWidth = Math.max(3, cs * .16); mazeWalls(o, S, g); ui.mz = { S, k, cv: oc }; }
      c.drawImage(ui.mz.cv, 0, 0, W, H);
      // 길 보기
      if (S.hint) { const a = Math.min(1, S.hint.t); S.hint.cells.forEach((m, i) => { const [x, y] = cxy(m); glow(c, x, y, cs * .5, 'rgba(120,255,160,1)', a * (.7 - i * .05) + .1 * Math.sin(T * 6 - i)); c.fillStyle = `rgba(200,255,210,${a})`; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); }); }
      // 출구·시작
      { const [x, y] = cxy(S.exit); glow(c, x, y, cs * .8, 'rgba(120,255,140,.9)', .5 + .2 * Math.sin(T * 3)); c.fillStyle = '#ddd'; c.fillRect(x - cs * .2, y - cs * .38, 2, cs * .7); c.fillStyle = '#4ad86a'; c.beginPath(); c.moveTo(x - cs * .2 + 2, y - cs * .38); c.lineTo(x + cs * .3, y - cs * .25 + Math.sin(T * 5)); c.lineTo(x - cs * .2 + 2, y - cs * .1); c.fill(); }
      { const [x, y] = cxy(S.start); c.strokeStyle = 'rgba(160,220,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, cs * .32, 0, TAU); c.stroke(); }
      for (const q of S.orbs) if (!q.got) { const [x, y] = cxy(q.cell); c.fillStyle = 'rgba(255,220,110,.22)'; c.beginPath(); c.arc(x, y, cs * .24, 0, TAU); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(x, y + Math.sin(T * 4 + q.cell) * 1, cs * .1, 0, TAU); c.fill(); }
      for (const q of S.keys) if (!q.got) { const [x, y] = cxy(q.cell); keyIcon(c, x, y + Math.sin(T * 4) * 1.2, cs * .36, SP.DOOR_COL[q.col]); glow(c, x, y, cs * .5, SP.DOOR_COL[q.col], .35); }
      for (const l of S.lasers) laser(c, S, l, cxy(l.cell), cs, T);
      for (const d of S.doors) door(c, d, cxy(d.cell), cs, T);
      for (const q of S.cages) if (!q.got) { const [x, y] = cxy(q.cell); friend(c, x, y + cs * .3, cs * .62, T + q.cell); cageBars(c, x, y, cs); if (Math.floor(T * 1.5 + q.cell) % 3 === 0) label(c, '도와줘요!', x, y - cs * .55, 8, '#ffe07a'); }
      // 구한 동료가 뒤를 따라온다
      const got = S.cages.filter(q => q.got).length, hist = S.hist; for (let i = got; i >= 1; i--) { const m = hist[Math.max(0, hist.length - 1 - i)]; const [x, y] = cxy(m); friend(c, x, y + cs * .38, cs * .6, T + i * 2); }
      // 주인공: 칸 사이를 폴짝 건너간다
      const k = Math.min(1, S.moveT / .14), [ax, ay] = cxy(S.prevc), [bx, by] = cxy(S.pc), px = ax + (bx - ax) * k, py = ay + (by - ay) * k - Math.sin(k * Math.PI) * cs * .3, flip = bx < ax;
      if (S.prevc !== S.pc || k < 1) {} ui.flipM = ax === bx ? ui.flipM : flip;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(px, by + cs * .38, cs * .28, cs * .09, 0, 0, TAU); c.fill();
      drawHero(c, 'hero_cadet', px, py + cs * .42, cs * 1.3, { flip: ui.flipM, sy: 1 + (k < 1 ? .06 * Math.sin(k * Math.PI) : .015 * Math.sin(T * 3)), rot: k < 1 ? (ui.flipM ? -.1 : .1) * Math.sin(k * Math.PI) : 0 });
      // 왼쪽 판: 열쇠, 동료, 단추
      c.fillStyle = 'rgba(8,12,24,.82)'; rr(c, 4, 30, 108, 236, 10); c.fill();
      c.save(); rr(c, 10, 36, 96, 74, 8); c.clip(); c.fillStyle = '#16203a'; c.fillRect(10, 36, 96, 74); drawHero(c, 'hero_cadet', 58, 160, 150, {}); c.restore();
      label(c, `${S.C.friend} ${S.score.cages}/3`, 58, 122, 11, '#ffe07a'); for (let i = 0; i < 3; i++) friend(c, 32 + i * 26, 152, 20, i < S.score.cages ? T + i : 0, i >= S.score.cages);
      S.keys.forEach((q, i) => { keyIcon(c, 30 + i * 30, 172, 10, q.got ? SP.DOOR_COL[q.col] : 'rgba(255,255,255,.15)'); });
      const hb = BTN.hint; c.globalAlpha = S.hintN > 0 ? 1 : .4; c.fillStyle = '#1e5a3a'; rr(c, hb.x, hb.y, hb.w, hb.h, 8); c.fill(); c.strokeStyle = '#8affb0'; c.lineWidth = 1.2; c.stroke(); label(c, `🧭 길 보기 ${S.hintN}`, hb.x + hb.w / 2, hb.y + hb.h / 2, 11, '#fff'); c.globalAlpha = 1;
      if (S.atExit) { const lb = BTN.leave; c.fillStyle = '#7a4a1a'; rr(c, lb.x, lb.y, lb.w, lb.h, 8); c.fill(); c.strokeStyle = '#ffd968'; c.stroke(); label(c, '🚪 나가기', lb.x + lb.w / 2, lb.y + lb.h / 2, 12, '#fff');
        label(c, `아직 ${S.C.friend} ${3 - S.score.cages}명이 남았어요`, W / 2 + 58, H - 12, 11, '#ffe07a'); }
      else label(c, '내 칸을 누르면 기다리기', 58, 248, 8.5, '#9fb0c8');
      if (S.turn === 0 && S.state === 'play') label(c, '가고 싶은 칸을 톡! 누르세요', W / 2 + 58, H - 12, 12, '#fff'); }
    function mazeWalls(c, S, g) { const cs = g.cs, C = S.cols; c.beginPath();
      for (let m = 0; m < C * S.rows; m++) { const x = g.x0 + (m % C) * cs, y = g.y0 + ((m / C) | 0) * cs, o = S.open[m];
        if (!(o & 1)) { c.moveTo(x, y); c.lineTo(x + cs, y); } if (!(o & 8)) { c.moveTo(x, y); c.lineTo(x, y + cs); }
        if ((m % C) === C - 1 && !(o & 2)) { c.moveTo(x + cs, y); c.lineTo(x + cs, y + cs); } if (((m / C) | 0) === S.rows - 1 && !(o & 4)) { c.moveTo(x, y + cs); c.lineTo(x + cs, y + cs); } }
      c.stroke(); }
    function keyIcon(c, x, y, s, col) { c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1.5, s * .22); c.beginPath(); c.arc(-s * .35, 0, s * .32, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(-s * .03, 0); c.lineTo(s * .6, 0); c.moveTo(s * .4, 0); c.lineTo(s * .4, s * .3); c.moveTo(s * .58, 0); c.lineTo(s * .58, s * .26); c.stroke(); c.restore(); }
    function door(c, d, [x, y], cs, T) { const col = SP.DOOR_COL[d.col], h = cs * .46; c.save();
      if (d.open) { c.globalAlpha = .35; c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(x - h, y - h, h * 2, h * 2); c.restore(); return; }
      c.fillStyle = 'rgba(10,10,16,.7)'; c.fillRect(x - h, y - h, h * 2, h * 2); c.strokeStyle = col; c.lineWidth = 2.4; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * h * .6, y - h); c.lineTo(x + i * h * .6, y + h); c.stroke(); } c.strokeRect(x - h, y - h, h * 2, h * 2);
      c.fillStyle = col; rr(c, x - h * .38, y - h * .1, h * .76, h * .6, 2); c.fill(); c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y - h * .1, h * .26, Math.PI, TAU); c.stroke(); glow(c, x, y, cs * .6, col, .25 + .1 * Math.sin(T * 4)); c.restore(); }
    function laser(c, S, l, [x, y], cs, T) { const on = SP.laserOn(S, l, S.turn), h = cs * .5; let left = 0; for (let k = 1; k <= l.on + l.off; k++) if (SP.laserOn(S, l, S.turn + k) !== on) { left = k; break; }
      // 위아래(또는 좌우) 벽 쪽에 장치
      const vert = !(S.open[l.cell] & 1) || !(S.open[l.cell] & 4) ? false : true, horiz = (S.open[l.cell] & 8) && (S.open[l.cell] & 2); const across = horiz ? 'v' : vert ? 'h' : 'v';
      c.fillStyle = '#3a3a4a'; if (across === 'v') { c.fillRect(x - 4, y - h, 8, 4); c.fillRect(x - 4, y + h - 4, 8, 4); } else { c.fillRect(x - h, y - 4, 4, 8); c.fillRect(x + h - 4, y - 4, 4, 8); }
      if (on) { c.save(); c.globalCompositeOperation = 'lighter'; const w = 3 + Math.sin(T * 30) * .8; c.fillStyle = 'rgba(255,60,60,.9)'; if (across === 'v') c.fillRect(x - w / 2, y - h, w, h * 2); else c.fillRect(x - h, y - w / 2, h * 2, w); c.restore(); glow(c, x, y, cs * .6, 'rgba(255,60,60,1)', .5); }
      else { c.strokeStyle = 'rgba(255,120,120,.35)'; c.setLineDash([2, 3]); c.lineWidth = 1; c.beginPath(); if (across === 'v') { c.moveTo(x, y - h); c.lineTo(x, y + h); } else { c.moveTo(x - h, y); c.lineTo(x + h, y); } c.stroke(); c.setLineDash([]); }
      // 몇 걸음 뒤에 바뀌는지 점으로
      for (let i = 0; i < left; i++) { c.fillStyle = on ? '#ff7a6a' : '#8affb0'; c.beginPath(); c.arc(x - (left - 1) * 3 + i * 6, y + h - 7, 2, 0, TAU); c.fill(); } }
    function cageBars(c, x, y, cs) { const h = cs * .42; c.strokeStyle = '#a88ad8'; c.lineWidth = 1.6; for (let i = 0; i <= 4; i++) { const xx = x - h + i * h / 2; c.beginPath(); c.moveTo(xx, y - h); c.lineTo(xx, y + h); c.stroke(); } c.fillStyle = '#5a3a8a'; c.fillRect(x - h - 1, y - h - 2, h * 2 + 2, 3); c.fillRect(x - h - 1, y + h - 1, h * 2 + 2, 3); }
    // 갇힌 동료(광부·기관사·정찰병): 노란 안전모와 작업복
    function friend(c, x, feet, s, T, ghost) { const b = T ? Math.sin(T * 5) * s * .03 : 0; c.save(); c.translate(x, feet); if (ghost) c.globalAlpha = .25;
      c.fillStyle = '#2a3446'; c.fillRect(-s * .13, -s * .3, s * .1, s * .3); c.fillRect(s * .03, -s * .3, s * .1, s * .3);
      c.fillStyle = '#e8a83a'; rr(c, -s * .2, -s * .62 + b, s * .4, s * .36, s * .06); c.fill(); c.fillStyle = '#f5d8b0'; c.beginPath(); c.arc(0, -s * .74 + b, s * .14, 0, TAU); c.fill();
      c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(0, -s * .78 + b, s * .16, Math.PI, TAU); c.fill(); c.fillRect(-s * .2, -s * .79 + b, s * .4, s * .04); c.restore(); }

    return { open: () => { if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low()); menu(); }, close, live: () => !!(ui.G && ['play', 'say', 'pause', 'done'].includes(ui.G.state)), track: () => (ui.G ? (ui.G.kind === 'maze' && ui.G.o.ch === 2 ? 'boss' : 'adventure') : 'pioneers'), shown: () => !root.hidden, stop: () => { if (!root.hidden) close(); },
      dbg: { ui, sec: (ch, sec) => { if (!ui.run) startChapter(ch); ui.run.ch = ch; ui.run.sec = sec; newSection(); } } }; // dbg: 화면 확인용
  };
})();
