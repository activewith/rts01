// settings.js — 설정 항목 정의. 항목을 추가하면 설정 메뉴에 자동으로 나타난다.
// 코드에서는 RTS.cfg(G).키 로 읽는다. startOnly는 새 게임부터, client는 이 브라우저 전용(시뮬레이션과 무관).
RTS.SETTINGS = [
  { group: '게임', items: [
    { id: 'startOre', label: '시작 광석', min: 0, max: 1000, step: 50, def: 100, startOnly: true },
    { id: 'startGas', label: '시작 에테르', min: 0, max: 500, step: 25, def: 0, startOnly: true },
    { id: 'supplyCap', label: '최대 보급', min: 40, max: 200, step: 10, def: 100 },
    { id: 'fog', label: '전장의 안개', type: 'toggle', def: true, startOnly: true },
    { id: 'randomStart', label: '시작 위치 무작위', desc: '맵마다 시작 위치 후보 4곳 이상 중에서 무작위로 고릅니다. 끄면 예전처럼 맵의 기본 두 자리(대각 대치)', type: 'toggle', def: true, startOnly: true },
    { id: 'mathLevel', label: '부족 수학 문제 수준', desc: '잿빛 부족 외교 미션의 문제. 1~2학년: 두 자리 덧셈·뺄셈, 2~5단, 자릿값 / 3~4학년: 세 자리, 구구단, 나눗셈 / 5~6학년: 혼합 계산, 분수', min: 1, max: 3, step: 1, def: 1, labels: ['1~2학년', '3~4학년', '5~6학년'] },
  ] },
  // 경제(2026-12-21 간추림): 체크하지 않으면 새 판마다 무작위, 체크하면 아래 여섯 가지를 직접 정한다. 세부 값(RTS.ECON)은 묶음 배율로 조절한다
  { group: '경제', econ: true, items: [
    { id: 'econOn', label: '경제 설정 직접 하기', desc: '끄면 새 게임마다 경제 값을 무작위로 정합니다(캠페인은 표준 값).', type: 'toggle', def: false, startOnly: true },
    { id: 'newsEvery', label: '뉴스 평균 간격', desc: '실제 간격은 이 값의 ±33%에서 무작위로 정해집니다', min: 0, max: 180, step: 10, def: 60, unit: '초', zero: '뉴스 없음' },
    { id: 'volatility', label: '주가 변동성', min: 0, max: 300, step: 10, def: 100, unit: '%' },
    { id: 'divRate', label: '배당 규모', min: 0, max: 300, step: 10, def: 100, unit: '%' },
    { id: 'control', label: '인수에 필요한 주식', desc: '회사당 총 100주', min: 51, max: 90, step: 1, def: 51, unit: '주' },
    { id: 'warScale', label: '전투의 경제 타격', desc: '기지가 맞을 때 주가·신용·효율·보급·약탈 피해의 세기.', min: 0, max: 200, step: 10, def: 100, unit: '%' },
    { id: 'hqScale', label: '사령부 전부 상실 충격', desc: '주가 폭락·강제 매도·손실·재건 비용의 세기.', min: 0, max: 200, step: 10, def: 100, unit: '%' },
  ] },
  { group: '보호자 · 놀이 시간 · 학습 미션', parent: true, note: '이 묶음은 보호자 확인(사칙연산·괄호 계산 문제)으로 잠깁니다. 놀이 시간은 실제로 게임이 진행되는 동안만 셉니다(메뉴·학습 미션·일시정지·화면 멈춤은 빼고).', items: [
    { id: 'playLimit', label: '놀이 시간 제한', desc: '정한 시간만큼 놀면 게임을 저장하고 쉬는 화면으로 바꿉니다. 쉬는 동안은 게임을 할 수 없고, 보호자 확인 문제로만 연장·해제합니다. 5분·1분 전에 알립니다', type: 'toggle', def: true, client: true, parent: true },
    { id: 'playMin', label: '한 번에 놀 수 있는 시간', min: 10, max: 120, step: 5, def: 30, unit: '분', client: true, parent: true },
    { id: 'restMin', label: '쉬는 시간', desc: '앱을 닫아 두거나 화면을 꺼 둔 시간이 이보다 길면 쉰 것으로 봅니다', min: 5, max: 120, step: 5, def: 30, unit: '분', client: true, parent: true },
    { id: 'restConfirm', label: '쉬는 시간 뒤 부모님 확인', desc: '놀이 시간이 끝나 쉰 뒤, 쉬는 시간이 다 지나도 보호자 확인 문제를 풀어야 다시 놀 수 있습니다(하루 최대 시간으로 쉰 경우는 다음 날 그대로 열림)', type: 'toggle', def: true, client: true, parent: true },
    { id: 'playWhen', label: '쉬기 시작하는 때', desc: '시간이 되면: 마무리 시간이 지나면 바로 쉽니다. 판·미션이 끝나면: 놀이 시간이 지난 뒤 지금 판이 끝날 때 쉽니다(최대 15분까지 넘길 수 있음). 메뉴에 있을 때는 둘 다 바로 쉽니다', min: 0, max: 1, step: 1, def: 0, labels: ['시간이 되면', '판·미션이 끝나면'], client: true, parent: true },
    { id: 'playGrace', label: '마무리 시간', desc: '「시간이 되면」일 때 놀이 시간이 끝난 뒤 정리할 시간', min: 0, max: 10, step: 1, def: 3, unit: '분', zero: '없음', client: true, parent: true },
    { id: 'gameLimit', label: '하루 놀이 횟수 제한', desc: '이 기기에서 하루에 놀 수 있는 횟수를 정합니다. 1회 = 「한 번에 놀 수 있는 시간」(기본 30분). 게임이 일찍 끝나도 그 회차 시간 안에서는 새 판을 횟수를 더 쓰지 않고 시작할 수 있습니다. 다 쓰면 부모님이 낸 미션을 하고 부모님 암호로 확인받아 더 합니다', type: 'toggle', def: true, client: true, parent: true },
    { id: 'gameMax', label: '하루 기본 놀이 횟수', min: 1, max: 20, step: 1, def: 2, unit: '회', client: true, parent: true },
    { id: 'gameExtraMax', label: '부모님 미션으로 늘릴 수 있는 횟수', desc: '기본 횟수를 다 쓰고도 더 놀고 싶을 때, 부모님이 말로 내는 실천 미션(학습·심부름 등) 1개를 끝내고 부모님 암호로 확인받으면 1회씩 늘어납니다. 하루에 이 숫자만큼까지(하루 최대 = 기본 + 스스로 학습 + 이 숫자). 부모님 암호는 첫 화면 개발자 모드에서 정합니다', min: 0, max: 10, step: 1, def: 2, unit: '회', zero: '늘릴 수 없음', client: true, parent: true },
    { id: 'gameSelfMax', label: '스스로 학습으로 늘릴 수 있는 횟수', desc: '기본 횟수를 다 쓰고도 더 놀고 싶을 때, 부모님과 미리 정한 학습(학습지·책 읽기·글쓰기 등)을 스스로 끝내고 아이가 직접 \'다 했어요\'를 누르면 1회 늘어납니다(부모님 확인 없음). 하루에 이 숫자만큼까지. 하루 최대 = 기본 + 스스로 학습 + 부모님 미션', min: 0, max: 5, step: 1, def: 1, unit: '회', zero: '쓰지 않음', client: true, parent: true },
    { id: 'dayMax', label: '하루 최대 놀이 시간', desc: '넘으면 다음 날 0시까지 쉽니다', min: 0, max: 300, step: 15, def: 0, unit: '분', zero: '제한 없음', client: true, parent: true },

    { id: 'chal', label: '도전 단계 자동 조절', desc: '캠페인을 이기면 적이 한 단계 강해지고, 지면 한 단계 약해집니다(-2~6). 끄면 고른 난이도 그대로입니다', type: 'toggle', def: true, client: true, parent: true },
    { id: 'learn', label: '캠페인 학습 미션', desc: '캠페인 미션마다 수학·국어·통합교과 문제를 풉니다. 출발 전(통과하면 목표가 보이고 출발) 또는 성공 뒤(통과하면 다음 미션이 열림)에 나오고, 전투 중에는 나오지 않습니다', type: 'toggle', def: true, client: true, parent: true },
    { id: 'learnLevel', label: '학습 미션 수준', desc: '이 기기에서 푸는 문제의 수준. 둘이 하기에서는 기기마다 따로 정합니다', min: 0, max: 3, step: 1, def: 1, labels: ['7세(취학 전)', '1~2학년', '3~4학년', '5~6학년'], client: true, parent: true },
    { id: 'learnGuard', label: '찍기 방지', desc: '틀리면 대기: 틀린 뒤 정한 시간 동안 다음 문제를 못 받습니다. 연속 정답: 2문제를 연달아 맞혀야 통과합니다(틀리면 처음부터)', min: 0, max: 3, step: 1, def: 1, labels: ['끔', '틀리면 대기', '2문제 연속 정답', '둘 다'], client: true, parent: true },
    { id: 'learnWait', label: '틀렸을 때 대기 시간', desc: '찍기 방지가 「틀리면 대기」 또는 「둘 다」일 때', min: 3, max: 30, step: 1, def: 10, unit: '초', client: true, parent: true },
    { id: 'learnHint', label: '보기 줄이기 힌트', desc: '두 번 연속 틀리면 다음 문제에서 오답 보기 둘을 지워 줍니다', type: 'toggle', def: true, client: true, parent: true },
    { id: 'loadQuiz', label: '로딩 시간 학습', desc: '게임 화면을 준비하는 동안(지형 그리기, 둘이 하기에서 상대 기기를 기다릴 때) 문제를 냅니다. 예상 시간이 짧으면 쉬운 수학 한 문제, 길면 지문 읽기·마음(인성) 문제까지. 혼자 하기에서는 문제 창이 떠 있는 동안 게임이 멈춥니다', type: 'toggle', def: true, client: true, parent: true },
  ] },
  { group: '화면과 소리', items: [
    { id: 'gfx', label: '그래픽 단계', desc: '1 최저사양(효과 없음) · 2 저사양 · 3 보통 · 4 고사양 · 5 최고사양(모두 켬).', min: 1, max: 5, step: 1, def: 5, labels: ['1 최저사양', '2 저사양', '3 보통', '4 고사양', '5 최고사양'], client: true },
    { id: 'gfxAuto', label: '자동 감지', desc: '원활한 프레임(45fps 이상)에 맞춰 단계를 자동으로 정합니다. 단계를 직접 바꾸면 꺼집니다.', type: 'toggle', def: true, client: true },
    { id: 'volume', label: '효과음 크기', min: 0, max: 200, step: 10, def: 100, unit: '%', client: true },
    { id: 'music', label: '배경음악 크기', min: 0, max: 100, step: 10, def: 50, unit: '%', zero: '끔', client: true },
    { id: 'speech', label: '캐릭터 음성 크기', desc: '이야기 대사와 유닛 대답(합성 음성·기기 음성·녹음 파일)', min: 0, max: 200, step: 10, def: 100, unit: '%', zero: '끔', client: true },
    { id: 'unitVoice', label: '유닛 대답', desc: '유닛을 고르거나 명령하면 말풍선과 함께 짧게 대답합니다', type: 'toggle', def: true, client: true },
    { id: 'unitTTS', label: '개척단 대답 기기 음성', desc: '개척단 유닛 대답을 녹음 파일이 없을 때 이 기기의 한국어 음성으로 읽습니다. 끄거나 한국어 음성이 없으면 합성 말소리를 냅니다', type: 'toggle', def: true, client: true },
    { id: 'tts', label: '대사 읽기(기기 음성)', desc: '이야기 대사를 이 기기의 한국어 음성으로 읽습니다. 기기에 한국어 음성이 없으면 합성 음성을 씁니다', type: 'toggle', def: false, client: true },
    { id: 'voiceVol', label: '상대 음성 크기', desc: '둘이 대전 음성 채팅', min: 0, max: 100, step: 10, def: 100, unit: '%', client: true },
    { id: 'fullscreen', label: '게임 중 전체화면', desc: '게임 중 화면을 누르면 전체화면으로 바꿉니다(브라우저는 탭 없이 전체화면을 허락하지 않습니다). 주소창·탭이 가려져 잘못 눌러 나가는 일이 줄어듭니다. 홈 화면 앱으로 설치해 열면 처음부터 전체화면입니다', type: 'toggle', def: true, client: true },
    { id: 'exitGuard', label: '나가기 확인', desc: '게임 중 뒤로가기(태블릿 버튼·제스처·브라우저 버튼)나 탭 닫기를 하면 먼저 확인합니다. PC 전체화면에서는 Esc를 길게 눌러야 풀립니다', type: 'toggle', def: true, client: true },
    { id: 'edgeScroll', label: '화면 가장자리 스크롤', type: 'toggle', def: true, client: true },
    { id: 'touchBar', label: '터치 보조 버튼', desc: '터치 기기에서 게임 중 오른쪽에 더하기·예약·전체 병력·본진·부대 1~4 버튼을 보입니다', type: 'toggle', def: true, client: true },
    { id: 'fps', label: '프레임 수 표시', desc: '화면 왼쪽 아래에 초당 프레임 수를 보입니다', type: 'toggle', def: false, client: true },
  ] },
];
// 화면에 따로 내놓지 않는 경제 세부 값(시뮬레이션이 읽는다)
RTS.ECON = [
  { id: 'newsImpact', label: '뉴스 영향 강도', desc: '뉴스가 주가와 실적을 바꾸는 폭', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'divSec', label: '배당 주기', min: 10, max: 120, step: 5, def: 30, unit: '초' },
  { id: 'impact', label: '주당 매매 충격', desc: '한 주를 사고팔 때 주가가 움직이는 폭', min: 0, max: 3, step: .1, def: .8, unit: '%' },
  { id: 'fee', label: '매도 수수료', min: 0, max: 20, step: 1, def: 3, unit: '%' },
  { id: 'ctrlBonus', label: '지배 주주 배당', min: 100, max: 300, step: 10, def: 150, unit: '%' },
  { id: 'minority', label: '소수 주주 배당', min: 0, max: 100, step: 10, def: 50, unit: '%' },
  { id: 'warMain', label: '본진 피해 배수', min: 0, max: 300, step: 10, def: 150, unit: '%' },
  { id: 'warSat', label: '위성 기지 피해 배수', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'warRes', label: '자원 많은 기지 가중', desc: '주변 자원이 풍부할수록 피해액 증가', min: 0, max: 200, step: 10, def: 50, unit: '%' },
  { id: 'warEff', label: '채취 효율 손실', desc: '피해 기지의 자원 수입 감소폭', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'warRecover', label: '효율 1% 회복 시간', desc: '교전 10초 후부터 회복', min: 1, max: 10, step: 1, def: 1, unit: '초' },
  { id: 'warCredit', label: '신용 하락', desc: '진영 신용만큼 내 배당이 줄어듭니다', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'warMarket', label: '증시 반응', desc: '피해액에 비례해 전 종목 하락', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'warSupply', label: '공급 차질 특수', desc: '자원 기지가 맞으면 해당 자원 회사 실적 상승', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'warLoot', label: '공격자 약탈', desc: '입힌 피해액 중 광석으로 얻는 비율', min: 0, max: 50, step: 5, def: 10, unit: '%' },
  { id: 'warCrash', label: '본진 함락 시 증시 하락', desc: '전 종목에 즉시 적용', min: 0, max: 60, step: 5, def: 15, unit: '%' },
  { id: 'warSell', label: '패전 진영 지분 강제 매각', desc: '보유 주식 중 시장에 풀리는 비율', min: 0, max: 100, step: 10, def: 50, unit: '%' },
  { id: 'warHaircut', label: '강제 매각 할인', desc: '시세에서 깎이고 남은 금액만 받습니다', min: 0, max: 100, step: 10, def: 40, unit: '%' },
  { id: 'warRebuild', label: '재건 특수', desc: '광석 회사 실적 상승', min: 0, max: 100, step: 5, def: 15, unit: '%' },
  { id: 'warAlly', label: '패전 진영 동맹 해제', desc: '자유상단 동맹과 출자금이 사라집니다', type: 'toggle', def: true },
  { id: 'siteImpact', label: '거점 피격 주가 영향', min: 0, max: 300, step: 10, def: 100, unit: '%' },
  { id: 'siteDown', label: '거점 가동 중단 시간', min: 10, max: 120, step: 5, def: 40, unit: '초' },
  { id: 'firstBonus', label: '최초 발견 수락 확률 보너스', min: 0, max: 40, step: 5, def: 15, unit: '%' },
  { id: 'rejectLoss', label: '거절 시 동맹금 손실', min: 0, max: 100, step: 10, def: 100, unit: '%' },
  { id: 'stakeYield', label: '출자금 수익률', desc: '30초당', min: 0, max: 20, step: 1, def: 6, unit: '%' },
];
RTS.ECON_WAR = ['warMain', 'warSat', 'warRes', 'warEff', 'warRecover', 'warCredit', 'warMarket', 'warSupply', 'warLoot'];
RTS.ECON_HQ = ['warCrash', 'warSell', 'warHaircut', 'warRebuild', 'siteImpact', 'siteDown'];
RTS.econItem = id => RTS.ECON.find(x => x.id === id) || RTS.SETTINGS.flatMap(g => g.items).find(x => x.id === id);
// 새 판에 쓸 설정. mode: 'random'(자유 전투·둘이 하기) | 'std'(캠페인). '직접 하기'를 켜면 둘 다 고른 값을 쓴다. 원본은 바꾸지 않는다
RTS.econSettings = function (set, mode, rnd = Math.random) {
  const o = Object.assign({}, set), roll = (lo, hi, step) => Math.round((lo + rnd() * (hi - lo)) / step) * step;
  let V = { newsEvery: o.newsEvery, volatility: o.volatility, divRate: o.divRate, control: o.control, warScale: o.warScale, hqScale: o.hqScale };
  if (!set.econOn) { const d = id => RTS.econItem(id).def;
    V = mode === 'random' ? { newsEvery: roll(40, 100, 5), volatility: roll(60, 160, 10), divRate: roll(60, 150, 10), control: roll(45, 60, 1), warScale: roll(50, 150, 10), hqScale: roll(50, 150, 10) }
      : { newsEvery: d('newsEvery'), volatility: d('volatility'), divRate: d('divRate'), control: d('control'), warScale: 100, hqScale: 100 }; }
  Object.assign(o, V);
  for (const s of RTS.ECON) o[s.id] = s.def;
  const scale = (ids, k) => { for (const id of ids) { const s = RTS.econItem(id); if (s.type === 'toggle' || id === 'warRecover') continue; o[id] = Math.max(s.min, Math.min(s.max, Math.round(s.def * k / 100 / s.step) * s.step)); } };
  scale(RTS.ECON_WAR, o.warScale); scale(RTS.ECON_HQ, o.hqScale);
  return o; };
// ── 그래픽 5단계(2026-12-21): 효과 켜고 끄기는 이 표 하나로. 1 = 모두 끔, 5 = 모두 켬 ──
RTS.GFX_KEYS = ['lowSpec', 'gl', 'clouds', 'weather', 'liveParts', 'depth', 'fxRich', 'shake'];
RTS.GFX_ON = [[], ['shake', 'depth'], ['shake', 'depth', 'liveParts'], ['shake', 'depth', 'liveParts', 'fxRich', 'weather'], ['shake', 'depth', 'liveParts', 'fxRich', 'weather', 'gl', 'clouds']]; // 1~2단계는 저사양 그리기(lowSpec)
RTS.gfxApply = function (set) { const n = set.gfx = Math.max(1, Math.min(5, Math.round(+set.gfx || 5))), on = RTS.GFX_ON[n - 1];
  for (const k of RTS.GFX_KEYS) set[k] = k === 'lowSpec' ? n <= 2 : on.includes(k); return set; };
// 자동 감지: 원활한 기준 프레임. 게임 중에는 내리기만, 올리기는 판이 끝난 뒤 한 단계씩(한 번 떨어진 단계는 같은 버전에서 다시 올리지 않는다: gfxCap)
RTS.GFX_TARGET = 45;
RTS.gfxAutoStep = function (set, stat, when) { const n = set.gfx, cap = set.gfxCap || 5;
  if (stat.fps < RTS.GFX_TARGET && n > 1 && !(stat.simBound)) return { gfx: n - 1, gfxCap: n - 1 };
  if (when === 'end' && stat.fps >= 57 && stat.fpsLow >= RTS.GFX_TARGET && n < Math.min(5, cap)) return { gfx: n + 1, gfxCap: cap };
  return null; };
RTS.defaultSettings = () => { const o = {}; for (const g of RTS.SETTINGS) for (const s of g.items) o[s.id] = s.def; for (const s of RTS.ECON) o[s.id] = s.def; return RTS.gfxApply(o); };
// 2인 대전 핸디캡 단계. 방장이 팀마다 고른다. towers는 [최소,최대] 완공 방어탑, income은 채취 수입 배율.
RTS.HANDICAPS = {
  none:  { id: 'none',  name: '없음', blurb: '같은 조건' },
  light: { id: 'light', name: '약간', blurb: '광석 +200, 수입 +10%', ore: 200, income: 1.1 },
  mid:   { id: 'mid',   name: '보통', blurb: '광석 +400, 수입 +20%, 방어탑 3~5', ore: 400, gas: 50, income: 1.2, towers: [3, 5] },
  big:   { id: 'big',   name: '많이', blurb: '광석 +600, 수입 +35%, 방어탑 5~10, 맵 공개', ore: 600, gas: 100, income: 1.35, towers: [5, 10], reveal: true },
};
