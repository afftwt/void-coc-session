import test from "node:test";
import assert from "node:assert/strict";
import { buildSlots, tally, allAvailable, availableFor, normalizeName, dateRange, matchRoster, findRanges } from "../js/schedule-logic.js";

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

const ROSTER = [{ name: "메이", role: "GM" }, { name: "싹노", role: "HO1" }, { name: "사모", role: "HO2" }];

test("matchRoster matches exact and decorated nicknames, keeps extras", () => {
  const rs = [{ name: "싹노(HO1)", slots: [] }, { name: "메이", slots: [] }, { name: "모르는사람", slots: [] }];
  const m = matchRoster(rs, ROSTER);
  assert.deepEqual(m.members.map((x) => [x.name, x.response ? x.response.name : null]), [["메이", "메이"], ["싹노", "싹노(HO1)"], ["사모", null]]);
  assert.deepEqual(m.extras.map((r) => r.name), ["모르는사람"]);
});
test("matchRoster: one response is never matched to two members", () => {
  const m = matchRoster([{ name: "메이싹노", slots: [] }], ROSTER);
  assert.equal(m.members.filter((x) => x.response).length, 1);
});

const mem = (name, slots) => ({ name, slots });
const K = (d, h) => `${d}@${h}`;
const D1 = "2026-12-20", D2 = "2026-12-21";
const ALL = [19, 20, 21, 22, 23].flatMap((h) => [K(D1, h), K(D2, h)]);

test("findRanges(k=0) merges consecutive hours everyone has", () => {
  const members = [mem("a", [K(D1, 19), K(D1, 20), K(D1, 21), K(D1, 23)]), mem("b", [K(D1, 19), K(D1, 20), K(D1, 21), K(D1, 22), K(D1, 23)])];
  assert.deepEqual(findRanges(members, ALL, 0), [
    { date: D1, start: 19, end: 22, hours: 3, missing: [] },
    { date: D1, start: 23, end: 24, hours: 1, missing: [] },
  ]);
});
test("findRanges does not merge across dates or non-consecutive hours", () => {
  const members = [mem("a", [K(D1, 23), K(D2, 19)]), mem("b", [K(D1, 23), K(D2, 19)])];
  const r = findRanges(members, ALL, 0);
  assert.equal(r.length, 2);
  assert.deepEqual(r.map((x) => [x.date, x.start, x.end]), [[D1, 23, 24], [D2, 19, 20]]);
});
test("findRanges(k=1) lists who is missing and splits when the missing person changes", () => {
  const members = [mem("a", [K(D1, 19), K(D1, 20), K(D1, 21)]), mem("b", [K(D1, 19), K(D1, 20), K(D1, 21)]), mem("c", [K(D1, 19), K(D1, 21)])];
  const r = findRanges(members, ALL, 1);
  assert.deepEqual(r, [{ date: D1, start: 20, end: 21, hours: 1, missing: ["c"] }]);
});
test("findRanges sorts longest first, then earliest date", () => {
  const members = [mem("a", [K(D1, 23), K(D2, 19), K(D2, 20), K(D2, 21)]), mem("b", [K(D1, 23), K(D2, 19), K(D2, 20), K(D2, 21)])];
  const r = findRanges(members, ALL, 0);
  assert.deepEqual(r.map((x) => x.hours), [3, 1]);
  assert.equal(r[0].date, D2);
});
test("findRanges with no members returns []", () => {
  assert.deepEqual(findRanges([], ALL, 0), []);
});
