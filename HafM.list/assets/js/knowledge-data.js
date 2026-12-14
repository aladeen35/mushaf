/* Weekly Product Knowledge (built-in list 6, kind 'knowledge').
   An admin / list editor picks this week's products (from the recipes, shown with their photos);
   at each branch the auditor asks the employee about every product and marks: Knows · Partly · Doesn't know (+ comment).
   List data:  weeks: {'YYYY-MM-DD': ['hot-latte', 'iced-matcha-latte', …]}   (keys = recipe English name slug)
   Entry statuses: {hdr: {date, time}, emp: {id, name, role}, k: [keys asked], p: {key: {v: 'ok'|'part'|'no', c}}} */
const KNOW_PASS = 80;
const KNOW_MAX = 12;
const KNOW_OPTS = [
  {v: 'ok', ar: 'يعرف', en: 'Knows', tone: 'ok', pts: 1},
  {v: 'part', ar: 'جزئيًا', en: 'Partly', tone: 'fixed', pts: 0.5},
  {v: 'no', ar: 'لا يعرف', en: 'Doesn’t know', tone: 'bad', pts: 0}
];
const KNOW_ROLES = [{v: 'barista', ar: 'باريستا', en: 'Barista'}, {v: 'cashier', ar: 'كاشير', en: 'Cashier'}, {v: 'sm', ar: 'مسؤول الفرع', en: 'Store in-charge'}, {v: 'other', ar: 'أخرى', en: 'Other'}];
const recipeKey = r => r.n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const recipeByKey = k => (typeof RECIPES !== 'undefined' ? RECIPES.find(r => recipeKey(r) === k) : null);
/* products chosen for a week (unknown keys dropped) */
const knowWeek = (list, ws) => (((list && list.weeks) || {})[ws] || []).filter(k => recipeByKey(k));
/* the previous week that had a selection — offered as "copy last week" */
const knowLastWeek = (list, ws) => Object.keys((list && list.weeks) || {}).filter(w => w < ws && knowWeek(list, w).length).sort().pop() || null;
/* keys asked in an entry: what was saved with it, else the week's selection */
const knowKeys = (s, list, ws) => (s && Array.isArray(s.k) && s.k.length ? s.k : knowWeek(list, ws));
function knowScore(s, keys) {
  const r = {total: keys.length, answered: 0, ok: 0, part: 0, no: 0, pts: 0};
  keys.forEach(k => { const x = ((s && s.p) || {})[k]; const o = x && KNOW_OPTS.find(q => q.v === x.v); if (!o) return; r.answered++; r[o.v]++; r.pts += o.pts; });
  r.pct = r.answered ? r.pts / r.answered * 100 : null;
  r.passed = r.pct == null ? null : r.pct >= KNOW_PASS;
  return r;
}
/* issues in a saved entry = products not fully known */
const knowIssues = c => { const s = c && c.s; if (!s || !s.p) return 0; return Object.values(s.p).filter(x => x && (x.v === 'no' || x.v === 'part')).length; };
const knowName = r => (r ? (lang === 'ar' ? r.ar || r.n : r.n) : '');

/* picker sheet: choose the week's products by category, with photos. Calls onSave(keys) */
function openKnowPicker(list, ws, onSave) {
  let sel = knowWeek(list, ws).slice(), cat = 'all', q = '';
  const last = knowLastWeek(list, ws);
  const cats = RECIPE_CATS.filter(c => c.id !== 'mix');
  const pool = () => RECIPES.filter(r => r.cat !== 'mix' && (cat === 'all' || r.cat === cat) && (!q || [r.n, r.ar, r.code].some(v => v && String(v).toLowerCase().includes(q))));
  let root;
  const close = sheet(`<div class="row spread"><h3>${L('منتجات فحص هذا الأسبوع', 'This week’s products')}</h3><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
    <p class="small muted">${esc(weekLabel(ws))} · ${L(`اختر حتى ${KNOW_MAX} منتجًا — تظهر للفاحصين كأيقونات بالصور.`, `Pick up to ${KNOW_MAX} products — auditors see them as photo icons.`)}</p>
    <div class="kp-sel" id="kpSel"></div>
    <input class="input" id="kpQ" type="search" placeholder="${L('ابحث…', 'Search…')}" style="margin-top:10px">
    <div class="rc-tabs" id="kpCats"></div>
    <div class="kp-grid" id="kpGrid"></div>
    <div class="row" style="margin-top:14px;gap:8px">
      <button class="btn primary grow" id="kpSave" type="button">${ic('check')} ${t('save')}</button>
      ${last ? `<button class="btn ghost" id="kpCopy" type="button">${ic('copy')} ${L('نسخ الأسبوع السابق', 'Copy last week')}</button>` : ''}
    </div>`, w => { root = w; });
  function draw() {
    root.querySelector('#kpSel').innerHTML = sel.length ? sel.map(k => { const r = recipeByKey(k);
      return `<button type="button" class="kp-chip" data-un="${esc(k)}"><span class="kp-ic">${recipeArt(r)}</span>${esc(knowName(r))}<i>${ic('x')}</i></button>`; }).join('')
      : `<p class="small muted">${L('لم يُختر أي منتج بعد.', 'No products picked yet.')}</p>`;
    root.querySelector('#kpCats').innerHTML = [{id: 'all', ar: 'الكل', en: 'All'}].concat(cats).map(c => `<button type="button" data-kc="${c.id}" class="${c.id === cat ? 'on' : ''}">${esc(lang === 'ar' ? c.ar : c.en)}</button>`).join('');
    root.querySelector('#kpGrid').innerHTML = pool().map(r => { const k = recipeKey(r), on = sel.includes(k);
      return `<button type="button" class="kp-it ${on ? 'on' : ''}" data-k="${esc(k)}" aria-pressed="${on}"><span class="kp-art">${recipeArt(r)}${on ? `<span class="kp-tick">${ic('check')}</span>` : ''}</span><b>${esc(knowName(r))}</b></button>`; }).join('');
    root.querySelectorAll('[data-k]').forEach(x => x.addEventListener('click', () => {
      const k = x.dataset.k;
      if (sel.includes(k)) sel = sel.filter(v => v !== k);
      else if (sel.length >= KNOW_MAX) { toast(L(`الحد الأقصى ${KNOW_MAX} منتجًا`, `At most ${KNOW_MAX} products`), 'error'); return; }
      else sel.push(k);
      draw();
    }));
    root.querySelectorAll('[data-un]').forEach(x => x.addEventListener('click', () => { sel = sel.filter(v => v !== x.dataset.un); draw(); }));
    root.querySelectorAll('[data-kc]').forEach(x => x.addEventListener('click', () => { cat = x.dataset.kc; draw(); }));
  }
  root.querySelector('#kpQ').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
  const cp = root.querySelector('#kpCopy'); if (cp) cp.addEventListener('click', () => { sel = knowWeek(list, last).slice(0, KNOW_MAX); draw(); });
  root.querySelector('#kpSave').addEventListener('click', async e => {
    e.currentTarget.disabled = true;
    try { await onSave(sel.slice()); close(); } catch (err) { console.error(err); toast(typeof apiErrorText === 'function' ? apiErrorText(err) : String(err), 'error'); e.currentTarget.disabled = false; }
  });
  draw();
}
/* save the week's selection into the list (shared database when connected) */
async function saveKnowWeek(list, ws, keys) {
  const l = JSON.parse(JSON.stringify(list));
  l.weeks = Object.assign({}, l.weeks || {}, {[ws]: keys});
  // keep the list small: the last 26 weeks only
  Object.keys(l.weeks).sort().slice(0, -26).forEach(w => { delete l.weeks[w]; });
  if (REMOTE) {
    const saved = await api('hafm_save_checklist', {p_token: getSession().token, p_list: l});
    saved.archived = !!saved.archived;
    const i = state.checklists.findIndex(x => x.id === saved.id); if (i >= 0) state.checklists[i] = saved; else state.checklists.push(saved);
  } else { const i = state.checklists.findIndex(x => x.id === l.id); state.checklists[i] = l; }
  save();
  return getList(list.id);
}

/* Excel: one row per branch × product (used by the week report and the all-lists workbook) */
function exportKnowledgeSheet(list, rep, wb, name) {
  const ws = wb.addWorksheet(name);
  const keys = knowWeek(list, rep.weekStart);
  ws.columns = [{width: 10}, {width: 30}, {width: 14}, {width: 22}, {width: 14}, {width: 16}, {width: 30}, {width: 14}, {width: 34}, {width: 10}, {width: 12}, {width: 20}];
  ws.mergeCells(1, 1, 1, 12);
  const t1 = ws.getCell('A1'); t1.value = `WEEKLY PRODUCT KNOWLEDGE – WEEK ${weekInfo(rep.weekStart).no} (${rep.weekStart})`;
  t1.font = XL.font({size: 14, bold: true, color: {argb: 'FFFFFFFF'}}); t1.fill = XL.fill('FF3B3B3B'); t1.alignment = {horizontal: 'center', vertical: 'middle'}; ws.getRow(1).height = 28;
  ws.mergeCells(2, 1, 2, 12);
  ws.getCell('A2').value = `Products: ${keys.map(k => recipeByKey(k).n).join(' · ') || '—'}   ·   Pass mark ${KNOW_PASS}%`;
  ws.getCell('A2').font = XL.font({italic: true});
  const H = ['Code', 'Branch', 'City', 'Employee', 'Employee ID', 'Position', 'Product', 'Answer', 'Comment', 'Score %', 'Result', 'Auditor'];
  H.forEach((h, i) => { const c = ws.getCell(4, i + 1); c.value = h; c.font = XL.font({bold: true, color: {argb: 'FFFFFFFF'}}); c.fill = XL.fill('FF3B3B3B'); c.border = XL.border; c.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true}; });
  const FILL = {ok: 'FFE3F3EE', part: 'FFFFEB9C', no: 'FFFFC7CE'};
  let r = 5;
  Object.entries(rep.checks).forEach(([no, c]) => {
    const b = branchByNo(no); if (!b || !c.s) return;
    const ks = knowKeys(c.s, list, rep.weekStart), sc = knowScore(c.s, ks), e = c.s.emp || {};
    const role = KNOW_ROLES.find(x => x.v === e.role);
    ks.forEach((k, j) => {
      const x = (c.s.p || {})[k] || {}, o = KNOW_OPTS.find(q => q.v === x.v), rc = recipeByKey(k);
      [b.code, b.name, b.cityEn, e.name || '', e.id || '', role ? role.en : '', rc ? rc.n : k, o ? o.en : '—', x.c || '',
        j ? '' : (sc.pct == null ? '' : sc.pct / 100), j ? '' : (sc.passed == null ? '' : sc.passed ? 'PASSED' : 'FAILED'), c.auditor || ''].forEach((v, i) => {
        const cell = ws.getCell(r, i + 1); cell.value = v; cell.border = XL.border;
        if (i === 7 && o) { cell.fill = XL.fill(FILL[o.v]); cell.alignment = {horizontal: 'center'}; }
        if (i === 8) cell.alignment = {wrapText: true, vertical: 'top'};
        if (i === 9 && v !== '') { cell.numFmt = '0%'; cell.alignment = {horizontal: 'center'}; }
        if (i === 10 && v) { cell.font = XL.font({bold: true}); cell.fill = XL.fill(sc.passed ? 'FFE3F3EE' : 'FFFFC7CE'); cell.alignment = {horizontal: 'center'}; }
      });
      r++;
    });
  });
  ws.views = [{state: 'frozen', ySplit: 4}];
  ws.autoFilter = {from: 'A4', to: 'L4'};
}
async function downloadKnowledgeWeek(list, rep) {
  await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  exportKnowledgeSheet(list, rep, wb, 'Product Knowledge');
  await downloadWorkbook(wb, `Product_Knowledge_W${weekInfo(rep.weekStart).no}_${rep.weekStart}.xlsx`);
}
