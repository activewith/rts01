// s3fac.js — 시즌 3 「빛의 대지」 두 번째 묶음(2026-12-24): 1인 · 철갑회 「약속의 기억」 5장, 1인 · 포자군락 「노래의 기억」 5장.
// 개척단 5장을 깨면 둘 다 열린다. 이야기는 프로젝트 문서 claude/커맨더-시즌3-나머지-이야기.md. 공통 장치(빛 탑·빛지기·견습 지휘관·기록판·결정)는 season3.js(RTS.S3K).
// 전체의 비밀 '지워진 하루': 두 묶음의 끝에서 받는 기억마다 같은 하루가 비어 있다 → 2인·본편에서 밝혀진다.
// 새 장치:
//   잠든 봇(flags.sleep = [[x, y, def, 깨어남]]): 빛이 닿으면 우리 편으로 깨어난다.
//   이름 찾기(flags.named): 기록판에서 읽은 이름을 봇에게 불러 준다. 틀리면 벌 없이 다시 묻는다.
//   약속의 종(flags.vows): 세 종을 번갈아 노리는 공격. 8초 전에 어느 종인지 알린다.
//   노래 소절: 밝힌 웅덩이마다 우리 편이 조금씩 회복한다. 아기 벌레(s_baby): 보미나 견습 감응체 곁에 오면 따라온다.
//   보스 「맏형」: 약속 기둥을 1·2·3 차례로 밝히는 동안만 막이 풀린다. 「귀 막은 파수꾼」: 노래 꽃을 둘 이상 밝힌 동안만 노래를 듣는다(막이 풀린다). 둘 다 내려찍기(붉은 원 2초).
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp, K = RTS.S3K, me = 0, { mk } = RTS.S2K;
  const { litAt, litN, res, npc, supply, addLead, slamTick, ashMarks, towerMarks, lightGoal, haveTower, ashSpawn, tablet, have, survive, reach, killIds, idMarks, both, SOLO, ask, chosen, guard, ME, SENT } = K;
  const BELKA = '지휘관 벨카', NUT = '정비봇 너트', SERA = '여왕 세라', BOMI = '양육충 보미', ELDER = '맏형 파수꾼', DEAF = '귀 막은 파수꾼';
  RTS.mod({ entities: {
    g_elder: guard({ name: ELDER, abbr: '맏', art: 'g_elder', r: 1.8, hp: 5600, armor: 4, speed: 1.3, sight: 11, boss: true, weapon: { damage: 46, range: 2.2, cooldown: 1.8, splash: 1.4, air: false }, desc: '철갑회를 만들 때 본이 된 가장 큰 파수꾼. 약속 기둥 셋을 차례로 밝혀야 막이 풀린다. 붉은 원이 보이면 비켜라' }),
    g_deaf: guard({ name: DEAF, abbr: '귀', art: 'g_deaf', r: 1.8, hp: 5200, armor: 4, speed: 1.5, sight: 11, boss: true, weapon: { damage: 42, range: 5.5, cooldown: 1.9, splash: 1.3, speed: 12, art: 'shell' }, desc: '노래가 기억을 지운다고 믿어 돌로 귀를 막았다. 노래 꽃을 둘 이상 밝히면 노래를 듣는다' }),
    n_vow: { kind: 'building', name: '약속의 종', abbr: '종', art: 'n_vow', size: [2, 2], hp: 1500, armor: 2, sight: 9, cost: { ore: 0 }, time: 1, desc: '철갑회와 파수꾼이 함께 지키기로 한 약속을 새긴 종. 셋 중 둘을 잃으면 실패' },
    s_bomi: Object.assign({}, E.s_nurse, { name: BOMI, abbr: '보', art: 'nurse', r: .5, hp: 320, armor: 1, speed: 3.1, supply: 0, cost: { ore: 0 }, hero: true, glow: '#ffb0e0', requires: undefined, desc: '아기 벌레를 돌보는 양육충. 아기들은 보미를 따라다닌다' }),
    s_baby: { kind: 'unit', name: '아기 벌레', abbr: '아', art: 's_baby', r: .26, hp: 60, speed: 2.5, sight: 5, supply: 0, cost: { ore: 0 }, time: 1, passive: true, tags: ['bio'], desc: '노래를 못 들어 길을 잃은 아기. 보미나 견습 감응체를 따라온다' },
  } });
  for (const id of ['g_elder', 'g_deaf', 'n_vow', 's_bomi', 's_baby']) { delete E[id].id; delete E[id].key; }

  // ════════════ 도구 ════════════
  const F = G => G.camp.flags;
  const teams = (f, base, name) => [{ role: 'me', faction: f, base, noBase: base === null }, { role: 'foe', faction: 'ironclad', base: null, noBase: true, aiState: { hold: true, noTribe: true, noDip: true } }, { role: 'npc', faction: 'ironclad', name: name || '기록의 파수꾼' }];
  const squad = (G, list, x, y) => C().spawnAt(G, me, list, x, y), foes = (G, list, x, y, goal) => C().spawnAt(G, npc(G), list, x, y, goal);
  const start = (G, ore, gas, list, o) => { const f = K.fac(G), h = C().hq(G, me); supply(G, 2); res(G, ore, gas); if (!h) return null; C().building(G, me, C().rid(f, 'barracks'), h.x + 7, h.y - 1); if (o && o.lab) C().building(G, me, C().rid(f, 'lab'), h.x + 7, h.y + 3); if (o && o.def) C().building(G, me, RTS.defs.factions[f].defense, h.x + 8, h.y - 8); squad(G, list, h.x + 6, h.y - 6); return h; };
  const nearMe = (G, x, y, r) => G.ents.some(e => e.team === me && !e.dead && !e.inside && E[e.def].kind === 'unit' && (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r);
  // 잠든 봇: 빛이 닿으면 깨어난다
  const sleepTick = G => { for (const s of F(G).sleep || []) if (!s[3] && litAt(G, s[0], s[1])) { s[3] = 1; const n = (F(G).awake = (F(G).awake || 0) + 1); squad(G, [s[2]], s[0], s[1]); if (n < 4) RTS.campSay(G, NUT, ['삐빅! 봇이 깨어났어요! 우리 편이에요!', '또 하나! "여기가… 어디지?" 하고 물어요.', '빛이 닿으면 기억이 돌아와요. 더 밝혀요!'][n - 1]); } };
  const sleepMarks = G => (F(G).sleep || []).filter(s => !s[3]).map(s => ({ x: s[0], y: s[1], r: 1.2, label: '잠든 봇' }));
  const wakeGoal = n => ({ text: G => `잠든 봇 깨우기 (${F(G).awake || 0}/${n})`, brief: `빛으로 잠든 봇 ${n}기 깨우기`, prog: G => [Math.min(n, F(G).awake || 0), n] });
  // 이름 찾기: N = [{ id, def, x, y, name, clue, opts }]
  const nameTick = N => G => { const f = F(G); f.named = f.named || {}; if (G.camp.stage !== 1) return; for (const b of N) { const k = 'ch_nm_' + b.id; if (f.named[b.id]) continue;
      if (f[k] !== undefined) { if (b.opts[f[k]] === b.name) { f.named[b.id] = 1; squad(G, [b.def], b.x, b.y); RTS.campSay(G, `${b.name}`, `…맞아. 나는 「${b.name}」! 고마워, 이름을 불러 줘서.`); } else { RTS.campSay(G, NUT, `음… 고개를 저어요. 기록판에 뭐라고 적혀 있었더라? "${b.line}"`); f['wait_' + b.id] = G.tick + 5 * RTS.HZ; } delete f[k]; continue; }
      if (f.ask || G.tick < (f['wait_' + b.id] || 0) || !nearMe(G, b.x, b.y, 4)) continue; ask(G, 'nm_' + b.id, `이름을 잊은 봇: "${b.clue}" — 이 봇의 이름은 무엇일까요?`, b.opts, { head: '이름 찾기', note: '기록판에서 읽은 내용을 떠올려 보세요. 틀려도 다시 할 수 있어요.' }); return; } };
  // 길 잃은 아기: 처음엔 제자리, 보미·견습 감응체가 5칸 안에 오면 그 뒤로 계속 따라온다
  const babyTick = G => { const f = F(G), L = (f.lead || []).map(l => G.byId[l.id]).filter(u => u && !u.dead && !u.inside); f.home = 0; for (const b of f.babies || []) { const u = G.byId[b.id]; if (!u || u.dead) continue; if (Math.hypot(u.x - f.nest[0], u.y - f.nest[1]) <= 7) { f.home++; continue; }
      let t = null, bd = b.on ? 1e9 : 25; for (const l of L) { const q = (l.x - u.x) ** 2 + (l.y - u.y) ** 2; if (q < bd) { bd = q; t = l; } } if (!t) continue; if (!b.on) { b.on = 1; u.s3ward = .5; f.found = (f.found || 0) + 1; if (f.found < 4) RTS.campSay(G, BOMI, ['삐릿! 찾았다! 이제 내 뒤만 따라와!', '괜찮아, 우리가 왔어. 울지 마.', '모두 손… 아니, 더듬이 꼭 잡아!'][f.found - 1]); }
      if (bd > 4) RTS.issue(G, u, { type: 'move', x: t.x, y: t.y }); else if (u.order) RTS.issue(G, u, null); } };
  // 노래 소절: 밝힌 웅덩이마다 우리 편 유닛이 0.5초에 0.4씩 회복한다. 처음 밝힐 때마다 한 소절
  const SONG = ['♪ 땅이 처음 숨을 쉬던 날…', '♪ 작은 포자 하나 바람에 실려…', '♪ 비가 오면 함께 젖고…', '♪ 해가 뜨면 함께 피고…', '♪ 잊지 않으리, 너의 이름을…'];
  const songTick = G => { const f = F(G), n = litN(G); if (!n) return; for (const e of G.ents) if (e.team === me && !e.dead && E[e.def].kind === 'unit') { const m = RTS.stat(G, e, 'hp'); if (e.hp < m) e.hp = Math.min(m, e.hp + .4 * n); } if (n > (f.song || 0)) { f.song = n; RTS.campSay(G, '숲의 노래', SONG[(n - 1) % 5]); if (n === 1) RTS.campSay(G, BOMI, '노래가 들려요! 노래가 있는 동안 우리 모두 조금씩 나아요!'); } };
  const boss = G => (F(G).boss || []).map(i => G.byId[i]).find(b => b && !b.dead);
  const wave = (G, n, x, y) => { if (K.crowd(G)) return; n = Math.min(n, 6); const t = C().nearest(G, me, { x, y }); if (t) K.raid(G, n, Array.from({ length: C().n(G, 2 + Math.floor(n / 2)) }, (_, i) => n > 2 && i % 4 === 2 ? 'g_warden' : 'g_sentry'), x, y, { x: t.x, y: t.y }); };

  // ════════════ 맵 ════════════ 철갑회 땅 = 붉은 녹의 땅(ochre), 포자 숲 = 이끼 숲(moss)
  const map = (name, w, h, theme, desc, o) => Object.assign({ name, gen: 'free', camp: true, w, h, theme, desc: '캠페인 · ' + desc, bases: [] }, o);
  RTS.mod({ maps: {
    li_plant: map('녹의 땅 · 멈춘 공장', 108, 92, 'ochre', '파수꾼에게 에워싸인 철갑회 공장', { bases: [{ x: 54, y: 48 }, { x: 16, y: 16, ore: 5, vents: 1 }, { x: 92, y: 76, ore: 5, vents: 1 }], rocks: [[36, 60, 3], [74, 34, 3], [30, 30, 2.5], [80, 66, 2.5], [54, 82, 2.5], [96, 44, 2.5], [10, 52, 2.5]], clear: [[26, 46, 5], [54, 20, 5], [84, 50, 5], [38, 76, 5], [72, 14, 5]] }),
    li_names: map('녹의 땅 · 이름 없는 골짜기', 124, 76, 'ochre', '이름을 잊은 봇들이 헤매는 골짜기', { walls: [[32, 0, 32, 24, 2], [32, 48, 32, 76, 2], [70, 22, 70, 52, 2], [94, 0, 94, 28, 2], [94, 52, 94, 76, 2]], rocks: [[18, 14, 3], [18, 60, 3], [50, 38, 3], [108, 14, 3], [108, 62, 3]], clear: [[8, 38, 5], [24, 38, 4], [46, 16, 4], [48, 62, 4], [82, 12, 4], [82, 64, 4], [116, 38, 5]] }),
    li_twin: map('녹의 땅 · 같은 설계도', 108, 96, 'ochre', '철갑회의 첫 공장보다 오래된 폐허', { bases: [{ x: 18, y: 78 }, { x: 84, y: 78, ore: 5, vents: 1 }], rocks: [[36, 56, 3], [74, 50, 3], [30, 24, 3], [92, 30, 2.5], [56, 84, 2.5]], walls: [[44, 14, 44, 26, 1.6], [70, 14, 70, 26, 1.6]], clear: [[56, 30, 5], [30, 48, 4]] }),
    li_vow: map('녹의 땅 · 약속의 언덕', 108, 104, 'ochre', '세 개의 종이 놓인 언덕', { bases: [{ x: 54, y: 84 }, { x: 90, y: 88, ore: 5, vents: 1 }], rocks: [[36, 44, 3], [72, 44, 3], [54, 36, 2.5], [12, 80, 2.5], [96, 66, 2.5]], clear: [[26, 62, 6], [54, 56, 6], [82, 62, 6], [14, 14, 5], [54, 10, 5], [94, 14, 5]] }),
    li_elder: map('녹의 땅 · 맏형의 자리', 112, 112, 'ochre', '약속 기둥 셋이 둘러선 맏형 파수꾼의 자리', { bases: [{ x: 18, y: 94 }, { x: 92, y: 92, ore: 5, vents: 1 }, { x: 18, y: 36, ore: 5, vents: 1 }], rocks: [[40, 72, 3], [98, 58, 3], [66, 88, 2.5], [102, 12, 2.5]], walls: [[48, 14, 48, 24, 1.6], [90, 40, 98, 44, 1.6]], clear: [[70, 34, 7], [50, 40, 4], [70, 14, 4], [90, 32, 4], [70, 48, 4]] }),
    ls_quiet: map('포자 숲 · 조용한 숲', 108, 92, 'moss', '노래가 사라진 숲', { bases: [{ x: 18, y: 72 }, { x: 60, y: 48, ore: 5, vents: 1 }, { x: 92, y: 16, ore: 5, vents: 1 }], rocks: [[40, 44, 3], [76, 72, 3], [74, 30, 3], [24, 20, 2.5], [98, 50, 2.5]], clear: [[42, 68, 4], [32, 34, 4], [60, 18, 4], [84, 56, 4], [96, 34, 4]] }),
    ls_lost: map('포자 숲 · 안개 낀 오솔길', 124, 80, 'moss', '아기 벌레들이 길을 잃은 오솔길', { walls: [[34, 0, 34, 28, 2], [34, 50, 34, 80, 2], [64, 24, 64, 56, 2], [92, 0, 92, 30, 2], [92, 52, 92, 80, 2]], rocks: [[20, 14, 3], [20, 64, 3], [50, 40, 2.5], [106, 14, 3], [106, 66, 3]], clear: [[8, 40, 5], [48, 14, 4], [48, 66, 4], [78, 16, 4], [78, 66, 4], [116, 40, 7]] }),
    ls_water: map('포자 숲 · 두 갈래 물길', 112, 96, 'moss', '노래 꽃 두 곳으로 갈라지는 물길', { bases: [{ x: 18, y: 78 }, { x: 88, y: 80, ore: 5, vents: 1 }], rivers: [[0, 42, 56, 50, 3.5], [56, 50, 112, 44, 3.5]], fords: [[26, 36, 26, 56, 3], [60, 40, 60, 60, 3], [92, 36, 92, 56, 3]], rocks: [[40, 74, 3], [70, 70, 3], [20, 18, 2.5], [60, 20, 3]], clear: [[38, 62, 4], [90, 22, 4]] }),
    ls_stones: map('포자 숲 · 노래하는 돌', 112, 100, 'moss', '악보가 새겨진 돌 셋', { bases: [{ x: 18, y: 82 }, { x: 90, y: 82, ore: 5, vents: 1 }, { x: 16, y: 26, ore: 5, vents: 1 }], rocks: [[44, 66, 3], [72, 60, 3], [36, 36, 2.5], [98, 48, 2.5], [60, 88, 2.5]], walls: [[56, 30, 56, 42, 1.6]], clear: [[36, 54, 4], [64, 46, 4], [86, 24, 4]] }),
    ls_deaf: map('포자 숲 · 소리 없는 빈터', 112, 112, 'moss', '귀 막은 파수꾼이 지키는 빈터', { bases: [{ x: 18, y: 94 }, { x: 92, y: 94, ore: 5, vents: 1 }, { x: 18, y: 40, ore: 5, vents: 1 }], rocks: [[40, 74, 3], [98, 62, 3], [68, 90, 2.5], [40, 16, 2.5]], clear: [[70, 36, 7], [48, 46, 4], [72, 16, 4], [94, 44, 4], [72, 56, 4]] }),
  } });

  // ════════════ 1인 · 철갑회 「약속의 기억」 ════════════
  const NAMES = [
    { id: 'a', def: 'i_blade', x: 46, y: 16, name: '번개', line: '누구보다 빨리 달려 소식을 전하던 칼날봇, 번개.', clue: '나는… 아주 빨리 달려서 소식을 전했던 것 같아.', opts: ['바위', '번개', '등불'] },
    { id: 'b', def: 'i_striker', x: 48, y: 62, name: '등불', line: '어두운 밤마다 길을 비춰 주던 사수봇, 등불.', clue: '나는… 밤에 친구들이 넘어지지 않게 해 줬던 것 같아.', opts: ['등불', '번개', '바위'] },
    { id: 'c', def: 'i_colossus', x: 82, y: 12, name: '바위', line: '바람이 불면 친구들 앞에 서서 막아 주던 중장봇, 바위.', clue: '나는… 바람이 세게 부는 날 맨 앞에 서 있었던 것 같아.', opts: ['너트', '등불', '바위'] },
    { id: 'd', def: 'i_mender', x: 82, y: 64, name: '너트', line: '작지만 고장 난 친구를 끝까지 고쳐 주던 정비봇, 너트.', clue: '삐빅… 나는… 아픈 친구 옆에 끝까지 있었던 것 같아.', opts: ['번개', '너트', '바위'] }];
  const VOW = [[26, 62, '서쪽 종'], [54, 56, '가운데 종'], [82, 62, '동쪽 종']], VFROM = [[14, 14], [54, 10], [94, 14]];
  const iron = [
    SOLO({ id: 's3i_1', title: '1장 · 멈춘 공장', map: 'li_plant', teams: teams('ironclad', 0), tick: sleepTick,
      brief: ['파수꾼들이 철갑회 공장을 에워싸고 기계의 기억을 봉인했다. 봇들이 자기 이름도 할 일도 잊고 잠들었다.', '빛 송신탑(수집봇 → 건설 → Q)으로 잿빛 웅덩이를 밝히면 그 곁의 잠든 봇이 깨어나 함께 싸운다.', '봇 여섯을 깨운 뒤, 공장 문을 막은 수호 파수꾼 둘을 물리쳐라. 오늘의 마음: 모르면 모른다고 말하기.'],
      setup(G) { start(G, 350, 75, ['i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender'], { def: 1 }); const A = [[26, 46], [54, 20], [84, 50], [38, 76], [72, 14]]; F(G).ash = A.map(a => [a[0], a[1], 0]);
        F(G).sleep = A.flatMap(([x, y], i) => [[x - 2.5, y + 2, i % 2 ? 'i_striker' : 'i_blade', 0], [x + 2.5, y + 2, i === 4 ? 'i_colossus' : 'i_blade', 0]]); F(G).wardens = foes(G, ['g_warden', 'g_warden'], 90, 20); },
      stages: [
        { say: [[BELKA, '견습 지휘관. 공장이 멈췄다. 나는 묻겠다. 답은 네가 정해라.'], [BELKA, '무엇부터 해야 하지?'], [ME, '(잘 모르겠다… 모르면, 모른다고 말하고 살펴보자.)'], [NUT, '삐빅! 빛이 닿은 봇이 눈을 떴어요! 빛 송신탑을 세워 봐요!']], marks: both(ashMarks, towerMarks, sleepMarks), goals: [haveTower(1), wakeGoal(2)] },
        { say: [[BELKA, '모른다고 말하는 것도 용기다. 그래서 알게 되었지.'], [NUT, '더 많은 친구를 깨워요!']], marks: both(ashMarks, towerMarks, sleepMarks), goals: [wakeGoal(6)] },
        { say: [[NUT, '여섯이나 깨어났어요! 이제 북동쪽 문을 막은 수호 파수꾼이에요.']], marks: both(ashMarks, towerMarks, idMarks('wardens', '수호 파수꾼')), goals: [killIds('wardens', '수호 파수꾼 물리치기')] }],
      events: [{ every: 60, from: 110, run: (G, n) => ashSpawn(G, n, n < 4 ? ['g_sentry'] : ['g_sentry', 'g_sentry', 'g_warden'], n < 4 ? 1 : 2) }],
      win: [[NUT, '공장이 다시 움직여요!'], [SENT, '…너희의 기억을… 지켜 주려 했다…'], [BELKA, '지켜 준다고? 빼앗은 것이 아니라?'], [NUT, '…그런데요, 아직 자기 이름을 모르는 친구들이 골짜기에 있어요.']] }),

    SOLO({ id: 's3i_2', title: '2장 · 이름을 잊은 봇', map: 'li_names', teams: teams('ironclad', null), tick: nameTick(NAMES),
      brief: ['골짜기에 이름을 잊은 봇 넷이 헤매고 있다. 본진 없이 견습 기사와 작은 부대로 찾아 나선다.', '먼저 가까운 옛 기록판에서 봇들의 이름과 이야기를 읽어라. 그다음 봇에게 다가가 맞는 이름을 불러 줘라.', '틀려도 괜찮다. 다시 떠올려 보면 된다. 넷을 모두 찾아 동쪽 끝으로 가라. 오늘의 마음: 친구 이름 불러 주기.'],
      setup(G) { res(G, 300, 100); squad(G, ['i_blade', 'i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_striker', 'i_lamp', 'i_worker'], 9, 38); for (const [x, y] of [[46, 22], [48, 56], [82, 20], [82, 57]]) foes(G, ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), x, y); foes(G, ['g_warden'], 104, 38); },
      stages: [
        { say: [[BELKA, '이름을 모르면 부를 수 없다. 부를 수 없으면 도울 수도 없지.'], [NUT, '저… 사실은 저도 제 이름이 가물가물해요. 삐빅…'], [NUT, '저기 기록판이 있어요!']], goals: [Object.assign(tablet('names', 24, 38, '공장의 이름표'), { onRead: G => { for (const b of NAMES) RTS.campSay(G, '옛 기록판', b.line); RTS.campSay(G, BELKA, '잘 기억해 두어라. 곧 필요할 거다.'); } })] },
        { say: [[ME, '(번개, 등불, 바위, 너트… 하나씩 찾아가자.)']], marks: G => NAMES.filter(b => !(F(G).named || {})[b.id]).map(b => ({ x: b.x, y: b.y, r: 3, label: '이름을 잊은 봇' })),
          goals: [{ text: G => `이름 찾아 주기 (${Object.keys(F(G).named || {}).length}/4)`, brief: '봇 넷의 이름 찾아 주기', prog: G => [Object.keys(F(G).named || {}).length, 4] }] },
        { say: [[NUT, '맞아요, 저는 너트! 이제 안 잊어버릴 거예요!'], [BELKA, '모두 함께 동쪽으로.']], goals: [reach('exit', 116, 38, 5, '동쪽 끝에 닿기', '골짜기 끝')] }],
      events: [{ stage: 2, every: 40, from: 10, run: G => foes(G, ['g_sentry', 'g_sentry'], 120, 12, { x: 104, y: 38 }) }],
      win: [[NUT, '번개, 등불, 바위, 그리고 나 너트! 모두 왔어요!'], [BELKA, '이름을 불러 주는 것. 그것이 지키는 일의 시작이었군.'], [NUT, '저기… 폐허에 우리랑 똑같이 생긴 그림이 있어요.']] }),

    SOLO({ id: 's3i_3', title: '3장 · 같은 설계도', map: 'li_twin', teams: teams('ironclad', 0),
      brief: ['철갑회의 첫 공장보다 오래된 폐허에서 설계도가 새겨진 기록판을 찾았다. 잿빛에 덮여 있어 먼저 밝혀야 읽을 수 있다.', '기록판을 읽으면 지휘관 결정이 기다린다. 부서진 파수꾼 하나를 어떻게 할지 네가 정한다.', '그다음 2분 30초 동안 기지를 지켜라. 오늘의 마음: 고른 것에 책임지기.'],
      setup(G) { start(G, 350, 100, ['i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_mender'], { def: 1 }); F(G).ash = [[56, 30, 0], [30, 48, 0]]; foes(G, ['g_sentry', 'g_sentry', 'g_warden'], 58, 34); },
      stages: [
        { say: [[NUT, '저 기록판이에요! 잿빛부터 걷어 내야 해요.'], [BELKA, '어떤 길로 갈지는 네가 정해라.']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('plan', 56, 30, '첫 설계도', true), { onRead: G => { RTS.campSay(G, NUT, '삐빅?! 이 설계도… 파수꾼이랑 우리 철갑회가 똑같아요!'); RTS.campSay(G, BELKA, '"먼저 만든 것은 돌로, 나중에 만든 것은 쇠로. 둘은 형제다." …우리는 파수꾼의 동생이었나.'); } })] },
        { enter: G => ask(G, 'plan', '기록판 옆에 부서진 수호 파수꾼이 쓰러져 있다. 아직 눈빛이 희미하게 남아 있다. 어떻게 할까?', ['형제니까 고쳐 준다 (함께 싸워 준다. 대신 자원을 쓴다)', '부품을 가져와 우리 기지를 튼튼히 한다 (감시포가 늘어난다)']), say: [[NUT, '지휘관님, 이 파수꾼… 아직 살아 있어요.'], [BELKA, '정답은 없다. 고르고, 끝까지 책임져라.']], goals: [chosen('plan')] },
        { enter: G => { const h = C().hq(G, me), fix = F(G).ch_plan === 0; if (fix) { res(G, -Math.min(100, G.teams[me].res.ore), 0); squad(G, ['g_warden'], 56, 34); RTS.campSay(G, '고쳐진 파수꾼', '…왜… 나를 고쳤지…'); RTS.campSay(G, ME, '(형제라고 적혀 있었으니까.)'); } else { if (h) for (const [x, y] of [[8, -4], [-2, -9]]) C().building(G, me, 'i_turret', h.x + x, h.y + y); RTS.campSay(G, NUT, '감시포 두 대를 더 세웠어요. 이 부품, 소중히 쓸게요.'); } },
          say: [[NUT, '파수꾼들이 와요! 기지를 지켜요!']], marks: both(ashMarks, towerMarks), goals: [survive(150, '기지 지키기 (2분 30초)')] }],
      events: [{ stage: 2, every: 34, from: 12, run: (G, n) => wave(G, n, ...(n % 2 ? [96, 12] : [14, 10])) }],
      win: G => F(G).ch_plan === 0 ? [['고쳐진 파수꾼', '…동생아. 맏형이 화가 나 있다. 약속의 언덕으로 간다.'], [BELKA, '함께 가자, 형제여.']] : [[NUT, '지켰어요! 그런데 파수꾼들이 약속의 언덕으로 모이고 있어요.'], [BELKA, '네가 고른 길이다. 그 부품만큼 더 단단히 지켜라.']],
      carryOut: G => ({ s3plan: F(G).ch_plan === 0 ? 'fix' : 'parts' }) }),

    SOLO({ id: 's3i_4', title: '4장 · 끊어진 약속', map: 'li_vow', teams: teams('ironclad', 0),
      brief: ['언덕에는 철갑회와 파수꾼이 함께 지키기로 한 「약속의 종」 셋이 있다. 약속이 깨졌다고 여긴 파수꾼들이 종을 부수러 온다.', '4분 동안 종을 지켜라. 파수꾼은 한 번에 종 하나를 노리고, 어느 종인지 8초 전에 알 수 있다. 셋 중 둘을 잃으면 실패.', '한꺼번에 다 지킬 수는 없다. 무엇이 먼저인지 네가 정해라. 오늘의 마음: 중요한 것부터 하기.'],
      setup(G, carry) { const fix = carry && carry.s3plan === 'fix'; start(G, fix ? 400 : 450, 150, ['i_blade', 'i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_striker', 'i_mender', 'i_lamp'], { lab: 1 });
        F(G).vows = VOW.map(([x, y]) => { const b = C().building(G, me, 'n_vow', x, y); return b && b.id; }).filter(Boolean); if (fix) squad(G, ['g_warden', 'g_warden'], 54, 62); else for (const [x, y] of VOW) C().building(G, me, 'i_turret', x + 3, y - 3); F(G).fix = fix ? 1 : 0; },
      stages: [{ say: G => [[BELKA, '세 곳을 한꺼번에 지킬 수는 없다. 무엇이 먼저인가?'], F(G).fix ? ['고쳐진 파수꾼', '우리도 이 종을 지킨다. 약속했으니까.'] : [NUT, '종마다 감시포를 세웠어요. 앞 장에서 얻은 부품이에요!'], [NUT, '어느 종으로 오는지 제가 미리 알려 줄게요!']],
        marks: G => VOW.map(([x, y, l], i) => ({ x, y, r: 3.5, label: F(G).next === i ? l + ' — 온다!' : l })), goals: [survive(240, '약속의 종 지키기 (4분)')], fail: G => C().alive(G, F(G).vows) < 2 ? '약속의 종을 둘 이상 잃었습니다' : '' }],
      events: [{ every: 32, from: 14, scale: false, run: (G, n) => { let i = Math.floor(RTS.rand(G) * 3) % 3; if (i === F(G).next) i = (i + 1) % 3; if (!C().alive(G, [F(G).vows[i]])) i = (i + 1) % 3; F(G).next = i; F(G).go = G.tick + 8 * RTS.HZ; F(G).gn = n; RTS.campSay(G, NUT, `삐빅! ${VOW[i][2]}으로 와요!`); } }],
      tick: G => { const f = F(G); if (!f.go || G.tick < f.go) return; f.go = 0; const [x, y] = VOW[f.next], n = Math.min(f.gn, 7); foes(G, Array.from({ length: C().n(G, 2 + Math.floor(n * .55)) }, (_, i) => n > 2 && i % 4 === 3 ? 'g_warden' : 'g_sentry'), ...VFROM[f.next], { x, y: y - 1 }); },
      win: [[NUT, '종소리가… 다시 울려요!'], [SENT, '…약속의 종이… 아직 울린다…'], [BELKA, '파수꾼들이 멈췄다. 하지만 맏형은 듣지 않는군.'], [ME, '(직접 만나러 가자.)']] }),

    SOLO({ id: 's3i_5', title: '5장 · 맏형 파수꾼', map: 'li_elder', music: 'boss', teams: teams('ironclad', 0),
      brief: ['가장 큰 파수꾼 「맏형」이 약속 기둥 셋 가운데 서 있다. 막에 싸여 있어 공격이 거의 통하지 않는다.', '약속 기둥을 첫째, 둘째, 셋째 차례대로 밝히면 막이 풀린다. 순서가 틀리면 켜지지 않는다. 탑이 부서지면 다시 밝혀야 한다.', '붉은 원이 보이면 2초 안에 비켜라. 맏형을 멈춘 뒤 마지막 기록판을 읽어라. 오늘의 마음: 약속 다시 하기.'],
      setup(G) { start(G, 550, 200, ['i_blade', 'i_blade', 'i_blade', 'i_blade', 'i_striker', 'i_striker', 'i_striker', 'i_mender', 'i_mender', 'i_lamp'], { lab: 1 }); supply(G, 3); F(G).ashSeq = 1; F(G).ash = [[50, 40, 0, '첫째 기둥'], [70, 14, 0, '둘째 기둥'], [90, 32, 0, '셋째 기둥']]; F(G).boss = foes(G, ['g_elder'], 70, 30); foes(G, ['g_warden', 'g_sentry', 'g_sentry'], 66, 40); },
      tick: G => { const b = boss(G); if (b) b.s3ward = G.camp.stage >= 1 && litN(G) >= 3 ? 1 : .08; if (G.camp.stage < 2) slamTick(G, b, { dmg: 55, every: 12 }); if (b && G.camp.stage === 1) { const k = b.hp / RTS.stat(G, b, 'hp'), f = F(G); for (const [q, id] of [[.6, 'p60'], [.3, 'p30']]) if (k < q && !f[id]) { f[id] = 1; foes(G, ['g_warden', 'g_sentry', 'g_sentry'], b.x + 3, b.y + 5); RTS.campSay(G, ELDER, id === 'p60' ? '…왜 포기하지 않지…' : '…나는… 지켜야 한다…'); } } },
      stages: [
        { say: [[ELDER, '나는 약속을 지켰다. 너희는 잊었다.'], [BELKA, '…약속 기둥이다. 하나씩, 차례대로 밝혀라.'], [NUT, '붉은 원이 보이면 얼른 비켜요!']], marks: both(ashMarks, towerMarks, idMarks('boss', ELDER)), goals: [lightGoal(3, '약속 기둥을 차례로 밝히기')] },
        { enter: G => { const h = C().hq(G, me) || { x: 60, y: 50 }; addLead(G, 'i_hero', h.x + 6, h.y - 8, 1); }, say: [[BELKA, '여기서부터는 나도 함께 간다.'], [BELKA, '잊은 것이 아니다. 몰랐다. 이제 알았으니, 함께 지키겠다!']], marks: both(ashMarks, towerMarks, idMarks('boss', ELDER)), goals: [killIds('boss', '맏형 파수꾼 멈추기')] },
        { say: [[ELDER, '…동생아. 그 말을… 오래 기다렸다.'], [NUT, '기록판이 나타났어요!']], goals: [Object.assign(tablet('vow', 70, 48, '형제의 약속'), { onRead: G => RTS.campSay(G, ME, '(약속은 한 번 하고 끝나는 게 아니다. 잊었으면, 다시 하면 된다.)') })] }],
      events: [{ every: 55, from: 90, run: (G, n) => ashSpawn(G, n, ['g_sentry', 'g_sentry'], n < 3 ? 1 : 2) }],
      win: [[ELDER, '받아라. 돌과 쇠가 함께 지키기로 한 날, 「약속의 기억」이다.'], [NUT, '어? 마지막 쪽이… 비어 있어요. 하루가 통째로 없어요.'], [ELDER, '…그 하루는… 묻지 마라.'], [BELKA, '지워진 하루… 누가 지웠지?'], ['', '— 철갑회 「약속의 기억」 끝 —']] }),
  ];

  // ════════════ 1인 · 포자군락 「노래의 기억」 ════════════
  const spore = [
    SOLO({ id: 's3s_1', title: '1장 · 조용한 숲', map: 'ls_quiet', teams: teams('swarm', 0), tick: songTick,
      brief: ['포자 숲에서 노래가 사라졌다. 파수꾼들은 노래가 기억을 지운다고 믿어 숲을 조용하게 만들었다. 여왕 세라의 목소리도 점점 작아진다.', '빛 꽃(포자일꾼 → 건설 → Q)으로 잿빛 웅덩이를 밝히면 노래가 한 소절씩 돌아온다. 노래가 들리는 동안 우리 편은 조금씩 회복한다.', '다섯 웅덩이 가운데 넷을 밝혀라. 오늘의 마음: 용기 내어 먼저 말하기.'],
      setup(G) { start(G, 400, 75, ['s_claw', 's_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_nurse'], { def: 1 }); F(G).ash = [[42, 68, 0], [32, 34, 0], [60, 18, 0], [84, 56, 0], [96, 34, 0]]; },
      stages: [
        { say: [[SERA, '…들리니…? 내 목소리가… 자꾸 작아지는구나…'], [SERA, '네가… 내 목소리가 되어 다오.'], [ME, '(떨리지만… 내가 먼저 말해 보자.) 모두, 빛 꽃을 심자!'], [BOMI, '삐릿! 빛 꽃은 포자일꾼이 심어요!']], marks: both(ashMarks, towerMarks), goals: [haveTower(1), lightGoal(1, '첫 소절 되찾기')] },
        { say: [[SERA, '아… 목소리가 조금 돌아왔어. 고맙구나.'], [BOMI, '세 소절만 더요!']], marks: both(ashMarks, towerMarks), goals: [lightGoal(4, '숲의 노래 되찾기')] }],
      events: [{ every: 62, from: 110, run: (G, n) => ashSpawn(G, n, n < 4 ? ['g_sentry'] : ['g_sentry', 'g_sentry', 'g_warden'], n < 3 ? 1 : 2) }],
      win: [[SERA, '숲이 다시 노래한다. 네가 먼저 말해 준 덕분이야.'], [SENT, '…노래는… 기억을 지운다…'], [BOMI, '그런 말이 어디 있어요!'], [BOMI, '앗, 여왕님! 노래가 멈춘 동안 아기들이 길을 잃었어요!']] }),

    SOLO({ id: 's3s_2', title: '2장 · 길 잃은 아기들', map: 'ls_lost', teams: teams('swarm', null), tick: babyTick,
      brief: ['노래를 못 들은 아기 벌레 여덟이 오솔길에 흩어졌다. 본진 없이 양육충 보미와 함께 찾아 나선다.', '보미나 견습 감응체가 다가가면 아기들이 뒤를 따라온다. 동쪽 끝 둥지까지 여섯 이상 데려가라.', '아기는 느리고 약하다. 너무 앞서가지 말고, 파수꾼을 먼저 치워라. 셋보다 많이 잃으면 실패. 오늘의 마음: 약한 친구 기다려 주기.'],
      setup(G) { res(G, 300, 100); squad(G, ['s_claw', 's_claw', 's_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_spitter', 's_lamp'], 9, 40); addLead(G, 's_bomi', 10, 38); F(G).nest = [116, 40];
        F(G).babies = [[48, 14], [48, 66], [78, 16], [78, 66]].flatMap(([x, y]) => [[x, y], [x + 1.5, y + 1]]).map(([x, y]) => { const u = mk(G, me, 's_baby', x, y); u.s3ward = .001; return { id: u.id, on: 0 }; }); // 따라오기 전에는 다치지 않는다
        for (const [x, y] of [[42, 28], [42, 52], [74, 30], [74, 50]]) foes(G, ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), x, y); foes(G, ['g_warden'], 102, 40); },
      stages: [{ say: [[BOMI, '아기들이 울고 있을 거예요. 빨리… 아니, 천천히 가요. 아기들 걸음에 맞춰서요.'], [SERA, '보미야, 네 노래를 들려주렴. 작아도 아기들은 알아듣는단다.']], marks: G => { const by = {}; for (const b of F(G).babies || []) { const u = G.byId[b.id]; if (u && !u.dead && !b.on) by[Math.round(u.x / 6) + ',' + Math.round(u.y / 6)] = { x: u.x, y: u.y, r: 3, label: '길 잃은 아기' }; } return Object.values(by); },
        goals: [{ text: G => `아기 벌레를 둥지까지 (${F(G).home || 0}/6)`, brief: '아기 벌레 여섯을 동쪽 둥지까지', at: [116, 40, 7, '둥지'], prog: G => [Math.min(6, F(G).home || 0), 6] }], fail: G => (F(G).babies || []).filter(b => { const u = G.byId[b.id]; return u && !u.dead; }).length < 5 ? '아기 벌레를 너무 많이 잃었습니다' : '' }],
      events: [{ every: 45, from: 70, run: (G, n) => { const u = (F(G).babies || []).map(b => b.on && G.byId[b.id]).find(x => x && !x.dead && Math.hypot(x.x - 116, x.y - 40) > 9); if (!u) return; foes(G, ['g_sentry', 'g_sentry'].slice(0, C().n(G, 1 + (n > 3 ? 1 : 0))), n % 2 ? 60 : 88, n % 2 ? 6 : 74, { x: u.x, y: u.y }); if (n === 1) RTS.campSay(G, BOMI, '파수꾼이 쫓아와요! 아기들 곁에 있어 줘요!'); } }],
      win: [[BOMI, '모두 집에 왔어요! 하나, 둘, 셋…'], [SERA, '기다려 줄 줄 아는 지휘관이구나.'], [BOMI, '그런데 여왕님, 노래 꽃이 시들고 있어요. 물이 안 와요.']] }),

    SOLO({ id: 's3s_3', title: '3장 · 두 갈래 물길', map: 'ls_water', teams: teams('swarm', 0), tick: songTick,
      brief: ['숲을 살리는 노래 꽃 두 송이가 시들고 있다. 하나는 아기들이 사는 가까운 꽃, 하나는 숲 전체에 물을 보내는 먼 꽃이다.', '어느 꽃을 먼저 살릴지 네가 정한다. 정한 꽃을 먼저 밝히고, 그다음 나머지 꽃도 밝혀라.', '물은 얕은 여울로 건널 수 있다. 고른 순서가 다음 장을 바꾼다. 오늘의 마음: 골고루 생각하기.'],
      setup(G) { start(G, 400, 100, ['s_claw', 's_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_nurse'], { def: 1 }); F(G).ash = [[38, 62, 0, '가까운 꽃'], [90, 22, 0, '먼 꽃']]; foes(G, ['g_sentry', 'g_sentry'], 40, 58); foes(G, ['g_warden', 'g_sentry', 'g_sentry'], 88, 26); },
      stages: [
        { enter: G => ask(G, 'flow', '노래 꽃 두 송이가 시들고 있다. 한 번에 한 곳에만 먼저 갈 수 있다. 어디부터 살릴까?', ['아기들이 사는 가까운 꽃부터 (다음 장에 아기들이 자라 도와준다)', '숲 전체에 물을 보내는 먼 꽃부터 (다음 장에 자원이 넉넉하다)']), say: [[SERA, '둘 다 소중하단다. 그래서 어렵지.'], [BOMI, '어느 쪽이든… 나중에 가는 꽃도 잊지 말아 줘요.']], goals: [chosen('flow')] },
        { say: G => [[ME, F(G).ch_flow === 0 ? '(가까운 꽃부터. 그다음 꼭 먼 꽃도.)' : '(먼 꽃부터. 그다음 꼭 가까운 꽃도.)']], marks: both(ashMarks, towerMarks), goals: [{ text: G => `${F(G).ash[F(G).ch_flow || 0][3]} 먼저 살리기`, brief: '먼저 고른 노래 꽃 밝히기', prog: G => [F(G).ash[F(G).ch_flow || 0][2] ? 1 : 0, 1] }] },
        { say: [[SERA, '꽃이 고개를 들었다. 이제 기다리고 있을 다른 꽃에게.']], marks: both(ashMarks, towerMarks), goals: [lightGoal(2, '노래 꽃 두 송이 모두 살리기')] }],
      events: [{ stage: [1, 2], every: 48, from: 40, run: (G, n) => wave(G, n, ...(n % 2 ? [60, 6] : [106, 60])) }],
      win: G => [[BOMI, '물이 졸졸졸! 두 꽃이 다 폈어요!'], [SERA, F(G).ch_flow === 0 ? '아기들이 부쩍 자랐구나. 너를 돕고 싶대.' : '숲 끝까지 물이 닿았구나. 양분이 넉넉해졌어.'], [SERA, '꽃 아래에서 오래된 돌이 드러났다. …노래가 새겨져 있어.']],
      carryOut: G => ({ s3flow: F(G).ch_flow === 0 ? 'near' : 'far' }) }),

    SOLO({ id: 's3s_4', title: '4장 · 노래하는 돌', map: 'ls_stones', teams: teams('swarm', 0), tick: songTick,
      brief: ['드러난 돌 셋은 글이 아니라 악보였다. 첫째, 둘째, 셋째 돌을 차례대로 읽어야 노래가 이어진다.', '돌마다 둘레를 빛 꽃으로 밝힌 뒤 읽어라. 파수꾼은 노래가 이어지지 못하게 빛 꽃을 노린다.', '앞 장에서 내린 결정이 이번 장의 시작을 바꾼다. 오늘의 마음: 차례대로 끝까지 하기.'],
      setup(G, carry) { const near = carry && carry.s3flow === 'near'; const h = start(G, near ? 350 : 650, near ? 75 : 200, ['s_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_nurse', 's_lamp'], { lab: 1 }); if (near && h) squad(G, ['s_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter'], h.x + 9, h.y - 9); F(G).near = near ? 1 : 0; F(G).ash = [[36, 54, 0, '첫째 돌'], [64, 46, 0, '둘째 돌'], [86, 24, 0, '셋째 돌']]; foes(G, ['g_sentry', 'g_sentry'], 64, 42); foes(G, ['g_warden', 'g_sentry', 'g_sentry'], 84, 28); },
      stages: [
        { say: G => [[SERA, '이건 글이 아니라 악보란다. 첫 소절부터 차례대로 읽어 보자.'], F(G).near ? [BOMI, '자란 아기들이 돕겠대요! 이제 어엿한 갈퀴충이에요!'] : [BOMI, '양분이 넉넉해서 빛 꽃을 많이 심을 수 있어요!']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('n1', 36, 54, '첫째 소절', true), { onRead: G => RTS.campSay(G, '숲의 노래', '♪ 땅이 처음 숨을 쉬던 날, 글자는 없고 노래만 있었네…') })] },
        { say: [[SERA, '글자가 없던 시절엔 노래가 곧 기록이었구나. 다음 소절로.']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('n2', 64, 46, '둘째 소절', true), { onRead: G => RTS.campSay(G, '숲의 노래', '♪ 포자가 노래를 싣고 날아, 온 땅이 서로를 기억했네…') })] },
        { say: [[BOMI, '노래는 기억을 지우는 게 아니라 기억하는 거였어요!']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('n3', 86, 24, '셋째 소절', true), { onRead: G => RTS.campSay(G, '숲의 노래', '♪ 그런데 어느 하루, 노래가 뚝 끊겼네…') })] }],
      events: [{ every: 46, from: 60, run: (G, n) => { const T = K.towers(G), t = T.length ? T[n % T.length] : C().nearest(G, me, { x: 100, y: 10 }); if (t) foes(G, Array.from({ length: C().n(G, 2 + Math.floor(n / 3)) }, (_, i) => i % 3 === 2 ? 'g_warden' : 'g_sentry'), n % 2 ? 104 : 56, n % 2 ? 10 : 8, { x: t.x, y: t.y }); if (n === 1) RTS.campSay(G, BOMI, '파수꾼이 빛 꽃을 노려요!'); } }],
      win: [[SERA, '노래가 끊긴 하루… 그날 무슨 일이 있었을까.'], [SENT, '…그 노래를… 듣지 마라…'], [SERA, '숲 한가운데 파수꾼이 귀를 막고 있구나. 노래를 들려주러 가자.']] }),

    SOLO({ id: 's3s_5', title: '5장 · 듣지 못하는 파수꾼', map: 'ls_deaf', music: 'boss', teams: teams('swarm', 0),
      brief: ['「귀 막은 파수꾼」이 소리 없는 빈터를 지킨다. 돌로 귀를 막아 아무 말도 듣지 않는다. 막혀 있는 동안은 공격도 거의 통하지 않는다.', '노래 꽃 셋 가운데 둘 이상을 밝힌 동안 파수꾼이 귀를 연다. 파수꾼은 가끔 빛 꽃을 부수러 직접 걸어간다. 잘 지켜라.', '붉은 원이 보이면 2초 안에 비켜라. 멈춘 뒤 마지막 기록판을 읽어라. 오늘의 마음: 남의 말 끝까지 듣기.'],
      setup(G) { start(G, 600, 200, ['s_claw', 's_claw', 's_claw', 's_claw', 's_claw', 's_claw', 's_spitter', 's_spitter', 's_spitter', 's_nurse', 's_nurse', 's_lamp'], { lab: 1 }); supply(G, 3); F(G).ash = [[48, 46, 0, '첫 꽃'], [72, 16, 0, '가운데 꽃'], [94, 44, 0, '끝 꽃']]; F(G).boss = foes(G, ['g_deaf'], 70, 36); foes(G, ['g_warden', 'g_sentry', 'g_sentry'], 64, 42); },
      tick: G => { songTick(G); const b = boss(G), f = F(G); if (b) { const open = litN(G) >= 2; b.s3ward = open ? 1 : .1; if (open !== !!f.open && G.camp.stage < 2) { f.open = open ? 1 : 0; RTS.campSay(G, open ? SERA : BOMI, open ? '들리니? 이것이 너희가 지키려던 기억의 노래란다.' : '꽃이 꺼졌어요! 파수꾼이 다시 귀를 막았어요!'); } }
        if (G.camp.stage < 2) slamTick(G, b, { dmg: 50, every: 13 }); if (b && G.camp.stage === 1 && G.tick >= (f.walk || 0)) { const T = K.towers(G); f.walk = G.tick + 28 * RTS.HZ; if (T.length) { let t = T[0]; for (const q of T) if ((q.x - b.x) ** 2 + (q.y - b.y) ** 2 < (t.x - b.x) ** 2 + (t.y - b.y) ** 2) t = q; RTS.issue(G, b, { type: 'amove', x: t.x, y: t.y }); } } },
      stages: [
        { say: [[DEAF, '…듣지 않는다… 노래는 지워진다… 돌만 남는다…'], [SERA, '귀를 막고 있구나. 화내지 말고, 들릴 때까지 노래해 주자.'], [BOMI, '노래 꽃을 두 송이 이상 밝혀요!']], marks: both(ashMarks, towerMarks, idMarks('boss', DEAF)), goals: [lightGoal(2, '노래 꽃 밝히기')] },
        { enter: G => { const h = C().hq(G, me) || { x: 60, y: 50 }; addLead(G, 's_hero', h.x + 6, h.y - 8, 1); F(G).walk = G.tick + 20 * RTS.HZ; }, say: [[SERA, '목소리가 돌아왔다. 이제 나도 함께 노래하마.'], [SERA, '혼자 부르면 지워질지 몰라도, 함께 부르면 지워지지 않는단다.']], marks: both(ashMarks, towerMarks, idMarks('boss', DEAF)), goals: [killIds('boss', '귀 막은 파수꾼 멈추기')] },
        { say: [[DEAF, '…들린다… 이 노래… 알고 있다…'], [BOMI, '마지막 돌이 나타났어요!']], goals: [Object.assign(tablet('song', 72, 56, '함께 부른 노래'), { onRead: G => RTS.campSay(G, ME, '(끝까지 들어 주면, 상대도 귀를 연다.)') })] }],
      events: [{ every: 55, from: 85, run: (G, n) => ashSpawn(G, n, ['g_sentry', 'g_sentry'], n < 3 ? 1 : 2) }],
      win: [[DEAF, '받아 다오. 땅이 처음 부른 「노래의 기억」이다. 이제 혼자 지키지 않아도 되겠구나.'], [SERA, '고맙다. …그런데 마지막 소절이 비어 있구나.'], [DEAF, '…그 하루는… 우리도… 부르지 않는다.'], [BOMI, '벨카 쪽 기억에도 하루가 비어 있대요!'], ['', '— 포자군락 「노래의 기억」 끝 —']] }),
  ];
  RTS.CAMPAIGN.groups.push(
    { id: 's3iron', kind: 's3fac', s3: true, faction: 'ironclad', name: '1인 · 철갑회 · 약속의 기억 (5장)', missions: iron },
    { id: 's3swarm', kind: 's3fac', s3: true, faction: 'swarm', name: '1인 · 포자군락 · 노래의 기억 (5장)', missions: spore });

  // 해금: 개척단 5장(s3_5)을 깨면 철갑회·포자군락이 함께 열린다(순서는 자유)
  const st6 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st6(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false), g0 = s.groupOpen; s.s3.ironDone = done('s3i_5'); s.s3.swarmDone = done('s3s_5'); s.groupOpen = g => g.kind === 's3fac' ? !!s.s3.soloDone : g0(g); return s; };
  RTS.S3FAC = { NAMES };
})();
