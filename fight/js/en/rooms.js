// Made from fight01 (tools/op.js). Do not edit here.
// 방 구조: 한 판 = 방 여러 개. 방마다 가는 방향·규칙이 다르다.
// 짧은 표기(plan): R2:steam 오른쪽으로 물결 2개 + 증기, L 왼쪽으로, U·D 승강기 오르기·내리기, S 수정 부수기, C 쫓기는 길, F 갈림길, K 포격전차, W 고철 부수기, B 보스. @테마로 방 배경을 바꾼다.
const PLANS = typeof STORY === 'undefined' ? [
  'R2 L1:steam W F S:steam B', 'R2:belt C K R2:pit B', 'R1:steam U2 F S:pit L2:rain K B'] : [
  'R2 L1 F R1:rain B', 'R1:steam U2 W L1:steam B', 'L2:pit S F R1 B', 'R2:pit L1 K R1 B', 'D2 R1:pit S:steam F B', 'D2:rain R1:pit F S L1 B', 'R1:rain C W L2:steam B',
  'U2 L1:pit F S D1 B', 'R2:rain W L2:belt U1 B', 'L1:pit C F R2:pit B', 'R1 S:rain K U2 B', 'R1:pit@mangrove C K L1:rain F B', 'D2 R1:pit S F L1 B', 'L2 F S:rain R1:pit W B', 'R1 K S:steam U2:rain L1 B',
  'R2 L1:steam W F S:steam B', 'R2:belt C K R2:pit B', 'R1:steam U2 F S:pit L2:rain K B',
  'R1:rain L2 F K S B', 'D2 S:steam L1:pit F U1 B', 'R1:belt U2:steam W L2:belt F B', 'L1:pit S:rain C F R2:pit B', 'D2:rain L1:pit S F K R1 B', 'R1:rain C S:pit K L2 F B', 'D2 L2:pit S:steam F U2:rain R1 B'];
const ROOM_NAME = { U: "Lift: hold out on the way up", D: "Lift: hold out on the way down", S: "Smash all the glowing crystals", C: "It's collapsing behind you! Run", K: "Bonus! Climb into the siege tank", W: "Bonus! Smash the scrap in time", F: "Fork", T: "Treasure path", E: "Trap path" };
function buildRooms(st, n) {
  const pool = st.waves.filter((w) => !w.boss).map((w) => w.foes), bossK = st.waves.find((w) => w.boss).boss, rnd = (() => { let s = 311 + n * 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); let wi = 0;
  const wave = (x) => ({ x, foes: pool[wi++ % pool.length].map((f) => f.slice()) }), IT = ['star', 'juice', 'star', n % 2 ? 'saber' : 'pipe', 'star', 'lunch']; let it = n;
  const mk = (tok) => {
    const [a, th] = tok.split('@'), [b, hz] = a.split(':'), k = b[0], c = +b[1] || 1, r = { k, hz: hz || '', theme: th || st.theme, dir: k === 'L' ? -1 : 'UDSW'.includes(k) ? 0 : 1, waves: [], things: [], hs: [] };
    if (k === 'R' || k === 'L' || k === 'T') { const m = k === 'T' ? 2 : c; r.len = 9 + m * 9; for (let i = 0; i < m; i++) r.waves.push(wave(6 + i * 9)); } else if (k === 'E') r.len = 30; else if (k === 'U' || k === 'D') { r.len = 9; for (let i = 0; i < c + 1; i++) r.waves.push(wave(4.5)); } else if (k === 'S') r.len = 17; else if (k === 'C') r.len = 62; else if (k === 'B') { r.len = 15; r.waves.push({ x: 7, boss: bossK, foes: [] }); } else r.len = k === 'K' ? 112 : 10;
    if (k === 'L') r.waves.forEach((w) => { w.x = r.len - w.x; });
    const put = (kind, x, z, item) => r.things.push([kind, x, z, item]), box = () => ['crate', 'barrel', 'crystal'][Math.floor(rnd() * 3)];
    if ('RLTS'.includes(k)) for (let x = 5; x < r.len; x += k === 'T' ? 3.2 : 6.5) put(box(), x + rnd() * 1.5, rnd() > .35 ? -1.95 : 1.2, k === 'T' ? 'star' : IT[it++ % 6]); if (k === 'T') put('crate', r.len - 1, -1.9, 'lunch'); if (k === 'B') put('crate', 3.5, 1.2, 'lunch'); if (k === 'E') put('crate', 15, 1.2, 'juice');
    if (k === 'S') for (let i = 0; i < 3; i++) put('pylon', 3 + i * 5.6, [-1.6, 1, -1.2][i], 'star');
    if (k === 'C') for (let x = 9; x < 58; x += 4.2) put(box(), x, -1.9 + rnd() * 3.3, rnd() > .25 ? 'star' : 'juice');
    if (k === 'W') put('wreck', 5, -.4, 'star');
    // 함정 자리
    const H = k === 'C' ? 'pit' : k === 'E' ? 'steam' : r.hz; if (H === 'steam') for (let x = 7; x < r.len; x += k === 'E' ? 2.3 : 4.5) r.hs.push({ k: 'steam', x: x + rnd(), z: -1.9 + rnd() * 3.3, r: .75, off: Math.floor(rnd() * 200) });
    if (H === 'pit' || k === 'E') for (let x = k === 'S' ? 5.6 : 8.5; x < (k === 'S' ? 12 : r.len - 1); x += k === 'C' ? 7 : k === 'S' ? 5.6 : 8) r.hs.push({ k: 'pit', x: x + rnd() * (k === 'S' ? .4 : 1.5), z: -1.35 + rnd() * 2, w: k === 'C' ? .95 : 1.15, d: .62 }); if (H === 'belt') r.hs.push({ k: 'belt', v: k === 'L' ? .022 : -.022 }); if (H === 'rain') r.hs.push({ k: 'rain' });
    if (r.dir) r.hs = r.hs.filter((h) => h.k !== 'pit' || (h.x > 6.2 && h.x < r.len - (r.dir < 0 ? 6.2 : 1))); // 들어서는 자리에는 구덩이를 두지 않는다
    return r;
  };
  return st.plan.split(' ').map((t) => t === 'F' ? { k: 'F', a: mk('T'), b: mk('E') } : mk(t));
}
