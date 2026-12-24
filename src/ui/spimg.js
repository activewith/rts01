// 특별 작전 그림 파일(art/sp/*.webp). node build.js가 있는 파일만 RTS.SP_ART_FILES에 넣는다(목소리 파일과 같은 방식).
// 파일이 없거나 아직 안 받았으면 get()이 null을 돌려주고, 그리는 쪽은 코드 그림으로 대신한다.
// RTS.SP_ART_FILES = { 이름: { f: '큰 판', s: '작은 판(저사양)', w, h, face: [x, y, 크기](0~1 비율, 대사 얼굴 자르기) } }
(function () {
  const RTS = globalThis.RTS = globalThis.RTS || {};
  RTS.SP_ART_FILES = RTS.SP_ART_FILES || {};
  const imgs = new Map(); let lowNow = false;
  const base = () => RTS.ART_BASE || RTS.VOICE_BASE || '';
  function want(name, low) { const m = RTS.SP_ART_FILES[name]; if (!m || typeof Image === 'undefined') return null;
    const src = base() + ((low && m.s) || m.f), k = name; let e = imgs.get(k);
    if (e && e.src === src) return e;
    const im = new Image(); im.decoding = 'async'; e = { src, im, ok: false, bad: false }; im.onload = () => { e.ok = im.naturalWidth > 0; }; im.onerror = () => { e.bad = true; }; im.src = src; imgs.set(k, e); return e; }
  RTS.SP_IMG = {
    // 메뉴를 열 때 모두 미리 받는다(작은 판/큰 판은 저사양 설정을 따른다)
    preload(low) { lowNow = !!low; for (const n of Object.keys(RTS.SP_ART_FILES)) want(n, lowNow); },
    low(v) { lowNow = !!v; },
    has: name => !!RTS.SP_ART_FILES[name],
    // 다 받은 그림만 돌려준다. 아직이면 받기를 시작하고 null
    get(name) { if (!RTS.SP_ART_FILES[name]) return null; const e = imgs.get(name) || want(name, lowNow); return e && e.ok ? e.im : null; },
    meta: name => RTS.SP_ART_FILES[name] || null,
    // 받은 수 / 전체(로딩 표시용)
    progress() { const all = Object.keys(RTS.SP_ART_FILES); let done = 0; for (const n of all) { const e = imgs.get(n); if (e && (e.ok || e.bad)) done++; } return { done, all: all.length }; },
    clear() { imgs.clear(); } };
})();
