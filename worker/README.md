# rts01-sync (온라인 프로필 저장 서버)

Cloudflare Workers + D1. 게임은 `src/ui/sync.js`의 `RTS.SYNC_URL`로 이 Worker를 부른다.

## 대시보드로 배포
1. Cloudflare 대시보드 → **Storage & Databases → D1** → **Create** → 이름 `rts01-sync`.
2. **Workers & Pages → Create → Worker** → 이름 `rts01-sync` → **Deploy**(기본 코드 그대로).
3. 만든 Worker → **Edit code** → `rts01-sync.js` 전체를 붙여 넣고 **Deploy**.
4. Worker → **Settings → Bindings → Add → D1 database** → 변수 이름 **`DB`**, 데이터베이스 `rts01-sync` → 저장.
5. 브라우저로 `https://rts01-sync.<계정 하위 주소>.workers.dev/v1` 을 열어 `{"ok":true,"app":"rts01-sync","v":1}` 이 보이면 된다.
6. 이 주소를 `src/ui/sync.js`의 `RTS.SYNC_URL`에 넣고 다시 빌드·배포한다.

표는 첫 요청 때 Worker가 만든다. biddon Worker와 같은 계정을 써도 서로의 DB에 접근하지 않는다(바인딩한 DB만 보인다). 무료 한도는 계정 전체 기준이다.

## 다시 배포(코드가 바뀌었을 때, 예: 2026-12 백업 기능)
1. Cloudflare 대시보드 → **Workers & Pages** → `rts01-sync` → **Edit code**.
2. 저장소의 `worker/rts01-sync.js` 전체로 바꿔 붙여 넣고 **Deploy**. D1 바인딩(`DB`)은 그대로 둔다.
3. 브라우저로 `…workers.dev/v1`을 열어 `"v":2`가 보이면 새 코드다. 백업 표(`bak`)는 첫 요청 때 스스로 만든다. 기존 기록은 그대로다.

## 서비스 중단·재개·관리자 암호(2026-12, v3) — 게임 배포 전에 먼저
1. **Edit code**에 새 `worker/rts01-sync.js` 전체를 붙여 넣고 **Deploy**. 표(`svc`, `seen`)는 첫 요청 때 만든다.
2. Worker → **Settings → Variables and Secrets → Add** → 종류 **Secret**, 이름 **`ADMIN_PW`**, 값 = 개발자 모드·관리자 암호 → **Deploy**. 암호를 바꿀 때도 여기서 바꾼다(게임 재배포 필요 없음).
3. 브라우저로 `…workers.dev/v1`을 열어 `"v":3,"admin":true`가 보이면 된다.
- Worker보다 게임을 먼저 배포하면: 서비스 중단은 동작하지 않고(막지 않음), 개발자 모드는 'Worker가 옛 버전' 오류로 켜지지 않는다. 이미 개발자 모드가 켜진 기기는 그대로 켜져 있다.

## 원격 보호자(2026-12, v4)
- 코드만 다시 붙여 넣고 Deploy. `ADMIN_PW`·D1 바인딩은 그대로. 표 `req`·`cmd`와 `seen.st` 칸은 첫 요청 때 만든다.
- `…workers.dev/v1`에서 `"v":4`를 확인한 뒤 게임을 배포한다(옛 Worker면 원격 요청이 '서버가 지원하지 않음'으로 실패한다).

## 접속 통계(2026-12, v5)
- 코드만 다시 붙여 넣고 Deploy. `ADMIN_PW`·D1 바인딩은 그대로. `seen.np` 칸(기기의 프로필 수)은 첫 요청 때 만든다.
- `…workers.dev/v1`에서 `"v":5`를 확인한다. `/v1/status` 답에 `stats: { on, visits, profiles }`가 붙는다 — 지금 접속(200초 안에 상태를 물은 기기 수) · 누적 접속(게임이 앱을 연 뒤 처음 닿을 때 보내는 `visit` 수, `svc` 표 `visits`) · 전체 프로필(기기마다 마지막으로 알려 준 프로필 수의 합, 표 `prof`).
- 옛 Worker(v4)면 `stats`가 없어서 게임은 모서리 표시를 띄우지 않는다(다른 기능은 그대로).
- 누적은 D1(`svc.visits`, `prof`)에 쌓이므로 Worker 코드를 다시 배포하거나 게임 버전이 바뀌어도 초기화되지 않는다. 두 값을 지우는 코드는 없다(기기 목록 `seen`의 60일 정리와도 무관).

## 부모님 암호(2026-12, v6)
- 코드만 다시 붙여 넣고 Deploy. `ADMIN_PW`·D1 바인딩은 그대로, 새 표 없음(svc 표에 `parentPw` 한 줄).
- `…workers.dev/v1`에서 `"v":6`을 확인한 뒤 게임을 배포한다. 게임 첫 화면 개발자 모드 → **🔑 부모님 암호**에서 암호를 정한다(관리자 암호 필요). 정하기 전·옛 Worker면 놀이 횟수 확인은 보호자 확인 문제로 한다.

## 성능 기록 자동 전송(2026-12, v7)
- 코드만 다시 배포. `ADMIN_PW`·D1 바인딩은 그대로. 표 `perf`는 첫 요청 때 만든다.
- `…workers.dev/v1`에서 `"v":7`을 확인한 뒤 게임을 배포한다. 옛 Worker(v6)면 게임은 기록을 보내지 않는다.

## 아이·부모 지정(2026-12, v8)
- 코드만 다시 배포. `ADMIN_PW`·D1 바인딩은 그대로. 표 `pf`(기기의 프로필 목록)·`play`(아이 계정의 오늘 놀이 기록)는 첫 요청 때 만들고, 지정은 `svc` 표 `roles` 한 줄이다.
- `…workers.dev/v1`에서 `"v":8`을 확인한 뒤 게임을 배포한다. 옛 Worker면 모든 기기가 '지정 안 함'으로 동작한다.

## 아이디 방식(2026-12-25, v9)
- 코드만 다시 배포. `ADMIN_PW`·D1 바인딩은 그대로. 표 `ses`·`kdev`와 `acct`의 칸 `role`·`cfg`는 첫 요청 때 더해진다(기존 줄은 바뀌지 않음).
- `…workers.dev/v1`에서 `"v":9`를 확인한 뒤 게임을 배포한다. 배포해도 꺼진 상태(`svc.idm` 없음)라 v8과 같게 동작하고, 옛 게임 화면도 그대로 된다.
