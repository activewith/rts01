// ── 서비스 중단·재개(2026-12) ─────────────────────────────
// 게임은 Worker(worker/rts01-sync.js)의 /v1/status로 '이 기기·이 아이디가 막혔는지'를 묻는다. 켤 때, 90초마다, 화면이 다시 보일 때, 인터넷이 다시 될 때.
// 막는 이유: all(전체 중단) · id(이 아이디 중단) · dev(이 기기 중단) · anon(온라인 계정 없는 프로필 막기) · offline(인터넷이 끊겼고 규칙이 막기).
// 인터넷이 끊겼을 때(서버에 못 닿음): 마지막으로 받은 규칙을 따른다(이 기기에 저장, kjh-rts:svc).
//   open 그냥 실행 · closed 막기 · grace 마지막 확인 뒤 graceH시간까지만 실행. 마지막으로 받은 결과가 '중단'이면 규칙과 상관없이 막는다.
//   한 번도 확인하지 못한 기기는 grace(마지막 확인 0) → 막는다.
// 서버가 이 기능을 모르면(옛 Worker: 400 id·404 path) 또는 서버 주소가 없으면 막지 않는다.
// 원격 보호자(2026-12): check(devMode, { st, ack, reqId })로 기기 상태를 올리고 명령(cmds)·요청 상태(reqState)·개발자 기기 주인 여부(devOwn)를 받는다.
// 관리자 암호(개발자 모드 암호와 같음)는 Worker 비밀값 ADMIN_PW에만 있다. 게임은 확인만 요청하고, 맞으면 이 창이 열려 있는 동안만 메모리에 둔다.
(function () {
  const RTS = globalThis.RTS = globalThis.RTS || {};
  RTS.SVC_EVERY = 90e3;
  RTS.SVC_OFFLINE = { open: '그냥 실행', closed: '막기', grace: '마지막 확인 뒤 정한 시간까지만 실행' };
  // 판정(순수 함수): res = 서버 응답(없으면 null), net = 'ok' | 'down' | 'off'(기능 없음), cache = { res, okAt }, devMode
  RTS.svcDecide = function (net, res, cache, now, devMode) {
    if (net === 'off') return { stop: false, why: '' };
    const exempt = r => !!(r && r.devFree && devMode);
    if (net === 'ok' && res) return res.stop && !exempt(res) ? { stop: true, why: res.why, msg: res.msg || '' } : { stop: false, why: '' };
    const c = cache && cache.res ? cache : null, r = c ? c.res : null;
    if (r && r.stop && !exempt(r)) return { stop: true, why: r.why, msg: r.msg || '', stale: true };
    const mode = r ? r.offline : 'grace', graceH = r ? r.graceH : 0;
    if (mode === 'open') return { stop: false, why: '', offline: true };
    if (mode === 'closed') return { stop: true, why: 'offline', mode };
    const left = (c ? c.okAt : 0) + graceH * 3600e3 - now;
    return left > 0 ? { stop: false, why: '', offline: true, left } : { stop: true, why: 'offline', mode };
  };
  // ── 아이·부모 지정(2026-12, Worker v8) ── R = { dev: 이 기기 지정, profs: { 프로필 id: 지정 }, pw: 부모님 암호가 정해졌는지 }
  //   'child' = 놀이 시간·하루 횟수가 무조건 걸린다(개발자 모드·설정으로 못 끔, 확인은 부모님 암호·원격 승인만). 기기나 프로필 중 하나만 아이여도 아이
  //   'free' = 제한 없음. 부모 기기이고 프로필이 아이가 아닐 때. 단 아이 프로필이 함께 있는 기기에서는 부모로 지정한 프로필만
  //   'normal' = 지정 안 됨: 보호자 설정대로 제한이 걸린다
  RTS.playRole = function (R, pid) { if (!R) return 'normal'; const P = R.profs || {}, p = P[pid] || ''; if (R.dev === 'child' || p === 'child') return 'child';
    return R.dev === 'parent' && (p === 'parent' || !Object.values(P).includes('child')) ? 'free' : 'normal'; };
  RTS.Svc = function (store, sync) {
    const url = () => (RTS.SYNC_URL || '').replace(/\/+$/, '');
    async function call(path, body) {
      if (!url()) return { err: 'nourl', http: 0 };
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ctl && setTimeout(() => ctl.abort(), 10000);
      try { const r = await fetch(url() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl && ctl.signal });
        let j = {}; try { j = await r.json(); } catch (e) {} j.http = r.status; return j;
      } catch (e) { return { err: 'net', http: 0 }; } finally { if (to) clearTimeout(to); }
    }
    const unsupported = r => (r.http === 400 && r.err === 'id') || (r.http === 404 && r.err === 'path'); // 옛 Worker
    const cache = () => { try { return JSON.parse(store.raw.get('svc') || 'null'); } catch (e) { return null; } };
    const acctId = () => { const m = store.meta(); return m && m.acct && m.acct.id ? m.acct.id : ''; };
    const T = {
      cache,
      // 지금 판정: 서버에 묻고 결과를 저장한다
      async check(devMode, ex = {}) {
        if (!url()) return RTS.svcDecide('off', null, null, Date.now(), devMode);
        const r = await call('/v1/status', Object.assign({ devId: sync.dev, name: sync.devName(), acct: acctId() }, ex)), now = Date.now();
        if (r.status === 'ok') { const res = { stop: !!r.stop, why: r.why || '', msg: r.msg || '', offline: r.offline, graceH: r.graceH, devFree: !!r.devFree, roles: r.roles || null };
          store.raw.set('svc', JSON.stringify({ res, okAt: now }));
          return Object.assign(RTS.svcDecide('ok', res, null, now, devMode), { net: true, now: r.now, roles: r.roles || null, play: r.play || null, cmds: r.cmds || [], reqState: r.reqState, devOwn: r.devOwn, ownerName: r.ownerName || '', reqs: r.reqs || 0, stats: r.stats || null, devOnline: !!r.devOnline, perfNew: r.perfNew || 0 }); }
        if (unsupported(r)) return RTS.svcDecide('off', null, null, now, devMode);
        return RTS.svcDecide('down', null, cache(), now, devMode);
      },
      // 서버에 묻지 않고 저장된 결과로만(켤 때 바로)
      cached(devMode) { if (!url()) return { stop: false, why: '' }; const c = cache(); if (!c) return { stop: false, why: '' }; return RTS.svcDecide('down', null, c, Date.now(), devMode); },
      // 관리자
      adminCheck: (pw, claim) => call('/v1/admin/check', Object.assign({ pw }, claim ? { claim: 1, devId: sync.dev, name: sync.devName() } : {})),
      adminCmd: (pw, o) => call('/v1/admin/cmd', Object.assign({ pw }, o)),
      adminRoles: (pw, roles) => call('/v1/admin/roles', { pw, roles }),
      // 아이 기기: 원격 승인 요청 { kind, text, choices: [{ v, label }] } → { id }
      req: o => call('/v1/req', Object.assign({ devId: sync.dev, name: sync.devName(), acct: acctId(), prof: store.get('name') || '' }, o)),
      reqCancel: id => call('/v1/req/cancel', { devId: sync.dev, id }),
      adminGet: pw => call('/v1/admin/get', { pw }),
      // 성능 기록 자동 전송(v7): 개발자 기기가 접속 중일 때만 보낸다. 개발자 기기는 암호로 받아 본다
      perfUp: records => call('/v1/perf', { devId: sync.dev, records }),
      adminPerf: pw => call('/v1/admin/perf', { pw }),
      // 부모님 암호(v6): 아이 기기는 맞는지만 묻고(암호는 기기에 저장하지 않는다), 개발자 모드 기기가 정한다(빈 값 = 지움)
      parentProbe: () => call('/v1/parent/check', { probe: 1 }),
      parentCheck: pw => call('/v1/parent/check', { pw }),
      adminParentPw: (pw, parent) => call('/v1/admin/parentpw', { pw, parent, name: sync.devName() }),
      adminSet: (pw, state) => call('/v1/admin/set', { pw, state, name: sync.devName() }),
      unsupported
    };
    return T;
  };
})();
