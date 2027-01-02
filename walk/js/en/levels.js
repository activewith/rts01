// 스테이지 자료. 목록은 모두 [x, y, 너비, 높이].
// wood = 뚫리는 바위, metal = 암벽, ore = 광석(뚫으면 광석 +4), cut = 깎은 빈 곳, deep = 깊은 물, shallow = 얕은 물, ash = 잿빛 웅덩이
// energy = [첫째 몫, 둘째 몫] (혼자면 합쳐서), need = 도착해야 할 인원, f = 진영(0 개척단, 1 철갑회, 2 포자군락), sol = 검증된 풀이
(function (root) {
const A = (f, from, dir, box, n = 10) => ({ f, from, dir, box, n });
root.STAGES = [
  { name: "First March", bg: 'mine', tip: "Bridge the broken tunnel with Steel Plates or a Jump Pad.", need: 8, energy: [4, 4], par: 3,
    wood: [[0, 10, 26, 4]], cut: [[11, 10, 3, 3]], deep: [[11, 12, 3, 1]],
    teams: [A(0, [2, 9], 1, [23, 9])], sol: [[1, 10, 9]] },
  { name: "High Tunnel", bg: 'mine', tip: "A Steam Vent lifts cadets up to seven tiles.", need: 8, energy: [2, 4], par: 4,
    wood: [[0, 12, 26, 2]], metal: [[17, 6, 9, 6]],
    teams: [A(1, [2, 11], 1, [23, 5])], sol: [[6, 16, 11]] },
  { name: "Into the Lode", bg: 'mine', tip: "Drill through the floor. Mining glowing ore gives you 4 ore.", need: 8, energy: [0, 2], par: 4,
    wood: [[0, 4, 26, 1], [0, 8, 26, 1], [0, 12, 26, 2]], metal: [[8, 5, 1, 3]], ore: [[6, 8, 1, 1], [7, 4, 1, 1], [20, 4, 1, 1]], deep: [[15, 12, 9, 1]],
    teams: [A(0, [2, 3], 1, [3, 11])], sol: [[3, 7, 4], [3, 6, 8]] },
  { name: "Dizzy Cliff", bg: 'canyon', tip: "Falling six tiles or more hurts. Lay down a Crash Mat.", need: 8, energy: [2, 5], par: 5, coop: true,
    wood: [[0, 12, 26, 2], [0, 4, 9, 1], [15, 0, 2, 12]],
    teams: [A(0, [2, 3], 1, [23, 11])], sol: [[2, 9, 11], [3, 15, 11], [3, 16, 11]] },
  { name: "Turn Back", bg: 'canyon', tip: "Signs change the direction of passing cadets.", need: 8, energy: [4, 3], par: 5, coop: true,
    wood: [[0, 12, 26, 2]], metal: [[0, 7, 13, 1]], cut: [[7, 12, 3, 2]], deep: [[7, 13, 3, 1], [20, 12, 5, 1]],
    teams: [A(2, [4, 6], 1, [2, 11])], sol: [[4, 15, 11], [1, 10, 11]] },
  { name: "Shallow Ford", bg: 'canyon', tip: "You can't build on shallow water, and it slows cadets. Only the Spore Colony walks at full speed.", need: 16, energy: [3, 5], par: 6, coop: true,
    wood: [[0, 12, 26, 2]], metal: [[19, 6, 7, 1]], shallow: [[6, 11, 5, 1], [13, 11, 4, 1]], cut: [[11, 12, 2, 1]], deep: [[11, 12, 2, 1]],
    teams: [A(1, [2, 11], 1, [22, 5]), A(2, [1, 11], 1, [24, 5])], sol: [[0, 11, 12], [0, 12, 12], [6, 18, 11]] },
  { name: "Ashen Pool", bg: 'fortress', tip: "Dark ash swallows cadets. A Light Tower lights four tiles around it.", need: 8, energy: [3, 3], par: 5, coop: true,
    wood: [[0, 12, 26, 2], [0, 3, 6, 1], [16, 0, 1, 12]], ash: [[8, 11, 4, 1]],
    teams: [A(1, [2, 2], 1, [23, 11])], sol: [[7, 12, 11], [3, 16, 11]] },
  { name: "Crossed Paths", bg: 'canyon', tip: "Two squads head for different gates. Jump Pads leap over steam.", need: 16, energy: [7, 9], par: 14, coop: true,
    wood: [[0, 12, 26, 2]], metal: [[0, 6, 6, 1], [20, 6, 6, 1]],
    teams: [A(0, [2, 11], 1, [23, 5]), A(1, [23, 11], -1, [2, 5])], sol: [[6, 19, 11], [6, 6, 11], [1, 21, 11], [1, 4, 11]] },
  { name: "Long March", bg: 'mine', tip: "Cadets walk past gates that aren't their color.", need: 16, energy: [7, 3], par: 12, coop: true,
    wood: [[0, 12, 26, 2], [0, 4, 6, 1], [9, 0, 1, 12]], ore: [[9, 11, 1, 1]], metal: [[17, 7, 4, 7], [23, 7, 3, 7]], cut: [[12, 12, 3, 2], [21, 7, 2, 7]], deep: [[12, 13, 3, 1], [21, 13, 2, 1]],
    teams: [A(0, [2, 3], 1, [18, 6]), A(2, [1, 3], 1, [24, 6])], sol: [[2, 6, 11], [3, 9, 11], [1, 11, 11], [6, 16, 11], [0, 21, 7], [0, 22, 7]] },
  { name: "Double Fortress", bg: 'fortress', tip: "Find a spot where one Light Tower lights both floors.", need: 16, energy: [7, 9], par: 14, coop: true,
    wood: [[0, 12, 26, 2]], metal: [[10, 8, 6, 1], [16, 2, 10, 1], [0, 5, 9, 1]], deep: [[12, 12, 2, 1]], ash: [[11, 7, 3, 1], [15, 11, 3, 1]],
    teams: [A(1, [1, 11], 1, [24, 1]), A(2, [24, 11], -1, [1, 4])], sol: [[7, 14, 7], [6, 9, 11], [6, 15, 7], [1, 14, 11]] },
  { name: "Gate of Records", bg: 'fortress', tip: "Final training. Mine the ore first to open the way.", need: 16, energy: [8, 10], par: 23, coop: true, time: 180,
    wood: [[0, 11, 26, 3], [7, 0, 1, 11], [18, 0, 1, 11]], ore: [[7, 4, 1, 1], [18, 4, 1, 1]], metal: [[0, 5, 7, 1], [19, 5, 7, 1]], cut: [[12, 11, 2, 3]], deep: [[12, 13, 2, 1]], ash: [[10, 10, 2, 1], [14, 10, 2, 1]],
    teams: [A(0, [1, 10], 1, [24, 4]), A(2, [24, 10], -1, [1, 4])],
    sol: [[3, 7, 4], [3, 18, 4], [3, 7, 10], [3, 18, 10], [6, 17, 10], [6, 8, 10], [2, 16, 10], [2, 9, 10], [0, 12, 11], [0, 13, 11], [7, 12, 10]] },
];
const mirror = o => {
  const r = { ...o }, m = l => (l || []).flatMap(([x, y, w, h]) => [[x, y, w, h], [26 - x - w, y, w, h]]);
  for (const k of ['wood', 'metal', 'cut', 'deep', 'shallow', 'ash', 'ore']) r[k] = m(o[k]);
  r.teams = [A(0, o.from, 1, [25 - o.box[0], o.box[1]], 36), A(1, [25 - o.from[0], o.from[1]], -1, o.box, 36)]; return r;
};
root.ARENAS = [
  mirror({ name: "Facing Tunnels", bg: 'mine', tip: "Get across the deep water first. You can also mine ore in the floor.", every: 75, time: 120,
    wood: [[0, 10, 13, 4]], ore: [[5, 11, 1, 1], [9, 12, 1, 1]], metal: [[0, 5, 5, 1]], cut: [[12, 10, 1, 3]], deep: [[12, 12, 1, 1]], from: [1, 4], box: [1, 9] }),
  mirror({ name: "Canyon Ford", bg: 'canyon', tip: "You can't build on the ford. The upper path needs steam.", every: 75, time: 120,
    wood: [[0, 12, 13, 2], [8, 7, 5, 1]], metal: [[0, 7, 4, 1]], shallow: [[12, 11, 1, 1], [5, 11, 2, 1]], cut: [[10, 12, 2, 2]], deep: [[10, 13, 2, 1]], from: [1, 6], box: [1, 11] }),
  mirror({ name: "Fortress Wall", bg: 'fortress', tip: "Cadets that bounce off the wall walk into the enemy gate. Break through first.", every: 75, time: 120,
    wood: [[0, 11, 13, 3], [9, 4, 1, 7]], ore: [[9, 9, 1, 1]], metal: [[0, 6, 4, 1]], ash: [[12, 10, 1, 1]], from: [1, 5], box: [1, 10] }),
];
})(typeof window === 'undefined' ? globalThis : window);
