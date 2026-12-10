// 특별 작전 「빛의 훈장」: 장·구간 생성, 자동 조종(무적)으로 9구간 모두 깨짐(맵·보스·전투 구역이 막히지 않음), 능력치·강화·계급 보너스·특별 훈장, 훈장·보상 계산, 장 열림. node test/special.js
const fs = require('fs'), path = require('path'), assert = require('assert'); global.RTS = global.RTS || {};
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/engine/special.js'), 'utf8'));
const SP = RTS.SP; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const play = (o, inv, maxT = 300) => { const S = SP.create(o); S.state = 'play'; let t = 0; while (S.state === 'play' && t < maxT) { if (inv) S.p.hp = 99; SP.step(S, SP.bot(S), 1 / 60); t += 1 / 60; S.ev.length = 0; } return { S, t }; };
const CH = SP.CHAPTERS.pioneers; ok(CH.length === 3 && CH.every(c => c.secs.length === 3), '개척단 3장 × 3구간');
ok(CH.every(c => c.secs.some(s => s.mode === 'side') && c.secs.some(s => s.mode === 'vert') && c.secs[2].mode === 'boss'), '장마다 횡·종·보스');
ok(CH.every(c => c.secs.filter(s => s.mode === 'side').every(s => (s.cages || []).length === 3)), '장마다 갇힌 동료 셋');
// 1. 무적 자동 조종으로 모든 구간 끝까지(두 캐릭터, 세 난이도)
for (const cid of ['hanbyeol', 'cadet']) for (const level of ['easy', 'normal', 'hard']) for (let ch = 0; ch < 3; ch++) for (let sec = 0; sec < 3; sec++) {
  const { S, t } = play({ fac: 'pioneers', ch, sec, cid, up: {}, level, seed: 11 }, true, 600); ok(S.state === 'won', `${cid} ${level} ${ch + 1}-${sec + 1} ${S.sec.name} 깸 (${t.toFixed(0)}초, ${S.state})`);
  if (S.sec.mode === 'side') ok(S.score.cages === 3, `${cid} ${level} ${ch + 1}-${sec + 1} 동료 셋 구출 ${S.score.cages}`); }
// 2. 같은 시드 같은 결과
{ const a = play({ fac: 'pioneers', ch: 1, sec: 1, cid: 'cadet', level: 'normal', seed: 5 }, false, 30).S, b = play({ fac: 'pioneers', ch: 1, sec: 1, cid: 'cadet', level: 'normal', seed: 5 }, false, 30).S; ok(a.p.hp === b.p.hp && a.score.kills === b.score.kills && a.dist === b.dist, '결정성'); }
// 3. 능력치: 강화·계급·특별 훈장
{ const a = SP.stats('cadet', {}), b = SP.stats('cadet', { pow: 2, rate: 3, hp: 3, sp: 3, move: 2 }), r = SP.stats('cadet', {}, { rank: 4 });
  ok(b.spread === 3 && a.spread === 1, '견습 위력 2단계 → 3갈래'); ok(b.hp === a.hp + 3 && b.int < a.int && b.spCd < a.spCd && b.speed > a.speed, '강화가 능력치에 반영'); ok(r.hp === a.hp + 2 && r.spCd < a.spCd, '계급 4 → 체력 +2·충전 빠름');
  ok(SP.stats('hanbyeol', {}, { badge: true }).hover === SP.stats('hanbyeol', {}).hover * 2 && SP.stats('hanbyeol', {}, { badge: true }).pierce, '한별 빛의 날개'); ok(SP.stats('cadet', {}, { badge: true }).aegis, '견습 빛의 가호');
  ok(SP.upCost(0) === 120 && SP.upCost(2) === 450 && SP.upCost(3) === Infinity, '강화 비용'); }
// 4. 빛의 가호: 첫 공격 한 번을 막는다
{ const S = SP.create({ fac: 'pioneers', ch: 0, sec: 1, cid: 'cadet', badge: true, seed: 1 }); S.state = 'play'; const hp = S.p.hp; S.p.inv = 0; S.eb.push({ x: S.p.x + 7, y: S.p.y + 8, vx: 0, vy: 0, r: 3, t: 0 }); SP.step(S, {}, 1 / 60); ok(S.p.hp === hp && !S.p.aegis, '가호가 막음');
  S.p.inv = 0; S.eb.push({ x: S.p.x + 7, y: S.p.y + 8, vx: 0, vy: 0, r: 3, t: 0 }); SP.step(S, {}, 1 / 60); ok(S.p.hp === hp - 1, '두 번째는 맞음'); }
// 5. 쓰러짐: 체력 0 → dead, 쓰러짐 수
{ const S = SP.create({ fac: 'pioneers', ch: 0, sec: 2, cid: 'cadet', seed: 1 }); S.state = 'play'; S.p.hp = 1; S.p.inv = 0; S.eb.push({ x: S.p.x + 6, y: S.p.y + 10, vx: 0, vy: 0, r: 3, t: 0 }); SP.step(S, {}, 1 / 60); ok(S.state === 'dead' && S.score.deaths === 1, '쓰러짐'); }
// 6. 구덩이에 떨어지면 체력 -1, 안전한 곳으로
{ const S = SP.create({ fac: 'pioneers', ch: 0, sec: 0, cid: 'cadet', seed: 1 }); S.state = 'play'; S.p.x = 720; S.p.y = 200; S.p.inv = 0; const hp = S.p.hp; for (let i = 0; i < 90; i++) SP.step(S, {}, 1 / 60); ok(S.p.hp === hp - 1 && S.p.y < 240, '구덩이 → 체력 -1·되돌아옴'); }
// 7. 전투 구역: 적이 남으면 화면이 멈춘다
{ const S = SP.create({ fac: 'pioneers', ch: 0, sec: 0, cid: 'cadet', seed: 1 }); S.state = 'play'; S.p.x = 1150; S.p.y = 200; for (let i = 0; i < 60 * 3; i++) { S.p.hp = 99; S.p.x = Math.max(S.p.x, 1150); SP.step(S, { x: 1 }, 1 / 60); } ok(S.cam.x === 900 && S.locked === 900 && S.p.x <= 900 + SP.W, '전투 구역에서 멈춤 ' + S.cam.x);
  for (const e of S.foes) if (!e.type.includes('cage')) e.dead = true; for (let i = 0; i < 60; i++) SP.step(S, { x: 1 }, 1 / 60); ok(!S.locked && S.cam.x > 900, '적을 다 물리치면 다시 흐름 ' + S.cam.x); }
// 8. 훈장·보상
{ const r = SP.finish('pioneers', 0, { ore: 50, kills: 9, spawned: 10, cages: 3, deaths: 0 }, []); ok(r.fresh.length === 4 && r.ore === 50 + 150 + 4 * 80, '훈장 넷 + 보상 ' + r.ore);
  const r2 = SP.finish('pioneers', 1, { ore: 20, kills: 3, spawned: 10, cages: 1, deaths: 2 }, ['clear', 'rescue']); ok(r2.fresh.length === 0 && r2.medals.includes('rescue') && r2.ore === 20 + 200, '이미 받은 훈장은 다시 보상 없음'); }
// 9. 장 열림·특별 훈장
{ const p = { ch: {} }; ok(SP.chOpen(p, 'pioneers', 0) && !SP.chOpen(p, 'pioneers', 1), '처음엔 1장만'); p.ch.p1 = { medals: ['clear'] }; ok(SP.chOpen(p, 'pioneers', 1) && !SP.badgeOf(p, 'pioneers'), '1장 → 2장');
  p.ch.p2 = { medals: ['clear'] }; p.ch.p3 = { medals: ['clear'] }; ok(SP.badgeOf(p, 'pioneers'), '세 장 → 개척단 특별 훈장'); }
console.log('특별 작전 검사 통과', n);
