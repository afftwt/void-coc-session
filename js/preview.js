import { tweetId, mapFxTweet, mapMicrolink } from "./links-logic.js";

const EMPTY = { title: "", description: "", image: "", site: "" };

async function getJson(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// 미리보기를 가져온다. 실패해도 예외 없이 빈 미리보기를 돌려준다(링크 추가는 계속 가능).
export async function fetchPreview(url) {
  try {
    const tid = tweetId(url);
    const mapped = tid
      ? mapFxTweet(await getJson(`https://api.fxtwitter.com/status/${tid}`))
      : mapMicrolink(await getJson(`https://api.microlink.io/?url=${encodeURIComponent(url)}`));
    return mapped || EMPTY;
  } catch {
    return EMPTY;
  }
}
