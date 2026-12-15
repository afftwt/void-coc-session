import { SESSION } from "./config.js";
import { buildSlots, tally, availableFor, normalizeName } from "./schedule-logic.js";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("data-")) n.setAttribute(k, v);
    else n[k] = v;
  }
  for (const kid of kids) n.append(kid);
  return n;
}

function dateLabel(d) {
  const [y, m, day] = d.split("-").map(Number);
  const w = DAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
  return `${m}/${day}(${w})`;
}
const hourLabel = (h) => `${h}시`;

export function renderSchedule(root, deps) {
  const { isConfigured, saveResponse, subscribe, deleteResponse } = deps;
  root.textContent = "";
  if (!isConfigured()) {
    root.append(
      el("p", { class: "notice" }, "Firebase 설정이 필요합니다. README의 안내대로 js/config.js를 설정해 주세요.")
    );
    return;
  }

  const slotKeys = buildSlots(SESSION.dates, SESSION.hours);
  const selected = new Set();
  let responses = [];

  const nameInput = el("input", { type: "text", maxLength: 20, placeholder: "닉네임 (PL 이름)", ariaLabel: "닉네임" });
  const saveBtn = el("button", { class: "btn", type: "button" }, "저장");
  const delBtn = el("button", { class: "btn secondary", type: "button" }, "내 응답 삭제");
  const status = el("p", { class: "status", role: "status" });
  const who = el("div", { class: "who" }, "칸에 마우스를 올리거나 누르면 가능한 사람이 표시됩니다.");
  const allBox = el("div");

  const PAGE = 7;
  const wide = window.matchMedia("(min-width: 800px)");
  const months = [...new Set(SESSION.dates.map((d) => d.slice(0, 7)))];
  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  let monthIdx = Math.max(0, months.indexOf(thisMonth));
  let page = 0;
  const monthDates = () => SESSION.dates.filter((d) => d.startsWith(months[monthIdx]));
  const pageCount = () => (wide.matches ? 1 : Math.ceil(monthDates().length / PAGE));
  const visibleDates = () => (wide.matches ? monthDates() : monthDates().slice(page * PAGE, page * PAGE + PAGE));
  const monthLabel = (m) => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;

  // 시간이 세로, 날짜가 가로
  function buildTable(isHeat) {
    const t = el("table", { class: "slots" + (isHeat ? " heat" : "") });
    const dates = visibleDates();
    const head = el("tr", {}, el("th", { class: "rowh" }, ""));
    for (const d of dates) head.append(el("th", {}, dateLabel(d).replace("(", "\n(")));
    t.append(head);
    for (const h of SESSION.hours) {
      const tr = el("tr", {}, el("th", { class: "rowh" }, hourLabel(h)));
      for (const d of dates) {
        tr.append(el("td", { class: isHeat ? "heat-cell" : "cell", "data-slot": `${d}@${h}` }));
      }
      t.append(tr);
    }
    return t;
  }

  const editWrap = el("div", { class: "gridwrap" });
  const heatWrap = el("div", { class: "gridwrap" });
  const pager = el("div", { class: "pager" });
  const prevBtn = el("button", { class: "btn secondary", type: "button" }, "◀ 이전");
  const nextBtn = el("button", { class: "btn secondary", type: "button" }, "다음 ▶");
  const pageInfo = el("span", { class: "pageinfo" });
  const monthSel = el("select", { class: "monthsel", ariaLabel: "월 선택" });
  for (const [i, m] of months.entries()) monthSel.append(el("option", { value: String(i) }, monthLabel(m)));
  monthSel.addEventListener("change", () => { monthIdx = Number(monthSel.value); page = 0; renderTables(); });
  const monthRow = el("div", { class: "monthrow" }, monthSel);
  monthRow.hidden = months.length <= 1;
  pager.append(prevBtn, pageInfo, nextBtn);

  function renderTables() {
    const n = pageCount();
    page = Math.min(page, n - 1);
    editWrap.textContent = "";
    heatWrap.textContent = "";
    editWrap.append(buildTable(false));
    heatWrap.append(buildTable(true));
    const ds = visibleDates();
    pageInfo.textContent = `${dateLabel(ds[0])} ~ ${dateLabel(ds[ds.length - 1])}`;
    monthSel.value = String(monthIdx);
    pager.hidden = n <= 1;
    prevBtn.disabled = page === 0;
    nextBtn.disabled = page >= n - 1;
    applySelectionToGrid();
    renderHeat();
  }
  prevBtn.addEventListener("click", () => { page--; renderTables(); });
  nextBtn.addEventListener("click", () => { page++; renderTables(); });
  wide.addEventListener("change", renderTables);

  // ----- 내 선택 격자 (클릭 토글 + 마우스 드래그) -----
  let dragMode = null;
  function setCell(td, on) {
    const key = td.dataset.slot;
    if (on) selected.add(key);
    else selected.delete(key);
    td.classList.toggle("on", on);
    td.setAttribute("aria-pressed", String(on));
  }
  editWrap.addEventListener("pointerdown", (e) => {
    const td = e.target.closest("td.cell");
    if (!td) return;
    if (e.pointerType === "mouse") {
      dragMode = !selected.has(td.dataset.slot);
      setCell(td, dragMode);
      e.preventDefault();
    }
  });
  editWrap.addEventListener("pointerover", (e) => {
    if (dragMode === null) return;
    const td = e.target.closest("td.cell");
    if (td) setCell(td, dragMode);
  });
  window.addEventListener("pointerup", () => (dragMode = null));
  // 터치/키보드: 클릭으로 토글 (마우스는 pointerdown에서 이미 처리)
  editWrap.addEventListener("click", (e) => {
    if (e.pointerType === "mouse") return;
    const td = e.target.closest("td.cell");
    if (td) setCell(td, !selected.has(td.dataset.slot));
  });

  function applySelectionToGrid() {
    for (const td of editWrap.querySelectorAll("td.cell")) {
      td.classList.toggle("on", selected.has(td.dataset.slot));
    }
  }

  // ----- 집계 -----
  function renderHeat() {
    const t = tally(responses);
    const total = responses.length;
    const everyone = new Set(availableFor(responses, slotKeys, SESSION.players));
    for (const td of heatWrap.querySelectorAll("td.heat-cell")) {
      const names = t.get(td.dataset.slot) || [];
      td.textContent = names.length ? String(names.length) : "";
      td.style.background = total && names.length ? `rgba(244,86,28,${0.15 + 0.85 * (names.length / total)})` : "";
      td.classList.toggle("all", everyone.has(td.dataset.slot));
    }
    allBox.textContent = "";
    allBox.append(el("h3", {}, `${SESSION.players}명 모두 가능한 시간 (응답 ${total}명)`));
    if (!everyone.size) {
      allBox.append(el("p", {}, total < SESSION.players ? `아직 ${SESSION.players}명이 모두 응답하지 않았어요.` : `${SESSION.players}명이 모두 가능한 시간이 아직 없어요.`));
    } else {
      const ul = el("ul", { class: "chips" });
      for (const k of slotKeys.filter((k) => everyone.has(k))) {
        const [d, h] = k.split("@");
        ul.append(el("li", {}, `${dateLabel(d)} ${hourLabel(Number(h))}`));
      }
      allBox.append(ul);
    }
  }
  function showWho(td) {
    const key = td.dataset.slot;
    const names = tally(responses).get(key) || [];
    const [d, h] = key.split("@");
    const absent = responses.map((r) => r.name).filter((n) => !names.includes(n));
    who.textContent = `${dateLabel(d)} ${hourLabel(Number(h))} — 가능: ${names.join(", ") || "없음"}` +
      (absent.length ? ` / 불가: ${absent.join(", ")}` : "");
  }
  heatWrap.addEventListener("pointerover", (e) => {
    const td = e.target.closest("td.heat-cell");
    if (td) showWho(td);
  });
  heatWrap.addEventListener("click", (e) => {
    const td = e.target.closest("td.heat-cell");
    if (td) showWho(td);
  });

  // ----- 닉네임 / 저장 -----
  nameInput.addEventListener("change", () => {
    const mine = responses.find((r) => normalizeName(r.name) === normalizeName(nameInput.value));
    if (mine) {
      selected.clear();
      for (const s of mine.slots) if (slotKeys.includes(s)) selected.add(s);
      applySelectionToGrid();
      status.textContent = "기존 응답을 불러왔어요. 수정 후 저장하세요.";
    }
  });
  saveBtn.addEventListener("click", async () => {
    const name = normalizeName(nameInput.value);
    if (!name) {
      status.textContent = "닉네임을 입력해 주세요.";
      return;
    }
    saveBtn.disabled = true;
    try {
      await saveResponse(name, slotKeys.filter((k) => selected.has(k)));
      status.textContent = "저장했어요!";
    } catch (err) {
      status.textContent = "저장 실패: " + (err && err.message ? err.message : err);
    } finally {
      saveBtn.disabled = false;
    }
  });
  delBtn.addEventListener("click", async () => {
    const name = normalizeName(nameInput.value);
    if (!name) return;
    try {
      await deleteResponse(name);
      status.textContent = "삭제했어요.";
    } catch (err) {
      status.textContent = "삭제 실패: " + (err && err.message ? err.message : err);
    }
  });

  root.append(
    el("p", {}, "닉네임을 입력하고 참가 가능한 칸을 눌러 표시한 뒤 저장하세요. (마우스는 드래그로 여러 칸 선택)"),
    el("div", { class: "sched-controls" }, nameInput, saveBtn, delBtn),
    status,
    monthRow,
    pager,
    editWrap,
    el("h2", {}, "모두의 일정"),
    who,
    heatWrap,
    allBox
  );
  renderTables();
  subscribe((rs) => {
    responses = rs.slice().sort((a, b) => a.name.localeCompare(b.name));
    renderHeat();
  }, (err) => {
    status.textContent = "연결 오류: " + (err && err.message ? err.message : err);
  });
}
