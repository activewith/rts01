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
  const g = await (await W.default.fetch(new Request('https://sync.test/v1'), env)).json(); assert.equal(g.v, 11); assert.equal(g.admin, true);
  // 처음: 운영 중, 기기 목록에 남음
  assert.equal((await A.V.check()).stop, false); assert.equal((await B.V.check()).stop, false);
  // v5 접속 통계: 지금 접속 2대 · 누적은 visit 보낸 만큼 · 프로필 = 기기마다 알려 준 수의 합(같은 기기는 마지막 값)
  { let d = await A.V.check(false, { np: 3, visit: 1 }); assert.deepEqual(d.stats, { on: 2, visits: 1, profiles: 3 });
    d = await B.V.check(false, { np: 2, visit: 1 }); assert.deepEqual(d.stats, { on: 2, visits: 2, profiles: 5 });
    d = await A.V.check(false, { np: 1 }); assert.deepEqual(d.stats, { on: 2, visits: 2, profiles: 3 }, '같은 기기는 마지막 값, visit 없으면 누적 그대로');
    sq.exec('DELETE FROM seen'); d = await A.V.check(false, { np: 1 }); assert.equal(d.stats.profiles, 3, '기기 목록을 정리해도 프로필 수는 그대로'); assert.equal(d.stats.visits, 2, '누적 접속 유지');
    const W2 = await import(path.join(__dirname, '../worker/rts01-sync.js') + '?v=next'); const r2 = await (await W2.default.fetch(new Request('https://sync.test/v1/status', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://rts01.activewith.net' }, body: JSON.stringify({ devId: A.T.dev, np: 1, visit: 1 }) }), env)).json();
    assert.equal(r2.stats.visits, 3, '새로 띄운 Worker(새 버전)에서도 누적이 이어진다'); assert.equal(r2.stats.profiles, 3);
    await B.V.check(false, { np: 2 }); console.log('접속 통계 OK'); }
  // v8 아이·부모 지정
  { const P = RTS.playRole; assert.equal(P(null, 'p0'), 'normal'); assert.equal(P({ dev: 'child', profs: { p0: 'parent' } }, 'p0'), 'child', '아이 기기에서는 부모 프로필도 아이');
    assert.equal(P({ dev: 'parent', profs: {} }, 'p0'), 'free'); assert.equal(P({ dev: 'parent', profs: { p1: 'child' } }, 'p1'), 'child', '부모 기기의 아이 프로필'); assert.equal(P({ dev: 'parent', profs: { p1: 'child' } }, 'p0'), 'normal', '아이와 함께 쓰는 부모 기기는 지정한 부모 프로필만 자유'); assert.equal(P({ dev: 'parent', profs: { p1: 'child', p0: 'parent' } }, 'p0'), 'free'); assert.equal(P({ dev: '', profs: { p0: 'parent' } }, 'p0'), 'normal', '지정 안 된 기기의 부모 프로필은 자유가 아님');
    const K = dev(), D = dev(), pw = 'secret-77', L = (acct) => [{ id: 'p0', name: '지홍', acct }], T0 = Date.now(), day = new Date(T0 + 9 * H).toISOString().slice(0, 10);
    const pl = o => Object.assign({ day, n: 1, ext: 0, self: 0, bonus: 0, free: false, secs: 1200, rest: 0, why: '', used: 1200, open: true, act: T0, restMs: 18e5 }, o), st = (X, acct, play, pid) => X.V.check(false, { pid: pid || 'p0', profs: L(acct), play });
    assert.equal((await K.V.adminRoles('x', {})).err, 'pw'); let d = await st(K, 'kid1', pl()); assert.deepEqual(d.roles, { dev: '', profs: {}, pw: false }); assert.equal(d.play, null, '아이로 지정하기 전에는 기록하지 않음');
    let w = await K.V.adminRoles(pw, { devs: { [D.T.dev]: 'parent', 'BAD!': 'child' }, accts: { kid1: 'child' } }); assert.deepEqual(w.roles.devs, { [D.T.dev]: 'parent' });
    d = await st(K, 'kid1', pl({ n: 2 })); assert.equal(d.roles.profs.p0, 'child'); assert.equal(d.play.n, 2); assert.equal(d.play.moved, false, '첫 기록은 옮김 아님');
    d = await st(D, 'kid1', pl({ n: 0, used: 0, open: false, act: 0, secs: 0 })); assert(d.play.moved && d.play.n === 2 && d.play.used === 1200 && d.play.open, '아빠 기기에서 접속해도 횟수·쓴 시간이 이어진다');
    d = await st(D, 'kid1', pl({ n: 1, used: 5, rest: T0 + 9e5, why: 'time', open: false })); assert.equal(d.play.n, 2, '횟수는 줄지 않는다'); assert.equal(d.play.moved, false);
    d = await st(K, 'kid1', pl({ n: 2, used: 0, rest: 0 })); assert.equal(d.play.rest, T0 + 9e5, '쉬는 시간도 따라온다');
    d = await st(D, '', null); assert.equal(d.roles.profs.p0, 'child', '계정 연결을 끊어도 아이');
    w = await K.V.adminRoles(pw, { accts: { kid1: '' }, unk: 'block' }); assert.deepEqual(w.roles.profs, {}, '계정 지정을 풀면 남긴 표시도 지움');
    d = await st(K, '', null); assert(d.stop && d.why === 'unk', '지정 안 된 기기 막기'); assert.equal((await st(D, '', null)).stop, false);
    d = await K.V.adminGet(pw); assert.equal(d.devs.find(x => x.dev === K.T.dev).profs[0].name, '지홍');
    await K.V.adminRoles(pw, { devs: { [D.T.dev]: '' }, unk: 'limit' }); assert.equal((await st(K, '', null)).stop, false); sq.exec("DELETE FROM seen WHERE dev IN ('" + K.T.dev + "','" + D.T.dev + "')"); sq.exec("DELETE FROM prof WHERE dev IN ('" + K.T.dev + "','" + D.T.dev + "')"); console.log('아이·부모 지정 OK'); }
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
  // ── 원격 보호자 ──
  RTS.SYNC_URL = 'https://sync.test'; mode = 'new'; ip = '3.3.3.3';
  { const P = dev(), K = dev(); // P = 아빠(개발자 기기), K = 아이 기기
    assert.equal((await P.V.adminCheck('secret-77', true)).status, 'ok'); let d = await P.V.check(true); assert.equal(d.devOwn, true, '켠 기기가 주인'); assert.equal(d.reqs, 0);
    d = await K.V.check(false); assert.equal(d.devOwn, false, '다른 기기는 주인 아님');
    const Q2 = dev(); await Q2.V.adminCheck('secret-77', true); assert.equal((await P.V.check(true)).devOwn, false, '새 기기에서 켜면 앞 기기는 주인이 아님'); await P.V.adminCheck('secret-77', true);
    assert.equal((await P.V.adminCheck('secret-77')).status, 'ok'); assert.equal((await P.V.check(true)).devOwn, true, 'claim 없이 확인하면 주인 그대로');
    // 아이 요청 → 아빠 기기에 건수 → 선택지로 승인 → 아이 기기에 명령 → ack 뒤 다시 안 옴
    let q = await K.V.req({ kind: 'games', text: '미션 확인', choices: [{ v: 2, label: '2회 더' }, { v: -1, label: '오늘 제한 풀기' }] }); assert.equal(q.status, 'ok');
    assert.equal((await P.V.check(true)).reqs, 1, '주인 기기에 요청 건수'); assert.equal((await K.V.check(false)).reqs, 0, '아이 기기엔 건수 없음');
    let a = await P.V.adminGet('secret-77'); assert.equal(a.reqs.length, 1); assert.equal(a.reqs[0].choices[0].label, '2회 더'); assert.equal(a.owner.dev, P.T.dev);
    assert.equal((await K.V.check(false, { reqId: q.id })).reqState, 'wait');
    assert.equal((await P.V.adminCmd('wrong', { dev: K.T.dev, req: q.id, val: 2 })).err, 'pw', '암호 없이 승인 못 함');
    assert.equal((await P.V.adminCmd('secret-77', { dev: K.T.dev, req: q.id, val: 2 })).status, 'ok');
    assert.equal((await P.V.adminCmd('secret-77', { dev: K.T.dev, req: q.id, val: 2 })).err, 'noreq', '두 번 승인 안 됨');
    d = await K.V.check(false, { reqId: q.id }); assert.equal(d.reqState, 'ok'); assert.equal(d.cmds.length, 1); assert.deepEqual([d.cmds[0].kind, d.cmds[0].val, d.cmds[0].req], ['gate', 2, q.id]);
    d = await K.V.check(false, { ack: [d.cmds[0].id] }); assert.equal(d.cmds.length, 0, 'ack 뒤에는 안 옴'); assert.equal((await P.V.check(true)).reqs, 0);
    // 거절, 새 요청은 앞 요청 취소, 아이 취소
    q = await K.V.req({ text: 'A' }); const q2 = await K.V.req({ text: 'B' }); assert.equal((await K.V.check(false, { reqId: q.id })).reqState, 'cancel'); assert.equal((await P.V.adminGet('secret-77')).reqs.length, 1);
    await P.V.adminCmd('secret-77', { dev: K.T.dev, req: q2.id, deny: 1 }); d = await K.V.check(false, { reqId: q2.id }); assert.equal(d.reqState, 'no'); assert.equal(d.cmds.length, 0, '거절은 명령 없음');
    q = await K.V.req({ text: 'C' }); await K.V.reqCancel(q.id); assert.equal((await K.V.check(false, { reqId: q.id })).reqState, 'cancel');
    // 요청 없이 보내는 명령, 기기 상태
    await K.V.check(false, { st: { rest: 123, prof: '지홍', left: 0 } }); a = await P.V.adminGet('secret-77'); assert.equal(a.devs.find(x => x.dev === K.T.dev).st.prof, '지홍', '기기 상태');
    for (const [kind, val] of [['restEnd', 0], ['more10', 0], ['games', -1]]) assert.equal((await P.V.adminCmd('secret-77', { dev: K.T.dev, kind, val })).status, 'ok');
    assert.equal((await P.V.adminCmd('secret-77', { dev: K.T.dev, kind: 'games', val: 9 })).err, 'val'); assert.equal((await P.V.adminCmd('secret-77', { dev: K.T.dev, kind: 'hack' })).err, 'kind'); assert.equal((await P.V.adminCmd('secret-77', { dev: 'x', kind: 'more10' })).err, 'dev');
    assert.equal((await P.V.adminGet('secret-77')).pending.length, 3, '전달 대기');
    d = await K.V.check(false); assert.deepEqual(d.cmds.map(c => c.kind), ['restEnd', 'more10', 'games']); assert.equal((await P.V.check(true)).cmds.length, 0, '다른 기기 명령은 안 옴');
    console.log('원격 보호자 OK'); }
  // ── 부모님 암호(v6): 개발자 모드가 정하고 아이 기기는 맞는지만 묻는다 ──
  { const P = dev(), K = dev(); ip = '4.4.4.4';
    let r = await K.V.parentProbe(); assert.deepEqual([r.status, r.set], ['ok', false], '처음엔 암호 없음'); assert.equal((await K.V.parentCheck('1234')).err, 'unset', '없으면 확인 불가(보호자 확인 문제로)');
    assert.equal((await K.V.adminParentPw('wrong', 'abcd1234')).err, 'pw', '관리자 암호 없이 못 정함'); assert.equal((await K.V.parentProbe()).set, false);
    for (const bad of ['abc', 'a b c d', 'x'.repeat(21)]) assert.equal((await P.V.adminParentPw('secret-77', bad)).err, 'fmt', '4~20자 공백 없이: ' + bad);
    assert.equal((await P.V.adminParentPw('secret-77', 'mom-4821')).status, 'ok'); assert.equal((await K.V.parentProbe()).set, true);
    const raw = JSON.stringify(sq.prepare("SELECT v FROM svc WHERE k = 'parentPw'").get()); assert(!raw.includes('mom-4821'), '암호는 해시로만 저장');
    assert.equal((await K.V.parentCheck('mom-4821')).status, 'ok'); r = await K.V.parentCheck('0000'); assert.deepEqual([r.err, r.left], ['pw', 4]);
    assert.equal((await K.V.parentCheck('mom-4821')).status, 'ok', '맞으면 실패 횟수 초기화');
    for (let i = 0; i < 4; i++) assert.equal((await K.V.parentCheck('nope' + i)).err, 'pw'); assert.equal((await K.V.parentCheck('nope9')).err, 'locked'); assert.equal((await K.V.parentCheck('mom-4821')).err, 'locked', '잠기면 맞는 암호도 안 됨');
    ip = '5.5.5.5'; assert.equal((await K.V.parentCheck('mom-4821')).status, 'ok', '다른 IP는 그대로');
    assert.equal((await P.V.adminParentPw('secret-77', '')).status, 'ok'); assert.equal((await K.V.parentProbe()).set, false, '지우면 다시 없음');
    console.log('부모님 암호 OK'); }
  // ── 성능 기록 자동 전송(v7): 개발자 기기가 접속 중일 때만 받는다 ──
  { ip = '7.7.7.7'; const D = dev(), K = dev(), rec = { at: 1000, ver: 'test', name: '아이', fps: 50 };
    sq.exec("DELETE FROM svc WHERE k = 'devOwner'"); assert.equal((await K.V.perfUp([rec])).saved, 0, '개발자 기기가 없으면 안 받음');
    await D.V.adminCheck('secret-77', true); await D.V.check(true);
    let d = await K.V.check(false); assert.equal(d.devOnline, true); assert.equal((await D.V.check(true)).devOnline, false, '자기 자신은 해당 없음');
    assert.equal((await K.V.perfUp([rec, rec])).saved, 2); assert.equal((await K.V.perfUp([{ at: 2, big: 'x'.repeat(9000) }])).saved, 0, '너무 큰 기록은 버림');
    assert.equal((await D.V.check(true, { perfSeen: 0 })).perfNew, 1, '같은 판은 한 건');
    assert.equal((await K.V.adminPerf('nope')).err, 'pw'); const L = await D.V.adminPerf('secret-77'); assert.equal(L.list.length, 1); assert.equal(L.list[0].r.fps, 50);
    for (let i = 0; i < 40; i += 5) await K.V.perfUp([0, 1, 2, 3, 4].map(j => Object.assign({}, rec, { at: 2000 + i + j }))); assert.equal((await D.V.adminPerf('secret-77')).list.length, 30, '기기마다 30건');
    sq.exec('UPDATE seen SET at = 0'); assert.equal((await K.V.check(false)).devOnline, false); assert.equal((await K.V.perfUp([rec])).offline, true);
    console.log('성능 자동 전송 OK'); }
  // 코드에 옛 개발자 암호·해시가 남지 않음
  const app = ['app', ...fs.readdirSync(path.join(__dirname, '../src/ui/app')).map(f => 'app/' + f.replace(/\.js$/, ''))].map(f => fs.readFileSync(path.join(__dirname, `../src/ui/${f}.js`), 'utf8')).join('\n'); assert(!/DEV_HASH|2723530448|022181/.test(app), '암호가 코드에 없음');
  console.log('서비스 중단·재개 OK');
})().catch(e => { console.error(e); process.exit(1); });
