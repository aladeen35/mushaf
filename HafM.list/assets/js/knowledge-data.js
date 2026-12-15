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

/* product quiz: «how much X in product Y (size)?» built from the recipes — 4 choices, score kept on this device */
let rqQ = null, rqDone = false;
function pickRecipeQuiz() {
  const pool = [];
  RECIPES.filter(r => r.cat !== 'mix' && r.rows && r.rows.length).forEach(r => r.rows.forEach(row => {
    if (/time|cycle|temperature|brewing|filling|weight/i.test(row[0])) return;   // ask about quantities only
    for (let z = 1; z < row.length; z++) { const v = row[z]; if (v != null && String(v).trim() && !/^[-—]$/.test(String(v).trim())) pool.push({r, row, z, v: String(v).trim()}); }
  }));
  if (!pool.length) return null;
  const q = pool[Math.floor(Math.random() * pool.length)];
  const same = pool.filter(x => x.row[0] === q.row[0] && x.v !== q.v).map(x => x.v);
  const near = pool.filter(x => x.r === q.r && x.v !== q.v).map(x => x.v);
  const any = pool.filter(x => x.v !== q.v).map(x => x.v);
  const opts = [q.v];
  [same, near, any].forEach(src => { src.sort(() => Math.random() - 0.5).forEach(v => { if (opts.length < 4 && !opts.includes(v)) opts.push(v); }); });
  opts.sort(() => Math.random() - 0.5);
  const size = q.r.sizes && q.r.sizes.length > 1 ? q.r.sizes[q.z - 1] : (q.r.sizes && q.r.sizes[0] && !/^(Batch|Portion|Bottle|Box|—)$/.test(q.r.sizes[0]) ? q.r.sizes[0] : '');
  return {r: q.r, ing: q.row[0], size, answer: q.v, options: opts};
}
function renderRecipeQuiz(el) {
  if (!rqQ) rqQ = pickRecipeQuiz();
  if (!rqQ) { el.innerHTML = ''; return; }
  rqDone = false;
  const sc = state.rquiz = state.rquiz || {correct: 0, total: 0, streak: 0, best: 0};
  const q = rqQ;
  el.innerHTML = `<div class="row spread"><span class="chip teal">☕ ${L('اختبار المنتجات', 'Product quiz')}</span><span class="score">${ic('star')} ${sc.correct} / ${sc.total}</span></div>
    <div class="rq-head"><span class="kn-art">${recipeArt(q.r)}</span>
      <div><p class="small muted" style="margin:0">${esc(knowName(q.r))}${q.size ? ` · <bdi class="ltr">${esc(q.size)}</bdi>` : ''}</p>
      <h3 style="margin-top:2px">${L('كم كمية', 'How much')} <bdi class="ltr">${esc(q.ing)}</bdi> ${L('في المنتج النهائي؟', 'in the final product?')}</h3></div></div>
    <div class="quiz-opts">${q.options.map((o, i) => `<button class="quiz-opt ltr" data-i="${i}" type="button">${esc(o)}</button>`).join('')}</div>
    <div class="quiz-out"></div>
    <div class="row spread" style="margin-top:12px"><span class="small muted">${sc.streak ? L(`🔥 سلسلة صحيحة: ${sc.streak}`, `🔥 Streak: ${sc.streak}`) : ''}${sc.best ? ' · ' + L(`الأفضل ${sc.best}`, `best ${sc.best}`) : ''}</span>
      <button class="btn sm ghost next-q" type="button">${ic('refresh')} ${t('nextQuestion')}</button></div>`;
  $$('.quiz-opt', el).forEach(b => b.addEventListener('click', () => {
    if (rqDone) return; rqDone = true;
    const ok = q.options[+b.dataset.i] === q.answer;
    sc.total++; if (ok) { sc.correct++; sc.streak = (sc.streak || 0) + 1; sc.best = Math.max(sc.best || 0, sc.streak); } else sc.streak = 0;
    save();
    $$('.quiz-opt', el).forEach((x, i) => { x.disabled = true; if (q.options[i] === q.answer) x.classList.add('correct'); else if (i === +b.dataset.i) x.classList.add('wrong'); });
    $('.quiz-out', el).innerHTML = `<div class="quiz-feed"><b>${ok ? '✅ ' + t('correct') : '❌ ' + t('wrong')}</b> — ${t('correctAnswer')}: <b class="ltr">${esc(q.answer)}</b>
      <div style="margin-top:6px"><button class="btn sm ghost" type="button" data-rqr>${ic('book')} ${L('عرض الوصفة كاملة', 'See the full recipe')}</button></div></div>`;
    $('[data-rqr]', el).addEventListener('click', () => openRecipeCard(q.r));
    $('.score', el).innerHTML = `${ic('star')} ${sc.correct} / ${sc.total}`;
  }));
  $('.next-q', el).addEventListener('click', () => { rqQ = pickRecipeQuiz(); renderRecipeQuiz(el); });
}
