// fight01 저장소에서 만든 파일이다. 여기서 고치지 말고 fight01을 고친 뒤 node tools/op.js 로 다시 만든다.
// 효과음과 배경음악을 모두 합성한다
const Snd = (() => {
  let ac, out, mus, noise, on = true, song = -1, step = 0, next = 0, timer;
  const init = () => { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } out = ac.createDynamicsCompressor(); out.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .32; mus.connect(out); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; timer = setInterval(seq, 60); };
  const tone = (f0, f1, t, v, type = 'square', at = 0, to = out) => { const o = ac.createOscillator(), g = ac.createGain(), s = (at || ac.currentTime); o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + t); o.connect(g).connect(to); o.start(s); o.stop(s + t); };
  const nz = (f, q, t, v, type = 'bandpass', at = 0, to = out, f1) => { const o = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), s = at || ac.currentTime; o.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, s); if (f1) b.frequency.exponentialRampToValueAtTime(f1, s + t); b.Q.value = q; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + t); o.connect(b).connect(g).connect(to); o.start(s, Math.random() * .5); o.stop(s + t); };
  const FX = {
    whoosh: () => nz(900, 1.2, .13, .22, 'bandpass', 0, out, 2600), hit: () => { nz(1500, .7, .09, .7); tone(190, 60, .12, .5, 'triangle'); }, heavy: () => { nz(700, .6, .2, .9); tone(140, 35, .26, .8, 'triangle'); nz(3800, 1, .06, .3); },
    cut: () => { nz(4200, 2, .12, .45, 'bandpass', 0, out, 1800); tone(1400, 500, .08, .12, 'sawtooth'); }, clank: () => { tone(820, 760, .12, .16); tone(1230, 1180, .09, .1); nz(3000, 3, .07, .3); }, slam: () => { tone(95, 26, .5, 1, 'sine'); nz(260, .5, .4, .9, 'lowpass'); }, jump: () => tone(220, 430, .12, .12, 'square'),
    grab: () => nz(500, 2, .08, .5), hurt: () => { tone(330, 120, .2, .25, 'sawtooth'); nz(900, .8, .1, .5); }, brk: () => { nz(1100, .5, .28, .8); tone(240, 70, .18, .3, 'square'); }, item: () => [660, 880, 1320].forEach((f, i) => tone(f, f, .12, .14, 'square', ac.currentTime + i * .06)),
    heal: () => [520, 660, 780, 1040].forEach((f, i) => tone(f, f * 1.01, .18, .13, 'triangle', ac.currentTime + i * .07)), shoot: () => tone(980, 240, .16, .2, 'sawtooth'), warn: () => { tone(880, 880, .09, .14); tone(880, 880, .09, .14, 'square', ac.currentTime + .14); }, wake: () => [780, 1170, 1560].forEach((f, i) => tone(f, f, .25, .09, 'sine', ac.currentTime + i * .05)),
    sup: () => { tone(110, 880, .55, .35, 'sawtooth'); nz(500, .6, .7, .6, 'bandpass', 0, out, 5000); }, go: () => [784, 784, 1046].forEach((f, i) => tone(f, f, .09, .16, 'square', ac.currentTime + i * .11)), good: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .2, .15, 'triangle', ac.currentTime + i * .09)), bad: () => tone(220, 140, .3, .2, 'sawtooth'), pick: () => tone(500, 760, .07, .12),
    win: () => [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => { const t = ac.currentTime + [0, .12, .24, .36, .5, .66, .78, .92][i]; tone(f, f, .26, .2, 'square', t); tone(f / 2, f / 2, .26, .2, 'triangle', t); }), siren: () => { for (let i = 0; i < 3; i++) tone(300, 620, .42, .16, 'sawtooth', ac.currentTime + i * .5); },
  };
  // 곡: 근음 진행, 낮은 줄, 가락(반음, null = 쉼)
  const N = null, SONG = [
    { bpm: 126, root: [40, 40, 43, 38], bass: [0, N, 0, 12, N, 0, 10, N, 0, N, 0, 12, N, 7, 10, 12], lead: [[N, N, 12, N, 15, N, 17, 15, N, 12, N, 10, 12, N, N, N], [N, N, 12, N, 15, N, 17, 19, N, 17, N, 15, 17, N, 15, 12]] },
    { bpm: 148, root: [45, 41, 43, 45], bass: [0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 12, 0, 7, 12, 10, 7], lead: [[12, N, N, 15, N, N, 19, N, 17, N, 15, N, 12, N, 15, N], [17, N, N, 15, N, 12, N, 10, 12, N, N, N, 7, N, 10, N]] },
    { bpm: 134, root: [38, 38, 36, 41], bass: [0, N, 0, 0, N, 0, N, 11, 0, N, 0, 0, N, 3, N, 7], lead: [[12, N, 15, N, 18, N, N, 17, N, 15, N, N, 12, N, 11, N], [N, N, 12, N, 15, N, 20, N, 19, N, N, 15, 17, N, 14, N]] },
    { bpm: 160, root: [40, 41, 40, 43], bass: [0, 0, 12, 0, 0, 1, 0, 12, 0, 0, 12, 0, 3, 1, 0, 10], lead: [[12, 13, N, 12, N, 19, N, 18, N, 15, N, 13, 12, N, N, N], [24, N, 22, N, 19, N, 18, 19, N, 15, N, 13, 15, N, 12, N]] },
    { bpm: 104, root: [45, 41, 36, 43], bass: [0, N, N, N, 7, N, N, N, 0, N, N, N, 7, N, 12, N], lead: [[12, N, N, N, 16, N, 19, N, N, N, 16, N, N, N, N, N], [N, N, 12, N, 14, N, 16, N, 19, N, N, N, N, N, N, N]], soft: 1 }];
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function seq() {
    if (song < 0 || !ac || ac.state !== 'running') return; const s = SONG[song], d = 60 / s.bpm / 4; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const k = step % 16, bar = (step >> 4), r = s.root[bar % 4], b = s.bass[k], l = s.lead[bar % 2][k], sec = (bar >> 2) % 3;
      if (b !== N) tone(hz(r + b), hz(r + b), d * 1.5, .5, s.soft ? 'triangle' : 'sawtooth', next, mus);
      if (l !== N && sec) tone(hz(r + l + 12), hz(r + l + 12), d * 2.2, .2, s.soft ? 'sine' : 'square', next, mus);
      if (!s.soft || sec) { if (k % 8 === 0 || (k === 10 && bar % 2)) tone(130, 38, .16, .9, 'sine', next, mus); if (k % 8 === 4) nz(1700, .6, .14, .55, 'bandpass', next, mus); if (k % 2 === 0) nz(8500, 1, .04, .2, 'highpass', next, mus); }
      if (k % 4 === 2 && !s.soft) for (const c of [12, 15, 19]) tone(hz(r + c), hz(r + c), d * .8, .07, 'sawtooth', next, mus);
      next += d; step++;
    }
  }
  return { init, play: (k) => { if (ac && on && ac.state === 'running') FX[k]?.(); }, music: (i) => { if (song !== i) { song = i; step = 0; } }, toggle: () => { on = !on; if (ac) mus.gain.value = on ? .32 : 0; return on; }, hold: (h) => { if (ac) h ? ac.suspend() : ac.resume(); } };
})();
