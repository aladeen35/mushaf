// Chapter reading view: filters, contents sheet, stories, read tracking, summary, quiz.
import { $, $$, esc, icon, shuffle } from "../lib.js";
import { CATS, chapters, chapterById, storyIndex, rich, refLabel, countCats, storyWords, readingMinutes } from "../data.js";
import { store, settings, saveSettings } from "../store.js";
import { pageHead, circleBtn, storyHTML, footer, toast, openSheet, closeSheet } from "../ui.js";
import { playQueue } from "../audio.js";

let observer = null, readTimers = new Map(), scrollHandler = null;

function quizHTML(ch, qs) {
  if (!qs.length) return "";
  const best = store.data.quiz[ch.id];
  return `<section class="quiz" data-ch="${esc(ch.id)}"><h3>اختبر فهمك</h3>
    <p class="hint">${qs.length} أسئلة من بنك أسئلة التبويب (${(ch.quiz || []).length} سؤالًا)${best != null ? `، وأفضل نتيجة لك ${best}` : ""}.</p>
    ${qs.map((q, i) => `<div class="q" data-i="${i}"><div class="qt">${i + 1}. ${esc(q.q)}</div>
      <div class="opts">${q.options.map((o, j) => `<button data-j="${j}"><span class="k">${"أبجد"[j] || j + 1}</span><span>${esc(o)}</span></button>`).join("")}</div>
      <div class="explain" hidden></div></div>`).join("")}
    <div class="btn-row"><button class="btn sm" id="quizMore">${icon("shuffle", "sm")}أسئلة أخرى</button><a class="btn sm" href="#quiz-${ch.id}">${icon("trophy", "sm")}تحدٍّ أطول</a></div>
    <p class="hint" id="quizScore" aria-live="polite"></p></section>`;
}

function wireQuiz(root, ch, qs, rerender) {
  const box = root.querySelector(".quiz");
  if (!box) return;
  let answered = 0, right = 0;
  box.addEventListener("click", (e) => {
    if (e.target.closest("#quizMore")) { rerender(); return; }
    const b = e.target.closest(".opts button");
    if (!b) return;
    const qEl = b.closest(".q");
    if (qEl.dataset.done) return;
    const q = qs[+qEl.dataset.i], j = +b.dataset.j;
    qEl.dataset.done = 1; answered++;
    if (j === q.answer) { right++; b.classList.add("ok"); } else { b.classList.add("bad"); qEl.querySelectorAll(".opts button")[q.answer].classList.add("ok"); }
    const ex = qEl.querySelector(".explain"); ex.hidden = false; ex.textContent = q.explain || "";
    if (answered === qs.length) {
      store.quiz(ch.id, right);
      box.querySelector("#quizScore").textContent = `النتيجة: ${right} من ${qs.length}${right === qs.length ? "، أحسنت!" : ""}`;
    }
  });
}

function applyFilter(view) {
  const hidden = new Set(settings.hidden || []);
  $$(".story", view).forEach((s) => (s.hidden = hidden.has(s.dataset.cat)));
}

function itemFor(el, ch) {
  const st = storyIndex[el.dataset.id].story;
  return { el, body: el.querySelector(".body"), id: st.id, chapter: ch.id, title: st.title, sub: CATS[st.cat].name, audio: st.audio || null, marks: st.marks || null };
}

// A story counts as read once its last lines have been on screen for a few seconds.
function trackReading(view) {
  observer && observer.disconnect();
  readTimers.forEach((t) => clearTimeout(t)); readTimers = new Map();
  observer = new IntersectionObserver((entries) => {
    for (const en of entries) {
      const el = en.target.closest(".story"), id = el && el.dataset.id;
      if (!id || store.isRead(id)) continue;
      if (en.isIntersecting) {
        readTimers.set(id, setTimeout(() => { if (store.markRead(id)) el.classList.add("read"); }, 2500));
      } else { clearTimeout(readTimers.get(id)); readTimers.delete(id); }
    }
  }, { threshold: 0.9 });
  $$(".story .story-actions", view).forEach((a) => { if (!store.isRead(a.closest(".story").dataset.id)) observer.observe(a); });
}

function readLine(view) {
  const bar = $(".readline i", view), art = $(".article", view);
  if (scrollHandler) window.removeEventListener("scroll", scrollHandler);
  scrollHandler = () => {
    if (!bar || !art.isConnected) return;
    const r = art.getBoundingClientRect(), h = r.height - innerHeight * 0.6;
    bar.style.width = Math.max(0, Math.min(100, (-r.top / Math.max(h, 1)) * 100)) + "%";
  };
  window.addEventListener("scroll", scrollHandler, { passive: true });
  scrollHandler();
}

function tocSheet(ch, view) {
  const body = openSheet(`<button class="modal-x" data-close aria-label="إغلاق">${icon("x")}</button>
    <h3>قصص التبويب</h3><p class="hint">${(ch.stories || []).length} قصة. اضغط على أي قصة للانتقال إليها.</p>
    <div class="rows toc-list">${(ch.stories || []).map((s, i) => `<button class="row${store.isRead(s.id) ? " read" : ""}" data-go="${esc(s.id)}" data-cat="${esc(s.cat)}">
      <span class="av sm" style="--av:var(--cat)">${i + 1}</span><span class="grow"><b>${esc(s.title)}</b><small>${esc(CATS[s.cat].name)}${store.isRead(s.id) ? " · قُرئت" : ""}</small></span></button>`).join("")}</div>`);
  body.onclick = (e) => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    closeSheet();
    const el = document.getElementById(b.dataset.go);
    if (el) { if (el.hidden) { settings.hidden = []; saveSettings(); applyFilter(view); $$(".chip.toggle", view).forEach((c) => c.classList.remove("off")); } el.scrollIntoView({ block: "start" }); }
  };
}

export function renderChapter(view, id, focus) {
  const ch = chapterById[id] || chapters[0];
  if (!ch) { view.innerHTML = `<div class="wrap empty">لا يوجد محتوى بعد.</div>`; return; }
  const idx = chapters.indexOf(ch), prev = chapters[idx - 1], next = chapters[idx + 1];
  const counts = countCats(ch), hidden = new Set(settings.hidden || []), sm = ch.summary || {};
  const words = (ch.stories || []).reduce((a, s) => a + storyWords(s), 0);
  const readN = (ch.stories || []).filter((s) => store.isRead(s.id)).length;
  let qs = shuffle(ch.quiz || []).slice(0, 5);

  view.innerHTML = `${pageHead("التبويب " + ch.num + " من " + chapters.length, { back: "#chapters", sub: ch.era || "", action: circleBtn("type", "حجم الخط والمظهر", 'data-open="settings"') })}
  <section class="sheet"><div class="wrap narrow">
    <div class="reader-tools">
      <span class="chips" id="catFilter">${Object.entries(CATS).filter(([k]) => counts[k]).map(([k, c]) =>
        `<span class="chip toggle ${hidden.has(k) ? "off" : ""}" data-cat="${k}" role="button" aria-pressed="${!hidden.has(k)}"><i class="dot" style="background:var(--c-${k})"></i>${c.name} <span class="n">${counts[k]}</span></span>`).join("")}</span>
      <button class="pill-btn" id="tocBtn" aria-label="قصص التبويب">${icon("list")}<span class="lbl">القصص</span></button>
      <button class="pill-btn" id="listenAll" aria-label="استمع للتبويب">${icon("volume-2")}<span class="lbl">استمع</span></button>
      <a class="pill-btn" href="#book-${ch.id}" aria-label="افتحه كتابًا">${icon("book-open")}<span class="lbl">كتاب</span></a>
    </div>
    <div class="readline" aria-hidden="true"><i></i></div>
    <article class="article">
      <header class="ch-hero"><h1>${esc(ch.title)}</h1>
        <div class="meta"><span class="badge gold">${(ch.stories || []).length} قصة</span><span class="badge">${readingMinutes(words)} دقيقة قراءة تقريبًا</span>
        <span class="badge green">قرأت ${readN} من ${(ch.stories || []).length}</span></div></header>
      ${ch.intro ? `<p class="lead">${rich(ch.intro)}</p>` : ""}
      ${(ch.sections || []).map((s) => `<section class="sec"><h2>${esc(s.h)}</h2>${(s.p || []).map((p) => `<p>${rich(p)}</p>`).join("")}
        ${(s.refs || []).length ? `<div class="refs">${s.refs.map((r) => `<button class="ref" data-q="${esc(r)}">${esc(refLabel(r))}</button>`).join("")}</div>` : ""}</section>`).join("")}
      ${(ch.stories || []).length ? `<h2>القصص والروايات <span class="count">${ch.stories.length}</span></h2><p class="hint" style="font-family:var(--ui)">الشريط الجانبي لكل قصة بلون مصدرها، وتستطيع إخفاء أي لون من الأعلى.</p>` : ""}
      <div id="stories">${(ch.stories || []).map((s) => storyHTML(s)).join("")}</div>
      <div class="boxes">
        ${sm.khulasa ? `<div class="box wide"><h4>خلاصة الفصل</h4>${rich(sm.khulasa)}</div>` : ""}
        ${sm.thabit ? `<div class="box"><h4>الثابت بالنص</h4>${rich(sm.thabit)}</div>` : ""}
        ${sm.ihtiraz ? `<div class="box warn"><h4>ما يحتاج إلى احتراز</h4>${rich(sm.ihtiraz)}</div>` : ""}
        ${sm.lessons ? `<div class="box"><h4>الدروس العقدية والتربوية</h4>${rich(sm.lessons)}</div>` : ""}
        ${sm.sources ? `<div class="box"><h4>المراجع المباشرة</h4>${rich(sm.sources)}</div>` : ""}
        ${sm.bridge ? `<div class="box wide"><h4>الجسر إلى الفصل التالي</h4>${rich(sm.bridge)}</div>` : ""}
      </div>
      <div id="quizBox">${quizHTML(ch, qs)}</div>
      <nav class="chapter-nav">
        ${prev ? `<a class="btn" href="#read-${prev.id}"><span><small>التبويب السابق</small>${esc(prev.short || prev.title)}</span></a>` : "<span></span>"}
        ${next ? `<a class="btn gold" href="#read-${next.id}"><span><small>التبويب التالي</small>${esc(next.short || next.title)}</span></a>` : ""}
      </nav>
    </article>${footer()}</div></section>`;

  applyFilter(view);
  const rerender = () => { qs = shuffle(ch.quiz || []).slice(0, 5); $("#quizBox", view).innerHTML = quizHTML(ch, qs); wireQuiz(view, ch, qs, rerender); };
  wireQuiz(view, ch, qs, rerender);
  store.progress({ lastChapter: ch.id, mode: "read" });
  trackReading(view);
  readLine(view);

  $("#catFilter", view).addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]"); if (!chip) return;
    const set = new Set(settings.hidden || []), k = chip.dataset.cat;
    set.has(k) ? set.delete(k) : set.add(k);
    settings.hidden = [...set]; saveSettings();
    chip.classList.toggle("off"); chip.setAttribute("aria-pressed", !set.has(k));
    applyFilter(view);
  });
  $("#tocBtn", view).onclick = () => tocSheet(ch, view);
  $("#listenAll", view).onclick = () => {
    const items = $$(".story", view).filter((s) => !s.hidden).map((el) => itemFor(el, ch));
    if (items.length) playQueue(items, 0);
  };
  $("#stories", view).addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const el = b.closest(".story"), sid = el.dataset.id, st = storyIndex[sid].story;
    if (b.dataset.act === "listen") {
      const all = $$(".story", view).filter((s) => !s.hidden);
      playQueue(all.map((x) => itemFor(x, ch)), all.indexOf(el));
    } else if (b.dataset.act === "fav") {
      const on = store.toggleFav(sid);
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.querySelector("span").textContent = on ? "في المفضلة" : "المفضلة";
      toast(on ? "أُضيفت إلى المفضلة" : "أُزيلت من المفضلة");
    } else if (b.dataset.act === "mark") {
      store.setBookmark("read:" + ch.id, { type: "read", chapter: ch.id, story: sid, title: st.title, chTitle: ch.title });
      toast("حُفظ مكان التوقف");
    } else if (b.dataset.act === "share") {
      const url = location.href.split("#")[0] + `#read-${sid}`, text = `${st.title} — تطبيق خلود`;
      const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(url).then(() => toast("نُسخ الرابط")).catch(() => toast(url)) : toast(url));
      if (navigator.share) navigator.share({ title: text, url }).catch(copy); else copy();
    }
  });
  if (focus) {
    const el = document.getElementById(focus);
    if (el) setTimeout(() => { if (el.hidden) { settings.hidden = []; saveSettings(); applyFilter(view); } el.scrollIntoView({ block: "start" }); el.classList.add("playing"); setTimeout(() => el.classList.remove("playing"), 1600); }, 60);
  } else window.scrollTo(0, 0);
}

export function leaveReader() {
  observer && observer.disconnect();
  readTimers.forEach((t) => clearTimeout(t));
  if (scrollHandler) { window.removeEventListener("scroll", scrollHandler); scrollHandler = null; }
}
