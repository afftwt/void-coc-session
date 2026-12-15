import test from "node:test";
import assert from "node:assert/strict";
import { parseUrl, tweetId, linkKey, shortDomain, clip, mapFxTweet, mapMicrolink } from "../js/links-logic.js";

test("parseUrl accepts http(s), adds https when scheme missing", () => {
  assert.equal(parseUrl("https://x.com/a/status/1"), "https://x.com/a/status/1");
  assert.equal(parseUrl("  x.com/a/status/1 "), "https://x.com/a/status/1");
  assert.equal(parseUrl("http://example.com/a"), "http://example.com/a");
});
test("parseUrl rejects dangerous or invalid input", () => {
  for (const bad of ["", "   ", "javascript:alert(1)", "data:text/html,hi", "ftp://x.com", "not a url", "https://"]) {
    assert.equal(parseUrl(bad), null, bad);
  }
});
test("tweetId recognizes x.com / twitter.com status urls", () => {
  assert.equal(tweetId("https://x.com/jack/status/20"), "20");
  assert.equal(tweetId("https://twitter.com/jack/status/20?s=21"), "20");
  assert.equal(tweetId("https://mobile.twitter.com/jack/status/20"), "20");
  assert.equal(tweetId("https://x.com/jack"), null);
  assert.equal(tweetId("https://example.com/jack/status/20"), null);
});
test("linkKey: same tweet via x.com/twitter.com is the same key", () => {
  assert.equal(linkKey("https://x.com/jack/status/20"), linkKey("https://twitter.com/jack/status/20?s=1"));
});
test("linkKey: strips tracking params and hash, keeps meaningful query", () => {
  assert.equal(linkKey("https://a.com/p?utm_source=x&id=3#top"), linkKey("https://a.com/p?id=3"));
  assert.notEqual(linkKey("https://a.com/p?id=3"), linkKey("https://a.com/p?id=4"));
});
test("linkKey is a safe Firestore doc id", () => {
  assert.match(linkKey("https://a.com/p?id=3"), /^[A-Za-z0-9_-]{1,100}$/);
});
test("shortDomain", () => {
  assert.equal(shortDomain("https://www.booth.pm/ja/items/1"), "booth.pm");
});
test("clip", () => {
  assert.equal(clip("abcdef", 4), "abc…");
  assert.equal(clip("abc", 4), "abc");
  assert.equal(clip(undefined, 4), "");
});
test("mapFxTweet maps author/text/photo", () => {
  const r = mapFxTweet({ code: 200, tweet: { text: "hello", author: { name: "Jack", screen_name: "jack" }, media: { photos: [{ url: "https://pbs.twimg.com/a.jpg" }] } } });
  assert.deepEqual(r, { title: "Jack (@jack)", description: "hello", image: "https://pbs.twimg.com/a.jpg", site: "X" });
});
test("mapFxTweet falls back to video thumbnail, and null on bad payload", () => {
  const r = mapFxTweet({ code: 200, tweet: { text: "v", author: { name: "A", screen_name: "a" }, media: { videos: [{ thumbnail_url: "https://t/v.jpg" }] } } });
  assert.equal(r.image, "https://t/v.jpg");
  assert.equal(mapFxTweet({ code: 404 }), null);
  assert.equal(mapFxTweet(null), null);
});
test("mapMicrolink maps fields, null on failure", () => {
  const r = mapMicrolink({ status: "success", data: { title: "T", description: "D", image: { url: "https://i/x.png" }, publisher: "Site" } });
  assert.deepEqual(r, { title: "T", description: "D", image: "https://i/x.png", site: "Site" });
  assert.equal(mapMicrolink({ status: "fail" }), null);
});
