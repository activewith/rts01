// 영어판 만들기(2026-12): 한국어 소스를 그대로 두고, 빌드할 때 문자열만 영어로 바꾼 묶음을 만든다.
// 번역표는 src/i18n/en.json = { "한국어 조각": "영어 조각" }. 조각은 문자열·템플릿을 HTML 태그로 나눈 글 하나이고, 끼워 넣는 값은 {0}, {1}…로 쓴다(순서를 바꿔도 된다).
// 같은 한국어를 파일마다 다르게 옮길 때는 "파일이름#조각"(예: "ui/app#판"), 같은 파일 안 자리마다 다를 때는 "파일이름#조각#n"(그 파일에서 n번째, 0부터).
// 빠진 번역 보기: node tools/i18n.js
const acorn = require('./vendor/acorn.js'), KO = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const PH = /\uE000(\d+)\uE001/g;
// 한 문자열(자리표 포함)을 [그대로, 조각, 그대로 …]로 나눈다
function split(s) { const out = []; let last = 0; const re = /<[^<>]*>/g; let m;
  const text = t => { const a = t.match(/^\s*/)[0], b = t.slice(a.length).match(/\s*$/)[0]; const core = t.slice(a.length, t.length - b.length); if (KO.test(core)) { out.push([0, a], [1, core], [0, b]); } else out.push([0, t]); };
  while ((m = re.exec(s))) { if (!/^<\/?[a-zA-Z]/.test(m[0])) continue; text(s.slice(last, m.index)); const tag = m[0]; let p = 0, a; const ar = /="([^"]*)"/g;
    while ((a = ar.exec(tag))) if (KO.test(a[1])) { out.push([0, tag.slice(p, a.index + 2)], [1, a[1]]); p = a.index + 2 + a[1].length; }
    out.push([0, tag.slice(p)]); last = m.index + tag.length; }
  text(s.slice(last)); return out; }
const local = seg => { const ids = []; return { key: seg.replace(PH, (_, n) => '{' + (ids.push(+n) - 1) + '}'), ids }; };
function make(dict) { const count = {}; const T = { missing: [], used: new Set(), list: [] };
  T.seg = (file, seg, info) => { const { key, ids } = local(seg), c = file + '#' + key, n = count[c] = (count[c] || 0) + 1; let k = [c + '#' + (n - 1), c, key].find(x => dict[x] != null);
    T.list.push({ file, key, n: n - 1, info, ids }); if (k == null) { T.missing.push(file + ': ' + key); return seg; } T.used.add(k);
    return dict[k].replace(/\{(\d+)\}/g, (o, i) => ids[i] == null ? o : '\uE000' + ids[i] + '\uE001'); };
  T.str = (file, s, info) => split(s).map(([f, t]) => f ? T.seg(file, t, info) : t).join('');
  return T; }
const esc = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
function js(src, file, T) { src = src.replace(/[ \t]*\/\/ en:skip[\s\S]*?\/\/ en:end[^\n]*\n/g, ''); /* 영어판에서 빼는 부분 */ const ast = acorn.parse(src, { ecmaVersion: 'latest' });
  const kids = n => { const r = []; for (const k in n) { const v = n[k]; if (!v || typeof v !== 'object' || k === 'regex') continue; if (Array.isArray(v)) { for (const x of v) if (x && x.type) r.push(x); } else if (v.type) r.push(v); } return r.sort((a, b) => a.start - b.start); };
  const has = n => KO.test(src.slice(n.start, n.end));
  const gen = n => { if (!has(n)) return src.slice(n.start, n.end);
    const ctx = () => src.slice(Math.max(0, n.start - 45), Math.min(src.length, n.end + 30)).replace(/\s+/g, ' ');
    if (n.type === 'Literal') { if (n.regex) return T.seg(file, n.raw, { ctx }); return typeof n.value === 'string' && KO.test(n.value) ? JSON.stringify(T.str(file, n.value, { ctx })) : n.raw; }
    if (n.type === 'TemplateLiteral') { const ex = n.expressions.map(gen), q = n.quasis.map(x => x.value.cooked), raw = q.map((x, i) => x + (i < ex.length ? '\uE000' + i + '\uE001' : '')).join('');
      const t = KO.test(q.join('')) ? T.str(file, raw, { ctx, ex: n.expressions.map(e => src.slice(e.start, e.end)) }) : raw;
      return '`' + t.split(/(\uE000\d+\uE001)/).map(p => { const m = p.match(/^\uE000(\d+)\uE001$/); return m ? '${' + ex[m[1]] + '}' : esc(p); }).join('') + '`'; }
    let out = '', p = n.start; const seen = []; for (const k of kids(n)) { if (k.start < p || seen.includes(k.start)) continue; out += src.slice(p, k.start) + gen(k); p = k.end; } return out + src.slice(p, n.end); };
  return gen(ast) + (src.length > ast.end ? src.slice(ast.end) : ''); }
// HTML 틀: <style>과 주석은 두고 글만
function html(src, T) { return src.split(/(<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<script[\s\S]*?<\/script>)/).map(p => /^<(style|script|!--)/.test(p) ? p : T.str('index', p, { ctx: () => '' })).join(''); }
module.exports = { make, js, html, KO };
// node tools/i18n.js → 빠진 번역과 쓰지 않는 번역 보기 · node tools/i18n.js --ctx <글> → 그 조각이 나오는 자리와 번호
if (require.main === module) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
  const dict = JSON.parse(rd('src/i18n/en.json')), T = make(dict), order = eval(rd('build.js').match(/order = (\[[^\]]+\])/)[1]);
  for (const f of order) js(rd('src/' + f + '.js'), f, T); html(rd('src/index.template.html'), T);
  if (process.argv[2] === '--ctx') { for (const x of T.list) if (process.argv.slice(3).includes(x.key)) console.log(`${x.file}#${x.key}#${x.n}  ${x.info.ctx()}`); }
  else { const un = Object.keys(dict).filter(k => !T.used.has(k)); console.log(`조각 ${T.list.length} · 빠짐 ${T.missing.length} · 안 씀 ${un.length}`); T.missing.forEach(x => console.log('빠짐', x)); un.forEach(x => console.log('안 씀', x)); process.exitCode = T.missing.length ? 1 : 0; } }
