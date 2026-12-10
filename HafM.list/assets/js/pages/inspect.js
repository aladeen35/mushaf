/* inspect.html?list=N&branch=NO[&week=YYYY-MM-DD] — photo inspection of one branch / warehouse (lists of kind 'audit').
   Each finding: photos + classification (the Critical / Major / Minor list of the review file, + Other) + description + action.
   Saved as the entry's statuses: {hdr: {date, time, mgr, title}, f: [{id, c, sev, t, a, d, dl, rep, ph: [{id,w,h}], cph: [...]}]}.
   The Excel for each visit is the original template (export-insp.js). */
hafmBoot(function () {
  const list = getList(qs('list'));
  if (!list || !isAudit(list)) { location.replace('home.html'); return; }
  const b = locByNo(list, qs('branch'));
  if (!b) { location.replace(`list.html?id=${list.id}`); return; }
  const WH = list.scope === 'warehouse';
  const weekParam = qs('week');
  const rep = (weekParam && state.reports.find(r => r.checklistId === list.id && r.weekStart === weekParam)) || ensureCurrentWeek(list.id);
  const isPast = rep.weekStart !== currentWeekStart();
  const backUrl = `list.html?id=${list.id}${WH ? '' : '&city=' + encodeURIComponent(b.cityEn)}`;
  const locLabel = x => (x.warehouse ? (lang === 'ar' ? (x.nameAr || x.name) : x.name) : bName(x));
  renderShell({active: 'home', back: backUrl, title: locLabel(b), sub: listName(list)});
  const u = currentUser();
  const existing = rep.checks[b.no];
  const nowTime = () => new Intl.DateTimeFormat('en-GB', {timeZone: CFG.TIME_ZONE || 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date());
  const we = fmtDate(addDays(parseDate(rep.weekStart), 6));
  const today = todayStr();
  const defDate = isPast ? we : (today < rep.weekStart ? rep.weekStart : today > we ? we : today);
  const lastTitle = (() => { try { return localStorage.getItem('hafmList.inspTitle'); } catch (e) { return null; } })();
  const clone = o => JSON.parse(JSON.stringify(o));
  let draft = existing && existing.s && existing.s.f ? clone(existing.s)
    : {hdr: {date: defDate, time: nowTime(), mgr: '', title: WH ? '' : (lastTitle || 'QUALITY INSPECTION REPORT')}, f: []};
  if (!draft.hdr) draft.hdr = {date: defDate, time: nowTime(), mgr: '', title: ''};
  let remarks = existing ? existing.remarks || '' : '';
  let dirty = false;
  /* the previous visit of this location → "Repeated" suggestions */
  const prevRep = reportsOf(list.id).find(r => r.weekStart < rep.weekStart && r.checks[b.no]);
  const prevF = prevRep ? findingsOf(prevRep.checks[b.no]) : [];
  const repeatedOf = f => prevF.some(p => p.c === f.c && (!WH || p.t === f.t));

  const sevOf = f => findingSev(list, f);
  const sevPill = sev => `<span class="sev sev-${sev}">${esc(lang === 'ar' ? SEV_AR[sev] : sev)}</span>`;
  const deptName = v => { const d = INSPECT_DEPTS.find(x => x.v === v); return d ? (lang === 'ar' ? d.ar : d.v) : v; };
  const all = locsOf(list);
  const sameGroup = WH ? all : all.filter(x => x.cityEn === b.cityEn);
  const idx = sameGroup.findIndex(x => x.no === b.no);
  const prevB = sameGroup[(idx - 1 + sameGroup.length) % sameGroup.length], nextB = sameGroup[(idx + 1) % sameGroup.length];
  const link = x => `inspect.html?list=${list.id}&branch=${x.no}${isPast ? '&week=' + rep.weekStart : ''}`;
  const thumbs = {}; // id → data URL (this page)
  async function loadThumbs(root) {
    for (const el of $$('img[data-ph]', root)) {
      const id = el.dataset.ph;
      if (!thumbs[id]) { try { const r = await getPhoto(id); if (r) thumbs[id] = r.data; } catch (e) {} }
      if (thumbs[id]) el.src = thumbs[id]; else el.closest('.ph').classList.add('missing');
    }
  }
  const phStrip = (arr, removable, fi) => (arr || []).map((p, i) => `<span class="ph"><button type="button" class="ph-open" ${removable ? `data-ed="${i}" aria-label="${L('تعديل الصورة', 'Edit photo')}"` : `data-view="${fi}" data-k="${i}" aria-label="${L('عرض الصورة', 'View photo')}"`}><img data-ph="${esc(p.id)}" alt=""></button>${removable ? `<span class="ph-ed" aria-hidden="true">${ic('edit')}</span><button type="button" class="ph-x" data-rm="${i}" aria-label="${t('delete')}">${ic('x')}</button>` : ''}</span>`).join('');
  const pickBtns = (id, label) => `<div class="ph-picks">
      <label class="btn primary ph-pick">${ic('camera')} ${L('الكاميرا', 'Camera')}<input type="file" accept="image/*" capture="environment" id="${id}Cam" hidden></label>
      <label class="btn ghost ph-pick">${ic('image')} ${label || L('المعرض', 'Gallery')}<input type="file" accept="image/*" multiple id="${id}" hidden></label></div>`;

  function render() {
    const fs = sortedFindings(list, draft.f);
    const cnt = {Critical: 0, Major: 0, Minor: 0, Other: 0}; fs.forEach(f => { cnt[sevOf(f)]++; });
    const g = geoOf(b);
    $('#page').innerHTML = `
      <section class="branch-card">
        ${b.code ? `<span class="code ltr">${esc(b.code)}</span> ` : ''}<span class="small" style="color:#cfc4b6">#${b.no}</span>
        <h2>${esc(locLabel(b))}</h2>
        <div class="meta">
          <span>${ic('pin')} ${esc(cityName(b))}${b.regionEn ? ' · ' + esc(lang === 'ar' ? b.regionAr : b.regionEn) : ''}</span>
          ${b.manager ? `<span>${ic('user')} ${esc(b.manager)}</span>` : ''}
          ${g ? `<a class="map-link" href="${esc(g.maps)}" target="_blank" rel="noopener">${ic('nav')} ${L('الموقع على الخريطة', 'Open in Maps')}</a>` : ''}
          <span>${ic(listIcon(list))} ${esc(listName(list))}</span>
          <span>${ic('calendar')} ${esc(weekLabel(rep.weekStart))}</span>
        </div>
      </section>
      ${isPast ? `<div class="card cream flat small">${ic('alert')} ${L('تعدّل تقرير أسبوع سابق.', 'You are editing a past week’s report.')}</div>` : ''}
      ${existing ? `<div class="card cream flat small">${ic('check')} ${L('أُدخل بواسطة', 'Submitted by')} <b>${esc(existing.auditor || '')}</b> ${existing.at ? '· ' + esc(timeAgo(existing.at)) : ''} — ${L('يمكنك التعديل والحفظ.', 'you can edit and save.')}</div>` : ''}

      <div class="card">
        <h3>${L('بيانات الزيارة', 'Visit details')}</h3>
        <div class="row" style="margin-top:10px">
          <div class="grow"><label class="lbl" for="hDate">${t('date')}</label><input class="input ltr" type="date" id="hDate" value="${esc(draft.hdr.date)}" min="${rep.weekStart}" max="${we}"></div>
          <div class="grow"><label class="lbl" for="hTime">${L('الوقت', 'Time')}</label><input class="input ltr" type="time" id="hTime" value="${esc(draft.hdr.time || '')}"></div>
        </div>
        ${WH ? '' : `<label class="lbl" for="hMgr">${L('المسؤول الموجود في الفرع', 'Person in charge at the branch')}</label>
        <input class="input ltr" id="hMgr" value="${esc(draft.hdr.mgr || '')}" placeholder="MR. SALIM" maxlength="60">
        <label class="lbl" for="hTitle">${L('عنوان التقرير', 'Report title')}</label>
        <input class="input ltr" id="hTitle" list="titles" value="${esc(draft.hdr.title || '')}" maxlength="60">
        <datalist id="titles"><option value="QUALITY INSPECTION REPORT"><option value="BOTTOM 5 QUALITY INSPECTION REPORT"><option value="FOLLOW-UP QUALITY INSPECTION REPORT"></datalist>`}
        <p class="hint">${t('auditor')}: <b>${esc(u.name)}</b></p>
      </div>

      <div class="sev-sum">${SEV_ORDER.map(k => `<div class="sev-box sev-${k}"><b>${cnt[k]}</b><span>${esc(lang === 'ar' ? SEV_AR[k] : k)}</span></div>`).join('')}</div>

      ${sectionHead(L('الملاحظات', 'Findings'), fs.length ? L(`${fs.length} ملاحظة — مرتبة كما في ملف Excel`, `${fs.length} finding(s) — in Excel order`) : L('أضف كل ملاحظة مع صورها', 'Add each finding with its photos'),
        `<button class="btn sm primary" id="addF" type="button">${ic('plus')} ${L('ملاحظة', 'Finding')}</button>`)}
      <div class="stack" id="fl">${fs.length ? fs.map(f => { const i = draft.f.indexOf(f), cl = classOf(f.c);
        return `<div class="finding" data-i="${i}">
          <div class="row spread"><div class="row" style="gap:6px">${sevPill(sevOf(f))}${f.rep ? `<span class="badge red">${L('متكررة', 'Repeated')}</span>` : ''}</div>
            <div class="row" style="gap:6px"><button class="icon-btn" data-edit="${i}" type="button" aria-label="${t('edit')}" style="width:36px;height:36px">${ic('edit')}</button>
            <button class="icon-btn" data-del="${i}" type="button" aria-label="${t('delete')}" style="width:36px;height:36px;color:var(--bad)">${ic('trash')}</button></div></div>
          <p class="f-text ltr">${esc(f.t)}</p>
          <p class="small muted">${esc(className(cl) || f.c)} · ${esc(deptName(f.d || (cl && cl.dept) || (WH ? 'Warehouse' : 'Operation')))}${f.a ? ' · ' + esc(f.a) : ''}</p>
          ${(f.ph || []).length ? `<div class="ph-strip">${phStrip(f.ph, false, i)}</div>` : `<p class="small muted">${ic('alert')} ${L('بدون صورة', 'No photo')}</p>`}
          ${(f.cph || []).length ? `<p class="small muted" style="margin-top:6px">${L('صور التصحيح', 'Correction photos')}</p><div class="ph-strip">${phStrip(f.cph, false, i).replace(/data-k="(\d+)"/g, (m, k) => `data-k="${(f.ph || []).length + +k}"`)}</div>` : ''}
        </div>`; }).join('') : `<div class="empty">${ic('flag')}<b>${L('لا ملاحظات بعد', 'No findings yet')}</b><p>${L('اضغط «ملاحظة» والتقط الصورة ثم اختر التصنيف.', 'Tap “Finding”, take the photo, then choose the classification.')}</p></div>`}</div>

      <div>
        <label class="lbl" for="remarks">${t('remarks')}</label>
        <textarea class="input" id="remarks" rows="2" placeholder="${t('remarksPh')}">${esc(remarks)}</textarea>
      </div>
      <div class="sticky-actions no-print">
        <button class="btn primary" id="saveBtn" type="button">${ic('check')} ${t('save')}</button>
        <button class="btn dark" id="xlsBtn" type="button">${ic('download')} Excel</button>
      </div>
      ${sameGroup.length > 1 ? `<div class="row spread no-print" style="margin-top:6px">
        <a class="btn sm ghost" href="${link(prevB)}">${ic('back', 'flip-ltr')} ${esc(locLabel(prevB))}</a>
        <a class="btn sm ghost" href="${link(nextB)}">${esc(locLabel(nextB))} ${ic('chevron', 'flip-ltr')}</a></div>` : ''}`;
    bind(); loadThumbs($('#fl'));
  }
  function keepHdr() {
    const v = id => { const el = $('#' + id); return el ? el.value : null; };
    if (v('hDate') != null) draft.hdr.date = v('hDate') || defDate;
    if (v('hTime') != null) draft.hdr.time = v('hTime');
    if (v('hMgr') != null) draft.hdr.mgr = v('hMgr').trim();
    if (v('hTitle') != null) draft.hdr.title = v('hTitle').trim();
    if (v('remarks') != null) remarks = v('remarks');
  }
  function bind() {
    ['hDate', 'hTime', 'hMgr', 'hTitle', 'remarks'].forEach(id => { const el = $('#' + id); if (el) el.addEventListener('input', () => { dirty = true; }); });
    $('#addF').addEventListener('click', () => { keepHdr(); editFinding(null); });
    $$('[data-edit]').forEach(x => x.addEventListener('click', () => { keepHdr(); editFinding(+x.dataset.edit); }));
    $$('[data-del]').forEach(x => x.addEventListener('click', async () => {
      keepHdr();
      if (!(await dialog({title: L('حذف الملاحظة؟', 'Delete this finding?'), danger: true, okText: t('delete'), body: esc(draft.f[+x.dataset.del].t || '')}))) return;
      draft.f.splice(+x.dataset.del, 1); dirty = true; render();
    }));
    $$('[data-view]').forEach(x => x.addEventListener('click', () => { const f = draft.f[+x.dataset.view]; openViewer((f.ph || []).concat(f.cph || []), +x.dataset.k); }));
    $('#saveBtn').addEventListener('click', doSave);
    $('#xlsBtn').addEventListener('click', async e => {
      keepHdr();
      const btn = e.currentTarget; btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { const f = await downloadInspection(list, b, {s: draft}, rep.weekStart); toast(f); }
      catch (err) { console.error(err); toast(L('تعذّر تجهيز الملف — تحقق من الاتصال.', 'Could not build the file — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old;
    });
  }

  /* ---------- add / edit one finding (bottom sheet) ---------- */
  function editFinding(i) {
    const f = i == null ? {id: newId(), c: '', sev: '', t: '', a: '', d: '', dl: '', rep: false, ph: [], cph: []} : clone(draft.f[i]);
    const groups = SEV_ORDER.map(sev => ({sev, items: INSPECT_CLASSES.filter(c => c.sev === sev)}));
    const html = `
      <div class="row spread"><h3>${i == null ? L('ملاحظة جديدة', 'New finding') : L('تعديل الملاحظة', 'Edit finding')}</h3><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
      <label class="lbl">${L('الصور', 'Photos')}</label>
      <div class="ph-strip" id="fPh"></div>
      ${pickBtns('fFile')}
      <p class="hint" id="fPhHint" style="margin-top:4px">${L('المس الصورة لقصّها أو الرسم عليها (سهم، دائرة، خط).', 'Tap a photo to crop it or draw on it (arrow, circle, line).')}</p>
      ${WH ? `<p class="small muted" style="margin-top:10px">${L('ملاحظات سريعة من تقرير المستودع:', 'Quick findings from the warehouse report:')}</p>
        <div class="row wrap" style="gap:6px">${WAREHOUSE_PRESETS.map((p, k) => `<button class="chip" type="button" data-pre="${k}">${esc(lang === 'ar' ? p.ar : p.t)}</button>`).join('')}</div>` : ''}
      <label class="lbl" for="fCls">${L('التصنيف (من ملف المراجعة)', 'Classification (review file)')}</label>
      <button class="input cls-btn" id="fCls" type="button"></button>
      ${WH ? `<label class="lbl">${L('الخطورة', 'Severity')}</label><div class="seg" id="fSev">${SEV_ORDER.map(k => `<button type="button" data-sev="${k}">${esc(lang === 'ar' ? SEV_AR[k] : k)}</button>`).join('')}</div>`
        : `<p class="hint" id="fSevHint"></p>`}
      <label class="lbl" for="fText">${WH ? 'Issue Description' : 'Non conformity'} <span class="muted small">(${L('بالإنجليزية كما في التقرير', 'in English, as in the report')})</span></label>
      <textarea class="input ltr" id="fText" rows="3" maxlength="600" placeholder="Found …">${esc(f.t)}</textarea>
      <div id="fSug" class="sug"></div>
      <label class="row" style="gap:8px;margin-top:8px;cursor:pointer"><input type="checkbox" id="fRep" ${f.rep ? 'checked' : ''}> <span>${L('ملاحظة متكررة — يُضاف «(Repeated)»', 'Repeated finding — adds “(Repeated)”')}</span></label>
      <label class="lbl" for="fAct">${WH ? 'Corrective Action' : 'Operation action plan'} <span class="muted small">(${L('اختياري', 'optional')})</span></label>
      <textarea class="input ltr" id="fAct" rows="2" maxlength="400" placeholder="Need to …">${esc(f.a)}</textarea>
      <div class="row" style="margin-top:4px">
        <div class="grow"><label class="lbl" for="fDept">${WH ? 'Responsibility' : 'Responsible Department'}</label>
          <select class="input" id="fDept">${INSPECT_DEPTS.map(d => `<option value="${d.v}">${esc(lang === 'ar' ? d.ar + ' · ' + d.v : d.v)}</option>`).join('')}</select></div>
        ${WH ? '' : `<div class="grow"><label class="lbl" for="fDl">Deadline</label><input class="input ltr" type="date" id="fDl" value="${esc(f.dl || fmtDate(addDays(parseDate(draft.hdr.date || defDate), 2)))}"></div>`}
      </div>
      ${WH ? `<label class="lbl">${L('صور التصحيح (اختياري)', 'Correction photos (optional)')}</label><div class="ph-strip" id="fCph"></div>
        ${pickBtns('fCFile')}` : ''}
      <p class="err" id="fErr"></p>
      <div class="sticky-actions" style="position:static;margin-top:12px"><button class="btn primary" id="fSave" type="button">${ic('check')} ${t('save')}</button></div>`;
    sheet(html, (root, close) => {
      const q = s => $(s, root);
      let deptTouched = !!f.d;
      const drawPh = () => {
        const wire = (sel, arr) => {
          q(sel).innerHTML = phStrip(arr, true);
          $$(sel + ' [data-rm]', root).forEach(x => x.addEventListener('click', () => { arr.splice(+x.dataset.rm, 1); drawPh(); }));
          $$(sel + ' [data-ed]', root).forEach(x => x.addEventListener('click', async () => { const k = +x.dataset.ed, nw = await editPhoto(arr[k]); if (nw) { arr[k] = nw; drawPh(); } }));
        };
        wire('#fPh', f.ph); if (WH) wire('#fCph', f.cph);
        q('#fPhHint').hidden = !f.ph.length;
        loadThumbs(root);
      };
      const drawCls = () => {
        const cl = classOf(f.c);
        q('#fCls').innerHTML = cl ? `${sevPill(cl.sev)} <span>${esc(className(cl))}</span>${lang === 'ar' ? `<small class="ltr muted">${esc(cl.x.trim())}</small>` : ''}` : `<span class="muted">${L('اختر التصنيف…', 'Choose the classification…')}</span>`;
        if (!WH) q('#fSevHint').innerHTML = cl ? `${L('الخطورة تُحسب تلقائياً من التصنيف:', 'Severity follows the classification:')} ${sevPill(cl.sev)}` : '';
        if (WH) $$('#fSev button', root).forEach(x => x.classList.toggle('on', x.dataset.sev === (f.sev || (cl && cl.sev))));
        if (!deptTouched) q('#fDept').value = f.d || (cl && cl.dept) || (WH ? 'Warehouse' : 'Operation');
        drawSug();
      };
      /* suggested texts: the ones used before for this classification (this team's wording) + the built-in ones */
      const drawSug = () => {
        const cl = classOf(f.c);
        if (!cl) { q('#fSug').innerHTML = ''; return; }
        const seen = new Set(), out = [];
        const add = s => { const k = (s.t || '').trim().toLowerCase(); if (!k || seen.has(k) || out.length >= 8) return; seen.add(k); out.push(s); };
        reportsOf(list.id).forEach(r => Object.values(r.checks).forEach(c => findingsOf(c).forEach(x => { if (x.c === f.c && x.id !== f.id) add({t: (x.t || '').replace(/\s*\(Repeated\)\s*$/i, ''), a: x.a, used: true}); })));
        ncSuggestions(cl).forEach(add);
        q('#fSug').innerHTML = out.length ? `<p class="small muted">${ic('flag')} ${L('ردود مقترحة — المس لتعبئتها ثم عدّل التفاصيل', 'Suggestions — tap to fill, then edit the details')}</p>
          <div class="sug-list">${out.map((x, k) => `<button type="button" class="chip sug-chip ltr" data-sug="${k}">${x.used ? '<i class="sug-dot" title="used before"></i>' : ''}${esc(x.t)}</button>`).join('')}</div>` : '';
        $$('[data-sug]', root).forEach(b => b.addEventListener('click', () => {
          const x = out[+b.dataset.sug]; q('#fText').value = x.t; if (x.a && !q('#fAct').value.trim()) q('#fAct').value = x.a;
          q('#fText').focus(); const n = q('#fText').value.length; q('#fText').setSelectionRange(n, n);
        }));
      };
      const addFiles = async (input, arr) => {
        const files = Array.from(input.files || []); input.value = '';
        for (const file of files) {
          try { arr.push(await compressPhoto(file)); drawPh(); }
          catch (e) { toast(L('تعذّر قراءة الصورة', 'Could not read the photo'), 'error'); }
        }
      };
      q('#fFile').addEventListener('change', e => addFiles(e.target, f.ph));
      q('#fFileCam').addEventListener('change', e => addFiles(e.target, f.ph));
      if (WH) { q('#fCFile').addEventListener('change', e => addFiles(e.target, f.cph)); q('#fCFileCam').addEventListener('change', e => addFiles(e.target, f.cph)); }
      q('#fDept').addEventListener('change', () => { deptTouched = true; });
      if (WH) {
        $$('#fSev button', root).forEach(x => x.addEventListener('click', () => { f.sev = x.dataset.sev; drawCls(); }));
        $$('[data-pre]', root).forEach(x => x.addEventListener('click', () => {
          const p = WAREHOUSE_PRESETS[+x.dataset.pre];
          f.c = p.c; f.sev = p.sev || 'Major'; q('#fText').value = p.t; q('#fAct').value = p.a; f.d = p.d; deptTouched = false; q('#fDept').value = p.d; deptTouched = true;
          f.rep = repeatedOf({c: p.c, t: p.t}); q('#fRep').checked = f.rep; drawCls();
        }));
      }
      q('#fCls').addEventListener('click', () => pickClass(c => { f.c = c.x; if (WH && !f.sev) f.sev = c.sev; if (repeatedOf(f)) q('#fRep').checked = true; drawCls(); }));
      q('#fSave').addEventListener('click', () => {
        f.t = q('#fText').value.trim(); f.a = q('#fAct').value.trim(); f.d = q('#fDept').value; f.rep = q('#fRep').checked;
        if (!WH) f.dl = q('#fDl').value; else f.sev = f.sev || (classOf(f.c) || {}).sev || 'Major';
        if (!f.c) { q('#fErr').textContent = L('اختر التصنيف.', 'Choose the classification.'); return; }
        if (!f.t) { q('#fErr').textContent = L('اكتب وصف الملاحظة.', 'Describe the finding.'); return; }
        if (i == null) draft.f.push(f); else draft.f[i] = f;
        dirty = true; close(); render();
      });
      drawPh(); drawCls();
      function pickClass(done) {
        sheet(`<div class="row spread"><h3>${L('التصنيف', 'Classification')}</h3><button class="icon-btn" data-close type="button">${ic('x')}</button></div>
          <div class="search-box">${ic('search')}<input class="input" id="cq" type="search" placeholder="${t('search')}"></div>
          <div id="cl"></div>`, (r2, close2) => {
          const draw = qq => {
            $('#cl', r2).innerHTML = groups.map(gp => {
              const items = gp.items.filter(c => { const is = issueOfClass(c); return !qq || [c.x, c.ar, is && is.titleAr, is && is.titleEn, is && is.code].some(v => v && v.toLowerCase().includes(qq)); });
              return items.length ? `<p class="small muted" style="margin:12px 0 6px">${sevPill(gp.sev)} ${items.length}</p><div class="rows">${items.map(c => { const is = issueOfClass(c);
                return `<button class="item-row cls-item ${c.x === f.c ? 'on' : ''}" type="button" data-x="${esc(c.x)}"><div class="grow"><div class="title">${esc(className(c))}</div>
                  <div class="sub ltr">${esc(c.x.trim())}${is ? ' · ' + is.code : ''}</div>${is && issueDesc(is) ? `<div class="sub">${esc(issueDesc(is))}</div>` : ''}</div></button>`; }).join('')}</div>` : '';
            }).join('') || `<div class="empty">${ic('search')}<b>${t('noResults')}</b></div>`;
            $$('[data-x]', r2).forEach(x => x.addEventListener('click', () => { done(classOf(x.dataset.x)); close2(); }));
          };
          $('#cq', r2).addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
          draw('');
        });
      }
    });
  }

  async function doSave() {
    keepHdr();
    if (!draft.f.length && !remarks.trim() && !(await dialog({title: L('بدون ملاحظات؟', 'No findings?'), body: esc(L('سيُحفظ الفرع كمفحوص بدون ملاحظات.', 'The visit will be saved with no findings.')), okText: t('save')}))) return;
    if (!WH && draft.hdr.title) { try { localStorage.setItem('hafmList.inspTitle', draft.hdr.title); } catch (e) {} }
    const s = clone(draft);
    rep.checks[b.no] = {s, remarks: remarks.trim(), auditor: u.name, email: u.email, at: new Date().toISOString(),
      history: ((existing && existing.history) || []).concat(existing && existing.auditor ? [{auditor: existing.auditor, at: existing.at}] : []).slice(-5)};
    save(); dirty = false;
    if (REMOTE) {
      $$('.sticky-actions .btn').forEach(x => { x.disabled = true; });
      const sent = await saveEntryRemote(list.id, rep.weekStart, b.no, s, remarks.trim());
      rep.checks[b.no].pending = !sent; save();
      $$('.sticky-actions .btn').forEach(x => { x.disabled = false; });
      if (sent) toast(t('saved') + ' — ' + locLabel(b));
      else toast(L('حُفظ على جهازك — سيُرسل تلقائياً عند عودة الاتصال', 'Saved on this device — it will be sent when you are back online'), 'error');
    } else toast(t('saved') + ' — ' + locLabel(b));
  }
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  render();
});
