// s3end.js — 시즌 3 「빛의 대지」 셋째 묶음(2026-12-25): 2인 · 연합 「지워진 하루」 5장, 본편 「빛이 뿌리내린 날」 5장.
// 이야기는 프로젝트 문서 claude/커맨더-시즌3-나머지-이야기.md. 공통 장치(빛 탑·빛지기·견습 지휘관·기록판·결정)는 season3.js(RTS.S3K).
// 새 장치:
//   2인(DUO): season3의 SOLO에 players 2와 동료 팀을 얹었다. 혼자 하면 동료(팀 1)는 AI, 둘이 하면 사람이다.
//     둘이 하기(camp.duo)에서는 화면이 기록판 문제·결정 창을 띄우지 않으므로(app.net) 기록판은 가까이 가면 저절로 해독되고,
//     결정은 20초 안에 고르지 않으면 첫째 보기로 정해진다. 사람 동료의 빛 탑도 우리 빛이다(season3 mine).
//   하얀 안개(flags.fog = [{x, y, r}]): 어두운 잿빛 웅덩이마다 안개가 천천히 퍼지고(반지름 5→9칸), 밝히면 줄어든다.
//     안개 안의 우리 유닛은 느려지고 공격이 더뎌진다("할 일을 잊는다"). 칸이 아니라 원 하나씩이라 그리기·계산이 가볍다(s3ground.js).
//   보스 「서고 파수꾼 대장」·「빈 기록」: 첫 기록과 같은 규칙 — 둘레 웅덩이를 다 밝히기 전에는 부서져도 다시 맞춰진다.
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp, K = RTS.S3K, me = 0, { mk } = RTS.S2K;
  const { litAt, litN, res, npc, supply, addLead, ashMarks, towerMarks, lightGoal, haveTower, ashSpawn, raid, tablet, have, survive, reach, killIds, idMarks, both, SOLO, ask, chosen, guard, ME, SENT, towers, ashTick, mine, TOWER, CADET } = K;
  const HERO = '대장 한별', MIR = '기술병 미르', SHADOW = '그림자 대장', BELKA = '지휘관 벨카', SERA = '여왕 세라', KEEP = '서고 파수꾼 대장', BLANK = '빈 기록';
  const LEADN = { pioneers: SHADOW, ironclad: BELKA, swarm: SERA };
  RTS.mod({ entities: {
    g_keeper: guard({ name: KEEP, abbr: '서', art: 'g_warden', r: 1.6, hp: 4800, armor: 3, speed: 1.5, sight: 11, boss: true, weapon: { damage: 42, range: 2.3, cooldown: 1.8, splash: 1.4, air: false }, desc: '봉인된 서고를 지키는 파수꾼 대장. 둘레의 잿빛 웅덩이가 밝혀지기 전에는 부서져도 다시 맞춰진다' }),
    g_blank: guard({ name: BLANK, abbr: '빈', art: 'g_blank', r: 1.9, hp: 6400, armor: 3, speed: 1.4, sight: 11, boss: true, weapon: { damage: 44, range: 6, cooldown: 1.9, splash: 1.5, speed: 12, art: 'shell' }, desc: '지워진 기억이 땅 밑에 모여 생긴 것. 악당이 아니라 잊힌 것들이다. 기록 기둥이 모두 밝혀지기 전에는 부서져도 다시 맞춰진다' }),
  } });
  for (const id of ['g_keeper', 'g_blank']) { delete E[id].id; delete E[id].key; }

  // ════════════ 도구 ════════════
  const F = G => G.camp.flags, ps = G => G.camp.ps, A3 = G => K.aide(G);
  const dteams = (b0, b1, name) => [{ role: 'me', faction: 'A', base: b0 }, { role: 'mate', faction: 'B', base: b1 }, { role: 'foe', faction: 'C', base: null, noBase: true, aiState: { hold: true, noTribe: true, noDip: true } }, { role: 'npc', faction: 'C', name: name || '기록의 파수꾼' }];
  const mteams = (base, name) => [{ role: 'me', faction: 'pioneers', base, noBase: base === null }, { role: 'foe', faction: 'ironclad', base: null, noBase: true, aiState: { hold: true, noTribe: true, noDip: true } }, { role: 'npc', faction: 'ironclad', name: name || '기록의 파수꾼' }];
  const lead2 = (G, t) => LEADN[G.teams[t].faction];
  // 처음 부대: 병영 하나 + 진영별 중반 병력
  const kick = (G, ore, gas, n) => { const f = K.fac(G), h = C().hq(G, me); supply(G, 2); res(G, ore, gas); if (!h) return null; C().building(G, me, C().rid(f, 'barracks'), h.x + 7, h.y - 1); C().spawnAt(G, me, C().army(f, 2, n || 7), h.x + 6, h.y - 6); return h; };
  // 둘이 하기: 동료(팀 1)에게도 빛 탑을 열어 주고, 사람이면 견습 지휘관도 하나 준다
  const duoSetup = G => { if (G.teams[1]) G.teams[1].camp = Object.assign({}, G.teams[1].camp, { s3light: 1 });
    if (G.camp.duo && ps(G).includes(1)) { const h = C().hq(G, 1); if (h) { G.teams[1].res.ore += 150; addLead(G, CADET[G.teams[1].faction], h.x + 4, h.y - 5, 0, 1); } } };
  const nearPs = (G, x, y, r) => G.ents.some(e => !e.dead && !e.inside && ps(G).includes(e.team) && E[e.def].kind === 'unit' && (e.x - x) ** 2 + (e.y - y) ** 2 <= r * r);
  // 둘이 하기(app.net)에서는 화면이 문제·결정 창을 띄우지 않으므로 여기서 대신한다
  const duoTick = G => { if (!G.camp.duo) return; const M = RTS.campDef(G.camp.id), S = M && M.stages[G.camp.stage], f = F(G); if (!S) return;
    for (const g of S.goals) if (g.tablet && !f[g.key] && (!g.tablet.needLit || litAt(G, g.tablet.x, g.tablet.y)) && nearPs(G, g.tablet.x, g.tablet.y, g.tablet.r)) RTS.commands.s3act(G, me, { kind: 'tab', id: g.tablet.id });
    if (f.ask) { if (!f.askT) f.askT = G.tick + 20 * RTS.HZ; if (G.tick >= f.askT) { RTS.commands.s3act(G, me, { kind: 'choice', ask: f.ask.id, v: 0 }); f.askT = 0; RTS.campSay(G, A3(G), '시간이 다 되어 첫째 길로 정했어요.'); } } };
  const DUO = o => SOLO(Object.assign({}, o, { players: 2, tick: G => { duoTick(G); if (o.tick) o.tick(G); }, setup(G, carry) { duoSetup(G); if (o.setup) o.setup(G, carry); } }));
  // 하얀 안개: 어두운 웅덩이마다 퍼지고(5→9칸) 밝히면 줄어든다. 안 우리 유닛은 느려진다
  const FOG = { r0: 5, max: 9, grow: .25, shrink: 1.1 };
  const fogInit = G => { F(G).fogOn = 1; F(G).fog = (F(G).ash || []).map(a => ({ x: a[0], y: a[1], r: FOG.r0 })); };
  const fogTick = G => { const f = F(G); if (!f.fogOn || !f.fog) return; (f.ash || []).forEach((a, i) => { const q = f.fog[i]; if (q) q.r = a[2] ? Math.max(0, q.r - FOG.shrink) : Math.min(FOG.max, q.r + FOG.grow); });
    for (const e of G.ents) if (!e.dead && !e.inside && mine(G, e.team) && E[e.def].kind === 'unit' && f.fog.some(q => q.r > 1 && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 <= q.r * q.r)) RTS.addBuff(G, e, 's3fog', 1.2, { speed: .6, cooldown: 1.45 }); };
  RTS.S3.fog = FOG;
  const rd = (every, from, max) => ({ every, from, run: (G, n) => ashSpawn(G, n, n < 3 ? ['g_sentry', 'g_sentry'] : ['g_sentry', 'g_warden'], n < 2 ? 1 : (max || 2)) });
  const poolLit = (G, i) => !!(F(G).ash || [])[i] && F(G).ash[i][2];
  const pair = (text, i, j) => ({ text: G => `${text} (${(poolLit(G, i) ? 1 : 0) + (poolLit(G, j) ? 1 : 0)}/2)`, brief: text, prog: G => [(poolLit(G, i) ? 1 : 0) + (poolLit(G, j) ? 1 : 0), 2] });
  // 보스 정리: 웅덩이를 다 밝히기 전에는 문 앞을 떠나지 않고 0.5초마다 5%씩 다시 맞춰진다
  const bossHold = (x, y) => G => { ashTick(G); if (G.camp.stage === 0) for (const id of F(G).boss || []) { const b = G.byId[id]; if (b && !b.dead) { if (Math.hypot(b.x - x, b.y - y) > 3 && (!b.order || b.order.type !== 'move')) RTS.issue(G, b, { type: 'move', x, y }); const mx = RTS.stat(G, b, 'hp'); b.hp = Math.min(mx, b.hp + mx * .05); } } };
  const bossSet = (G, def, x, y) => { F(G).boss = C().spawnAt(G, npc(G), [def], x, y); const b = G.byId[F(G).boss[0]], k = { easy: 1.8, normal: 1.35 }[G.camp.level]; if (b && k) b.s3ward = k; };

  // ════════════ 맵 ════════════
  const map = (name, w, h, desc, o) => Object.assign({ name, gen: 'free', camp: true, w, h, theme: 'dusk', desc: '캠페인 · ' + desc, bases: [] }, o);
  RTS.mod({ maps: {
    l3d_meet: map('회색 대지 · 만남의 돌', 112, 88, '두 부대가 처음 만나는 돌 둘레', { bases: [{ x: 16, y: 68 }, { x: 96, y: 20 }, { x: 56, y: 72, ore: 5, vents: 1 }, { x: 56, y: 14, ore: 5, vents: 1 }], rocks: [[30, 30, 3], [84, 62, 3], [44, 62, 2.5], [70, 24, 2.5], [100, 48, 2.5], [12, 40, 2.5]], clear: [[56, 44, 5], [34, 56, 4], [78, 32, 4]] }),
    l3d_bridge: map('회색 대지 · 기억의 다리', 128, 80, '무너진 옛 다리가 두 땅을 가르는 골짜기', { bases: [{ x: 16, y: 62 }, { x: 112, y: 18 }, { x: 40, y: 12, ore: 5, vents: 1 }, { x: 90, y: 68, ore: 5, vents: 1 }], walls: [[64, 0, 64, 30, 4], [64, 50, 64, 80, 4]], rocks: [[30, 40, 3], [98, 40, 3], [26, 14, 2.5], [102, 66, 2.5]], clear: [[44, 40, 4], [84, 40, 4], [26, 22, 4], [102, 58, 4]] }),
    l3d_trail: map('회색 대지 · 발자국 길', 128, 72, '누군가 지나간 흔적이 이어지는 길', { bases: [{ x: 12, y: 56 }, { x: 14, y: 16 }, { x: 60, y: 62, ore: 5, vents: 1 }], walls: [[36, 0, 36, 28, 2], [36, 44, 36, 72, 2], [76, 0, 76, 24, 2], [76, 46, 76, 72, 2]], rocks: [[56, 14, 3], [56, 58, 3], [100, 38, 3], [20, 36, 2.5]], clear: [[52, 22, 4], [84, 50, 4], [112, 18, 5], [40, 24, 4], [96, 56, 4]] }),
    l3d_split: map('회색 대지 · 갈라진 전선', 112, 104, '북쪽과 남쪽이 좁은 틈 하나로 이어진 땅', { bases: [{ x: 18, y: 86 }, { x: 18, y: 18 }, { x: 90, y: 90, ore: 5, vents: 1 }, { x: 90, y: 14, ore: 5, vents: 1 }], walls: [[0, 52, 50, 52, 2], [62, 52, 112, 52, 2]], rocks: [[50, 74, 3], [60, 30, 3], [100, 66, 2.5], [100, 38, 2.5]], clear: [[80, 26, 4], [80, 82, 4], [56, 52, 4]] }),
    l3d_library: map('회색 대지 · 봉인된 서고', 112, 112, '서고지기가 문을 지키는 옛 서고 터', { bases: [{ x: 18, y: 94 }, { x: 92, y: 92 }, { x: 20, y: 34, ore: 5, vents: 1 }, { x: 94, y: 40, ore: 5, vents: 1 }], walls: [[52, 22, 52, 34, 1.8], [88, 22, 88, 34, 1.8], [56, 56, 64, 56, 1.6], [76, 56, 84, 56, 1.6]], rocks: [[40, 70, 3], [96, 62, 3], [64, 86, 2.5], [10, 60, 2.5]], clear: [[70, 36, 6], [56, 28, 4], [86, 28, 4], [70, 54, 4]] }),
    l3m_mist: map('회색 대지 · 하얀 안개 들판', 112, 96, '하얀 안개가 번지는 들판', { bases: [{ x: 16, y: 78 }, { x: 56, y: 82, ore: 5, vents: 1 }, { x: 90, y: 14, ore: 5, vents: 1 }], rocks: [[36, 56, 3], [70, 70, 3], [96, 56, 3], [26, 30, 2.5], [60, 14, 2.5]], clear: [[50, 54, 4], [84, 36, 4], [36, 24, 4]] }),
    l3m_three: map('회색 대지 · 세 갈래 터', 128, 88, '세 부대가 나눠 지키는 세 곳', { bases: [{ x: 64, y: 74 }, { x: 22, y: 66, ore: 5, vents: 1 }, { x: 106, y: 66, ore: 5, vents: 1 }], walls: [[42, 0, 42, 30, 2], [86, 0, 86, 30, 2], [42, 50, 54, 50, 1.6], [74, 50, 86, 50, 1.6]], rocks: [[64, 46, 3], [20, 50, 2.5], [108, 50, 2.5], [64, 8, 2.5]], clear: [[22, 30, 4], [64, 22, 4], [106, 30, 4]] }),
    l3m_dream: map('회색 대지 · 한별의 꿈', 112, 112, '잠든 한별 둘레로 안개가 번지는 땅', { bases: [{ x: 18, y: 56 }, { x: 94, y: 56, ore: 5, vents: 1 }], walls: [[30, 36, 44, 36, 1.6], [68, 36, 82, 36, 1.6], [30, 76, 44, 76, 1.6], [68, 76, 82, 76, 1.6]], rocks: [[56, 14, 3], [56, 98, 3], [18, 20, 2.5], [96, 94, 2.5]], clear: [[56, 56, 5], [56, 30, 4], [56, 84, 4]] }),
    l3m_under: map('회색 대지 · 땅 밑 기록의 방', 128, 80, '땅 밑으로 이어진 기록의 방들', { bases: [], walls: [[30, 0, 30, 32, 2], [30, 48, 30, 80, 2], [56, 0, 56, 28, 2], [56, 52, 56, 80, 2], [92, 0, 92, 28, 2], [92, 52, 92, 80, 2]], rocks: [[44, 14, 2.5], [44, 66, 2.5], [76, 40, 2.5], [108, 14, 2.5], [108, 66, 2.5]], clear: [[10, 40, 5], [44, 40, 4], [74, 20, 4], [74, 60, 4], [112, 40, 5]] }),
    l3m_final: map('회색 대지 · 이름 없는 서고', 120, 120, '기록 기둥 넷이 둘러선 빈 기록의 자리', { bases: [{ x: 60, y: 104 }, { x: 100, y: 100, ore: 5, vents: 1 }, { x: 20, y: 100, ore: 5, vents: 1 }], walls: [[50, 76, 56, 76, 1.6], [64, 76, 70, 76, 1.6]], rocks: [[40, 80, 3], [80, 80, 3], [14, 62, 2.5], [106, 62, 2.5]], clear: [[60, 56, 6], [30, 40, 4], [90, 40, 4], [30, 80, 4], [90, 80, 4], [60, 84, 4]] }),
  } });

  // ════════════ 2인 · 연합 「지워진 하루」 ════════════
  const duo = [
    DUO({ id: 's3d_1', cadetLv: 5, title: '1장 · 맞춰 보기', map: 'l3d_meet', teams: dteams(0, 1),
      brief: ['철갑회의 「약속의 기억」과 포자군락의 「노래의 기억」. 서로 다른 땅에서 받은 두 기억이 한자리에서 만난다. (한 진영만 깼다면 그 기억과 다른 진영의 기억이다.)', '두 부대가 가운데 「만남의 돌」에 닿아라. 돌 둘레의 잿빛 웅덩이를 모두 밝힌 뒤, 돌 앞의 기록판에서 두 기억을 겹쳐 보라.', '혼자 하면 AI 동료와 함께한다. 둘이 하면 서로 기지를 지키며 만난다.'],
      setup(G) { kick(G, 300, 80, 7); F(G).ash = [[56, 44, 0, '만남의 돌'], [34, 56, 0], [78, 32, 0]]; C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), 56, 30); },
      stages: [
        { say: G => [[A3(G), '두 땅의 기억을 가진 두 부대가 만나요! 가운데 만남의 돌로 가요.'], [lead2(G, 1), '서로 다른 곳에서 왔어도 같은 지휘관을 믿고 왔다.']], marks: both(ashMarks, towerMarks), goals: [reach('meet', 56, 44, 6, '가운데 만남의 돌에 닿기', '만남의 돌')] },
        { say: G => [[A3(G), '돌 둘레가 잿빛이에요. 빛 탑으로 밝혀야 글씨가 보여요.'], [lead2(G, 1), '내 기억을 먼저 내놓겠다. 너도 내놓아라.']], marks: both(ashMarks, towerMarks), goals: [lightGoal(3, '만남의 돌 둘레 웅덩이 밝히기'), Object.assign(tablet('match', 56, 44, '맞춰 본 두 기억', true), { onRead: G => { RTS.campSay(G, ME, '(두 기억을 겹친다. 그런데… 같은 자리가 비어 있다.)'); RTS.campSay(G, lead2(G, 1), '…우리 둘 다 모르는 날이 있다.'); } })] }],
      events: [rd(70, 120)],
      win: G => [[lead2(G, 0), '같은 하루가 두 기억에서 똑같이 비었다. 우연이 아니다.'], [lead2(G, 1), '누가, 왜 하루를 지웠을까.'], [A3(G), '남쪽 골짜기에 옛 다리가 있어요. 두 땅을 잇던 다리예요. 거기에 실마리가 있을지도 몰라요!']] }),

    DUO({ id: 's3d_2', cadetLv: 5, title: '2장 · 기억의 다리', map: 'l3d_bridge', teams: dteams(0, 1),
      brief: ['두 땅을 잇던 옛 다리가 가운데에서 끊겨 있다. 다리 양쪽 끝의 잿빛 웅덩이를 빛으로 밝혀야 다리가 다시 이어진다.', '다리 서쪽 끝과 동쪽 끝의 웅덩이를 모두 밝히고, 두 끝이 함께 밝은 채로 40초를 버텨라. 파수꾼은 빛 탑을 노린다.', '둘이 하면 양쪽 끝을 하나씩 맡고, 혼자 하면 차례로 밝힌다.'],
      setup(G) { kick(G, 300, 80, 7); F(G).ash = [[44, 40, 0, '다리 서쪽 끝'], [84, 40, 0, '다리 동쪽 끝'], [26, 22, 0], [102, 58, 0]]; C().spawnAt(G, npc(G), ['g_warden', 'g_sentry'].slice(0, C().n(G, 2)), 64, 40); },
      stages: [
        { say: G => [[A3(G), '다리 양쪽 끝에 웅덩이가 있어요. 한쪽씩 밝혀요!'], [lead2(G, 1), '내가 반대쪽을 맡겠다. 혼자면 네가 차례로 가라.']], marks: both(ashMarks, towerMarks), goals: [pair('다리 양쪽 끝 밝히기', 0, 1)] },
        { say: G => [[A3(G), '양쪽이 함께 밝아야 다리가 이어져요. 빛 탑을 지켜요!']], marks: both(ashMarks, towerMarks), goals: [{ text: '다리 양쪽을 함께 밝혀 두기 (40초)', key: 'bridge', need: 40, at: [64, 40, 6, '기억의 다리'], acc: G => poolLit(G, 0) && poolLit(G, 1) }] }],
      events: [rd(60, 90), { stage: 1, every: 30, from: 5, run: (G, n) => { const t = towers(G)[n % 2] || towers(G)[0]; if (t) raid(G, n, ['g_sentry', 'g_sentry', 'g_warden'], n % 2 ? 64 : 62, n % 2 ? 6 : 74, { x: t.x, y: t.y }); } }],
      win: G => [[lead2(G, 0), '다리가 이어졌다.'], [A3(G), '다리 바닥에 발자국이 찍혀 있어요. 큰 발자국이에요… 누군가 이 다리를 건너 하루를 지우러 갔어요.']] }),

    DUO({ id: 's3d_3', cadetLv: 5, title: '3장 · 지우는 자의 발자국', map: 'l3d_trail', teams: dteams(0, 1),
      brief: ['다리 건너 길에는 큰 발자국이 이어져 있다. 지워진 하루를 지운 이는 이 길로 갔다.', '발자국 셋을 차례로 따라가라. 길목마다 파수꾼이 지키고 있다. 끝에서 발자국 옆의 기록판을 해독하라.', '혼자 하면 AI 동료가 곁에서 싸운다.'],
      setup(G) { kick(G, 300, 80, 7); F(G).ash = [[40, 24, 0], [96, 56, 0]]; const n = npc(G); C().spawnAt(G, n, ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), 52, 22); C().spawnAt(G, n, ['g_sentry', 'g_warden'].slice(0, C().n(G, 2)), 84, 50); C().spawnAt(G, n, ['g_warden', 'g_sentry', 'g_sentry'].slice(0, C().n(G, 3)), 112, 18); },
      stages: [
        { say: G => [[A3(G), '큰 발자국이에요! 첫 발자국은 저 위쪽이에요.']], marks: both(ashMarks, towerMarks), goals: [reach('f1', 52, 22, 6, '첫 발자국에 닿기', '첫 발자국')] },
        { say: G => [[lead2(G, 1), '발자국이 아래로 꺾인다. 파수꾼이 길을 막고 있다.']], marks: both(ashMarks, towerMarks), goals: [reach('f2', 84, 50, 6, '둘째 발자국에 닿기', '둘째 발자국')] },
        { say: G => [[A3(G), '마지막 발자국이에요. 근처에 기록판도 있어요!']], marks: both(ashMarks, towerMarks), goals: [reach('f3', 112, 18, 6, '셋째 발자국에 닿기', '셋째 발자국')] },
        { say: G => [[A3(G), '발자국 옆 기록판이에요. 읽어요!']], goals: [Object.assign(tablet('prints', 112, 18, '발자국의 주인'), { onRead: G => { RTS.campSay(G, A3(G), '발자국 모양이… 파수꾼의 돌 발이에요!'); RTS.campSay(G, lead2(G, 0), '지운 것은 도둑이 아니었다. 파수꾼 자신이었다.'); } })] }],
      events: [rd(75, 140, 1)],
      win: G => [[lead2(G, 1), '파수꾼이 제 손으로 하루를 지웠다니.'], [lead2(G, 0), '왜 그랬는지 서고에서 물어보자. 기록이 봉인된 서고가 북동쪽에 있다.']] }),

    DUO({ id: 's3d_4', cadetLv: 5, title: '4장 · 서로 다른 기억', map: 'l3d_split', teams: dteams(0, 1),
      brief: ['서고로 가는 땅이 가운데 벽으로 갈라져 있다. 북쪽과 남쪽은 좁은 틈 하나로만 이어진다.', '북쪽과 남쪽의 웅덩이를 모두 밝히고, 두 전선을 100초 동안 지켜라. 그다음 가운데 틈에서 만나라.', '같은 일을 두 진영이 다르게 기억해서 잠깐 다툴 수 있다. 다르게 기억해도 둘 다 맞을 수 있다.'],
      setup(G) { kick(G, 320, 90, 7); F(G).ash = [[80, 82, 0, '남쪽 전선'], [80, 26, 0, '북쪽 전선']]; C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), 56, 40); C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), 56, 66); },
      stages: [
        { say: G => [[lead2(G, 0), '북쪽은 내가 본 대로 이랬다.'], [lead2(G, 1), '아니다, 내가 기억하는 북쪽은 다르다.'], [A3(G), '두 분 다 잠깐만요! 웅덩이부터 밝혀요!']], marks: both(ashMarks, towerMarks), goals: [pair('북쪽·남쪽 웅덩이 밝히기', 0, 1)] },
        { say: G => [[lead2(G, 1), '…네 말대로 한 번 해 보자. 우리는 서로 다른 쪽을 지킨다.']], marks: both(ashMarks, towerMarks), goals: [survive(100, '두 전선 100초 지키기')] },
        { say: G => [[lead2(G, 0), '둘 다 맞을 수도 있어. 네 쪽에서 본 것과 내 쪽에서 본 것이 다르니까.'], [A3(G), '이제 가운데 틈에서 만나요!']], marks: both(ashMarks, towerMarks), goals: [reach('merge', 56, 52, 5, '가운데 틈에서 합류하기', '틈')] }],
      events: [rd(70, 100), { stage: 1, every: 22, from: 4, run: (G, n) => { const t = towers(G)[n % Math.max(1, towers(G).length)]; if (t) raid(G, n, ['g_sentry', 'g_sentry'], n % 2 ? 100 : 30, n % 2 ? 14 : 92, { x: t.x, y: t.y }); } }],
      win: G => [[lead2(G, 1), '다르게 기억해도 다투지 않고 맞춰 보니 더 많은 것이 보였다.'], [lead2(G, 0), '서고가 바로 앞이다.']] }),

    DUO({ id: 's3d_5', cadetLv: 5, title: '5장 · 봉인된 서고', music: 'boss', map: 'l3d_library', teams: dteams(0, 1),
      brief: ['봉인된 서고를 서고 파수꾼 대장이 지키고 있다. 둘레의 잿빛 웅덩이 셋이 어두운 동안 대장은 부서져도 다시 맞춰진다.', '웅덩이 셋을 밝혀 대장의 힘을 끊고, 대장을 멈춰라. 마지막으로 서고 문 앞 기록판을 해독하라.', '혼자 하면 AI 동료와 함께한다.'],
      setup(G) { kick(G, 520, 150, 8); F(G).ash = [[56, 28, 0], [86, 28, 0], [70, 54, 0]]; bossSet(G, 'g_keeper', 70, 36); C().spawnAt(G, npc(G), ['g_warden', 'g_warden', 'g_sentry', 'g_sentry'].slice(0, C().n(G, 4)), 70, 42); },
      stages: [
        { say: G => [[KEEP, '…여기는 지워진 날의 서고. 아무도 들어갈 수 없다.'], [A3(G), '웅덩이 셋이 어두운 동안엔 대장이 다시 맞춰져요. 먼저 밝혀요!']], marks: both(ashMarks, towerMarks, idMarks('boss', KEEP)), goals: [lightGoal(3, '서고 둘레 잿빛 웅덩이 밝히기')] },
        { say: G => [[KEEP, '…빛이 나를 묶는다…'], [A3(G), '이제 부서지면 다시 안 맞춰져요! 대장을 멈춰요!']], marks: both(ashMarks, towerMarks, idMarks('boss', KEEP)), goals: [killIds('boss', '서고 파수꾼 대장 멈추기')] },
        { say: G => [[A3(G), '대장이 멈췄어요. 서고 문 앞 기록판이 열렸어요.']], goals: [Object.assign(tablet('seal', 70, 44, '봉인된 서고'), { onRead: G => RTS.campSay(G, ME, '(봉인이 풀리는 소리가 난다.)') })] }],
      events: [{ every: .5, scale: false, run: bossHold(70, 36) }, rd(60, 90)],
      win: G => [[KEEP, '…이제 말하겠다. 도둑은 없었다. 우리가 지웠다. 너무 아파서.'], [KEEP, '첫 빛에서 작은 조각 하나가 떨어져 나가 홀로 남은 날이었다. 모두가 그 조각을 잊기로 했다.'], [lead2(G, 0), '그래서 하루가 비어 있었구나.'], [lead2(G, 1), '지워도 아픔은 사라지지 않았을 텐데.'], ['', '— 서고 바닥 밑에서 하얀 안개가 솟는다. 지워진 기억들이 모여 「빈 기록」이 깨어난다 —'], [A3(G), '지휘관님, 땅이 흔들려요!'], ['', '— 2인 「지워진 하루」 끝 · 본편 「빛이 뿌리내린 날」이 열립니다 —']] }),
  ];

  // ════════════ 본편 「빛이 뿌리내린 날」 ════════════
  const MAIN = o => SOLO(Object.assign({ cadetLv: 5 }, o, { tick: G => { fogTick(G); if (o.tick) o.tick(G); } }));
  // 다른 진영 동료 부대(우리 편에 붙인다): 벨카·철갑회, 세라·포자군락, 그림자 대장·개척단
  const ally = (G, fac, x, y, n) => { const f = C().army(fac, 2, C().n(G, n || 4)), ids = C().spawnAt(G, me, f, x, y); const h = mk(G, me, RTS.S2FAC.HERO_DEF[fac], x, y + 2, 2, true); if (h) ids.push(h.id); return ids; };
  const main = [
    MAIN({ id: 's3m_1', title: '1장 · 하얀 안개', map: 'l3m_mist', teams: mteams(0),
      brief: ['「빈 기록」에서 나온 하얀 안개가 들판으로 번진다. 안개에 닿은 동료는 자기가 하던 일을 잊고 멍하니 서 있는다.', '안개의 뿌리는 어두운 잿빛 웅덩이다. 빛 탑으로 웅덩이 셋을 밝히면 안개가 물러난다.', '안개 속에서는 우리 유닛이 느려지고 공격이 더뎌진다. 안개 밖에서 준비하라.'],
      setup(G) { supply(G, 2); res(G, 350, 80); const h = C().hq(G, me); if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_medic'], h.x + 6, h.y - 6); } F(G).ash = [[50, 54, 0], [84, 36, 0], [36, 24, 0]]; fogInit(G); },
      stages: [
        { say: [[MIR, '지휘관님, 하얀 안개예요! 닿은 동료들이 지휘관님만 멍하니 바라봐요.'], [MIR, '안개는 어두운 웅덩이에서 나와요. 빛 탑을 세우면 물러나요. 병영과 빛 탑부터 지어요!']], marks: both(ashMarks, towerMarks), goals: [have('barracks', 1, '병영 짓기'), haveTower(2)] },
        { say: [[MIR, '웅덩이 곁에 빛 탑을 세워요. 밝아지면 안개가 줄어들어요.']], marks: both(ashMarks, towerMarks), goals: [lightGoal(3, '안개의 뿌리 웅덩이 밝히기')] }],
      events: [{ every: .5, scale: false, run: ashTick }, rd(65, 110)],
      win: [[MIR, '안개가 걷혔어요! 멍하니 서 있던 동료들이 다시 움직여요.'], [ME, '(할 일을 잊지 않게 해 준 것은 빛이었다.)'], [MIR, '그런데 안개가 나온 곳이 땅속 깊은 서고 쪽이에요. 혼자서는 다 막을 수 없을 것 같아요… 벨카와 세라, 그림자 대장에게 도움을 청해요.']] }),

    MAIN({ id: 's3m_2', title: '2장 · 모두에게 맡기기', map: 'l3m_three', teams: mteams(0),
      brief: ['안개의 뿌리가 세 곳에서 동시에 자라난다. 서쪽은 벨카, 가운데는 그림자 대장, 동쪽은 세라의 부대가 지킨다.', '혼자서는 세 곳을 다 막을 수 없다. 직접 갈 곳을 하나 고르고, 나머지는 동료에게 맡겨라. 맡긴 곳은 80초 안에 지휘관이 가지 않으면 동료가 알아서 빛 탑을 세운다.', '세 곳의 웅덩이를 모두 밝히고 150초를 지켜라.'],
      setup(G) { supply(G, 2); res(G, 400, 100); const h = C().hq(G, me); if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_medic', 'p_worker'], h.x + 6, h.y - 6); }
        F(G).ash = [[22, 30, 0, '서쪽 · 벨카'], [64, 22, 0, '가운데 · 그림자'], [106, 30, 0, '동쪽 · 세라']]; fogInit(G); F(G).site = [{ fac: 'ironclad', who: BELKA, x: 22, y: 34 }, { fac: 'pioneers', who: SHADOW, x: 64, y: 26 }, { fac: 'swarm', who: SERA, x: 106, y: 34 }]; F(G).squad = F(G).site.map(s => ally(G, s.fac, s.x, s.y, 4)); F(G).dele = [0, 0, 0]; },
      // 지휘관이 직접 가 있는 곳은 맡기지 않은 곳으로 본다
      tick(G) { const f = F(G); (f.site || []).forEach((s, i) => { const a = f.ash[i]; const c = G.ents.find(e => e.team === me && !e.dead && E[e.def].cadet); if (f.dele[i] || a[2] || G.tick < 80 * RTS.HZ || (c && (c.x - s.x) ** 2 + (c.y - s.y) ** 2 <= 144) || !C().alive(G, f.squad[i])) return; const t = C().building(G, me, { ironclad: 'i_ltower', pioneers: 'p_ltower', swarm: 's_ltower' }[s.fac], a[0], a[1] + 3); if (t) { f.dele[i] = 1; RTS.campSay(G, s.who, '이곳은 내게 맡겨라. 빛 탑을 세웠다!'); } }); },
      stages: [
        { say: [[MIR, '세 곳이에요! 벨카는 서쪽, 그림자 대장은 가운데, 세라는 동쪽을 맡아요.'], [BELKA, '묻겠다. 지휘관, 어디로 갈 테냐.'], [SHADOW, '직접 갈 곳은 네가 정해라. 나머지는 우리가 한다.']], marks: both(ashMarks, towerMarks), goals: [lightGoal(3, '세 곳의 웅덩이 밝히기')] },
        { say: [[SERA, '맡겨 준 곳은 내가 지키마.'], [MIR, '이제 150초만 버티면 돼요. 믿고 맡겨요!']], marks: both(ashMarks, towerMarks), goals: [survive(150, '세 곳을 150초 지키기')] }],
      events: [{ every: .5, scale: false, run: ashTick }, rd(60, 100), { stage: 1, every: 24, from: 3, run: (G, n) => { const s = F(G).site[n % 3], t = C().nearest(G, me, { x: s.x, y: s.y }); if (t) raid(G, n, ['g_sentry', 'g_sentry', 'g_warden'], [22, 64, 106][n % 3], 4, { x: s.x, y: s.y }); } }],
      win: [[BELKA, '맡긴 곳을 모두 지켰다. 혼자 다 하려 하지 않은 것이 옳았다.'], [SERA, '함께하니 노래도 끊기지 않았다.'], [SHADOW, '…그런데 지휘관. 한별이 잠든 곳에도 안개가 번지고 있다.'], [MIR, '큰일이에요! 한별 대장님께 가요!']] }),

    MAIN({ id: 's3m_3', title: '3장 · 한별의 꿈', map: 'l3m_dream', teams: mteams(0),
      brief: ['안개가 잠든 한별에게까지 번진다. 한별을 지금 깨우면 빛이 뿌리내리지 못한다. 한별은 깨우지 않고 스스로 지켜야 한다.', '지휘관 결정: 북쪽 길을 막을까, 남쪽 길을 막을까. 막기로 한 쪽에는 동료 부대가 오고, 다른 쪽은 안개가 더 짙어진다.', '한별 둘레의 웅덩이 둘을 밝히고 120초 동안 한별을 지켜라. 한별이 쓰러지면 실패.'],
      setup(G) { supply(G, 2); res(G, 450, 120); const h = C().hq(G, me); if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_medic', 'p_worker'], h.x + 6, h.y - 6); }
        const u = mk(G, me, 'p_hero', 56, 56, 2, true); if (u) { u.s3ward = .6; F(G).hero = u.id; } F(G).ash = [[56, 30, 0, '북쪽 웅덩이'], [56, 84, 0, '남쪽 웅덩이']]; fogInit(G); },
      tick(G) { const u = G.byId[F(G).hero]; if (u && !u.dead && u.order) { RTS.issue(G, u, null); } },
      stages: [
        { enter: G => ask(G, 'dream', '안개가 한별에게 번진다. 두 길 중 어느 쪽을 먼저 막을까? (어느 쪽이든 한별은 깨우지 않는다)', ['북쪽 길을 막는다 (북쪽에 동료 부대가 오고, 남쪽 안개가 더 짙어진다)', '남쪽 길을 막는다 (남쪽에 동료 부대가 오고, 북쪽 안개가 더 짙어진다)'], { head: '지휘관 결정' }),
          say: [[MIR, '한별 대장님이 꿈속에서 빛을 지키고 계세요. 깨우면 안 돼요!'], [SHADOW, '…네가 정해라, 지휘관. 어느 쪽이든 책임은 네 몫이다.']], goals: [chosen('dream')] },
        { enter: G => { const n = F(G).ch_dream === 0, x = 56, y = n ? 40 : 72; F(G).ward = ally(G, n ? 'ironclad' : 'swarm', x, y, 5); C().building(G, me, 'p_turret', x - 3, y); C().building(G, me, 'p_turret', x + 3, y); F(G).far = n ? 1 : 0; RTS.campSay(G, n ? BELKA : SERA, '이쪽은 내가 막는다. 한별은 안전하다.'); },
          say: [[MIR, '한별 대장님 둘레의 웅덩이 둘을 밝혀요! 안개가 한별 대장님께 닿으면 안 돼요!']], marks: both(ashMarks, towerMarks), goals: [lightGoal(2, '한별 둘레 웅덩이 밝히기')] },
        { say: [[MIR, '이제 120초만 지켜요. 한별 대장님을 깨우지 말고 스스로 지키게 해요!']], marks: both(ashMarks, towerMarks), goals: [survive(120, '한별 지키기 (120초)')] }],
      events: [{ every: .5, scale: false, run: ashTick }, rd(55, 80), { stage: 2, every: 20, from: 3, run: (G, n) => { const far = F(G).far, y0 = far ? 100 : 12, t = G.byId[F(G).hero]; if (t && !t.dead) raid(G, n, ['g_sentry', 'g_sentry', 'g_warden'], 56, y0, { x: t.x, y: t.y }); } }],
      win: [[MIR, '안개가 한별 대장님께 닿지 못했어요!'], [HERO, '…꿈속에서 네 목소리를 들었다. 스스로 지켰구나.'], [HERO, '깨우지 않고 지켜 준 덕에 빛이 땅에 더 깊이 내렸다. 이제 땅 밑으로 내려가 안개가 어디서 왔는지 보아라.'], [ME, '(스스로 정하고, 끝까지 지켰다.)']] }),

    MAIN({ id: 's3m_4', title: '4장 · 지워진 하루', map: 'l3m_under', teams: mteams(null),
      brief: ['땅 밑으로 내려간다. 본진은 없다. 서고에서 이어진 기록의 방 셋이 지워진 하루를 한 쪽씩 품고 있다.', '방마다 옛 기록판을 해독하며 앞으로 나아가라. 마지막 방의 기록판이 가장 길다. 방마다 파수꾼이 지키고 있다.', '파수꾼이 계속 나오니 빛지기와 빛 탑으로 웅덩이를 밝히며 가라.'],
      setup(G) { res(G, 450, 150); const sh = mk(G, me, 'p_shadow', 9, 38, 2, true); if (sh) F(G).shadow = sh.id; C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_gren', 'p_medic', 'p_worker', 'p_lamp'], 10, 40); ally(G, 'ironclad', 12, 44, 3); ally(G, 'swarm', 12, 36, 3);
        F(G).ash = [[44, 40, 0], [74, 20, 0], [74, 60, 0]]; const n = npc(G); C().spawnAt(G, n, ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), 44, 30); C().spawnAt(G, n, ['g_sentry', 'g_warden'].slice(0, C().n(G, 2)), 76, 20); C().spawnAt(G, n, ['g_sentry', 'g_sentry', 'g_warden'].slice(0, C().n(G, 3)), 76, 60); C().spawnAt(G, n, ['g_warden', 'g_warden', 'g_sentry'].slice(0, C().n(G, 3)), 108, 40); },
      stages: [
        { say: [[SHADOW, '땅 밑이다. 길이 좁으니 대열을 지켜라.'], [MIR, '첫 방의 기록판이에요!']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('u1', 44, 40, '첫 쪽 · 모두가 웃던 날'), { onRead: G => RTS.campSay(G, MIR, '"첫 빛에서 모두가 한 몸으로 웃던 날이 있었다…"') })] },
        { say: [[MIR, '두 번째 방은 위쪽이에요.']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('u2', 74, 20, '둘째 쪽 · 떨어져 나간 조각'), { onRead: G => RTS.campSay(G, SHADOW, '"그날 작은 조각 하나가 첫 빛에서 떨어져 나갔다. 아무도 돌아보지 않았다."') })] },
        { say: [[MIR, '세 번째 방이에요. 아래쪽으로 가요.']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('u3', 74, 60, '셋째 쪽 · 홀로 남은 울음'), { onRead: G => RTS.campSay(G, BELKA, '"조각은 어둠 속에서 울었다. 우리는 그 소리를 듣기 싫어 기억을 지웠다."') })] },
        { say: [[SERA, '마지막 방이다. 기록판이 아주 길구나.'], [MIR, '천천히 끝까지 읽어요!']], marks: both(ashMarks, towerMarks), goals: [Object.assign(tablet('u4', 112, 40, '지워진 하루'), { onRead: G => { RTS.campSay(G, ME, '(조각은 혼자 오래 남아 외로워졌다. 그 조각이 잿빛 심장이 되었다.)'); RTS.campSay(G, SHADOW, '…그림자는 그 마음을 안다. 우리도 버려진 마음이었으니까.'); } })] }],
      events: [{ every: .5, scale: false, run: ashTick }, rd(70, 120, 1)],
      win: [[SHADOW, '그 조각이 잿빛 심장이었다. 시즌 1의 모든 다툼이 거기서 시작됐다.'], [BELKA, '우리는 아픈 것을 지우면 아프지 않을 거라 믿었다.'], [SERA, '지워도 사라지지 않았다. 땅 밑에 모여 「빈 기록」이 되었구나.'], [MIR, '지휘관님, 빈 기록이 이름 없는 서고에서 기다리고 있어요.'], [ME, '(아파도 기억한다. 다시는 혼자 두지 않기 위해.)']] }),

    MAIN({ id: 's3m_5', title: '5장 · 이름을 적다', music: 'boss', map: 'l3m_final', teams: mteams(0),
      brief: ['마지막 싸움. 「빈 기록」이 이름 없는 서고에서 깨어났다. "잊어라. 잊으면 아프지 않다."', '둘레의 기록 기둥 넷(개척단·철갑회·포자군락·그림자)을 모두 빛으로 밝혀라. 기둥이 어두운 동안 빈 기록은 부서져도 다시 맞춰진다.', '기둥을 밝히고 빈 기록을 멈춘 뒤, 마지막 기록판에 잿빛 심장의 이름을 적어라.'],
      setup(G) { supply(G, 3); res(G, 600, 200); const h = C().hq(G, me); if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().building(G, me, 'p_lab', h.x + 7, h.y + 3); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_gren', 'p_medic', 'p_medic'], h.x + 6, h.y - 6); } ally(G, 'ironclad', 50, 98, 4); ally(G, 'swarm', 70, 98, 4); const sh = mk(G, me, 'p_shadow', 60, 96, 2, true); if (sh) F(G).shadow = sh.id;
        F(G).ash = [[30, 40, 0, '개척단 기둥'], [90, 40, 0, '철갑회 기둥'], [30, 80, 0, '포자군락 기둥'], [90, 80, 0, '그림자 기둥']]; fogInit(G); bossSet(G, 'g_blank', 60, 56); C().spawnAt(G, npc(G), ['g_warden', 'g_warden', 'g_sentry', 'g_sentry'].slice(0, C().n(G, 4)), 60, 64); },
      stages: [
        { say: [[BLANK, '…잊어라. 잊으면 아프지 않다. 아무것도 기억하지 않아도 된다.'], [ME, '(저건 악당이 아니다. 잊힌 것들이다.)'], [MIR, '기둥 넷이 어두운 동안엔 빈 기록이 다시 맞춰져요. 안개도 번져요. 먼저 밝혀요!']], marks: both(ashMarks, towerMarks, idMarks('boss', BLANK)), goals: [lightGoal(4, '기록 기둥 넷 밝히기')] },
        { say: [[BLANK, '…빛이… 기억을 다시 부른다…'], [ME, '아파도 기억할게. 다시는 혼자 두지 않게.'], [MIR, '지금이에요! 빈 기록을 멈춰요!']], marks: both(ashMarks, towerMarks, idMarks('boss', BLANK)), goals: [killIds('boss', '빈 기록 멈추기')] },
        { say: [[MIR, '빈 기록이 가라앉았어요. 마지막 기록판이 비어 있어요. 이름을 적을 차례예요.']], goals: [Object.assign(tablet('name', 60, 62, '이름을 적다'), { onRead: G => { RTS.campSay(G, ME, '(떨어져 나가 혼자 울던 작은 조각. 그 이름을 적는다.)'); RTS.campSay(G, MIR, '기록판이 환하게 빛나요!'); } })] }],
      events: [{ every: .5, scale: false, run: bossHold(60, 56) }, rd(55, 90)],
      win: [[BLANK, '…이름이… 적혔다. 나는… 지워진 것이 아니라… 기다리던 것이었구나.'], [BELKA, '빈 기록은 사라지지 않고 「모두의 기록」이 되었다. 파수꾼은 이제 기억을 읽어 주는 자다.'], [SERA, '노래가 돌아왔다. 회색 대지에 처음으로 풀이 돋는구나.'], [HERO, '…내가 없는 동안 무슨 일이 있었나?'], [ME, '(처음부터 끝까지 스스로 보고한다.)'], [HERO, '이제 가르칠 것이 없구나, 지휘관.'], ['', '— 견습 지휘관은 이제 정식 지휘관이 되었다 —'], ['', '— 시즌 3 「빛의 대지」 끝 —']] }),
  ];

  const dreamFail = G => { const u = G.byId[F(G).hero]; return !u || u.dead ? '한별이 쓰러졌습니다' : ''; };
  main[2].stages.forEach(S => { S.fail = dreamFail; });
  RTS.CAMPAIGN.groups.push(
    { id: 's3duo', kind: 's3duo', s3: true, name: '2인 · 연합 · 지워진 하루 (5장)', missions: duo },
    { id: 's3main', kind: 's3main', s3: true, faction: 'pioneers', name: '본편 · 빛이 뿌리내린 날 (5장)', missions: main });

  // 해금: 철갑회·포자군락 중 한 곳을 5장까지 깨면 2인, 2인 5장을 깨면 본편
  const st7 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st7(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false), g0 = s.groupOpen; const S = s.s3;
    S.duoOpen = !!(S.open && (done('s3i_5') || done('s3s_5'))); S.duoDone = done('s3d_5'); S.mainDone = done('s3m_5');
    s.groupOpen = g => g.kind === 's3duo' ? S.duoOpen : g.kind === 's3main' ? S.duoDone : g0(g); return s; };
  RTS.S3END = { fogTick };
})();
