// 도전 단계·별: 단계 계산, 적 등급·배율, 동료 등급, 별 조건, 기록 유지, 둘이 하기 동일. node test/chal.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const order = fs.readFileSync(path.join(__dirname, '../build.js'), 'utf8').match(/order = \[([^\]]+)\]/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1)).filter(f => !f.startsWith('ui/'));
for (const f of order) (0, eval)(fs.readFileSync(path.join(__dirname, `../src/${f}.js`), 'utf8'));
const mk = (id, lv, chal, mode) => RTS.createGame(RTS.campGameOpts(id, lv, 7, {}, {}, Object.assign({ chal }, mode)));
assert.equal(RTS.chalOf({}), 0); assert.equal(RTS.chalOf({ done: Object.fromEntries([...Array(30)].map((_, i) => ['m' + i, {}])) }), 2, '처음은 최대 2'); assert.equal(RTS.chalOf({ chal: 99 }), 6); assert.equal(RTS.chalAfter({ chal: 6 }, true), 6); assert.equal(RTS.chalAfter({ chal: -2 }, false), -2); assert.equal(RTS.chalAfter({ chal: 1 }, false), 0);
{ const a = mk('p3', 'normal', 0), b = mk('p3', 'normal', 6), f = RTS.camp.foe(a); assert.equal(a.teams[f].ai, 'easy'); assert.equal(a.teams[f].boost, 1); assert.equal(b.teams[f].ai, 'hard'); assert(b.teams[f].inc > a.teams[f].inc); assert(RTS.camp.n(b, 10) > RTS.camp.n(a, 10)); assert.equal(RTS.deserialize(RTS.serialize(b)).camp.chal, 6); }
for (const [lv, c, ai] of [['easy', 0, 'easy'], ['normal', 0, 'easy'], ['hard', 0, 'normal'], ['easy', -1, 'normal'], ['normal', 6, 'easy']]) assert.equal(mk('d3', lv, c).teams[1].ai, ai, `동료 ${lv} ${c}`);
assert.equal(mk('tut1', 'easy', 6).camp.chal, 0, '튜토리얼은 그대로');
{ const o = RTS.campGameOpts('d3', 'normal', 5, {}, {}, { duo: true, chal: 4 }), a = RTS.createGame(JSON.parse(JSON.stringify(o))), b = RTS.createGame(o); for (let i = 0; i < 600; i++) { RTS.step ? RTS.step(a) : RTS.tick(a); RTS.step ? RTS.step(b) : RTS.tick(b); } assert.equal(RTS.stateHash(a), RTS.stateHash(b)); }
{ const G = mk('p3', 'normal', 3); G.camp.result = { win: true }; Object.assign(G.teams[0].stats, { kills: 10, lost: 5 }); assert.equal(RTS.campStars(G), 7); G.teams[0].stats.lost = 6; assert.equal(RTS.campStars(G), 3); G.camp.chal = 2; assert.equal(RTS.campStars(G), 1); G.camp.level = 'hard'; assert.equal(RTS.campStars(G), 3); G.camp.result.win = false; assert.equal(RTS.campStars(G), 0); }
{ const p = { done: {} }; RTS.campRecord(p, 'p1', 'normal', 100, false, 3); RTS.campRecord(p, 'p1', 'normal', 90, false, 5); assert.equal(p.done.p1.st, 7, '별은 합쳐진다'); assert.equal(RTS.starN(7), 3); }
for (const M of RTS.campAll()) for (const c of [-2, 6]) for (const lv of RTS.campLevels(M)) { const G = mk(M.id, lv, c); for (let i = 0; i < 60; i++) (RTS.step || RTS.tick)(G); assert(!G.over, M.id); }
console.log('도전 단계 OK');
