// 특별 작전 그림 파일: 들여오기 도구(배경 지우기·자르기·작은 판·meta.json), build.js 목록, 불러오기(파일 없으면 null → 코드 그림). node test/spimg.js
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert'), { spawnSync } = require('child_process');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
global.RTS = {}; (0, eval)(fs.readFileSync(path.join(__dirname, '../src/ui/spimg.js'), 'utf8'));
ok(RTS.SP_IMG.get('hero_cadet') === null && !RTS.SP_IMG.has('hero_cadet'), '파일이 없으면 null(코드 그림으로 대신)');
// 가짜 Image로 받기 흐름
global.Image = class { set src(v) { this._s = v; this.naturalWidth = 0; setTimeout(() => { if (v.includes('bad')) this.onerror(); else { this.naturalWidth = 10; this.onload(); } }, 1); } get src() { return this._s; } };
RTS.SP_ART_FILES = { hero_cadet: { f: 'art/sp/hero_cadet.webp', s: 'art/sp/hero_cadet-s.webp', face: [.5, .1, .2] }, bg_sky: { f: 'art/sp/bad.webp' } };
RTS.SP_IMG.preload(true); ok(RTS.SP_IMG.get('hero_cadet') === null, '받는 중에는 null');
setTimeout(() => {
  ok(RTS.SP_IMG.get('hero_cadet') && RTS.SP_IMG.get('hero_cadet').src.endsWith('-s.webp'), '저사양 → 작은 판');
  ok(RTS.SP_IMG.get('bg_sky') === null && RTS.SP_IMG.progress().done === 2, '못 받은 그림은 null, 진행 2/2');
  // 들여오기 도구
  const py = spawnSync('python3', ['-c', 'import PIL, numpy'], { encoding: 'utf8' });
  if (py.status !== 0) { console.log('python3/Pillow 없음: 들여오기 검사 건너뜀'); return console.log('spimg ok', n); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spimg-')), out = path.join(dir, 'out');
  const mk = `from PIL import Image, ImageDraw
im = Image.new('RGB', (400, 600), (0, 255, 0)); d = ImageDraw.Draw(im); d.rectangle((150, 100, 250, 500), fill=(240, 240, 240)); d.rectangle((180, 250, 220, 300), fill=(0, 255, 0)); im.save('${dir}/hero_cadet.png')
Image.new('RGB', (1536, 1024), (40, 30, 20)).save('${dir}/bg_mine.png'); Image.new('RGB', (1024, 1536), (90, 150, 230)).save('${dir}/x.png')`;
  ok(spawnSync('python3', ['-c', mk]).status === 0, '시험 그림 만듦');
  const tool = path.join(__dirname, '../tools/spart_import.py');
  ok(spawnSync('python3', [tool, '--out', out, `${dir}/hero_cadet.png`, `${dir}/bg_mine.png`]).status === 0, '들여오기 실행');
  ok(spawnSync('python3', [tool, '--out', out, '--name', 'bg_sky', `${dir}/x.png`]).status === 0, '--name으로 들여오기');
  for (const f of ['hero_cadet.webp', 'hero_cadet-s.webp', 'bg_mine.webp', 'bg_mine-s.webp', 'bg_sky.webp', 'meta.json']) ok(fs.existsSync(path.join(out, f)), f + ' 만들어짐');
  const meta = JSON.parse(fs.readFileSync(path.join(out, 'meta.json'), 'utf8'));
  ok(Math.abs(meta.bg_mine.w / meta.bg_mine.h - 16 / 9) < .01, '가로 배경 16:9 ' + meta.bg_mine.w + 'x' + meta.bg_mine.h);
  ok(Math.abs(meta.bg_sky.w / meta.bg_sky.h - 2 / 3) < .01, '세로 배경 2:3');
  ok(meta.hero_cadet.face && meta.hero_cadet.face.length === 3, '영웅 얼굴 자리');
  const chk = spawnSync('python3', ['-c', `from PIL import Image; im = Image.open('${out}/hero_cadet.webp'); a = im.getchannel('A'); w, h = im.size; print(w, h, a.getpixel((2, 2)), a.getpixel((w // 2, h // 3)), a.getpixel((62, 187)))`], { encoding: 'utf8' }).stdout.trim().split(' ').map(Number);
  ok(chk[1] / chk[0] > 3.2, '둘레 잘라 냄 ' + chk.slice(0, 2)); ok(chk[2] === 0, '가장자리 초록 배경은 투명'); ok(chk[3] === 255, '흰 몸은 남음'); ok(chk[4] === 255, '몸 안의 초록(가장자리와 안 이어짐)은 남음');
  fs.rmSync(dir, { recursive: true, force: true }); console.log('spimg ok', n);
}, 20);
