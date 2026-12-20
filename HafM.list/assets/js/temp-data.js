/* Drip Coffee holding-temperature test (Fetco machine) — built-in list 7, kind 'temp'. From Drip_coffee_temp_test.xlsx.
   One check per branch: machine serial no., holding temperature °C, remarks (machine location), optional photo of the reading.
   Result: temperature ≥ list.holdMin (default 85 °C) → Pass, below → Fail (red).
   Entry statuses: {hdr: {date, time}, serial, t (number), loc, ph: [{id,w,h}]} */
const TEMP_MIN_DEFAULT = 85;
const tempMin = l => { const v = l && +l.holdMin; return v > 0 && v < 150 ? v : TEMP_MIN_DEFAULT; };
const tempVal = c => { const v = c && c.s && c.s.t; return v === '' || v == null || isNaN(+v) ? null : +v; };
const tempResult = (l, c) => { const v = tempVal(c); return v == null ? null : v >= tempMin(l) ? 'pass' : 'fail'; };
const tempIssues = (l, c) => (tempResult(l, c) === 'fail' ? 1 : 0);
/* the last serial / location saved for a branch (any week) — offered again next time */
function tempLastFor(listId, no) {
  const reps = state.reports.filter(r => r.checklistId === listId && r.checks[no]).sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  const c = reps[0] && reps[0].checks[no];
  return c && c.s ? {serial: c.s.serial || '', loc: c.s.loc || ''} : {serial: '', loc: ''};
}
function tempStats(list, rep) {
  const rows = BRANCHES.map(b => ({b, c: rep && rep.checks[b.no]})).map(x => Object.assign(x, {v: tempVal(x.c), res: tempResult(list, x.c)}));
  const vals = rows.filter(x => x.v != null).map(x => x.v);
  return {rows, total: rows.length, checked: vals.length, pass: rows.filter(x => x.res === 'pass').length, fail: rows.filter(x => x.res === 'fail').length,
    avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, max: vals.length ? Math.max(...vals) : null, min: vals.length ? Math.min(...vals) : null};
}

/* Excel in the layout of Drip_coffee_temp_test.xlsx: Summary · Branch Check (grouped by area manager) · Settings — live formulas */
function tempSheets(list, rep, wb, prefix) {
  const P = prefix || '';
  const RED = 'FFFFC7CE', REDT = 'FF9C0006', GREEN = 'FFE3F3EE', GREENT = 'FF1F7A4D', GREY = 'FFF2F2F2', DARK = 'FF3B3B3B', HAVAN = 'FFD4B38B';
  const day = (rep && rep.weekStart) || currentWeekStart();
  // sheets in the file's order: Summary · Branch Check · Settings
  const smName = (P + 'Summary').slice(0, 31), bcName = (P + 'Branch Check').slice(0, 31);
  const sm = wb.addWorksheet(smName), bc = wb.addWorksheet(bcName), st = wb.addWorksheet((P + 'Settings').slice(0, 31));
  // Settings
  st.columns = [{width: 3}, {width: 36}, {width: 14}, {width: 52}];
  st.getCell('B2').value = 'Temperature Limits – Fetco Drip Coffee Machine'; st.getCell('B2').font = XL.font({bold: true, size: 14});
  ['Item', 'Value', 'Note'].forEach((h, i) => { const c = st.getCell(4, 2 + i); c.value = h; c.font = XL.font({bold: true, color: {argb: 'FFFFFFFF'}}); c.fill = XL.fill(DARK); c.border = XL.border; });
  st.getCell('B5').value = 'Minimum holding temperature °C'; st.getCell('C5').value = tempMin(list); st.getCell('D5').value = 'Below this value: cell turns red and result is Fail';
  st.getCell('B6').value = 'Check date (week start)'; st.getCell('C6').value = new Date(day + 'T00:00:00Z'); st.getCell('C6').numFmt = 'yyyy-mm-dd';
  ['C5', 'C6'].forEach(a => { st.getCell(a).fill = XL.fill('FFDDEBF7'); st.getCell(a).border = XL.border; });
  ['B5', 'B6', 'D5', 'D6'].forEach(a => { st.getCell(a).border = XL.border; });
  st.getCell('B8').value = 'Blue cells are editable inputs; results on the Branch Check sheet update automatically.'; st.getCell('B8').font = XL.font({italic: true});
  const S = `'${(P + 'Settings').slice(0, 31)}'`, MIN = `${S}!$C$5`;
  // Branch Check
  bc.columns = [{width: 7}, {width: 32}, {width: 22}, {width: 16}, {width: 14}, {width: 34}, {width: 18}];
  bc.mergeCells(1, 1, 1, 7);
  bc.getCell('A1').value = `Quality Check – Drip Coffee Holding Temperature (Fetco Machine) – ${BRANCHES.length} Branches`;
  bc.getCell('A1').font = XL.font({bold: true, size: 14, color: {argb: 'FFFFFFFF'}}); bc.getCell('A1').fill = XL.fill(DARK); bc.getRow(1).height = 26;
  bc.mergeCells(2, 1, 2, 7);
  bc.getCell('A2').value = {formula: `"Check date: "&TEXT(${S}!$C$6,"yyyy-mm-dd")&"   |   Minimum holding temp: "&TEXT(${MIN},"0.0")&" °C (below = red / Fail)"`};
  ['No.', 'Branch Name', 'Machine Serial No.', 'Holding Temp °C', 'Final Result', 'Remarks (Machine Location)', 'Auditor'].forEach((h, i) => {
    const c = bc.getCell(4, i + 1); c.value = h; c.font = XL.font({bold: true, color: {argb: 'FFFFFFFF'}}); c.fill = XL.fill(DARK); c.border = XL.border; c.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true}; });
  let r = 5, n = 0; const first = r;
  const groups = {}; BRANCHES.forEach(b => { (groups[b.manager || '—'] = groups[b.manager || '—'] || []).push(b); });
  Object.entries(groups).forEach(([mgr, bs]) => {
    bc.mergeCells(r, 1, r, 7); const g = bc.getCell(r, 1); g.value = `Area Manager: ${mgr}`; g.font = XL.font({bold: true}); g.fill = XL.fill(HAVAN); r++;
    bs.forEach(b => {
      const c = rep && rep.checks[b.no], s = (c && c.s) || {}, v = tempVal(c);
      n++;
      [n, b.name + (b.code ? ` (${b.code})` : ''), s.serial || '', v == null ? null : v, null, s.loc || '', (c && c.auditor) || ''].forEach((val, i) => {
        const cell = bc.getCell(r, i + 1); if (val !== null) cell.value = val; cell.border = XL.border;
        if (i === 0 || i === 3 || i === 4) cell.alignment = {horizontal: 'center'};
      });
      bc.getCell(r, 4).numFmt = '0.0';
      bc.getCell(r, 5).value = {formula: `IF(D${r}="","Not Checked",IF(D${r}>=${MIN},"Pass","Fail"))`};
      const res = tempResult(list, c);
      if (res === 'fail') { bc.getCell(r, 4).fill = XL.fill(RED); bc.getCell(r, 4).font = XL.font({bold: true, color: {argb: REDT}}); bc.getCell(r, 5).fill = XL.fill(RED); bc.getCell(r, 5).font = XL.font({bold: true, color: {argb: REDT}}); }
      else if (res === 'pass') { bc.getCell(r, 5).fill = XL.fill(GREEN); bc.getCell(r, 5).font = XL.font({bold: true, color: {argb: GREENT}}); }
      else bc.getCell(r, 5).fill = XL.fill(GREY);
      r++;
    });
  });
  const last = r - 1;
  bc.views = [{state: 'frozen', ySplit: 4}];
  // Summary
  sm.columns = [{width: 3}, {width: 30}, {width: 16}, {width: 3}, {width: 22}, {width: 12}];
  sm.getCell('B2').value = 'Drip Coffee Quality Check Summary – Fetco Machine'; sm.getCell('B2').font = XL.font({bold: true, size: 14});
  sm.getCell('B3').value = {formula: `"Check date: "&TEXT(${S}!$C$6,"yyyy-mm-dd")`};
  const B = `'${bcName}'`, D = `${B}!$D$${first}:$D$${last}`, E = `${B}!$E$${first}:$E$${last}`, A = `${B}!$A$${first}:$A$${last}`;
  [['Metric', 'Value'], ['Total branches', {formula: `COUNT(${A})`}], ['Branches checked', {formula: `COUNTIF(${E},"Pass")+COUNTIF(${E},"Fail")`}],
   ['Branches remaining', {formula: 'C6-C7'}], ['Pass', {formula: `COUNTIF(${E},"Pass")`}], ['Fail', {formula: `COUNTIF(${E},"Fail")`}],
   ['Pass rate (of checked)', {formula: 'IF(C7=0,"-",C9/C7)'}], ['Check completion', {formula: 'IF(C6=0,0,C7/C6)'}],
   ['Average holding temp °C', {formula: `IFERROR(AVERAGE(${D}),"-")`}],
   ['Max / Min holding temp °C', {formula: `IF(COUNT(${D})=0,"-",TEXT(MAX(${D}),"0.0")&" / "&TEXT(MIN(${D}),"0.0"))`}]].forEach((row, i) => {
    const b = sm.getCell(5 + i, 2), c = sm.getCell(5 + i, 3); b.value = row[0]; c.value = row[1]; b.border = XL.border; c.border = XL.border;
    if (!i) [b, c].forEach(x => { x.font = XL.font({bold: true, color: {argb: 'FFFFFFFF'}}); x.fill = XL.fill(DARK); });
    else c.alignment = {horizontal: 'center'};
  });
  ['C11', 'C12'].forEach(a => { sm.getCell(a).numFmt = '0%'; }); sm.getCell('C13').numFmt = '0.0';
  [['Holding Temp Status', 'Branches'], ['Pass', {formula: `COUNTIF(${D},">="&${MIN})`}], ['Below limit (red)', {formula: `COUNTIF(${D},"<"&${MIN})`}],
   ['Not Checked', {formula: `COUNTIF(${E},"Not Checked")`}], ['Total', {formula: 'SUM(F6:F8)'}]].forEach((row, i) => {
    const e = sm.getCell(5 + i, 5), f = sm.getCell(5 + i, 6); e.value = row[0]; f.value = row[1]; e.border = XL.border; f.border = XL.border;
    if (!i) [e, f].forEach(x => { x.font = XL.font({bold: true, color: {argb: 'FFFFFFFF'}}); x.fill = XL.fill(DARK); });
    else f.alignment = {horizontal: 'center'};
  });
  sm.getCell('E7').fill = XL.fill(RED);
  return sm;
}
async function downloadTempWeek(list, rep) {
  await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  tempSheets(list, rep, wb);
  await downloadWorkbook(wb, `Drip_coffee_temp_test_W${weekInfo(rep.weekStart).no}_${rep.weekStart}.xlsx`);
}
