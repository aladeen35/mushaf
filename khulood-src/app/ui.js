// Shared interface pieces: bottom sheet, toast, page header, verse/hadith cards, story card, rows, footer.
import { $, $$, esc, icon, BACK, NEXT } from "./lib.js";
import { CATS, SUBCAT, HADITH, ayatOf, parseRef, refLabel, rich, chapters, eraGrad, catBar, gradeClass } from "./data.js";
import { store } from "./store.js";

/* ---------- bottom sheet ---------- */
let sheetClose = null;
export function openSheet(html, { onClose, cls = "" } = {}) {
  const m = $("#sheet");
  $("#sheetBody").innerHTML = html;
  $("#sheet .modal-card").className = "modal-card " + cls;
  m.hidden = false;
  sheetClose = onClose || null;
  return $("#sheetBody");
}
export function closeSheet() {
  const m = $("#sheet");
  if (m.hidden) return false;
  m.hidden = true;
  $("#sheetBody").innerHTML = "";
  if (sheetClose) { const f = sheetClose; sheetClose = null; f(); }
  return true;
}
export const sheetOpen = () => !$("#sheet").hidden;

let toastT;
export function toast(t) {
  const el = $("#toast");
  el.textContent = t; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 2300);
}

/* ---------- headers ---------- */
export function pageHead(title, o = {}) {
  const act = o.action || `<span class="circle ghost" aria-hidden="true"></span>`;
  return `<header class="phead"><a class="circle" href="${o.back || "#home"}" aria-label="رجوع">${icon(BACK)}</a>
    <div class="phead-t"><h1>${esc(title)}</h1>${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</div>${act}</header>`;
}
export const circleBtn = (ic, label, attrs = "") => `<button class="circle" aria-label="${label}" title="${label}" ${attrs}>${icon(ic)}</button>`;
export const secHead = (title, link = "", extra = "") => `<div class="sec-head"><h2>${title}${extra}</h2>${link}</div>`;
export const moreLink = (href, label = "عرض الكل") => `<a href="${href}">${label} ${icon(NEXT, "sm")}</a>`;

/* ---------- verse and hadith cards ---------- */
export function showAyat(ref) {
  const ay = ayatOf(ref), r = parseRef(ref);
  if (!r) return;
  const body = openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button>
    <div class="ref-card"><div class="ttl">${esc(refLabel(ref))}</div>
    <div class="ayat">${ay.length ? ay.map((x) => `${esc(x.t)} <span class="num">﴿${x.a}﴾</span>`).join(" ") : `<span class="hint">النص غير مضمّن هنا؛ افتحه في quran.com</span>`}</div>
    <div class="meta"><button class="btn gold sm" id="reciteBtn">${icon("play", "sm")}استماع للتلاوة</button>
    <a class="btn sm" target="_blank" rel="noopener" href="https://quran.com/${r.s}/${r.a}${r.b !== r.a ? "-" + r.b : ""}">quran.com</a></div>
    <p class="hint" style="margin:10px 0 0">الرسم العثماني من مصحف المدينة (Tanzil).</p></div>`);
  body.querySelector("#reciteBtn").onclick = (e) => window.KhuloodAudio && window.KhuloodAudio.reciteRef(ref, e.currentTarget);
}
export function showHadith(id) {
  const h = HADITH[id];
  if (!h) return;
  const g = gradeClass(h.grade);
  openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button>
    <div class="ref-card"><div class="ttl" style="color:var(--gold-ink)">${esc(h.title)}</div>
    <div class="hadith-text">${esc(h.text)}</div>
    <div class="meta"><span class="grade ${g === "weak" || g === "fabricated" ? "weak" : ""}">${esc(h.grade || "")}</span><span>${esc(h.source || "")}${h.number ? " · رقم " + esc(h.number) : ""}</span></div>
    <div class="btn-row">${h.url ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(h.url)}">sunnah.com</a>` : ""}
    <a class="btn sm" target="_blank" rel="noopener" href="https://dorar.net/hadith/search?q=${encodeURIComponent((h.text || "").replace(/^معنى الحديث:\s*/, "").slice(0, 60))}">الدرر السنية</a></div></div>`);
}

/* ---------- story card ---------- */
export function catBadge(st) {
  const c = CATS[st.cat] || CATS.history;
  return `<span class="badge cat">${esc(c.name)}${SUBCAT[st.subcat] ? " · " + esc(SUBCAT[st.subcat]) : ""}</span>`;
}
export function storyHTML(st) {
  const fav = store.isFav(st.id), read = store.isRead(st.id);
  return `<article class="story${read ? " read" : ""}" id="${esc(st.id)}" data-cat="${esc(st.cat)}" data-id="${esc(st.id)}">
    <div class="story-head"><div class="story-top">${catBadge(st)}<span class="badge green read-mark">${icon("check", "sm")}قُرئت</span></div><h3>${esc(st.title)}</h3></div>
    <div class="src">${st.source ? `<span><b>المصدر:</b> ${rich(st.source)}</span>` : ""}${st.grade ? `<span><b>الدرجة:</b> ${esc(st.grade)}</span>` : ""}</div>
    <div class="body">${(st.body || []).map((p) => `<p>${rich(p)}</p>`).join("")}</div>
    ${st.critique ? `<div class="critique">${rich(st.critique)}</div>` : ""}
    ${(st.refs || []).length ? `<div class="refs">${st.refs.map((r) => `<button class="ref" data-q="${esc(r)}">${esc(refLabel(r))}</button>`).join("")}</div>` : ""}
    <div class="story-actions">
      <button data-act="listen">${icon("volume-2")}<span>استماع</span></button>
      <button data-act="fav" class="${fav ? "on" : ""}" aria-pressed="${fav}">${icon("star")}<span>${fav ? "في المفضلة" : "المفضلة"}</span></button>
      <button data-act="mark">${icon("bookmark")}<span>توقفت هنا</span></button>
      <button data-act="share">${icon("share-2")}<span>مشاركة</span></button>
    </div></article>`;
}

/* ---------- rows ---------- */
export function chapterRow(c, { current = false, progress = true } = {}) {
  const read = (c.stories || []).filter((s) => store.isRead(s.id)).length, tot = (c.stories || []).length;
  const q = store.data.quiz[c.id];
  const end = current ? `<span class="pay">تابع</span>` : `<span class="amt">${tot}<small>قصة</small></span>`;
  return `<a class="row" href="#read-${c.id}"><span class="av" style="--av:${eraGrad(c.num)}">${esc(c.num)}</span>
    <span class="grow"><b>${esc(c.title)}</b>${catBar(c)}
      <small>${esc(c.era || "")}${progress && read ? ` · قرأت ${read} من ${tot}` : ""}${q != null ? ` · الاختبار ${q}` : ""}</small></span>${end}</a>`;
}
export const tile = (x) => `<a href="${x.href}" class="tile"${x.id ? ` id="${x.id}"` : ""}>${x.isNew ? `<span class="badge gold new">جديد</span>` : ""}<span class="tile-ic" style="--c:${x.c}">${icon(x.ic)}</span><b>${x.t}</b><small>${x.d}</small></a>`;

export function footer() {
  return `<footer class="credits">
    <div class="credit-book"><img src="img/khulood-logo.webp" alt="خلود" width="68" height="68"><div><b>خلود</b>: موسوعة الأنبياء والرسل والصالحين<br>
      <small>ترتيب المهندس علاء الدين البشري عمر، صدقة جارية عن روح والده وأجداده وموتى المسلمين. جُمعت وحُررت بمساعدة الذكاء الاصطناعي مع مراجعة المصادر.</small></div></div>
    <div class="credit-co"><img src="img/bushra-tech.webp" alt="البشرى للتكنولوجيا" width="68" height="68"><div>من إنتاج<br><b>البشرى للتكنولوجيا</b><br><small dir="ltr">Al‑Bushra Technology · Building meaningful digital products</small></div></div>
    <div class="legal-links"><a class="btn" href="about.html">عن التطبيق والمطوّر</a><a class="btn" href="privacy.html">سياسة الخصوصية</a></div>
  </footer>`;
}

/* ---------- global clicks: verse chips, hadith chips, sheet close ---------- */
export function wireGlobalClicks() {
  document.addEventListener("click", (e) => {
    const q = e.target.closest(".ref[data-q], .ayah-inline[data-q]");
    if (q) { e.preventDefault(); showAyat(q.dataset.q); return; }
    const h = e.target.closest("[data-h]");
    if (h) { e.preventDefault(); showHadith(h.dataset.h); return; }
    if (e.target.closest("[data-close]") || e.target.id === "sheet") { e.preventDefault(); closeSheet(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
}
export { chapters };
