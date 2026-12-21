// 성능 기록: 한 판 기록 만들기, 최근 기록 묶기, 원인별 권고(perflog.js). node test/perf.js
globalThis.RTS = {}; require('../src/ui/perflog.js'); const P = RTS.PERF;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('실패:', m); } };
const SET = { lowSpec: true, gl: true, depth: true, fxRich: true, liveParts: true };
// gap·sim·draw를 주고 n프레임 기록
function game(n, f, extra) { const t = P.Tracker(Object.assign({ ver: 'v1', set: SET, what: '혼자 하기', map: 'ridge', duo: false }, extra));
  for (let i = 0; i < n; i++) { const [g, s, d, u, w] = f(i); t.frame(g, s, d, u, w); } return t.record(); }
const kinds = a => a.map(x => x.id);

// 30초 미만은 버린다
ok(game(600, () => [16.7, 2, 3, 20]) === null, '30초 미만 버림');
// 부드러운 판
const smooth = game(60 * 60 * 3, () => [16.7, 2, 3, 30]);
ok(smooth && smooth.fps >= 59 && smooth.fps <= 61, '부드러운 판 fps ' + (smooth && smooth.fps));
ok(smooth.sim[0] === 2 && smooth.draw[0] === 3 && smooth.other[1] === 0, '계산·그리기·그 밖 나누기');
let a = P.advise(P.merge(P.pick([smooth], SET, 'v1')), SET);
ok(a[0].kind === 'ok', '부드러우면 좋음'); ok(kinds(a).includes('lowOff'), '저사양 끄기 시험 권고');
// 다른 버전·다른 설정은 묶지 않는다
ok(P.pick([smooth], SET, 'v2').length === 0, '다른 버전 제외');
ok(P.pick([smooth], Object.assign({}, SET, { depth: false }), 'v1').length === 0, '다른 설정 제외');
ok(P.advise(P.merge([]), SET)[0].kind === 'wait', '기록 없음 → 모으는 중');
// 그리기가 느린 판 → 저사양 켜짐이면 부품 움직임 끄기
const drawSlow = game(30 * 60 * 3, i => [40, 3, 22 + (i % 5), 60]);
a = P.advise(P.merge([drawSlow]), SET); ok(kinds(a).includes('liveOff'), '그리기 느림 → 부품 끄기 ' + kinds(a));
a = P.advise(P.merge([drawSlow]), Object.assign({}, SET, { lowSpec: false })); ok(kinds(a).includes('lowOn'), '그리기 느림·저사양 꺼짐 → 저사양 켜기');
a = P.advise(P.merge([drawSlow]), Object.assign({}, SET, { liveParts: false, depth: false })); ok(kinds(a).includes('drawDev'), '더 낮출 것 없음 → 개발');
ok(a.find(x => x.id === 'drawDev').set === undefined, '개발 권고는 적용 버튼 없음');
// 계산이 느린 판 → 개발 + 유닛 수 구간
const simSlow = game(25 * 60 * 4, i => { const u = i < 25 * 60 * 2 ? 50 : 130; return [u > 100 ? 55 : 22, u > 100 ? 30 : 8, 4, u]; });
a = P.advise(P.merge([simSlow]), SET); ok(kinds(a).includes('simDev'), '계산 느림 → 개발 ' + kinds(a)); ok(!kinds(a).includes('liveOff'), '계산 느림이면 그래픽 끄기 권고 없음');
ok(kinds(a).includes('units') && /120기/.test(a.find(x => x.id === 'units').text), '유닛 수 구간 ' + JSON.stringify(simSlow.bands));
// 그 밖(브라우저)이 느린 판
const other = game(30 * 60 * 3, () => [45, 3, 4, 40]);
a = P.advise(P.merge([other]), SET); ok(kinds(a).includes('other'), '그 밖 느림 → 할 일 ' + kinds(a) + ' other90=' + other.other[1]);
// 멈춤·둘이 하기 기다림
const stall = game(60 * 60 * 3, i => [i % 1800 === 0 ? 400 : 16.7, 2, 3, 30, i % 10 === 0], { duo: true });
a = P.advise(P.merge([stall]), SET); ok(kinds(a).includes('stall'), '멈춤 ' + stall.stallPerMin); ok(kinds(a).includes('wait'), '상대 기다림 ' + stall.waitPct);
// 멈춤 원인 기록
{ const t = P.Tracker({ ver: 'v1', set: SET }); for (let i = 0; i < 2000; i++) t.frame(i === 100 ? 400 : i === 200 ? 500 : 16.7, 2, 3, 30, false, 5, i === 100 ? { terrain: 60 } : i === 200 ? { auto: 300 } : null); const r = t.record(); ok(r.stallBy.terrain === 1 && r.stallBy.autosave === 1 && r.stalls.length === 2, '멈춤 원인 ' + JSON.stringify(r.stallBy)); ok(/지형 굽기/.test(P.one(r, 'v1')), '원인 문구'); }
// 2초 넘는 간격(잠듦)은 빼고 센다
const sleep = game(60 * 60, i => [i === 100 ? 60000 : 16.7, 2, 3, 30]); ok(sleep.min < 1.1 && sleep.stallPerMin === 0, '잠든 간격 제외');
// 묶기: 게임 시간 가중
const m = P.merge([smooth, drawSlow]); ok(m.games === 2 && m.fps < 60 && m.fps > 25, '묶기 가중 ' + m.fps);
// 유닛 수가 적을 때부터 느리면 '0기를 넘으면'이라고 쓰지 않는다
const allSlow = game(25 * 60 * 3, () => [60, 34, 11, 20]);
a = P.advise(P.merge([allSlow]), SET); const tu = a.find(x => x.id === 'units'); ok(tu && !/0기를 넘으면/.test(tu.text), '0기 구간 문구 ' + (tu && tu.text));
// 보고서
const rep = P.report([smooth, drawSlow], SET, 'v1', { model: 'SM-T225', cores: 8, mem: 3, gpu: 'PowerVR Rogue GE8320', cpu: 120, scr: '1340×800', dpr: 1.5 });
ok(/SM-T225/.test(rep) && /권고:/.test(rep) && /최근 판/.test(rep), '보고서');
// 개발자 모드 목록: 한 판 보고서·묶음
const one = P.one(Object.assign({}, drawSlow, { dev: { model: 'SM-T225', cores: 8, mem: 3 } }), 'v2');
ok(/한 판/.test(one) && /SM-T225/.test(one) && /지금 버전 v2/.test(one) && /권고\(이 한 판 기준\)/.test(one) && /부품 움직임/.test(one), '한 판 보고서\n' + one);
ok(!/지금 버전/.test(P.one(smooth, 'v1')), '같은 버전이면 버전 차이 표시 없음');
const bd = P.bundle([{ title: 'A', text: 'aaa' }, { title: 'B', text: 'bbb' }], '메모: 끊김');
ok(/2건/.test(bd) && /메모: 끊김/.test(bd) && /■ 1\. A\naaa/.test(bd) && /■ 2\. B\nbbb/.test(bd), '묶음');
console.log(fail ? `성능 기록 검사 실패 ${fail}건` : '성능 기록 검사 통과');
process.exit(fail ? 1 : 0);
