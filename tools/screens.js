// 화면 비교(구조를 바꾼 뒤 화면이 그대로인지): 크롬으로 두 판을 열어 같은 단추를 차례로 눌러 보고 글·단추·오류를 비교한다.
//   node tools/screens.js <예전 폴더> <새 폴더>   (폴더마다 index.html이 있어야 한다. 예전 폴더: git worktree add /tmp/old main)
//   첫 화면의 보통 상태·개발자 상태(모든 미션 열림)에서 단추를 두 번까지 이어 누른 길을 모두 간다. 시계·난수를 고정하고, 서버는 worker/rts01-sync.js를 가짜 D1로 돌린다(인터넷 안 씀).
//   playwright와 크롬이 있어야 한다(CHROME=크롬 경로). test/*.js에는 넣지 않는다(오래 걸린다).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process'); process.removeAllListeners('warning');
let PW; try { PW = require('playwright'); } catch (e) { PW = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const [OLD, NEW] = process.argv.slice(2).map(p => path.resolve(p)), HOST = 'https://rts01.activewith.net', T0 = Date.parse('2026-12-27T05:00:00Z'), PWD = 'secret-77', MAXP = +process.env.MAXP || 400;
Date.now = () => T0; // 서버 쪽 시계도 고정
let srvN = 0;
async function server(root) { const { DatabaseSync } = require('node:sqlite'), sq = new DatabaseSync(':memory:');
  const stmt = (sql, a = []) => ({ bind: (...b) => stmt(sql, b), first: async () => sq.prepare(sql).get(...a) || null, all: async () => ({ results: sq.prepare(sql).all(...a) }), run: async () => ({ meta: { changes: sq.prepare(sql).run(...a).changes } }) });
  const env = { DB: { prepare: s => stmt(s), batch: async L => { for (const s of L) await s.run(); } }, ADMIN_PW: PWD }, W = await import('file://' + path.join(root, 'worker/rts01-sync.js') + '?n=' + (++srvN)); // 서버 코드는 표를 한 번만 만들므로 방문마다 새로 불러온다
  return async (url, method, body) => { const r = await W.default.fetch(new Request(url, { method, body: method === 'POST' ? body : undefined, headers: { Origin: HOST, 'content-type': 'application/json' } }), env); return { status: r.status, body: await r.text(), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } }; }; }
// 손으로 돌리는 시계: 타이머·화면 프레임은 __run(ms)를 부를 때만 간다. 시각은 읽을 때마다 조금씩 흐른다(시간을 재는 반복이 끝나게)
const seedRandom = t0 => { let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; try { Object.defineProperty(navigator, 'share', { value: undefined }); } catch (e) {}
  let now = 0, id = 1, q = []; const RD = Date, add = (f, ms, every, a) => { q.push({ id: ++id, at: now + Math.max(1, +ms || 0), f, every, a }); return id; }, del = x => { q = q.filter(t => t.id !== x); };
  performance.now = () => (now += .002); window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(t0 + now); } static now() { return Math.floor(t0 + now); } };
  window.setTimeout = (f, ms, ...a) => add(f, ms, 0, a); window.setInterval = (f, ms, ...a) => add(f, ms, Math.max(1, +ms || 0), a); window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = del;
  window.requestAnimationFrame = f => { const x = add(() => f(now), 100, 0, []); return x; }; // 10fps로 그린다(느린 가상 화면에서 빨리 돌게)
  window.__run = ms => { const end = now + ms; for (;;) { const t = q.filter(x => x.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!t) break; now = Math.max(now, t.at); if (t.every) t.at = now + t.every; else del(t.id); if (typeof t.f === 'function') try { t.f(...t.a); } catch (e) { (window.__E = window.__E || []).push(String(e.message)); } } now = Math.max(now, end); }; };
// 지금 보이는 단추(누를 수 있는 것)와 화면 글
const look = () => { const vis = e => { if (e.disabled) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') return false; const x = r.x + r.width / 2, y = r.y + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true; const t = document.elementFromPoint(x, y); return !t || e.contains(t) || t.contains(e); };
  const root = document.querySelector('.k-game'), B = [...root.querySelectorAll('button, summary')].filter(vis); window.__B = B;
  const norm = s => s.replace(/[0-9a-f]{7}(?=\b)/g, '#').replace(/\s+/g, ' ').trim();
  const shown = [...root.children].filter(e => !e.hidden).map(e => (e.id || e.className) + ':' + norm(e.innerText || '')).join('\n');
  return { shown, b: B.map(e => (e.id || e.className || e.tagName) + '|' + norm(e.innerText || '').slice(0, 40)), vals: [...root.querySelectorAll('input, select')].filter(vis).map(e => (e.id || e.type) + '=' + (e.type === 'checkbox' ? e.checked : e.value)).join() }; };
async function visit(ctxOf, mode, clicks) { const { ctx, call, root } = await ctxOf(), page = await ctx.newPage(), errs = []; let fly = 0; const DONE = r => /workers\.dev/.test(r.url()) && fly--;
  page.on('request', r => { if (/workers\.dev/.test(r.url())) fly++; }); page.on('requestfinished', DONE); page.on('requestfailed', DONE);
  page.on('pageerror', e => errs.push(String(e.message).split('\n')[0])); page.on('dialog', d => d.accept().catch(() => {}));
  await page.route('**/*', async rt => { const q = rt.request(), u = new URL(q.url()); try {
    if (u.origin === HOST) { const f = path.join(root, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); return fs.existsSync(f) ? await rt.fulfill({ path: f }) : await rt.fulfill({ status: 404, body: '' }); }
    if (/workers\.dev$/.test(u.host)) { if (q.method() === 'OPTIONS') return await rt.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }); return await rt.fulfill(await call(q.url(), q.method(), q.postData())); }
    await rt.abort(); } catch (e) { rt.abort().catch(() => {}); } });
  await page.addInitScript(seedRandom, T0); page.setDefaultTimeout(20000);
  const out = []; const run = async ms => { await page.evaluate(m => window.__run(m), ms); for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 15)); if (fly <= 0) break; } await page.evaluate(() => new Promise(r => Promise.resolve().then(r))); await page.evaluate(() => window.__run(50)); };
  try { await page.goto(HOST + '/', { waitUntil: 'commit' }); await page.evaluate(() => new Promise(r => { if (document.readyState === 'complete') r(); else addEventListener('load', r); })); await run(700);
    if (mode === 'dev') { await page.evaluate(() => document.querySelector('#h-dev').click()); await page.fill('.k-devbox input', PWD); await page.evaluate(() => document.querySelector('.k-devbox [data-d="ok"]').click()); for (let i = 0; i < 60 && await page.evaluate(() => !document.querySelector('#h-svc')); i++) await run(200); for (let i = 0; i < 3; i++) await run(300); if (await page.evaluate(() => !document.querySelector('#h-svc'))) errs.push('개발자 상태로 들어가지 못함'); }
    if (await page.evaluate(() => !document.querySelector('#k-svc').hidden)) errs.push('서비스 중단 화면이 덮음(가짜 서버 확인)');
    out.push(await page.evaluate(look));
    for (const c of clicks) { const ok = await page.evaluate(n => { const seen = {}; const b = window.__B.find(e => { const k = (e.id || e.className || e.tagName) + '|' + (e.innerText || '').replace(/[0-9a-f]{7}(?=\b)/g, '#').replace(/\s+/g, ' ').trim().slice(0, 40); seen[k] = (seen[k] || 0) + 1; return k + '~' + seen[k] === n; }); if (!b) return false; b.click(); return true; }, c);
      if (!ok) { out.push({ shown: '단추 없음 ' + c, b: [], vals: '' }); break; } await run(400); await run(300); out.push(await page.evaluate(look)); }
  } catch (e) { errs.push('멈춤: ' + String(e.message).split('\n')[0]); }
  try { errs.push(...await page.evaluate(() => window.__E || [])); } catch (e) {}
  await ctx.close(); return { out, errs }; }
const keys = b => { const seen = {}; return b.map(k => k + '~' + (seen[k] = (seen[k] || 0) + 1)); };
const SKIP = /h-lang|k-mute|k-install|k-setbtn-x/;
module.exports = { visit, server, look, keys, seedRandom, PW };
if (require.main === module) (async () => { const br = await PW.chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined), args: ['--no-sandbox', '--disable-background-networking'] });
  const maker = root => async () => ({ root, call: await server(root), ctx: await br.newContext({ viewport: { width: 1280, height: 800 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }) }), A = maker(OLD), B = maker(NEW);
  let diff = 0, n = 0, err = 0; const seenScreens = new Set();
  const both = async (mode, clicks) => { let a, b, x, y; n++; for (let k = 0; k < 3; k++) { [a, b] = await Promise.all([visit(A, mode, clicks), visit(B, mode, clicks)]); x = JSON.stringify(a); y = JSON.stringify(b); if (x === y) break; } // 서버 응답이 닿는 때가 흔들릴 수 있어, 다르면 두 번 더 본다
    if (x !== y) { diff++; const i = [...x].findIndex((c, j) => c !== y[j]); console.log('✗', mode, clicks.join(' → '), '\n   예전', x.slice(Math.max(0, i - 60), i + 120), '\n   새   ', y.slice(Math.max(0, i - 60), i + 120), '\n   오류', a.errs, b.errs); } if (b.errs.length) { err++; if (x === y) console.log('! 두 판 모두 오류', mode, clicks.join(' → '), b.errs[0]); } return a; };
  for (const mode of ['normal', 'dev']) { const first = await both(mode, []), Q = keys(first.out[0].b).filter(k => !SKIP.test(k)).map(k => [k]); console.log(mode, '첫 단추', Q.length);
    while (Q.length && n < MAXP * (mode === 'normal' ? 1 : 2)) { const part = Q.splice(0, +process.env.JOBS || 2), rs = await Promise.all(part.map(c => both(mode, c)));
      if (n % 20 < 2) console.log(mode, '간 길', n, '남은 길', Q.length); rs.forEach((r, i) => { const c = part[i], last = r.out[r.out.length - 1], id = mode + last.shown + last.b.join(); if (c.length < 2 && !seenScreens.has(id)) { seenScreens.add(id); const prev = new Set(keys(r.out[r.out.length - 2].b)); for (const k of keys(last.b)) if (!SKIP.test(k) && !prev.has(k)) Q.push(c.concat(k)); } }); }
    if (Q.length) console.log(mode, '남기고 멈춤', Q.length); }
  console.log(`화면 비교: 길 ${n} · 다름 ${diff} · 오류 난 길 ${err}`); await br.close(); process.exitCode = diff ? 1 : 0; })();
