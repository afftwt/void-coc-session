import { parseUrl, shortDomain, clip } from "./links-logic.js";
import { normalizeName } from "./schedule-logic.js";

const NICK_KEY = "void-nick";

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else n[k] = v;
  }
  for (const kid of kids) n.append(kid);
  return n;
}

function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function safeNick(get) {
  try {
    return get();
  } catch {
    return "";
  }
}

export function renderLinks(root, deps) {
  const { isConfigured, addLink, subscribeLinks, deleteLink, fetchPreview } = deps;
  root.textContent = "";
  if (!isConfigured()) {
    root.append(el("p", { class: "notice" }, "Firebase 설정이 필요합니다. README의 안내대로 js/config.js를 설정해 주세요."));
    return;
  }

  const urlInput = el("input", { type: "text", placeholder: "링크 붙여넣기 (https://...)", ariaLabel: "링크 주소", maxLength: 2000 });
  const memoInput = el("input", { type: "text", placeholder: "한 줄 메모 (선택)", ariaLabel: "메모", maxLength: 200 });
  const nameInput = el("input", { type: "text", placeholder: "닉네임", ariaLabel: "닉네임", maxLength: 20 });
  nameInput.value = safeNick(() => localStorage.getItem(NICK_KEY) || "");
  const addBtn = el("button", { class: "btn", type: "button" }, "추가");
  const status = el("p", { class: "status", role: "status" });
  const list = el("div", { class: "linklist" });
  let links = [];

  function render() {
    list.textContent = "";
    if (!links.length) {
      list.append(el("p", {}, "아직 올라온 자료가 없어요."));
      return;
    }
    const sorted = links.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    for (const l of sorted) {
      const href = parseUrl(l.url); // 저장된 값도 다시 검증
      if (!href) continue;
      const imgUrl = l.image && l.image.startsWith("https://") ? l.image : "";
      const body = el("div", { class: "lc-body" });
      body.append(el("div", { class: "lc-site" }, l.site || shortDomain(href)));
      body.append(el("div", { class: "lc-title" }, clip(l.title, 120) || shortDomain(href)));
      if (l.description) body.append(el("div", { class: "lc-desc" }, clip(l.description, 160)));
      if (l.memo) body.append(el("div", { class: "lc-memo" }, "📝 " + l.memo));
      body.append(el("div", { class: "lc-meta" }, `${l.addedBy || "?"} · ${l.createdAt ? fmtDate(l.createdAt) : ""}`));

      const a = el("a", { class: "lc-link", href, target: "_blank", rel: "noopener noreferrer" });
      if (imgUrl) {
        a.append(el("img", { class: "lc-img", src: imgUrl, alt: "", loading: "lazy", referrerPolicy: "no-referrer" }));
      }
      a.append(body);

      const del = el("button", { class: "lc-del", type: "button", ariaLabel: "삭제", title: "삭제" }, "✕");
      del.addEventListener("click", async () => {
        if (!confirm("이 링크를 삭제할까요?")) return;
        try {
          await deleteLink(l.id);
        } catch (err) {
          status.textContent = "삭제 실패: " + (err && err.message ? err.message : err);
        }
      });
      list.append(el("div", { class: "linkcard" }, a, del));
    }
  }

  addBtn.addEventListener("click", async () => {
    const url = parseUrl(urlInput.value);
    const name = normalizeName(nameInput.value);
    if (!url) {
      status.textContent = "올바른 링크(https://...)를 입력해 주세요.";
      return;
    }
    if (!name) {
      status.textContent = "닉네임을 입력해 주세요.";
      return;
    }
    addBtn.disabled = true;
    status.textContent = "미리보기를 가져오는 중…";
    try {
      const preview = await fetchPreview(url);
      await addLink({ url, ...preview, memo: memoInput.value.trim().slice(0, 200), addedBy: name });
      safeNick(() => localStorage.setItem(NICK_KEY, name));
      urlInput.value = "";
      memoInput.value = "";
      status.textContent = preview.title ? "추가했어요!" : "추가했어요. (미리보기는 가져오지 못했어요)";
    } catch (err) {
      status.textContent = err && err.message ? err.message : "추가 실패";
    } finally {
      addBtn.disabled = false;
    }
  });

  root.append(
    el("div", { class: "link-form" }, urlInput, memoInput, el("div", { class: "sched-controls" }, nameInput, addBtn)),
    status,
    list
  );
  render();
  subscribeLinks(
    (ls) => {
      links = ls;
      render();
    },
    (err) => {
      status.textContent = "연결 오류: " + (err && err.message ? err.message : err);
    }
  );
}
