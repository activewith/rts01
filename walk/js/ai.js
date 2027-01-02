// AI 상대: 후보 수를 몇 개 골라 실제 규칙 엔진으로 미리 돌려 보고 가장 이득인 수를 둔다.
(function (root) {
const LV = { easy: { n: 10, gap: 150, look: 360, min: 2 }, normal: { n: 26, gap: 80, look: 420, min: 1 }, hard: { n: 60, gap: 40, look: 480, min: .5 } };
function create(level, p, rnd) {
  const L = LV[level] || LV.normal; let wait = 60, job = null;
  const r = n => Math.floor((rnd || Math.random)() * n), foe = 1 - p;
  const worth = (s, ticks) => {
    for (let i = 0; i < ticks && !s.over; i++) Sim.step(s);
    let v = s.score[p] - s.score[foe];
    for (const m of s.toys) { const b = s.teams[m.team].box, q = 1 - Math.min(40, Math.abs(m.x - b[0]) + Math.abs(m.y - b[1])) / 40; v += (m.team === p ? .4 : -.4) * q; }
    return v;
  };
  return {
    // 매 틱 한 번 부른다. 둘 수가 정해지면 [도구, x, y], 아니면 null
    think(s) {
      if (job) {
        for (let k = 0; k < 3 && job.i < job.list.length; k++, job.i++) {
          const c = job.list[job.i], t = Sim.clone(job.s);
          if (!Sim.apply(t, p, c[0], c[1], c[2])) continue;
          const v = worth(t, L.look) - Sim.TOOLS[c[0]].cost * .12;
          if (v > job.best) { job.best = v; job.pick = c; }
        }
        if (job.i < job.list.length) return null;
        const c = job.pick; job = null; wait = L.gap; return c;
      }
      if (--wait > 0) return null;
      if (!s.toys.length || s.energy[p] < 1) { wait = 15; return null; }
      const snap = Sim.clone(s), list = [];
      for (let g = 0; g < L.n * 6 && list.length < L.n; g++) {
        const m = s.toys[r(s.toys.length)], x = m.x + m.dir * r(7), y = m.y + r(3) - 1, t = r(8);
        if (!Sim.check(s, p, t, x, y)) list.push([t, x, y]);
      }
      job = { s: snap, list, i: 0, pick: null, best: worth(Sim.clone(snap), L.look) + L.min * .5 };
      return null;
    },
  };
}
root.AI = { create };
})(typeof window === 'undefined' ? globalThis : window);
