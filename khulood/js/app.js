/* app: router, chrome, settings wiring, service worker */
(function () {
  const { $, $$, esc, chapters, settings, saveSettings } = Core;
  const view = $("#view");

  function drawer(open) {
    $("#drawer").classList.toggle("open", open);
    $("#scrim").classList.toggle("on", open);
  }
  $("#menuBtn").onclick = () => drawer(true);
  $("#scrim").onclick = () => drawer(false);
  $("#toc").innerHTML = `<div class="drawer-links"><a href="#home">الرئيسية</a><a href="#book-${(chapters[0] || {}).id}">الكتاب</a><a href="#compare">المقارنة</a><a href="#tree">الأنساب</a><a href="#atlas">الأطلس</a><a href="#saved">محفوظاتي</a><a href="#tools">الأدوات</a><a href="about.html">عن التطبيق</a><a href="privacy.html">الخصوصية</a></div><div class="kicker" style="margin:4px 6px 6px">التبويبات</div>` +
    chapters.map((c) => `<li><a href="#read-${c.id}" data-ch="${c.id}"><span class="n">${esc(c.num)}</span><span>${esc(c.title)}</span></a></li>`).join("");
  $("#toc").onclick = (e) => { if (e.target.closest("a")) drawer(false); };

  function route() {
    // routes: #home #read-ch05 #read-ch05-s12 #book-ch05 #book-ch05-p14 #compare-flood #tree #atlas #saved
    const h = location.hash.replace(/^#\/?/, "");
    const m = /^([a-z]+)(?:-(.*))?$/.exec(h) || [];
    const r = m[1] === "home" ? "" : m[1], rest = m[2] || "";
    let a = rest, b;
    if (r === "read") { a = rest.slice(0, 4); b = rest.length > 4 ? rest : undefined; }
    if (r === "book") { const bm = /^(ch\d\d)(?:-p(\d+))?$/.exec(rest) || []; a = bm[1]; b = bm[2]; }
    const navKey = r || "home";
    const tabKey = ["compare", "tree", "atlas"].includes(navKey) ? "tools" : navKey === "read" ? "chapters" : navKey;
    $$(".topnav [data-nav]").forEach((x) => x.classList.toggle("on", x.dataset.nav === navKey));
    $$(".tabbar [data-nav]").forEach((x) => x.classList.toggle("on", x.dataset.nav === tabKey));
    $$("#toc a[data-ch]").forEach((x) => x.classList.toggle("on", x.dataset.ch === a));
    view.onclick = null;
    if (r === "read") Reader.renderChapter(view, a, b);
    else if (r === "book") Book3D.render(view, a, b != null ? +b : null);
    else if (r === "compare") Explore.compare(view, a);
    else if (r === "tree") Explore.tree(view);
    else if (r === "atlas") Explore.atlas(view);
    else if (r === "saved") Explore.saved(view);
    else if (r === "tools") Explore.tools(view);
    else if (r === "chapters") Explore.chaptersPage(view);
    else Explore.home(view);
    // pages that render their own title get the shared navy header + light sheet
    const parent = { compare: "#tools", tree: "#tools", atlas: "#tools", saved: "#home" }[r];
    if (parent) frame(parent);
    if (r !== "read") window.scrollTo(0, 0);
    document.body.dataset.route = r || "home";
    const lc = (Core.store.data.progress || {}).lastChapter || (chapters[0] || {}).id;
    $("#tabBook").href = "#book-" + ((r === "read" || r === "book") && a ? a : lc);
  }
  function frame(back) {
    const t = view.querySelector(".page-title");
    if (!t) return;
    const wrap = t.closest(".wrap");
    const head = document.createElement("div");
    head.innerHTML = Core.pageHead(t.textContent, { back });
    t.remove();
    const sheet = document.createElement("section");
    sheet.className = "sheet";
    wrap.parentNode.insertBefore(sheet, wrap);
    sheet.appendChild(wrap);
    view.insertBefore(head.firstElementChild, sheet);
  }
  // round buttons in the headers reuse the (hidden) app-bar actions
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (!b) return;
    e.preventDefault();
    const target = { search: "#searchBtn", settings: "#settingsBtn", drawer: "#menuBtn" }[b.dataset.open];
    if (target) $(target).click();
  });
  window.addEventListener("hashchange", route);
  Core.store.on(() => { if ((location.hash || "").startsWith("#saved")) Explore.saved(view); });

  /* settings */
  const syncSettingsUI = () => {
    $("#setFont").value = settings.font;
    $("#fontVal").textContent = settings.font + "px";
    $$("#setTheme button").forEach((b) => b.classList.toggle("on", b.dataset.v === settings.theme));
    $$("#setReadFont button").forEach((b) => b.classList.toggle("on", b.dataset.v === (settings.readFont || "naskh")));
  };
  $("#settingsBtn").onclick = () => {
    syncSettingsUI();
    $("#setRecite").checked = !!settings.recite;
    $("#setReciter").value = settings.reciter;
    Audio_.loadVoices();
    Core.openModal("settingsModal");
  };
  $("#setFont").oninput = (e) => { settings.font = +e.target.value; saveSettings(); syncSettingsUI(); };
  $("#setFont").onchange = () => { if (location.hash.startsWith("#book")) route(); };
  $("#setTheme").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    settings.theme = b.dataset.v; saveSettings(); syncSettingsUI();
  };
  $("#setReadFont").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    settings.readFont = b.dataset.v; saveSettings(); syncSettingsUI();
    if (location.hash.startsWith("#book")) route();
  };
  $("#setVoice").onchange = (e) => { settings.voice = e.target.value; saveSettings(); };
  $("#setRecite").onchange = (e) => { settings.recite = e.target.checked; saveSettings(); };
  $("#setReciter").onchange = (e) => { settings.reciter = e.target.value; saveSettings(); };

  $("#authBtn").onclick = Core.openAuth;
  $("#searchBtn").onclick = () => { Core.openModal("searchModal"); setTimeout(() => $("#searchInput").focus(), 30); };
  Explore.wireSearch();

  window.App = { drawer, route };
  Core.initFirebase();
  route();

  if ("serviceWorker" in navigator && location.protocol === "https:" && !window.AndroidTTS && !/claude|claudeusercontent|androidplatform/.test(location.hostname)) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
