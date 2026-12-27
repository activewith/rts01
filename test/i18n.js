// 영어판: 빠진 번역·쓰지 않는 번역 없음, 자리표가 맞음, 영어 묶음이 돌아가고 한국어와 계산이 같음, 학습 문항에 한글 없음(보기 4개·겹침 없음)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), I = require('../tools/i18n.js'), R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const order = eval(rd('build.js').match(/order = (\[[^\]]+\])/)[1]), dict = JSON.parse(rd('src/i18n/en.json')), T = I.make(dict), en = {};
for (const f of order) { en[f] = I.js(rd(`src/${f}.js`), f, T); new vm.Script(en[f], { filename: f + '(en)' }); } I.html(rd('src/index.template.html'), T);
assert.deepEqual(T.missing, [], '빠진 번역'); assert.deepEqual(Object.keys(dict).filter(k => !T.used.has(k)), [], '쓰지 않는 번역');
for (const [k, v] of Object.entries(dict)) { const n = s => (s.match(/\{\d+\}/g) || []); const a = new Set(n(k)); assert(n(v).every(x => a.has(x)), '없는 자리표: ' + k); if (!k.startsWith('/')) assert(!I.KO.test(v), '번역에 한글: ' + k); }
en['data/learn2'] += '\n' + rd('src/i18n/learn_en.js');
const load = lang => { const c = vm.createContext({ console }); vm.runInContext(`globalThis.RTS = { LANG: '${lang}' }`, c); for (const f of order.filter(f => !f.startsWith('ui/'))) vm.runInContext(lang === 'en' ? en[f] : rd(`src/${f}.js`), c); return c.RTS; };
const K = load('ko'), E = load('en');
for (const id of ['p1', 'i3', 'd1', 's2_3', 's3_2'].filter(id => K.campDef(id))) { const h = [K, E].map(X => { const G = X.createGame(X.campGameOpts(id, 'normal', 5, X.defaultSettings(), undefined, {})); for (let i = 0; i < 800; i++) X.step(G); return X.stateHash(G); }); assert.equal(h[0], h[1], id + ' 두 언어 계산이 같다'); }
let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (const sub of ['math', 'ko', 'life', 'mind']) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 250; i++) { const Q = E.learnQuestion(sub, lv, rnd); for (const P of Q.parts || [Q]) { assert.equal(new Set(P.choices).size, 4, '보기 4개: ' + P.q + P.choices); assert(!I.KO.test(JSON.stringify(P)), '한글이 남음: ' + JSON.stringify(P)); assert(!/undefined|\{\d\}/.test(JSON.stringify(P)), P.q); } }
console.log('영어판 통과: 조각', T.list.length);
