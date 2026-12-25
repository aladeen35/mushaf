// Settings, the reader's saved state (favourites, bookmarks, read stories, quiz history) and optional Firebase sync.
import { readJSON, writeJSON, today } from "./lib.js";

/* ---------- settings ---------- */
const SKEY = "mws.settings";
export const settings = Object.assign({ font: 20, readFont: "naskh", spacing: "normal", theme: "auto", voice: "", recite: true, reciter: "Alafasy_128kbps", rate: 1, hidden: [] }, readJSON(SKEY, {}));
export function saveSettings() { writeJSON(SKEY, settings); applySettings(); }
export function applySettings() {
  const r = document.documentElement;
  r.style.setProperty("--fs", settings.font + "px");
  r.setAttribute("data-font", settings.readFont === "amiri" ? "amiri" : "naskh");
  r.setAttribute("data-spacing", settings.spacing === "wide" ? "wide" : "normal");
  if (settings.theme === "auto") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", settings.theme);
}

/* ---------- reader data ---------- */
const UKEY = "mws.user";
const blank = () => ({ favorites: {}, bookmarks: {}, progress: {}, quiz: {}, read: {}, days: {}, challenges: [], updated: 0 });
let data = Object.assign(blank(), readJSON(UKEY, {}));
const listeners = new Set();
let remote = null, saveTimer = null;

function commit(quiet) {
  data.updated = Date.now();
  writeJSON(UKEY, data);
  if (!quiet) listeners.forEach((f) => f(data));
  if (remote) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => remote.save(data).catch((e) => console.warn("sync", e)), 900);
  }
}

export const store = {
  get data() { return data; },
  on(f) { listeners.add(f); return () => listeners.delete(f); },
  isFav: (id) => !!data.favorites[id],
  toggleFav(id) { if (data.favorites[id]) delete data.favorites[id]; else data.favorites[id] = Date.now(); commit(); return !!data.favorites[id]; },
  setBookmark(key, val) { data.bookmarks[key] = Object.assign({ ts: Date.now() }, val); commit(); },
  removeBookmark(key) { delete data.bookmarks[key]; commit(); },
  progress(patch) { Object.assign(data.progress, patch, { ts: Date.now() }); commit(true); },
  isRead: (id) => !!data.read[id],
  markRead(id) {
    if (data.read[id]) return false;
    data.read[id] = Date.now();
    const d = today();
    data.days[d] = (data.days[d] || 0) + 1;
    commit(true);
    return true;
  },
  quiz(ch, score) { data.quiz[ch] = Math.max(score, data.quiz[ch] || 0); commit(); },
  challenge(result) { data.challenges = [result, ...(data.challenges || [])].slice(0, 30); commit(); },
  merge(other) {
    if (!other) return;
    for (const k of ["favorites", "bookmarks", "read", "quiz"]) data[k] = Object.assign({}, other[k], data[k]);
    for (const [d, n] of Object.entries(other.days || {})) data.days[d] = Math.max(n, data.days[d] || 0);
    if (((other.progress && other.progress.ts) || 0) > (data.progress.ts || 0)) data.progress = other.progress;
    data.challenges = [...(data.challenges || []), ...(other.challenges || [])].sort((a, b) => b.ts - a.ts).slice(0, 30);
    commit();
  },
  attachRemote(r) { remote = r; },
  streak() {
    let n = 0;
    const d = new Date();
    if (!data.days[today(d)]) d.setDate(d.getDate() - 1); // today not started yet: count from yesterday
    while (data.days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
};

/* ---------- account (Firebase if configured, otherwise device-only) ---------- */
export const auth = { user: null, mode: "local", fb: null, onChange: () => {} };
const FB_VER = "10.12.2";
const fbConfigured = () => { const c = window.FIREBASE_CONFIG; return c && c.apiKey && c.appId && !/PASTE|YOUR/.test(c.apiKey); };
export async function initFirebase() {
  if (!fbConfigured()) return auth.onChange();
  try {
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    const [{ initializeApp }, A, F] = await Promise.all([import(/* @vite-ignore */ base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
    const app = initializeApp(window.FIREBASE_CONFIG);
    const fauth = A.getAuth(app);
    const db = window.FIRESTORE_DB_ID ? F.getFirestore(app, window.FIRESTORE_DB_ID) : F.getFirestore(app);
    Object.assign(auth, { fb: { A, F, fauth, db }, mode: "firebase" });
    A.onAuthStateChanged(fauth, async (u) => {
      auth.user = u ? { uid: u.uid, name: u.displayName || u.email, email: u.email } : null;
      if (u) {
        const ref = F.doc(db, "users", u.uid);
        try { const snap = await F.getDoc(ref); if (snap.exists()) store.merge(snap.data().state); } catch (e) { console.warn(e); }
        store.attachRemote({ save: (d) => F.setDoc(ref, { state: d, name: auth.user.name || "", updatedAt: F.serverTimestamp() }, { merge: true }) });
        commit();
      } else store.attachRemote(null);
      auth.onChange();
    });
  } catch (e) {
    console.warn("Firebase unavailable", e);
    auth.mode = "local";
    auth.onChange();
  }
}
export function fbErr(e) {
  const c = (e && e.code) || "";
  return ({
    "auth/invalid-email": "البريد غير صالح", "auth/missing-password": "أدخل كلمة المرور", "auth/weak-password": "كلمة المرور ضعيفة (6 أحرف على الأقل)",
    "auth/email-already-in-use": "البريد مسجل مسبقًا", "auth/invalid-credential": "بيانات الدخول غير صحيحة", "auth/popup-closed-by-user": "أُغلقت نافذة الدخول",
    "auth/unauthorized-domain": "هذا النطاق غير مضاف في Firebase (Authorized domains)", "auth/operation-not-allowed": "طريقة الدخول غير مفعلة في Firebase",
  })[c] || "تعذر الإكمال: " + (c || e);
}
