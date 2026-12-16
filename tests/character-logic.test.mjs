import test from "node:test";
import assert from "node:assert/strict";
import { HOS, IMAGE_SLOTS, fitSize, normalizeField, normalizeTag, normalizeTags, isImageDataUrl } from "../js/character-logic.js";

test("HOS lists HO1..HO4 with roles; IMAGE_SLOTS are standing & nanagom", () => {
  assert.deepEqual(HOS.map((h) => h.id), ["ho1", "ho2", "ho3", "ho4"]);
  assert.deepEqual(HOS.map((h) => h.label), ["HO1", "HO2", "HO3", "HO4"]);
  assert.deepEqual(IMAGE_SLOTS.map((s) => s.key), ["standing", "nanagom"]);
  assert.deepEqual(IMAGE_SLOTS.map((s) => s.label), ["기본 스탠딩", "나나곰"]);
});
test("fitSize scales down to max side, never up", () => {
  assert.deepEqual(fitSize(4000, 2000, 800), { w: 800, h: 400 });
  assert.deepEqual(fitSize(1000, 3000, 800), { w: 267, h: 800 });
  assert.deepEqual(fitSize(300, 200, 800), { w: 300, h: 200 });
});
test("normalizeField trims, collapses spaces, caps length, tolerates non-strings", () => {
  assert.equal(normalizeField("  a   b ", 20), "a b");
  assert.equal(normalizeField("x".repeat(30), 20).length, 20);
  assert.equal(normalizeField(undefined, 20), "");
  assert.equal(normalizeField(170, 20), "170");
});
test("normalizeTag strips leading # and caps at 12", () => {
  assert.equal(normalizeTag(" ##차분함 "), "차분함");
  assert.equal(normalizeTag("#"), "");
  assert.equal(normalizeTag("가".repeat(20)).length, 12);
});
test("normalizeTags always returns exactly 3 strings", () => {
  assert.deepEqual(normalizeTags(["#a", "", "b", "c", "d"]), ["a", "", "b"]);
  assert.deepEqual(normalizeTags(undefined), ["", "", ""]);
  assert.deepEqual(normalizeTags(["x"]), ["x", "", ""]);
});
test("isImageDataUrl allows only png/jpeg/webp data urls", () => {
  assert.equal(isImageDataUrl("data:image/webp;base64,AAAA"), true);
  assert.equal(isImageDataUrl("data:image/jpeg;base64,AAAA"), true);
  assert.equal(isImageDataUrl("data:image/png;base64,AAAA"), true);
  for (const bad of ["", "data:image/svg+xml;base64,AAAA", "data:text/html;base64,AAAA", "https://x.com/a.png", "javascript:alert(1)", null, undefined]) {
    assert.equal(isImageDataUrl(bad), false, String(bad));
  }
});
