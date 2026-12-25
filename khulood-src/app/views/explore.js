// Comparison, family tree, atlas with journeys, chronology.
import { $, $$, esc, icon, loadD3 } from "../lib.js";
import { CATS, chapterById, compare, tree as T, places, journeys, chronology, rich, refChip, prophetById } from "../data.js";
import { pageHead, secHead } from "../ui.js";

/* ---------- comparison ---------- */
export function comparePage(view, id) {
  const cur = compare.find((c) => c.id === id) || compare[0];
  if (!cur) { view.innerHTML = pageHead("المقارنة الرباعية", { back: "#tools" }) + `<section class="sheet"><div class="wrap empty">لا توجد مقارنات بعد.</div></section>`; return; }
  view.innerHTML = `${pageHead("المقارنة الرباعية", { back: "#tools", sub: `${compare.length} موضوعًا` })}
  <section class="sheet"><div class="wrap">
    <p class="hint">الحدث الواحد في أربعة أعمدة: الأخضر (الوحي)، والأحمر (الإسرائيليات)، والأزرق (التاريخ)، والأسود (التراث المسيحي)، لبيان هيمنة النص القرآني وتنزيهه للأنبياء.</p>
    <div class="chips scroll" id="cmpTabs" role="tablist">${compare.map((c) => `<button class="chip ${c.id === cur.id ? "on" : ""}" role="tab" aria-selected="${c.id === cur.id}" data-id="${c.id}">${esc(c.title)}</button>`).join("")}</div>
    ${secHead(esc(cur.title))}
    <div class="verdict"><b>خلاصة المقارنة: </b>${rich(cur.verdict)}</div>
    <div class="cmp-grid">${["islamic", "israiliyat", "history", "christian"].map((k) => {
      const col = cur.cols[k]; if (!col) return "";
      return `<div class="cmp-col" data-cat="${k}"><h4>${CATS[k].color}: ${CATS[k].name}</h4><div class="src">${esc(col.source)}</div><div>${rich(col.text)}</div></div>`;
    }).join("")}</div>
    ${cur.chapter && chapterById[cur.chapter] ? `<div class="btn-row"><a class="btn gold" href="#read-${cur.chapter}">اقرأ التبويب كاملًا</a></div>` : ""}
  </div></section>`;
  $("#cmpTabs", view).onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) location.hash = "#compare-" + b.dataset.id; };
  const on = $("#cmpTabs .on", view); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
}

/* ---------- family tree ---------- */
const KIND = { prophet: "#38a873,#17784a", seal: "#f8cf68,#e0a43a", group: "#4f86d6,#2a5ea8", ancestor: "#8fa3c4,#5d7398", person: "#9aa7bd,#6a7891" };
const initial = (label) => [...String(label).replace(/^ال/, "").replace(/^[أإآٱ]/, "ا")][0] || "";

export async function treePage(view) {
  view.innerHTML = `${pageHead("شجرة الأنساب", { back: "#tools", sub: "الثابت بخط متصل، والمختلف فيه متقطع" })}
  <section class="sheet"><div class="wrap">
    <div class="chips" style="margin-bottom:12px">
      <span class="chip"><svg width="34" height="10" aria-hidden="true"><line x1="0" y1="5" x2="34" y2="5" class="k-solid"/></svg>ثابت بالنص أو بإجماع النسابين</span>
      <span class="chip"><svg width="34" height="10" aria-hidden="true"><line x1="0" y1="5" x2="34" y2="5" class="k-dash"/></svg>مختلف فيه</span>
    </div>
    <div class="vpanel" id="treeViz">
      <div class="vctl"><button class="circle" data-z="in" aria-label="تكبير">${icon("plus")}</button><button class="circle" data-z="out" aria-label="تصغير">${icon("minus")}</button><button class="circle" data-z="fit" aria-label="ملاءمة">${icon("maximize-2")}</button></div>
      <div class="vhint">اسحب للتحريك · اضغط على أي اسم</div>
    </div>
    <div class="icard" id="treeInfo"><span class="av sm" style="--av:linear-gradient(145deg,#8fa3c4,#5d7398)">${icon("info")}</span><span class="grow"><b>اضغط على أي اسم</b><small>لترى نسبه ودرجة ثبوته، وتضيء سلسلته إلى آدم. «لا تُملأ الفجوات بأنساب لا أصل لها».</small></span></div>
    <div class="btn-row"><a class="btn" href="#chronology">${icon("history", "sm")}التسلسل الزمني</a><a class="btn" href="#prophets">${icon("users-round", "sm")}ملفات الأنبياء</a></div>
  </div></section>`;
  await loadD3();
  const d3 = window.d3;
  const W = 150, H = 74, NW = 132, NH = 42;
  const pos = (n) => ({ x: 70 + n.x * W, y: 46 + n.y * H });
  const byId = Object.fromEntries(T.nodes.map((n) => [n.id, n]));
  const parentEdge = {};
  T.edges.forEach((e) => { if (e.rel !== "sibling") parentEdge[e.to] = e; });
  const maxX = Math.max(...T.nodes.map((n) => n.x)), maxY = Math.max(...T.nodes.map((n) => n.y));
  const vw = 140 + maxX * W + NW, vh = 92 + maxY * H + NH;
  const box = $("#treeViz", view);
  if (!box) return;
  const bw = box.clientWidth, hgt = Math.min(Math.max(window.innerHeight - 330, 400), 700);
  const svg = d3.select(box).insert("svg", ":first-child").attr("height", hgt).attr("viewBox", `0 0 ${bw} ${hgt}`).attr("role", "img").attr("aria-label", "شجرة أنساب الأنبياء");
  const defs = svg.append("defs");
  defs.append("pattern").attr("id", "dots").attr("width", 22).attr("height", 22).attr("patternUnits", "userSpaceOnUse")
    .append("circle").attr("cx", 2).attr("cy", 2).attr("r", 1.2).attr("fill", "rgba(255,255,255,.09)");
  svg.append("rect").attr("width", bw).attr("height", hgt).attr("fill", "url(#dots)");
  const g = svg.append("g");
  const edges = [], nodes = {};
  T.edges.forEach((e) => {
    const a = pos(byId[e.from]), b = pos(byId[e.to]);
    let d;
    if (e.rel === "sibling") d = `M${a.x - NW / 2},${a.y} L${b.x + NW / 2},${b.y}`;
    else { const my = (a.y + NH / 2 + b.y - NH / 2) / 2; d = `M${a.x},${a.y + NH / 2} C${a.x},${my} ${b.x},${my} ${b.x},${b.y - NH / 2}`; }
    edges.push({ e, el: g.append("path").attr("d", d).attr("class", "tedge " + (e.type === "dashed" ? "dashed" : "")) });
  });
  T.nodes.forEach((n) => {
    const p = pos(n);
    const ng = g.append("g").attr("class", "tnode " + n.kind).attr("transform", `translate(${p.x - NW / 2},${p.y - NH / 2})`).attr("tabindex", 0).attr("role", "button").attr("aria-label", n.label);
    ng.append("rect").attr("width", NW).attr("height", NH).attr("rx", NH / 2);
    const [c1, c2] = (KIND[n.kind] || KIND.person).split(",");
    const lg = defs.append("linearGradient").attr("id", "g-" + n.id).attr("x1", 0).attr("y1", 0).attr("x2", 1).attr("y2", 1);
    lg.append("stop").attr("offset", 0).attr("stop-color", c1); lg.append("stop").attr("offset", 1).attr("stop-color", c2);
    ng.append("circle").attr("cx", NW - NH / 2).attr("cy", NH / 2).attr("r", NH / 2 - 5).attr("fill", `url(#g-${n.id})`);
    ng.append("text").attr("class", "tini").attr("x", NW - NH / 2).attr("y", NH / 2 + 5).attr("text-anchor", "middle").text(initial(n.label));
    ng.append("text").attr("class", "tlbl").attr("x", (NW - NH) / 2 + 2).attr("y", NH / 2 + 5).attr("text-anchor", "middle").text(n.label.length > 13 ? n.label.slice(0, 12) + "…" : n.label);
    ng.on("click", (ev) => { ev.stopPropagation(); select(n); focusOn(n); });
    ng.on("keydown", (ev) => { if (ev.key === "Enter") { select(n); focusOn(n); } });
    nodes[n.id] = ng;
  });
  function select(n) {
    const chain = new Set([n.id]), path = new Set();
    let cur = n.id, guard = 0;
    while (parentEdge[cur] && guard++ < 80) { path.add(parentEdge[cur]); cur = parentEdge[cur].from; chain.add(cur); }
    svg.classed("focus", true);
    Object.entries(nodes).forEach(([id, s]) => s.classed("lit", chain.has(id)).classed("sel", id === n.id));
    edges.forEach(({ e, el }) => el.classed("lit", path.has(e)));
    const pe = parentEdge[n.id], [c1, c2] = (KIND[n.kind] || KIND.person).split(",");
    const prof = prophetById[n.id];
    $("#treeInfo", view).innerHTML = `<span class="av sm" style="--av:linear-gradient(145deg,${c1},${c2})">${esc(initial(n.label))}</span>
      <span class="grow"><b>${esc(n.label)}</b><small>${esc(n.note || "")}</small>
      ${pe ? `<small><span class="cert ${pe.type === "dashed" ? "warn" : "ok"}">${pe.type === "dashed" ? "نسب غير قطعي" : "نسب ثابت"}</span> ${esc(byId[pe.from].label)}: ${esc(pe.note || "")}</small>` : ""}
      <span class="btn-row" style="margin:6px 0 0">${prof ? `<a class="pay" href="#prophet-${prof.id}">ملف ${esc(prof.name)}</a>` : ""}${n.ch && chapterById[n.ch] ? `<a class="btn sm" href="#read-${n.ch}">اقرأ التبويب</a>` : ""}</span></span>`;
  }
  svg.on("click", () => svg.classed("focus", false));
  const zoom = d3.zoom().scaleExtent([0.25, 2.5]).on("zoom", (ev) => g.attr("transform", ev.transform));
  svg.call(zoom);
  const fitK = Math.max(0.3, Math.min(1, bw / vw, hgt / vh));
  const fit = () => svg.transition().duration(450).call(zoom.transform, d3.zoomIdentity.translate((bw - vw * fitK) / 2, 8).scale(fitK));
  const startK = bw < 700 ? 0.85 : Math.max(fitK, 0.6), root = pos(T.nodes[0]);
  svg.call(zoom.transform, d3.zoomIdentity.translate(bw / 2 - root.x * startK, 14).scale(startK));
  const focusOn = (n) => {
    const k = Math.max(d3.zoomTransform(svg.node()).k, 0.85), q = pos(n);
    svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity.translate(bw / 2 - q.x * k, hgt / 2 - q.y * k).scale(k));
  };
  box.querySelector(".vctl").onclick = (e) => {
    const b = e.target.closest("[data-z]"); if (!b) return;
    if (b.dataset.z === "fit") fit(); else svg.transition().duration(250).call(zoom.scaleBy, b.dataset.z === "in" ? 1.35 : 1 / 1.35);
  };
}

/* ---------- atlas + journeys ---------- */
export const PGRADES = { qati: ["قطعي", "ثابت بالنص والتواتر", "#4fd19a"], rajih: ["راجح", "ترجيح أثري وتاريخي", "#7fb2ff"], zanni: ["ظني", "تعيين غير جازم", "#ffad5c"] };
let worldCache = null;

export async function atlasPage(view, jid) {
  const count = (k) => places.filter((p) => p.grade === k).length;
  const J = journeys.find((j) => j.id === jid) || null;
  view.innerHTML = `${pageHead("الأطلس والرحلات", { back: "#tools", sub: `${places.length} موقعًا · ${journeys.length} رحلات` })}
  <section class="sheet"><div class="wrap">
    <div class="chips scroll" id="jTabs" role="tablist"><button class="chip ${J ? "" : "on"}" data-j="">${icon("map-pin", "sm")}كل المواقع</button>${journeys.map((j) => `<button class="chip ${J && J.id === j.id ? "on" : ""}" data-j="${j.id}"><i class="dot" style="background:${j.color}"></i>${esc(j.title)}</button>`).join("")}</div>
    <div class="chips" id="gradeFilter" style="margin:4px 0 12px" ${J ? "hidden" : ""}>${Object.entries(PGRADES).map(([k, g]) => `<span class="chip toggle" data-g="${k}" role="button"><i class="dot" style="background:${g[2]}"></i>${g[0]} <span class="n">${count(k)}</span></span>`).join("")}</div>
    <div class="vpanel" id="atlasViz"><div class="empty" style="color:#b8c7e0">جارٍ تحميل الخريطة…</div></div>
    <div id="atlasBelow"></div>
  </div></section>`;
  $("#jTabs", view).onclick = (e) => { const b = e.target.closest("[data-j]"); if (b) location.hash = b.dataset.j ? "#atlas-" + b.dataset.j : "#atlas"; };
  await loadD3();
  const d3 = window.d3;
  if (!worldCache) worldCache = await fetch("vendor/countries-50m.json").then((r) => r.json()).catch(() => null);
  const box = $("#atlasViz", view);
  if (!box) return;
  box.innerHTML = `<div class="vctl"><button class="circle" data-z="in" aria-label="تكبير">${icon("plus")}</button><button class="circle" data-z="out" aria-label="تصغير">${icon("minus")}</button><button class="circle" data-z="fit" aria-label="ملاءمة">${icon("maximize-2")}</button></div>`;
  const w = box.clientWidth, h = Math.min(Math.max(window.innerHeight - 330, 380), 620);
  const proj = d3.geoMercator().center(J ? [37, 26] : [42, 26]).scale(w * 1.55).translate([w / 2, h / 2]);
  const path = d3.geoPath(proj);
  const svg = d3.select(box).insert("svg", ":first-child").attr("height", h).attr("viewBox", `0 0 ${w} ${h}`).attr("role", "img").attr("aria-label", "خريطة الأماكن");
  const glow = svg.append("defs").append("filter").attr("id", "glow").attr("x", "-100%").attr("y", "-100%").attr("width", "300%").attr("height", "300%");
  glow.append("feGaussianBlur").attr("stdDeviation", 3).attr("result", "b");
  const fm = glow.append("feMerge"); fm.append("feMergeNode").attr("in", "b"); fm.append("feMergeNode").attr("in", "SourceGraphic");
  const g = svg.append("g");
  if (worldCache) {
    const land = window.topojson.feature(worldCache, worldCache.objects.countries);
    g.append("g").selectAll("path").data(land.features).join("path").attr("d", path).attr("class", "land");
    g.append("path").datum(d3.geoGraticule().step([5, 5])()).attr("d", path).attr("class", "grat");
  }
  const layer = g.append("g");
  const hidden = new Set();
  let k = 1, selected = null;
  const below = $("#atlasBelow", view);

  function drawPlaces() {
    layer.selectAll("*").remove();
    places.filter((p) => !hidden.has(p.grade)).forEach((p) => {
      const [x, y] = proj([p.lon, p.lat]), col = PGRADES[p.grade][2];
      const grp = layer.append("g").style("cursor", "pointer").on("click", (ev) => { ev.stopPropagation(); showPlace(p); });
      grp.append("circle").attr("cx", x).attr("cy", y).attr("r", 13 / k).attr("fill", col).attr("opacity", 0.18);
      grp.append("circle").attr("cx", x).attr("cy", y).attr("r", 5.5 / k).attr("fill", col).attr("stroke", selected === p ? "#fff" : "#0c1a33").attr("stroke-width", 1.5 / k).attr("filter", "url(#glow)");
      if (k >= 2.2 || selected === p) grp.append("text").attr("x", x).attr("y", y - 11 / k).attr("text-anchor", "middle").attr("class", "pin-label").style("font-size", 12 / k + "px").style("stroke-width", 3.5 / k + "px").text(p.name);
    });
  }
  function drawJourney() {
    layer.selectAll("*").remove();
    const pts = J.stops.map((s) => proj([s.lon, s.lat]));
    J.legs.forEach((lg) => {
      const [a, b] = [pts[lg.from], pts[lg.to]];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
      const bend = 0.18, cx = mx - dy * bend, cy = my + dx * bend;
      layer.append("path").attr("d", `M${a[0]},${a[1]} Q${cx},${cy} ${b[0]},${b[1]}`).attr("class", "jpath anim " + (lg.grade === "zanni" ? "zanni" : ""))
        .attr("stroke", J.color).attr("stroke-width", 3 / k).style("stroke-dasharray", lg.grade === "zanni" ? `${8 / k} ${7 / k}` : `${14 / k} ${4 / k}`);
    });
    J.stops.forEach((s, i) => {
      const [x, y] = pts[i];
      layer.append("circle").attr("cx", x).attr("cy", y).attr("r", 11 / k).attr("fill", J.color).attr("stroke", "#fff").attr("stroke-width", 2 / k).attr("filter", "url(#glow)");
      layer.append("text").attr("x", x).attr("y", y + 4.5 / k).attr("text-anchor", "middle").attr("class", "stop-n").style("font-size", 12 / k + "px").text(i + 1);
      layer.append("text").attr("x", x).attr("y", y - 15 / k).attr("text-anchor", "middle").attr("class", "pin-label").style("font-size", 12 / k + "px").style("stroke-width", 3.5 / k + "px").text(s.name);
    });
  }
  const draw = () => (J ? drawJourney() : drawPlaces());
  function showPlace(p) {
    selected = p; draw();
    const col = PGRADES[p.grade][2];
    below.querySelector("#atlasInfo").innerHTML = `<span class="av sm" style="--av:${col};color:#0c1a33">${esc(initial(p.name))}</span><span class="grow"><b>${esc(p.name)}</b>
      <small><span class="cert ${p.grade === "qati" ? "ok" : p.grade === "rajih" ? "mid" : "warn"}">${PGRADES[p.grade][0]}: ${PGRADES[p.grade][1]}</span></small><small>${esc(p.note)}</small>
      ${p.people ? `<small>الأعلام: ${esc(p.people)}</small>` : ""}${p.ch && chapterById[p.ch] ? `<a class="pay" href="#read-${p.ch}">اقرأ التبويب</a>` : ""}</span>`;
  }

  if (J) {
    const who = prophetById[J.who];
    below.innerHTML = `<div class="icard"><span class="av sm" style="--av:${J.color};color:#0c1a33">${icon("route")}</span><span class="grow"><b>${esc(J.title)}</b><small>${rich(J.summary)}</small>
      <span class="btn-row" style="margin:6px 0 0">${J.chapter ? `<a class="pay" href="#read-${J.chapter}">اقرأ التبويب</a>` : ""}${who ? `<a class="btn sm" href="#prophet-${who.id}">ملف ${esc(who.name)}</a>` : ""}${(J.refs || []).map(refChip).join("")}</span></span></div>
      ${secHead("محطات الرحلة")}
      <div class="stops" style="--jc:${J.color}">${J.stops.map((s, i) => `<div class="stop"><span class="n">${i + 1}</span><div><b>${esc(s.name)}</b>
        <span class="cert ${s.grade === "qati" ? "ok" : s.grade === "rajih" ? "mid" : "warn"}">${PGRADES[s.grade][0]}</span>${s.note ? `<small style="display:block">${rich(s.note)}</small>` : ""}</div></div>`).join("")}</div>
      <p class="hint" style="margin-top:12px">الخط المتصل لمقطع ثابت أو راجح، والمتقطع لمقطع ظني أو تقريبي.</p>`;
  } else {
    below.innerHTML = `<div class="icard" id="atlasInfo"><span class="av sm" style="--av:linear-gradient(145deg,#4f86d6,#2a5ea8)">${icon("map")}</span><span class="grow"><b>اضغط على أي موقع</b><small>لتعرف درجة توثيقه والأعلام المرتبطين به. كبّر الخريطة لتظهر الأسماء، أو اختر رحلة من الأعلى.</small></span></div>
      ${Object.keys(PGRADES).map((g2) => `${secHead(`${PGRADES[g2][0]} <span class="count">${count(g2)}</span>`)}<p class="sec-sub">${PGRADES[g2][1]}</p>
      <div class="rows places">${places.filter((p) => p.grade === g2).map((p) => `<a class="row" href="#" data-p="${p.id}"><span class="av sm" style="--av:${PGRADES[g2][2]};color:#0c1a33">${esc(initial(p.name))}</span>
        <span class="grow"><b>${esc(p.name)}</b><small>${esc(p.people || p.note.slice(0, 70))}</small></span>${icon("chevron-left", "sm")}</a>`).join("")}</div>`).join("")}`;
  }

  const zoom = d3.zoom().scaleExtent([0.6, 14]).on("zoom", (ev) => { g.attr("transform", ev.transform); if (Math.abs(ev.transform.k - k) > 0.05) { k = ev.transform.k; draw(); } });
  svg.call(zoom);
  svg.on("click", () => { if (!J) { selected = null; draw(); } });
  draw();
  if (J) {
    const xs = J.stops.map((s) => proj([s.lon, s.lat])), [x0, x1] = d3.extent(xs, (p) => p[0]), [y0, y1] = d3.extent(xs, (p) => p[1]);
    const kk = Math.min(6, 0.7 / Math.max((x1 - x0) / w, (y1 - y0) / h, 0.05));
    svg.call(zoom.transform, d3.zoomIdentity.translate(w / 2 - ((x0 + x1) / 2) * kk, h / 2 - ((y0 + y1) / 2) * kk).scale(kk));
  }
  box.querySelector(".vctl").onclick = (e) => {
    const b = e.target.closest("[data-z]"); if (!b) return;
    if (b.dataset.z === "fit") svg.transition().duration(450).call(zoom.transform, d3.zoomIdentity);
    else svg.transition().duration(250).call(zoom.scaleBy, b.dataset.z === "in" ? 1.6 : 1 / 1.6);
  };
  const gf = $("#gradeFilter", view);
  if (gf) gf.onclick = (e) => {
    const c = e.target.closest("[data-g]"); if (!c) return;
    hidden.has(c.dataset.g) ? hidden.delete(c.dataset.g) : hidden.add(c.dataset.g);
    c.classList.toggle("off"); draw();
  };
  $$(".places", view).forEach((list) => (list.onclick = (e) => {
    const c = e.target.closest("[data-p]"); if (!c) return;
    e.preventDefault();
    const p = places.find((x) => x.id === c.dataset.p); showPlace(p);
    const [x, y] = proj([p.lon, p.lat]);
    svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(w / 2 - x * 4, h / 2 - y * 4).scale(4));
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }));
}

/* ---------- chronology ---------- */
const CERT = (c = "") => /قطعي/.test(c) ? "ok" : /راجح/.test(c) ? "mid" : "warn";
export function chronologyPage(view, group) {
  const events = chronology.length ? chronology : [];
  const groups = [...new Set(events.map((e) => e.group).filter(Boolean))];
  const cur = groups.includes(group) ? group : groups[0];
  const fmtYear = (y) => y == null ? "" : y < 0 ? `${-y} ق.م` : `${y}م`;
  view.innerHTML = `${pageHead("التسلسل الزمني", { back: "#tools", sub: events.length ? `${events.length} حدثًا` : "الحقب الكبرى" })}
  <section class="sheet"><div class="wrap narrow">
    <p class="hint">التواريخ الثابتة مكتوبة كما هي، وما لم يثبت فيه تاريخ يُعرض بترتيبه النسبي مع درجة الثقة.</p>
    ${events.length ? `<div class="chips scroll" id="chrTabs">${groups.map((g) => `<button class="chip ${g === cur ? "on" : ""}" data-g="${esc(g)}">${esc(g)} <span class="n">${events.filter((e) => e.group === g).length}</span></button>`).join("")}</div>
    <ol class="stepper" style="margin-top:14px">${events.filter((e) => e.group === cur).map((e, i) => `<li><span class="dot">${e.y != null ? esc(String(Math.abs(e.y))) : i + 1}</span><div class="step">
      <div class="step-h"><b>${esc(e.t)}</b><span class="cert ${CERT(e.certainty)}">${esc(e.certainty || "")}</span></div>
      <small>${esc(e.date || fmtYear(e.y))}${e.note ? " · " + esc(e.note) : ""}</small>
      <div class="chips">${e.ch && chapterById[e.ch] ? `<a class="chip" href="#read-${e.ch}">${icon("book-open", "sm")}${esc(chapterById[e.ch].short || chapterById[e.ch].title)}</a>` : ""}${e.ref ? refChip(e.ref) : ""}</div></div></li>`).join("")}</ol>`
    : `<ol class="stepper" style="margin-top:14px">${(T.timeline || []).map((e, i) => `<li><span class="dot">${i + 1}</span><div class="step"><div class="step-h"><b>${esc(e.era)}</b><span class="cert ${CERT(e.certainty)}">${esc(e.certainty)}</span></div>
      <small>${esc(e.date)}</small><div class="chips">${e.items.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></div></li>`).join("")}</ol>`}
  </div></section>`;
  const tabs = $("#chrTabs", view);
  if (tabs) tabs.onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) chronologyPage(view, b.dataset.g); };
}
