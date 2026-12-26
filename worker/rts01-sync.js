// 광맥전선(rts01) 온라인 프로필 저장 Worker — Cloudflare Workers + D1
// 배포: Cloudflare 대시보드 → Workers & Pages → 만들기 → 이 파일 전체를 붙여 넣기 → 설정 → 바인딩에 D1 데이터베이스를 이름 DB로 연결.
// 표는 첫 요청 때 스스로 만든다(CREATE TABLE IF NOT EXISTS). 게임 쪽 주소는 src/ui/sync.js의 RTS.SYNC_URL.
//
// 계정 = 아이디 + 4~6자리 PIN. 기록은 프로필 한 개의 묶음(JSON 글) 하나.
// 중복 접속 금지: 로그인할 때마다 새 세션 표를 주고, 저장·받기는 마지막 세션만 받는다(다른 기기는 'other'로 끊긴다).
// PIN 5번 틀리면 그 아이디는 10분 잠근다. 기록 한 개 최대 1.5MB.
// 백업(2026-12): 계정마다 바꾸기 전 기록을 최대 3개(표 bak). 올릴 때 ① 마지막으로 올린 기기와 다른 기기가 올리면 ② 마지막 백업이 6시간 넘었으면
//   ③ 게임이 '이 기기 기록으로 바꾸기'(bak:1)로 올리면, 바뀌기 전 서버 기록을 백업한다. /v1/backups 목록, /v1/restore 되살리기(지금 기록도 먼저 백업).
// 서비스 중단·재개(2026-12, v3): 표 svc(설정 한 줄), seen(접속한 기기). 관리자 암호 = Worker 비밀값 ADMIN_PW(코드·저장소에 없음).
//   /v1/status    누구나: 이 기기·아이디가 막혔는지 + 인터넷이 끊겼을 때 규칙. 기기 목록(seen)에 남긴다.
//   /v1/admin/check  암호 확인(개발자 모드 켜기). /v1/admin/get 설정·아이디·기기 목록. /v1/admin/set 설정 바꾸기.
//   암호를 IP마다 5번 틀리면 10분 잠근다.
// 원격 보호자(2026-12, v4): 아이 기기가 보호자 확인 대신 /v1/req로 요청 → 개발자 모드 기기가 /v1/admin/cmd로 승인·거절 → 아이 기기가 /v1/status에서 명령(cmds)을 받아 실행하고 ack.
//   요청 없이 보내는 명령도 있다: restEnd(쉬는 시간 끝내기) · more10(10분 더) · games(놀이 횟수 +1/+2/+3, -1 = 오늘 제한 풀기). 표 req, cmd. 기기 상태는 seen.st.
// 부모님 암호(2026-12, v6): 하루 놀이 횟수를 미션으로 늘릴 때 부모님이 넣는 암호. 개발자 모드 기기가 /v1/admin/parentpw로 정하고(관리자 암호 필요, 빈 값이면 지움),
//   아이 기기는 /v1/parent/check로 맞는지만 묻는다(암호는 해시로만 svc 'parentPw'에 있다, 기기에 저장하지 않는다). 5번 틀리면 그 IP는 10분 잠근다. probe:1이면 암호가 정해졌는지만 알려 준다.
// 아이·부모 지정(2026-12, v8): svc 'roles' = { devs: { 기기: 'child'|'parent' }, accts: { 아이디: … }, profs: { '기기:프로필': { r, a } }, unk: 'limit'|'block' }. 개발자 모드 기기가 /v1/admin/roles로 바꾼다.
//   /v1/status는 이 기기와 이 기기 프로필들의 지정(roles)을 돌려준다. 아이로 지정한 계정의 놀이 기록(횟수·쓴 시간·쉬는 시간)은 표 play에 모아 기기를 옮겨도 이어진다.
//   개발자 기기는 한 대만(svc 'devOwner'): /v1/admin/check에 claim을 보내면 그 기기가 주인이 되고, 다른 기기는 /v1/status의 devOwn:false를 받고 개발자 모드를 끈다.
// 아이디 방식(2026-12, v9): svc 'idm' = '1'이면 모든 기기가 아이디로 로그인해야 한다. 끄면 v8 방식 그대로. 켜기 전에 부모 아이디가 하나 이상 있어야 한다.
//   acct.role 'child' | 'parent' | ''(안 정함: 아이디 방식에서는 로그인 못 함). 아이는 PIN(숫자 4~6), 부모는 긴 암호(8~40자, 숫자만도 됨, 소금값 해시).
//   아이 세션은 acct.sess 하나(마지막 접속만). 부모 세션은 표 ses(여러 기기), 놀이는 한 번에 한 기기: 게임을 시작하면 /v1/claim으로 acct.sess를 자기 세션으로 바꾸고, 올리기는 그 세션만 받는다(그 세션이 끝났으면 누구나).
//   아이가 로그인한 적 있는 기기(표 kdev)에서 부모가 로그인하면 30분 뒤 저절로 끊긴다(keep:1이면 유지).
//   아이 아이디 만들기·PIN·아이별 규칙(acct.cfg)은 부모 세션으로만(/v1/family/*). 부모 아이디·지정·켜고 끄기는 관리자 암호로(/v1/admin/ids*).
// 가족 연결(2026-12-26, v11): 표 fam(아이, 부모). 한 아이에 부모 여럿. 부모가 만든 아이는 저절로 연결되고, 부모 아이디가 하나뿐이면 연결 없는 아이도 그 부모에게 연결된다.
//   연결된 부모만 그 아이의 규칙·PIN·성취도·원격 승인 요청을 보고 처리한다. 아직 아무도 연결하지 않은 아이는 모든 부모에게 보이고 먼저 '연결'하면 그 부모의 아이가 된다(잠기지 않게).
//   부모님 암호도 부모마다(svc 'parentPw:아이디'). 연결된 부모 가운데 정한 사람이 없으면 관리자가 정한 공용 암호('parentPw')를 쓴다.
//   /v1/family/link { kid, par? }(par = 함께 볼 다른 부모), /v1/family/unlink { kid, par }. 관리자는 /v1/admin/ids/set { id, pars: [] }로 바꾼다.

const ORIGINS = ['https://rts01.activewith.net', 'http://localhost', 'http://127.0.0.1', 'null']; // null = file://로 연 경우
const MAX_DATA = 1500000, MAX_FAIL = 5, LOCK_MS = 10 * 60 * 1000, BAK_MAX = 3, BAK_GAP = 6 * 3600 * 1000;
const ID_RE = /^[a-z0-9가-힣_-]{2,16}$/, PIN_RE = /^\d{4,6}$/;

let ready = null;
function init(db) {
  if (!ready) ready = db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS acct (id TEXT PRIMARY KEY, pin TEXT NOT NULL, sess TEXT, dev TEXT, rev INTEGER NOT NULL DEFAULT 0, data TEXT, at INTEGER, fail INTEGER NOT NULL DEFAULT 0, lock INTEGER NOT NULL DEFAULT 0, made INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS bak (id TEXT NOT NULL, at INTEGER NOT NULL, rev INTEGER, dev TEXT, data TEXT, PRIMARY KEY (id, at))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS svc (k TEXT PRIMARY KEY, v TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS seen (dev TEXT PRIMARY KEY, name TEXT, acct TEXT, at INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS req (id TEXT PRIMARY KEY, dev TEXT, name TEXT, acct TEXT, prof TEXT, kind TEXT, text TEXT, choices TEXT, at INTEGER, state TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS prof (dev TEXT PRIMARY KEY, np INTEGER NOT NULL DEFAULT 0, at INTEGER)`), // v5 전체 프로필 수: 기기마다 마지막 값. 지우지 않는다(버전·기기 목록 정리와 무관하게 누적)
    db.prepare(`CREATE TABLE IF NOT EXISTS cmd (id TEXT PRIMARY KEY, dev TEXT, kind TEXT, val INTEGER, req TEXT, at INTEGER, done INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS pf (dev TEXT PRIMARY KEY, v TEXT)`), // v8 기기의 프로필 목록 [{ id, name, acct }]
    db.prepare(`CREATE TABLE IF NOT EXISTS play (acct TEXT PRIMARY KEY, v TEXT)`), // v8 아이 계정의 오늘 놀이 기록
    db.prepare(`CREATE TABLE IF NOT EXISTS ses (tok TEXT PRIMARY KEY, id TEXT NOT NULL, dev TEXT, devid TEXT, at INTEGER, exp INTEGER, short INTEGER NOT NULL DEFAULT 0)`), // v9 부모 아이디 세션
    db.prepare(`CREATE TABLE IF NOT EXISTS kdev (dev TEXT PRIMARY KEY, at INTEGER)`), // v9 아이가 로그인한 적 있는 기기
    db.prepare(`CREATE TABLE IF NOT EXISTS fam (kid TEXT NOT NULL, par TEXT NOT NULL, at INTEGER, PRIMARY KEY (kid, par))`), // v11 아이–부모 연결
    db.prepare(`CREATE TABLE IF NOT EXISTS perf (id TEXT PRIMARY KEY, dev TEXT, at INTEGER, got INTEGER, data TEXT)`) // v7 성능 기록: 기기마다 30건, 전체 500건, 30일
  ]).then(() => db.prepare('ALTER TABLE seen ADD COLUMN st TEXT').run().catch(() => {})).then(() => db.prepare('ALTER TABLE seen ADD COLUMN np INTEGER').run().catch(() => {})) // v5: 기기의 프로필 수 // v3에서 만든 표에 기기 상태 칸 추가(이미 있으면 오류 → 무시)
    .then(() => db.prepare("ALTER TABLE acct ADD COLUMN role TEXT NOT NULL DEFAULT ''").run().catch(() => {})).then(() => db.prepare('ALTER TABLE acct ADD COLUMN cfg TEXT').run().catch(() => {})) // v9
    .catch(e => { ready = null; throw e; });
  return ready;
}

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const pinHash = async (id, pin) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kjh-rts01|' + id + '|' + pin)));
const token = () => hex(crypto.getRandomValues(new Uint8Array(16)));

function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ORIGINS.some(a => o === a || (a.startsWith('http://') && o.startsWith(a + ':')));
  return { 'Access-Control-Allow-Origin': ok ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}
const out = (req, status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });

// 지금 서버 기록(row)을 백업에 넣고 BAK_MAX개만 남긴다
async function keep(db, row, now) { if (!row.data) return;
  await db.prepare('INSERT OR REPLACE INTO bak (id, at, rev, dev, data) VALUES (?, ?, ?, ?, ?)').bind(row.id, row.at || now, row.rev, row.dev || '', row.data).run();
  await db.prepare('DELETE FROM bak WHERE id = ? AND at NOT IN (SELECT at FROM bak WHERE id = ? ORDER BY at DESC LIMIT ?)').bind(row.id, row.id, BAK_MAX).run(); }
// 백업 목록에 보일 요약(기록 전체는 보내지 않음)
function brief(data) { let P = null; try { P = JSON.parse(data || 'null'); } catch (e) {} const ls = (P && P.ls) || {}; let g = {}, c = {}; try { g = JSON.parse(ls.grow || '{}') || {}; } catch (e) {} try { c = JSON.parse(ls.camp2 || '{}') || {}; } catch (e) {}
  return { name: String(ls.name || ''), light: g.light || 0, done: Object.keys(c.done || {}).length }; }

// 학습 성취도 원본(v11): 최근 30일 수준·과목별 맞힌 수, 과목별 누적, 설정 수준. 계산은 게임(RTS.learnReport)이 한다
function learnOf(data, cfg, now) { const P = js0(data), c = js0(P && P.ls && P.ls.camp2) || {}, from = kday(now - 29 * 86400e3), log = {}; for (const [d, v] of Object.entries(c.learnLog || {})) if (d >= from) log[d] = v;
  const set = js0(cfg) || {}; return { log, stat: c.learnStat || {}, lv: typeof set.learnLevel === 'number' ? set.learnLevel : c.learnLv }; }

// ── 가족 연결(v11) ──
async function famMap(db) { const F = await db.prepare('SELECT kid, par FROM fam ORDER BY at').all(), m = {}; for (const x of F.results || []) (m[x.kid] = m[x.kid] || []).push(x.par); return m; }
// 이 부모가 볼 수 있는 아이 { 아이: [부모들] }. 부모가 한 명뿐이면 연결 없는 아이를 그 부모에게 연결한다
async function famKids(db, par, now) { const K = await db.prepare("SELECT id FROM acct WHERE role = 'child'").all(), m = await famMap(db), P = await db.prepare("SELECT COUNT(*) AS n FROM acct WHERE role = 'parent'").first(), o = {};
  for (const { id } of K.results || []) { if (!m[id] && P && P.n === 1) { await db.prepare('INSERT OR IGNORE INTO fam (kid, par, at) VALUES (?, ?, ?)').bind(id, par, now).run(); m[id] = [par]; } if (!m[id] || m[id].includes(par)) o[id] = m[id] || []; }
  return o; }
// 이 아이에게 맞는 부모님 암호 해시 목록: 연결된 부모가 정한 것들, 없으면 공용
async function parentPws(db, kid) { const L = [], F = kid ? await db.prepare('SELECT par FROM fam WHERE kid = ?').bind(kid).all() : null;
  for (const { par } of (F && F.results) || []) { const r = await db.prepare('SELECT v FROM svc WHERE k = ?').bind('parentPw:' + par).first(), h = (js0(r && r.v) || {}).h; if (h) L.push(h); }
  if (!L.length) { const r = await db.prepare("SELECT v FROM svc WHERE k = 'parentPw'").first(), h = (js0(r && r.v) || {}).h; if (h) L.push(h); } return L; }

// ── 아이디 방식(v9) ──
const PASS_RE = /^\S{8,40}$/, SES_MS = 180 * 86400e3, SHORT_MS = 30 * 60e3, KDEV_MS = 90 * 86400e3;
async function passHash(pass, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return 'v2$' + salt + '$' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 5000 }, k, 256)); }
const secretHash = (row, s) => String(row.pin).startsWith('v2$') ? passHash(s, row.pin.split('$')[1]) : pinHash(row.id, s);
async function idmOn(db) { const r = await db.prepare("SELECT v FROM svc WHERE k = 'idm'").first(); return !!r && r.v === '1'; }
// 이 세션이 유효한지. 부모는 표 ses(만료 확인), 아이·안 정한 아이디는 acct.sess. 아이디 방식을 켜기 전에는 부모로 정한 아이디의 옛 세션도 받는다
async function sesOf(db, row, tok, now, on) { if (!row || !tok) return null;
  if (row.role === 'parent') { const s = await db.prepare('SELECT * FROM ses WHERE tok = ? AND id = ?').bind(tok, row.id).first(); if (s) return s.exp > now ? s : null; return !on && row.sess === tok ? { tok, exp: 0, short: 0 } : null; }
  if (on && row.role !== 'child') return null; return row.sess === tok ? { tok, exp: 0, short: 0 } : null; }
// 부모 세션이면 그 아이디의 줄
async function parentSes(db, b, now) { const id = String(b.acct || '').toLowerCase(), tok = String(b.tok || ''); if (!tok || !ID_RE.test(id)) return null;
  const row = await db.prepare('SELECT id, role, sess FROM acct WHERE id = ?').bind(id).first(); return row && row.role === 'parent' && await sesOf(db, row, tok, now, true) ? row : null; }
// 아이별 규칙: 숫자·참거짓만, 이름은 영문. 값 범위는 게임이 설정 정의로 다시 맞춘다
function cfgClean(o) { const c = {}; for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 40)) if (/^[a-zA-Z]{2,20}$/.test(k) && (typeof v === 'boolean' || (typeof v === 'number' && isFinite(v) && Math.abs(v) <= 1000))) c[k] = v; return JSON.stringify(c); }
async function newKid(db, id, pin, now) { const x = await db.prepare("INSERT OR IGNORE INTO acct (id, pin, rev, data, at, made, role) VALUES (?, ?, 0, '', ?, ?, 'child')").bind(id, await pinHash(id, pin), now, now).run(); return !!(x.meta && x.meta.changes); }
async function familyRoute(path, db, b, now) {
  const me = await parentSes(db, b, now); if (!me) return { err: 'noparent' }; const mine = await famKids(db, me.id, now);
  if (path === '/v1/family/list') { const A = await db.prepare("SELECT a.id, a.dev, a.at, a.data, a.cfg, a.lock, p.v AS play FROM acct a LEFT JOIN play p ON p.acct = a.id WHERE a.role = 'child' ORDER BY a.made").all();
    const own = await db.prepare('SELECT v FROM svc WHERE k = ?').bind('parentPw:' + me.id).first(), pub = await parentPws(db, '');
    return { status: 'ok', now, day: kday(now), me: me.id, pw: !!(js0(own && own.v) || {}).h || pub.length > 0, kids: (A.results || []).filter(a => mine[a.id]).map(a => Object.assign({ id: a.id, dev: a.dev || '', at: a.at, locked: a.lock > now, cfg: js0(a.cfg), play: js0(a.play), pars: mine[a.id], learn: learnOf(a.data, a.cfg, now) }, brief(a.data))) }; }
  const id = String(b.kid || '').trim().toLowerCase(); if (!ID_RE.test(id)) return { err: 'id' };
  const pin = b.pin == null ? null : String(b.pin); if (pin != null && !PIN_RE.test(pin)) return { err: 'pinfmt' };
  if (path === '/v1/family/new') { if (pin == null) return { err: 'pinfmt' }; if (!await newKid(db, id, pin, now)) return { err: 'exists' }; await db.prepare('INSERT OR IGNORE INTO fam (kid, par, at) VALUES (?, ?, ?)').bind(id, me.id, now).run(); return { status: 'ok' }; }
  if (!mine[id]) { const x = await db.prepare('SELECT role FROM acct WHERE id = ?').bind(id).first(); return { err: x && x.role === 'child' ? 'notmine' : 'noacct' }; }
  if (path === '/v1/family/link') { const par = String(b.par || me.id).trim().toLowerCase(); if (par !== me.id) { if (!mine[id].includes(me.id)) return { err: 'notmine' }; const x = await db.prepare('SELECT role FROM acct WHERE id = ?').bind(par).first(); if (!x || x.role !== 'parent') return { err: 'nopar' }; }
    await db.prepare('INSERT OR IGNORE INTO fam (kid, par, at) VALUES (?, ?, ?)').bind(id, par, now).run(); return { status: 'ok' }; }
  if (path === '/v1/family/unlink') { const par = String(b.par || '').trim().toLowerCase(); if (!mine[id].includes(me.id)) return { err: 'notmine' }; if (mine[id].length < 2) return { err: 'lastpar' }; await db.prepare('DELETE FROM fam WHERE kid = ? AND par = ?').bind(id, par).run(); return { status: 'ok' }; }
  if (path === '/v1/family/kid') { const row = await db.prepare('SELECT id, role FROM acct WHERE id = ?').bind(id).first(); if (!row || row.role !== 'child') return { err: 'noacct' };
    if (pin != null) await db.prepare('UPDATE acct SET pin = ?, sess = NULL, fail = 0, lock = 0 WHERE id = ?').bind(await pinHash(id, pin), id).run(); // PIN을 바꾸면 로그인된 기기도 끊는다
    if (b.cfg) await db.prepare('UPDATE acct SET cfg = ? WHERE id = ?').bind(cfgClean(b.cfg), id).run();
    return { status: 'ok' }; }
  return null; }
// 관리자: 아이디마다 부모·아이 지정, 켜고 끄기
async function idsRoute(path, db, b, now) {
  const list = async () => { const A = await db.prepare('SELECT id, role, dev, at, pin, data FROM acct ORDER BY at DESC LIMIT 200').all(), R = await rolesGet(db), fm = await famMap(db);
    return { status: 'ok', on: await idmOn(db), now, accts: (A.results || []).map(a => Object.assign({ id: a.id, role: a.role || '', was: R.accts[a.id] || '', dev: a.dev || '', at: a.at, pass: String(a.pin).startsWith('v2$'), pars: fm[a.id] || [] }, brief(a.data))) }; };
  if (path === '/v1/admin/ids') return list();
  if (path === '/v1/admin/ids/set') {
    if ('on' in b) { if (b.on && !(await db.prepare("SELECT id FROM acct WHERE role = 'parent' LIMIT 1").first())) return { err: 'needparent' };
      await db.prepare("INSERT OR REPLACE INTO svc (k, v) VALUES ('idm', ?)").bind(b.on ? '1' : '0').run(); return list(); }
    const id = String(b.id || '').trim().toLowerCase(), role = String(b.role || ''); if (!ID_RE.test(id)) return { err: 'id' }; if (!['', 'child', 'parent'].includes(role)) return { err: 'role' };
    if (Array.isArray(b.pars)) { const k = await db.prepare('SELECT role FROM acct WHERE id = ?').bind(id).first(); if (!k || k.role !== 'child') return { err: 'noacct' }; const L = [...new Set(b.pars.map(x => String(x).trim().toLowerCase()).filter(Boolean))].slice(0, 6);
      for (const p of L) { const x = await db.prepare('SELECT role FROM acct WHERE id = ?').bind(p).first(); if (!x || x.role !== 'parent') return { err: 'nopar' }; }
      await db.prepare('DELETE FROM fam WHERE kid = ?').bind(id).run(); for (const p of L) await db.prepare('INSERT INTO fam (kid, par, at) VALUES (?, ?, ?)').bind(id, p, now).run(); return list(); }
    const row = await db.prepare('SELECT id, role, pin FROM acct WHERE id = ?').bind(id).first(), v2 = !!row && String(row.pin).startsWith('v2$');
    if (row && row.role === 'parent' && role !== 'parent' && await idmOn(db) && !(await db.prepare("SELECT id FROM acct WHERE role = 'parent' AND id <> ? LIMIT 1").bind(id).first())) return { err: 'needparent' }; // 마지막 부모는 못 바꾼다
    if (role === 'parent') { if (b.pass == null && !v2) return { err: 'passfmt' }; if (b.pass != null && !PASS_RE.test(String(b.pass))) return { err: 'passfmt' };
      if (!row) await db.prepare("INSERT INTO acct (id, pin, rev, data, at, made, role) VALUES (?, '-', 0, '', ?, ?, '')").bind(id, now, now).run();
      if (b.pass != null) { await db.prepare('UPDATE acct SET pin = ?, fail = 0, lock = 0 WHERE id = ?').bind(await passHash(String(b.pass), token()), id).run(); await db.prepare('DELETE FROM ses WHERE id = ?').bind(id).run(); }
    } else { const pin = b.pin == null ? null : String(b.pin); if (pin != null ? !PIN_RE.test(pin) : (!row || v2)) return { err: 'pinfmt' };
      if (!row) { if (!role) return { err: 'role' }; await newKid(db, id, pin, now); } else if (pin != null) await db.prepare('UPDATE acct SET pin = ?, sess = NULL, fail = 0, lock = 0 WHERE id = ?').bind(await pinHash(id, pin), id).run();
      await db.prepare('DELETE FROM ses WHERE id = ?').bind(id).run(); }
    if (role !== 'child') await db.prepare('DELETE FROM fam WHERE kid = ?').bind(id).run(); if (role !== 'parent') { await db.prepare('DELETE FROM fam WHERE par = ?').bind(id).run(); await db.prepare('DELETE FROM svc WHERE k = ?').bind('parentPw:' + id).run(); }
    await db.prepare('UPDATE acct SET role = ? WHERE id = ?').bind(role, id).run(); return list(); }
  return null; }

async function checkPin(db, row, pin, now) {
  if (row.lock > now) return { err: 'locked', wait: Math.ceil((row.lock - now) / 1000) };
  if (row.pin !== await secretHash(row, pin)) {
    const fail = row.fail + 1, lock = fail >= MAX_FAIL ? now + LOCK_MS : 0;
    await db.prepare('UPDATE acct SET fail = ?, lock = ? WHERE id = ?').bind(lock ? 0 : fail, lock, row.id).run();
    return { err: lock ? 'locked' : 'pin', left: lock ? 0 : MAX_FAIL - fail, wait: lock ? LOCK_MS / 1000 : 0 };
  }
  return null;
}

// ── 서비스 중단·재개 ──
// offline: 'open' 그냥 실행 · 'closed' 막기 · 'grace' 마지막으로 확인한 뒤 graceH시간까지만 실행
const OFFLINE = ['open', 'closed', 'grace'], DEV_RE = /^d[a-z0-9]{4,16}$/, A_FAIL = 5, A_LOCK = 10 * 60 * 1000;
const SVC0 = { stop: false, msg: '', offline: 'grace', graceH: 24, anon: false, devFree: false, ids: {}, devs: {}, at: 0, by: '' };
const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
async function svcGet(db) { const r = await db.prepare('SELECT v FROM svc WHERE k = ?').bind('state').first(); let S = null; try { S = JSON.parse(r && r.v || 'null'); } catch (e) {} return Object.assign({}, SVC0, S || {}); }
// 관리자가 보낸 설정을 검사해 정리한다(모르는 값은 버림)
function svcClean(b, old) {
  const S = Object.assign({}, old);
  if ('stop' in b) S.stop = !!b.stop; if ('msg' in b) S.msg = clip(b.msg, 200); if ('anon' in b) S.anon = !!b.anon; if ('devFree' in b) S.devFree = !!b.devFree;
  if (OFFLINE.includes(b.offline)) S.offline = b.offline;
  if ('graceH' in b) S.graceH = Math.max(1, Math.min(720, Math.round(+b.graceH || 24)));
  if (b.ids && typeof b.ids === 'object') { S.ids = {}; for (const [k, v] of Object.entries(b.ids).slice(0, 200)) { const id = String(k).trim().toLowerCase(); if (ID_RE.test(id)) S.ids[id] = { msg: clip(v && v.msg, 200) }; } }
  if (b.devs && typeof b.devs === 'object') { S.devs = {}; for (const [k, v] of Object.entries(b.devs).slice(0, 200)) if (DEV_RE.test(k)) S.devs[k] = { name: clip(v && v.name, 40), msg: clip(v && v.msg, 200) }; }
  return S;
}
// 이 기기·아이디에 대한 판정
function svcFor(S, devId, acct) {
  let why = '', msg = '';
  if (S.stop) { why = 'all'; msg = S.msg; }
  else if (acct && S.ids[acct]) { why = 'id'; msg = S.ids[acct].msg; }
  else if (devId && S.devs[devId]) { why = 'dev'; msg = S.devs[devId].msg; }
  else if (S.anon && !acct) { why = 'anon'; }
  return { stop: !!why, why, msg: msg || '', offline: S.offline, graceH: S.graceH, devFree: S.devFree, at: S.at };
}
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
// 관리자 암호 확인. 결과 null = 통과, 아니면 오류 응답 본문
async function adminOk(db, env, req, pw, now) {
  if (!env.ADMIN_PW) return { err: 'nosecret' };
  const ip = clip(req.headers.get('CF-Connecting-IP') || 'local', 64), key = 'afail:' + ip;
  const r = await db.prepare('SELECT v FROM svc WHERE k = ?').bind(key).first(); let F = { n: 0, lock: 0 }; try { F = Object.assign(F, JSON.parse(r && r.v || '{}')); } catch (e) {}
  if (F.lock > now) return { err: 'locked', wait: Math.ceil((F.lock - now) / 1000) };
  // 같은 길이 해시끼리 비교(글자 수로 맞춰 보기 어렵게)
  if (await sha('kjh-admin|' + String(pw || '')) !== await sha('kjh-admin|' + String(env.ADMIN_PW))) {
    const n = (F.lock && F.lock <= now ? 0 : F.n) + 1, lock = n >= A_FAIL ? now + A_LOCK : 0;
    await db.prepare('INSERT OR REPLACE INTO svc (k, v) VALUES (?, ?)').bind(key, JSON.stringify({ n: lock ? 0 : n, lock })).run();
    return { err: lock ? 'locked' : 'pw', left: lock ? 0 : A_FAIL - n, wait: lock ? A_LOCK / 1000 : 0 };
  }
  if (F.n || F.lock) await db.prepare('DELETE FROM svc WHERE k = ?').bind(key).run();
  return null;
}
// 부모님 암호 확인(v6). 결과 null = 통과, 아니면 오류 응답 본문. 암호가 아직 없으면 { err: 'unset' }
const PARENT_RE = /^[^\s]{4,20}$/;
async function parentOk(db, req, pw, now, kid) {
  const H = await parentPws(db, kid); if (!H.length) return { err: 'unset' };
  const ip = clip(req.headers.get('CF-Connecting-IP') || 'local', 64), key = 'pfail:' + ip;
  const r = await db.prepare('SELECT v FROM svc WHERE k = ?').bind(key).first(); let F = { n: 0, lock: 0 }; try { F = Object.assign(F, JSON.parse(r && r.v || '{}')); } catch (e) {}
  if (F.lock > now) return { err: 'locked', wait: Math.ceil((F.lock - now) / 1000) };
  if (!H.includes(await sha('kjh-parent|' + String(pw || '')))) {
    const n = (F.lock && F.lock <= now ? 0 : F.n) + 1, lock = n >= A_FAIL ? now + A_LOCK : 0;
    await db.prepare('INSERT OR REPLACE INTO svc (k, v) VALUES (?, ?)').bind(key, JSON.stringify({ n: lock ? 0 : n, lock })).run();
    return { err: lock ? 'locked' : 'pw', left: lock ? 0 : A_FAIL - n, wait: lock ? A_LOCK / 1000 : 0 };
  }
  if (F.n || F.lock) await db.prepare('DELETE FROM svc WHERE k = ?').bind(key).run();
  return null;
}
const STAT_ON = 200 * 1000; // 게임은 90초마다 상태를 묻는다. 두 번 사이에 한 번이라도 물었으면 접속 중으로 센다
const REQ_TTL = 30 * 60 * 1000, CMD_TTL = 24 * 3600 * 1000, CMD_KINDS = ['gate', 'restEnd', 'more10', 'games'];
async function ownerGet(db) { const r = await db.prepare('SELECT v FROM svc WHERE k = ?').bind('devOwner').first(); try { return JSON.parse(r && r.v || 'null'); } catch (e) { return null; } }
// ── 아이·부모 지정(v8) ──
const ROLE = ['child', 'parent'], PID_RE = /^p\d{1,3}$/, PKEY_RE = /^d[a-z0-9]{4,16}:p\d{1,3}$/;
const js0 = t => { try { return JSON.parse(t || 'null'); } catch (e) { return null; } };
async function rolesGet(db) { const r = await db.prepare("SELECT v FROM svc WHERE k = 'roles'").first(); return Object.assign({ devs: {}, accts: {}, profs: {}, unk: 'limit' }, js0(r && r.v) || {}); }
const rolesPut = (db, R) => db.prepare('INSERT OR REPLACE INTO svc (k, v) VALUES (?, ?)').bind('roles', JSON.stringify(R)).run();
const profRole = (R, dev, p) => (p.acct && R.accts[p.acct]) || (R.profs[dev + ':' + p.id] || {}).r || '';
const profsClean = L => (Array.isArray(L) ? L : []).slice(0, 20).filter(p => p && PID_RE.test(String(p.id))).map(p => ({ id: String(p.id), name: clip(p.name, 20), acct: ID_RE.test(String(p.acct || '').toLowerCase()) ? String(p.acct).toLowerCase() : '' }));
// 바뀐 것만 받는다: devs·accts·profs { 키: 'child' | 'parent' | ''(지정 안 함) }, unk
function rolesPatch(R, b) { const S = JSON.parse(JSON.stringify(R)), each = (o, re, f) => { for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 300)) if (re.test(k)) f(k, ROLE.includes(v) ? v : ''); };
  each(b.devs, DEV_RE, (k, v) => { if (v) S.devs[k] = v; else delete S.devs[k]; });
  each(b.accts, ID_RE, (k, v) => { if (v) S.accts[k] = v; else delete S.accts[k]; });
  for (const [k, x] of Object.entries(S.profs)) if (x.a && S.accts[x.a] !== 'child') delete S.profs[k]; // 계정 지정을 풀면 그 계정 때문에 남긴 표시도 지운다
  each(b.profs, PKEY_RE, (k, v) => { if (v) S.profs[k] = { r: v }; else delete S.profs[k]; });
  if (b.unk === 'block' || b.unk === 'limit') S.unk = b.unk; return S; }
// 아이 계정의 놀이 기록 합치기. 횟수는 큰 쪽(줄어들지 않는다). 기기가 바뀌었으면 쉬는 시간·쓴 시간도 엄한 쪽을 물려준다(moved). 날짜는 서버의 한국 날짜
const kday = t => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
function playMerge(old, inc, dev, now) { const day = kday(now), num = (v, hi) => Math.max(0, Math.min(hi, Math.floor(+v || 0)));
  const N = { day, dev, n: 0, ext: 0, self: 0, bonus: 0, secs: 0, free: false, rest: num(inc.rest, 9e15), why: clip(inc.why, 8), used: Math.max(-7200, Math.min(86400, Math.round(+inc.used || 0))), open: !!inc.open, act: num(inc.act, now), restMs: num(inc.restMs, 864e5) };
  const today = [inc, old].filter(x => x && x.day === day); for (const x of today) { for (const k of ['n', 'ext', 'self', 'bonus']) N[k] = Math.max(N[k], num(x[k], 200)); N.secs = Math.max(N.secs, num(x.secs, 86400)); if (x.free) N.free = true; }
  let moved = false; if (old && (old.dev !== dev || (!N.act && !N.used && old.act > 0))) { // 다른 기기이거나, 이 기기의 놀이 기록이 비어 있으면(기록을 지웠거나 프로필을 새로 만듦)
    moved = true; const rested = now - (old.act || 0) >= (N.restMs || 18e5);
    if (old.rest > N.rest) { N.rest = old.rest; N.why = old.why; } if (old.open || !rested) { N.used = Math.max(N.used, old.used); N.open = N.open || !!old.open; } N.act = Math.max(N.act, old.act || 0); }
  return { N, moved }; }
async function svcRoute(path, req, env, db, b, now) {
  const devId = DEV_RE.test(String(b.devId || '')) ? String(b.devId) : '', acct = ID_RE.test(String(b.acct || '').toLowerCase()) ? String(b.acct).toLowerCase() : '';
  if (path === '/v1/status') {
    const S = await svcGet(db), own = await ownerGet(db), R = await rolesGet(db), o = { status: 'ok', ...svcFor(S, devId, acct), now, devOwn: own ? own.dev === devId : null, ownerName: own ? own.name : '' };
    const idm = await idmOn(db); o.idm = idm;
    if (!devId) return o;
    let me = null; if (idm) { const row = acct ? await db.prepare('SELECT id, role, sess, cfg, dev FROM acct WHERE id = ?').bind(acct).first() : null, s = await sesOf(db, row, String(b.tok || ''), now, true);
      if (s) { me = { id: row.id, role: row.role, exp: s.exp || 0, short: !!s.short, set: row.role === 'child' ? js0(row.cfg) : null, pars: row.role === 'child' ? (await famMap(db))[row.id] || [] : null }; if (s.exp && !s.short && s.exp < now + SES_MS - 30 * 86400e3) await db.prepare('UPDATE ses SET exp = ? WHERE tok = ?').bind(now + SES_MS, s.tok).run(); if (row.role === 'child') await db.prepare('INSERT OR REPLACE INTO kdev (dev, at) VALUES (?, ?)').bind(devId, now).run(); }
      else { o.out = row && b.tok ? (row.role === 'child' ? 'other' : row.role === 'parent' ? 'exp' : 'norole') : ''; o.outDev = o.out === 'other' ? row.dev || '' : ''; if (!o.stop) { o.stop = true; o.why = 'login'; } }
      o.me = me; }
    if (Array.isArray(b.profs)) { const L = profsClean(b.profs), cur = L.find(p => p.id === b.pid), v = JSON.stringify(L), was = await db.prepare('SELECT v FROM pf WHERE dev = ?').bind(devId).first();
      if (!was || was.v !== v) await db.prepare('INSERT OR REPLACE INTO pf (dev, v) VALUES (?, ?)').bind(devId, v).run();
      let latch = false; if (!idm) for (const p of L) if (p.acct && R.accts[p.acct] === 'child' && !R.profs[devId + ':' + p.id]) { R.profs[devId + ':' + p.id] = { r: 'child', a: p.acct }; latch = true; } // 계정 연결을 끊어도 이 기기의 그 프로필은 아이로 남는다
      if (latch) await rolesPut(db, R);
      const pw = await parentPws(db, me && me.role === 'child' ? me.id : ''), profs = {}; for (const p of L) { const r = profRole(R, devId, p); if (r) profs[p.id] = r; }
      o.roles = { dev: R.devs[devId] || '', profs, pw: pw.length > 0 };
      if (idm && cur) cur.acct = me ? me.id : ''; // 아이디 방식: 로그인한 아이디만 본다
      const kid = idm ? !!me && me.role === 'child' : !!cur && (o.roles.dev === 'child' || profs[cur.id] === 'child');
      if (!idm && !o.stop && R.unk === 'block' && !R.devs[devId] && !kid) { o.stop = true; o.why = 'unk'; }
      if (kid && cur.acct && b.play && typeof b.play === 'object') { const r0 = await db.prepare('SELECT v FROM play WHERE acct = ?').bind(cur.acct).first(), M = playMerge(js0(r0 && r0.v), b.play, devId, now);
        await db.prepare('INSERT OR REPLACE INTO play (acct, v) VALUES (?, ?)').bind(cur.acct, JSON.stringify(M.N)).run(); o.play = Object.assign({ acct: cur.acct, moved: M.moved }, M.N); } }
    const np = Math.max(0, Math.min(50, Math.floor(+b.np || 0)));
    await db.prepare('INSERT OR REPLACE INTO seen (dev, name, acct, at, st, np) VALUES (?, ?, ?, ?, ?, ?)').bind(devId, clip(b.name, 40), acct, now, clip(b.st ? JSON.stringify(b.st) : '', 600), np).run();
    // v5 접속 통계(D1에 쌓이므로 Worker·게임 새 버전과 상관없이 이어진다. visits·prof는 지우는 곳이 없다): 지금 접속(최근 STAT_ON 안에 상태를 물은 기기) · 누적 접속(앱을 열 때 visit 1번) · 전체 프로필(기기마다 마지막으로 알려 준 프로필 수의 합)
    if (b.visit) await db.prepare("INSERT INTO svc (k, v) VALUES ('visits', '1') ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(v AS INTEGER) + 1 AS TEXT)").run();
    if (np) await db.prepare('INSERT OR REPLACE INTO prof (dev, np, at) VALUES (?, ?, ?)').bind(devId, np, now).run();
    const on = await db.prepare('SELECT COUNT(*) AS n, (SELECT COALESCE(SUM(np), 0) FROM prof) AS p FROM seen WHERE at > ?').bind(now - STAT_ON).first(), vs = await db.prepare("SELECT v FROM svc WHERE k = 'visits'").first();
    o.stats = { on: on ? on.n : 0, visits: vs ? +vs.v || 0 : 0, profiles: on ? on.p : 0 };
    const ack = Array.isArray(b.ack) ? b.ack.slice(0, 20).map(x => clip(x, 32)) : []; for (const id of ack) await db.prepare('UPDATE cmd SET done = 1 WHERE id = ? AND dev = ?').bind(id, devId).run();
    const C = await db.prepare('SELECT id, kind, val, req FROM cmd WHERE dev = ? AND done = 0 AND at > ? ORDER BY at').bind(devId, now - CMD_TTL).all(); o.cmds = C.results || [];
    if (b.reqId) { const q = await db.prepare('SELECT state, at FROM req WHERE id = ? AND dev = ?').bind(clip(b.reqId, 32), devId).first(); o.reqState = q ? (q.at < now - REQ_TTL ? 'old' : q.state) : 'none'; }
    if (me && me.role === 'parent' && !(own && own.dev === devId)) { const K = await famKids(db, me.id, now), L = await db.prepare("SELECT acct FROM req WHERE state = 'wait' AND at > ?").bind(now - REQ_TTL).all(); o.reqs = (L.results || []).filter(x => K[x.acct]).length; } // 부모: 내 아이의 요청만
    else if (own && own.dev === devId) { const n = await db.prepare("SELECT COUNT(*) AS n FROM req WHERE state = 'wait' AND at > ?").bind(now - REQ_TTL).first(); o.reqs = n ? n.n : 0; }
    o.devOnline = false; // v7: 개발자 기기가 접속 중이면 다른 기기가 성능 기록을 보낸다
    if (own && own.dev !== devId) { const s = await db.prepare('SELECT at FROM seen WHERE dev = ?').bind(own.dev).first(); o.devOnline = !!(s && s.at > now - STAT_ON); }
    if (own && own.dev === devId) { const n = await db.prepare('SELECT COUNT(*) AS n FROM perf WHERE got > ?').bind(Math.max(0, +b.perfSeen || 0)).first(); o.perfNew = n ? n.n : 0; }
    return o;
  }
  if (path === '/v1/perf') { // v7 성능 기록 받기. 개발자 기기가 접속 중일 때만, 한 번에 5건, 한 건 8000자까지
    if (!devId) return { err: 'dev' };
    const own = await ownerGet(db), s = own ? await db.prepare('SELECT at FROM seen WHERE dev = ?').bind(own.dev).first() : null;
    if (!s || s.at <= now - STAT_ON) return { status: 'ok', saved: 0, offline: true };
    let saved = 0; for (const r of Array.isArray(b.records) ? b.records.slice(0, 5) : []) { const at = Math.floor(+(r && r.at) || 0), data = JSON.stringify(r); if (!at || data.length > 8000) continue;
      await db.prepare('INSERT OR REPLACE INTO perf (id, dev, at, got, data) VALUES (?, ?, ?, ?, ?)').bind(devId + ':' + at, devId, at, now, data).run(); saved++; }
    await db.prepare('DELETE FROM perf WHERE got < ?').bind(now - 30 * 86400e3).run();
    await db.prepare('DELETE FROM perf WHERE dev = ? AND id NOT IN (SELECT id FROM perf WHERE dev = ? ORDER BY at DESC LIMIT 30)').bind(devId, devId).run();
    await db.prepare('DELETE FROM perf WHERE id NOT IN (SELECT id FROM perf ORDER BY got DESC LIMIT 500)').run();
    return { status: 'ok', saved };
  }
  if (path === '/v1/req') { // 아이 기기의 원격 승인 요청. 기기마다 기다리는 요청은 하나(새로 보내면 앞의 것은 취소)
    if (!devId) return { err: 'dev' };
    await db.prepare("UPDATE req SET state = 'cancel' WHERE dev = ? AND state = 'wait'").bind(devId).run();
    let ch = Array.isArray(b.choices) ? b.choices.slice(0, 5).map(c => ({ v: Math.round(+c.v || 0), label: clip(c.label, 30) })) : [];
    const id = token().slice(0, 12);
    await db.prepare("INSERT INTO req (id, dev, name, acct, prof, kind, text, choices, at, state) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'wait')").bind(id, devId, clip(b.name, 40), acct, clip(b.prof, 20), clip(b.kind, 20), clip(b.text, 300), JSON.stringify(ch), now).run();
    await db.prepare('DELETE FROM req WHERE at < ?').bind(now - 7 * 86400e3).run();
    return { status: 'ok', id };
  }
  if (path === '/v1/req/cancel') { if (devId) await db.prepare("UPDATE req SET state = 'cancel' WHERE id = ? AND dev = ? AND state = 'wait'").bind(clip(b.id, 32), devId).run(); return { status: 'ok' }; }
  if (path === '/v1/parent/check') { // 아이 기기: 부모님 암호가 맞는지(probe:1 = 암호가 정해졌는지만)
    const who = await db.prepare('SELECT role FROM acct WHERE id = ?').bind(acct).first(), key = who && who.role === 'child' ? acct : '';
    if (b.probe) { const ps = await parentSes(db, b, now), own = ps ? await db.prepare('SELECT v FROM svc WHERE k = ?').bind('parentPw:' + ps.id).first() : null; return { status: 'ok', set: !!(own && own.v) || (await parentPws(db, key)).length > 0 }; }
    const bad = await parentOk(db, req, b.pw, now, key); return bad || { status: 'ok' }; }
  if (path.startsWith('/v1/family/')) return familyRoute(path, db, b, now);
  const byPar = ['/v1/admin/cmd', '/v1/admin/get', '/v1/admin/parentpw'].includes(path) && !b.pw ? await parentSes(db, b, now) : null, kids = byPar ? await famKids(db, byPar.id, now) : null; // 부모 아이디면 내 아이 것만
  if (!byPar) { // 원격 승인·부모님 암호는 부모 아이디로도
    const bad = await adminOk(db, env, req, b.pw, now); if (bad) return bad; }
  if (path.startsWith('/v1/admin/ids')) return idsRoute(path, db, b, now);
  if (path === '/v1/admin/parentpw') { // 개발자 모드: 부모님 암호 정하기(parent 비우면 지움)
    const np = String(b.parent == null ? '' : b.parent);
    const pk = byPar ? 'parentPw:' + byPar.id : 'parentPw';
    if (!np) { await db.prepare('DELETE FROM svc WHERE k = ?').bind(pk).run(); return { status: 'ok', set: false }; }
    if (!PARENT_RE.test(np)) return { err: 'fmt' };
    await db.prepare('INSERT OR REPLACE INTO svc (k, v) VALUES (?, ?)').bind(pk, JSON.stringify({ h: await sha('kjh-parent|' + np), at: now, by: clip(b.name, 40) })).run();
    return { status: 'ok', set: true }; }
  if (path === '/v1/admin/check') { // claim: 이 기기를 하나뿐인 개발자 기기로
    if (b.claim && devId) await db.prepare('INSERT OR REPLACE INTO svc (k, v) VALUES (?, ?)').bind('devOwner', JSON.stringify({ dev: devId, name: clip(b.name, 40), at: now })).run();
    return { status: 'ok' }; }
  if (path === '/v1/admin/cmd') { // 원격 보호자: 요청 승인(kind gate)·거절(deny), 또는 요청 없이 명령
    const dev = String(b.dev || ''); if (!DEV_RE.test(dev)) return { err: 'dev' };
    const rid = clip(b.req || '', 32);
    if (byPar) { const s = await db.prepare(rid ? 'SELECT acct FROM req WHERE dev = ? AND id = ?' : 'SELECT acct FROM seen WHERE dev = ?').bind(...(rid ? [dev, rid] : [dev])).first(); if (rid ? !!s && !kids[s.acct] : !s || !kids[s.acct]) return { err: 'notmine' }; }
    if (rid) { const q = await db.prepare('SELECT * FROM req WHERE id = ? AND dev = ?').bind(rid, dev).first(); if (!q || q.state !== 'wait') return { err: 'noreq', state: q ? q.state : 'none' };
      await db.prepare('UPDATE req SET state = ? WHERE id = ?').bind(b.deny ? 'no' : 'ok', rid).run(); if (b.deny) return { status: 'ok' }; }
    const kind = rid ? 'gate' : String(b.kind || ''); if (!CMD_KINDS.includes(kind)) return { err: 'kind' };
    let val = Math.round(+b.val || 0); if (kind === 'games' && ![1, 2, 3, -1].includes(val)) return { err: 'val' };
    const id = token().slice(0, 12); await db.prepare('INSERT INTO cmd (id, dev, kind, val, req, at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, dev, kind, val, rid, now).run();
    await db.prepare('DELETE FROM cmd WHERE at < ?').bind(now - 7 * 86400e3).run();
    return { status: 'ok', id }; }
  if (path === '/v1/admin/roles') { const R = rolesPatch(await rolesGet(db), b.roles && typeof b.roles === 'object' ? b.roles : {}); await rolesPut(db, R); return { status: 'ok', roles: R }; }
  if (path === '/v1/admin/get') {
    await db.prepare('DELETE FROM seen WHERE at < ?').bind(now - 60 * 86400e3).run();
    const A = await db.prepare('SELECT id, dev, at FROM acct ORDER BY at DESC LIMIT 100').all(), D = await db.prepare('SELECT dev, name, acct, at, st, np FROM seen ORDER BY at DESC LIMIT 100').all();
    const R = await db.prepare("SELECT id, dev, name, acct, prof, kind, text, choices, at FROM req WHERE state = 'wait' AND at > ? ORDER BY at DESC").bind(now - REQ_TTL).all();
    const P = await db.prepare('SELECT dev, kind, val, at FROM cmd WHERE done = 0 AND at > ?').bind(now - CMD_TTL).all();
    const PF = await db.prepare('SELECT dev, v FROM pf').all(), pf = {}; for (const x of PF.results || []) pf[x.dev] = js0(x.v) || [];
    const js = t => { try { return JSON.parse(t || 'null'); } catch (e) { return null; } };
    if (byPar) { const DV = (D.results || []).filter(d => kids[d.acct]), ok = new Set(DV.map(d => d.dev)), KA = await db.prepare("SELECT id, data, cfg FROM acct WHERE role = 'child'").all(), info = {}; for (const a of KA.results || []) if (kids[a.id]) info[a.id] = { name: brief(a.data).name, pars: kids[a.id], learn: learnOf(a.data, a.cfg, now) };
      return { status: 'ok', kids: info, devs: DV.map(d => Object.assign(d, { st: js(d.st) })), reqs: (R.results || []).filter(r => kids[r.acct]).map(r => Object.assign(r, { choices: js(r.choices) || [] })), pending: (P.results || []).filter(p => ok.has(p.dev)), now }; }
    return { status: 'ok', state: await svcGet(db), owner: await ownerGet(db), accts: A.results || [], devs: (D.results || []).map(d => Object.assign(d, { st: js(d.st), profs: pf[d.dev] || [] })), roles: await rolesGet(db),
      reqs: (R.results || []).map(r => Object.assign(r, { choices: js(r.choices) || [] })), pending: P.results || [], now };
  }
  if (path === '/v1/admin/perf') { const R = await db.prepare('SELECT dev, at, got, data FROM perf ORDER BY got DESC, at DESC LIMIT 100').all();
    return { status: 'ok', list: (R.results || []).map(x => { let r = null; try { r = JSON.parse(x.data); } catch (e) {} return { dev: x.dev, at: x.at, got: x.got, r }; }).filter(x => x.r), now }; }
  if (path === '/v1/admin/set') {
    const S = svcClean(b.state && typeof b.state === 'object' ? b.state : {}, await svcGet(db)); S.at = now; S.by = clip(b.name, 40);
    await db.prepare('INSERT OR REPLACE INTO svc (k, v) VALUES (?, ?)').bind('state', JSON.stringify(S)).run();
    return { status: 'ok', state: S };
  }
  return null;
}

export async function handle(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (req.method === 'GET' && (path === '' || path === '/v1')) return out(req, 200, { ok: true, app: 'rts01-sync', v: 11, admin: !!env.ADMIN_PW });
  if (req.method !== 'POST') return out(req, 405, { err: 'method' });
  const db = env.DB; if (!db) return out(req, 500, { err: 'nodb' });
  await init(db);
  let b; try { const text = await req.text(); if (text.length > MAX_DATA + 4000) return out(req, 413, { err: 'big' }); b = JSON.parse(text); } catch (e) { return out(req, 400, { err: 'json' }); }
  if (path === '/v1/status' || path.startsWith('/v1/admin/') || path.startsWith('/v1/req') || path.startsWith('/v1/parent/') || path.startsWith('/v1/family/') || path === '/v1/perf') { const r = await svcRoute(path, req, env, db, b || {}, Date.now());
    if (!r) return out(req, 404, { err: 'path' }); return out(req, r.err ? (r.err === 'nosecret' ? 500 : 403) : 200, r); }
  const id = String(b.id || '').trim().toLowerCase(), now = Date.now();
  if (!ID_RE.test(id)) return out(req, 400, { err: 'id' });
  const row = await db.prepare('SELECT * FROM acct WHERE id = ?').bind(id).first();
  const dev = String(b.dev || '').slice(0, 40);

  const on = await idmOn(db), par = !!row && row.role === 'parent' && String(row.pin).startsWith('v2$'), devId = DEV_RE.test(String(b.devId || '')) ? String(b.devId) : '';
  if (path === '/v1/login') { // 있으면 PIN(부모는 암호) 확인 후 새 세션 + 기록, 없으면 new(아이디 방식에서는 noacct)
    const sec = String(b.pin || ''); if (par ? !sec || sec.length > 40 : !PIN_RE.test(sec)) return out(req, 400, { err: 'pin' });
    if (!row) return out(req, 200, on ? { err: 'noacct' } : { status: 'new' });
    if (on && !row.role) return out(req, 403, { err: 'norole' });
    const bad = await checkPin(db, row, sec, now); if (bad) return out(req, 403, bad);
    const sess = token(); let exp = 0, short = false; await db.prepare('UPDATE acct SET fail = 0, lock = 0 WHERE id = ?').bind(id).run();
    if (par) { const k = devId && !b.keep ? await db.prepare('SELECT at FROM kdev WHERE dev = ?').bind(devId).first() : null; short = on && !!k && k.at > now - KDEV_MS; exp = now + (short ? SHORT_MS : SES_MS);
      await db.prepare('DELETE FROM ses WHERE exp < ? OR (id = ? AND devid = ? AND devid <> ?)').bind(now, id, devId, '').run();
      await db.prepare('INSERT INTO ses (tok, id, dev, devid, at, exp, short) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(sess, id, dev, devId, now, exp, short ? 1 : 0).run(); }
    else { await db.prepare('UPDATE acct SET sess = ?, dev = ? WHERE id = ?').bind(sess, dev, id).run(); if (on && devId) await db.prepare('INSERT OR REPLACE INTO kdev (dev, at) VALUES (?, ?)').bind(devId, now).run(); }
    return out(req, 200, { status: 'ok', sess, rev: row.rev, data: row.data, at: row.at, prevDev: row.dev, role: row.role || '', exp, short });
  }
  if (path === '/v1/create') { // 새 계정 + 첫 기록. 아이디 방식에서는 부모가 만든 아이디만 쓴다
    if (on) return out(req, 403, { err: 'closed' });
    if (!PIN_RE.test(String(b.pin || ''))) return out(req, 400, { err: 'pin' });
    if (row) return out(req, 409, { err: 'exists' });
    const data = typeof b.data === 'string' ? b.data : ''; if (data.length > MAX_DATA) return out(req, 413, { err: 'big' });
    const sess = token();
    const r = await db.prepare('INSERT OR IGNORE INTO acct (id, pin, sess, dev, rev, data, at, made) VALUES (?, ?, ?, ?, 1, ?, ?, ?)').bind(id, await pinHash(id, String(b.pin)), sess, dev, data, now, now).run();
    if (!r.meta || !r.meta.changes) return out(req, 409, { err: 'exists' });
    return out(req, 200, { status: 'ok', sess, rev: 1, at: now });
  }
  if (!row) return out(req, 404, { err: 'noacct' });
  const sess = String(b.sess || '');
  if (!await sesOf(db, row, sess, now, on)) return out(req, 409, { err: 'other', dev: row.role === 'parent' ? '' : row.dev });
  if (path === '/v1/claim') { if (row.role === 'parent') await db.prepare('UPDATE acct SET sess = ? WHERE id = ?').bind(sess, id).run(); return out(req, 200, { status: 'ok', rev: row.rev }); } // 부모: 이 기기에서 게임 시작

  if (path === '/v1/pull') return out(req, 200, { status: 'ok', rev: row.rev, data: row.data, at: row.at });
  if (path === '/v1/push') { if (on && row.role === 'parent' && row.sess && row.sess !== sess && await db.prepare('SELECT tok FROM ses WHERE tok = ? AND exp > ?').bind(row.sess, now).first()) return out(req, 409, { err: 'held' }); // base = 이 기기가 마지막으로 맞춘 판(rev). 다르면 stale + 서버 기록
    const data = typeof b.data === 'string' ? b.data : null; if (data == null) return out(req, 400, { err: 'data' });
    if (data.length > MAX_DATA) return out(req, 413, { err: 'big' });
    if ((+b.base || 0) === row.rev && row.data) { const last = await db.prepare('SELECT MAX(at) AS at FROM bak WHERE id = ?').bind(id).first();
      if (b.bak || (row.dev && dev && row.dev !== dev) || !last || !last.at || now - last.at > BAK_GAP) await keep(db, row, now); }
    const r = await db.prepare('UPDATE acct SET data = ?, rev = rev + 1, at = ?, dev = ? WHERE id = ? AND sess IS ? AND rev = ?').bind(data, now, dev || row.dev, id, row.sess, +b.base || 0).run();
    if (!r.meta || !r.meta.changes) { const cur = await db.prepare('SELECT sess, rev, data, at, dev FROM acct WHERE id = ?').bind(id).first();
      if (!cur || (row.role !== 'parent' && cur.sess !== sess)) return out(req, 409, { err: 'other', dev: cur && cur.dev });
      return out(req, 409, { err: 'stale', rev: cur.rev, data: cur.data, at: cur.at }); }
    return out(req, 200, { status: 'ok', rev: (+b.base || 0) + 1, at: now });
  }
  if (path === '/v1/backups') { const L = await db.prepare('SELECT at, rev, dev, data FROM bak WHERE id = ? ORDER BY at DESC').bind(id).all();
    return out(req, 200, { status: 'ok', list: (L.results || []).map(x => Object.assign({ at: x.at, rev: x.rev, dev: x.dev }, brief(x.data))) }); }
  if (path === '/v1/restore') { // 고른 백업을 새 판으로 올린다. 지금 기록은 먼저 백업
    const bk = await db.prepare('SELECT * FROM bak WHERE id = ? AND at = ?').bind(id, +b.at || 0).first(); if (!bk) return out(req, 404, { err: 'nobak' });
    await keep(db, row, now);
    await db.prepare('UPDATE acct SET data = ?, rev = rev + 1, at = ?, dev = ? WHERE id = ?').bind(bk.data, now, dev || row.dev, id).run();
    return out(req, 200, { status: 'ok', rev: row.rev + 1, at: now, data: bk.data }); }
  if (path === '/v1/logout') { await db.prepare('DELETE FROM ses WHERE tok = ?').bind(sess).run(); await db.prepare('UPDATE acct SET sess = NULL WHERE id = ? AND sess = ?').bind(id, sess).run(); return out(req, 200, { status: 'ok' }); }
  if (path === '/v1/pin') { // PIN 바꾸기: 지금 세션 + 새 PIN. 부모는 지금 암호도 확인하고, 다른 기기의 로그인을 모두 끊는다
    if (par) { if (!PASS_RE.test(String(b.newPin || ''))) return out(req, 400, { err: 'passfmt' }); const bad = await checkPin(db, row, String(b.pin || ''), now); if (bad) return out(req, 403, bad);
      await db.prepare('UPDATE acct SET pin = ?, fail = 0, lock = 0 WHERE id = ?').bind(await passHash(String(b.newPin), token()), id).run(); await db.prepare('DELETE FROM ses WHERE id = ? AND tok <> ?').bind(id, sess).run(); return out(req, 200, { status: 'ok' }); }
    if (!PIN_RE.test(String(b.newPin || ''))) return out(req, 400, { err: 'pin' });
    if (on) return out(req, 403, { err: 'closed' }); await db.prepare('UPDATE acct SET pin = ? WHERE id = ? AND sess = ?').bind(await pinHash(id, String(b.newPin)), id, sess).run(); return out(req, 200, { status: 'ok' });
  }
  return out(req, 404, { err: 'path' });
}

export default { async fetch(req, env) { try { return await handle(req, env); } catch (e) { return out(req, 500, { err: 'server', msg: String(e && e.message || e).slice(0, 200) }); } } };
