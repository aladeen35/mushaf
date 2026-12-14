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

  /* ---------- recipes (RECIPES_2026.xlsx): category chips, search, size switch, one card per recipe ---------- */
  let rcat = 'all', rq = '';
  const rec = $('#tabRecipes');
  rec.innerHTML = `
    <div class="card recipe-hero">
      <div class="row spread"><div><span class="badge teal">${L('دليل الوصفات 2026', 'Recipes guide 2026')}</span>
        <h2 style="margin-top:8px">${L('وصفات هاف مليون', 'Half Million recipes')}</h2>
        <p class="small muted">${L('الكميات، كود الكوب، وقت التحضير — كما في ملف الوصفات المعتمد.', 'Quantities, cup code and preparation time — as in the approved recipes file.')}</p></div>
        <span class="recipe-big">☕</span></div>
    </div>
    <div class="search-box">${ic('search')}<input class="input" id="rq" type="search" placeholder="${L('ابحث باسم المشروب أو المكوّن أو الكود…', 'Search by drink, ingredient or code…')}"></div>
    <div class="seg" id="rseg"><button class="on" data-c="all" type="button">${t('all')} ${RECIPES.length}</button>${RECIPE_CATS.map(c => `<button data-c="${c.id}" type="button">${c.icon} ${esc(lang === 'ar' ? c.ar : c.en)} ${RECIPES.filter(r => r.cat === c.id).length}</button>`).join('')}</div>
    <p class="small muted" id="rcount"></p>
    <div id="recipes"></div>`;
  const hit = r => !rq || [r.n, r.ar, r.code, ...r.rows.map(x => x[0]), ...(r.notes || [])].some(v => v && String(v).toLowerCase().includes(rq));
  const card = r => {
    const multi = r.sizes.length > 1;
    return `<article class="recipe">
      <div class="recipe-head">
        <div class="grow"><h3 class="ltr">${esc(r.n)}</h3>${lang === 'ar' && r.ar ? `<div class="small muted">${esc(r.ar)}</div>` : ''}</div>
        ${r.code ? `<span class="cup-code" title="${L('كود الكوب', 'Cup code')}"><small>${L('كود', 'Code')}</small>${esc(r.code)}</span>` : ''}
      </div>
      <div class="recipe-tbl ltr" style="--cols:${r.sizes.length}">
        ${multi || !/^(Batch|Portion|Bottle|Box|—)$/.test(r.sizes[0]) ? `<div class="rt-h"><span></span>${r.sizes.map(z => `<b>${esc(z)}</b>`).join('')}</div>` : ''}
        ${r.rows.map(x => `<div class="rt-r"><span>${esc(x[0])}</span>${x.slice(1).map(v => `<b>${esc(String(v))}</b>`).join('')}</div>`).join('')}
      </div>
      ${r.serve ? `<details class="recipe-more"><summary>${L('معيار التقديم (الكارتون)', 'Serving standard (carry bag)')}</summary><div class="recipe-tbl ltr" style="--cols:1">${r.serve.map(x => `<div class="rt-r"><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div></details>` : ''}
      ${(r.notes || []).length ? `<ul class="recipe-notes ltr">${r.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.time ? `<div class="recipe-time">${ic('clock')} ${L('متوسط وقت التحضير', 'Avg preparation time')}: <b class="ltr">${esc(r.time)}</b></div>` : ''}
    </article>`;
  };
  function drawRecipes() {
    const arr = RECIPES.filter(r => (rcat === 'all' || r.cat === rcat) && hit(r));
    $('#rcount').textContent = `${arr.length} / ${RECIPES.length}`;
    $('#recipes').innerHTML = arr.length ? RECIPE_CATS.filter(c => arr.some(r => r.cat === c.id)).map(c => `
      <h3 class="recipe-cat">${c.icon} ${esc(lang === 'ar' ? c.ar : c.en)}</h3>
      <div class="recipe-grid">${arr.filter(r => r.cat === c.id).map(card).join('')}</div>`).join('')
      : `<div class="empty">${ic('search')}<b>${t('noResults')}</b></div>`;
  }
  $('#rq').addEventListener('input', e => { rq = e.target.value.trim().toLowerCase(); drawRecipes(); });
  $$('#rseg button').forEach(b => b.addEventListener('click', () => { rcat = b.dataset.c; $$('#rseg button').forEach(x => x.classList.toggle('on', x === b)); drawRecipes(); }));
  drawRecipes();
  $$('.learn-tabs button').forEach(b => b.addEventListener('click', () => {
    const tb = b.dataset.tab; $$('.learn-tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#tabRecipes').hidden = tb !== 'recipes'; $('#tabIssues').hidden = tb !== 'issues';
    history.replaceState({}, '', tb === 'recipes' ? 'review.html?tab=recipes' : 'review.html');
  }));
});
