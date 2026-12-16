const NAMES = ["overview", "schedule", "links", "characters"];

export function initTabs() {
  const buttons = [...document.querySelectorAll("[data-tab]")];
  function show(name) {
    if (!NAMES.includes(name)) name = "overview";
    for (const b of buttons) b.setAttribute("aria-selected", String(b.dataset.tab === name));
    for (const n of NAMES) document.getElementById(`tab-${n}`).hidden = n !== name;
    if (location.hash !== `#${name}`) history.replaceState(null, "", `#${name}`);
  }
  for (const b of buttons) b.addEventListener("click", () => show(b.dataset.tab));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
}
