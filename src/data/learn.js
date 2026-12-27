// learn.js — 캠페인 학습 미션 문제 은행. 수학(자동 생성)·국어·통합교과(문항 목록). DOM 없음, 게임 계산과 무관.
// RTS.learnQuestion(과목, 수준, rnd, 단계) → { subject, name, q, passage?, choices: [4개], ans(정답 번호), why }
//   과목: 'math' | 'ko' | 'life' | 'any'(셋 중 무작위). 수준: 0 = 7세(취학 전), 1 = 1~2학년, 2 = 3~4학년, 3 = 5~6학년. rnd: 0~1 난수 함수(기본 Math.random)
// 문항 추가: RTS.LEARN_BANK.ko / .life에 { lv: [최저, 최고], q, a(정답), w: [오답들], why(설명), passage(읽기 지문, 선택) }
RTS.LEARN_SUBJECTS = { math: '수학', ko: '국어', life: '통합교과' };
RTS.LEARN_LEVELS = ['7세(취학 전)', '1~2학년', '3~4학년', '5~6학년'];
RTS.LEARN_BANK = {
  // en:skip — 영어판은 이 두 과목을 src/i18n/learn_en.js(영어·생활 문항)로 바꾼다
  ko: [
    // 받침·맞춤법
    { lv: [0, 1], q: '바르게 쓴 낱말은?', a: '학교', w: ['학꾜', '하꾜', '항교'], why: '[학꾜]라고 소리 나지만 「학교」라고 써요.' },
    { lv: [0, 1], q: '바르게 쓴 낱말은?', a: '국어', w: ['구거', '국거', '궁어'], why: '[구거]로 소리 나지만 「국어」라고 써요.' },
    { lv: [0, 1], q: '바르게 쓴 낱말은?', a: '연필', w: ['연삘', '년필', '연피일'], why: '「연필」이 바른 말이에요.' },
    { lv: [1, 2], q: '바르게 쓴 낱말은?', a: '읽어요', w: ['일거요', '익어요', '잃어요'], why: '책을 「읽어요」. 소리는 [일거요]예요.' },
    { lv: [1, 2], q: '바르게 쓴 문장은?', a: '같이 놀자.', w: ['가치 놀자.', '갇이 놀자.', '갓이 놀자.'], why: '「같이」는 [가치]로 소리 나요.' },
    { lv: [1, 3], q: '바르게 쓴 문장은?', a: '숙제를 다 했어.', w: ['숙제를 다 햇어.', '숙제를 다 했서.', '숙재를 다 했어.'], why: '「했어」, 「숙제」가 바른 말이에요.' },
    { lv: [2, 3], q: '바르게 쓴 문장은?', a: '감기가 다 나았어요.', w: ['감기가 다 낳았어요.', '감기가 다 낫았어요.', '감기가 다 났았어요.'], why: '병이 좋아지는 것은 「낫다 → 나았다」, 아기를 낳는 것은 「낳다」예요.' },
    { lv: [2, 3], q: '바르게 쓴 문장은?', a: '내일 학교에 가도 돼요?', w: ['내일 학교에 가도 되요?', '내일 학교에 가도 됬요?', '내일 학교에 가도 되여?'], why: '「되어요」를 줄이면 「돼요」예요.' },
    { lv: [2, 3], q: '바르게 쓴 문장은?', a: '밥을 안 먹었다.', w: ['밥을 않 먹었다.', '밥을 안먹었다.', '밥을 않먹었다.'], why: '낱말 앞에서 「안」, 「-지 않다」에서 「않」을 써요. 「안 먹었다」는 띄어 써요.' },
    { lv: [3, 3], q: '바르게 쓴 문장은?', a: '어떻게 된 일이에요?', w: ['어떡해 된 일이에요?', '어떻해 된 일이에요?', '어떻게 된 일이예요?'], why: '「어떻게」는 방법, 「어떡해」는 「어떻게 해」의 준말이에요. 받침 없는 말 뒤가 아니면 「이에요」를 써요.' },
    { lv: [3, 3], q: '바르게 쓴 문장은?', a: '왠지 기분이 좋다.', w: ['웬지 기분이 좋다.', '왠일인지 기분이 좋다.', '웬지 기분이 조타.'], why: '「왠지」는 「왜인지」의 준말이에요. 「웬일」과 헷갈리지 않게!' },
    // 반대말·비슷한 말
    { lv: [0, 1], q: '「크다」와 뜻이 반대인 말은?', a: '작다', w: ['많다', '높다', '길다'], why: '크다 ↔ 작다' },
    { lv: [0, 1], q: '「덥다」와 뜻이 반대인 말은?', a: '춥다', w: ['밝다', '맑다', '쉽다'], why: '덥다 ↔ 춥다' },
    { lv: [0, 1], q: '「열다」와 뜻이 반대인 말은?', a: '닫다', w: ['밀다', '놓다', '켜다'], why: '열다 ↔ 닫다' },
    { lv: [1, 2], q: '「무겁다」와 뜻이 반대인 말은?', a: '가볍다', w: ['느리다', '얇다', '좁다'], why: '무겁다 ↔ 가볍다' },
    { lv: [1, 2], q: '「기쁘다」와 뜻이 비슷한 말은?', a: '즐겁다', w: ['슬프다', '무섭다', '졸리다'], why: '기쁘다 ≒ 즐겁다' },
    { lv: [2, 3], q: '「시작」과 뜻이 반대인 말은?', a: '끝', w: ['처음', '중간', '출발'], why: '시작 ↔ 끝' },
    { lv: [2, 3], q: '「아름답다」와 뜻이 비슷한 말은?', a: '곱다', w: ['거칠다', '흉하다', '딱딱하다'], why: '아름답다 ≒ 곱다' },
    // 높임말
    { lv: [1, 2], q: '할머니께 쓰는 높임말로 알맞은 것은? "할머니, ○○ 드세요."', a: '진지', w: ['밥', '먹이', '식사거리'], why: '어른께는 「밥」 대신 「진지」라고 해요.' },
    { lv: [1, 3], q: '높임말로 바르게 말한 것은?', a: '선생님께서 말씀하셨어요.', w: ['선생님이 말했어.', '선생님께서 말했어.', '선생님이 말씀했어.'], why: '「께서」와 「말씀하시다」로 높여요.' },
    { lv: [2, 3], q: '「집」의 높임말은?', a: '댁', w: ['곳', '방', '터'], why: '할아버지 「댁」처럼 써요.' },
    { lv: [2, 3], q: '「나이」의 높임말은?', a: '연세', w: ['나이테', '세월', '생신'], why: '「연세」는 나이의 높임말, 「생신」은 생일의 높임말이에요.' },
    // 흉내 내는 말·낱말 뜻
    { lv: [0, 1], q: '「멍멍」 소리를 내는 동물은?', a: '강아지', w: ['고양이', '병아리', '오리'], why: '강아지는 멍멍, 고양이는 야옹, 병아리는 삐약, 오리는 꽥꽥.' },
    { lv: [0, 1], q: '비가 오는 모양을 흉내 낸 말은?', a: '주룩주룩', w: ['깡충깡충', '데굴데굴', '꼬끼오'], why: '비는 주룩주룩, 토끼는 깡충깡충, 공은 데굴데굴.' },
    { lv: [1, 2], q: '토끼가 뛰는 모양을 흉내 낸 말은?', a: '깡충깡충', w: ['엉금엉금', '살금살금', '훨훨'], why: '거북은 엉금엉금, 새는 훨훨 날아요.' },
    { lv: [1, 2], q: '「꾸벅꾸벅」은 언제 쓰는 말일까?', a: '졸 때', w: ['달릴 때', '웃을 때', '노래할 때'], why: '졸려서 고개를 숙였다 들었다 하는 모양이에요.' },
    { lv: [2, 3], q: '「손꼽아 기다리다」의 뜻은?', a: '몹시 기다리다', w: ['손가락을 다치다', '조금 기다리다', '숫자를 세다'], why: '날짜를 손가락으로 세며 몹시 기다린다는 뜻이에요.' },
    { lv: [3, 3], q: '「발이 넓다」의 뜻은?', a: '아는 사람이 많다', w: ['발이 크다', '걸음이 빠르다', '여행을 자주 간다'], why: '관용어로 「사귀어 아는 사람이 많다」는 뜻이에요.' },
    { lv: [3, 3], q: '「가는 말이 고와야 오는 말이 곱다」의 뜻은?', a: '내가 남에게 잘해야 남도 나에게 잘한다', w: ['말을 천천히 해야 한다', '말은 빨리 달려야 한다', '말이 많으면 실수한다'], why: '속담이에요. 내가 고운 말을 써야 상대도 고운 말을 해요.' },
    { lv: [2, 3], q: '「티끌 모아 태산」과 뜻이 가까운 것은?', a: '작은 것도 모으면 큰 것이 된다', w: ['먼지는 치워야 한다', '산은 오르기 힘들다', '큰 것은 나누어야 한다'], why: '작은 것이라도 꾸준히 모으면 크게 된다는 속담이에요.' },
    // 문장 부호·낱말 갈래
    { lv: [1, 2], q: '묻는 문장 끝에 쓰는 부호는?', a: '?', w: ['.', '!', ','], why: '「밥 먹었니?」처럼 물을 때는 물음표(?)를 써요.' },
    { lv: [1, 2], q: '「사과, 바나나, 포도」를 한 낱말로 묶으면?', a: '과일', w: ['채소', '곡식', '고기'], why: '모두 과일이에요.' },
    { lv: [0, 1], q: '다음 중 색깔을 나타내는 말은?', a: '빨갛다', w: ['달다', '시끄럽다', '빠르다'], why: '빨갛다·노랗다·파랗다는 색깔을 나타내요.' },
    { lv: [2, 3], q: '띄어쓰기가 바른 것은?', a: '나는 학교에 간다.', w: ['나는학교에 간다.', '나 는 학교 에 간다.', '나는 학교에간다.'], why: '「는」, 「에」 같은 조사는 앞말에 붙여 써요.' },
    // 짧은 글 읽기
    { lv: [0, 1], passage: '토끼가 숲에서 빨간 사과를 주웠어요. 토끼는 사과를 친구 다람쥐와 나누어 먹었어요.', q: '토끼는 사과를 누구와 나누어 먹었나요?', a: '다람쥐', w: ['곰', '여우', '거북'], why: '「친구 다람쥐와 나누어 먹었어요」라고 했어요.' },
    { lv: [0, 1], passage: '오늘은 비가 와서 지우는 노란 우산을 쓰고 학교에 갔어요.', q: '지우가 쓴 우산은 무슨 색인가요?', a: '노란색', w: ['빨간색', '파란색', '초록색'], why: '「노란 우산을 쓰고」라고 했어요.' },
    { lv: [1, 2], passage: '민준이는 아침에 일어나 세수를 하고 밥을 먹었어요. 그다음 가방을 메고 집을 나섰어요.', q: '민준이가 세수를 한 다음에 한 일은?', a: '밥을 먹었다', w: ['가방을 멨다', '잠을 잤다', '집을 나섰다'], why: '세수 → 밥 → 가방 → 집을 나섬 차례예요.' },
    { lv: [1, 2], passage: '개미들은 여름 내내 먹이를 모았어요. 베짱이는 노래만 불렀어요. 겨울이 오자 베짱이는 먹을 것이 없었어요.', q: '이 이야기가 알려 주는 것은?', a: '미리 준비하는 것이 중요하다', w: ['노래를 잘해야 한다', '여름이 가장 좋다', '개미는 노래를 싫어한다'], why: '열심히 준비한 개미는 겨울을 잘 났어요.' },
    { lv: [2, 3], passage: '꿀벌은 꽃에서 꿀을 모으면서 꽃가루를 다른 꽃으로 옮겨 줍니다. 그래서 꽃은 열매를 맺을 수 있습니다.', q: '꿀벌이 꽃에게 도움을 주는 까닭은?', a: '꽃가루를 옮겨 주어서', w: ['꽃에 물을 주어서', '벌레를 쫓아 주어서', '꽃잎을 먹어서'], why: '꽃가루를 옮겨 주어 열매를 맺게 해요.' },
    { lv: [2, 3], passage: '세종대왕은 백성들이 글을 몰라 어려움을 겪는 것을 안타깝게 여겼습니다. 그래서 누구나 쉽게 배울 수 있는 훈민정음을 만들었습니다.', q: '세종대왕이 훈민정음을 만든 까닭은?', a: '백성이 쉽게 글을 배우게 하려고', w: ['다른 나라에 보내려고', '노래를 짓기 위해', '그림을 그리기 위해'], why: '백성이 글을 몰라 겪는 어려움을 덜어 주려고 만들었어요.' },
    { lv: [3, 3], passage: '태양광 발전은 햇빛을 전기로 바꾸는 방법입니다. 연료를 태우지 않아 공기를 더럽히지 않지만, 흐린 날이나 밤에는 전기를 적게 만듭니다.', q: '글에서 말한 태양광 발전의 단점은?', a: '흐린 날과 밤에는 전기를 적게 만든다', w: ['공기를 더럽힌다', '연료를 많이 태운다', '햇빛이 필요 없다'], why: '「흐린 날이나 밤에는 전기를 적게 만듭니다」라고 했어요.' },
  ],
  life: [
    // 봄·여름·가을·겨울
    { lv: [0, 1], q: '봄에 피는 꽃은?', a: '개나리', w: ['코스모스', '해바라기', '국화'], why: '개나리·진달래·벚꽃은 봄꽃, 해바라기는 여름, 코스모스·국화는 가을꽃이에요.' },
    { lv: [0, 1], q: '눈사람을 만들 수 있는 계절은?', a: '겨울', w: ['봄', '여름', '가을'], why: '눈은 겨울에 내려요.' },
    { lv: [0, 1], q: '여름에 하기 좋은 놀이는?', a: '물놀이', w: ['눈썰매', '연날리기', '썰매 타기'], why: '더운 여름에는 물놀이를 해요.' },
    { lv: [0, 2], q: '나뭇잎이 빨갛고 노랗게 물드는 계절은?', a: '가을', w: ['봄', '여름', '겨울'], why: '가을에 단풍이 들어요.' },
    { lv: [1, 2], q: '겨울잠을 자는 동물은?', a: '곰', w: ['참새', '강아지', '닭'], why: '곰, 개구리, 다람쥐는 겨울잠을 자요.' },
    // 안전
    { lv: [0, 1], q: '횡단보도는 신호등이 무슨 색일 때 건널까요?', a: '초록색', w: ['빨간색', '노란색', '검은색'], why: '초록불에 좌우를 살피고 손을 들고 건너요.' },
    { lv: [0, 1], q: '불이 났을 때 거는 전화번호는?', a: '119', w: ['112', '114', '100'], why: '불이 나거나 다쳤을 때는 119, 범죄 신고는 112예요.' },
    { lv: [1, 2], q: '불이 났을 때 바른 행동은?', a: '젖은 수건으로 입을 막고 낮은 자세로 나간다', w: ['엘리베이터를 탄다', '옷장에 숨는다', '창문을 닫고 기다린다'], why: '연기는 위로 올라가요. 계단으로 낮게 피해요.' },
    { lv: [0, 1], q: '모르는 사람이 맛있는 것을 준다며 따라오라고 하면?', a: '싫다고 말하고 어른께 알린다', w: ['따라간다', '맛있는 것만 받는다', '조용히 기다린다'], why: '모르는 사람은 따라가지 않고 어른께 알려요.' },
    { lv: [1, 2], q: '자전거를 탈 때 꼭 써야 하는 것은?', a: '안전모(헬멧)', w: ['선글라스', '모자', '목도리'], why: '넘어질 때 머리를 지켜 줘요.' },
    // 건강·생활
    { lv: [0, 1], q: '밖에서 놀고 들어오면 가장 먼저 할 일은?', a: '손 씻기', w: ['과자 먹기', '텔레비전 보기', '바로 잠자기'], why: '손을 씻어 세균을 없애요.' },
    { lv: [0, 1], q: '이를 튼튼하게 하려면?', a: '밥 먹고 이를 닦는다', w: ['사탕을 많이 먹는다', '이를 닦지 않는다', '물을 안 마신다'], why: '먹은 뒤 3분 안에 이를 닦으면 좋아요.' },
    { lv: [1, 2], q: '기침할 때 바른 방법은?', a: '옷소매로 입을 가린다', w: ['손을 펴서 가린다', '친구 쪽을 보고 한다', '그냥 한다'], why: '옷소매로 가리면 침이 덜 퍼져요.' },
    // 가족·이웃·학교
    { lv: [0, 1], q: '아빠의 엄마는 나에게 누구일까요?', a: '할머니', w: ['이모', '고모', '언니'], why: '아빠·엄마의 엄마는 할머니예요.' },
    { lv: [1, 2], q: '아빠의 누나나 여동생을 부르는 말은?', a: '고모', w: ['이모', '숙모', '외숙모'], why: '아빠의 누나·여동생은 고모, 엄마의 언니·여동생은 이모예요.' },
    { lv: [1, 2], q: '책을 빌려 읽을 수 있는 곳은?', a: '도서관', w: ['소방서', '우체국', '병원'], why: '도서관에서 책을 빌려요. 편지는 우체국, 아프면 병원.' },
    { lv: [0, 1], q: '아플 때 가는 곳은?', a: '병원', w: ['문구점', '은행', '경찰서'], why: '아플 때는 병원에 가요.' },
    { lv: [1, 2], q: '우리 마을을 지키고 길을 잃었을 때 도와주는 곳은?', a: '경찰서(파출소)', w: ['빵집', '세탁소', '미용실'], why: '경찰관은 마을을 지키고 도움이 필요한 사람을 도와요.' },
    // 우리나라
    { lv: [0, 2], q: '우리나라의 국기는?', a: '태극기', w: ['성조기', '일장기', '오성홍기'], why: '태극기는 흰 바탕에 태극과 건곤감리 4괘가 있어요.' },
    { lv: [1, 2], q: '우리나라의 꽃(나라꽃)은?', a: '무궁화', w: ['장미', '벚꽃', '튤립'], why: '무궁화는 우리나라의 꽃이에요.' },
    { lv: [1, 2], q: '우리나라의 수도는?', a: '서울', w: ['부산', '대전', '제주'], why: '서울이 수도예요.' },
    { lv: [1, 3], q: '한글을 만든 임금님은?', a: '세종대왕', w: ['이순신', '단군', '광개토대왕'], why: '세종대왕이 훈민정음(한글)을 만들었어요. 이순신은 장군이에요.' },
    { lv: [1, 2], q: '설날에 먹는 음식은?', a: '떡국', w: ['송편', '팥죽', '삼계탕'], why: '설날 떡국, 추석 송편, 동지 팥죽이에요.' },
    { lv: [1, 2], q: '추석에 빚어 먹는 떡은?', a: '송편', w: ['떡국떡', '가래떡', '인절미'], why: '추석에는 송편을 빚어요.' },
    // 자연·동물·식물
    { lv: [0, 1], q: '알을 낳는 동물은?', a: '닭', w: ['강아지', '고양이', '소'], why: '닭·새·거북은 알을 낳아요.' },
    { lv: [0, 1], q: '물속에서 아가미로 숨 쉬는 동물은?', a: '물고기', w: ['고래', '강아지', '토끼'], why: '물고기는 아가미로 숨 쉬어요. 고래는 물 위로 올라와 숨 쉬어요.' },
    { lv: [1, 2], q: '씨앗이 자라는 데 꼭 필요한 것은?', a: '물', w: ['사탕', '모래만', '전기'], why: '씨앗은 물과 알맞은 온도가 있어야 싹이 터요.' },
    { lv: [1, 2], q: '올챙이가 자라면 무엇이 될까?', a: '개구리', w: ['물고기', '나비', '거북'], why: '올챙이 → 개구리. 애벌레 → 나비예요.' },
    { lv: [2, 3], q: '물을 얼리면 무엇이 될까?', a: '얼음', w: ['수증기', '구름', '소금'], why: '물이 얼면 얼음(고체), 끓이면 수증기(기체)가 돼요.' },
    { lv: [2, 3], q: '자석에 붙는 물체는?', a: '철로 된 클립', w: ['나무젓가락', '플라스틱 자', '고무지우개'], why: '자석은 철로 된 물체를 끌어당겨요.' },
    { lv: [2, 3], q: '지도에서 방위표가 없을 때 보통 위쪽은 어느 방향일까?', a: '북쪽', w: ['남쪽', '동쪽', '서쪽'], why: '지도는 보통 위쪽이 북쪽이에요.' },
    { lv: [2, 3], q: '해가 뜨는 쪽은?', a: '동쪽', w: ['서쪽', '남쪽', '북쪽'], why: '해는 동쪽에서 떠서 서쪽으로 져요.' },
    { lv: [3, 3], q: '식물이 햇빛을 받아 양분을 만드는 일은?', a: '광합성', w: ['증발', '호흡만', '소화'], why: '잎에서 햇빛, 물, 이산화 탄소로 양분을 만들어요.' },
    { lv: [3, 3], q: '달의 모양이 날마다 바뀌어 보이는 까닭은?', a: '달이 지구 둘레를 돌며 햇빛 받는 부분이 다르게 보여서', w: ['달이 스스로 작아져서', '구름이 달을 가려서', '달이 빛을 만들었다 껐다 해서'], why: '달은 스스로 빛나지 않고 햇빛을 반사해요.' },
    { lv: [3, 3], q: '우리나라에서 가장 높은 산은?', a: '한라산', w: ['설악산', '지리산', '북한산'], why: '남한에서는 제주도 한라산(1,947m)이 가장 높아요. 한반도 전체로는 백두산이에요.' },
    { lv: [3, 3], q: '물이 끓어 기체가 되는 것을 무엇이라고 할까?', a: '끓음(기화)', w: ['응결', '응고', '용해'], why: '물이 끓어 수증기가 되는 것은 끓음, 수증기가 물이 되는 것은 응결이에요.' },
    { lv: [3, 3], q: '우리나라 최초의 금속 활자 인쇄본으로 알려진 책은?', a: '직지심체요절', w: ['훈민정음', '동의보감', '난중일기'], why: '「직지」는 현재 남아 있는 가장 오래된 금속 활자 인쇄본이에요.' },
    { lv: [3, 3], q: '지구가 스스로 한 바퀴 도는 데 걸리는 시간은?', a: '하루', w: ['한 달', '일 년', '일주일'], why: '자전은 하루, 태양 둘레를 도는 공전은 일 년이에요.' },
    { lv: [3, 3], q: '법을 만드는 일을 하는 곳은?', a: '국회', w: ['법원', '정부', '경찰청'], why: '국회는 법을 만들고, 정부는 나라 살림을 하고, 법원은 재판을 해요.' },
    { lv: [3, 3], q: '사람의 몸에서 피를 온몸으로 보내는 기관은?', a: '심장', w: ['위', '폐', '간'], why: '심장이 펌프처럼 피를 보내요. 폐는 숨쉬기를 맡아요.' },
    // 즐거운 생활
    { lv: [0, 1], q: '세 가지 색을 섞어 만들 때, 노랑과 파랑을 섞으면?', a: '초록', w: ['빨강', '보라', '주황'], why: '노랑+파랑=초록, 빨강+파랑=보라, 빨강+노랑=주황.' },
    { lv: [1, 2], q: '친구와 다퉜을 때 바른 행동은?', a: '내 마음을 말하고 사과한다', w: ['말을 안 한다', '같이 싸운다', '다른 친구에게 흉본다'], why: '서로 마음을 이야기하고 사과하면 다시 친해질 수 있어요.' },
  ],
  // en:end
};
// 수학: 수준별 자동 생성. [문제, 정답, 설명, 오답 후보 함수]
RTS.LEARN_MATH = {
  0: [
    r => { const a = r(1, 5), b = r(1, 4); return [`${a} + ${b} = ?`, a + b, `${a}에 ${b}를 더하면 ${a + b}`]; },
    r => { const a = r(4, 9), b = r(1, a - 1); return [`${a} − ${b} = ?`, a - b, `${a}에서 ${b}를 빼면 ${a - b}`]; },
    r => { const n = r(3, 9); return [`별은 모두 몇 개일까요? ${'★'.repeat(n)}`, n, `하나씩 세면 ${n}개`]; },
    r => { const a = r(1, 18); return [`${a} 다음 수는?`, a + 1, `${a} 바로 다음은 ${a + 1}`]; },
    r => { const a = r(2, 9), b = r(1, 10 - a); return [`사과 ${a}개와 귤 ${b}개, 모두 몇 개?`, a + b, `${a} + ${b} = ${a + b}`]; },
    r => { const t = r(2, 10); return [`10을 ${t}와 몇으로 가를 수 있을까요?`, 10 - t, `${t} + ${10 - t} = 10`]; },
  ],
  1: [
    r => { const a = r(12, 59), b = r(11, 39); return [`${a} + ${b} = ?`, a + b, `일의 자리부터 더해요: ${a} + ${b} = ${a + b}`]; },
    r => { const a = r(30, 99), b = r(11, a - 10); return [`${a} − ${b} = ?`, a - b, `${a} − ${b} = ${a - b}`]; },
    r => { const a = r(2, 5), b = r(2, 9); return [`${a} × ${b} = ?`, a * b, `${a}단: ${a} × ${b} = ${a * b}`]; },
    r => { const a = r(2, 9), b = r(0, 9); return [`10이 ${a}개, 1이 ${b}개인 수는?`, a * 10 + b, `10이 ${a}개면 ${a * 10}, 1이 ${b}개 더해서 ${a * 10 + b}`]; },
    r => { const n = r(3, 6), k = r(2, 5); return [`한 봉지에 사탕이 ${k}개씩, ${n}봉지면 모두 몇 개?`, n * k, `${k} × ${n} = ${n * k}`]; },
    r => { const h = r(1, 12); return [`짧은바늘이 ${h}, 긴바늘이 12를 가리키면 몇 시?`, h, `긴바늘이 12면 정각, 짧은바늘이 가리키는 ${h}시`, { fmt: v => v + '시', ok: v => v >= 1 && v <= 12 }]; },
  ],
  2: [
    r => { const a = r(120, 499), b = r(105, 399); return [`${a} + ${b} = ?`, a + b, `${a} + ${b} = ${a + b}`]; },
    r => { const a = r(300, 900), b = r(110, a - 50); return [`${a} − ${b} = ?`, a - b, `${a} − ${b} = ${a - b}`]; },
    r => { const a = r(6, 9), b = r(3, 9); return [`${a} × ${b} = ?`, a * b, `${a}단: ${a} × ${b} = ${a * b}`]; },
    r => { const n = r(2, 9), q = r(2, 9); return [`${n * q} ÷ ${n} = ?`, q, `${n} × ${q} = ${n * q}이니까 ${q}`]; },
    r => { const m = r(1, 5), c = r(1, 9) * 10; return [`${m}m ${c}cm는 몇 cm?`, m * 100 + c, `1m = 100cm, ${m * 100} + ${c} = ${m * 100 + c}`]; },
    r => { const a = r(12, 30), b = r(3, 6); return [`${a} × ${b} = ?`, a * b, `${a} × ${b} = ${a * b}`]; },
  ],
  3: [
    r => { const a = r(10, 40), b = r(3, 9), c = r(2, 9); return [`${a} + ${b} × ${c} = ?`, a + b * c, `곱셈 먼저: ${b} × ${c} = ${b * c}, ${a} + ${b * c} = ${a + b * c}`]; },
    r => { const n = [2, 3, 4, 5, 6, 8, 10][r(0, 6)], k = r(1, n - 1), m = r(2, 12); return [`${n * m}의 ${k}/${n}은?`, k * m, `${n * m} ÷ ${n} × ${k} = ${k * m}`]; },
    r => { const a = r(11, 99), b = r(11, 99), f = v => (v / 10).toFixed(1); return [`${f(a)} + ${f(b)} = ?`, a + b, `소수점을 맞춰 더해요: ${f(a)} + ${f(b)} = ${f(a + b)}`, { fmt: f }]; },
    r => { const a = [12, 18, 24, 30, 36][r(0, 4)], b = [8, 12, 16, 20][r(0, 3)], g = (x, y) => (y ? g(y, x % y) : x); return [`${a}와 ${b}의 최대공약수는?`, g(a, b), `둘 다 나누는 가장 큰 수는 ${g(a, b)}`]; },
    r => { const s = r(3, 12); return [`한 변이 ${s}cm인 정사각형의 넓이는 몇 cm²?`, s * s, `${s} × ${s} = ${s * s}`]; },
    r => { const d = r(2, 6), t = r(2, 5), v = d * 10; return [`한 시간에 ${v}km 가는 차가 ${t}시간 가면 몇 km?`, v * t, `${v} × ${t} = ${v * t}`]; },
  ],
};
// ── 학습 난이도 단계 ── 설정한 학습 수준(학년)은 그대로 두고, 그 안에서 캠페인 진행과 미션 난이도에 따라 어려워진다.
// 단계 s는 -1(쉽게) ~ 0(기본) ~ 1(어렵게).
//   수학: 수 범위 안에서 큰 수 쪽으로(s<0이면 작은 수 쪽으로) 치우쳐 고른다. s가 up을 넘으면 한 수준 위 문제가, -down 아래면 한 수준 아래 문제가 섞인다.
//   국어·통합교과: s>0이면 그 수준에서 새로 나오는 문항(lv[0]이 그 수준), s<0이면 아래 수준부터 이어지는 문항을 더 자주 고른다.
RTS.LEARN_STEP = {
  start: -.5, span: 1.3,                         // 캠페인 첫 미션 -0.5 → 마지막 미션 +0.8 (보통 기준)
  levels: { easy: -.3, normal: 0, hard: .3 },    // 미션 난이도 쉬움·보통·어려움
  up: .3, down: .3, mix: .5,                     // 위·아래 수준이 섞이는 확률 = (|s| - 문턱) × mix → s = ±1에서 35%
  names: [[-.5, '쉽게'], [-.15, '조금 쉽게'], [.2, '기본'], [.55, '조금 어렵게'], [9, '어렵게']],
};
// 캠페인 미션 M과 난이도(easy·normal·hard)의 학습 단계. 진행 순서: 1인 5장 → 2인 5장 → 히든 미션 → 히든 캠페인 3장
RTS.learnStep = function (M, level) { const S = RTS.LEARN_STEP; if (!M) return 0; if (M.daily) return M.eased ? .1 : .2 + .1 * (level === 'hard' ? 3 : M.chal || 0); // 오늘의 작전: 난이도만큼
  const g = RTS.campGroup(M.group), order = ['solo', 'duo', 'hidden', 'deep'], base = { solo: 0, duo: 5, hidden: 10, deep: 11 }, last = 13;
  const pos = g ? (base[g.kind] || 0) + Math.max(0, RTS.campIndex(M.id)) : 0, k = order.includes(g && g.kind) ? pos / last : g && g.s3 ? .7 + .06 * Math.max(0, RTS.campIndex(M.id)) : 0; // 시즌 3은 시즌 1 2인 캠페인 즈음부터
  return Math.max(-1, Math.min(1, S.start + S.span * k + (S.levels[level] || 0))); };
RTS.learnStepName = s => RTS.LEARN_STEP.names.find(x => s < x[0])[1];
// 단계만큼 치우친 정수 뽑기: s>0이면 범위의 위쪽, s<0이면 아래쪽으로(최대 범위의 절반만큼)
RTS.learnRi = (R, s) => (a, b) => { let u = R(); const k = Math.max(-1, Math.min(1, s || 0)) * .5; u = k >= 0 ? k + u * (1 - k) : u * (1 + k); return a + Math.min(b - a, Math.floor(u * (b - a + 1))); };
// 문제 고르기 비율(2026-12-16 개편): 수학 중 사고형 문장제(word), 국어·통합교과 중 긴 지문 세트(set), 틀린 문제 복습(review),
//   최근 낸 문장제 틀은 이만큼 건너뛴다(recentWord). 문항·세트는 opt.seen(최근 출제 열쇠, 오래된 것부터)에 있으면 피한다.
RTS.LEARN_MIX = { word: .6, set: .35, review: .25, recentWord: 6 };
// opt: noPassage(지문 빼기), passage(그 확률로 지문 문항·세트), calcOnly(수학은 계산 문제만), seen(최근 출제 열쇠), review(복습할 열쇠), input(문장제를 숫자판으로 낼 확률), word·set(비율 덮어쓰기)
// 돌려주는 값: { subject, name, q, passage?, choices, ans, why, key, kind?('calc'|'word'|'item'|'set'), num?·unit?·input?(숫자 답), parts?(지문 세트: 문제 여럿, 첫 문제가 겉 값) }
RTS.learnQuestion = function (subject, level, rnd, step, opt) { opt = opt || {};
  const R = rnd || Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), S = RTS.LEARN_STEP, st = Math.max(-1, Math.min(1, step || 0)), MX = RTS.LEARN_MIX;
  let lv = Math.max(0, Math.min(3, level | 0)); // 한 수준 위·아래 문제 섞기
  if (st > S.up && lv < 3 && R() < (st - S.up) * S.mix) lv++; else if (st < -S.down && lv > 0 && R() < (-st - S.down) * S.mix) lv--;
  const mixW = [['math', .35], ['ko', .25], ['life', .2], ['mind', .2]].filter(x => RTS.LEARN_BANK[x[0]] || x[0] === 'math'); // 'mix' = 마음(인성) 문항까지 섞기(growth.js)
  const pickMix = () => { let u = R() * mixW.reduce((a, x) => a + x[1], 0); for (const x of mixW) { if ((u -= x[1]) < 0) return x[0]; } return 'math'; };
  const sub = subject === 'mix' ? pickMix() : subject === 'any' || !RTS.LEARN_SUBJECTS[subject] ? ['math', 'ko', 'life'][ri(0, 2)] : subject;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pk = a => a[Math.floor(R() * a.length)];
  const seen = opt.seen || [], seenSet = new Set(seen), recentW = new Set(seen.slice(-MX.recentWord));
  const fresh = (pool, key) => { const f = pool.filter(x => !seenSet.has(key(x))); return f.length ? f : pool; };
  const revKeys = R() < MX.review ? (opt.review || []) : [];
  const name = RTS.LEARN_SUBJECTS[sub];
  // 수 답 → 보기 4개: 흔한 오답(trap) 먼저, 모자라면 가까운 수
  const numChoices = (ans, traps, fmt, ok) => { const wrong = new Set(); for (const v of shuffle((traps || []).slice())) { if (Number.isInteger(v) && ok(v) && v !== ans) wrong.add(v); if (wrong.size >= 2) break; }
    for (const d of shuffle([1, 2, 10, -1, -2, -10, 3, 5, -3, 20, -4, 4])) { if (wrong.size >= 3) break; const v = ans + d; if (ok(v) && v !== ans) wrong.add(v); }
    const choices = shuffle([ans, ...wrong].map(fmt)); return { choices, ans: choices.indexOf(fmt(ans)) }; };
  const itemChoices = (a, w) => { const choices = shuffle([a, ...shuffle(w.slice()).slice(0, 3)]); return { choices, ans: choices.indexOf(a) }; };
  if (sub === 'math') { const words = RTS.LEARN_WORD && RTS.LEARN_WORD[lv];
    const revW = words ? revKeys.filter(k => k.startsWith(`w${lv}:`)).map(k => words.find(g => `w${lv}:${g.id}` === k)).filter(Boolean) : [];
    if (words && !opt.calcOnly && (revW.length || R() < (opt.word === undefined ? MX.word : opt.word))) {
      let cands = words.filter(g => !recentW.has(`w${lv}:${g.id}`)); if (!cands.length) cands = words; const g = revW.length ? pk(revW) : pk(cands);
      const o = g.f(RTS.learnRi(R, st), pk), key = `w${lv}:${g.id}`;
      if (typeof o.a === 'number') { const u = o.unit || '', c = numChoices(o.a, o.trap, v => v + u, v => v > 0);
        return { subject: sub, lv, name, q: o.q, choices: c.choices, ans: c.ans, why: o.why, key, kind: 'word', num: o.a, unit: u, input: R() < (opt.input || 0) }; }
      const c = itemChoices(o.a, o.w); return { subject: sub, lv, name, q: o.q, choices: c.choices, ans: c.ans, why: o.why, key, kind: 'word' }; }
    const gens = RTS.LEARN_MATH[lv], gi = ri(0, gens.length - 1), [q, ans, why, o] = gens[gi](RTS.learnRi(R, st)), fmt = (o && o.fmt) || String, ok = (o && o.ok) || (v => v >= 0);
    const c = numChoices(ans, [], fmt, ok);
    return { subject: sub, lv, name, q, choices: c.choices, ans: c.ans, why, key: `m${lv}:${gi}`, kind: 'calc' }; }
  // 긴 지문 세트(국어·통합교과): 지문 하나에 문제 여럿
  const sets = RTS.LEARN_SETS && !opt.noPassage ? RTS.LEARN_SETS.filter(x => x.sub === sub && lv >= x.lv[0] && lv <= x.lv[1]) : [];
  const revS = sets.filter(x => revKeys.includes('set:' + x.id));
  if (sets.length && (revS.length || R() < (opt.passage ? opt.passage * .7 : opt.set === undefined ? MX.set : opt.set))) {
    const T = revS.length ? pk(revS) : pk(fresh(sets, x => 'set:' + x.id));
    const parts = T.qs.map(x => { const c = itemChoices(x.a, x.w); return { subject: sub, lv, name, q: x.q, passage: T.passage, choices: c.choices, ans: c.ans, why: x.why, kind: 'set' }; });
    return Object.assign({}, parts[0], { parts, key: 'set:' + T.id, title: T.title }); }
  // 국어·통합교과·마음 문항: 수준에 맞는 문항. 없으면 가까운 수준
  const bank = RTS.LEARN_BANK[sub], kOf = x => `${sub}:${bank.indexOf(x)}`; let pool = bank.filter(x => lv >= x.lv[0] && lv <= x.lv[1]); if (!pool.length) pool = bank;
  if (st && R() < Math.abs(st)) { const part = pool.filter(x => st > 0 ? x.lv[0] >= lv : x.lv[0] < lv); if (part.length) pool = part; } // 단계에 맞춰 새 문항 / 이어지는 문항
  if (opt.noPassage) { const np = pool.filter(x => !x.passage); if (np.length) pool = np; } else if (opt.passage && R() < opt.passage) { const ps = bank.filter(x => x.passage && lv >= x.lv[0] && lv <= x.lv[1]); if (ps.length) pool = ps; }
  const revI = pool.filter(x => revKeys.includes(kOf(x)));
  const it = revI.length ? pk(revI) : pk(fresh(pool, kOf)), c = itemChoices(it.a, it.w);
  return { subject: sub, lv, name, q: it.q, passage: it.passage, choices: c.choices, ans: c.ans, why: it.why, key: kOf(it), kind: 'item' };
};
// 미션별 학습 관문 위치: 'before'(출발 전, 통과해야 목표가 보이고 출발할 수 있다) 또는 'after'(성공한 뒤, 통과해야 다음 미션이 열린다).
// 미션 데이터의 learn이 있으면 그 값, 없으면 묶음 안 순서로 번갈아(1장 전, 2장 후, 3장 전…). 둘이 하기에서는 늘 'before'(대기실에서 두 사람 모두)
RTS.learnGate = M => M.learn || (RTS.campIndex(M.id) % 2 === 0 ? 'before' : 'after');

// ── 학습 성취도(2026-12-26) ── 기록 p.learnLog = { 'yyyy-mm-dd': { '수준:과목': [맞힌 수, 푼 수] } }(60일). 수준은 실제로 낸 문제의 수준이라 섞여 나온 위·아래 수준도 따로 센다.
RTS.LEARN_AGES = ['만 5~6세', '만 6~8세', '만 8~10세', '만 10~12세'];
RTS.LEARN_GRADES = [[.9, 'S', '아주 잘함'], [.8, 'A', '잘함'], [.65, 'B', '보통'], [.5, 'C', '연습 필요'], [0, 'D', '많이 어려워함']];
RTS.LEARN_MIN = 10; // 이보다 적게 풀었으면 등급·수준을 매기지 않는다
RTS.learnGrade = (ok, n) => { if (n < RTS.LEARN_MIN) return null; const g = RTS.LEARN_GRADES.find(x => ok / n >= x[0]); return { id: g[1], name: g[2] }; };
RTS.learnLogAdd = function (p, day, lv, sub, good, setLv) { const L = p.learnLog = p.learnLog || {}, d = L[day] = L[day] || {}, k = lv + ':' + sub, c = d[k] = d[k] || [0, 0]; c[1]++; if (good) c[0]++; p.learnLv = setLv; const ks = Object.keys(L).sort(); while (ks.length > 60) delete L[ks.shift()]; return p; };
// 최근 30일 분석. o = { log, stat(예전 과목별 누적), lv(설정 수준) }, day = 오늘 'yyyy-mm-dd'
//   level: 10문제 이상 풀고 70% 넘게 맞힌 가장 높은 수준. 없으면 충분히 푼 가장 낮은 수준(low: true = 아직 그 수준도 어려움)
RTS.learnReport = function (o, day) { o = o || {}; const ago = n => new Date(Date.parse(day + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10), from = ago(29), wk = ago(6), wk0 = ago(13);
  const Z = () => ({ ok: 0, n: 0 }), all = Z(), today = Z(), w1 = Z(), w0 = Z(), subs = {}, lvs = [Z(), Z(), Z(), Z()], put = (x, c) => { x.ok += c[0]; x.n += c[1]; };
  for (const [d, m] of Object.entries(o.log || {})) { if (d < from || d > day) continue;
    for (const [k, c0] of Object.entries(m || {})) { const [l, s] = k.split(':'), n = Math.max(0, +(c0 && c0[1]) || 0), c = [Math.max(0, Math.min(n, +(c0 && c0[0]) || 0)), n]; if (!lvs[l] || !RTS.LEARN_SUBJECTS[s]) continue; put(all, c); if (s !== 'mind') put(lvs[l], c); /* 마음(인성) 문항은 학년 수준에 넣지 않는다 */ put(subs[s] = subs[s] || Z(), c); if (d === day) put(today, c); if (d >= wk) put(w1, c); else if (d >= wk0) put(w0, c); } }
  const M = RTS.LEARN_MIN, rate = x => x.n ? x.ok / x.n : 0, full = lvs.map((x, i) => i).filter(i => lvs[i].n >= M), good = full.filter(i => rate(lvs[i]) >= .7), level = good.length ? good[good.length - 1] : full.length ? full[0] : null, set = Number.isInteger(o.lv) && o.lv >= 0 && o.lv <= 3 ? o.lv : null, S = set === null ? null : lvs[set];
  const total = Z(); for (const x of Object.values(o.stat || {})) if (x) put(total, [+x.ok || 0, +x.n || 0]);
  return { all, today, week: w1, total, subs, lvs, set, level, low: level !== null && !good.length, grade: RTS.learnGrade(all.ok, all.n), trend: w1.n >= M && w0.n >= M ? Math.round((rate(w1) - rate(w0)) * 100) : null,
    advice: S && S.n >= 20 && rate(S) >= .85 && set < 3 ? 'up' : S && S.n >= 20 && rate(S) < .5 && set > 0 ? 'down' : '' }; };
