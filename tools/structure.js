// 구조 검사(docs/구조.md의 규칙을 기계로 확인한다). node tools/structure.js → 어긴 곳 보기 · --update → 예외 목록을 지금 상태로 줄인다(늘리지는 않는다)
// 예외 목록(structure-baseline.json): 규칙이 생기기 전부터 있던 것. 새로 더하지 않고 줄여 나간다.
const fs = require('fs'), path = require('path'), acorn = require('./vendor/acorn.js'), R = path.join(__dirname, '..'), BASE = path.join(__dirname, 'structure-baseline.json');
const LIMIT = 60; // 파일 하나의 크기 한도(KB)
const DOM = new Set(['document', 'window', 'localStorage', 'sessionStorage', 'navigator', 'location']);
const JSG = 'globalThis undefined NaN Infinity Object Array String Number Boolean Math JSON Date RegExp Map Set WeakMap WeakSet Symbol Promise Error TypeError Proxy Reflect Intl isNaN isFinite parseInt parseFloat encodeURIComponent decodeURIComponent console arguments Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array Float32Array Float64Array ArrayBuffer DataView BigInt structuredClone RTS';
const WEBG = 'performance setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame fetch crypto addEventListener removeEventListener dispatchEvent AbortController AbortSignal Blob File FileReader URL URLSearchParams Image Audio Path2D ImageData OffscreenCanvas createImageBitmap indexedDB history screen matchMedia devicePixelRatio innerWidth innerHeight ResizeObserver PerformanceObserver SpeechSynthesisUtterance speechSynthesis MediaStream TextEncoder TextDecoder atob btoa getComputedStyle CompressionStream DecompressionStream Response queueMicrotask alert confirm prompt escape unescape Event CustomEvent Element HTMLElement Peer DOMMatrix';
const KNOWN = new Set((JSG + ' ' + WEBG).split(' ').concat([...DOM])), CORE = new Set(JSG.split(' '));
const kb = s => Buffer.byteLength(s) / 1024;
// 나무를 돌며 fn(마디, 부모, 부모에서의 자리)
function walk(n, fn, p, key) { fn(n, p, key); for (const k in n) { const v = n[k]; if (!v || typeof v !== 'object') continue; if (Array.isArray(v)) { for (const x of v) if (x && x.type) walk(x, fn, n, k); } else if (v.type) walk(v, fn, n, k); } }
function names(pat, out) { if (!pat) return; const t = pat.type; if (t === 'Identifier') out.add(pat.name); else if (t === 'ObjectPattern') pat.properties.forEach(q => names(q.value || q.argument, out)); else if (t === 'ArrayPattern') pat.elements.forEach(q => names(q, out)); else if (t === 'AssignmentPattern') names(pat.left, out); else if (t === 'RestElement') names(pat.argument, out); }
// 파일 하나에서 뽑는 것: 선언한 이름, 쓴 이름, RTS.x에 넣은 이름, UI.x로 쓴 이름, UI에서 꺼낸 이름, 부품이 내보낸 이름, 함수가 있는지
function scan(src) { const ast = acorn.parse(src, { ecmaVersion: 'latest' }), S = { decl: new Set(), use: new Set(), rts: new Set(), ui: new Set(), take: new Set(), give: new Set(), parts: [], uses: {}, uiObj: null, rand: false, fn: false, top: new Set() };
  for (const n of ast.body) { if (n.type === 'VariableDeclaration') n.declarations.forEach(d => names(d.id, S.top)); else if (n.type === 'FunctionDeclaration') S.top.add(n.id.name); }
  const isUI = n => n && n.type === 'Identifier' && n.name === 'UI', call = (n, m) => n && n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'RTS' && n.callee.property.name === m;
  const keys = o => o.properties.map(q => q.key && (q.key.name || q.key.value));
  walk(ast, (n, p, k) => { const t = n.type;
    if (t === 'VariableDeclarator') { names(n.id, S.decl); if (isUI(n.init) && n.id.type === 'ObjectPattern') keys(n.id).forEach(x => S.take.add(x)); if (isUI(n.id) && n.init && n.init.type === 'ObjectExpression') S.uiObj = new Set(keys(n.init)); if (call(n.init, 'usePart') && n.id.type === 'ObjectPattern') S.uses[n.init.arguments[1].value] = keys(n.id); }
    if (/Function/.test(t)) { S.fn = true; if (n.id) S.decl.add(n.id.name); n.params.forEach(q => names(q, S.decl)); }
    if (t === 'ClassDeclaration') S.decl.add(n.id.name); if (t === 'CatchClause') names(n.param, S.decl);
    if (t === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && n.left.object.name === 'RTS') S.rts.add(n.left.property.name);
    if (t === 'MemberExpression' && !n.computed && isUI(n.object)) S.ui.add(n.property.name);
    if (t === 'MemberExpression' && !n.computed && ((n.object.name === 'Math' && n.property.name === 'random') || (/^(Date|performance)$/.test(n.object.name || '') && n.property.name === 'now'))) S.rand = true;
    if (call(n, 'uiPart')) { S.parts.push(n.arguments[0].value); const b = n.arguments[1].body.body, r = b && b[b.length - 1]; if (r && r.type === 'ReturnStatement') keys(r.argument).forEach(x => S.give.add(x)); }
    if (t === 'Identifier' && !(p && ((p.type === 'MemberExpression' && k === 'property' && !p.computed) || (p.type === 'Property' && k === 'key' && !p.computed && !p.shorthand) || /^(LabeledStatement|BreakStatement|ContinueStatement|MethodDefinition)$/.test(p.type)))) S.use.add(n.name); });
  return S; }
// files: { 'engine/core': 소스 … }, order: 묶는 순서, base: 예외 목록 → 어긴 곳(글) 배열
function check(files, order, base) { const out = [], S = {}, by = {}; for (const f of Object.keys(files)) S[f] = scan(files[f]);
  const top = new Set(); for (const f in S) S[f].top.forEach(x => top.add(x)); // 한 묶음으로 합쳐지므로 파일 맨 바깥 이름은 서로 보인다
  for (const f of Object.keys(files)) { if (!order.includes(f)) out.push(`${f}: build.js 순서에 없다`); const s = S[f], dir = f.split('/')[0], size = kb(files[f]), max = base.size[f] || LIMIT;
    if (size > max) out.push(`${f}: ${Math.ceil(size)}KB, 한도 ${max}KB → 파일을 나눈다`);
    if (!['engine', 'data', 'story', 'ui'].includes(dir)) out.push(`${f}: 정해진 폴더가 아니다`);
    if (dir === 'data' && !base.data.includes(f)) out.push(`${f}: data/에는 새 파일을 넣지 않는다 → 이야기·미션은 story/<시즌>/, 공용은 기존 파일`);
    if (dir !== 'ui') for (const x of s.use) if (DOM.has(x) && !s.decl.has(x)) out.push(`${f}: 화면 기능 ${x} 사용`);
    if ((dir === 'engine' || dir === 'story') && s.rand) out.push(`${f}: Math.random·시계 사용 → 두 기기 계산이 어긋난다. RTS.rand(G)·G.tick을 쓴다`);
    if (dir === 'story' && /(^|\/)lines$/.test(f) && s.fn) out.push(`${f}: 대사 파일에 함수가 있다 → 규칙은 missions에`);
    for (const x of s.use) if (!s.decl.has(x) && !top.has(x) && !(dir === 'ui' ? KNOWN : CORE).has(x) && !(DOM.has(x))) out.push(`${f}: 선언하지 않은 이름 ${x}`);
    for (const x of s.rts) (by[x] = by[x] || []).push(f); }
  for (const f of order) if (!(f in files)) out.push(`${f}: build.js 순서에 있지만 파일이 없다`);
  for (const [x, L] of Object.entries(by)) if (L.length > 1) for (const f of L) if (!(base.over[x] || []).includes(f)) out.push(`RTS.${x}: ${L.join(', ')}에서 겹쳐 정한다 → 한 파일에서만 정한다`);
  // 화면 부품: 꺼내 쓰는 이름이 창구(UI)에 있는지, 만든 부품을 붙였는지
  const app = S['ui/app']; if (app && app.uiObj) { const all = new Set(app.uiObj), parts = Object.keys(files).filter(f => /^ui\/app\//.test(f)); for (const f of parts) S[f].give.forEach(x => all.add(x));
    const seen = new Set(), used = new Set(app.ui);
    for (const f of parts) { const s = S[f], n = f.split('/').pop(); if (s.parts.join() !== n) out.push(`${f}: 부품 이름은 파일 이름과 같게 한다`); if (!app.uses[n]) out.push(`${f}: app.js가 붙이지 않는다(usePart)`);
      for (const x of [...s.take, ...s.ui]) { used.add(x); if (!all.has(x)) out.push(`${f}: UI.${x}가 없다`); } for (const x of s.give) { if (seen.has(x) || app.uiObj.has(x)) out.push(`${f}: UI.${x} 이름이 겹친다`); seen.add(x); } }
    for (const x of app.ui) if (!all.has(x)) out.push(`ui/app: UI.${x}가 없다`);
    for (const [n, L] of Object.entries(app.uses)) { const s = S['ui/app/' + n]; if (!s) { out.push(`ui/app: 부품 ${n}이 없다`); continue; } for (const x of L) if (!s.give.has(x)) out.push(`ui/app: 부품 ${n}에 ${x}가 없다`); }
    for (const x of app.uiObj) if (!used.has(x)) out.push(`ui/app: UI.${x}를 쓰는 부품이 없다 → 뺀다`); }
  return [...new Set(out)]; }
function read() { const files = {}, dir = (d, p) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === 'i18n') continue; if (e.isDirectory()) dir(path.join(d, e.name), p + e.name + '/'); else if (e.name.endsWith('.js')) files[p + e.name.slice(0, -3)] = fs.readFileSync(path.join(d, e.name), 'utf8'); } }; dir(path.join(R, 'src'), '');
  return { files, order: eval(fs.readFileSync(path.join(R, 'build.js'), 'utf8').match(/order = (\[[^\]]+\])/)[1]), base: JSON.parse(fs.readFileSync(BASE, 'utf8')) }; }
// 예외 목록 줄이기: 한도 안으로 들어온 파일, 없어진 겹침·파일은 빼고, 작아진 파일은 한도를 낮춘다(5KB 단위)
function shrink(files, base) { const S = {}, by = {}; for (const f in files) for (const x of scan(files[f]).rts) (by[x] = by[x] || []).push(f);
  const size = {}, over = {}; for (const f in base.size) if (files[f] && kb(files[f]) > LIMIT) size[f] = Math.min(base.size[f], Math.ceil(kb(files[f]) / 5) * 5);
  for (const x in base.over) { const L = base.over[x].filter(f => (by[x] || []).includes(f)); if (L.length > 1) over[x] = L; } return { size, over, data: base.data.filter(f => files[f]) }; }
module.exports = { check, read, scan, shrink, LIMIT };
if (require.main === module) { const { files, order, base } = read(); if (process.argv[2] === '--update') { fs.writeFileSync(BASE, JSON.stringify(shrink(files, base), null, 1) + '\n'); console.log('예외 목록을 줄였다'); }
  const bad = check(files, order, read().base), b = read().base; bad.forEach(x => console.log('✗', x)); console.log(`구조 검사: 어긴 곳 ${bad.length} · 남은 예외: 큰 파일 ${Object.keys(b.size).length} · 겹쳐 정한 함수 ${Object.keys(b.over).length}`); process.exitCode = bad.length ? 1 : 0; }
