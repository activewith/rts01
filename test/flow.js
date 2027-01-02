// 이야기 순서: 시즌 1 → 광맥 깨기 → 시즌 2 → 빛의 원정(포자군락) → 시즌 3. 특별 작전은 건너뛸 수 없고, 이미 다음 시즌을 시작한 기록은 잠기지 않는다. node test/flow.js
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const f of ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'engine/special', 'engine/brk', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23', 'data/season3', 'data/s3fac', 'data/s3end']) (0, eval)(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }, S = done => RTS.campStatus({ done }), D = (...a) => Object.fromEntries(a.map(k => [k, { best: 1 }]));
const brk = { ch: { b1: { stars: ['clear'] }, b2: { stars: ['clear'] }, b3: { stars: ['clear'] } } }, last = RTS.SP.CHAPTERS.swarm[2].id, exp = { ch: { [last]: { medals: ['clear'] } } };
// 시즌 1 → 2
ok(!S({}).s2.need && !S({}).open('s2_0'), '처음에는 시즌 2가 없음');
let p = { done: D('h3') }; ok(S(p.done).s2.need && !S(p.done).s2.open, '최종장 → 광맥 깨기 차례');
ok(!RTS.flowSync(p, null, null) && !RTS.flowSync(p, { ch: { b1: { stars: ['clear'] } } }, null), '한 장만으로는 안 됨');
ok(RTS.flowSync(p, brk, null) && p.done.sp_brk && S(p.done).open('s2_0') && !S(p.done).open('s2_1'), '조각을 찾으면 시즌 2 프롤로그');
ok(!RTS.flowSync(p, brk, null), '두 번 적지 않음');
p = { done: {} }; ok(!RTS.flowSync(p, brk, exp) && !Object.keys(p.done).length, '최종장 전에 깬 특별 작전 기록은 최종장을 깬 뒤에 인정');
ok(S(D('h3', 's2_0')).open('s2_1'), '프롤로그를 이미 깬 기기는 잠기지 않음');
// 시즌 2 → 3
{ const q = { done: D('h3', 'sp_brk', 's2_0', 's2c_5') }, N = (a, b) => RTS.fistNeed(q, a, b); ok(N(null, null), '시즌 2 끝 → 빛의 주먹 먼저'); ok(!RTS.fistNeed({ done: {} }, null, null), '시즌 2를 안 깼으면 아직'); ok(!N(exp, null), '원정을 이미 깬 기록은 묻지 않음'); ok(!N(null, { skip: 1 }), '3D를 못 쓰는 기기는 건너뜀');
  ok(!RTS.flowSync(q, null, null, { open: 2 }) && RTS.flowSync(q, null, null, { open: 2, end: 1 }) && q.done.sp_fist && !N(null, null), '세 장을 깨면 원정으로'); ok(!RTS.fistNeed({ done: D('s2c_5', 's3_0') }, null, null), '시즌 3을 시작한 기기는 잠기지 않음'); }
const s2all = D('h3', 'sp_brk', 's2_0', 's2c_5'); ok(S(s2all).s3.open && !S(s2all).open('s3_0'), '시즌 2 끝 → 원정이 남음');
p = { done: Object.assign({}, s2all) }; ok(RTS.flowSync(p, brk, exp) && S(p.done).open('s3_0'), '기억의 열쇠 → 시즌 3 프롤로그');
ok(S(Object.assign(D('s3_0'), s2all)).open('s3_1'), '시즌 3을 이미 시작한 기기는 잠기지 않음');
ok(RTS.SP.CHAPTERS.swarm[2].clue === 'key' && RTS.BK.CHAPTERS.pioneers[2].clue, '단서가 마지막 장에 있음');
console.log(`이야기 순서 검사 통과 (${n}개)`);
