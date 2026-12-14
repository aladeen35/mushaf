/* review.html — 56 quality-audit issues (bilingual) with search + level filter, plus quiz */
hafmBoot(function () {
  renderShell({active: 'review', title: t('review'), sub: L('مخالفات تدقيق الجودة — تدريب ومراجعة', 'Quality-audit issues — training & review')});
  const n = lvl => AUDIT_ISSUES.filter(i => i.levelEn === lvl).length;
  let level = 'all', q = '';
  const tab0 = qs('tab') === 'recipes' ? 'recipes' : 'issues';
  $('#page').innerHTML = `
    <div class="learn-tabs" role="tablist">
      <button type="button" role="tab" data-tab="issues" class="${tab0 === 'issues' ? 'on' : ''}">${ic('book')} ${L('المخالفات والاختبار', 'Issues & quiz')}</button>
      <button type="button" role="tab" data-tab="recipes" class="${tab0 === 'recipes' ? 'on' : ''}">☕ ${L('الوصفات', 'Recipes')} <span class="badge">${RECIPES.length}</span></button>
    </div>
    <div id="tabRecipes" ${tab0 === 'recipes' ? '' : 'hidden'}></div>
    <div id="tabIssues" ${tab0 === 'issues' ? '' : 'hidden'}>
    ${dailyCardHTML()}
    <div class="card" id="quiz"></div>
    ${sectionHead(L('دليل المخالفات', 'Issue guide'), L('56 مخالفة من دليل إدارة ضمان الجودة — مبسطة وباللغتين.', '56 issues from the Quality Assurance guide — simplified, bilingual.'))}
    <div class="search-box">${ic('search')}<input class="input" id="q" type="search" placeholder="${L('ابحث بالعنوان أو الكود أو الوصف…', 'Search by title, code or description…')}"></div>
    <div class="seg" id="seg">
      <button class="on" data-l="all" type="button">${t('all')} ${AUDIT_ISSUES.length}</button>
      <button data-l="Critical" type="button">🔴 ${t('critical')} ${n('Critical')}</button>
      <button data-l="Major" type="button">🟡 ${t('major')} ${n('Major')}</button>
      <button data-l="Minor" type="button">🟢 ${t('minor')} ${n('Minor')}</button>
    </div>
    <p class="small muted" id="count"></p>
    <div class="stack" id="issues"></div>
    </div>`;
  renderQuiz($('#quiz'));
  function draw() {
    const arr = AUDIT_ISSUES.filter(i => (level === 'all' || i.levelEn === level) && (!q
      || [i.code, i.titleEn, i.titleAr, i.descEn, i.descAr, i.exampleEn, i.exampleAr].some(x => x && String(x).toLowerCase().includes(q))));
    $('#count').textContent = `${arr.length} / ${AUDIT_ISSUES.length}`;
    $('#issues').innerHTML = arr.map(i => {
      const other = lang === 'ar' ? i.titleEn : i.titleAr;
      return `<article class="issue">
        <div class="top"><span class="code ltr">${esc(i.code)}</span><span class="level ${i.levelEn}">${levelName(i.levelEn)}</span></div>
        <h3>${esc(issueTitle(i))}</h3>${other ? `<div class="alt">${esc(other)}</div>` : ''}
        ${i.descEn ? `<p style="margin-top:8px">${esc(issueDesc(i))}</p>
          <details><summary>${ic('sparkle')} ${t('example')} · ${L('الإنجليزية', 'Arabic')}</summary>
            <div class="ex">💡 ${esc(issueExample(i))}</div>
            <p class="small muted" style="margin-top:8px">${esc(lang === 'ar' ? i.descEn : i.descAr)}</p>
            <p class="small muted">${esc(lang === 'ar' ? i.exampleEn : i.exampleAr)}</p></details>`
        : `<p class="small muted" style="margin-top:8px">${L('عنوان فقط في الدليل الأصلي — تُعرض دون شرح مخترع.', 'Title only in the original guide — shown without an invented description.')}</p>
          ${i.details && i.details.length > 2 ? `<details><summary>${L('نص الشريحة', 'Slide text')}</summary><div class="ex small">${i.details.slice(2).map(esc).join(' · ')}</div></details>` : ''}`}
      </article>`;
    }).join('') || `<div class="empty">${ic('search')}<b>${t('noResults')}</b></div>`;
  }
  $('#q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
  $$('#seg button').forEach(b => b.addEventListener('click', () => { level = b.dataset.l; $$('#seg button').forEach(x => x.classList.toggle('on', x === b)); draw(); }));
  draw();

  /* ---------- recipes (RECIPES_2026.xlsx) — styled like the ordering app: category circles → product grid → recipe card ---------- */
  let rcat = null, rq = '';
  const rec = $('#tabRecipes');
  const catName = c => (lang === 'ar' ? c.ar : c.en);
  const rName = r => (lang === 'ar' ? r.ar || r.n : r.n);
  const tile = r => `<button type="button" class="rp" data-r="${RECIPES.indexOf(r)}">
      <span class="rp-art">${recipeArt(r)}${r.code ? `<span class="rp-code ltr">${esc(r.code)}</span>` : ''}</span>
      <b>${esc(rName(r))}</b>${lang === 'ar' ? `<small class="ltr">${esc(r.n)}</small>` : ''}</button>`;
  function drawRecipes() {
    const list = rq ? RECIPES.filter(r => [r.n, r.ar, r.code, ...r.rows.map(x => x[0])].some(v => v && String(v).toLowerCase().includes(rq))) : null;
    let body;
    if (list) {
      body = `<p class="small muted" style="margin:6px 4px">${list.length} ${L('نتيجة', 'result(s)')}</p>
        <div class="rp-grid">${list.map(tile).join('')}</div>${list.length ? '' : `<div class="empty">${ic('search')}<b>${t('noResults')}</b></div>`}`;
    } else if (!rcat) {
      body = `<div class="rc-grid">${RECIPE_CATS.map(c => `<button type="button" class="rc" data-cat="${c.id}">
        <span class="rc-circle">${recipeCatArt(c.id)}</span><b>${esc(catName(c))}</b><small>${RECIPES.filter(r => r.cat === c.id).length} ${L('صنف', 'items')}</small></button>`).join('')}</div>`;
    } else {
      const c = RECIPE_CATS.find(x => x.id === rcat);
      body = `<div class="rc-tabs" id="rcTabs">${RECIPE_CATS.map(x => `<button type="button" data-cat="${x.id}" class="${x.id === rcat ? 'on' : ''}"><span class="rc-mini">${recipeArt(RECIPES.find(r => r.cat === x.id))}</span>${esc(catName(x))}</button>`).join('')}</div>
        <div class="rc-title"><h2>${esc(catName(c))}</h2><i></i></div>
        <div class="rp-grid">${RECIPES.filter(r => r.cat === rcat).map(tile).join('')}</div>`;
    }
    rec.innerHTML = `
      <div class="rc-top">
        ${rcat && !rq ? `<button type="button" class="icon-btn" id="rcBack" aria-label="${t('back')}">${ic('back', 'flip-ltr')}</button>` : ''}
        <div class="search-box grow" style="margin:0">${ic('search')}<input class="input" id="rq" type="search" value="${esc(rq)}" placeholder="${L('ابحث عن مشروب أو مكوّن أو كود…', 'Search a drink, ingredient or code…')}"></div>
      </div>
      ${!rcat && !rq ? `<p class="small muted" style="margin:10px 4px 4px">${L('وصفات هاف مليون 2026 — المس الصنف لعرض الكميات.', 'Half Million recipes 2026 — tap an item to see the quantities.')}</p>` : ''}
      ${body}`;
    const q = $('#rq'); q.addEventListener('input', e => { rq = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; drawRecipes(); const n = $('#rq'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} });
    $$('[data-cat]', rec).forEach(b => b.addEventListener('click', () => { rcat = b.dataset.cat; drawRecipes(); if (b.classList.contains('rc')) window.scrollTo(0, 0); }));
    if ($('#rcBack')) $('#rcBack').addEventListener('click', () => { rcat = null; drawRecipes(); });
    $$('[data-r]', rec).forEach(b => b.addEventListener('click', () => openRecipe(RECIPES[+b.dataset.r])));
    const on = $('#rcTabs .on'); if (on) on.scrollIntoView({inline: 'center', block: 'nearest'});
  }
  /* one recipe: big picture, the size switch, one clear line per ingredient */
  function openRecipe(r) {
    let z = 0;
    const plain = /^(Batch|Portion|Bottle|Box|—)$/.test(r.sizes[0]) && r.sizes.length === 1;
    sheet(`<div class="row spread"><span></span><button class="icon-btn" data-close type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
      <div class="rd-hero"><span class="rd-art">${recipeArt(r)}</span>
        <h2>${esc(rName(r))}</h2>${lang === 'ar' ? `<div class="muted ltr">${esc(r.n)}</div>` : ''}
        <div class="rd-chips">${r.code ? `<span class="rd-chip teal">${L('كود الكوب', 'Cup code')} <b class="ltr">${esc(r.code)}</b></span>` : ''}${r.time ? `<span class="rd-chip">${ic('clock')} <b class="ltr">${esc(r.time)}</b></span>` : ''}</div></div>
      ${plain ? '' : `<div class="rd-sizes" role="tablist">${r.sizes.map((x, k) => `<button type="button" data-z="${k}" class="${k ? '' : 'on'} ltr">${esc(x)}</button>`).join('')}</div>`}
      <div class="rd-list ltr" id="rdList"></div>
      ${(r.notes || []).length ? `<div class="rd-notes ltr">${r.notes.map(x => `<span>${ic('alert')} ${esc(x)}</span>`).join('')}</div>` : ''}
      ${r.serve ? `<h3 style="margin:16px 2px 8px">${L('معيار التقديم', 'Serving standard')}</h3><div class="rd-list ltr">${r.serve.map(x => `<div class="rd-row"><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>` : ''}`,
    root => {
      const draw = () => { $('#rdList', root).innerHTML = r.rows.map(x => `<div class="rd-row"><span>${esc(x[0])}</span><b>${esc(String(x[1 + z] != null ? x[1 + z] : x[1]))}</b></div>`).join(''); };
      $$('[data-z]', root).forEach(b => b.addEventListener('click', () => { z = +b.dataset.z; $$('[data-z]', root).forEach(x => x.classList.toggle('on', x === b)); draw(); }));
      draw();
    });
  }
  drawRecipes();
  $$('.learn-tabs button').forEach(b => b.addEventListener('click', () => {
    const tb = b.dataset.tab; $$('.learn-tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#tabRecipes').hidden = tb !== 'recipes'; $('#tabIssues').hidden = tb !== 'issues';
    history.replaceState({}, '', tb === 'recipes' ? 'review.html?tab=recipes' : 'review.html');
  }));
});
