import { initTabs } from "./tabs.js";
import { renderSchedule } from "./schedule-ui.js";
import { renderLinks } from "./links-ui.js";
import { renderCharacters } from "./characters-ui.js";
import { fileToDataUrl } from "./image-resize.js";
import { fetchPreview } from "./preview.js";
import * as store from "./store.js";

initTabs();
renderSchedule(document.getElementById("schedule-root"), store);
renderLinks(document.getElementById("links-root"), { ...store, fetchPreview });
renderCharacters(document.getElementById("characters-root"), { ...store, fileToDataUrl });
