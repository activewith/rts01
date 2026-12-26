// 아이디 방식(2026-12-25, Worker v9): 켜기 조건, 부모·아이 로그인, 우회 막기(새 아이디·로그인 없이·기기 바꾸기·기록 지우기·부모 로그인 남기기), 부모 여러 기기, 가족 관리
// node test/idm.js
const fs = require('fs'), path = require('path'), assert = require('assert'); process.removeAllListeners('warning');
for (const f of ['sync', 'svc']) (0, eval)(fs.readFileSync(path.join(__dirname, `../src/ui/${f}.js`), 'utf8'));
const memLS = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
(async () => {
  const { DatabaseSync } = require('node:sqlite'), sq = new DatabaseSync(':memory:');
  const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), first: async () => sq.prepare(sql).get(...args) || null, all: async () => ({ results: sq.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: sq.prepare(sql).run(...args).changes } }) });
  const env = { DB: { prepare: s => stmt(s), batch: async L => { for (const s of L) await s.run(); } }, ADMIN_PW: 'secret-77' }, W = await import(path.join(__dirname, '../worker/rts01-sync.js')); let down = false;
  globalThis.fetch = async (u, o) => { if (down) throw new Error('net'); return W.default.fetch(new Request(u, Object.assign({}, o, { headers: Object.assign({ Origin: 'https://rts01.activewith.net' }, o.headers) })), env); };
  RTS.SYNC_URL = 'https://sync.test'; RTS.BUILD = 'test'; const pw = 'secret-77', PASS = 'our-home-2026';
  const dev = () => { const S = RTS.makeStore(memLS()), ev = [], T = RTS.Sync(S, { busy: () => false, lost: d => ev.push('lost'), held: () => ev.push('held') }), V = RTS.Svc(S, T); return { S, T, V, ev, st: play => V.check(false, { pid: S.cur(), profs: S.list().map(p => ({ id: p.id, name: p.name, acct: p.acct && p.acct.id || '' })), play }), async login(id, s, keep) { const r = await T.login(id, s, keep); if (r.status === 'ok') { const own = S.findAcct(id); await T.enter(id, r, own || (S.meta().acct ? S.add('') : S.cur())); } return r; } }; };
  const raw = (p, b) => fetch('https://sync.test' + p, { method: 'POST', body: JSON.stringify(b) }).then(r => r.json());
  const role = D => RTS.playRole({ idm: 1, me: (D.T.acct() || {}).role || '' });
  // ── 켜기 전: 예전 방식 그대로, 아이 태블릿은 이미 연결돼 있음 ──
  const tab = dev(), dad = dev(); tab.S.set('name', '지홍'); tab.S.set('camp2', '{"done":{"p1":1}}'); let r = await tab.T.login('jihong', '1234'); await tab.T.link('jihong', '1234', r);
  let d = await tab.st(); assert.equal(d.stop, false); assert.equal(tab.S.idm(), false);
  assert.equal((await dad.V.ids('x')).err, 'pw'); assert.equal((await dad.V.idsSet(pw, { on: 1 })).err, 'needparent', '부모 없이 못 켬');
  for (const bad of ['1234567', 'short1', 'has space1']) assert.equal((await dad.V.idsSet(pw, { id: 'dad', role: 'parent', pass: bad })).err, 'passfmt', bad);
  assert.equal((await dad.V.idsSet(pw, { id: 'mom', role: 'parent', pass: '20481357' })).status, 'ok', '숫자만도 됨'); r = await dad.T.login('mom', '20481357'); assert.equal(r.role, 'parent'); assert.equal((await dad.T.login('mom', '1234')).err, 'pin'); sq.exec("DELETE FROM acct WHERE id='mom'"); sq.exec('DELETE FROM ses');
  assert.equal((await dad.V.idsSet(pw, { id: 'dad', role: 'parent', pass: PASS })).status, 'ok'); assert(!JSON.stringify(sq.prepare("SELECT pin FROM acct WHERE id='dad'").get()).includes(PASS), '해시로만');
  await dad.V.idsSet(pw, { id: 'jihong', role: 'child' }); assert.equal((await tab.T.push(true)).status, 'ok', '켜기 전에는 그대로 된다');
  tab.S.raw.set('play', '{"used":900}'); r = await dad.V.idsSet(pw, { on: 1 }); assert.equal(r.on, true);
  // ── 켠 뒤: 연결된 아이 태블릿은 로그인 그대로, 나머지는 막힘 ──
  d = await tab.st(); assert.equal(d.stop, false); assert.equal(d.me.role, 'child'); assert(d.idmNew && tab.S.idm()); assert.equal(role(tab), 'child'); assert.equal(tab.S.get('play'), '{"used":900}', '쓴 시간 유지');
  d = await dad.st(); assert(d.stop && d.why === 'login', '로그인 없이는 못 함'); down = true; d = await dad.st(); assert(d.stop && d.why === 'login', '끊겨도 막힘'); assert.equal((await tab.st()).stop, false, '아이는 끊겨도 정한 시간까지 됨'); assert.equal(role(tab), 'child'); down = false;
  // 새 아이디로 우회
  assert.equal((await raw('/v1/create', { id: 'new1', pin: '1111', data: '{}' })).err, 'closed'); assert.equal((await tab.T.login('new1', '1111')).err, 'noacct');
  sq.exec("INSERT INTO acct (id, pin, made) VALUES ('old1', 'x', 1)"); assert.equal((await tab.T.login('old1', '1111')).err, 'norole', '안 정한 아이디');
  assert.equal((await tab.V.famNew('new1', '1111')).err, 'noparent', '아이는 아이디를 못 만든다'); assert.equal((await tab.V.famKid('jihong', { cfg: { playMin: 120 } })).err, 'noparent'); assert.equal((await tab.V.adminCmd('', { dev: tab.T.dev, kind: 'more10' })).err, 'pw'); assert.equal((await tab.V.adminParentPw('', 'abcd')).err, 'pw');
  assert.equal((await tab.T.changePin('9999')).err, 'closed');
  // ── 부모 로그인: 여러 기기, 가족 관리 ──
  r = await dad.T.login('dad', 'wrong'); assert.equal(r.err, 'pin'); r = await dad.login('dad', PASS); assert.equal(r.role, 'parent'); assert.equal(r.short, false); assert.equal(role(dad), 'free'); d = await dad.st(); assert.equal(d.stop, false);
  const pc = dev(); await pc.login('dad', PASS); assert.equal((await dad.st()).stop, false, '두 기기 모두 로그인');
  assert.equal((await dad.V.famNew('juhyeon', '12')).err, 'pinfmt'); assert.equal((await dad.V.famNew('juhyeon', '4321')).status, 'ok'); assert.equal((await dad.V.famNew('juhyeon', '4321')).err, 'exists'); assert.equal((await dad.V.famKid('dad', { pin: '1111' })).err, 'noacct', '부모 아이디는 가족 관리로 못 바꾼다');
  await dad.V.famKid('jihong', { cfg: { playMin: 20, learn: true, 'bad key': 1, x: 'str', big: 9e9 } }); d = await tab.st(); assert.deepEqual(d.me.set, { playMin: 20, learn: true }); r = await dad.V.famList(); assert.deepEqual(r.kids.map(k => k.id), ['jihong', 'juhyeon']); assert.equal(r.kids[0].name, '지홍');
  // 원격 승인은 부모 아이디로(관리자 암호 없이). 관리자 전용은 안 됨
  const q = await tab.V.req({ text: '쉬는 시간' }); assert.equal((await dad.st()).reqs, 1); assert.equal((await tab.st()).reqs, 0); r = await dad.V.adminGet(''); assert.equal(r.reqs.length, 1); assert.equal((await dad.V.adminCmd('', { dev: tab.T.dev, req: q.id })).status, 'ok'); assert.equal((await dad.V.adminParentPw('', 'mom-4821')).status, 'ok'); assert.equal((await dad.V.adminSet('', { stop: true })).err, 'pw'); assert.equal((await dad.V.ids('')).err, 'pw');
  // ── 가족 연결(v11): 내 아이만 보이고 처리할 수 있다 ──
  { const F = async D => (await D.V.famList()).kids.map(k => k.id).sort(); assert.deepEqual((await dad.V.famList()).kids.find(k => k.id === 'jihong').pars, ['dad'], '부모가 하나뿐이면 저절로 연결');
    await dad.V.idsSet(pw, { id: 'mom', role: 'parent', pass: 'mom-pass-1' }); await dad.V.idsSet(pw, { id: 'uncle', role: 'parent', pass: 'uncle-pass-1' }); const mom = dev(), un = dev(); await mom.login('mom', 'mom-pass-1'); await un.login('uncle', 'uncle-pass-1'); assert.deepEqual(await F(mom), [], '남의 아이는 안 보인다');
    assert.equal((await un.V.famNew('cousin', '1111')).status, 'ok'); assert.deepEqual(await F(un), ['cousin']); assert.deepEqual(await F(dad), ['jihong', 'juhyeon']);
    for (const r of [await un.V.famKid('jihong', { pin: '0000' }), await un.V.famLink('jihong'), await un.V.famUnlink('jihong', 'dad')]) assert.equal(r.err, 'notmine');
    tab.S.set('camp2', JSON.stringify({ done: { p1: 1 }, learnLv: 1, learnStat: { math: { ok: 8, n: 10 } }, learnLog: { [new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)]: { '1:math': [8, 10] }, '2020-01-01': { '1:math': [1, 1] } } })); await tab.T.push(true); await tab.st();
    const q2 = await tab.V.req({ text: '10분 더' }); assert.equal((await un.st()).reqs, 0); assert.equal((await dad.st()).reqs, 1); let g = await un.V.adminGet(''); assert.equal(g.reqs.length + g.devs.length, 0); assert.equal(g.roles, undefined);
    assert.equal((await un.V.adminCmd('', { dev: tab.T.dev, req: q2.id })).err, 'notmine'); assert.equal((await un.V.adminCmd('', { dev: tab.T.dev, kind: 'more10' })).err, 'notmine');
    g = await dad.V.adminGet(''); assert.equal(g.reqs.length, 1); const L = g.kids.jihong.learn; assert.equal(Object.keys(L.log).length, 1, '30일만'); assert.deepEqual(Object.values(L.log)[0], { '1:math': [8, 10] }); assert.equal(L.lv, 1);
    assert.equal((await dad.V.famLink('jihong', 'nobody')).err, 'nopar'); assert.equal((await dad.V.famLink('jihong', 'mom')).status, 'ok'); assert.deepEqual(await F(mom), ['jihong']); assert.deepEqual((await tab.st()).me.pars, ['dad', 'mom']); assert.equal((await mom.st()).reqs, 1); assert.equal((await mom.V.adminCmd('', { dev: tab.T.dev, req: q2.id })).status, 'ok');
    // 부모님 암호는 부모마다
    await un.V.adminParentPw('', 'uncle-1'); assert.equal((await tab.V.parentCheck('uncle-1')).err, 'pw', '남의 부모 암호로는 안 풀린다'); assert.equal((await tab.V.parentCheck('mom-4821')).status, 'ok'); await mom.V.adminParentPw('', 'eomma-9'); assert.equal((await tab.V.parentCheck('eomma-9')).status, 'ok'); assert.equal((await tab.V.parentCheck('mom-4821')).status, 'ok');
    assert.equal((await dad.V.famUnlink('jihong', 'mom')).status, 'ok'); assert.equal((await dad.V.famUnlink('jihong', 'dad')).err, 'lastpar'); assert.equal((await tab.V.parentCheck('eomma-9')).err, 'pw');
    assert.deepEqual((await dad.V.idsSet(pw, { id: 'cousin', pars: ['dad', 'uncle'] })).accts.find(a => a.id === 'cousin').pars.sort(), ['dad', 'uncle']); assert.equal((await dad.V.idsSet(pw, { id: 'cousin', pars: ['jihong'] })).err, 'nopar');
    for (const id of ['mom', 'uncle', 'cousin']) { sq.exec(`DELETE FROM acct WHERE id='${id}'`); sq.exec(`DELETE FROM ses WHERE id='${id}'`); sq.exec(`DELETE FROM fam WHERE kid='${id}' OR par='${id}'`); } tab.S.set('camp2', '{"done":{"p1":1}}'); await tab.T.push(true); }
  // ── 부모는 한 번에 한 기기에서만 놀이 ──
  dad.S.set('save', 'A1'); await dad.T.claim(); assert.equal((await dad.T.pushGame()).status, 'ok'); assert(!dad.T.dirty());
  await pc.T.pull(true); assert.equal(pc.S.get('save'), 'A1', '다른 기기에서 이어서'); assert.equal((await pc.T.claim()).status, 'ok'); dad.S.set('save', 'A2'); assert.equal((await dad.T.pushGame()).err, 'held'); assert(dad.ev.includes('held')); assert.equal((await dad.T.push(true)).err, 'held', '메뉴에서도 덮지 못함'); pc.S.set('save', 'B1'); assert.equal((await pc.T.pushGame()).status, 'ok');
  await pc.T.signOut(); assert.equal((await dad.T.push(true)).err, 'stale', '나간 뒤에는 받지만 판이 달라 서버 기록으로 맞춘다'); assert.equal(dad.S.get('save'), 'B1');
  // ── 아이: 기기를 바꿔도 횟수·시간·쉬는 시간이 이어진다 ──
  const now = Date.now(), day = new Date(now + 9 * 3600e3).toISOString().slice(0, 10), pl = o => Object.assign({ day, n: 0, used: 0, secs: 0, rest: 0, why: '', open: false, act: 0, restMs: 18e5 }, o);
  await tab.st(pl({ n: 2, used: 0, secs: 3600, rest: now + 9e5, why: 'time', act: now }));
  const ph = dev(); await ph.login('jihong', '1234'); d = await ph.st(pl()); assert(d.play.moved && d.play.n === 2 && d.play.rest === now + 9e5, '새 기기에서도 쉬는 중'); assert.equal(ph.S.get('camp2'), '{"done":{"p1":1}}', '기록도 이어짐');
  d = await tab.st(); assert(d.stop && d.why === 'login' && d.out === 'other', '먼저 하던 기기는 로그아웃'); assert.equal(tab.T.acct(), null); assert.equal(tab.S.get('camp2'), '{"done":{"p1":1}}', '기록은 남음');
  d = await ph.st(pl()); assert(d.play.moved && d.play.rest === now + 9e5, '같은 기기에서 놀이 기록만 지워도 서버 쪽을 따른다');
  d = await ph.st(pl({ n: 1, act: now })); assert.equal(d.play.n, 2, '횟수는 줄지 않음');
  // 게임 중 올리기
  ph.S.set('save', 'K1'); assert.equal((await ph.T.pushGame()).status, 'ok'); await tab.login('jihong', '1234'); assert.equal(tab.S.get('save'), 'K1', '게임 중 저장도 다른 기기에서 이어짐');
  // ── 아이가 쓰는 기기에 남은 부모 로그인은 30분 뒤 끝난다 ──
  r = await tab.login('dad', PASS); assert.equal(r.short, true); assert.equal(role(tab), 'free'); assert(tab.T.acct().exp <= Date.now() + 30 * 60e3); assert.equal((await tab.st()).stop, false);
  { const real = Date.now; Date.now = () => real() + 31 * 60e3; down = true; d = await tab.st(); assert(d.stop && d.why === 'login', '인터넷을 끊어도 끝남'); down = false; Date.now = real; assert.equal(tab.T.acct(), null); }
  r = await tab.login('dad', PASS, true); assert.equal(r.short, false, '유지를 고르면 그대로'); await tab.T.signOut();
  // PIN을 바꾸면 끊긴다, 부모 암호를 바꾸면 다른 기기가 끊긴다
  await tab.login('jihong', '1234'); await dad.V.famKid('jihong', { pin: '7777' }); assert.equal((await tab.st()).why, 'login'); assert.equal((await tab.T.login('jihong', '1234')).err, 'pin'); assert.equal((await tab.login('jihong', '7777')).status, 'ok');
  await pc.login('dad', PASS); assert.equal((await dad.T.changePin('another-home-1', 'nope')).err, 'pin'); assert.equal((await dad.T.changePin('another-home-1', PASS)).status, 'ok'); assert.equal((await dad.st()).stop, false); assert.equal((await pc.st()).why, 'login');
  assert.equal((await dad.V.idsSet(pw, { id: 'dad', role: 'child', pin: '1234' })).err, 'needparent', '켜진 동안 마지막 부모는 못 바꾼다');
  // ── 끄면 예전 방식으로 ──
  tab.S.set('play', '{"used":555}'); await dad.V.idsSet(pw, { on: 0 }); d = await tab.st(); assert.equal(d.stop, false); assert.equal(tab.S.idm(), false); assert.equal(tab.S.get('play'), '{"used":555}', '끌 때도 쓴 시간 유지'); assert.equal((await dev().st()).stop, false);
  console.log('아이디 방식 OK');
})().catch(e => { console.error(e); process.exit(1); });
