import { initTabs } from "./tabs.js";
import { renderSchedule } from "./schedule-ui.js";
import * as store from "./store.js";

initTabs();
renderSchedule(document.getElementById("schedule-root"), store);
