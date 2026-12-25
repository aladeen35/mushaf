// Saved items, reading dashboard, knowledge challenge.
import { $, $$, esc, icon, ring, daysAgo, today, shuffle } from "../lib.js";
import { CATS, chapters, chapterById, storyIndex, allStories, eraGrad } from "../data.js";
import { store, auth } from "../store.js";
import { pageHead, circleBtn, secHead, storyHTML, toast } from "../ui.js";
import { playQueue } from "../audio.js";

/* ---------- saved ---------- */
export function savedPage(view, openAuth) {
  const d = store.data;
  const favs = Object.keys(d.favorites).filter((id) => storyIndex[id]).sort((a, b) => d.favorites[b] - d.favorites[a]);
  const marks = Object.entries(d.bookmarks).sort((a, b) => b[1].ts - a[1].ts);
  const fb = auth.mode === "firebase";
  view.innerHTML = `${pageHead("محفوظاتي", { sub: auth.user ? "متزامنة مع حسابك" : "محفوظة على هذا الجهاز", action: fb || !window.AndroidTTS ? circleBtn(auth.user ? "user-round" : "cloud", "الحساب والنسخ الاحتياطي", 'id="acctBtn"') : "" })}
  <section class="sheet"><div class="wrap narrow">
    ${secHead(`أماكن التوقف <span class="count">${marks.length}</span>`)}
    ${marks.length ? marks.map(([k, m]) => `<div class="mark-row"><span class="ci">${icon("bookmark")}</span>
      <a href="${m.type === "book" ? `#book-${m.chapter}-p${m.page}` : `#read-${m.story || m.chapter}`}"><b>${esc(m.title)}</b><small>${esc(m.chTitle || "")} · ${m.type === "book" ? "الكتاب" : "المقالات"}</small></a>
      <button class="icon-btn" data-del="${esc(k)}" aria-label="حذف العلامة">${icon("trash-2")}</button></div>`).join("")
    : `<div class="empty">لا توجد علامات بعد. اضغط «توقفت هنا» تحت أي قصة، أو زر الحفظ في الكتاب.</div>`}
    ${secHead(`القصص المفضلة <span class="count">${favs.length}</span>`)}
    <div class="article" id="favList">${favs.length ? favs.map((id) => storyHTML(storyIndex[id].story)).join("") : `<div class="empty" style="font-family:var(--ui);font-size:15px">لا توجد قصص مفضلة بعد. اضغط زر «المفضلة» تحت أي قصة.</div>`}</div>
  </div></section>`;
  const acct = $("#acctBtn", view); if (acct) acct.onclick = openAuth;
  view.onclick = (e) => {
    const del = e.target.closest("[data-del]");
    if (del) { store.removeBookmark(del.dataset.del); savedPage(view, openAuth); return; }
    const act = e.target.closest("[data-act]"); if (!act) return;
    const el = act.closest(".story"), s = storyIndex[el.dataset.id];
    if (act.dataset.act === "fav") { store.toggleFav(el.dataset.id); savedPage(view, openAuth); }
    else if (act.dataset.act === "listen") playQueue([{ el, body: el.querySelector(".body"), id: s.story.id, chapter: s.chapter.id, title: s.story.title, sub: CATS[s.story.cat].name }]);
    else if (act.dataset.act === "mark") { store.setBookmark("read:" + s.chapter.id, { type: "read", chapter: s.chapter.id, story: s.story.id, title: s.story.title, chTitle: s.chapter.title }); savedPage(view, openAuth); }
    else if (act.dataset.act === "share") location.hash = "#read-" + s.story.id;
  };
}

/* ---------- dashboard ---------- */
function lineChart(points) {
  // points: [{label, v}] — smooth line with a filled area and a tooltip on the highest day
  const W = 340, H = 170, pl = 30, pr = 10, pt = 26, pb = 26;
  const max = Math.max(4, ...points.map((p) => p.v));
  const step = Math.ceil(max / 4), top = step * 4;
  const x = (i) => pl + (i * (W - pl - pr)) / (points.length - 1), y = (v) => pt + (H - pt - pb) * (1 - v / top);
  const P = points.map((p, i) => [x(i), y(p.v)]);
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], cx = (x0 + x1) / 2; d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`; }
  const area = `${d} L${P[P.length - 1][0]},${H - pb} L${P[0][0]},${H - pb}Z`;
  const best = points.reduce((b, p, i) => (p.v > points[b].v ? i : b), 0);
  const [bx, by] = P[best];
  const grid = [0, 1, 2, 3, 4].map((k) => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(k * step)}" y2="${y(k * step)}"/><text class="axis" x="${pl - 6}" y="${y(k * step) + 4}" text-anchor="end">${k * step}</text>`).join("");
  const labels = points.map((p, i) => (i % 2 === points.length % 2 ? "" : `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${p.label}</text>`)).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="القصص المقروءة في آخر ${points.length} يومًا">
    <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${area}" fill="url(#area)"/><path class="line" d="${d}"/>${labels}
    ${points[best].v ? `<line x1="${bx}" x2="${bx}" y1="${by}" y2="${H - pb}" stroke="#fff" stroke-dasharray="3 3" stroke-opacity=".6"/>
    <circle cx="${bx}" cy="${by}" r="5" fill="#f2b740" stroke="#fff" stroke-width="2"/>
    <g class="tip"><rect x="${Math.min(Math.max(bx - 34, 2), W - 70)}" y="${Math.max(by - 30, 0)}" width="68" height="22" rx="8"/><text x="${Math.min(Math.max(bx, 36), W - 36)}" y="${Math.max(by - 15, 15)}" text-anchor="middle">${points[best].v} قصص</text></g>` : ""}
  </svg>`;
}

const MEDALS = [
  ["sparkles", "أول قصة", (s) => s.read >= 1], ["book-open", "١٠ قصص", (s) => s.read >= 10], ["library", "٥٠ قصة", (s) => s.read >= 50],
  ["award", "١٠٠ قصة", (s) => s.read >= 100], ["flame", "٧ أيام متتالية", (s) => s.streak >= 7], ["bookmark-check", "أتممت تبويبًا", (s) => s.full >= 1],
  ["trophy", "تحدٍّ كامل", (s) => s.perfect], ["star", "١٠ في المفضلة", (s) => s.favs >= 10], ["graduation-cap", "كل التبويبات", (s) => s.full >= chapters.length],
];

export function dashboardPage(view) {
  const d = store.data, readIds = Object.keys(d.read).filter((id) => storyIndex[id]);
  const per = chapters.map((c) => ({ c, n: (c.stories || []).filter((s) => d.read[s.id]).length, t: (c.stories || []).length }));
  const stats = { read: readIds.length, streak: store.streak(), full: per.filter((x) => x.t && x.n === x.t).length, favs: Object.keys(d.favorites).length,
    perfect: (d.challenges || []).some((c) => c.score === c.total && c.total >= 10) };
  const days = Array.from({ length: 14 }, (_, i) => { const k = daysAgo(13 - i); return { label: k.slice(8), v: d.days[k] || 0 }; });
  const week = days.slice(7).reduce((a, x) => a + x.v, 0);
  const quizScores = Object.values(d.quiz);
  view.innerHTML = `${pageHead("لوحة القراءة", { back: "#tools", sub: "تقدّمك في الموسوعة" })}
  <section class="sheet"><div class="wrap narrow">
    <div class="card progress-card">${ring(stats.read / Math.max(allStories.length, 1), 104, 10, Math.round((stats.read / Math.max(allStories.length, 1)) * 100) + "%")}
      <div><b style="font-size:var(--t-lg)">قرأت ${stats.read} من ${allStories.length} قصة</b><p class="hint" style="margin:4px 0 0">تُحسب القصة مقروءة حين تصل إلى آخرها في وضع المقالات.</p></div></div>
    <div class="kpis" style="margin-top:12px">
      <div class="kpi"><small>أيام متتالية</small><b>${stats.streak}</b><span class="sub">${stats.streak ? "واصل يومك" : "ابدأ اليوم"}</span></div>
      <div class="kpi"><small>هذا الأسبوع</small><b>${week}</b><span class="sub">قصة</span></div>
      <div class="kpi"><small>تبويبات مكتملة</small><b>${stats.full}</b><span class="sub">من ${chapters.length}</span></div>
      <div class="kpi"><small>أفضل الاختبارات</small><b>${quizScores.length ? Math.max(...quizScores) : 0}</b><span class="sub">${quizScores.length} تبويبًا اختُبر</span></div>
    </div>
    ${secHead("آخر أسبوعين")}
    <div class="chart-card"><h3>القصص المقروءة يوميًا</h3><small>${today()}</small>${lineChart(days)}</div>
    ${secHead("الأوسمة")}
    <div class="badges">${MEDALS.map(([ic, t, f]) => `<div class="medal ${f(stats) ? "on" : ""}"><span class="m">${icon(ic)}</span>${t}</div>`).join("")}</div>
    ${secHead("التقدّم في التبويبات")}
    <div class="rows">${per.map(({ c, n, t }) => `<a class="row" href="#read-${c.id}"><span class="av sm" style="--av:${eraGrad(c.num)}">${c.num}</span>
      <span class="grow"><b>${esc(c.short || c.title)}</b><span class="readbar progress"><i style="width:${t ? (n / t) * 100 : 0}%;background:var(--c-islamic)"></i></span></span><span class="amt">${n}<small>من ${t}</small></span></a>`).join("")}</div>
    ${(d.challenges || []).length ? `${secHead("آخر التحديات")}<div class="rows">${d.challenges.slice(0, 6).map((c) => `<div class="row"><span class="av sm" style="--av:linear-gradient(145deg,#f8cf68,#e2a32a);color:#3d2a00">${icon("trophy", "sm")}</span><span class="grow"><b>${c.score} من ${c.total}</b><small>${esc(c.scope)} · ${new Date(c.ts).toLocaleDateString("ar")}</small></span></div>`).join("")}</div>` : ""}
  </div></section>`;
}

/* ---------- knowledge challenge ---------- */
export function quizPage(view, chId) {
  const pool = (scope) => (scope === "all" ? chapters.flatMap((c) => (c.quiz || []).map((q) => ({ ...q, ch: c.id }))) : (chapterById[scope]?.quiz || []).map((q) => ({ ...q, ch: scope })));
  const startScreen = () => {
    const total = pool("all").length;
    view.innerHTML = `${pageHead("تحدّي المعرفة", { back: "#tools", sub: `${total} سؤالًا في البنك` })}
    <section class="sheet"><div class="wrap quiz-stage">
      <div class="card"><h3 style="margin:0 0 6px;font-size:var(--t-xl)">اختبر ما قرأت</h3><p class="hint" style="margin:0">أسئلة عشوائية من بنك أسئلة الموسوعة، ولكل سؤال شرح يربطه بالدرس.</p>
      <label class="field">النطاق<select id="qScope"><option value="all">كل التبويبات</option>${chapters.filter((c) => (c.quiz || []).length).map((c) => `<option value="${c.id}" ${c.id === chId ? "selected" : ""}>${c.num}. ${esc(c.title)} (${c.quiz.length})</option>`).join("")}</select></label>
      <div class="field">عدد الأسئلة<div class="seg" id="qN"><button data-n="5">٥</button><button data-n="10" class="on">١٠</button><button data-n="20">٢٠</button></div></div>
      <button class="btn gold block" id="qGo">${icon("play", "sm")}ابدأ التحدّي</button></div>
    </div></section>`;
    $("#qN", view).onclick = (e) => { const b = e.target.closest("[data-n]"); if (b) $$("#qN button", view).forEach((x) => x.classList.toggle("on", x === b)); };
    $("#qGo", view).onclick = () => {
      const scope = $("#qScope", view).value, n = +$("#qN .on", view).dataset.n;
      const qs = shuffle(pool(scope)).slice(0, n);
      if (!qs.length) { toast("لا توجد أسئلة في هذا النطاق"); return; }
      run(qs, scope === "all" ? "كل التبويبات" : chapterById[scope].short || chapterById[scope].title);
    };
  };
  const run = (qs, scopeName) => {
    let i = 0, right = 0;
    const wrong = [];
    const show = () => {
      const q = qs[i];
      view.querySelector(".quiz-stage").innerHTML = `<div class="qprog"><span>${i + 1} / ${qs.length}</span><div class="progress"><i style="width:${(i / qs.length) * 100}%"></i></div><span>${right} ✓</span></div>
        <div class="quiz" style="margin-top:0"><div class="q" style="margin-top:0"><div class="qt">${esc(q.q)}</div>
        <div class="opts">${q.options.map((o, j) => `<button data-j="${j}"><span class="k">${"أبجد"[j] || j + 1}</span><span>${esc(o)}</span></button>`).join("")}</div>
        <div class="explain" hidden></div></div>
        <div class="btn-row"><button class="btn gold" id="qNext" hidden>${i + 1 < qs.length ? "السؤال التالي" : "النتيجة"}</button>${chapterById[q.ch] ? `<a class="btn sm" href="#read-${q.ch}">التبويب</a>` : ""}</div></div>`;
      const box = view.querySelector(".quiz-stage");
      box.querySelector(".opts").onclick = (e) => {
        const b = e.target.closest("[data-j]"); if (!b || box.dataset.done) return;
        box.dataset.done = 1;
        const j = +b.dataset.j;
        if (j === q.answer) { right++; b.classList.add("ok"); } else { b.classList.add("bad"); box.querySelectorAll(".opts button")[q.answer].classList.add("ok"); wrong.push(q); }
        const ex = box.querySelector(".explain"); ex.hidden = false; ex.textContent = q.explain || "";
        box.querySelector("#qNext").hidden = false;
      };
      box.querySelector("#qNext").onclick = () => { delete box.dataset.done; i++; if (i < qs.length) show(); else finish(); };
    };
    const finish = () => {
      store.challenge({ score: right, total: qs.length, scope: scopeName, ts: Date.now() });
      view.querySelector(".quiz-stage").innerHTML = `<div class="card score-ring">${ring(right / qs.length, 120, 11, `${right}/${qs.length}`)}
        <b>${right === qs.length ? "ممتاز! إجابات كاملة" : right >= qs.length * 0.7 ? "أحسنت" : "واصل القراءة ثم أعد المحاولة"}</b><span class="hint">${esc(scopeName)}</span>
        <div class="btn-row"><button class="btn gold" id="qAgain">${icon("rotate-ccw", "sm")}تحدٍّ جديد</button><a class="btn" href="#dashboard">لوحة القراءة</a></div></div>
        ${wrong.length ? `${secHead("راجع هذه الأسئلة")}${wrong.map((q) => `<div class="hcard"><b>${esc(q.q)}</b><p class="hint" style="margin:6px 0 0">الصواب: <b>${esc(q.options[q.answer])}</b></p><p class="hint" style="margin:4px 0 0">${esc(q.explain || "")}</p></div>`).join("")}` : ""}`;
      view.querySelector("#qAgain").onclick = startScreen;
    };
    show();
  };
  startScreen();
}
