import { dateRange } from "./schedule-logic.js";

// 1) Firebase 콘솔에서 웹 앱을 등록한 뒤 나오는 설정값으로 교체하세요. (README 참고)
//    이 값들은 공개되어도 괜찮습니다. 보안은 firestore.rules가 담당합니다.
export const firebaseConfig = {
  apiKey: "AIzaSyCCVb3KHFeF5AGi9khiZO7JXtrzX9j0J60",
  authDomain: "void-coc-session.firebaseapp.com",
  projectId: "void-coc-session",
  appId: "1:564012483320:web:2432b75473d85ec651f10d",
};

// 2) GM이 후보 날짜 범위와 시간대(시 단위, 24시간제)를 정합니다.
export const SESSION = {
  id: "void-main",
  players: 4, // 세션에 필요한 PL 수. 이 인원이 모두 가능한 시간을 "가능한 시간"으로 표시
  dates: dateRange("2026-12-19", "2027-03-31"),
  hours: Array.from({ length: 24 }, (_, i) => i), // 0~23시
};
