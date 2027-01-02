// gates.js — 시즌과 특별 작전을 잇는 순서(2027-01-01, 2027-01-02 「빛의 주먹」 더함). 특별 작전은 건너뛸 수 없는 이야기의 한 장이다. 화면은 src/ui/app/flow.js.
//   시즌 1 최종장(h3) → 광맥 깨기 3장(차원문 조각) → 시즌 2 프롤로그 「차원문이 열리다」 → … → 시즌 2 최종장(s2c_5) → 빛의 주먹 3장(빛의 등불) → 빛의 원정 포자군락 3장(기억의 열쇠) → 시즌 3
// 완료 표시는 캠페인 기록 p.done에 넣는다. 특별 작전 기록(brk·fist·special)에서 옮겨 적으므로, 먼저 깨 둔 기록도 그대로 인정된다.
// 이미 다음 시즌을 시작한 기기(프롤로그를 깬 기록)는 잠그지 않는다.
(function () {
  const mark = { best: 0, level: 'normal', sp: 1 };
  RTS.FLOW = { brk: { id: 'sp_brk', need: 'h3', next: 's2_0' }, fist: { id: 'sp_fist', need: 's2c_5' }, exp: { id: 's3_sp', need: 's2c_5', next: 's3_0', fac: 'swarm', ch: 2 } };
  const has = (p, id) => !!(p.done && p.done[id] && p.done[id].learn !== false);
  RTS.flowDone = (p, k) => { const F = RTS.FLOW[k]; return has(p, F.id) || has(p, F.next); };
  // 빛의 원정보다 먼저 「빛의 주먹」을 깰 차례인가. 원정을 한 장이라도 깼거나 시즌 3을 시작한 기록, 3D를 못 쓰는 기기(rec.skip)는 건너뛴다
  RTS.fistNeed = function (p, special, rec) { const F = RTS.FLOW, ch = special && special.ch; return has(p, F.fist.need) && !has(p, F.fist.id) && !RTS.flowDone(p, 'exp') && !(rec && rec.skip) && !(ch && Object.keys(ch).some(k => (ch[k].medals || []).includes('clear'))); };
  // 특별 작전 기록을 보고 완료 표시를 넣는다. 새로 넣었으면 true
  RTS.flowSync = function (p, brk, special, fist) { const F = RTS.FLOW, b = RTS.BK && RTS.BK.CHAPTERS.pioneers, s = RTS.SP && RTS.SP.CHAPTERS[F.exp.fac][F.exp.ch]; let ch = false;
    const put = k => { if (!has(p, F[k].id)) { p.done[F[k].id] = Object.assign({}, mark); ch = true; } };
    const won = (rec, C, key) => !!(C && rec && rec.ch && rec.ch[C.id] && (rec.ch[C.id][key] || []).includes('clear'));
    if (has(p, F.brk.need) && b && won(brk, b[b.length - 1], 'stars')) put('brk');
    if (has(p, F.fist.need) && fist && fist.end) put('fist');
    if (has(p, F.exp.need) && won(special, s, 'medals')) put('exp');
    return ch; };
})();
