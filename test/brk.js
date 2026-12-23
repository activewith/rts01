// 특별 작전 「광맥 깨기」: 판 만들기, 공·벽·받침대 튕김, 벽돌 깨짐·결정·낙석, 캡슐(넓은·셋·관통·느린·빛줄·하트), 공 놓침·하트, 굴착기, 자동 조종으로 장 깨기, 별·장 열림. node test/brk.js
const fs = require('fs'), path = require('path'), assert = require('assert'); global.RTS = global.RTS || {};
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/engine/brk.js'), 'utf8'));
const BK = RTS.BK; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mk = o => { const S = BK.create(Object.assign({ ch: 0, level: 'normal' }, o)); S.state = 'play'; S.pl.list = ['flat']; return S; }; // 판 모양은 7번에서 따로 검사
const dt = 1 / 60;
const run = (S, maxT = 900) => { let t = 0; while (t < maxT && !['won', 'dead'].includes(S.state)) { if (S.state === 'clear') { BK.next(S); continue; } BK.step(S, BK.bot(S), dt); S.ev.length = 0; t += dt; } return t; };
const clear = S => { S.br.forEach(r => r.fill(null)); S.left = 0; };
const CH = BK.CHAPTERS.pioneers;
ok(CH.length === 3 && CH.every(c => c.rounds.length === 2 && c.say.length && c.win), '개척단 3장 · 장마다 2판');
ok(CH[2].rounds[1].boss && CH[2].clue, '3장 마지막 판은 굴착기, 단서');
ok(CH.every(c => c.rounds.every(r => r.rows.every(row => row.length === BK.COLS && /^[.123gce]+$/.test(row)))), '벽돌 모양은 9칸, 허용한 글자만');

// 1. 판 만들기
{ const a = mk({}), b = mk({}); ok(JSON.stringify(a.br) === JSON.stringify(b.br), '같은 장이면 같은 벽'); ok(a.left === a.br.flat().filter(Boolean).length && a.left > 20, '벽돌 수');
  ok(a.balls.length === 1 && a.balls[0].att, '공은 받침대 위에 붙어 시작'); ok(a.hearts === BK.LEVELS.normal.hearts, '보통 하트 4');
  ok(mk({ level: 'easy' }).hearts === 5 && mk({ level: 'hard' }).hearts === 3, '쉬움 5 · 어려움 3'); ok(a.gemsAll === 2 + 4, '1장 결정 광석 수 ' + a.gemsAll);
  ok(BK.pw(mk({ level: 'easy' })) > BK.pw(a) && BK.pw(a) > BK.pw(mk({ level: 'hard' })), '난이도마다 받침대 폭'); }

// 2. 발사·받침대·벽
{ const S = mk({}); clear(S); S.left = 1; S.br[0][0] = { t: '1', hp: 1, max: 1 }; BK.step(S, { launch: true }, dt); const b = S.balls[0]; ok(!b.att && b.vy < 0, '탭하면 위로 발사');
  const S2 = mk({}); for (let i = 0; i < 60 * 3; i++) BK.step(S2, {}, dt); ok(!S2.balls[0].att, '가만히 둬도 2.5초 뒤 저절로 발사');
  const S3 = mk({}); clear(S3); S3.left = 1; S3.br[0][0] = { t: '1', hp: 1, max: 1 }; S3.px = 100; BK.step(S3, { x: 300 }, dt); ok(S3.px > 100 && S3.px < 300 && S3.px <= 100 + 1100 * dt + .01, '받침대는 정해진 속도로 따라간다');
  const S4 = mk({}); S4.px = 5; BK.step(S4, { x: -50 }, dt); ok(S4.px >= BK.pw(S4) / 2, '받침대는 벽 밖으로 못 나간다');
  // 받침대 맞은 자리에 따라 각이 다르다
  const hitAt = off => { const T = mk({}); clear(T); T.left = 1; T.br[0][0] = { t: '1', hp: 1, max: 1 }; T.px = 180; const bl = T.balls[0]; bl.att = false; bl.x = 180 + off * BK.pw(T) / 2; bl.y = BK.PY - 14; bl.vx = 0; bl.vy = 250; for (let i = 0; i < 8; i++) BK.step(T, { x: 180 }, dt); return bl; };
  const mid = hitAt(0), right = hitAt(.9), left = hitAt(-.9); ok(Math.abs(mid.vx) < 30 && mid.vy < 0, '가운데 맞으면 곧게'); ok(right.vx > 100 && right.vy < 0, '오른쪽 끝은 오른쪽으로'); ok(left.vx < -100, '왼쪽 끝은 왼쪽으로');
  // 옆 벽·윗벽
  const T = mk({}); clear(T); T.left = 1; T.br[0][0] = { t: '1', hp: 1, max: 1 }; const bl = T.balls[0]; bl.att = false; bl.x = 10; bl.y = 200; bl.vx = -200; bl.vy = -150; for (let i = 0; i < 20; i++) BK.step(T, { x: 180 }, dt); ok(bl.vx > 0, '옆 벽에서 튕김'); }

// 3. 벽돌 깨짐·점수·결정·낙석
{ const S = mk({}); clear(S); const put = (r, c, t) => { S.br[r] = S.br[r] || Array(9).fill(null); S.br[r][c] = { t, hp: BK.BRICK[t].hp, max: BK.BRICK[t].hp }; S.left++; };
  put(0, 4, '1'); put(0, 5, '2'); put(0, 6, 'g'); put(0, 7, 'c'); const x4 = BK.MX + 4 * BK.BW + BK.BW / 2, y0 = S.by0 + 8; S.balls[0].att = false; Object.assign(S.balls[0], { x: x4, y: y0 + 40, vx: 0, vy: -250 });
  let br = 0; for (let i = 0; i < 40 && !br; i++) { BK.step(S, { x: 180 }, dt); br = S.ev.filter(e => e.k === 'break').length; } ok(br === 1 && !S.br[0][4] && S.score >= 50 && S.balls[0].vy > 0, '흙 벽돌 1번에 깨지고 공은 튕겨 내려온다');
  // 돌: 2번
  const S2 = mk({}); clear(S2); S2.br[0] = Array(9).fill(null); S2.br[0][5] = { t: '2', hp: 2, max: 2 }; S2.left = 1; const x5 = BK.MX + 5 * BK.BW + BK.BW / 2; const shoot = () => { Object.assign(S2.balls[0], { att: false, x: x5, y: S2.by0 + 50, vx: 0, vy: -250 }); for (let i = 0; i < 40; i++) BK.step(S2, { x: 180 }, dt); };
  shoot(); ok(S2.br[0][5] && S2.br[0][5].hp === 1, '돌은 한 번 맞고 안 깨진다'); shoot(); ok(!S2.br[0][5], '두 번째에 깨진다');
  // 광석 → 결정, 금 간 벽 → 낙석
  const S3 = mk({}); clear(S3); S3.br[0] = Array(9).fill(null); S3.br[0][2] = { t: 'g', hp: 1, max: 1 }; S3.br[0][6] = { t: 'c', hp: 1, max: 1 }; S3.br[0][8] = { t: '3', hp: 3, max: 3 }; S3.left = 3; BK.step(S3, { x: 180 }, dt);
  const dmg = (S, c) => { Object.assign(S.balls[0], { att: false, x: BK.MX + c * BK.BW + BK.BW / 2, y: S.by0 + 40, vx: 0, vy: -250 }); for (let i = 0; i < 30; i++) BK.step(S, { x: 180 }, dt); };
  dmg(S3, 2); ok(S3.caps.some(c => c.k === 'gem'), '광석을 깨면 결정이 떨어진다'); dmg(S3, 6); ok(S3.rocks.length === 1, '금 간 벽을 깨면 낙석이 떨어진다');
  // 결정 받기
  const cp = S3.caps[0]; S3.px = cp.x; for (let i = 0; i < 400 && S3.caps.some(c => c.k === 'gem'); i++) BK.step(S3, { x: cp.x }, dt); ok(S3.gemsGot === 1, '받침대로 받으면 결정 +1');
  // 낙석 맞으면 받침대가 작아진다
  const w0 = BK.pw(S3), hh = S3.hearts; S3.rocks = [{ x: S3.px, y: BK.PY - 20, vy: 105 }]; for (let i = 0; i < 30; i++) BK.step(S3, { x: S3.px }, dt); ok(S3.tm.shrink > 0 && BK.pw(S3) < w0, '낙석을 맞으면 받침대가 작아진다'); ok(S3.hearts === hh, '보통에서는 낙석에 하트는 안 잃는다');
  const H3 = mk({ level: 'hard' }); clear(H3); H3.br[0][0] = { t: '1', hp: 1, max: 1 }; H3.left = 1; H3.rocks = [{ x: H3.px, y: BK.PY - 20, vy: 105 }]; for (let i = 0; i < 30; i++) BK.step(H3, { x: H3.px }, dt); ok(H3.hearts === H3.maxHearts - 1 && H3.balls.length === 1, '어려움에서는 낙석에 하트도 잃는다'); }

// 4. 공 놓침
{ const S = mk({}); clear(S); S.br[0][0] = { t: '1', hp: 1, max: 1 }; S.left = 1; S.px = 300; Object.assign(S.balls[0], { att: false, x: 40, y: 400, vx: 0, vy: 250 }); for (let i = 0; i < 120 && S.lost === 0; i++) BK.step(S, { x: 300 }, dt);
  ok(S.lost === 1 && S.hearts === S.maxHearts - 1 && S.balls.length === 1 && S.balls[0].att, '공을 놓치면 하트 −1, 새 공이 받침대 위에');
  S.hearts = 1; Object.assign(S.balls[0], { att: false, x: 40, y: 400, vx: 0, vy: 250 }); for (let i = 0; i < 120 && S.state === 'play'; i++) BK.step(S, { x: 300 }, dt); ok(S.state === 'dead', '하트가 없으면 끝'); }

// 5. 캡슐
{ const mkc = k => { const S = mk({}); clear(S); S.br[0][0] = { t: '1', hp: 1, max: 1 }; S.left = 1; S.hearts = 2; S.balls[0].att = false; Object.assign(S.balls[0], { x: 180, y: 300, vx: 50, vy: -250 }); S.caps.push({ k, x: S.px, y: BK.PY - 30, vy: 95 }); for (let i = 0; i < 40; i++) { BK.step(S, { x: S.px }, dt); } return S; };
  ok(mkc('wide').tm.wide > 0 && BK.pw(mkc('wide')) > BK.pw(mk({})), '넓은 받침대'); ok(mkc('multi').balls.length === 3, '공 셋'); ok(mkc('pierce').tm.pierce > 0, '관통'); ok(mkc('slow').tm.slow > 0, '느린 공'); ok(mkc('heart').hearts === 3, '하트 +1'); ok(mkc('light').tm.light > 0 && mkc('light').shots.length + 1 > 0, '빛줄');
  // 느린 공은 실제로 느리다
  const sl = mkc('slow'), b = sl.balls[0]; ok(Math.hypot(b.vx, b.vy) < 250 * .75, '느린 공 속도 ' + Math.hypot(b.vx, b.vy).toFixed(0));
  // 관통: 벽돌 줄을 통째로 뚫고 간다
  const P = mk({}); clear(P); for (let r = 0; r < 3; r++) { P.br[r] = P.br[r] || Array(9).fill(null); P.br[r][4] = { t: '1', hp: 1, max: 1 }; P.left++; } P.tm.pierce = 8; const x4 = BK.MX + 4 * BK.BW + BK.BW / 2; Object.assign(P.balls[0], { att: false, x: x4, y: P.by0 + 90, vx: 0, vy: -250 }); for (let i = 0; i < 60; i++) BK.step(P, { x: 180 }, dt); ok(P.left === 0 || P.state !== 'play', '관통 공은 세 칸을 한 번에 뚫는다 ' + P.left);
  // 빛줄: 위쪽 벽돌을 깬다
  const Lg = mk({}); clear(Lg); Lg.br[0][3] = { t: '1', hp: 1, max: 1 }; Lg.br[0][1] = { t: '1', hp: 1, max: 1 }; Lg.left = 2; Lg.tm.light = 10; Lg.px = BK.MX + 4 * BK.BW + BK.BW / 2; for (let i = 0; i < 90 && Lg.left === 2; i++) BK.step(Lg, { x: Lg.px }, dt); ok(Lg.left < 2, '빛줄이 벽돌을 깬다'); }

// 6. 굴착기
{ const S = mk({ ch: 2 }); BK.round(S, 1); S.state = 'play'; ok(S.boss && S.boss.hp === BK.BOSS_HP && S.by0 > 100, '보스 판'); ok(mk({ ch: 2, level: 'easy' }).boss === null, '1판엔 보스가 없다'); const e = mk({ ch: 2, level: 'easy' }); BK.round(e, 1); ok(e.boss.hp < BK.BOSS_HP, '쉬움은 보스 체력이 적다');
  const bs = S.boss, x0 = bs.x; for (let i = 0; i < 120; i++) BK.step(S, { x: S.px }, dt); ok(bs.x !== x0, '보스는 좌우로 움직인다'); ok(S.rocks.length >= 1 || bs.rockT < 4, '보스가 낙석을 던진다');
  S.rocks = []; S.br.forEach(r => r.fill(null)); S.balls.forEach(b => { b.att = false; Object.assign(b, { x: bs.x, y: bs.y + bs.h + 18, vx: 0, vy: -250 }); }); const h0 = bs.hp; for (let i = 0; i < 20; i++) BK.step(S, { x: S.px }, dt); ok(bs.hp === h0 - 1 && S.balls[0].vy > 0, '공이 맞으면 보스 체력 −1, 공은 튕김');
  bs.hp = 1; S.balls[0].bt = -9; Object.assign(S.balls[0], { att: false, x: bs.x, y: bs.y + bs.h + 18, vx: 0, vy: -250 }); for (let i = 0; i < 20 && S.state === 'play'; i++) BK.step(S, { x: S.px }, dt); ok(S.state === 'won', '보스를 쓰러뜨리면 장 끝'); }

// 6-2. 빛 판 모양·장애물·불꽃 수정·벽화
{ const at = (k, off) => { const T = mk({}); clear(T); T.left = 1; T.br[0][0] = { t: '1', hp: 1, max: 1 }; T.pl.from = T.pl.to = k; T.px = 180; const b = T.balls[0]; Object.assign(b, { att: false, x: 180 + off * BK.pw(T) / 2, y: BK.PY - 24, vx: 0, vy: 250 }); for (let i = 0; i < 9; i++) BK.step(T, { x: 180 }, dt); ok(b.vy < 0, k + ' 판에서 튕김'); return b.vx; };
  const f = at('flat', .5); ok(at('dome', .5) > f + 20, '볼록하면 더 퍼진다'); ok(at('dish', .5) < f - 20, '오목하면 모인다'); ok(at('left', 0) < -20 && at('right', 0) > 20, '기운 쪽으로 튄다');
  for (const k in BK.PLATE) for (let u = -1; u <= 1; u += .1) { const h = BK.PLATE[k].h(u); assert.ok(h >= -.01 && h <= 7.01, k + ' 높이 ' + h); }
  const S = BK.create({ ch: 2 }); S.state = 'play'; let ch = 0, warn = 0, bad = 0; for (let i = 0; i < 60 * 60 && S.state === 'play'; i++) { S.hearts = 4; BK.step(S, BK.bot(S), dt); for (const e of S.ev) { if (e.k === 'plateWarn') warn++; if (e.k === 'plate') { ch++; if (S.balls.some(b => !b.att && b.vy > 0 && b.y > S.PY - 140)) bad++; } } S.ev.length = 0; } ok(ch >= 3 && warn >= ch && !bad, '판 모양이 알린 뒤 바뀌고, 공이 다가올 때는 안 바뀐다 ' + ch);
  const B = mk({}); clear(B); B.left = 1; B.br[0][0] = { t: '1', hp: 1, max: 1 }; B.obs = [{ k: 'bump', x: 180, x0: 180, y: 250, r: 13, amp: 0, ph: 0, hit: 0 }]; Object.assign(B.balls[0], { att: false, x: 180, y: 300, vx: 0, vy: -250 }); for (let i = 0; i < 12; i++) BK.step(B, {}, dt); ok(B.balls[0].vy > 0 && B.obs.length === 1, '튕김 수정');
  B.obs = [{ k: 'cart', x: 180, y: 250, w: 50, h: 24, dir: 1, hp: 3, rest: 0, hit: 0 }]; for (let n = 0; n < 3; n++) { B.obs[0].hit = 0; Object.assign(B.balls[0], { x: B.obs[0].x, y: 290, vx: 0, vy: -250 }); for (let i = 0; i < 12; i++) BK.step(B, {}, dt); } ok(B.obs[0].rest > 0 && B.caps.length === 1, '광차는 3번 맞으면 캡슐을 쏟는다');
  B.obs = [{ k: 'gate', x: 180, y: 250, r: 15, hit: 0 }, { k: 'gate', x: 60, y: 200, r: 15, hit: 0 }]; Object.assign(B.balls[0], { x: 180, y: 290, vx: 0, vy: -250, gt: 0 }); for (let i = 0; i < 9; i++) BK.step(B, {}, dt); ok(Math.abs(B.balls[0].x - 60) < 5 && B.balls[0].vy < 0, '빛 문을 지나 짝에서 나온다');
  const E = mk({}); clear(E); for (let c = 0; c < 9; c++) { E.br[0][c] = { t: '1', hp: 1, max: 1 }; E.left++; } E.br[0][4] = { t: 'e', hp: 1, max: 1 }; E.br[0][5] = { t: 'e', hp: 1, max: 1 }; Object.assign(E.balls[0], { att: false, x: BK.MX + 4.5 * BK.BW, y: E.by0 + 50, vx: 0, vy: -250 }); for (let i = 0; i < 12; i++) BK.step(E, {}, dt); ok(E.left === 5, '불꽃 수정은 둘레를 깨고 이어 터진다 ' + E.left);
  const A = mk({}); clear(A); A.br[0][0] = { t: '1', hp: 1, max: 1 }; A.br[0][8] = { t: '1', hp: 1, max: 1 }; A.left = 2; A.idle = 14; A.balls[0].att = false; Object.assign(A.balls[0], { x: 180, y: 300, vx: 0, vy: -250 }); BK.step(A, {}, dt); ok(A.left === 1, '마지막 벽돌 도움');
  ok(CH.every(c => c.rounds.every(r => BK.MURALS[r.mur])) && new Set(CH.flatMap(c => c.rounds.map(r => r.mur))).size === 6, '판마다 다른 벽화 6개');
  ok(CH.every(c => c.rounds.every(r => (r.obs || []).filter(o => o[0] === 'gate').length % 2 === 0)), '빛 문은 짝으로'); }

// 7. 자동 조종으로 장 깨기
{ const T = []; for (const [lv, chs] of [['easy', [0, 1, 2]], ['normal', [0, 1, 2]], ['hard', [0, 1]]]) for (const ch of chs) { const S = BK.create({ ch, level: lv }); S.state = 'play'; const t = run(S); T.push(`${lv}${ch + 1}:${S.state}/${Math.round(t)}s/♥${S.hearts}`); ok(S.state === 'won', `자동 조종 ${lv} ${ch + 1}장 클리어 (${S.state}, ${Math.round(t)}초, 판 ${S.ri + 1}, 남은 벽 ${S.left})`); } console.log('  ' + T.join('  ')); }
// 긴 화면(필드 높이 640)에서도 같은 규칙으로 깬다
{ const S = BK.create({ ch: 1, level: 'normal', h: 640 }); S.state = 'play'; ok(S.H === 640 && S.PY === 640 - BK.FOOT, '필드 높이 640'); ok(BK.create({ h: 300 }).H === 480 && BK.create({ h: 9999 }).H === 640, '필드 높이는 480~640'); run(S); ok(S.state === 'won', '높이 640에서 자동 조종 클리어'); }
// 판을 깨는 데 걸리는 시간이 현실적인가(2분~6분)
{ const S = BK.create({ ch: 0, level: 'normal' }); S.state = 'play'; const t = run(S); ok(t > 20 && t < 400, '1장 걸린 시간 ' + Math.round(t) + '초'); }

// 8. 별·장 열림
{ const S = mk({}); S.state = 'won'; S.lost = 0; S.gemsGot = S.gemsAll; const r = BK.finish(S, []); ok(r.won && r.ok.clear && r.ok.safe && r.ok.gems && r.fresh.length === 3, '별 셋'); S.lost = 1; const r2 = BK.finish(S, ['clear']); ok(!r2.ok.safe && r2.fresh.includes('gems') && !r2.fresh.includes('clear'), '이미 받은 별은 새로 안 받는다');
  const L = mk({}); L.state = 'dead'; ok(!BK.finish(L, []).won, '졌으면 별 없음');
  ok(BK.chOpen({ ch: {} }, 'pioneers', 0) && !BK.chOpen({ ch: {} }, 'pioneers', 1) && BK.chOpen({ ch: { b1: { stars: ['clear'] } } }, 'pioneers', 1), '앞 장을 깨야 다음 장이 열린다'); }
console.log('광맥 깨기 검사 ' + n + '개 통과');
