import { dateRange } from "./schedule-logic.js";

// 1) Firebase 콘솔에서 웹 앱을 등록한 뒤 나오는 설정값으로 교체하세요. (README 참고)
//    이 값들은 공개되어도 괜찮습니다. 보안은 firestore.rules가 담당합니다.
export const firebaseConfig = {
  apiKey: "AIzaSyCCVb3KHFeF5AGi9khiZO7JXtrzX9j0J60",
  authDomain: "void-coc-session.firebaseapp.com",
  projectId: "void-coc-session",
  appId: "1:564012483320:web:2432b75473d85ec651f10d",
};

// 2) 세션 참가자 명단. 일정 탭에서 닉네임에 이 이름이 들어 있으면 해당 사람의 응답으로 집계합니다.
export const ROSTER = [
  { name: "메이", role: "GM" },
  { name: "싹노", role: "HO1" },
  { name: "사모", role: "HO2" },
  { name: "써니", role: "HO3" },
  { name: "륙가", role: "HO4" },
];

// 3) GM이 후보 날짜 범위와 시간대(시 단위, 24시간제)를 정합니다.
export const SESSION = {
  id: "void-main",
  roster: ROSTER,
  players: ROSTER.length, // 정원(GM 포함)
  minHours: 2, // 추천 일정에 기본으로 보여줄 최소 연속 시간
  dates: dateRange("2026-12-19", "2027-03-31"),
  hours: Array.from({ length: 24 }, (_, i) => i), // 0~23시
};
