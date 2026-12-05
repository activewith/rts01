# 광맥전선(rts01) 작업 메모

- 구조·규칙은 `README.md`. `src/`를 고친 뒤 `node build.js`로 `index.html`을 다시 만들고, `test/*.js`를 모두 돌린다.

## 성능 보고서 분석 → 게임 업데이트
태블릿(갤럭시탭 A7 Lite 등)에서 설정 → 성능 기록 → **보고서 올리기**를 누르면 `perf-reports` 가지에 파일이 쌓인다(`server/report-worker.js`).
"보고서 분석해서 업데이트해" 같은 요청을 받으면:
1. `git fetch origin perf-reports` → `git log --format='%h %ad %s' --date=iso origin/perf-reports -20`로 새 보고서를 찾는다. 파일 목록 `git ls-tree -r --name-only origin/perf-reports reports/`.
2. `git show origin/perf-reports:<경로>`로 읽는다. 글 보고서(권고 포함)와 원본 JSON(판별 계산·그리기·화면 정보·그 밖 시간의 중앙/상위 10%/상위 1%, 유닛 수 구간별 fps, 멈춤 분당 횟수, 기기·설정, 최근 오류, 연결 기록)이 들어 있다.
3. 보고서의 버전(`ver`)이 지금 `RTS.BUILD`와 같은지 확인한다. 다르면 이미 고친 문제일 수 있다.
4. 원인을 가린다: 계산(`sim`) → `src/engine/` 길 찾기·AI·공간 해시, 그리기(`draw`) → `src/ui/render.js`·그림 저장소, 화면 정보(`ui`) → HUD·미니맵, 그 밖(`other`) → 브라우저 칠하기·메모리(그리는 양·캔버스 크기·쓰레기 생성), 멈춤(`stallPerMin`) → 그림 새로 만들기·지형 굽기·큰 배열 생성.
5. 고친 뒤 헤드리스로 전후를 재고(README '성능 기록·권고'의 측정 방식), 무엇을 바꿨고 다음 보고서에서 어느 수치를 보면 되는지 정훈님께 알린다.
