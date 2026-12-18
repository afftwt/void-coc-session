import { SESSION } from "./config.js";
import { buildSlots, tally, normalizeName, matchRoster, findRanges } from "./schedule-logic.js";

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

  const nameInput = el("input", { type: "text", maxLength: 20, placeholder: "닉네임 (예: 싹노)", ariaLabel: "닉네임" });
  nameInput.setAttribute("list", "roster-names"); // input.list는 읽기 전용이라 속성으로 지정
  const rosterList = el("datalist", { id: "roster-names" });
  for (const m of SESSION.roster) rosterList.append(el("option", { value: m.name }, `${m.name}(${m.role})`));
  const saveBtn = el("button", { class: "btn", type: "button" }, "저장");
  const delBtn = el("button", { class: "btn secondary", type: "button" }, "내 응답 삭제");
  const status = el("p", { class: "status", role: "status" });
  const who = el("div", { class: "who" }, "칸에 마우스를 올리거나 누르면 가능한 사람이 표시됩니다.");
  const reco = el("section", { class: "reco" });

  const PAGE = 7;
  const wide = window.matchMedia("(min-width: 800px)");
  const months = [...new Set(SESSION.dates.map((d) => d.slice(0, 7)))];
  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const startMonth = Math.max(0, months.indexOf(thisMonth));
  const monthLabel = (m) => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;
  const datesOf = (mi) => SESSION.dates.filter((d) => d.startsWith(months[mi]));

  // 시간이 세로, 날짜가 가로
  function buildTable(isHeat, dates) {
    const t = el("table", { class: "slots" + (isHeat ? " heat" : "") });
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

  // 월 선택 + 주 넘기기가 달린 시간표 하나. "내 일정 체크"와 "모두의 일정"이 각자 독립적으로 가진다.
  function makeView(isHeat, onRender) {
    const v = { monthIdx: startMonth, page: 0, wrap: el("div", { class: "gridwrap" }) };
    const monthSel = el("select", { class: "monthsel", ariaLabel: isHeat ? "모두의 일정 월 선택" : "내 일정 월 선택" });
    for (const [i, m] of months.entries()) monthSel.append(el("option", { value: String(i) }, monthLabel(m)));
    const monthRow = el("div", { class: "monthrow" }, monthSel);
    monthRow.hidden = months.length <= 1;
    const prevBtn = el("button", { class: "btn secondary", type: "button" }, "◀ 이전");
    const nextBtn = el("button", { class: "btn secondary", type: "button" }, "다음 ▶");
    const pageInfo = el("span", { class: "pageinfo" });
    const pager = el("div", { class: "pager" }, prevBtn, pageInfo, nextBtn);
    v.nav = el("div", { class: "viewnav" }, monthRow, pager);

    const monthDates = () => datesOf(v.monthIdx);
    const pageCount = () => (wide.matches ? 1 : Math.ceil(monthDates().length / PAGE));
    v.render = () => {
      const n = pageCount();
      v.page = Math.min(v.page, n - 1);
      const dates = wide.matches ? monthDates() : monthDates().slice(v.page * PAGE, v.page * PAGE + PAGE);
      v.wrap.textContent = "";
      v.wrap.append(buildTable(isHeat, dates));
      pageInfo.textContent = `${dateLabel(dates[0])} ~ ${dateLabel(dates[dates.length - 1])}`;
      monthSel.value = String(v.monthIdx);
      pager.hidden = n <= 1;
      prevBtn.disabled = v.page === 0;
      nextBtn.disabled = v.page >= n - 1;
      onRender();
    };
    v.goto = (d) => {
      const mi = months.indexOf(d.slice(0, 7));
      if (mi < 0) return;
      v.monthIdx = mi;
      v.page = wide.matches ? 0 : Math.floor(datesOf(mi).indexOf(d) / PAGE);
      v.render();
    };
    monthSel.addEventListener("change", () => {
      v.monthIdx = Number(monthSel.value);
      v.page = 0;
      v.render();
    });
    prevBtn.addEventListener("click", () => { v.page--; v.render(); });
    nextBtn.addEventListener("click", () => { v.page++; v.render(); });
    return v;
  }

  const editView = makeView(false, () => applySelectionToGrid());
  const heatView = makeView(true, () => renderHeat());
  const editWrap = editView.wrap;
  const heatWrap = heatView.wrap;
  const renderTables = () => { editView.render(); heatView.render(); };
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
  function respondedData() {
    return matchRoster(responses, SESSION.roster).members
      .filter((m) => m.response)
      .map((m) => ({ name: m.name, slots: m.response.slots }));
  }

  function renderHeat() {
    const t = tally(responses);
    const total = responses.length;
    const data = respondedData();
    const common = new Set(); // 응답한 명단 멤버 전원이 가능한 칸 (2명 이상 응답했을 때)
    if (data.length >= 2) {
      for (const r of findRanges(data, slotKeys, 0)) for (let h = r.start; h < r.end; h++) common.add(`${r.date}@${h}`);
    }
    for (const td of heatWrap.querySelectorAll("td.heat-cell")) {
      const names = t.get(td.dataset.slot) || [];
      td.textContent = names.length ? String(names.length) : "";
      td.style.background = total && names.length ? `rgba(244,86,28,${0.15 + 0.85 * (names.length / total)})` : "";
      td.classList.toggle("all", common.has(td.dataset.slot));
    }
  }

  // ----- 추천 일정 -----
  const MAX_ITEMS = 10;
  const minSel = el("select", { class: "monthsel", ariaLabel: "최소 연속 시간" });
  for (let h = 1; h <= 6; h++) minSel.append(el("option", { value: String(h) }, `${h}시간 이상`));
  minSel.value = String(SESSION.minHours);
  minSel.addEventListener("change", renderReco);

  function gotoDate(d) {
    heatView.goto(d);
    heatWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function rangeItem(r, rank, withMissing) {
    const b = el("button", { class: "reco-item", type: "button", title: "이 날짜의 시간표 보기" });
    if (rank) b.append(el("span", { class: "reco-rank" }, String(rank)));
    b.append(el("span", { class: "reco-when" }, `${dateLabel(r.date)} ${r.start}~${r.end}시`), el("span", { class: "reco-len" }, `${r.hours}시간`));
    if (withMissing) b.append(el("span", { class: "reco-miss" }, `빠지는 사람: ${r.missing.join(", ")}`));
    b.addEventListener("click", () => gotoDate(r.date));
    return b;
  }

  function renderReco() {
    reco.textContent = "";
    const { members, extras } = matchRoster(responses, SESSION.roster);
    const got = members.filter((m) => m.response);
    const pending = members.filter((m) => !m.response);

    const chips = el("ul", { class: "who-chips" });
    for (const m of members) chips.append(el("li", { class: m.response ? "ok" : "wait" }, `${m.response ? "✔" : "✖"} ${m.name}(${m.role})`));
    reco.append(
      el("h2", {}, "추천 일정"),
      el("p", { class: "reco-sub" }, `응답 현황 ${got.length}/${members.length}`),
      chips
    );
    if (extras.length) {
      reco.append(el("p", { class: "reco-note" }, `명단에 없는 닉네임: ${extras.map((r) => r.name).join(", ")} — 닉네임에 이름(예: 메이)이 들어 있어야 집계돼요.`));
    }
    if (got.length < 2) {
      reco.append(el("p", {}, "2명 이상 응답하면 겹치는 시간을 추천해 드려요."));
      return;
    }

    const data = got.map((m) => ({ name: m.name, slots: m.response.slots }));
    const min = Number(minSel.value);
    reco.append(el("label", { class: "reco-min" }, "연속 ", minSel, " 구간만 보기"));

    const full = findRanges(data, slotKeys, 0).filter((r) => r.hours >= min);
    reco.append(
      el("h3", {}, pending.length ? `지금까지 응답한 ${got.length}명이 모두 가능한 시간 (응답 전: ${pending.map((m) => m.name).join(", ")})` : `${members.length}명 모두 가능한 시간`)
    );
    if (!full.length) reco.append(el("p", {}, "조건에 맞는 시간이 아직 없어요."));
    const list = el("div", { class: "reco-list" });
    full.slice(0, MAX_ITEMS).forEach((r, i) => list.append(rangeItem(r, i + 1, false)));
    reco.append(list);
    if (full.length > MAX_ITEMS) reco.append(el("p", { class: "reco-note" }, `외 ${full.length - MAX_ITEMS}개 구간이 더 있어요. 최소 연속 시간을 늘려 보세요.`));

    if (got.length >= 3) {
      const near = findRanges(data, slotKeys, 1).filter((r) => r.hours >= min);
      if (near.length) {
        reco.append(el("h3", {}, "아깝게 1명만 빠지는 후보"));
        const nl = el("div", { class: "reco-list" });
        near.slice(0, 6).forEach((r) => nl.append(rangeItem(r, 0, true)));
        reco.append(nl);
      }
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
    reco,
    el("h2", { class: "sec" }, "내 일정 체크"),
    el("p", {}, `닉네임을 입력하고 참가 가능한 칸을 눌러 표시한 뒤 저장하세요. (마우스는 드래그로 여러 칸 선택) 닉네임에는 내 이름(${SESSION.roster.map((m) => m.name).join(" / ")})이 들어가야 추천에 집계돼요.`),
    el("div", { class: "sched-controls" }, nameInput, rosterList, saveBtn, delBtn),
    status,
    editView.nav,
    editWrap,
    el("h2", {}, "모두의 일정"),
    heatView.nav,
    who,
    heatWrap
  );
  renderTables();
  renderReco();
  subscribe((rs) => {
    responses = rs.slice().sort((a, b) => a.name.localeCompare(b.name));
    renderHeat();
    renderReco();
  }, (err) => {
    status.textContent = "연결 오류: " + (err && err.message ? err.message : err);
  });
}
