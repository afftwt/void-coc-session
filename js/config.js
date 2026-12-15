import { dateRange } from "./schedule-logic.js";

// 1) Firebase 콘솔에서 웹 앱을 등록한 뒤 나오는 설정값으로 교체하세요. (README 참고)
//    이 값들은 공개되어도 괜찮습니다. 보안은 firestore.rules가 담당합니다.
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID",
};

// 2) GM이 후보 날짜 범위와 시간대(시 단위, 24시간제)를 정합니다.
export const SESSION = {
  id: "void-main",
  dates: dateRange("2026-12-19", "2027-01-01"),
  hours: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
};
