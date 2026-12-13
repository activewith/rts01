// 서비스 중단·재개: 판정(인터넷 끊김 규칙), Worker(가짜 D1) 상태·관리자 암호·잠금·아이디/기기/계정 없음 중단, 옛 Worker
// node test/svc.js
const fs = require('fs'), path = require('path'), assert = require('assert');
process.removeAllListeners('warning');
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/ui/sync.js'), 'utf8'));
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/ui/svc.js'), 'utf8'));
const memLS = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const H = 3600e3;

// ── 판정 ──
{ const D = RTS.svcDecide, run = { stop: false, offline: 'grace', graceH: 24 };
  assert.equal(D('off', null, null, 0).stop, false, '기능 없음 → 막지 않음');
  assert.equal(D('ok', { stop: true, why: 'all' }, null, 0).why, 'all');
  assert.equal(D('ok', { stop: true, why: 'all', devFree: true }, null, 0, true).stop, false, '개발자 모드 기기 제외');
  assert.equal(D('ok', { stop: true, why: 'all', devFree: false }, null, 0, true).stop, true, '제외 꺼짐이면 개발자 기기도 막음');
  assert.equal(D('down', null, null, 0).why, 'offline', '한 번도 확인 못 함 → 막음');
  assert.equal(D('down', null, { res: run, okAt: 0 }, 23 * H).stop, false, 'grace 안');
  assert.equal(D('down', null, { res: run, okAt: 0 }, 25 * H).why, 'offline', 'grace 지남');
  assert.equal(D('down', null, { res: Object.assign({}, run, { offline: 'open' }), okAt: 0 }, 999 * H).stop, false, 'open');
  assert.equal(D('down', null, { res: Object.assign({}, run, { offline: 'closed' }), okAt: 0 }, 1).stop, true, 'closed');
  const st = D('down', null, { res: { stop: true, why: 'id', offline: 'open' }, okAt: 0 }, 1); assert(st.stop && st.stale && st.why === 'id', '마지막이 중단이면 끊겨도 막음');
  console.log('판정 OK'); }

(async () => {
  const { DatabaseSync } = require('node:sqlite'); const sq = new DatabaseSync(':memory:');
  const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), first: async () => sq.prepare(sql).get(...args) || null, all: async () => ({ results: sq.prepare(sql).all(...args) }), run: async () => { const r = sq.prepare(sql).run(...args); return { meta: { changes: r.changes } }; } });
  const DB = { prepare: sql => stmt(sql), batch: async L => Promise.all(L.map(s => s.run())) };
  const W = await import(path.join(__dirname, '../worker/rts01-sync.js'));
  const env = { DB, ADMIN_PW: 'secret-77' }; let ip = '1.1.1.1', mode = 'new';
  globalThis.fetch = async (url, o) => { if (mode === 'down') throw new Error('net'); if (mode === 'old') return new Response(JSON.stringify({ err: 'id' }), { status: 400 });
    return W.default.fetch(new Request(url, Object.assign({}, o, { headers: Object.assign({ Origin: 'https://rts01.activewith.net', 'CF-Connecting-IP': ip }, o.headers) })), env); };
  RTS.SYNC_URL = 'https://sync.test'; RTS.BUILD = 'test';
  const dev = () => { const ls = memLS(), S = RTS.makeStore(ls), T = RTS.Sync(S, { busy: () => false }), V = RTS.Svc(S, T); return { S, T, V }; };
  const A = dev(), B = dev();
  const g = await (await W.default.fetch(new Request('https://sync.test/v1'), env)).json(); assert.equal(g.v, 3); assert.equal(g.admin, true);
  // 처음: 운영 중, 기기 목록에 남음
  assert.equal((await A.V.check()).stop, false); assert.equal((await B.V.check()).stop, false);
  // 관리자 암호
  assert.equal((await A.V.adminCheck('nope')).err, 'pw'); assert.equal((await A.V.adminCheck('secret-77')).status, 'ok');
  let r = await A.V.adminGet('secret-77'); assert.equal(r.devs.length, 2, '본 기기 2대'); assert.equal(r.state.stop, false);
  assert.equal((await A.V.adminSet('x', { stop: true })).err, 'pw', '암호 틀리면 못 바꿈');
  // 전체 중단 → 두 기기 막힘, 재개
  r = await A.V.adminSet('secret-77', { stop: true, msg: '저녁 먹는 중' }); assert.equal(r.state.stop, true);
  let d = await B.V.check(); assert(d.stop && d.why === 'all' && d.msg === '저녁 먹는 중');
  // 인터넷 끊김: 마지막 상태가 중단 → 계속 막힘
  mode = 'down'; d = await B.V.check(); assert(d.stop && d.stale); mode = 'new';
  await A.V.adminSet('secret-77', { stop: false }); assert.equal((await B.V.check()).stop, false);
  // 기기별
  await A.V.adminSet('secret-77', { devs: { [B.T.dev]: { name: 'B' } } }); assert.equal((await B.V.check()).why, 'dev'); assert.equal((await A.V.check()).stop, false, '다른 기기는 그대로');
  await A.V.adminSet('secret-77', { devs: {} });
  // 아이디별: B 프로필을 계정에 연결
  let q = await B.T.login('jihong', '1234'); await B.T.link('jihong', '1234', q);
  await A.V.adminSet('secret-77', { ids: { jihong: { msg: '' }, 'BAD ID': {} } }); r = await A.V.adminGet('secret-77'); assert.deepEqual(Object.keys(r.state.ids), ['jihong'], '잘못된 아이디는 버림');
  assert.equal(r.accts[0].id, 'jihong', '계정 목록');
  assert.equal((await B.V.check()).why, 'id');
  // 계정 없는 프로필 막기: 새 프로필로 피하기
  const pid = B.S.add('새것'); B.S.use(pid); assert.equal((await B.V.check()).stop, false, '아이디 중단은 그 계정만');
  await A.V.adminSet('secret-77', { anon: true }); assert.equal((await B.V.check()).why, 'anon', '계정 없는 프로필 막기');
  await A.V.adminSet('secret-77', { anon: false, ids: {} });
  // 인터넷 끊김 규칙
  await A.V.adminSet('secret-77', { offline: 'closed', graceH: 9999 }); assert.equal((await B.V.check()).stop, false); r = await A.V.adminGet('secret-77'); assert.equal(r.state.graceH, 720, '최대 720시간');
  mode = 'down'; assert.equal((await B.V.check()).why, 'offline', 'closed'); mode = 'new';
  await A.V.adminSet('secret-77', { offline: 'open' }); await B.V.check(); mode = 'down'; assert.equal((await B.V.check()).stop, false, 'open'); mode = 'new';
  await A.V.adminSet('secret-77', { offline: 'bogus' }); assert.equal((await A.V.adminGet('secret-77')).state.offline, 'open', '모르는 규칙은 무시');
  // 암호 잠금: IP마다 5번
  ip = '9.9.9.9'; for (let i = 0; i < 4; i++) assert.equal((await A.V.adminCheck('w')).err, 'pw'); assert.equal((await A.V.adminCheck('w')).err, 'locked'); assert.equal((await A.V.adminCheck('secret-77')).err, 'locked', '잠금 중엔 맞아도 거절');
  ip = '2.2.2.2'; assert.equal((await A.V.adminCheck('secret-77')).status, 'ok', '다른 IP는 그대로');
  // 비밀값 없음
  delete env.ADMIN_PW; assert.equal((await A.V.adminCheck('secret-77')).err, 'nosecret'); assert.equal((await A.V.check()).stop, false, '상태 확인은 비밀값 없이도'); env.ADMIN_PW = 'secret-77';
  // 옛 Worker·주소 없음 → 막지 않음
  mode = 'old'; assert.equal((await A.V.check()).stop, false); assert(A.V.unsupported(await A.V.adminCheck('secret-77'))); mode = 'new';
  RTS.SYNC_URL = ''; assert.equal((await A.V.check()).stop, false); assert.equal(A.V.cached().stop, false);
  // 코드에 옛 개발자 암호·해시가 남지 않음
  const app = fs.readFileSync(path.join(__dirname, '../src/ui/app.js'), 'utf8'); assert(!/DEV_HASH|2723530448|022181/.test(app), '암호가 코드에 없음');
  console.log('서비스 중단·재개 OK');
})().catch(e => { console.error(e); process.exit(1); });
