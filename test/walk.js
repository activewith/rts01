// 번외 미니게임 「워크 커맨더」: 딸린 쪽 파일·그림이 있는지, 모든 판이 정해진 광석 안에서 깨지는지, 본 게임의 놀이 시간·기록에 이어져 있는지. node test/walk.js
const fs = require('fs'), path = require('path'), assert = require('assert'), W = path.join(__dirname, '../walk'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
for (const pg of ['index.html', 'en.html']) { const h = fs.readFileSync(path.join(W, pg), 'utf8');
  for (const m of h.matchAll(/src="([^"?]+\.js)/g)) ok(fs.existsSync(path.join(W, m[1])), pg + ' ' + m[1]);
  for (const f of Object.values(JSON.parse(h.match(/WALK_ART=(\{.*?\})/)[1]))) ok(fs.existsSync(path.join(W, f)), f);
  ok(/location\.replace\('\.\.\/index\.html'\)/.test(h), pg + ' 바로 열기 막기'); }
ok(!/[가-힣]/.test(fs.readFileSync(path.join(W, 'en.html'), 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '')), '영어판에 한국어 없음');
for (const f of ['sim', 'levels']) require(path.join(W, 'js', f + '.js'));
const play = (L, mode) => { const s = Sim.create(L, mode); for (const [t, x, y] of L.sol) ok(Sim.apply(s, mode === 'coop' ? Sim.TOOLS[t].role : 0, t, x, y), L.name + ' 놓기 ' + [t, x, y]); while (!s.over) Sim.step(s); return s; };
for (const L of STAGES) for (const m of L.coop ? ['solo', 'coop'] : ['solo']) { const a = play(L, m), b = play(L, m); ok(a.win === 1, L.name + ' ' + m); ok(Sim.hash(a) === Sim.hash(b), L.name + ' 두 기기 같음'); }
ok(/app\.wk\.shown\(\)\)\) && \(!app\.G \|\| app\.demo\)\) return;/.test(rd('src/ui/app.js')), '뒤의 메뉴 배경 전투 쉬기');
const part = rd('src/ui/app/walk.js'); for (const k of ['gameGate', 'gameCount', 'app.played']) ok(part.includes(k), k);
for (const f of ['src/ui/app/playtime.js', 'src/ui/app/account.js']) ok((rd(f).match(/app\.fi\.stop\(\)/g) || []).length === (rd(f).match(/app\.wk\.stop\(\)/g) || []).length, f + ' 닫기');
ok(rd('src/ui/sync.js').includes("'walk'") && rd('src/ui/app/move.js').includes("'walk'"), '기록 키');
console.log(`워크 커맨더 검사 통과 (${n}개)`);
