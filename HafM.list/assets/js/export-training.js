/* Training Efficiency → Excel, in the layout of "Training_Efficiency_Audit_May_2026.xlsx":
   per department a table SN · Area · Allocated Score · Inspections score · Training Gap · Negligence · Deviation Remarks,
   with SUM and % rows (live formulas), then Total Score / Training Gap / Negligence for the visit. */
'use strict';
const TX = {dark: 'FF3B3B3B', teal: 'FF84C5B2', tealL: 'FFE3F3EE', havan: 'FFD4B38B', cream: 'FFFEF9EE', red: 'FFFFC7CE', redT: 'FF9C0006', amber: 'FFFFEB9C', amberT: 'FF9C5700'};
function trainingSheet(ws, list, b, c, weekStart) {
  const s = c.s || {}, br = b ? `${b.code ? b.code + ' – ' : ''}${b.name}` : '';
  ws.columns = [{width: 3}, {width: 6}, {width: 46}, {width: 12}, {width: 12}, {width: 12}, {width: 12}, {width: 60}];
  ws.views = [{showGridLines: false}];
  const cell = (r, col, v, o) => { const x = ws.getCell(r, col); x.value = v; if (o) Object.assign(x, o); return x; };
  const head = (r, col, v) => cell(r, col, v, {font: XL.font({bold: true, color: {argb: 'FFFFFFFF'}}), fill: XL.fill(TX.dark), border: XL.border, alignment: {horizontal: 'center', vertical: 'middle', wrapText: true}});
  ws.mergeCells('B1:H1'); cell(1, 2, 'TRAINING EFFICIENCY AUDIT', {font: XL.font({size: 16, bold: true, color: {argb: 'FFFFFFFF'}}), fill: XL.fill(TX.dark), alignment: {horizontal: 'center', vertical: 'middle'}}); ws.getRow(1).height = 30;
  const info = [['Branch', br], ['Date', `${(s.hdr && s.hdr.date) || weekStart}${s.hdr && s.hdr.time ? '  ' + s.hdr.time : ''}`], ['Auditor', c.auditor || ''], ['Week', `W${weekInfo(weekStart).no} (${weekStart} → ${fmtDate(addDays(parseDate(weekStart), 6))})`]];
  info.forEach(([k, v], i) => { cell(3 + i, 2, k, {font: XL.font({bold: true}), fill: XL.fill(TX.cream), border: XL.border}); ws.mergeCells(3 + i, 3, 3 + i, 8); cell(3 + i, 3, v, {border: XL.border}); });
  let r = 8; const totals = [];
  TRAINING_DEPTS.filter(d => (s.d || []).includes(d.id)).forEach(d => {
    const e = (s.emp || {})[d.id] || {};
    ['SN', d.en, 'Allocated Score', 'Inspections score', 'Training Gap', 'Negligence', 'Deviation Remarks'].forEach((h, i) => head(r, 2 + i, h));
    ws.getRow(r).height = 30; r++;
    ws.mergeCells(r, 2, r, 8); cell(r, 2, `${d.en} ID #: ${e.id || '—'}     ·     Name: ${e.name || '—'}`, {font: XL.font({italic: true}), fill: XL.fill(TX.tealL), border: XL.border}); r++;
    const first = r;
    d.areas.forEach((a, i) => {
      const x = (s.a || {})[a.id] || {}, done = x.kg && x.ng;
      const vals = [i + 1, a.en, done ? TRAIN_PTS : 0, done && x.kg === 'no' && x.ng === 'no' ? TRAIN_PTS : 0, x.kg === 'yes' ? TRAIN_PTS : 0, x.ng === 'yes' ? TRAIN_PTS : 0,
        (x.c || '') + (done ? '' : (x.c ? ' ' : '') + '(not answered)')];
      vals.forEach((v, j) => {
        const k = cell(r, 2 + j, v, {border: XL.border, alignment: {horizontal: j === 1 || j === 6 ? 'left' : 'center', vertical: 'middle', wrapText: true}});
        if (j === 4 && v) { k.fill = XL.fill(TX.amber); k.font = XL.font({bold: true, color: {argb: TX.amberT}}); }
        if (j === 5 && v) { k.fill = XL.fill(TX.red); k.font = XL.font({bold: true, color: {argb: TX.redT}}); }
      });
      r++;
    });
    const last = r - 1, sumR = r;
    cell(r, 3, `Total – ${d.en}`, {font: XL.font({bold: true}), border: XL.border, fill: XL.fill(TX.cream)});
    ['D', 'E', 'F', 'G'].forEach(col => cell(r, ' ABCDEFGH'.indexOf(col), {formula: `SUM(${col}${first}:${col}${last})`}, {font: XL.font({bold: true}), border: XL.border, fill: XL.fill(TX.cream), alignment: {horizontal: 'center'}}));
    r++;
    cell(r, 3, '%', {font: XL.font({bold: true}), border: XL.border});
    ['E', 'F', 'G'].forEach(col => cell(r, ' ABCDEFGH'.indexOf(col), {formula: `IF(D${sumR}=0,0,${col}${sumR}/D${sumR})`}, {numFmt: '0%', font: XL.font({bold: true}), border: XL.border, alignment: {horizontal: 'center'}}));
    totals.push(sumR); r += 2;
  });
  if (totals.length) {
    const sum = col => totals.map(x => col + x).join(',');
    ['', 'Total Score', 'Training Gap', 'Negligence', `Result (pass ≥ ${TRAIN_PASS}%)`].forEach((h, i) => { if (h) head(r, 3 + i, h); });
    cell(r + 1, 3, 'All departments', {font: XL.font({bold: true}), border: XL.border});
    cell(r + 1, 4, {formula: `IF(SUM(${sum('D')})=0,0,SUM(${sum('E')})/SUM(${sum('D')}))`}, {numFmt: '0%', font: XL.font({bold: true, size: 13}), fill: XL.fill(TX.tealL), border: XL.border, alignment: {horizontal: 'center'}});
    cell(r + 1, 5, {formula: `IF(SUM(${sum('D')})=0,0,SUM(${sum('F')})/SUM(${sum('D')}))`}, {numFmt: '0%', font: XL.font({bold: true, size: 13}), fill: XL.fill(TX.amber), border: XL.border, alignment: {horizontal: 'center'}});
    cell(r + 1, 6, {formula: `IF(SUM(${sum('D')})=0,0,SUM(${sum('G')})/SUM(${sum('D')}))`}, {numFmt: '0%', font: XL.font({bold: true, size: 13}), fill: XL.fill(TX.red), border: XL.border, alignment: {horizontal: 'center'}});
    const ok = trainPassed(trainScore(c.s).pct);
    cell(r + 1, 7, {formula: `IF(SUM(${sum('D')})=0,"",IF(D${r + 1}>=${TRAIN_PASS / 100},"PASSED","FAILED"))`}, {font: XL.font({bold: true, size: 13}), fill: XL.fill(ok ? TX.tealL : TX.red), border: XL.border, alignment: {horizontal: 'center'}});
    r += 3;
  }
  if (c.remarks) { cell(r, 2, 'Remarks', {font: XL.font({bold: true})}); ws.mergeCells(r, 3, r, 8); cell(r, 3, c.remarks, {alignment: {wrapText: true}}); }
  ws.pageSetup = {orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0};
}
async function downloadTraining(list, b, c, weekStart) {
  await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  trainingSheet(wb.addWorksheet((b.code || 'Branch').replace(/[\\/?*\[\]:]/g, ' ').slice(0, 28)), list, b, c, weekStart);
  const day = ((c.s && c.s.hdr && c.s.hdr.date) || weekStart).split('-').reverse().join('-');
  await downloadWorkbook(wb, `Training Efficiency - ${b.name.replace(/[\\/:*?"<>|]/g, ' ')} ${day}.xlsx`);
}
/* the whole week: one summary sheet + one sheet per branch */
async function downloadTrainingWeek(list, rep) {
  await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  exportTrainingSheet(list, rep, wb, 'Summary');
  const used = new Set(['Summary']);
  Object.entries(rep.checks).forEach(([no, c]) => {
    const b = branchByNo(no); if (!b) return;
    let n = (b.code || b.name).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 28), k = 2; while (used.has(n)) n = n.slice(0, 26) + ' ' + k++; used.add(n);
    trainingSheet(wb.addWorksheet(n), list, b, c, rep.weekStart);
  });
  await downloadWorkbook(wb, `Training_Efficiency_W${weekInfo(rep.weekStart).no}_${rep.weekStart}.xlsx`);
}
/* summary: one row per branch × department (also used inside the all-lists workbook) */
function exportTrainingSheet(list, rep, wb, name) {
  const ws = wb.addWorksheet(name);
  ws.columns = [{width: 10}, {width: 30}, {width: 16}, {width: 26}, {width: 14}, {width: 22}, {width: 12}, {width: 12}, {width: 12}, {width: 12}, {width: 20}, {width: 10}, {width: 12}];
  ws.mergeCells(1, 1, 1, 13);
  const t1 = ws.getCell('A1'); t1.value = `TRAINING EFFICIENCY – WEEK ${weekInfo(rep.weekStart).no} (${rep.weekStart})`;
  t1.font = XL.font({size: 14, bold: true, color: {argb: 'FFFFFFFF'}}); t1.fill = XL.fill(TX.dark); t1.alignment = {horizontal: 'center', vertical: 'middle'}; ws.getRow(1).height = 28;
  const H = ['Code', 'Branch', 'City', 'Department', 'Employee ID', 'Employee name', 'Allocated', 'Score', 'Training Gap', 'Negligence', 'Auditor', 'Score %', `Result (≥${TRAIN_PASS}%)`];
  H.forEach((h, i) => { const c = ws.getCell(3, i + 1); c.value = h; c.font = XL.font({bold: true, color: {argb: 'FFFFFFFF'}}); c.fill = XL.fill(TX.dark); c.border = XL.border; c.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true}; });
  let r = 4;
  Object.entries(rep.checks).forEach(([no, c]) => {
    const b = branchByNo(no); if (!b || !c.s) return;
    TRAINING_DEPTS.filter(d => (c.s.d || []).includes(d.id)).forEach(d => {
      const sc = trainScore(c.s, d.id), e = (c.s.emp || {})[d.id] || {};
      [b.code, b.name, b.cityEn, d.en, e.id || '', e.name || '', sc.alloc, sc.ok, sc.gap, sc.neg, c.auditor || ''].forEach((v, j) => {
        const x = ws.getCell(r, j + 1); x.value = v; x.border = XL.border; if (j >= 6 && j <= 9) x.alignment = {horizontal: 'center'};
        if (j === 8 && v) x.fill = XL.fill(TX.amber); if (j === 9 && v) x.fill = XL.fill(TX.red);
      });
      const p = ws.getCell(r, 12); p.value = {formula: `IF(G${r}=0,"",H${r}/G${r})`}; p.numFmt = '0%'; p.border = XL.border; p.alignment = {horizontal: 'center'};
      const q = ws.getCell(r, 13); q.value = {formula: `IF(G${r}=0,"",IF(H${r}/G${r}>=${TRAIN_PASS / 100},"PASSED","FAILED"))`}; q.border = XL.border; q.alignment = {horizontal: 'center'}; q.font = XL.font({bold: true});
      if (sc.alloc) q.fill = XL.fill(trainPassed(sc.pct) ? TX.tealL : TX.red);
      r++;
    });
  });
  if (r > 4) {
    ws.getCell(r, 6).value = 'Total'; ws.getCell(r, 6).font = XL.font({bold: true});
    ['G', 'H', 'I', 'J'].forEach(col => { const x = ws.getCell(`${col}${r}`); x.value = {formula: `SUM(${col}4:${col}${r - 1})`}; x.font = XL.font({bold: true}); x.border = XL.border; x.alignment = {horizontal: 'center'}; });
    ws.getCell(r + 1, 6).value = '%'; ws.getCell(r + 1, 6).font = XL.font({bold: true});
    ['H', 'I', 'J'].forEach(col => { const x = ws.getCell(`${col}${r + 1}`); x.value = {formula: `IF(G${r}=0,0,${col}${r}/G${r})`}; x.numFmt = '0%'; x.font = XL.font({bold: true}); x.alignment = {horizontal: 'center'}; });
  }
  ws.views = [{state: 'frozen', ySplit: 3}];
  ws.autoFilter = {from: 'A3', to: 'M3'};
}
