import { firebaseConfig, SESSION } from "./config.js";
import { normalizeName } from "./schedule-logic.js";
import { linkKey } from "./links-logic.js";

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
  ctx = {
    fs,
    db,
    col: fs.collection(db, "sessions", SESSION.id, "responses"),
    linksCol: fs.collection(db, "sessions", SESSION.id, "links"),
    charsCol: fs.collection(db, "sessions", SESSION.id, "characters"),
  };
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

// ----- 자료 공유(링크) -----
// link: { url, title, description, image, site, memo, addedBy }
export async function addLink(link) {
  const addedBy = normalizeName(link.addedBy);
  if (!addedBy) throw new Error("닉네임을 입력해 주세요.");
  const { fs, linksCol } = await load();
  const ref = fs.doc(linksCol, linkKey(link.url));
  if ((await fs.getDoc(ref)).exists()) throw new Error("이미 추가된 링크예요.");
  await fs.setDoc(ref, {
    url: link.url,
    title: link.title || "",
    description: link.description || "",
    image: link.image || "",
    site: link.site || "",
    memo: link.memo || "",
    addedBy,
    createdAt: Date.now(),
  });
}

export async function deleteLink(id) {
  const { fs, linksCol } = await load();
  await fs.deleteDoc(fs.doc(linksCol, id));
}

export function subscribeLinks(cb, onError = () => {}) {
  let off = () => {};
  let dead = false;
  load()
    .then(({ fs, linksCol }) => {
      if (dead) return;
      off = fs.onSnapshot(
        linksCol,
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        onError
      );
    })
    .catch(onError);
  return () => {
    dead = true;
    off();
  };
}

// ----- 캐릭터 -----
// ho: "ho1".."ho4", fields: { name?, gender?, age?, height?, tags?, standing?, nanagom? } (일부만 보내도 됨. 나머지는 유지)
export async function saveCharacter(ho, fields) {
  const { fs, charsCol } = await load();
  await fs.setDoc(fs.doc(charsCol, ho), { ...fields, updatedAt: Date.now() }, { merge: true });
}

export function subscribeCharacters(cb, onError = () => {}) {
  let off = () => {};
  let dead = false;
  load()
    .then(({ fs, charsCol }) => {
      if (dead) return;
      off = fs.onSnapshot(
        charsCol,
        (snap) => {
          const byId = {};
          for (const d of snap.docs) byId[d.id] = d.data();
          cb(byId);
        },
        onError
      );
    })
    .catch(onError);
  return () => {
    dead = true;
    off();
  };
}
