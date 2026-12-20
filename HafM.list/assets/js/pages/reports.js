/* reports.html[?list=N&week=YYYY-MM-DD] — weekly report per list: KPIs, distribution, problems, by item, by city, auditors, pending, Excel */
hafmBoot(function () {
  renderShell({active: 'reports', title: t('reports'), sub: L('تقارير أسبوعية لكل قائمة', 'Weekly reports per list')});
  const lists = state.checklists.filter(onReports);
  let listId = +qs('list') || (lists[0] && lists[0].id);
  if (!lists.some(l => l.id === listId)) listId = lists[0] && lists[0].id;
  if (!listId) { $('#page').innerHTML = `<div class="empty">${ic('chart')}<b>${L('كل القوائم مخفية من التقارير', 'All lists are hidden from the reports')}</b>${isAdmin() ? `<button class="btn primary" id="lvBtn0" type="button" style="margin-top:10px">${ic('eye')} ${L('إظهار / إخفاء', 'Show / hide')}</button>` : ''}</div>`; if ($('#lvBtn0')) $('#lvBtn0').addEventListener('click', () => openListVisibility(() => location.reload())); return; }
  /* admins: a small button next to the lists bar to show / hide lists */
  const lvHook = () => { const seg = $('#listSeg'); if (!seg || !isAdmin() || $('#lvBtn')) return;
    seg.insertAdjacentHTML('beforebegin', `<div class="row no-print" style="justify-content:flex-end;margin-bottom:6px"><button class="btn sm ghost" id="lvBtn" type="button">${ic('eye')} ${L('إظهار / إخفاء القوائم', 'Show / hide lists')}</button></div>`);
    $('#lvBtn').addEventListener('click', () => openListVisibility(() => location.reload())); };
  new MutationObserver(lvHook).observe($('#page'), {childList: true});
  let week = qs('week');
  const bf = {aud: '', item: '', bad: false, open: false}; // "by branch" filters

  /* photo inspections: visits, findings by severity, one Excel per visit (original template) or all of them in a .zip */
  function renderAudit(list) {
    if (!list.archived) ensureCurrentWeek(list.id);
    const reps = reportsOf(list.id);
    if (!week || !reps.find(r => r.weekStart === week)) week = reps[0] && reps[0].weekStart;
    const rep = reps.find(r => r.weekStart === week);
    history.replaceState({}, '', `reports.html?list=${list.id}&week=${week}`);
    const WH = list.scope === 'warehouse', TOTAL = totalOf(list);
    const visits = rep ? Object.entries(rep.checks).map(([no, c]) => ({b: locByNo(list, no), c})).filter(x => x.b) : [];
    const sev = {Critical: 0, Major: 0, Minor: 0, Other: 0}, byClass = {}, auditors = {};
    visits.forEach(v => { v.cnt = {Critical: 0, Major: 0, Minor: 0, Other: 0}; findingsOf(v.c).forEach(f => { const k = findingSev(list, f); sev[k]++; v.cnt[k]++; byClass[f.c] = (byClass[f.c] || 0) + 1; });
      const a = v.c.auditor || '—'; auditors[a] = (auditors[a] || 0) + 1; });
    visits.sort((x, y) => (y.cnt.Critical - x.cnt.Critical) || (y.cnt.Major - x.cnt.Major) || (findingsOf(y.c).length - findingsOf(x.c).length));
    const nF = Object.values(sev).reduce((a, b) => a + b, 0);
    const nm = b => (b.warehouse ? (lang === 'ar' ? b.nameAr || b.name : b.name) : bName(b));
    const top = Object.entries(byClass).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const pending = locsOf(list).filter(b => !(rep && rep.checks[b.no]));
    $('#page').innerHTML = `
      <div class="seg no-print" id="listSeg">${lists.map(l => `<button type="button" data-id="${l.id}" class="${l.id === list.id ? 'on' : ''}">${esc(listName(l))}</button>`).join('')}</div>
      <div class="card">
        <div class="row spread wrap">
          <div><span class="badge ${listTone(list) === 'havan' ? 'havan' : 'teal'}">${ic(listIcon(list))} ${kindName(list)}</span>
            <h2 style="font-size:20px;margin-top:6px">${esc(listName(list))}</h2></div>
          ${ring(TOTAL ? visits.length / TOTAL * 100 : 0, 72)}
        </div>
        <label class="lbl" for="weekSel">${t('week')}</label>
        <select class="input" id="weekSel">${reps.map(r => `<option value="${r.weekStart}" ${r.weekStart === week ? 'selected' : ''}>${esc(weekLabel(r.weekStart))}${r.weekStart === currentWeekStart() ? ' · ' + t('thisWeek') : ''}</option>`).join('')}</select>
        <div class="row wrap no-print" style="margin-top:14px">
          <button class="btn primary" id="zipBtn" type="button" ${visits.length ? '' : 'disabled'}>${ic('download')} ${L('كل الزيارات (ملف ZIP)', 'All visits (ZIP)')}</button>
          <button class="btn dark" id="xlsAllBtn" type="button">${ic('download')} ${L('Excel لكل القوائم والموظفين', 'Excel: all lists & auditors')}</button>
        </div>
        <p class="hint">${WH ? L('كل زيارة = ملف Excel بنفس قالب «Riyadh warehouse inspection» مع الصور.', 'Each visit = one Excel in the “Riyadh warehouse inspection” template, with photos.')
          : L('كل فرع = ملف Excel بنفس قالب «Quality inspection at NADWA» (الشعار، الألوان، التصنيف والخطورة، الصور) — تختلف الملاحظات فقط.', 'Each branch = one Excel in the “Quality inspection at NADWA” template (logo, colours, classification & severity, photos) — only the findings differ.')}</p>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${visits.length}<small style="font-size:14px;color:var(--muted)">/${TOTAL}</small></b><span>${WH ? L('مستودعات زُرت', 'Warehouses visited') : L('فروع فُحصت', 'Branches inspected')}</span></div>
        <div class="kpi havan"><b>${fmtNum(nF)}</b><span>${L('ملاحظات', 'Findings')}</span></div>
        <div class="kpi red"><b>${fmtNum(sev.Critical)}</b><span>${L('حرجة', 'Critical')}</span></div>
      </div>
      <div class="sev-sum">${SEV_ORDER.map(k => `<div class="sev-box sev-${k}"><b>${sev[k]}</b><span>${esc(lang === 'ar' ? SEV_AR[k] : k)}</span></div>`).join('')}</div>

      ${sectionHead(WH ? L('الزيارات', 'Visits') : L('الفروع المفحوصة', 'Inspected branches'), L('مرتبة حسب الخطورة', 'Sorted by severity'))}
      <div class="rows">${visits.length ? visits.map(v => `<div class="item-row">
          <span class="lead ${v.cnt.Critical ? '' : 'done'}" style="${v.cnt.Critical ? 'background:#ff0000;color:#fff' : ''}">${v.cnt.Critical ? ic('alert') : ic('check')}</span>
          <a class="grow" href="inspect.html?list=${list.id}&branch=${v.b.no}${week !== currentWeekStart() ? '&week=' + week : ''}"><div class="title">${esc(nm(v.b))} <span class="small muted ltr">${esc(v.b.code || '')}</span></div>
            <div class="sub">${SEV_ORDER.filter(k => v.cnt[k]).map(k => `<span class="sev sev-${k}" style="padding:1px 7px;font-size:11px">${v.cnt[k]}</span>`).join(' ')} ${esc(v.c.auditor || '')}${v.c.s && v.c.s.hdr && v.c.s.hdr.date ? ' · ' + D(v.c.s.hdr.date) : ''}</div></a>
          ${findingsOf(v.c).some(f => (f.ph || []).length || (f.cph || []).length) ? `<button class="icon-btn" data-g="${v.b.no}" type="button" aria-label="${L('الصور', 'Photos')}" title="${L('الصور', 'Photos')}" style="width:40px;height:40px">${ic('image')}</button>` : ''}
          <button class="icon-btn" data-x="${v.b.no}" type="button" aria-label="Excel" title="Excel" style="width:40px;height:40px">${ic('download')}</button></div>`).join('')
        : `<div class="empty">${ic(listIcon(list))}<b>${L('لا زيارات في هذا الأسبوع', 'No visits this week')}</b></div>`}</div>

      ${top.length ? sectionHead(L('أكثر التصنيفات تكراراً', 'Most frequent classes')) + `<div class="table-wrap"><table><thead><tr><th>${L('التصنيف', 'Class')}</th><th>${L('الخطورة', 'Severity')}</th><th class="num">${L('العدد', 'Count')}</th></tr></thead><tbody>
        ${top.map(([x, n]) => { const c = classOf(x); return `<tr><td>${esc(c ? className(c) : x)}</td><td><span class="sev sev-${c ? c.sev : 'Other'}">${esc(lang === 'ar' ? SEV_AR[c ? c.sev : 'Other'] : (c ? c.sev : 'Other'))}</span></td><td class="num">${n}</td></tr>`; }).join('')}</tbody></table></div>` : ''}

      ${sectionHead(t('auditor'))}
      <div class="rows">${Object.keys(auditors).length ? Object.entries(auditors).sort((a, b) => b[1] - a[1]).map(([a, n]) => `<div class="item-row"><span class="lead">${esc(initials(a))}</span><div class="grow"><div class="title">${esc(a)}</div></div><span class="badge teal">${n}</span></div>`).join('') : `<div class="empty">${ic('users')}<b>—</b></div>`}</div>

      ${pending.length ? sectionHead(WH ? L('لم تُزر', 'Not visited') : L('فروع لم تُفحص', 'Branches not inspected'), `${pending.length}`) + `<div class="card flat small muted">${pending.map(b => `<a href="inspect.html?list=${list.id}&branch=${b.no}${week !== currentWeekStart() ? '&week=' + week : ''}" style="text-decoration:underline">${esc(nm(b))}</a>`).join(' · ')}</div>` : ''}`;

    $$('#listSeg button').forEach(b => b.addEventListener('click', () => { listId = +b.dataset.id; week = null; render(); }));
    $('#weekSel').addEventListener('change', e => { week = e.target.value; render(); });
    const busy = async (btn, fn) => { btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { await fn(btn); } catch (err) { console.error(err); toast(L('تعذّر تجهيز الملف — تحقق من الاتصال.', 'Could not build the file — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old; };
    $$('[data-x]').forEach(x => x.addEventListener('click', e => busy(e.currentTarget, async () => { const no = x.dataset.x; toast(await downloadInspection(list, locByNo(list, no), rep.checks[no], rep.weekStart)); })));
    $$('[data-g]').forEach(x => x.addEventListener('click', () => gallery(list, locByNo(list, x.dataset.g), rep.checks[x.dataset.g])));
    $('#zipBtn').addEventListener('click', e => busy(e.currentTarget, async btn => { const n = await downloadInspectionWeek(list, rep, (i, k) => { btn.innerHTML = `${i}/${k}…`; }); toast(L(`تم تنزيل ${n} ملف`, `${n} file(s) downloaded`)); }));
    $('#xlsAllBtn').addEventListener('click', e => busy(e.currentTarget, async () => { await exportAll(week); toast(L('تم تنزيل ملف كل القوائم', 'All-lists Excel downloaded')); }));
    const on = $('#listSeg .on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'});
  }

  /* a visit's findings with their photos: tap a photo to open it full screen (swipe + zoom) */
  function gallery(list, b, c) {
    const fs = sortedFindings(list, findingsOf(c)), all = [];
    const strip = (arr, start) => arr.map((p, k) => `<span class="ph"><button type="button" class="ph-open" data-v="${start + k}" aria-label="${L('عرض الصورة', 'View photo')}"><img data-ph="${esc(p.id)}" alt=""></button></span>`).join('');
    const body = fs.map(f => {
      const ph = f.ph || [], cph = f.cph || [], s0 = all.length; all.push(...ph, ...cph); const sev = findingSev(list, f);
      return `<div class="finding"><div class="row" style="gap:6px"><span class="sev sev-${sev}">${esc(lang === 'ar' ? SEV_AR[sev] : sev)}</span>${f.rep ? `<span class="badge red">${L('متكررة', 'Repeated')}</span>` : ''}</div>
        <p class="f-text ltr">${esc(f.t || '')}</p><p class="small muted">${esc(className(classOf(f.c)) || f.c || '')}${f.a ? ' · ' + esc(f.a) : ''}</p>
        ${ph.length ? `<div class="ph-strip">${strip(ph, s0)}</div>` : `<p class="small muted">${L('بدون صورة', 'No photo')}</p>`}
        ${cph.length ? `<p class="small muted">${L('صور التصحيح', 'Correction photos')}</p><div class="ph-strip">${strip(cph, s0 + ph.length)}</div>` : ''}</div>`;
    }).join('');
    const nm = b.warehouse ? (lang === 'ar' ? b.nameAr || b.name : b.name) : bName(b);
    sheet(`<div class="row spread"><h3>${esc(nm)}</h3><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
      <p class="small muted">${esc(c.auditor || '')}${c.s && c.s.hdr && c.s.hdr.date ? ' · ' + esc(D(c.s.hdr.date)) : ''} · ${fs.length} ${L('ملاحظة', 'finding(s)')} · ${all.length} ${L('صورة', 'photo(s)')}</p>
      <div class="stack" style="margin-top:10px">${body}</div>`, root => {
      $$('[data-v]', root).forEach(x => x.addEventListener('click', () => openViewer(all, +x.dataset.v)));
      (async () => { for (const el of $$('img[data-ph]', root)) { try { const r = await getPhoto(el.dataset.ph); if (r) el.src = r.data; else el.closest('.ph').classList.add('missing'); } catch (e) { el.closest('.ph').classList.add('missing'); } } })();
    });
  }

  /* "By branch": every inspected branch with its items' statuses; filter by auditor, by item (drink) and problems only.
     A problem = "Not fixed" (bad) or "Not okay and fixed" (fixed) — anything that was found wrong. */
  function byBranch(list, checks, lbl) {
    const PROB = ['bad', 'fixed'];
    const audOf = c => c.auditor || L('الملف الأصلي', 'Original file');
    const auds = [...new Set(checks.map(([, c]) => audOf(c)))].sort();
    if (bf.aud && !auds.includes(bf.aud)) bf.aud = '';
    if (bf.item && !list.items.some(it => String(it.id) === bf.item)) bf.item = '';
    $('#bbAud').innerHTML = `<option value="">${L('كل المدققين', 'All auditors')} (${auds.length})</option>` + auds.map(a => `<option value="${esc(a)}" ${a === bf.aud ? 'selected' : ''}>${esc(a)}</option>`).join('');
    $('#bbItem').innerHTML = `<option value="">${L('كل البنود', 'All items')} (${list.items.length})</option>` + list.items.map(it => `<option value="${esc(String(it.id))}" ${String(it.id) === bf.item ? 'selected' : ''}>${esc(itemLabel(it))}</option>`).join('');
    $('#bbBad').checked = bf.bad;
    const draw = () => {
      const items = bf.item ? list.items.filter(it => String(it.id) === bf.item) : list.items;
      const rows = checks.filter(([, c]) => !bf.aud || audOf(c) === bf.aud).map(([no, c]) => {
        const marks = items.map(it => ({it, k: statusKey(c.s[it.id]), v: c.s[it.id]})).filter(m => m.k);
        const shown = bf.bad ? marks.filter(m => PROB.includes(m.k)) : marks;
        return {b: branchByNo(no), no, c, shown, nBad: marks.filter(m => m.k === 'bad').length, nFix: marks.filter(m => m.k === 'fixed').length, nOk: marks.filter(m => m.k === 'ok').length};
      }).filter(r => r.b && (bf.bad ? r.shown.length : (!bf.item || r.shown.length)))
        .sort((x, y) => (y.nBad - x.nBad) || (y.nFix - x.nFix) || bName(x.b).localeCompare(bName(y.b)));
      $('#bbCount').textContent = L(`${rows.length} فرع من ${checks.length} فرع مفحوص`, `${rows.length} of ${checks.length} inspected branch(es)`);
      $('#bbOpen').innerHTML = bf.open ? `${ic('x')} ${L('طيّ الكل', 'Collapse all')}` : `${ic('list')} ${L('فتح الكل', 'Expand all')}`;
      const one = bf.item && items.length === 1;
      $('#bbList').innerHTML = rows.length ? rows.map(r => {
        const head = `<div class="grow"><div class="title">${esc(bName(r.b))} <span class="small muted ltr">${esc(r.b.code || '')}</span></div>
          <div class="sub">${esc(audOf(r.c))}${r.c.at ? ' · ' + esc(timeAgo(r.c.at)) : ''}${r.c.remarks ? ' — «' + esc(r.c.remarks) + '»' : ''}</div></div>`;
        const badges = one ? (r.shown[0] ? `<span class="pill ${r.shown[0].k}">${esc(statusText(r.shown[0].v))}</span>` : '')
          : `${r.nBad ? `<span class="pill bad">${r.nBad} ${esc(lbl.bad)}</span>` : ''}${r.nFix ? `<span class="pill fixed">${r.nFix} ${esc(lbl.fixed)}</span>` : ''}${!r.nBad && !r.nFix ? `<span class="pill ok">${esc(lbl.ok)}</span>` : ''}`;
        const link = `entry.html?list=${list.id}&branch=${r.no}${week !== currentWeekStart() ? '&week=' + week : ''}`;
        if (one) return `<a class="item-row" href="${link}">${head}<span class="row" style="gap:4px">${badges}</span></a>`;
        return `<details class="card flat bb-row" ${bf.open ? 'open' : ''}><summary class="row spread" style="cursor:pointer;gap:10px">${head}<span class="bb-badges">${badges}</span></summary>
          <div class="bb-items">${r.shown.length ? r.shown.map(m => `<div class="row spread bb-item"><span>${esc(itemLabel(m.it))}</span><span class="pill ${m.k}">${esc(statusText(m.v))}</span></div>`).join('')
            : `<p class="small muted">${L('لا توجد بنود مطابقة', 'No matching items')}</p>`}
            <a class="btn sm ghost" href="${link}" style="margin-top:8px">${ic('edit')} ${L('فتح الإدخال', 'Open entry')}</a></div></details>`;
      }).join('') : `<div class="empty">${ic('search')}<b>${L('لا فروع مطابقة للفلاتر', 'No branches match the filters')}</b></div>`;
    };
    $('#bbAud').addEventListener('change', e => { bf.aud = e.target.value; draw(); });
    $('#bbItem').addEventListener('change', e => { bf.item = e.target.value; draw(); });
    $('#bbBad').addEventListener('change', e => { bf.bad = e.target.checked; draw(); });
    $('#bbOpen').addEventListener('click', () => { bf.open = !bf.open; draw(); });
    draw();
  }

  /* Training Efficiency: score per branch, per department, the areas with most gaps */
  function renderTraining(list) {
    if (!list.archived) ensureCurrentWeek(list.id);
    const reps = reportsOf(list.id);
    if (!week || !reps.find(r => r.weekStart === week)) week = reps[0] && reps[0].weekStart;
    const rep = reps.find(r => r.weekStart === week);
    history.replaceState({}, '', `reports.html?list=${list.id}&week=${week}`);
    const visits = rep ? Object.entries(rep.checks).map(([no, c]) => ({no, b: branchByNo(no), c, sc: trainScore(c.s)})).filter(v => v.b) : [];
    visits.sort((x, y) => (x.sc.pct == null ? 101 : x.sc.pct) - (y.sc.pct == null ? 101 : y.sc.pct));
    const sum = {alloc: 0, ok: 0, gap: 0, neg: 0}; visits.forEach(v => { ['alloc', 'ok', 'gap', 'neg'].forEach(k => { sum[k] += v.sc[k]; }); });
    const P = (a, b2) => (b2 ? Math.round(a / b2 * 100) + '%' : '—');
    const byDept = TRAINING_DEPTS.map(d => { const r = {d, n: 0, alloc: 0, ok: 0, gap: 0, neg: 0};
      visits.forEach(v => { if ((v.c.s.d || []).includes(d.id)) { const x = trainScore(v.c.s, d.id); r.n++; ['alloc', 'ok', 'gap', 'neg'].forEach(k => { r[k] += x[k]; }); } }); return r; });
    const byArea = {};
    visits.forEach(v => Object.entries(v.c.s.a || {}).forEach(([id, x]) => { if (!(v.c.s.d || []).includes(id.split('.')[0])) return;
      const o = byArea[id] || (byArea[id] = {g: 0, n: 0}); if (x.kg === 'yes') o.g++; if (x.ng === 'yes') o.n++; }));
    const areaOf = id => { const d = trainDept(id.split('.')[0]); return d && {d, a: d.areas.find(a => a.id === id)}; };
    const topAreas = Object.entries(byArea).filter(([, o]) => o.g + o.n).sort((a, b2) => (b2[1].g + b2[1].n) - (a[1].g + a[1].n)).slice(0, 10);
    const pending = BRANCHES.filter(b => !(rep && rep.checks[b.no]));
    const tone = v => (v == null ? '' : trainPassed(v) ? 'ok' : 'bad');
    const passedN = visits.filter(v => trainPassed(v.sc.pct)).length, scoredN = visits.filter(v => v.sc.pct != null).length;
    $('#page').innerHTML = `
      <div class="seg no-print" id="listSeg">${lists.map(l => `<button type="button" data-id="${l.id}" class="${l.id === list.id ? 'on' : ''}">${esc(listName(l))}</button>`).join('')}</div>
      <div class="card">
        <div class="row spread wrap">
          <div><span class="badge havan">${ic('users')} ${kindName(list)}</span><h2 style="font-size:20px;margin-top:6px">${esc(listName(list))}</h2></div>
          ${ring(TOTAL_BRANCHES ? visits.length / TOTAL_BRANCHES * 100 : 0, 72)}
        </div>
        <label class="lbl" for="weekSel">${t('week')}</label>
        <select class="input" id="weekSel">${reps.map(r => `<option value="${r.weekStart}" ${r.weekStart === week ? 'selected' : ''}>${esc(weekLabel(r.weekStart))}${r.weekStart === currentWeekStart() ? ' · ' + t('thisWeek') : ''}</option>`).join('')}</select>
        <div class="row wrap no-print" style="margin-top:14px">
          <button class="btn primary" id="twBtn" type="button" ${visits.length ? '' : 'disabled'}>${ic('download')} ${L('Excel الأسبوع (ملخص + فرع لكل ورقة)', 'Week Excel (summary + one sheet per branch)')}</button>
          <button class="btn dark" id="xlsAllBtn" type="button">${ic('download')} ${L('Excel لكل القوائم والموظفين', 'Excel: all lists & auditors')}</button>
        </div>
        <p class="hint">${L('كل محور = نقطتان: «لا فجوة ولا إهمال» = 2، وإلا 0 وتُسجَّل النقاط تحت فجوة التدريب أو الإهمال.', 'Each area = 2 points: no gap and no negligence = 2, otherwise 0 and the points go to Training Gap or Negligence.')} ${L('النجاح من', 'Pass mark:')} ${TRAIN_PASS}%.</p>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${visits.length}<small style="font-size:14px;color:var(--muted)">/${TOTAL_BRANCHES}</small></b><span>${L('فروع قُيّمت', 'Branches audited')}</span></div>
        <div class="kpi"><b>${P(sum.ok, sum.alloc)}</b><span>${L('الدرجة الكلية', 'Total score')}</span></div>
        <div class="kpi teal"><b>${passedN}<small style="font-size:14px;color:var(--muted)">/${scoredN}</small></b><span>${L('فروع ناجحة', 'Branches passed')} <bdi dir="ltr">≥${TRAIN_PASS}%</bdi></span></div>
        <div class="kpi havan"><b>${P(sum.gap, sum.alloc)}</b><span>${L('فجوة تدريب', 'Training gap')}</span></div>
        <div class="kpi red"><b>${P(sum.neg, sum.alloc)}</b><span>${L('إهمال', 'Negligence')}</span></div>
      </div>
      ${sectionHead(L('حسب القسم', 'By department'))}
      <div class="table-wrap"><table><thead><tr><th>${L('القسم', 'Department')}</th><th class="num">${L('فروع', 'Branches')}</th><th class="num">${L('الدرجة', 'Score')}</th><th class="num">${L('فجوة', 'Gap')}</th><th class="num">${L('إهمال', 'Neg.')}</th></tr></thead><tbody>
        ${byDept.map(r => `<tr><td>${r.d.icon} ${esc(lang === 'ar' ? r.d.ar : r.d.en)}</td><td class="num">${r.n}</td>
          <td class="num">${r.alloc ? `<span class="pill ${tone(r.ok / r.alloc * 100)}">${P(r.ok, r.alloc)}</span>` : '<span class="muted">—</span>'}</td>
          <td class="num">${r.gap ? `<span class="pill fixed">${P(r.gap, r.alloc)}</span>` : '<span class="muted">0</span>'}</td>
          <td class="num">${r.neg ? `<span class="pill bad">${P(r.neg, r.alloc)}</span>` : '<span class="muted">0</span>'}</td></tr>`).join('')}
      </tbody></table></div>
      ${topAreas.length ? sectionHead(L('أكثر المحاور فجوات', 'Areas with most gaps')) + `<div class="table-wrap"><table><thead><tr><th>${L('المحور', 'Area')}</th><th class="num">${L('فجوة', 'Gap')}</th><th class="num">${L('إهمال', 'Neg.')}</th></tr></thead><tbody>
        ${topAreas.map(([id, o]) => { const x = areaOf(id); return x && x.a ? `<tr><td><span class="small muted">${x.d.icon} ${esc(lang === 'ar' ? x.d.ar : x.d.en)}</span><br>${esc(lang === 'ar' ? x.a.ar : x.a.en)}</td><td class="num">${o.g ? `<span class="pill fixed">${o.g}</span>` : '0'}</td><td class="num">${o.n ? `<span class="pill bad">${o.n}</span>` : '0'}</td></tr>` : ''; }).join('')}</tbody></table></div>` : ''}
      ${sectionHead(L('الفروع', 'Branches'), L('الأقل درجة أولًا', 'Lowest score first'))}
      <div class="rows">${visits.length ? visits.map(v => `<div class="item-row">
          <span class="lead" style="${v.sc.pct == null ? '' : trainPassed(v.sc.pct) ? 'background:var(--ok-bg);color:var(--ok)' : 'background:var(--bad-bg);color:var(--bad)'}">${v.sc.pct == null ? '—' : Math.round(v.sc.pct) + '%'}</span>
          <a class="grow" href="training.html?list=${list.id}&branch=${v.no}${week !== currentWeekStart() ? '&week=' + week : ''}"><div class="title">${esc(bName(v.b))} <span class="small muted ltr">${esc(v.b.code || '')}</span></div>
            <div class="sub">${v.sc.pct == null ? '' : `<span class="pill ${trainPassed(v.sc.pct) ? 'ok' : 'bad'}">${trainPassed(v.sc.pct) ? L('ناجح', 'Passed') : L('راسب', 'Failed')}</span> `}${(v.c.s.d || []).map(id => (trainDept(id) || {}).icon || '').join(' ')} ${esc(v.c.auditor || '')}${v.sc.gap ? ` · <span class="pill fixed">${L('فجوة', 'Gap')} ${P(v.sc.gap, v.sc.alloc)}</span>` : ''}${v.sc.neg ? ` <span class="pill bad">${L('إهمال', 'Neg.')} ${P(v.sc.neg, v.sc.alloc)}</span>` : ''}</div></a>
          <button class="icon-btn" data-tx="${v.no}" type="button" aria-label="Excel" title="Excel" style="width:40px;height:40px">${ic('download')}</button></div>`).join('')
        : `<div class="empty">${ic('users')}<b>${L('لا تقييمات في هذا الأسبوع', 'No audits this week')}</b></div>`}</div>
      ${pending.length ? sectionHead(L('فروع لم تُقيّم', 'Branches not audited'), `${pending.length}`) + `<details class="card flat"><summary style="cursor:pointer"><b>${L('عرض القائمة', 'Show list')}</b></summary><div class="small muted" style="margin-top:8px">${pending.map(b => `<a href="training.html?list=${list.id}&branch=${b.no}${week !== currentWeekStart() ? '&week=' + week : ''}" style="text-decoration:underline">${esc(bName(b))}</a>`).join(' · ')}</div></details>` : ''}`;
    $$('#listSeg button').forEach(b => b.addEventListener('click', () => { listId = +b.dataset.id; week = null; render(); }));
    $('#weekSel').addEventListener('change', e => { week = e.target.value; render(); });
    const busy = async (btn, fn) => { btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { await fn(); } catch (err) { console.error(err); toast(L('تعذّر تجهيز الملف — تحقق من الاتصال.', 'Could not build the file — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old; };
    $$('[data-tx]').forEach(x => x.addEventListener('click', e => busy(e.currentTarget, async () => { await downloadTraining(list, branchByNo(x.dataset.tx), rep.checks[x.dataset.tx], rep.weekStart); toast(L('تم تنزيل ملف Excel', 'Excel file downloaded')); })));
    $('#twBtn').addEventListener('click', e => busy(e.currentTarget, async () => { await downloadTrainingWeek(list, rep); toast(L('تم تنزيل ملف Excel', 'Excel file downloaded')); }));
    $('#xlsAllBtn').addEventListener('click', e => busy(e.currentTarget, async () => { await exportAll(week); toast(L('تم تنزيل ملف كل القوائم', 'All-lists Excel downloaded')); }));
    const on = $('#listSeg .on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'});
  }

  /* Drip coffee temperature test: the file's Summary metrics, then branches by area manager (failed first), and the ones not checked */
  function renderTemp(list) {
    if (!list.archived) ensureCurrentWeek(list.id);
    const reps = reportsOf(list.id);
    if (!week || !reps.find(r => r.weekStart === week)) week = reps[0] && reps[0].weekStart;
    const rep = reps.find(r => r.weekStart === week);
    history.replaceState(history.state, '', `reports.html?list=${list.id}&week=${week}`);
    const S = tempStats(list, rep), MIN = tempMin(list);
    const f1 = v => (v == null ? '—' : v.toFixed(1));
    const href = no => `temp.html?list=${list.id}&branch=${no}${week !== currentWeekStart() ? '&week=' + week : ''}`;
    const groups = {}; S.rows.forEach(x => { (groups[x.b.manager || '—'] = groups[x.b.manager || '—'] || []).push(x); });
    const order = x => (x.res === 'fail' ? 0 : x.res === 'pass' ? 1 : 2);
    $('#page').innerHTML = `
      <div class="seg no-print" id="listSeg">${lists.map(l => `<button type="button" data-id="${l.id}" class="${l.id === list.id ? 'on' : ''}">${esc(listName(l))}</button>`).join('')}</div>
      <div class="card">
        <div class="row spread wrap">
          <div><span class="badge havan">${ic('thermo')} ${kindName(list)}</span><h2 style="font-size:20px;margin-top:6px">${esc(listName(list))}</h2></div>
          ${ring(S.total ? S.checked / S.total * 100 : 0, 72)}
        </div>
        <label class="lbl" for="weekSel">${t('week')}</label>
        <select class="input" id="weekSel">${reps.map(r => `<option value="${r.weekStart}" ${r.weekStart === week ? 'selected' : ''}>${esc(weekLabel(r.weekStart))}${r.weekStart === currentWeekStart() ? ' · ' + t('thisWeek') : ''}</option>`).join('')}</select>
        <div class="row wrap no-print" style="margin-top:14px">
          <button class="btn primary" id="tpBtn" type="button">${ic('download')} ${L('Excel الأسبوع (نفس الملف)', 'Week Excel (same file)')}</button>
          <button class="btn dark" id="xlsAllBtn" type="button">${ic('download')} ${L('Excel لكل القوائم والموظفين', 'Excel: all lists & auditors')}</button>
          ${isAdmin() ? `<button class="btn ghost" id="minBtn" type="button">${ic('edit')} ${L('الحد الأدنى', 'Minimum')} <bdi dir="ltr">${MIN} °C</bdi></button>` : ''}
        </div>
        <p class="hint">${L('ناجح إذا كانت حرارة الحفظ', 'Pass when the holding temperature is')} <bdi dir="ltr">≥ ${MIN} °C</bdi>${L('، وأقل منها راسب (أحمر).', '; below it is Fail (red).')}</p>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${S.checked}<small style="font-size:14px;color:var(--muted)">/${S.total}</small></b><span>${L('فروع فُحصت', 'Branches checked')}</span></div>
        <div class="kpi teal"><b>${S.pass}</b><span>${L('ناجح', 'Pass')}</span></div>
        <div class="kpi red"><b>${S.fail}</b><span>${L('راسب (أقل من الحد)', 'Fail (below limit)')}</span></div>
        <div class="kpi"><b>${S.checked ? Math.round(S.pass / S.checked * 100) + '%' : '—'}</b><span>${L('نسبة النجاح', 'Pass rate')}</span></div>
        <div class="kpi havan"><b class="ltr">${f1(S.avg)}°</b><span>${L('متوسط الحرارة', 'Average temp')}</span></div>
        <div class="kpi"><b class="ltr" style="font-size:20px">${f1(S.max)} / ${f1(S.min)}</b><span>${L('أعلى / أدنى', 'Max / Min')}</span></div>
      </div>
      ${Object.entries(groups).map(([mgr, xs]) => { const done = xs.filter(x => x.v != null);
        return sectionHead(mgr, `${done.length}/${xs.length} ${t('submitted')}${xs.some(x => x.res === 'fail') ? ' · ' + xs.filter(x => x.res === 'fail').length + ' ' + L('راسب', 'fail') : ''}`) +
        `<div class="rows">${xs.slice().sort((a, c) => order(a) - order(c) || (a.v || 0) - (c.v || 0)).map(x => `<a class="item-row" href="${href(x.b.no)}">
          <span class="lead tp-lead ${x.res || ''}">${x.v == null ? '—' : x.v.toFixed(1) + '°'}</span>
          <div class="grow"><div class="title">${esc(bName(x.b))} <span class="small muted ltr">${esc(x.b.code || '')}</span></div>
            <div class="sub">${x.res ? `<span class="pill ${x.res === 'pass' ? 'ok' : 'bad'}">${x.res === 'pass' ? L('ناجح', 'Pass') : L('راسب', 'Fail')}</span> ` : `<span class="pill">${L('لم يُفحص', 'Not checked')}</span> `}${x.c && x.c.s && x.c.s.serial ? `<span class="ltr">SN ${esc(x.c.s.serial)}</span>` : ''}${x.c && x.c.s && x.c.s.loc ? ' · ' + esc(x.c.s.loc) : ''}${x.c && x.c.auditor ? ' · ' + esc(x.c.auditor) : ''}</div></div>
          <span class="trail">${ic('chevron', 'flip-ltr')}</span></a>`).join('')}</div>`; }).join('')}`;
    $$('#listSeg button').forEach(b => b.addEventListener('click', () => { listId = +b.dataset.id; week = null; render(); }));
    $('#weekSel').addEventListener('change', e => { week = e.target.value; render(); });
    const busy = async (btn, fn) => { btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { await fn(); } catch (err) { console.error(err); toast(L('تعذّر تجهيز الملف — تحقق من الاتصال.', 'Could not build the file — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old; };
    $('#tpBtn').addEventListener('click', e => busy(e.currentTarget, async () => { await downloadTempWeek(list, rep || {weekStart: week, checks: {}}); toast(L('تم تنزيل ملف Excel', 'Excel file downloaded')); }));
    $('#xlsAllBtn').addEventListener('click', e => busy(e.currentTarget, async () => { await exportAll(week); toast(L('تم تنزيل ملف كل القوائم', 'All-lists Excel downloaded')); }));
    if ($('#minBtn')) $('#minBtn').addEventListener('click', () => sheet(`<h3>${L('الحد الأدنى لحرارة الحفظ', 'Minimum holding temperature')}</h3>
        <p class="small muted">${L('أقل من هذه القيمة = راسب. يطبّق على كل الأسابيع.', 'Below this value = Fail. Applies to every week.')}</p>
        <div class="tp-temp" style="margin-top:10px"><input class="input ltr" id="minIn" type="number" step="0.5" min="50" max="100" value="${MIN}"><span>°C</span></div>
        <button class="btn primary block" id="minSave" type="button" style="margin-top:12px">${ic('check')} ${t('save')}</button>`, (w, close) => {
      w.querySelector('#minSave').addEventListener('click', async () => {
        const v = +w.querySelector('#minIn').value; if (!(v >= 50 && v <= 100)) { toast(L('أدخل قيمة بين 50 و100', 'Enter a value between 50 and 100'), 'error'); return; }
        try {
          const l = JSON.parse(JSON.stringify(getList(list.id))); l.holdMin = v;
          if (REMOTE) { const saved = await api('hafm_save_checklist', {p_token: getSession().token, p_list: l}); saved.archived = !!saved.archived; const i = state.checklists.findIndex(x => x.id === saved.id); state.checklists[i] = saved; }
          else { const i = state.checklists.findIndex(x => x.id === l.id); state.checklists[i] = l; }
          save(); close(); toast(t('saved')); render();
        } catch (err) { toast(apiErrorText(err), 'error'); }
      });
    }));
    const on = $('#listSeg .on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'});
  }

  function render() {
    const list = getList(listId);
    if (isTemp(list)) { renderTemp(list); return; }
    if (isAudit(list)) { renderAudit(list); return; }
    if (isTraining(list)) { renderTraining(list); return; }
    if (!list.archived) ensureCurrentWeek(list.id);
    const reps = reportsOf(list.id);
    if (!week || !reps.find(r => r.weekStart === week)) week = reps[0] && reps[0].weekStart;
    const rep = reps.find(r => r.weekStart === week);
    history.replaceState({}, '', `reports.html?list=${list.id}&week=${week}`);
    const checks = rep ? Object.entries(rep.checks).filter(([no]) => branchByNo(no)) : [];
    const cnt = {ok: 0, fixed: 0, bad: 0, nc: 0, na: 0, empty: 0};
    const perItem = list.items.map(() => ({ok: 0, fixed: 0, bad: 0, nc: 0, na: 0}));
    const problems = [], auditors = {};
    checks.forEach(([no, c]) => {
      const bad = [];
      list.items.forEach((it, i) => { const k = statusKey(c.s[it.id]); if (k) { cnt[k]++; perItem[i][k]++; if (k === 'bad') bad.push(it); } else cnt.empty++; });
      if (bad.length) problems.push({b: branchByNo(no), c, bad});
      const a = c.auditor || L('الملف الأصلي', 'Original file'); auditors[a] = (auditors[a] || 0) + 1;
    });
    const totalMarks = cnt.ok + cnt.fixed + cnt.bad + cnt.nc + cnt.na;
    const pctOf = k => totalMarks ? (cnt[k] / totalMarks * 100) : 0;
    const done = checks.length;
    const pendingByCity = cities().map(c => ({c, list: BRANCHES.filter(b => b.cityEn === c.en && !(rep && rep.checks[b.no]))})).filter(x => x.list.length);
    const isFixed = list.kind === 'fixed';
    const lbl = {ok: isFixed ? t('okay') : L('نعم ✅', 'Yes ✅'), fixed: t('fixedLbl'), bad: isFixed ? t('notFixed') : L('لا ❌', 'No ❌'), nc: t('notChecked'), na: t('na')};
    if (!isFixed) Object.assign(lbl, toneLabels(list));
    const keys = isFixed ? ['ok', 'fixed', 'bad', 'nc', 'na'] : TONES.filter(k => surveyOptions(list).some(o => o.tone === k));

    $('#page').innerHTML = `
      <div class="seg no-print" id="listSeg">${lists.map(l => `<button type="button" data-id="${l.id}" class="${l.id === list.id ? 'on' : ''}">${esc(listName(l))}</button>`).join('')}</div>
      <div class="card">
        <div class="row spread wrap">
          <div><span class="badge ${listTone(list) === 'havan' ? 'havan' : 'teal'}">${ic(listIcon(list))} ${list.kind === 'fixed' ? t('fixed') : t('survey')}</span>
            <h2 style="font-size:20px;margin-top:6px">${esc(listName(list))}</h2></div>
          ${ring(done / TOTAL_BRANCHES * 100, 72)}
        </div>
        <label class="lbl" for="weekSel">${t('week')}</label>
        <select class="input" id="weekSel">${reps.map(r => `<option value="${r.weekStart}" ${r.weekStart === week ? 'selected' : ''}>${esc(weekLabel(r.weekStart))}${r.weekStart === currentWeekStart() ? ' · ' + t('thisWeek') : ''}${r.seed ? ' · ' + L('الملف الأصلي', 'original file') : ''}</option>`).join('')}</select>
        <div class="row wrap no-print" style="margin-top:14px">
          <button class="btn primary" id="xlsBtn" type="button" ${rep ? '' : 'disabled'}>${ic('download')} ${t('exportExcel')}</button>
          <button class="btn dark" id="xlsAllBtn" type="button">${ic('download')} ${L('Excel لكل القوائم والموظفين', 'Excel: all lists & auditors')}</button>
          <button class="btn ghost" id="printBtn" type="button">${ic('printer')} ${t('print')}</button>
          <a class="btn ghost" href="dashboard.html?list=${list.id}">${ic('chart')} ${L('لوحة المقارنة', 'Compare weeks')}</a>
        </div>
        <p class="hint">${list.slug === 'beverage' ? L('ملف Excel بنفس قالب «All_Branches» الأصلي: الألوان، القوائم المنسدلة، المعادلات، والعمود D مخفي.', 'Excel in the original “All_Branches” template: colours, drop-downs, formulas, hidden column D.') : L('ملف Excel بنفس تنسيق قالب المشروبات مع أعمدة بنود هذه القائمة.', 'Excel in the beverage template style with this list’s item columns.')}</p>
        ${rep && rep.seed ? `<p class="hint">${ic('alert')} ${L(`تقرير مأخوذ من الملف الأصلي: التاريخ داخل الإكسل ${D('2026-11-01')} بينما اسم الملف يقول 14–20 نوفمبر 2026.`, 'From the original file: its date cell said 2026-11-01 while its name said 14–20 Nov 2026.')}</p>` : ''}
      </div>

      <div class="kpis">
        <div class="kpi"><b>${done}<small style="font-size:14px;color:var(--muted)">/${TOTAL_BRANCHES}</small></b><span>${L('فروع مُرسلة', 'Branches submitted')}</span></div>
        <div class="kpi"><b>${fmtNum(cnt.ok)}</b><span>${lbl.ok}</span></div>
        <div class="kpi red"><b>${fmtNum(cnt.bad)}</b><span>${lbl.bad}</span></div>
      </div>

      <div class="card">
        <h3>${L('توزيع الحالات', 'Status distribution')}</h3>
        <div class="stack-bar" style="margin-top:12px">${keys.map(k => `<i class="${k}" style="width:${pctOf(k)}%" title="${lbl[k]} ${cnt[k]}"></i>`).join('')}</div>
        <div class="legend">${keys.map(k => `<span><i class="${k}" style="background:var(--${k === 'ok' ? 'ok' : k === 'fixed' ? 'fx' : k === 'bad' ? 'bad' : k === 'nc' ? 'nc' : 'na'})"></i>${lbl[k]} <b>${cnt[k]}</b></span>`).join('')}</div>
      </div>

      ${sectionHead(L('حسب الفرع', 'By branch'), L('الفروع التي فُحصت فقط', 'Inspected branches only'))}
      <div class="card bb-filters no-print">
        <div class="row" style="gap:8px">
          <div class="grow"><label class="lbl" for="bbAud">${t('auditor')}</label><select class="input" id="bbAud"></select></div>
          <div class="grow"><label class="lbl" for="bbItem">${L('البند / المشروب', 'Item / drink')}</label><select class="input" id="bbItem"></select></div>
        </div>
        <div class="row spread wrap" style="margin-top:10px;gap:8px">
          <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="bbBad"> <span>${L('فقط البنود التي بها مشاكل', 'Only items with problems')}</span></label>
          <button class="btn sm ghost" id="bbOpen" type="button"></button>
        </div>
      </div>
      <p class="small muted" id="bbCount" style="margin:8px 4px"></p>
      <div class="rows" id="bbList"></div>

      ${sectionHead(L('المشاكل غير المُصلحة', 'Open (not fixed) problems'), problems.length ? L(`${problems.length} فرع يحتاج متابعة`, `${problems.length} branch(es) need follow-up`) : '')}
      <div class="rows">${problems.length ? problems.map(p => `<a class="item-row" href="entry.html?list=${list.id}&branch=${p.b.no}${week !== currentWeekStart() ? '&week=' + week : ''}">
          <span class="lead" style="background:var(--bad-bg);color:var(--bad)">${ic('alert')}</span>
          <div class="grow"><div class="title">${esc(bName(p.b))} <span class="small muted ltr">${esc(p.b.code)}</span></div>
          <div class="sub">${p.bad.map(it => esc(itemLabel(it))).join(' · ')}${p.c.remarks ? ' — «' + esc(p.c.remarks) + '»' : ''}</div></div>
          ${p.c.auditor ? `<span class="badge">${esc(p.c.auditor)}</span>` : ''}</a>`).join('')
        : `<div class="empty">${ic('check')}<b>${L('لا مشاكل غير مصلحة', 'No open problems')}</b></div>`}</div>

      ${sectionHead(L('الملخص حسب البند', 'Summary by item'))}
      <div class="table-wrap"><table><thead><tr><th>${L('البند', 'Item')}</th>${keys.map(k => `<th class="num">${lbl[k]}</th>`).join('')}</tr></thead><tbody>
        ${list.items.map((it, i) => `<tr><td>${esc(itemLabel(it))}</td>${keys.map(k => `<td class="num">${perItem[i][k] ? `<span class="pill ${k}">${perItem[i][k]}</span>` : '<span class="muted">0</span>'}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>

      ${sectionHead(L('التقدم حسب المنطقة', 'Progress by region'))}
      <div class="table-wrap"><table><thead><tr><th>${L('المنطقة', 'Region')}</th><th class="num">${t('submitted')}</th><th style="min-width:120px">${t('progress')}</th></tr></thead><tbody>
        ${cities().map(c => { const all = BRANCHES.filter(b => b.cityEn === c.en), d = all.filter(b => rep && rep.checks[b.no]).length;
          return `<tr><td>${esc(lang === 'ar' ? c.ar : c.en)}</td><td class="num">${d}/${all.length}</td><td><div class="bar"><i style="width:${d / all.length * 100}%"></i></div></td></tr>`; }).join('')}
      </tbody></table></div>

      ${sectionHead(L('الفاحصون', 'Auditors'))}
      <div class="rows">${Object.keys(auditors).length ? Object.entries(auditors).sort((a, b) => b[1] - a[1]).map(([a, n], i) => `<div class="item-row"><span class="lead ${i === 0 ? 'havan' : ''}">${i === 0 ? ic('star') : esc(initials(a))}</span><div class="grow"><div class="title">${esc(a)}</div></div><span class="badge teal">${n} ${t('branchesWord')}</span></div>`).join('') : `<div class="empty">${ic('users')}<b>—</b></div>`}</div>

      ${sectionHead(L('فروع لم تُدخل', 'Pending branches'), `${TOTAL_BRANCHES - done} ${t('branchesWord')}`)}
      <div class="rows">${pendingByCity.map(x => `<details class="card flat"><summary class="row spread" style="cursor:pointer"><b>${esc(lang === 'ar' ? x.c.ar : x.c.en)}</b><span class="badge">${x.list.length}</span></summary>
        <div class="small muted" style="margin-top:8px">${x.list.map(b => `<a href="entry.html?list=${list.id}&branch=${b.no}${week !== currentWeekStart() ? '&week=' + week : ''}" style="text-decoration:underline">${esc(bName(b))}</a>`).join(' · ')}</div></details>`).join('') || `<div class="empty">${ic('check')}<b>${L('كل الفروع أُدخلت 🎉', 'All branches submitted 🎉')}</b></div>`}</div>`;

    $$('#listSeg button').forEach(b => b.addEventListener('click', () => { listId = +b.dataset.id; week = null; bf.item = ''; render(); }));
    $('#weekSel').addEventListener('change', e => { week = e.target.value; render(); });
    byBranch(list, checks, lbl);
    $('#printBtn').addEventListener('click', () => window.print());
    $('#xlsAllBtn').addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { await exportAll(week); toast(L('تم تنزيل ملف كل القوائم', 'All-lists Excel downloaded')); }
      catch (err) { console.error(err); toast(L('تعذّر تحميل مكتبة Excel — تحقق من الاتصال.', 'Could not load the Excel library — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old;
    });
    $('#xlsBtn').addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = L('جارٍ التجهيز…', 'Preparing…');
      try { await exportReport(list, rep); toast(L('تم تنزيل ملف Excel', 'Excel file downloaded')); }
      catch (err) { console.error(err); toast(L('تعذّر تحميل مكتبة Excel — تحقق من الاتصال.', 'Could not load the Excel library — check your connection.'), 'error'); }
      btn.disabled = false; btn.innerHTML = old;
    });
    const on = $('#listSeg .on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'});
  }
  render();
});
