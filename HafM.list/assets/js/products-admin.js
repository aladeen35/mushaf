/* Product management (admins only): add a product with photo and full recipe, edit any product, hide it from the lists, or delete it.
   Changes are kept in the hidden built-in record 6 (kind 'knowledge') as  products: {id: {r?: {…recipe fields}, ph?: {id, w, h}, hidden?, deleted?}}
   — base recipes keep their id (slug of the original English name), new ones get 'p-…'. The server lets only admins change this field. */
const PROD_BLANK = {cat: 'hot', n: '', ar: '', code: '', sizes: ['12 oz'], rows: [], time: '', notes: [], serve: null};

async function saveProducts(mutate) {
  const l0 = getList(KNOW_ID); if (!l0) throw new Error('no store');
  const l = JSON.parse(JSON.stringify(l0));
  l.products = l.products || {};
  mutate(l.products);
  if (REMOTE) {
    await flushPhotos();                     // photos first, so a product never points to a photo the team cannot open
    const saved = await api('hafm_save_checklist', {p_token: getSession().token, p_list: l});
    saved.archived = !!saved.archived;
    const i = state.checklists.findIndex(x => x.id === saved.id); if (i >= 0) state.checklists[i] = saved; else state.checklists.push(saved);
  } else { const i = state.checklists.findIndex(x => x.id === l.id); state.checklists[i] = l; }
  save(); applyProductEdits();
}

/* picked photo → ≤480 px; optional background removal (flood from the edges with the corner colour) */
function productPhoto(file, cutBg) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      if (cutBg) {
        const d = cx.getImageData(0, 0, w, h), p = d.data;
        const at = (x, y) => (y * w + x) * 4;
        const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([x, y]) => [p[at(x, y)], p[at(x, y) + 1], p[at(x, y) + 2]]);
        const dist = i => Math.min(...corners.map(c => Math.abs(p[i] - c[0]) + Math.abs(p[i + 1] - c[1]) + Math.abs(p[i + 2] - c[2])));
        const seen = new Uint8Array(w * h), stack = [];
        for (let x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
        for (let y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
        while (stack.length) {
          const q = stack.pop(); if (seen[q]) continue; const dd = dist(q * 4); if (dd > 48) continue;
          seen[q] = 1; p[q * 4 + 3] = dd < 18 ? 0 : Math.round((dd - 18) / 30 * 255);
          const x = q % w, y = (q / w) | 0;
          if (x > 0) stack.push(q - 1); if (x < w - 1) stack.push(q + 1); if (y > 0) stack.push(q - w); if (y < h - 1) stack.push(q + w);
        }
        cx.putImageData(d, 0, 0);
      }
      let data = cv.toDataURL(cutBg ? 'image/webp' : 'image/jpeg', 0.86);
      if (cutBg && !data.startsWith('data:image/webp')) data = cv.toDataURL('image/png');
      storePhotoData(data, w, h).then(res, rej);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });
}

/* the add / edit form */
function openProductEditor(r0, after) {
  const isNew = !r0, r = JSON.parse(JSON.stringify(r0 || PROD_BLANK));
  let ph = r0 ? r0.ph || null : null, phPreview = null, cutBg = true;
  const lines = a => (a || []).join('\n');
  const rowsTxt = (r.rows || []).map(x => x.map(v => (v == null ? '' : v)).join(' | ')).join('\n');
  const serveTxt = (r.serve || []).map(x => x.join(' | ')).join('\n');
  let root, close;
  close = sheet(`<div class="row spread"><h3>${isNew ? L('منتج جديد', 'New product') : L('تعديل المنتج', 'Edit product')}</h3><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
    <div class="pe-photo"><span class="pe-art" id="peArt">${r0 ? recipeArt(r0) : ''}</span>
      <div class="stack" style="gap:6px">
        <label class="btn sm ghost">${ic('camera')} ${L('الكاميرا', 'Camera')}<input type="file" accept="image/*" capture="environment" id="peCam" hidden></label>
        <label class="btn sm ghost">${ic('image')} ${L('المعرض', 'Gallery')}<input type="file" accept="image/*" id="peGal" hidden></label>
        <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="peCut" checked> ${L('إزالة الخلفية الفاتحة', 'Remove light background')}</label>
      </div></div>
    <label class="lbl" for="peCat">${L('الفئة', 'Category')}</label>
    <select class="input" id="peCat">${RECIPE_CATS.map(c => `<option value="${c.id}" ${c.id === r.cat ? 'selected' : ''}>${esc(lang === 'ar' ? c.ar : c.en)}</option>`).join('')}</select>
    <div class="row" style="gap:8px"><div class="grow"><label class="lbl" for="peAr">${L('الاسم بالعربي', 'Arabic name')}</label><input class="input" id="peAr" value="${esc(r.ar || '')}" maxlength="70"></div>
      <div class="grow"><label class="lbl" for="peEn">${L('الاسم بالإنجليزي', 'English name')}</label><input class="input ltr" id="peEn" value="${esc(r.n || '')}" maxlength="70"></div></div>
    <div class="row" style="gap:8px"><div class="grow"><label class="lbl" for="peCode">${L('كود الكوب', 'Cup code')}</label><input class="input ltr" id="peCode" value="${esc(r.code || '')}" maxlength="4"></div>
      <div class="grow"><label class="lbl" for="peTime">${L('وقت التحضير', 'Preparation time')}</label><input class="input ltr" id="peTime" value="${esc(r.time || '')}" maxlength="40" placeholder="1.30 min"></div></div>
    <label class="lbl" for="peSizes">${L('الأحجام (مفصولة بفاصلة)', 'Sizes (comma separated)')}</label>
    <input class="input ltr" id="peSizes" value="${esc((r.sizes || []).join(', '))}" placeholder="12 oz, 16 oz">
    <label class="lbl" for="peRows">${L('المكونات — سطر لكل مكوّن: الاسم | كمية الحجم 1 | كمية الحجم 2', 'Ingredients — one per line: name | size 1 | size 2')}</label>
    <textarea class="input ltr" id="peRows" rows="6" placeholder="Espresso | 34G-36G (2 shot) | 49-51G (3 shot)">${esc(rowsTxt)}</textarea>
    <label class="lbl" for="peNotes">${L('ملاحظات (سطر لكل ملاحظة)', 'Notes (one per line)')}</label>
    <textarea class="input ltr" id="peNotes" rows="2">${esc(lines(r.notes))}</textarea>
    <label class="lbl" for="peServe">${L('معيار التقديم — سطر لكل بند: البند | القيمة (اختياري)', 'Serving standard — one per line: item | value (optional)')}</label>
    <textarea class="input ltr" id="peServe" rows="2" placeholder="Lids | 6">${esc(serveTxt)}</textarea>
    <button class="btn primary block" id="peSave" type="button" style="margin-top:14px">${ic('check')} ${t('save')}</button>`, (w, c) => { root = w; });
  const $r = s => root.querySelector(s);
  const pick = async inp => {
    const f = inp.files && inp.files[0]; if (!f) return;
    try { ph = await productPhoto(f, $r('#peCut').checked); const rec = await getPhoto(ph.id); phPreview = rec && rec.data;
      $r('#peArt').innerHTML = phPreview ? `<img class="r-photo" src="${phPreview}" alt="">` : ''; }
    catch (e) { toast(L('تعذّر قراءة الصورة', 'Could not read the photo'), 'error'); }
    inp.value = '';
  };
  $r('#peCam').addEventListener('change', e => pick(e.target));
  $r('#peGal').addEventListener('change', e => pick(e.target));
  $r('#peSave').addEventListener('click', async e => {
    const v = s => $r(s).value.trim();
    const n = v('#peEn') || v('#peAr'), ar = v('#peAr') || v('#peEn');
    if (!n) { toast(L('اكتب اسم المنتج.', 'Enter the product name.'), 'error'); return; }
    const sizes = v('#peSizes').split(/[,،]/).map(x => x.trim()).filter(Boolean);
    const rows = v('#peRows').split('\n').map(x => x.split('|').map(y => y.trim())).filter(x => x[0]);
    const serve = v('#peServe').split('\n').map(x => x.split('|').map(y => y.trim())).filter(x => x[0]).map(x => [x[0], x[1] || '']);
    const data = {cat: v('#peCat'), n, ar, code: v('#peCode'), sizes: sizes.length ? sizes : ['—'], rows, time: v('#peTime'),
      notes: v('#peNotes').split('\n').map(x => x.trim()).filter(Boolean), serve: serve.length ? serve : null};
    const id = isNew ? 'p-' + Date.now().toString(36) : r0.id;
    e.currentTarget.disabled = true;
    try {
      await saveProducts(P => { const cur = P[id] || {}; P[id] = Object.assign(cur, {r: data}); if (ph) P[id].ph = ph; delete P[id].deleted; });
      toast(isNew ? L('أُضيف المنتج', 'Product added') : L('حُفظ المنتج', 'Product saved')); close(); if (after) after();
    } catch (err) { console.error(err); toast(typeof apiErrorText === 'function' ? apiErrorText(err) : String(err), 'error'); e.currentTarget.disabled = false; }
  });
}
async function setProductHidden(r, hidden, after) {
  try { await saveProducts(P => { P[r.id] = Object.assign(P[r.id] || {}, {hidden}); }); toast(hidden ? L('أُخفي المنتج من القائمة', 'Product hidden') : L('ظهر المنتج في القائمة', 'Product shown')); if (after) after(); }
  catch (err) { toast(typeof apiErrorText === 'function' ? apiErrorText(err) : String(err), 'error'); }
}
async function deleteProduct(r, after) {
  const ok = await dialog({title: L(`حذف «${knowName(r)}»؟`, `Delete “${knowName(r)}”?`), danger: true, okText: L('حذف', 'Delete'),
    body: esc(L('يُحذف المنتج ووصفته من الموقع لكل الفريق. للإخفاء المؤقت استخدم «إخفاء».', 'The product and its recipe are removed for the whole team. To remove it for a while, use “Hide”.'))});
  if (!ok) return;
  try { await saveProducts(P => { if (r.custom) delete P[r.id]; else P[r.id] = {deleted: true}; }); toast(L('حُذف المنتج', 'Product deleted')); if (after) after(); }
  catch (err) { toast(typeof apiErrorText === 'function' ? apiErrorText(err) : String(err), 'error'); }
}
/* list of every product (hidden ones too), grouped by category, with the actions */
function openProductManager(after) {
  let root, close;
  const body = () => `<div class="row spread"><h3>${L('إدارة المنتجات', 'Manage products')}</h3><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
    <p class="small muted">${L('خاص بالمشرف — التغييرات تظهر لكل الفريق.', 'Admins only — changes show for the whole team.')}</p>
    <button class="btn primary block" id="pmNew" type="button" style="margin:10px 0">${ic('plus')} ${L('منتج جديد', 'New product')}</button>
    ${RECIPE_CATS.map(c => { const items = RECIPES_ALL.filter(r => r.cat === c.id); return items.length ? `<h4 class="pm-cat">${esc(lang === 'ar' ? c.ar : c.en)} <small>${items.length}</small></h4>
      <div class="rows">${items.map(r => `<div class="item-row pm-row ${r.hidden ? 'is-hidden' : ''}"><span class="kn-art sm">${recipeArt(r)}</span>
        <div class="grow"><div class="title">${esc(knowName(r))}${r.hidden ? ` <span class="badge">${L('مخفي', 'Hidden')}</span>` : ''}${r.custom ? ` <span class="badge teal">${L('جديد', 'New')}</span>` : ''}</div><div class="sub ltr">${esc(r.n)}</div></div>
        <button class="icon-btn" data-pe="${esc(r.id)}" type="button" aria-label="${t('edit')}" title="${t('edit')}">${ic('edit')}</button>
        <button class="icon-btn" data-ph="${esc(r.id)}" type="button" aria-label="hide" title="${r.hidden ? L('إظهار', 'Show') : L('إخفاء', 'Hide')}">${ic(r.hidden ? 'eye' : 'eyeOff')}</button>
        <button class="icon-btn" data-pd="${esc(r.id)}" type="button" aria-label="${L('حذف', 'Delete')}" title="${L('حذف', 'Delete')}" style="color:var(--bad)">${ic('trash')}</button></div>`).join('')}</div>` : ''; }).join('')}`;
  const redraw = () => { root.querySelector('.sheet').innerHTML = '<div class="sheet-handle"></div>' + body(); bind(); if (after) after(); };
  const byId = id => RECIPES_ALL.find(r => r.id === id);
  function bind() {
    root.querySelector('#pmNew').addEventListener('click', () => openProductEditor(null, redraw));
    root.querySelectorAll('[data-pe]').forEach(b => b.addEventListener('click', () => openProductEditor(byId(b.dataset.pe), redraw)));
    root.querySelectorAll('[data-ph]').forEach(b => b.addEventListener('click', () => { const r = byId(b.dataset.ph); setProductHidden(r, !r.hidden, redraw); }));
    root.querySelectorAll('[data-pd]').forEach(b => b.addEventListener('click', () => deleteProduct(byId(b.dataset.pd), redraw)));
  }
  close = sheet(body(), (w, c) => { root = w; });
  bind();
}
