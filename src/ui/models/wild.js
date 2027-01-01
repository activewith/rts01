// models/wild.js — 숨은 상점에서 부르는 야생 괴물 모형(2027-01-01). 도구와 좌표는 model3d.js 머리말
(function () {
  // 모래벌레: 모래를 뚫고 솟은 굵은 몸통 마디, 세 갈래로 벌어지는 이빨 입
  RTS.model('d_worm', { r: 30, anim: true, draw(m, s, P) { const q = Math.sin(m.t * .07), f = s.fire ? 1 : 0, A = '#b8764a', B = '#8f5636', BONE = '#f6ead0';
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; m.ball(Math.cos(a) * 25, Math.sin(a) * 22, 1.5, [8, 7, 4], i % 2 ? '#c9a468' : '#b08a52', { d: -6 }); }
    const seg = [[-9, 0, 13], [-10, 9, 13], [-8, 18, 12.4], [-4, 27, 11.8], [2 + f * 4, 35, 11.4], [9 + f * 7, 40, 11]]; seg.forEach(([x, z, r], i) => { m.ball(x, q * i * .7, z, [r, r, r * .8], i % 2 ? B : A, { d: i }); if (i > 1) m.ball(x - r * .55, q * i * .7, z + r * .5, [r * .4, r * .5, r * .3], P.main, { d: i + 2 }); });
    const hx = 17 + f * 9, y = q * 4, z = 41 - f * 3; m.ball(hx, y, z, [6, 9, 9], '#4a1420', { d: 9 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, c = Math.cos(a), n = Math.sin(a); m.limb([hx - 2, y + c * 9, z + n * 9], [hx + 9 + f * 2, y + c * (5 + f * 6), z + n * (5 + f * 6)], 3.2, .5, BONE, { d: 11 }); }
    m.both(k => m.glow(hx - 7, y + k * 9.5, z + 6, 1.9, '#ffd84a', { d: 12 })); } });
})();
