/* admin.html[?new=1|?edit=N] — manage checklists & surveys (admins and list editors only) */
hafmBoot(function () {
  const editId = qs('edit'), isNew = qs('new') === '1';
  renderShell({active: 'account', back: editId || isNew ? 'admin.html' : 'home.html', title: t('manageLists'), sub: L('القوائم والسيرفيات', 'Lists & surveys')});
  if (!canEditLists()) {
    $('#page').innerHTML = `<div class="empty">${ic('lock')}<b>${t('noPermission')}</b><p>${L('اطلب من المشرف منحك صلاحية «محرّر قوائم».', 'Ask an admin to grant you the “list editor” role.')}</p><a class="btn ghost" href="home.html">${t('home')}</a></div>`;
    return;
  }
  const u = currentUser();
  /* save a list: shared database when connected, else this device */
  async function persist(l) {
    if (!REMOTE) { if (!getList(l.id)) state.checklists.push(l); save(); return l; }
    const saved = await api('hafm_save_checklist', {p_token: getSession().token, p_list: l});
    saved.archived = !!saved.archived;
    const i = state.checklists.findIndex(x => x.id === saved.id || x.id === l.id);
    if (i >= 0) state.checklists[i] = saved; else state.checklists.push(saved);
    save(); return saved;
  }
  const fail = err => toast(apiErrorText(err), 'error');
  const hasData = l => state.reports.some(r => r.checklistId === l.id && Object.keys(r.checks).length);
  const entryCount = l => state.reports.filter(r => r.checklistId === l.id && !r.seed).reduce((n, r) => n + Object.keys(r.checks).length, 0);
  const admin = isAdmin();
  /* who may do what: admins everything (except changing the beverage items, tied to the Excel template); editors their own lists */
  const canEdit = l => (admin ? l.id !== 1 : !l.locked);
  const canDelete = l => (admin ? true : !l.locked && !hasData(l));

  /* delete with TWO warnings; the server keeps a recovery copy of the list and its entries */
  async function deleteList(l, after) {
    const n = entryCount(l), name = listName(l);
    const ok1 = await dialog({title: L(`حذف «${name}»؟`, `Delete “${name}”?`), danger: true, okText: L('متابعة', 'Continue'),
      body: esc(n ? L(`هذه القائمة فيها ${n} إدخال من الفروع. ستُحذف القائمة وكل إدخالاتها من كل الأسابيع، ولن تظهر في التقارير ولا في ملفات Excel، لجميع الموظفين.`,
        `This list has ${n} branch entr${n > 1 ? 'ies' : 'y'}. The list and all its entries, in every week, will be removed for everyone, from reports and Excel files.`)
        : L('ستُحذف القائمة من التطبيق لجميع الموظفين.', 'The list will be removed from the app for everyone.'))});
    if (!ok1) return;
    const ok2 = await dialog({title: L('تأكيد أخير', 'Final confirmation'), danger: true, okText: L('حذف نهائياً', 'Delete permanently'), cancelText: L('تراجع', 'Keep it'),
      body: `<p>${esc(L(`هل أنت متأكد من حذف «${name}» نهائياً؟`, `Are you sure you want to permanently delete “${name}”?`))}</p>
        <p class="small muted" style="margin-top:8px">${esc(L('إن كنت تريد إخفاءها فقط مع الاحتفاظ بتقاريرها فاستخدم «أرشفة» بدل الحذف.', 'To only hide it and keep its reports, use “Archive” instead.'))}</p>`});
    if (!ok2) return;
    try {
      if (REMOTE) await api('hafm_delete_checklist', {p_token: getSession().token, p_id: l.id});
      state.checklists = state.checklists.filter(x => x.id !== l.id); state.reports = state.reports.filter(r => r.checklistId !== l.id); save();
      toast(L(`حُذفت «${name}»`, `“${name}” deleted`)); after();
    } catch (err) { fail(err); }
  }
  async function restoreBuiltIns() {
    try {
      for (const b of defaultChecklists()) if (!getList(b.id)) await persist(b);
      toast(L('استُعيدت القوائم المدمجة', 'Built-in lists restored')); overview();
    } catch (err) { fail(err); }
  }

  /* ---------- overview ---------- */
  function overview() {
    const act = state.checklists.filter(l => !l.archived && !isKnowledge(l)), arch = state.checklists.filter(l => l.archived && !isKnowledge(l));
    const row = l => {
      const rep = l.archived ? null : ensureCurrentWeek(l.id);
      return `<div class="item-row"><span class="lead ${listTone(l)}">${ic(listIcon(l))}</span>
        <div class="grow"><div class="title">${esc(listName(l))}</div>
        <div class="sub">${kindName(l)}${usesItems(l) ? ` · ${l.items.length} ${t('items')}` : ''}${rep ? ` · ${doneCount(rep)}/${totalOf(l)} ${t('submitted')}` : ''}${l.createdBy ? ' · ' + esc(l.createdBy) : ''}</div></div>
        <div class="row" style="gap:6px">
          ${l.archived ? `<button class="btn sm ghost" data-restore="${l.id}" type="button">${t('restore')}</button>`
            : canEdit(l) ? `<a class="btn sm ghost" href="admin.html?edit=${l.id}">${ic('edit')} ${t('edit')}</a>`
            : `<span class="badge" title="${L('مرتبطة بقالب الإكسل', 'Tied to the Excel template')}">${ic('lock')}</span>`}
          ${admin && !l.archived ? `<button class="icon-btn" data-archive="${l.id}" type="button" aria-label="${t('archive')}" title="${t('archive')}" style="width:38px;height:38px">${ic('archive')}</button>` : ''}
          ${canDelete(l) ? `<button class="icon-btn" data-del="${l.id}" type="button" aria-label="${t('delete')}" title="${t('delete')}" style="width:38px;height:38px;color:var(--bad)">${ic('trash')}</button>` : ''}
        </div></div>`;
    };
    const missing = admin && defaultChecklists().filter(b => !getList(b.id));
    $('#page').innerHTML = `
      <a class="btn btn-arrow dark block" href="admin.html?new=1"><span class="circ">${ic('plus')}</span>${L('إنشاء قائمة أو سيرفي جديد', 'Create a new list or survey')}</a>
      ${sectionHead(L('القوائم النشطة', 'Active lists'), `${act.length}`)}
      <div class="rows">${act.map(row).join('')}</div>
      ${arch.length ? sectionHead(L('المؤرشفة', 'Archived'), `${arch.length}`) + `<div class="rows">${arch.map(row).join('')}</div>` : ''}
      ${missing && missing.length ? `<button class="btn ghost block" id="restoreBuiltIns" type="button">${ic('refresh')} ${L('استعادة القوائم المدمجة', 'Restore built-in lists')}: ${missing.map(b => esc(listName(b))).join('، ')}</button>` : ''}
      <p class="hint">${admin
        ? L('بصفتك مشرفاً: تستطيع تعديل وأرشفة وحذف أي قائمة. بنود «فحص جودة المشروبات» ثابتة لأنها مرتبطة بقالب الإكسل الأصلي. الحذف يطلب تأكيدين.', 'As an admin you can edit, archive and delete any list. The beverage list’s items stay fixed (original Excel template). Deleting asks twice.')
        : L('محرّر القوائم يعدّل قوائمه ويحذف ما لا إدخالات فيه. القوائم المدمجة يديرها المشرف.', 'List editors edit their lists and delete lists with no entries. Built-in lists are managed by admins.')}</p>`;
    $$('[data-restore]').forEach(b => b.addEventListener('click', () => { const l = getList(b.dataset.restore); persist(Object.assign({}, l, {archived: false})).then(() => { toast(t('saved')); overview(); }).catch(fail); }));
    $$('[data-archive]').forEach(b => b.addEventListener('click', async () => {
      const l = getList(b.dataset.archive);
      if (await dialog({title: t('archive'), body: esc(L(`ستختفي «${listName(l)}» من الصفحة الرئيسية، وتبقى تقاريرها محفوظة. يمكنك استعادتها لاحقاً.`, `“${listName(l)}” leaves the home page; its reports stay. You can restore it later.`)), okText: t('archive')}))
        persist(Object.assign({}, l, {archived: true})).then(() => { toast(t('saved')); overview(); }).catch(fail);
    }));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => deleteList(getList(b.dataset.del), overview)));
    const rb = $('#restoreBuiltIns'); if (rb) rb.addEventListener('click', restoreBuiltIns);
  }

  /* ---------- editor ---------- */
  /* photo inspections: name + (warehouse task) the warehouses; the checkpoints are the review file's classes */
  function auditEditor(list) {
    if (!admin) { location.replace('admin.html'); return; }
    const d = JSON.parse(JSON.stringify(list)); const WH = d.scope === 'warehouse';
    if (WH && !d.sites) d.sites = [];
    const used = no => state.reports.some(r => r.checklistId === list.id && r.checks[no]);
    function draw() {
      $('#page').innerHTML = `
        <h1 style="font-size:26px">${L('تعديل المهمة', 'Edit task')}</h1>
        <div class="card">
          <label class="lbl" for="nAr" style="margin-top:0">${L('الاسم (العربية)', 'Name (Arabic)')}</label><input class="input" id="nAr" value="${esc(d.nameAr)}" maxlength="70">
          <label class="lbl" for="nEn">${L('الاسم (English)', 'Name (English)')}</label><input class="input ltr" id="nEn" value="${esc(d.name)}" maxlength="70">
          <p class="hint">${isTemp(d) ? L('بنود ثابتة من ملف Drip coffee temp test: الرقم التسلسلي، حرارة الحفظ، النتيجة، موقع الماكينة. الحد الأدنى يُعدَّل من صفحة التقرير.', 'Fixed fields from the Drip coffee temp test file: serial no., holding temp, result, machine location. The minimum is set on the report page.') : isTraining(d) ? L('الأقسام والمحاور ثابتة من ملف Training Efficiency (عامل النظافة · الكاشير · الباريستا · مسؤول الفرع).', 'Departments and areas are fixed from the Training Efficiency file (Cleaner · Cashier · Barista · Store In-Charge).') : L('نقاط الفحص هي تصنيفات ملف المراجعة (حرجة · كبرى · بسيطة) + «أخرى» للصيانة والتقنية والمستودع والموارد البشرية. ملف Excel ثابت على القالب الأصلي.', 'The checkpoints are the review file’s classes (Critical · Major · Minor) + “Other” for maintenance, IT, warehouse and HR. The Excel stays on the original template.')}</p>
        </div>
        ${WH ? `<div class="card">
          <div class="row spread"><h3>${L('المستودعات', 'Warehouses')} (${d.sites.length})</h3><button class="btn sm ghost" id="addSite" type="button">${ic('plus')} ${L('مستودع', 'Warehouse')}</button></div>
          <div class="stack" style="margin-top:10px">${d.sites.map((x, i) => `<div class="q-card" style="padding:12px">
            <div class="row"><span class="badge">#${x.no}</span><div class="grow"></div>
              <button class="icon-btn" data-sdel="${i}" type="button" aria-label="${t('delete')}" style="width:34px;height:34px;color:var(--bad)">${ic('trash')}</button></div>
            <div class="row" style="margin-top:8px"><input class="input ltr" data-sen="${i}" value="${esc(x.name)}" maxlength="50" placeholder="Riyadh Warehouse">
              <input class="input" data-sar="${i}" value="${esc(x.nameAr || '')}" maxlength="50" placeholder="مستودع الرياض"></div>
            <div class="row" style="margin-top:8px"><input class="input ltr" data-sce="${i}" value="${esc(x.cityEn || '')}" maxlength="30" placeholder="City: Riyadh">
              <input class="input" data-sca="${i}" value="${esc(x.cityAr || '')}" maxlength="30" placeholder="المدينة: الرياض"></div>
          </div>`).join('')}</div>
          <p class="hint">${L('الاسم بالإنجليزية يظهر في ملف Excel (خانة Warehouse واسم الملف).', 'The English name goes into the Excel (Warehouse cell and file name).')}</p>
        </div>` : ''}
        <p class="err" id="fErr"></p>
        <div class="sticky-actions"><button class="btn primary" id="sv" type="button">${ic('check')} ${t('save')}</button><a class="btn ghost" href="admin.html">${t('cancel')}</a></div>`;
      const sync = () => { d.nameAr = $('#nAr').value.trim(); d.name = $('#nEn').value.trim();
        if (WH) d.sites.forEach((x, i) => { x.name = $(`[data-sen="${i}"]`).value.trim(); x.nameAr = $(`[data-sar="${i}"]`).value.trim(); x.cityEn = $(`[data-sce="${i}"]`).value.trim(); x.cityAr = $(`[data-sca="${i}"]`).value.trim(); }); };
      if (WH) {
        $('#addSite').addEventListener('click', () => { sync(); const no = Math.max(900, ...d.sites.map(x => +x.no)) + 1; if (no > 999) return; d.sites.push({no, name: '', nameAr: '', cityEn: '', cityAr: ''}); draw(); });
        $$('[data-sdel]').forEach(b => b.addEventListener('click', async () => { sync(); const x = d.sites[+b.dataset.sdel];
          if (used(x.no) && !(await dialog({title: L('حذف المستودع؟', 'Remove this warehouse?'), danger: true, okText: t('delete'), body: esc(L('لهذا المستودع زيارات محفوظة — ستختفي من التقارير.', 'This warehouse has saved visits — they will leave the reports.'))}))) return;
          d.sites.splice(+b.dataset.sdel, 1); draw(); }));
      }
      $('#sv').addEventListener('click', async () => {
        sync();
        if (!d.name && !d.nameAr) { $('#fErr').textContent = L('اكتب الاسم.', 'Enter the name.'); return; }
        if (WH && d.sites.some(x => !x.name)) { $('#fErr').textContent = L('اكتب اسم كل مستودع بالإنجليزية.', 'Enter each warehouse’s English name.'); return; }
        try { await persist(Object.assign({}, list, {name: d.name || d.nameAr, nameAr: d.nameAr || d.name, sites: WH ? d.sites : undefined})); toast(t('saved')); go('admin.html'); }
        catch (err) { fail(err); }
      });
    }
    draw();
  }

  function editor(list) {
    if (list && (isAudit(list) || isTraining(list) || isTemp(list))) { auditEditor(list); return; }
    const creating = !list;
    const d = creating ? {name: '', nameAr: '', kind: 'survey', icon: 'clipboard', tone: 'havan', items: [{id: '', label: '', labelAr: ''}]}
      : JSON.parse(JSON.stringify(list));
    if (!creating && !canEdit(list)) { location.replace('admin.html'); return; }
    const kindLocked = !creating && hasData(list);
    if (!d.options || !d.options.length) d.options = DEFAULT_SURVEY_OPTIONS.map(o => Object.assign({}, o));
    const usedValues = new Set(); if (!creating) state.reports.filter(r => r.checklistId === list.id).forEach(r => Object.values(r.checks).forEach(c => Object.values(c.s || {}).forEach(v => { if (v) usedValues.add(v); })));
    const TONE_NAMES = {ok: L('سليم / إيجابي (أخضر)', 'Good (green)'), bad: L('مشكلة / انحراف (أحمر)', 'Problem (red)'), fixed: L('أُصلح (أصفر)', 'Fixed (amber)'),
      nc: L('لم يُفحص (رمادي)', 'Not checked (grey)'), na: L('غير متوفر / لا ينطبق (بنفسجي)', 'Not available (purple)')};
    const PRESETS = [{v: 'لا يوجد', ar: 'لا يوجد', en: 'Not available', tone: 'na'}, {v: 'لم يتم التحقق', ar: 'لم يتم التحقق', en: 'Not checked', tone: 'nc'},
      {v: 'أُصلح', ar: 'أُصلح في الزيارة', en: 'Fixed on visit', tone: 'fixed'}, {v: '⚠️', ar: 'جزئي', en: 'Partial', tone: 'fixed'}];

    function draw() {
      $('#page').innerHTML = `
        <h1 style="font-size:26px">${creating ? t('newList') : L('تعديل القائمة', 'Edit list')}</h1>
        <form class="stack" id="f" novalidate>
          <div class="card">
            <label class="lbl" for="nAr" style="margin-top:0">${L('اسم القائمة (العربية)', 'List name (Arabic)')}</label>
            <input class="input" id="nAr" value="${esc(d.nameAr)}" maxlength="70" placeholder="${L('مثال: نظافة منطقة التحضير', 'e.g. نظافة منطقة التحضير')}">
            <label class="lbl" for="nEn">${L('اسم القائمة (English)', 'List name (English)')}</label>
            <input class="input ltr" id="nEn" value="${esc(d.name)}" maxlength="70" placeholder="e.g. Prep area cleanliness">
            <label class="lbl">${L('النوع', 'Type')}</label>
            <div class="seg" id="kind">
              <button type="button" data-k="survey" class="${d.kind === 'survey' ? 'on' : ''}" ${kindLocked ? 'disabled' : ''}>${t('survey')} — ✅ / ❌ / N/A</button>
              <button type="button" data-k="fixed" class="${d.kind === 'fixed' ? 'on' : ''}" ${kindLocked ? 'disabled' : ''}>${t('fixed')} — ${L('5 حالات', '5 statuses')}</button>
            </div>
            <p class="hint">${kindLocked ? L('لا يمكن تغيير النوع بعد وجود إدخالات.', 'Type cannot change once entries exist.') : d.kind === 'fixed' ? 'Okay · Not okay and fixed · Not fixed · Not checked · not available' : L('خيارات الإجابة تُحدَّد في الأسفل — ما معناه «مشكلة» يُعلَّم كانحراف فوراً.', 'Answer options are set below — anything meaning “problem” is flagged at once.')}</p>
            <label class="lbl">${L('الأيقونة', 'Icon')}</label>
            <div class="row wrap" id="icons">${LIST_ICONS.map(i => `<button type="button" class="icon-btn ${d.icon === i ? 'sel' : ''}" data-i="${i}" style="${d.icon === i ? 'background:var(--teal);border-color:var(--teal)' : ''}">${ic(i)}</button>`).join('')}</div>
            <label class="lbl">${L('اللون', 'Colour')}</label>
            <div class="seg" id="tone">${[['teal', L('تيل', 'Teal')], ['havan', L('هافان', 'Havan')], ['dark', L('داكن', 'Dark')]].map(([k, n]) => `<button type="button" data-t="${k}" class="${(d.tone || 'teal') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
          </div>

          ${d.kind === 'survey' ? `<div class="card">
            <div class="row spread"><h3>${L('خيارات الإجابة', 'Answer options')} (${d.options.length})</h3><button class="btn sm ghost" id="addOpt" type="button">${ic('plus')} ${L('خيار', 'Option')}</button></div>
            <p class="hint">${L('الرمز أو القيمة هو ما يُحفظ ويظهر في Excel. «المعنى» يحدد اللون والعدّ في التقارير، و«مشكلة» يُعلَّم كانحراف.', 'The value is what is saved and shown in Excel. The meaning sets the colour and the report counts; “problem” is flagged as a deviation.')}</p>
            <div class="stack" id="opts" style="margin-top:10px">${d.options.map((o, i) => `
              <div class="q-card" style="padding:12px">
                <div class="row"><span class="pill ${o.tone}">${esc(o.v || '…')}</span><div class="grow"></div>
                  <button class="icon-btn" data-oup="${i}" type="button" ${i === 0 ? 'disabled' : ''} aria-label="up" style="width:34px;height:34px">${ic('up')}</button>
                  <button class="icon-btn" data-odel="${i}" type="button" aria-label="${t('delete')}" style="width:34px;height:34px;color:var(--bad)">${ic('trash')}</button></div>
                <div style="display:grid;gap:8px;margin-top:8px"><input class="input" data-ov="${i}" value="${esc(o.v)}" maxlength="20" placeholder="${L('الرمز / القيمة: ✅', 'Value: ✅')}">
                  <select class="input" data-ot="${i}">${TONES.map(k => `<option value="${k}" ${o.tone === k ? 'selected' : ''}>${TONE_NAMES[k]}</option>`).join('')}</select></div>
                <div class="row" style="margin-top:8px"><input class="input" data-oar="${i}" value="${esc(o.ar || '')}" maxlength="30" placeholder="${L('الاسم بالعربية: متصل', 'Arabic name')}">
                  <input class="input ltr" data-oen="${i}" value="${esc(o.en || '')}" maxlength="30" placeholder="English: Connected"></div>
                ${usedValues.has(o.v) ? `<p class="hint">${ic('alert')} ${L('هذا الخيار مستخدم في إدخالات سابقة — تغيير الرمز يُبقيها بالرمز القديم.', 'Used in past entries — changing the value leaves them with the old one.')}</p>` : ''}
              </div>`).join('')}</div>
            <p class="small muted" style="margin-top:10px">${L('إضافة سريعة:', 'Quick add:')}</p>
            <div class="row wrap" style="gap:6px">${PRESETS.map((o, i) => `<button class="chip" data-preset="${i}" type="button">${ic('plus')} ${esc(o.v === o.ar ? o.ar : o.v + ' ' + o.ar)}</button>`).join('')}</div>
          </div>` : ''}

          <div class="card">
            <div class="row spread"><h3>${L('البنود', 'Items')} (${d.items.length})</h3><button class="btn sm ghost" id="addItem" type="button">${ic('plus')} ${L('بند', 'Item')}</button></div>
            <div class="stack" id="items" style="margin-top:12px">${d.items.map((it, i) => `
              <div class="q-card" style="padding:12px" data-row="${i}">
                <div class="row"><span class="q-num">${i + 1}</span><div class="grow"></div>
                  <button class="icon-btn" data-up="${i}" type="button" ${i === 0 ? 'disabled' : ''} aria-label="up" style="width:34px;height:34px">${ic('up')}</button>
                  <button class="icon-btn" data-down="${i}" type="button" ${i === d.items.length - 1 ? 'disabled' : ''} aria-label="down" style="width:34px;height:34px">${ic('down')}</button>
                  <button class="icon-btn" data-del="${i}" type="button" aria-label="${t('delete')}" style="width:34px;height:34px;color:var(--bad)">${ic('trash')}</button></div>
                <input class="input" data-ar="${i}" value="${esc(it.labelAr)}" placeholder="${L('اسم البند بالعربية', 'Item name in Arabic')}" style="margin-top:8px">
                <input class="input ltr" data-en="${i}" value="${esc(it.label)}" placeholder="Item name in English" style="margin-top:8px">
              </div>`).join('')}</div>
            <details style="margin-top:12px"><summary class="small" style="cursor:pointer;font-weight:700;color:var(--teal-dd)">${L('لصق عدة بنود دفعة واحدة', 'Paste several items at once')}</summary>
              <textarea class="input" id="bulk" rows="4" style="margin-top:8px" placeholder="Staff knowledge | معرفة الموظفين&#10;Small parchment paper usage | استخدام ورق الزبدة الصغير"></textarea>
              <p class="hint">${L('سطر لكل بند: English | العربية', 'One per line: English | Arabic')}</p>
              <button class="btn sm ghost" id="bulkAdd" type="button">${ic('plus')} ${L('إضافة البنود', 'Add items')}</button></details>
            ${!creating && hasData(list) ? `<p class="hint">${ic('alert')} ${L('حذف بند يخفيه من التقارير القادمة، وتبقى بياناته القديمة محفوظة.', 'Deleting an item hides it from reports; its old data stays stored.')}</p>` : ''}
          </div>
          <p class="err" id="fErr"></p>
          <button class="btn primary block" type="submit">${ic('check')} ${creating ? t('create') : t('save')}</button>
          ${!creating ? `<div class="row wrap"><button class="btn ghost" id="archBtn" type="button">${ic('archive')} ${t('archive')}</button>
            ${canDelete(list) ? `<button class="btn ghost" id="delBtn" type="button" style="color:var(--bad)">${ic('trash')} ${t('delete')}</button>` : ''}</div>` : ''}
        </form>`;
      bind();
    }
    const sync = () => {
      d.nameAr = $('#nAr').value; d.name = $('#nEn').value;
      d.items.forEach((it, i) => { it.labelAr = $(`[data-ar="${i}"]`).value; it.label = $(`[data-en="${i}"]`).value; });
      if (d.kind === 'survey') d.options.forEach((o, i) => { const g = a => $(`[${a}="${i}"]`); if (!g('data-ov')) return;
        o.v = g('data-ov').value.trim(); o.ar = g('data-oar').value.trim(); o.en = g('data-oen').value.trim(); o.tone = g('data-ot').value; });
    };
    function bind() {
      $$('#kind button').forEach(b => b.addEventListener('click', () => { sync(); d.kind = b.dataset.k; if (creating) { d.tone = d.kind === 'fixed' ? 'teal' : 'havan'; d.icon = d.kind === 'fixed' ? 'list' : 'clipboard'; } draw(); }));
      $$('#icons button').forEach(b => b.addEventListener('click', () => { sync(); d.icon = b.dataset.i; draw(); }));
      $$('#tone button').forEach(b => b.addEventListener('click', () => { sync(); d.tone = b.dataset.t; draw(); }));
      const ao = $('#addOpt'); if (ao) ao.addEventListener('click', () => { sync(); d.options.push({v: '', ar: '', en: '', tone: 'nc'}); draw(); const last = $$('[data-ov]').pop(); if (last) last.focus(); });
      $$('[data-odel]').forEach(b => b.addEventListener('click', () => { sync(); d.options.splice(+b.dataset.odel, 1); draw(); }));
      $$('[data-oup]').forEach(b => b.addEventListener('click', () => { sync(); const i = +b.dataset.oup; [d.options[i - 1], d.options[i]] = [d.options[i], d.options[i - 1]]; draw(); }));
      $$('[data-preset]').forEach(b => b.addEventListener('click', () => { sync(); const o = PRESETS[+b.dataset.preset];
        if (d.options.some(x => x.v === o.v)) { toast(L('موجود مسبقاً', 'Already there'), 'error'); return; } d.options.push(Object.assign({}, o)); draw(); }));
      $$('[data-ot]').forEach(x => x.addEventListener('change', () => { sync(); draw(); }));
      $('#addItem').addEventListener('click', () => { sync(); d.items.push({id: '', label: '', labelAr: ''}); draw(); const last = $$('[data-ar]').pop(); if (last) last.focus(); });
      $$('[data-del]').forEach(b => b.addEventListener('click', () => { sync(); d.items.splice(+b.dataset.del, 1); if (!d.items.length) d.items.push({id: '', label: '', labelAr: ''}); draw(); }));
      $$('[data-up]').forEach(b => b.addEventListener('click', () => { sync(); const i = +b.dataset.up; [d.items[i - 1], d.items[i]] = [d.items[i], d.items[i - 1]]; draw(); }));
      $$('[data-down]').forEach(b => b.addEventListener('click', () => { sync(); const i = +b.dataset.down; [d.items[i + 1], d.items[i]] = [d.items[i], d.items[i + 1]]; draw(); }));
      $('#bulkAdd').addEventListener('click', () => {
        sync();
        const lines = $('#bulk').value.split('\n').map(s => s.trim()).filter(Boolean);
        if (!lines.length) return;
        d.items = d.items.filter(it => it.label.trim() || it.labelAr.trim());
        lines.forEach(line => { const [en, ar] = line.split('|').map(s => (s || '').trim()); d.items.push({id: '', label: en || ar, labelAr: ar || en}); });
        draw(); toast(L(`أُضيف ${lines.length} بند`, `${lines.length} item(s) added`));
      });
      $('#f').addEventListener('submit', async e => {
        e.preventDefault(); sync();
        const nameAr = d.nameAr.trim(), nameEn = d.name.trim();
        const items = d.items.map(it => ({id: it.id, label: it.label.trim() || it.labelAr.trim(), labelAr: it.labelAr.trim() || it.label.trim()})).filter(it => it.label);
        if (!nameAr && !nameEn) { $('#fErr').textContent = L('اكتب اسم القائمة.', 'Enter a list name.'); return; }
        if (!items.length) { $('#fErr').textContent = L('أضف بنداً واحداً على الأقل.', 'Add at least one item.'); return; }
        let options = null;
        if (d.kind === 'survey') {
          options = d.options.filter(o => o.v || o.ar || o.en).map(o => ({v: (o.v || o.ar || o.en).trim(), ar: o.ar, en: o.en, tone: TONES.includes(o.tone) ? o.tone : 'nc'}));
          const vals = options.map(o => o.v);
          if (options.length < 2) { $('#fErr').textContent = L('أضف خيارين على الأقل.', 'Add at least two options.'); return; }
          if (options.length > 8) { $('#fErr').textContent = L('8 خيارات كحد أقصى.', 'At most 8 options.'); return; }
          if (new Set(vals).size !== vals.length) { $('#fErr').textContent = L('كل خيار يحتاج رمزاً مختلفاً.', 'Each option needs a different value.'); return; }
          if (vals.some(v => /[,"]/.test(v))) { $('#fErr').textContent = L('لا تستخدم الفاصلة أو علامة التنصيص في الرمز.', 'Do not use commas or quotes in a value.'); return; }
        }
        const used = new Set();
        items.forEach(it => { if (!it.id) { let base = slugify(it.label), id = base, k = 2; const taken = x => used.has(x) || items.some(o => o !== it && o.id === x); while (taken(id)) id = base + '-' + k++; it.id = id; } used.add(it.id); });
        if (creating) {
          const btn = $('#f button[type=submit]'); btn.disabled = true;
          try {
            const l = await persist({id: REMOTE ? null : state.nextId++, name: nameEn || nameAr, nameAr: nameAr || nameEn, kind: d.kind, slug: null, icon: d.icon, tone: d.tone, items, options: options || undefined,
              createdBy: u.name, createdAt: new Date().toISOString()});
            toast(L('تم إنشاء القائمة', 'List created')); setTimeout(() => go(`list.html?id=${l.id}`), 400);
          } catch (err) { btn.disabled = false; fail(err); }
        } else {
          try {
            await persist(Object.assign({}, list, {name: nameEn || nameAr, nameAr: nameAr || nameEn, kind: kindLocked ? list.kind : d.kind, icon: d.icon, tone: d.tone, items, options: options || undefined,
              updatedBy: u.name, updatedAt: new Date().toISOString()}));
            toast(t('saved')); setTimeout(() => go('admin.html'), 400);
          } catch (err) { fail(err); }
        }
      });
      const arch = $('#archBtn');
      if (arch) arch.addEventListener('click', async () => {
        if (await dialog({title: t('archive'), body: esc(L('ستختفي القائمة من الصفحة الرئيسية، وتبقى تقاريرها محفوظة. يمكنك استعادتها لاحقاً.', 'The list leaves the home page; its reports stay. You can restore it later.')), okText: t('archive')})) {
          persist(Object.assign({}, list, {archived: true})).then(() => go('admin.html')).catch(fail);
        }
      });
      const del = $('#delBtn');
      if (del) del.addEventListener('click', () => deleteList(list, () => go('admin.html')));
    }
    draw();
  }

  if (isNew) editor(null);
  else if (editId) { const l = getList(editId); if (!l) location.replace('admin.html'); else editor(l); }
  else overview();
});
