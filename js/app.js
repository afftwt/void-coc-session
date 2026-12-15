import { initTabs } from "./tabs.js";
import { renderSchedule } from "./schedule-ui.js";
import { renderLinks } from "./links-ui.js";
import { fetchPreview } from "./preview.js";
import * as store from "./store.js";

initTabs();
renderSchedule(document.getElementById("schedule-root"), store);
renderLinks(document.getElementById("links-root"), { ...store, fetchPreview });
