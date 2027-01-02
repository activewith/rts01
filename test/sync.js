// 프로필·온라인 저장: 프로필 기록 분리(p0 = 예전 키), 지우기, Worker(D1 대신 node:sqlite) 로그인·만들기·올리기·받기·중복 접속 끊김·PIN 잠금
// node test/sync.js
const fs = require('fs'), path = require('path'), assert = require('assert');
process.removeAllListeners('warning');
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/ui/sync.js'), 'utf8'));
const memLS = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };

// ── 프로필 ──
{ const ls = memLS(); ls.setItem('kjh-rts:camp2', '{"old":1}'); ls.setItem('kjh-rts:name', '김지홍'); ls.setItem('kjh-rts:pin', 'x');
  const S = RTS.makeStore(ls);
  assert.equal(S.get('camp2'), '{"old":1}', '업데이트 전 기록이 첫 프로필로 보인다'); assert.equal(S.list().length, 1); assert.equal(S.list()[0].name, '김지홍');
  const id = S.add('아빠'); S.use(id);
  assert.equal(S.get('camp2'), null, '새 프로필은 빈 기록'); assert.equal(S.get('name'), '아빠'); assert.equal(S.get('pin'), 'x', 'PIN은 기기 단위');
  S.set('camp2', '{"dad":1}'); S.set('play', 'P'); assert.equal(ls.getItem('kjh-rts:P.' + id + '.camp2'), '{"dad":1}'); assert.equal(ls.getItem('kjh-rts:play'), 'P', '놀이 시간은 기기 단위');
  S.use('p0'); assert.equal(S.get('camp2'), '{"old":1}'); assert.equal(S.get('play'), 'P');
  const S2 = RTS.makeStore(ls); assert.equal(S2.cur(), 'p0'); S2.use(id); assert.equal(RTS.makeStore(ls).cur(), id, '지금 프로필 기억');
  // 첫 프로필을 지우면 다른 프로필이 예전 키 자리로 옮겨진다
  S2.use('p0'); assert(S2.remove('p0')); assert.equal(S2.cur(), 'p0'); assert.equal(S2.get('name'), '아빠'); assert.equal(ls.getItem('kjh-rts:camp2'), '{"dad":1}'); assert.equal(ls.getItem('kjh-rts:P.' + id + '.camp2'), null);
  assert(!S2.remove('p0'), '마지막 프로필은 못 지움');
  const pk = S2.pack(); assert.deepEqual(Object.keys(pk).sort(), ['camp2', 'name']); S2.unpack({ name: 'X', grow: '{}' }); assert.equal(S2.get('camp2'), null); assert.equal(S2.get('grow'), '{}');
  S2.set('fist2', '{"open":3}'); S2.unpack({ name: 'X' }); assert.equal(S2.get('fist2'), '{"open":3}', '빛의 주먹 기록을 모르는 옛 버전 기록을 받아도 지우지 않는다'); S2.unpack({ name: 'X', fist2: '{"open":4}' }); assert.equal(S2.get('fist2'), '{"open":4}');
  console.log('프로필 OK'); }

// ── 이름 규칙·기기 이름·이 기기 백업 ──
{ assert(RTS.profNameOk('아빠') && RTS.profNameOk('Jihong7') && RTS.profNameOk('김지홍'), '한글·영문·숫자'); assert(!RTS.profNameOk('') && !RTS.profNameOk('아빠_1') && !RTS.profNameOk('지 홍') && !RTS.profNameOk('가나다라마바사아자'), '빈칸·_·9자 이상 거절');
  assert.equal(RTS.devShort('SM-S918N', ''), 'S23울트라'); assert.equal(RTS.devShort('SM-X516B', ''), '탭S9FE'); assert.equal(RTS.devShort('', 'Mozilla (Linux; Android 11; SM-T225N)'), '탭A7라이트');
  assert.equal(RTS.devShort('K', 'Mozilla (Linux; Android 10; K)'), '안드로이드', '모델을 숨긴 크롬'); assert.equal(RTS.devShort('', 'Mozilla (Windows NT 10.0)'), 'PC'); assert.equal(RTS.devShort('SM-A546N', ''), 'A546N', '모르는 모델은 코드');
  const t = new Date(2026, 11, 12, 13, 52, 13).getTime(); assert.equal(RTS.backupName('아빠', 'S23울트라', t), '아빠_S23울트라_2612121352', '프로필명_기기명_yymmddhhmm');
  const ls = memLS(), S = RTS.makeStore(ls); assert.equal(S.backup('move', 'PC'), null, '빈 프로필은 백업 안 함');
  S.set('name', '아빠'); S.set('camp2', '{"v":1}'); S.set('save', 'BIG');
  const b1 = S.backup('move', 'PC', 1000); assert(b1 && b1.ls.camp2 === '{"v":1}' && !b1.ls.save, '하던 게임은 빼고 백업');
  S.set('camp2', '{"v":2}'); S.backup('server', 'PC', 2000); S.set('camp2', '{"v":3}'); S.backup('move', 'PC', 3000); S.set('camp2', '{"v":4}'); S.backup('move', 'PC', 4000);
  assert.deepEqual(S.backups().map(b => b.at), [4000, 3000, 2000], '최대 3개, 새것부터');
  assert.equal(S.dailyBackup('PC', 4000 + 3600e3), null, '하루 안 지났으면 자동 백업 안 함');
  S.dailyBackup('PC', 4000 + 25 * 3600e3); S.dailyBackup('PC', 4000 + 50 * 3600e3); assert.equal(S.backups().filter(b => b.why === 'daily').length, 1, '하루 자동 백업은 한 칸만');
  S.set('camp2', '{"v":9}'); assert(S.restore(3000, 'PC', 9e9)); assert.equal(S.get('camp2'), '{"v":3}'); assert.equal(S.get('save'), null, '되살리면 하던 게임은 지움');
  assert.equal(S.backups()[0].why, 'restore'); assert.equal(S.backups()[0].ls.camp2, '{"v":9}', '되살리기 전 기록도 백업');
  const id = S.add('지홍'); assert.equal(S.backups(id).length, 0, '백업은 프로필마다 따로');
  // 저장 공간이 모자라면 오래된 백업부터 버린다
  const ls2 = memLS(), real = ls2.setItem; ls2.setItem = (k, v) => { if (k.startsWith('kjh-rts:bak.') && String(v).length > 120) throw new Error('quota'); real(k, v); };
  const S3 = RTS.makeStore(ls2); S3.set('camp2', '{"a":1}'); S3.backup('move', 'PC', 1); S3.backup('move', 'PC', 2); assert.equal(S3.backups().length, 1, '넘치면 하나만');
  console.log('백업 OK'); }

// ── Worker + 가짜 D1 ──
(async () => {
  const { DatabaseSync } = require('node:sqlite'); const sq = new DatabaseSync(':memory:');
  const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), first: async () => sq.prepare(sql).get(...args) || null, all: async () => ({ results: sq.prepare(sql).all(...args) }), run: async () => { const r = sq.prepare(sql).run(...args); return { meta: { changes: r.changes } }; } });
  const DB = { prepare: sql => stmt(sql), batch: async L => Promise.all(L.map(s => s.run())) };
  const W = await import(path.join(__dirname, '../worker/rts01-sync.js'));
  const env = { DB }; let calls = 0;
  globalThis.fetch = async (url, o) => { calls++; const r = await W.default.fetch(new Request(url, Object.assign({}, o, { headers: Object.assign({ Origin: 'https://rts01.activewith.net' }, o.headers) })), env); return r; };
  RTS.SYNC_URL = 'https://sync.test'; RTS.BUILD = 'test';
  const dev = () => { const ls = memLS(), S = RTS.makeStore(ls), ev = []; const T = RTS.Sync(S, { busy: () => false, applied: () => ev.push('applied'), lost: d => ev.push('lost:' + d) }); return { ls, S, T, ev }; };
  const A = dev(), B = dev();
  A.S.set('name', '지홍'); A.S.set('camp2', '{"done":{"p1":1}}'); A.S.set('grow', '{"light":7}');
  let r = await A.T.login('jihong', '1234'); assert.equal(r.status, 'new');
  r = await A.T.link('jihong', '1234', r); assert.equal(r.status, 'ok'); assert.equal(A.S.meta().acct.rev, 1);
  assert.equal((await A.T.login('jihong', '1234')).status, 'ok'); // 같은 기기 재로그인(세션 새로) → 아래에서 A는 이전 세션이라 끊겨야 하지만 meta에는 옛 세션
  // B가 로그인 → 서버 기록 받기
  r = await B.T.login('jihong', '0000'); assert.equal(r.err, 'pin'); assert.equal(r.left, 4);
  r = await B.T.login('jihong', '1234'); assert.equal(r.status, 'ok'); const sm = B.T.summary(r.data); assert.deepEqual([sm.name, sm.light, sm.done], ['지홍', 7, 1]);
  await B.T.link('jihong', '1234', r, true); assert.equal(B.S.get('camp2'), '{"done":{"p1":1}}'); assert(B.ev.includes('applied'));
  // A는 끊긴다(마지막 접속만 유지)
  A.S.set('grow', '{"light":9}'); r = await A.T.push(true); assert.equal(r.err, 'other'); assert(A.ev[0].startsWith('lost')); assert.equal(A.S.meta().acct.sess, null); assert.equal(A.S.get('grow'), '{"light":9}', '끊겨도 이 기기 기록은 남음');
  // B가 바꿔 올림 → 판 2
  B.S.set('grow', '{"light":12}'); assert(B.T.dirty()); r = await B.T.push(); assert.equal(r.status, 'ok'); assert.equal(B.S.meta().acct.rev, 2); assert(!B.T.dirty());
  // A 다시 연결 → 서버 기록 받기
  r = await A.T.login('jihong', '1234'); await A.T.link('jihong', '1234', r, true); assert.equal(A.S.get('grow'), '{"light":12}');
  // 이번엔 B가 끊김 → pull에서 알아챔
  r = await B.T.pull(true); assert.equal(r.err, 'other');
  // A가 올리고, 같은 세션의 다른 판(base 오래됨) 처리: stale → 서버 기록으로 맞춤
  A.S.set('grow', '{"light":13}'); await A.T.push(); const a = A.S.meta().acct; A.S.setMeta(A.S.cur(), { acct: Object.assign({}, a, { rev: 1 }) }); A.S.set('grow', '{"light":99}');
  r = await A.T.push(); assert.equal(r.err, 'stale'); assert.equal(A.S.get('grow'), '{"light":13}'); assert.equal(A.S.meta().acct.rev, 3);
  // pull: 서버가 더 새로우면 덮어쓴다
  const C = dev(); r = await C.T.login('jihong', '1234'); await C.T.link('jihong', '1234', r, true); C.S.set('grow', '{"light":20}'); await C.T.push();
  // 잠금: 5번 틀리면 잠김
  for (let i = 0; i < 4; i++) await A.T.login('jihong', '9999'); r = await A.T.login('jihong', '9999'); assert.equal(r.err, 'locked'); r = await A.T.login('jihong', '1234'); assert.equal(r.err, 'locked', '맞는 PIN도 잠금 중엔 거절');
  // 온라인 백업: 다른 기기가 올리면 바뀌기 전 서버 기록을 남긴다(최대 3개), 되살리기
  { const D = dev(), E = dev(); D.S.set('name', '아빠'); D.S.set('camp2', '{"d":1}'); let q = await D.T.login('dad01', '5678'); await D.T.link('dad01', '5678', q);
    D.S.set('camp2', '{"d":2}'); await D.T.push(); let bl = await D.T.backups(); assert.equal(bl.list.length, 1, '첫 올리기(마지막 백업 없음) → 백업'); assert.equal(bl.list[0].name, '아빠');
    D.S.set('camp2', '{"d":3}'); await D.T.push(); assert.equal((await D.T.backups()).list.length, 1, '같은 기기가 6시간 안에 또 올리면 백업 안 함');
    q = await E.T.login('dad01', '5678'); E.S.set('name', '다른'); E.S.set('camp2', '{"e":1}'); await E.T.link('dad01', '5678', q, false);
    bl = await E.T.backups(); assert.equal(bl.list.length, 2, '이 기기 기록으로 바꾸기 → 바뀌기 전 서버 기록 백업'); assert.equal(bl.list[0].name, '아빠');
    for (let i = 0; i < 4; i++) { E.S.set('camp2', '{"e":' + (i + 2) + '}'); await E.T.push(true, true); } assert.equal((await E.T.backups()).list.length, 3, '최대 3개');
    const pick = (await E.T.backups()).list[2]; const lb = E.S.backups().length; const rr = await E.T.restore(pick.at); assert.equal(rr.status, 'ok');
    assert.notEqual(E.S.get('camp2'), '{"e":5}', '온라인 백업으로 되돌림'); assert(E.S.backups().length === lb + 1 || E.S.backups().length === 3, '되살리기 전 이 기기 기록도 백업');
    assert.equal((await E.T.restore(1)).err, 'nobak');
    // 아직 안 올린 기록이 있는데 서버 기록을 받으면 이 기기 백업
    const n0 = E.S.backups().length; q = await D.T.login('dad01', '5678'); await D.T.link('dad01', '5678', q, true); D.S.set('camp2', '{"x":1}'); await D.T.push();
    E.S.set('camp2', '{"unsent":1}'); E.S.raw.set('syncDirty.' + E.S.cur(), '1'); q = await E.T.login('dad01', '5678'); await E.T.link('dad01', '5678', q, true); assert.equal(E.S.backups()[0].ls.camp2, '{"unsent":1}', '덮이기 전 기록 백업'); }
  // 형식·CORS
  r = await A.T.login('A B', '1234'); assert.equal(r.err, 'id');
  const pre = await W.default.fetch(new Request('https://sync.test/v1/login', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }), env); assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'https://rts01.activewith.net');
  const fileO = await W.default.fetch(new Request('https://sync.test/v1/login', { method: 'OPTIONS', headers: { Origin: 'null' } }), env); assert.equal(fileO.headers.get('Access-Control-Allow-Origin'), 'null');
  // 서버 주소가 없으면 아무것도 안 함
  RTS.SYNC_URL = ''; const before = calls; assert.equal((await C.T.push(true)).err, 'off'); assert.equal(calls, before);
  console.log('온라인 저장 OK (요청', calls, '회)');
})().catch(e => { console.error(e); process.exit(1); });
