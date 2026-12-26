// 모든 소스의 문법 검사(화면 파일은 다른 검사가 읽지 않는다). node test/syntax.js
const fs = require('fs'), path = require('path'), vm = require('vm'), S = path.join(__dirname, '../src'); let n = 0;
for (const d of fs.readdirSync(S)) { const p = path.join(S, d); if (!fs.statSync(p).isDirectory()) continue; for (const f of fs.readdirSync(p)) if (f.endsWith('.js')) { new vm.Script(fs.readFileSync(path.join(p, f), 'utf8'), { filename: `${d}/${f}` }); n++; } }
console.log('문법 검사 OK', n + '개');
