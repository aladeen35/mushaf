// Khulood 3 — entry point: router, settings, search, account.
import { $, $$, esc, icon, patternURI } from "./lib.js";
import { CATS, chapters, chapterById, storyIndex, allStories, plain, prophets, glossary, compare } from "./data.js";
import { settings, saveSettings, applySettings, store, auth, initFirebase, fbErr } from "./store.js";
import { openSheet, closeSheet, sheetOpen, toast, wireGlobalClicks } from "./ui.js";
import { initAudio, loadVoices, stop as stopAudio } from "./audio.js";
import { Book3D } from "./book.js";
import { renderChapter, leaveReader } from "./views/reader.js";
import { home, chaptersPage, toolsPage } from "./views/home.js";
import { comparePage, treePage, atlasPage, chronologyPage } from "./views/explore.js";
import { prophetsPage, prophetPage, versesPage, hadithsPage, sourcesPage, glossaryPage } from "./views/library.js";
import { savedPage, dashboardPage, quizPage } from "./views/me.js";

const view = $("#view");
document.documentElement.style.setProperty("--pattern", patternURI("#ffffff", 0.075, 64));
applySettings();

/* ---------- routes ---------- */
// tab = which bottom tab lights up; band = navy header height ("tall" for home)
const ROUTES = [
  [/^home$|^$/, () => home(view), "home", "tall"],
  [/^chapters$/, () => chaptersPage(view), "chapters"],
  [/^read-(.+)$/, (m) => { const id = m[1]; if (storyIndex[id]) renderChapter(view, storyIndex[id].chapter.id, id); else renderChapter(view, id); }, "chapters"],
  [/^book-(ch\d+)(?:-p(\d+))?$/, (m) => Book3D.render(view, m[1], m[2] ? +m[2] : 0), "book", "full"],
  [/^tools$/, () => toolsPage(view), "tools"],
  [/^compare(?:-(.+))?$/, (m) => comparePage(view, m[1]), "tools"],
  [/^tree$/, () => treePage(view), "tools"],
  [/^atlas(?:-(.+))?$/, (m) => atlasPage(view, m[1]), "tools"],
  [/^chronology$/, () => chronologyPage(view), "tools"],
  [/^prophets$/, () => prophetsPage(view), "tools"],
  [/^prophet-(.+)$/, (m) => prophetPage(view, m[1]), "tools"],
  [/^verses(?:-(\d+))?$/, (m) => versesPage(view, m[1]), "tools"],
  [/^hadiths$/, () => hadithsPage(view), "tools"],
  [/^sources$/, () => sourcesPage(view), "tools"],
  [/^glossary(?:-(.+))?$/, (m) => glossaryPage(view, m[1]), "tools"],
  [/^quiz(?:-(ch\d+))?$/, (m) => quizPage(view, m[1]), "tools"],
  [/^dashboard$/, () => dashboardPage(view), "tools"],
  [/^saved$/, () => savedPage(view, openAuth), "saved"],
];

let lastRoute = null;
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  closeSheet();
  if (lastRoute && lastRoute.startsWith("read-") && !h.startsWith("read-")) leaveReader();
  let hit = ROUTES.find(([re]) => re.test(h));
  if (!hit) { hit = ROUTES[0]; }
  const m = h.match(hit[0]);
  document.body.dataset.route = hit[2];
  document.body.dataset.band = hit[3] || "short";
  $$("#tabbar a").forEach((a) => a.classList.toggle("on", a.dataset.nav === hit[2]));
  const p = store.data.progress || {};
  $("#tabBook").href = "#book-" + (p.lastChapter && chapterById[p.lastChapter] ? p.lastChapter : "ch01");
  const same = lastRoute && lastRoute.split("-")[0] === h.split("-")[0] && /^(read|book)/.test(h);
  lastRoute = h;
  try {
    const r = hit[1](m);
    if (r && r.catch) r.catch((e) => console.error(e));
  } catch (e) {
    console.error(e);
    view.innerHTML = `<section class="sheet"><div class="wrap empty">حدث خطأ في عرض هذه الصفحة. <a href="#home">العودة للرئيسية</a></div></section>`;
  }
  if (!same && !/^read-/.test(h)) window.scrollTo(0, 0);
  if (!same) { view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter"); }
  view.focus({ preventScroll: true });
}

/* ---------- settings sheet ---------- */
function openSettings() {
  const body = openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button>
    <h3>القراءة والمظهر</h3>
    <div class="field">خط القراءة<div class="seg" id="setReadFont"><button data-v="naskh">نسخ: واضح للجوال</button><button data-v="amiri">أميري: كلاسيكي</button></div></div>
    <label class="field" for="setFont">حجم الخط <span id="fontVal" class="hint"></span><input type="range" id="setFont" min="16" max="30" step="1"></label>
    <div class="field">تباعد الأسطر<div class="seg" id="setSpacing"><button data-v="normal">عادي</button><button data-v="wide">مريح</button></div></div>
    <div class="preview article" id="setPreview">قال تعالى: <span class="ayah-inline">نَحۡنُ نَقُصُّ عَلَيۡكَ أَحۡسَنَ ٱلۡقَصَصِ</span> هكذا يظهر نص القصص بالحجم الذي تختاره.</div>
    <div class="field">المظهر<div class="seg" id="setTheme"><button data-v="auto">تلقائي</button><button data-v="light">فاتح</button><button data-v="sepia">ورقي</button><button data-v="dark">داكن</button></div></div>
    <h3 style="margin-top:22px">الاستماع</h3>
    <label class="field">صوت القراءة <select id="setVoice"></select></label>
    <label class="field check"><input type="checkbox" id="setRecite"> تلاوة الآيات بصوت قارئ عند ورودها أثناء الاستماع</label>
    <label class="field">القارئ <select id="setReciter">
      <option value="Alafasy_128kbps">مشاري العفاسي</option><option value="Husary_128kbps">محمود خليل الحصري</option>
      <option value="Minshawy_Murattal_128kbps">محمد صديق المنشاوي</option><option value="Abdul_Basit_Murattal_192kbps">عبد الباسط عبد الصمد</option></select></label>
    <p class="hint" id="voiceHint"></p>
    <h3 style="margin-top:22px">بياناتي</h3>
    <div class="btn-row"><button class="btn sm" id="setAcct">${icon("cloud", "sm")}الحساب والمزامنة</button><button class="btn sm" id="setExport">${icon("download", "sm")}تصدير نسخة</button><label class="btn sm" style="cursor:pointer">${icon("upload", "sm")}استيراد<input type="file" id="setImport" accept="application/json" hidden></label></div>
    <div class="legal-links" style="margin-top:16px"><a class="btn" href="about.html">عن التطبيق والمطوّر</a><a class="btn" href="privacy.html">سياسة الخصوصية</a></div>
    <p class="hint" style="text-align:center;margin-top:12px">خلود 3.0 · من إنتاج البشرى للتكنولوجيا</p>`);
  const seg = (id, key) => {
    const el = $("#" + id, body);
    const sync = () => $$("button", el).forEach((b) => b.classList.toggle("on", b.dataset.v === settings[key]));
    sync();
    el.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; settings[key] = b.dataset.v; saveSettings(); sync(); };
  };
  seg("setReadFont", "readFont"); seg("setTheme", "theme"); seg("setSpacing", "spacing");
  const f = $("#setFont", body), fv = $("#fontVal", body);
  f.value = settings.font; fv.textContent = settings.font + "px";
  f.oninput = () => { settings.font = +f.value; fv.textContent = f.value + "px"; saveSettings(); if (Book3D.state) Book3D.state.dirty = true; };
  $("#setRecite", body).checked = settings.recite !== false;
  $("#setRecite", body).onchange = (e) => { settings.recite = e.target.checked; saveSettings(); };
  $("#setReciter", body).value = settings.reciter;
  $("#setReciter", body).onchange = (e) => { settings.reciter = e.target.value; saveSettings(); };
  $("#setVoice", body).onchange = (e) => { settings.voice = e.target.value; saveSettings(); };
  loadVoices();
  $("#setAcct", body).onclick = openAuth;
  $("#setExport", body).onclick = () => {
    const blob = new Blob([JSON.stringify({ app: "khulood", v: 3, data: store.data }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `khulood-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $("#setImport", body).onchange = async (e) => {
    try { const j = JSON.parse(await e.target.files[0].text()); store.merge(j.data || j); toast("استُوردت بياناتك ودُمجت"); }
    catch (err) { toast("الملف غير صالح"); }
  };
}

/* ---------- account sheet ---------- */
function openAuth() {
  if (auth.mode !== "firebase") {
    openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button><h3>بياناتك محفوظة على جهازك</h3>
      <p class="hint" style="font-size:var(--t-sm)">المفضلة وأماكن التوقف وتقدّم القراءة تُحفظ تلقائيًا في هذا الجهاز دون أي حساب. لنقلها إلى جهاز آخر استخدم «تصدير نسخة» ثم «استيراد» من الإعدادات.</p>
      <p class="hint">المزامنة عبر الحساب ستتوفر في تحديث قادم.</p>`);
    return;
  }
  const { A, fauth } = auth.fb;
  if (auth.user) {
    const b = openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button><h3>حسابك</h3><p>${esc(auth.user.name || "")}<br><span class="hint">${esc(auth.user.email || "")}</span></p>
      <p class="hint">المفضلة وأماكن التوقف والتقدّم تُزامن تلقائيًا.</p><button class="btn block" id="outBtn">تسجيل الخروج</button>`);
    $("#outBtn", b).onclick = () => A.signOut(fauth).then(closeSheet);
    return;
  }
  const b = openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button><h3>تسجيل الدخول</h3>
    <p class="hint">سجّل الدخول لحفظ المفضلة وأماكن التوقف في حسابك والوصول إليها من أي جهاز.</p>
    <button class="btn gold block" id="gBtn">الدخول بحساب Google</button><p class="hint" style="text-align:center">أو بالبريد الإلكتروني</p>
    <label class="field">البريد<input type="email" id="aEmail" autocomplete="email"></label><label class="field">كلمة المرور<input type="password" id="aPass" autocomplete="current-password"></label>
    <div class="btn-row"><button class="btn" id="inBtn">دخول</button><button class="btn" id="upBtn">إنشاء حساب</button></div><p class="hint" id="aErr" role="alert"></p>`);
  const err = (e) => ($("#aErr", b).textContent = fbErr(e));
  $("#gBtn", b).onclick = () => A.signInWithPopup(fauth, new A.GoogleAuthProvider()).then(closeSheet).catch(err);
  $("#inBtn", b).onclick = () => A.signInWithEmailAndPassword(fauth, $("#aEmail", b).value, $("#aPass", b).value).then(closeSheet).catch(err);
  $("#upBtn", b).onclick = () => A.createUserWithEmailAndPassword(fauth, $("#aEmail", b).value, $("#aPass", b).value).then(closeSheet).catch(err);
}

/* ---------- search ---------- */
const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const norm = (s) => String(s || "").replace(DIAC, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
let SIDX = null;
function searchIndex() {
  if (SIDX) return SIDX;
  SIDX = allStories.map((s) => ({ s, ch: storyIndex[s.id].chapter, t: norm(s.title), b: norm(plain((s.body || []).join(" ") + " " + (s.source || ""))) }));
  return SIDX;
}
function openSearch() {
  const body = openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button>
    <div class="search-box">${icon("search", "sm")}<input type="search" id="sQ" placeholder="ابحث في القصص والأنبياء والمصطلحات…" autocomplete="off" enterkeyhint="search"></div>
    <div class="chips scroll" id="sCat" style="margin-top:10px"><button class="chip on" data-c="">الكل</button>${Object.entries(CATS).map(([k, c]) => `<button class="chip" data-c="${k}"><i class="dot" style="background:var(--c-${k})"></i>${c.name}</button>`).join("")}</div>
    <div class="search-results" id="sRes"><p class="hint">اكتب كلمتين على الأقل. البحث يتجاهل التشكيل والهمزات.</p></div>`, { cls: "search-card" });
  const q = $("#sQ", body), res = $("#sRes", body);
  let cat = "";
  const run = () => {
    const raw = q.value.trim(), t = norm(raw);
    if (t.length < 2) { res.innerHTML = `<p class="hint">اكتب كلمتين على الأقل. البحث يتجاهل التشكيل والهمزات.</p>`; return; }
    const terms = t.split(/\s+/).filter(Boolean);
    const hits = searchIndex().filter((x) => (!cat || x.s.cat === cat) && terms.every((w) => x.t.includes(w) || x.b.includes(w)))
      .map((x) => ({ ...x, score: terms.reduce((a, w) => a + (x.t.includes(w) ? 5 : 0) + (x.b.split(w).length - 1), 0) })).sort((a, b) => b.score - a.score).slice(0, 40);
    const P = prophets.filter((p) => terms.some((w) => norm(p.name).includes(w))).slice(0, 6);
    const G = glossary.filter((g) => terms.some((w) => norm(g.term).includes(w))).slice(0, 6);
    const C = compare.filter((c) => terms.some((w) => norm(c.title).includes(w))).slice(0, 3);
    const snip = (x) => {
      const txt = plain((x.s.body || []).join(" ")), nt = norm(txt), i = Math.max(0, nt.indexOf(terms[0]));
      const st = Math.max(0, i - 50);
      let sn = esc(txt.slice(st, st + 150));
      return (st ? "…" : "") + sn + "…";
    };
    res.innerHTML = `${P.length ? `<h4>الأنبياء</h4>${P.map((p) => `<a class="sr" href="#prophet-${p.id}">${esc(p.name)}<small>${esc(p.title || "")}</small></a>`).join("")}` : ""}
      ${C.length ? `<h4>المقارنات</h4>${C.map((c) => `<a class="sr" href="#compare-${c.id}">${esc(c.title)}</a>`).join("")}` : ""}
      ${G.length ? `<h4>المصطلحات</h4>${G.map((g) => `<a class="sr" href="#glossary-${g.id}">${esc(g.term)}<small>${esc(g.def.slice(0, 90))}…</small></a>`).join("")}` : ""}
      <h4>القصص (${hits.length}${hits.length === 40 ? "+" : ""})</h4>
      ${hits.length ? hits.map((x) => `<a class="sr" href="#read-${x.s.id}" style="--cat:var(--c-${x.s.cat})">${esc(x.s.title)}<small>${esc(x.ch.short || x.ch.title)} · ${esc(CATS[x.s.cat].name)}</small><small>${snip(x)}</small></a>`).join("") : `<p class="hint">لا نتائج. جرّب كلمة أخرى.</p>`}`;
  };
  let t;
  q.oninput = () => { clearTimeout(t); t = setTimeout(run, 180); };
  $("#sCat", body).onclick = (e) => { const b = e.target.closest("[data-c]"); if (!b) return; cat = b.dataset.c; $$("#sCat .chip", body).forEach((x) => x.classList.toggle("on", x === b)); run(); };
  res.onclick = (e) => { if (e.target.closest("a.sr")) closeSheet(); };
  setTimeout(() => q.focus(), 60);
}

/* ---------- wiring ---------- */
document.addEventListener("click", (e) => {
  const o = e.target.closest("[data-open]");
  if (!o) return;
  e.preventDefault();
  ({ settings: openSettings, search: openSearch, auth: openAuth })[o.dataset.open]?.();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
});
// Android back button (the native shell calls this; return true when handled)
window.khuloodBack = () => {
  if (sheetOpen()) { closeSheet(); return true; }
  if (!/^#?(home)?$/.test(location.hash)) { history.back(); return true; }
  return false;
};
window.addEventListener("hashchange", route);
wireGlobalClicks();
initAudio();
auth.onChange = () => { if (location.hash === "#saved") route(); };
initFirebase();
route();
if ("serviceWorker" in navigator && location.protocol === "https:" && !window.AndroidTTS) navigator.serviceWorker.register("sw.js").catch(() => {});
