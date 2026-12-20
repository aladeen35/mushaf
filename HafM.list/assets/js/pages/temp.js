/* temp.html?list=7&branch=NO[&week=YYYY-MM-DD] — Drip coffee holding temperature (Fetco machine) at one branch.
   Machine serial no. · holding temperature °C → Pass (≥ minimum) / Fail (red) · remarks (machine location) · optional photo of the reading. */
hafmBoot(function () {
  const list = getList(qs('list'));
  if (!list || list.kind !== 'temp') { location.replace('home.html'); return; }
  const b = branchByNo(qs('branch'));
  if (!b) { location.replace(`list.html?id=${list.id}`); return; }
  const weekParam = qs('week');
  const rep = (weekParam && state.reports.find(r => r.checklistId === list.id && r.weekStart === weekParam)) || ensureCurrentWeek(list.id);
  const isPast = rep.weekStart !== currentWeekStart();
  renderShell({active: 'home', back: `list.html?id=${list.id}&city=${encodeURIComponent(b.cityEn)}`, title: bName(b), sub: listName(list)});
  const u = currentUser();
  const existing = rep.checks[b.no];
  const we = fmtDate(addDays(parseDate(rep.weekStart), 6)), today = todayStr();
  const defDate = isPast ? we : (today < rep.weekStart ? rep.weekStart : today > we ? we : today);
  const nowTime = () => new Intl.DateTimeFormat('en-GB', {timeZone: CFG.TIME_ZONE || 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date());
  const last = tempLastFor(list.id, b.no);
  const d = existing && existing.s ? JSON.parse(JSON.stringify(existing.s)) : {hdr: {date: defDate, time: nowTime()}, serial: last.serial, t: '', loc: last.loc, ph: []};
  d.hdr = d.hdr || {date: defDate, time: nowTime()}; d.ph = d.ph || [];
  let remarks = existing ? existing.remarks || '' : '', dirty = false;
  const MIN = tempMin(list);
  const thumbs = {};
  function resultBox() {
    const v = d.t === '' || d.t == null || isNaN(+d.t) ? null : +d.t;
    if (v == null) return `<div class="tp-res none">${L('أدخل الحرارة لتظهر النتيجة', 'Enter the temperature to see the result')}</div>`;
    const ok = v >= MIN;
    return `<div class="tp-res ${ok ? 'ok' : 'bad'}"><b>${ok ? L('ناجح', 'Pass') : L('راسب', 'Fail')}</b><span>${v.toFixed(1)} °C ${ok ? '≥' : '<'} ${MIN} °C</span></div>`;
  }
  function render() {
    const g = typeof geoOf === 'function' ? geoOf(b) : null;
    $('#page').innerHTML = `
      <section class="branch-card">
        ${b.code ? `<span class="code ltr">${esc(b.code)}</span> ` : ''}<span class="small" style="color:#cfc4b6">#${b.no}</span>
        <h2>${esc(bName(b))}</h2>
        <div class="meta">
          <span>${ic('pin')} ${esc(cityName(b))}</span>${b.manager ? `<span>${ic('user')} ${esc(b.manager)}</span>` : ''}
          ${g ? `<a class="map-link" href="${esc(g.maps)}" target="_blank" rel="noopener">${ic('nav')} ${L('الموقع على الخريطة', 'Open in Maps')}</a>` : ''}
          <span>${ic('thermo')} ${esc(listName(list))}</span><span>${ic('calendar')} ${esc(weekLabel(rep.weekStart))}</span>
        </div>
      </section>
      ${isPast ? `<div class="card cream flat small">${ic('alert')} ${L('تعدّل تقرير أسبوع سابق.', 'You are editing a past week’s report.')}</div>` : ''}
      ${existing ? `<div class="card cream flat small">${ic('check')} ${L('أُدخل بواسطة', 'Submitted by')} <b>${esc(existing.auditor || '')}</b> ${existing.at ? '· ' + esc(timeAgo(existing.at)) : ''} — ${L('يمكنك التعديل والحفظ.', 'you can edit and save.')}</div>` : ''}
      <div class="card">
        <div class="row"><div class="grow"><label class="lbl" for="hDate" style="margin-top:0">${t('date')}</label><input class="input ltr" type="date" id="hDate" value="${esc(d.hdr.date)}" min="${rep.weekStart}" max="${we}"></div>
          <div class="grow"><label class="lbl" for="hTime" style="margin-top:0">${L('الوقت', 'Time')}</label><input class="input ltr" type="time" id="hTime" value="${esc(d.hdr.time || '')}"></div></div>
        <p class="hint">${t('auditor')}: <b>${esc(u.name)}</b></p>
      </div>
      <div class="card tp-card">
        <h3>${ic('thermo')} ${L('ماكينة Fetco — القهوة المقطرة', 'Fetco machine — drip coffee')}</h3>
        <label class="lbl" for="tSerial">${L('الرقم التسلسلي للماكينة', 'Machine serial no.')}</label>
        <input class="input ltr" id="tSerial" value="${esc(d.serial || '')}" maxlength="40" placeholder="e.g. 2201-12345">
        <label class="lbl" for="tTemp">${L('حرارة الحفظ', 'Holding temperature')} <bdi dir="ltr">°C</bdi></label>
        <div class="tp-temp"><input class="input ltr" id="tTemp" type="number" inputmode="decimal" step="0.1" min="0" max="120" value="${esc(d.t === '' || d.t == null ? '' : d.t)}" placeholder="85.0"><span>°C</span></div>
        <p class="hint">${L('الحد الأدنى', 'Minimum')} <bdi dir="ltr">${MIN} °C</bdi> — ${L('أقل منه = راسب (أحمر)', 'below = Fail (red)')}</p>
        <div id="tRes">${resultBox()}</div>
        <label class="lbl" for="tLoc">${L('ملاحظات (موقع الماكينة)', 'Remarks (machine location)')}</label>
        <input class="input" id="tLoc" value="${esc(d.loc || '')}" maxlength="120" placeholder="${L('مثال: خلف الكاونتر', 'e.g. behind the counter')}">
        <label class="lbl">${L('صورة القراءة (اختياري)', 'Photo of the reading (optional)')}</label>
        <div class="ph-strip">${d.ph.map((p, k) => `<span class="ph"><img data-ph="${esc(p.id)}" alt=""><button type="button" class="ph-x" data-rm="${k}" aria-label="remove">${ic('x')}</button></span>`).join('')}
          ${d.ph.length < 2 ? `<label class="btn sm ghost ph-pick">${ic('camera')} ${L('الكاميرا', 'Camera')}<input type="file" accept="image/*" capture="environment" data-file hidden></label>
          <label class="btn sm ghost ph-pick">${ic('image')} ${L('المعرض', 'Gallery')}<input type="file" accept="image/*" data-file hidden></label>` : ''}</div>
      </div>
      <div><label class="lbl" for="remarks">${t('remarks')}</label><textarea class="input" id="remarks" rows="2">${esc(remarks)}</textarea></div>
      <div class="sticky-actions no-print"><button class="btn primary" id="saveBtn" type="button">${ic('check')} ${t('save')}</button></div>`;
    bind(); loadThumbs();
  }
  async function loadThumbs() {
    for (const el of $$('img[data-ph]')) {
      const id = el.dataset.ph;
      if (!thumbs[id]) { try { const r = await getPhoto(id); if (r) thumbs[id] = r.data; } catch (e) {} }
      if (thumbs[id]) el.src = thumbs[id];
    }
  }
  const keep = () => {
    const v = id => { const el = $('#' + id); return el ? el.value : null; };
    d.hdr.date = v('hDate') || defDate; d.hdr.time = v('hTime') || '';
    d.serial = (v('tSerial') || '').trim(); d.loc = (v('tLoc') || '').trim();
    const tv = (v('tTemp') || '').trim(); d.t = tv === '' ? '' : Math.round(parseFloat(tv.replace(',', '.')) * 10) / 10;
    if (d.t !== '' && isNaN(d.t)) d.t = '';
    remarks = v('remarks') || '';
  };
  function bind() {
    $$('input,textarea').forEach(el => el.addEventListener('input', () => { dirty = true; }));
    $('#tTemp').addEventListener('input', () => { keep(); $('#tRes').innerHTML = resultBox(); });
    $$('[data-file]').forEach(inp => inp.addEventListener('change', async () => {
      keep(); for (const f of Array.from(inp.files || []).slice(0, 2 - d.ph.length)) { try { d.ph.push(await compressPhoto(f)); } catch (e) { toast(L('تعذّر قراءة الصورة', 'Could not read the photo'), 'error'); } }
      dirty = true; render();
    }));
    $$('[data-rm]').forEach(x => x.addEventListener('click', () => { keep(); d.ph.splice(+x.dataset.rm, 1); dirty = true; render(); }));
    $$('img[data-ph]').forEach(im => im.addEventListener('click', () => { if (typeof openViewer === 'function') openViewer(d.ph, d.ph.findIndex(p => p.id === im.dataset.ph)); }));
    $('#saveBtn').addEventListener('click', doSave);
  }
  async function doSave() {
    keep();
    if (d.t === '') { toast(L('أدخل حرارة الحفظ.', 'Enter the holding temperature.'), 'error'); $('#tTemp').focus(); return; }
    if (d.t < 20 || d.t > 110) { if (!(await dialog({title: L('قراءة غير معتادة', 'Unusual reading'), body: esc(L(`${d.t} °C — هل القراءة صحيحة؟`, `${d.t} °C — is the reading right?`)), okText: t('save')}))) return; }
    const s = JSON.parse(JSON.stringify(d));
    rep.checks[b.no] = {s, remarks: remarks.trim(), auditor: u.name, email: u.email, at: new Date().toISOString(),
      history: ((existing && existing.history) || []).concat(existing && existing.auditor ? [{auditor: existing.auditor, at: existing.at}] : []).slice(-5)};
    save(); dirty = false;
    const res = s.t >= MIN ? L('ناجح', 'Pass') : L('راسب', 'Fail');
    if (REMOTE) {
      $$('.sticky-actions .btn').forEach(x => { x.disabled = true; });
      const sent = await saveEntryRemote(list.id, rep.weekStart, b.no, s, remarks.trim());
      rep.checks[b.no].pending = !sent; save();
      $$('.sticky-actions .btn').forEach(x => { x.disabled = false; });
      toast(sent ? `${t('saved')} — ${bName(b)} · ${res}` : L('حُفظ على جهازك — سيُرسل تلقائياً عند عودة الاتصال', 'Saved on this device — it will be sent when you are back online'), sent ? undefined : 'error');
    } else toast(`${t('saved')} — ${bName(b)} · ${res}`);
  }
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  render();
});
