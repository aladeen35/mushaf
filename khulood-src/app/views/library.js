// Reference tools: prophets in the Quran, verse index, hadith cards, sources index, glossary.
import { $, $$, esc, icon } from "../lib.js";
import { CATS, QURAN, HADITH, chapterById, storyIndex, prophets, prophetById, mentions, glossary, INDEX, places, refChip, refLabel, surahName, rich, gradeClass, GRADES, collectionOf, eraGrad, chapters } from "../data.js";
import { pageHead, circleBtn, secHead } from "../ui.js";

const initial = (s) => [...String(s).replace(/^ال/, "").replace(/^[أإآٱ]/, "ا")][0] || "";
const chNum = (id) => (chapterById[id] ? chapterById[id].num : 1);
const KIND_NAME = { rasul: "رسول", nabi: "نبي", figure: "شخصية قرآنية" };

// Fallback list when the profiles file is not ready: names and counts straight from the mushaf.
const FALLBACK = [["adam", "آدم", "ch02"], ["idris", "إدريس", "ch03"], ["nuh", "نوح", "ch03"], ["hud", "هود", "ch04"], ["salih", "صالح", "ch04"], ["ibrahim", "إبراهيم", "ch05"],
  ["lut", "لوط", "ch05"], ["ismail", "إسماعيل", "ch05"], ["ishaq", "إسحاق", "ch05"], ["yaqub", "يعقوب", "ch05"], ["yusuf", "يوسف", "ch05"], ["shuayb", "شعيب", "ch06"],
  ["ayyub", "أيوب", "ch06"], ["dhulkifl", "ذو الكفل", "ch06"], ["musa", "موسى", "ch07"], ["harun", "هارون", "ch07"], ["dawud", "داود", "ch08"], ["sulayman", "سليمان", "ch08"],
  ["ilyas", "إلياس", "ch08"], ["alyasa", "اليسع", "ch08"], ["yunus", "يونس", "ch06"], ["zakariya", "زكريا", "ch08"], ["yahya", "يحيى", "ch08"], ["isa", "عيسى", "ch09"], ["muhammad", "محمد ﷺ", "ch11"]]
  .map(([id, name, chapter]) => ({ id, name, chapter, kind: "nabi" }));
const list = () => (prophets.length ? prophets : FALLBACK);
const count = (p) => (p.quran || mentions[p.id] || {}).count || 0;

/* ---------- prophets index ---------- */
export function prophetsPage(view, sort = "order") {
  const L = list();
  const sorted = sort === "count" ? L.slice().sort((a, b) => count(b) - count(a)) : L;
  const max = Math.max(...L.map(count), 1);
  const named = L.filter((p) => p.kind !== "figure");
  view.innerHTML = `${pageHead("الأنبياء في القرآن", { back: "#tools", sub: `${named.length} نبيًّا ورسولًا${L.length > named.length ? ` و${L.length - named.length} شخصيات` : ""}` })}
  <section class="sheet"><div class="wrap">
    <p class="hint">عدد مرات ورود كل اسم محسوب من نص المصحف نفسه، ويمكنك فتح كل آية ورد فيها الاسم.</p>
    <div class="seg" id="pSort" style="max-width:420px;margin:12px 0 16px"><button data-s="order" class="${sort === "order" ? "on" : ""}">ترتيب البعثة</button><button data-s="count" class="${sort === "count" ? "on" : ""}">الأكثر ذكرًا</button></div>
    <div class="pgrid">${sorted.map((p) => `<a class="pcard" href="#prophet-${p.id}">
      ${p.ulul_azm ? `<span class="badge gold azm">أولو العزم</span>` : ""}
      <span class="av lg" style="--av:${p.kind === "figure" ? "linear-gradient(145deg,#8fa3c4,#5d7398)" : eraGrad(chNum(p.chapter))}">${esc(initial(p.name))}</span>
      <b>${esc(p.name)}</b><small>${esc(p.title || KIND_NAME[p.kind] || "")}</small>
      ${count(p) ? `<span class="badge navy mention">${count(p)} مرة</span>` : `<span class="badge">لم يُسمَّ صراحة</span>`}</a>`).join("")}</div>
    ${secHead("ورود الأسماء في القرآن")}
    <div class="card bars">${L.filter(count).slice().sort((a, b) => count(b) - count(a)).map((p) => `<a class="bar-row" href="#prophet-${p.id}"><span>${esc(p.name)}</span>
      <span class="track"><i style="width:${(count(p) / max) * 100}%"></i></span><span class="v">${count(p)}</span></a>`).join("")}</div>
    <p class="hint" style="margin-top:10px">العدّ يشمل صيغ النداء والإضافة مثل «يا موسى» و«لموسى». يحيى وهود وصالح لها كلمات مشابهة في المصحف بمعنى آخر، فاستُثنيت تلك المواضع.</p>
  </div></section>`;
  $("#pSort", view).onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) prophetsPage(view, b.dataset.s); };
}

/* ---------- prophet profile ---------- */
export function prophetPage(view, id) {
  const p = prophetById[id] || FALLBACK.find((x) => x.id === id);
  if (!p) return prophetsPage(view);
  const q = p.quran || mentions[p.id] || { count: 0, verses: [], surahs: 0 };
  const L = list(), i = L.findIndex((x) => x.id === p.id), prev = L[i - 1], next = L[i + 1];
  const bySurah = {};
  (q.verses || []).forEach((k) => { const [s, a] = k.split(":").map(Number); (bySurah[s] = bySurah[s] || []).push(a); });
  const item = (it, n) => `<div class="ev"><span class="n">${n}</span><div class="t">${rich(it.t)} ${it.ref ? refChip(it.ref) : ""}${it.src ? `<span class="badge gold">${esc(it.src)}</span>` : ""}</div></div>`;
  const block = (title, arr) => (arr && arr.length ? `${secHead(title)}<div class="card">${arr.map((it, k) => item(it, k + 1)).join("")}</div>` : "");
  const plc = (p.places || []).map((pid) => places.find((x) => x.id === pid)).filter(Boolean);
  view.innerHTML = `${pageHead(p.name, { back: "#prophets", sub: p.title || KIND_NAME[p.kind] || "" })}
  <div class="p-hero"><span class="av lg" style="--av:${p.kind === "figure" ? "linear-gradient(145deg,#8fa3c4,#5d7398)" : eraGrad(chNum(p.chapter))}">${esc(initial(p.name))}</span>
    <div><h2>${esc(p.name)}${p.kind === "figure" || /ﷺ/.test(p.name) ? "" : p.id === "muhammad" ? " ﷺ" : " عليه السلام"}</h2><p>${esc([KIND_NAME[p.kind], p.ulul_azm ? "من أولي العزم" : "", p.era].filter(Boolean).join(" · "))}</p></div></div>
  <section class="sheet"><div class="wrap narrow">
    ${q.count ? `<div class="p-stats"><div class="p-stat"><b>${q.count || 0}</b><small>مرة بالاسم</small></div><div class="p-stat"><b>${(q.verses || []).length}</b><small>آية</small></div><div class="p-stat"><b>${q.surahs || Object.keys(bySurah).length}</b><small>سورة</small></div></div>` : `<div class="card hint" style="margin:0 0 6px">لم يرد اسمه صريحًا في القرآن الكريم، وإنما عُرف من السياق أو من السنة وأقوال المفسرين.</div>`}
    ${p.summary ? `${secHead("نبذة")}<div class="card"><p style="margin:0;font-family:var(--read);font-size:19px;line-height:2">${rich(p.summary)}</p>${p.sent_to ? `<p class="hint" style="margin:8px 0 0"><b>أُرسل إلى:</b> ${esc(p.sent_to)}</p>` : ""}</div>` : ""}
    ${block("أبرز الأحداث", p.events)}${block("الآيات والمعجزات", p.signs)}${block("الفضائل", p.virtues)}
    ${(p.lessons || []).length ? `${secHead("الدروس")}<div class="card">${p.lessons.map((l, k) => item({ t: l }, k + 1)).join("")}</div>` : ""}
    ${plc.length ? `${secHead("الأماكن")}<div class="chips">${plc.map((x) => `<a class="chip" href="#atlas">${icon("map-pin", "sm")}${esc(x.name)}</a>`).join("")}</div>` : ""}
    ${(p.stories || []).length ? `${secHead("قصص في الموسوعة")}<div class="rows">${p.stories.filter((s) => storyIndex[s]).map((s) => { const st = storyIndex[s].story; return `<a class="row" href="#read-${s}" data-cat="${st.cat}"><span class="av sm" style="--av:var(--cat)">${icon("book-open", "sm")}</span><span class="grow"><b>${esc(st.title)}</b><small>${esc(CATS[st.cat].name)}</small></span>${icon("chevron-left", "sm")}</a>`; }).join("")}</div>` : ""}
    ${p.chapter && chapterById[p.chapter] ? `<div class="btn-row"><a class="btn gold" href="#read-${p.chapter}">التبويب: ${esc(chapterById[p.chapter].short || chapterById[p.chapter].title)}</a></div>` : ""}
    ${Object.keys(bySurah).length ? `${secHead("ذُكر بالاسم في القرآن")}<p class="sec-sub">اضغط على السورة لعرض الآيات، وعلى رقم الآية لقراءتها والاستماع إليها.</p>
    <div class="vlist">${Object.entries(bySurah).map(([s, arr]) => `<details class="vsurah"><summary><span>${esc(surahName(+s))}</span><span class="badge">${arr.length} ${arr.length > 2 && arr.length < 11 ? "آيات" : "آية"}</span></summary>
      <div class="chips">${arr.map((a) => `<button class="ref" data-q="${s}:${a}">${a}</button>`).join("")}</div>
      <div class="vtext">${arr.map((a) => `${esc(QURAN.ayat[s + ":" + a] || "")} <span class="num">﴿${a}﴾</span>`).join(" ")}</div></details>`).join("")}</div>` : ""}
    <nav class="chapter-nav">${prev ? `<a class="btn" href="#prophet-${prev.id}"><span><small>السابق</small>${esc(prev.name)}</span></a>` : "<span></span>"}${next ? `<a class="btn gold" href="#prophet-${next.id}"><span><small>التالي</small>${esc(next.name)}</span></a>` : ""}</nav>
  </div></section>`;
}

/* ---------- verse index ---------- */
export function versesPage(view, surah) {
  const V = INDEX.verses || {};
  const bySurah = {};
  for (const [k, owners] of Object.entries(V)) { const [s, a] = k.split(":").map(Number); (bySurah[s] = bySurah[s] || []).push([a, owners]); }
  const surahs = Object.keys(bySurah).map(Number).sort((a, b) => a - b);
  const totalV = Object.keys(V).length;
  const ranges = (arr) => {
    const out = [];
    arr.sort((x, y) => x[0] - y[0]).forEach(([a, owners]) => {
      const last = out[out.length - 1];
      if (last && a === last.b + 1 && last.key === owners.join()) { last.b = a; } else out.push({ a, b: a, owners, key: owners.join() });
    });
    return out;
  };
  const ownerChip = (o) => {
    if (storyIndex[o]) { const st = storyIndex[o].story; return `<a class="chip" href="#read-${o}" data-cat="${st.cat}"><i class="dot" style="background:var(--cat)"></i>${esc(st.title.length > 34 ? st.title.slice(0, 33) + "…" : st.title)}</a>`; }
    if (chapterById[o]) return `<a class="chip" href="#read-${o}">${icon("book-open", "sm")}${esc(chapterById[o].short || chapterById[o].title)}</a>`;
    return "";
  };
  view.innerHTML = `${pageHead("فهرس الآيات", { back: "#tools", sub: `${totalV} آية في ${surahs.length} سورة` })}
  <section class="sheet"><div class="wrap narrow">
    <p class="hint">كل آية استشهدت بها الموسوعة، مرتبة على ترتيب المصحف، ومعها القصص التي ذكرتها.</p>
    <div class="search-box" style="margin:12px 0">${icon("search", "sm")}<input class="input" type="search" id="vFilter" placeholder="اسم السورة…" autocomplete="off"></div>
    <div class="vlist" id="vList">${surahs.map((s) => `<details class="vsurah" data-name="${esc(surahName(s))}" ${surah == s ? "open" : ""}><summary><span>${s}. ${esc(surahName(s))}</span><span class="badge">${bySurah[s].length} آية</span></summary>
      <div style="padding:0 14px 12px">${ranges(bySurah[s]).map((r) => `<div style="padding:8px 0;border-top:1px solid var(--line)">${refChip(`${s}:${r.a}${r.b !== r.a ? "-" + r.b : ""}`)}<div class="chips" style="margin-top:6px;gap:6px">${[...new Set(r.owners)].map(ownerChip).join("")}</div></div>`).join("")}</div></details>`).join("")}</div>
  </div></section>`;
  $("#vFilter", view).oninput = (e) => { const t = e.target.value.trim(); $$("#vList .vsurah", view).forEach((d) => (d.hidden = t && !d.dataset.name.includes(t))); };
}

/* ---------- hadith cards ---------- */
export function hadithsPage(view) {
  const all = Object.values(HADITH);
  const use = INDEX.hadith || {};
  const state = { g: "all", c: "all", q: "" };
  const colls = [...new Set(all.map((h) => collectionOf(h.id)))];
  const render = () => {
    const res = all.filter((h) => (state.g === "all" || gradeClass(h.grade) === state.g) && (state.c === "all" || collectionOf(h.id) === state.c)
      && (!state.q || (h.title + " " + h.text + " " + h.source).includes(state.q)));
    $("#hList", view).innerHTML = res.length ? res.map((h) => {
      const g = gradeClass(h.grade);
      return `<div class="hcard"><div class="top"><b>${esc(h.title)}</b><span class="grade ${g === "weak" || g === "fabricated" ? "weak" : ""}">${esc(h.grade || "")}</span></div>
        <div class="txt">${esc(h.text)}</div><div class="src">${esc(h.source || "")}${h.number ? " · رقم " + esc(h.number) : ""}</div>
        <div class="chips"><button class="chip" data-h="${esc(h.id)}">${icon("quote", "sm")}البطاقة</button>${(use[h.id] || []).slice(0, 4).map((s) => storyIndex[s] ? `<a class="chip" href="#read-${s}">${esc(storyIndex[s].story.title.slice(0, 30))}</a>` : "").join("")}</div></div>`;
    }).join("") : `<div class="empty">لا نتائج بهذه التصفية.</div>`;
    $("#hCount", view).textContent = `${res.length} حديثًا`;
  };
  view.innerHTML = `${pageHead("بطاقات الأحاديث", { back: "#tools", sub: `${all.length} حديثًا وأثرًا` })}
  <section class="sheet"><div class="wrap narrow">
    <div class="search-box">${icon("search", "sm")}<input class="input" type="search" id="hQ" placeholder="ابحث في نص الحديث أو مصدره…" autocomplete="off"></div>
    <div class="chips scroll" id="hG" style="margin-top:12px">${[["all", "كل الدرجات"], ...Object.entries(GRADES)].map(([k, v]) => `<button class="chip ${k === "all" ? "on" : ""}" data-g="${k}">${v}${k === "all" ? "" : ` <span class="n">${all.filter((h) => gradeClass(h.grade) === k).length}</span>`}</button>`).join("")}</div>
    <div class="chips scroll" id="hC">${["all", ...colls].map((c) => `<button class="chip ${c === "all" ? "on" : ""}" data-c="${c}">${c === "all" ? "كل الكتب" : esc(c)}</button>`).join("")}</div>
    <p class="hint" id="hCount"></p><div id="hList"></div>
  </div></section>`;
  $("#hQ", view).oninput = (e) => { state.q = e.target.value.trim(); render(); };
  $("#hG", view).onclick = (e) => { const b = e.target.closest("[data-g]"); if (!b) return; state.g = b.dataset.g; $$("#hG .chip", view).forEach((x) => x.classList.toggle("on", x === b)); render(); };
  $("#hC", view).onclick = (e) => { const b = e.target.closest("[data-c]"); if (!b) return; state.c = b.dataset.c; $$("#hC .chip", view).forEach((x) => x.classList.toggle("on", x === b)); render(); };
  render();
}

/* ---------- sources index ---------- */
export function sourcesPage(view, open) {
  const S = INDEX.sources || {};
  const names = Object.keys(S);
  const bar = (ids) => {
    const c = {}; ids.forEach((id) => { const st = storyIndex[id] && storyIndex[id].story; if (st) c[st.cat] = (c[st.cat] || 0) + 1; });
    return `<span class="srcbar">${Object.keys(CATS).map((k) => (c[k] ? `<i style="flex:${c[k]};background:var(--c-${k})"></i>` : "")).join("")}</span>`;
  };
  view.innerHTML = `${pageHead("فهرس المصادر", { back: "#tools", sub: `${names.length} مصدرًا` })}
  <section class="sheet"><div class="wrap narrow">
    <p class="hint">المصادر التي نقلت عنها قصص الموسوعة، مع عدد القصص وألوانها. القصة الواحدة قد تعتمد على أكثر من مصدر.</p>
    <div class="vlist" style="margin-top:12px">${names.map((n) => `<details class="vsurah" ${open === n ? "open" : ""}><summary><span>${esc(n)}${bar(S[n])}</span><span class="badge">${S[n].length} قصة</span></summary>
      <div class="rows" style="padding:0 8px 10px">${S[n].map((id) => storyIndex[id] ? `<a class="row" href="#read-${id}" data-cat="${storyIndex[id].story.cat}"><span class="av sm" style="--av:var(--cat)">${icon("book-open", "sm")}</span><span class="grow"><b>${esc(storyIndex[id].story.title)}</b><small>${esc(storyIndex[id].story.source || "")}</small></span></a>` : "").join("")}</div></details>`).join("")}</div>
  </div></section>`;
}

/* ---------- glossary ---------- */
export function glossaryPage(view, focus) {
  const groups = [...new Set(glossary.map((g) => g.group))];
  const byId = Object.fromEntries(glossary.map((g) => [g.id, g]));
  view.innerHTML = `${pageHead("معجم المصطلحات", { back: "#tools", sub: glossary.length ? `${glossary.length} مصطلحًا` : "قيد الإعداد" })}
  <section class="sheet"><div class="wrap narrow">
    ${glossary.length ? `<div class="search-box">${icon("search", "sm")}<input class="input" type="search" id="gQ" placeholder="ابحث عن مصطلح…" autocomplete="off"></div>
    <div class="chips scroll" id="gG" style="margin-top:12px"><button class="chip on" data-g="">الكل</button>${groups.map((g) => `<button class="chip" data-g="${esc(g)}">${esc(g)}</button>`).join("")}</div>
    <div id="gList" style="margin-top:10px">${glossary.map((g) => `<div class="gloss" id="term-${g.id}" data-group="${esc(g.group)}" data-text="${esc(g.term + " " + g.def)}"><span class="badge">${esc(g.group)}</span><br><b>${esc(g.term)}</b><p>${rich(g.def)}</p>
      ${(g.see || []).length ? `<div class="chips">${g.see.map((s) => (byId[s] ? `<a class="chip" href="#glossary-${s}">${esc(byId[s].term)}</a>` : "")).join("")}</div>` : ""}</div>`).join("")}</div>`
    : `<div class="empty">المعجم قيد الإعداد وسيظهر في التحديث القادم.</div>`}
  </div></section>`;
  if (!glossary.length) return;
  const filter = () => {
    const t = $("#gQ", view).value.trim(), g = ($("#gG .on", view) || {}).dataset?.g || "";
    $$(".gloss", view).forEach((el) => (el.hidden = (g && el.dataset.group !== g) || (t && !el.dataset.text.includes(t))));
  };
  $("#gQ", view).oninput = filter;
  $("#gG", view).onclick = (e) => { const b = e.target.closest("[data-g]"); if (!b) return; $$("#gG .chip", view).forEach((x) => x.classList.toggle("on", x === b)); filter(); };
  if (focus) { const el = document.getElementById("term-" + focus); if (el) setTimeout(() => { el.scrollIntoView({ block: "center" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1500); }, 80); }
}
export { chapters, refLabel };
