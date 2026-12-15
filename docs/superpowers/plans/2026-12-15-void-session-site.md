# VOID 세션 페이지 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** CoC 시나리오 VOID의 공개 개요 탭과, PL이 가능 일정을 체크해 실시간 집계되는 일정 탭을 가진 정적 웹페이지.

**Architecture:** 빌드 없는 정적 사이트(ES 모듈). 집계 로직은 순수 함수 모듈로 분리해 node로 테스트하고, Firestore 접근은 `store.js` 한 곳에 가둔다. UI(`app.js`)는 둘을 조립한다.

**Tech Stack:** HTML/CSS/JS, Firebase Web SDK(CDN, Firestore), `node --test`, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-15-void-session-site-design.md`

## Global Constraints

- 위치는 `/home/user/void-coc-session`. `/home/user/jagyeok-insight`는 절대 수정하지 않는다.
- 프레임워크/번들러 없음. Firebase는 CDN 모듈 import.
- 저장소가 공개일 수 있으므로 비밀 값 금지(Firebase 웹 설정값은 공개 전제, 보안은 Firestore 규칙).
- 색상: 배경 노랑 `#ebe400`, 포인트 주황 `#f4561c`, 빌딩 청회색 `#3a6178`, 짙은 남색 `#12384f`.
- 개요 탭에 스포일러 금지. 내용은 자리표시 문구로 두고 GM이 `index.html`에서 채운다.
- 모바일(폭 360px)에서 격자가 가로 스크롤로 사용 가능해야 한다.

## Review Focus

- 닉네임이 빈 문자열/공백만이면 저장 거부.
- 같은 닉네임으로 다시 저장하면 새 문서가 아니라 기존 응답을 덮어쓴다.
- 닉네임에 `<script>` 등 HTML이 있어도 화면에 문자열로만 표시(innerHTML 금지, textContent 사용).
- 응답이 0건일 때 "전원 가능"이 빈 목록이며 오류 없음.
- Firebase 설정 전(placeholder)에는 오류 대신 "설정 필요" 안내 표시.

---

### Task 1: 집계 로직 (순수 함수)

**Files:**
- Create: `js/schedule-logic.js`
- Test: `tests/schedule-logic.test.mjs`

**Interfaces:**
- Produces:
  - `buildSlots(dates: string[], hours: number[]): string[]` — 슬롯 키 `"YYYY-MM-DD@H"`를 날짜 우선, 시간 순으로 반환.
  - `tally(responses: {name: string, slots: string[]}[]): Map<string, string[]>` — 슬롯 키 → 가능한 닉네임 목록.
  - `allAvailable(responses, slotKeys: string[]): string[]` — 응답자 1명 이상이고 전원이 가능한 슬롯 키만 반환. 응답 0건이면 `[]`.
  - `normalizeName(raw: string): string` — trim, 연속 공백 1칸, 최대 20자. 빈 결과는 `""`.
  - `dateRange(start: string, end: string): string[]` — 양끝 포함 `YYYY-MM-DD` 배열(UTC 기준 계산으로 시간대 오차 없음).

- [ ] **Step 1: 실패하는 테스트 작성.** 위 5개 함수에 대해: `buildSlots(["2026-12-20"],[19,20])` → `["2026-12-20@19","2026-12-20@20"]`; `allAvailable([], keys)` → `[]`; 응답 2명 중 1명만 가능한 슬롯은 제외; `normalizeName("  a   b ")` → `"a b"`, `normalizeName("   ")` → `""`, 25자 입력 → 20자; `dateRange("2026-12-30","2027-01-02")` 길이 4.
- [ ] **Step 2: 실행해 실패 확인.** `node --test tests/` → import 오류/FAIL.
- [ ] **Step 3: `js/schedule-logic.js` 구현.** 위 시그니처대로 export. 외부 의존 없음.
- [ ] **Step 4: 통과 확인.** `node --test tests/` → 전부 PASS.
- [ ] **Step 5: Commit.** `git add js tests && git commit -m "feat: schedule tally logic"`

### Task 2: 페이지 골격, 스타일, 개요 탭

**Files:**
- Create: `index.html`, `css/style.css`, `assets/cover.jpg`, `js/tabs.js`
- 표지 이미지는 대화에 첨부된 `/root/.claude/uploads/8537eadc-a11b-58c8-82c4-a86d026b603c/e98f0932-image.jpg`를 `assets/cover.jpg`로 복사.

**Interfaces:**
- Produces: `js/tabs.js`의 `initTabs(): void` — `[data-tab]` 버튼 클릭 시 대응하는 `#tab-<name>` 섹션만 표시, URL 해시(`#overview`, `#schedule`) 동기화, 기본은 overview. `index.html`은 `<section id="tab-overview">`, `<section id="tab-schedule">`, 일정 컨테이너 `<div id="schedule-root">`와 `<script type="module" src="js/app.js">`를 가진다.

- [ ] **Step 1: `index.html` 작성.** 상단 커버 배너(`assets/cover.jpg`), 탭 버튼 2개(개요/일정). 개요 섹션에 자리표시 항목: 한 줄 소개, 세계관(안드로이드 형사가 존재하는 근미래), 룰/인원/예상 플레이 시간/주의 사항. 모든 자리표시에 `[GM이 작성]` 표기.
- [ ] **Step 2: `css/style.css`.** 위 색상 변수, 굵은 사선 느낌의 제목 폰트 스타일, 카드형 섹션, 모바일 우선 레이아웃.
- [ ] **Step 3: `js/tabs.js` 구현.**
- [ ] **Step 4: 검증.** Playwright(chromium, 폭 390)로 `file://`/로컬 서버 접속해 스크린샷, 탭 전환 동작과 콘솔 오류 0건 확인.
- [ ] **Step 5: Commit.** `git commit -m "feat: page shell and overview tab"`

### Task 3: Firestore 저장소 래퍼와 규칙

**Files:**
- Create: `js/config.js`, `js/store.js`, `firestore.rules`

**Interfaces:**
- `js/config.js` exports: `firebaseConfig`(placeholder 값 `"YOUR_API_KEY"` 등), `SESSION = { id: "void-main", dates: string[], hours: number[] }`(기본 hours `[13..23]`, dates는 `dateRange`로 오늘 기준 2주를 GM이 수정).
- Produces (`js/store.js`):
  - `isConfigured(): boolean` — `firebaseConfig.apiKey !== "YOUR_API_KEY"`.
  - `saveResponse(name: string, slots: string[]): Promise<void>` — 문서 `sessions/{SESSION.id}/responses/{normalizeName(name)}`에 `{name, slots, updatedAt}`를 set(덮어쓰기). 빈 이름이면 reject.
  - `subscribe(cb: (responses: {name, slots}[]) => void): () => void` — 실시간 구독, unsubscribe 반환.
  - `deleteResponse(name): Promise<void>`
- `firestore.rules`: `sessions/{sid}/responses/{rid}`에 read 허용, write는 `name`이 string 1~20자, `slots`가 list이고 크기 ≤ 400일 때만 허용. 그 외 경로 전부 거부.

- [ ] **Step 1: 규칙 파일과 config 작성.** 위 제약 그대로.
- [ ] **Step 2: `store.js` 구현.** Firebase CDN(`https://www.gstatic.com/firebasejs/<버전>/firebase-app.js`, `firebase-firestore.js`)을 지연 import해 미설정 상태에서도 모듈 로드가 실패하지 않게 한다. 문서 id는 `encodeURIComponent(normalizeName(name))`.
- [ ] **Step 3: 검증.** `node --check js/store.js`; 미설정 시 `isConfigured()`가 false인지 Playwright 콘솔 평가로 확인.
- [ ] **Step 4: Commit.** `git commit -m "feat: firestore store and rules"`

### Task 4: 일정 탭 UI

**Files:**
- Create: `js/app.js`, `js/schedule-ui.js`
- Modify: `css/style.css`

**Interfaces:**
- Consumes: `buildSlots, tally, allAvailable, normalizeName`(Task 1), `isConfigured, saveResponse, subscribe, deleteResponse`(Task 3), `SESSION`, `initTabs`(Task 2).
- Produces: `renderSchedule(root: HTMLElement): void` (`schedule-ui.js`) — 닉네임 입력, 날짜(행)×시간(열) 토글 격자, "저장" 버튼, 하단에 시간대별 가능 인원 히트맵(칸 안에 숫자, 농도는 인원 비율)과 "전원 가능 시간" 목록, 칸 선택/호버 시 가능한 닉네임 표시. 닉네임을 입력하면 기존 응답이 있을 때 격자에 불러온다.
- `app.js`: `initTabs()` 호출 후 `renderSchedule(#schedule-root)`. `isConfigured()`가 false면 일정 탭에 "Firebase 설정이 필요합니다(README 참고)" 안내만 표시하고 오류를 내지 않는다.

- [ ] **Step 1: 렌더/상호작용 구현.** 모든 사용자 텍스트는 `textContent`로만 삽입. 드래그로 여러 칸 연속 토글(pointer events) 지원.
- [ ] **Step 2: 검증(미설정 상태).** Playwright: 안내 문구 표시, 콘솔 오류 0건, 스크린샷(폭 390, DPR 2).
- [ ] **Step 3: 검증(가짜 저장소).** 테스트용 페이지/스텁으로 `subscribe`를 대체해 응답 3건을 주입, 히트맵 숫자와 전원 가능 목록이 Task 1 로직 결과와 일치하는지, 닉네임 `<img src=x onerror=alert(1)>`가 문자열로만 보이는지 확인.
- [ ] **Step 4: Commit.** `git commit -m "feat: schedule tab UI"`

### Task 5: README와 배포 가이드

**Files:**
- Create: `README.md`

- [ ] **Step 1: 작성.** Firebase 프로젝트 생성 → 웹 앱 등록 → `firebaseConfig`를 `js/config.js`에 붙여넣기 → Firestore 생성(프로덕션 모드) → `firestore.rules` 붙여넣기 → GM이 `SESSION.dates/hours` 수정 → GitHub Pages 켜기(Settings → Pages → main / root) → Firebase Authentication의 승인 도메인 불필요(익명 사용)임을 명시. 개요 탭 수정 위치 안내.
- [ ] **Step 2: 최종 검증.** `node --test tests/` PASS, 전체 파일 목록 확인, `git status` 클린.
- [ ] **Step 3: Commit.** `git commit -m "docs: setup and deploy guide"`
