# VOID — CoC 세션 페이지

공개 개요 탭과, PL들이 가능한 날짜/시간을 체크하는 일정 탭이 있는 정적 웹페이지입니다.
(다른 프로젝트와 완전히 분리된 독립 저장소입니다.)

## 1. 개요 탭 채우기
`index.html`에서 `[GM이 작성]`이라고 적힌 부분을 수정하세요. 스포일러는 넣지 마세요(저장소가 공개일 수 있습니다).

## 2. 일정 후보 정하기
`js/config.js`의 `SESSION`에서 날짜 범위(`dateRange("시작","끝")`)와 시간대(`hours`, 기본 0~23시 전체)를 수정합니다.

## 3. Firebase 설정 (무료, 약 5분)
1. https://console.firebase.google.com 에서 **프로젝트 추가** (Analytics는 꺼도 됩니다).
2. 프로젝트 개요 → **웹 앱(`</>`) 추가** → 나오는 `firebaseConfig` 값 중 `apiKey`, `authDomain`, `projectId`, `appId`를 `js/config.js`에 붙여넣기.
3. 왼쪽 메뉴 **빌드 → Firestore Database → 데이터베이스 만들기** (위치 가까운 곳, 프로덕션 모드).
4. Firestore의 **규칙** 탭에 `firestore.rules` 내용을 통째로 붙여넣고 **게시**.

> `apiKey` 등은 공개되어도 괜찮은 값입니다. 보안은 규칙 파일이 담당합니다.
> 로그인이 없으므로 링크를 아는 사람은 누구나 응답을 쓰고 지울 수 있습니다. 친구들끼리 쓰는 용도 기준이에요.
> 필요하면 Firebase 콘솔 → Firestore 데이터에서 `sessions/void-main/responses` 문서를 직접 지울 수 있습니다.

## 4. GitHub Pages 배포
저장소 Settings → Pages → Branch: `main` / `/ (root)` → Save. 나오는 주소를 PL에게 공유하세요.
(무료 계정은 Pages를 쓰려면 저장소가 공개여야 합니다.)

## 자료 공유 탭
PL 누구나 링크를 추가/삭제할 수 있습니다. 추가할 때 한 번만 미리보기를 가져와 Firestore에 저장합니다.
- 트위터(X) 링크: `api.fxtwitter.com`, 그 외 링크: `api.microlink.io` (무료 호출 제한 있음, 봇 차단 사이트는 미리보기 없이 추가됨)
- 링크 주소가 위 두 서비스에 전달되므로 비공개 링크는 올리지 마세요.
- `firestore.rules`가 바뀌었으니 업데이트 후 규칙을 다시 게시해야 합니다.

## 캐릭터 탭
HO1~4 칸마다 사진 2장(기본 스탠딩 / 나나곰)과 이름·성별·나이·키·성격 해시태그 3개를 PL이 직접 입력합니다.
- 사진은 올릴 때 브라우저에서 긴 변 800px 이하로 줄여(WebP, iOS 등 미지원 브라우저는 JPEG) Firestore에 함께 저장합니다. Firebase Storage는 유료 요금제가 필요해서 쓰지 않았습니다.
- 사진 1장은 약 380KB(문자 기준) 이하로 제한됩니다. 투명 배경은 WebP를 지원하는 브라우저에서만 유지됩니다(그 외는 흰 배경).
- `firestore.rules`가 바뀌었으니 업데이트 후 규칙을 다시 게시해야 합니다.

## 개발
```
npm test            # 집계 로직 테스트
python3 -m http.server 8000   # 로컬 확인
```
