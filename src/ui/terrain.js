// terrain.js — 지형 굽기(화면 전용). 게임 시작 때 한 번 계산해 큰 그림 한 장으로 만든다.
// 높이맵 → 햇빛(왼쪽 위) 명암 → 절벽 그림자 → 절벽 기슭 어두움 → 질감·자잘한 돌·풀.
// 타일 판정(통행)은 그대로이고 그림만 바뀐다. 시드는 G.seed라 두 기기에서 같은 그림이 나온다(달라도 게임에는 영향 없음).
RTS.TERRAIN_DECOR = { // 테마별 장식: 풀(grass), 얼음 조각(ice), 마른 덤불(dry), 이끼 포자(spore)
  dusk: { kind: 'grass', tuft: ['#4f7466', '#5f8576', '#3d5f55'], pebble: ['#27353d', '#4a5f66'] },
  ochre: { kind: 'dry', tuft: ['#8c6a3c', '#a17a46', '#5e4428'], pebble: ['#3c2a20', '#8d6b4a'] },
  frost: { kind: 'ice', tuft: ['#d8e6f0', '#eef6fb', '#b6cada'], pebble: ['#3a4a5e', '#8fa3b6'] },
  moss: { kind: 'grass', tuft: ['#5d8a4e', '#6f9c5c', '#3f6538'], pebble: ['#232c25', '#4b5a48'] },
  void: { kind: 'ice', tuft: ['#b48cff', '#d7c2ff', '#7a5cc8'], pebble: ['#1c1530', '#5a4590'] }, // 차원 미로: 보라 결정 조각
  jungle: { kind: 'grass', tuft: ['#5f9c3c', '#7ab84a', '#3c6a2a'], pebble: ['#2a2420', '#5c5248'] },
};
RTS.WATER_COL = ['#24506a', '#4a8a90']; // 테마에 water가 없을 때 [깊은 물, 얕은 물]
// 지형 그림 판 번호: 그림 모양을 바꾸면 올린다(기기에 저장해 둔 지형 그림을 버리고 다시 굽게 된다. render.js)
RTS.TERRAIN_VER = 4; // 4: 큰 맵 그림 줄이기, 경사로 옆 절벽(2027-01)
// 땅 그림 배율(월드 px 대비). 한 변이 4096px를 넘으면 태블릿 그래픽 칩(A7 Lite 등)이 그림을 몰래 줄여, 땅만 눌리고 유닛·건물은 제자리에 있어 절벽을 지나다니는 것처럼 보인다(계단 협곡 144칸 = 4608px). 칸마다 정수 px이 되게 줄인다
RTS.BAKE_MAX = 4096;
RTS.bakeScale = (G, low) => Math.min(low ? .5 : 1, Math.floor(RTS.BAKE_MAX / Math.max(G.w, G.h)) / 32);
// // 2: 물(2026-12), 3: 물 깊이·물가 거품·젖은 기슭·물가 장식(2026-12-06)
// 굽기는 제너레이터다(2026-11-30). 몇 줄마다 yield 하므로 render.js가 한 프레임에 몇 ms씩 나눠 진행한다.
//   한 번에 굽던 때는 A7 Lite 최종장에서 화면이 약 25초 멈췄다(둘이 하기 연결 기록). RTS.bakeTerrainHD는 끝까지 한 번에 도는 예전 방식(검사·혼자 쓰기용).
RTS.bakeTerrainGen = function* (G, th, themeId, low) {
  const TS = 32, SC = low ? 4 : 2, OUT = RTS.bakeScale(G, low), W = G.w * TS / SC, H = G.h * TS / SC, N = W * H;
  let s = (G.seed * 9301 + 49297) >>> 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const gP = th.ground.map(hex), sP = th.sand.map(hex), rP = th.rock.map(hex).map(c => { const g = (c[0] + c[1] + c[2]) / 3; return c.map(v => v + (g - v) * .4); }); // 암벽은 채도를 조금 뺀다
  // 값 노이즈: 256×256 무작위 격자를 부드럽게 보간. 성긴 격자(8px마다)에서만 계산하고 사이는 선형 보간한다.
  const T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = r();
  const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = T[((yi & 255) << 8) | (xi & 255)], b = T[((yi & 255) << 8) | ((xi + 1) & 255)], c = T[(((yi + 1) & 255) << 8) | (xi & 255)], d = T[(((yi + 1) & 255) << 8) | ((xi + 1) & 255)];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const fbm = (x, y, o) => { let v = 0, amp = .5, f = 1, t = 0; for (let i = 0; i < o; i++) { v += noise(x * f + i * 17.3, y * f - i * 9.1) * amp; t += amp; amp *= .5; f *= 2.03; } return v / t; };
  const CG = 4, CW = Math.ceil(W / CG) + 2, CH = Math.ceil(H / CG) + 2; // 성긴 격자: 4표본(8px)마다
  const nA = new Float32Array(CW * CH), nB = new Float32Array(CW * CH), nC = new Float32Array(CW * CH);
  for (let y = 0; y < CH; (++y & 3) || (yield)) for (let x = 0; x < CW; x++) { const i = y * CW + x, px = x * CG * SC, py = y * CG * SC;
    nA[i] = fbm(px / 420, py / 420, 4); nB[i] = fbm(px / 90, py / 90, 3); nC[i] = fbm(px / 46 + 50, py / 46 + 50, 2); }
  const cg = (A, x, y) => { const fx = x / CG, fy = y / CG, xi = fx | 0, yi = fy | 0, u = fx - xi, v = fy - yi, i = yi * CW + xi;
    return A[i] * (1 - u) * (1 - v) + A[i + 1] * u * (1 - v) + A[i + CW] * (1 - u) * v + A[i + CW + 1] * u * v; };
  // 타일 값을 타일 중심 사이에서 이중 선형 보간(바깥은 암벽)
  const tileAt = (tx, ty, k) => (tx < 0 || ty < 0 || tx >= G.w || ty >= G.h) ? (k === 1 ? 1 : 0) : (G.tiles[ty * G.w + tx] === k ? 1 : 0);
  const field = function* (k) { const F = new Float32Array(N), K = SC / TS;
    for (let y = 0; y < H; (++y & 1) || (yield)) { const ty = (y + .5) * K - .5, y0 = Math.floor(ty), v = ty - y0;
      for (let x = 0; x < W; x++) { const tx = (x + .5) * K - .5, x0 = Math.floor(tx), u = tx - x0;
        F[y * W + x] = tileAt(x0, y0, k) * (1 - u) * (1 - v) + tileAt(x0 + 1, y0, k) * u * (1 - v) + tileAt(x0, y0 + 1, k) * (1 - u) * v + tileAt(x0 + 1, y0 + 1, k) * u * v; } }
    return F; };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rockV = yield* field(1), sandV = yield* field(2);
  // 물(2026-12): 깊은 물(4)·얕은 물(5) 칸을 보간해 물가를 부드럽게. 물은 땅보다 낮게(명암·물가 그림자) 칠한다
  const hasW = G.water, deepV = hasW ? yield* field(4) : null, shalV = hasW ? yield* field(5) : null, wc = (th.water || RTS.WATER_COL).map(hex), foam = hex(th.foam || '#e6f6f2');
  // 고지대: 단계(경사로는 반 단계)를 보간한 뒤 경사로가 아닌 곳은 경계를 가파르게 깎는다. 절벽 타일(3)은 바위 절벽면 색으로 칠한다.
  let elv = null, cliffV = null; const HE = 24;
  if (G.elev) { const F = new Float32Array(N), RP = new Float32Array(N), K = SC / TS, E0 = G.elev, Tf = new Float32Array(G.w * G.h), Tr = new Uint8Array(G.w * G.h), at0 = (tx, ty) => E0[Math.min(G.h - 1, Math.max(0, ty)) * G.w + Math.min(G.w - 1, Math.max(0, tx))];
    // 경사로 둘레는 3×3 평균으로 부드럽게 해 계단 무늬가 보이지 않게 한다
    for (let ty = 0; ty < G.h; (++ty & 7) || (yield)) for (let tx = 0; tx < G.w; tx++) { let sum = 0, r = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = at0(tx + dx, ty + dy); sum += v; if (v & 3) r = 1; }
      Tf[ty * G.w + tx] = r ? sum / 9 : E0[ty * G.w + tx]; Tr[ty * G.w + tx] = r; }
    const ev = (tx, ty) => Tf[Math.min(G.h - 1, Math.max(0, ty)) * G.w + Math.min(G.w - 1, Math.max(0, tx))], er = (tx, ty) => Tr[Math.min(G.h - 1, Math.max(0, ty)) * G.w + Math.min(G.w - 1, Math.max(0, tx))];
    for (let y = 0; y < H; (++y & 1) || (yield)) { const ty = (y + .5) * K - .5, y0 = Math.floor(ty), v = ty - y0;
      for (let x = 0; x < W; x++) { const tx = (x + .5) * K - .5, x0 = Math.floor(tx), u = tx - x0, a = ev(x0, y0), b = ev(x0 + 1, y0), c = ev(x0, y0 + 1), d = ev(x0 + 1, y0 + 1);
        F[y * W + x] = (a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v) / 4;
        RP[y * W + x] = er(x0, y0) * (1 - u) * (1 - v) + er(x0 + 1, y0) * u * (1 - v) + er(x0, y0 + 1) * (1 - u) * v + er(x0 + 1, y0 + 1) * u * v; } }
    elv = new Float32Array(N);
    for (let y = 0; y < H; (++y & 1) || (yield)) for (let x = 0; x < W; x++) { const i = y * W + x, e = F[i], fl = Math.floor(e), fr = e - fl, n = cg(nC, x, y) - .5, rp = Math.min(1, RP[i] * 1.6);
      const sharp = fl + ss(.18, .62, fr + n * .25); elv[i] = sharp * (1 - rp) + e * rp; }
    cliffV = yield* field(3); }
  // 물가·깊은 물 경계를 칸 모양이 보이지 않게 넓게 흐린 뒤 노이즈와 함께 자른다(2026-12-06)
  const blur = function* (A, R) { const B = new Float32Array(N), C = new Float32Array(N);
    for (let y = 0; y < H; (++y & 7) || (yield)) { let acc = 0; const o = y * W; for (let x = -R; x < W; x++) { if (x + R < W) acc += A[o + x + R]; if (x - R - 1 >= 0) acc -= A[o + x - R - 1]; if (x >= 0) B[o + x] = acc / (2 * R + 1); } }
    for (let x = 0; x < W; x++) { let acc = 0; for (let y = -R; y < H; y++) { if (y + R < H) acc += B[(y + R) * W + x]; if (y - R - 1 >= 0) acc -= B[(y - R - 1) * W + x]; if (y >= 0) C[y * W + x] = acc / (2 * R + 1); } if (!(x & 63)) yield; }
    return C; };
  // 넓게 흐리기는 4분의 1 크기에서 하고 이중 선형으로 키운다(큰 맵에서 세로 흐리기가 느리다)
  const blurLow = function* (A, R) { const f = 4, w2 = Math.ceil(W / f), h2 = Math.ceil(H / f), S = new Float32Array(w2 * h2), Cn = new Float32Array(w2 * h2);
    for (let y = 0; y < H; (++y & 15) || (yield)) for (let x = 0; x < W; x++) { const j = (y / f | 0) * w2 + (x / f | 0); S[j] += A[y * W + x]; Cn[j]++; }
    for (let j = 0; j < S.length; j++) S[j] /= Cn[j] || 1;
    const r2 = Math.max(1, Math.round(R / f)), B = new Float32Array(w2 * h2), C = new Float32Array(w2 * h2);
    for (let y = 0; y < h2; y++) { let acc = 0; const o = y * w2; for (let x = -r2; x < w2; x++) { if (x + r2 < w2) acc += S[o + x + r2]; if (x - r2 - 1 >= 0) acc -= S[o + x - r2 - 1]; if (x >= 0) B[o + x] = acc / (2 * r2 + 1); } }
    for (let x = 0; x < w2; x++) { let acc = 0; for (let y = -r2; y < h2; y++) { if (y + r2 < h2) acc += B[(y + r2) * w2 + x]; if (y - r2 - 1 >= 0) acc -= B[(y - r2 - 1) * w2 + x]; if (y >= 0) C[y * w2 + x] = acc / (2 * r2 + 1); } }
    const O = new Float32Array(N);
    for (let y = 0; y < H; (++y & 15) || (yield)) { const fy = Math.max(0, (y + .5) / f - .5), y0 = Math.min(h2 - 1, fy | 0), y1 = Math.min(h2 - 1, y0 + 1), v = fy - y0;
      for (let x = 0; x < W; x++) { const fx = Math.max(0, (x + .5) / f - .5), x0 = Math.min(w2 - 1, fx | 0), x1 = Math.min(w2 - 1, x0 + 1), u = fx - x0;
        O[y * W + x] = (C[y0 * w2 + x0] * (1 - u) + C[y0 * w2 + x1] * u) * (1 - v) + (C[y1 * w2 + x0] * (1 - u) + C[y1 * w2 + x1] * u) * v; } }
    return O; };
  let wsum = null, dsum = null; if (hasW) { const S0 = new Float32Array(N); for (let i = 0; i < N; i++) S0[i] = deepV[i] + shalV[i]; wsum = yield* blur(S0, Math.round(22 / SC)); dsum = yield* blurLow(deepV, Math.round(30 / SC)); }
  const rock = new Float32Array(N), sand = new Float32Array(N), wat = hasW ? new Float32Array(N) : null, deep = hasW ? new Float32Array(N) : null;
  for (let y = 0; y < H; (++y & 1) || (yield)) for (let x = 0; x < W; x++) { const i = y * W + x, n = cg(nC, x, y) - .5;
    rock[i] = ss(.42, .58, rockV[i] + n * .3); sand[i] = ss(.25, .75, sandV[i] + n * .5);
    if (hasW) { wat[i] = ss(.38, .62, wsum[i] + n * .4); deep[i] = ss(.18, .62, dsum[i] + n * .35); } }
  // 물 깊이(2026-12-06): 깊은 물 칸을 넓게 흐려 물가에서 멀수록 짙게(abyss), 물 둘레는 젖은 기슭(bank)으로 어둡게
  let abyss = null, bank = null;
  if (hasW) { abyss = yield* blurLow(deep, Math.round(96 / SC)); bank = yield* blurLow(wat, Math.round(16 / SC)); }
  // 3/4 시점 암벽: 바닥 칸(rock)은 그대로 두고, 윗면을 HH만큼 위로 올려 그린다. 화면에서 암벽이 덮는 곳(cov) = 바닥 칸 + 그 위(북쪽) LIFT px,
  //   윗면(top) = HH px 아래가 암벽인 곳, 절벽면 = cov - top(바닥 칸 남쪽 HH px 띠). 북쪽으로 솟은 부분은 그 뒤에 선 유닛을 가리므로 따로 떼어 낸다(아래 cv.over)
  const LIFT = 14, Lp = Math.round(LIFT / SC), FB = Math.round(18 / SC) + Lp, HC = 42, Hf = new Float32Array(N), top = new Float32Array(N), cov = new Float32Array(N);
  for (let y = 0; y < H; (++y & 1) || (yield)) for (let x = 0; x < W; x++) { const i = y * W + x; let m = rock[i]; for (let k = 2; k <= Lp; k += 2) if (y + k < H) m = Math.max(m, rock[i + k * W]); cov[i] = m; }
  const rockFoot = rock; // 바닥 칸(통행 기준)
  for (let y = 0; y < H; (++y & 1) || (yield)) for (let x = 0; x < W; x++) { const i = y * W + x, b = cg(nB, x, y), a = cg(nA, x, y);
    const tp = y + FB < H ? rockFoot[i + FB * W] * cov[i] : cov[i]; top[i] = tp;
    const c2 = cg(nC, x, y), hz = T[((y * 7 + x * 13) & 65535)] - .5; // 암벽 윗면: 능선(ridged) + 거친 결
    Hf[i] = cov[i] * HC + tp * ((b - .5) * 12 + (1 - Math.abs(c2 * 2 - 1)) * 9 + hz * 2.2) + (1 - cov[i]) * ((a - .5) * 6 + (b - .5) * 2.5 - sand[i] * 2) + (elv ? elv[i] * HE : 0) - (wat ? wat[i] * (2.5 + deep[i] * 4) : 0); }
  const L = [-.52, -.62, .58], Ll = Math.hypot(...L); L[0] /= Ll; L[1] /= Ll; L[2] /= Ll; // 햇빛 방향(빛 쪽을 향함): 왼쪽 위
  const tanE = L[2] / Math.hypot(L[0], L[1]), sx = L[0] / Math.hypot(L[0], L[1]), sy = L[1] / Math.hypot(L[0], L[1]);
  const img = new ImageData(W, H), D = img.data;
  const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
  const dry = mix(gP[0], sP[0], .4), lush = mix(gP[2], [gP[2][0] * .9, gP[2][1] * 1.08, gP[2][2] * .95], .6);
  for (let y = 0; y < H; (++y & 1) || (yield)) for (let x = 0; x < W; x++) { const i = y * W + x, a = cg(nA, x, y), b = cg(nB, x, y), ro = cov[i], tp = top[i], face = Math.max(0, ro - tp);
    // 명암(법선·햇빛). 평지 = 1
    const xl = x > 0 ? i - 1 : i, xr = x < W - 1 ? i + 1 : i, yu = y > 0 ? i - W : i, yd = y < H - 1 ? i + W : i;
    const gx = (Hf[xr] - Hf[xl]) * .5, gy = (Hf[yd] - Hf[yu]) * .5, nl = Math.sqrt(gx * gx + gy * gy + SC * SC);
    let sh = ((-gx * L[0] - gy * L[1] + SC * L[2]) / nl) / L[2]; sh = Math.min(1.55, Math.max(.35, 1 + (sh - 1) * 1.25));
    // 그림자: 햇빛 쪽으로 걸어가며 더 높은 지형이 있으면 가림(부드럽게)
    let occ = 0; if (ro < .5) { const h0 = Hf[i];
      for (let k = 4 / SC; k <= 52 / SC; k += 4 / SC) { const qx = Math.round(x + sx * k), qy = Math.round(y + sy * k); if (qx < 0 || qy < 0 || qx >= W || qy >= H) break;
        const d = Hf[qy * W + qx] - (h0 + k * SC * tanE); if (d > 0) { occ = Math.max(occ, Math.min(1, d / 6)); if (occ >= 1) break; } } }
    const ao = 1 - .4 * Math.min(1, Math.max(0, (rockV[i] - rock[i]) * 2.4)) * (1 - ro); // 절벽 기슭
    // 색: 땅(얼룩·마른 땅·짙은 곳) → 모래 → 암벽 윗면 / 절벽면. 표본마다 배열을 만들지 않도록 채널별로 계산한다.
    const wA = ss(.3, .7, a), wB = ss(.45, .7, b) * .6, wD = ss(.6, .78, b * .6 + a * .4) * .55, wL = ss(.62, .82, 1 - b) * .35, wS1 = ss(.3, .7, b), wS2 = ss(.55, .8, a) * .5, wR1 = ss(.35, .75, b), wR2 = ss(.5, .8, a) * .4;
    const sa = sand[i], rfk = .35 + .125 * Math.sin(y * SC * .55 + b * 14) + .15 * (b - .5), fpos = y + (FB >> 1) < H ? cov[i + (FB >> 1) * W] : 1, fmul = .62 + .3 * fpos, wF = Math.min(1, face * 1.2); // 절벽면 층리, 띠 위쪽은 조금 밝게
    const ev = elv ? elv[i] : 0, cl = cliffV ? Math.min(1, cliffV[i] * 1.5) : 0, slope = elv ? Math.min(1, Math.max(0, Math.hypot(gx, gy) / SC - .9) * .8) * (1 - ro) : 0; // 고지대 경사면
    // 고지대 절벽 방향: 북쪽이 높으면(남향 절벽) 3/4 시점에서 벽면이 보이므로 세로 결(wstr)과 윗단 밝음(wtop), 남쪽이 높으면(북향) 그늘진 가장자리
    const egy = elv && y > 1 && y < H - 2 ? elv[i + 2 * W] - elv[i - 2 * W] : 0, wall = cl > .05 ? (egy < -.08 ? 1 : egy > .08 ? -1 : 0) : 0;
    const wstr = .35 + .2 * Math.sin(x * SC * .9 + b * 9) + .12 * (a - .5), wtop = wall > 0 ? Math.max(0, Math.min(1, (elv[i] - Math.floor(elv[i])) * 2.2)) : 0;
    const k = (face > .3 ? 1 : sh) * (1 - occ * .52) * ao * (.9 + .2 * a) * (.92 + ev * .11);
    // 물(표본마다 한 번): 깊이·바닥 비침·거품·젖은 기슭
    let wW = 0, dW = 0, ab = 0, rip = 1, bed = 0, fo = 0, wet = 0;
    if (wat) { wW = wat[i]; if (bank[i] > .02 && wW < .5) wet = 1 - .22 * Math.min(1, bank[i] * 2.2) * (1 - wW * 2);
      if (wW > 0) { dW = deep[i]; ab = ss(.35, .95, abyss[i]); rip = 1 + (cg(nB, x * 3 % W, y * 3 % H) - .5) * .18; const nn = cg(nC, x * 2 % W, y * 2 % H);
        bed = (1 - dW) * (.06 + .14 * ss(.45, .75, nn)); fo = Math.min(.45, ss(.28, .42, wW) * (1 - ss(.46, .66, wW)) * (.55 + .6 * cg(nC, x * 4 % W, y * 4 % H)) * .7); } }
    for (let ch = 0; ch < 3; ch++) { let v = gP[1][ch] + (gP[2][ch] - gP[1][ch]) * wA; v += (gP[0][ch] - v) * wB; v += (dry[ch] - v) * wD; v += (lush[ch] - v) * wL;
      let sv = sP[1][ch] + (sP[2][ch] - sP[1][ch]) * wS1; sv += (sP[0][ch] - sv) * wS2; v += (sv - v) * sa;
      let rv = rP[1][ch] + (rP[2][ch] - rP[1][ch]) * wR1; rv += (rP[0][ch] - rv) * wR2; v += (rv - v) * tp;
      if (face > 0) v += ((rP[0][ch] + (rP[1][ch] - rP[0][ch]) * rfk) * fmul - v) * wF;
      if (slope > 0 || cl > 0) v += ((rP[1][ch] + (rP[2][ch] - rP[1][ch]) * (wall > 0 ? wstr : rfk)) * (wall > 0 ? .7 + .45 * wtop : wall < 0 ? .62 : .92) - v) * Math.min(.9, Math.max(slope, cl * (wall ? .95 : .7)));
      if (wet) v *= wet; // 젖은 기슭: 물 둘레 땅이 어둡고 축축하다
      if (wW > 0) { const wv0 = wc[1][ch] + (wc[0][ch] - wc[1][ch]) * dW, wv = wv0 * (1 - .38 * ab) + wc[0][ch] * .12 * ab;
        let wq = wv * rip * (1 - bed) + sP[1][ch] * bed; wq += (foam[ch] - wq) * fo; v += (wq / Math.max(.6, k) - v) * wW * .94; } // 물 색(명암은 반만 받는다)
      D[i * 4 + ch] = v * k > 255 ? 255 : v * k; }
    D[i * 4 + 3] = 255; }
  const lo = document.createElement('canvas'); lo.width = W; lo.height = H; lo.getContext('2d').putImageData(img, 0, 0);
  yield; // 큰 캔버스 작업(확대·질감)을 한 프레임에 몰지 않도록 나눈다
  const cv = document.createElement('canvas'); cv.width = G.w * TS * OUT; cv.height = G.h * TS * OUT; const x = cv.getContext('2d');
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  const fc = document.createElement('canvas'); fc.width = fc.height = 1; const fx = fc.getContext('2d'), flush = () => { fx.drawImage(cv, 0, 0, 1, 1); }; // 쌓인 그리기를 미리 처리시킨다
  { const BN = 4, sc = cv.height / H; // 확대는 가로 띠로 나눠 한 프레임에 몰리지 않게 한다. 위아래 2px는 보간 재료로만 쓰고 clip으로 띠 안쪽만 그린다
    for (let b = 0; b < BN; b++) { const y0 = Math.round(H * b / BN), y1 = Math.round(H * (b + 1) / BN), s0 = Math.max(0, y0 - 2), s1 = Math.min(H, y1 + 2);
      x.save(); x.beginPath(); x.rect(0, y0 * sc, cv.width, (y1 - y0) * sc); x.clip(); x.drawImage(lo, 0, s0, W, s1 - s0, 0, s0 * sc, cv.width, (s1 - s0) * sc); x.restore(); flush(); yield; } }
  // 고운 질감: 무작위 점 타일을 겹침 합성으로 덮는다
  const gr = document.createElement('canvas'); gr.width = gr.height = 128; const gx2 = gr.getContext('2d'), gi = gx2.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const v = 128 + (r() - .5) * 70; gi.data[i * 4] = gi.data[i * 4 + 1] = gi.data[i * 4 + 2] = v; gi.data[i * 4 + 3] = 255; }
  gx2.putImageData(gi, 0, 0); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .32; x.fillStyle = x.createPattern(gr, 'repeat'); x.fillRect(0, 0, cv.width, cv.height); flush(); yield; // 확대·질감 처리를 여기서 끝내 둔다
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.setTransform(OUT, 0, 0, OUT, 0, 0); const CW2 = G.w * TS, CH2 = G.h * TS; // 장식은 월드 px 좌표로
  // 장식: 자잘한 돌, 풀·얼음·덤불, 암벽 균열. 통행 판정과 무관하게 아주 작게만 그린다.
  const dec = RTS.TERRAIN_DECOR[themeId] || RTS.TERRAIN_DECOR.dusk, at = (px, py) => { const i = Math.min(H - 1, Math.max(0, py / SC | 0)) * W + Math.min(W - 1, Math.max(0, px / SC | 0)); return { ro: Math.max(cov[i], cliffV ? cliffV[i] : 0), tp: top[i], sa: sand[i] }; };
  const inWater = (px, py) => wat && wat[Math.min(H - 1, Math.max(0, py / SC | 0)) * W + Math.min(W - 1, Math.max(0, px / SC | 0))] > .1;
  for (let n = 0; n < G.w * G.h * (low ? .25 : .5); (++n & 127) || (yield, flush())) { const px = r() * CW2, py = r() * CH2, q = at(px, py); if (q.ro > .05 || inWater(px, py)) continue;
    const z = 1 + r() * 2.2; x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(px + 1, py + 1, z * 1.2, z * .8, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = dec.pebble[0]; x.beginPath(); x.ellipse(px, py, z * 1.1, z * .75, r() * 3, 0, Math.PI * 2); x.fill();
    x.fillStyle = dec.pebble[1]; x.beginPath(); x.ellipse(px - z * .3, py - z * .3, z * .5, z * .32, 0, 0, Math.PI * 2); x.fill(); }
  x.lineCap = 'round';
  for (let n = 0; n < G.w * G.h * (low ? .16 : .32); (++n & 127) || (yield, flush())) { const px = r() * CW2, py = r() * CH2, q = at(px, py); if (q.ro > .05 || (dec.kind === 'grass' && q.sa > .4) || inWater(px, py)) continue;
    const c = dec.tuft[(r() * 3) | 0], m = 3 + (r() * 4 | 0);
    if (dec.kind === 'grass' || dec.kind === 'dry') { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(px + 1.5, py + 1, 4, 1.6, 0, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = c; x.lineWidth = dec.kind === 'dry' ? 1 : 1.3; for (let j = 0; j < m; j++) { const a = -Math.PI / 2 + (r() - .5) * 1.6, l = 3 + r() * (dec.kind === 'dry' ? 6 : 5); x.beginPath(); x.moveTo(px + (r() - .5) * 3, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5, py + Math.sin(a) * l * .6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } }
    else { x.fillStyle = 'rgba(20,30,45,.3)'; x.beginPath(); x.ellipse(px + 2, py + 1.5, 4, 2, 0, 0, Math.PI * 2); x.fill(); // 얼음 조각·눈 더미
      x.fillStyle = c; x.beginPath(); x.moveTo(px - 3, py + 1); x.lineTo(px - 1, py - 3 - r() * 3); x.lineTo(px + 1, py - 1); x.lineTo(px + 3, py - 4 - r() * 2); x.lineTo(px + 4, py + 1); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(px - 1, py - 2, 1, 1); } }
  // 땅 장식 더하기(2026-12-06): 정글은 덤불·고사리·꽃·쓰러진 나무, 차원 미로는 빛나는 결정 무리. 통행과 무관(작게, 길을 가리지 않게)
  if (themeId === 'jungle' || themeId === 'void') { const jg = themeId === 'jungle', open = (px, py) => { const q = at(px, py); return q.ro < .03 && !inWater(px, py) && q.sa < .3; };
    for (let n = 0; n < G.w * G.h * (low ? .02 : .04); (++n & 31) || (yield, flush())) { const px = r() * CW2, py = r() * CH2; if (!open(px, py)) continue;
      const kind = r();
      if (jg && kind < .5) { const m = 3 + (r() * 4 | 0), R0 = 5 + r() * 5; x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(px + 4, py + 4, R0 * 1.5, R0, 0, 0, Math.PI * 2); x.fill(); // 덤불
        for (let j = 0; j < m; j++) { const a = r() * 6.28, d = r() * R0 * .8, bx = px + Math.cos(a) * d, by = py + Math.sin(a) * d * .7, rr0 = R0 * (.5 + r() * .4);
          x.fillStyle = j % 2 ? '#2f5a26' : '#386a2c'; x.beginPath(); x.arc(bx, by, rr0, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(140,200,90,.35)'; x.beginPath(); x.arc(bx - rr0 * .3, by - rr0 * .35, rr0 * .5, 0, Math.PI * 2); x.fill(); }
        if (r() < .3) for (let j = 0; j < 3; j++) { x.fillStyle = ['#ff6a8a', '#ffd04a', '#f2f2ff'][(r() * 3) | 0]; x.beginPath(); x.arc(px + (r() - .5) * R0 * 1.6, py + (r() - .5) * R0, 1.3, 0, Math.PI * 2); x.fill(); } }
      else if (jg && kind < .85) { const m = 6 + (r() * 4 | 0), L0 = 8 + r() * 7; x.lineWidth = 1.6; // 고사리
        for (let j = 0; j < m; j++) { const a = j / m * 6.28 + r() * .3, ex = px + Math.cos(a) * L0, ey = py + Math.sin(a) * L0 * .75; x.strokeStyle = j % 2 ? '#4f8f36' : '#67a748'; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + .4) * L0 * .6, py + Math.sin(a + .4) * L0 * .45, ex, ey); x.stroke();
          for (let k = 1; k < 4; k++) { const fx = px + (ex - px) * k / 4, fy = py + (ey - py) * k / 4; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + Math.cos(a + 1.2) * 3, fy + Math.sin(a + 1.2) * 3); x.stroke(); } } }
      else if (jg) { const a = r() * 3.14, L0 = 14 + r() * 12; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(-L0 / 2 + 2, -1, L0, 6); // 쓰러진 나무
        x.fillStyle = '#5a4030'; x.fillRect(-L0 / 2, -3, L0, 5); x.fillStyle = '#7a5a40'; x.fillRect(-L0 / 2, -3, L0, 1.6); x.fillStyle = '#c8a878'; x.beginPath(); x.ellipse(L0 / 2, -.5, 1.4, 2.6, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#4f8a34'; x.fillRect(-L0 * .2, -4, 3, 2); x.restore(); }
      else { const m = 3 + (r() * 4 | 0); x.fillStyle = 'rgba(10,0,30,.35)'; x.beginPath(); x.ellipse(px + 3, py + 2, 9, 4, 0, 0, Math.PI * 2); x.fill(); // 결정 무리
        for (let j = 0; j < m; j++) { const bx = px + (r() - .5) * 12, hh = 6 + r() * 12, ww = 2 + r() * 2, col = r() < .5 ? ['#7a5cc8', '#c8b0ff'] : ['#3f7ac8', '#a8e0ff'];
          x.fillStyle = col[0]; x.beginPath(); x.moveTo(bx - ww, py + 1); x.lineTo(bx - ww * .3, py - hh); x.lineTo(bx + ww, py + 1); x.closePath(); x.fill();
          x.fillStyle = col[1]; x.beginPath(); x.moveTo(bx - ww * .3, py - hh); x.lineTo(bx + ww * .2, py - hh * .3); x.lineTo(bx + ww, py + 1); x.closePath(); x.fill(); } } } }
  // 물가 장식(2026-12-06): 기슭 갈대·수정 조각, 얕은 물 연잎·빛 알갱이·물속 돌. 통행과 무관
  if (wat) { const wAt = (px, py) => { const i = Math.min(H - 1, Math.max(0, py / SC | 0)) * W + Math.min(W - 1, Math.max(0, px / SC | 0)); return [wat[i], deep[i], cov[i]]; };
    const jung = dec.kind === 'grass';
    for (let n = 0; n < G.w * G.h * (low ? .5 : 1); (++n & 127) || (yield, flush())) { const px = r() * CW2, py = r() * CH2, [w0, d0, ro] = wAt(px, py); if (ro > .05 || w0 < .06) continue;
      if (w0 < .42) { // 기슭: 갈대 묶음 / 수정 조각
        if (r() > .55) continue; const m = 3 + (r() * 5 | 0);
        x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(px + 2, py + 1.5, 5, 2, 0, 0, Math.PI * 2); x.fill();
        if (jung) { for (let j = 0; j < m; j++) { const a = -Math.PI / 2 + (r() - .5) * 1.1, l = 6 + r() * 9, bx = px + (r() - .5) * 5; x.strokeStyle = j % 3 ? '#4f8a34' : '#86b04e'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(bx, py); x.quadraticCurveTo(bx + Math.cos(a) * l * .4 + 1.5, py + Math.sin(a) * l * .5, bx + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
            if (j === 0 && r() < .5) { x.fillStyle = '#6a4a2a'; x.beginPath(); x.ellipse(bx + Math.cos(a) * l, py + Math.sin(a) * l, 1.2, 2.6, a + Math.PI / 2, 0, Math.PI * 2); x.fill(); } } } // 부들 이삭
        else { for (let j = 0; j < Math.min(4, m); j++) { const bx = px + (r() - .5) * 7, hh = 4 + r() * 7; x.fillStyle = j % 2 ? '#8fd8ff' : '#b48cff'; x.beginPath(); x.moveTo(bx - 1.6, py + 1); x.lineTo(bx, py - hh); x.lineTo(bx + 1.6, py + 1); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(bx - .4, py - hh + 1.5, .8, hh * .5); } } }
      else if (d0 < .35) { // 얕은 물: 연잎·물속 돌 / 빛 알갱이
        const q = r(); if (q < .45) continue;
        if (q < .62) { const z = 1.5 + r() * 2.5; x.fillStyle = 'rgba(30,40,40,.22)'; x.beginPath(); x.ellipse(px, py, z * 1.3, z * .9, r() * 3, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(200,210,200,.18)'; x.beginPath(); x.ellipse(px - z * .3, py - z * .3, z * .6, z * .4, 0, 0, Math.PI * 2); x.fill(); }
        else if (jung) { const z = 3 + r() * 3, a0 = r() * 6.28; x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(px + 1, py + 1, z, 0, Math.PI * 2); x.fill(); x.fillStyle = r() < .5 ? '#4f8f3a' : '#63a246'; x.beginPath(); x.moveTo(px, py); x.arc(px, py, z, a0 + .4, a0 + Math.PI * 2 - .1); x.closePath(); x.fill();
          if (r() < .25) { x.fillStyle = '#ffd0e6'; x.beginPath(); x.arc(px + z * .2, py - z * .2, 1.4, 0, Math.PI * 2); x.fill(); } }
        else { x.fillStyle = 'rgba(200,170,255,.55)'; x.beginPath(); x.arc(px, py, 1 + r() * 1.2, 0, Math.PI * 2); x.fill(); } } } }
  x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 1; // 암벽 윗면 균열
  for (let n = 0; n < G.w * G.h * .25; (++n & 127) || (yield, flush())) { let px = r() * CW2, py = r() * CH2; if (at(px, py).tp < .9) continue; x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 4; j++) { px += (r() - .5) * 14; py += (r() - .5) * 10; if (at(px, py).tp < .8) break; x.lineTo(px, py); } x.stroke(); }
  // 앞을 가리는 암벽 조각(cv.over): 윗면 가운데 북쪽 가장자리 띠(바닥 칸 위로 솟은 부분 + 그 아래 NB px)만 떼어 2×1칸 조각으로 저장한다.
  //   key = 그 조각 아래 암벽의 남쪽 끝(칸). render.js가 건물·유닛과 함께 위→아래 순서로 그려, 암벽 북쪽(뒤)에 선 것을 가린다.
  const NB = Math.round(26 / SC), om = new Uint8ClampedArray(N * 4); let any = 0;
  for (let y = 0; y < H; (++y & 1) || (yield)) for (let x = 0; x < W; x++) { const i = y * W + x, north = y - NB >= 0 ? rockFoot[i - NB * W] : 1, v = top[i] * (1 - north); if (v > .05) { om[i * 4 + 3] = Math.min(255, v * 400); any = 1; } }
  cv.over = []; if (!any) return cv;
  const mk = document.createElement('canvas'); mk.width = W; mk.height = H; mk.getContext('2d').putImageData(new ImageData(om, W, H), 0, 0);
  const CWt = 2, tileRock = (tx, ty) => tx < 0 || ty < 0 || tx >= G.w || ty >= G.h || G.tiles[ty * G.w + tx] === 1, list = [], P = { TS, SC, OUT, W, CWt };
  for (let ty = 0; ty < G.h; (++ty & 7) || (yield)) for (let tx = 0; tx < G.w; tx += CWt) { // 이 조각 안에 마스크 픽셀이 있는지(낮은 해상도에서 확인)
    const x0 = tx * TS / SC, y0 = ty * TS / SC, w0 = CWt * TS / SC, h0 = TS / SC; let has = false;
    for (let yy = y0; yy < y0 + h0 && !has; yy++) for (let xx = x0; xx < Math.min(W, x0 + w0); xx++) if (om[(yy * W + xx) * 4 + 3] > 12) { has = true; break; }
    if (!has) continue; let key = Infinity;
    for (let cx = tx; cx < tx + CWt; cx++) { let k = ty; while (k < G.h && tileRock(cx, k)) k++; if (k > ty || tileRock(cx, ty + 1)) { if (k === ty) { k = ty + 1; while (k < G.h && tileRock(cx, k)) k++; } key = Math.min(key, k); } }
    list.push([tx, ty, isFinite(key) ? key : ty + 1]); }
  cv.mask = mk; cv.cut = { list, P }; // 기기에 저장할 때 조각을 다시 만들 재료(render.js)
  yield* RTS.terrainCut(cv, mk, list, P);
  return cv;
};
// 앞을 가리는 암벽 조각 만들기: 지형 그림(cv)에서 2×1칸씩 떼어 마스크(mk)로 북쪽 가장자리만 남긴다. 저장해 둔 그림을 불러올 때도 쓴다
RTS.terrainCut = function* (cv, mk, list, P) { const { TS, SC, OUT, CWt } = P; cv.over = [];
  for (let n = 0; n < list.length; n++) { if (n && !(n & 7)) yield; const [tx, ty, key] = list[n], x0 = tx * TS / SC, y0 = ty * TS / SC, w0 = CWt * TS / SC, h0 = TS / SC;
    // 가장자리 2px 여백을 함께 복사해 두고 안쪽만 그린다(확대할 때 조각 경계에서 이웃 픽셀을 섞어 이음매가 보이지 않게)
    const PD = 2, pw = Math.ceil(CWt * TS * OUT), ph = Math.ceil(TS * OUT), pc = document.createElement('canvas'); pc.width = pw + PD * 2; pc.height = ph + PD * 2; const u = pc.getContext('2d');
    u.drawImage(cv, tx * TS * OUT - PD, ty * TS * OUT - PD, pw + PD * 2, ph + PD * 2, 0, 0, pw + PD * 2, ph + PD * 2); u.globalCompositeOperation = 'destination-in'; u.imageSmoothingEnabled = true;
    const mpx = OUT * TS / (TS / SC); u.drawImage(mk, x0 - PD / mpx, y0 - PD / mpx, w0 + PD * 2 / mpx, h0 + PD * 2 / mpx, 0, 0, pw + PD * 2, ph + PD * 2);
    cv.over.push({ x: tx * TS, y: ty * TS, w: CWt * TS, h: TS, key, cv: pc, pd: PD, pw, ph }); } };
RTS.bakeTerrainHD = function (G, th, themeId, low) { const g = RTS.bakeTerrainGen(G, th, themeId, low); let r; while (!(r = g.next()).done); return r.value; };
// 굽는 동안 잠깐 쓸 거친 바닥: 칸마다 한 점(땅·모래·암벽 색). 몇 ms면 된다
RTS.bakeTerrainQuick = function (G, th) { const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const g = hex(th.ground[1]), sd = hex(th.sand[1]), rk = hex(th.rock[1]), cf = hex(th.rock[0]), wq = (th.water || RTS.WATER_COL).map(hex), cv = document.createElement('canvas'); cv.width = G.w; cv.height = G.h;
  const x = cv.getContext('2d'), img = x.createImageData(G.w, G.h), D = img.data;
  for (let i = 0; i < G.w * G.h; i++) { const t = G.tiles[i], c = t === 1 ? rk : t === 2 ? sd : t === 3 ? cf : t === 4 ? wq[0] : t === 5 ? wq[1] : g, e = G.elev ? 1 + G.elev[i] * .025 : 1; D[i * 4] = c[0] * e; D[i * 4 + 1] = c[1] * e; D[i * 4 + 2] = c[2] * e; D[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); cv.over = []; cv.quick = true; return cv; };
