// node build.js → 저장소 맨 위 index.html 생성. GitHub Pages가 이 파일을 그대로 서비스한다.
const fs = require('fs');
const order = ['engine/core', 'engine/map', 'engine/sim', 'engine/upgrade', 'engine/super', 'engine/market', 'engine/war', 'engine/diplomacy', 'engine/tribe', 'engine/ai', 'engine/net', 'engine/water', 'engine/campaign', 'engine/special', 'engine/brk', 'engine/shop', 'engine/hidden', 'data/content', 'data/settings', 'data/campaign', 'story/flow/gates', 'story/flow/kits', 'data/season2', 'data/s2arc1', 'data/s2fac', 'data/s2arc23', 'data/season3', 'data/s3fac', 'data/s3end', 'data/tutorial', 'data/daily', 'story/wild/maps', 'story/wild/units', 'data/learn', 'data/learn2', 'data/growth', 'data/voicelines', 'ui/terrain', 'ui/spimg', 'ui/special', 'ui/brkart', 'ui/brk', 'ui/model3d', 'ui/models/pioneers', 'ui/models/ironclad', 'ui/models/swarm', 'ui/models/wild', 'ui/render', 'ui/hiddenart', 'ui/build3d', 'ui/models/b_pioneers', 'ui/models/b_ironclad', 'ui/models/b_swarm', 'ui/models/b_neutral', 'ui/s2art', 'ui/s3ground', 'ui/glfx', 'ui/music', 'ui/sound', 'ui/perflog', 'ui/sync', 'ui/svc', 'ui/parts', 'ui/app/net', 'ui/app/fight', 'ui/app/walk', 'ui/app/hub', 'ui/app/flow', 'ui/app/shop', 'ui/app/hidden', 'ui/app/learn', 'ui/app/account', 'ui/app/guard', 'ui/app/playtime', 'ui/app/move', 'ui/app/perf', 'ui/app'];
const src = order.map(f => fs.readFileSync(`src/${f}.js`, 'utf8')).join('\n');
const I18N = require('./tools/i18n.js'), rd = f => fs.readFileSync(f, 'utf8'), enTxt = rd('src/i18n/en.json') + rd('src/i18n/learn_en.js');
// 빌드 버전: 소스 내용의 해시. 둘이 대전 대기실에서 두 기기의 버전이 같은지 비교한다.
const build = require('crypto').createHash('sha1').update(src + enTxt).digest('hex').slice(0, 7);
// 유닛 대답 녹음 파일: voice 폴더에 있는 파일만 목록으로 넣는다(없으면 기기 음성·합성 음성으로 대신한다)
const AUDIO = /^(p_[a-z]+-(select|move|attack)-\d+)\.(mp3|m4a|ogg|wav)$/;
const voice = {}; if (fs.existsSync('voice')) for (const f of fs.readdirSync('voice').sort()) { const m = f.match(AUDIO); if (m) voice[m[1]] = 'voice/' + f; }
// 특별 작전 그림: art/sp/<이름>.webp(큰 판)와 <이름>-s.webp(저사양 작은 판). 크기·얼굴 위치는 art/sp/meta.json(tools/spart_import.py가 만든다)
const ART = /^([a-z]+(?:_[a-z]+)+)(-s)?\.webp$/, spArt = {};
if (fs.existsSync('art/sp')) { let meta = {}; try { meta = JSON.parse(fs.readFileSync('art/sp/meta.json', 'utf8')); } catch (e) {}
  for (const f of fs.readdirSync('art/sp').sort()) { const m = f.match(ART); if (!m) continue; const e = spArt[m[1]] = spArt[m[1]] || Object.assign({}, meta[m[1]] || {}); e[m[2] ? 's' : 'f'] = 'art/sp/' + f; }
  for (const k of Object.keys(spArt)) if (!spArt[k].f) { spArt[k].f = spArt[k].s; } }
// 언어별 쪽(2026-12-27): index.html = 한국어, en.html = 영어. 머리 스크립트가 고른 언어(kjh-rts:lang) 또는 기기 언어(한국어면 한국어, 그 밖은 영어)에 맞는 쪽으로 옮긴다.
// 두 쪽의 소스·BUILD가 같아 한국어 기기와 영어 기기도 둘이 하기가 된다. 영어 문자열은 src/i18n/en.json(만드는 법: tools/i18n.js 머리말)
const HEAD = lang => `<script>(function(){var w='';try{w=localStorage.getItem('kjh-rts:lang')||''}catch(e){}if(w!=='ko'&&w!=='en')w=/^ko/i.test(navigator.language||'ko')?'ko':'en';if(w!=='${lang}'){window.RTS_GO=1;location.replace((w==='en'?'en.html':'./index.html')+location.search+location.hash)}})()</script>\n`;
function page(lang) { const en = lang === 'en', T = en && I18N.make(JSON.parse(rd('src/i18n/en.json')));
  const code = en ? order.map(f => I18N.js(rd(`src/${f}.js`), f, T) + (f === 'data/learn2' ? '\n' + rd('src/i18n/learn_en.js') : '')).join('\n') : src;
  const js = `if (globalThis.RTS_GO) throw new Error('language redirect');\n(globalThis.RTS = globalThis.RTS || {}).BUILD = '${build}';\nglobalThis.RTS.LANG = '${lang}'; globalThis.RTS.LANG_KO = '\\ud55c\\uad6d\\uc5b4';\nglobalThis.RTS.VOICE_FILES = ${JSON.stringify(en ? {} : voice)};\nglobalThis.RTS.SP_ART_FILES = ${JSON.stringify(spArt)};\n` + code;
  let tpl = rd('src/index.template.html'); if (en) tpl = I18N.html(tpl, T).replace('manifest.webmanifest', 'manifest.en.webmanifest');
  const p = tpl.replace('/*__BUNDLE__*/', () => js), i = p.indexOf('<div id="kr-app">'), out = en ? 'en.html' : 'index.html';
  fs.writeFileSync(out, `<!doctype html>\n<html lang="${lang}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n` + HEAD(lang) + p.slice(0, i) + '</head>\n<body>\n' + p.slice(i) + '\n</body>\n</html>\n');
  if (T && T.missing.length) console.log(`⚠ 영어 번역 빠짐 ${T.missing.length}개(한국어로 나옴). 보기: node tools/i18n.js`);
  return Math.round(fs.statSync(out).size / 1024) + 'KB'; }
console.log('index.html', page('ko'), 'en.html', page('en'), 'build ' + build, '유닛 녹음 ' + Object.keys(voice).length + '개', '특별 작전 그림 ' + Object.keys(spArt).length + '장');
