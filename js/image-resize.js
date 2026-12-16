import { fitSize } from "./character-logic.js";

export const MAX_IMAGE_CHARS = 380000; // 저장 문서가 Firestore 1MB 한도를 넘지 않도록 사진 1장당 상한
const SIZES = [800, 640, 520, 420, 340];
const QUALITIES = [0.85, 0.7, 0.55];
const OK_TYPES = /^image\/(png|jpeg|webp|gif)$/i;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("이미지를 읽을 수 없어요."));
    };
    img.src = url;
  });
}

// 사진 파일을 줄여서 data URL(webp, 안 되는 브라우저는 jpeg)로 바꾼다. 상한을 넘으면 더 줄여서 재시도.
export async function fileToDataUrl(file, maxChars = MAX_IMAGE_CHARS) {
  if (!file || !OK_TYPES.test(file.type)) throw new Error("이미지 파일(PNG/JPG/WebP)을 선택해 주세요.");
  const img = await loadImage(file);
  const webpOk = document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
  for (const side of SIZES) {
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight, side);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!webpOk) {
      ctx.fillStyle = "#ffffff"; // jpeg는 투명을 못 담으므로 흰 배경
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    for (const q of QUALITIES) {
      const out = canvas.toDataURL(webpOk ? "image/webp" : "image/jpeg", q);
      if (out.length <= maxChars) return out;
    }
  }
  throw new Error("사진이 너무 커서 줄일 수 없어요. 다른 사진을 골라 주세요.");
}
