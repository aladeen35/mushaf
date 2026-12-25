// Home, the full chapter list and the tools hub.
import { esc, icon, ring, dayHash, NEXT } from "../lib.js";
import { CATS, QURAN, chapters, chapterById, storyIndex, allStories, excerpt, storyWords } from "../data.js";
import { store } from "../store.js";
import { pageHead, circleBtn, chapterRow, tile, footer, secHead, moreLink } from "../ui.js";

const APK_URL = "https://aladeen35.github.io/mushaf/khulood/khulood-3.0.0.apk";

export const TOOLS = [
  { group: "الأنبياء والقرآن", items: [
    { href: "#prophets", ic: "users-round", t: "الأنبياء في القرآن", d: "ملف لكل نبي، وكم ورد اسمه وأين", c: "#2a5ea8", isNew: true },
    { href: "#verses", ic: "book-open-text", t: "فهرس الآيات", d: "كل آية استُشهد بها والقصص المرتبطة", c: "#15784a", isNew: true },
  ] },
  { group: "التحقيق والمقارنة", items: [
    { href: "#compare", ic: "scale", t: "المقارنة الرباعية", d: "الحدث الواحد في أربعة مصادر", c: "#1d7783" },
    { href: "#hadiths", ic: "quote", t: "بطاقات الأحاديث", d: "النص والمصدر والدرجة", c: "#c8921f", isNew: true },
    { href: "#sources", ic: "scroll-text", t: "فهرس المصادر", d: "من البخاري إلى التوراة والنقوش", c: "#5b45a8", isNew: true },
    { href: "#glossary", ic: "book-a", t: "معجم المصطلحات", d: "تعريفات علوم الحديث والتفسير", c: "#b45b07", isNew: true },
  ] },
  { group: "الزمان والمكان", items: [
    { href: "#tree", ic: "network", t: "شجرة الأنساب", d: "الثابت بخط متصل والمختلف فيه متقطع", c: "#15784a" },
    { href: "#chronology", ic: "history", t: "التسلسل الزمني", d: "من بداية الخلق إلى اليوم", c: "#2a5ea8", isNew: true },
    { href: "#atlas", ic: "map", t: "الأطلس والرحلات", d: "الأماكن بدرجاتها ورحلات الأنبياء", c: "#b45b07" },
  ] },
  { group: "التعلّم والمتابعة", items: [
    { href: "#quiz", ic: "trophy", t: "تحدّي المعرفة", d: "أسئلة من كل التبويبات", c: "#c0352c", isNew: true },
    { href: "#dashboard", ic: "chart-spline", t: "لوحة القراءة", d: "تقدمك وأيامك المتتالية", c: "#1d3e77", isNew: true },
    { href: "#saved", ic: "star", t: "محفوظاتي", d: "المفضلة وأماكن التوقف", c: "#c8921f" },
  ] },
];

// The same story all day, chosen from the longer stories.
export function storyOfTheDay() {
  const pool = allStories.filter((s) => storyWords(s) > 160);
  return pool.length ? pool[dayHash() % pool.length] : allStories[0];
}

export function home(view) {
  const nst = allStories.length;
  const p = store.data.progress || {};
  const last = p.lastChapter && chapterById[p.lastChapter];
  const lastStory = p.lastStory && storyIndex[p.lastStory];
  const cur = last || chapters[0] || {};
  const readTotal = Object.keys(store.data.read).length;
  const pct = Math.round(((cur.num || 1) / Math.max(chapters.length, 1)) * 100);
  const contHref = last ? (p.mode === "book" ? "#book-" + last.id : "#read-" + (lastStory ? p.lastStory : last.id)) : "#read-" + (cur.id || "ch01");
  const show = chapters.slice(0, 4);
  if (last && !show.includes(last)) show.push(last);
  const tod = storyOfTheDay(), todCh = tod && storyIndex[tod.id].chapter;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "صباح الخير" : "مساء الخير";

  view.innerHTML = `<section class="home-head wrap">
    <div class="greet-row">
      <span class="avatar"><img src="img/khulood-emblem.webp" alt="" width="54" height="54"></span>
      <span class="greet grow"><small>${greet}، أهلًا بك في</small><b>خلود</b></span>
      ${circleBtn("search", "بحث", 'data-open="search"')}
      ${circleBtn("sliders-horizontal", "الإعدادات", 'data-open="settings"')}
    </div>
    <div class="home-grid">
      <div class="hello"><h1>ماذا نقرأ<br>اليوم؟</h1><p>${nst} قصة في ${chapters.length} تبويبًا، كلٌّ بلون مصدره.</p></div>
      <a class="gcard" href="${contHref}">
        <span class="gcard-k">${last ? "تابع القراءة" : "ابدأ القراءة"}</span>
        <b class="gcard-n">${esc(cur.num || 1)}<small>/${chapters.length}</small></b>
        <span class="gcard-t">${esc(cur.short || cur.title || "")}</span>
        <span class="gcard-bar"><i style="width:${pct}%"></i></span>
        <span class="gcard-side">${icon("book-open")}</span>
      </a>
    </div>
    <nav class="shortcuts" aria-label="اختصارات">
      <a class="shortcut" href="#book-${cur.id || "ch01"}"><span class="circle">${icon("book-open")}</span>الكتاب</a>
      <a class="shortcut" href="#prophets"><span class="circle">${icon("users-round")}</span>الأنبياء</a>
      <a class="shortcut" href="#compare"><span class="circle">${icon("scale")}</span>المقارنة</a>
      <a class="shortcut" href="#quiz"><span class="circle">${icon("trophy")}</span>التحدّي</a>
    </nav>
  </section>
  <section class="sheet"><div class="wrap">
    ${tod ? `${secHead(`${icon("sparkles")} قصة اليوم`)}
    <a class="today" href="#read-${tod.id}" data-cat="${tod.cat}">
      <span class="k"><span class="badge ${CATS[tod.cat].badge}">${esc(CATS[tod.cat].name)}</span><span>${esc(todCh.short || todCh.title)}</span></span>
      <h3>${esc(tod.title)}</h3><p>${esc(excerpt(tod, 45))}</p>
      <span class="go"><span class="pay">اقرأ القصة</span></span></a>` : ""}
    ${secHead("التبويبات", moreLink("#chapters"))}
    <div class="cols"><span>التبويب ومصادره</span><span>القصص</span></div>
    <div class="rows">${show.map((c) => chapterRow(c, { current: last && c === last })).join("")}</div>
    ${secHead("تقدّمك", moreLink("#dashboard", "اللوحة"))}
    <a class="card progress-card" href="#dashboard" style="text-decoration:none;color:inherit">
      ${ring(readTotal / Math.max(nst, 1), 92, 9, Math.round((readTotal / Math.max(nst, 1)) * 100) + "%")}
      <div class="stats3"><div><b>${readTotal}</b><small>قصة قرأتها</small></div><div><b>${store.streak()}</b><small>أيام متتالية</small></div><div><b>${Object.keys(store.data.favorites).length}</b><small>في المفضلة</small></div></div>
    </a>
    ${secHead("أدوات الباحث", moreLink("#tools", "كل الأدوات"))}
    <div class="tiles">${[TOOLS[0].items[0], TOOLS[1].items[0], TOOLS[2].items[2], TOOLS[0].items[1], TOOLS[2].items[1], TOOLS[3].items[0]].map(tile).join("")}</div>
    <details class="key"><summary>مفتاح الألوان ${icon("chevron-down", "sm")}</summary>
      <div class="key-list">${Object.entries(CATS).map(([k, c]) => `<div class="key-row" style="--cat:var(--c-${k})"><b>${c.color}</b><span><strong>${c.name}</strong>: ${c.short}</span></div>`).join("")}</div></details>
    ${window.AndroidTTS ? "" : `<p class="hint" style="text-align:center;margin-top:18px"><a class="btn sm" href="${APK_URL}">تنزيل تطبيق أندرويد (APK)</a></p>`}
    ${footer()}
  </div></section>
  <a class="float-cta" href="${contHref}"><span class="ring">${icon("arrow-up-left")}</span>${last ? "تابع القراءة" : "ابدأ القراءة"}</a>`;
}

export function chaptersPage(view) {
  const p = store.data.progress || {};
  const last = p.lastChapter && chapterById[p.lastChapter];
  let era = null;
  const rows = chapters.map((c) => {
    const head = c.era && c.era !== era ? `<div class="era-h">${esc((era = c.era))}</div>` : "";
    return head + chapterRow(c, { current: last && c === last });
  }).join("");
  const words = allStories.reduce((a, s) => a + storyWords(s), 0);
  view.innerHTML = `${pageHead("التبويبات", { sub: `${chapters.length} تبويبًا · ${allStories.length} قصة · نحو ${Math.round(words / 250)} صفحة`, action: circleBtn("search", "بحث", 'data-open="search"') })}
  <section class="sheet"><div class="wrap narrow">
    <div class="cols"><span>التبويب ومصادره</span><span>القصص</span></div>
    <div class="rows">${rows}</div>
  </div></section>`;
}

export function toolsPage(view) {
  view.innerHTML = `${pageHead("الأدوات", { sub: "أدوات الباحث والقارئ", action: circleBtn("search", "بحث", 'data-open="search"') })}
  <section class="sheet"><div class="wrap">
    ${TOOLS.map((g) => `${secHead(g.group)}<div class="tiles">${g.items.map(tile).join("")}</div>`).join("")}
    ${secHead("المزيد")}
    <div class="tiles">${tile({ href: "#", id: "toolSearch", ic: "search", t: "البحث", d: "في القصص والمصطلحات والأنبياء", c: "#5b45a8" })}${tile({ href: "about.html", ic: "info", t: "عن التطبيق", d: "المطوّر والمنهج والخصوصية", c: "#1d7783" })}</div>
    ${footer()}
  </div></section>`;
  view.querySelector("#toolSearch").setAttribute("data-open", "search");
}
