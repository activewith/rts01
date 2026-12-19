// 특별 작전 「빛의 원정」: 장 구성, 지형(결정성·시작점 비움·밀어내기), 자동 조종으로 보스 격파, 레벨 업 카드·다시 뽑기, 동료 구출, 금빛 거인 → 상자,
// 보스·굴림벌레의 미리 보여 주기(빨간 길·떨어질 자리·순간이동 자리), 빛의 가호, 결과(광석·훈장·지면 절반), 장 열림, 결정성. node test/special.js
const fs = require('fs'), path = require('path'), assert = require('assert'); global.RTS = global.RTS || {};
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/engine/special.js'), 'utf8'));
const SP = RTS.SP; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mk = o => { const S = SP.create(Object.assign({ fac: 'pioneers', ch: 0, up: {}, level: 'normal', seed: 5 }, o)); S.state = 'play'; return S; };
const run = (S, maxT = 700, inp) => { let t = 0; while (['play', 'level'].includes(S.state) && t < maxT) { if (S.state === 'level') SP.choose(S, SP.botChoose(S)); SP.step(S, inp ? inp(S) : SP.bot(S), 1 / 60); t += 1 / 60; S.ev.length = 0; } return t; };
const CH = SP.CHAPTERS.pioneers;
ok(CH.length === 3 && CH.every((c, i) => c.boss && c.bossAt >= 240 && c.cages.length === 3 + i && c.say.length && c.winSay && c.bossSay), '개척단 3장: 보스·시간·동료·대사');
ok(new Set(CH.map(c => c.boss)).size === 3 && new Set(CH.map(c => c.theme)).size === 3, '장마다 다른 보스·지역');
ok(CH.every(c => c.mix.every(m => SP.FOES[m[1]])) && CH[1].mix.some(m => m[1] === 'roller') && CH[2].mix.some(m => m[1] === 'wisp'), '2장 굴림벌레, 3장 망령');

// 1. 지형
{ const a = mk({}), b = mk({ seed: 99 }); ok(JSON.stringify(SP.obsOf(a, 2, -1)) === JSON.stringify(SP.obsOf(b, 2, -1)), '지형은 위치만으로 정해진다(시드와 무관)');
  ok(SP.obsNear(a, 0, 0, 200).every(o => Math.hypot((o.w ? o.x + o.w / 2 : o.x), (o.h ? o.y + o.h / 2 : o.y)) > 150), '시작점 둘레는 비어 있다');
  let walls = 0; for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) walls += SP.obsOf(a, i, j).length; ok(walls > 30, '지형이 곳곳에 있다 ' + walls);
  const w = (() => { for (let i = 1; i < 9; i++) for (const o of SP.obsOf(a, i, 0)) if (o.k === 'wall') return o; })(); ok(w, '벽이 있다');
  const e = { x: w.x + w.w / 2, y: w.y + w.h / 2 }; SP.collide(a, e, 11); ok(e.x < w.x - 10.9 || e.x > w.x + w.w + 10.9 || e.y < w.y - 10.9 || e.y > w.y + w.h + 10.9, '벽 안에 들어가면 밖으로 밀려난다');
  const c3 = mk({ ch: 2 }); let pil = 0; for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) pil += SP.obsOf(c3, i, j).filter(o => o.k === 'pillar').length; ok(pil > 0, '요새에는 기둥');
  const c2 = mk({ ch: 1 }); let cr = 0; for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) cr += SP.obsOf(c2, i, j).filter(o => o.k === 'crate').length; ok(cr > 0, '협곡에는 상자'); }
{ const S = mk({}), h = S.hero; for (let i = 0; i < 60 * 20; i++) { SP.step(S, { mx: 1, my: .2 }, 1 / 60); S.ev.length = 0; if (S.state === 'level') SP.choose(S, 0); if (S.state !== 'play') break; ok(!SP.blocked(S, h.x, h.y, 10.5), '주인공은 지형 안에 들어가지 않는다'); } }

// 2. 자동 조종으로 보스 격파(아이처럼 서툴지는 않지만 무적도 아님). 정해 둔 시드·강화로 늘 같은 결과
for (const [lv, up, ch, seed] of [['easy', { hp: 1, pow: 1 }, 0, 7], ['easy', { hp: 2, pow: 2, arms: 1 }, 1, 3], ['easy', { hp: 2, pow: 2, arms: 1 }, 2, 3], ['normal', { hp: 3, pow: 3, arms: 1, cool: 1 }, 0, 3], ['normal', { hp: 3, pow: 3, arms: 1, cool: 1 }, 2, 7]]) {
  const S = mk({ ch, level: lv, up, seed }), t = run(S); ok(S.state === 'won', `${lv} ${ch + 1}장 시드 ${seed}: ${S.state} ${t.toFixed(0)}초 하트 ${S.hero.hp}/${S.hero.maxHp}`);
  ok(t > S.C.bossAt && S.boss && S.boss.dead, '보스는 정해진 시간에 나오고 쓰러진다'); ok(S.rescued.length === S.C.cages.length, '동료를 모두 구했다 ' + S.rescued.join(','));
  ok(S.lvl >= 10 && S.kills > 300 && Object.keys(S.weapons).length >= 3, `레벨 ${S.lvl}, 처치 ${S.kills}, 무기 ${Object.keys(S.weapons).join(',')}`); }
{ const S = mk({ seed: 7 }); run(S, 700, () => ({ mx: 0, my: 0 })); ok(S.state === 'dead', '가만히 있으면 결국 쓰러진다'); }

// 3. 레벨 업 카드
{ const S = mk({ up: { luck: 2 } }); S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.state === 'level' && S.cards.length === 3 && S.cards.some(o => o.t === 'w'), '카드 3장, 무기 하나 이상');
  const before = JSON.stringify(S.cards); ok(S.rerolls === 2 && SP.reroll(S) && S.rerolls === 1 && S.state === 'level', '행운: 다시 뽑기'); ok(S.cards.length === 3, '다시 뽑아도 3장 ' + (JSON.stringify(S.cards) !== before));
  const o = S.cards[0]; SP.choose(S, 0); ok(S.state === 'play' && S.pending === 0, '고르면 다시 진행'); ok(o.t === 'w' ? S.weapons[o.k] === o.l + 1 : S.pas[o.k] === o.l + 1, '고른 것이 오른다'); }
{ const S = mk({}); S.weapons = { rifle: 6, disc: 6, bolt: 6, bomb: 6 }; for (const k in SP.PASSIVES) S.pas[k] = SP.PASSIVES[k].max; S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.cards.every(o => o.t === 'heal' || o.t === 'ore'), '다 올리면 회복·광석 카드');
  S.hero.hp = 1; SP.choose(S, S.cards.findIndex(o => o.t === 'heal')); ok(S.hero.hp === S.hero.maxHp, '하트 회복'); }
{ const S = mk({}); S.pas.armor = 0; S.cards = [{ t: 'p', k: 'armor', l: 0 }]; S.state = 'level'; S.pending = 1; const m = S.hero.maxHp; SP.choose(S, 0); ok(S.hero.maxHp === m + 1, '튼튼한 갑옷: 하트 +1'); }

// 4. 동료 구출·상자
{ const S = mk({}); S.t = 30; SP.step(S, { mx: 0, my: 0 }, 1 / 60); const cg = S.cages[0]; ok(cg && cg.k === CH[0].cages[0], '30초에 첫 동료가 갇혀 나온다');
  S.hero.x = cg.x + 20; S.hero.y = cg.y; for (let i = 0; i < 70; i++) { S.hero.inv = 9; SP.step(S, {}, 1 / 60); S.hero.x = cg.x + 20; S.hero.y = cg.y; if (S.state === 'level') SP.choose(S, 0); }
  ok(S.rescued.includes(cg.k) && S.comps.length === 1, '옆에 1초 서 있으면 구출');
  for (let i = 0; i < 300; i++) { S.hero.inv = 9; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } ok(S.shots.some(s => s.k === 'comp') || S.kills > 0, '구한 동료가 싸운다'); }
{ const S = mk({}); S.comps.push({ k: 'medic', x: 0, y: 0, cd: 1 }); S.hero.hp = 3; for (let i = 0; i < 60 * 21; i++) { S.hero.inv = 9; SP.step(S, { mx: 0, my: 0 }, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } ok(S.hero.hp >= 4, '의무병: 20초마다 하트 치료'); }
{ const S = mk({}); S.t = 59.99; SP.step(S, {}, 1 / 60); const e = S.foes.find(f => f.type === 'elite'); ok(e, '1분마다 금빛 거인'); e.hp = 1; e.x = S.hero.x + 60; e.y = S.hero.y; for (let i = 0; i < 120 && !e.dead; i++) { S.hero.inv = 9; SP.step(S, {}, 1 / 60); } ok(S.chests.length === 1, '금빛 거인 → 보물 상자');
  const p0 = S.pending; S.hero.x = S.chests[0].x; S.hero.y = S.chests[0].y; SP.step(S, {}, 1 / 60); ok(S.chests.length === 0 && (S.pending > p0 || S.state === 'level'), '상자를 열면 카드'); }

// 5. 미리 보여 주기
{ const S = mk({ ch: 0 }); S.t = S.C.bossAt; S.hero.inv = 99; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b && b.type === 'driller', '1장 보스 굴착기'); let aimed = false, dashedAfterAim = true;
  for (let i = 0; i < 60 * 30; i++) { S.hero.inv = 99; const was = b.ai.mode; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (b.ai.mode === 'aim') aimed = true; if (b.ai.mode === 'dash' && was !== 'dash' && was !== 'aim') dashedAfterAim = false; }
  ok(aimed && dashedAfterAim, '굴착기 돌진은 늘 빨간 길(aim) 다음'); }
{ const S = mk({ ch: 1 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b.type === 'train', '2장 보스 포격 열차'); let mk1 = null;
  for (let i = 0; i < 60 * 10 && !mk1; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); mk1 = S.marks.find(m => m.t > 1.2); }
  ok(mk1, '포탄은 떨어질 자리를 먼저 보여 준다(1.4초)'); S.hero.inv = 0; S.aegis = false; S.hero.x = mk1.x; S.hero.y = mk1.y; const h0 = S.hero.hp; for (let i = 0; i < 100 && mk1.t > -.1; i++) { S.hero.x = mk1.x; S.hero.y = mk1.y; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } ok(S.hero.hp < h0, '자리 안에 있으면 맞는다'); }
{ const S = mk({ ch: 2 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b.type === 'guardian', '3장 보스 수호자'); let warp = false;
  for (let i = 0; i < 60 * 25; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (b.ai.mode === 'warp') { warp = true; ok(b.ai.t > 0 && Number.isFinite(b.ai.wx), '순간이동 자리를 먼저 보여 준다'); break; } }
  ok(warp && b.orbs && b.orbs.length === 6, '수호자: 결정 6개와 순간이동'); }
{ const S = mk({ ch: 1 }); const f = { id: 1, type: 'roller', x: S.hero.x + 150, y: S.hero.y, r: 13, hp: 999, maxHp: 999, flash: 0, kx: 0, ky: 0, ph: 0, cd: 0 }; S.foes.push(f); let seq = [];
  for (let i = 0; i < 60 * 4; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (seq[seq.length - 1] !== f.mode) seq.push(f.mode); } ok(seq.join(',').includes('aim,roll'), '굴림벌레: 빨간 줄 → 굴러가기 ' + seq.join(',')); }

// 6. 하트·빛의 가호·결과
{ const S = mk({ badge: true }); ok(S.aegis && S.weapons.disc === 1, '특별 훈장: 빛의 가호 + 빛 원반으로 시작'); const h0 = S.hero.hp; const e = { id: 9, type: 'crawl', x: S.hero.x, y: S.hero.y, r: 11, hp: 99, maxHp: 99, flash: 0, kx: 0, ky: 0, ph: 0, cd: 9 }; S.foes.push(e); SP.step(S, {}, 1 / 60); ok(S.hero.hp === h0 && !S.aegis, '첫 공격을 막는다'); }
{ const s = SP.stats({ hp: 3, pow: 2, spd: 2, mag: 2, luck: 3 }, { rank: 5 }); ok(s.hearts === 7 + 3 + 2 && Math.abs(s.pow - 1.2) < 1e-9 && s.rerolls === 3, '판 밖 강화·계급 보너스'); ok(SP.upCost(0) === 100 && SP.upCost(4) === 900 && SP.upCost(5) === Infinity, '강화 비용(5단계)'); }
// 2026-12-19 개편: 무기 숙련·재빠른 손, 진화, 잿빛 장벽, 탄 막힘, 물결, 결계, 정예 훈장
{ const S = mk({ up: { arms: 2, cool: 3 } }); ok(S.weapons.rifle === 3, '무기 숙련: 처음 무기 3단계'); ok(Math.abs(S.st.cool - Math.pow(.95, 3)) < 1e-9, '재빠른 손');
  ok(SP.UPS.find(u => u.id === 'hp').max === 5 && SP.UPS.every(u => u.text.length === u.max), '강화 단계 설명'); }
{ const S = mk({}); S.weapons = { rifle: 5 }; ok(!SP.evoReady(S, 'rifle'), '짝 강화 없으면 진화 안 됨'); S.pas.focus = 1; ok(SP.evoReady(S, 'rifle'), '빛 소총 5 + 집중 → 진화 준비');
  S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.state === 'level' && S.cards[0].t === 'evo', '진화 카드가 맨 앞'); SP.choose(S, 0); ok(S.weapons.rifle === 6 && S.evolved[0] === 'rifle', '진화 → 6단계');
  for (const k in SP.WEAPONS) ok(SP.EVO[k] && SP.EVO_PAIR[SP.WEAPONS[k].m], '진화 이름·짝 ' + k);
  S.foes.push({ id: 999, type: 'crawl', x: 120, y: -24, r: 11, hp: 1e6, maxHp: 1e6, flash: 0, kx: 0, ky: 0, ph: 0, cd: 9 }); S.cd.rifle = 0; SP.step(S, {}, 1 / 60); ok(S.shots.length === 4 && S.shots[0].pierce === 5, '진화 소총: 네 발·꿰뚫기'); }
{ const S = mk({ ch: 2 }); let w = null; for (let i = -6; i < 6 && !w; i++) for (let j = -6; j < 6 && !w; j++) w = SP.obsOf(S, i, j).find(o => o.brk); ok(w && w.hp > 0, '잿빛 장벽이 있다');
  const blk = SP.shotBlock(S, w.x + w.w / 2, w.y + w.h / 2); ok(blk === w, '벽은 총알을 막는다'); const id = w.id; SP.hitWall(S, w, 1e6); ok(S.broken.has(id) && S.wallsBroken === 1 && S.gems.length >= 4, '부수면 빛 조각');
  ok(!SP.shotBlock(S, w.x + w.w / 2, w.y + w.h / 2) || SP.shotBlock(S, w.x + w.w / 2, w.y + w.h / 2) !== w, '부순 벽은 사라짐'); S.chunks.clear(); ok(!Object.values(SP.obsNear(S, w.x, w.y, 50)).some(o => o.id === id), '다시 만들어도 부순 벽은 없다'); }
{ let a = 0, b = 0; const s1 = mk({ ch: 0 }), s3 = mk({ ch: 2 }); for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) { a += SP.obsOf(s1, i, j).filter(o => o.k === 'wall').length; b += SP.obsOf(s3, i, j).filter(o => o.k === 'wall').length; }
  ok(b > a * 1.4, `3장은 1장보다 벽이 촘촘 ${a} → ${b}`); }
{ const S = mk({}); S.t = 89.99; S.nextElite = 1e9; S.nextCage = 1e9; S.spawnAcc = -99; SP.step(S, { mx: 0, my: 0 }, 1 / 60); ok(S.waveN === 1 && S.foes.length >= 8 && S.ev.some(e => e.k === 'wave'), '90초 잿빛 물결 ' + S.foes.length); }
{ const S = mk({}); S.t = S.C.bossAt - .01; S.nextElite = 1e9; S.nextCage = 1e9; SP.step(S, {}, 1 / 60); ok(S.arena && S.boss, '보스와 함께 결계'); for (let i = 0; i < 300; i++) { S.hero.inv = 9; SP.step(S, { mx: 1, my: 0 }, 1 / 60); if (S.state === 'level') SP.choose(S, 0); }
  ok(Math.hypot(S.hero.x - S.arena.x, S.hero.y - S.arena.y) <= S.arena.R + .01, '결계 밖으로 못 나간다'); ok(S.boss.maxHp > SP.FOES[S.C.boss].hp * 2, '보스 체력 강화'); }
{ const S = mk({}); S.state = 'won'; const r = SP.finish('pioneers', 0, S, [], 'hard'); ok(r.ok.elite && r.fresh.includes('elite'), '어려움으로 이기면 정예 훈장'); ok(!SP.finish('pioneers', 0, S, [], 'normal').ok.elite, '보통은 정예 훈장 없음'); }
{ const S = mk({}); S.state = 'won'; S.kills = 500; S.lvl = 20; S.rescued = ['rifle', 'medic', 'gren']; S.hero.hp = 8; S.hero.maxHp = 9;
  const r = SP.finish('pioneers', 0, S, [], 'normal'); ok(r.won && r.fresh.length === 4 && r.ore === SP.runOre(S) + 150 + 320, '이기면 완료 보너스 + 새 훈장 넷 ' + r.ore);
  const r2 = SP.finish('pioneers', 0, S, ['clear', 'rescue', 'brave', 'hunt'], 'normal'); ok(!r2.fresh.length && r2.ore === SP.runOre(S) + 150, '이미 받은 훈장은 보너스 없음');
  S.state = 'dead'; const r3 = SP.finish('pioneers', 0, S, [], 'normal'); ok(!r3.won && !r3.fresh.length && r3.ore === Math.round(SP.runOre(S) / 2), '지면 광석 절반, 훈장 없음');
  S.state = 'won'; S.hero.hp = 3; S.kills = 100; S.rescued = ['rifle']; const r4 = SP.finish('pioneers', 0, S, [], 'normal'); ok(r4.ok.clear && !r4.ok.brave && !r4.ok.hunt && !r4.ok.rescue, '조건 미달 훈장은 없음'); }
{ const p = { ch: {} }; ok(SP.chOpen(p, 'pioneers', 0) && !SP.chOpen(p, 'pioneers', 1), '1장만 열림'); p.ch.x1 = { medals: [] }; ok(!SP.chOpen(p, 'pioneers', 1), '지기만 하면 안 열림'); p.ch.x1 = { medals: ['clear'] }; ok(SP.chOpen(p, 'pioneers', 1) && !SP.badgeOf(p, 'pioneers'), '1장 완료 → 2장'); p.ch.x2 = p.ch.x3 = { medals: ['clear'] }; ok(SP.badgeOf(p, 'pioneers'), '세 장 → 특별 훈장'); }
// 7. 결정성
{ const a = mk({ seed: 77 }), b = mk({ seed: 77 }); run(a, 90); run(b, 90); ok(a.kills === b.kills && a.lvl === b.lvl && Math.abs(a.hero.x - b.hero.x) < 1e-6, '같은 시드면 같은 결과'); }
// 8. 철갑회 원정 「규약의 공장」(2026-12-13)
{ const IC = SP.CHAPTERS.ironclad, mi = o => mk(Object.assign({ fac: 'ironclad' }, o));
  ok(IC.length === 3 && IC.every((c, i) => c.boss && c.bossAt >= 240 && c.cages.length === 3 + i && c.say.length && c.winSay && c.bossSay && c.mind), '철갑회 3장: 보스·시간·동료·대사·오늘의 마음');
  ok(IC.map(c => c.mind).join('/') === '먼저 인사하기/차례 지키기/고맙다고 말하기', '오늘의 마음 = 예절(인사·차례·감사)');
  ok(new Set(IC.map(c => c.boss)).size === 3 && IC.every(c => c.mix.every(m => SP.FOES[m[1]]) && c.cages.every(k => SP.COMPS[k] && SP.COMPS[k].bot)), '보스 셋, 적·동료 정의, 동료는 봇');
  ok(IC[1].towers && IC[2].guard && IC.every(c => !CH.some(p => p.id === c.id)), '2장 송전탑, 3장 대신 막기, 장 id 겹침 없음');
  const S = mi({}); ok(S.weapons.laser === 1 && !S.weapons.rifle, '레이저 포로 시작');
  S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.cards.every(o => o.t !== 'w' || SP.WEAPONS[o.k].fac === 'ironclad'), '카드에는 철갑회 무기만');
  const P = mk({}); P.pending = 1; SP.step(P, {}, 1 / 60); ok(P.cards.every(o => o.t !== 'w' || SP.WEAPONS[o.k].fac === 'pioneers'), '개척단 카드에는 개척단 무기만');
  const B = mi({ badge: true }); ok(B.weapons.saw === 1 && B.revive && !B.aegis, '강철의 맹세: 회전 칼날로 시작 + 한 번 되살아남');
  B.hero.hp = 1; B.hero.inv = 0; B.foes.push({ id: 9, type: 'rust', x: B.hero.x, y: B.hero.y, r: 11, hp: 99, maxHp: 99, flash: 0, kx: 0, ky: 0, ph: 0, cd: 9 }); SP.step(B, {}, 1 / 60);
  ok(B.state === 'play' && B.hero.hp === 3 && !B.revive, '하트가 다 떨어지면 하트 3으로 다시 일어난다'); }
// 철갑회 무기: 레이저·칼날·사슬·미사일이 실제로 적을 쓰러뜨린다
{ const S = mk({ fac: 'ironclad' }); S.weapons = { laser: 3, saw: 3, chain: 3, missile: 5 }; S.hero.inv = 1e9; let missile = false;
  for (let i = 0; i < 60 * 40; i++) { S.hero.inv = 1e9; SP.step(S, { mx: 0, my: 0 }, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (S.shots.some(s => s.k === 'missile' && s.home)) missile = true; S.ev.length = 0; }
  ok(S.kills > 30 && missile && S.discs.every(d => d.k === 'saw'), '철갑회 무기로 처치 ' + S.kills); }
// 합체 카드
{ const S = mk({ fac: 'ironclad' }); for (const k of ['blade', 'repair', 'gunner']) S.comps.push({ k, x: 0, y: 0, cd: 1 }); S.pending = 1; SP.step(S, {}, 1 / 60); ok(!S.cards.some(o => o.t === 'merge'), '칼날봇 하나면 합체 카드 없음'); SP.choose(S, 0);
  S.comps.push({ k: 'blade', x: 10, y: 0, cd: 1 }); S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.cards[0].t === 'merge', '칼날봇 2 + 사수봇 1 → 합체 카드가 맨 앞');
  SP.choose(S, 0); ok(S.comps.map(c => c.k).sort().join() === 'duelist,repair' && S.merged === 1, '합체: 쌍날기사 하나 + 정비봇');
  for (let i = 0; i < 60 * 20; i++) { S.hero.inv = 1e9; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, S.cards.findIndex(o => o.t !== 'merge')); S.ev.length = 0; } ok(S.kills > 0, '쌍날기사가 싸운다'); }
// 정비봇 치료, 칼날봇은 가까운 적을 벤다
{ const S = mk({ fac: 'ironclad' }); S.comps.push({ k: 'repair', x: 0, y: 0, cd: 1 }); S.hero.hp = 3; for (let i = 0; i < 60 * 21; i++) { S.hero.inv = 9; SP.step(S, { mx: 0, my: 0 }, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } ok(S.hero.hp >= 4, '정비봇: 20초마다 하트'); }
{ const S = mk({ fac: 'ironclad' }); S.weapons = {}; S.comps.push({ k: 'blade', x: -30, y: 0, cd: 0 }); const f = { id: 5, type: 'hulk', x: 60, y: 0, r: 19, hp: 500, maxHp: 500, flash: 0, kx: 0, ky: 0, ph: 0, cd: 9 }; S.foes.push(f); let sl = 0;
  for (let i = 0; i < 120; i++) { S.hero.inv = 9; f.x = 60; f.y = 0; SP.step(S, {}, 1 / 60); sl += S.ev.filter(e => e.k === 'slash').length; S.ev.length = 0; } ok(sl > 0 && f.hp < 500, '칼날봇이 달려가 벤다 ' + sl); }
// 1장 압착기: 바닥 네모 경고 뒤 내려찍기
{ const S = mk({ fac: 'ironclad', ch: 0 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b && b.type === 'press', '1장 보스 압착기'); let sq = null;
  for (let i = 0; i < 60 * 12 && !sq; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); sq = S.marks.find(m => m.sq && m.t > 1.1); S.ev.length = 0; }
  ok(sq, '내려찍을 네모를 먼저 보여 준다'); S.hero.inv = 0; S.aegis = false; const h0 = S.hero.hp; for (let i = 0; i < 100 && sq.t > -.1; i++) { S.hero.x = sq.x + sq.R - 4; S.hero.y = sq.y + sq.R - 4; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } ok(S.hero.hp < h0, '네모 모서리 안도 맞는다'); }
// 2장 송전탑: 차례대로 켜야 방패가 꺼진다
{ const S = mk({ fac: 'ironclad', ch: 1 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b.type === 'spider' && b.shield && S.towers.length === 3, '거미 전차는 방패 + 송전탑 셋');
  const hp0 = b.hp; b.x = S.hero.x + 80; b.y = S.hero.y; for (let i = 0; i < 60; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } ok(b.hp === hp0, '방패가 있으면 피해가 없다');
  const stand = (t, sec) => { for (let i = 0; i < 60 * sec; i++) { S.hero.inv = 99; S.hero.x = t.x; S.hero.y = t.y + 10; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); } };
  stand(S.towers[2], 1.5); ok(!S.towers[2].lit && S.towerNext === 1, '3번부터 켜면 안 켜진다');
  for (const t of S.towers.slice()) stand(t, 1.3); ok(!b.shield && S.shieldT > 0, '1·2·3 차례대로 켜면 방패가 꺼진다');
  let laser = false; for (let i = 0; i < 60 * 20; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (b.beam && !b.beam.on) laser = true; if (b.beam && b.beam.on) ok(laser, '레이저는 빨간 줄 다음에 켜진다'); }
  ok(laser && b.shield && S.towers.every(t => !t.lit), '시간이 지나면 방패가 다시 켜지고 송전탑도 새로'); }
// 3장: 대신 막기, 모루 전기 줄
{ const S = mk({ fac: 'ironclad', ch: 2 }); S.t = 30; SP.step(S, {}, 1 / 60); const cg = S.cages[0]; for (let i = 0; i < 70; i++) { S.hero.inv = 9; S.hero.x = cg.x + 20; S.hero.y = cg.y; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); }
  ok(S.comps.length === 1 && S.comps[0].guard, '3장: 깨운 동료는 대신 막기를 하나 든다'); S.hero.inv = 0; const h0 = S.hero.hp; S.foes.push({ id: 99, type: 'rust', x: S.hero.x, y: S.hero.y, r: 11, hp: 99, maxHp: 99, flash: 0, kx: 0, ky: 0, ph: 0, cd: 9 }); SP.step(S, {}, 1 / 60);
  ok(S.hero.hp === h0 && !S.comps[0].guard, '첫 공격은 동료가 대신 막는다'); }
{ const S = mk({ fac: 'ironclad', ch: 2 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b.type === 'anvil', '3장 보스 모루'); let warn = false, on = false;
  for (let i = 0; i < 60 * 15; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (b.beam && !b.beam.on) warn = true; if (b.beam && b.beam.on) { on = true; ok(warn && b.beam.angs.length >= 4, '전기 줄은 먼저 빨간 줄로 보여 준다'); } }
  ok(on, '모루 전기 줄이 켜진다'); ok(SP.beamHit({ x: 0, y: 0, angs: [0], L: 100, w: 10 }, 50, 5, 0) && !SP.beamHit({ x: 0, y: 0, angs: [0], L: 100, w: 10 }, 50, 30, 0), '빔 맞음 판정'); }
// 자동 조종으로 철갑회 세 장
for (const [lv, up, ch, seed] of [['easy', { hp: 1, pow: 1 }, 0, 3], ['easy', { hp: 2, pow: 2, arms: 1 }, 1, 3], ['easy', { hp: 2, pow: 2, arms: 1 }, 2, 3], ['normal', { hp: 3, pow: 3, arms: 1, cool: 1 }, 0, 3], ['normal', { hp: 3, pow: 3, arms: 1, cool: 1 }, 2, 3]]) {
  const S = mk({ fac: 'ironclad', ch, level: lv, up, seed }), t = run(S); ok(S.state === 'won' && S.boss.dead, `철갑회 ${lv} ${ch + 1}장 시드 ${seed}: ${S.state} ${t.toFixed(0)}초 하트 ${S.hero.hp}/${S.hero.maxHp}`); ok(S.rescued.length === S.C.cages.length, '동료를 모두 깨웠다');
  if (ch >= 1) ok(S.merged >= 1, '2장부터 쌍날기사 합체'); }
{ const p = { ch: { x1: { medals: ['clear'] } } }; ok(SP.chOpen(p, 'ironclad', 0) && !SP.chOpen(p, 'ironclad', 1), '철갑회는 따로 1장부터'); p.ch.i1 = p.ch.i2 = p.ch.i3 = { medals: ['clear'] }; ok(SP.badgeOf(p, 'ironclad') && !SP.badgeOf(p, 'pioneers'), '철갑회 세 장 → 철갑회 특별 훈장만'); }
// 9. 포자군락 원정 「포자 숲의 노래」(2026-12-13)
{ const SC = SP.CHAPTERS.swarm, ms = o => mk(Object.assign({ fac: 'swarm' }, o));
  ok(SC.length === 3 && SC.every((c, i) => c.boss && c.bossAt >= 240 && c.cages.length === 3 + i && c.say.length && c.winSay && c.bossSay && c.mind), '포자군락 3장: 보스·시간·동료·대사·오늘의 마음');
  ok(SC.map(c => c.mind).join('/') === '나눠 쓰기/화 다스리기/약한 친구 지켜 주기', '오늘의 마음 = 돌봄');
  ok(new Set(SC.map(c => c.boss)).size === 3 && SC.every(c => c.mix.every(m => SP.FOES[m[1]]) && c.cages.every(k => SP.COMPS[k] && SP.COMPS[k].bug)), '보스 셋, 적·동료 정의, 동료는 벌레');
  ok(SC[1].calm && SC[2].babies, '2장 노래 꽃, 3장 아기 벌레');
  const S = ms({}); ok(S.weapons.spore === 1, '포자 침으로 시작'); S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.cards.every(o => o.t !== 'w' || SP.WEAPONS[o.k].fac === 'swarm'), '카드에는 포자군락 무기만');
  const B = ms({ badge: true }); ok(B.weapons.petal === 1 && B.st.regen && !B.aegis && !B.revive, '세라의 노래: 꽃잎 칼날 + 하트 저절로');
  B.hero.hp = 3; for (let i = 0; i < 60 * 31; i++) { B.hero.inv = 9; SP.step(B, { mx: 0, my: 0 }, 1 / 60); if (B.state === 'level') SP.choose(B, 0); B.ev.length = 0; } ok(B.hero.hp >= 4, '30초마다 하트 하나'); }
{ const S = mk({ fac: 'swarm' }); for (const k of ['claw', 'nurse', 'spitter', 'claw']) S.comps.push({ k, x: 0, y: 0, cd: 1 }); S.pending = 1; SP.step(S, {}, 1 / 60); ok(S.cards[0].t === 'merge', '갈퀴충 2 + 산탄충 1 → 합체 카드');
  SP.choose(S, 0); ok(S.comps.map(c => c.k).sort().join() === 'nurse,venom', '합체: 맹독충 + 양육충');
  for (let i = 0; i < 60 * 20; i++) { S.hero.inv = 1e9; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, S.cards.findIndex(o => o.t !== 'merge')); S.ev.length = 0; } ok(S.kills > 0, '맹독충이 싸운다'); }
{ const S = mk({ fac: 'swarm' }); S.weapons = {}; S.comps.push({ k: 'brute', x: -30, y: 0, cd: 0 }); const f = { id: 5, type: 'ashbrute', x: 60, y: 0, r: 19, hp: 500, maxHp: 500, flash: 0, kx: 0, ky: 0, ph: 0, cd: 9 }; S.foes.push(f);
  for (let i = 0; i < 180; i++) { S.hero.inv = 9; f.x = 60; f.y = 0; SP.step(S, {}, 1 / 60); S.ev.length = 0; } ok(f.hp < 500, '거대충이 들이받는다'); }
// 1장 덩굴: 뿌리 자리 먼저
{ const S = mk({ fac: 'swarm', ch: 0 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); ok(S.boss.type === 'vine', '1장 보스 덩굴 괴물'); let mk1 = null;
  for (let i = 0; i < 60 * 12 && !mk1; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); mk1 = S.marks.find(m => m.root && m.t > 1.1); S.ev.length = 0; } ok(mk1, '뿌리가 솟을 자리를 먼저 보여 준다'); }
// 2장 두꺼비: 화가 나 있으면 피해가 적고, 노래 꽃 옆에 서면 진정
{ const S = mk({ fac: 'swarm', ch: 1 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b.type === 'toad' && b.rage && S.flower, '두꺼비는 화가 난 채 나오고 노래 꽃이 핀다');
  const hp0 = b.hp; b.x = S.hero.x + 300; S.weapons = {}; S.shots.push({ x: b.x, y: b.y, vx: 0, vy: 0, r: 60, dmg: 100, life: .5, pierce: 0, k: 'spore', lv: 1 }); SP.step(S, {}, 1 / 60); ok(Math.abs(hp0 - b.hp - 35) < 1e-6, '화가 나 있으면 피해 ×0.35 ' + (hp0 - b.hp));
  const f = S.flower; for (let i = 0; i < 60 * 2; i++) { S.hero.inv = 99; S.hero.x = f.x; S.hero.y = f.y; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); S.ev.length = 0; } ok(!b.rage && S.calmT > 0 && !S.flower, '꽃 옆에 1.5초 서 있으면 진정');
  const hp1 = b.hp; S.shots.push({ x: b.x, y: b.y, vx: 0, vy: 0, r: 60, dmg: 100, life: .5, pierce: 0, k: 'spore', lv: 1 }); SP.step(S, {}, 1 / 60); ok(Math.abs(hp1 - b.hp - 150) < 1e-6, '진정하면 피해 ×1.5');
  let tongue = false, leap = false; for (let i = 0; i < 60 * 20; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (b.beam && !b.beam.on) tongue = true; if (S.marks.some(m => m.leap)) leap = true; S.ev.length = 0; }
  ok(tongue && leap, '혀(빨간 줄)와 뛰어오르기(내려앉을 원)를 먼저 보여 준다'); ok(b.rage && S.flower, '15초 뒤 다시 화가 나고 꽃이 새로'); }
// 3장 아기 벌레
{ const S = mk({ fac: 'swarm', ch: 2 }); S.t = 44.99; SP.step(S, {}, 1 / 60); ok(S.babies.length === 1, '45초에 쫓기는 아기 벌레'); const bb = S.babies[0], p0 = S.pending; S.hero.hp = 3;
  for (let i = 0; i < 70 && S.babies.length; i++) { S.hero.inv = 9; S.hero.x = bb.x + 10; S.hero.y = bb.y; SP.step(S, {}, 1 / 60); }
  ok(S.saved === 1 && S.hero.hp === 4 && (S.pending > p0 || S.state === 'level'), '아기를 구하면 하트 +1, 카드'); }
{ const S = mk({ fac: 'swarm', ch: 2 }); S.t = S.C.bossAt; SP.step(S, {}, 1 / 60); const b = S.boss; ok(b.type === 'brood', '3장 보스 어미벌레'); let acid = false;
  for (let i = 0; i < 60 * 12; i++) { S.hero.inv = 99; SP.step(S, {}, 1 / 60); if (S.state === 'level') SP.choose(S, 0); if (S.marks.some(m => m.acid)) acid = true; S.ev.length = 0; } ok(acid, '산성 비 자리를 먼저 보여 준다'); }
for (const [lv, up, ch, seed] of [['easy', { hp: 1, pow: 1 }, 0, 3], ['easy', { hp: 2, pow: 2, arms: 1 }, 1, 3], ['easy', { hp: 2, pow: 2, arms: 1 }, 2, 3], ['normal', { hp: 3, pow: 3, arms: 1, cool: 1 }, 0, 3], ['normal', { hp: 3, pow: 3, arms: 1, cool: 1 }, 2, 7]]) {
  const S = mk({ fac: 'swarm', ch, level: lv, up, seed }), t = run(S); ok(S.state === 'won' && S.boss.dead, `포자군락 ${lv} ${ch + 1}장 시드 ${seed}: ${S.state} ${t.toFixed(0)}초 하트 ${S.hero.hp}/${S.hero.maxHp}`); ok(S.rescued.length === S.C.cages.length, '동료를 모두 깨웠다'); }
{ const p = { ch: { s1: { medals: ['clear'] }, s2: { medals: ['clear'] }, s3: { medals: ['clear'] } } }; ok(SP.badgeOf(p, 'swarm') && !SP.badgeOf(p, 'ironclad'), '포자군락 세 장 → 포자군락 특별 훈장만'); }
console.log('special ok', n);
