// ── 프로필·온라인 저장(2026-12) ─────────────────────────────
// 프로필: 한 기기에 여러 사람(예: 지홍·아빠)의 기록을 따로 둔다. 프로필마다 따로인 기록은 RTS.PROFILE_KEYS.
//   첫 프로필(p0)은 예전 키(kjh-rts:save 등)를 그대로 쓴다 → 업데이트해도 기존 기록이 그대로 남는다.
//   다른 프로필은 kjh-rts:P.<id>.<키>. 프로필 목록은 kjh-rts:profiles, 지금 프로필은 kjh-rts:profile.
//   기기 단위로 남는 것: 보호자 PIN·놀이 시간·하루 놀이 횟수·화면/소리 설정·성능 기록·연결 기록(아이가 프로필을 바꿔 제한을 피하지 못하게).
// 온라인 저장: 프로필을 아이디+PIN 계정에 연결하면 기록을 Cloudflare Worker + D1(worker/rts01-sync.js)에 올리고 받는다.
//   올리기: 기록이 바뀌고 게임 밖(메뉴)일 때 4초 뒤, 화면을 내릴 때. 게임 중 자동 저장은 올리지 않는다(메뉴로 나올 때 올라감).
//   받기: 처음 열 때, 화면이 다시 보일 때(30초에 한 번까지). 서버 판(rev)이 더 새로우면 덮어쓴다.
//   중복 접속 금지: 다른 기기에서 같은 계정으로 로그인하면 이 기기는 연결이 끊긴다(기록은 이 기기에 남고, 다시 로그인하면 서버 기록으로 맞춘다).
// 아이디 방식(2026-12-25, Worker v9): 서버가 켜면(kjh-rts:idm = '1') 아이디 하나 = 프로필 하나. 로그인한 아이디의 프로필이 지금 프로필이 된다.
//   놀이 시간·횟수(LIMIT_KEYS)도 프로필마다 따로 둔다(서버 기록과 합치는 것은 app.js playAdopt). 부모 세션은 여러 기기, 아이 세션은 한 기기.
//   게임 중에도 3분마다·화면을 내릴 때 올린다(pushGame). 부모가 다른 기기에서 게임을 시작하면 'held' → 이 기기는 저장하고 나간다.
(function () {
  const RTS = globalThis.RTS = globalThis.RTS || {};
  RTS.SYNC_URL = 'https://rts01-sync.aw-82b.workers.dev'; // Cloudflare Worker(worker/rts01-sync.js). 비우면 온라인 저장이 꺼진다
  RTS.PROFILE_KEYS = ['save', 'camp2', 'grow', 'special', 'brk', 'fist', 'fist2', 'walk', 'learnWaitUntil', 'name', 'cfg', 'netMode', 'netCamp', 'netCampLv'];
  const PK = new Set(RTS.PROFILE_KEYS), LIMIT_KEYS = ['play', 'games', 'playDay'], LK = new Set(LIMIT_KEYS), PRE = 'kjh-rts:';
  // ── 프로필 이름 규칙(2026-12): 1~8자, 한글·영문·숫자만. '_'는 백업 이름의 구분자라 쓰지 않는다 ──
  RTS.PROFILE_NAME_RE = /^[가-힣A-Za-z0-9]{1,8}$/;
  RTS.profNameOk = n => RTS.PROFILE_NAME_RE.test(String(n || ''));
  // ── 기기 이름(백업 이름용, 짧게) ── 크롬은 모델 코드(SM-S918N 등)만 알려 준다. 집에서 쓰는 기기는 이름으로 바꾼다
  RTS.DEVICE_NAMES = [[/^SM-S918/, 'S23울트라'], [/^SM-S91[16]/, 'S23'], [/^SM-X51[0-8]/, '탭S9FE'], [/^SM-T22[0-7]/, '탭A7라이트'], [/^SM-X2[01]/, '탭A8'], [/^SM-F9[0-9]/, '폴드'], [/^SM-F7[0-9]/, '플립']];
  RTS.devShort = function (model, ua) { model = String(model || '').trim(); ua = String(ua || '');
    if (!model) { const m = ua.match(/SM-[A-Z0-9]+/); if (m) model = m[0]; }
    for (const [re, n] of RTS.DEVICE_NAMES) if (re.test(model)) return n;
    if (model && model !== 'K') return model.replace(/^SM-/, '').replace(/[^A-Za-z0-9가-힣]/g, '').slice(0, 8) || '기기';
    return /Android/.test(ua) ? '안드로이드' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows|Macintosh|Linux x86|CrOS/.test(ua) ? 'PC' : '기기'; };
  // 백업 이름: 프로필명_기기명_yymmddhhmm(이 기기 시각)
  const p2 = n => String(n).padStart(2, '0');
  RTS.stamp = t => { const d = new Date(t); return p2(d.getFullYear() % 100) + p2(d.getMonth() + 1) + p2(d.getDate()) + p2(d.getHours()) + p2(d.getMinutes()); };
  RTS.backupName = (name, dev, t) => `${String(name || '이름없음').replace(/[^가-힣A-Za-z0-9]/g, '').slice(0, 8) || '이름없음'}_${dev || '기기'}_${RTS.stamp(t)}`;
  RTS.BACKUP_MAX = 3; RTS.BACKUP_DAY = 24 * 3600e3;
  // 백업에 넣는 기록: 프로필 기록에서 '하던 게임'(save, 수십만 자)은 뺀다. 저장 공간이 모자라지 않게
  const BK = RTS.PROFILE_KEYS.filter(k => k !== 'save');

  RTS.makeStore = function (ls) {
    const raw = { get(k) { try { return ls.getItem(PRE + k); } catch (e) { return null; } }, set(k, v) { try { ls.setItem(PRE + k, v); } catch (e) {} }, del(k) { try { ls.removeItem(PRE + k); } catch (e) {} } };
    const listLoad = () => { let L = null; try { L = JSON.parse(raw.get('profiles') || 'null'); } catch (e) {} if (!Array.isArray(L) || !L.length) L = [{ id: 'p0' }]; return L; };
    let list = listLoad(), cur = raw.get('profile') || 'p0'; if (!list.some(p => p.id === cur)) cur = list[0].id;
    const idm = () => raw.get('idm') === '1';
    const key = (id, k) => (id === 'p0' || !(PK.has(k) || (LK.has(k) && idm()))) ? k : 'P.' + id + '.' + k;
    const listeners = [];
    const S = {
      raw,
      get(k) { return raw.get(key(cur, k)); },
      set(k, v) { raw.set(key(cur, k), v); if (PK.has(k)) listeners.forEach(f => f(k)); },
      del(k) { raw.del(key(cur, k)); if (PK.has(k)) listeners.forEach(f => f(k)); },
      onChange(f) { listeners.push(f); },
      idm,
      // 아이디 방식 켜짐·꺼짐 표시. 처음 켜질 때 이 기기의 놀이 기록을 모든 프로필에 복사하고, 꺼질 때 지금 프로필 것을 기기로 되돌린다(어느 쪽이든 쓴 시간이 지워지지 않게)
      setIdm(on) { if (!!on === idm()) return false;
        if (on) { for (const p of list) if (p.id !== 'p0') for (const k of LIMIT_KEYS) { const v = raw.get(k); if (v != null) raw.set('P.' + p.id + '.' + k, v); } raw.set('idm', '1'); }
        else { for (const k of LIMIT_KEYS) { const v = raw.get(key(cur, k)); if (v != null) raw.set(k, v); } raw.set('idm', '0'); }
        return true; },
      // 새 프로필의 놀이 기록은 비어 있다. 서버가 빈 기록을 보면 저장된 쪽을 돌려준다
      findAcct(id) { const p = list.find(x => x.acct && x.acct.id === id); return p ? p.id : ''; },
      hasProgress(id) { const g = k => { try { return JSON.parse(raw.get(key(id, k)) || '{}') || {}; } catch (e) { return {}; } }; return Object.keys(g('camp2').done || {}).length > 0 || (g('grow').light || 0) > 0 || !!raw.get(key(id, 'save')) || !!raw.get(key(id, 'special')) || !!raw.get(key(id, 'brk')) || !!raw.get(key(id, 'fist2')); },
      // 프로필
      list() { return list.map(p => Object.assign({}, p, { name: raw.get(key(p.id, 'name')) || '' })); },
      cur() { return cur; },
      meta(id) { return list.find(p => p.id === (id || cur)) || null; },
      setMeta(id, m) { const p = list.find(x => x.id === id); if (!p) return; Object.assign(p, m); for (const k of Object.keys(p)) if (p[k] === undefined) delete p[k]; S.saveList(); },
      saveList() { raw.set('profiles', JSON.stringify(list)); },
      use(id) { if (!list.some(p => p.id === id)) return false; cur = id; raw.set('profile', id); return true; },
      add(name) { let n = 1; while (list.some(p => p.id === 'p' + n)) n++; const id = 'p' + n; list.push({ id }); S.saveList(); raw.set(key(id, 'name'), String(name || '').trim().slice(0, 12)); return id; },
      remove(id) { if (list.length <= 1) return false; const i = list.findIndex(p => p.id === id); if (i < 0) return false;
        for (const k of idm() ? [...PK, ...LK] : PK) raw.del(key(id, k)); list.splice(i, 1); if (id === 'p0') { // p0은 예전 키 자리라 다른 프로필을 p0 자리로 옮긴다
          const mv = list[0], from = mv.id; for (const k of idm() ? [...PK, ...LK] : PK) { const v = raw.get(key(from, k)); raw.del(key(from, k)); if (v != null) raw.set(k, v); } mv.id = 'p0'; if (cur === from) cur = 'p0'; }
        if (cur === id) cur = list[0].id; raw.set('profile', cur); S.saveList(); return true; },
      // 한 프로필의 기록 묶음(올리기·기기 옮기기용)
      pack(id) { id = id || cur; const ls2 = {}; for (const k of PK) { const v = raw.get(key(id, k)); if (v != null) ls2[k] = v; } return ls2; },
      unpack(obj, id) { id = id || cur; for (const k of PK) { if (obj && obj[k] != null) raw.set(key(id, k), String(obj[k])); else if (k !== 'fist2' && k !== 'walk') raw.del(key(id, k)); } }, // fist2(빛의 주먹 25판)·walk(워크 커맨더, 2027-01): 이 키를 모르는 옛 버전이 올린 기록을 받아도 지우지 않는다
      // ── 이 기기 안 백업(프로필마다 최대 3개, kjh-rts:bak.<프로필 id>) ──
      // why: 'move'(기기 옮기기로 받기 전) · 'server'(온라인 기록으로 덮기 전) · 'restore'(되살리기 전) · 'daily'(하루 한 번, 'daily'는 늘 한 칸만)
      backups(id) { let L = null; try { L = JSON.parse(raw.get('bak.' + (id || cur)) || 'null'); } catch (e) {} return Array.isArray(L) ? L : []; },
      backup(why, dev, now, id) { id = id || cur; now = now || Date.now(); const ls2 = {}; for (const k of BK) { const v = raw.get(key(id, k)); if (v != null) ls2[k] = v; }
        if (!ls2.camp2 && !ls2.grow && !ls2.special) return null; // 빈 프로필은 남기지 않는다
        const e = { name: RTS.backupName(ls2.name, dev, now), at: now, why, ls: ls2 };
        let L = S.backups(id); if (why === 'daily') L = L.filter(b => b.why !== 'daily');
        L.unshift(e); L = L.slice(0, RTS.BACKUP_MAX);
        while (L.length) { try { ls.setItem(PRE + 'bak.' + id, JSON.stringify(L)); return e; } catch (er) { L.pop(); } } // 공간이 모자라면 오래된 것부터 버린다
        return null; },
      // 하루 한 번 자동 백업(마지막 백업이 하루 넘었을 때)
      dailyBackup(dev, now) { now = now || Date.now(); const L = S.backups(); if (L.length && now - L[0].at < RTS.BACKUP_DAY) return null; return S.backup('daily', dev, now); },
      // 되살리기: 지금 기록을 먼저 백업하고, 고른 백업으로 바꾼다('하던 게임'은 지운다)
      restore(at, dev, now) { const b = S.backups().find(x => x.at === at); if (!b) return false; S.backup('restore', dev, now); const ls2 = Object.assign({}, b.ls); delete ls2.save; S.unpack(ls2); return true; }
    };
    return S;
  };

  // 온라인 저장 클라이언트. hooks: { busy(): 게임 중이면 true, applied(): 서버 기록을 덮어쓴 뒤, lost(dev): 다른 기기 접속으로 끊김, status(text) }
  RTS.Sync = function (store, hooks = {}) {
    const url = () => (RTS.SYNC_URL || '').replace(/\/+$/, '');
    let dev = store.raw.get('devId'); if (!dev) { dev = 'd' + Math.random().toString(36).slice(2, 10); store.raw.set('devId', dev); }
    // 기기 모델: 크롬은 userAgentData로 모델 코드를 준다(한 번 받아 기억). 없으면 userAgent에서 찾는다
    const ua = () => (globalThis.navigator && navigator.userAgent) || '';
    try { const uad = globalThis.navigator && navigator.userAgentData; if (uad && uad.getHighEntropyValues && !store.raw.get('devModel')) uad.getHighEntropyValues(['model']).then(v => { if (v && v.model) store.raw.set('devModel', v.model); }).catch(() => {}); } catch (e) {}
    const devShort = () => RTS.devShort(store.raw.get('devModel'), ua());
    const devName = () => devShort() + ' ' + dev.slice(1, 5);
    let timer = 0, pushing = null, applying = false, lastPull = 0;
    const acct = () => { const m = store.meta(); return m && m.acct && m.acct.sess ? m.acct : null; };
    const keepAcct = (a, o) => Object.assign({ id: a.id, role: a.role, exp: a.exp, short: a.short }, o); // 역할·만료는 남긴다
    async function call(path, body) {
      if (!url()) throw Object.assign(new Error('nourl'), { code: 'nourl' });
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ctl && setTimeout(() => ctl.abort(), 12000);
      try { const r = await fetch(url() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ dev: devName() }, body)), signal: ctl && ctl.signal });
        let j = {}; try { j = await r.json(); } catch (e) {} j.http = r.status; return j;
      } catch (e) { return { err: 'net', http: 0 }; } finally { if (to) clearTimeout(to); }
    }
    const packStr = () => JSON.stringify({ v: 1, build: RTS.BUILD, at: Date.now(), ls: store.pack() });
    // 서버 기록으로 덮어쓰기. keep이면 먼저 이 기기 기록을 백업한다(아직 안 올린 기록이 있거나, 다른 기록을 받을 때)
    function applyStr(s, keep) { let P = null; try { P = JSON.parse(s || 'null'); } catch (e) {} if (!P || !P.ls) return false;
      if (keep) { const now2 = Object.assign({}, store.pack()), inc = Object.assign({}, P.ls); delete now2.save; delete inc.save; if (JSON.stringify(now2) !== JSON.stringify(inc)) store.backup('server', devShort()); }
      applying = true; try { store.unpack(P.ls); } finally { applying = false; } return true; }
    function lose(a, dev2) { const m = store.meta(); store.setMeta(m.id, { acct: keepAcct(a, { sess: null, rev: a.rev, lostTo: dev2 || '' }) }); hooks.lost && hooks.lost(dev2); }
    const T = {
      dev, devName, devShort,
      // 온라인 백업(서버가 계정마다 최대 3개): 목록 { list: [{ at, dev, rev, name, light, done }] }, 되살리기 → 서버 판이 새로 오르고 그 기록으로 맞춘다
      async backups() { const a = acct(); if (!a || !url()) return { err: 'off' }; const r = await call('/v1/backups', { id: a.id, sess: a.sess }); if (r.err === 'other') lose(a, r.dev); return r; },
      async restore(at) { const a = acct(); if (!a || !url()) return { err: 'off' }; const r = await call('/v1/restore', { id: a.id, sess: a.sess, at });
        if (r.err === 'other') { lose(a, r.dev); return r; } if (r.status !== 'ok') return r;
        applyStr(r.data, true); const pid = store.cur(); store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.applied && hooks.applied(); return r; },
      on: () => !!url(),
      acct,
      summary(s) { let P = null; try { P = JSON.parse(s || 'null'); } catch (e) {} const ls = (P && P.ls) || {}; let g = {}, c = {}; try { g = JSON.parse(ls.grow || '{}') || {}; } catch (e) {} try { c = JSON.parse(ls.camp2 || '{}') || {}; } catch (e) {}
        return { name: ls.name || '', light: g.light || 0, done: Object.keys(c.done || {}).length, save: !!ls.save, at: P && P.at }; },
      // 로그인: 결과 { status: 'new' } | { status: 'ok', data, at, prevDev } | { err }
      async login(id, pin, keep) { return call('/v1/login', { id, pin, devId: dev, keep: keep ? 1 : undefined }); },
      // 아이디 방식 로그인을 프로필 pid에 반영한다. 같은 기기에서 이어 하던 기록(판이 같고 아직 안 올린 것)은 올리고, 그 밖에는 서버 기록을 받는다
      //   서버에 기록이 없으면(부모가 막 만든 아이디) 이 프로필 기록을 올린다. useLocal이면 서버 기록을 백업하고 이 프로필 기록으로 바꾼다
      async enter(id, res, pid, useLocal) { const old = (store.meta(pid) || {}).acct, dirty = store.raw.get('syncDirty.' + pid) === '1', same = !!old && old.id === id && old.rev === res.rev && dirty;
        if (res.role === 'parent' && (useLocal || same || !res.data)) await call('/v1/claim', { id, sess: res.sess }); // 올리려면 이 기기가 '지금 하는 기기'여야 한다
        store.use(pid); store.setMeta(pid, { acct: { id, sess: res.sess, rev: res.rev, at: res.at, role: res.role, exp: res.exp || 0, short: !!res.short } });
        if (useLocal || same || !res.data) { store.raw.set('syncDirty.' + pid, '1'); return T.push(true, !!useLocal); }
        applyStr(res.data, true); store.raw.del('syncDirty.' + pid); hooks.applied && hooks.applied(true); return { status: 'ok' }; },
      // 서버가 이 세션을 모른다고 답했을 때(보낸 세션이 지금도 그대로일 때만)
      drop(tok, dev2) { const a = acct(); if (a && a.sess === tok) lose(a, dev2); },
      setAcct(o) { const a = acct(), m = store.meta(); if (a) store.setMeta(m.id, { acct: Object.assign({}, a, o) }); },
      async claim() { const a = acct(); if (a) return call('/v1/claim', { id: a.id, sess: a.sess }); },
      // 게임 중 올리기: 자동 저장된 기록을 올린다. 서버 기록을 받아 덮어쓰지는 않는다(판이 어긋나면 메뉴에서 맞춘다)
      async pushGame() { const a = acct(); if (!a || !url() || !T.dirty() || pushing) return { status: 'skip' }; const pid = store.cur();
        pushing = (async () => { const sent = store.get('save'), r = await call('/v1/push', { id: a.id, sess: a.sess, base: a.rev, data: packStr(), game: 1 }); if (store.cur() !== pid) return r;
          if (r.status === 'ok') { store.setMeta(pid, { acct: Object.assign({}, acct() || a, { rev: r.rev, at: r.at }) }); if (store.get('save') === sent) store.raw.del('syncDirty.' + pid); }
          else if (r.err === 'other') lose(a, r.dev); else if (r.err === 'held') hooks.held && hooks.held();
          return r; })();
        try { return await pushing; } finally { pushing = null; } },
      // 로그인 결과를 이 프로필에 반영: useServer면 서버 기록으로 덮어쓰고, 아니면 이 기기 기록을 서버에 올린다
      async link(id, pin, res, useServer) {
        const m = store.meta();
        if (res.status === 'new') { const r = await call('/v1/create', { id, pin, data: packStr() }); if (r.status !== 'ok') return r; store.setMeta(m.id, { acct: { id, sess: r.sess, rev: r.rev } }); store.raw.del('syncDirty.' + m.id); return r; }
        store.setMeta(m.id, { acct: { id, sess: res.sess, rev: res.rev } });
        if (useServer && res.data) { applyStr(res.data, true); store.raw.del('syncDirty.' + m.id); hooks.applied && hooks.applied(); return { status: 'ok' }; }
        store.raw.set('syncDirty.' + m.id, '1'); return T.push(true, true); // 서버 기록을 이 기기 기록으로 바꾼다: 서버가 바꾸기 전 기록을 백업
      },
      async logout() { const a = acct(), m = store.meta(); if (a) await call('/v1/logout', { id: a.id, sess: a.sess }); store.setMeta(m.id, { acct: undefined }); store.raw.del('syncDirty.' + m.id); },
      // 아이디 방식 로그아웃: 아이디 표시는 남기고 이 기기 로그인만 끊는다
      async signOut() { const a = acct(), m = store.meta(); if (!a) return; store.setMeta(m.id, { acct: keepAcct(a, { sess: null, rev: a.rev }) }); await call('/v1/logout', { id: a.id, sess: a.sess }); },
      dirty: () => store.raw.get('syncDirty.' + store.cur()) === '1',
      touch() { if (applying || !acct()) return; store.raw.set('syncDirty.' + store.cur(), '1'); T.schedule(); },
      schedule(ms = 4000) { clearTimeout(timer); timer = setTimeout(() => T.push(), ms); },
      async push(force, bak) {
        const a = acct(); if (!a || !url()) return { err: 'off' }; if (!force && (!T.dirty() || (hooks.busy && hooks.busy()))) return { status: 'skip' };
        if (pushing) return pushing; const pid = store.cur();
        pushing = (async () => { hooks.status && hooks.status('올리는 중'); const r = await call('/v1/push', Object.assign({ id: a.id, sess: a.sess, base: a.rev, data: packStr() }, bak ? { bak: 1 } : {}));
          if (store.cur() !== pid) return r; // 그 사이 프로필이 바뀜
          if (r.status === 'ok') { store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.status && hooks.status('저장됨'); }
          else if (r.err === 'other') lose(a, r.dev);
          else if (r.err === 'stale') { applyStr(r.data, true); store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.applied && hooks.applied(); hooks.status && hooks.status('서버 기록으로 맞춤'); }
          else hooks.status && hooks.status(r.err === 'held' ? '다른 기기에서 하는 중' : r.err === 'net' ? '인터넷 연결 안 됨' : '올리기 실패');
          return r; })();
        try { return await pushing; } finally { pushing = null; } },
      async pull(force) {
        const a = acct(); if (!a || !url()) return { err: 'off' }; if (!force && Date.now() - lastPull < 30000) return { status: 'skip' }; if (hooks.busy && hooks.busy()) return { status: 'skip' };
        lastPull = Date.now(); const pid = store.cur(), r = await call('/v1/pull', { id: a.id, sess: a.sess }); if (store.cur() !== pid) return r;
        if (r.err === 'other') { lose(a, r.dev); return r; }
        if (r.status !== 'ok') return r;
        if (r.rev > a.rev) { if (hooks.busy && hooks.busy()) return { status: 'skip' }; applyStr(r.data, T.dirty()); store.setMeta(pid, { acct: Object.assign({}, a, { rev: r.rev, at: r.at }) }); store.raw.del('syncDirty.' + pid); hooks.applied && hooks.applied(); }
        else if (T.dirty()) await T.push();
        return r; },
      async changePin(newPin, pin) { const a = acct(); if (!a) return { err: 'off' }; return call('/v1/pin', { id: a.id, sess: a.sess, newPin, pin }); }
    };
    store.onChange(() => T.touch());
    return T;
  };
})();
