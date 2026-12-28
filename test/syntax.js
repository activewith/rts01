// 모든 소스의 문법 검사(화면 파일은 다른 검사가 읽지 않는다). node test/syntax.js
const fs = require('fs'), path = require('path'), vm = require('vm'), S = path.join(__dirname, '../src'); let n = 0;
const go = (p, rel) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name), r = rel + e.name; if (e.isDirectory()) go(q, r + '/'); else if (e.name.endsWith('.js')) { new vm.Script(fs.readFileSync(q, 'utf8'), { filename: r }); n++; } } }; go(S, '');
console.log('문법 검사 OK', n + '개');
