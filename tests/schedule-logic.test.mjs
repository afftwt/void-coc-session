import test from "node:test";
import assert from "node:assert/strict";
import { buildSlots, tally, allAvailable, availableFor, normalizeName, dateRange } from "../js/schedule-logic.js";

test("buildSlots orders by date then hour", () => {
  assert.deepEqual(buildSlots(["2026-12-20"], [19, 20]), ["2026-12-20@19", "2026-12-20@20"]);
  assert.deepEqual(buildSlots(["2026-12-20", "2026-12-21"], [1]), ["2026-12-20@1", "2026-12-21@1"]);
});
test("tally maps slot to names", () => {
  const m = tally([{ name: "a", slots: ["x", "y"] }, { name: "b", slots: ["y"] }]);
  assert.deepEqual(m.get("x"), ["a"]);
  assert.deepEqual(m.get("y"), ["a", "b"]);
});
test("allAvailable empty responses -> []", () => {
  assert.deepEqual(allAvailable([], ["x"]), []);
});
test("allAvailable only slots everyone has", () => {
  const r = [{ name: "a", slots: ["x", "y"] }, { name: "b", slots: ["y"] }];
  assert.deepEqual(allAvailable(r, ["x", "y"]), ["y"]);
});
test("normalizeName", () => {
  assert.equal(normalizeName("  a   b "), "a b");
  assert.equal(normalizeName("   "), "");
  assert.equal(normalizeName("a".repeat(25)).length, 20);
});
test("dateRange inclusive across year", () => {
  const d = dateRange("2026-12-30", "2027-01-02");
  assert.equal(d.length, 4);
  assert.equal(d[3], "2027-01-02");
});

test("availableFor: fewer responses than needed -> []", () => {
  const r = [{ name: "a", slots: ["x"] }, { name: "b", slots: ["x"] }];
  assert.deepEqual(availableFor(r, ["x"], 4), []);
});
test("availableFor: slots with at least `needed` people", () => {
  const r = ["a", "b", "c", "d", "e"].map((n, i) => ({ name: n, slots: i < 4 ? ["x"] : ["y"] }));
  r[4].slots = ["x", "y"];
  r[0].slots = ["x", "y"]; r[1].slots = ["x", "y"];
  assert.deepEqual(availableFor(r, ["x", "y", "z"], 4), ["x"]);
});
test("availableFor: exactly 4 respondents all free", () => {
  const r = ["a", "b", "c", "d"].map((n) => ({ name: n, slots: ["x"] }));
  assert.deepEqual(availableFor(r, ["x", "y"], 4), ["x"]);
});
test("availableFor: needed <= 0 -> []", () => {
  assert.deepEqual(availableFor([{ name: "a", slots: ["x"] }], ["x"], 0), []);
});
