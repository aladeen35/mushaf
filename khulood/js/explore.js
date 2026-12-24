/* explore: home, compare, genealogy tree + timeline, atlas, saved, search */
(function () {
  const { $, $$, esc, icon, CATS, chapters, chapterById, storyIndex, rich, store } = Core;
  const APK_URL = "https://aladeen35.github.io/mushaf/khulood/khulood-2.1.0.apk";
  const X = window.EXTRA || { compare: [], tree: { nodes: [], edges: [], timeline: [] }, places: [] };

  /* ---------- home ---------- */
  const TOOLS = [
    { href: "#compare", ic: "compare", t: "المقارنة الرباعية", d: "حدث واحد في أربعة مصادر", c: "#2a5ea8" },
    { href: "#tree", ic: "tree", t: "شجرة الأنساب", d: "الثابت والمختلف فيه", c: "#17784a" },
    { href: "#atlas", ic: "map", t: "الأطلس المحقق", d: "قطعي · راجح · ظني", c: "#b85c06" },
    { href: "#saved", ic: "star", t: "محفوظاتي", d: "المفضلة وأماكن التوقف", c: "#c8921f" },
  ];
  const toolCard = (x) => `<a href="${x.href}" class="tile"${x.id ? ` id="${x.id}"` : ""}><span class="tile-ic" style="--c:${x.c}">${icon(x.ic)}</span><b>${x.t}</b><small>${x.d}</small></a>`;
  const toolCards = () => TOOLS.map(toolCard).join("");

  // one colour family per era, so the chapter list reads like a timeline
  const ERA_TINT = (n) => n <= 4 ? "#e0a43a,#c27a12" : n <= 6 ? "#e57f4a,#b8501f" : n <= 9 ? "#4f86d6,#2a5ea8"
    : n <= 11 ? "#38a873,#17784a" : n <= 14 ? "#3aa6b4,#1d7783" : "#8b6fd6,#5b45a8";

  function chapterRow(c, current) {
    const cnt = Reader.countCats(c); const tot = (c.stories || []).length || 1;
    const q = store.data.quiz[c.id];
    const end = current
      ? `<span class="pay">تابع</span>`
      : `<span class="amt">${(c.stories || []).length}<small>قصة</small></span>`;
    return `<a class="row" href="#read-${c.id}"><span class="av" style="--av:linear-gradient(145deg,${ERA_TINT(c.num)})">${esc(c.num)}</span>
      <span class="grow"><b>${esc(c.title)}</b>
        <span class="mini">${Object.keys(CATS).map((k) => cnt[k] ? `<i style="flex:${cnt[k] / tot};background:var(--c-${k})"></i>` : "").join("")}</span>
        <small>${esc(c.era || "")}${q != null ? ` · الاختبار ${q}/${(c.quiz || []).length}` : ""}</small></span>${end}</a>`;
  }

  function home(view) {
    const nst = chapters.reduce((a, c) => a + (c.stories || []).length, 0);
    const p = store.data.progress || {};
    const last = p.lastChapter && chapterById[p.lastChapter];
    const lastStory = p.lastStory && storyIndex[p.lastStory];
    const cur = last || chapters[0] || {};
    const pct = Math.round(((cur.num || 1) / Math.max(chapters.length, 1)) * 100);
    const contHref = last ? (p.mode === "book" ? "#book-" + last.id : "#read-" + (lastStory ? p.lastStory : last.id)) : "#read-" + (cur.id || "ch01");
    const show = chapters.slice(0, 5);
    if (last && !show.includes(last)) show.push(last);
    view.innerHTML = `<section class="home-head wrap">
      <div class="greet-row">
        <span class="avatar"><img src="img/khulood-mark.png" alt=""></span>
        <span class="grow"></span>
        <button class="circle" data-open="search" aria-label="بحث">${icon("search")}</button>
        <button class="circle" data-open="settings" aria-label="الإعدادات">${icon("settings")}</button>
      </div>
      <div class="home-grid">
        <div class="hello"><small>أهلًا بك في <b>خلود</b></small><h1>ماذا نقرأ<br>اليوم؟</h1></div>
        <a class="gcard" href="${contHref}">
          <span class="gcard-k">${last ? "تابع القراءة" : "ابدأ القراءة"}</span>
          <b class="gcard-n">${esc(cur.num || 1)}<small>/${chapters.length}</small></b>
          <span class="gcard-t">${esc(cur.short || cur.title || "")}</span>
          <span class="gcard-bar"><i style="width:${pct}%"></i></span>
          <span class="gcard-side">${icon("book")}</span>
        </a>
      </div>
      <div class="quick">
        <a class="gpill" href="#book-${cur.id || "ch01"}"><span class="ring">${icon("arrowup")}</span>افتح الكتاب</a>
        <div class="gpill stats"><span><small>القصص</small><b>${nst}</b></span><span><small>الآيات</small><b>${Object.keys(QURAN.ayat).length}</b></span></div>
      </div>
    </section>
    <section class="sheet"><div class="wrap">
      <div class="sheet-head"><h2>التبويبات</h2><a href="#chapters">عرض الكل ${icon("chev")}</a></div>
      <div class="cols"><span>التبويب والمصادر</span><span>القصص</span></div>
      <div class="rows">${show.map((c) => chapterRow(c, last && c === last)).join("")}</div>
      <div class="sheet-head"><h2>أدوات الباحث</h2><a href="#tools">الكل ${icon("chev")}</a></div>
      <div class="tiles">${toolCards()}</div>
      <div class="sheet-head"><h2>مفتاح الألوان</h2></div>
      <div class="key">${Object.entries(CATS).map(([k, c]) => `<div class="key-row" style="--cat:var(--c-${k})"><b>${c.color}</b><span><strong>${c.name}</strong>: ${c.short}</span></div>`).join("")}</div>
      ${window.AndroidTTS ? "" : `<p class="hint" style="text-align:center;margin-top:18px"><a href="${APK_URL}">تنزيل تطبيق أندرويد</a></p>`}
      ${footer()}
    </div></section>
    <a class="float-cta" href="${contHref}"><span class="ring">${icon("arrowup")}</span>${last ? "تابع القراءة" : "ابدأ القراءة"}</a>`;
  }

  function chaptersPage(view) {
    const p = store.data.progress || {};
    const last = p.lastChapter && chapterById[p.lastChapter];
    view.innerHTML = `${Core.pageHead("التبويبات", { sub: chapters.length + " تبويبًا", action: Core.circleBtn("search", "بحث", 'data-open="search"') })}
    <section class="sheet"><div class="wrap narrow">
      <div class="cols"><span>التبويب والمصادر</span><span>القصص</span></div>
      <div class="rows">${chapters.map((c) => chapterRow(c, last && c === last)).join("")}</div>
    </div></section>`;
  }

  function tools(view) {
    view.innerHTML = `${Core.pageHead("الأدوات", { action: Core.circleBtn("search", "بحث", 'data-open="search"') })}
    <section class="sheet"><div class="wrap narrow">
      <p class="hint">أدوات تساعدك على المقارنة بين الروايات، وتتبّع الأنساب والأزمنة، ومعرفة الأماكن ودرجة ثبوتها.</p>
      <div class="tiles">${toolCards()}
        ${toolCard({ href: "#", id: "toolSearch", ic: "search", t: "البحث", d: "في كل القصص والفصول", c: "#5b45a8" })}
        ${toolCard({ href: "about.html", ic: "info", t: "عن التطبيق", d: "المطوّر والخصوصية", c: "#1d7783" })}
      </div>
      <div class="sheet-head"><h2>مفتاح الألوان</h2></div>
      <div class="key">${Object.entries(CATS).map(([k, c]) => `<div class="key-row" style="--cat:var(--c-${k})"><b>${c.color}</b><span><strong>${c.name}</strong>: ${c.short}</span></div>`).join("")}</div>
      ${footer()}
    </div></section>`;
    $("#toolSearch", view).onclick = (e) => { e.preventDefault(); $("#searchBtn").click(); };
  }
  function footer() {
    return `<footer class="credits">
      <div class="credit-book"><img src="img/khulood-logo.webp" alt="خلود"><div><b>خلود</b> — موسوعة الأنبياء والرسل والصالحين<br>
        <small>ترتيب المهندس علاء الدين البشري عمر، صدقة جارية عن روح والده وأجداده وموتى المسلمين. جُمعت وحُررت بمساعدة الذكاء الاصطناعي مع مراجعة المصادر.</small></div></div>
      <div class="credit-co"><img src="img/bushra-tech.webp" alt="البشرى للتكنولوجيا"><div>من إنتاج<br><b>البشرى للتكنولوجيا</b><br><small dir="ltr">Al‑Bushra Technology · Building meaningful digital products</small></div></div>
      <div class="legal-links"><a class="btn" href="about.html">عن التطبيق والمطوّر</a><a class="btn" href="privacy.html">سياسة الخصوصية</a></div>
    </footer>`;
  }

  /* ---------- compare ---------- */
  function compare(view, id) {
    const items = X.compare;
    const cur = items.find((c) => c.id === id) || items[0];
    view.innerHTML = `<div class="wrap">
      <h1 class="page-title">محرك المقارنة الرباعي</h1>
      <p class="hint">الحدث الواحد في أربعة أعمدة متجاورة: الأخضر (الوحي)، الأحمر (الإسرائيليات)، الأزرق (التاريخ)، الأسود (التراث المسيحي) — لبيان هيمنة النص القرآني وتنزيهه للأنبياء.</p>
      <div class="cmp-tabs">${items.map((c) => `<button class="${c.id === cur.id ? "on" : ""}" data-id="${c.id}">${esc(c.title)}</button>`).join("")}</div>
      <div class="verdict"><b>خلاصة المقارنة: </b>${rich(cur.verdict)}</div>
      <div class="cmp-grid">${["islamic", "israiliyat", "history", "christian"].map((k) => {
        const col = cur.cols[k]; if (!col) return "";
        return `<div class="cmp-col" data-cat="${k}"><h4>${CATS[k].color} — ${CATS[k].name}</h4><div class="src">${esc(col.source)}</div><div>${rich(col.text)}</div></div>`;
      }).join("")}</div>
      ${cur.chapter && chapterById[cur.chapter] ? `<p style="margin-top:14px"><a class="btn primary" href="#read-${cur.chapter}">اقرأ التبويب كاملًا</a></p>` : ""}
    </div>`;
    $(".cmp-tabs", view).onclick = (e) => { const b = e.target.closest("button"); if (b) location.hash = "#compare-" + b.dataset.id; };
  }

  /* ---------- genealogy tree ---------- */
  function tree(view) {
    const T = X.tree;
    const KIND = { prophet: "#38a873,#17784a", seal: "#f8cf68,#e0a43a", group: "#4f86d6,#2a5ea8", ancestor: "#8fa3c4,#5d7398", person: "#9aa7bd,#6a7891" };
    view.innerHTML = `<div class="wrap">
      <h1 class="page-title">شجرة الأنساب</h1>
      <div class="seg viz-tabs" id="treeTabs"><button data-t="tree" class="on">الشجرة</button><button data-t="time">التسلسل الزمني</button></div>
      <div id="paneTree">
        <div class="legend viz-key">
          <span class="chip"><svg width="34" height="10"><line x1="0" y1="5" x2="34" y2="5" class="k-solid"/></svg>ثابت بالنص أو بإجماع النسابين</span>
          <span class="chip"><svg width="34" height="10"><line x1="0" y1="5" x2="34" y2="5" class="k-dash"/></svg>مختلف فيه</span>
        </div>
        <div class="vpanel" id="treeViz">
          <div class="vctl"><button class="circle" data-z="in" aria-label="تكبير">+</button><button class="circle" data-z="out" aria-label="تصغير">−</button><button class="circle" data-z="fit" aria-label="ملاءمة">⤢</button></div>
          <div class="vhint">اسحب للتحريك · اضغط على أي اسم</div>
        </div>
        <div class="icard" id="treeInfo"><span class="av sm" style="--av:linear-gradient(145deg,#8fa3c4,#5d7398)">؟</span><span class="grow"><b>اضغط على أي اسم</b><small>لترى نسبه ودرجة ثبوته. «لا تُملأ الفجوات بأنساب لا أصل لها».</small></span></div>
      </div>
      <div id="paneTime" hidden>
        <ol class="stepper">${T.timeline.map((e, i) => `<li><span class="dot">${i + 1}</span><div class="step"><div class="step-h"><b>${esc(e.era)}</b><span class="cert">${esc(e.certainty)}</span></div>
          <small>${esc(e.date)}</small><div class="items">${e.items.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div></li>`).join("")}</ol>
      </div>
    </div>`;
    $("#treeTabs", view).onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$("#treeTabs button", view).forEach((x) => x.classList.toggle("on", x === b));
      $("#paneTree", view).hidden = b.dataset.t !== "tree"; $("#paneTime", view).hidden = b.dataset.t !== "time";
    };

    const W = 150, H = 74, NW = 132, NH = 42;
    const pos = (n) => ({ x: 70 + n.x * W, y: 46 + n.y * H });
    const byId = Object.fromEntries(T.nodes.map((n) => [n.id, n]));
    const parentEdge = {};
    T.edges.forEach((e) => { if (e.rel !== "sibling") parentEdge[e.to] = e; });
    const maxX = Math.max(...T.nodes.map((n) => n.x)), maxY = Math.max(...T.nodes.map((n) => n.y));
    const vw = 140 + maxX * W + NW, vh = 92 + maxY * H + NH;
    const box = $("#treeViz", view);
    const bw = box.clientWidth, hgt = Math.min(Math.max(window.innerHeight - 330, 400), 700);
    const svg = d3.select(box).insert("svg", ":first-child").attr("height", hgt).attr("viewBox", `0 0 ${bw} ${hgt}`);
    const defs = svg.append("defs");
    defs.append("pattern").attr("id", "dots").attr("width", 22).attr("height", 22).attr("patternUnits", "userSpaceOnUse")
      .append("circle").attr("cx", 2).attr("cy", 2).attr("r", 1.2).attr("fill", "rgba(255,255,255,.09)");
    svg.append("rect").attr("width", bw).attr("height", hgt).attr("fill", "url(#dots)");
    const g = svg.append("g");
    const edgeSel = [], nodeSel = {};
    T.edges.forEach((e) => {
      const a = pos(byId[e.from]), b = pos(byId[e.to]);
      let d;
      if (e.rel === "sibling") d = `M${a.x - NW / 2},${a.y} L${b.x + NW / 2},${b.y}`;
      else { const my = (a.y + NH / 2 + b.y - NH / 2) / 2; d = `M${a.x},${a.y + NH / 2} C${a.x},${my} ${b.x},${my} ${b.x},${b.y - NH / 2}`; }
      const el = g.append("path").attr("d", d).attr("class", "tedge " + (e.type === "dashed" ? "dashed" : ""));
      edgeSel.push({ e, el });
    });
    T.nodes.forEach((n) => {
      const p = pos(n);
      const ng = g.append("g").attr("class", "tnode " + n.kind).attr("transform", `translate(${p.x - NW / 2},${p.y - NH / 2})`);
      ng.append("rect").attr("width", NW).attr("height", NH).attr("rx", NH / 2);
      const [c1, c2] = (KIND[n.kind] || KIND.person).split(",");
      const gid = "g-" + n.id;
      const lg = defs.append("linearGradient").attr("id", gid).attr("x1", 0).attr("y1", 0).attr("x2", 1).attr("y2", 1);
      lg.append("stop").attr("offset", 0).attr("stop-color", c1); lg.append("stop").attr("offset", 1).attr("stop-color", c2);
      ng.append("circle").attr("cx", NW - NH / 2).attr("cy", NH / 2).attr("r", NH / 2 - 5).attr("fill", `url(#${gid})`);
      ng.append("text").attr("class", "tini").attr("x", NW - NH / 2).attr("y", NH / 2 + 5).attr("text-anchor", "middle").text([...n.label.replace(/^ال/, "")][0] || "");
      ng.append("text").attr("class", "tlbl").attr("x", (NW - NH) / 2 + 2).attr("y", NH / 2 + 5).attr("text-anchor", "middle").text(n.label.length > 13 ? n.label.slice(0, 12) + "…" : n.label);
      ng.on("click", (ev) => { ev.stopPropagation(); select(n); focusOn(n); });
      nodeSel[n.id] = ng;
    });
    function select(n) {
      // light up the chain of ancestors back to the root
      const chain = new Set([n.id]); const path = new Set();
      let cur = n.id, guard = 0;
      while (parentEdge[cur] && guard++ < 80) { path.add(parentEdge[cur]); cur = parentEdge[cur].from; chain.add(cur); }
      svg.classed("focus", true);
      Object.entries(nodeSel).forEach(([id, s]) => s.classed("lit", chain.has(id)).classed("sel", id === n.id));
      edgeSel.forEach(({ e, el }) => el.classed("lit", path.has(e)));
      const pe = parentEdge[n.id];
      const [c1, c2] = (KIND[n.kind] || KIND.person).split(",");
      $("#treeInfo", view).innerHTML = `<span class="av sm" style="--av:linear-gradient(145deg,${c1},${c2})">${esc([...n.label.replace(/^ال/, "")][0] || "")}</span>
        <span class="grow"><b>${esc(n.label)}</b><small>${esc(n.note || "")}</small>
        ${pe ? `<small class="edge-note"><span class="cert ${pe.type === "dashed" ? "warn" : "ok"}">${pe.type === "dashed" ? "نسب غير قطعي" : "نسب ثابت"}</span> ${esc(byId[pe.from].label)}: ${esc(pe.note || "")}</small>` : ""}
        ${n.ch && chapterById[n.ch] ? `<a class="pay" href="#read-${n.ch}">اقرأ التبويب</a>` : ""}</span>`;
    }
    svg.on("click", () => { svg.classed("focus", false); });
    const zoom = d3.zoom().scaleExtent([0.25, 2.5]).on("zoom", (ev) => g.attr("transform", ev.transform));
    svg.call(zoom);
    const fitK = Math.max(.3, Math.min(1, bw / vw, hgt / vh));
    const fit = () => svg.transition().duration(450).call(zoom.transform, d3.zoomIdentity.translate((bw - vw * fitK) / 2, 8).scale(fitK));
    // phones open readable, centred on Adam at the top; wide screens show the whole tree
    const startK = bw < 700 ? .85 : Math.max(fitK, .6);
    const root = pos(T.nodes[0]);
    svg.call(zoom.transform, d3.zoomIdentity.translate(bw / 2 - root.x * startK, 14).scale(startK));
    const focusOn = (n) => {
      const k = Math.max(d3.zoomTransform(svg.node()).k, .85), q = pos(n);
      svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity.translate(bw / 2 - q.x * k, hgt / 2 - q.y * k).scale(k));
    };
    box.querySelector(".vctl").onclick = (e) => {
      const b = e.target.closest("[data-z]"); if (!b) return;
      if (b.dataset.z === "fit") fit(); else svg.transition().duration(250).call(zoom.scaleBy, b.dataset.z === "in" ? 1.35 : 1 / 1.35);
    };
  }

  /* ---------- atlas ---------- */
  const GRADES = { qati: ["قطعي", "ثابت بالنص والتواتر", "#4fd19a"], rajih: ["راجح", "ترجيح أثري وتاريخي", "#7fb2ff"], zanni: ["ظني", "تعيين غير جازم", "#ffad5c"] };
  let worldCache = null;
  async function atlas(view) {
    const count = (k) => X.places.filter((p) => p.grade === k).length;
    view.innerHTML = `<div class="wrap">
      <h1 class="page-title">الأطلس المحقق</h1>
      <div class="legend viz-key" id="gradeFilter">${Object.entries(GRADES).map(([k, g]) => `<span class="chip toggle" data-g="${k}"><i style="background:${g[2]}"></i><b>${g[0]}</b> ${count(k)}</span>`).join("")}</div>
      <div class="vpanel" id="atlasViz"><div class="empty" style="color:#b8c7e0">جارٍ تحميل الخريطة…</div></div>
      <div class="icard" id="atlasInfo"><span class="av sm" style="--av:linear-gradient(145deg,#4f86d6,#2a5ea8)">${icon("map")}</span><span class="grow"><b>اضغط على أي موقع</b><small>لتعرف درجة توثيقه والأعلام المرتبطين به. كبّر الخريطة لتظهر الأسماء.</small></span></div>
      ${Object.keys(GRADES).map((k) => `<div class="sheet-head"><h2>${GRADES[k][0]} <span class="count">${count(k)}</span></h2><small class="hint">${GRADES[k][1]}</small></div>
        <div class="rows places">${X.places.filter((p) => p.grade === k).map((p) => `<a class="row" href="#" data-p="${p.id}"><span class="av sm" style="--av:${GRADES[k][2]}">${esc([...p.name.replace(/^ال/, "")][0])}</span>
          <span class="grow"><b>${esc(p.name)}</b><small>${esc(p.people || p.note.slice(0, 60))}</small></span>${icon("chev")}</a>`).join("")}</div>`).join("")}
    </div>`;
    if (!worldCache) worldCache = await fetch("vendor/countries-50m.json").then((r) => r.json()).catch(() => null);
    const box = $("#atlasViz", view);
    if (!box) return;
    box.innerHTML = `<div class="vctl"><button class="circle" data-z="in" aria-label="تكبير">+</button><button class="circle" data-z="out" aria-label="تصغير">−</button><button class="circle" data-z="fit" aria-label="ملاءمة">⤢</button></div>`;
    const w = box.clientWidth, h = Math.min(Math.max(window.innerHeight - 330, 380), 620);
    const proj = d3.geoMercator().center([42, 26]).scale(w * 1.55).translate([w / 2, h / 2]);
    const path = d3.geoPath(proj);
    const svg = d3.select(box).insert("svg", ":first-child").attr("height", h).attr("viewBox", `0 0 ${w} ${h}`);
    const defs = svg.append("defs");
    const glow = defs.append("filter").attr("id", "glow").attr("x", "-100%").attr("y", "-100%").attr("width", "300%").attr("height", "300%");
    glow.append("feGaussianBlur").attr("stdDeviation", 3).attr("result", "b");
    const fm = glow.append("feMerge"); fm.append("feMergeNode").attr("in", "b"); fm.append("feMergeNode").attr("in", "SourceGraphic");
    const g = svg.append("g");
    if (worldCache) {
      const land = topojson.feature(worldCache, worldCache.objects.countries);
      g.append("g").selectAll("path").data(land.features).join("path").attr("d", path).attr("class", "land");
      g.append("path").datum(d3.geoGraticule().step([5, 5])()).attr("d", path).attr("class", "grat");
    }
    const hidden = new Set();
    const pins = g.append("g");
    let curK = 1, selected = null;
    function draw() {
      const k = curK;
      pins.selectAll("*").remove();
      X.places.filter((p) => !hidden.has(p.grade)).forEach((p) => {
        const [x, y] = proj([p.lon, p.lat]);
        const col = GRADES[p.grade][2];
        const grp = pins.append("g").attr("class", "pin-g" + (selected === p ? " sel" : "")).style("cursor", "pointer").on("click", (ev) => { ev.stopPropagation(); show(p); });
        grp.append("circle").attr("cx", x).attr("cy", y).attr("r", 13 / k).attr("fill", col).attr("opacity", .18);
        grp.append("circle").attr("cx", x).attr("cy", y).attr("r", 5.5 / k).attr("fill", col).attr("stroke", "#0c1a33").attr("stroke-width", 1.5 / k).attr("filter", "url(#glow)");
        if (k >= 2.2 || selected === p) {
          grp.append("text").attr("x", x).attr("y", y - 11 / k).attr("text-anchor", "middle").attr("class", "pin-label").style("font-size", 12 / k + "px").style("stroke-width", 3.5 / k + "px").text(p.name);
        }
      });
    }
    function show(p) {
      selected = p; draw();
      const col = GRADES[p.grade][2];
      $("#atlasInfo", view).innerHTML = `<span class="av sm" style="--av:${col}">${esc([...p.name.replace(/^ال/, "")][0])}</span><span class="grow"><b>${esc(p.name)}</b>
        <small><span class="cert" style="background:${col}33;color:inherit">${GRADES[p.grade][0]}: ${GRADES[p.grade][1]}</span></small><small>${esc(p.note)}</small>
        ${p.people ? `<small>الأعلام: ${esc(p.people)}</small>` : ""}${p.ch && chapterById[p.ch] ? `<a class="pay" href="#read-${p.ch}">اقرأ التبويب</a>` : ""}</span>`;
    }
    const zoom = d3.zoom().scaleExtent([0.6, 14]).on("zoom", (ev) => { g.attr("transform", ev.transform); if (Math.abs(ev.transform.k - curK) > 0.05) { curK = ev.transform.k; draw(); } });
    svg.call(zoom);
    svg.on("click", () => { selected = null; draw(); });
    draw();
    box.querySelector(".vctl").onclick = (e) => {
      const b = e.target.closest("[data-z]"); if (!b) return;
      if (b.dataset.z === "fit") svg.transition().duration(450).call(zoom.transform, d3.zoomIdentity);
      else svg.transition().duration(250).call(zoom.scaleBy, b.dataset.z === "in" ? 1.6 : 1 / 1.6);
    };
    $("#gradeFilter", view).onclick = (e) => {
      const c = e.target.closest("[data-g]"); if (!c) return;
      hidden.has(c.dataset.g) ? hidden.delete(c.dataset.g) : hidden.add(c.dataset.g);
      c.classList.toggle("off"); draw();
    };
    view.querySelectorAll(".places").forEach((list) => list.onclick = (e) => {
      const c = e.target.closest("[data-p]"); if (!c) return;
      e.preventDefault();
      const p = X.places.find((x) => x.id === c.dataset.p); show(p);
      const [x, y] = proj([p.lon, p.lat]);
      svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(w / 2 - x * 4, h / 2 - y * 4).scale(4));
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* ---------- saved ---------- */
  function saved(view) {
    const d = store.data;
    const favs = Object.keys(d.favorites).filter((id) => storyIndex[id]).sort((a, b) => d.favorites[b] - d.favorites[a]);
    const marks = Object.entries(d.bookmarks).sort((a, b) => b[1].ts - a[1].ts);
    const fb = Core.auth.mode === "firebase";
    view.innerHTML = `<div class="wrap narrow">
      <h1 class="page-title">محفوظاتي</h1>
      <p class="hint">${Core.auth.user ? "متزامنة مع حسابك على كل أجهزتك." : fb ? `محفوظة على هذا الجهاز. <a href="#" id="loginLink">سجّل الدخول</a> لمزامنتها بين أجهزتك.` : `محفوظة على هذا الجهاز تلقائيًا.${window.AndroidTTS ? "" : ` <a href="#" id="loginLink">نسخة احتياطية</a>`}`}</p>
      <h2 class="section-title">أماكن التوقف <span class="count">${marks.length}</span></h2>
      <div class="saved-list">${marks.length ? marks.map(([k, m]) => `<div class="mark-row"><span class="ci" style="color:var(--gold-ink)">${icon("bookmark")}</span>
        <a href="${m.type === "book" ? `#book-${m.chapter}-p${m.page}` : `#read-${m.story || m.chapter}`}"><b>${esc(m.title)}</b><small>${esc(m.chTitle || "")} · ${m.type === "book" ? "الكتاب" : "المقالات"}</small></a>
        <button class="icon-btn" data-del="${esc(k)}" aria-label="حذف العلامة">${icon("trash")}</button></div>`).join("") : `<div class="empty">لا توجد علامات بعد. اضغط «توقفت هنا» تحت أي قصة، أو «حفظ الصفحة» في الكتاب.</div>`}</div>
      <h2 class="section-title">القصص المفضلة <span class="count">${favs.length}</span></h2>
      <div class="article">${favs.length ? favs.map((id) => { const { story, chapter } = storyIndex[id]; return `<div class="kicker" style="font-family:var(--ui);margin-top:14px"><a href="#read-${id}">${esc(chapter.title)}</a></div>` + Reader.storyHTML(story, chapter); }).join("") : `<div class="empty" style="font-family:var(--ui);font-size:15px">لا توجد قصص مفضلة بعد. اضغط زر «المفضلة» تحت أي قصة.</div>`}</div>
    </div>`;
    view.onclick = (e) => {
      const del = e.target.closest("[data-del]");
      if (del) { store.removeBookmark(del.dataset.del); saved(view); return; }
      if (e.target.id === "loginLink") { e.preventDefault(); Core.openAuth(); return; }
      const act = e.target.closest("[data-act]");
      if (!act) return;
      const el = act.closest(".story"); const s = storyIndex[el.dataset.id];
      if (act.dataset.act === "fav") { store.toggleFav(el.dataset.id); saved(view); }
      else if (act.dataset.act === "listen") Audio_.playQueue([{ el, body: el.querySelector(".body"), id: s.story.id, chapter: s.chapter.id, title: s.story.title, sub: CATS[s.story.cat].name }]);
      else if (act.dataset.act === "mark") { store.setBookmark("read:" + s.chapter.id, { type: "read", chapter: s.chapter.id, story: s.story.id, title: s.story.title, chTitle: s.chapter.title }); saved(view); }
      else if (act.dataset.act === "share") location.hash = "#read-" + s.story.id;
    };
  }

  /* ---------- search ---------- */
  const norm = (s) => String(s || "").replace(/[ً-ْٰ۟-ۭ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\{\{[^}]+\}\}/g, " ");
  let index = null;
  function buildIndex() {
    index = [];
    chapters.forEach((c) => {
      (c.stories || []).forEach((s) => index.push({ href: `#read-${s.id}`, title: s.title, ctx: c.title, cat: s.cat, text: norm(s.title + " " + (s.body || []).join(" ") + " " + (s.source || "")) }));
      (c.sections || []).forEach((s) => index.push({ href: `#read-${c.id}`, title: s.h, ctx: c.title, cat: null, text: norm(s.h + " " + (s.p || []).join(" ")) }));
    });
  }
  function search(q) {
    if (!index) buildIndex();
    const nq = norm(q).trim();
    if (nq.length < 2) return [];
    const terms = nq.split(/\s+/);
    return index.map((it) => {
      let score = 0;
      for (const t of terms) { const i = it.text.indexOf(t); if (i < 0) return null; score += norm(it.title).includes(t) ? 5 : 1; }
      const i = it.text.indexOf(terms[0]);
      return Object.assign({ score, snip: it.text.slice(Math.max(0, i - 50), i + 90) }, it);
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 40);
  }
  function wireSearch() {
    const inp = $("#searchInput"), out = $("#searchResults");
    let t;
    inp.oninput = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const res = search(inp.value);
        const terms = norm(inp.value).trim().split(/\s+/).filter(Boolean);
        out.innerHTML = res.length ? res.map((r) => `<a class="sr" href="${r.href}" style="--cat:${r.cat ? `var(--c-${r.cat})` : "var(--line)"}"><b>${esc(r.title)}</b><small>${esc(r.ctx)}</small>
          <small>…${terms.reduce((s, x) => s.split(esc(x)).join(`<mark>${esc(x)}</mark>`), esc(r.snip))}…</small></a>`).join("") : inp.value.trim().length > 1 ? `<div class="empty">لا نتائج</div>` : "";
      }, 120);
    };
    out.onclick = (e) => { if (e.target.closest("a")) Core.closeModal("searchModal"); };
  }

  window.Explore = { footer, tools, chaptersPage, home, compare, tree, atlas, saved, wireSearch };
})();
