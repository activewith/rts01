// 학습 미션: 과목·수준별 문제 생성(보기 4개, 정답 1개, 겹침 없음), 문항 은행 형식, 관문 위치
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core','engine/map','engine/sim','engine/upgrade', 'engine/super','engine/market','engine/war','engine/diplomacy','engine/tribe','engine/ai','engine/net','engine/campaign','data/content','data/settings','data/campaign','story/flow/gates','story/flow/kits','data/learn','data/learn2','data/learn2','data/growth']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const seen = {};
for (const sub of ['math', 'ko', 'life']) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 300; i++) { const Q = RTS.learnQuestion(sub, lv, rnd);
  assert.equal(Q.subject, sub); assert.equal(Q.choices.length, 4, `${sub} ${lv} 보기 4개: ${Q.q}`); assert.equal(new Set(Q.choices).size, 4, `${sub} ${lv} 보기 겹침: ${Q.q} ${Q.choices}`);
  assert(Q.ans >= 0 && Q.ans < 4, `${sub} 정답 위치: ${Q.q}`); assert(Q.q && Q.why, '문제·설명'); (seen[sub + lv] = seen[sub + lv] || new Set()).add(Q.q + Q.choices[Q.ans]); }
for (const k of Object.keys(seen)) assert(seen[k].size >= 6, k + ' 문제 종류가 너무 적음 ' + seen[k].size);
for (const sub of ['ko', 'life']) for (const it of RTS.LEARN_BANK[sub]) { assert(it.lv[0] <= it.lv[1] && it.w.length >= 3 && !it.w.includes(it.a) && it.why, sub + ' 문항 형식: ' + it.q); }
const subs = new Set(); for (let i = 0; i < 60; i++) subs.add(RTS.learnQuestion('any', 1, rnd).subject); assert.equal(subs.size, 3, '무작위 과목');
assert.equal(RTS.learnGate(RTS.campDef('p1')), 'before'); assert.equal(RTS.learnGate(RTS.campDef('p2')), 'after');
// 보호자 잠금 설정: 학습 설정은 모두 parent·client 항목이고 기본값은 학습 켬·찍기 방지(틀리면 대기)·대기 10초
{ const G = RTS.SETTINGS.find(g => g.parent), ids = G.items.map(x => x.id); assert.deepEqual(ids, ['playLimit', 'playMin', 'restMin', 'restConfirm', 'playWhen', 'playGrace', 'gameLimit', 'gameMax', 'gameExtraMax', 'gameSelfMax', 'dayMax', 'chal', 'learn', 'learnLevel', 'learnGuard', 'learnWait', 'learnHint', 'loadQuiz']); assert(G.items.every(x => x.parent && x.client));
  const d = RTS.defaultSettings(); assert(d.learn === true && d.learnGuard === 1 && d.learnWait === 10 && d.learnLevel === 1 && d.learnHint === true);
  assert(!RTS.SETTINGS.filter(g => !g.parent).some(g => g.items.some(x => x.parent)), '보호자 항목은 보호자 묶음에만'); }
// 학습 난이도 단계: 캠페인 진행·난이도에 따라 오른다. 단계가 달라도 보기 4개·정답 1개·겹침 없음
{ const order = ['p1', 'p2', 'p3', 'p4', 'p5', 'd1', 'd2', 'd3', 'd4', 'd5'].filter(id => RTS.campDef(id)); let prev = -2;
  for (const id of order) { const v = RTS.learnStep(RTS.campDef(id), 'normal'); assert(v > prev, id + ' 단계가 앞 미션보다 높다 ' + v); prev = v; }
  for (const id of ['p1', 'd5']) { const M = RTS.campDef(id), e = RTS.learnStep(M, 'easy'), n = RTS.learnStep(M, 'normal'), h = RTS.learnStep(M, 'hard'); assert(e < n && n < h, id + ' 쉬움 < 보통 < 어려움'); }
  const lastM = RTS.CAMPAIGN.groups.find(g => g.kind === 'deep').missions.slice(-1)[0]; assert(RTS.learnStep(lastM, 'hard') >= .9, '최종장은 가장 어렵다');
  console.log('단계: 1인 1장 쉬움', RTS.learnStep(RTS.campDef('p1'), 'easy').toFixed(2), '/ 1인 5장 보통', RTS.learnStep(RTS.campDef('p5'), 'normal').toFixed(2), '/ 2인 5장 어려움', RTS.learnStep(RTS.campDef('d5'), 'hard').toFixed(2), '/ 최종장', RTS.learnStep(lastM, 'hard').toFixed(2));
  for (const st of [-1, -.5, .5, 1]) for (const sub of ['math', 'ko', 'life']) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 200; i++) { const Q = RTS.learnQuestion(sub, lv, rnd, st);
    assert.equal(new Set(Q.choices).size, 4, `단계 ${st} ${sub} ${lv} 보기: ${Q.q}`); assert(Q.ans >= 0 && Q.ans < 4); }
  // 수학 문제 속 수의 크기 평균: 어려울수록 크다(같은 수준, 위·아래 수준 섞기는 빼고)
  const mix = RTS.LEARN_STEP.mix; RTS.LEARN_STEP.mix = 0;
  for (let lv = 0; lv <= 3; lv++) { const avg = st => { let t = 0, n = 0; for (let i = 0; i < 2000; i++) { const Q = RTS.learnQuestion('math', lv, rnd, st), nums = (Q.q.match(/\d+(\.\d+)?/g) || []).map(Number); if (nums.length) { t += nums.reduce((a, b) => a + b, 0) / nums.length; n++; } } return t / n; };
    const a = avg(-1), b = avg(0), c = avg(1); assert(a < b && b < c, `수학 ${lv} 수 크기 ${a.toFixed(1)} < ${b.toFixed(1)} < ${c.toFixed(1)}`); console.log(`수학 수준 ${lv} 문제 속 수 평균: 쉽게 ${a.toFixed(1)} · 기본 ${b.toFixed(1)} · 어렵게 ${c.toFixed(1)}`); }
  RTS.LEARN_STEP.mix = mix;
  // 위 수준 섞임: 단계 1이면 수준 0에서 수준 1 문제(두 자리 덧셈 등)가 나온다
  let up = 0; for (let i = 0; i < 1000; i++) { const Q = RTS.learnQuestion('math', 0, rnd, 1, { calcOnly: true }); if (/\d{2} [+−×]|×|시\?|10이/.test(Q.q)) up++; } assert(up > 150 && up < 600, '위 수준 섞임 ' + up);
  // 부족 수학 미션: 단계가 달라도 답 범위 1~350
  for (const st of [-1, 1]) for (const id of Object.keys(RTS.defs.tribeMissions)) { const d = RTS.defs.tribeMissions[id]; if (!d.quiz) continue;
    for (let lv = d.lv[0]; lv <= d.lv[1]; lv++) for (let i = 0; i < 200; i++) { const k = st * .5, ri = (a, b) => { let u = rnd(); u = k >= 0 ? k + u * (1 - k) : u * (1 + k); return a + Math.min(b - a, Math.floor(u * (b - a + 1))); };
      const [q, ans] = d.quiz({ tick: 0 }, lv, ri); assert(Number.isInteger(ans) && ans >= 1 && ans <= 350, `${id} 단계 ${st} 답 범위 ${q} = ${ans}`); } } }

// 성장 수련(growth.js): 마음 문항 형식, 'mix' 과목 분포, 지문 옵션, 로딩 단계, 계급, 행동 미션 형식
{ for (const it of RTS.LEARN_BANK.mind) assert(it.lv[0] <= it.lv[1] && it.w.length >= 3 && !it.w.includes(it.a) && it.why, '마음 문항 형식: ' + it.q);
  for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 200; i++) { const Q = RTS.learnQuestion('mind', lv, rnd); assert.equal(Q.subject, 'mind'); assert.equal(new Set(Q.choices).size, 4, '마음 보기 ' + Q.q); }
  const cnt = {}; for (let i = 0; i < 2000; i++) { const s = RTS.learnQuestion('mix', 1, rnd).subject; cnt[s] = (cnt[s] || 0) + 1; } assert(Object.keys(cnt).length === 4 && cnt.mind > 250 && cnt.math > 550, 'mix 분포 ' + JSON.stringify(cnt));
  for (let i = 0; i < 300; i++) assert(!RTS.learnQuestion('ko', 1, rnd, 0, { noPassage: true }).passage, '지문 빼기');
  let ps = 0; for (let i = 0; i < 300; i++) if (RTS.learnQuestion('ko', 2, rnd, 0, { passage: 1 }).passage) ps++; assert(ps === 300, '지문 고르기 ' + ps);
  assert.equal(RTS.loadTier(2000).id, 'none'); assert.equal(RTS.loadTier(8000).id, 'flash'); assert.equal(RTS.loadTier(20000).id, 'normal'); assert.equal(RTS.loadTier(60000).id, 'long');
  assert.equal(RTS.loadQuestion(1, 2000, rnd), null); for (let i = 0; i < 100; i++) { const Q = RTS.loadQuestion(1, 8000, rnd); assert(Q.subject === 'math' && !Q.passage, '번개는 수학'); }
  for (let i = 0; i < 100; i++) assert(!RTS.loadQuestion(2, 20000, rnd).passage, '보통은 지문 없음');
  assert.equal(RTS.growthRank(0).name, '견습 지휘관'); assert.equal(RTS.growthRank(60).name, '분대장'); assert.equal(RTS.growthRank(9999).next, null);
  const ids = new Set(); for (const m of RTS.GROWTH.missions) { assert(RTS.GROWTH.cats[m.cat] && m.name && m.how && m.light > 0 && m.line && !ids.has(m.id), '수련 형식 ' + m.id); ids.add(m.id); }
  for (const id of RTS.GROWTH.focus) assert(ids.has(id), '이번 주 목표 id ' + id);
  console.log('성장 수련: 마음 문항', RTS.LEARN_BANK.mind.length, '· 수련', RTS.GROWTH.missions.length, '· mix', JSON.stringify(cnt)); }
console.log('학습 문제 검사 통과', Object.entries(seen).map(([k, v]) => k + ':' + v.size).join(' '));

// 학습 개편(2026-12-16): 사고형 문장제·긴 지문 세트·최근 출제 피하기·복습·숫자판 입력
{ const pk = a => a[Math.floor(rnd() * a.length)]; let nW = 0;
  for (let lv = 0; lv <= 3; lv++) for (const g of RTS.LEARN_WORD[lv]) for (const st of [-1, 0, 1]) for (let i = 0; i < 150; i++) { const o = g.f(RTS.learnRi(rnd, st), pk), tag = `문장제 ${lv}:${g.id}`; nW++;
    assert(o.q && o.why && !/undefined|NaN|\[object/.test(o.q + o.why), tag + ' 문장: ' + o.q + ' / ' + o.why);
    if (typeof o.a === 'number') assert(Number.isInteger(o.a) && o.a > 0, tag + ' 답은 양의 정수: ' + o.q + ' = ' + o.a);
    else assert(typeof o.a === 'string' && o.w.length >= 3 && !o.w.includes(o.a) && new Set(o.w).size === o.w.length, tag + ' 글 답 보기: ' + o.a + ' / ' + o.w); }
  for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 400; i++) { const Q = RTS.learnQuestion('math', lv, rnd, (i % 3) - 1, { word: 1, input: .5 });
    assert.equal(Q.kind, 'word'); assert.equal(new Set(Q.choices).size, 4, '문장제 보기 4개: ' + Q.q + ' ' + Q.choices); assert(Q.ans >= 0 && Q.ans < 4);
    if (Q.num !== undefined) assert.equal(Q.choices[Q.ans], Q.num + Q.unit, '숫자 답과 보기'); }
  const ids = new Set(); for (const T of RTS.LEARN_SETS) { assert(!ids.has(T.id) && ['ko', 'life'].includes(T.sub) && T.lv[0] <= T.lv[1] && T.passage.length >= 80 && T.qs.length >= 2 && T.qs.length <= 4, '지문 세트 형식 ' + T.id); ids.add(T.id);
    for (const x of T.qs) assert(x.q && x.why && x.w.length >= 3 && !x.w.includes(x.a) && new Set(x.w).size === x.w.length, '세트 문제 ' + T.id + ': ' + x.q); }
  for (let lv = 0; lv <= 3; lv++) assert(RTS.LEARN_SETS.filter(x => lv >= x.lv[0] && lv <= x.lv[1]).length >= 4, '수준마다 지문 세트 4개 이상 ' + lv);
  for (let i = 0; i < 200; i++) { const Q = RTS.learnQuestion(i % 2 ? 'ko' : 'life', i % 4, rnd, 0, { set: 1 }); if (!Q.parts) continue; assert(Q.passage && Q.parts.every(p => p.passage === Q.passage && new Set(p.choices).size === 4), '세트 문제 보기'); }
  for (let i = 0; i < 200; i++) assert(!RTS.learnQuestion('ko', 1, rnd, 0, { noPassage: true, set: 1 }).parts, '지문 빼기면 세트도 없음');
  // 최근 출제 피하기: 하나만 빼고 모두 본 문항이면 그 하나가 나온다
  const pool = RTS.LEARN_SETS.filter(x => x.sub === 'ko' && 1 >= x.lv[0] && 1 <= x.lv[1]), keep = pool[2], seenK = pool.filter(x => x !== keep).map(x => 'set:' + x.id);
  for (let i = 0; i < 50; i++) { const Q = RTS.learnQuestion('ko', 1, rnd, 0, { set: 1, seen: seenK }); assert.equal(Q.key, 'set:' + keep.id, '본 세트 피하기'); }
  const wk = RTS.LEARN_WORD[1].map(g => 'w1:' + g.id), last6 = wk.slice(0, 6); for (let i = 0; i < 200; i++) { const Q = RTS.learnQuestion('math', 1, rnd, 0, { word: 1, seen: last6 }); assert(!last6.includes(Q.key), '최근 문장제 틀 피하기 ' + Q.key); }
  // 복습: 틀린 열쇠를 주면(25%로) 그 틀이 다시 나온다(수는 새로)
  let rv = 0; for (let i = 0; i < 400; i++) if (RTS.learnQuestion('math', 1, rnd, 0, { review: ['w1:ceil'] }).key === 'w1:ceil') rv++; assert(rv > 70 && rv < 200, '복습 ' + rv);
  // 관문 기본 비율: 수학 중 문장제 약 60%, 국어·통합교과 중 세트 약 35%
  let w = 0, n = 0, s = 0, m = 0; for (let i = 0; i < 3000; i++) { const Q = RTS.learnQuestion('mix', 1, rnd, 0); if (Q.subject === 'math') { n++; if (Q.kind === 'word') w++; } else if (Q.subject !== 'mind') { m++; if (Q.parts) s++; } }
  assert(w / n > .5 && w / n < .72 && s / m > .25 && s / m < .45, `비율 문장제 ${(w / n).toFixed(2)} 세트 ${(s / m).toFixed(2)}`);
  for (let i = 0; i < 100; i++) assert.notEqual(RTS.loadQuestion(1, 8000, rnd).kind, 'set');
  console.log(`학습 개편: 문장제 틀 ${Object.values(RTS.LEARN_WORD).map(a => a.length).join('/')} (${nW}개 생성 검사), 지문 세트 ${RTS.LEARN_SETS.length}개, 관문 비율 문장제 ${(w / n).toFixed(2)} · 세트 ${(s / m).toFixed(2)}`); }

// ── 학습 성취도(RTS.learnReport) ──
{ const A = require('assert'), D = '2026-12-26', p = {}; for (let i = 0; i < 20; i++) { RTS.learnLogAdd(p, D, 1, 'math', i < 18, 1); RTS.learnLogAdd(p, '2026-12-15', 2, 'ko', i < 9, 1); RTS.learnLogAdd(p, '2026-12-15', 1, 'mind', true, 1); }
  RTS.learnLogAdd(p, '2026-10-01', 3, 'math', true, 1); const r = RTS.learnReport({ log: p.learnLog, lv: 1 }, D);
  A.equal(r.level, 1); A.equal(r.low, false); A.deepEqual(r.today, { ok: 18, n: 20 }); A.deepEqual(r.lvs[1], { ok: 18, n: 20 }, '마음 문항은 수준에 안 넣음'); A.equal(r.all.n, 60, '30일 밖은 뺀다'); A.equal(r.grade.id, 'B'); A.equal(r.advice, 'up'); A.equal(r.trend, 18);
  const e = RTS.learnReport({ stat: { math: { ok: 3, n: 5 } } }, D); A.equal(e.level, null); A.equal(e.grade, null); A.equal(e.total.n, 5); A.equal(RTS.learnReport({ log: { [D]: { '1:math': [2, 20] } }, lv: 1 }, D).low, true); A.equal(RTS.learnReport({ log: { [D]: { '1:math': [2, 20] } }, lv: 1 }, D).advice, 'down');
  for (let i = 0; i < 70; i++) RTS.learnLogAdd(p, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), 1, 'math', true, 1); A.equal(Object.keys(p.learnLog).length, 60);
  for (let i = 0; i < 200; i++) { const Q = RTS.learnQuestion('mix', 1, null, 1); A([1, 2].includes(Q.lv), '낸 문제의 수준'); } console.log('학습 성취도 OK'); }

// ── 오늘의 마음 임무 ──
{ const A = require('assert'), H = RTS.HEART, day = i => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10), ids = new Set(); A.equal(H.all.length, 24);
  for (const m of H.all) { A(!ids.has(m.id) && m.name && m.how && m.ask && RTS.GROWTH.cats[m.cat] && !RTS.GROWTH.missions.find(x => x.id === m.id), m.id); ids.add(m.id); A.equal(RTS.growMission(m.id), m); }
  for (let i = 0; i < 400; i += 24) A.equal(new Set([...Array(24)].map((_, k) => RTS.heartOf(day(i + k)).id)).size >= 20, true); for (let i = 0; i < 400; i++) { A.notEqual(RTS.heartOf(day(i)).cat, RTS.heartOf(day(i + 1)).cat); A.notEqual(RTS.heartOf(day(i)).id, RTS.heartOf(day(i), true).id); }
  A.deepEqual(new Set([...Array(48)].map((_, i) => RTS.heartOf(day(i)).id)).size, 24, '48일 안에 모두 나온다');
  const hd = { [day(0)]: 'a', [day(1)]: 'b' }; A.equal(RTS.heartStat(hd, 2, day(1)).streak, 2); A.equal(RTS.heartStat(hd, 2, day(2)).streak, 2); A.equal(RTS.heartStat(hd, 2, day(3)).streak, 0); A.equal(RTS.heartStat(hd, 3, day(1)).medal[1], '따뜻한 손'); console.log('마음 임무 OK'); }
