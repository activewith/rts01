// special.js(화면) — 특별 작전 「빛의 원정」 메뉴·그리기·입력. 계산은 src/engine/special.js(RTS.SP).
// app.js가 RTS.SpecialUI(host, api)로 만든다. api: { get(k), set(k,v), rank(), gate(go), count(), learn(o), learnOn(), sfx(k), tone(f,dur), music(), unlock(), low(), dev(), onClose() }
// 조작: 화면 아무 곳이나 누른 채 끌면(떠 있는 조이스틱) 그쪽으로 움직인다. 총은 저절로 쏜다. 키보드: 방향키·WASD, P·Esc 멈춤, 1~3 카드.
// 땅은 뒤쪽 캔버스(CSS로 옮김)에 크게 그려 두고 화면 끝에 닿을 때만 다시 그린다. 적·장애물 그림은 한 번 그려 두고 붙인다(태블릿 부담 줄이기).
// 철갑회 원정(2026-12-13): 견습 기사·봇 동료·녹슨 적은 본편 유닛 그림(RTS.art.units)을 빌려 그린다(아이가 본편 유닛을 알아보게). 보스·송전탑·빔은 코드 그림.
// 그림 파일(art/sp, 있으면 씀): hero_cadet(서기), hero_cadet_run(달리며 쏘기 여러 칸, meta.frames), hero_cadet_runshot(달리며 쏘기 한 장), comp_rifle·comp_gren·comp_medic·comp_tank·comp_gunship(동료). 없으면 코드 그림.
(function () {
  const SP = RTS.SP, TAU = Math.PI * 2, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? a : b); }; // 받침에 맞춘 조사
  const FAC = [{ id: 'pioneers', name: '개척단', open: true }, { id: 'ironclad', name: '철갑회', open: true }, { id: 'swarm', name: '포자군락', open: true }];
  const INTRO = { pioneers: ['첫 빛의 차원문으로 회색 대지에 돌아온 개척단. 잿빛 심장은 멈췄지만, 곳곳에 아직 잿빛 잔재가 남아 기계와 짐승을 홀리고 있다.',
    '본부는 특별 작전대를 꾸렸다. 이번에는 견습 지휘관이 화면 밖에서 지휘하지 않고 직접 나가 싸운다. 갇힌 동료를 구해 함께 싸우고, 지역의 잿빛 우두머리를 쓰러뜨려라.',
    '장마다 원정을 마치면 「빛의 훈장」. 개척단 세 장을 모두 마치면 개척단 특별 훈장이 주어진다.'],
    ironclad: ['회색 대지로 돌아온 지휘관 벨카에게 철갑회 본거지가 아무 응답도 하지 않는다. 철갑회를 처음 만든 공장의 연산핵 「모루」에는 기계들이 서로 지키는 규약 — 인사·차례·감사 — 이 새겨져 있다.',
      '잿빛 잔재가 그 규약을 갉아먹자, 기계들은 인사도 차례도 없이 서로 다투기 시작했다. 견습 지휘관은 빛의 감응 신호로 원격 기체 「견습 기사」에 접속해 직접 나간다.',
      '녹슨 동료에게 다가가 인사 신호로 깨우고, 잃어버린 규약 조각을 하나씩 되찾아라. 철갑회 세 장을 모두 마치면 철갑회 특별 훈장이 주어진다.'],
    swarm: ['회색 대지로 돌아온 여왕 세라는 포자 숲이 조용한 것을 알아챘다. 숲 한가운데 양분 샘이 잿빛 덩굴에 막히자, 굶주린 벌레들이 서로 빼앗고 화를 내며 약한 아기들을 내몰고 있었다.',
      '견습 지휘관은 세라의 노래를 타고 작은 포자 생명체 「견습 감응체」와 이어진다. 잿빛 고치에 갇힌 동료를 안아서 깨우고, 화가 난 친구를 노래로 달래고, 쫓기는 아기를 지켜라.',
      '포자군락 세 장을 모두 마치면 포자군락 특별 훈장이 주어진다.'] };
  const SPEAK = { '교관 한별': { face: 'hero_hanbyeol', col: '#ffd968' }, '기술병 미르': { face: 'face_mir', col: '#9fe0ff' }, '견습 지휘관': { face: 'hero_cadet', col: '#b8ff9a' }, '잿빛 목소리': { face: null, col: '#c8a8ff' },
    '지휘관 벨카': { face: 'hero_belka', art: 'hero_i', col: '#7fe4ff' }, '정비봇 너트': { art: 'bot', tint: 2, col: '#ffb070' }, '연산핵 모루': { art: 'anvil', col: '#c8a8ff' },
    '여왕 세라': { face: 'hero_sera', art: 'hero_s', fac: 'swarm', col: '#e8b8ff' }, '양육충 보미': { art: 'nurse', fac: 'swarm', col: '#ffb0e0' }, '잿빛 어미벌레': { art: 'brood', col: '#c8a8ff' } };
  // 진영별 메뉴 인물·문구
  const FACUI = { pioneers: { me: ['hero_cadet', '나', '견습 지휘관'], mentor: ['hero_hanbyeol', '교관', '대장 한별', '개척단 대장. 무전으로 견습 지휘관을 이끈다.'], go: '잿빛 잔재가 몰려온다! 버텨라, 견습 지휘관!',
      help: '조작: 화면을 누른 채 끌면 그쪽으로 움직여요(손가락 하나). 총은 저절로 쏴요. 빛 조각을 모으면 카드 하나를 골라요. 갇힌 동료 옆에 잠깐 서 있으면 구출! PC: 방향키·WASD, P 멈춤, 카드는 1~3.' },
    ironclad: { me: ['hero_ironcadet', '나', '견습 기사(원격 기체)'], mentor: ['hero_belka', '지휘관', '지휘관 벨카', '철갑회 지휘관. 감응 신호로 견습 기사를 이끈다. 정비봇 너트가 돕는다.'], go: '규약을 잃은 기계들이 몰려온다! 버텨라, 견습 기사!',
      help: '조작: 화면을 누른 채 끌면 움직여요. 레이저는 저절로 쏴요. 녹슨 동료 옆에 잠깐 서 있으면 인사 신호로 깨워요. 칼날봇 둘 + 사수봇 하나가 모이면 합체 카드! 2장 송전탑은 1·2·3번 차례대로. PC: 방향키·WASD, P 멈춤, 카드는 1~3.' },
    swarm: { me: ['hero_sporecadet', '나', '견습 감응체'], mentor: ['hero_sera', '여왕', '여왕 세라', '포자군락의 여왕. 노래로 견습 감응체를 이끈다. 양육충 보미가 돕는다.'], go: '잿빛에 물든 벌레들이 몰려온다! 버텨라, 견습 감응체!',
      help: '조작: 화면을 누른 채 끌면 움직여요. 포자 침은 저절로 나가요. 잿빛 고치 옆에 잠깐 서 있으면 동료를 깨워요. 갈퀴충 둘 + 산탄충 하나면 합체 카드! 2장은 노래 꽃 옆에 서서 두꺼비를 진정시키고, 3장은 쫓기는 아기 벌레를 구해요. PC: 방향키·WASD, P 멈춤, 카드는 1~3.' } };
  // 그림 파일이 아직 없을 때 대신 쓰는 본편 유닛 그림(제미나이 그림을 넣으면 파일이 이긴다)
  const ART_FALLBACK = { hero_ironcadet: '@cadet_i', hero_belka: '@hero_i', hero_sporecadet: '@cadet_s', hero_sera: '@hero_s' };
  const ASH = { main: '#9a92a8', dark: '#3e3848', light: '#d0c8dc' }; // 잿빛에 물든 벌레 색
  // 진영별 주인공 그림 파일: 서기 · 달리기 여러 칸 · 달리기 한 장(개척단만)
  const HERO_IMG = { pioneers: ['hero_cadet', 'hero_cadet_run', 'hero_cadet_runshot'], ironclad: ['hero_ironcadet', 'hero_ironcadet_run', null], swarm: ['hero_sporecadet', 'hero_sporecadet_run', null] };
  const RUST = { main: '#a0704a', dark: '#4a3020', light: '#d8b090' }; // 녹슨(홀린) 기계 색
  // 지역별 색: 땅·벽·장식
  const THEME = {
    mine: { base: '#2c2634', blotA: '70,58,84', blotB: '18,14,24', slab: '90,80,104', moss: '120,70,160', mossDot: 'rgba(210,150,255,.7)', vein: [190, 120, 255], wallTop: ['#8e82a2', '#5e5272'], wallFront: ['#4a4058', '#2a2434'], brace: '#6a4a2a', rock: ['#8a7e96', '#544a62', '#2e2838'], pebble: ['#5a5066', '#4a4256'] },
    scrap: { base: '#33302c', blotA: '120,96,70', blotB: '20,16,12', slab: '120,110,96', moss: '150,90,50', mossDot: 'rgba(255,160,90,.6)', vein: [255, 130, 80], wallTop: ['#9a948a', '#5e5a52'], wallFront: ['#4e4a44', '#2a2824'], brace: '#a0603a', rock: ['#8a8278', '#5a544c', '#2e2a26'], pebble: ['#6a6258', '#4e4840'], rails: true, crate: ['#8a5a3a', '#4a2e1e', '#c08a5a', '#a06a40', '#3a2010'] },
    frost: { base: '#3a4a5a', blotA: '200,230,255', blotB: '30,40,60', slab: '190,220,240', moss: '160,200,255', mossDot: 'rgba(230,250,255,.8)', vein: [140, 220, 255], wallTop: ['#e8f4ff', '#9ab8d0'], wallFront: ['#6a88a8', '#3a5068'], brace: '#7aa0c0', rock: ['#d0e4f4', '#8aa4bc', '#4a6078'], pebble: ['#a8c0d4', '#7890a8'], snow: true, crate: ['#8ab8d8', '#3a6a90', '#e0f4ff', '#a8d4f0', '#2a5070'] },
    citadel: { base: '#26262e', blotA: '90,90,110', blotB: '10,10,16', slab: '120,120,140', moss: '255,120,80', mossDot: 'rgba(255,170,120,.7)', vein: [255, 140, 90], wallTop: ['#a8a8b8', '#686878'], wallFront: ['#48485a', '#26262e'], brace: '#ff7350', rock: ['#9a9aaa', '#5a5a6a', '#2a2a34'], pebble: ['#4a4a58', '#3a3a46'], tiles: true, pillar: ['#4a4a5a', '#8a8a9a', '#ff9a6a'] },
    forest: { base: '#2a2238', blotA: '120,80,150', blotB: '14,10,22', slab: '110,90,130', moss: '170,90,210', mossDot: 'rgba(240,170,255,.8)', vein: [220, 140, 255], wallTop: ['#7a6a8a', '#4a3e58'], wallFront: ['#3e3448', '#221c2a'], brace: '#6a4a7a', rock: ['#8a7a9a', '#584a68', '#2e2638'], pebble: ['#5a4e6a', '#463c56'], shroom: true },
    bog: { base: '#3a2226', blotA: '150,70,70', blotB: '24,10,12', slab: '140,90,90', moss: '200,90,120', mossDot: 'rgba(255,160,200,.7)', vein: [255, 120, 150], wallTop: ['#8a6a6a', '#5a3e40'], wallFront: ['#4a3032', '#2a1a1c'], brace: '#7a4a3a', rock: ['#9a7a78', '#64484a', '#341e20'], pebble: ['#6a4a4a', '#543a3a'], puddles: true, shroom: true },
    hive: { base: '#2c2430', blotA: '140,110,90', blotB: '16,12,16', slab: '150,120,100', moss: '200,120,220', mossDot: 'rgba(240,180,255,.8)', vein: [230, 150, 255], wallTop: ['#a08a78', '#6a5848'], wallFront: ['#4e4036', '#2c241e'], brace: '#c890ff', rock: ['#a0907e', '#6a5c4e', '#382e26'], pebble: ['#5e5048', '#4a3e38'], tiles: true, pillar: ['#5a4a40', '#9a8270', '#e0a8ff'], shroom: true },
    canyon: { base: '#4a3226', blotA: '150,100,60', blotB: '40,22,14', slab: '170,120,80', moss: '120,70,160', mossDot: 'rgba(210,150,255,.6)', vein: [255, 150, 90], wallTop: ['#d8a06a', '#a06a3e'], wallFront: ['#7a4a2a', '#4a2a16'], brace: '#5a3a1e', rock: ['#c89060', '#8a5a36', '#4a2c18'], pebble: ['#8a6040', '#6a4a30'], rails: true },
    fortress: { base: '#1e1c34', blotA: '80,70,140', blotB: '10,8,24', slab: '110,100,170', moss: '140,80,200', mossDot: 'rgba(220,170,255,.8)', vein: [200, 140, 255], wallTop: ['#9a8ad0', '#5a4a90'], wallFront: ['#3e3268', '#221a40'], brace: '#c8a040', rock: ['#9a90c0', '#5a5084', '#2a2448'], pebble: ['#4a4470', '#3a3460'], tiles: true } };
  const IMG = n => (RTS.SP_IMG ? RTS.SP_IMG.get(n) : null);
  const META = n => (RTS.SP_IMG && RTS.SP_IMG.meta ? RTS.SP_IMG.meta(n) : null) || {};
  const imgSrc = n => { const m = RTS.SP_ART_FILES && RTS.SP_ART_FILES[n]; return m ? (RTS.ART_BASE || RTS.VOICE_BASE || '') + (m.s || m.f) : ''; };

  RTS.SpecialUI = function (host, api) {
    const root = document.createElement('div'); root.className = 'sp-root'; root.hidden = true; host.appendChild(root);
    const ui = { S: null, raf: 0, run: null, msgs: [], fx: [] };
    // 저장: 'special'(프로필 목록에 든 키). v3 = 빛의 원정. 예전 기록은 광석만 남긴다
    const load = () => { let p; try { p = JSON.parse(api.get('special') || 'null'); } catch (e) {} p = p || {}; if (p.v !== 3) p = { v: 3, ore: p.ore || 0 }; p.up = p.up || {}; p.ch = p.ch || {}; p.level = p.level || 'normal'; p.fac = p.fac || 'pioneers'; return p; };
    const save = p => api.set('special', JSON.stringify(Object.assign(p, { v: 3 })));
    const opts = p => ({ rank: api.rank(), badge: SP.badgeOf(p, p.fac) });
    const passed = {};
    // 본편 유닛 그림 빌려 그리기(위에서 본 그림, 0도 = 오른쪽을 봄)
    const CADET_P = { main: '#3affd0', dark: '#145a50', light: '#c0fff0' };
    function drawArt(c, name, P, t, tint, moving, fac) { const U = RTS.art && RTS.art.units, fn = U && U[name]; if (!fn) return false; fac = fac || 'ironclad';
      try { fn(c, P, { t: t || 0, faction: fac, tint, moving: !!moving, m: RTS.MAT && RTS.MAT[fac], facing: 0 }); } catch (e) { return false; } return true; }
    const artUrls = {};
    function artURL(n) { if (artUrls[n] !== undefined) return artUrls[n]; let url = ''; try { const oc = document.createElement('canvas'); oc.width = oc.height = 112; const c = oc.getContext('2d'); c.translate(56, 60); c.rotate(-Math.PI / 2);
        const ok = n === '@hero_i' ? (c.scale(2.1, 2.1), drawArt(c, 'hero_i', RTS.TEAM[1], 0)) : n === '@hero_s' ? (c.scale(2.1, 2.1), drawArt(c, 'hero_s', RTS.TEAM[3], 0, 0, false, 'swarm'))
          : n === '@cadet_s' ? (c.scale(3.4, 3.4), drawArt(c, 'claw', RTS.TEAM[3], 0, 0, false, 'swarm')) : (c.scale(3.2, 3.2), drawArt(c, 'bot', CADET_P, 0, 1)); if (ok) url = oc.toDataURL(); } catch (e) {}
      return (artUrls[n] = url); }

    // ════════════ 메뉴 ════════════
    // 판을 하는 동안만 뒤의 첫 화면(반짝이 애니메이션 등)을 숨겨 그리는 부담을 없앤다. 메뉴에서는 끈다(학습 문제·놀이 시간 창이 그 뒤에 뜰 수 있으므로)
    const busy = on => { try { document.body.classList.toggle('sp-busy', on); } catch (e) {} };
    function menu(msg) { stopGame(); busy(false); const p = load(), st = SP.stats(p.up, opts(p)), chs = SP.CHAPTERS[p.fac] || [], badge = SP.badgeOf(p, p.fac), rk = api.rank();
      root.hidden = false; root.className = 'sp-root sp-menu' + (api.low() ? ' low' : '');
      const src = n => n[0] === '@' ? artURL(n) : imgSrc(n) || (ART_FALLBACK[n] ? artURL(ART_FALLBACK[n]) : ''), FU = FACUI[p.fac] || FACUI.pioneers, BI = SP.badgeInfo(p.fac);
      const hero = (n, role, name, line) => `<div class="sp-hero"><div class="sp-hpic">${src(n) ? `<img src="${esc(src(n))}" alt="${esc(name)}" draggable="false">` : '<span class="sp-noimg">🪖</span>'}</div><div class="sp-hinfo"><span class="sp-role">${esc(role)}</span><b>${esc(name)}</b><small>${esc(line)}</small></div></div>`;
      const chRow = (c, i) => { const open = SP.chOpen(p, p.fac, i) || api.dev(), d = p.ch[c.id] || {}, m = new Set(d.medals || []);
        return `<div class="sp-ch${open ? '' : ' lock'}"><div class="sp-cht"><b>${esc(c.title)}</b><span class="sp-med">${SP.MEDALS.map(x => `<i class="${m.has(x.id) ? 'on' : ''}" title="${esc(x.name)}: ${esc(x.text)}">${x.icon}</i>`).join('')}</span></div>
          <p>${open ? esc(c.blurb) : '앞 장의 보스를 쓰러뜨리면 열립니다'}</p><p class="sp-secs">보스 ${esc(SP.FOES[c.boss].name)} · ${Math.floor(c.bossAt / 60)}분${c.bossAt % 60 ? ' ' + (c.bossAt % 60) + '초' : ''} 뒤 · ${p.fac === 'ironclad' ? '깨울 동료' : '구출할 동료'} ${c.cages.map(k => SP.COMPS[k].icon).join('')}${d.best ? ` · 최고 처치 ${d.best}` : ''}</p>
          ${open ? `<button class="k-primary" data-go="${i}">출격 ▸</button>` : ''}</div>`; };
      const upRow = u => { const lv = p.up[u.id] || 0, cost = SP.upCost(lv), max = lv >= u.max;
        return `<div class="sp-up"><b>${u.icon} ${esc(u.name)}</b><span class="sp-pips">${Array.from({ length: u.max }, (_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</span><small>${max ? '최고 단계' : esc(u.text[lv])}</small><button data-up="${u.id}" ${max || p.ore < cost ? 'disabled' : ''}>${max ? '완료' : '◆ ' + cost}</button></div>`; };
      root.innerHTML = `<div class="sp-wrap"><div class="sp-head"><button id="sp-back">← 첫 화면</button><div><span class="sp-kick">SPECIAL OPERATION</span><h1>특별 작전 「빛의 원정」</h1></div><span class="sp-ore">◆ 광석 ${p.ore}</span></div>
        ${msg ? `<p class="sp-msg">${msg}</p>` : ''}
        <details class="sp-story"${Object.keys(p.ch).length ? '' : ' open'}><summary>이야기</summary>${(INTRO[p.fac] || INTRO.pioneers).map(t => `<p>${esc(t)}</p>`).join('')}</details>
        <div class="sp-tabs">${FAC.map(f => `<button class="${f.id === p.fac ? 'on' : ''}" data-fac="${f.id}" ${f.open ? '' : 'disabled'}>${esc(f.name)}${f.open ? (SP.badgeOf(p, f.id) ? ' ✦' : '') : ' 🔒 곧 열림'}</button>`).join('')}</div>
        <div class="sp-heroes">${hero(FU.me[0], FU.me[1], FU.me[2], `하트 ${st.hearts}${st.pow > 1 ? ` · 공격 +${Math.round((st.pow - 1) * 100)}%` : ''}${st.rerolls ? ` · 카드 다시 뽑기 ${st.rerolls}번` : ''}${rk >= 2 ? ` · 빛 계급 보너스 하트 +${(rk >= 2 ? 1 : 0) + (rk >= 4 ? 1 : 0)}` : ''}${badge ? ' · ✦ ' + BI.name : ''}`)}
          ${hero(FU.mentor[0], FU.mentor[1], FU.mentor[2], FU.mentor[3])}</div>
        <h3>원정 장비 강화</h3><div class="sp-ups">${SP.UPS.map(upRow).join('')}</div>
        <h3>원정</h3><p class="sp-small">장이 갈수록 벽이 촘촘해지고(금 간 💥 장벽은 부술 수 있어요), 1분 반부터 <b>잿빛 물결</b>이 에워싸고, 보스가 나오면 <b>잿빛 결계</b>에 갇혀요. 막히면 장비를 강화해서 다시! 무기 5단계 + 짝 강화가 모이면 <b>★ 진화</b>.</p><div class="sp-lv">난이도 ${Object.keys(SP.LEVELS).map(k => `<button class="${k === p.level ? 'on' : ''}" data-lv="${k}">${SP.LEVELS[k].name}</button>`).join('')}</div>
        <div class="sp-chs">${chs.map(chRow).join('')}</div>
        ${api.dev() ? `<div class="sp-dev"><b>🛠 개발자 도구</b><button data-dev="ore">◆ 광석 +5000</button><button data-dev="max">강화 모두 최고</button><button data-dev="badge">특별 훈장 받기(세 장 완료 처리)</button><button data-dev="reset">특별 작전 기록 지우기</button>
          ${chs.map((c, i) => `<button data-devboss="${i}">${i + 1}장 보스 바로(무기 3단계)</button>`).join('')}</div>` : ''}
        <p class="sp-help">${esc(FU.help)}</p></div>`;
      root.querySelector('#sp-back').onclick = () => close();
      root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { const q = load(); q.level = b.dataset.lv; save(q); menu(); });
      root.querySelectorAll('[data-fac]').forEach(b => b.onclick = () => { const q = load(); q.fac = b.dataset.fac; save(q); menu(); });
      root.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { api.unlock(); const q = load(), lv = q.up[b.dataset.up] || 0, cost = SP.upCost(lv); if (q.ore < cost) return; q.ore -= cost; q.up[b.dataset.up] = lv + 1; save(q); api.sfx('research'); menu(); });
      root.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => { const q = load(), k = b.dataset.dev;
        if (k === 'ore') q.ore += 5000; else if (k === 'max') { q.up = {}; for (const u of SP.UPS) q.up[u.id] = u.max; }
        else if (k === 'badge') { for (const c of SP.CHAPTERS[q.fac] || []) q.ch[c.id] = { medals: [...new Set(((q.ch[c.id] || {}).medals || []).concat('clear'))] }; }
        else if (k === 'reset') { api.set('special', ''); return menu('특별 작전 기록을 지웠습니다.'); }
        save(q); menu(); });
      root.querySelectorAll('[data-devboss]').forEach(b => b.onclick = () => { api.unlock(); start(+b.dataset.devboss, { bossSoon: true }); });
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { api.unlock(); const i = +b.dataset.go, c = SP.chapter(p.fac, i), go = () => api.gate(() => { api.count(); start(i); });
        if (api.learnOn() && !passed[c.id] && !api.dev()) api.learn({ title: c.title + ' · 작전 암호 해독', step: [-.3, 0, .3][i] + (p.level === 'hard' ? .3 : p.level === 'easy' ? -.3 : 0), passText: '해독 완료! 출격', onPass: () => { passed[c.id] = true; go(); } }); else go(); }); }
    function close() { stopGame(); busy(false); root.hidden = true; root.innerHTML = ''; api.music(); if (api.onClose) api.onClose(); }

    // ════════════ 판 시작·진행 ════════════
    let cv, cx, bgCv, bgCx, DPR = 1, SC = 1, VW = 640, VH = 360, last = 0, acc = 0, vig = null, bgS = null;
    function start(ch, o) { const p = load(); o = o || {};
      const S = SP.create(Object.assign({ fac: p.fac, ch, up: p.up, level: p.level, seed: (Date.now() & 0xffff) + 1 }, opts(p)));
      if (o.bossSoon) { S.t = S.C.bossAt - 8; S.nextElite = 1e9; S.nextCage = 1e9; S.weapons = {}; for (const k in SP.WEAPONS) if (SP.WEAPONS[k].fac === S.fac) S.weapons[k] = 3; S.cageN = S.C.cages.length; for (const k of S.C.cages) { S.comps.push({ k, x: -20, y: 20, cd: 1, face: 1, guard: !!S.C.guard }); S.rescued.push(k); } }
      ui.S = S; ui.run = { ch, level: p.level, s3: !!o.s3 }; ui.msgs = []; ui.fx = []; ui.shake = 0; ui.flash = 0; ui.cardsShown = false; joy.on = false; buildGame(); api.music(); }
    function buildGame() { busy(true); root.hidden = false; root.className = 'sp-root sp-game';
      root.innerHTML = `<canvas class="sp-bg"></canvas><canvas class="sp-cv"></canvas><div class="sp-over" hidden></div><div class="sp-cards" hidden></div>`;
      cv = root.querySelector('.sp-cv'); cx = cv.getContext('2d'); bgCv = root.querySelector('.sp-bg'); bgCx = bgCv.getContext('2d'); bgS = null; vig = null; fit();
      cv.addEventListener('pointerdown', pDown); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
      // 대화창 멈춤 보강(2026-12-19): 캔버스가 터치를 못 받는 경우가 있어(기기에서 '눌러도 반응 없음') 판 전체(root)에서도 받고, 클릭으로도 넘긴다. 대사는 7초가 지나면 저절로 넘어간다
      root.onpointerdown = e => { if (e.target !== cv && ui.S && ui.S.state === 'say' && !e.target.closest('.sp-over,.sp-cards')) { e.preventDefault(); advanceSay(); } };
      root.onclick = e => { if (ui.S && ui.S.state === 'say' && performance.now() - (ui.sayAt || 0) > 250 && !e.target.closest('.sp-over,.sp-cards')) advanceSay(); };
      ui.sayAt = performance.now();
      cancelAnimationFrame(ui.raf); last = performance.now(); acc = 0; ui.raf = requestAnimationFrame(loop); }
    function fit() { if (!cv) return; const r = root.getBoundingClientRect(); DPR = api.low() ? .75 : Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR)); SC = Math.min(cv.width, cv.height) / 360; VW = cv.width / SC; VH = cv.height / SC; vig = null; bgS = null; spr.clear(); if (ui.S) ui.S.view = { w: VW, h: VH }; }
    window.addEventListener('resize', fit);
    function stopGame() { cancelAnimationFrame(ui.raf); ui.raf = 0; ui.S = null; cv = null; }
    // ── 입력: 떠 있는 조이스틱(손가락 하나) ──
    const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }, keys = {}, PAUSE = { r: 16 };
    const lp = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width) / SC, y: (e.clientY - r.top) * (cv.height / r.height) / SC }; };
    function pDown(e) { e.preventDefault(); api.unlock(); const S = ui.S; if (!S) return; const q = lp(e);
      if (S.state === 'say') { advanceSay(); return; }
      if (S.state !== 'play') return; if (hyp(q.x - (VW - 22), q.y - 22) < PAUSE.r + 8) { pause(); return; }
      if (joy.on) return; joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = q.x; joy.oy = joy.y = q.y; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    function pMove(e) { if (!joy.on || e.pointerId !== joy.id) return; const q = lp(e); joy.x = q.x; joy.y = q.y; }
    function pUp(e) { if (e.pointerId === joy.id) joy.on = false; }
    window.addEventListener('keydown', e => { const S = ui.S; if (!S || root.hidden || !cv) return; const k = e.key.toLowerCase(); keys[k] = true;
      if (k === 'escape' || k === 'p') { if (S.state === 'play') pause(); e.preventDefault(); return; }
      if (S.state === 'say' && (k === ' ' || k === 'enter')) { advanceSay(); e.preventDefault(); return; }
      if (S.state === 'level' && /^[1-3]$/.test(k)) pickCard(+k - 1);
      if (k.startsWith('arrow') || k === ' ') e.preventDefault(); });
    window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.S && ui.S.state === 'play') pause(); });
    function moveVec() { if (ui.bot) return SP.bot(ui.S); let x = 0, y = 0;
      if (joy.on) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = hyp(dx, dy); if (d > 4) { const k = Math.min(1, d / 40); x = dx / d * k; y = dy / d * k; } }
      if (keys.arrowleft || keys.a) x -= 1; if (keys.arrowright || keys.d) x += 1; if (keys.arrowup || keys.w) y -= 1; if (keys.arrowdown || keys.s) y += 1;
      const d = hyp(x, y); return d > 1 ? { mx: x / d, my: y / d } : { mx: x, my: y }; }
    function advanceSay() { const S = ui.S; if (!S || S.state !== 'say') return; if (performance.now() - (ui.sayAt || 0) < 180) return; ui.sayAt = performance.now(); const L = S.C.say; S.sayI++; api.sfx('click'); if (S.sayI >= L.length) { S.state = 'play'; msg((FACUI[S.fac] || FACUI.pioneers).go, 3); } }
    function msg(s, t, col) { ui.msgs.push({ s, t: t || 2.5, col: col || '#fff' }); if (ui.msgs.length > 3) ui.msgs.shift(); }
    function pause() { const S = ui.S; if (!S || S.state !== 'play') return; S.state = 'pause'; joy.on = false;
      overlay(`<h2>멈춤</h2>${statsHtml(S)}<div class="k-go"><button class="k-primary" data-o="go">계속</button><button data-o="retry">처음부터 다시</button><button data-o="quit">원정 그만하기</button></div><p class="sp-small">그만두면 이번 판 광석의 절반만 받아요.</p>`); }
    function overlay(html) { const el = root.querySelector('.sp-over'); if (!el) return; el.hidden = !html; el.innerHTML = html || '';
      el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { api.unlock(); const o = b.dataset.o; el.hidden = true; const S = ui.S;
        if (o === 'go') { S.state = 'play'; last = performance.now(); } else if (o === 'retry') start(ui.run.ch, { s3: ui.run.s3 }); else if (o === 'quit') { S.state = 'dead'; S.quit = true; finishRun(); }
        else if (o === 'menu') menu(); else if (o === 'next') start(ui.run.ch + 1); else if (o === 'result' && ui.result) ui.result(); else if (o === 's3') { close(); if (api.onS3) api.onS3(); } }); }
    function statsHtml(S) { const m = Math.floor(S.t / 60), s = Math.floor(S.t % 60);
      return `<p class="sp-stats"><span>⏱ ${m}분 ${String(s).padStart(2, '0')}초</span><span>💀 처치 ${S.kills}</span><span>⭐ 레벨 ${S.lvl}</span></p>
        <p class="sp-stats">${Object.keys(S.weapons).map(k => `<span>${SP.WEAPONS[k].icon} ${S.weapons[k] >= 6 ? esc(SP.EVO[k][0]) + ' ★' : SP.WEAPONS[k].name + ' ' + S.weapons[k]}</span>`).join('')}${Object.keys(S.pas).map(k => `<span>${SP.PASSIVES[k].icon} ${S.pas[k]}</span>`).join('')}</p>
        <p>구한 동료: ${S.rescued.length ? S.rescued.map(k => SP.COMPS[k].icon + ' ' + SP.COMPS[k].name).join(', ') : '없음'} (${S.rescued.length}/${S.C.cages.length})</p>`; }
    // ── 카드 ──
    function showCards(S) { const el = root.querySelector('.sp-cards'); joy.on = false;
      el.innerHTML = `<div class="sp-cbox"><h2>레벨 ${S.lvl}! 하나를 골라요</h2><div class="sp-cardrow">${S.cards.map((o, i) => { if (o.t === 'heal') return `<button class="sp-card" data-c="${i}"><span class="ic">❤️</span><b>하트 회복</b><small>하트를 모두 채운다</small></button>`;
          if (o.t === 'merge') return S.fac === 'swarm' ? `<button class="sp-card new wpn" data-c="${i}"><span class="ic">🦂</span><b>맹독충 합체!</b><span class="lv">합체</span><small>갈퀴충 2 + 산탄충 1 → 할퀴고 쏘는 맹독충</small></button>`
            : `<button class="sp-card new wpn" data-c="${i}"><span class="ic">⚔️</span><b>쌍날기사 합체!</b><span class="lv">합체</span><small>칼날봇 2 + 사수봇 1 → 베고 쏘는 쌍날기사</small></button>`;
          if (o.t === 'evo') { const E = SP.EVO[o.k], W = SP.WEAPONS[o.k], PS = SP.PASSIVES[SP.EVO_PAIR[W.m]]; return `<button class="sp-card new wpn evo" data-c="${i}"><span class="ic">${W.icon}★</span><b>${esc(E[0])}</b><span class="lv">진화!</span><small>${esc(W.name)} 5단계 + ${PS.icon} ${esc(PS.name)} → ${esc(E[1])}</small></button>`; }
          if (o.t === 'ore') return `<button class="sp-card" data-c="${i}"><span class="ic">◆</span><b>광석 주머니</b><small>광석 +20</small></button>`;
          const D = o.t === 'w' ? SP.WEAPONS[o.k] : SP.PASSIVES[o.k], desc = (o.t === 'w' ? D.desc[o.l] : D.desc) + (o.t === 'w' && o.l === 4 ? ` · 짝 강화 ${SP.PASSIVES[SP.EVO_PAIR[D.m]].icon}와 함께면 진화!` : '');
          return `<button class="sp-card${o.l === 0 ? ' new' : ''}${o.t === 'w' ? ' wpn' : ''}" data-c="${i}"><span class="ic">${D.icon}</span><b>${esc(D.name)}</b><span class="lv">${o.l === 0 ? '새로!' : '단계 ' + (o.l + 1)}</span><small>${esc(desc)}</small></button>`; }).join('')}</div>
        ${S.rerolls > 0 ? `<button class="sp-reroll" data-r="1">🍀 다시 뽑기 (${S.rerolls})</button>` : ''}</div>`;
      el.hidden = false; const t0 = performance.now(); api.tone(523, .12); setTimeout(() => api.tone(659, .12), 90); setTimeout(() => api.tone(784, .2), 180);
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (performance.now() - t0 > 450) pickCard(+b.dataset.c); }); // 끌던 손가락에 잘못 눌리지 않게 잠깐 막음
      const rb = el.querySelector('[data-r]'); if (rb) rb.onclick = () => { if (performance.now() - t0 > 450 && SP.reroll(S)) { api.sfx('click'); showCards(S); } };
      ui.cardsShown = true; if (ui.bot) setTimeout(() => pickCard(SP.botChoose(S)), 20); }
    function pickCard(i) { const S = ui.S; if (!S || S.state !== 'level') return; SP.choose(S, i); root.querySelector('.sp-cards').hidden = true; ui.cardsShown = false; api.tone(880, .15); last = performance.now(); }
    // ── 끝 ──
    // 단서 장면(SP.CLUES): 마지막 장을 깨면 결과 창 전에 보여 준다. 돌 그림 + 대사 + 이름. 시즌 3 다시 하기(R.s3)면 결과 창에 '시즌 3으로' 단추
    const clueSvg = '<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><radialGradient id="cg"><stop offset="0" stop-color="#6ff2e0" stop-opacity=".55"/><stop offset="1" stop-color="#6ff2e0" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="60" r="58" fill="url(#cg)"/><path d="M38 30 L78 24 L94 52 L84 92 L44 98 L26 66 Z" fill="#5a6270" stroke="#1a1e26" stroke-width="3"/><path d="M38 30 L78 24 L70 44 L44 46 Z" fill="#8a93a0"/><g stroke="#6ff2e0" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M50 58 L60 50 L70 58 L60 66 Z"/><path d="M60 66 L60 82"/><path d="M46 78 L74 78"/></g><circle cx="60" cy="58" r="3" fill="#effffb"/></svg>';
    function clueScene(C, then) { const K = SP.CLUES[C.clue]; if (!K) { then(); return; } ui.result = then; api.sfx('research');
      overlay(`<h2>🔎 단서 발견: ${esc(K.name)}</h2><div class="sp-clue">${clueSvg}</div><p class="sp-small">${esc(K.sub)}</p>${K.lines.map(l => `<p class="sp-say"><b>${esc(l[0])}</b> ${esc(l[1])}</p>`).join('')}<div class="k-go"><button class="k-primary" data-o="result">계속 ▸</button></div>`); }
    function finishRun() { const S = ui.S, R = ui.run, p = load(), C = S.C, d = p.ch[C.id] || {}, had = SP.badgeOf(p, p.fac);
      const res = SP.finish(p.fac, R.ch, S, d.medals, R.level); p.ch[C.id] = { medals: res.won ? res.medals : (d.medals || []), best: Math.max(d.best || 0, S.kills) }; p.ore += res.ore; if (res.won && C.clue) p.clue = Object.assign(p.clue || {}, { [C.clue]: 1 }); save(p);
      if (res.won && C.clue && !ui.clueShown) { ui.clueShown = true; S.state = 'result'; joy.on = false; clueScene(C, () => { ui.clueShown = false; showResult(S, R, p, C, res, had); }); return; }
      showResult(S, R, p, C, res, had); }
    function showResult(S, R, p, C, res, had) {
      const nowBadge = SP.badgeOf(p, p.fac), next = res.won && R.ch + 1 < (SP.CHAPTERS[p.fac] || []).length; S.state = 'result'; joy.on = false;
      if (res.won) { api.sfx('built'); overlay(`<h2>🎖️ ${esc(C.title)} 완료!</h2><p class="sp-say">${esc(C.winSay[0])}: "${esc(C.winSay[1])}"</p>${statsHtml(S)}
          <div class="sp-res">${SP.MEDALS.map(m => `<div class="${res.ok[m.id] ? 'on' : ''}${res.fresh.includes(m.id) ? ' new' : ''}"><span>${m.icon}</span><b>${esc(m.name)}</b><small>${esc(m.id === 'hunt' ? `${SP.killGoal(C, R.level)}마리 넘게 물리쳤다` : m.text)}${res.fresh.includes(m.id) ? ' · 새 훈장 +' + SP.BONUS.medal : ''}</small></div>`).join('')}</div>
          <p class="sp-gain">◆ 광석 +${res.ore}</p><p class="sp-mind">오늘의 마음: <b>${esc(C.mind)}</b></p>
          ${nowBadge && !had ? `<div class="sp-badge"><b>✦ ${esc(SP.badgeInfo(p.fac).medal)}</b><p>${esc(SP.badgeInfo(p.fac).name)}: ${esc(SP.badgeInfo(p.fac).text)}</p></div>` : ''}
          <div class="k-go">${R.s3 ? '<button class="k-primary" data-o="s3">시즌 3 「빛의 대지」로 ▸</button>' : ''}${next && !R.s3 ? '<button class="k-primary" data-o="next">다음 장 ▸</button>' : ''}<button ${next || R.s3 ? '' : 'class="k-primary"'} data-o="menu">강화·목록으로</button></div>`); }
      else overlay(`<h2>${S.quit ? '원정을 그만뒀어요' : '쓰러졌다… 다시 해 볼까?'}</h2>${statsHtml(S)}<p class="sp-gain">◆ 광석 +${res.ore} (이기지 못하면 절반)</p><p class="sp-small">원정 장비를 강화하면 더 오래 버틸 수 있어요.</p>
          <div class="k-go"><button class="k-primary" data-o="retry">다시 출격</button><button data-o="menu">강화·목록으로</button></div>`); }

    // ── 한 프레임 ──
    function loop(now) { ui.raf = requestAnimationFrame(loop); const S = ui.S; if (!S || !cv) return; const dt = Math.min(.05, (now - last) / 1000); if (S.state === 'play' && api.played) api.played((now - last) / 1000); last = now; S.view = { w: VW, h: VH };
      if (S.state === 'say' && performance.now() - (ui.sayAt || 0) > 7000) { ui.sayAt = 0; advanceSay(); }
      try { frame(S, now, dt); } catch (e) { ui.err = (ui.err || 0) + 1; if (ui.err < 4) console.error('특별 작전 프레임 오류', e); } } // 한 프레임 오류로 화면이 굳지 않게
    function frame(S, now, dt) {
      if (S.state === 'play') { acc += dt * (ui.speed || 1); let n = 0; while (acc >= 1 / 60 && n < 8 && S.state === 'play') { SP.step(S, moveVec(), 1 / 60); acc -= 1 / 60; n++; } if (n >= 8) acc = 0; events(S); }
      if (S.state === 'level' && !ui.cardsShown) showCards(S);
      if (S.state === 'won' || (S.state === 'dead' && !S.quit)) { S.endT = (S.endT || 0) + dt; if (S.endT > (S.state === 'won' ? 2.2 : 1.2)) finishRun(); }
      for (const m of ui.msgs) m.t -= dt; ui.msgs = ui.msgs.filter(m => m.t > 0); ui.shake = Math.max(0, ui.shake - dt); ui.flash = Math.max(0, ui.flash - dt);
      draw(S, now / 1000, dt); }
    let lastShot = 0;
    function events(S) { for (const e of S.ev) { const k = e.k;
        if (k === 'shot') { if (S.t - lastShot > .1) { lastShot = S.t; api.sfx(e.w === 'laser' ? 'zap' : e.w === 'spore' ? 'spit' : 'gun'); } }
        else if (k === 'pop') ui.fx.push({ k: 'pop', x: e.x, y: e.y, r: e.r, t: 0, life: .35 });
        else if (k === 'boom') { ui.shake = Math.max(ui.shake, .1); api.sfx('boom'); } else if (k === 'bolt') api.sfx('zap');
        else if (k === 'hurt') { ui.shake = .35; ui.flash = .3; api.sfx('thump'); ui.fx.push({ k: 'text', x: S.hero.x, y: S.hero.y - 56, s: '-' + e.n + ' ❤', col: '#ff8a8a', t: 0, life: 1 }); }
        else if (k === 'aegis') { api.sfx('heal'); msg('빛의 가호가 공격을 막았다!', 2, '#9fe0ff'); }
        else if (k === 'gem') { if (Math.random() < .3) api.tone(1046 + Math.random() * 300, .05); }
        else if (k === 'chest') { api.sfx('research'); ui.fx.push({ k: 'text', x: e.x, y: e.y - 24, s: '보물 상자!', col: '#ffd968', t: 0, life: 1.2 }); }
        else if (k === 'chestDrop') msg('금빛 거인을 쓰러뜨렸다! 보물 상자를 열어!', 2.5, '#ffd968'); else if (k === 'elite') msg('금빛 거인이 나타났다! 쓰러뜨리면 보물 상자!', 3, '#ffd968');
        else if (k === 'wave') { msg(`🌊 잿빛 물결 ${e.n}! 사방에서 몰려온다 — 틈을 찾아 빠져나가!`, 3.2, '#ff9a7a'); ui.shake = Math.max(ui.shake, .3); api.sfx('warn'); }
        else if (k === 'arena') { msg('⛓ 잿빛 결계에 갇혔다! 보스를 쓰러뜨려야 나갈 수 있어', 3.5, '#d8a8ff'); ui.arenaT = 0; }
        else if (k === 'wallBreak') { ui.fx.push({ k: 'boomfx', x: e.x, y: e.y, R: Math.max(e.w, e.h) * .45, t: 0, life: .5 }); ui.shake = Math.max(ui.shake, .15); api.sfx('boom'); if (!ui.wbTold) { ui.wbTold = 1; msg('💥 금 간 잿빛 장벽은 부술 수 있어! 안에 빛 조각이 있다', 3, '#ffd0a0'); } }
        else if (k === 'spark') { if (ui.fx.length < 120) ui.fx.push({ k: 'spark', x: e.x, y: e.y, t: 0, life: .18 }); }
        else if (k === 'evolve') { const E = SP.EVO[e.k]; msg(`★ 무기 진화! ${SP.WEAPONS[e.k].icon} ${E[0]}`, 4, '#ffe680'); ui.flash = 0; ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .9, col: '255,230,120' }); ui.fx.push({ k: 'boomfx', x: e.x, y: e.y - 20, R: 120, t: 0, life: .8 }); ui.shake = .4; api.sfx('built'); }
        else if (k === 'cage' && S.fac === 'swarm') { msg(`🕸 잿빛 고치에 ${jo(SP.COMPS[e.c].name, '이', '가')} 갇혀 있다! 다가가서 꼭 안아 줘!`, 3.5, '#ffd0f0'); api.tone(740, .3); }
        else if (k === 'cage') { msg(S.fac === 'ironclad' ? `🔧 녹슨 ${jo(SP.COMPS[e.c].name, '이', '가')} 멈춰 있다! 다가가서 인사 신호를 보내 줘!` : `🔓 ${jo(SP.COMPS[e.c].name, '이', '가')} 갇혀 있다! 화살표를 따라가 구해 줘!`, 3.5, '#b8ff9a'); api.tone(740, .3); }
        else if (k === 'cageTick') api.tone(500 + e.p * 600, .05);
        else if (k === 'rescue' && S.fac === 'swarm') { msg(`${SP.COMPS[e.c].icon} 고치가 풀렸다! ${SP.COMPS[e.c].name}: "따뜻해요… 고마워요! 같이 갈게요!"`, 3, '#ffd0f0'); api.sfx('ok'); ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .8, col: '255,176,232' }); }
        else if (k === 'rescue') { msg(S.fac === 'ironclad' ? `${SP.COMPS[e.c].icon} 녹이 떨어졌다! ${SP.COMPS[e.c].name}: "삐빅, 안녕하세요! 함께 싸울게요!"` : `${SP.COMPS[e.c].icon} ${jo(SP.COMPS[e.c].name, '을', '를')} 구했다! "고마워요, 지휘관! 함께 싸울게요!"`, 3, '#b8ff9a'); api.sfx('ok'); ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .8 }); }
        else if (k === 'heal') { api.sfx('heal'); ui.fx.push({ k: 'text', x: e.x, y: e.y - 56, s: '치료 +1 ❤', col: '#8affb0', t: 0, life: 1 }); }
        else if (k === 'bossWarn') { msg(`⚠ 땅이 흔들린다… ${jo(e.name, '이', '가')} 온다!`, 5, '#ff9a7a'); api.sfx('warn'); ui.shake = .5; }
        else if (k === 'boss') { ui.shake = .8; api.sfx('bigboom'); api.music(); } else if (k === 'say') msg(`${e.who}: "${e.text}"`, e.t, (SPEAK[e.who] || {}).col);
        else if (k === 'aim' || k === 'cannon' || k === 'summon') api.sfx('warn'); else if (k === 'dash' || k === 'roll') api.sfx('thump'); else if (k === 'ring' || k === 'spit') api.sfx('zap');
        else if (k === 'shell') { ui.fx.push({ k: e.sq ? 'slamfx' : 'boomfx', x: e.x, y: e.y, R: e.R, t: 0, life: .45 }); api.sfx('boom'); ui.shake = Math.max(ui.shake, .15); }
        else if (k === 'warp') { ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .6 }); api.sfx('zap'); }
        else if (k === 'bossDown') { ui.shake = 1.2; api.sfx('bigboom'); ui.fx.push({ k: 'boomfx', x: e.x, y: e.y, R: 120, t: 0, life: .9 }); }
        else if (k === 'towers') { msg('⚡ 송전탑 셋이 섰다! 1번 → 2번 → 3번 차례대로 켜면 방패가 꺼진다!', 4, '#7fe4ff'); api.sfx('warn'); }
        else if (k === 'tower') { msg(`⚡ ${e.n}번 송전탑 켜짐!${e.n < 3 ? ` 다음은 ${e.n + 1}번!` : ''}`, 2.2, '#7fe4ff'); api.sfx('ok'); ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .7, col: '127,228,255' }); }
        else if (k === 'towerWrong') msg(`정비봇 너트: "차례를 지켜요! 먼저 ${e.n}번이에요!"`, 2.5, '#ffb070');
        else if (k === 'shieldDown') { msg('방패가 꺼졌다! 지금 공격해!', 3, '#ffd968'); api.sfx('research'); ui.shake = .4; } else if (k === 'shieldUp') { msg('방패가 다시 켜졌다! 송전탑을 다시 차례대로!', 3, '#ff9a7a'); api.sfx('warn'); }
        else if (k === 'guard') { const N = SP.COMPS[e.c].name; msg(`🛡️ ${N}: "지난번엔 고마웠어요! 이번엔 제가 막을게요!"`, 3, '#b8ff9a'); api.sfx('heal'); ui.fx.push({ k: 'ring', x: S.hero.x, y: S.hero.y, t: 0, life: .6, col: '255,217,104' }); }
        else if (k === 'revive') { msg('✦ 강철의 맹세! 다시 일어났다!', 3, '#7fe4ff'); api.sfx('heal'); ui.flash = 0; ui.fx.push({ k: 'ring', x: S.hero.x, y: S.hero.y, t: 0, life: .9, col: '127,228,255' }); }
        else if (k === 'merge') { msg(e.c === 'venom' ? '🦂 합체! 맹독충이 나타났다!' : '⚔️ 합체! 쌍날기사가 나타났다!', 3, '#ffd968'); api.sfx('merge'); ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .9, col: '255,217,104' }); ui.shake = .3; }
        else if (k === 'slash') { if (S.t - (ui.lastSlash || 0) > .15) { ui.lastSlash = S.t; api.sfx(e.bug ? 'claw' : 'blade'); } }
        else if (k === 'flower') { msg('🌸 노래 꽃이 피었다! 옆에 서서 두꺼비의 화를 가라앉히자.', 3.5, '#ffd0f0'); api.tone(880, .2); }
        else if (k === 'calm') { msg('💤 두꺼비가 진정했다! 지금 공격하면 잘 먹혀!', 3, '#9ad0ff'); api.sfx('heal'); ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .9, col: '255,176,232' }); }
        else if (k === 'rage') { msg('💢 두꺼비가 다시 화가 났다! 새 노래 꽃을 찾아!', 3, '#ff9a7a'); api.sfx('warn'); }
        else if (k === 'baby') { msg('🐛 아기 벌레가 쫓기고 있다! 화살표를 따라가 구해 줘!', 3.5, '#ffe07a'); api.tone(660, .3); }
        else if (k === 'babySaved') { msg('🐛 아기를 구했다! "고마워요!" 하트 +1, 카드 하나!', 3, '#ffd0f0'); api.sfx('ok'); ui.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: .8, col: '255,224,122' }); }
        else if (k === 'babyHid') msg('아기 벌레가 숨어 버렸다. 다음엔 꼭 구해 주자.', 2.5, '#c8b8e8');
        else if (k === 'land') { ui.fx.push({ k: 'boomfx', x: e.x, y: e.y, R: 46, t: 0, life: .45 }); ui.shake = Math.max(ui.shake, .3); api.sfx('thump'); }
        else if (k === 'beam' || k === 'zapline') { api.sfx('zap'); ui.shake = Math.max(ui.shake, .2); } else if (k === 'missile') { if (S.t - (ui.lastMs || 0) > .3) { ui.lastMs = S.t; api.tone(300, .08); } }
        else if (k === 'dead') api.sfx('bigboom'); else if (k === 'cannonShot') api.sfx('boom'); }
      S.ev.length = 0; }

    // ════════════ 그림 저장소 ════════════
    const spr = new Map(); // 한 번 그려 둔 캔버스(적·장애물)
    function cached(key, w, h, ox, oy, fn) { let c = spr.get(key); if (c) return c; const k = Math.min(SC, 2.2), oc = document.createElement('canvas'); oc.width = Math.ceil(w * k); oc.height = Math.ceil(h * k); const q = oc.getContext('2d'); q.scale(k, k); q.translate(ox, oy); fn(q); c = { cv: oc, w, h, ox, oy }; spr.set(key, c); if (spr.size > 400) spr.delete(spr.keys().next().value); return c; }
    const put = (c, s, x, y) => c.drawImage(s.cv, x - s.ox, y - s.oy, s.w, s.h);
    const lg = (c, a, b, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    function glow(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
    // ── 광선 모양·색 ── 주인공 빛 소총은 강화 단계(카드 1~5)마다 색이 바뀌고, 동료는 저마다 다른 색·모양.
    // 1 청백 → 2 하늘 → 3 보라 → 4 금빛 → 5 무지개(꿰뚫는 빛). 동료: 소총병 초록 점선 두 발, 강습기 주황 마름모, 포격전차 둥근 불덩이.
    const HERO_BEAM = [null, { col: '#c8f4ff', len: 12, w: 1 }, { col: '#5ad0ff', len: 15, w: 1.1, glow: .25 }, { col: '#b07aff', len: 17, w: 1.2, glow: .3, core: 1 }, { col: '#ffd84a', len: 19, w: 1.3, glow: .35, core: 1 }, { col: 'rainbow', len: 24, w: 1.4, glow: .4, core: 1 }];
    // 철갑회 레이저 포: 1 은백 · 2 청록 · 3 노랑 · 4 흰빛(굵게) · 5 무지개. 빛 탄(끊어진 짧은 선)과 달리 길게 이어진 선 + 끝이 각진 모양. 적 탄 색(연두·주홍·보라)과 진영색 주홍은 쓰지 않는다
    const IRON_BEAM = [null, { col: '#e8eef4', len: 26, w: .8 }, { col: '#3affd0', len: 30, w: .9, glow: .25 }, { col: '#ffe94a', len: 34, w: 1, glow: .3, core: 1 }, { col: '#ffffff', len: 38, w: 1.2, glow: .4, core: 1, halo: '#9ff0ff' }, { col: 'rainbow', len: 44, w: 1.3, glow: .4, core: 1 }];
    const beamOf = (k, lv) => (k === 'laser' ? IRON_BEAM : k === 'spore' ? SPORE_BEAM : HERO_BEAM)[Math.max(1, Math.min(5, lv || 1))];
    function beamCol(k, lv, T, x) { const b = beamOf(k, lv); return b.col === 'rainbow' ? `hsl(${Math.round(T * 300 + (x || 0) * .6) % 360},100%,66%)` : b.col; }
    // 포자군락 포자 침: 1 흰보라 · 2 분홍 · 3 민트 · 4 금빛 · 5 무지개. 끝이 둥근 방울 + 꼬리(빛 탄·레이저와 모양 구분)
    const SPORE_BEAM = [null, { col: '#f0e0ff', len: 10, w: 1 }, { col: '#ff9ad8', len: 12, w: 1.1, glow: .25 }, { col: '#7affe0', len: 13, w: 1.2, glow: .3, core: 1 }, { col: '#ffd84a', len: 14, w: 1.3, glow: .35, core: 1 }, { col: 'rainbow', len: 16, w: 1.4, glow: .4, core: 1 }];
    const COMP_SHOT = { rifle: '#6aff8a', gunship: '#ff7a3a', gunner: '#3affd0', spitter: '#ff9ad8' };
    function drawShot(c, s, T) { const n = hyp(s.vx, s.vy) || 1, ux = s.vx / n, uy = s.vy / n; c.lineCap = 'round';
      if (s.k === 'spore') { const b = beamOf('spore', s.lv), col = beamCol('spore', s.lv, T, s.x); if (b.glow) glow(c, s.x, s.y, s.r * 2.2, col, b.glow); c.globalAlpha = .6; c.strokeStyle = col; c.lineWidth = s.r * b.w * .9; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - ux * b.len, s.y - uy * b.len); c.stroke(); c.globalAlpha = 1;
        c.fillStyle = col; c.beginPath(); c.arc(s.x, s.y, s.r * b.w * .85, 0, TAU); c.fill(); if (b.core) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s.x + ux, s.y + uy, s.r * .38, 0, TAU); c.fill(); } return; }
      if (s.k === 'gnat') { const a = Math.atan2(uy, ux), fl = Math.sin(T * 60) * 2.5; glow(c, s.x, s.y, 9, '#d58cff', .3); c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = 'rgba(230,220,255,.8)'; c.beginPath(); c.ellipse(-1, -3 - fl * .3, 4, 2 + fl * .3, -.4, 0, TAU); c.ellipse(-1, 3 + fl * .3, 4, 2 + fl * .3, .4, 0, TAU); c.fill();
        c.fillStyle = '#9a5ad0'; c.beginPath(); c.ellipse(0, 0, 5.5, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(4, 0, 1.4, 0, TAU); c.fill(); c.restore(); return; }
      if (s.k === 'missile') { const a = Math.atan2(uy, ux); glow(c, s.x - ux * 8, s.y - uy * 8, 7, '#ffd84a', .35); c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-7, -2.5); c.lineTo(-7, 2.5); c.fill();
        c.fillStyle = '#d8dee6'; rr(c, -7, -2.6, 11, 5.2, 2.4); c.fill(); c.fillStyle = '#ff9a3a'; c.beginPath(); c.moveTo(4, -2.6); c.lineTo(8, 0); c.lineTo(4, 2.6); c.fill(); c.fillStyle = '#5a6070'; c.fillRect(-7, -4, 3, 8); c.restore(); return; }
      if (s.k === 'tank') { if (s.who === 'heavy') { glow(c, s.x, s.y, s.r * 1.8, '#c8d4e0', .3); c.fillStyle = '#9aa4b0'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill(); c.fillStyle = '#f0f6ff'; c.beginPath(); c.arc(s.x + ux * 2, s.y + uy * 2, s.r * .45, 0, TAU); c.fill(); return; }
        glow(c, s.x, s.y, s.r * 1.9, '#ff8a2a', .35); c.fillStyle = '#ffb050'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill(); c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(s.x + ux * 2, s.y + uy * 2, s.r * .45, 0, TAU); c.fill(); return; }
      if (s.k === 'comp') { const col = COMP_SHOT[s.who] || '#9fd0ff';
        if (s.who === 'spitter') { glow(c, s.x, s.y, 7, col, .3); c.fillStyle = col; c.beginPath(); c.arc(s.x, s.y, 3.6, 0, TAU); c.fill(); c.beginPath(); c.arc(s.x - ux * 6, s.y - uy * 6, 2.2, 0, TAU); c.fill(); return; } // 산탄충: 분홍 산성 방울 둘
        if (s.who === 'gunner') { c.strokeStyle = col; c.lineWidth = 2.4; for (const o of [-3, 0, 3]) { c.beginPath(); c.moveTo(s.x - uy * o, s.y + ux * o); c.lineTo(s.x - ux * 8 - uy * o, s.y - uy * 8 + ux * o); c.stroke(); } return; } // 사수봇: 청록 짧은 선 셋
        if (s.who === 'gunship') { const L = 7, W = 3.2; c.fillStyle = col; c.beginPath(); c.moveTo(s.x + ux * L, s.y + uy * L); c.lineTo(s.x - uy * W, s.y + ux * W); c.lineTo(s.x - ux * L, s.y - uy * L); c.lineTo(s.x + uy * W, s.y - ux * W); c.closePath(); c.fill(); c.fillStyle = '#fff0e0'; c.beginPath(); c.arc(s.x, s.y, 1.4, 0, TAU); c.fill(); return; }
        c.strokeStyle = col; c.lineWidth = s.r; for (const [a, b] of [[0, 5], [9, 15]]) { c.beginPath(); c.moveTo(s.x - ux * a, s.y - uy * a); c.lineTo(s.x - ux * b, s.y - uy * b); c.stroke(); } return; }
      const b = beamOf(s.k, s.lv), col = beamCol(s.k, s.lv, T, s.x), tx = s.x - ux * b.len, ty = s.y - uy * b.len; if (s.k === 'laser') c.lineCap = 'butt';
      if (b.halo) { c.globalAlpha = .22; c.strokeStyle = b.halo; c.lineWidth = s.r * 2.6; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(tx, ty); c.stroke(); c.globalAlpha = 1; }
      if (b.glow) { c.globalAlpha = b.glow; c.strokeStyle = col; c.lineWidth = s.r * b.w * 2.4; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(tx, ty); c.stroke(); c.globalAlpha = 1; }
      c.strokeStyle = col; c.lineWidth = s.r * b.w; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(tx, ty); c.stroke();
      if (b.core) { c.strokeStyle = '#ffffff'; c.lineWidth = s.r * .4; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - ux * b.len * .6, s.y - uy * b.len * .6); c.stroke(); } c.lineCap = 'round'; }
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function label(c, s, x, y, size, col, align) { c.font = `bold ${size}px sans-serif`; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineWidth = Math.max(2, size / 4); c.strokeStyle = 'rgba(0,0,0,.78)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); }

    // ── 땅: 덩어리마다 한 번, 화면보다 큰 뒤쪽 캔버스에 붙여 CSS로 옮긴다 ──
    const ground = new Map();
    function groundChunk(S, i, j) { const key = S.C.theme + i + ',' + j, k = Math.min(SC / DPR, 1.5); let e = ground.get(key); if (e && e.k === k) return e.cv;
      const CH = SP.CH, T = THEME[S.C.theme], oc = document.createElement('canvas'); oc.width = oc.height = Math.ceil(CH * k); const c = oc.getContext('2d'); c.scale(k, k); const r = SP.chunkRnd(i, j, 77);
      c.fillStyle = T.base; c.fillRect(0, 0, CH, CH);
      if (T.tiles) { for (let y = 0; y < CH; y += 45) for (let x = 0; x < CH; x += 45) { const v = r(); c.fillStyle = `rgba(${T.slab},${.12 + v * .12})`; c.fillRect(x + 1.5, y + 1.5, 42, 42); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + 1.5, y + 1.5, 42, 1.5); }
        c.strokeStyle = 'rgba(200,160,80,.18)'; c.lineWidth = 1; for (let y = 0; y <= CH; y += 135) { c.beginPath(); c.moveTo(0, y + .5); c.lineTo(CH, y + .5); c.stroke(); } }
      for (let n = 0; n < 18; n++) { const rad = 18 + r() * 34, x = rad + r() * (CH - rad * 2), y = rad + r() * (CH - rad * 2), v = r(); c.fillStyle = v < .5 ? `rgba(${T.blotA},${.14 + v * .16})` : `rgba(${T.blotB},${.1 + (v - .5) * .2})`; c.beginPath(); c.ellipse(x, y, rad, rad * (.5 + r() * .3), r() * 3, 0, TAU); c.fill(); }
      if (!T.tiles) for (let n = 0; n < 5; n++) { const x = 20 + r() * (CH - 90), y = 20 + r() * (CH - 70), w = 34 + r() * 30, h = 22 + r() * 18; c.fillStyle = `rgba(${T.slab},.16)`; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(10,8,16,.28)'; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); }
      if (T.rails && r() < .55) { const y = 40 + r() * (CH - 80); c.fillStyle = 'rgba(60,34,20,.8)'; for (let x = 4; x < CH; x += 18) c.fillRect(x, y - 10, 8, 24); c.fillStyle = '#8a8a96'; c.fillRect(0, y - 6, CH, 3); c.fillRect(0, y + 8, CH, 3); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, y - 6, CH, 1); c.fillRect(0, y + 8, CH, 1); }
      c.strokeStyle = 'rgba(8,6,12,.5)'; c.lineWidth = 1.4; for (let n = 0; n < 6; n++) { let x = 20 + r() * (CH - 40), y = 20 + r() * (CH - 40); c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 4; q++) { x = cl(x + (r() - .5) * 36, 4, CH - 4); y = cl(y + (r() - .5) * 36, 4, CH - 4); c.lineTo(x, y); } c.stroke(); }
      for (let n = 0; n < 2; n++) { const x = 40 + r() * (CH - 80), y = 40 + r() * (CH - 80); for (let q = 0; q < 7; q++) { c.fillStyle = `rgba(${T.moss},${.1 + r() * .12})`; c.beginPath(); c.arc(x + (r() - .5) * 46, y + (r() - .5) * 30, 4 + r() * 7, 0, TAU); c.fill(); } c.fillStyle = T.mossDot; for (let q = 0; q < 4; q++) { c.beginPath(); c.arc(x + (r() - .5) * 40, y + (r() - .5) * 26, 1.3, 0, TAU); c.fill(); } }
      if (r() < .5) { let x = 30 + r() * (CH - 60), y = 30 + r() * (CH - 60); const pts = [[x, y]], v = T.vein; for (let q = 0; q < 6; q++) { x = cl(x + (r() - .5) * 60, 10, CH - 10); y = cl(y + (r() - .3) * 40, 10, CH - 10); pts.push([x, y]); }
        for (const [lw, a] of [[6, .16], [2.5, .5], [1, .8]]) { c.strokeStyle = lw === 1 ? `rgba(255,240,255,${a})` : `rgba(${v[0]},${v[1]},${v[2]},${a})`; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); pts.forEach((p, q) => q ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
      for (let n = 0; n < 30; n++) { const x = 6 + r() * (CH - 12), y = 6 + r() * (CH - 12), rad = 1.5 + r() * 3.5; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 1, y + 1.2, rad, rad * .7, 0, 0, TAU); c.fill(); c.fillStyle = T.pebble[r() < .5 ? 0 : 1]; c.beginPath(); c.ellipse(x, y, rad, rad * .7, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(x - rad * .3, y - rad * .25, rad * .35, 0, TAU); c.fill(); }
      if (T.puddles) for (let n = 0; n < 4; n++) { const x = 30 + r() * (CH - 60), y = 30 + r() * (CH - 60), rad = 20 + r() * 30; c.fillStyle = 'rgba(90,30,40,.55)'; c.beginPath(); c.ellipse(x, y, rad, rad * .5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,170,190,.25)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x - rad * .2, y - rad * .1, rad * .5, rad * .18, 0, 0, TAU); c.stroke(); }
      if (T.snow) { for (let n = 0; n < 9; n++) { const x = r() * CH, y = r() * CH, rad = 14 + r() * 30; c.fillStyle = `rgba(240,250,255,${.12 + r() * .16})`; c.beginPath(); c.ellipse(x, y, rad, rad * .55, r() * 3, 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.7)'; for (let n = 0; n < 40; n++) c.fillRect(r() * CH, r() * CH, 1.5, 1.5); }
      for (let n = 0; n < 4; n++) { const x = 10 + r() * (CH - 20), y = 10 + r() * (CH - 20); c.fillStyle = r() < .5 ? 'rgba(255,200,90,.75)' : 'rgba(120,220,255,.7)'; c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + 2.2, y); c.lineTo(x, y + 3); c.lineTo(x - 2.2, y); c.fill(); }
      ground.set(key, { k, cv: oc }); if (ground.size > 16) ground.delete(ground.keys().next().value); return oc; }
    function updateBg(S, camX, camY) { const k = SC / DPR, x0 = camX - VW / 2, y0 = camY - VH / 2, M = .3, CH = SP.CH;
      const ok = bgS && bgS.k === k && bgS.th === S.C.theme && x0 >= bgS.x && y0 >= bgS.y && x0 + VW <= bgS.x + bgS.ww && y0 + VH <= bgS.y + bgS.wh;
      if (!ok) { const ww = VW * (1 + M * 2), wh = VH * (1 + M * 2), bx = x0 - VW * M, by = y0 - VH * M; bgCv.width = Math.ceil(ww * k); bgCv.height = Math.ceil(wh * k); bgCv.style.width = bgCv.width + 'px'; bgCv.style.height = bgCv.height + 'px';
        bgCx.setTransform(k, 0, 0, k, -bx * k, -by * k); for (let i = Math.floor(bx / CH); i <= Math.floor((bx + ww) / CH); i++) for (let j = Math.floor(by / CH); j <= Math.floor((by + wh) / CH); j++) bgCx.drawImage(groundChunk(S, i, j), i * CH, j * CH, CH + .6, CH + .6);
        bgS = { k, th: S.C.theme, x: bx, y: by, ww, wh }; }
      bgCv.style.transform = `translate(${((bgS.x - x0) * k).toFixed(1)}px,${((bgS.y - y0) * k).toFixed(1)}px)`; }

    // ── 장애물(위에서 비스듬히 본 입체: 윗면 + 앞면 + 그림자) ──
    function obsSprite(S, o) { const T = THEME[S.C.theme], key = 'o' + S.C.theme + o.k + o.x.toFixed(1) + ',' + o.y.toFixed(1);
      if (o.k === 'wall' || o.k === 'crate') return cached(key, o.w + 16, o.h + 46, -o.x + 2, -o.y + 34, c => drawBox(c, o, T));
      if (o.k === 'rock') return cached(key, o.r * 2.3 + 8, o.r * 1.75, -o.x + o.r * 1.15, -o.y + o.r * 1.15, c => drawRock(c, o, T));
      if (o.k === 'pillar') return cached(key, 60, 100, -o.x + 30, -o.y + 86, c => drawPillar(c, o, T));
      if (T.shroom) return cached(key, 70, 80, -o.x + 35, -o.y + 66, c => drawShroom(c, o));
      return cached(key, 60, 76, -o.x + 30, -o.y + 62, c => drawCrystal(c, o)); }
    // 포자군락 지역: 수정 대신 빛나는 버섯 무리
    function drawShroom(c, o) { const x = o.x, y = o.y; c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(x + 5, y + 3, 26, 9, 0, 0, TAU); c.fill();
      for (const [ox, hgt, rad, col] of [[-12, 22, 12, '#b070e0'], [10, 30, 15, '#e090ff'], [0, 14, 9, '#ff9ad8']]) { c.fillStyle = '#e8dcd0'; c.fillRect(x + ox - 3, y - hgt, 6, hgt);
        const g = c.createRadialGradient(x + ox - rad * .3, y - hgt - rad * .3, 1, x + ox, y - hgt, rad); g.addColorStop(0, '#fff0ff'); g.addColorStop(.4, col); g.addColorStop(1, '#5a2a7a'); c.fillStyle = g; c.beginPath(); c.ellipse(x + ox, y - hgt, rad, rad * .65, 0, Math.PI, TAU); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + ox - rad * .5 + i * rad * .45, y - hgt - rad * .3 + (i % 2) * 3, 1.6, 0, TAU); c.fill(); } } }
    function drawBox(c, o, T) { const crate = o.k === 'crate', H3 = crate ? 26 : 30, x = o.x, y = o.y, w = o.w, h = o.h, fy = y + h - H3;
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(x + 4, y + h); c.lineTo(x + w + 12, y + h); c.lineTo(x + w + 12, y + 10); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.fill(); c.fillRect(x + 4, y + h, w + 8, 7);
      if (crate) { const K = T.crate || ['#8a5a30', '#4a2e16', '#c08a50', '#8a5a30', '#3a2210']; c.fillStyle = lg(c, K[0], K[1], 0, fy, 0, y + h); c.fillRect(x, fy, w, H3); c.fillStyle = lg(c, K[2], K[3], x, y - H3, x, fy); c.fillRect(x, y - H3, w, h);
        c.strokeStyle = K[4]; c.lineWidth = 2; c.strokeRect(x + 1, y - H3 + 1, w - 2, h - 2); c.strokeRect(x + 1, fy, w - 2, H3 - 1); c.beginPath(); c.moveTo(x + 3, y - H3 + 3); c.lineTo(x + w - 3, fy - 3); c.moveTo(x + w - 3, y - H3 + 3); c.lineTo(x + 3, fy - 3); c.stroke();
        c.fillStyle = '#9aa2ae'; for (const xx of [x + 4, x + w - 8]) c.fillRect(xx, fy, 4, H3); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x, y - H3, w, 2); return; }
      c.fillStyle = lg(c, T.wallFront[0], T.wallFront[1], 0, fy, 0, y + h); c.fillRect(x, fy, w, H3);
      c.strokeStyle = 'rgba(10,6,16,.55)'; c.lineWidth = 1.2; c.beginPath(); for (let ri = 0; ri < 3; ri++) { const yy = fy + ri * 10; c.moveTo(x, yy); c.lineTo(x + w, yy); for (let xx = x + (ri % 2 ? 11 : 0) + 22; xx < x + w; xx += 22) { c.moveTo(xx, yy); c.lineTo(xx, yy + 10); } } c.stroke();
      c.fillStyle = lg(c, T.wallTop[0], T.wallTop[1], x, y - H3, x + w * .3, y + h - H3); c.fillRect(x, y - H3, w, h);
      c.strokeStyle = 'rgba(20,14,30,.35)'; c.lineWidth = 1; c.beginPath(); const step = 26; if (w >= h) for (let xx = x + step; xx < x + w - 4; xx += step) { c.moveTo(xx, y - H3); c.lineTo(xx, y - H3 + h); } else for (let yy = y - H3 + step; yy < y - H3 + h - 4; yy += step) { c.moveTo(x, yy); c.lineTo(x + w, yy); } c.stroke();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, y - H3, w, 2); c.fillRect(x, y - H3, 2, h); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, fy - 1, w, 2);
      c.fillStyle = T.brace; if (w >= h) for (let xx = x + 10; xx < x + w - 6; xx += 54) c.fillRect(xx, fy, 6, H3); else c.fillRect(x, fy, w, 4); // 받침목(광산)·금테(요새)
      const k0 = o.s, v = T.vein; c.strokeStyle = `rgba(${v[0]},${v[1]},${v[2]},.6)`; c.lineWidth = 1.6; c.beginPath(); const sx = x + w * (.2 + k0 * .5), sy = fy + 4; c.moveTo(sx, sy); c.lineTo(sx + 5, sy + 8); c.lineTo(sx - 2, sy + 15); c.lineTo(sx + 4, sy + 24); c.stroke();
      if (o.brk) { // 잿빛 장벽: 잿빛 얼룩 + 굵은 금(부술 수 있다는 표시)
        c.fillStyle = 'rgba(150,130,170,.35)'; c.fillRect(x, y - H3, w, h); c.strokeStyle = 'rgba(255,190,120,.85)'; c.lineWidth = 2; c.beginPath();
        const n = Math.max(2, Math.round(Math.max(w, h) / 50)); for (let i = 0; i < n; i++) { const q = (i + .5) / n, cx = w >= h ? x + w * q : x + w / 2, cy = w >= h ? y - H3 + h / 2 : y - H3 + h * q; c.moveTo(cx - 8, cy - 7); c.lineTo(cx - 1, cy); c.lineTo(cx - 5, cy + 6); c.moveTo(cx - 1, cy); c.lineTo(cx + 8, cy - 3); c.lineTo(cx + 6, cy + 8); }
        c.stroke(); c.fillStyle = 'rgba(255,200,130,.9)'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💥', x + w / 2, y - H3 + h / 2); } }
    function drawRock(c, o, T) { const x = o.x, y = o.y - o.r * .35, r = o.r;
      c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(o.x + 6, o.y + 3, r * 1.05, r * .5, 0, 0, TAU); c.fill();
      const g = c.createLinearGradient(x - r, y - r, x + r * .6, y + r); g.addColorStop(0, T.rock[0]); g.addColorStop(.55, T.rock[1]); g.addColorStop(1, T.rock[2]); c.fillStyle = g; c.beginPath(); o.pts.forEach((p, i) => i ? c.lineTo(x + p[0], y + p[1]) : c.moveTo(x + p[0], y + p[1])); c.closePath(); c.fill(); c.strokeStyle = 'rgba(14,10,20,.7)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(x + o.pts[5][0] * .7, y + o.pts[5][1] * .7); c.lineTo(x + o.pts[6][0] * .8, y + o.pts[6][1] * .8); c.lineTo(x, y - r * .15); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(14,10,20,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * .2, y - r * .4); c.lineTo(x + r * .1, y); c.lineTo(x - r * .05, y + r * .35); c.stroke(); }
    function drawCrystal(c, o) { const x = o.x, y = o.y; c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(x + 5, y + 3, 24, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#3a3448'; c.beginPath(); c.ellipse(x, y - 2, 20, 9, 0, 0, TAU); c.fill();
      for (const [ox, hgt, rot, wd] of [[-9, 30, -.25, 7], [0, 46, 0, 9], [9, 34, .22, 7], [-3, 22, -.5, 5], [6, 20, .5, 5]]) { c.save(); c.translate(x + ox, y - 2); c.rotate(rot); const g = c.createLinearGradient(-wd, 0, wd, 0); g.addColorStop(0, '#bff4ff'); g.addColorStop(.5, '#5ac8f0'); g.addColorStop(1, '#2a6a9a'); c.fillStyle = g; c.beginPath(); c.moveTo(-wd, 0); c.lineTo(-wd * .8, -hgt * .78); c.lineTo(0, -hgt); c.lineTo(wd * .8, -hgt * .78); c.lineTo(wd, 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(230,250,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -hgt); c.lineTo(0, -2); c.stroke(); c.restore(); } }
    function drawPillar(c, o, T) { const x = o.x, y = o.y, r = o.r, H = 70; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x + 8, y + 3, r * 1.3, r * .5, 0, 0, TAU); c.fill();
      const PL = T.pillar; c.fillStyle = lg(c, PL ? PL[0] : '#4a3a7a', PL ? PL[1] : '#7a6ab0', x - r, 0, x + r, 0); c.fillRect(x - r, y - H, r * 2, H); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x - r * .5, y - H, r * .25, H); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + r * .5, y - H, r * .5, H);
      c.fillStyle = '#5a4a90'; c.beginPath(); c.ellipse(x, y, r, r * .4, 0, 0, Math.PI); c.fill(); for (const yy of [y - 6, y - H + 6]) { c.fillStyle = T.brace; c.fillRect(x - r - 2, yy - 3, r * 2 + 4, 6); }
      c.fillStyle = lg(c, '#b0a0e0', '#6a5aa0', x, y - H - r * .4, x, y - H + r * .4); c.beginPath(); c.ellipse(x, y - H, r + 3, r * .45, 0, 0, TAU); c.fill(); c.fillStyle = PL ? PL[2] : '#d8b0ff'; c.beginPath(); c.arc(x, y - H - 2, 3, 0, TAU); c.fill(); }

    // ── 적 그림(종류마다 한 번) ──
    // 철갑회 원정의 녹슨 기계는 본편 유닛 그림을 녹 색으로(이름, 그림 크기 기준 반지름, tint)
    const FOE_ART = { rust: ['bot', 11, 0], gunbot: ['bot', 11, 1], hulk: ['walker', 21, 0], drone: ['flyer', 15, 1],
      ashgrub: ['sworker', 11, 0, 'swarm'], ashfly: ['drake', 17, 0, 'swarm'], ashbrute: ['brute', 22, 0, 'swarm'], ashspit: ['spitter', 13, 0, 'swarm'] };
    function foeSprite(type, flash) { const F = SP.FOES[type], r = F.r, pad = Math.ceil(r * .9) + 8, sz = r * 2 + pad * 2;
      return cached('f' + type + (flash ? 'w' : ''), sz, sz, r + pad, r + pad, c => {
        const W8 = flash ? '#fff' : null, sh = (a, b, x0, y0, x1, y1) => W8 || lg(c, a, b, x0, y0, x1, y1);
        const eye = (x, y, er, col) => { c.fillStyle = '#120c1a'; c.beginPath(); c.ellipse(x, y, er * 1.5, er * 1.1, 0, 0, TAU); c.fill(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 6; c.beginPath(); c.arc(x, y, er, 0, TAU); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(x + er * .3, y - er * .3, er * .35, 0, TAU); c.fill(); };
        if (!F.fly || type === 'guardian' || type === 'brood') { c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(0, r * .7, r * 1.05, r * .38, 0, 0, TAU); c.fill(); }
        const FA = FOE_ART[type];
        if (FA) { c.save(); const k = r / FA[1] * 1.15; c.scale(k, k); const ok = drawArt(c, FA[0], FA[3] === 'swarm' ? ASH : RUST, 0, FA[2], false, FA[3]); c.restore();
          if (!ok) { c.fillStyle = sh('#a0704a', '#4a3020', 0, -r, 0, r); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
          if (flash) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-r * 3, -r * 3, r * 6, r * 6); c.globalCompositeOperation = 'source-over'; }
          else if (FA[3] === 'swarm') { c.fillStyle = 'rgba(70,60,80,.5)'; for (let i = 0; i < 4; i++) { const a = i * 2.4, d = r * (.3 + (i % 3) * .2); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * .14, 0, TAU); c.fill(); } eye(r * .2, 0, r * .15, '#c878ff'); } // 잿빛 얼룩 + 잿빛 눈
          else { c.fillStyle = 'rgba(150,80,40,.55)'; for (let i = 0; i < 5; i++) { const a = i * 2.4, d = r * (.3 + (i % 3) * .2); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * .12, 0, TAU); c.fill(); } eye(r * .1, 0, r * .15, '#c878ff'); } // 녹 얼룩 + 잿빛 눈
          return; }
        if (type === 'pillbug') { c.fillStyle = sh('#b8b0c4', '#4a4458', 0, -r, 0, r); c.beginPath(); c.ellipse(0, 0, r * 1.1, r * .9, 0, 0, TAU); c.fill(); c.strokeStyle = '#1a1424'; c.lineWidth = 1.5; c.stroke();
          c.strokeStyle = W8 || 'rgba(30,24,40,.6)'; c.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * .35, -r * .85); c.quadraticCurveTo(i * r * .42, 0, i * r * .35, r * .85); c.stroke(); }
          c.strokeStyle = W8 || '#3a3446'; c.lineWidth = 1.4; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(r * .9, sd * r * .2); c.lineTo(r * 1.3, sd * r * .55); c.stroke(); } eye(r * .7, 0, r * .15, '#c878ff'); return; }
        if (type === 'sporeghost') { c.globalAlpha = .85; const g = c.createRadialGradient(0, 0, 1, 0, 0, r * 1.3); g.addColorStop(0, W8 || '#f4e8ff'); g.addColorStop(.55, W8 || 'rgba(190,140,230,.7)'); g.addColorStop(1, 'rgba(120,70,170,0)'); c.fillStyle = g;
          c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr2 = r * (i % 2 ? .85 : 1.2); c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath(); c.fill(); c.globalAlpha = 1; eye(-r * .25, -r * .1, r * .14, '#ff5ab0'); eye(r * .25, -r * .1, r * .14, '#ff5ab0'); return; }
        if (type === 'vine') { c.strokeStyle = W8 || '#3a3048'; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, L = r * (.9 + (i % 3) * .2); c.lineWidth = 6 - (i % 3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a + .5) * L * .6, Math.sin(a + .5) * L * .6, Math.cos(a) * L, Math.sin(a) * L); c.stroke(); } // 덩굴 줄기
          c.fillStyle = sh('#8a7e98', '#3a3046', 0, -r, 0, r); c.beginPath(); c.ellipse(0, 0, r * .75, r * .65, 0, 0, TAU); c.fill(); c.strokeStyle = '#141018'; c.lineWidth = 2; c.stroke();
          c.fillStyle = W8 || '#d0c8dc'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; c.beginPath(); c.moveTo(Math.cos(a) * r * .7, Math.sin(a) * r * .6); c.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .82); c.lineTo(Math.cos(a + .15) * r * .7, Math.sin(a + .15) * r * .6); c.fill(); } // 가시
          c.fillStyle = W8 || '#2a2230'; c.beginPath(); c.ellipse(0, r * .2, r * .35, r * .14, 0, 0, Math.PI); c.fill(); eye(0, -r * .15, r * .18, '#c878ff'); eye(-r * .35, -r * .1, r * .09, '#c878ff'); eye(r * .35, -r * .1, r * .09, '#c878ff'); return; }
        if (type === 'toad') { c.fillStyle = W8 || '#4a3a48'; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * r * .7, r * .55, r * .35, r * .2, 0, 0, TAU); c.fill(); }
          c.fillStyle = sh('#a89aa8', '#4e4252', 0, -r, 0, r); c.beginPath(); c.ellipse(0, r * .05, r * .95, r * .7, 0, 0, TAU); c.fill(); c.strokeStyle = '#1a1420'; c.lineWidth = 2; c.stroke();
          c.fillStyle = W8 || '#d8c8d0'; c.beginPath(); c.ellipse(0, r * .3, r * .6, r * .32, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(60,40,60,.5)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(-r * .6 + (i * 37 % 12) * r * .1, -r * .3 + (i % 3) * r * .15, r * .07, 0, TAU); c.fill(); }
          for (const sd of [-1, 1]) { c.fillStyle = sh('#b8aab8', '#5a4e5e', 0, -r, 0, -r * .4); c.beginPath(); c.arc(sd * r * .45, -r * .55, r * .25, 0, TAU); c.fill(); eye(sd * r * .45, -r * .58, r * .13, '#ff7a5a'); }
          c.strokeStyle = W8 || '#2a1a24'; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * .55, r * .05); c.quadraticCurveTo(0, r * .2, r * .55, r * .05); c.stroke(); return; }
        if (type === 'brood') { for (const sd of [-1, 1]) { c.fillStyle = W8 || 'rgba(200,180,230,.45)'; c.beginPath(); c.ellipse(sd * r * .85, -r * .4, r * .75, r * .32, sd * -.5, 0, TAU); c.fill(); c.strokeStyle = W8 || 'rgba(120,100,150,.8)'; c.lineWidth = 1.2; c.stroke(); }
          c.fillStyle = sh('#9a90a8', '#3e3648', 0, -r * .6, 0, r); c.beginPath(); c.ellipse(0, r * .25, r * .55, r * .75, 0, 0, TAU); c.fill(); c.strokeStyle = '#141018'; c.lineWidth = 2; c.stroke(); // 배
          c.strokeStyle = W8 || 'rgba(30,24,40,.6)'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, r * (.05 + i * .25), r * .52, r * .1, 0, 0, Math.PI); c.stroke(); }
          c.fillStyle = W8 || '#d8c0ff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-r * .35 + i * r * .17, r * .85, r * .09, 0, TAU); c.fill(); } // 알
          c.fillStyle = sh('#b0a6bc', '#4a4256', 0, -r, 0, -r * .3); c.beginPath(); c.ellipse(0, -r * .55, r * .4, r * .32, 0, 0, TAU); c.fill(); c.stroke();
          c.strokeStyle = W8 || '#4a4258'; c.lineWidth = 2; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * r * .15, -r * .8); c.quadraticCurveTo(sd * r * .35, -r * 1.2, sd * r * .55, -r * 1.15); c.stroke(); }
          eye(-r * .16, -r * .58, r * .11, '#c878ff'); eye(r * .16, -r * .58, r * .11, '#c878ff'); return; }
        if (type === 'sled') { c.strokeStyle = W8 || '#cfe8ff'; c.lineWidth = 2.4; c.lineCap = 'round'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(-r * 1.1, sd * r * .75); c.lineTo(r * .9, sd * r * .75); c.quadraticCurveTo(r * 1.35, sd * r * .75, r * 1.2, sd * r * .35); c.stroke(); }
          c.fillStyle = sh('#bcd8f0', '#4a6a8a', 0, -r, 0, r); rr(c, -r * .9, -r * .6, r * 1.7, r * 1.2, r * .4); c.fill(); c.strokeStyle = '#1a2a3a'; c.lineWidth = 1.5; c.stroke();
          c.fillStyle = W8 || '#6a88a8'; c.fillRect(-r * .6, -r * .25, r * .9, r * .5); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-r * .8, -r * .5, r * 1.2, r * .15); eye(r * .5, 0, r * .17, '#ff9a4a'); return; }
        if (type === 'phase') { c.globalAlpha = .85; const g = c.createRadialGradient(0, 0, 1, 0, 0, r * 1.3); g.addColorStop(0, W8 || '#e8fbff'); g.addColorStop(.55, W8 || 'rgba(120,200,230,.7)'); g.addColorStop(1, 'rgba(60,120,160,0)'); c.fillStyle = g;
          c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r); } c.closePath(); c.fill(); c.globalAlpha = 1; c.strokeStyle = W8 || 'rgba(200,240,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * .55, 0, TAU); c.stroke(); eye(0, 0, r * .2, '#c878ff'); return; }
        if (type === 'press') { c.fillStyle = W8 || '#22201c'; rr(c, -r * 1.1, -r * .95, r * 2.2, r * 1.9, 8); c.fill(); // 받침틀
          c.fillStyle = sh('#9a948a', '#4e4a44', 0, -r, 0, r); rr(c, -r * .95, -r * .8, r * 1.9, r * 1.6, 6); c.fill(); c.strokeStyle = '#141210'; c.lineWidth = 2; c.stroke();
          c.fillStyle = W8 || '#a0603a'; for (const sd of [-1, 1]) c.fillRect(sd * r * .75 - r * .1, -r * .8, r * .2, r * 1.6); // 녹슨 기둥
          c.fillStyle = sh('#c8c0b0', '#6a645a', 0, -r * .5, 0, r * .5); rr(c, -r * .6, -r * .5, r * 1.2, r, 4); c.fill(); c.strokeStyle = W8 || '#2a2620'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-r * .5, -r * .35 + i * r * .23); c.lineTo(r * .5, -r * .35 + i * r * .23); c.stroke(); }
          c.fillStyle = W8 || '#ffcf3a'; for (let i = 0; i < 6; i++) { c.save(); c.translate(-r * .95 + i * r * .38, r * .72); c.rotate(.6); c.fillRect(-2, -5, 4, 10); c.restore(); } eye(0, -r * .62, r * .14, '#ff5a3a'); eye(-r * .35, -r * .62, r * .1, '#c878ff'); eye(r * .35, -r * .62, r * .1, '#c878ff'); return; }
        if (type === 'spider') { c.strokeStyle = W8 || '#4a6078'; c.lineWidth = 4; c.lineCap = 'round'; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const a = (-.7 + i * .7); c.beginPath(); c.moveTo(Math.cos(a) * r * .5 * sd, Math.sin(a) * r * .5); c.lineTo(Math.cos(a) * r * 1.0 * sd, Math.sin(a) * r * .9 - r * .3); c.lineTo(Math.cos(a) * r * 1.3 * sd, Math.sin(a) * r * 1.1 + r * .2); c.stroke(); }
          c.fillStyle = sh('#d0e4f4', '#4a6078', 0, -r * .7, 0, r * .7); c.beginPath(); c.ellipse(0, 0, r * .75, r * .6, 0, 0, TAU); c.fill(); c.strokeStyle = '#1a2a3a'; c.lineWidth = 2; c.stroke();
          c.fillStyle = W8 || '#8ab8d8'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-r * .5 + i * r * .25, -r * .45); c.lineTo(-r * .42 + i * r * .25, -r * .75); c.lineTo(-r * .34 + i * r * .25, -r * .45); c.fill(); } // 얼음 가시
          c.fillStyle = W8 || '#2a3a4a'; rr(c, r * .2, -r * .12, r * .8, r * .24, 3); c.fill(); c.fillStyle = W8 || '#9ff0ff'; c.fillRect(r * .9, -r * .08, r * .14, r * .16); eye(-r * .15, -r * .05, r * .18, '#9ff0ff'); return; }
        if (type === 'anvil') { c.fillStyle = W8 || '#1a1a22'; rr(c, -r * .7, r * .2, r * 1.4, r * .75, 6); c.fill(); // 받침
          c.fillStyle = sh('#b8b8c8', '#4a4a5a', 0, -r, 0, r * .3); c.beginPath(); c.moveTo(-r * 1.25, -r * .7); c.lineTo(r * 1.0, -r * .7); c.quadraticCurveTo(r * 1.4, -r * .6, r * 1.35, -r * .3); c.lineTo(r * .55, -r * .15); c.lineTo(r * .45, r * .3); c.lineTo(-r * .55, r * .3); c.lineTo(-r * .65, -r * .2); c.quadraticCurveTo(-r * 1.2, -r * .3, -r * 1.25, -r * .7); c.closePath(); c.fill(); c.strokeStyle = '#141418'; c.lineWidth = 2; c.stroke();
          c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-r * 1.1, -r * .68, r * 2.0, r * .1); c.strokeStyle = W8 || '#ff7350'; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * .5, -r * .4); c.lineTo(r * .4, -r * .4); c.stroke(); // 철갑회 줄
          const g = c.createRadialGradient(0, -r * .02, 1, 0, -r * .02, r * .32); g.addColorStop(0, W8 || '#f0e8ff'); g.addColorStop(.5, W8 || '#9a7ad0'); g.addColorStop(1, W8 || '#3a2a5a'); c.fillStyle = g; c.beginPath(); c.arc(0, -r * .02, r * .3, 0, TAU); c.fill(); // 잿빛에 물든 연산핵
          eye(0, -r * .02, r * .12, '#c878ff'); for (const sd of [-1, 1]) { c.fillStyle = W8 || '#5a5a6a'; c.fillRect(sd * r * .55 - r * .08, r * .3, r * .16, r * .5); } return; }
        if (type === 'crawl') { c.strokeStyle = W8 || '#2a2236'; c.lineWidth = 2; c.lineCap = 'round'; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sd * r * .5, -r * .2 + i * r * .35); c.lineTo(sd * r * 1.05, -r * .35 + i * r * .45); c.lineTo(sd * r * 1.25, -r * .1 + i * r * .5); c.stroke(); }
          c.fillStyle = sh('#b0a8c0', '#4a4458', 0, -r, 0, r); c.beginPath(); c.ellipse(0, r * .1, r * .9, r, 0, 0, TAU); c.fill(); c.strokeStyle = '#1c1626'; c.lineWidth = 1.4; c.stroke();
          c.strokeStyle = 'rgba(20,14,30,.6)'; c.beginPath(); c.moveTo(0, -r * .35); c.lineTo(0, r * 1.05); c.stroke(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-r * .35, r * .05, r * .2, r * .45, -.2, 0, TAU); c.fill();
          c.fillStyle = W8 || '#3a3248'; c.beginPath(); c.ellipse(0, -r * .62, r * .55, r * .4, 0, 0, TAU); c.fill(); c.strokeStyle = W8 || '#8a7aa0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-r * .3, -r * .9); c.lineTo(-r * .55, -r * 1.35); c.moveTo(r * .3, -r * .9); c.lineTo(r * .55, -r * 1.35); c.stroke(); eye(0, -r * .62, r * .2, '#c878ff'); }
        else if (type === 'bat') { for (const sd of [-1, 1]) { c.fillStyle = sh('#5a4a70', '#2a2034', 0, -r, sd * r * 1.8, 0); c.beginPath(); c.moveTo(sd * r * .3, -r * .3); c.quadraticCurveTo(sd * r * 1.1, -r * 1.3, sd * r * 1.9, -r * .5); c.lineTo(sd * r * 1.55, r * .1); c.lineTo(sd * r * 1.2, -r * .05); c.lineTo(sd * r * .95, r * .35); c.lineTo(sd * r * .6, r * .1); c.lineTo(sd * r * .3, r * .3); c.closePath(); c.fill();
            c.strokeStyle = W8 || 'rgba(160,130,200,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sd * r * .35, -r * .25); c.lineTo(sd * r * 1.55, r * .08); c.moveTo(sd * r * .35, -r * .25); c.lineTo(sd * r * .95, r * .33); c.stroke(); }
          c.fillStyle = sh('#8a7aa0', '#3a2e4a', 0, -r * .6, 0, r * .6); c.beginPath(); c.ellipse(0, 0, r * .5, r * .65, 0, 0, TAU); c.fill(); c.fillStyle = W8 || '#3a2e4a'; c.beginPath(); c.moveTo(-r * .4, -r * .45); c.lineTo(-r * .25, -r * .95); c.lineTo(-r * .05, -r * .5); c.moveTo(r * .4, -r * .45); c.lineTo(r * .25, -r * .95); c.lineTo(r * .05, -r * .5); c.fill(); eye(-r * .2, -r * .15, r * .13, '#ff7ad0'); eye(r * .2, -r * .15, r * .13, '#ff7ad0'); }
        else if (type === 'brute' || type === 'elite') { const gold = type === 'elite';
          c.fillStyle = W8 || '#3a3446'; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * r * .95, r * .2, r * .32, r * .5, sd * .3, 0, TAU); c.fill(); }
          c.fillStyle = sh(gold ? '#c0a870' : '#a49cb4', gold ? '#5a4a2a' : '#46404e', 0, -r, 0, r); c.beginPath(); c.ellipse(0, 0, r * .95, r * .95, 0, 0, TAU); c.fill(); c.strokeStyle = '#1a1424'; c.lineWidth = 2; c.stroke();
          c.strokeStyle = W8 || (gold ? '#ffd968' : 'rgba(30,24,40,.7)'); c.lineWidth = gold ? 2.5 : 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, r * (-.2 + i * .35), r * (.85 - i * .08), Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
          c.fillStyle = W8 || (gold ? '#ffd968' : '#d8d0e0'); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * r * .45, -r * .7); c.lineTo(sd * r * .85, -r * 1.35); c.lineTo(sd * r * .2, -r * .85); c.fill(); }
          if (gold) { c.fillStyle = W8 || '#ffd968'; c.beginPath(); for (let i = 0; i < 5; i++) { const xx = -r * .4 + i * r * .2; c.moveTo(xx - r * .08, -r * .78); c.lineTo(xx, -r * 1.05); c.lineTo(xx + r * .08, -r * .78); } c.fill(); }
          eye(-r * .28, -r * .35, r * .14, gold ? '#ffd968' : '#c878ff'); eye(r * .28, -r * .35, r * .14, gold ? '#ffd968' : '#c878ff'); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-r * .4, -r * .1, r * .18, r * .4, -.3, 0, TAU); c.fill(); }
        else if (type === 'spit') { c.fillStyle = W8 || '#3a5030'; c.fillRect(-r * .2, 0, r * .4, r * .7);
          c.fillStyle = sh('#a8d080', '#3a5a2a', 0, -r, 0, r); c.beginPath(); c.ellipse(0, -r * .1, r, r * .9, 0, 0, TAU); c.fill(); c.strokeStyle = '#1a2a12'; c.lineWidth = 1.5; c.stroke();
          c.fillStyle = W8 || '#e8f8a0'; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3; c.beginPath(); c.arc(Math.cos(a) * r * .62, -r * .1 + Math.sin(a) * r * .55, r * (.1 + (i % 3) * .04), 0, TAU); c.fill(); }
          c.fillStyle = '#1a1410'; c.beginPath(); c.ellipse(0, -r * .05, r * .32, r * .26, 0, 0, TAU); c.fill(); c.fillStyle = '#d0ff60'; c.shadowColor = '#d0ff60'; c.shadowBlur = 8; c.beginPath(); c.arc(0, -r * .05, r * .14, 0, TAU); c.fill(); c.shadowBlur = 0; }
        else if (type === 'roller') { c.fillStyle = sh('#a8a0b8', '#3e3850', 0, -r, 0, r); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#1a1424'; c.lineWidth = 1.6; c.stroke();
          c.strokeStyle = W8 || 'rgba(30,24,40,.75)'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(0, 0, Math.max(1, r * (1 - Math.abs(i) * .28)), r, 0, -Math.PI / 2, Math.PI / 2); c.stroke(); }
          c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-r * .4, -r * .4, r * .25, r * .15, -.6, 0, TAU); c.fill(); eye(r * .45, -r * .1, r * .16, '#ff9a4a'); }
        else if (type === 'wisp') { c.globalAlpha = .85; const g = c.createRadialGradient(0, -r * .2, 1, 0, 0, r * 1.3); g.addColorStop(0, W8 || '#e8d8ff'); g.addColorStop(.6, W8 || 'rgba(160,120,230,.75)'); g.addColorStop(1, 'rgba(100,60,180,0)'); c.fillStyle = g;
          c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r, -r * 1.3, 0, -r * 1.2); c.quadraticCurveTo(r, -r * 1.3, r, 0); for (let i = 0; i < 4; i++) { const xx = r - (i + 1) * r * .5; c.quadraticCurveTo(xx + r * .25, r * (1.1 + (i % 2) * .3), xx, r * .5); } c.closePath(); c.fill(); c.globalAlpha = 1; eye(-r * .3, -r * .45, r * .13, '#ff5ab0'); eye(r * .3, -r * .45, r * .13, '#ff5ab0'); }
        else if (type === 'driller') { c.fillStyle = W8 || '#1e1a26'; c.fillRect(-r * 1.05, -r * .95, r * 1.9, r * .38); c.fillRect(-r * 1.05, r * .57, r * 1.9, r * .38);
          c.strokeStyle = W8 || '#4a4458'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const xx = -r + i * r * .22; c.beginPath(); c.moveTo(xx, -r * .95); c.lineTo(xx, -r * .57); c.moveTo(xx, r * .57); c.lineTo(xx, r * .95); c.stroke(); }
          c.fillStyle = sh('#8a8098', '#3a3446', 0, -r * .7, 0, r * .7); rr(c, -r * .95, -r * .62, r * 1.75, r * 1.24, 10); c.fill(); c.strokeStyle = '#141018'; c.lineWidth = 2; c.stroke();
          c.fillStyle = W8 || '#5a5068'; c.fillRect(-r * .7, -r * .4, r * .7, r * .8); c.fillStyle = W8 || '#c0b8d0'; for (const [xx, yy] of [[-.8, -.5], [-.8, .5], [.6, -.5], [.6, .5], [-.1, -.5], [-.1, .5]]) { c.beginPath(); c.arc(xx * r, yy * r, 2.2, 0, TAU); c.fill(); }
          c.fillStyle = sh('#e0d0a8', '#7a6440', r * .8, -r * .5, r * 1.7, r * .5); c.beginPath(); c.moveTo(r * .78, -r * .55); c.lineTo(r * 1.75, 0); c.lineTo(r * .78, r * .55); c.closePath(); c.fill(); c.strokeStyle = '#3a2a14'; c.lineWidth = 1.5; c.stroke();
          c.strokeStyle = W8 || '#6a5430'; c.lineWidth = 2.2; for (let i = 0; i < 4; i++) { const xx = r * (.9 + i * .2), hh = r * .5 * (1 - (xx - r * .78) / (r * .97)); c.beginPath(); c.moveTo(xx, -hh); c.lineTo(xx + r * .12, hh); c.stroke(); } eye(-r * .35, 0, r * .14, '#ff5a3a'); }
        else if (type === 'train') { c.fillStyle = W8 || '#1a1620'; for (const xx of [-.8, -.3, .3, .8]) { c.beginPath(); c.arc(xx * r, r * .62, r * .2, 0, TAU); c.fill(); }
          c.fillStyle = sh('#7a6a80', '#2e2836', 0, -r * .8, 0, r * .6); rr(c, -r * 1.15, -r * .75, r * 2.3, r * 1.35, 8); c.fill(); c.strokeStyle = '#120e16'; c.lineWidth = 2; c.stroke();
          c.fillStyle = W8 || '#4a3a58'; rr(c, -r * .9, -r * 1.15, r * 1.1, r * .5, 6); c.fill(); c.fillStyle = W8 || '#2a2232'; c.fillRect(r * .3, -r * 1.25, r * .3, r * .55);
          c.fillStyle = sh('#a09aa8', '#5a5262', 0, -r * .2, 0, r * .2); rr(c, -r * .1, -r * .32, r * 1.45, r * .34, 4); c.fill(); c.fillStyle = W8 || '#8a2a2a'; c.fillRect(-r * 1.15, r * .2, r * 2.3, r * .14);
          c.fillStyle = W8 || '#c0b8d0'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-r * .95 + i * r * .38, -r * .55, 2, 0, TAU); c.fill(); } eye(-r * .55, -r * .05, r * .14, '#ff5a3a'); eye(r * .0, -r * .9, r * .1, '#ff5a3a'); }
        else if (type === 'guardian') { const g = c.createRadialGradient(0, -r * .3, 2, 0, 0, r * 1.2); g.addColorStop(0, W8 || '#e8d8ff'); g.addColorStop(.5, W8 || '#8a6ad0'); g.addColorStop(1, W8 || '#2a1a50'); c.fillStyle = g;
          c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, rad = i % 2 ? r * .7 : r * 1.1; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath(); c.fill(); c.strokeStyle = '#1a1030'; c.lineWidth = 2; c.stroke();
          c.strokeStyle = W8 || 'rgba(255,220,255,.5)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 8; i += 2) { const a = i / 8 * TAU - Math.PI / 2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); } c.stroke(); eye(0, -r * .05, r * .24, '#ff4ad0'); } }); }

    // ── 동료 그림(파일이 있으면 그림, 없으면 코드 그림) ──
    // 사람형: 다리 둘이 번갈아 움직이고, 몸통·어깨 보호대·헬멧·바이저·무기를 코드로. 키 약 44
    const COMP_COL = { rifle: ['#3a6ab8', '#1e3a6a'], gren: ['#30589a', '#18305a'], medic: ['#eef2f8', '#9aa8c0'] };
    function drawSoldier(c, o, T) { const k = o.k, col = COMP_COL[k], f = o.face || 1, walk = o.walk || 0, mv = Math.abs(Math.sin(walk)), sw = Math.sin(walk) * 5, bob = -mv * 1.5, fire = (o.fireT || 0) > 0;
      c.save(); c.translate(o.x, o.y); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 1, 11, 3.5, 0, 0, TAU); c.fill(); c.scale(f, 1);
      const leg = (dx, ph, shade) => { c.save(); c.translate(dx, -14 + bob); c.rotate(ph * .09); c.fillStyle = shade ? '#1a2034' : '#2a3450'; rr(c, -2.6, 0, 5.2, 12, 2); c.fill(); c.fillStyle = shade ? '#2a2a30' : '#3a3a44'; rr(c, -3, 10, 7, 4, 1.5); c.fill(); c.restore(); };
      leg(-1.5, -sw, true); leg(1.5, sw, false);
      c.fillStyle = k === 'medic' ? '#c8d0e0' : '#2a3448'; rr(c, -11, -30 + bob, 7, 13, 2); c.fill(); if (k === 'medic') { c.fillStyle = '#ff4a4a'; c.fillRect(-9, -26 + bob, 3, 6); c.fillRect(-10.5, -24.5 + bob, 6, 3); }
      c.fillStyle = lg(c, col[0], col[1], 0, -31 + bob, 0, -14 + bob); rr(c, -7, -31 + bob, 14, 18, 4); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-5, -29 + bob, 3, 13); c.fillStyle = '#1a1a24'; c.fillRect(-7, -17 + bob, 14, 2.5);
      if (k === 'gren') { c.fillStyle = '#3a3020'; c.save(); c.translate(0, -23 + bob); c.rotate(-.6); c.fillRect(-8, -1.5, 16, 3); c.restore(); for (const [xx, yy] of [[-3, -26], [1, -22], [4, -19]]) { c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(xx, yy + bob, 1.8, 0, TAU); c.fill(); } }
      if (k === 'medic') { c.fillStyle = '#ff4a4a'; c.fillRect(-1, -27 + bob, 2, 7); c.fillRect(-3.5, -24.5 + bob, 7, 2); }
      c.fillStyle = k === 'medic' ? '#5a8ad0' : '#e8eef8'; c.beginPath(); c.ellipse(-5, -30 + bob, 4.5, 3, -.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(5, -30 + bob, 4.5, 3, .3, 0, TAU); c.fill();
      c.fillStyle = '#f0d4b0'; c.beginPath(); c.arc(1, -36 + bob, 5, 0, TAU); c.fill();
      c.fillStyle = lg(c, k === 'medic' ? '#ffffff' : col[0], k === 'medic' ? '#b8c4d8' : col[1], 0, -44 + bob, 0, -34 + bob); c.beginPath(); c.arc(0, -37.5 + bob, 6.2, Math.PI * .95, TAU * 1.02); c.lineTo(6, -35 + bob); c.lineTo(-6, -35 + bob); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke();
      if (k === 'gren') { c.fillStyle = '#ff9a3a'; c.fillRect(-1, -43.5 + bob, 2, 7); } if (k === 'medic') { c.fillStyle = '#ff4a4a'; c.fillRect(-1, -43 + bob, 2, 5); c.fillRect(-2.5, -41.5 + bob, 5, 2); }
      c.fillStyle = lg(c, '#9fe8ff', '#2a7ab0', 0, -38 + bob, 0, -34 + bob); rr(c, 1, -38.5 + bob, 6, 3.6, 1.5); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(2.5, -38 + bob, 2, 1);
      if (k === 'gren') { const th = fire ? -1.6 : -.4; c.save(); c.translate(3, -28 + bob); c.rotate(th); c.fillStyle = col[0]; rr(c, -2, 0, 4, 10, 2); c.fill(); c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(0, 11, 3, 0, TAU); c.fill(); c.restore(); }
      else if (k === 'medic') { c.fillStyle = col[1]; rr(c, 2, -27 + bob, 9, 3.5, 1.5); c.fill(); c.fillStyle = '#e0e6f0'; rr(c, 9, -29 + bob, 7, 6, 2); c.fill(); c.fillStyle = '#6aff9a'; c.beginPath(); c.arc(16, -26 + bob, 2, 0, TAU); c.fill(); glow(c, 16, -26 + bob, 6, '#6aff9a', .35 + .25 * Math.sin(T * 6)); }
      else { c.fillStyle = col[1]; rr(c, 1, -26 + bob, 8, 3.5, 1.5); c.fill(); c.fillStyle = '#3a4254'; rr(c, 3, -28 + bob, 15, 4, 1.5); c.fill(); c.fillStyle = '#5a6a84'; c.fillRect(5, -29 + bob, 6, 2); c.fillStyle = COMP_SHOT.rifle; c.fillRect(17, -27 + bob, 2, 2);
        if (fire) { c.globalCompositeOperation = 'lighter'; glow(c, 21, -26 + bob, 6, COMP_SHOT.rifle, .9); c.globalCompositeOperation = 'source-over'; } }
      c.restore(); }
    function drawTank(c, o, T) { const f = o.face || 1, roll = (o.walk || 0) * 3; c.save(); c.translate(o.x, o.y); c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(0, 2, 22, 6, 0, 0, TAU); c.fill(); c.scale(f, 1);
      c.fillStyle = '#1e222c'; rr(c, -20, -10, 40, 12, 6); c.fill(); c.fillStyle = '#3a404e'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-15 + i * 7.5, -4, 3.2, 0, TAU); c.fill(); }
      c.strokeStyle = '#5a6070'; c.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const xx = -19 + ((i * 5 + roll) % 40); c.beginPath(); c.moveTo(xx, -10); c.lineTo(xx, -8); c.moveTo(xx, 0); c.lineTo(xx, 2); c.stroke(); }
      c.fillStyle = lg(c, '#e8eef8', '#9aa8c0', 0, -22, 0, -9); c.beginPath(); c.moveTo(-18, -10); c.lineTo(-15, -20); c.lineTo(14, -20); c.lineTo(19, -10); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#3a6ab8'; c.fillRect(-15, -15, 29, 3); const back = (o.fireT || 0) > 0 ? -3 : 0;
      c.fillStyle = '#4a5468'; rr(c, 4 + back, -27, 20, 4, 1.5); c.fill(); c.fillStyle = '#2a3040'; c.fillRect(21 + back, -28, 4, 6);
      c.fillStyle = lg(c, '#5a8ad0', '#2a4a8a', 0, -32, 0, -19); c.beginPath(); c.ellipse(0, -24, 10, 7.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-3, -27, 4, 2, 0, 0, TAU); c.fill(); c.fillStyle = '#9fe8ff'; c.fillRect(-2, -24, 6, 2);
      if ((o.fireT || 0) > 0) { c.globalCompositeOperation = 'lighter'; glow(c, 28, -25, 9, '#ffd080', .9); c.globalCompositeOperation = 'source-over'; } c.restore(); }
    function drawGunship(c, o, T) { const f = o.face || 1, hgt = 34 + Math.sin(T * 3 + o.x * .01) * 3; c.save(); c.translate(o.x, o.y);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 2, 16, 4.5, 0, 0, TAU); c.fill(); c.translate(0, -hgt); c.scale(f, 1); c.rotate(.08);
      c.fillStyle = '#2a3448'; c.fillRect(-20, -1, 10, 3); c.fillStyle = '#e8eef8'; c.beginPath(); c.moveTo(-22, -6); c.lineTo(-18, -1); c.lineTo(-22, 2); c.fill();
      c.fillStyle = lg(c, '#e8eef8', '#8a98b8', 0, -8, 0, 6); c.beginPath(); c.ellipse(0, 0, 15, 6.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#3a6ab8'; c.fillRect(-12, -1, 22, 2.5); c.fillStyle = lg(c, '#bff0ff', '#2a7ab0', 0, -5, 0, 1); c.beginPath(); c.ellipse(8, -2, 5.5, 3.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(7, -4.5, 3, 1);
      c.fillStyle = '#3a4254'; c.fillRect(4, 5, 10, 2.5); if ((o.fireT || 0) > 0) { c.globalCompositeOperation = 'lighter'; glow(c, 16, 6, 5, COMP_SHOT.gunship, .9); c.globalCompositeOperation = 'source-over'; }
      c.fillStyle = '#2a3448'; c.fillRect(-1, -9, 2, 4); c.globalAlpha = .35; c.fillStyle = '#d8e8ff'; c.beginPath(); c.ellipse(0, -9.5, 20, 2.2, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(230,240,255,.8)'; c.lineWidth = 1.4; const a = T * 40; c.beginPath(); c.moveTo(-Math.cos(a) * 20, -9.5); c.lineTo(Math.cos(a) * 20, -9.5); c.stroke();
      glow(c, -14, 3, 4, '#7ad0ff', .6); c.restore(); }
    // 철갑회 봇 동료: 본편 그림(위에서 본 모습)을 옆으로 눕혀 그린다. rust: 깨우기 전 녹슨 모습
    const BOT_ART = { blade: ['bot', 0, 1.25], gunner: ['bot', 1, 1.25], repair: ['bot', 2, 1.25], heavy: ['walker', 0, .95], duelist: ['duelist', 0, 1.3],
      claw: ['claw', 0, 1.5, 'swarm'], spitter: ['spitter', 0, 1.25, 'swarm'], nurse: ['nurse', 0, 1.3, 'swarm'], brute: ['brute', 0, .95, 'swarm'], venom: ['venom', 0, 1.2, 'swarm'] };
    function drawBot(c, o, T, rust) { const A = BOT_ART[o.k], bug = A[3] === 'swarm', f = o.face || 1, mv = !rust && Math.abs(o.vx || 0) > 8, bob = mv ? -Math.abs(Math.sin(o.walk || 0)) * 1.5 : 0, big = o.k === 'heavy' || o.k === 'brute' ? 1.35 : o.k === 'duelist' || o.k === 'venom' ? 1.2 : 1;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(o.x, o.y + 1, 13 * big, 4, 0, 0, TAU); c.fill();
      c.save(); c.translate(o.x, o.y - 14 * big + bob); c.scale(f, 1); c.scale(A[2], A[2]); if (rust) c.globalAlpha = .85;
      if (!drawArt(c, A[0], rust ? (bug ? ASH : RUST) : RTS.TEAM[bug ? 3 : 1], T * 30, A[1], mv, A[3])) { c.fillStyle = rust ? RUST.main : bug ? '#d58cff' : '#ff7350'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); }
      c.restore(); if (rust && bug) { // 잿빛 고치: 반투명 껍질 + 실
        const cy = o.y - 14 * big; c.fillStyle = 'rgba(200,190,215,.45)'; c.beginPath(); c.ellipse(o.x, cy, 20 * big, 24 * big, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(230,225,240,.75)'; c.lineWidth = 1.2;
        for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(o.x, cy, 20 * big, 24 * big * (.25 + i * .18), (i - 2) * .25, 0, TAU); c.stroke(); } }
      else if (rust) { c.fillStyle = 'rgba(140,80,40,.6)'; for (let i = 0; i < 6; i++) { const a = i * 2.1; c.beginPath(); c.arc(o.x + Math.cos(a) * 9 * big, o.y - 14 * big + Math.sin(a) * 7, 2.2, 0, TAU); c.fill(); } }
      if ((o.fireT || 0) > 0 && !rust && (o.k === 'gunner' || o.k === 'spitter')) { c.globalCompositeOperation = 'lighter'; glow(c, o.x + f * 20, o.y - 14, 6, COMP_SHOT[o.k], .9); c.globalCompositeOperation = 'source-over'; }
      if (o.guard && !rust) { const gy = o.y - 34 * big; c.fillStyle = 'rgba(255,217,104,.9)'; c.beginPath(); c.moveTo(o.x, gy - 6); c.lineTo(o.x + 5, gy - 4); c.lineTo(o.x + 4.5, gy + 1.5); c.lineTo(o.x, gy + 5); c.lineTo(o.x - 4.5, gy + 1.5); c.lineTo(o.x - 5, gy - 4); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.stroke(); } } // 대신 막기 방패
    function drawComp(c, o, T) { if (BOT_ART[o.k]) return drawBot(c, o, T, false); const im = IMG('comp_' + o.k);
      if (im) { const fly = o.k === 'gunship', h = o.k === 'tank' ? 44 : fly ? 40 : 52, w = h * im.naturalWidth / im.naturalHeight, bob = fly ? -34 + Math.sin(T * 3) * 3 : -Math.abs(Math.sin(o.walk || 0)) * 2;
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(o.x, o.y + 1, w * .35, 4, 0, 0, TAU); c.fill(); c.save(); c.translate(o.x, o.y + bob); c.scale(o.face || 1, 1); c.rotate(Math.sin(o.walk || 0) * .04); c.drawImage(im, -w / 2, -h, w, h); c.restore(); return; }
      if (o.k === 'tank') drawTank(c, o, T); else if (o.k === 'gunship') drawGunship(c, o, T); else drawSoldier(c, o, T); }

    // ── 주인공: 달리며 쏘는 그림(여러 칸이면 다리가 번갈아), 없으면 서기 그림을 기울이고 튀게 ──
    // 견습 기사(철갑회): 사수봇 몸체를 청록으로 칠한 원격 기체. 감응 신호 고리가 머리 위에 뜬다
    function drawCadetI(c, S, T) { const h = S.hero, moving = hyp(h.vx, h.vy) > 5, bob = moving ? -Math.abs(Math.sin(h.walk)) * 2 : Math.sin(T * 2.4) * .8;
      c.save(); c.translate(h.x, h.y - 20 + bob); c.scale(h.face, 1); c.rotate(moving ? .06 : 0); c.scale(1.75, 1.75); if (!drawArt(c, 'bot', CADET_P, T * 30, 1, moving)) { c.fillStyle = CADET_P.main; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); } c.restore();
      const ry = h.y - 46 + bob, k = .5 + .5 * Math.sin(T * 4); c.strokeStyle = `rgba(127,228,255,${.45 + .35 * k})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(h.x, ry, 9, 3, 0, 0, TAU); c.stroke(); glow(c, h.x, ry, 3, '#ffffff', .6 + .3 * k);
      if (h.fireT > 0) { c.globalCompositeOperation = 'lighter'; glow(c, h.x + h.face * 30, h.y - 24, 9, beamCol('laser', S.weapons.laser, T, h.x), .8); glow(c, h.x + h.face * 30, h.y - 24, 4, '#ffffff', 1); c.globalCompositeOperation = 'source-over'; } }
    // 잿빛 결계(보스전): 바닥 원 + 둘레의 잿빛 가시 기둥. 처음 0.8초는 줄어들며 닫힌다
    function drawArena(c, S, T, dt) { const A = S.arena; ui.arenaT = (ui.arenaT || 0) + dt; const k = Math.min(1, ui.arenaT / .8), R = A.R * (1.6 - .6 * k);
      c.save(); c.globalAlpha = .18 * k; c.fillStyle = '#1a0a2a'; c.beginPath(); c.rect(A.x - 2000, A.y - 2000, 4000, 4000); c.arc(A.x, A.y, R, 0, TAU, true); c.fill('evenodd'); c.globalAlpha = .55 + .2 * Math.sin(T * 4);
      c.strokeStyle = '#b070ff'; c.lineWidth = 4; c.setLineDash([14, 10]); c.lineDashOffset = -T * 30; c.beginPath(); c.ellipse(A.x, A.y, R, R, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      const n = 28; for (let i = 0; i < n; i++) { const a = i / n * TAU + .05, x = A.x + Math.cos(a) * R, y = A.y + Math.sin(a) * R; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y + 2, 7, 3, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, '#d8c0ff', '#4a2a70', 0, y - 22, 0, y); c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x, y - 20 - (i % 3) * 5); c.lineTo(x + 6, y); c.closePath(); c.fill(); }
      c.restore(); }
    // 레벨이 오를수록 발밑 빛이 커지고 색이 바뀐다(8·16·24 레벨). 진화한 무기가 있으면 금빛 고리
    function heroAura(c, S, T) { const h = S.hero, tier = S.lvl >= 24 ? 3 : S.lvl >= 16 ? 2 : S.lvl >= 8 ? 1 : 0; if (!tier && !S.evolved.length) return; const col = ['#7affc0', '#7affc0', '#7ad0ff', '#ffd968'][tier];
      c.save(); c.globalAlpha = .18 + .06 * Math.sin(T * 3); c.fillStyle = col; c.beginPath(); c.ellipse(h.x, h.y + 2, 16 + tier * 7, (16 + tier * 7) * .4, 0, 0, TAU); c.fill();
      if (S.evolved.length) { c.globalAlpha = .7; c.strokeStyle = '#ffe680'; c.lineWidth = 2; c.beginPath(); c.ellipse(h.x, h.y + 2, 30 + tier * 6, (30 + tier * 6) * .4, 0, 0, TAU); c.stroke(); } c.restore(); }
    function drawHero(c, S, T) { const h = S.hero, moving = hyp(h.vx, h.vy) > 5, HH = 64;
      glow(c, h.x, h.y + 1, 22, S.fac === 'ironclad' ? '#3affd0' : '#7ad0ff', .12); c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(h.x, h.y + 2, 13, 4, 0, 0, TAU); c.fill();
      if (h.inv > 0 && Math.floor(T * 18) % 2) return; const HN = HERO_IMG[S.fac] || HERO_IMG.pioneers;
      if (S.fac === 'ironclad' && !IMG(HN[0])) return drawCadetI(c, S, T); // 견습 기사 그림 파일이 없으면 본편 유닛 그림
      if (S.fac === 'swarm' && !IMG(HN[0])) { c.save(); c.translate(h.x, h.y - 16); c.scale(h.face, 1); c.scale(1.9, 1.9); drawArt(c, 'claw', RTS.TEAM[3], T * 30, 0, moving, 'swarm'); c.restore(); return; }
      const run = IMG(HN[1]), one = HN[2] && IMG(HN[2]), stand = IMG(HN[0]); let im = stand, sx = 0, sw = stand ? stand.naturalWidth : 0, m = META(HN[0]);
      if (moving && run) { const fr = META(HN[1]).frames || 4; sw = run.naturalWidth / fr; sx = Math.floor(h.walk * .72) % fr * sw; /* 초당 약 8칸 */ im = run; m = META(HN[1]); }
      else if (moving && one) { im = one; sw = one.naturalWidth; m = META(HN[2]); }
      const animated = im === run && run, bob = moving && !animated ? -Math.abs(Math.sin(h.walk)) * 2.5 : 0, tilt = moving && !animated ? Math.sin(h.walk) * .06 + .05 : 0;
      c.save(); c.translate(h.x, h.y + 3 + bob); c.rotate(tilt * h.face); c.scale(h.face, moving ? 1 : 1 + .012 * Math.sin(T * 2.4));
      if (im) { const ih = im.naturalHeight, w = HH * sw / ih; c.drawImage(im, sx, 0, sw, ih, -w / 2, -HH, w, HH);
        if (h.fireT > 0) { const mz = m.muzzle || (im === stand ? [.9, .5] : [.95, .42]), mx = -w / 2 + w * mz[0], my = -HH * (1 - mz[1]); c.globalCompositeOperation = 'lighter'; const gk = S.weapons.laser ? 'laser' : S.weapons.spore ? 'spore' : 'rifle'; glow(c, mx + 3, my, 9, beamCol(gk, S.weapons[gk], T, h.x), .8); glow(c, mx + 3, my, 4, '#ffffff', 1); c.globalCompositeOperation = 'source-over'; } }
      else { c.fillStyle = '#dde4ee'; rr(c, -7, -44, 14, 34, 5); c.fill(); c.beginPath(); c.arc(0, -46, 7, 0, TAU); c.fill(); }
      c.restore(); }

    // 노래 꽃(포자군락 2장): 옆에 서 있으면 노래가 차오르고, 다 차면 두꺼비가 진정한다
    function drawFlower(c, f, T) { const k = .5 + .5 * Math.sin(T * 4); glow(c, f.x, f.y - 10, 40, '#ffb0e8', .12 + .08 * k); c.strokeStyle = `rgba(255,200,240,${.4 + .3 * k})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(f.x, f.y, 38, 15, 0, 0, TAU); c.stroke();
      c.strokeStyle = '#6aa860'; c.lineWidth = 3; c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x - 6, f.y - 18, f.x, f.y - 34); c.stroke(); c.fillStyle = '#7ac070'; c.beginPath(); c.ellipse(f.x - 8, f.y - 14, 7, 3, -.5, 0, TAU); c.fill();
      c.save(); c.translate(f.x, f.y - 38); c.rotate(Math.sin(T * 2) * .15); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.fillStyle = i % 2 ? '#ffb0e8' : '#e8a0ff'; c.beginPath(); c.ellipse(0, -8, 5, 9, 0, 0, TAU); c.fill(); } c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill(); c.restore();
      for (let i = 0; i < 3; i++) { const q = (T * .6 + i / 3) % 1; c.globalAlpha = 1 - q; label(c, '♪', f.x + Math.sin(i * 2 + T) * 14, f.y - 50 - q * 30, 12, '#ffd0f0'); c.globalAlpha = 1; }
      if (f.prog > 0) { c.strokeStyle = '#ffb0e8'; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y - 30, 30, -Math.PI / 2, -Math.PI / 2 + TAU * f.prog); c.stroke(); }
      label(c, f.prog > 0 ? '♪ 노래하는 중…' : '노래 꽃 · 옆에 서 있어요', f.x, f.y - 74, 10, '#ffd0f0'); }
    // 쫓기는 아기 벌레(포자군락 3장)
    function drawBaby(c, b, T) { const k = Math.sin(T * 14) * 1.5; glow(c, b.x, b.y - 8, 26, '#ffb0e8', .15); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(b.x, b.y + 1, 10, 3, 0, 0, TAU); c.fill();
      c.fillStyle = '#c8a0e8'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(b.x - 7 + i * 6, b.y - 6 + (i % 2 ? k : -k) * .5, 5.5 - i * .5, 0, TAU); c.fill(); } c.fillStyle = '#e8d0ff'; c.beginPath(); c.arc(b.x + 8, b.y - 9, 6.5, 0, TAU); c.fill();
      c.fillStyle = '#2a1a3a'; c.beginPath(); c.arc(b.x + 10, b.y - 10, 1.8, 0, TAU); c.fill(); c.fillStyle = '#8ad8ff'; c.beginPath(); c.arc(b.x + 11, b.y - 6 + (T * 3 % 1) * 4, 1.3, 0, TAU); c.fill(); // 눈물
      if (b.prog > 0) { c.strokeStyle = '#ffb0e8'; c.lineWidth = 4; c.beginPath(); c.arc(b.x, b.y - 10, 22, -Math.PI / 2, -Math.PI / 2 + TAU * b.prog); c.stroke(); }
      label(c, b.prog > 0 ? '🤗 괜찮아…' : '도와줘요! · ' + Math.ceil(b.t) + '초', b.x, b.y - 36, 10, '#ffe07a'); }
    // 송전탑(2장): 번호, 켜짐(청록 빛), 다음 차례면 금빛 고리, 채우는 동안 진행 고리
    function drawTower(c, S, tw, T) { const x = tw.x, y = tw.y, next = tw.n === S.towerNext && S.boss && S.boss.shield, k = .5 + .5 * Math.sin(T * 6);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 6, y + 2, 18, 6, 0, 0, TAU); c.fill();
      if (next) { c.strokeStyle = `rgba(255,217,104,${.5 + .4 * k})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 40, 16, 0, 0, TAU); c.stroke(); }
      c.strokeStyle = tw.lit ? '#9ff0ff' : '#6a7a8a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 3, y - 60); c.lineTo(x + 3, y - 60); c.lineTo(x + 12, y); c.moveTo(x - 9, y - 16); c.lineTo(x + 9, y - 16); c.moveTo(x - 7, y - 32); c.lineTo(x + 7, y - 32); c.moveTo(x - 10, y - 48); c.lineTo(x + 10, y - 48); c.moveTo(x - 9, y - 16); c.lineTo(x + 7, y - 32); c.moveTo(x + 9, y - 16); c.lineTo(x - 7, y - 32); c.stroke();
      if (tw.lit) { glow(c, x, y - 62, 16, '#7fe4ff', .35 + .2 * k); glow(c, x, y - 62, 5, '#ffffff', .9); } else { c.fillStyle = '#3a4250'; c.beginPath(); c.arc(x, y - 62, 4, 0, TAU); c.fill(); }
      if (tw.prog > 0 && !tw.lit) { c.strokeStyle = '#7fe4ff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 30, 30, -Math.PI / 2, -Math.PI / 2 + TAU * tw.prog); c.stroke(); }
      c.fillStyle = tw.lit ? 'rgba(20,80,90,.9)' : next ? 'rgba(90,70,10,.95)' : 'rgba(20,24,34,.9)'; c.beginPath(); c.arc(x, y - 78, 11, 0, TAU); c.fill(); c.strokeStyle = tw.lit ? '#9ff0ff' : next ? '#ffd968' : '#8a96a8'; c.lineWidth = 2; c.stroke();
      label(c, String(tw.n), x, y - 78, 13, tw.lit ? '#9ff0ff' : next ? '#ffd968' : '#e0e6f0'); }

    // ════════════ 그리기 ════════════
    function draw(S, T, dt) { const c = cx, h = S.hero; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      const sh = ui.shake > 0 ? (Math.random() - .5) * 10 * ui.shake : 0, camX = h.x, camY = h.y - 14;
      updateBg(S, camX - sh, camY - sh * .6); c.setTransform(SC, 0, 0, SC, (VW / 2 - camX + sh) * SC, (VH / 2 - camY + sh * .6) * SC);
      const L = camX - VW / 2 - 60, R = camX + VW / 2 + 60, Tp = camY - VH / 2 - 60, B = camY + VH / 2 + 80, vis = o => o.x > L && o.x < R && o.y > Tp && o.y < B;
      // 바닥에 붙는 것: 빛 조각·포격 자리·경고
      for (const m of S.gems) if (vis(m)) { const big = m.v > 1, s = big ? 7 : 5.5, col = big ? '#7affc0' : '#8ae8ff'; glow(c, m.x, m.y, s + 2, col, .18); c.fillStyle = col; c.beginPath(); c.moveTo(m.x, m.y - s); c.lineTo(m.x + s * .7, m.y); c.lineTo(m.x, m.y + s); c.lineTo(m.x - s * .7, m.y); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(m.x - 1, m.y - s * .6, 2, s * .5); }
      for (const mk of S.marks) { if (mk.t <= 0) continue; const k = 1 - mk.t / mk.T; c.strokeStyle = `rgba(255,70,50,${.5 + .4 * Math.sin(T * 20)})`; c.lineWidth = 3; c.fillStyle = 'rgba(255,60,40,.25)';
        if (mk.sq) { c.strokeRect(mk.x - mk.R, mk.y - mk.R, mk.R * 2, mk.R * 2); c.fillRect(mk.x - mk.R * k, mk.y - mk.R * k, mk.R * 2 * k, mk.R * 2 * k); } // 압착기: 네모가 안에서부터 찬다
        else { c.beginPath(); c.arc(mk.x, mk.y, mk.R, 0, TAU); c.stroke(); c.beginPath(); c.arc(mk.x, mk.y, mk.R * k, 0, TAU); c.fill(); } }
      if (S.towers) for (const tw of S.towers) drawTower(c, S, tw, T);
      if (S.flower) drawFlower(c, S.flower, T);
      for (const f of S.foes) if (f.beam) { const bm = f.beam, frost = f.type === 'spider'; c.save(); c.lineCap = 'round';
        for (const a of bm.angs) { const x2 = bm.x + Math.cos(a) * bm.L, y2 = bm.y + Math.sin(a) * bm.L;
          if (!bm.on) { c.globalAlpha = .25 + .2 * Math.sin(T * 20); c.strokeStyle = '#ff3a2a'; c.lineWidth = bm.w * 2; c.beginPath(); c.moveTo(bm.x, bm.y); c.lineTo(x2, y2); c.stroke(); }
          else { c.globalAlpha = .45; c.strokeStyle = frost ? '#9ff0ff' : '#c8a8ff'; c.lineWidth = bm.w * 2.6; c.beginPath(); c.moveTo(bm.x, bm.y); c.lineTo(x2, y2); c.stroke(); c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = bm.w * .8;
            c.beginPath(); if (frost) { c.moveTo(bm.x, bm.y); c.lineTo(x2, y2); } else { c.moveTo(bm.x, bm.y); for (let i = 1; i <= 12; i++) { const q = i / 12, j = i < 12 ? (Math.random() - .5) * 14 : 0; c.lineTo(bm.x + (x2 - bm.x) * q - Math.sin(a) * j, bm.y + (y2 - bm.y) * q + Math.cos(a) * j); } } c.stroke(); } }
        c.restore(); }
      for (const f of S.foes) if ((SP.FOES[f.type].ai || f.type) === 'roller' && f.mode === 'aim') { c.save(); c.globalAlpha = .3 + .2 * Math.sin(T * 20); c.strokeStyle = '#ff3a2a'; c.lineWidth = f.r * 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + f.ax * 280, f.y + f.ay * 280); c.stroke(); c.restore(); }
      const b = S.boss; if (b && !b.dead && b.ai) { if (b.type === 'driller' && b.ai.mode === 'aim') { c.save(); c.globalAlpha = .25 + .2 * Math.sin(T * 20); c.strokeStyle = '#ff3a2a'; c.lineWidth = b.r * 1.6; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + b.ai.dx * 380, b.y + b.ai.dy * 380); c.stroke(); c.restore(); }
        if (b.type === 'guardian' && b.ai.mode === 'warp') { c.strokeStyle = `rgba(255,90,220,${.5 + .4 * Math.sin(T * 20)})`; c.lineWidth = 3; c.beginPath(); c.arc(b.ai.wx, b.ai.wy, b.r, 0, TAU); c.stroke(); } }
      if (S.arena) drawArena(c, S, T, dt);
      // 서 있는 것: 발 위치 순서(아래가 앞). 벽 뒤에 서면 벽 윗면에 가려진다
      const items = [];
      for (const o of SP.obsNear(S, camX, camY, Math.max(VW, VH) * .75)) { const isB = o.k === 'wall' || o.k === 'crate', by = isB ? o.y + o.h : o.y; if ((isB ? o.x + o.w : o.x + 60) < L || (isB ? o.x : o.x - 60) > R || by < Tp - 20 || by - (isB ? o.h + 40 : 100) > B) continue; items.push({ y: by, o }); }
      for (const f of S.foes) if (vis(f)) items.push({ y: f.y + (SP.FOES[f.type].fly ? 30 : f.r * .4), f });
      for (const o of S.comps) items.push({ y: o.k === 'gunship' ? o.y + 40 : o.y, cp: o });
      for (const cg of S.cages) if (vis(cg)) items.push({ y: cg.y, cg }); for (const bb of S.babies || []) if (vis(bb)) items.push({ y: bb.y, bb }); for (const ch of S.chests) if (vis(ch)) items.push({ y: ch.y, ch });
      items.push({ y: h.y, hero: 1 }); items.sort((a, b2) => a.y - b2.y);
      for (const it of items) {
        if (it.o) { put(c, obsSprite(S, it.o), it.o.x, it.o.y); const o2 = it.o; if (o2.brk && o2.hp < o2.maxHp) { if (o2.flash > 0) { o2.flash -= dt; c.fillStyle = 'rgba(255,240,210,.35)'; c.fillRect(o2.x, o2.y - 30, o2.w, o2.h); } c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(o2.x + o2.w / 2 - 20, o2.y - 40, 40, 4); c.fillStyle = '#ffb070'; c.fillRect(o2.x + o2.w / 2 - 20, o2.y - 40, 40 * Math.max(0, o2.hp) / o2.maxHp, 4); } if (it.o.k === 'crystal') { const p = .5 + .5 * Math.sin(T * 2.2 + it.o.s * 9); glow(c, it.o.x, it.o.y - 22, 34, THEME[S.C.theme].shroom ? '#e090ff' : '#6ad8ff', .06 + .08 * p); glow(c, it.o.x, it.o.y - 30, 6, '#ffffff', .2 + .4 * p); } continue; }
        if (it.cp) { drawComp(c, it.cp, T); continue; } if (it.hero) { heroAura(c, S, T); drawHero(c, S, T); continue; }
        if (it.bb) { drawBaby(c, it.bb, T); continue; }
        if (it.cg && BOT_ART[it.cg.k]) { const cg = it.cg; glow(c, cg.x, cg.y - 14, 36, '#ffb070', .12 + .06 * Math.sin(T * 4)); drawBot(c, { k: cg.k, x: cg.x, y: cg.y, face: 1, walk: 0 }, T, true); // 녹슨 동료: 인사 신호로 깨운다
          if (cg.prog > 0) { c.strokeStyle = '#7fe4ff'; c.lineWidth = 5; c.beginPath(); c.arc(cg.x, cg.y - 16, 30, -Math.PI / 2, -Math.PI / 2 + TAU * cg.prog); c.stroke(); for (let i = 0; i < 3; i++) { const q = (T * 1.5 + i / 3) % 1; c.strokeStyle = `rgba(127,228,255,${.6 * (1 - q)})`; c.lineWidth = 2; c.beginPath(); c.arc(cg.x, cg.y - 16, 10 + q * 26, 0, TAU); c.stroke(); } }
          const bugC = BOT_ART[cg.k][3] === 'swarm'; label(c, bugC ? (cg.prog > 0 ? '🤗 안아 주는 중… ' + SP.COMPS[cg.k].name : '잿빛 고치 · ' + SP.COMPS[cg.k].name + ' 안아 줘!') : (cg.prog > 0 ? '👋 인사 중… ' : '녹슨 ') + SP.COMPS[cg.k].name + (cg.prog > 0 ? '' : ' · 인사해 줘!'), cg.x, cg.y - 52, 10, '#ffe07a'); continue; }
        if (it.cg) { const cg = it.cg; glow(c, cg.x, cg.y - 14, 36, '#8affb0', .12 + .06 * Math.sin(T * 4)); drawComp(c, { k: cg.k, x: cg.x, y: cg.y, face: 1, walk: 0 }, T); const hh = cg.k === 'gunship' ? 70 : 50;
          c.fillStyle = 'rgba(40,20,70,.25)'; c.fillRect(cg.x - 22, cg.y - hh, 44, hh + 6); c.strokeStyle = '#b89ae8'; c.lineWidth = 2.2; for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(cg.x - 22 + i * 8.8, cg.y - hh); c.lineTo(cg.x - 22 + i * 8.8, cg.y + 6); c.stroke(); }
          c.fillStyle = '#5a3a8a'; c.fillRect(cg.x - 24, cg.y - hh - 3, 48, 5); c.fillRect(cg.x - 24, cg.y + 4, 48, 5); c.fillStyle = '#c8a0ff'; c.fillRect(cg.x - 3, cg.y - hh / 2 - 4, 6, 8);
          if (cg.prog > 0) { c.strokeStyle = '#8affb0'; c.lineWidth = 5; c.beginPath(); c.arc(cg.x, cg.y - hh / 2, hh * .62, -Math.PI / 2, -Math.PI / 2 + TAU * cg.prog); c.stroke(); } label(c, SP.COMPS[cg.k].name + ' 도와줘요!', cg.x, cg.y - hh - 12, 10, '#ffe07a'); continue; }
        if (it.ch) { const ch = it.ch; glow(c, ch.x, ch.y - 6, 26 + Math.sin(T * 6) * 3, '#ffd968', .22); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(ch.x, ch.y + 2, 16, 4, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, '#a8702c', '#6a4418', 0, ch.y - 14, 0, ch.y + 2); rr(c, ch.x - 14, ch.y - 14, 28, 16, 3); c.fill();
          c.fillStyle = lg(c, '#ffe9a0', '#d8a030', 0, ch.y - 22, 0, ch.y - 12); rr(c, ch.x - 15, ch.y - 22, 30, 9, 4); c.fill(); c.fillStyle = '#ffd968'; c.fillRect(ch.x - 15, ch.y - 9, 30, 2.5); c.fillRect(ch.x - 2.5, ch.y - 16, 5, 7); continue; }
        const f = it.f, F = SP.FOES[f.type], sp = foeSprite(f.type, false), hov = F.fly && !F.boss ? -18 + Math.sin(f.ph * 4) * 3 : f.type === 'guardian' || f.type === 'brood' ? -20 + (f.type === 'brood' ? Math.sin(f.ph * 3) * 4 : 0) : 0;
        if (F.fly && !F.boss) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(f.x, f.y + 2, f.r, f.r * .35, 0, 0, TAU); c.fill(); }
        c.save(); c.translate(f.x, f.y + hov); if (f.type === 'driller') c.rotate(Math.atan2(h.y - f.y, h.x - f.x)); else if (f.type === 'roller' && f.mode === 'roll') c.rotate(S.t * 12); else if (f.type === 'train' || FOE_ART[f.type] || f.type === 'sled' || f.type === 'spider' || f.type === 'pillbug' || f.type === 'toad') c.scale(h.x < f.x ? -1 : 1, 1); else if (f.type === 'bat') c.scale(1, 1 + Math.sin(f.ph * 18) * .15);
        if (F.ghost) c.globalAlpha = .8; put(c, sp, 0, 0); if (f.flash > 0) { c.globalAlpha = .5; put(c, foeSprite(f.type, true), 0, 0); } c.restore(); // 맞으면 잠깐 하얗게 겹친다
        if (F.boss && S.C.calm) { if (f.rage) { glow(c, f.x, f.y - 6, f.r + 22 + Math.sin(T * 10) * 3, '#ff4a3a', .22); label(c, '💢', f.x + f.r * .7, f.y - f.r * 1.4, 18); } else { glow(c, f.x, f.y - 6, f.r + 18, '#9ad0ff', .18); label(c, '💤', f.x + f.r * .7, f.y - f.r * 1.4 - Math.sin(T * 2) * 3, 16); } }
        if (f.shield) { const k = .5 + .5 * Math.sin(T * 5); c.save(); c.globalAlpha = .25 + .15 * k + (f.blockT > 0 ? .3 : 0); c.strokeStyle = '#9ff0ff'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + T * .5; c.lineTo(f.x + Math.cos(a) * (f.r + 18), f.y - 10 + Math.sin(a) * (f.r + 12)); } c.closePath(); c.stroke(); c.globalAlpha *= .4; c.fillStyle = '#7fe4ff'; c.fill(); c.restore(); f.blockT = Math.max(0, (f.blockT || 0) - dt); }
        if ((SP.FOES[f.type].ai || f.type) === 'spit' && f.warn) glow(c, f.x, f.y, f.r + 6, F.bcol || '#d0ff60', .3 + .2 * Math.sin(T * 25));
        if (f.orbs) for (const o of f.orbs) { glow(c, o.x, o.y - 20, 14, '#d890ff', .3); c.fillStyle = '#f0d0ff'; c.beginPath(); c.moveTo(o.x, o.y - 32); c.lineTo(o.x + 7, o.y - 20); c.lineTo(o.x, o.y - 8); c.lineTo(o.x - 7, o.y - 20); c.closePath(); c.fill(); }
        if ((F.elite || f.type === 'brute') && f.hp < f.maxHp) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(f.x - f.r, f.y - f.r * 2 - 8, f.r * 2, 4); c.fillStyle = '#ff6a5a'; c.fillRect(f.x - f.r, f.y - f.r * 2 - 8, f.r * 2 * f.hp / f.maxHp, 4); } }
      for (const d of S.discs) { if (d.evo) glow(c, d.x, d.y, 22, '#fff0a0', .22 + .1 * Math.sin(T * 9));
        if (d.k === 'petal') { glow(c, d.x, d.y, 13, '#ff9ad8', .25); c.save(); c.translate(d.x, d.y); c.rotate(T * 6); c.fillStyle = '#ffc0e8'; for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -5, 3, 5.5, 0, 0, TAU); c.fill(); } c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, 0, 2.4, 0, TAU); c.fill(); c.restore(); continue; } // 꽃잎 칼날
        if (d.k === 'saw') { glow(c, d.x, d.y, 13, '#e8eef4', .22); c.save(); c.translate(d.x, d.y); c.rotate(T * 14); c.fillStyle = '#c8d0da'; c.beginPath(); for (let i = 0; i < 16; i++) { const rr2 = i % 2 ? 6 : 9; c.lineTo(Math.cos(i / 16 * TAU) * rr2, Math.sin(i / 16 * TAU) * rr2); } c.closePath(); c.fill(); c.strokeStyle = '#5a6070'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#ff7350'; c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill(); c.restore(); continue; } // 회전 칼날: 은색 톱니
        glow(c, d.x, d.y, 13, '#9fe0ff', .3); c.fillStyle = '#e8fbff'; c.beginPath(); c.arc(d.x, d.y, 7, 0, TAU); c.fill(); c.strokeStyle = '#4ab0e0'; c.lineWidth = 2; c.beginPath(); c.arc(d.x, d.y, 7, 0, TAU); c.stroke(); }
      for (const s of S.shots) if (vis(s)) drawShot(c, s, T);
      for (const e of S.ebul) { if (!vis(e)) continue; glow(c, e.x, e.y - 8, e.r + 5, e.col, .35); c.fillStyle = e.col; c.beginPath(); c.arc(e.x, e.y - 8, e.r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(e.x, e.y - 8, e.r * .4, 0, TAU); c.fill(); }
      for (const f of S.fx) { const k = f.t / f.life;
        if (f.k === 'boom') { glow(c, f.x, f.y, f.R * (.5 + k * .6), f.acid ? '#c8ff60' : '#ffb060', .5 * (1 - k)); c.strokeStyle = f.acid ? `rgba(230,255,170,${1 - k})` : `rgba(255,230,160,${1 - k})`; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, f.R * (.4 + k * .7), 0, TAU); c.stroke(); }
        else if (f.k === 'slash') { c.strokeStyle = f.bug ? `rgba(255,190,240,${1 - k})` : `rgba(255,255,255,${1 - k})`; c.lineWidth = f.big ? 4 : 3; c.beginPath(); c.arc(f.x, f.y, f.big ? 18 : 13, f.f > 0 ? -1.2 : Math.PI - .2, f.f > 0 ? .2 : Math.PI + 1.2); c.stroke(); }
        else if (f.k === 'bolt' && f.chain) { c.strokeStyle = `rgba(120,200,255,${(1 - k) * .5})`; c.lineWidth = 8; c.beginPath(); f.pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.strokeStyle = `rgba(230,250,255,${1 - k})`; c.lineWidth = 2.5; c.beginPath(); // 전격 사슬: 각진 지그재그
          f.pts.forEach((p, i) => { if (!i) { c.moveTo(p.x, p.y); return; } const q = f.pts[i - 1]; for (let s2 = 1; s2 <= 4; s2++) { const t2 = s2 / 4, sg = s2 % 2 ? 6 : -6, dx = p.x - q.x, dy = p.y - q.y, dl = hyp(dx, dy) || 1; c.lineTo(q.x + dx * t2 - dy / dl * (s2 < 4 ? sg : 0), q.y + dy * t2 + dx / dl * (s2 < 4 ? sg : 0)); } }); c.stroke(); }
        else if (f.k === 'bolt') { c.strokeStyle = `rgba(200,240,255,${1 - k})`; c.lineWidth = 3; c.beginPath(); f.pts.forEach((p, i) => { const j = i ? (Math.random() - .5) * 8 : 0; i ? c.lineTo(p.x + j, p.y + j) : c.moveTo(p.x, p.y); }); c.stroke(); c.strokeStyle = `rgba(120,180,255,${(1 - k) * .5})`; c.lineWidth = 7; c.stroke(); }
        else if (f.k === 'lob') { const x = f.x0 + (f.x - f.x0) * k, y = f.y0 + (f.y - f.y0) * k - Math.sin(k * Math.PI) * 60; c.fillStyle = f.acid ? '#c8ff60' : '#ffe080'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); c.globalAlpha = .4; c.strokeStyle = f.acid ? '#c8ff60' : '#ffb060'; c.beginPath(); c.arc(f.x, f.y, f.R * .3, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
      for (const f of ui.fx) { f.t += dt; const k = f.t / f.life;
        if (f.k === 'pop') { c.globalAlpha = Math.max(0, 1 - k); c.strokeStyle = '#d8c8f0'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, f.r * (1 + k * 1.2), 0, TAU); c.stroke(); c.fillStyle = '#c8b8e8'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.fillRect(f.x + Math.cos(a) * f.r * (1 + k * 2) - 1.5, f.y + Math.sin(a) * f.r * (1 + k * 2) - 1.5, 3, 3); } c.globalAlpha = 1; }
        else if (f.k === 'slamfx') { c.strokeStyle = `rgba(255,220,150,${Math.max(0, 1 - k)})`; c.lineWidth = 5; const R2 = f.R * (.6 + k * .7); c.strokeRect(f.x - R2, f.y - R2, R2 * 2, R2 * 2); glow(c, f.x, f.y, f.R * (.6 + k * .5), '#ffb060', .4 * Math.max(0, 1 - k)); }
        else if (f.k === 'spark') { glow(c, f.x, f.y, 7 * (1 - k) + 2, '#fff2c0', .8 * (1 - k)); }
        else if (f.k === 'ring') { c.strokeStyle = `rgba(${f.col || '140,255,180'},${Math.max(0, 1 - k)})`; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y - 14, 10 + k * 60, 0, TAU); c.stroke(); }
        else if (f.k === 'boomfx') { glow(c, f.x, f.y, f.R * (.5 + k * .7), '#ff9a50', .55 * Math.max(0, 1 - k)); c.strokeStyle = `rgba(255,220,150,${Math.max(0, 1 - k)})`; c.lineWidth = 5; c.beginPath(); c.arc(f.x, f.y, f.R * (.3 + k * .8), 0, TAU); c.stroke(); }
        else if (f.k === 'text') { c.globalAlpha = Math.max(0, 1 - k); label(c, f.s, f.x, f.y - k * 20, 12, f.col); c.globalAlpha = 1; } }
      ui.fx = ui.fx.filter(f => f.t < f.life);
      // ── 화면 고정 ──
      c.setTransform(SC, 0, 0, SC, 0, 0);
      if (!vig) { const g = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .32, VW / 2, VH / 2, Math.max(VW, VH) * .72); g.addColorStop(0, 'rgba(6,4,12,0)'); g.addColorStop(1, 'rgba(6,4,12,.6)'); vig = g; } c.fillStyle = vig; c.fillRect(0, 0, VW, VH);
      if (ui.flash > 0) { c.fillStyle = `rgba(255,60,60,${ui.flash * .45})`; c.fillRect(0, 0, VW, VH); }
      hud(S, c, T, camX, camY);
      if (S.state === 'say') sayBox(c, S, T);
      if (S.state === 'won') { c.fillStyle = `rgba(255,240,200,${Math.max(0, .5 - (S.endT || 0))})`; c.fillRect(0, 0, VW, VH); label(c, '🎖️ 승리!', VW / 2, VH / 2 - 20, 34, '#ffd968'); } }
    function heart(c, x, y, full) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-8.5, -.7, -3.9, -7.4, 0, -2.5); c.bezierCurveTo(3.9, -7.4, 8.5, -.7, 0, 5); c.fillStyle = full ? '#ff5a6a' : 'rgba(255,255,255,.15)'; c.fill(); c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(); c.restore(); }
    function hud(S, c, T, camX, camY) { const h = S.hero;
      const twN = S.towers && S.boss && S.boss.shield && S.towers.find(t => t.n === S.towerNext);
      for (const o of [...S.cages.map(q => ({ x: q.x, y: q.y, col: '#8affb0', ic: SP.COMPS[q.k].icon })), ...S.chests.map(q => ({ x: q.x, y: q.y, col: '#ffd968', ic: '🎁' })), ...(twN ? [{ x: twN.x, y: twN.y - 30, col: '#7fe4ff', ic: String(twN.n) }] : []), ...(S.flower && S.boss && S.boss.rage ? [{ x: S.flower.x, y: S.flower.y - 30, col: '#ffb0e8', ic: '🌸' }] : []), ...(S.babies || []).map(q => ({ x: q.x, y: q.y, col: '#ffe07a', ic: '🐛' }))]) { const dx = o.x - camX, dy = o.y - camY; if (Math.abs(dx) < VW / 2 - 20 && Math.abs(dy) < VH / 2 - 20) continue;
        const a = Math.atan2(dy, dx), m = Math.min((VW / 2 - 30) / Math.abs(Math.cos(a) || 1e-6), (VH / 2 - 36) / Math.abs(Math.sin(a) || 1e-6)), x = VW / 2 + Math.cos(a) * m, y = VH / 2 + Math.sin(a) * m + 6, p = 1 + .12 * Math.sin(T * 6);
        c.save(); c.translate(x, y); c.rotate(a); c.scale(p, p); c.fillStyle = o.col; c.beginPath(); c.moveTo(14, 0); c.lineTo(-6, -10); c.lineTo(-6, 10); c.fill(); c.restore(); c.font = '15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.ic, x - Math.cos(a) * 20, y - Math.sin(a) * 20); }
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, VW, 7); c.fillStyle = '#7affc0'; c.fillRect(0, 0, VW * S.xp / S.need, 7);
      for (let i = 0; i < h.maxHp; i++) heart(c, 16 + i * 19, 22, i < h.hp); if (S.aegis) glow(c, 16 + h.maxHp * 19, 22, 8, '#9fe0ff', .8);
      label(c, `레벨 ${S.lvl}`, 14, 42, 12, '#7affc0', 'left');
      const tl = Math.max(0, S.C.bossAt - S.t); label(c, S.boss ? (S.boss.dead ? '' : '보스전!') : `보스까지 ${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, '0')}`, VW / 2, 22, 14, S.boss ? '#ff8a6a' : '#ffd968');
      label(c, `💀 ${S.kills}`, VW - 48, 22, 12, '#fff', 'right'); label(c, `${S.rescued.length}/${S.C.cages.length} 🤝`, VW - 48, 40, 11, '#b8ff9a', 'right');
      c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(VW - 22, 22, PAUSE.r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(VW - 27, 16, 3.5, 12); c.fillRect(VW - 20.5, 16, 3.5, 12);
      let ix = 12; for (const k in S.weapons) { label(c, SP.WEAPONS[k].icon, ix + 8, VH - 16, 15); label(c, S.weapons[k] >= 6 ? '★' : String(S.weapons[k]), ix + 19, VH - 9, S.weapons[k] >= 6 ? 11 : 9, '#ffd968'); ix += 30; } for (const o of S.comps) { label(c, SP.COMPS[o.k].icon, ix + 8, VH - 16, 15); ix += 26; }
      if (S.boss && !S.boss.dead) { const w = Math.min(VW - 80, 420), x = VW / 2 - w / 2; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, 34, w, 10); c.fillStyle = '#ff5a3a'; c.fillRect(x + 1, 35, (w - 2) * Math.max(0, S.boss.hp) / S.boss.maxHp, 8); label(c, SP.FOES[S.boss.type].name, VW / 2, 52, 11, '#ffb0a0'); }
      ui.msgs.forEach((m, i) => { const y = VH - 52 - (ui.msgs.length - 1 - i) * 30; c.globalAlpha = Math.min(1, m.t * 2); c.font = 'bold 13px sans-serif'; const tw = Math.min(VW - 20, c.measureText(m.s).width + 28); c.fillStyle = 'rgba(8,12,24,.82)'; rr(c, VW / 2 - tw / 2, y - 13, tw, 26, 8); c.fill(); label(c, m.s, VW / 2, y, 13, m.col); c.globalAlpha = 1; });
      if (joy.on) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(joy.ox, joy.oy, 40, 0, TAU); c.stroke(); const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = hyp(dx, dy), k = d > 40 ? 40 / d : 1; c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(joy.ox + dx * k, joy.oy + dy * k, 16, 0, TAU); c.fill(); }
      else if (S.t < 8 && S.state === 'play') label(c, '👆 화면을 누른 채 끌어서 움직여요', VW / 2, VH * .7, 16, '#fff'); }
    function faceImg(c, n, bx, by, bw, bh) { const im = IMG(n); if (!im) return false; const m = META(n), f = m.face || [.5, .2, .3], iw = im.naturalWidth, ih = im.naturalHeight, sz = f[2] * ih, k = Math.max(bw, bh) / sz, sw = bw / k, sh = bh / k; c.drawImage(im, f[0] * iw - sw / 2, f[1] * ih - sh / 2, sw, sh, bx, by, bw, bh); return true; }
    function sayBox(c, S, T) { const l = S.C.say[S.sayI]; if (!l) return; const who = SPEAK[l[0]] || { col: '#fff' };
      c.fillStyle = 'rgba(6,9,16,.45)'; c.fillRect(0, 0, VW, VH); const bw = Math.min(VW - 20, 560), bx = VW / 2 - bw / 2, bh = 84, by = VH - bh - 12;
      c.fillStyle = 'rgba(10,16,30,.95)'; rr(c, bx, by, bw, bh, 10); c.fill(); c.strokeStyle = who.col; c.lineWidth = 1.5; c.stroke();
      c.save(); rr(c, bx + 10, by + 10, 64, 64, 8); c.clip(); c.fillStyle = '#1a2440'; c.fillRect(bx + 10, by + 10, 64, 64); if (who.face && faceImg(c, who.face, bx + 10, by + 10, 64, 64)) { /* 그림 파일 얼굴 */ }
      else if (who.art === 'anvil') { c.save(); c.translate(bx + 42, by + 46); put(c, foeSprite('anvil', false), 0, 0); c.restore(); }
      else if (who.art === 'brood') { c.save(); c.translate(bx + 42, by + 48); c.scale(.7, .7); put(c, foeSprite('brood', false), 0, 0); c.restore(); }
      else if (who.art) { const big = who.art === 'hero_i' || who.art === 'hero_s', sw = who.fac === 'swarm'; c.save(); c.translate(bx + 42, by + 44); c.rotate(-Math.PI / 2); c.scale(big ? 1.7 : 2.4, big ? 1.7 : 2.4); if (!drawArt(c, who.art, RTS.TEAM[sw ? 3 : 1], T * 30, who.tint, false, sw ? 'swarm' : 'ironclad')) glow(c, 0, 0, 10, who.col, .8); c.restore(); }
      else glow(c, bx + 42, by + 42, 20, 'rgba(200,140,255,.9)', .8); c.restore();
      c.font = 'bold 12px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = who.col; c.fillText(l[0], bx + 86, by + 10);
      c.font = '14px sans-serif'; c.fillStyle = '#eef3fa'; let line = '', y = by + 30; for (const wd of l[1].split(' ')) { const t2 = line ? line + ' ' + wd : wd; if (c.measureText(t2).width > bw - 100 && line) { c.fillText(line, bx + 86, y); line = wd; y += 18; } else line = t2; } c.fillText(line, bx + 86, y); // 낱말 단위로 줄바꿈
      if (Math.floor(T * 2) % 2) { c.font = '11px sans-serif'; c.fillStyle = '#9fb0c8'; c.textAlign = 'right'; c.fillText('눌러서 계속 ▸', bx + bw - 10, by + bh - 16); } }

    // 시즌 3 첫 장면: 특별 작전 마지막 장 다시 하기(진영을 그 장의 진영으로 바꾸고 바로 출격)
    const replay = (fac, ch) => { if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low()); const p = load(); p.fac = fac; save(p); start(ch, { s3: true }); };
    return { open: () => { if (RTS.SP_IMG) RTS.SP_IMG.preload(api.low()); menu(); }, close, replay, live: () => !!(ui.S && ['play', 'say', 'pause', 'level'].includes(ui.S.state)),
      track: () => (ui.S ? (ui.S.boss && !ui.S.boss.dead ? 'boss' : 'adventure') : (['ironclad', 'swarm'].includes(load().fac) ? load().fac : 'pioneers')), shown: () => !root.hidden, stop: () => { if (!root.hidden) close(); },
      dbg: { ui, start, setBot: (on, speed) => { ui.bot = on; ui.speed = speed || 1; } } }; // dbg: 화면 확인·자동 조종용
  };
})();
