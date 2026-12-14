/* knowledge.html?list=6&branch=NO[&week=YYYY-MM-DD] — Weekly Product Knowledge check of one branch.
   The week's products (picked by an admin / list editor) appear as photo icons; tap one → ask the employee →
   Knows · Partly · Doesn't know (+ comment). The recipe card is one tap away so the auditor can compare the answer.
   Saved as statuses: {hdr: {date, time}, emp: {id, name, role}, k: [keys], p: {key: {v, c}}} */
hafmBoot(function () {
  const list = getList(qs('list'));
  if (!list || !isKnowledge(list)) { location.replace('home.html'); return; }
  const b = branchByNo(qs('branch'));
  if (!b) { location.replace(`list.html?id=${list.id}`); return; }
  const weekParam = qs('week');
  const rep = (weekParam && state.reports.find(r => r.checklistId === list.id && r.weekStart === weekParam)) || ensureCurrentWeek(list.id);
  const isPast = rep.weekStart !== currentWeekStart();
  renderShell({active: 'home', back: `list.html?id=${list.id}&city=${encodeURIComponent(b.cityEn)}`, title: bName(b), sub: listName(list)});
  const u = currentUser();
  const existing = rep.checks[b.no];
  const clone = o => JSON.parse(JSON.stringify(o));
  const we = fmtDate(addDays(parseDate(rep.weekStart), 6)), today = todayStr();
  const defDate = isPast ? we : (today < rep.weekStart ? rep.weekStart : today > we ? we : today);
  const nowTime = () => new Intl.DateTimeFormat('en-GB', {timeZone: CFG.TIME_ZONE || 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date());
  let draft = existing && existing.s && existing.s.p ? clone(existing.s) : {hdr: {date: defDate, time: nowTime()}, emp: {}, p: {}};
  draft.emp = draft.emp || {}; draft.p = draft.p || {};
  let remarks = existing ? existing.remarks || '' : '';
  let dirty = false;
  const keys = () => (existing && existing.s && Array.isArray(existing.s.k) && existing.s.k.length ? existing.s.k : knowWeek(getList(list.id), rep.weekStart));
  const pct = v => (v == null ? '—' : Math.round(v) + '%');
  const opt = v => KNOW_OPTS.find(o => o.v === v);

  function tile(k) {
    const r = recipeByKey(k), x = draft.p[k] || {}, o = opt(x.v);
    return `<button type="button" class="kn-it ${o ? 'st-' + o.tone : ''}" data-k="${esc(k)}">
      <span class="kn-art">${recipeArt(r)}${o ? `<span class="kn-st">${o.v === 'ok' ? ic('check') : o.v === 'no' ? ic('x') : '½'}</span>` : ''}</span>
      <b>${esc(knowName(r))}</b><small>${o ? esc(lang === 'ar' ? o.ar : o.en) : L('لم يُسأل', 'Not asked')}</small></button>`;
  }
  function render() {
    const ks = keys(), sc = knowScore(draft, ks), g = typeof geoOf === 'function' ? geoOf(b) : null;
    const y0 = window.scrollY;
    $('#page').innerHTML = `
      <section class="branch-card">
        ${b.code ? `<span class="code ltr">${esc(b.code)}</span> ` : ''}<span class="small" style="color:#cfc4b6">#${b.no}</span>
        <h2>${esc(bName(b))}</h2>
        <div class="meta">
          <span>${ic('pin')} ${esc(cityName(b))}</span>${b.manager ? `<span>${ic('user')} ${esc(b.manager)}</span>` : ''}
          ${g ? `<a class="map-link" href="${esc(g.maps)}" target="_blank" rel="noopener">${ic('nav')} ${L('الموقع على الخريطة', 'Open in Maps')}</a>` : ''}
          <span>${ic('star')} ${esc(listName(list))}</span><span>${ic('calendar')} ${esc(weekLabel(rep.weekStart))}</span>
        </div>
      </section>
      ${isPast ? `<div class="card cream flat small">${ic('alert')} ${L('تعدّل تقرير أسبوع سابق.', 'You are editing a past week’s report.')}</div>` : ''}
      ${existing ? `<div class="card cream flat small">${ic('check')} ${L('أُدخل بواسطة', 'Submitted by')} <b>${esc(existing.auditor || '')}</b> ${existing.at ? '· ' + esc(timeAgo(existing.at)) : ''} — ${L('يمكنك التعديل والحفظ.', 'you can edit and save.')}</div>` : ''}
      <div class="card">
        <div class="row"><div class="grow"><label class="lbl" for="hDate" style="margin-top:0">${t('date')}</label><input class="input ltr" type="date" id="hDate" value="${esc(draft.hdr.date)}" min="${rep.weekStart}" max="${we}"></div>
          <div class="grow"><label class="lbl" for="hTime" style="margin-top:0">${L('الوقت', 'Time')}</label><input class="input ltr" type="time" id="hTime" value="${esc(draft.hdr.time || '')}"></div></div>
        <p class="hint">${t('auditor')}: <b>${esc(u.name)}</b></p>
      </div>
      <div class="t-step"><span>1</span>${L('بيانات الموظف', 'Employee')}</div>
      <div class="card">
        <div class="t-emp">
          <div class="grow"><label class="lbl" for="eName">${L('الاسم', 'Name')}</label><input class="input" id="eName" value="${esc(draft.emp.name || '')}" maxlength="60" placeholder="${L('اسم الموظف', 'Employee name')}"></div>
          <div class="grow"><label class="lbl" for="eId">${L('الرقم الوظيفي', 'Employee ID')}</label><input class="input ltr" id="eId" value="${esc(draft.emp.id || '')}" maxlength="20" inputmode="numeric"></div>
        </div>
        <label class="lbl">${L('المسمى', 'Position')}</label>
        <div class="seg kn-role">${KNOW_ROLES.map(r => `<button type="button" data-role="${r.v}" class="${draft.emp.role === r.v ? 'on' : ''}">${esc(lang === 'ar' ? r.ar : r.en)}</button>`).join('')}</div>
      </div>
      <div class="t-step"><span>2</span>${L('منتجات هذا الأسبوع', 'This week’s products')} <small>${L('المس المنتج واسأل الموظف عنه', 'tap a product and ask the employee')}</small></div>
      ${ks.length ? `<div class="kn-grid">${ks.map(tile).join('')}</div>` : `<div class="empty">${ic('star')}<b>${L('لم تُحدَّد منتجات هذا الأسبوع بعد', 'This week’s products are not set yet')}</b>
          <p>${canEditLists() ? L('اخترها الآن — تظهر لكل الفاحصين.', 'Pick them now — every auditor will see them.') : L('يحددها المشرف أو محرّر القوائم.', 'An admin or list editor sets them.')}</p>
          ${canEditLists() ? `<button class="btn primary" id="pickBtn" type="button" style="margin-top:10px">${ic('edit')} ${L('اختيار المنتجات', 'Pick products')}</button>` : ''}</div>`}
      ${ks.length ? `<div class="card t-total">
        <div class="row spread"><h3>${L('النتيجة', 'Result')}</h3>${sc.pct == null ? '' : `<span class="t-res ${sc.passed ? 'ok' : 'low'}">${sc.passed ? L('ناجح', 'Passed') : L('راسب', 'Failed')}</span>`}</div>
        <div class="kpis" style="margin-top:10px">
          <div class="kpi"><b>${pct(sc.pct)}</b><span>${L('الدرجة', 'Score')}</span></div>
          <div class="kpi teal"><b>${sc.ok}</b><span>${L('يعرف', 'Knows')}</span></div>
          <div class="kpi havan"><b>${sc.part}</b><span>${L('جزئيًا', 'Partly')}</span></div>
          <div class="kpi red"><b>${sc.no}</b><span>${L('لا يعرف', 'Doesn’t know')}</span></div>
        </div>
        <p class="small muted" style="margin-top:8px">${sc.answered}/${sc.total} ${L('منتج', 'products')} · ${L('يعرف = 1، جزئيًا = ½', 'Knows = 1, Partly = ½')} · ${L('النجاح من', 'Pass mark')} ${KNOW_PASS}%</p>
      </div>` : ''}
      <div><label class="lbl" for="remarks">${t('remarks')}</label><textarea class="input" id="remarks" rows="2">${esc(remarks)}</textarea></div>
      <div class="sticky-actions no-print">
        <button class="btn primary" id="saveBtn" type="button" ${ks.length ? '' : 'disabled'}>${ic('check')} ${t('save')}</button>
      </div>`;
    bind();
    window.scrollTo(0, y0);
  }
  const keep = () => {
    const v = id => { const el = $('#' + id); return el ? el.value : null; };
    if (v('hDate') != null) draft.hdr.date = v('hDate') || defDate;
    if (v('hTime') != null) draft.hdr.time = v('hTime');
    if (v('remarks') != null) remarks = v('remarks');
    if (v('eName') != null) draft.emp.name = v('eName').trim();
    if (v('eId') != null) draft.emp.id = v('eId').trim();
  };
  /* one product: photo, the three answers, comment, and the recipe for reference */
  function ask(k) {
    keep();
    const r = recipeByKey(k), x = Object.assign({}, draft.p[k] || {});
    sheet(`<div class="row spread"><span></span><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
      <div class="rd-hero"><span class="rd-art">${recipeArt(r)}${recipePhoto(r) ? recipeBadge(r, esc) : ''}</span>
        <h2>${esc(knowName(r))}</h2>${lang === 'ar' ? `<div class="muted ltr">${esc(r.n)}</div>` : ''}</div>
      <p class="small muted" style="text-align:center;margin-top:6px">${L('اسأل الموظف عن المكونات والكميات وطريقة التحضير', 'Ask about the ingredients, quantities and method')}</p>
      <div class="kn-opts">${KNOW_OPTS.map(o => `<button type="button" class="kn-opt ${o.tone} ${x.v === o.v ? 'on' : ''}" data-v="${o.v}">${esc(lang === 'ar' ? o.ar : o.en)}</button>`).join('')}</div>
      <label class="lbl" for="knC">${L('ملاحظة (اختياري)', 'Comment (optional)')}</label>
      <textarea class="input" id="knC" rows="2" maxlength="400" placeholder="${L('مثال: نسي كمية الحليب', 'e.g. forgot the milk quantity')}">${esc(x.c || '')}</textarea>
      <details class="kn-ref"><summary>${ic('book')} ${L('الوصفة المرجعية', 'Reference recipe')}</summary>
        <div class="rd-list ltr">${r.rows.map(row => `<div class="rd-row"><span>${esc(row[0])}</span><b>${row.slice(1).filter(v => v != null && v !== '').map(esc).join(' / ') || '—'}</b></div>`).join('')}</div>
        <p class="small muted ltr" style="margin-top:6px">${esc(r.sizes.join(' / '))}${r.time ? ' · ' + esc(r.time) : ''}</p></details>
      <button class="btn primary block" id="knOk" type="button" style="margin-top:14px">${ic('check')} ${L('تم', 'Done')}</button>`, (w, close) => {
      w.querySelectorAll('.kn-opt').forEach(btn => btn.addEventListener('click', () => {
        x.v = x.v === btn.dataset.v ? '' : btn.dataset.v;
        w.querySelectorAll('.kn-opt').forEach(o => o.classList.toggle('on', o.dataset.v === x.v));
      }));
      w.querySelector('#knOk').addEventListener('click', () => {
        x.c = w.querySelector('#knC').value.trim();
        if (x.v || x.c) draft.p[k] = {v: x.v || '', c: x.c}; else delete draft.p[k];
        dirty = true; close(); render();
      });
    });
  }
  function bind() {
    $$('input,textarea').forEach(el => el.addEventListener('input', () => { dirty = true; }));
    $$('[data-role]').forEach(x => x.addEventListener('click', () => { keep(); draft.emp.role = draft.emp.role === x.dataset.role ? '' : x.dataset.role; dirty = true; render(); }));
    $$('.kn-it').forEach(x => x.addEventListener('click', () => ask(x.dataset.k)));
    const pb = $('#pickBtn');
    if (pb) pb.addEventListener('click', () => { keep(); openKnowPicker(getList(list.id), rep.weekStart, async ks => { await saveKnowWeek(getList(list.id), rep.weekStart, ks); toast(L('حُفظت منتجات الأسبوع', 'Week products saved')); render(); }); });
    $('#saveBtn').addEventListener('click', doSave);
  }
  async function doSave() {
    keep();
    const ks = keys(), sc = knowScore(draft, ks);
    if (!sc.answered) { toast(L('قيّم منتجًا واحدًا على الأقل.', 'Rate at least one product.'), 'error'); return; }
    if (!draft.emp.name) { toast(L('اكتب اسم الموظف.', 'Enter the employee name.'), 'error'); $('#eName').focus(); return; }
    if (sc.answered < sc.total && !(await dialog({title: L('منتجات بلا إجابة', 'Unanswered products'), okText: t('save'),
      body: esc(L(`قُيّم ${sc.answered} من ${sc.total} منتجًا. غير المقيّمة لا تُحسب في الدرجة. الحفظ الآن؟`, `${sc.answered} of ${sc.total} products rated. Unrated products do not count. Save now?`))}))) return;
    Object.keys(draft.p).forEach(k => { if (!ks.includes(k)) delete draft.p[k]; });
    const s = Object.assign(clone(draft), {k: ks.slice()});
    rep.checks[b.no] = {s, remarks: remarks.trim(), auditor: u.name, email: u.email, at: new Date().toISOString(),
      history: ((existing && existing.history) || []).concat(existing && existing.auditor ? [{auditor: existing.auditor, at: existing.at}] : []).slice(-5)};
    save(); dirty = false;
    if (REMOTE) {
      $$('.sticky-actions .btn').forEach(x => { x.disabled = true; });
      const sent = await saveEntryRemote(list.id, rep.weekStart, b.no, s, remarks.trim());
      rep.checks[b.no].pending = !sent; save();
      $$('.sticky-actions .btn').forEach(x => { x.disabled = false; });
      toast(sent ? t('saved') + ' — ' + bName(b) : L('حُفظ على جهازك — سيُرسل تلقائياً عند عودة الاتصال', 'Saved on this device — it will be sent when you are back online'), sent ? undefined : 'error');
    } else toast(t('saved') + ' — ' + bName(b));
  }
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  render();
});
