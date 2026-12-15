const TWEET_HOSTS = new Set(["x.com", "twitter.com", "mobile.twitter.com", "fxtwitter.com", "vxtwitter.com", "fixupx.com"]);
const bareHost = (h) => h.toLowerCase().replace(/^www\./, "");

// 사용자가 붙여넣은 문자열을 http(s) 주소로 정규화. 안전하지 않거나 잘못된 입력이면 null.
export function parseUrl(raw) {
  let s = String(raw ?? "").trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!u.hostname.includes(".")) return null;
  return u.href;
}

export function tweetId(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!TWEET_HOSTS.has(bareHost(u.hostname))) return null;
  const m = u.pathname.match(/^\/[^/]+\/status(?:es)?\/(\d+)/);
  return m ? m[1] : null;
}

function cyrb53(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

// 중복 판별/문서 id용 키. 같은 트윗(x.com/twitter.com)이나 추적 파라미터만 다른 주소는 같은 키.
export function linkKey(url) {
  const tid = tweetId(url);
  if (tid) return "t" + tid;
  const u = new URL(url);
  const params = [...u.searchParams.entries()]
    .filter(([k]) => !/^utm_/i.test(k) && !["fbclid", "gclid"].includes(k.toLowerCase()))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const canon = `${bareHost(u.hostname)}${u.pathname.replace(/\/+$/, "")}?${params.map(([k, v]) => `${k}=${v}`).join("&")}`;
  return "u" + cyrb53(canon).toString(36);
}

export function shortDomain(url) {
  try {
    return bareHost(new URL(url).hostname);
  } catch {
    return "";
  }
}

export function clip(s, n) {
  s = String(s ?? "");
  return s.length <= n ? s : s.slice(0, n - 1) + "…";
}

export function mapFxTweet(j) {
  if (!j || j.code !== 200 || !j.tweet) return null;
  const t = j.tweet;
  const a = t.author || {};
  const media = t.media || {};
  const image = media.photos?.[0]?.url || media.videos?.[0]?.thumbnail_url || "";
  return { title: `${a.name || a.screen_name || ""} (@${a.screen_name || ""})`, description: t.text || "", image, site: "X" };
}

export function mapMicrolink(j) {
  if (!j || j.status !== "success" || !j.data) return null;
  const d = j.data;
  return { title: d.title || "", description: d.description || "", image: d.image?.url || "", site: d.publisher || "" };
}
