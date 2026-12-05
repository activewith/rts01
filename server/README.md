# 성능 보고서 서버 설치(한 번만)

게임의 **보고서 올리기**가 보낸 보고서를 이 저장소 `perf-reports` 가지에 파일로 남기는 작은 서버다. Cloudflare Workers 무료 요금제(하루 요청 10만 건)로 충분하다.

## 1. GitHub 토큰 만들기
1. github.com → 오른쪽 위 프로필 → Settings → 맨 아래 Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. 이름 `rts01-report`, 만료 1년(또는 원하는 기간).
3. Repository access: **Only select repositories** → `activewith/rts01`.
4. Permissions → Repository permissions → **Contents: Read and write** (나머지는 그대로).
5. 만들고 나온 `github_pat_…` 값을 복사해 둔다(다시 볼 수 없다).

## 2. Cloudflare Worker 만들기
1. dash.cloudflare.com 가입·로그인 → Workers & Pages → **Create** → Worker → 이름 `rts01-report` → Deploy.
2. **Edit code** → 기존 내용을 지우고 `server/report-worker.js` 내용을 통째로 붙여 넣기 → Deploy.
3. Worker 화면 → Settings → **Variables and Secrets** → Add → 종류 **Secret**, 이름 `GH_TOKEN`, 값 = 1에서 복사한 토큰 → Deploy.
4. Worker 주소(예: `https://rts01-report.아이디.workers.dev`)를 복사한다. 브라우저로 열어 `"ok":true`가 보이면 정상.

## 3. 게임에 주소 넣기
`src/ui/app.js`의 `const REPORT_URL = '';`에 2-4의 주소를 넣고 `node build.js` → 배포. (Claude에게 주소를 알려 주면 대신 한다.)

## 참고
- 토큰은 Worker 비밀값에만 있다. 게임 코드(공개)에는 Worker 주소만 들어간다.
- 누군가 주소를 알아내 엉터리 보고서를 보내면 `perf-reports` 가지에 쓰레기 파일이 생길 수 있다(main·게임에는 영향 없음). 서버가 허용 주소·크기·형식·IP당 20초 간격으로 거르지만 완전히 막지는 못한다. 문제가 되면 Worker를 지우거나 토큰을 폐기하면 끝난다.
- 토큰 만료일이 지나면 올리기가 `GitHub 401` 오류로 실패한다(게임은 보고서를 대신 복사한다). 새 토큰을 만들어 `GH_TOKEN`만 바꾸면 된다.
