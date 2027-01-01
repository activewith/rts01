// season3.js — 광맥전선 시즌 3 「빛의 대지」(2026-12-16). 시즌 2 최종장(귀환)을 깨면 열린다.
// 한별이 회색 대지에 빛을 심느라 깊은 잠(빛의 잠)에 들고, 견습 지휘관(플레이어)이 처음으로 직접 지휘한다. 주제: 스스로 하기와 책임.
// 적: 「기록의 파수꾼」 — 광석·에테르(행성의 기억)를 지키는 옛 기계. 빛이 퍼지자 '기억 도둑'이 왔다고 오해해 깨어났다.
// 새 장치(이 파일 + app.js 's3 장치'):
//   빛 탑(p_ltower): 시즌 3에서만 짓는다(campOnly 's3light' — 미션이 팀에 t.camp.s3light를 켠다, RTS.techOk). 둘레 RTS.S3.lightR칸을 밝힌다. 잿빛 웅덩이를 밝히면 파수꾼이 거기서 더 나오지 않는다.
//   옛 기록판: 지도 표식. 내 유닛이 닿으면 화면이 긴 지문 문제(학습 미션)를 내고, 통과하면 명령 s3act(tab)로 해독된다. 학습 미션을 끈 기기는 바로 해독.
//   지휘관 결정: 둘 중 하나를 고르는 장면(명령 s3act(choice)). 고른 결과가 다음 장 조건을 바꾼다(정답이 따로 없음).
// 시작: 특별 작전 마지막 장(포자군락 3장 「여왕의 옛 둥지」) 다시 하기 → 둥지 밑에서 단서 「기억의 열쇠」(SP.CLUES.key) → 시즌 3 오프닝 → 프롤로그.
//   그 돌이 한별의 빛에 울려 땅속의 파수꾼을 깨운다(사건의 발단). 파수꾼은 열쇠를 가져간 쪽을 '기억 도둑'으로 오해한다. 5장 끝에 견습 지휘관이 열쇠를 첫 기록에게 돌려준다.
// 이번 묶음: 프롤로그 + 1인 · 개척단 「첫 지휘」 5장. 철갑회·포자군락 1인, 2인, 본편은 다음 묶음.
(function () {
  const E = RTS.defs.entities, C = () => RTS.camp, K = RTS.S2K, me = 0;
  const { mk } = K;
  const HERO = '대장 한별', MIR = '기술병 미르', SHADOW = '그림자 대장', FIRST = '첫 기록', SENT = '파수꾼', ME = '견습 지휘관';

  // ════════════ 유닛·건물 ════════════
  const guard = o => Object.assign({ kind: 'unit', supply: 0, cost: { ore: 0 }, time: 1, tags: ['mech'], sight: 8 }, o);
  // 빛지기: 공격하지 않고 둘레 RTS.S3.lampR칸을 밝히며(움직이는 빛) 6칸 안 동료가 받는 피해를 25% 줄인다(super.js의 수호 오라)
  const lamp = o => Object.assign({ kind: 'unit', abbr: '등', key: 'L', r: .42, sight: 9, supply: 1, cost: { ore: 75, gas: 25 }, time: 18, passive: true, aura: true, lamp: true, campOnly: 's3light', desc: '싸우지 않고 빛으로 돕는다. 둘레 4칸을 밝히고(잿빛 웅덩이도 서 있는 동안 밝아진다), 6칸 안 동료가 받는 피해를 25% 줄인다(시즌 3)' }, o);
  // 견습 지휘관(플레이어 자신): 쓰러져도 실패가 아니다. 20초 뒤 본진(없으면 부대 곁)으로 돌아온다. 기술은 장을 깰수록 늘어난다(u.s3lv)
  const cadet = o => Object.assign({ kind: 'unit', name: '견습 지휘관', abbr: '견', r: .55, hp: 420, armor: 2, speed: 3.1, sight: 10, supply: 0, cost: { ore: 0 }, time: 1, hero: true, cadet: true, abilities: ['s3flare', 's3cheer', 's3guard'], desc: '이 부대의 지휘관, 바로 너. 쓰러지면 20초 뒤에 다시 돌아온다' }, o);
  const lvNeed = (u, n) => (u.s3lv || 0) >= n ? '' : `개척단 이야기 ${n}장에서 배운다`;
  const allies = (G, u, r, f) => RTS.query(G, u.x, u.y, r, o => { if (!o.dead && !o.inside && RTS.defs.entities[o.def].kind === 'unit' && (o.team === u.team || RTS.ally(G, o.team, u.team)) && Math.hypot(o.x - u.x, o.y - u.y) <= r) f(o); });
  RTS.mod({ abilities: {
    s3flare: { short: '빛', name: '빛 조명탄', key: 'Q', target: 'self', cooldown: 30, desc: '서 있는 자리를 25초 동안 밝히고(5칸), 둘레 6칸 동료의 체력을 15% 채운다', need: (G, u) => lvNeed(u, 1),
      use(G, u) { const F = G.camp && G.camp.flags; if (F) (F.flares = F.flares || []).push({ x: u.x, y: u.y, until: G.tick + 25 * RTS.HZ }); allies(G, u, 6, o => { const m = RTS.stat(G, o, 'hp'); o.hp = Math.min(m, o.hp + m * .15); }); RTS.emit(G, 'shield', { e: u }); }, ai(G, u) { if (u.hp < RTS.stat(G, u, 'hp') * .6) RTS.commands.ability(G, u.team, { ids: [u.id], ability: 's3flare' }); } },
    s3cheer: { short: '응원', name: '힘내라!', key: 'E', target: 'self', cooldown: 25, desc: '둘레 7칸 동료가 8초 동안 25% 빠르게 움직이고 공격한다', need: (G, u) => lvNeed(u, 2),
      use(G, u) { allies(G, u, 7, o => RTS.addBuff(G, o, 's3cheer', 8, { speed: 1.25, cooldown: .8 })); }, ai(G, u) { if (RTS.scan(G, u, RTS.weapon(u), 7)) RTS.commands.ability(G, u.team, { ids: [u.id], ability: 's3cheer' }); } },
    s3guard: { short: '방패', name: '빛의 방패', key: 'R', target: 'self', cooldown: 40, desc: '6초 동안 둘레 5칸 동료가 받는 피해를 절반으로 줄인다', need: (G, u) => lvNeed(u, 4),
      use(G, u) { u.shieldUntil = G.tick + 6 * RTS.HZ; G._shT = -1; RTS.emit(G, 'shield', { e: u }); }, ai(G, u) { if (u.hp < RTS.stat(G, u, 'hp') * .7 && RTS.scan(G, u, RTS.weapon(u), 7)) RTS.commands.ability(G, u.team, { ids: [u.id], ability: 's3guard' }); } } } });
  RTS.mod({ entities: {
    p_ltower: { kind: 'building', name: '빛 탑', abbr: '빛', key: 'Q', art: 'p_ltower', size: [2, 2], hp: 520, armor: 1, sight: 9, cost: { ore: 100 }, time: 20, campOnly: 's3light', ltower: true,
      desc: '견습 지휘관이 한별에게서 받은 빛을 심는 탑. 둘레 7칸의 잿빛 땅을 밝힌다. 밝힌 잿빛 웅덩이에서는 파수꾼이 더 나오지 않는다(시즌 3)' },
    i_ltower: { kind: 'building', name: '빛 송신탑', abbr: '빛', key: 'Q', art: 'i_ltower', size: [2, 2], hp: 520, armor: 1, sight: 9, cost: { ore: 100 }, time: 20, campOnly: 's3light', ltower: true, desc: '한별의 빛을 받아 퍼뜨리는 철갑회 탑. 둘레 7칸의 잿빛 땅을 밝힌다. 밝힌 자리에서는 잠든 봇이 깨어난다(시즌 3)' },
    s_ltower: { kind: 'building', name: '빛 꽃', abbr: '빛', key: 'Q', art: 's_ltower', size: [2, 2], hp: 480, armor: 0, sight: 9, cost: { ore: 100 }, time: 20, campOnly: 's3light', ltower: true, desc: '한별의 빛을 머금고 피는 꽃. 둘레 7칸의 잿빛 땅을 밝힌다. 노래가 다시 들리게 한다(시즌 3)' },
    p_lamp: lamp({ name: '빛지기', art: 'lamp', hp: 90, speed: 2.8, tags: ['bio'], requires: ['p_barracks'] }), i_lamp: lamp({ name: '등불봇', art: 'lamp_i', hp: 110, speed: 2.7, tags: ['mech'], requires: ['i_forge'] }), s_lamp: lamp({ name: '반딧충', art: 'lamp_s', hp: 80, speed: 3, tags: ['bio'], requires: ['s_pool'] }),
    p_cadet: cadet({ art: 'cadet', bill: 'hero_cadet', glow: '#9ff0ff', tags: ['bio'], weapon: { damage: 13, range: 6, cooldown: .75, speed: 26, art: 'tracer' } }),
    i_cadet: cadet({ name: '견습 기사', abbr: '견', art: 'cadet_i3', bill: 'hero_ironcadet', glow: '#8fe6ff', tags: ['mech'], weapon: { damage: 14, range: 5.5, cooldown: .8, speed: 28, art: 'tracer' } }),
    s_cadet: cadet({ name: '견습 감응체', abbr: '견', art: 'cadet_s3', bill: 'hero_sporecadet', glow: '#f0a8ff', tags: ['bio'], weapon: { damage: 13, range: 5.5, cooldown: .75, speed: 20, art: 'tracer' } }),
    g_sentry: guard({ name: '파수꾼', abbr: '파', art: 'g_sentry', r: .6, hp: 125, armor: 1, speed: 2.5, weapon: { damage: 8, range: 4.5, cooldown: 1.2, speed: 18, art: 'tracer' }, desc: '옛 기록을 지키는 돌 기계. 눈의 룬에서 빛줄기를 쏜다' }),
    g_warden: guard({ name: '수호 파수꾼', abbr: '수', art: 'g_warden', r: 1.1, hp: 600, armor: 2, speed: 2.1, sight: 9, weapon: { damage: 26, range: .9, cooldown: 1.5, splash: .9, air: false }, desc: '커다란 돌 방패를 든 파수꾼. 가까이 붙어 내려친다' }),
    g_first: guard({ name: FIRST, abbr: '첫', art: 'g_first', r: 1.9, hp: 5600, armor: 3, speed: 1.4, sight: 11, boss: true, weapon: { damage: 42, range: 6, cooldown: 1.9, splash: 1.5, speed: 12, art: 'shell' }, desc: '가장 오래된 파수꾼. 행성의 첫 기억을 지킨다. 둘레의 잿빛 웅덩이가 밝혀지기 전에는 부서져도 다시 맞춰진다' }),
  } });
  for (const id of ['p_ltower', 'i_ltower', 's_ltower', 'p_cadet', 'i_cadet', 's_cadet', 'g_sentry', 'g_warden', 'g_first']) delete E[id].id;
  for (const [w, t, b, l] of [['p_worker', 'p_ltower', 'p_barracks', 'p_lamp'], ['i_worker', 'i_ltower', 'i_forge', 'i_lamp'], ['s_drone', 's_ltower', 's_pool', 's_lamp']]) { if (!E[w].builds.includes(t)) E[w].builds.push(t); if (!E[b].trains.includes(l)) E[b].trains.push(l); }

  // ════════════ 도구 ════════════
  RTS.S3 = { title: '엑스 커맨더 3', sub: '빛의 대지', tag: 'SEASON 3', season: 's3', first: 's3_0', lightR: 7, lampR: 4, flareR: 5, backSec: 20,
    replay: { id: 's3_sp', fac: 'swarm', ch: 2, title: '특별 작전 · 여왕의 옛 둥지' }, // 시즌 3 첫 장면(ui/app/flow.js s3SpReplay)
    story: ['여왕의 옛 둥지 밑에서 찾은 청록 룬의 돌, 「기억의 열쇠」. 견습 지휘관은 그 돌을 품고 회색 대지로 돌아왔다.', '대장 한별은 첫 빛에게서 받은 빛을 이 땅에 심기 시작했다.', '빛을 다 심은 날, 한별은 깊은 잠에 들었다. 빛이 땅에 뿌리내릴 때까지 깨어나지 않는 「빛의 잠」이다.', '"이제 네가 지휘할 차례다."', '그런데 빛이 퍼지자 땅속 깊은 곳에서 오래된 기계들이 눈을 떴다. 행성의 기억을 지키는 「기록의 파수꾼」. 그들은 빛을 기억 도둑이라 여긴다.', '견습 지휘관, 처음으로 네가 결정한다.'] };
  const res = (G, ore, gas) => { G.teams[me].res.ore += ore; G.teams[me].res.gas += gas || 0; };
  const npc = G => C().npc(G);
  const fac = G => G.teams[me].faction, FD = G => RTS.defs.factions[fac(G)], AIDE3 = { pioneers: MIR, ironclad: '정비봇 너트', swarm: '양육충 보미' }, TOWER = { pioneers: 'p_ltower', ironclad: 'i_ltower', swarm: 's_ltower' }, CADET = { pioneers: 'p_cadet', ironclad: 'i_cadet', swarm: 's_cadet' };
  const aide = G => AIDE3[fac(G)];
  const supply = (G, n) => { const h = C().hq(G, me); if (!h) return; for (let i = 0; i < n; i++) C().building(G, me, FD(G).supply, h.x - 4 + i * 3, h.y + 6); };
  const towers = G => G.ents.filter(e => e.team === me && !e.dead && E[e.def].ltower && RTS.complete(e));
  // 밝은 곳: 빛 탑 둘레 7칸, 빛지기 둘레 4칸(움직이는 빛), 빛 조명탄 5칸(25초)
  const mine = (G, t) => t === me || (G.camp && G.camp.ps && G.camp.ps.includes(t)); // 둘이 하기(2026-12-25): 사람 동료(camp.ps)의 빛도 우리 빛이다. AI 동료는 ps에 없다
  const lights = G => { const S = RTS.S3, out = []; for (const e of G.ents) if (mine(G, e.team) && !e.dead && !e.inside) { const d = E[e.def]; if (d.ltower ? RTS.complete(e) : d.lamp) out.push([e.x, e.y, d.ltower ? S.lightR : S.lampR]); } for (const f of G.camp.flags.flares || []) if (f.until > G.tick) out.push([f.x, f.y, S.flareR]); return out; };
  const litAt = (G, x, y, L) => (L || lights(G)).some(t => (t[0] - x) ** 2 + (t[1] - y) ** 2 <= t[2] * t[2]);
  // 견습 지휘관과 함께 나온 지도자(벨카·세라): 쓰러지면 20초 뒤 돌아온다. flags.lead = [{ def, id, back }]
  const addLead = (G, def, x, y, rank, team) => { const t = team === undefined ? me : team, u = mk(G, t, def, x, y, rank || 0, !!rank); if (!u) return null; if (E[def].cadet) u.s3lv = G.camp.flags.cadetLv || 0; (G.camp.flags.lead = G.camp.flags.lead || []).push({ def, id: u.id, rank: rank || 0, back: 0, team: t }); return u; };
  const leadTick = G => { for (const L of G.camp.flags.lead || []) { const u = G.byId[L.id]; if (u && !u.dead) continue; if (!L.back) { L.back = G.tick + RTS.S3.backSec * RTS.HZ; RTS.campSay(G, aide(G), `${E[L.def].name}이(가) 잠깐 쉬러 갔어요. 20초 뒤에 돌아와요!`); continue; }
      if (G.tick < L.back) continue; const lt = L.team === undefined ? me : L.team, h = C().hq(G, lt) || G.ents.find(e => e.team === lt && !e.dead && E[e.def].kind === 'unit' && !e.inside); if (!h) continue; const n = mk(G, lt, L.def, h.x + 3, h.y + 3, L.rank, !!L.rank); if (!n) continue; if (E[L.def].cadet) n.s3lv = G.camp.flags.cadetLv || 0; L.id = n.id; L.back = 0; } };
  // 보스의 내려찍기: 12초마다 가까운 우리 편 자리에 붉은 원을 2초 보여 준 뒤 친다(피할 수 있다). flags.slam = { x, y, at, r }
  const slamTick = (G, b, o) => { const F = G.camp.flags, S = F.slam; if (S) { if (G.tick < S.at) return; for (const e of G.ents) if (!e.dead && !e.inside && e.team === me && (e.x - S.x) ** 2 + (e.y - S.y) ** 2 <= S.r * S.r) RTS.damage(G, e, o.dmg, b); F.slamHit = { x: S.x, y: S.y, r: S.r, at: G.tick }; F.slam = null; F.slamNext = G.tick + (o.every || 12) * RTS.HZ; return; }
    if (!b || b.dead || G.tick < (F.slamNext || 0)) return; let t = null, bd = 11 * 11; for (const e of G.ents) if (!e.dead && !e.inside && e.team === me && E[e.def].kind === 'unit') { const q = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (q < bd) { bd = q; t = e; } } if (t) F.slam = { x: t.x, y: t.y, r: 2.6, at: G.tick + 2 * RTS.HZ }; };
  (function () { const dmg0 = RTS.damage; RTS.damage = function (G, t, dmg, src) { return dmg0(G, t, t.s3ward ? dmg * t.s3ward : dmg, src); }; })(); // 보스의 막: 받는 피해 배율
  // 잿빛 웅덩이: flags.ash = [[x, y, 밝힘(0/1)]]. 0.5초마다 다시 센다(탑이 부서지면 다시 어두워진다)
  const ashTick = G => { const F = G.camp.flags, L = lights(G); for (const [i, a] of (F.ash || []).entries()) { const was = a[2]; a[2] = litAt(G, a[0], a[1], L) && !(F.ashSeq && i && !F.ash[i - 1][2]) ? 1 : 0; if (a[2] && !was && !F.litSaid) { F.litSaid = 1; RTS.campSay(G, aide(G), '웅덩이가 밝아졌어요! 이제 거기서는 파수꾼이 안 나와요.'); } } };
  const litN = G => (G.camp.flags.ash || []).filter(a => a[2]).length;
  const ashMarks = G => (G.camp.flags.ash || []).map(a => ({ x: a[0], y: a[1], r: 3, label: a[3] ? (a[2] ? `${a[3]} ✓` : a[3]) : a[2] ? '밝힌 땅' : '잿빛 웅덩이', done: !!a[2] }));
  const towerMarks = G => towers(G).map(t => ({ x: t.x, y: t.y, r: RTS.S3.lightR, label: '', done: true }));
  const lightGoal = (need, text) => ({ text: G => `${text} (${litN(G)}/${typeof need === 'function' ? need(G) : need})`, brief: text, prog: G => [litN(G), typeof need === 'function' ? need(G) : need] });
  const haveTower = n => ({ text: G => `빛 탑 ${n}채 세우기 (지금 ${towers(G).length})`, brief: `빛 탑 ${n}채 세우기`, prog: G => [Math.min(n, towers(G).length), n] });
  // 어두운 웅덩이에서 파수꾼이 나와 가장 가까운 내 건물로(밝힌 웅덩이에서는 나오지 않는다)
  // 한꺼번에 나와 있는 파수꾼 상한: 천천히 하는 플레이어 앞에 습격이 끝없이 쌓이지 않게 한다(가만히 서 있는 보스·수호대 포함 14기)
  const crowd = G => { const q = npc(G); let k = 0; for (const e of G.ents) if (e.team === q && !e.dead && E[e.def].kind === 'unit') k++; return k >= 14 + Math.max(0, G.camp.chal || 0); };
  // 난이도별 습격(2026-12-24 완화): 예전에는 3번마다 웅덩이마다 1기씩 끝없이 늘어 쉬움에서도 6~9분이면 병력 20기 기지가 무너졌다.
  //   grow 커지는 한도, live 나와 있는 습격대 한도, big 수호 파수꾼이 섞이는 간격(번째 습격마다 한 기), pools 한 번에 나오는 웅덩이 수
  const PACE = { easy: { grow: 0, live: 4, big: 5, pools: 1 }, normal: { grow: 1, live: 5, big: 4, pools: 1 }, hard: { grow: 3, live: 14, big: 1, pools: 9 } };
  const pace = G => { const P = PACE[G.camp.level] || PACE.normal, c = G.camp.chal || 0; return !c ? P : Object.assign({}, P, { live: P.live + (c < 0 ? -1 : c), grow: P.grow + (c > 1 ? c >> 1 : 0), pools: P.pools + (c >= 3 ? 1 : 0), big: c >= 4 ? Math.max(1, P.big - 1) : P.big }); }; // 도전 단계만큼 한도도 는다
  // 습격 목록 다듬기: 살아 있는 습격대를 세어 남은 자리만큼만, 수호 파수꾼은 big번째 습격에만 한 기
  const raidRoom = G => { const F = G.camp.flags; F.raid = (F.raid || []).filter(i => G.byId[i] && !G.byId[i].dead); return crowd(G) ? 0 : pace(G).live - F.raid.length; };
  const raid = (G, n, list, x, y, goal) => { const room = raidRoom(G); if (room <= 0) return; let big = n % pace(G).big === 0 ? 1 : 0; if (pace(G).big === 1) big = 9; const L = list.map(d => d === 'g_warden' && big-- <= 0 ? 'g_sentry' : d).slice(0, room); G.camp.flags.raid.push(...C().spawnAt(G, npc(G), L, x, y, goal)); };
  const ashSpawn = (G, n, list, max) => { const dark = (G.camp.flags.ash || []).filter(a => !a[2]), P = pace(G); let k = 0;
    for (const a of dark) { if (k >= Math.min(P.pools, max || 2)) break; const tgt = C().nearest(G, me, { x: a[0], y: a[1] }); if (!tgt) continue; raid(G, n + k, Array.from({ length: C().n(G, Math.min(list.length, 2 + (P.grow > 1 ? 1 : 0)) + Math.min(P.grow, Math.floor(n / 3))) }, (_, i) => list[(list.length - 1 - i % list.length)]), a[0], a[1], { x: tgt.x, y: tgt.y }); k++; } };
  // 오래 막히면 돕는다(쉬움·보통): 한 단계에서 5분이 지났는데 싸울 병력이 8기보다 적으면 지원군 넷. 3분에 한 번, 한 단계에 네 번까지
  const HELP = { pioneers: ['p_rifle', 'p_rifle', 'p_gren', 'p_medic'], ironclad: ['i_blade', 'i_blade', 'i_blade', 'i_blade'], swarm: ['s_spitter', 's_spitter', 's_spitter', 's_nurse'] };
  const helpTick = G => { const F = G.camp.flags, st = G.camp.stage; if (G.camp.level === 'hard' || st < 0) return; const H = F.help && F.help.st === st ? F.help : (F.help = { st, n: 0, at: G.tick + 300 * RTS.HZ }); if (H.n >= 4 || G.tick < H.at) return;
    const w = FD(G).worker, u = G.ents.filter(e => e.team === me && !e.dead && !e.inside && E[e.def].kind === 'unit' && e.def !== w && E[e.def].weapon); if (u.length >= 8) return; const h = C().hq(G, me) || u[0]; if (!h) return; H.n++; H.at = G.tick + 180 * RTS.HZ; C().spawnAt(G, me, HELP[fac(G)].filter(d => E[d]), h.x + 4, h.y + 4); RTS.campSay(G, aide(G), '지원군이 왔어요! 함께 다시 해 봐요!'); };
  // 옛 기록판(표식 + 목표). 해독은 명령 s3act로만 flags.tab_<id> = 1
  const tablet = (id, x, y, title, needLit) => ({ text: `옛 기록판 「${title}」 해독하기${needLit ? ' (먼저 빛으로 밝히기)' : ''}`, key: 'tab_' + id, at: [x, y, 3, '옛 기록판'], test: () => false, tablet: { id, x, y, r: 3.2, title, needLit } });
  const have = (role, n, text) => ({ text, prog: G => [Math.min(n, C().countRole(G, role, me)), n] });
  const survive = (sec, text) => ({ text, prog: G => [Math.floor(RTS.campStageSec(G)), sec] });
  const reach = (key, x, y, r, text, label) => ({ text, key, at: [x, y, r, label], test: G => C().near(G, x, y, r) });
  const killIds = (flag, text) => ({ text: G => `${text} (남은 ${C().alive(G, G.camp.flags[flag])})`, brief: text, prog: G => { const ids = G.camp.flags[flag] || []; return [ids.length - C().alive(G, ids), Math.max(1, ids.length)]; } });
  const idMarks = (flag, label) => G => (G.camp.flags[flag] || []).map(i => G.byId[i]).filter(e => e && !e.dead).map(e => ({ x: e.x, y: e.y, r: 3, label }));
  const both = (...fs) => G => fs.reduce((a, f) => a.concat(f(G) || []), []);
  const SOLO = (o) => Object.assign({ players: 1, tribe: false, s3: true }, o, {
    events: (o.events || []).filter(e => e.run !== ashTick).concat([{ every: .5, scale: false, run: G => { ashTick(G); leadTick(G); helpTick(G); if (o.tick) o.tick(G); } }]),
    setup(G, carry) { G.teams[me].camp = Object.assign({}, G.teams[me].camp, { s3light: 1 }); G.camp.flags.cadetLv = o.cadetLv || 4; if (o.setup) o.setup(G, carry); // 견습 지휘관: 본진 곁, 본진이 없으면 부대 곁
      const h = C().hq(G, me), u = h || G.ents.find(e => e.team === me && !e.dead && E[e.def].kind === 'unit'); if (u) addLead(G, CADET[fac(G)], h ? h.x + 4 : u.x - 1, h ? h.y - 5 : u.y - 1); } });
  const teams = (base, npcName) => [{ role: 'me', faction: 'pioneers', base, noBase: base === null }, { role: 'foe', faction: 'ironclad', base: null, noBase: true, aiState: { hold: true, noTribe: true, noDip: true } }, { role: 'npc', faction: 'ironclad', name: npcName || '기록의 파수꾼' }];

  // 명령: 기록판 해독·지휘관 결정. 화면(app.js)이 보낸다. 지금 단계에 그 기록판 목표가 있을 때만, 결정은 물었을 때 한 번만 받는다
  RTS.commands.s3act = (G, team, c) => { if (!G.camp || !mine(G, team)) return; const M = RTS.campDef(G.camp.id), S = M && M.stages[G.camp.stage], F = G.camp.flags; if (!S) return;
    if (c.kind === 'tab') { const g = S.goals.find(x => x.tablet && x.tablet.id === c.id); if (!g || F[g.key]) return; if (g.tablet.needLit && !litAt(G, g.tablet.x, g.tablet.y)) return;
      F[g.key] = 1; RTS.emit(G, 'campTablet', { id: c.id }); if (g.onRead) g.onRead(G); else RTS.campSay(G, aide(G), `기록판 「${g.tablet.title}」 해독 완료!`); }
    if (c.kind === 'choice' && F.ask && F.ask.id === c.ask && F['ch_' + c.ask] === undefined) { const v = Math.max(0, Math.min(F.ask.opts.length - 1, c.v | 0)); F['ch_' + c.ask] = v; F.ask = null; RTS.emit(G, 'campChoice', { id: c.ask, v }); } };
  // 화면이 물어볼 것: { kind: 'tab', id, title, x, y, r, needLit } 목록 + 결정 { kind: 'choice', id, q, opts }
  RTS.S3.prompts = G => { if (!G.camp) return []; const M = RTS.campDef(G.camp.id), S = M && M.s3 && M.stages[G.camp.stage]; if (!S) return []; const F = G.camp.flags, out = [];
    for (const g of S.goals) if (g.tablet && !F[g.key]) out.push(Object.assign({ kind: 'tab', lit: !g.tablet.needLit || litAt(G, g.tablet.x, g.tablet.y) }, g.tablet));
    if (F.ask) out.push(Object.assign({ kind: 'choice' }, F.ask)); return out; };
  const ask = (G, id, q, opts, x) => { G.camp.flags.ask = Object.assign({ id, q, opts }, x); }; // x: { head, note } 창 제목·아래 글
  const chosen = id => ({ text: '지휘관 결정 내리기', key: 'chose_' + id, test: G => G.camp.flags['ch_' + id] !== undefined });

  // ════════════ 맵(회색 대지, dusk) ════════════
  RTS.mod({ maps: {
    l3_home: { name: '회색 대지 · 귀환한 기지', gen: 'free', camp: true, w: 96, h: 80, theme: 'dusk', desc: '캠페인 · 차원문에서 돌아온 개척단 기지',
      bases: [{ x: 22, y: 58 }, { x: 74, y: 22, ore: 5, vents: 1 }], rocks: [[48, 64, 3], [60, 46, 3], [30, 26, 2.5], [86, 56, 2.5], [10, 34, 2.5]], clear: [[44, 30, 5], [84, 72, 4]] },
    l3_plain: { name: '회색 대지 · 잿빛 평원', gen: 'free', camp: true, w: 104, h: 88, theme: 'dusk', desc: '캠페인 · 잿빛 웅덩이가 흩어진 평원',
      bases: [{ x: 18, y: 70 }, { x: 56, y: 46, ore: 5, vents: 1 }, { x: 88, y: 18, ore: 5, vents: 1 }],
      rocks: [[36, 48, 3], [72, 70, 3], [70, 30, 3], [26, 22, 2.5], [96, 54, 2.5], [50, 82, 2.5]], clear: [[42, 66, 4], [30, 32, 4], [60, 20, 4], [82, 58, 4], [94, 36, 4]] },
    l3_ruins: { name: '회색 대지 · 파수꾼의 골짜기', gen: 'free', camp: true, w: 112, h: 88, theme: 'dusk', desc: '캠페인 · 옛 기록판이 묻힌 골짜기. 북동쪽에서 파수꾼이 깨어난다',
      bases: [{ x: 18, y: 70 }, { x: 56, y: 64, ore: 5, vents: 1 }],
      walls: [[44, 0, 50, 30, 2], [80, 44, 112, 40, 2]], rocks: [[30, 40, 3], [70, 76, 3], [96, 66, 3], [62, 40, 2.5], [14, 30, 2.5]], clear: [[70, 28, 5], [100, 14, 5], [92, 58, 4]] },
    l3_ridge: { name: '회색 대지 · 갈림 능선', gen: 'free', camp: true, w: 128, h: 72, theme: 'dusk', bases: [], desc: '캠페인 · 동서로 길게 이어진 능선. 가운데 갈림길에서 남쪽 골짜기로 내려간다',
      walls: [[36, 0, 36, 26, 2], [36, 46, 36, 72, 2], [84, 0, 84, 26, 2], [84, 46, 84, 72, 2], [44, 48, 76, 48, 1.8]], rocks: [[20, 14, 3], [20, 58, 3], [104, 14, 3], [104, 58, 3], [60, 18, 2.5]],
      clear: [[8, 36, 5], [60, 36, 5], [60, 62, 5], [122, 36, 5]] },
    l3_archive: { name: '회색 대지 · 무너진 기록관', gen: 'free', camp: true, w: 112, h: 104, theme: 'dusk', desc: '캠페인 · 행성의 기억을 적어 둔 옛 기록관 터',
      bases: [{ x: 16, y: 88 }, { x: 92, y: 82, ore: 5, vents: 1 }, { x: 20, y: 30, ore: 5, vents: 1 }],
      walls: [[40, 14, 40, 30, 1.6], [80, 14, 80, 30, 1.6], [40, 50, 52, 50, 1.6], [68, 50, 80, 50, 1.6]], rocks: [[30, 64, 3], [86, 60, 3], [60, 72, 2.5], [100, 40, 2.5], [8, 56, 2.5]],
      clear: [[46, 38, 4], [74, 38, 4], [60, 22, 4]] },
    l3_gate: { name: '회색 대지 · 기록의 문', gen: 'free', camp: true, w: 112, h: 112, theme: 'dusk', desc: '캠페인 · 가장 오래된 파수꾼이 지키는 문',
      bases: [{ x: 18, y: 94 }, { x: 92, y: 92, ore: 5, vents: 1 }, { x: 20, y: 34, ore: 5, vents: 1 }],
      walls: [[52, 22, 52, 34, 1.8], [88, 22, 88, 34, 1.8], [56, 56, 64, 56, 1.6], [76, 56, 84, 56, 1.6]], rocks: [[40, 70, 3], [96, 60, 3], [64, 86, 2.5], [10, 60, 2.5], [104, 12, 2.5]],
      clear: [[70, 36, 6], [56, 28, 4], [86, 28, 4], [70, 54, 4]] },
  } });

  // ════════════ 프롤로그 + 1인 · 개척단 「첫 지휘」 5장 ════════════
  const pro = [
    SOLO({ id: 's3_0', cadetLv: 1, title: '프롤로그 · 빛의 잠', map: 'l3_home', teams: teams(0),
      brief: ['차원문을 지나 돌아온 회색 대지. 대장 한별은 첫 빛에게서 받은 빛을 이 땅에 심으려 한다. 견습 지휘관의 품에는 옛 둥지에서 찾은 「기억의 열쇠」가 있다.', '공병으로 빛 탑(건설 → Q)을 지어 북쪽의 잿빛 웅덩이를 밝혀라. 빛 탑은 둘레 7칸을 밝힌다.', '그다음 한별의 마지막 명령을 들어라.'],
      setup(G) { const h = C().hq(G, me); supply(G, 2); res(G, 250, 0); if (h) { K.hero(G, h.x + 5, h.y - 5); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_medic'], h.x + 7, h.y - 6); } G.camp.flags.ash = [[44, 30, 0]]; },
      stages: [
        { say: [[HERO, '견습 지휘관, 잘 따라와 주었다.'], [HERO, '첫 빛에게서 받은 빛을 이 땅에 심는다. 빛 탑을 세워 북쪽 잿빛 웅덩이를 밝혀 봐라.'], [MIR, '공병을 고르고 건설(B) → 빛 탑(Q)이에요!']], marks: both(ashMarks, towerMarks),
          goals: [lightGoal(1, '잿빛 웅덩이 밝히기')] },
        { enter: G => { const u = K.heroOf(G); if (u) RTS.emit(G, 'portalIn', { x: u.x, y: u.y }); },
          say: [[MIR, '지휘관님, 가져온 그 돌… 빛 탑이 켜지자 청록색으로 울려요!'], [HERO, '…기억의 열쇠라고 했지. 이 땅도 그 돌을 알아보는 것 같구나.'], [HERO, '…빛이 뿌리를 내린다. 나도 이 빛과 함께 잠들어야 한다.'], [HERO, '빛이 땅에 다 퍼질 때까지 깨어나지 못할 거다.'], [HERO, '이제 네가 지휘할 차례다. 스스로 결정하고, 결정한 것은 끝까지 책임져라.'], [MIR, '대장님…!'], ['', '— 대장 한별이 빛 속에서 깊은 잠에 든다 —']],
          goals: [{ text: '한별의 마지막 명령 듣기', key: 'slept', test: G => RTS.campStageSec(G) > 18 }] },
        { enter: G => { const u = K.heroOf(G); if (u) { u.inside = u.id; u.order = null; u.path = null; } C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry', 'g_sentry'].slice(0, C().n(G, 3)), 80, 66, (() => { const h = C().hq(G, me); return h ? { x: h.x, y: h.y } : null; })()); },
          say: [[MIR, '땅이 울려요! 남동쪽에서 돌로 된 기계들이…'], [SENT, '…열쇠가… 깨웠다… 열쇠를 가져간… 기억 도둑…'], [MIR, '열쇠라니… 지휘관님이 가져온 그 돌 말이에요?'], [MIR, '견습 지휘관님, 명령을 내려 주세요!']], marks: both(ashMarks, towerMarks),
          goals: [{ text: G => `처음 온 파수꾼 막아 내기 (남은 ${G.ents.filter(e => e.team === npc(G) && !e.dead).length})`, brief: '처음 온 파수꾼 막아 내기', prog: G => [G.ents.some(e => e.team === npc(G) && !e.dead) ? 0 : 1, 1] }] }],
      events: [{ every: .5, scale: false, run: ashTick }],
      win: [[MIR, '막아 냈어요! 그런데 저 기계들은 대체…'], [ME, '(첫 명령을 내린 손이 아직 떨린다.)'], ['', '— 견습 지휘관의 첫 지휘가 시작된다 —']] }),
  ];
  const solo = [
    SOLO({ id: 's3_1', cadetLv: 1, title: '1장 · 첫 지휘', map: 'l3_plain', teams: teams(0),
      brief: ['한별이 잠든 뒤 처음 맞는 아침. 평원 곳곳의 잿빛 웅덩이에서 파수꾼이 기어 나온다.', '빛 탑으로 잿빛 웅덩이를 밝히면 거기서는 파수꾼이 더 나오지 않는다. 다섯 웅덩이 가운데 넷을 밝혀라.', '미르는 무전으로만 돕는다. 어디에 무엇을 지을지는 네가 정한다.'],
      setup(G) { supply(G, 2); res(G, 300, 50); const h = C().hq(G, me); if (h) { C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_medic'], h.x + 6, h.y - 6); C().building(G, me, 'p_turret', h.x + 8, h.y - 8); }
        G.camp.flags.ash = [[42, 66, 0], [30, 32, 0], [60, 20, 0], [82, 58, 0], [94, 36, 0]]; },
      stages: [
        { say: [[MIR, '대장님 없이 하는 첫 작전이에요. 저는 무전으로만 도울게요.'], [MIR, '이제 지휘관님도 직접 전장에 나가요. 「빛 조명탄」(Q)은 잠깐 땅을 밝히고 동료를 치료해요.'], [MIR, '병영에서는 「빛지기」도 나와요. 싸우진 않지만 빛으로 동료를 지켜 줘요.'], [MIR, '먼저 병영을 짓고, 가까운 웅덩이부터 밝혀요. 순서는 지휘관님이 정해요!']], marks: both(ashMarks, towerMarks),
          goals: [have('barracks', 1, '병영 짓기'), haveTower(2)] },
        { say: [[MIR, '빛 탑이 부서지면 웅덩이가 다시 어두워져요. 지킬 병력도 남겨 둬요.']], marks: both(ashMarks, towerMarks), goals: [lightGoal(4, '잿빛 웅덩이 밝히기')] }],
      events: [{ every: .5, scale: false, run: ashTick }, { every: 65, from: 110, run: (G, n) => ashSpawn(G, n, n < 4 ? ['g_sentry'] : ['g_sentry', 'g_sentry', 'g_warden'], n < 3 ? 1 : 2) }],
      win: [[MIR, '평원이 밝아졌어요! 지휘관님이 정한 순서대로 해냈어요.'], [ME, '(내가 정했다. 그리고 해냈다.)'], [MIR, '그런데… 북동쪽 골짜기 땅속에서 이상한 글씨가 빛나요.']] }),

    SOLO({ id: 's3_2', cadetLv: 2, title: '2장 · 깨어난 파수꾼', map: 'l3_ruins', teams: teams(0),
      brief: ['골짜기 땅속에서 「옛 기록판」이 드러났다. 북동쪽에서는 파수꾼이 계속 깨어난다.', '부대를 기록판에 보내면 기록을 해독할 수 있다(긴 지문 문제). 해독하면 파수꾼이 왜 싸우는지 알게 된다.', '파수꾼은 잿빛 웅덩이 둘에서 나온다. 곁에 빛 탑을 세워 밝히면 습격이 멈춘다. 그다음 골짜기를 막은 수호 파수꾼 둘을 쓰러뜨려라.'],
      setup(G) { supply(G, 2); res(G, 300, 100); const h = C().hq(G, me); if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_gren', 'p_medic'], h.x + 6, h.y - 6); C().building(G, me, 'p_turret', h.x + 8, h.y - 8); }
        G.camp.flags.ash = [[92, 58, 0], [70, 28, 0]]; G.camp.flags.wardens = C().spawnAt(G, npc(G), ['g_warden', 'g_warden'], 100, 16); C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry'], 98, 20); },
      stages: [
        Object.assign({ say: [[MIR, '기록판이에요! 부대를 보내 해독해요. 글씨가 길지만… 천천히 읽으면 돼요.'], [SENT, '…기억에… 손대지… 마라…'], [MIR, '빛나지 않는 잿빛 웅덩이 둘에서 파수꾼이 나와요. 곁에 빛 탑(일꾼 → 건설 → Q)을 세우면 더 안 나와요!'], [MIR, '새 기술이에요! 「힘내라!」(E)를 쓰면 동료들이 빨라져요.']], marks: both(ashMarks, towerMarks) },
          { goals: [Object.assign(tablet('ruin', 70, 30, '파수꾼의 맹세'), { onRead: G => { RTS.campSay(G, MIR, '읽었어요! "우리는 행성의 기억을 지킨다. 빛을 훔치는 자는 기억을 훔치는 자다."'); RTS.campSay(G, MIR, '파수꾼들은 우리를 도둑으로 오해하고 있어요!'); RTS.campSay(G, MIR, '아래에 열쇠 모양 그림이 있어요. 지휘관님이 가진 「기억의 열쇠」랑 똑같아요…'); } })] }),
        { say: [[ME, '(오해라면… 풀어야 한다. 하지만 지금은 길부터 연다.)'], [MIR, '골짜기를 막은 수호 파수꾼 둘을 쓰러뜨려요!']], marks: both(ashMarks, towerMarks, idMarks('wardens', '수호 파수꾼')), goals: [killIds('wardens', '수호 파수꾼 쓰러뜨리기')] }],
      events: [{ every: .5, scale: false, run: ashTick }, { every: 75, from: 150, run: (G, n) => { ashSpawn(G, n, n < 3 ? ['g_sentry'] : ['g_sentry', 'g_sentry', 'g_warden'], n < 3 ? 1 : 2); if (n % 4 === 2 && (G.camp.flags.ash || []).some(a => !a[2])) RTS.campSay(G, MIR, '웅덩이 곁에 빛 탑을 세우면 파수꾼이 더 안 나와요!'); } }],
      win: [[SENT, '…도둑이… 아닌가…'], [MIR, '쓰러지면서 그렇게 말했어요. 저 기계들도 사정이 있나 봐요.'], [MIR, '동쪽 능선 너머에서 신호가 와요. …그림자 개척단이에요!']] }),

    SOLO({ id: 's3_3', cadetLv: 3, title: '3장 · 그림자 부대', map: 'l3_ridge', teams: teams(null),
      brief: ['그림자 개척단이 견습 지휘관을 찾아왔다. "그림자는 빛 곁에 있어야 한다." — 첫 부하 부대다.', '본진 없이 그림자 부대를 이끌고 동쪽 끝까지 가라. 가운데 갈림길에서 지휘관 결정이 기다린다.', '고른 길에 따라 다음 장이 달라진다. 정답은 없다. 고른 것에 책임지면 된다.'],
      setup(G) { res(G, 300, 100); const sh = mk(G, me, 'p_shadow', 9, 36, 2, true); if (sh) G.camp.flags.shadow = sh.id; C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_gren', 'p_medic', 'p_worker', 'p_lamp'], 10, 38);
        for (const [x, y] of [[48, 36], [72, 30], [100, 40]]) C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry'].slice(0, C().n(G, 2)), x, y); G.camp.flags.camp3 = C().spawnAt(G, npc(G), ['g_sentry', 'g_sentry', 'g_sentry'], 64, 62); },
      stages: [
        { say: [[SHADOW, '견습 지휘관. 그림자 개척단이 너를 따른다. 명령해라.'], [MIR, '가운데 갈림길까지 가요!']], goals: [reach('fork', 60, 36, 5, '가운데 갈림길에 닿기', '갈림길')] },
        { enter: G => ask(G, 'fork', '그림자 대원 둘이 남쪽 골짜기에서 다쳐 쓰러져 있다는 무전이 왔다. 골짜기에는 파수꾼이 있다.', ['남쪽으로 내려가 다친 대원을 데려온다 (시간이 걸리고 싸워야 한다)', '목표인 동쪽 끝으로 바로 간다 (빠르지만 둘은 남는다)']),
          say: [[SHADOW, '남쪽 골짜기에 우리 대원 둘이 쓰러져 있다.'], [MIR, '골짜기엔 파수꾼이 있어요. 동쪽 목표는 바로 앞이고요.'], [SHADOW, '…네가 정해라, 지휘관.']], goals: [chosen('fork')] },
        { enter: G => { if (G.camp.flags.ch_fork === 0) RTS.campSay(G, SHADOW, '…고맙다. 남쪽 골짜기다.'); else RTS.campSay(G, SHADOW, '알겠다. 목표가 먼저다. …그 결정도 네 몫이다.'); },
          goals: [{ text: G => G.camp.flags.ch_fork === 0 ? '남쪽 골짜기의 다친 대원에게 가기' : '(바로 동쪽으로 가기로 했다)', key: 'saved', at: [60, 62, 4, '다친 대원'], test: G => G.camp.flags.ch_fork !== 0 || C().near(G, 60, 62, 4), done: G => { if (G.camp.flags.ch_fork === 0) { C().spawnAt(G, me, ['p_rifle', 'p_commando'], 60, 62); RTS.campSay(G, SHADOW, '둘 다 살아 있다. …그림자도 잊지 않는다, 지휘관.'); } } }] },
        { say: [[MIR, '이제 동쪽 끝으로!']], goals: [reach('exit', 122, 36, 5, '동쪽 끝에 닿기', '능선 끝')] }],
      events: [{ stage: 3, every: 40, from: 20, run: (G, n) => raid(G, n, ['g_sentry', 'g_sentry'], 126, 10, { x: 110, y: 36 }) }],
      win: G => G.camp.flags.ch_fork === 0 ? [[SHADOW, '대원을 두고 가지 않는 지휘관이라… 그림자 개척단은 끝까지 따른다.'], [MIR, '시간은 걸렸지만 모두 함께예요.']] : [[SHADOW, '목표는 이뤘다. 남은 둘은… 기록관 근처에서 다시 찾자.'], [MIR, '빨리 왔으니 보급을 먼저 챙겼어요. 다음 기지에서 쓸 수 있어요.']],
      carryOut: G => ({ s3fork: G.camp.flags.ch_fork === 0 ? 'save' : 'rush' }) }),

    SOLO({ id: 's3_4', cadetLv: 4, title: '4장 · 무너진 기록관', map: 'l3_archive', teams: teams(0),
      brief: ['옛 기록관 터. 기록판 셋에 행성의 기억이 적혀 있다. 기록판 둘레는 잿빛으로 덮여 글씨가 보이지 않는다.', '기록판마다 둘레의 잿빛 웅덩이를 빛 탑으로 밝힌 뒤 해독하라. 파수꾼은 빛 탑을 부숴 다시 어둡게 만들려 한다.', '앞 장에서 내린 결정이 이번 장의 시작을 바꾼다.'],
      setup(G, carry) { supply(G, 2); const h = C().hq(G, me), save = carry && carry.s3fork === 'save'; res(G, save ? 250 : 550, save ? 50 : 150);
        if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().spawnAt(G, me, save ? ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_commando', 'p_gren', 'p_medic'] : ['p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_medic'], h.x + 6, h.y - 6); const sh = mk(G, me, 'p_shadow', h.x + 4, h.y - 8, 2, true); if (sh) G.camp.flags.shadow = sh.id; }
        G.camp.flags.ash = [[46, 38, 0], [74, 38, 0], [60, 22, 0]]; G.camp.flags.save = save ? 1 : 0;
        C().spawnAt(G, npc(G), ['g_warden', 'g_sentry', 'g_sentry'], 60, 34); },
      stages: [
        { say: G => [[MIR, '기록판 셋이에요. 잿빛에 덮여서 먼저 밝혀야 글씨가 보여요.'], G.camp.flags.save ? [SHADOW, '골짜기에서 데려온 둘도 함께 싸운다.'] : [MIR, '앞 장에서 빨리 온 덕에 보급이 넉넉해요. 빛 탑을 많이 지을 수 있어요.'], [MIR, '새 기술 「빛의 방패」(R)! 큰 공격이 올 때 켜요.']], marks: both(ashMarks, towerMarks),
          goals: [tablet('a', 46, 38, '첫 광맥', true), tablet('b', 74, 38, '두 갈래 강', true), tablet('c', 60, 22, '잠든 문', true)] }],
      events: [{ every: .5, scale: false, run: ashTick }, { every: 45, from: 55, run: (G, n) => { const tgt = towers(G)[0] || C().nearest(G, me, { x: 60, y: 6 }); if (tgt) raid(G, n, n < 3 ? ['g_sentry', 'g_sentry'] : ['g_warden', 'g_sentry', 'g_sentry'], 60, 6, { x: tgt.x, y: tgt.y }); if (n === 1) RTS.campSay(G, MIR, '파수꾼이 빛 탑을 노려요!'); } }],
      win: [[MIR, '기록 셋을 다 읽었어요. 마지막 기록에 이렇게 적혀 있어요: "가장 오래된 파수꾼이 문을 지킨다."'], [SHADOW, '그 파수꾼을 설득하지 못하면 이 땅의 싸움은 끝나지 않는다.'], [ME, '(내가 가서 말하겠다.)']] }),

    SOLO({ id: 's3_5', cadetLv: 5, title: '5장 · 기록의 문', map: 'l3_gate', music: 'boss', teams: teams(0),
      brief: ['가장 오래된 파수꾼 「첫 기록」이 문을 지킨다. 둘레의 잿빛 웅덩이 셋이 어두운 동안 첫 기록은 부서져도 다시 맞춰진다.', '빛 탑으로 웅덩이 셋을 밝혀 첫 기록의 힘을 끊고, 첫 기록을 멈춰라.', '마지막으로 문 앞의 기록판을 해독해 견습 지휘관의 말을 전하라.'],
      setup(G) { supply(G, 3); res(G, 500, 150); const h = C().hq(G, me); if (h) { C().building(G, me, 'p_barracks', h.x + 7, h.y - 1); C().building(G, me, 'p_lab', h.x + 7, h.y + 3); C().spawnAt(G, me, ['p_rifle', 'p_rifle', 'p_rifle', 'p_rifle', 'p_gren', 'p_gren', 'p_medic', 'p_medic'], h.x + 6, h.y - 6); const sh = mk(G, me, 'p_shadow', h.x + 4, h.y - 8, 2, true); if (sh) G.camp.flags.shadow = sh.id; }
        G.camp.flags.ash = [[56, 28, 0], [86, 28, 0], [70, 54, 0]]; G.camp.flags.boss = C().spawnAt(G, npc(G), ['g_first'], 70, 36); { const b = G.byId[G.camp.flags.boss[0]], k = { easy: 1.8, normal: 1.35 }[G.camp.level]; if (b && k) b.s3ward = k; } /* 쉬움·보통은 보스가 더 큰 피해를 받는다 */ C().spawnAt(G, npc(G), ['g_warden', 'g_warden', 'g_sentry', 'g_sentry'], 70, 42); },
      stages: [
        { say: [[FIRST, '…빛을 든 자여. 너도 기억을 훔치러 왔는가.'], [MIR, '웅덩이 셋이 어두운 동안엔 첫 기록이 다시 맞춰져요. 먼저 밝혀요!'], [MIR, '첫 기록은 지금 문 앞을 안 떠나요. 가운데로 가지 말고 빙 돌아서 웅덩이로 가요!']], marks: both(ashMarks, towerMarks, idMarks('boss', FIRST)),
          goals: [lightGoal(3, '문 둘레 잿빛 웅덩이 밝히기')] },
        { say: [[FIRST, '…빛이… 나를 묶는다…'], [MIR, '이제 부서지면 다시 못 맞춰져요! 첫 기록을 멈춰요!']], marks: both(ashMarks, towerMarks, idMarks('boss', FIRST)), goals: [killIds('boss', '첫 기록 멈추기')] },
        { say: [[MIR, '첫 기록이 멈췄어요. 문 앞 기록판이 열렸어요. 지휘관님이 직접 말을 전해요!']], goals: [Object.assign(tablet('gate', 70, 44, '첫 기록의 시험'), { onRead: G => RTS.campSay(G, ME, '(우리는 기억을 훔치러 온 게 아니다. 빛으로 기억을 밝히러 왔다.)') })] }],
      events: [{ every: .5, scale: false, run: G => { ashTick(G); if (G.camp.stage === 0) for (const id of G.camp.flags.boss || []) { const b = G.byId[id]; if (b && !b.dead) { if (Math.hypot(b.x - 70, b.y - 36) > 3 && (!b.order || b.order.type !== 'move')) RTS.issue(G, b, { type: 'move', x: 70, y: 36 }); /* 웅덩이를 밝히는 동안은 문 앞을 떠나지 않는다 */ const mx = RTS.stat(G, b, 'hp'); b.hp = Math.min(mx, b.hp + mx * .05); } } } },
        { every: 60, from: 90, run: (G, n) => ashSpawn(G, n, n < 3 ? ['g_sentry', 'g_sentry'] : ['g_sentry', 'g_warden'], n < 2 ? 1 : 2) }],
      win: [[FIRST, '…기억을 밝히러 왔다고…'], [ME, '(품에서 「기억의 열쇠」를 꺼내 첫 기록 앞에 내려놓는다.)'], [FIRST, '…열쇠를… 돌려주는가. 도둑은 열쇠를 돌려주지 않는다.'], [FIRST, '오랫동안 어둠 속에서 지켰다. 아무도 기억을 읽어 주지 않아서… 잊힐까 두려웠다.'], [FIRST, '견습 지휘관. 너에게 행성의 첫 기억을 맡긴다. 다른 땅의 파수꾼들에게도 이 말을 전해 다오.'], [MIR, '철갑회 땅과 포자 숲에서도 파수꾼이 깨어났대요… 벨카와 세라에게 알려야 해요!'], ['', '— 시즌 3 「빛의 대지」 개척단 이야기 끝 · 다음 이야기: 철갑회·포자군락 —']] }),
  ];
  RTS.CAMPAIGN.groups.push(
    { id: 's3pro', kind: 's3pro', s3: true, name: '프롤로그', missions: pro },
    { id: 's3solo', kind: 's3solo', s3: true, faction: 'pioneers', name: '1인 · 개척단 · 첫 지휘 (5장)', missions: solo });

  // 해금: 시즌 2 최종장(s2c_5)을 깨야 시즌 3이 보인다(그 전에는 있는지도 모른다). 특별 작전 포자군락 3장(단서, story/flow/gates.js) → 프롤로그 → 개척단 5장(묶음 안은 앞 장을 깨야 다음)
  RTS.S3_NEED = 's2c_5';
  const st5 = RTS.campStatus;
  RTS.campStatus = function (p) { const s = st5(p), done = id => !!(p.done && p.done[id] && p.done[id].learn !== false), g0 = s.groupOpen, v0 = s.visible;
    const open = done(RTS.S3_NEED), spDone = open && RTS.flowDone(p, 'exp'), proDone = spDone && done('s3_0'), o0 = s.open; s.s3 = { open, spDone, proDone, soloDone: proDone && done('s3_5') };
    s.groupOpen = g => g.s3 ? open && (g.kind === 's3pro' || (g.kind === 's3solo' && proDone)) : g0(g);
    s.visible = g => g.s3 ? open : v0(g);
    s.open = id => id === 's3_0' ? spDone : o0(id); // 프롤로그는 특별 작전(단서 찾기) 뒤에
    return s; };
  RTS.S3K = { mine, leadTick, helpTick, mk, E: E, aide3: AIDE3, CADET, crowd, raid, pace, litAt, lights, towers, ashTick, litN, fac, aide, res, npc, supply, addLead, slamTick, ashMarks, towerMarks, lightGoal, haveTower, ashSpawn, tablet, have, survive, reach, killIds, idMarks, both, SOLO, ask, chosen, guard, TOWER, ME, SENT, FIRST };
})();
