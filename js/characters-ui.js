import { HOS, IMAGE_SLOTS, FIELD_MAX, TAG_MAX, normalizeField, normalizeTags, isImageDataUrl } from "./character-logic.js";

const FIELDS = [
  { key: "name", label: "이름", placeholder: "이름" },
  { key: "gender", label: "성별", placeholder: "성별" },
  { key: "age", label: "나이", placeholder: "예: 22세" },
  { key: "height", label: "키", placeholder: "예: 170cm" },
];

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else n[k] = v;
  }
  for (const kid of kids) n.append(kid);
  return n;
}

const errMsg = (err) => (err && err.message ? err.message : String(err));

export function renderCharacters(root, deps) {
  const { isConfigured, saveCharacter, subscribeCharacters, fileToDataUrl } = deps;
  root.textContent = "";
  if (!isConfigured()) {
    root.append(el("p", { class: "notice" }, "Firebase 설정이 필요합니다. README의 안내대로 js/config.js를 설정해 주세요."));
    return;
  }

  let data = {};
  const editing = new Set();
  const status = el("p", { class: "status", role: "status" });
  const cards = new Map(); // ho id -> element

  function imageSlot(ho, slot, value) {
    const fig = el("figure", { class: "slot" });
    const input = el("input", { type: "file", accept: "image/*", hidden: true });
    const box = el("button", { class: "slot-box", type: "button", ariaLabel: `${ho.label} ${slot.label} 사진 올리기` });
    if (isImageDataUrl(value)) {
      box.append(el("img", { src: value, alt: `${ho.label} ${slot.label}` }));
      box.title = "눌러서 사진 바꾸기";
    } else {
      box.append(el("span", { class: "slot-empty" }, "＋ 사진 추가"));
    }
    box.addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      status.textContent = `${ho.label} ${slot.label} 사진을 처리하는 중…`;
      try {
        const url = await fileToDataUrl(file);
        await saveCharacter(ho.id, { [slot.key]: url });
        status.textContent = `${ho.label} ${slot.label} 사진을 저장했어요.`;
      } catch (err) {
        status.textContent = errMsg(err);
      }
    });
    const cap = el("figcaption", {}, el("span", {}, slot.label));
    if (isImageDataUrl(value)) {
      const del = el("button", { class: "slot-del", type: "button" }, "삭제");
      del.addEventListener("click", async () => {
        if (!confirm(`${ho.label} ${slot.label} 사진을 삭제할까요?`)) return;
        try {
          await saveCharacter(ho.id, { [slot.key]: "" });
          status.textContent = "삭제했어요.";
        } catch (err) {
          status.textContent = errMsg(err);
        }
      });
      cap.append(del);
    }
    fig.append(box, cap, input);
    return fig;
  }

  function viewProfile(ho, c) {
    const dl = el("dl", { class: "profile" });
    for (const f of FIELDS) {
      const v = normalizeField(c[f.key]);
      dl.append(el("dt", {}, f.label), el("dd", { class: v ? "" : "empty" }, v || "—"));
    }
    const tags = normalizeTags(c.tags).filter(Boolean);
    const tagDd = el("dd", { class: tags.length ? "" : "empty" });
    if (tags.length) {
      const ul = el("ul", { class: "hashtags" });
      for (const t of tags) ul.append(el("li", {}, `#${t}`));
      tagDd.append(ul);
    } else tagDd.append("—");
    dl.append(el("dt", {}, "성격"), tagDd);
    const edit = el("button", { class: "btn secondary", type: "button" }, "편집");
    edit.addEventListener("click", () => {
      editing.add(ho.id);
      refresh(ho);
    });
    return [dl, el("div", { class: "char-actions" }, edit)];
  }

  function editForm(ho, c) {
    const form = el("form", { class: "profile-form" });
    const inputs = {};
    for (const f of FIELDS) {
      const input = el("input", { type: "text", value: normalizeField(c[f.key]), maxLength: FIELD_MAX, placeholder: f.placeholder });
      inputs[f.key] = input;
      form.append(el("label", {}, el("span", {}, f.label), input));
    }
    const tagInputs = normalizeTags(c.tags).map((t, i) => el("input", { type: "text", value: t, maxLength: TAG_MAX + 1, placeholder: `태그 ${i + 1}` }));
    form.append(el("label", {}, el("span", {}, "성격 #3개"), el("div", { class: "taginputs" }, ...tagInputs)));
    const save = el("button", { class: "btn", type: "submit" }, "저장");
    const cancel = el("button", { class: "btn secondary", type: "button" }, "취소");
    cancel.addEventListener("click", () => {
      editing.delete(ho.id);
      refresh(ho);
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      save.disabled = true;
      try {
        await saveCharacter(ho.id, {
          name: normalizeField(inputs.name.value),
          gender: normalizeField(inputs.gender.value),
          age: normalizeField(inputs.age.value),
          height: normalizeField(inputs.height.value),
          tags: normalizeTags(tagInputs.map((i) => i.value)),
        });
        editing.delete(ho.id);
        status.textContent = `${ho.label} 설정을 저장했어요.`;
        refresh(ho);
      } catch (err) {
        status.textContent = "저장 실패: " + errMsg(err);
        save.disabled = false;
      }
    });
    form.append(el("div", { class: "char-actions" }, save, cancel));
    return [form];
  }

  function refresh(ho) {
    const card = cards.get(ho.id);
    const c = data[ho.id] || {};
    card.textContent = "";
    card.append(
      el("h3", {}, el("span", { class: "tag" }, ho.label), ho.role),
      el("div", { class: "char-imgs" }, ...IMAGE_SLOTS.map((s) => imageSlot(ho, s, c[s.key]))),
      ...(editing.has(ho.id) ? editForm(ho, c) : viewProfile(ho, c))
    );
  }

  const grid = el("div", { class: "char-grid" });
  for (const ho of HOS) {
    const card = el("article", { class: "card char" });
    cards.set(ho.id, card);
    grid.append(card);
    refresh(ho);
  }
  root.append(status, grid);

  subscribeCharacters(
    (byId) => {
      data = byId;
      for (const ho of HOS) if (!editing.has(ho.id)) refresh(ho); // 편집 중인 칸은 입력이 날아가지 않게 그대로 둠
    },
    (err) => {
      status.textContent = "연결 오류: " + errMsg(err);
    }
  );
}
