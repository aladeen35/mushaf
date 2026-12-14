/* training.html?list=5&branch=NO[&week=YYYY-MM-DD] — Training Efficiency audit of one branch.
   1) choose the departments seen at the visit (optional, any of: Cleaner · Cashier · Barista · Store In-Charge)
   2) each chosen department: employee ID + name, then its areas — Knowledge Gap? Yes/No · Negligence? Yes/No (+ comment, photos)
   Saved as statuses: {hdr: {date, time}, d: ['cleaner', …], emp: {cleaner: {id, name}}, a: {'cleaner.bar': {kg, ng, c, ph: [{id,w,h}]}}} */
hafmBoot(function () {
  const list = getList(qs('list'));
  if (!list || !isTraining(list)) { location.replace('home.html'); return; }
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
  let draft = existing && existing.s && Array.isArray(existing.s.d) ? clone(existing.s) : {hdr: {date: defDate, time: nowTime()}, d: [], emp: {}, a: {}};
  draft.emp = draft.emp || {}; draft.a = draft.a || {};
  let remarks = existing ? existing.remarks || '' : '';
  let dirty = false;
  const open = new Set(draft.d.slice(0, 1));           // expanded departments
  const more = new Set(Object.keys(draft.a).filter(k => draft.a[k] && (draft.a[k].c || (draft.a[k].ph || []).length)));
  const dn = d => (lang === 'ar' ? d.ar : d.en);
  const an = a => (lang === 'ar' ? a.ar : a.en);
  const pct = v => (v == null ? '—' : Math.round(v) + '%');
  const thumbs = {};
  async function loadThumbs(root) {
    for (const el of $$('img[data-ph]', root)) {
      const id = el.dataset.ph;
      if (!thumbs[id]) { try { const r = await getPhoto(id); if (r) thumbs[id] = r.data; } catch (e) {} }
      if (thumbs[id]) el.src = thumbs[id]; else el.closest('.ph').classList.add('missing');
    }
  }
  const area = id => (draft.a[id] = draft.a[id] || {kg: '', ng: '', c: '', ph: []});

  function yn(aid, key, label) {
    const v = (draft.a[aid] || {})[key] || '';
    return `<div class="tq">
      <div class="tq-l">${label}</div>
      <div class="yn" role="radiogroup" aria-label="${esc(label)}">
        <button type="button" class="yn-b ${v === 'yes' ? 'on yes' : ''}" data-a="${aid}" data-k="${key}" data-v="yes" role="radio" aria-checked="${v === 'yes'}">${L('نعم', 'Yes')}</button>
        <button type="button" class="yn-b ${v === 'no' ? 'on no' : ''}" data-a="${aid}" data-k="${key}" data-v="no" role="radio" aria-checked="${v === 'no'}">${L('لا', 'No')}</button>
      </div></div>`;
  }
  function areaCard(d, a, i) {
    const x = draft.a[a.id] || {}, done = x.kg && x.ng, bad = x.kg === 'yes' || x.ng === 'yes';
    return `<div class="t-area ${done ? (bad ? 'bad' : 'good') : ''}" id="ar-${a.id.replace('.', '-')}">
      <div class="t-area-h"><span class="t-num">${i + 1}</span><div class="grow"><div class="t-title ltr">${esc(a.en)}</div>${lang === 'ar' ? `<div class="small muted">${esc(a.ar)}</div>` : ''}</div>
        <span class="t-pts ltr">${done ? (bad ? 0 : TRAIN_PTS) : '–'}/${TRAIN_PTS}</span></div>
      ${yn(a.id, 'kg', `${L('فجوة معرفية', 'Knowledge Gap')} <span class="muted small ltr">Staff Knowledge</span>`)}
      ${yn(a.id, 'ng', `${L('إهمال', 'Negligence')} <span class="muted small ltr">Negligence</span>`)}
      <button type="button" class="link-more" data-more="${a.id}">${ic(more.has(a.id) ? 'x' : 'plus')} ${more.has(a.id) ? L('إخفاء التفاصيل', 'Hide details') : L('إضافة مزيد من التفاصيل (ملاحظة / صور)', 'Add more details (comment / photos)')}${!more.has(a.id) && (x.c || (x.ph || []).length) ? ' •' : ''}</button>
      ${more.has(a.id) ? `<div class="t-more">
        <textarea class="input ltr" rows="2" maxlength="500" data-c="${a.id}" placeholder="Deviation remarks — e.g. Not aware of the chemical used…">${esc(x.c || '')}</textarea>
        <div class="ph-strip">${(x.ph || []).map((p, k) => `<span class="ph"><button type="button" class="ph-open" data-ed="${a.id}" data-k="${k}" aria-label="${L('تعديل الصورة', 'Edit photo')}"><img data-ph="${esc(p.id)}" alt=""></button><span class="ph-ed" aria-hidden="true">${ic('edit')}</span><button type="button" class="ph-x" data-rm="${a.id}" data-k="${k}" aria-label="${t('delete')}">${ic('x')}</button></span>`).join('')}</div>
        <div class="ph-picks"><label class="btn sm primary ph-pick">${ic('camera')} ${L('الكاميرا', 'Camera')}<input type="file" accept="image/*" capture="environment" data-file="${a.id}" hidden></label>
          <label class="btn sm ghost ph-pick">${ic('image')} ${L('المعرض', 'Gallery')}<input type="file" accept="image/*" multiple data-file="${a.id}" hidden></label></div>
      </div>` : ''}
    </div>`;
  }
  function deptBlock(d) {
    const sc = trainScore(draft, d.id), e = draft.emp[d.id] || {};
    const isOpen = open.has(d.id);
    return `<section class="t-dept ${isOpen ? 'open' : ''}" data-dept="${d.id}">
      <button type="button" class="t-dept-h" data-tog="${d.id}" aria-expanded="${isOpen}">
        <span class="t-ic">${d.icon}</span>
        <span class="grow"><b>${esc(dn(d))}</b><small>${sc.answered}/${sc.total} ${L('محور', 'areas')}${e.name ? ' · ' + esc(e.name) : ''}</small></span>
        <span class="t-score ${sc.pct == null ? '' : trainPassed(sc.pct) ? 'ok' : 'low'}">${pct(sc.pct)}</span>
        <span class="t-chev">${ic('chevron', 'flip-ltr')}</span>
      </button>
      ${isOpen ? `<div class="t-dept-b">
        <div class="t-emp">
          <div class="grow"><label class="lbl" for="eid-${d.id}">${esc(d.en)} ID #</label><input class="input ltr" id="eid-${d.id}" data-eid="${d.id}" value="${esc(e.id || '')}" maxlength="20" inputmode="numeric" placeholder="${L('أدخل الإجابة', 'Enter the answer')}"></div>
          <div class="grow"><label class="lbl" for="enm-${d.id}">${esc(d.en)} Name</label><input class="input ltr" id="enm-${d.id}" data-enm="${d.id}" value="${esc(e.name || '')}" maxlength="60" placeholder="${L('أدخل الإجابة', 'Enter the answer')}"></div>
        </div>
        ${d.areas.map((a, i) => areaCard(d, a, i)).join('')}
        <div class="t-sub">${L('درجة القسم', 'Department score')}: <b>${sc.ok}/${sc.alloc}</b> · ${L('فجوة تدريب', 'Training gap')} <b>${pct(sc.gapPct)}</b> · ${L('إهمال', 'Negligence')} <b>${pct(sc.negPct)}</b>
          <button type="button" class="btn sm ghost" data-allno="${d.id}">${ic('check')} ${L('الكل «لا» للمحاور الفارغة', 'All “No” for empty areas')}</button></div>
      </div>` : ''}
    </section>`;
  }
  function render() {
    const tot = trainScore(draft), g = geoOf(b);
    const y0 = window.scrollY;
    $('#page').innerHTML = `
      <section class="branch-card">
        ${b.code ? `<span class="code ltr">${esc(b.code)}</span> ` : ''}<span class="small" style="color:#cfc4b6">#${b.no}</span>
        <h2>${esc(bName(b))}</h2>
        <div class="meta">
          <span>${ic('pin')} ${esc(cityName(b))}</span>${b.manager ? `<span>${ic('user')} ${esc(b.manager)}</span>` : ''}
          ${g ? `<a class="map-link" href="${esc(g.maps)}" target="_blank" rel="noopener">${ic('nav')} ${L('الموقع على الخريطة', 'Open in Maps')}</a>` : ''}
          <span>${ic('users')} ${esc(listName(list))}</span><span>${ic('calendar')} ${esc(weekLabel(rep.weekStart))}</span>
        </div>
      </section>
      ${isPast ? `<div class="card cream flat small">${ic('alert')} ${L('تعدّل تقرير أسبوع سابق.', 'You are editing a past week’s report.')}</div>` : ''}
      ${existing ? `<div class="card cream flat small">${ic('check')} ${L('أُدخل بواسطة', 'Submitted by')} <b>${esc(existing.auditor || '')}</b> ${existing.at ? '· ' + esc(timeAgo(existing.at)) : ''} — ${L('يمكنك التعديل والحفظ.', 'you can edit and save.')}</div>` : ''}
      <div class="card">
        <div class="row"><div class="grow"><label class="lbl" for="hDate" style="margin-top:0">${t('date')}</label><input class="input ltr" type="date" id="hDate" value="${esc(draft.hdr.date)}" min="${rep.weekStart}" max="${we}"></div>
          <div class="grow"><label class="lbl" for="hTime" style="margin-top:0">${L('الوقت', 'Time')}</label><input class="input ltr" type="time" id="hTime" value="${esc(draft.hdr.time || '')}"></div></div>
        <p class="hint">${t('auditor')}: <b>${esc(u.name)}</b></p>
      </div>

      <div class="t-step"><span>1</span>${L('اختر الأقسام', 'Select the departments')} <small>${L('اختياري — اختر من قابلتهم في الزيارة', 'optional — pick who you met at the visit')}</small></div>
      <div class="t-depts">${TRAINING_DEPTS.map(d => `<button type="button" class="t-pick ${draft.d.includes(d.id) ? 'on' : ''}" data-pick="${d.id}" aria-pressed="${draft.d.includes(d.id)}">
        <span class="t-box">${draft.d.includes(d.id) ? ic('check') : ''}</span><span class="t-ic">${d.icon}</span><span class="grow"><b>${esc(dn(d))}</b><small>${d.areas.length} ${L('محاور', 'areas')}</small></span></button>`).join('')}</div>

      ${draft.d.length ? `<div class="t-step"><span>2</span>${L('بيانات الموظف ثم الأسئلة', 'Employee details, then the questions')} <small>${L('المس القسم لفتحه أو طيّه', 'tap a department to open / fold it')}</small></div>
        ${TRAINING_DEPTS.filter(d => draft.d.includes(d.id)).map(deptBlock).join('')}` : `<div class="empty">${ic('users')}<b>${L('اختر قسمًا واحدًا على الأقل', 'Pick at least one department')}</b><p>${L('تظهر أسئلة القسم المختار فقط.', 'Only the chosen department’s questions appear.')}</p></div>`}

      ${draft.d.length ? `<div class="card t-total">
        <div class="row spread"><h3>${L('النتيجة', 'Result')}</h3>${tot.pct == null ? '' : `<span class="t-res ${trainPassed(tot.pct) ? 'ok' : 'low'}">${trainPassed(tot.pct) ? L('ناجح', 'Passed') : L('راسب', 'Failed')}</span>`}</div>
        <div class="kpis" style="margin-top:10px">
          <div class="kpi"><b>${pct(tot.pct)}</b><span>${L('الدرجة الكلية', 'Total score')}</span></div>
          <div class="kpi havan"><b>${pct(tot.gapPct)}</b><span>${L('فجوة تدريب', 'Training gap')}</span></div>
          <div class="kpi red"><b>${pct(tot.negPct)}</b><span>${L('إهمال', 'Negligence')}</span></div>
        </div>
        <p class="small muted" style="margin-top:8px">${tot.answered}/${tot.total} ${L('محور مُجاب', 'areas answered')} · ${tot.ok}/${tot.alloc} ${L('نقطة', 'points')} · ${L('النجاح من', 'Pass mark')} ${TRAIN_PASS}%</p>
      </div>` : ''}
      <div><label class="lbl" for="remarks">${t('remarks')}</label><textarea class="input" id="remarks" rows="2" placeholder="${L('مثال: لا يوجد تدريب رسمي لمنصب TL', 'e.g. No formal training yet for the TL position')}">${esc(remarks)}</textarea></div>
      <div class="sticky-actions no-print">
        <button class="btn primary" id="saveBtn" type="button">${ic('check')} ${t('save')}</button>
        <button class="btn dark" id="xlsBtn" type="button" ${draft.d.length ? '' : 'disabled'}>${ic('download')} Excel</button>
      </div>`;
    bind(); loadThumbs($('#page'));
    window.scrollTo(0, y0);
  }
  const keep = () => {
    const v = id => { const el = $('#' + id); return el ? el.value : null; };
    if (v('hDate') != null) draft.hdr.date = v('hDate') || defDate;
    if (v('hTime') != null) draft.hdr.time = v('hTime');
    if (v('remarks') != null) remarks = v('remarks');
    $$('[data-eid]').forEach(el => { (draft.emp[el.dataset.eid] = draft.emp[el.dataset.eid] || {}).id = el.value.trim(); });
    $$('[data-enm]').forEach(el => { (draft.emp[el.dataset.enm] = draft.emp[el.dataset.enm] || {}).name = el.value.trim(); });
    $$('[data-c]').forEach(el => { area(el.dataset.c).c = el.value.trim(); });
  };
  const rerender = () => { keep(); render(); };
  function bind() {
    $$('input,textarea').forEach(el => el.addEventListener('input', () => { dirty = true; }));
    $$('[data-pick]').forEach(x => x.addEventListener('click', () => {
      keep(); const id = x.dataset.pick;
      if (draft.d.includes(id)) draft.d = draft.d.filter(v => v !== id); else { draft.d = TRAINING_DEPTS.map(d => d.id).filter(v => v === id || draft.d.includes(v)); open.add(id); }
      dirty = true; render();
    }));
    $$('[data-tog]').forEach(x => x.addEventListener('click', () => { keep(); const id = x.dataset.tog; if (open.has(id)) open.delete(id); else open.add(id); render(); }));
    $$('.yn-b').forEach(x => x.addEventListener('click', () => {
      keep(); const a = area(x.dataset.a); a[x.dataset.k] = a[x.dataset.k] === x.dataset.v ? '' : x.dataset.v; dirty = true;
      if (x.dataset.v === 'yes' && a[x.dataset.k] === 'yes') more.add(x.dataset.a); // a gap → open the comment box
      render();
    }));
    $$('[data-more]').forEach(x => x.addEventListener('click', () => { keep(); const id = x.dataset.more; if (more.has(id)) more.delete(id); else more.add(id); render(); }));
    $$('[data-allno]').forEach(x => x.addEventListener('click', () => {
      keep(); trainDept(x.dataset.allno).areas.forEach(ar => { const a = area(ar.id); if (!a.kg) a.kg = 'no'; if (!a.ng) a.ng = 'no'; }); dirty = true; render();
    }));
    $$('[data-file]').forEach(inp => inp.addEventListener('change', async () => {
      keep(); const a = area(inp.dataset.file); a.ph = a.ph || [];
      for (const f of Array.from(inp.files || [])) { try { a.ph.push(await compressPhoto(f)); } catch (e) { toast(L('تعذّر قراءة الصورة', 'Could not read the photo'), 'error'); } }
      dirty = true; render();
    }));
    $$('[data-rm]').forEach(x => x.addEventListener('click', () => { keep(); area(x.dataset.rm).ph.splice(+x.dataset.k, 1); dirty = true; render(); }));
    $$('[data-ed]').forEach(x => x.addEventListener('click', async () => {
      keep(); const a = area(x.dataset.ed), k = +x.dataset.k, nw = await editPhoto(a.ph[k]); if (nw) { a.ph[k] = nw; dirty = true; render(); }
    }));
    $('#saveBtn').addEventListener('click', doSave);
    $('#xlsBtn').addEventListener('click', async e => {
      keep(); const btn = e.currentTarget; btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { await downloadTraining(list, b, {s: draft, remarks, auditor: u.name}, rep.weekStart); toast(L('تم تنزيل ملف Excel', 'Excel file downloaded')); }
      catch (err) { console.error(err); toast(L('تعذّر تجهيز الملف — تحقق من الاتصال.', 'Could not build the file — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old;
    });
  }
  async function doSave() {
    keep();
    if (!draft.d.length) { toast(L('اختر قسمًا واحدًا على الأقل.', 'Pick at least one department.'), 'error'); return; }
    const sc = trainScore(draft);
    if (sc.answered < sc.total && !(await dialog({title: L('أسئلة بلا إجابة', 'Unanswered questions'), okText: t('save'),
      body: esc(L(`أُجيب على ${sc.answered} من ${sc.total} محورًا. المحاور غير المكتملة لا تُحسب في الدرجة. الحفظ الآن؟`, `${sc.answered} of ${sc.total} areas answered. Incomplete areas do not count in the score. Save now?`))}))) return;
    // drop answers of departments that were un-ticked
    Object.keys(draft.a).forEach(k => { if (!draft.d.includes(k.split('.')[0])) delete draft.a[k]; });
    Object.keys(draft.emp).forEach(k => { if (!draft.d.includes(k)) delete draft.emp[k]; });
    const s = clone(draft);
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
