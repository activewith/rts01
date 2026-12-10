// ── 프로필·온라인 저장(2026-12) ─────────────────────────────
// 프로필: 한 기기에 여러 사람(예: 지홍·아빠)의 기록을 따로 둔다. 프로필마다 따로인 기록은 RTS.PROFILE_KEYS.
//   첫 프로필(p0)은 예전 키(kjh-rts:save 등)를 그대로 쓴다 → 업데이트해도 기존 기록이 그대로 남는다.
//   다른 프로필은 kjh-rts:P.<id>.<키>. 프로필 목록은 kjh-rts:profiles, 지금 프로필은 kjh-rts:profile.
//   기기 단위로 남는 것: 보호자 PIN·놀이 시간·하루 놀이 횟수·화면/소리 설정·성능 기록·연결 기록(아이가 프로필을 바꿔 제한을 피하지 못하게).
// 온라인 저장: 프로필을 아이디+PIN 계정에 연결하면 기록을 Cloudflare Worker + D1(worker/rts01-sync.js)에 올리고 받는다.
//   올리기: 기록이 바뀌고 게임 밖(메뉴)일 때 4초 뒤, 화면을 내릴 때. 게임 중 자동 저장은 올리지 않는다(메뉴로 나올 때 올라감).
//   받기: 처음 열 때, 화면이 다시 보일 때(30초에 한 번까지). 서버 판(rev)이 더 새로우면 덮어쓴다.
//   중복 접속 금지: 다른 기기에서 같은 계정으로 로그인하면 이 기기는 연결이 끊긴다(기록은 이 기기에 남고, 다시 로그인하면 서버 기록으로 맞춘다).
(function () {
  const RTS = globalThis.RTS = globalThis.RTS || {};
  RTS.SYNC_URL = 'https://rts01-sync.aw-82b.workers.dev'; // Cloudflare Worker(worker/rts01-sync.js). 비우면 온라인 저장이 꺼진다
  RTS.PROFILE_KEYS = ['save', 'camp2', 'grow', 'special', 'learnWaitUntil', 'name', 'cfg', 'netMode', 'netCamp', 'netCampLv'];
  const PK = new Set(RTS.PROFILE_KEYS), PRE = 'kjh-rts:';

  RTS.makeStore = function (ls) {
    const raw = { get(k) { try { return ls.getItem(PRE + k); } catch (e) { return null; } }, set(k, v) { try { ls.setItem(PRE + k, v); } catch (e) {} }, del(k) { try { ls.removeItem(PRE + k); } catch (e) {} } };
    const listLoad = () => { let L = null; try { L = JSON.parse(raw.get('profiles') || 'null'); } catch (e) {} if (!Array.isArray(L) || !L.length) L = [{ id: 'p0' }]; return L; };
    let list = listLoad(), cur = raw.get('profile') || 'p0'; if (!list.some(p => p.id === cur)) cur = list[0].id;
    const key = (id, k) => (id === 'p0' || !PK.has(k)) ? k : 'P.' + id + '.' + k;
    const listeners = [];
    const S = {
      raw,
      get(k) { return raw.get(key(cur, k)); },
      set(k, v) { raw.set(key(cur, k), v); if (PK.has(k)) listeners.forEach(f => f(k)); },
      del(k) { raw.del(key(cur, k)); if (PK.has(k)) listeners.forEach(f => f(k)); },
      onChange(f) { listeners.push(f); },
      // 프로필
      list() { return list.map(p => Object.assign({}, p, { name: raw.get(key(p.id, 'name')) || '' })); },
      cur() { return cur; },
      meta(id) { return list.find(p => p.id === (id || cur)) || null; },
      setMeta(id, m) { const p = list.find(x => x.id === id); if (!p) return; Object.assign(p, m); for (const k of Object.keys(p)) if (p[k] === undefined) delete p[k]; S.saveList(); },
      saveList() { raw.set('profiles', JSON.stringify(list)); },
      use(id) { if (!list.some(p => p.id === id)) return false; cur = id; raw.set('profile', id); return true; },
      add(name) { let n = 1; while (list.some(p => p.id === 'p' + n)) n++; const id = 'p' + n; list.push({ id }); S.saveList(); raw.set(key(id, 'name'), String(name || '').trim().slice(0, 12)); return id; },
      remove(id) { if (list.length <= 1) return false; const i = list.findIndex(p => p.id === id); if (i < 0) return false;
        for (const k of PK) raw.del(key(id, k)); list.splice(i, 1); if (id === 'p0') { // p0은 예전 키 자리라 다른 프로필을 p0 자리로 옮긴다
          const mv = list[0], from = mv.id; for (const k of PK) { const v = raw.get(key(from, k)); raw.del(key(from, k)); if (v != null) raw.set(k, v); } mv.id = 'p0'; if (cur === from) cur = 'p0'; }
        if (cur === id) cur = list[0].id; raw.set('profile', cur); S.saveList(); return true; },
      // 한 프로필의 기록 묶음(올리기·기기 옮기기용)
      pack(id) { id = id || cur; const ls2 = {}; for (const k of PK) { const v = raw.get(key(id, k)); if (v != null) ls2[k] = v; } return ls2; },
      unpack(obj, id) { id = id || cur; for (const k of PK) { if (obj && obj[k] != null) raw.set(key(id, k), String(obj[k])); else raw.del(key(id, k)); } }
    };
    return S;
  };

  // 온라인 저장 클라이언트. hooks: { busy(): 게임 중이면 true, applied(): 서버 기록을 덮어쓴 뒤, lost(dev): 다른 기기 접속으로 끊김, status(text) }
  RTS.Sync = function (store, hooks = {}) {
    const url = () => (RTS.SYNC_URL || '').replace(/\/+$/, '');
    let dev = store.raw.get('devId'); if (!dev) { dev = 'd' + Math.random().toString(36).slice(2, 10); store.raw.set('devId', dev); }
    const devName = () => { const ua = (globalThis.navigator && navigator.userAgent) || ''; const m = ua.match(/SM-[A-Z0-9]+/); return (m ? m[0] : /Android/.test(ua) ? '안드로이드' : /Windows|Macintosh|Linux x86/.test(ua) ? 'PC' : /iPhone|iPad/.test(ua) ? 'iOS' : '기기') + ' ' + dev.slice(1, 5); };
    let timer = 0, pushing = null, applying = false, lastPull = 0;
    const acct = () => { const m = store.meta(); return m && m.acct && m.acct.sess ? m.acct : null; };
    async function call(path, body) {
      if (!url()) throw Object.assign(new Error('nourl'), { code: 'nourl' });
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ctl && setTimeout(() => ctl.abort(), 12000);
      try { const r = await fetch(url() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ dev: devName() }, body)), signal: ctl && ctl.signal });
        let j = {}; try { j = await r.json(); } catch (e) {} j.http = r.status; return j;
      } catch (e) { return { err: 'net', http: 0 }; } finally { if (to) clearTimeout(to); }
    }
    const packStr = () => JSON.stringify({ v: 1, build: RTS.BUILD, at: Date.now(), ls: store.pack() });
    function applyStr(s) { let P = null; try { P = JSON.parse(s || 'null'); } catch (e) {} if (!P || !P.ls) return false; applying = true; try { store.unpack(P.ls); } finally { applying = false; } return true; }
    function lose(a, dev2) { const m = store.meta(); store.setMeta(m.id, { acct: { id: a.id, sess: null, rev: a.rev, lostTo: dev2 || '' } }); hooks.lost && hooks.lost(dev2); }
    const T = {
      dev, devName,
      on: () => !!url(),
      acct,
      summary(s) { let P = null; try { P = JSON.parse(s || 'null'); } catch (e) {} const ls = (P && P.ls) || {}; let g = {}, c = {}; try { g = JSON.parse(ls.grow || '{}') || {}; } catch (e) {} try { c = JSON.parse(ls.camp2 || '{}') || {}; } catch (e) {}
        return { name: ls.name || '', light: g.light || 0, done: Object.keys(c.done || {}).length, save: !!ls.save, at: P && P.at }; },
      // 로그인: 결과 { status: 'new' } | { status: 'ok', data, at, prevDev } | { err }
      async login(id, pin) { return call('/v1/login', { id, pin }); },
      // 로그인 결과를 이 프로필에 반영: useServer면 서버 기록으로 덮어쓰고, 아니면 이 기기 기록을 서버에 올린다
      async link(id, pin, res, useServer) {
        const m = store.meta();
        if (res.status === 'new') { const r = await call('/v1/create', { id, pin, data: packStr() }); if (r.status !== 'ok') return r; store.setMeta(m.id, { acct: { id, sess: r.sess, rev: r.rev } }); store.raw.del('syncDirty.' + m.id); return r; }
        store.setMeta(m.id, { acct: { id, sess: res.sess, rev: res.rev } });
        if (useServer && res.data) { applyStr(res.data); store.raw.del('syncDirty.' + m.id); hooks.applied && hooks.applied(); return { status: 'ok' }; }
        store.raw.set('syncDirty.' + m.id, '1'); return T.push(true);
      },
      async logout() { const a = acct(), m = store.meta(); if (a) await call('/v1/logout', { id: a.id, sess: a.sess }); store.setMeta(m.id, { acct: undefined }); store.raw.del('syncDirty.' + m.id); },
      dirty: () => store.raw.get('syncDirty.' + store.cur()) === '1',
      touch() { if (applying || !acct()) return; store.raw.set('syncDirty.' + store.cur(), '1'); T.schedule(); },
      schedule(ms = 4000) { clearTimeout(timer); timer = setTimeout(() => T.push(), ms); },
      async push(force) {
        const a = acct(); if (!a || !url()) return { err: 'off' }; if (!force && (!T.dirty() || (hooks.busy && hooks.busy()))) return { status: 'skip' };
        if (pushing) return pushing; const pid = store.cur();
        pushing = (async () => { hooks.status && hooks.status('올리는 중'); const r = await call('/v1/push', { id: a.id, sess: a.sess, base: a.rev, data: packStr() });
          if (store.cur() !== pid) return r; // 그 사이 프로필이 바뀜
          if (r.status === 'ok') { store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.status && hooks.status('저장됨'); }
          else if (r.err === 'other') lose(a, r.dev);
          else if (r.err === 'stale') { applyStr(r.data); store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.applied && hooks.applied(); hooks.status && hooks.status('서버 기록으로 맞춤'); }
          else hooks.status && hooks.status(r.err === 'net' ? '인터넷 연결 안 됨' : '올리기 실패');
          return r; })();
        try { return await pushing; } finally { pushing = null; } },
      async pull(force) {
        const a = acct(); if (!a || !url()) return { err: 'off' }; if (!force && Date.now() - lastPull < 30000) return { status: 'skip' }; if (hooks.busy && hooks.busy()) return { status: 'skip' };
        lastPull = Date.now(); const pid = store.cur(), r = await call('/v1/pull', { id: a.id, sess: a.sess }); if (store.cur() !== pid) return r;
        if (r.err === 'other') { lose(a, r.dev); return r; }
        if (r.status !== 'ok') return r;
        if (r.rev > a.rev) { if (hooks.busy && hooks.busy()) return { status: 'skip' }; applyStr(r.data); store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.applied && hooks.applied(); }
        else if (T.dirty()) await T.push();
        return r; },
      async changePin(newPin) { const a = acct(); if (!a) return { err: 'off' }; return call('/v1/pin', { id: a.id, sess: a.sess, newPin }); }
    };
    store.onChange(() => T.touch());
    return T;
  };
})();
