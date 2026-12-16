export const HOS = [
  { id: "ho1", label: "HO1", role: "신참 형사" },
  { id: "ho2", label: "HO2", role: "신형 안드로이드" },
  { id: "ho3", label: "HO3", role: "형사" },
  { id: "ho4", label: "HO4", role: "구형 안드로이드" },
];

export const IMAGE_SLOTS = [
  { key: "standing", label: "기본 스탠딩" },
  { key: "nanagom", label: "나나곰" },
];

export const FIELD_MAX = 20;
export const TAG_MAX = 12;

export function fitSize(w, h, max) {
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

export function normalizeField(raw, max = FIELD_MAX) {
  return String(raw ?? "").trim().replace(/\s+/g, " ").slice(0, max).trim();
}

export function normalizeTag(raw) {
  return String(raw ?? "").trim().replace(/^#+\s*/, "").replace(/\s+/g, " ").slice(0, TAG_MAX).trim();
}

export function normalizeTags(raw) {
  const arr = Array.isArray(raw) ? raw : [];
  return [0, 1, 2].map((i) => normalizeTag(arr[i]));
}

export function isImageDataUrl(s) {
  return typeof s === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
}
