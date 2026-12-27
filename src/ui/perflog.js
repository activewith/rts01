// perflog.js — 성능 기록(2026-12). 게임마다 프레임 시간을 계산(게임 진행)·그리기·그 밖(브라우저 그리기 반영·쓰레기 수거·대기)으로 나눠 모으고,
// 이 기기의 최근 기록으로 권고를 만든다. 권고는 설정 → '성능 기록'에서 보고 직접 적용한다(자동으로 바꾸지 않는다).
// 게임 계산과 무관(화면 쪽에서만 잰다)해 두 기기 동기화에 영향이 없다. 기록은 이 브라우저 kjh-rts:perf(최근 GAMES판), 기기 옮기기로 옮기지 않는다.
// DOM 없음: node test/perf.js 로 권고 규칙을 검사한다.
(function () {
  const RTS = globalThis.RTS;
  const P = RTS.PERF = {
    GAMES: 20,       // 저장하는 판 수
    RECENT: 5,       // 권고에 쓰는 최근 판 수(지금 버전·지금 설정과 같은 판만)
    MIN_MIN: 2,      // 권고를 내려면 모은 게임 시간이 이 분 이상
    BUCKET: 200,     // 히스토그램: 0~199ms(1ms 칸), 그 이상은 마지막 칸
    BANDS: [0, 40, 80, 120, 160],  // 유닛 수 구간(맵 전체 유닛)
    LONG: 50,        // 긴 프레임(ms) — 20fps 아래
    STALL: 250,      // 멈춤(ms)
  };
  // 권고에 쓰는 설정 묶음(이 값이 같은 판끼리만 합친다)
  P.SET_KEYS = ['lowSpec', 'gl', 'depth', 'fxRich', 'liveParts'];
  const hist = () => new Uint32Array(P.BUCKET + 1);
  const put = (h, ms) => { h[Math.max(0, Math.min(P.BUCKET, Math.round(ms)))]++; };
  P.pct = (h, p) => { let n = 0; for (const v of h) n += v; if (!n) return 0; let k = 0; const want = n * p; for (let i = 0; i < h.length; i++) { k += h[i]; if (k >= want) return i; } return h.length - 1; };
  const total = h => { let n = 0; for (const v of h) n += v; return n; };
  // 멈춤 원인: 직전 프레임에서 오래 걸린 일. 'outside' = 게임 코드 밖(브라우저 칠하기·메모리 정리·다른 앱)
  P.CAUSE = { autosave: '자동 저장', terrain: '지형 굽기', art: '그림 새로 만들기', sim: '게임 계산', draw: '그리기', ui: '화면 정보', outside: '게임 코드 밖' };
  P.cause = w => !w ? 'outside' : w.auto >= 50 ? 'autosave' : w.terrain >= 40 ? 'terrain' : w.miss >= 20 ? 'art' : w.sim >= 100 ? 'sim' : w.draw >= 100 ? 'draw' : w.loop >= 150 ? 'ui' : 'outside';
  const extraLines = r => { const L = []; if (r.gfx) L.push(`그래픽 ${r.gfx}단계(${r.auto ? '자동' : '직접'}) · 캔버스 ${r.canvas || '?'} · 난이도 ${r.diff || '-'} · 진영 ${r.faction || '-'} · 통신 ${r.netType || '?'}`);
    if (r.stalls && r.stalls.length) L.push('멈춤 원인: ' + Object.entries(r.stallBy).map(([k, n]) => `${P.CAUSE[k] || k} ${n}`).join(' · ') + ' / 시각(초):길이(ms) ' + r.stalls.map(x => `${x[0]}:${x[1]} ${P.CAUSE[x[2]] || x[2]}`).join(', '));
    if (r.heap || r.entsMax || r.longTasks) L.push(`메모리(JS) ${r.heap || '?'}MB · 최대 개체 ${r.entsMax || '?'} · 최대 효과 ${r.fxMax || 0} · 긴 작업 ${r.longTasks ? r.longTasks[0] + '회 ' + r.longTasks[1] + 'ms' : '-'}${r.errs ? ` · 오류 ${r.errs}: ${r.errLast}` : ''}`);
    if (r.econ) L.push('경제: ' + r.econ); return L; };
  P.device = function () { const n = typeof navigator !== 'undefined' ? navigator : {}, s = typeof screen !== 'undefined' ? screen : {};
    const ua = String(n.userAgent || ''), m = ua.match(/Android [\d.]+; ([^;)]+)/) || ua.match(/\(([^;)]+)/);
    return { model: m ? m[1].trim().slice(0, 40) : '', cores: n.hardwareConcurrency || 0, mem: n.deviceMemory || 0, gpu: String(RTS.gpuName || '').slice(0, 60), cpu: RTS.cpuBench ? Math.round(RTS.cpuBench) : 0,
      scr: (s.width || 0) + '×' + (s.height || 0), dpr: typeof devicePixelRatio !== 'undefined' ? Math.round(devicePixelRatio * 100) / 100 : 1, app: typeof matchMedia !== 'undefined' && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches }; };

  // 한 판 기록기. frame()은 매 프레임(게임 중, 멈춤·설정 창·화면 가려짐 제외) 부른다.
  P.Tracker = function (info) {
    const t = { info, frames: 0, gap: hist(), sim: hist(), draw: hist(), other: hist(), ui: hist(), long: 0, stall: 0, ms: 0, wait: 0, band: P.BANDS.map(() => ({ n: 0, ms: 0 })), maxU: 0, sumU: 0, nU: 0, cache: null, notes: [], stalls: [], stallBy: {} };
    // work = 직전 프레임에 한 일(멈춤 원인 판정)
    t.frame = (gap, sim, draw, units, waiting, loop, work) => { if (!(loop >= 0)) loop = sim + draw; if (!(gap > 0) || gap > 2000) return; // 2초 넘는 간격은 기기가 잠든 것으로 보고 뺀다
      t.frames++; t.ms += gap; put(t.gap, gap); put(t.sim, sim); put(t.draw, draw); put(t.ui, Math.max(0, loop - sim - draw)); put(t.other, Math.max(0, gap - Math.max(1000 / 60, loop))); // 화면 정보 = 루프 안 나머지(HUD·미니맵·소리), 그 밖 = 16.7ms를 넘긴 시간 중 게임 코드 밖(브라우저가 칠하기·메모리 정리·다른 앱)
      if (gap > P.LONG) t.long++; if (waiting) t.wait += gap;
      if (gap > P.STALL) { t.stall++; const c = P.cause(work); t.stallBy[c] = (t.stallBy[c] || 0) + 1; if (t.stalls.length < 20) t.stalls.push([Math.round(t.ms / 1000), Math.round(gap), c]); }
      if (units >= 0) { t.sumU += units; t.nU++; if (units > t.maxU) t.maxU = units; let b = 0; while (b + 1 < P.BANDS.length && units >= P.BANDS[b + 1]) b++; t.band[b].n++; t.band[b].ms += gap; } };
    t.note = s => { if (!t.notes.includes(s)) t.notes.push(s); };
    t.record = function (extra) { if (t.ms < 30000) return null; // 30초 미만은 버린다
      const fps = h => { const g = P.pct(h, .5); return g ? Math.round(1000 / g) : 0; };
      return Object.assign({ at: Date.now(), min: Math.round(t.ms / 6000) / 10, frames: t.frames,
        fps: Math.round(t.frames / (t.ms / 1000)), fpsLow: P.pct(t.gap, .9) ? Math.round(1000 / P.pct(t.gap, .9)) : 0,
        gap: [P.pct(t.gap, .5), P.pct(t.gap, .9), P.pct(t.gap, .99)], sim: [P.pct(t.sim, .5), P.pct(t.sim, .9), P.pct(t.sim, .99)], draw: [P.pct(t.draw, .5), P.pct(t.draw, .9), P.pct(t.draw, .99)],
        other: [P.pct(t.other, .5), P.pct(t.other, .9)], ui: [P.pct(t.ui, .5), P.pct(t.ui, .9)],
        longPerMin: Math.round(t.long / (t.ms / 60000) * 10) / 10, stallPerMin: Math.round(t.stall / (t.ms / 60000) * 10) / 10, waitPct: Math.round(t.wait / t.ms * 1000) / 10,
        unitsAvg: t.nU ? Math.round(t.sumU / t.nU) : 0, unitsMax: t.maxU, bands: t.band.map((b, i) => b.n > 60 ? { from: P.BANDS[i], fps: Math.round(b.n / (b.ms / 1000)), min: Math.round(b.ms / 6000) / 10 } : null).filter(Boolean),
        cache: t.cache, notes: t.notes, stalls: t.stalls, stallBy: t.stallBy, fpsMid: fps(t.gap) }, t.info, extra || {}); };
    return t; };

  // 최근 기록 묶기: 지금 버전·지금 설정과 같은 판 중 최근 RECENT판(게임 시간 가중)
  const same = (r, set) => P.SET_KEYS.every(k => !!r.set?.[k] === !!set[k]);
  P.pick = (list, set, ver) => list.filter(r => r.ver === ver && same(r, set)).slice(-P.RECENT);
  P.merge = function (rs) { if (!rs.length) return null; const W = rs.reduce((a, r) => a + r.min, 0) || 1, avg = f => Math.round(rs.reduce((a, r) => a + f(r) * r.min, 0) / W * 10) / 10, mx = f => Math.max(...rs.map(f));
    return { games: rs.length, min: Math.round(W * 10) / 10, fps: avg(r => r.fps), fpsLow: avg(r => r.fpsLow), gap90: avg(r => r.gap[1]), sim50: avg(r => r.sim[0]), sim90: avg(r => r.sim[1]), draw50: avg(r => r.draw[0]), draw90: avg(r => r.draw[1]),
      other50: avg(r => r.other[0]), other90: avg(r => r.other[1]), ui90: avg(r => (r.ui || [0, 0])[1]), longPerMin: avg(r => r.longPerMin), stallPerMin: avg(r => r.stallPerMin), waitPct: avg(r => r.waitPct), unitsMax: mx(r => r.unitsMax), duo: rs.some(r => r.duo),
      bands: P.BANDS.map(from => { const b = rs.flatMap(r => r.bands.filter(x => x.from === from)); if (!b.length) return null; const m = b.reduce((a, x) => a + x.min, 0); return { from, fps: Math.round(b.reduce((a, x) => a + x.fps * x.min, 0) / m), min: Math.round(m * 10) / 10 }; }).filter(Boolean),
      hit: rs.some(r => r.cache) ? avg(r => (r.cache ? r.cache.hit : 1) * 100) : null }; };

  // 권고 규칙. kind: ok(문제 없음) · set(설정을 바꾸면 되는 것, set 값으로 적용) · tip(사용자가 할 일) · dev(코드를 고쳐야 하는 것 — 보고서를 개발자에게)
  // 원인 판정: 한 프레임 예산 16.7ms(60fps). 계산 = RTS.step, 그리기 = R.draw(캔버스 명령), 그 밖 = 브라우저가 실제로 픽셀을 칠하는 시간·쓰레기 수거·다른 앱.
  P.advise = function (m, set) { const out = [], add = (kind, id, text, why, val) => out.push({ kind, id, text, why, set: val });
    if (!m || m.min < P.MIN_MIN) return [{ kind: 'wait', id: 'more', text: `기록을 더 모으는 중입니다(${m ? m.min : 0}분 / ${P.MIN_MIN}분).`, why: '지금 버전·지금 화면 설정으로 한 게임 시간을 합칩니다.' }];
    const slow = m.fps < 45 || m.fpsLow < 25 || m.longPerMin > 20, drawBound = m.draw90 >= 10 && m.draw90 >= m.sim90, simBound = m.sim90 >= 10 && m.sim90 > m.draw90, uiBound = m.ui90 >= 10 && m.ui90 > m.draw90 && m.ui90 > m.sim90, otherBound = m.other90 >= 10 && m.other90 > m.sim90 && m.other90 > m.ui90;
    if (!slow && m.stallPerMin < 1) { add('ok', 'ok', `잘 돌아갑니다. 평균 ${m.fps}fps, 느린 순간(하위 10%) ${m.fpsLow}fps.`, `계산 ${m.sim90}ms · 그리기 ${m.draw90}ms(상위 10%)로 한 프레임 예산 16.7ms 안입니다.`);
      if (set.lowSpec && m.fps >= 55 && m.fpsLow >= 45 && m.draw90 <= 6) add('set', 'lowOff', '저사양 모드를 꺼 봐도 됩니다. 꺼서 느려지면 다시 켜세요.', `그리기 여유가 큽니다(상위 10% ${m.draw90}ms).`, { lowSpec: false });
      else if (set.liveParts === false && m.fps >= 55 && m.draw90 <= 6) add('set', 'liveOn', '유닛 부품 움직임을 다시 켜 봐도 됩니다.', `그리기 여유가 큽니다(상위 10% ${m.draw90}ms).`, { liveParts: true }); }
    if (slow && drawBound) { const why = `그리기가 느립니다(상위 10% ${m.draw90}ms, 계산 ${m.sim90}ms).`;
      if (!set.lowSpec) add('set', 'lowOn', '저사양 모드를 켜세요.', why, { lowSpec: true });
      else if (set.liveParts !== false) add('set', 'liveOff', '유닛 부품 움직임을 끄세요(보병 무기·팔이 6단계 그림으로 돌아갑니다).', why, { liveParts: false });
      else if (set.depth) add('set', 'depthOff', '입체감을 끄세요(건물·유닛이 위에서 본 그림이 됩니다).', why, { depth: false });
      else add('dev', 'drawDev', '설정으로 더 낮출 것이 없습니다. 그리기 코드 최적화가 필요합니다.', why); }
    if (slow && simBound) { add('dev', 'simDev', '게임 계산(유닛 이동·길 찾기·AI)이 느립니다. 그래픽 설정으로는 나아지지 않고 계산 코드 최적화가 필요합니다.', `계산 상위 10% ${m.sim90}ms, 그리기 ${m.draw90}ms.`);
      const b = m.bands.filter(x => x.min >= .5), drop = b.find(x => x.fps < 30); if (drop) add('tip', 'units', drop.from > 0 ? `유닛이 맵 전체 ${drop.from}기를 넘으면 ${drop.fps}fps로 떨어집니다. 그때까지는 작은 맵·상대 1명으로 하면 덜 느립니다.` : `유닛 수가 적을 때부터 ${drop.fps}fps 안팎입니다(유닛 수보다 맵·미션 자체가 무겁습니다). 작은 맵·상대 1명으로 하면 덜 느립니다.`, b.map(x => `${x.from}기~ ${x.fps}fps`).join(' · ')); }
    if (slow && uiBound) add('dev', 'uiDev', '화면 정보(위쪽 자원·아래 정보 창·미니맵·소리) 갱신이 느립니다. 이 부분 코드 최적화가 필요합니다.', `화면 정보 ${m.ui90}ms, 계산 ${m.sim90}ms, 그리기 ${m.draw90}ms(상위 10%).`);
    if (slow && otherBound) add('tip', 'other', '게임 코드 밖(브라우저가 화면을 실제로 칠하는 시간·메모리 정리·다른 앱)에서 시간이 많이 듭니다. 다른 앱을 닫고, 홈 화면 앱으로 열고, 기기가 뜨겁거나 절전 모드면 풀어 보세요. 그래픽 설정을 낮추면 칠할 양이 줄어 도움이 될 수 있습니다.', `16.7ms를 넘긴 시간 중 계산·그리기로 설명되지 않는 부분이 ${m.other90}ms(상위 10%)입니다. 브라우저가 실제로 칠하는 시간·메모리 정리·다른 앱이 원인일 수 있습니다.`, drawBound || set.lowSpec ? undefined : { lowSpec: true });
    if (m.stallPerMin >= 1) add('dev', 'stall', `0.25초 넘게 멈추는 일이 분당 ${m.stallPerMin}번 있습니다.`, '그림을 새로 만들거나 메모리를 정리할 때 생기는 멈춤일 수 있습니다. 보고서를 개발자에게 보내 원인을 찾게 하세요.');
    if (m.hit != null && m.hit < 90) add('dev', 'cache', `그림 저장소 적중률이 ${m.hit}%로 낮습니다.`, '같은 그림을 자주 다시 그립니다. 저장소 크기·키 조정이 필요합니다.');
    if (m.duo && m.waitPct >= 5) add('tip', 'wait', `둘이 하기에서 상대 기기를 기다린 시간이 ${m.waitPct}%입니다.`, '상대 기기가 더 느리거나 연결이 늦습니다. 상대 기기의 성능 기록도 확인하세요.');
    if (!out.length) add('ok', 'mixed', `평균 ${m.fps}fps, 하위 10% ${m.fpsLow}fps. 뚜렷한 한 가지 원인은 없습니다.`, `계산 ${m.sim90}ms · 그리기 ${m.draw90}ms(상위 10%).`);
    return out; };

  // 개발자(Claude)에게 붙여 넣을 보고서
  P.report = function (list, set, ver, dev) { const rs = P.pick(list, set, ver), m = P.merge(rs), adv = P.advise(m, set), L = [];
    L.push(`엑스 커맨더 성능 기록 · 버전 ${ver} · ${new Date().toLocaleString(RTS.LOCALE)}`);
    L.push(`기기: ${dev.model || '?'} · 코어 ${dev.cores || '?'} · 메모리 ${dev.mem || '?'}GB · GPU ${dev.gpu || '?'} · 계산 측정 ${dev.cpu || '?'}ms · 화면 ${dev.scr} ×${dev.dpr}${dev.app ? ' · 홈 화면 앱' : ''}`);
    L.push(`설정: ` + P.SET_KEYS.map(k => `${k}=${set[k] === false ? '끔' : set[k] ? '켬' : '끔'}`).join(' '));
    if (m) { L.push(`묶은 기록: ${m.games}판 ${m.min}분 · 평균 ${m.fps}fps · 하위 10% ${m.fpsLow}fps · 긴 프레임(50ms+) 분당 ${m.longPerMin} · 멈춤(250ms+) 분당 ${m.stallPerMin}`);
      L.push(`프레임 상위 10% ${m.gap90}ms · 계산 ${m.sim90}ms(중앙 ${m.sim50}) · 그리기 ${m.draw90}ms(중앙 ${m.draw50}) · 화면 정보 ${m.ui90}ms · 그 밖 ${m.other90}ms · 그림 저장소 적중 ${m.hit ?? '-'}% · 최대 유닛 ${m.unitsMax}${m.duo ? ` · 상대 기다림 ${m.waitPct}%` : ''}`);
      if (m.bands.length) L.push('유닛 수별 fps: ' + m.bands.map(b => `${b.from}기~ ${b.fps}fps(${b.min}분)`).join(' · ')); }
    L.push('권고:'); for (const a of adv) L.push(`- [${{ ok: '좋음', set: '설정', tip: '할 일', dev: '개발', wait: '대기' }[a.kind]}] ${a.text} (${a.why})`);
    if (rs.length) L.push(...extraLines(rs[rs.length - 1]).map(x => '마지막 판 ' + x));
    L.push('최근 판(최신 순):'); for (const r of list.slice(-8).reverse()) L.push(`- ${new Date(r.at).toLocaleString(RTS.LOCALE)} ${r.what || ''} ${r.map || ''} ${r.min}분 · ${r.fps}fps(하위 ${r.fpsLow}) · 계산 ${r.sim.join('/')} · 그리기 ${r.draw.join('/')} · 화면 정보 ${(r.ui || []).join('/')} · 그 밖 ${r.other.join('/')}ms · 유닛 최대 ${r.unitsMax}${r.ver !== ver ? ` · 버전 ${r.ver}` : ''}${r.set && !same(r, set) ? ' · 다른 설정' : ''}${r.notes && r.notes.length ? ' · ' + r.notes.join(', ') : ''}`);
    return L.join('\n'); };

  // 개발자 모드 보고서 목록(2026-12): 한 판 기록을 따로 보내는 글, 여러 건을 한 글로 묶기
  const devLine = d => `기기: ${d.model || '?'} · 코어 ${d.cores || '?'} · 메모리 ${d.mem || '?'}GB · GPU ${d.gpu || '?'} · 계산 측정 ${d.cpu || '?'}ms · 화면 ${d.scr || '?'} ×${d.dpr || '?'}${d.app ? ' · 홈 화면 앱' : ''}`;
  const setLine = set => '설정: ' + P.SET_KEYS.map(k => `${k}=${set && set[k] ? '켬' : '끔'}`).join(' ');
  const when = t => new Date(t).toLocaleString(RTS.LOCALE);
  P.one = function (r, ver) { const m = P.merge([r]), adv = P.advise(m, r.set || {}), L = [];
    L.push(`엑스 커맨더 성능 기록(한 판) · 버전 ${r.ver || '?'}${ver && r.ver !== ver ? ` (지금 버전 ${ver})` : ''} · ${when(r.at)}`);
    L.push(devLine(r.dev || {})); L.push(setLine(r.set));
    L.push(`판: ${r.what || '?'} · 맵 ${r.map || '?'} · ${r.min}분 · 평균 ${r.fps}fps · 하위 10% ${r.fpsLow}fps · 긴 프레임(50ms+) 분당 ${r.longPerMin} · 멈춤(250ms+) 분당 ${r.stallPerMin}`);
    L.push(`프레임 ${r.gap.join('/')}ms(중앙/상위10%/상위1%) · 계산 ${r.sim.join('/')} · 그리기 ${r.draw.join('/')} · 화면 정보 ${(r.ui || []).join('/')} · 그 밖 ${r.other.join('/')}ms`);
    L.push(`유닛 평균 ${r.unitsAvg} · 최대 ${r.unitsMax}${r.cache ? ` · 그림 저장소 적중 ${Math.round(r.cache.hit * 100)}% ${r.cache.mb}MB` : ''}${r.duo ? ` · 둘이 하기 · 상대 기다림 ${r.waitPct}%` : ''}`);
    if (r.bands && r.bands.length) L.push('유닛 수별 fps: ' + r.bands.map(b => `${b.from}기~ ${b.fps}fps(${b.min}분)`).join(' · '));
    if (r.notes && r.notes.length) L.push('메모: ' + r.notes.join(', '));
    L.push(...extraLines(r));
    L.push('권고(이 한 판 기준):'); for (const a of adv) L.push(`- [${{ ok: '좋음', set: '설정', tip: '할 일', dev: '개발', wait: '대기' }[a.kind]}] ${a.text} (${a.why})`);
    return L.join('\n'); };
  // items: [{ title, text }] → 붙여 넣을 한 글. 머리에 건수·보낸 기기·메모
  P.bundle = function (items, head) { const H = [`엑스 커맨더 성능 보고서 묶음 · ${items.length}건 · ${when(Date.now())}`]; if (head) H.push(head);
    return H.join('\n') + '\n\n' + items.map((it, i) => `■ ${i + 1}. ${it.title}\n${it.text}`).join('\n\n────────\n\n'); };
})();
