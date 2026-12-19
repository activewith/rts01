// special.js — 특별 작전 「빛의 원정」(2026-12): 시즌 2와 3 사이의 1인용 놀이.
// 진영(fac)마다 장·무기·동료·적·보스가 다르다: 개척단(pioneers) — 빛 소총·사람 동료 / 철갑회(ironclad, 2026-12-13) — 레이저 포·봇 동료·합체·송전탑·대신 막기 /
// 포자군락(swarm, 2026-12-13) — 포자 침·벌레 동료(고치에서 깨움)·맹독충 합체·노래 꽃으로 두꺼비 진정·아기 벌레 구하기.
// 견습 지휘관(플레이어 자신)이 잿빛 잔재가 남은 지역으로 직접 나가 싸운다. 손가락 하나로 끌어서 움직이고 총은 저절로 쏜다.
// 빛 조각을 모아 레벨이 오르면 그림 카드 3장 중 하나(무기·강화)를 고른다. 갇힌 동료(본편 개척단 유닛)를 구하면 함께 싸운다.
// 지역마다 시간이 다 되면 보스가 나오고, 보스를 쓰러뜨리면 장 완료. 땅에는 통과 못 하는 벽·바위·수정 기둥.
// 이 파일은 계산만 한다(DOM 없음). 그리기·입력은 src/ui/special.js. 좌표 단위는 '논리 단위'(화면 짧은 변 ≈ 360).
// 판은 저장하지 않으므로 결정성은 검사용(시드 난수)으로만 지킨다. 지형은 위치만으로 정해진다(어디로 가도 끝없이, 다시 와도 같은 자리).
(function () {
  const TAU = Math.PI * 2, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const SP = RTS.SP = {};
  const rnd = S => { S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0; return S.seed / 4294967296; };
  SP.rnd = rnd;

  // ════════════ 판 밖 강화(광석) ════════════
  SP.UPS = [
    // 2026-12-19 개편: 단계를 늘리고(하트·공격 5단계) 무기 숙련·재빠른 손을 더해 판 밖 성장이 다음 판에서 바로 느껴지게
    { id: 'hp', name: '튼튼한 갑옷', icon: '🛡️', max: 5, text: ['시작 하트 +1', '시작 하트 +2', '시작 하트 +3', '시작 하트 +4', '시작 하트 +5'] },
    { id: 'pow', name: '빛 결정', icon: '💎', max: 5, text: ['모든 공격 +10%', '모든 공격 +20%', '모든 공격 +30%', '모든 공격 +40%', '모든 공격 +50%'] },
    { id: 'arms', name: '무기 숙련', icon: '🔫', max: 2, text: ['처음 무기를 2단계로 들고 시작', '처음 무기를 3단계로 들고 시작'] },
    { id: 'cool', name: '재빠른 손', icon: '⏱️', max: 3, text: ['모든 무기 5% 빨리', '모든 무기 10% 빨리', '모든 무기 15% 빨리'] },
    { id: 'spd', name: '빠른 발', icon: '👟', max: 3, text: ['이동 +6%', '이동 +12%', '이동 +18%'] },
    { id: 'mag', name: '빛 자석', icon: '🧲', max: 2, text: ['빛 조각을 더 멀리서', '빛 조각을 훨씬 멀리서'] },
    { id: 'luck', name: '행운', icon: '🍀', max: 3, text: ['카드 다시 뽑기 1번', '카드 다시 뽑기 2번', '카드 다시 뽑기 3번'] }];
  SP.COST = [100, 220, 380, 600, 900];
  SP.upCost = lv => SP.COST[lv] || Infinity;
  SP.stats = function (up, o) { const u = up || {}, L = k => u[k] || 0, rank = (o && o.rank) || 0;
    const badge = !!(o && o.badge), fac = (o && o.fac) || 'pioneers';
    return { hearts: 7 + L('hp') + (rank >= 2 ? 1 : 0) + (rank >= 4 ? 1 : 0), pow: 1 + .1 * L('pow'), spd: 1 + .06 * L('spd'), mag: 1 + .3 * L('mag'), rerolls: L('luck'), arms: L('arms'), cool: Math.pow(.95, L('cool')), aegis: badge && fac === 'pioneers', revive: badge && fac === 'ironclad', regen: badge && fac === 'swarm', rank }; };
  // 진영 특별 훈장(그 진영 세 장을 모두 깨면). 개척단 빛의 가호 · 철갑회 강철의 맹세
  SP.BADGES = { pioneers: { name: '빛의 가호', medal: '개척단 특별 훈장 「빛의 훈장」', text: '판마다 첫 공격 한 번을 막고, 빛 원반을 들고 시작한다' },
    ironclad: { name: '강철의 맹세', medal: '철갑회 특별 훈장 「강철의 맹세」', text: '판마다 하트가 다 떨어지면 한 번 하트 3으로 다시 일어나고, 회전 칼날을 들고 시작한다' },
    swarm: { name: '세라의 노래', medal: '포자군락 특별 훈장 「세라의 노래」', text: '30초마다 하트 하나가 저절로 차고, 꽃잎 칼날을 들고 시작한다' } };
  SP.BADGE = SP.BADGES.pioneers;
  SP.badgeInfo = fac => SP.BADGES[fac] || SP.BADGE;
  SP.FAC_NAME = { pioneers: '개척단', ironclad: '철갑회', swarm: '포자군락' };
  // 2026-12-19 개편: 전체적으로 너무 쉽다는 의견 → 세 난이도 모두 올림. 어려움은 금빛 거인·보스에게 닿으면 하트 하나를 더 잃는다
  SP.LEVELS = { easy: { name: '쉬움', hp: .8, rate: .9, boss: .8, kill: .8 }, normal: { name: '보통', hp: 1, rate: 1.05, boss: 1.1, kill: 1 }, hard: { name: '어려움', hp: 1.65, rate: 1.4, boss: 1.6, kill: 1.3, dmg: 1 } };

  // ════════════ 무기·강화·동료·적 ════════════
  // fac: 그 진영 카드에만 나온다. m: 쏘는 방식(gun 자동 사격 · orbit 둘레를 돎 · zap 튀는 전기 · lob 던지는 폭탄 · homing 따라가는 미사일)
  SP.WEAPONS = {
    rifle: { fac: 'pioneers', m: 'gun', icon: '🔫', name: '빛 소총', max: 5, desc: ['가까운 적을 저절로 쏜다', '위력 +40%', '두 발씩 쏜다', '더 빠르게 쏜다', '세 발 + 꿰뚫기'] },
    disc: { fac: 'pioneers', m: 'orbit', icon: '🌀', name: '빛 원반', max: 5, desc: ['내 둘레를 도는 빛 원반', '원반 2개', '원반이 더 크고 빠르게', '원반 3개', '원반 4개 + 위력 2배'] },
    bolt: { fac: 'pioneers', m: 'zap', icon: '⚡', name: '번개', max: 5, desc: ['멀리 있는 적에게 번개', '번개가 3마리로 튄다', '더 자주 친다', '5마리로 튄다', '번개 두 줄기'] },
    bomb: { fac: 'pioneers', m: 'lob', icon: '💥', name: '빛 폭탄', max: 5, desc: ['적이 많은 곳에 폭탄', '폭발이 더 크다', '더 자주 던진다', '두 개씩 던진다', '폭발 크게 + 위력 2배'] },
    laser: { fac: 'ironclad', m: 'gun', icon: '🔆', name: '레이저 포', max: 5, desc: ['가까운 적에게 레이저를 쏜다', '위력 +40%', '두 줄기씩 쏜다', '더 빠르게 쏜다', '세 줄기 + 꿰뚫기'] },
    saw: { fac: 'ironclad', m: 'orbit', icon: '⚙️', name: '회전 칼날', max: 5, desc: ['내 둘레를 도는 톱니 칼날', '칼날 2개', '칼날이 더 크고 빠르게', '칼날 3개', '칼날 4개 + 위력 2배'] },
    chain: { fac: 'ironclad', m: 'zap', icon: '🔗', name: '전격 사슬', max: 5, desc: ['멀리 있는 적에게 전기 사슬', '사슬이 3마리로 이어진다', '더 자주 친다', '5마리로 이어진다', '사슬 두 줄기'] },
    missile: { fac: 'ironclad', m: 'homing', icon: '🚀', name: '유도 미사일', max: 5, desc: ['적을 따라가 터지는 미사일', '폭발이 더 크다', '더 자주 쏜다', '두 발씩 쏜다', '세 발 + 위력 1.6배'] },
    spore: { fac: 'swarm', m: 'gun', icon: '🦠', name: '포자 침', max: 5, desc: ['가까운 적에게 포자 침을 쏜다', '위력 +40%', '두 발씩 쏜다', '더 빠르게 쏜다', '세 발 + 꿰뚫기'] },
    petal: { fac: 'swarm', m: 'orbit', icon: '🌸', name: '꽃잎 칼날', max: 5, desc: ['내 둘레를 도는 꽃잎 칼날', '꽃잎 2장', '꽃잎이 더 크고 빠르게', '꽃잎 3장', '꽃잎 4장 + 위력 2배'] },
    acid: { fac: 'swarm', m: 'lob', icon: '🧪', name: '산성 주머니', max: 5, desc: ['적이 많은 곳에 산성 주머니', '터지는 곳이 더 넓다', '더 자주 던진다', '두 개씩 던진다', '넓게 + 위력 2배'] },
    gnat: { fac: 'swarm', m: 'homing', icon: '🐝', name: '꼬마 날벌레', max: 5, desc: ['적을 따라가 터지는 날벌레', '터지는 곳이 더 넓다', '더 자주 보낸다', '두 마리씩', '세 마리 + 위력 1.6배'] } };
  SP.START = { pioneers: 'rifle', ironclad: 'laser', swarm: 'spore' }; // 처음 든 무기
  SP.ORBIT = { pioneers: 'disc', ironclad: 'saw', swarm: 'petal' }; // 특별 훈장으로 들고 시작하는 둘레 무기
  SP.PASSIVES = {
    boots: { icon: '👟', name: '빠른 신발', max: 3, desc: '빨리 달린다' }, magnet: { icon: '🧲', name: '빛 자석', max: 3, desc: '빛 조각을 멀리서 끌어온다' },
    armor: { icon: '🛡️', name: '튼튼한 갑옷', max: 3, desc: '하트 +1, 하트 하나 채움' }, focus: { icon: '🎯', name: '집중', max: 3, desc: '모든 무기가 더 빨리' },
    crystal: { icon: '💎', name: '빛 결정', max: 3, desc: '모든 공격 위력 +20%' } };
  // 무기 진화(2026-12-19): 무기 5단계 + 짝 강화 1단계 이상이면 '진화' 카드가 나온다 → 6단계(★). 쏘는 방식마다 짝이 정해져 있다
  SP.EVO_PAIR = { gun: 'focus', orbit: 'armor', zap: 'crystal', lob: 'magnet', homing: 'boots' };
  SP.EVO = { rifle: ['빛 관통포', '굵은 빛줄기 네 발이 적을 줄줄이 꿰뚫는다'], disc: ['빛의 고리', '원반 6개가 넓게 돌며 적 탄도 지운다'], bolt: ['천둥 폭풍', '번개 세 줄기가 7마리씩 튄다'], bomb: ['빛 융단 폭격', '큰 폭탄 세 개를 한꺼번에'],
    laser: ['섬광 집속포', '굵은 레이저 네 줄기가 적을 줄줄이 꿰뚫는다'], saw: ['강철 회오리', '칼날 6개가 넓게 돌며 적 탄도 지운다'], chain: ['뇌전 그물', '사슬 세 줄기가 7마리씩 이어진다'], missile: ['미사일 비', '미사일 다섯 발이 따라가 크게 터진다'],
    spore: ['포자 폭풍', '굵은 포자 네 발이 적을 줄줄이 꿰뚫는다'], petal: ['꽃잎 소용돌이', '꽃잎 6장이 넓게 돌며 적 탄도 지운다'], acid: ['산성 비', '큰 산성 주머니 세 개를 한꺼번에'], gnat: ['날벌레 떼', '날벌레 다섯 마리가 따라가 크게 터진다'] };
  SP.evoReady = (S, k) => { const W = SP.WEAPONS[k]; return !!W && (S.weapons[k] || 0) === 5 && (S.pas[SP.EVO_PAIR[W.m]] || 0) >= 1; };
  SP.COMPS = { rifle: { icon: '🪖', name: '소총병', desc: '나를 따라오며 총을 쏜다' }, gren: { icon: '🧨', name: '척탄병', desc: '적 무리에 수류탄' }, medic: { icon: '⛑️', name: '의무병', desc: '20초마다 하트 하나 치료' },
    tank: { icon: '🚙', name: '포격전차', desc: '느리지만 큰 포탄' }, gunship: { icon: '🚁', name: '강습기', desc: '내 위를 돌며 쏜다' },
    // 철갑회: 녹슨 봇을 인사 신호로 깨운다. 쌍날기사는 칼날봇 2 + 사수봇 1 합체 카드로만
    blade: { icon: '🗡️', name: '칼날봇', desc: '가까운 적에게 달려가 벤다', bot: true }, gunner: { icon: '🎯', name: '사수봇', desc: '청록 레이저를 쏜다', bot: true },
    repair: { icon: '🔧', name: '정비봇', desc: '20초마다 하트 하나 고친다', bot: true }, heavy: { icon: '🤖', name: '중장봇', desc: '느리지만 무거운 포탄', bot: true },
    duelist: { icon: '⚔️', name: '쌍날기사', desc: '칼날봇 2·사수봇 1의 합체. 베고 쏜다', bot: true },
    // 포자군락: 잿빛 고치에 갇힌 벌레를 안아서 깨운다. 맹독충은 갈퀴충 2 + 산탄충 1 합체 카드로만
    claw: { icon: '🦗', name: '갈퀴충', desc: '가까운 적에게 달려가 할퀸다', bug: true }, spitter: { icon: '🫧', name: '산탄충', desc: '분홍 산성 방울을 쏜다', bug: true },
    nurse: { icon: '🌷', name: '양육충', desc: '20초마다 하트 하나를 돌본다', bug: true }, brute: { icon: '🦏', name: '거대충', desc: '느리지만 크게 들이받는다', bug: true },
    venom: { icon: '🦂', name: '맹독충', desc: '갈퀴충 2·산탄충 1의 합체. 할퀴고 쏜다', bug: true } };
  const HEALER = { medic: 1, repair: 1, nurse: 1 }, MELEE = { blade: 1, duelist: 1, claw: 1, venom: 1, brute: 1 };
  // 근접 동료: 피해, 공격 간격, 덧붙는 원거리 탄(who)
  const MELEE_HIT = { blade: [12, .5], duelist: [24, .38, 'gunner'], claw: [12, .5], venom: [22, .4, 'spitter'], brute: [30, .8] };
  const RANGED = { gunner: 1, spitter: 1 };
  // 합체 카드: 진영마다 재료와 결과
  SP.MERGE = { ironclad: { need: { blade: 2, gunner: 1 }, into: 'duelist', name: '쌍날기사' }, swarm: { need: { claw: 2, spitter: 1 }, into: 'venom', name: '맹독충' } };
  // fly: 지형을 넘는다. ghost: 반투명, 벽을 지난다. ai: 움직임을 빌려 올 종류(없으면 자기 이름). bcol: 쏘는 탄 색
  SP.FOES = {
    crawl: { name: '잿빛 갑충', hp: 14, spd: 46, r: 11, xp: 1 }, bat: { name: '잿빛 박쥐', hp: 8, spd: 88, r: 9, xp: 1, fly: true },
    brute: { name: '잿빛 거인', hp: 80, spd: 30, r: 19, xp: 5 }, spit: { name: '포자 포수', hp: 26, spd: 36, r: 13, xp: 3 },
    roller: { name: '잿빛 굴림벌레', hp: 34, spd: 40, r: 13, xp: 3 }, wisp: { name: '잿빛 망령', hp: 22, spd: 52, r: 11, xp: 2, fly: true, ghost: true },
    elite: { name: '금빛 거인', hp: 300, spd: 34, r: 24, xp: 20, elite: true },
    driller: { name: '잿빛 굴착기', hp: 9000, spd: 42, r: 40, boss: true, dmg: 2 }, train: { name: '잿빛 포격 열차', hp: 11000, spd: 26, r: 46, boss: true, dmg: 2 }, guardian: { name: '잿빛 수호자', hp: 13000, spd: 34, r: 34, boss: true, dmg: 2, fly: true },
    // 철갑회 원정: 규약을 잃고 홀린 기계들
    rust: { name: '녹슨 칼날봇', hp: 14, spd: 46, r: 11, xp: 1, ai: 'crawl' }, drone: { name: '잿빛 드론', hp: 8, spd: 88, r: 9, xp: 1, fly: true, ai: 'bat' },
    hulk: { name: '녹슨 중장봇', hp: 80, spd: 30, r: 19, xp: 5, ai: 'brute' }, gunbot: { name: '녹슨 사수봇', hp: 26, spd: 36, r: 13, xp: 3, ai: 'spit', bcol: '#ff9a3a' },
    sled: { name: '얼음 썰매봇', hp: 34, spd: 40, r: 13, xp: 3, ai: 'roller' }, phase: { name: '위상 드론', hp: 22, spd: 52, r: 11, xp: 2, fly: true, ghost: true, ai: 'wisp' },
    press: { name: '잿빛 압착기', hp: 9000, spd: 34, r: 42, boss: true, dmg: 2 }, spider: { name: '서리 거미 전차', hp: 8000, spd: 38, r: 40, boss: true, dmg: 2 }, anvil: { name: '연산핵 모루', hp: 13000, spd: 20, r: 44, boss: true, dmg: 2 },
    // 포자군락 원정: 잿빛에 물든 벌레들
    ashgrub: { name: '잿빛 애벌레', hp: 14, spd: 46, r: 11, xp: 1, ai: 'crawl' }, ashfly: { name: '잿빛 날벌레', hp: 8, spd: 88, r: 9, xp: 1, fly: true, ai: 'bat' },
    ashbrute: { name: '잿빛 거대충', hp: 80, spd: 30, r: 19, xp: 5, ai: 'brute' }, ashspit: { name: '잿빛 산탄충', hp: 26, spd: 36, r: 13, xp: 3, ai: 'spit', bcol: '#d0ff60' },
    pillbug: { name: '굴림 쥐며느리', hp: 34, spd: 40, r: 13, xp: 3, ai: 'roller' }, sporeghost: { name: '포자 유령', hp: 22, spd: 52, r: 11, xp: 2, fly: true, ghost: true, ai: 'wisp' },
    vine: { name: '잿빛 덩굴 괴물', hp: 9000, spd: 24, r: 44, boss: true, dmg: 2 }, toad: { name: '잿빛 늪 두꺼비', hp: 11000, spd: 34, r: 42, boss: true, dmg: 2 }, brood: { name: '잿빛 어미벌레', hp: 13000, spd: 32, r: 40, boss: true, dmg: 2, fly: true } };

  // ════════════ 장(지역) ════════════
  // mix: [시작 초, 적 종류, 비중]. cages: 구출할 동료 차례. 보스는 bossAt초에.
  SP.CHAPTERS = { pioneers: [
    { id: 'x1', title: '1장 · 잿빛 광산', theme: 'mine', boss: 'driller', bossAt: 240, hpMul: 1, cages: ['rifle', 'medic', 'gren'], kill: 350, mind: '욕심보다 사람이 먼저',
      blurb: '잿빛 잔재가 광산을 덮쳤다. 갇힌 동료들을 구하고, 광산 깊은 곳의 잿빛 굴착기를 멈춰라.',
      mix: [[0, 'crawl', 6], [35, 'bat', 3], [90, 'brute', 1], [130, 'spit', 1]],
      say: [['교관 한별', '견습 지휘관, 이번엔 네가 직접 나간다. 화면을 누른 채 끌면 움직이고, 총은 저절로 쏜다.'], ['기술병 미르', '빛 조각을 모으면 새 힘을 고를 수 있어요! 갇힌 동료가 보이면 옆에 잠깐 서 있어 주세요.']],
      bossSay: ['잿빛 목소리', '파낸다… 모두 내 것…'], winSay: ['교관 한별', '잘했다. 광석보다 사람이 먼저다. 그걸 잊지 마라.'] },
    { id: 'x2', title: '2장 · 협곡 열차 기지', theme: 'canyon', boss: 'train', bossAt: 270, hpMul: 1.15, cages: ['rifle', 'medic', 'gren', 'tank'], kill: 480, mind: '서두르지 말고 기다리기',
      blurb: '협곡의 열차 기지. 굴림벌레는 빨간 줄을 긋고 굴러온다. 잿빛 포격 열차의 포탄은 떨어질 자리를 보고 피하라.',
      mix: [[0, 'crawl', 5], [0, 'bat', 2], [25, 'roller', 2], [60, 'spit', 1.5], [100, 'brute', 1]],
      say: [['기술병 미르', '협곡 열차 기지예요. 굴림벌레는 빨간 줄을 긋고 똑바로 굴러와요. 줄 밖으로 비켜요!'], ['교관 한별', '서두르지 마라. 잘 보고 피하는 게 이기는 길이다.']],
      bossSay: ['잿빛 목소리', '더 빨리… 더 빨리…'], winSay: ['교관 한별', '기다릴 줄 알았기에 이긴 거다. 훌륭하다.'] },
    { id: 'x3', title: '3장 · 잿빛 하늘 요새', theme: 'fortress', boss: 'guardian', bossAt: 300, hpMul: 1.3, cages: ['rifle', 'medic', 'gren', 'tank', 'gunship'], kill: 620, mind: '나는 혼자가 아니야',
      blurb: '구름 위 잿빛 요새. 망령은 벽을 지나다닌다. 모든 동료를 모아 잿빛 수호자에게 맞서라.',
      mix: [[0, 'crawl', 4], [0, 'bat', 2], [0, 'wisp', 2], [40, 'roller', 1.5], [60, 'spit', 1.5], [80, 'brute', 1.2]],
      say: [['잿빛 목소리', '…너도 결국 혼자가 될 것이다…'], ['견습 지휘관', '나는 혼자가 아니야!'], ['교관 한별', '그래. 동료를 모두 모아 함께 싸워라.']],
      bossSay: ['잿빛 목소리', '…빛을 가진 자… 너는 혼자다…'], winSay: ['교관 한별', '혼자가 아니었기에 이긴 거다. 이제 너는 진짜 특별 작전대원이다.'] }],
  // 철갑회 원정 「규약의 공장」: 잿빛 잔재가 연산핵 모루의 규약(인사·차례·감사)을 갉아먹어 기계들이 서로 다툰다. 오늘의 마음 = 예절.
  // towers: 보스 방패를 송전탑 1·2·3번을 차례대로 켜서 끈다. guard: 구한 동료가 한 번씩 나를 대신 막아 준다.
  ironclad: [
    { id: 'i1', title: '1장 · 녹슨 고철장', theme: 'scrap', boss: 'press', bossAt: 240, hpMul: 1, cages: ['blade', 'repair', 'gunner'], kill: 350, mind: '먼저 인사하기',
      blurb: '규약을 잃은 기계들이 고철장에서 서로 다툰다. 녹슨 동료에게 다가가 인사 신호로 깨우고, 잿빛 압착기를 멈춰라.',
      mix: [[0, 'rust', 6], [35, 'drone', 3], [90, 'hulk', 1], [130, 'gunbot', 1]],
      say: [['지휘관 벨카', '견습 지휘관, 응답하라. 감응 신호로 「견습 기사」 기체에 연결했다. 화면을 누른 채 끌면 움직이고, 레이저는 저절로 쏜다.'], ['정비봇 너트', '삐빅! 녹슨 동료 옆에 잠깐 서 있으면 인사 신호가 가요. 녹이 떨어지면 같이 싸워요!'], ['지휘관 벨카', '철갑회의 첫 규약은 인사다. 먼저 인사하는 쪽이 문을 연다.']],
      bossSay: ['잿빛 목소리', '내 길이다… 비켜…'], winSay: ['지휘관 벨카', '먼저 인사했기에 동료가 돌아왔다. 첫 번째 규약 조각을 되찾았다.'] },
    { id: 'i2', title: '2장 · 얼어붙은 송전탑', theme: 'frost', boss: 'spider', bossAt: 270, hpMul: 1.15, cages: ['blade', 'repair', 'gunner', 'blade'], towers: true, kill: 480, mind: '차례 지키기',
      blurb: '얼음 들판의 송전탑 지대. 썰매봇은 빨간 줄을 긋고 미끄러져 온다. 서리 거미 전차의 방패는 송전탑을 1·2·3번 차례대로 켜야 꺼진다.',
      mix: [[0, 'rust', 5], [0, 'drone', 2], [25, 'sled', 2], [60, 'gunbot', 1.5], [100, 'hulk', 1]],
      say: [['정비봇 너트', '추워요… 삐빅. 썰매봇은 빨간 줄을 긋고 똑바로 미끄러져 와요. 줄 밖으로 비켜요!'], ['지휘관 벨카', '칼날봇 둘과 사수봇 하나가 모이면 합체 카드가 나온다. 쌍날기사로 합체해라.'], ['지휘관 벨카', '두 번째 규약은 차례다. 송전탑은 1번, 2번, 3번 차례대로 켜라.']],
      bossSay: ['잿빛 목소리', '내가 먼저… 내가 먼저…'], winSay: ['지휘관 벨카', '차례를 지켰기에 길이 열렸다. 두 번째 규약 조각이다.'] },
    { id: 'i3', title: '3장 · 강철 성채 연산실', theme: 'citadel', boss: 'anvil', bossAt: 300, hpMul: 1.3, cages: ['blade', 'repair', 'gunner', 'blade', 'heavy'], guard: true, kill: 620, mind: '고맙다고 말하기',
      blurb: '철갑회를 처음 만든 공장, 강철 성채. 위상 드론은 벽을 지나다닌다. 구한 동료는 한 번씩 너를 대신 막아 준다. 연산핵 모루를 깨워라.',
      mix: [[0, 'rust', 4], [0, 'drone', 2], [0, 'phase', 2], [40, 'sled', 1.5], [60, 'gunbot', 1.5], [80, 'hulk', 1.2]],
      say: [['잿빛 목소리', '…아무도 고맙다 하지 않았다… 그러니 아무도 돕지 않는다…'], ['견습 지휘관', '도와준 동료들에게 고맙다고 말할 거야!'], ['지휘관 벨카', '그래. 철갑회는 받은 것을 반드시 갚는다. 동료들도 너를 한 번씩 지켜 줄 것이다.']],
      bossSay: ['연산핵 모루', '…고맙다는 말… 잊었다… 모두 다툰다…'], winSay: ['지휘관 벨카', '모루가 깨어났다. "고맙다"는 말이 마지막 규약 조각이었다. 이제 철갑회는 다투지 않는다.'] }],
  // 포자군락 원정 「포자 숲의 노래」: 잿빛 잔재가 포자 숲의 양분 샘을 막자 굶주린 벌레들이 서로 빼앗고 화를 내며 약한 아기를 내몬다.
  // 오늘의 마음 = 돌봄(나눠 쓰기·화 다스리기·약한 친구 지켜 주기). calm: 노래 꽃 옆에 서 있으면 두꺼비가 진정. babies: 쫓기는 아기 벌레를 구하면 하트 + 카드.
  swarm: [
    { id: 's1', title: '1장 · 포자 숲', theme: 'forest', boss: 'vine', bossAt: 240, hpMul: 1, cages: ['claw', 'nurse', 'spitter'], kill: 350, mind: '나눠 쓰기',
      blurb: '양분 샘이 잿빛 덩굴에 막혔다. 잿빛 고치에 갇힌 동료를 안아서 깨우고, 샘을 혼자 차지한 잿빛 덩굴 괴물을 걷어 내라.',
      mix: [[0, 'ashgrub', 6], [35, 'ashfly', 3], [90, 'ashbrute', 1], [130, 'ashspit', 1]],
      say: [['여왕 세라', '견습 지휘관, 내 노래가 들리니? 감응 신호로 너를 「견습 감응체」와 이었단다. 화면을 누른 채 끌면 움직이고, 포자 침은 저절로 나가.'], ['양육충 보미', '삐릿! 잿빛 고치 옆에 잠깐 서 있으면 꼭 안아 줄 수 있어요. 고치가 풀리면 친구가 함께 싸워요!'], ['여왕 세라', '숲의 양분은 모두의 것이란다. 나눠 쓰는 마음이 잿빛을 걷어 낸다.']],
      bossSay: ['잿빛 목소리', '혼자… 다 먹을 거야… 아무에게도…'], winSay: ['여왕 세라', '샘이 다시 흐른다. 나눠 쓰니 숲 전체가 배부르구나.'] },
    { id: 's2', title: '2장 · 붉은 늪', theme: 'bog', boss: 'toad', bossAt: 270, hpMul: 1.15, cages: ['claw', 'nurse', 'spitter', 'claw'], calm: true, kill: 480, mind: '화 다스리기',
      blurb: '붉은 늪의 쥐며느리는 빨간 줄을 긋고 굴러온다. 잿빛 늪 두꺼비는 화가 나 있어 공격이 잘 먹히지 않는다. 노래 꽃 옆에 서서 두꺼비를 진정시켜라.',
      mix: [[0, 'ashgrub', 5], [0, 'ashfly', 2], [25, 'pillbug', 2], [60, 'ashspit', 1.5], [100, 'ashbrute', 1]],
      say: [['양육충 보미', '쥐며느리는 빨간 줄을 긋고 똑바로 굴러와요. 줄 밖으로 비켜요!'], ['여왕 세라', '갈퀴충 둘과 산탄충 하나가 모이면 맹독충으로 합체할 수 있단다.'], ['여왕 세라', '화가 난 친구에게는 화로 맞서지 않는다. 노래 꽃 옆에 서서 숨을 고르면, 두꺼비도 마음이 가라앉을 거야.']],
      bossSay: ['잿빛 목소리', '화가 나… 다 부술 거야…'], winSay: ['여왕 세라', '화를 다스리니 늪이 조용해졌구나. 두꺼비도 이제 편히 잠든단다.'] },
    { id: 's3', title: '3장 · 여왕의 옛 둥지', theme: 'hive', boss: 'brood', bossAt: 300, hpMul: 1.3, cages: ['claw', 'nurse', 'spitter', 'claw', 'brute'], babies: true, kill: 620, mind: '약한 친구 지켜 주기',
      blurb: '세라가 처음 태어난 옛 둥지. 포자 유령은 벽을 지나다닌다. 쫓기는 아기 벌레를 구하면 하트와 카드를 얻는다. 잿빛 어미벌레를 깨워라.',
      mix: [[0, 'ashgrub', 4], [0, 'ashfly', 2], [0, 'sporeghost', 2], [40, 'pillbug', 1.5], [60, 'ashspit', 1.5], [80, 'ashbrute', 1.2]],
      say: [['잿빛 목소리', '…약한 것은… 필요 없다…'], ['견습 지휘관', '약한 친구일수록 내가 지켜 줄 거야!'], ['여왕 세라', '그래. 쫓기는 아기 벌레가 보이면 먼저 달려가 안아 주렴.']],
      bossSay: ['잿빛 어미벌레', '…약한 아이는… 버려야… 살아남는다…'], winSay: ['여왕 세라', '어미벌레가 눈을 떴다. 약한 아이를 지키는 마음이 둥지를 되살렸구나.'], clue: 'key' }] };
  // 특별 작전의 마지막 장(포자군락 3장)을 깨면 둥지 바닥 밑에서 찾는 단서 — 시즌 3 「빛의 대지」의 발단(season3.js 프롤로그: 이 돌이 빛에 울려 기록의 파수꾼이 깨어난다)
  SP.CLUES = { key: { name: '기억의 열쇠', sub: '청록 룬이 새겨진 오래된 돌', lines: [['양육충 보미', '삐릿? 어미벌레가 있던 자리… 둥지 바닥 밑에서 뭔가 빛나요!'], ['여왕 세라', '이건… 포자군락의 것이 아니다. 돌에 새겨진 이 무늬는 아주 오래된 땅의 글씨란다.'], ['오래된 돌', '…기억을… 지켜라… 빛이 오면… 깨어나라…'], ['여왕 세라', '돌 속에 행성의 기억이 잠들어 있구나. 견습 지휘관, 이 돌을 회색 대지의 한별에게 가져가 보렴.'], ['견습 지휘관', '(돌이 손 안에서 따뜻하게 울린다. 마치 누군가를 부르는 것처럼.)']] } };
  SP.chapter = (fac, i) => (SP.CHAPTERS[fac] || [])[i];
  SP.MEDALS = [{ id: 'clear', name: '원정 완수 훈장', icon: '🎖️', text: '보스를 쓰러뜨렸다' }, { id: 'rescue', name: '구조 훈장', icon: '🤝', text: '갇힌 동료를 모두 구했다' },
    { id: 'brave', name: '용맹 훈장', icon: '⭐', text: '하트를 절반 넘게 남기고 이겼다' }, { id: 'hunt', name: '사냥꾼 훈장', icon: '💥', text: '잿빛 잔재를 많이 물리쳤다' },
    { id: 'elite', name: '정예 훈장', icon: '⚔️', text: '어려움으로 이겼다' }];
  SP.BONUS = { clear: [150, 200, 260], medal: 80 };
  SP.killGoal = (C, level) => Math.round(C.kill * (SP.LEVELS[level || 'normal'] || SP.LEVELS.normal).kill / 10) * 10;

  // ════════════ 지형: 통과 못 하는 벽·바위·수정 기둥 ════════════
  // 세계를 360칸 덩어리로 나누고 덩어리 좌표만으로 장애물을 만든다. 시작점 둘레 220은 비운다.
  const CH = SP.CH = 360;
  function chunkRnd(i, j, salt) { let s = ((Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(salt, 83492791)) >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  SP.chunkRnd = chunkRnd;
  const THEME_SALT = { mine: 1, canyon: 2, fortress: 3, scrap: 4, frost: 5, citadel: 6, forest: 7, bog: 8, hive: 9 };
  function rockOf(x, y, rad, sd) { const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, j = .82 + .3 * Math.abs(Math.sin(sd * 40 + i * 2.3)); pts.push([Math.cos(a) * rad * j, Math.sin(a) * rad * .7 * j]); } return { k: 'rock', x, y, r: rad, s: sd, pts }; }
  // 2026-12-19 개편: 듬성듬성한 벽 하나로는 피할 필요가 없었다 → 장이 갈수록 촘촘한 '구조형' 지형.
  // 장 단계 tier(1·2·3)마다 덩어리 하나에 ㄱ자 모퉁이·ㄷ자 주머니·좁은 통로 같은 무늬를 놓는다. 3장은 요새처럼 길이 좁다.
  // 잿빛 장벽(brk): 금이 간 벽. 총알로 부술 수 있고 부수면 빛 조각(가끔 상자). 벽·상자·기둥은 내 총알과 적 탄을 막는다(엄폐).
  SP.tier = S => Math.max(1, Math.min(3, +String(S.C.id).slice(1) || 1));
  const wallH = (x, y, len, r, brk) => ({ k: 'wall', x: x - len / 2, y: y - 18, w: len, h: 36, s: r, brk });
  const wallV = (x, y, len, r, brk) => ({ k: 'wall', x: x - 18, y: y - len / 2, w: 36, h: len, s: r, brk });
  function pattern(L, r, x, y, tier) { const q = r(), len = 120 + r() * 90 + tier * 20, brk = () => r() < .22 + tier * .06 ? 1 : 0, sx = r() < .5 ? 1 : -1, sy = r() < .5 ? 1 : -1;
    const P = tier === 1 ? [.62, .9, .97, 1] : tier === 2 ? [.35, .65, .82, 1] : [.2, .48, .72, 1]; // 한 줄 · ㄱ자 · ㄷ자 · 통로
    if (q < P[0]) { L.push(r() < .55 ? wallH(x, y, len, r(), brk()) : wallV(x, y, len, r(), brk())); }
    else if (q < P[1]) { L.push(wallH(x, y, len, r(), brk())); L.push(wallV(x + sx * (len / 2 - 18), y + sy * (len / 2 - 18), len, r(), brk())); }
    else if (q < P[2]) { const w = len * .8; L.push(wallH(x, y - sy * w / 2, w + 36, r(), brk())); L.push(wallV(x - w / 2, y, w, r(), brk())); L.push(wallV(x + w / 2, y, w, r(), brk())); }
    else { const gap = 76 + r() * 20; if (r() < .5) { L.push(wallH(x, y - gap / 2 - 18, len * 1.3, r(), brk())); L.push(wallH(x, y + gap / 2 + 18, len * 1.3, r(), brk())); } else { L.push(wallV(x - gap / 2 - 18, y, len * 1.3, r(), brk())); L.push(wallV(x + gap / 2 + 18, y, len * 1.3, r(), brk())); } } }
  SP.obsOf = function (S, i, j) { const key = i + ',' + j; let L = S.chunks.get(key); if (L) return L; L = []; const r = chunkRnd(i, j, THEME_SALT[S.C.theme] || 0), th = S.C.theme, tier = SP.tier(S);
    const n = r() < .1 ? 0 : r() < .45 ? 1 : 2;
    for (let k = 0; k < n; k++) { const x = i * CH + 90 + r() * (CH - 180), y = j * CH + 90 + r() * (CH - 180); if (hyp(x, y) < 260) continue; const q = r();
      if (q < .28 + tier * .12) pattern(L, r, x, y, tier);
      else if (q < .82) { if ((th === 'canyon' || th === 'scrap' || th === 'frost') && r() < .5) { L.push({ k: 'crate', x: x - 22, y: y - 18, w: 44, h: 36, s: r() }); if (r() < .5) L.push({ k: 'crate', x: x + 24, y: y - 12, w: 34, h: 30, s: r() }); }
        else { const m = 1 + Math.floor(r() * 3); for (let a = 0; a < m; a++) L.push(rockOf(x + (r() - .5) * 60, y + (r() - .5) * 44, 20 + r() * 16, r())); } }
      else L.push((th === 'fortress' || th === 'citadel' || th === 'hive') && r() < .5 ? { k: 'pillar', x, y, r: 20, s: r() } : { k: 'crystal', x, y, r: 18, s: r() }); }
    // 시작점 둘레는 비운다(벽 무늬가 걸쳐 들어온 것도 뺀다). 부순 잿빛 장벽은 다시 만들어도 빠진다
    L = L.filter((o, n2) => { o.id = key + ':' + n2; if (S.broken && S.broken.has(o.id)) return false; const cx = o.w ? o.x + o.w / 2 : o.x, cy = o.h ? o.y + o.h / 2 : o.y, ext = o.w ? Math.max(o.w, o.h) / 2 : o.r; return hyp(cx, cy) - ext > 170; });
    for (const o of L) if (o.brk) o.hp = o.maxHp = 70 * tier * (S.L ? S.L.hp : 1);
    S.chunks.set(key, L); if (S.chunks.size > 300) S.chunks.delete(S.chunks.keys().next().value); return L; };
  // 총알 하나가 막는 장애물(벽·상자·기둥)에 닿았는지: 그 자리 덩어리만 본다(가볍게)
  SP.shotBlock = function (S, x, y) { const L = SP.obsOf(S, Math.floor(x / CH), Math.floor(y / CH));
    for (const o of L) { if (o.k === 'wall' || o.k === 'crate') { if (x > o.x && x < o.x + o.w && y > o.y - 10 && y < o.y + o.h) return o; } else if (o.k === 'pillar' && hyp(x - o.x, y - o.y) < o.r) return o; }
    // 벽이 덩어리 경계에 걸친 경우: 이웃 덩어리 벽도 한 번 더
    const i = Math.floor(x / CH), j = Math.floor(y / CH), fx = x - i * CH, fy = y - j * CH, ni = fx < 200 ? i - 1 : fx > CH - 200 ? i + 1 : i, nj = fy < 200 ? j - 1 : fy > CH - 200 ? j + 1 : j;
    if (ni !== i || nj !== j) for (const [a, b] of [[ni, j], [i, nj], [ni, nj]]) { if (a === i && b === j) continue; for (const o of SP.obsOf(S, a, b)) if ((o.k === 'wall' || o.k === 'crate') && x > o.x && x < o.x + o.w && y > o.y - 10 && y < o.y + o.h) return o; }
    return null; };
  function hitWall(S, o, dmg) { if (!o.brk) return; o.hp -= dmg; o.flash = .1; if (o.hp > 0) return; S.broken.add(o.id); for (const [k, L] of S.chunks) { const n = L.indexOf(o); if (n >= 0) { L.splice(n, 1); break; } }
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2; for (let i = 0; i < 4; i++) S.gems.push({ x: cx + (rnd(S) - .5) * o.w * .8, y: cy + (rnd(S) - .5) * o.h * .8, v: 2 }); if (rnd(S) < .2) S.chests.push({ x: cx, y: cy });
    S.wallsBroken = (S.wallsBroken || 0) + 1; ev(S, 'wallBreak', { x: cx, y: cy, w: o.w, h: o.h }); }
  SP.hitWall = hitWall;
  SP.obsNear = function (S, x, y, R) { const out = [], i0 = Math.floor((x - R) / CH), i1 = Math.floor((x + R) / CH), j0 = Math.floor((y - R) / CH), j1 = Math.floor((y + R) / CH);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const o of SP.obsOf(S, i, j)) out.push(o); return out; };
  const isBox = o => o.k === 'wall' || o.k === 'crate';
  // 원(e.x, e.y, 반지름 r)을 장애물 밖으로 밀어낸다. 부딪힌 쪽(법선)을 돌려준다
  function collide(S, e, r) { let nx = 0, ny = 0;
    for (const o of SP.obsNear(S, e.x, e.y, r + 180)) {
      if (isBox(o)) { if (e.x < o.x - r || e.x > o.x + o.w + r || e.y < o.y - r || e.y > o.y + o.h + r) continue; const px = cl(e.x, o.x, o.x + o.w), py = cl(e.y, o.y, o.y + o.h), dx = e.x - px, dy = e.y - py, d = hyp(dx, dy); if (d >= r) continue;
        if (d > .001) { e.x = px + dx / d * r; e.y = py + dy / d * r; nx += dx / d; ny += dy / d; }
        else { const a = e.x - o.x, b = o.x + o.w - e.x, c2 = e.y - o.y, d2 = o.y + o.h - e.y, m = Math.min(a, b, c2, d2); if (m === a) { e.x = o.x - r; nx--; } else if (m === b) { e.x = o.x + o.w + r; nx++; } else if (m === c2) { e.y = o.y - r; ny--; } else { e.y = o.y + o.h + r; ny++; } } }
      else { const R = o.r * (o.k === 'rock' ? .8 : 1) + r; if (Math.abs(e.x - o.x) > R || Math.abs(e.y - o.y) > R) continue; const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy); if (d >= R) continue; const ux = d > .001 ? dx / d : 1, uy = d > .001 ? dy / d : 0; e.x = o.x + ux * R; e.y = o.y + uy * R; nx += ux; ny += uy; } }
    return nx || ny ? { x: nx, y: ny } : null; }
  SP.collide = collide;
  SP.blocked = (S, x, y, r) => { const e = { x, y }; return !!collide(S, e, r); };
  const freeSpot = (S, x, y, r) => { const e = { x, y }; for (let i = 0; i < 4; i++) collide(S, e, r); return e; };

  // ════════════ 판 만들기 ════════════
  // o: { fac, ch, up, rank, badge, level, seed, view: { w, h } }
  SP.create = function (o) { const fac = o.fac || 'pioneers', C = SP.chapter(fac, o.ch), st = SP.stats(o.up, o), L = SP.LEVELS[o.level || 'normal'] || SP.LEVELS.normal;
    const S = { o, fac, C, st, L, t: 0, seed: (o.seed >>> 0) || 1, state: 'say', sayI: 0, ev: [], view: o.view || { w: 640, h: 360 }, chunks: new Map(), broken: new Set(), wallsBroken: 0, nextWave: 90, waveN: 0, arena: null, evolved: [],
      hero: { x: 0, y: 0, vx: 0, vy: 0, face: 1, hp: st.hearts, maxHp: st.hearts, inv: 0, walk: 0, fireT: 0, aim: 0 }, aegis: st.aegis,
      xp: 0, lvl: 1, need: 5, kills: 0, weapons: { [SP.START[fac] || 'rifle']: 1 + (st.arms || 0) }, revive: st.revive, regenT: 0, flower: null, calmT: 0, babies: [], nextBaby: 45, saved: 0, towers: null, towerNext: 1, shieldT: 0, merged: 0, pas: {}, comps: [], foes: [], shots: [], ebul: [], gems: [], fx: [], cages: [], chests: [], marks: [],
      cd: {}, spawnAcc: 0, nextCage: 30, cageN: 0, nextElite: 60, boss: null, bossWarn: false, pending: 0, discA: 0, discs: [], healT: 0,
      rescued: [], rerolls: st.rerolls, cards: null, minHp: st.hearts, lost: 0, nid: 1 };
    if (o.badge) S.weapons[SP.ORBIT[fac] || 'disc'] = 1;
    return S; };
  const CD0 = { gun: 0, orbit: 0, zap: 1, lob: 1.5, homing: 1 };
  const ev = (S, k, d) => S.ev.push(Object.assign({ k }, d || {}));
  const P = (S, k) => S.pas[k] || 0, Wl = (S, k) => S.weapons[k] || 0;
  const dmgMul = S => S.st.pow * (1 + .2 * P(S, 'crystal')), cdMul = S => Math.pow(.88, P(S, 'focus')) * (S.st.cool || 1);
  SP.speed = S => 112 * S.st.spd * (1 + .12 * P(S, 'boots'));
  SP.pickR = S => 100 * S.st.mag * (1 + .4 * P(S, 'magnet'));
  const say = (S, who, text, t) => ev(S, 'say', { who, text, t: t || 3 });

  // ════════════ 한 걸음 ════════════
  // inp: { mx, my }(-1~1 이동 방향). 레벨 업 카드가 생기면 state = 'level'(SP.choose로 고른다)
  SP.step = function (S, inp, dt) { if (S.state !== 'play') return; inp = inp || {}; S.t += dt; const h = S.hero;
    let mx = inp.mx || 0, my = inp.my || 0; const ml = hyp(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    h.vx = mx * SP.speed(S); h.vy = my * SP.speed(S); h.x += h.vx * dt; h.y += h.vy * dt; collide(S, h, 11); if (S.arena) inArena(S, h, 14);
    if (Math.abs(mx) > .1) h.face = mx > 0 ? 1 : -1; if (hyp(mx, my) > .1) h.walk += dt * 11; h.inv = Math.max(0, h.inv - dt); h.fireT = Math.max(0, h.fireT - dt);
    spawn(S, dt); weapons(S, dt); comps(S, dt);
    for (const f of S.foes) foeStep(S, f, dt);
    for (const s of S.shots) { if (s.home) homing(S, s, dt); s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0) continue;
      if (!s.home) { const o = SP.shotBlock(S, s.x, s.y); if (o) { hitWall(S, o, s.dmg); if (s.aoe) boom(S, s.x, s.y, s.aoe, s.dmg * .8); s.life = 0; ev(S, 'spark', { x: s.x, y: s.y }); continue; } }
      for (const f of S.foes) { if (f.dead || (s.hit && s.hit.has(f))) continue; if (Math.abs(f.x - s.x) > f.r + s.r || Math.abs(f.y - s.y) > f.r + s.r) continue; if (hyp(f.x - s.x, f.y - s.y) < f.r + s.r) { hurtFoe(S, f, s.dmg, s.vx, s.vy); if (s.aoe) { boom(S, s.x, s.y, s.aoe, s.dmg * .8); s.life = 0; break; } if (s.pierce > 0) { s.pierce--; (s.hit = s.hit || new Set()).add(f); } else { s.life = 0; break; } } } }
    S.shots = S.shots.filter(s => s.life > 0);
    for (const b of S.ebul) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if ((b.wc = (b.wc || 0) + 1) % 2 === 0 && SP.shotBlock(S, b.x, b.y)) { b.life = 0; continue; } if (h.inv <= 0 && hyp(b.x - h.x, b.y - h.y - 8) < b.r + 10) { hurtHero(S, 1); b.life = 0; } }
    S.ebul = S.ebul.filter(b => b.life > 0);
    // 떨어질 자리 표시(포격): 시간이 되면 터진다
    for (const m of S.marks) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = true; ev(S, 'shell', { x: m.x, y: m.y, R: m.R, sq: m.sq }); if (h.inv <= 0 && (m.sq ? Math.abs(h.x - m.x) < m.R + 6 && Math.abs(h.y - m.y) < m.R + 6 : hyp(h.x - m.x, h.y - m.y) < m.R + 8)) hurtHero(S, 1); } }
    // 빔(거미 전차 레이저·모루 전기): 경고(빨간 줄) 뒤 켜진 동안 줄에 닿으면 아프다
    for (const f of S.foes) if (f.beam && f.beam.on && h.inv <= 0 && beamHit(f.beam, h.x, h.y - 8, 10)) hurtHero(S, 1);
    if (S.towers) towers(S, dt);
    if (S.st.regen) { S.regenT += dt; if (S.regenT >= 30) { S.regenT = 0; if (h.hp < h.maxHp) { h.hp++; ev(S, 'heal', { x: h.x, y: h.y }); } } } // 세라의 노래
    if (S.C.calm && S.boss && !S.boss.dead) calm(S, dt);
    if (S.C.babies) babies(S, dt);
    S.marks = S.marks.filter(m => m.t > -.4);
    for (const f of S.foes) if (!f.dead && h.inv <= 0 && hyp(f.x - h.x, f.y - h.y) < f.r + 11) { const F2 = SP.FOES[f.type]; hurtHero(S, (F2.dmg || 1) + (S.L.dmg && (F2.boss || F2.elite) ? S.L.dmg : 0)); const d = hyp(f.x - h.x, f.y - h.y) || 1; if (!SP.FOES[f.type].boss) { f.x += (f.x - h.x) / d * 30; f.y += (f.y - h.y) / d * 30; } }
    if (S.state !== 'play') return;
    S.foes = S.foes.filter(f => !f.dead);
    const pr = SP.pickR(S); for (const m of S.gems) { const d = hyp(m.x - h.x, m.y - h.y); if (d < pr || m.pull) { m.pull = true; const k = Math.min(1, dt * 10); m.x += (h.x - m.x) * k; m.y += (h.y - m.y) * k; } if (d < 14) { m.got = true; gainXp(S, m.v); ev(S, 'gem'); } }
    S.gems = S.gems.filter(m => !m.got); if (S.gems.length > 260) { const extra = S.gems.splice(0, S.gems.length - 260); gainXp(S, extra.reduce((a, m) => a + m.v, 0) * .5); }
    for (const c of S.chests) if (hyp(c.x - h.x, c.y - h.y) < 24) { c.got = true; S.pending++; h.hp = Math.min(h.maxHp, h.hp + 2); ev(S, 'chest', { x: c.x, y: c.y }); }
    S.chests = S.chests.filter(c => !c.got);
    for (const c of S.cages) { const d = hyp(c.x - h.x, c.y - h.y); if (d < 42) { const was = c.prog; c.prog += dt; if (Math.floor(was * 8) !== Math.floor(c.prog * 8)) ev(S, 'cageTick', { p: c.prog }); } else c.prog = Math.max(0, c.prog - dt * .5);
      if (c.prog >= 1) { c.done = true; rescue(S, c); } }
    S.cages = S.cages.filter(c => !c.done);
    const medics = S.comps.filter(c => HEALER[c.k]).length; if (medics) { S.healT += dt; if (S.healT >= 20 / medics && h.hp < h.maxHp) { S.healT = 0; h.hp++; ev(S, 'heal', { x: h.x, y: h.y }); } }
    for (const f of S.fx) { f.t += dt; if (f.k === 'lob' && f.t >= f.life && !f.done) { f.done = true; boom(S, f.x, f.y, f.R, f.dmg, f.acid); } } S.fx = S.fx.filter(f => f.t < f.life);
    if (S.pending > 0) openLevel(S);
    if (S.boss && S.boss.dead && S.state === 'play') { S.state = 'won'; ev(S, 'won'); } };

  function spawn(S, dt) { const t = S.t, C = S.C, h = S.hero, bossAt = C.bossAt;
    if (!S.boss && t >= bossAt - 6 && !S.bossWarn) { S.bossWarn = true; ev(S, 'bossWarn', { name: SP.FOES[C.boss].name }); }
    if (!S.boss && t >= bossAt) { S.arena = { x: h.x, y: h.y, R: 290 }; ev(S, 'arena'); // 잿빛 결계: 보스가 나오면 그 자리에 갇힌다(도망쳐서 시간을 끌 수 없다)
      const a = rnd(S) * TAU, p = freeSpot(S, h.x + Math.cos(a) * 210, h.y + Math.sin(a) * 210, 30), b = mkFoe(S, C.boss, p.x, p.y); b.hp = b.maxHp = SP.FOES[C.boss].hp * S.L.boss * 2.2; /* 2026-12-19: 진화 무기로 보스가 10여 초 만에 녹아서 체력 2.2배 */ b.ai = { t: 2.5, mode: 'walk', n: 0 }; S.foes.push(b); S.boss = b; if (C.towers) { b.shield = true; placeTowers(S); } if (C.calm) { b.rage = true; placeFlower(S); } ev(S, 'boss', { name: SP.FOES[C.boss].name }); say(S, C.bossSay[0], C.bossSay[1], 4); }
    if (t >= S.nextElite && t < bossAt) { S.nextElite += 50; const p = ring(S, 1.15), e = mkFoe(S, 'elite', p.x, p.y); e.hp = e.maxHp = (300 + t * 1.2) * C.hpMul * S.L.hp; S.foes.push(e); ev(S, 'elite'); }
    if (t >= S.nextCage && S.cageN < C.cages.length && t < bossAt - 10) { S.nextCage += Math.max(40, (bossAt - 40) / C.cages.length); const k = C.cages[S.cageN++], a = rnd(S) * TAU, d = 300 + rnd(S) * 100, p = freeSpot(S, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 40); S.cages.push({ x: p.x, y: p.y, k, prog: 0 }); ev(S, 'cage', { c: k }); }
    // 잿빛 물결: 90초부터 60초마다 적이 둥글게 에워싸고 들어온다(한쪽만 틈). 물결마다 더 많이
    if (t >= S.nextWave && t < bossAt - 15) { S.nextWave += 60; S.waveN++; const n = Math.round((5 + S.waveN * 4 + (SP.tier(S) - 1) * 2) * S.L.rate), gap = rnd(S) * TAU, base = C.mix[0][1], d = Math.min(S.view.w, S.view.h) * .62;
      for (let i = 0; i < n; i++) { const an = gap + .5 + i / n * (TAU - 1); const p = freeSpot(S, h.x + Math.cos(an) * d, h.y + Math.sin(an) * d, 14), f = mkFoe(S, base, p.x, p.y); f.hp = f.maxHp = SP.FOES[base].hp * .8 * (1 + t / 200) * C.hpMul * S.L.hp; S.foes.push(f); }
      ev(S, 'wave', { n: S.waveN }); }
    const rate = (S.boss ? 1 : .9 + t / 65) * S.L.rate * (S.foes.length > 150 ? 0 : 1); S.spawnAcc += rate * dt;
    while (S.spawnAcc >= 1) { S.spawnAcc--; let tot = 0; const av = C.mix.filter(m => t >= m[0]); for (const m of av) tot += m[2]; let r = rnd(S) * tot, k = av[0][1]; for (const m of av) { r -= m[2]; if (r <= 0) { k = m[1]; break; } }
      const grp = (SP.FOES[k].ai || k) === 'bat' ? 3 : 1, p = ring(S, 1); for (let i = 0; i < grp; i++) { const f = mkFoe(S, k, p.x + (rnd(S) - .5) * 40, p.y + (rnd(S) - .5) * 40); f.hp = f.maxHp = SP.FOES[k].hp * (1 + t / 200) * C.hpMul * S.L.hp; S.foes.push(f); } } }
  // 결계 안에 붙잡아 둔다(가장자리에서 미끄러짐)
  function inArena(S, e, r) { const A = S.arena, dx = e.x - A.x, dy = e.y - A.y, d = hyp(dx, dy), m = A.R - r; if (d > m) { e.x = A.x + dx / d * m; e.y = A.y + dy / d * m; } }
  SP.inArena = inArena;
  const arenaPt = (S, p, r) => { if (S.arena) inArena(S, p, r || 50); return p; };
  const ring = (S, m) => { const a = rnd(S) * TAU, d = Math.max(S.view.w, S.view.h) * .62 * m, h = S.hero; return freeSpot(S, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 26); };
  // 빔: 시작점(x, y)에서 각도 angs로 길이 L, 굵기 w
  function beamHit(b, x, y, r) { for (const a of b.angs) { const ux = Math.cos(a), uy = Math.sin(a), px = x - b.x, py = y - b.y, t = px * ux + py * uy; if (t < 0 || t > b.L) continue; if (Math.abs(px * uy - py * ux) < b.w + r) return true; } return false; }
  SP.beamHit = beamHit;
  // 송전탑(2장): 보스가 나오면 내 둘레에 1·2·3번. 차례대로 옆에 1초 서 있으면 켜진다. 셋 다 켜면 보스 방패가 18초 꺼지고, 다시 켜지면 송전탑도 새로
  function placeTowers(S) { const h = S.hero, a0 = rnd(S) * TAU; S.towers = []; S.towerNext = 1;
    for (let i = 0; i < 3; i++) { const a = a0 + i / 3 * TAU, p = arenaPt(S, freeSpot(S, h.x + Math.cos(a) * 170, h.y + Math.sin(a) * 150, 24)); S.towers.push({ x: p.x, y: p.y, n: i + 1, lit: false, prog: 0 }); } ev(S, 'towers'); }
  function towers(S, dt) { const h = S.hero, b = S.boss; S.twWarn = Math.max(0, (S.twWarn || 0) - dt);
    if (b && !b.shield) { S.shieldT -= dt; if (S.shieldT <= 0 && !b.dead) { b.shield = true; placeTowers(S); ev(S, 'shieldUp'); } return; }
    for (const t of S.towers) { if (t.lit) continue; const near = hyp(t.x - h.x, t.y - h.y) < 40;
      if (near && t.n === S.towerNext) { const was = t.prog; t.prog += dt; if (Math.floor(was * 6) !== Math.floor(t.prog * 6)) ev(S, 'cageTick', { p: t.prog }); if (t.prog >= 1) { t.lit = true; S.towerNext++; ev(S, 'tower', { n: t.n, x: t.x, y: t.y }); } }
      else if (near && S.twWarn <= 0) { S.twWarn = 3; ev(S, 'towerWrong', { n: S.towerNext }); } else if (!near) t.prog = Math.max(0, t.prog - dt * .5); }
    if (S.towerNext > 3 && b && b.shield) { b.shield = false; S.shieldT = 18; ev(S, 'shieldDown'); } }
  // 노래 꽃(2장): 두꺼비가 화가 나 있으면(rage) 받는 피해 ×0.35. 내 둘레에 노래 꽃이 피고, 옆에 1.5초 서 있으면 15초 동안 진정(받는 피해 ×1.5). 진정이 끝나면 다시 화가 나고 꽃이 새로 핀다
  function placeFlower(S) { const h = S.hero, a = rnd(S) * TAU, p = arenaPt(S, freeSpot(S, h.x + Math.cos(a) * 150, h.y + Math.sin(a) * 120, 24)); S.flower = { x: p.x, y: p.y, prog: 0 }; ev(S, 'flower'); }
  function calm(S, dt) { const h = S.hero, b = S.boss;
    if (!b.rage) { S.calmT -= dt; if (S.calmT <= 0) { b.rage = true; placeFlower(S); ev(S, 'rage'); } return; }
    if (!S.flower) placeFlower(S); const f = S.flower; if (hyp(f.x - h.x, f.y - h.y) < 38) { const was = f.prog; f.prog += dt / 1.5; if (Math.floor(was * 6) !== Math.floor(f.prog * 6)) ev(S, 'cageTick', { p: f.prog }); if (f.prog >= 1) { b.rage = false; S.calmT = 15; S.flower = null; ev(S, 'calm', { x: f.x, y: f.y }); } } else f.prog = Math.max(0, f.prog - dt * .5); }
  // 아기 벌레(3장): 45초부터 40초마다 잿빛 애벌레에게 쫓기는 아기가 나온다. 옆에 1초 서 있으면 구함 → 하트 +1, 카드 하나. 25초 안에 못 구하면 숨어 버린다(벌 없음)
  function babies(S, dt) { const h = S.hero;
    if (S.t >= S.nextBaby) { S.nextBaby = Math.max(S.nextBaby, S.t) + 40; const a = rnd(S) * TAU, p = arenaPt(S, freeSpot(S, h.x + Math.cos(a) * 260, h.y + Math.sin(a) * 200, 20)); S.babies.push({ x: p.x, y: p.y, prog: 0, t: 25 });
      for (let i = 0; i < 2; i++) { const an = a + (i - .5) * .5, e = mkFoe(S, 'ashgrub', p.x + Math.cos(an) * 90, p.y + Math.sin(an) * 70); e.hp = e.maxHp = 14 * (1 + S.t / 240) * S.C.hpMul * S.L.hp; S.foes.push(e); } ev(S, 'baby'); }
    for (const b of S.babies) { b.t -= dt; const d = hyp(b.x - h.x, b.y - h.y); if (d < 40) { const was = b.prog; b.prog += dt; if (Math.floor(was * 8) !== Math.floor(b.prog * 8)) ev(S, 'cageTick', { p: b.prog }); } else b.prog = Math.max(0, b.prog - dt * .5);
      if (b.prog >= 1) { b.done = true; S.saved++; h.hp = Math.min(h.maxHp, h.hp + 1); S.pending++; ev(S, 'babySaved', { x: b.x, y: b.y }); } else if (b.t <= 0) { b.done = true; ev(S, 'babyHid'); } }
    S.babies = S.babies.filter(b => !b.done); }
  // 유도 미사일: 표적 쪽으로 조금씩 돈다. 표적이 사라지면 가까운 적으로
  function homing(S, s, dt) { if (!s.tgt || s.tgt.dead) s.tgt = nearest(S, s.x, s.y, 260); const t = s.tgt; if (!t) return; const sp = hyp(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), b = Math.atan2(t.y - s.y, t.x - s.x);
    let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const na = a + cl(d, -5 * dt, 5 * dt); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; }
  const mkFoe = (S, type, x, y) => { const F = SP.FOES[type]; return { id: S.nid++, type, x, y, r: F.r, hp: F.hp, maxHp: F.hp, flash: 0, kx: 0, ky: 0, ph: rnd(S) * TAU, cd: 2 + rnd(S) * 2, dead: false }; };

  function foeStep(S, f, dt) { const h = S.hero, F = SP.FOES[f.type], dx = h.x - f.x, dy = h.y - f.y, d = hyp(dx, dy) || 1; f.flash = Math.max(0, f.flash - dt); f.ph += dt;
    if (F.boss) { bossStep(S, f, dt, dx, dy, d); if (S.arena) inArena(S, f, f.r * .6); return; }
    let sp = F.spd, ux = dx / d, uy = dy / d; const ai = F.ai || f.type;
    if (ai === 'bat') { const w = Math.sin(f.ph * 5) * .6; ux = (dx / d) - (dy / d) * w; uy = (dy / d) + (dx / d) * w; const n = hyp(ux, uy); ux /= n; uy /= n; }
    if (ai === 'spit') { if (d < 170) { ux = -ux; uy = -uy; sp *= .6; } else if (d < 220) sp = 0; f.cd -= dt; f.warn = f.cd < .8; if (f.cd <= 0 && d < 320) { f.cd = 3.2; S.ebul.push({ x: f.x, y: f.y, vx: dx / d * 95, vy: dy / d * 95, r: 7, life: 5, col: F.bcol || '#d0ff60' }); ev(S, 'spit'); } }
    // 굴림벌레: 다가오다가 멈춰 빨간 줄을 긋고(1초) 그 방향으로 빠르게 굴러간다
    if (ai === 'roller') { f.cd -= dt; if (f.mode === 'aim') { sp = 0; if (f.cd <= 0) { f.mode = 'roll'; f.cd = 1.1; ev(S, 'roll'); } }
      else if (f.mode === 'roll') { ux = f.ax; uy = f.ay; sp = 260; if (f.cd <= 0) { f.mode = null; f.cd = 2.5 + rnd(S) * 2; } }
      else if (f.cd <= 0 && d < 240) { f.mode = 'aim'; f.cd = 1; f.ax = dx / d; f.ay = dy / d; } }
    f.x += (ux * sp + f.kx) * dt; f.y += (uy * sp + f.ky) * dt; f.kx *= Math.pow(.02, dt); f.ky *= Math.pow(.02, dt);
    if (!F.fly && (f.cf = !f.cf)) { const n = collide(S, f, f.r * .85); if (n) { if (f.mode === 'roll') { f.mode = null; f.cd = 2; } let tx = -n.y, ty = n.x; if (tx * ux + ty * uy < 0) { tx = -tx; ty = -ty; } const tn = hyp(tx, ty) || 1; f.x += tx / tn * sp * dt; f.y += ty / tn * sp * dt; } }
    if ((f.sep = (f.sep || 0) + dt) > .12) { f.sep = 0; for (const o of S.foes) { if (o === f || o.dead) continue; const ox = f.x - o.x, oy = f.y - o.y, od = Math.abs(ox) + Math.abs(oy); if (od < f.r + o.r && od > 0) { f.x += ox / od * 4; f.y += oy / od * 4; } } }
    if (d > Math.max(S.view.w, S.view.h) * 1.3 && !F.elite) { const p = ring(S, 1); f.x = p.x; f.y = p.y; f.mode = null; } }

  // 보스: 모든 공격은 미리 보여 준다(빨간 길·떨어질 자리·순간이동 자리)
  function bossStep(S, f, dt, dx, dy, d) { const a = f.ai, h = S.hero, F = SP.FOES[f.type], half = f.hp < f.maxHp / 2; a.t -= dt; f.flash = Math.max(0, f.flash - dt);
    const walk = k => { f.x += dx / d * F.spd * (k || 1) * dt; f.y += dy / d * F.spd * (k || 1) * dt; };
    if (f.type === 'driller') { // 굴착기: 걷기 → 돌진(빨간 길 1.3초) / 탄 고리. 벽을 뚫고 다닌다
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { if (rnd(S) < .55) { a.mode = 'aim'; a.t = 1.3; a.dx = dx / d; a.dy = dy / d; ev(S, 'aim'); } else { a.mode = 'ring'; a.t = .9; } } }
      else if (a.mode === 'aim') { if (a.t <= 0) { a.mode = 'dash'; a.t = .95; ev(S, 'dash'); } }
      else if (a.mode === 'dash') { f.x += a.dx * 400 * dt; f.y += a.dy * 400 * dt; if (a.t <= 0) { a.mode = 'walk'; a.t = 3 + rnd(S) * 1.5; } }
      else if (a.mode === 'ring' && a.t <= 0) { const n = half ? 16 : 12, o = rnd(S); for (let i = 0; i < n; i++) { const an = (i + o) / n * TAU; S.ebul.push({ x: f.x, y: f.y, vx: Math.cos(an) * 80, vy: Math.sin(an) * 80, r: 8, life: 6, col: '#ff7a5a' }); } ev(S, 'ring'); a.mode = 'walk'; a.t = 2.5 + rnd(S); } }
    else if (f.type === 'train') { // 포격 열차: 천천히 따라오며 포탄(떨어질 자리 원 1.4초 뒤 폭발), 가끔 갑충을 내보낸다
      walk(d > 160 ? 1 : .2); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { for (let i = 0; i < (half ? 6 : 4); i++) { const an = i / (half ? 6 : 4) * TAU, e = mkFoe(S, 'crawl', f.x + Math.cos(an) * 50, f.y + Math.sin(an) * 50); e.hp = e.maxHp = 30 * S.L.hp; S.foes.push(e); } ev(S, 'summon'); a.t = 2.2; }
        else { const n = half ? 5 : 3; for (let i = 0; i < n; i++) { const r2 = i === 0 ? 0 : 40 + rnd(S) * 70, an = rnd(S) * TAU; S.marks.push({ x: h.x + h.vx * .6 + Math.cos(an) * r2, y: h.y + h.vy * .6 + Math.sin(an) * r2, R: 34, t: 1.4, T: 1.4 }); } ev(S, 'cannon'); a.t = half ? 1.9 : 2.5; } } }
    else if (f.type === 'guardian') { // 수호자: 결정 6개가 둘레를 돈다(닿으면 아픔), 나선 탄, 순간이동(자리 표시 1.2초)
      f.spin = (f.spin || 0) + dt * (half ? 1.6 : 1.1);
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { a.mode = 'warp'; a.t = 1.2; const an = rnd(S) * TAU; a.wx = h.x + Math.cos(an) * 150; a.wy = h.y + Math.sin(an) * 150; ev(S, 'aim'); } else { a.mode = 'spiral'; a.t = 2.2; a.st = 0; } } }
      else if (a.mode === 'warp') { if (a.t <= 0) { f.x = a.wx; f.y = a.wy; ev(S, 'warp', { x: f.x, y: f.y }); a.mode = 'walk'; a.t = 2; } }
      else if (a.mode === 'spiral') { a.st -= dt; if (a.st <= 0) { a.st = half ? .14 : .2; const an = S.t * 3.2; for (const k of [0, Math.PI]) S.ebul.push({ x: f.x, y: f.y, vx: Math.cos(an + k) * 85, vy: Math.sin(an + k) * 85, r: 7, life: 6, col: '#c890ff' }); } if (a.t <= 0) { a.mode = 'walk'; a.t = 2.5; } }
      f.orbs = []; for (let i = 0; i < 6; i++) { const an = f.spin + i / 6 * TAU, x = f.x + Math.cos(an) * 78, y = f.y + Math.sin(an) * 78; f.orbs.push({ x, y }); if (h.inv <= 0 && hyp(h.x - x, h.y - y) < 20) hurtHero(S, 1); } }
    else if (f.type === 'vine' || f.type === 'toad' || f.type === 'brood') swarmBoss(S, f, dt, dx, dy, d, walk, half);
    else if (f.type === 'press') { // 압착기: 걷기 → 내려찍기(바닥 네모 1.3초 뒤, 반 피 아래면 셋) / 녹슨 칼날봇 부르기
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { summon(S, f, 'rust', half ? 6 : 4, 30); a.t = 2.2; }
          else { const n = half ? 3 : 1; for (let i = 0; i < n; i++) { const ox = i ? (rnd(S) - .5) * 200 : h.vx * .5, oy = i ? (rnd(S) - .5) * 160 : h.vy * .5; S.marks.push({ x: h.x + ox, y: h.y + oy, R: 38, sq: true, t: 1.3, T: 1.3 }); } ev(S, 'aim'); a.mode = 'slam'; a.t = 1.4; } } }
      else if (a.mode === 'slam' && a.t <= 0) { a.mode = 'walk'; a.t = 2 + rnd(S); } }
    else if (f.type === 'spider') { // 서리 거미 전차: 걷기 → 레이저 쓸기(빨간 줄 1.3초 → 0.7초 켜짐, 반 피 아래면 두 줄). 방패는 송전탑으로 끈다
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { const a0 = Math.atan2(dy, dx); f.beam = { x: f.x, y: f.y, angs: half ? [a0 - .4, a0 + .4] : [a0], L: 380, w: 14, on: false }; a.mode = 'aim'; a.t = 1.3; ev(S, 'aim'); } }
      else if (a.mode === 'aim') { if (a.t <= 0) { f.beam.on = true; a.mode = 'beam'; a.t = .7; ev(S, 'beam'); } }
      else if (a.mode === 'beam' && a.t <= 0) { f.beam = null; a.mode = 'walk'; a.t = 2.2 + rnd(S); } }
    else if (f.type === 'anvil') { // 모루: 천천히 걷기 → 둘레로 전기 줄(4줄, 반 피 아래면 6줄, 빨간 줄 1.3초 → 0.7초) / 생산 라인에서 봇 부르기
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { summon(S, f, 'rust', 5, 60); if (half) summon(S, f, 'hulk', 1, 70); a.t = 2.4; }
          else { const k = half ? 6 : 4, o = rnd(S) * TAU; f.beam = { x: f.x, y: f.y, angs: Array.from({ length: k }, (_, i) => o + i / k * TAU), L: 420, w: 12, on: false }; a.mode = 'aim'; a.t = 1.3; ev(S, 'aim'); } } }
      else if (a.mode === 'aim') { if (a.t <= 0) { f.beam.on = true; a.mode = 'beam'; a.t = .7; ev(S, 'zapline'); } }
      else if (a.mode === 'beam' && a.t <= 0) { f.beam = null; a.mode = 'walk'; a.t = 2.4 + rnd(S); } } }
  function swarmBoss(S, f, dt, dx, dy, d, walk, half) { const a = f.ai, h = S.hero, rage = !!f.rage;
    if (f.type === 'vine') { // 덩굴 괴물: 천천히 걷기 → 뿌리 솟기(떨어질 자리 원 1.3초, 반 피 아래 셋) / 잿빛 애벌레 부르기
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { a.n++; if (a.n % 3 === 0) { summon(S, f, 'ashgrub', half ? 6 : 4, 30); a.t = 2.2; }
          else { const n = half ? 3 : 1; for (let i = 0; i < n; i++) { const r2 = i ? 50 + rnd(S) * 80 : 0, an = rnd(S) * TAU; S.marks.push({ x: h.x + h.vx * .5 + Math.cos(an) * r2, y: h.y + h.vy * .5 + Math.sin(an) * r2, R: 36, t: 1.3, T: 1.3, root: 1 }); } ev(S, 'aim'); a.t = half ? 1.9 : 2.4; } } } }
    else if (f.type === 'toad') { // 늪 두꺼비: 혀(빨간 줄 1.1초 → 0.5초, 길이 260) / 뛰어오르기(내려앉을 원 1.2초 뒤 그 자리로). 화가 나 있으면 더 빠르고 자주
      const k = rage ? 1.4 : .8;
      if (a.mode === 'walk') { walk(k); if (a.t <= 0) { a.n++; if (a.n % 2 === 0) { const a0 = Math.atan2(dy, dx); f.beam = { x: f.x, y: f.y - 6, angs: half ? [a0 - .3, a0 + .3] : [a0], L: 260, w: 13, on: false }; a.mode = 'aim'; a.t = 1.1; ev(S, 'aim'); }
          else { const m = { x: h.x + h.vx * .4, y: h.y + h.vy * .4, R: 46, t: 1.2, T: 1.2, leap: 1 }; S.marks.push(m); a.mode = 'leap'; a.t = 1.2; a.lx = m.x; a.ly = m.y; ev(S, 'aim'); } } }
      else if (a.mode === 'aim') { if (a.t <= 0) { f.beam.on = true; a.mode = 'beam'; a.t = .5; ev(S, 'beam'); } }
      else if (a.mode === 'beam') { if (a.t <= 0) { f.beam = null; a.mode = 'walk'; a.t = (rage ? 1.6 : 2.6) + rnd(S); } }
      else if (a.mode === 'leap') { if (a.t <= 0) { f.x = a.lx; f.y = a.ly; ev(S, 'land', { x: f.x, y: f.y }); a.mode = 'walk'; a.t = (rage ? 1.4 : 2.4) + rnd(S); } } }
    else if (f.type === 'brood') { // 어미벌레: 날아다니며 산성 비(떨어질 자리 넷) / 탄 고리 / 잿빛 날벌레 부르기
      if (a.mode === 'walk') { walk(); if (a.t <= 0) { a.n++; const q = a.n % 3;
          if (q === 0) { summon(S, f, 'ashfly', half ? 6 : 4, 12); a.t = 2.2; }
          else if (q === 1) { for (let i = 0; i < (half ? 5 : 4); i++) { const r2 = i ? 60 + rnd(S) * 90 : 0, an = rnd(S) * TAU; S.marks.push({ x: h.x + h.vx * .5 + Math.cos(an) * r2, y: h.y + h.vy * .5 + Math.sin(an) * r2, R: 32, t: 1.4, T: 1.4, acid: 1 }); } ev(S, 'cannon'); a.t = 2.4; }
          else { const n = half ? 16 : 12, o = rnd(S); for (let i = 0; i < n; i++) { const an = (i + o) / n * TAU; S.ebul.push({ x: f.x, y: f.y, vx: Math.cos(an) * 80, vy: Math.sin(an) * 80, r: 8, life: 6, col: '#c890ff' }); } ev(S, 'ring'); a.t = 2.6 + rnd(S); } } } } }
  function summon(S, f, type, n, hp) { for (let i = 0; i < n; i++) { const an = i / n * TAU, e = mkFoe(S, type, f.x + Math.cos(an) * (f.r + 14), f.y + Math.sin(an) * (f.r + 14)); e.hp = e.maxHp = hp * S.L.hp * (type === 'hulk' ? 3 : 1); S.foes.push(e); } ev(S, 'summon'); }

  function nearest(S, x, y, maxD, skip) { let b = null, bd = maxD; for (const f of S.foes) { if (f.dead || (skip && skip.has(f))) continue; const d = hyp(f.x - x, f.y - y); if (d < bd) { bd = d; b = f; } } return b; }
  SP.nearest = nearest;
  // 무기는 쏘는 방식(m)으로 나눈다. 진영마다 이름·그림만 다르고 같은 방식이면 같은 세기(빛 소총 = 레이저 포, 빛 원반 = 회전 칼날, 번개 = 전격 사슬)
  function weapons(S, dt) { const h = S.hero, cm = cdMul(S), dm = dmgMul(S), vw = S.view.w / 2, vh = S.view.h / 2; S.discs = [];
    for (const k in S.weapons) { const lv = S.weapons[k], W = SP.WEAPONS[k]; if (!lv || !W) continue; if (S.cd[k] === undefined) S.cd[k] = CD0[W.m] || 0;
      if (W.m === 'gun') { S.cd[k] -= dt; if (S.cd[k] > 0) continue; const t = nearest(S, h.x, h.y, 300); if (!t) continue; S.cd[k] = (lv >= 6 ? .27 : lv >= 4 ? .38 : .52) * cm; const n = lv >= 6 ? 4 : lv >= 5 ? 3 : lv >= 3 ? 2 : 1, a0 = Math.atan2(t.y - h.y + 20, t.x - h.x), las = k === 'laser', v = las ? 520 : 420;
        for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .16; S.shots.push({ x: h.x + h.face * 14, y: h.y - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: lv >= 6 ? 8 : 5, dmg: (lv >= 6 ? 22 : lv >= 2 ? 14 : 10) * dm, life: las ? .62 : .8, pierce: lv >= 6 ? 5 : lv >= 5 ? 2 : 0, k, lv }); }
        h.face = t.x > h.x ? 1 : -1; h.aim = a0; h.fireT = .09; ev(S, 'shot', { w: k }); }
      else if (W.m === 'orbit') { const n = [0, 1, 2, 2, 3, 4, 6][lv], R = lv >= 6 ? 88 : lv >= 3 ? 70 : 56, spd = lv >= 6 ? 4.2 : lv >= 3 ? 3.6 : 2.8, dmg = (lv >= 6 ? 30 : lv >= 5 ? 18 : 9) * dm; S.discA += spd * dt;
        for (let i = 0; i < n; i++) { const a = S.discA + i / n * TAU, x = h.x + Math.cos(a) * R, y = h.y - 14 + Math.sin(a) * R * .8; S.discs.push({ x, y, k, evo: lv >= 6 });
          if (lv >= 6) for (const b of S.ebul) if (Math.abs(b.x - x) < 18 && Math.abs(b.y - 8 - y) < 18) b.life = 0; // 진화: 적 탄을 지운다
          for (const f of S.foes) { if (f.dead || Math.abs(f.x - x) > f.r + 12 || Math.abs(f.y - y) > f.r + 12 || hyp(f.x - x, f.y - y) > f.r + 12) continue; if (S.t - (f.dHit || -9) > .45) { f.dHit = S.t; hurtFoe(S, f, dmg, f.x - h.x, f.y - h.y); } } } }
      else if (W.m === 'zap') { S.cd[k] -= dt; if (S.cd[k] > 0) continue; S.cd[k] = (lv >= 6 ? 1.05 : lv >= 3 ? 1.6 : 2.3) * cm; for (let s = 0; s < (lv >= 6 ? 3 : lv >= 5 ? 2 : 1); s++) { const vis = S.foes.filter(f => !f.dead && Math.abs(f.x - h.x) < vw && Math.abs(f.y - h.y) < vh); if (!vis.length) break;
          let cur = vis[Math.floor(rnd(S) * vis.length)]; const pts = [{ x: h.x, y: h.y - 40 }], hit = new Set(), n = lv >= 6 ? 7 : lv >= 4 ? 5 : lv >= 2 ? 3 : 1;
          for (let i = 0; i < n && cur; i++) { hit.add(cur); pts.push({ x: cur.x, y: cur.y }); hurtFoe(S, cur, (lv >= 6 ? 34 : 22) * dm, 0, 0); cur = nearest(S, cur.x, cur.y, 140, hit); }
          S.fx.push({ k: 'bolt', pts, t: 0, life: .3, chain: k === 'chain', evo: lv >= 6 }); ev(S, 'bolt'); } }
      else if (W.m === 'lob') { S.cd[k] -= dt; if (S.cd[k] > 0) continue; S.cd[k] = (lv >= 6 ? 1.7 : lv >= 3 ? 2.2 : 3) * cm; for (let s = 0; s < (lv >= 6 ? 3 : lv >= 4 ? 2 : 1); s++) { const t = densest(S); if (!t) break; const R = lv >= 6 ? 112 : lv >= 5 ? 95 : lv >= 2 ? 72 : 55;
          S.fx.push({ k: 'lob', x0: h.x, y0: h.y - 30, x: t.x + (rnd(S) - .5) * 20 * s, y: t.y + (rnd(S) - .5) * 20 * s, t: 0, life: .55, R, dmg: (lv >= 6 ? 80 : lv >= 5 ? 60 : 32) * dm, acid: k === 'acid' }); } }
      else if (W.m === 'homing') { S.cd[k] -= dt; if (S.cd[k] > 0) continue; const t = nearest(S, h.x, h.y, 340); if (!t) continue; S.cd[k] = (lv >= 6 ? 1.3 : lv >= 3 ? 1.7 : 2.4) * cm; const n = lv >= 6 ? 5 : lv >= 5 ? 3 : lv >= 4 ? 2 : 1, R = lv >= 6 ? 74 : lv >= 2 ? 62 : 46;
        for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .7; S.shots.push({ x: h.x, y: h.y - 30, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 6, dmg: (lv >= 6 ? 60 : lv >= 5 ? 48 : 30) * dm, life: 2.4, pierce: 0, aoe: R, home: 1, tgt: t, k: k === 'gnat' ? 'gnat' : 'missile' }); } ev(S, 'missile'); } } }
  function densest(S) { const h = S.hero, fs = S.foes.filter(f => !f.dead && Math.abs(f.x - h.x) < S.view.w / 2 && Math.abs(f.y - h.y) < S.view.h / 2); if (!fs.length) return null; let b = fs[0], bn = 0;
    for (let i = 0; i < Math.min(12, fs.length); i++) { const f = fs[Math.floor(rnd(S) * fs.length)]; let n = 0; for (const o of fs) if (Math.abs(o.x - f.x) < 70 && Math.abs(o.y - f.y) < 70) n++; if (n > bn) { bn = n; b = f; } } return b; }
  function boom(S, x, y, R, dmg, acid) { for (const f of S.foes) if (!f.dead && hyp(f.x - x, f.y - y) < R + f.r) hurtFoe(S, f, dmg, f.x - x, f.y - y); S.fx.push({ k: 'boom', x, y, R, t: 0, life: .45, acid: !!acid }); ev(S, 'boom'); }
  function comps(S, dt) { const h = S.hero; S.comps.forEach((c, i) => { let tx, ty, sp = c.k === 'tank' || c.k === 'heavy' ? 4 : c.k === 'brute' ? 5 : 7;
      if (c.k === 'gunship') { const a = S.t * 1.4 + i; tx = h.x + Math.cos(a) * 80; ty = h.y + Math.sin(a) * 50 - 10; }
      else { const m = S.comps.filter(q => q.k !== 'gunship'), j = m.indexOf(c), row = j % 2, col = (j - row) / 2; tx = h.x - h.face * (40 + col * 38) + (row ? 10 : -10); ty = h.y + (row ? 24 : -18); } // 주인공 뒤로 두 줄
      // 칼날봇·쌍날기사: 내 둘레 130 안의 적에게 달려가 벤다(멀리 가지 않는다)
      let foe = null; if (MELEE[c.k]) { foe = nearest(S, h.x, h.y, 130); if (foe) { const d = hyp(foe.x - c.x, foe.y - c.y) || 1; tx = foe.x - (foe.x - c.x) / d * (foe.r + 8); ty = foe.y - (foe.y - c.y) / d * (foe.r + 8); sp = c.k === 'brute' ? 6 : 9; } }
      c.vx = (tx - c.x) * Math.min(1, dt * sp) / dt; c.x += (tx - c.x) * Math.min(1, dt * sp); c.y += (ty - c.y) * Math.min(1, dt * sp);
      if (S.arena) inArena(S, c, 10); if (c.k !== 'gunship') { collide(S, c, c.k === 'tank' || c.k === 'heavy' || c.k === 'brute' ? 13 : 8); if (hyp(c.x - h.x, c.y - h.y) > 170) { const p = freeSpot(S, h.x - h.face * 20, h.y + 16, 10); c.x = p.x; c.y = p.y; } }
      if (Math.abs(c.vx) > 8) c.face = c.vx > 0 ? 1 : -1; c.walk = (c.walk || 0) + Math.min(1, hyp(tx - c.x, ty - c.y) / 20) * dt * 10; c.cd -= dt; c.fireT = Math.max(0, (c.fireT || 0) - dt); const dm = dmgMul(S);
      if (MELEE[c.k]) { const M = MELEE_HIT[c.k]; if (foe && c.cd <= 0 && hyp(foe.x - c.x, foe.y - c.y) < foe.r + 18 + (c.k === 'brute' ? 8 : 0)) { c.cd = M[1]; c.face = foe.x > c.x ? 1 : -1; c.fireT = .15; hurtFoe(S, foe, M[0] * dm, foe.x - c.x, foe.y - c.y); S.fx.push({ k: 'slash', x: c.x + c.face * 10, y: c.y - 14, f: c.face, t: 0, life: .2, big: M[0] >= 22, bug: !!SP.COMPS[c.k].bug }); ev(S, 'slash', { bug: !!SP.COMPS[c.k].bug }); }
        if (!M[2]) return; c.cd2 = (c.cd2 || 0) - dt; if (c.cd2 > 0) return; const t = nearest(S, c.x, c.y, 260); if (!t) return; const a = Math.atan2(t.y - c.y, t.x - c.x); c.cd2 = .9; S.shots.push({ x: c.x, y: c.y - 18, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 4, dmg: 14 * dm, life: .8, pierce: 0, k: 'comp', who: M[2] }); return; }
      if (HEALER[c.k] || c.cd > 0) return; const t = nearest(S, c.x, c.y, c.k === 'tank' || c.k === 'heavy' ? 340 : 260); if (!t) return; const a = Math.atan2(t.y - c.y, t.x - c.x); c.face = t.x > c.x ? 1 : -1; c.fireT = .12;
      if (c.k === 'rifle') { c.cd = .75; S.shots.push({ x: c.x, y: c.y - 14, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 4, dmg: 9 * dm, life: .8, pierce: 0, k: 'comp', who: c.k }); }
      else if (RANGED[c.k]) { c.cd = .7; S.shots.push({ x: c.x, y: c.y - 14, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 4, dmg: 10 * dm, life: .8, pierce: 0, k: 'comp', who: c.k }); }
      else if (c.k === 'gunship') { c.cd = .45; S.shots.push({ x: c.x, y: c.y - 30, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 4, dmg: 8 * dm, life: .8, pierce: 0, k: 'comp', who: c.k }); }
      else if (c.k === 'gren') { c.cd = 2; S.fx.push({ k: 'lob', x0: c.x, y0: c.y - 20, x: t.x, y: t.y, t: 0, life: .5, R: 50, dmg: 26 * dm }); }
      else if (c.k === 'tank' || c.k === 'heavy') { c.cd = 2.4; S.shots.push({ x: c.x + c.face * 16, y: c.y - 12, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 7, dmg: 45 * dm, life: 1.2, pierce: 0, aoe: 48, k: 'tank', who: c.k }); ev(S, 'cannonShot'); } }); }
  const F0 = f => SP.FOES[f.type];
  function hurtFoe(S, f, dmg, kx, ky) { if (f.dead) return; if (f.shield) { f.flash = .05; f.blockT = .3; return; } if (S.C.calm && F0(f).boss) dmg *= f.rage ? .35 : 1.5; f.hp -= dmg; f.flash = .1; const d = hyp(kx, ky) || 1, F = SP.FOES[f.type]; if (!F.boss && !F.elite) { f.kx += kx / d * 120; f.ky += ky / d * 120; }
    if (f.hp <= 0) { f.dead = true; if (F.boss) { ev(S, 'bossDown', { x: f.x, y: f.y }); return; } S.kills++; const big = F.xp >= 5; for (let i = 0; i < (big ? 3 : 1); i++) S.gems.push({ x: f.x + (rnd(S) - .5) * 16, y: f.y + (rnd(S) - .5) * 16, v: big ? Math.ceil(F.xp / 3) : F.xp });
      ev(S, 'pop', { x: f.x, y: f.y, r: f.r, type: f.type }); if (F.elite) { S.chests.push({ x: f.x, y: f.y }); ev(S, 'chestDrop'); } } }
  function hurtHero(S, n) { const h = S.hero; h.inv = 1.1; if (S.aegis) { S.aegis = false; ev(S, 'aegis'); return; }
    const g = S.C.guard && S.comps.find(c => c.guard); if (g) { g.guard = false; ev(S, 'guard', { c: g.k, x: g.x, y: g.y }); return; } // 3장: 구한 동료가 한 번 대신 막는다(받은 것을 갚는다)
    h.hp -= n; S.lost += n; S.minHp = Math.min(S.minHp, h.hp); ev(S, 'hurt', { n });
    if (h.hp <= 0 && S.revive) { S.revive = false; h.hp = Math.min(3, h.maxHp); h.inv = 2.5; ev(S, 'revive'); return; } // 강철의 맹세
    if (h.hp <= 0) { S.state = 'dead'; ev(S, 'dead'); } }
  function gainXp(S, v) { S.xp += v; while (S.xp >= S.need) { S.xp -= S.need; S.lvl++; S.need = Math.round(3.5 + S.lvl * 3.1); S.pending++; } }
  function rescue(S, c) { S.comps.push({ k: c.k, x: c.x, y: c.y, cd: 1, face: 1, guard: !!S.C.guard }); S.rescued.push(c.k); ev(S, 'rescue', { c: c.k, x: c.x, y: c.y }); }

  // ════════════ 레벨 업 카드 ════════════
  const nComp = (S, k) => S.comps.filter(c => c.k === k).length;
  SP.canMerge = S => { const M = SP.MERGE[S.fac]; return !!M && Object.keys(M.need).every(k => nComp(S, k) >= M.need[k]); };
  function openLevel(S) { const opts = [];
    for (const k in SP.WEAPONS) { if ((SP.WEAPONS[k].fac || 'pioneers') !== S.fac) continue; const l = Wl(S, k); if (l < SP.WEAPONS[k].max && (l > 0 || Object.keys(S.weapons).length < 4)) opts.push({ t: 'w', k, l }); }
    for (const k in SP.PASSIVES) { const l = P(S, k); if (l < SP.PASSIVES[k].max) opts.push({ t: 'p', k, l }); }
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    let pick = opts.slice(0, 3); if (pick.length && !pick.some(o => o.t === 'w')) { const w = opts.find(o => o.t === 'w'); if (w) pick[pick.length - 1] = w; }
    if (!pick.length) pick = [{ t: 'heal' }, { t: 'ore' }];
    if (SP.canMerge(S)) { pick = [{ t: 'merge' }].concat(pick.slice(0, 2)); } // 합체 카드는 모일 때마다 맨 앞에
    const evo = Object.keys(S.weapons).find(k => SP.evoReady(S, k)); if (evo) pick = [{ t: 'evo', k: evo }].concat(pick.slice(0, 2)); // 진화 카드도 맨 앞에
    S.cards = pick; S.state = 'level'; ev(S, 'level', { lvl: S.lvl }); }
  SP.choose = function (S, i) { const o = S.cards && S.cards[i]; if (!o || S.state !== 'level') return; const h = S.hero;
    if (o.t === 'w') S.weapons[o.k] = o.l + 1; else if (o.t === 'p') { S.pas[o.k] = o.l + 1; if (o.k === 'armor') { h.maxHp++; h.hp = Math.min(h.maxHp, h.hp + 1); } } else if (o.t === 'heal') h.hp = h.maxHp; else if (o.t === 'merge') merge(S); else if (o.t === 'evo') { S.weapons[o.k] = 6; S.evolved.push(o.k); ev(S, 'evolve', { k: o.k, x: h.x, y: h.y }); } else if (o.t === 'ore') S.bonusOre = (S.bonusOre || 0) + 20;
    S.pending--; S.cards = null; S.state = 'play'; ev(S, 'chosen', o); };
  // 쌍날기사 합체: 칼날봇 2 + 사수봇 1 → 쌍날기사 1(대신 막기는 재료 중 하나라도 남아 있으면 이어받는다)
  function merge(S) { if (!SP.canMerge(S)) return; const M = SP.MERGE[S.fac], take = [], need = Object.assign({}, M.need);
    for (const c of S.comps) if (need[c.k] > 0) { need[c.k]--; take.push(c); } const x = take.reduce((a, c) => a + c.x, 0) / take.length, y = take.reduce((a, c) => a + c.y, 0) / take.length;
    S.comps = S.comps.filter(c => !take.includes(c)); S.comps.push({ k: M.into, x, y, cd: .5, face: 1, guard: take.some(c => c.guard) }); S.merged++; ev(S, 'merge', { x, y, c: M.into }); }
  SP.reroll = function (S) { if (S.state !== 'level' || S.rerolls <= 0) return false; S.rerolls--; S.state = 'play'; openLevel(S); return true; };

  // ════════════ 결과 ════════════
  // 광석: 처치 ÷ 4 + 레벨 × 3 (+ 카드 광석). 이기면 완료 보너스·새 훈장. 지면 절반.
  SP.runOre = S => Math.round(S.kills / 4 + S.lvl * 3 + (S.bonusOre || 0));
  SP.finish = function (fac, ch, S, have, level) { const C = SP.chapter(fac, ch), got = new Set(have || []), won = S.state === 'won' || S.won;
    const ok = { clear: won, rescue: won && S.rescued.length >= C.cages.length, brave: won && S.hero.hp > S.hero.maxHp / 2, hunt: won && S.kills >= SP.killGoal(C, level), elite: won && level === 'hard' };
    const fresh = SP.MEDALS.filter(m => ok[m.id] && !got.has(m.id)).map(m => m.id), base = SP.runOre(S);
    return { ok, fresh, won, medals: [...got, ...fresh], ore: won ? base + SP.BONUS.clear[ch] + fresh.length * SP.BONUS.medal : Math.round(base / 2) }; };
  SP.badgeOf = (prog, fac) => (SP.CHAPTERS[fac] || []).every(c => prog.ch && prog.ch[c.id] && (prog.ch[c.id].medals || []).includes('clear'));
  SP.chOpen = (prog, fac, i) => i === 0 || !!(prog.ch && prog.ch[SP.CHAPTERS[fac][i - 1].id] && (prog.ch[SP.CHAPTERS[fac][i - 1].id].medals || []).includes('clear'));

  // ════════════ 검사용 자동 조종 ════════════
  // 가까운 적·탄·경고를 피하고, 동료·상자·빛 조각 쪽으로. 카드는 무기를 먼저.
  SP.bot = function (S) { const h = S.hero; let x = 0, y = 0;
    for (const f of S.foes) { const dx = h.x - f.x, dy = h.y - f.y; if (Math.abs(dx) > 160 || Math.abs(dy) > 160) continue; const d = hyp(dx, dy); if (d < 150) { const w = (SP.FOES[f.type].boss ? 6 : 1) / Math.max(20, d) ** 1.4; x += dx * w * 60; y += dy * w * 60; }
      if ((SP.FOES[f.type].ai || f.type) === 'roller' && f.mode === 'aim') { const px = -f.ay, py = f.ax, side = (h.x - f.x) * px + (h.y - f.y) * py >= 0 ? 1 : -1; x += px * side * 2; y += py * side * 2; }
      if (f.beam) for (const a of f.beam.angs) { const ux = Math.cos(a), uy = Math.sin(a), px = h.x - f.beam.x, py = h.y - 8 - f.beam.y, t = px * ux + py * uy, side = px * uy - py * ux; if (t > -20 && t < f.beam.L + 20 && Math.abs(side) < f.beam.w + 40) { const sg = side >= 0 ? 1 : -1; x += uy * sg * 5; y += -ux * sg * 5; } }
      if (f.orbs) for (const o of f.orbs) { const ox = h.x - o.x, oy = h.y - o.y, od = hyp(ox, oy); if (od < 60) { x += ox / od * 3; y += oy / od * 3; } } }
    for (const b of S.ebul) { const dx = h.x - b.x, dy = h.y - b.y, d = hyp(dx, dy); if (d < 80) { x += dx / d * 2; y += dy / d * 2; } }
    for (const m of S.marks) { const dx = h.x - m.x, dy = h.y - m.y, d = hyp(dx, dy) || 1; if (d < m.R + 30) { x += dx / d * 4; y += dy / d * 4; } }
    if (S.boss && S.boss.ai && S.boss.ai.mode === 'aim' && S.boss.type === 'driller') { const a = S.boss.ai; x += -a.dy * 3; y += a.dx * 3; }
    const tw = S.towers && S.boss && S.boss.shield && S.towers.find(t => t.n === S.towerNext), fl = S.flower && S.boss && S.boss.rage && S.flower, goal = tw || fl || S.babies[0] || S.cages[0] || S.chests[0]; if (goal) { const dx = goal.x - h.x, dy = goal.y - h.y, d = hyp(dx, dy) || 1; x += dx / d * 3; y += dy / d * 3; }
    let best = null, bd = 220; for (const m of S.gems) { const d = hyp(m.x - h.x, m.y - h.y); if (d < bd) { bd = d; best = m; } } if (best) { x += (best.x - h.x) / bd * 1.2; y += (best.y - h.y) / bd * 1.2; }
    // 벽에 막히면 옆으로
    const d = hyp(x, y); if (d < .05) return { mx: 0, my: 0 }; let mx = x / Math.max(1, d), my = y / Math.max(1, d);
    // 끼었으면(1초 동안 거의 못 움직임) 잠깐 다른 쪽으로 빠져나온다
    h.botT = (h.botT || 0) + 1 / 60; if (h.botT > 1) { if (hyp(h.x - (h.botX || 0), h.y - (h.botY || 0)) < 12) { const a = rnd(S) * TAU; h.botEsc = .7; h.botEx = Math.cos(a); h.botEy = Math.sin(a); } h.botT = 0; h.botX = h.x; h.botY = h.y; }
    if (h.botEsc > 0) { h.botEsc -= 1 / 60; return { mx: h.botEx, my: h.botEy }; }
    if (SP.blocked(S, h.x + mx * 14, h.y + my * 14, 11)) { const s2 = (h.botSide = h.botSide || (rnd(S) < .5 ? 1 : -1)); const t = mx; mx = -my * s2; my = t * s2; } else if (rnd(S) < .01) h.botSide = 0;
    return { mx, my }; };
  SP.botChoose = S => { const i = S.cards.findIndex(o => o.t === 'w'); return i >= 0 && rnd(S) < .7 ? i : 0; };
})();
