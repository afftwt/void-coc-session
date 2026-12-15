import { firebaseConfig, SESSION } from "./config.js";
import { normalizeName } from "./schedule-logic.js";

const V = "10.14.1";
let ctx = null;

export function isConfigured() {
  return !String(firebaseConfig.apiKey).startsWith("YOUR_");
}

async function load() {
  if (ctx) return ctx;
  const [{ initializeApp }, fs] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
  ]);
  const db = fs.getFirestore(initializeApp(firebaseConfig));
  ctx = { fs, col: fs.collection(db, "sessions", SESSION.id, "responses"), db };
  return ctx;
}

const docId = (name) => encodeURIComponent(normalizeName(name));

export async function saveResponse(name, slots) {
  const clean = normalizeName(name);
  if (!clean) throw new Error("닉네임을 입력해 주세요.");
  const { fs, col } = await load();
  await fs.setDoc(fs.doc(col, docId(clean)), { name: clean, slots, updatedAt: Date.now() });
}

export async function deleteResponse(name) {
  const { fs, col } = await load();
  await fs.deleteDoc(fs.doc(col, docId(name)));
}

export function subscribe(cb, onError = () => {}) {
  let off = () => {};
  let dead = false;
  load()
    .then(({ fs, col }) => {
      if (dead) return;
      off = fs.onSnapshot(
        col,
        (snap) => cb(snap.docs.map((d) => ({ name: d.data().name, slots: d.data().slots || [] }))),
        onError
      );
    })
    .catch(onError);
  return () => {
    dead = true;
    off();
  };
}
