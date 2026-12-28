// 구조 규칙(docs/구조.md): 지금 소스가 규칙을 지키는지, 그리고 검사가 어긴 곳을 실제로 잡는지
const assert = require('assert'), T = require('../tools/structure.js'), { files, order, base } = T.read();
assert.deepEqual(T.check(files, order, base), [], '구조 규칙을 어긴 곳(고치는 법은 docs/구조.md)');
// 일부러 어긴 파일을 하나 넣으면 그 이유로 걸려야 한다
const bad = (name, src, want, ord) => { const L = T.check(Object.assign({}, files, { [name]: src }), ord || order.concat(order.includes(name) ? [] : name), base); assert(L.some(x => x.includes(want)), `${want}: ${L.join(' / ') || '안 걸림'}`); };
bad('engine/new', 'RTS.newRule = G => Math.random();', 'Math.random');
bad('engine/new', 'RTS.newRule = () => document.title;', '화면 기능 document');
bad('engine/new', 'RTS.newRule = () => noSuchName + 1;', '선언하지 않은 이름 noSuchName');
bad('engine/new', 'RTS.damage = () => 0;', 'RTS.damage');
bad('engine/new', 'RTS.newRule = 1;', '순서에 없다', order);
bad('data/season9', 'RTS.S9 = {};', 'data/에는 새 파일');
bad('story/s9/lines', 'RTS.S9L = { a: () => 1 };', '대사 파일에 함수');
bad('engine/new', '//' + 'x'.repeat(T.LIMIT * 1024 + 10), '파일을 나눈다');
bad('ui/app/new', "RTS.uiPart('new', UI => { UI.noSuch(); return {}; });", 'UI.noSuch');
bad('ui/app/new', "RTS.uiPart('new', UI => { return {}; });", '붙이지 않는다');
{ const n = files['ui/app/net'], i = n.lastIndexOf('return {'); bad('ui/app/net', n.slice(0, i) + n.slice(i).replace(/\besc\b/, 'esc9'), '부품 net에 esc가 없다'); }
// 예외 목록은 줄어들기만 한다: 지금보다 넉넉하게 남아 있으면 알린다
assert.deepEqual(T.shrink(files, base), base, '예외가 줄었다 → node tools/structure.js --update');
console.log('구조 검사 통과: 파일', Object.keys(files).length, '· 큰 파일 예외', Object.keys(base.size).length, '· 겹침 예외', Object.keys(base.over).length);
