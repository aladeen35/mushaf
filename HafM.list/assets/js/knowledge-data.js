/* This week's products — information only (shown on the home page, not a separate checklist).
   An admin / list editor picks up to KNOW_MAX products from the recipes; everyone sees them as photo icons,
   and a tap opens the recipe card. Stored in the hidden built-in record 6 (kind 'knowledge'):
   weeks: {'YYYY-MM-DD': ['hot-latte', 'iced-matcha-latte', …]}   (keys = recipe English name slug) */
const KNOW_MAX = 12;
const KNOW_ID = 6;
const knowList = () => getList(KNOW_ID);
const recipeKey = r => r.id || r.n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const recipeByKey = k => (typeof RECIPES !== 'undefined' ? RECIPES.find(r => recipeKey(r) === k) : null);
/* products chosen for a week (unknown keys dropped) */
const knowWeek = (list, ws) => (((list && list.weeks) || {})[ws] || []).filter(k => recipeByKey(k));
/* the previous week that had a selection — offered as "copy last week" */
const knowLastWeek = (list, ws) => Object.keys((list && list.weeks) || {}).filter(w => w < ws && knowWeek(list, w).length).sort().pop() || null;
const knowName = r => (r ? (lang === 'ar' ? r.ar || r.n : r.n) : '');


/* picker sheet: choose the week's products by category, with photos. Calls onSave(keys) */
function openKnowPicker(list, ws, onSave) {
  let sel = knowWeek(list, ws).slice(), cat = 'all', q = '';
  const last = knowLastWeek(list, ws);
  const cats = RECIPE_CATS.filter(c => c.id !== 'mix');
  const pool = () => RECIPES.filter(r => r.cat !== 'mix' && (cat === 'all' || r.cat === cat) && (!q || [r.n, r.ar, r.code].some(v => v && String(v).toLowerCase().includes(q))));
  let root;
  const close = sheet(`<div class="row spread"><h3>${L('منتجات الأسبوع', 'Products of the week')}</h3><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
    <p class="small muted">${esc(weekLabel(ws))} · ${L(`اختر حتى ${KNOW_MAX} منتجًا — تظهر للجميع في الصفحة الرئيسية بالصور.`, `Pick up to ${KNOW_MAX} products — everyone sees them on the home page.`)}</p>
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
/* one recipe: big picture, the size switch, one clear line per ingredient (used by the learn page and the home page) */
function openRecipeCard(r) {
  let z = 0;
  const plain = /^(Batch|Portion|Bottle|Box|—)$/.test(r.sizes[0]) && r.sizes.length === 1;
  sheet(`<div class="row spread"><span></span><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
    <div class="rd-hero"><span class="rd-art">${recipeArt(r)}${recipePhoto(r) ? recipeBadge(r, esc) : ''}</span>
      <h2>${esc(knowName(r))}</h2>${lang === 'ar' ? `<div class="muted ltr">${esc(r.n)}</div>` : ''}
      <div class="rd-chips">${r.code ? `<span class="rd-chip teal">${L('كود الكوب', 'Cup code')} <b class="ltr">${esc(r.code)}</b></span>` : ''}${r.time ? `<span class="rd-chip">${ic('clock')} <b class="ltr">${esc(r.time)}</b></span>` : ''}</div></div>
    ${plain ? '' : `<div class="rd-sizes" role="tablist">${r.sizes.map((x, k) => `<button type="button" data-z="${k}" class="${k ? '' : 'on'} ltr">${esc(x)}</button>`).join('')}</div>`}
    <div class="rd-list ltr" id="rdList"></div>
    ${(r.notes || []).length ? `<div class="rd-notes ltr">${r.notes.map(x => `<span>${ic('alert')} ${esc(x)}</span>`).join('')}</div>` : ''}
    ${r.serve ? `<h3 style="margin:16px 2px 8px">${L('معيار التقديم', 'Serving standard')}</h3><div class="rd-list ltr">${r.serve.map(x => `<div class="rd-row"><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>` : ''}
    ${isAdmin() && typeof openProductEditor === 'function' ? `<div class="row pm-actions"><button class="btn sm ghost" data-pa="edit" type="button">${ic('edit')} ${t('edit')}</button><button class="btn sm ghost" data-pa="hide" type="button">${ic('eyeOff')} ${L('إخفاء', 'Hide')}</button><button class="btn sm ghost pm-del" data-pa="del" type="button">${ic('trash')} ${L('حذف', 'Delete')}</button></div>` : ''}`,
  (root, close) => {
    const done = () => { close(); if (typeof window.onProductsChanged === 'function') window.onProductsChanged(); };
    $$('[data-pa]', root).forEach(b => b.addEventListener('click', () => { const a = b.dataset.pa;
      if (a === 'edit') { close(); openProductEditor(r, () => { if (typeof window.onProductsChanged === 'function') window.onProductsChanged(); }); }
      else if (a === 'hide') setProductHidden(r, true, done); else deleteProduct(r, done); }));
    const draw = () => { $('#rdList', root).innerHTML = r.rows.map(x => `<div class="rd-row"><span>${esc(x[0])}</span><b>${esc(String(x[1 + z] != null ? x[1 + z] : x[1]))}</b></div>`).join(''); };
    $$('[data-z]', root).forEach(b => b.addEventListener('click', () => { z = +b.dataset.z; $$('[data-z]', root).forEach(x => x.classList.toggle('on', x === b)); draw(); }));
    if (r.rows.length) draw(); else $('#rdList', root).remove();
  });
}
/* home-page card: this week's products as photo icons (tap = recipe); editors pick / change them */
function knowWeekCard() {
  const l = knowList(); if (!l || typeof RECIPES === 'undefined') return '';
  const ws = currentWeekStart(), ks = knowWeek(l, ws), ed = canEditLists();
  if (!ks.length && !ed) return '';
  return `<section class="card kn-week" id="knWeek">
    <div class="row spread"><div><h3>${ic('star')} ${L('منتجات الأسبوع', 'Products of the week')}</h3>
      <p class="small muted">${L('للمراجعة ومعرفة الموظفين — المس المنتج لعرض وصفته', 'For staff knowledge — tap a product for its recipe')}</p></div>
      ${ed ? `<button class="btn sm ${ks.length ? 'ghost' : 'primary'}" id="knPick" type="button">${ic('edit')} ${ks.length ? t('edit') : L('اختيار', 'Pick')}</button>` : ''}</div>
    ${ks.length ? `<div class="kn-strip">${ks.map(k => { const r = recipeByKey(k); return `<button type="button" class="kn-mini" data-kr="${esc(k)}"><span class="kn-art">${recipeArt(r)}</span><b>${esc(knowName(r))}</b></button>`; }).join('')}</div>`
      : `<p class="small muted" style="margin-top:8px">${L('لم تُحدَّد بعد — اختر منتجات هذا الأسبوع لتظهر للجميع.', 'Not set yet — pick this week’s products so everyone sees them.')}</p>`}
  </section>`;
}
function bindKnowWeekCard(rerender) {
  $$('[data-kr]').forEach(b => b.addEventListener('click', () => { const r = recipeByKey(b.dataset.kr); if (r) openRecipeCard(r); }));
  const p = $('#knPick');
  if (p) p.addEventListener('click', () => openKnowPicker(knowList(), currentWeekStart(), async ks => {
    await saveKnowWeek(knowList(), currentWeekStart(), ks); toast(L('حُفظت منتجات الأسبوع', 'Products of the week saved')); rerender();
  }));
}
