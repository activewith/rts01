// fight01 저장소에서 만든 파일이다. 여기서 고치지 말고 fight01을 고친 뒤 node tools/op.js 로 다시 만든다.
// 이야기·인물 수치·적 배치. 숫자를 고칠 때는 이 파일만 보면 된다.
const HEROES = {
  hanbyeol: { name: '대장 한별', side: '개척단', art: 'hero_hanbyeol', face: [.5748, .1132, .1817, 762, 1115], role: '고른 힘', hp: 100, spd: 1, pow: 1, reach: 1, grab: 1, col: '#ffcf5a', bars: [3, 3, 3], sp: '망토 돌려차기', su: '빛의 파동', line: '빛이 꺼져도 두 주먹은 남아 있다.' },
  belka: { name: '지휘관 벨카', side: '철갑회', art: 'hero_belka', face: [.4806, .1127, .1817, 747, 1099], role: '빠른 쌍검', hp: 88, spd: 1.2, pow: .86, reach: 1.28, grab: .9, col: '#52f5dc', bars: [2, 5, 2], sp: '회전 베기', su: '잔상 난무', line: '철갑회는 약속을 지킨다. 등불을 되찾는다.' },
  sera: { name: '여왕 세라', side: '포자군락', art: 'hero_sera', face: [.54, .185, .16, 713, 1186], role: '긴 손길과 노래', hp: 92, spd: 1.02, pow: .95, reach: 1.4, grab: .85, col: '#f2a8ff', bars: [3, 3, 2], sp: '꽃잎 회오리', su: '여왕의 노래', line: '아픈 아이들을 깨우러 가자꾸나.' },
  knight: { name: '견습 기사', side: '견습 지휘관', art: 'hero_ironcadet', face: [.45, .25, .3, 775, 1140], role: '잡기와 힘', hp: 125, spd: .84, pow: 1.25, reach: .95, grab: 1.5, col: '#5af0e0', bars: [5, 2, 5], sp: '두 팔 돌리기', su: '별똥별 내려찍기', line: '견습 지휘관, 접속 완료! 내가 직접 갈게.' },
  shadow: { name: '그림자 대장', side: '그림자 개척단', art: 'hero_shadow', face: [.5748, .1132, .1817, 762, 1115], role: '날랜 주먹', hp: 90, spd: 1.14, pow: 1.02, reach: 1.02, grab: 1, col: '#d9a0ff', bars: [3, 4, 2], sp: '그림자 돌려차기', su: '그림자 파동', line: '그림자는 빛 곁에 있어야 하지.', hide: 1 },
};
// 적: hp 체력, spd 걸음, dmg 피해, poise 버팀(0이면 맞을 때마다 움찔)
const FOES = {
  bladebot: { name: '녹슨 칼날봇', hp: 34, spd: .032, dmg: 7, poise: 0, pts: 200, mv: ['slash'], rng: 1.35, col: '#d66bff' },
  sledbot: { name: '얼음 썰매봇', hp: 30, spd: .046, dmg: 8, poise: 0, pts: 300, mv: ['slide', 'jabE'], rng: 3.2, col: '#ff9d4a' },
  gunbot: { name: '녹슨 사수봇', hp: 28, spd: .028, dmg: 7, poise: 0, pts: 300, mv: ['shoot'], rng: 5.5, col: '#ffb24a', far: 1 },
  claw: { name: '잿빛 갈퀴충', hp: 24, spd: .05, dmg: 6, poise: 0, pts: 250, mv: ['leap', 'scratch'], rng: 2.5, col: '#c8ff5a' },
  heavybot: { name: '녹슨 중장봇', hp: 105, spd: .024, dmg: 14, poise: 30, pts: 800, mv: ['smash', 'rushE'], rng: 1.6, col: '#d66bff', big: 1 },
  driller: { name: '잿빛 굴착기', hp: 430, spd: .03, dmg: 15, poise: 120, pts: 5000, boss: 1, big: 2, mv: ['drill', 'dcharge', 'quake'], rng: 2.6, col: '#c76bff', say: '내… 보석… 전부… 내 거…' },
  duelist: { name: '녹슨 쌍날기사', hp: 430, spd: .044, dmg: 12, poise: 75, pts: 8000, boss: 1, big: 1, mv: ['combo', 'dashcut', 'leapcut'], rng: 2.1, col: '#e6a1ff', say: '느려… 전부… 내가 먼저다!' },
  guardian: { name: '잿빛 수호자', hp: 640, spd: .034, dmg: 14, poise: 115, pts: 15000, boss: 1, big: 2, mv: ['fist', 'beam', 'storm'], rng: 2.4, col: '#c76bff', say: '빛은… 내 것이다…' },
};
const LEVELS = [{ id: 0, name: '쉬움', hp: .85, dmg: .7, tok: 1, wait: 1.35 }, { id: 1, name: '보통', hp: 1.12, dmg: 1.15, tok: 2, wait: .95 }, { id: 2, name: '어려움', hp: 1.35, dmg: 1.6, tok: 3, wait: .65 }];
// 물결: x = 카메라가 멈추는 곳, foes = [종류, 들어오는 쪽(-1 왼쪽, 1 오른쪽, 0 위에서), 늦게 나오는 시간(프레임)]
const B = 'bladebot', S = 'sledbot', GB = 'gunbot', C = 'claw', H = 'heavybot';
const OPS = [
  { name: '잿빛 광산', sub: '등불 첫째 조각', theme: 'mine', len: 62, song: 0, heart: '욕심보다 사람이 먼저',
    intro: [['hanbyeol', '조각 하나가 이 광산 아래에서 울리고 있다.'], ['mir', '조심하세요! 조각에 닿은 기계와 벌레가 잿빛에 홀려 버렸어요.'], ['@', null], ['mir', '총은 안 돼도 주먹의 빛은 통해요. 정신이 번쩍 들게 해 주세요!']],
    waves: [
      { x: 7, foes: [[B, 1, 0], [B, 1, 50], [B, -1, 200]] },
      { x: 17, foes: [[C, 0, 0], [C, 0, 20], [B, 1, 60], [C, -1, 260], [B, 1, 300]] },
      { x: 28, foes: [[GB, 1, 0], [B, 1, 20], [B, -1, 60], [C, 0, 280], [GB, -1, 320]] },
      { x: 39, foes: [[H, 1, 0], [C, -1, 120], [C, 1, 160], [B, -1, 340]] },
      { x: 52, boss: 'driller', foes: [] }],
    things: [['crate', 4.5, -1.6, 'juice'], ['barrel', 9, .9, 'star'], ['crate', 13, -1.9, 'pipe'], ['crystal', 20, -2, 'star'], ['crate', 24, 1, 'lunch'], ['barrel', 31, -1.9, 'juice'], ['crystal', 35, -1.8, 'star'], ['crate', 42, -1.9, 'lunch'], ['barrel', 43.2, -1.9, 'pipe'], ['crate', 50, 1, 'juice']],
    boss: [['!driller', '내… 보석… 전부… 내 거…'], ['@', '보석보다 네가 먼저야. 지금 꺼내 줄게!']],
    win: [['!driller', '…어? 내가… 사람들을 다치게 했어?'], ['@', '괜찮아. 이제 정신이 들었으면 됐어.'], ['mir', '첫째 조각을 찾았어요! 다음 신호는 협곡 열차예요.']] },
  { name: '협곡 열차', sub: '등불 둘째 조각', theme: 'train', len: 70, song: 1, heart: '서두르지 말고 차례대로',
    intro: [['mir', '둘째 조각이 달리는 열차 맨 앞칸에 있어요!'], ['belka', '저 열차의 기계들은 한때 우리 철갑회의 동료였다.'], ['@', '그럼 더더욱 깨워야지. 지붕 위로 간다!']],
    waves: [
      { x: 7, foes: [[S, 1, 0], [S, -1, 50], [B, 1, 90], [S, 1, 260]] },
      { x: 18, foes: [[GB, 1, 0], [GB, -1, 30], [S, 1, 70], [B, -1, 240], [B, 1, 280]] },
      { x: 30, foes: [[H, 1, 0], [S, -1, 60], [S, 1, 220], [C, 0, 360], [C, 0, 380]] },
      { x: 43, foes: [[C, 0, 0], [C, 0, 15], [C, 0, 30], [GB, 1, 120], [H, -1, 300], [S, 1, 420]] },
      { x: 59, boss: 'duelist', foes: [] }],
    things: [['crate', 4, -1.8, 'juice'], ['barrel', 11, 1, 'star'], ['crate', 15, -1.9, 'saber'], ['barrel', 22, -1.9, 'juice'], ['crate', 26, 1, 'lunch'], ['barrel', 34, -1.9, 'pipe'], ['crate', 39, -1.8, 'star'], ['crate', 47, .9, 'lunch'], ['barrel', 52, -1.9, 'saber'], ['crate', 56, -1.9, 'juice']],
    boss: [['!duelist', '느려… 전부… 내가 먼저다!'], ['@', '먼저 가는 것보다 함께 가는 게 중요해.']],
    win: [['!duelist', '차례를… 지키는 것. 그게 우리 규약이었지.'], ['belka', '기억해 냈구나. 돌아온 것을 환영한다.'], ['mir', '마지막 조각은 하늘 요새! 열차를 그대로 타고 올라가요!']] },
  { name: '잿빛 하늘 요새', sub: '등불 마지막 조각', theme: 'fort', len: 78, song: 2, heart: '나는 혼자가 아니야',
    intro: [['sera', '저 위에서 누군가 혼자 울고 있구나.'], ['hanbyeol', '조각을 모은 것도, 기계들을 홀린 것도 그 외로움일 것이다.'], ['@', '그럼 혼내는 게 아니라 데리러 가는 거네.']],
    waves: [
      { x: 7, foes: [[B, 1, 0], [GB, 1, 30], [C, 0, 60], [S, -1, 90], [B, -1, 280]] },
      { x: 18, foes: [[H, 1, 0], [GB, -1, 30], [C, 0, 180], [C, 0, 195], [B, 1, 320]] },
      { x: 30, foes: [[S, 1, 0], [S, -1, 15], [S, 1, 140], [S, -1, 160], [GB, 1, 320], [GB, -1, 340]] },
      { x: 42, foes: [[C, 0, 0], [C, 0, 12], [C, 0, 24], [B, 1, 180], [B, -1, 200], [H, 1, 400]] },
      { x: 54, foes: [[H, 1, 0], [H, -1, 120], [GB, 1, 340], [S, -1, 400]] },
      { x: 67, boss: 'guardian', foes: [] }],
    things: [['crate', 4, -1.8, 'juice'], ['barrel', 10, -1.9, 'saber'], ['crate', 15, 1, 'star'], ['crate', 22, -1.9, 'lunch'], ['barrel', 27, -1.9, 'pipe'], ['barrel', 34, 1, 'juice'], ['crate', 38, -1.9, 'lunch'], ['crate', 46, -1.9, 'star'], ['barrel', 50, 1, 'saber'], ['crate', 59, -1.9, 'lunch'], ['crate', 60.2, -1.9, 'lunch'], ['barrel', 64, 1, 'juice']],
    boss: [['!guardian', '빛은… 내 것이다… 다시는… 어둠 속에 혼자 있지 않겠다!'], ['@', '빛은 나누어도 줄지 않아. 나누면 더 밝아져.']],
    win: [['!guardian', '나누어도… 줄지 않는다고…?'], ['@', '응. 같이 가자. 이제 혼자가 아니야.'], ['hanbyeol', '세 조각이 모였다. 등불을 켜자. 모두의 등불을.']] },
];
// 필살기: 첫째는 처음부터, 둘째·셋째는 이야기에서 익힌다. 쓰는 법: 필살 / 위+필살 / 아래+필살
const SUPERS = { hanbyeol: [['suHan', '빛의 파동'], ['suRise', '하늘 가르기'], ['suStar', '빛의 유성']], belka: [['suBel', '잔상 난무'], ['suStorm', '칼날 폭풍'], ['suCut', '차원 베기']], sera: [['suSer', '여왕의 노래'], ['suRain', '포자 비'], ['suBloom', '꽃의 품']], knight: [['suKni', '별똥별 내려찍기'], ['suFist', '로켓 주먹'], ['suQuake', '대지 울리기']], shadow: [['suHan', '그림자 파동'], ['suBel', '그림자 분신'], ['suRain', '검은 별비']] };
const SKILLS = { roll: ['구르기', '위나 아래로 가며 특수: 구르며 피한다. 체력을 쓰지 않는다', 90], dj: ['이단 점프', '공중에서 점프를 한 번 더', 120], dive: ['내려찍기', '공중에서 아래와 공격: 둘레 적을 날린다', 150], counter: ['받아치기', '맞기 바로 전에 공격을 누르면 되받아친다', 220], fin: ['연속기 마무리', '마지막 공격이 땅을 울려 둘레 적도 맞힌다', 260], drain: ['빛 모으기', '적을 쓰러뜨릴 때마다 체력이 조금 찬다', 320] };
const STATS = { hp: ['튼튼한 몸', '체력 8%', 40], pow: ['강한 주먹', '공격 7%', 50], sg: ['밝은 마음', '필살 게이지 15% 빨리', 45] };
const OPENING = ['첫 빛의 차원문을 지나 회색 대지로 돌아온 밤.', '첫 빛이 나누어 준 「빛의 등불」이 세 조각으로 깨져 사라졌다.', '등불이 꺼지자 총도 기지도 모두 멈췄다.', '남은 것은 두 주먹. 잿빛에 홀린 친구들을 깨우고 등불을 되찾아라!'];
const ENDING = ['세 조각이 맞물리자 등불이 다시 켜졌다.', '굴착기는 무너진 길을 뚫고, 쌍날기사는 열차의 차례를 지킨다.', '수호자는 등불 곁에서 가장 늦게까지 불을 지킨다. 이제 혼자가 아니다.', '그날 밤 회색 대지에는 창문마다 작은 빛이 켜졌다.'];

// 암호 풀이: 짧은 이야기를 읽고 식을 세우는 문제(초등 저학년)
const RI = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const QUIZ = [
  () => { const a = RI(12, 29), b = RI(5, 14), c = RI(3, 9); return [`열차에 봇이 ${a}대 타고 있었어요. 첫 역에서 ${b}대가 내리고, 다음 역에서 ${c}대가 탔어요. 지금 열차에는 봇이 몇 대 있나요?`, a - b + c, `${a} - ${b} + ${c} = ${a - b + c}`]; },
  () => { const a = RI(3, 6), b = RI(2, 5), c = RI(2, 7); return [`미르가 배터리를 한 상자에 ${a}개씩 ${b}상자 담았어요. 상자 밖에 ${c}개가 더 있어요. 배터리는 모두 몇 개인가요?`, a * b + c, `${a}씩 ${b}묶음은 ${a * b}, 거기에 ${c}을 더하면 ${a * b + c}`]; },
  () => { const a = RI(21, 45), b = RI(6, 18); return [`한별은 빛 조각을 ${a}개 모았어요. 벨카는 한별보다 ${b}개 적게 모았어요. 벨카가 모은 빛 조각은 몇 개인가요?`, a - b, `${a} - ${b} = ${a - b}`]; },
  () => { const a = RI(8, 19), b = RI(3, 9); return [`갈퀴충이 ${a}마리 깨어났어요. 양육충은 갈퀴충보다 ${b}마리 더 많이 깨어났어요. 깨어난 벌레는 모두 몇 마리인가요?`, a * 2 + b, `양육충은 ${a + b}마리, 모두 ${a} + ${a + b} = ${a * 2 + b}`]; },
  () => { const h = RI(2, 9), a = RI(1, 3); return [`등불을 ${h}시에 켰어요. ${a}시간 30분이 지났어요. 지금은 몇 시 몇 분인가요?`, `${(h + a - 1) % 12 + 1}시 30분`, `${h}시에서 ${a}시간 뒤는 ${(h + a - 1) % 12 + 1}시, 30분 더 지나면 ${(h + a - 1) % 12 + 1}시 30분`, [`${(h + a) % 12 + 1}시 30분`, `${(h + a - 1) % 12 + 1}시`]]; },
  () => { const n = RI(2, 5), k = RI(3, 6); return [`도시락 ${n * k}개를 친구 ${n}명이 똑같이 나누어 먹으려고 해요. 한 명이 몇 개씩 먹을 수 있나요?`, k, `${n}명이 ${k}개씩이면 ${n * k}개`]; },
  () => { const a = RI(30, 60), b = RI(8, 19), c = RI(5, 12); return [`요새로 가는 계단은 ${a}칸이에요. 세라는 ${b}칸을 오르고 쉬었다가 ${c}칸을 더 올랐어요. 몇 칸이 남았나요?`, a - b - c, `${a} - ${b} - ${c} = ${a - b - c}`]; },
  () => { const a = RI(5, 9), b = RI(2, a - 2); return [`개척단 부대에 소총병이 ${a}명 있어요. 의무병은 소총병보다 ${b}명 적어요. 소총병과 의무병은 모두 몇 명인가요?`, a * 2 - b, `의무병은 ${a - b}명, 모두 ${a} + ${a - b} = ${a * 2 - b}`]; },
  () => { const a = RI(5, 12), b = RI(6, 15); return [`미르가 광석을 가지고 있었어요. 탑을 짓느라 ${a}개를 썼더니 ${b}개가 남았어요. 처음에 가진 광석은 몇 개인가요?`, a + b, `쓴 ${a}개와 남은 ${b}개를 합치면 ${a + b}`]; },
  () => { const a = RI(3, 7), b = RI(2, 6); return [`봇들이 한 줄로 섰어요. 너트는 앞에서 ${a}번째, 뒤에서 ${b}번째예요. 줄에 선 봇은 모두 몇 대인가요?`, a + b - 1, `너트가 두 번 세어지니 ${a} + ${b} - 1 = ${a + b - 1}`]; },
  () => { const n = RI(2, 4), k = RI(4, 6), x = RI(7, 9); return [`수송선 ${n}척이 아침 ${x}시에 떠났어요. 한 척에 대원이 ${k}명씩 탔어요. 대원은 모두 몇 명인가요?`, n * k, `시각은 쓰지 않아요. ${k}명씩 ${n}척이면 ${n * k}명`]; },
  () => { const a = RI(9, 15), b = RI(3, 6); return [`벨카의 봇은 ${a}대예요. 벨카의 봇은 세라의 벌레보다 ${b}만큼 많아요. 세라의 벌레는 몇 마리인가요?`, a - b, `벌레가 더 적어요. ${a} - ${b} = ${a - b}`]; },
  () => { const s = RI(2, 5), a = RI(1, 6); return [`기록판에 수가 적혀 있어요. ${a}, ${a + s}, ${a + s * 2}, ${a + s * 3}, □. 빈칸에 들어갈 수는 무엇인가요?`, a + s * 4, `${s}씩 커지니 ${a + s * 3} 다음은 ${a + s * 4}`]; },
];
let lastQ = -1;
function makeQuiz() {
  let k; do k = RI(0, QUIZ.length - 1); while (k === lastQ); lastQ = k;
  const [q, a, why, wr] = QUIZ[k](), opts = [a]; (wr || []).forEach((w) => opts.push(w));
  while (opts.length < 3) { const w = a + [1, -1, 2, -2, 10, -10, 3][RI(0, 6)]; if (w > 0 && !opts.includes(w)) opts.push(w); }
  return { q, a, why, opts: opts.sort(() => Math.random() - .5) };
}
