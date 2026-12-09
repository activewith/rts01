// wildart.js — 원시 지구 짐승 그림(화면 전용, 2026-12, s2arc1.js): 독충, 독침벌레, 날쌘 공룡, 거대 괴수, 우두머리 괴수, 용암 괴수.
// 유닛 그림 규칙은 unitart.js와 같다(원점 = 몸 중심, +x 앞쪽, px). 팀 색은 등줄기 무늬에만 조금 쓴다(짐승은 제 색).
(function () {
  const U = RTS.art.units, { poly, rr, ell, dot, ln, grad, OUT } = RTS.UH, TAU = Math.PI * 2;
  const swing = (s, sp, a) => (s.moving ? Math.sin((s.t || 0) * sp) * a : 0);
  // 마디 다리 3쌍(벌레)
  const legs6 = (c, s, x0, len, col) => { for (let i = 0; i < 3; i++) for (const b of [-1, 1]) { const k = swing(s, .9, 2.2) * (i % 2 ? 1 : -1) * b, x = x0 + i * 3.4;
    ln(c, [x, 2 * b, x + 1.5 + k, (len * .6) * b, x - 1 + k, len * b], OUT, 2.2); ln(c, [x, 2 * b, x + 1.5 + k, (len * .6) * b, x - 1 + k, len * b], col, 1.1); } };
  // 독충: 마디 세 개짜리 갑충. 등에 독 주머니(초록 빛), 큰 집게
  U.w_bug = function (c, p, s) { legs6(c, s, -5, 8, '#3c2a1e');
    ell(c, -7, 0, 5.2, 4.2, grad(c, -12, -4, -2, 4, '#7bd36a', '#2f6b2a')); ell(c, -7, 0, 2.6, 2, 'rgba(190,255,120,.55)', null); // 독 주머니
    ell(c, -1, 0, 4, 3.6, '#4b3a5e'); ln(c, [-1, -3, -1, 3], 'rgba(0,0,0,.35)', .8); ln(c, [-5, 0, 2, 0], p.main, 1);
    ell(c, 4, 0, 3, 2.8, '#5a4370'); dot(c, 5.6, -1.3, .9, '#ffe36b'); dot(c, 5.6, 1.3, .9, '#ffe36b');
    const k = Math.sin((s.t || 0) * .7) * 1.2; for (const b of [-1, 1]) poly(c, [5.5, 1.6 * b, 10.5, (3.6 + k) * b, 9.5, (.4 + k * .3) * b, 7, .9 * b], '#e9d9a8'); };
  // 독침벌레: 부푼 배와 꼬리 독침. 쏠 때 배가 빛난다
  U.w_spit = function (c, p, s) { legs6(c, s, -3, 9, '#3a2b20'); const f = s.firing ? 1 : .55 + .2 * Math.sin((s.t || 0) * .2);
    poly(c, [-17, 0, -12, -2, -12, 2], '#2b1d14'); // 꼬리 독침
    ell(c, -7, 0, 6.5, 5.6, grad(c, -13, -5, -1, 5, '#e3d36a', '#8a6a1c')); for (let i = 0; i < 3; i++) ell(c, -10 + i * 3, 0, .9, 4.6, 'rgba(60,30,10,.45)', null);
    c.globalAlpha = f; ell(c, -7, 0, 3, 2.4, '#b8ff6a', null); c.globalAlpha = 1;
    ell(c, 1, 0, 3.6, 3.2, '#5b4630'); ln(c, [-3, 0, 3, 0], p.main, 1); ell(c, 5.4, 0, 2.8, 2.6, '#6d5338'); dot(c, 6.8, -1.2, .9, '#ff8a5c'); dot(c, 6.8, 1.2, .9, '#ff8a5c');
    for (const b of [-1, 1]) { c.save(); c.globalAlpha = .55; ell(c, -2, 5.5 * b, 6, 2.2, 'rgba(220,240,255,.7)', 'rgba(60,80,100,.5)', .5, -.35 * b); c.restore(); } };
  // 공룡 몸통(위에서 본 모습): 꼬리 → 몸 → 목 → 머리, 뒷다리 두 개가 번갈아 앞뒤로. 크기 S, 색 [등, 배, 줄무늬]
  const dino = (c, p, s, S, col, o) => { o = o || {}; const step = swing(s, o.sp || .45, 3.2 * S), tail = Math.sin((s.t || 0) * (s.moving ? .45 : .12)) * 2.2 * S;
    for (const b of [-1, 1]) { const k = step * b; ell(c, -2 * S + k, 6.2 * S * b, 3.8 * S, 2.4 * S, col[0], OUT, 1); ell(c, 1.6 * S + k, 7 * S * b, 1.8 * S, 1.3 * S, col[2], OUT, .7); for (const t of [-.8, 0, .8]) poly(c, [3.2 * S + k, (7 + t) * S * b, 4.8 * S + k, (7.2 + t * 1.2) * S * b, 3.4 * S + k, (6.6 + t) * S * b], '#efe8d4', OUT, .5); } // 뒷다리·발톱
    poly(c, [-5 * S, -4.2 * S, -13 * S, -2.4 * S + tail * .5, -21 * S, tail, -13 * S, 2.4 * S + tail * .5, -5 * S, 4.2 * S], grad(c, -21 * S, 0, -6 * S, 0, col[2], col[0]), OUT, 1); // 꼬리
    ell(c, -1 * S, 0, 8.4 * S, 6.4 * S, grad(c, -8 * S, -5 * S, 6 * S, 5 * S, col[1], col[0]), OUT, 1.2); // 몸통
    for (let i = 0; i < (o.stripes || 4); i++) ell(c, -6 * S + i * 2.8 * S, 0, 1 * S, 5 * S, col[2], null); // 줄무늬
    ln(c, [-12 * S, 0, 4 * S, 0], p.main, Math.max(1, .7 * S)); // 등줄기(팀 색)
    if (o.arms) for (const b of [-1, 1]) { ln(c, [4.5 * S, 4.4 * S * b, 8.2 * S, 5.2 * S * b], OUT, 2.2 * S); ln(c, [4.5 * S, 4.4 * S * b, 8.2 * S, 5.2 * S * b], col[0], 1.2 * S); }
    ell(c, 7 * S, 0, 3.8 * S, 3.6 * S, col[0], OUT, 1); // 목
    const h = o.head || 1; ell(c, 11.5 * S, 0, 5.4 * S * h, 4 * S * h, grad(c, 8 * S, -3 * S, 15 * S, 3 * S, col[1], col[0]), OUT, 1.1); // 머리
    if (s.firing || o.jaw) { poly(c, [13 * S * h, -1.6 * S, 17 * S * h, -.4 * S, 13 * S * h, .2 * S], '#7a1f1f'); }
    dot(c, 12 * S, -2.3 * S * h, .9 * S, o.eye || '#ffe36b'); dot(c, 12 * S, 2.3 * S * h, .9 * S, o.eye || '#ffe36b'); dot(c, 16 * S * h, -1 * S, .35 * S, OUT); dot(c, 16 * S * h, 1 * S, .35 * S, OUT); ln(c, [13.5 * S * h, -2.6 * S * h, 16.6 * S * h, -.6 * S, 16.6 * S * h, .6 * S, 13.5 * S * h, 2.6 * S * h], 'rgba(30,15,10,.5)', .5 * S); }; // 눈·콧구멍·입선
  U.w_raptor = function (c, p, s) { dino(c, p, s, .95, ['#5f7f34', '#a9c06a', '#3b5420'], { sp: .6 }); poly(c, [9.5, -3, 8, -5.5, 7, -3], '#c94a3a'); }; // 볏
  U.w_rex = function (c, p, s) { dino(c, p, s, 2.05, ['#6b5a3a', '#b9a273', '#4a3a24'], { arms: true, head: 1.25, stripes: 5 });
    for (let i = 0; i < 5; i++) poly(c, [-16 + i * 6, 0, -13 + i * 6, -2.6, -10 + i * 6, 0, -13 + i * 6, 2.6], '#3a2c1a', OUT, .6); }; // 등 가시(등줄기 위)
  // 우두머리 괴수: 거대 괴수보다 크고 붉은 볏·갑옷 판·흉터, 눈이 빛난다
  U.w_alpha = function (c, p, s) { dino(c, p, s, 2.75, ['#4d2a2a', '#a8664a', '#2e1616'], { arms: true, head: 1.3, stripes: 6, eye: '#ff6a3a' });
    for (let i = 0; i < 6; i++) poly(c, [-24 + i * 7, 0, -20 + i * 7, -4, -16 + i * 7, 0, -20 + i * 7, 4], '#b83a24', OUT, .8); // 붉은 볏(등줄기 위)
    for (const [x, y] of [[-6, -5], [0, 4], [-10, 3]]) rr(c, x, y, 5, 3, 1, 'rgba(40,20,20,.55)', null); // 갑옷 판
    ln(c, [26, -5, 31, -1], '#e8d6b0', 1.4); ln(c, [26, 5, 31, 1], '#e8d6b0', 1.4); // 흉터
    const k = .5 + .5 * Math.sin((s.t || 0) * .15); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .25 + .25 * k; dot(c, 33, -5.2, 2.6, '#ff8a4a'); dot(c, 33, 5.2, 2.6, '#ff8a4a'); c.restore(); };
  // 용암 괴수: 검은 바위 덩어리, 틈새로 주황 빛, 등에서 불씨
  U.w_magma = function (c, p, s) { const k = .55 + .45 * Math.sin((s.t || 0) * .18), w = swing(s, .35, 2);
    for (const b of [-1, 1]) ell(c, -2 + w * b, 9 * b, 4.6, 3.6, '#2a2220');
    poly(c, [-13, -6, -6, -12, 5, -11, 13, -5, 14, 5, 6, 12, -6, 12, -13, 6], grad(c, -13, -12, 14, 12, '#4a3c36', '#1c1614'), OUT, 1.3);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .6 + .4 * k; for (const L of [[-9, -2, -3, -6, 3, -3], [-6, 5, 0, 2, 7, 6], [2, -8, 6, -2, 11, 1]]) ln(c, L, '#ff7a2a', 1.6); c.globalAlpha = .5 * k; dot(c, 0, 0, 5, '#ffb04a'); c.restore();
    ell(c, 10, 0, 4, 3.6, '#3a2e2a'); dot(c, 12, -1.5, 1, '#ffd36a'); dot(c, 12, 1.5, 1, '#ffd36a'); ln(c, [-8, 0, 4, 0], p.main, 1);
    if (s.firing) { c.save(); c.globalCompositeOperation = 'lighter'; dot(c, 15, 0, 3, '#ffcf6a'); c.restore(); } };
  // 심해 괴수(2026-12, 2부): 둥근 몸통과 꿈틀대는 촉수 여덟, 잿빛에 홀린 눈
  U.w_kraken = function (c, p, s) { const t = s.t || 0; c.save(); c.scale(2.2, 2.2);
    for (let i = 0; i < 8; i++) { const a = Math.PI + (i - 3.5) * .32, L = 18 + (i % 2) * 4, pts = []; for (let j = 0; j <= 5; j++) { const q = j / 5, wv = Math.sin(t * .2 + i + q * 4) * 3 * q; pts.push(Math.cos(a) * L * q - Math.sin(a) * wv - 2, Math.sin(a) * L * q + Math.cos(a) * wv); }
      ln(c, pts, OUT, 4.2); ln(c, pts, i % 2 ? '#7a5f8a' : '#6a527a', 2.6); }
    ell(c, 2, 0, 11, 9.5, grad(c, -8, -9, 12, 9, '#9a7aa8', '#3e2c4c'), OUT, 1.3); for (let i = 0; i < 4; i++) dot(c, -3 + i * 3, (i % 2 ? 4 : -4), 1.4, 'rgba(240,220,255,.35)');
    ln(c, [-6, 0, 10, 0], p.main, 1); const k = .6 + .4 * Math.sin(t * .15); c.save(); c.globalAlpha = k; dot(c, 9, -3.4, 1.8, '#c8c8d8'); dot(c, 9, 3.4, 1.8, '#c8c8d8'); c.restore(); c.restore(); };
})();
