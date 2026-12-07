/* Excel for the photo inspections — fills the original Excel files kept in assets/templates/ (same styles, logo, title box,
   legend, hidden lookup sheet, charts, conditional colours, print area). Only the findings, the photos and the header change.
   branch-inspection.xlsx  = "Quality inspection at NADWA on 04-12-2026"  (one branch per file)
   warehouse-inspection.xlsx = "Riyadh warehouse inspection 27-11-26"      (one warehouse per file)
   Uses JSZip (loaded on demand). Entry data: c.s = {hdr: {date, time, mgr, title}, f: [finding]} — see inspect.js. */
'use strict';
const JSZIP_URL = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
function loadJSZip() {
  if (window.JSZip) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = JSZIP_URL; s.integrity = 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG'; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = () => rej(new Error('jszip')); document.head.appendChild(s); });
}
const xesc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const xlSerial = iso => Math.round((parseDate(iso) - Date.UTC(1899, 11, 30)) / 86400000);
const istr = (ref, s, text) => `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xesc(text)}</t></is></c>`;
const num = (ref, s, v) => `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
const empty = (ref, s) => `<c r="${ref}" s="${s}"/>`;
/* put a cell into a row (replacing the template cell with the same reference) */
function setCell(row, ref, xml) {
  const re = new RegExp(`<c r="${ref}"(?:\\s[^>]*?)?(?:/>|>[\\s\\S]*?</c>)`);
  return re.test(row) ? row.replace(re, xml) : row;
}
const renumber = (row, from, to) => row.replace(new RegExp(`(<row r=")${from}"`), `$1${to}"`).replace(new RegExp(`(<c r="[A-Z]+)${from}"`, 'g'), `$1${to}"`);
const styleOf = (row, ref) => { const m = row.match(new RegExp(`<c r="${ref}"[^>]*?\\ss="(\\d+)"`)); return m ? m[1] : '0'; };
async function templateZip(name) {
  await loadJSZip();
  const res = await fetch(`assets/templates/${name}`);
  if (!res.ok) throw new Error('template');
  return JSZip.loadAsync(await res.arrayBuffer());
}
/* findings in report order: Critical → Major → Minor → Other (stable) */
const SEV_RANK = {Critical: 0, Major: 1, Minor: 2, Other: 3};
/* only the four known severities ever reach the page or the file */
const findingSev = (list, f) => { const v = list.scope === 'warehouse' ? (f.sev || (classOf(f.c) || {}).sev || 'Major') : ((classOf(f.c) || {}).sev || 'Other'); return SEV_ORDER.includes(v) ? v : 'Other'; };
const sortedFindings = (list, fs) => (fs || []).map((f, i) => ({f, i})).sort((a, b) => (SEV_RANK[findingSev(list, a.f)] - SEV_RANK[findingSev(list, b.f)]) || a.i - b.i).map(x => x.f);
const findingText = f => String(f.t || '').trim() + (f.rep && !/\(repeated\)/i.test(f.t || '') ? '  (Repeated)' : '');
/* photos → {name, bytes, cx, cy} placed side by side inside a box (EMU) */
async function photoParts(ids, startNo) {
  const out = [];
  for (const p of ids || []) {
    const rec = await getPhoto(p.id);
    if (!rec || !rec.data) continue;
    out.push({name: `hafm${startNo + out.length}.jpeg`, b64: rec.data.split(',')[1], w: p.w || rec.w || 4, h: p.h || rec.h || 3});
  }
  return out;
}
function layout(ph, boxW, h, gap, x0) {
  let ws = ph.map(p => Math.round(h * p.w / p.h));
  const total = ws.reduce((a, b) => a + b, 0) + gap * Math.max(0, ph.length - 1);
  const k = total > boxW ? boxW / total : 1;
  let x = x0;
  return ph.map((p, i) => { const cx = Math.round(ws[i] * k), cy = Math.round(h * k), r = {p, x, cx, cy}; x += cx + Math.round(gap * k); return r; });
}
const yy = iso => iso.slice(2, 4), dd = iso => iso.slice(8, 10), mm = iso => iso.slice(5, 7);
const shortMon = iso => new Intl.DateTimeFormat('en-US', {month: 'short', timeZone: 'UTC'}).format(parseDate(iso));
function time12(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); if (!m) return '';
  let h = +m[1]; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m[2]} ${ap}`;
}
const locShort = loc => String(loc.inspName || loc.name || '').trim().toUpperCase();

/* ---------- branch: Quality inspection at <BRANCH> on DD-MM-YYYY ---------- */
async function buildBranchInspection(list, loc, c, weekStart) {
  const zip = await templateZip('branch-inspection.xlsx');
  const hdr = (c.s && c.s.hdr) || {}, date = hdr.date || weekStart;
  const fs = sortedFindings(list, c.s && c.s.f);
  const n = fs.length, last = 3 + Math.max(n, 1);
  const NAME = locShort(loc);
  const sheetName = (NAME + ' QA Report').replace(/[\\/?*\[\]:']/g, ' ').slice(0, 31);
  // header strings live in sharedStrings: legend line (with the time) and the manager
  let sst = await zip.file('xl/sharedStrings.xml').async('string');
  const legend = (sst.match(/<si><t>(Time [^<]*LEGEND[^<]*)<\/t><\/si>/) || [])[1] || 'Time 7:25 PM         LEGEND :-     1.               Critical     2.              Major            3.             Minor          4.          Other';
  const legendNew = legend.replace(/^Time\s+\d{1,2}:\d{2}\s*[AP]M/, `Time ${time12(hdr.time) || ''}`);
  // sheet
  let s = await zip.file('xl/worksheets/sheet2.xml').async('string');
  const rows = s.match(/<row r="\d+"[\s\S]*?<\/row>/g);
  const r1 = rows[0], r3 = rows[2], proto = rows.find(r => /^<row r="4"/.test(r)), filler = rows.find(r => /^<row r="25"/.test(r));
  let r2 = rows[1];
  r2 = setCell(r2, 'D2', num('D2', styleOf(r2, 'D2'), xlSerial(date)));
  r2 = setCell(r2, 'E2', istr('E2', styleOf(r2, 'E2'), hdr.mgr || ''));
  r2 = setCell(r2, 'G2', istr('G2', styleOf(r2, 'G2'), legendNew));
  const out = [r1, r2, r3];
  const deadline = f => f.dl || fmtDate(addDays(parseDate(date), 2));
  fs.forEach((f, i) => {
    const r = 4 + i, cl = classOf(f.c);
    let row = renumber(proto, 4, r);
    row = setCell(row, `A${r}`, num(`A${r}`, styleOf(proto, 'A4'), i + 1));
    row = setCell(row, `B${r}`, num(`B${r}`, styleOf(proto, 'B4'), xlSerial(date)));
    row = setCell(row, `C${r}`, istr(`C${r}`, styleOf(proto, 'C4'), NAME));
    row = setCell(row, `D${r}`, istr(`D${r}`, styleOf(proto, 'D4'), findingText(f)));
    row = setCell(row, `E${r}`, f.a ? istr(`E${r}`, styleOf(proto, 'E4'), f.a) : empty(`E${r}`, styleOf(proto, 'E4')));
    row = setCell(row, `F${r}`, num(`F${r}`, styleOf(proto, 'F4'), xlSerial(deadline(f))));
    row = setCell(row, `G${r}`, empty(`G${r}`, styleOf(proto, 'G4')));
    row = setCell(row, `H${r}`, istr(`H${r}`, styleOf(proto, 'H4'), f.d || (cl && cl.dept) || 'Operation'));
    row = setCell(row, `I${r}`, istr(`I${r}`, styleOf(proto, 'I4'), f.c || ''));
    const sev = cl ? (INSPECT_SHEET_SEV[f.c] || cl.sev) : '';
    row = setCell(row, `J${r}`, `<c r="J${r}" s="${styleOf(proto, 'J4')}" t="str"><f>VLOOKUP(I${r},Sheet1!A:B,2,0)</f><v xml:space="preserve">${xesc(sev)}</v></c>`);
    out.push(row);
  });
  if (!n) out.push(renumber(proto, 4, 4).replace(/<c r="([A-J])4"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g, (m, col) => empty(`${col}4`, styleOf(proto, col + '4'))));
  for (let k = 0; k < 85; k++) out.push(renumber(filler, 25, last + 1 + k));
  s = s.replace(/<sheetData>[\s\S]*<\/sheetData>/, `<sheetData>${out.join('')}</sheetData>`)
    .replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:BN${last + 85}"/>`)
    .replace('sqref="J4:J24"', `sqref="J4:J${last}"`).replace('sqref="J25:J886"', `sqref="J${last + 1}:J886"`)
    .replace('<xm:sqref>I4:I13</xm:sqref>', `<xm:sqref>I4:I${last}</xm:sqref>`)
    .replace(/<selection activeCell="[^"]*" sqref="[^"]*"\/>/, '<selection activeCell="D4" sqref="D4"/>');
  // photos (column G, 1.5 in high, side by side)
  let dr = await zip.file('xl/drawings/drawing3.xml').async('string');
  let rels = await zip.file('xl/drawings/_rels/drawing3.xml.rels').async('string');
  let pic = 100, rid = 100, media = 1;
  const anchors = [];
  for (let i = 0; i < n; i++) {
    const parts = await photoParts(fs[i].ph, media);
    media += parts.length;
    layout(parts, 6300000, 1371600, 31750, 111125).forEach(({p, x, cx, cy}) => {
      zip.file(`xl/media/${p.name}`, p.b64, {base64: true});
      rels = rels.replace('</Relationships>', `<Relationship Id="rId${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${p.name}"/></Relationships>`);
      anchors.push(`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>6</xdr:col><xdr:colOff>${x}</xdr:colOff><xdr:row>${3 + i}</xdr:row><xdr:rowOff>79375</xdr:rowOff></xdr:from><xdr:to><xdr:col>6</xdr:col><xdr:colOff>${x + cx}</xdr:colOff><xdr:row>${3 + i}</xdr:row><xdr:rowOff>${79375 + cy}</xdr:rowOff></xdr:to><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${pic}" name="Picture ${pic}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId${rid}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`);
      pic++; rid++;
    });
  }
  // title box: report title + period (the inspection week, Saturday → Friday)
  const we = fmtDate(addDays(parseDate(weekStart), 6));
  const period = `PERIOD: ${shortMon(weekStart)} ${dd(weekStart)} - ${shortMon(we)} ${dd(we)}, ${we.slice(0, 4)}`;
  dr = dr.replace(/<a:t>BOTTOM 5 QUALITY INSPECTION REPORT<\/a:t>/, `<a:t>${xesc((hdr.title || 'QUALITY INSPECTION REPORT').toUpperCase())}</a:t>`)
    .replace(/<a:t>PERIOD:[^<]*<\/a:t>/, `<a:t>${xesc(period)}</a:t>`)
    .replace('</xdr:wsDr>', anchors.join('') + '</xdr:wsDr>');
  zip.file('xl/drawings/drawing3.xml', dr); zip.file('xl/drawings/_rels/drawing3.xml.rels', rels);
  zip.file('xl/worksheets/sheet2.xml', s);
  // sheet name + print area
  const fixName = x => x.split("'NADWA QA Report'").join(`'${sheetName.replace(/'/g, "''")}'`).split('NADWA QA Report').join(xesc(sheetName));
  let wbx = await zip.file('xl/workbook.xml').async('string');
  wbx = fixName(wbx.replace("'NADWA QA Report'!$A$1:$J$24", `'NADWA QA Report'!$A$1:$J$${last}`));
  zip.file('xl/workbook.xml', wbx);
  zip.file('docProps/app.xml', fixName(await zip.file('docProps/app.xml').async('string')));
  const file = `Quality inspection at ${NAME.replace(/[\\/:*?"<>|]+/g, ' ')} on ${dd(date)}-${mm(date)}-${date.slice(0, 4)}.xlsx`;
  return {file, blob: await zip.generateAsync({type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE'})};
}
/* severities exactly as typed in the template's lookup (Minor / Other carry a trailing space) */
const INSPECT_SHEET_SEV = {};
INSPECT_CLASSES.forEach(c => { INSPECT_SHEET_SEV[c.x] = c.sev === 'Minor' ? 'Minor ' : c.sev === 'Other' ? 'Other ' : c.sev; });

/* ---------- warehouse: <Name>_inspection_DD-MM-YY ---------- */
const WH_SEV_STYLE = {Critical: 8, Major: 6, Minor: 70, Other: 71};
async function buildWarehouseInspection(list, loc, c, weekStart) {
  const zip = await templateZip('warehouse-inspection.xlsx');
  const hdr = (c.s && c.s.hdr) || {}, date = hdr.date || weekStart;
  const fs = sortedFindings(list, c.s && c.s.f);
  let s = await zip.file('xl/worksheets/sheet1.xml').async('string');
  const rows = s.match(/<row r="\d+"[\s\S]*?<\/row>/g);
  const proto = rows.find(r => /^<row r="8"/.test(r));
  const out = rows.filter(r => +r.match(/^<row r="(\d+)"/)[1] < 8).map(r => {
    if (/^<row r="5"/.test(r)) { r = setCell(r, 'B5', istr('B5', styleOf(r, 'B5'), loc.name)); r = setCell(r, 'O5', num('O5', styleOf(r, 'O5'), xlSerial(date))); }
    return r;
  });
  const merges = ['A1:S2', 'T1:V6', 'B3:N4', 'O3:S4', 'B5:N6', 'O5:S6', 'A3:A6', 'B7:D7', 'E7:G7', 'H7:O7', 'P7:S7'];
  let dr = await zip.file('xl/drawings/drawing1.xml').async('string');
  let rels = await zip.file('xl/drawings/_rels/drawing1.xml.rels').async('string');
  let rid = 100, pic = 100, media = 1;
  const anchors = [];
  const place = (parts, col, boxW, r) => layout(parts, boxW, 1055369, 38100, 38100).forEach(({p, x, cx, cy}) => {
    zip.file(`xl/media/${p.name}`, p.b64, {base64: true});
    rels = rels.replace('</Relationships>', `<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="/xl/media/${p.name}" Id="rId${rid}"/></Relationships>`);
    anchors.push(`<oneCellAnchor><from><col>${col}</col><colOff>${x}</colOff><row>${r - 1}</row><rowOff>28575</rowOff></from><ext cx="${cx}" cy="${cy}"/><pic><nvPicPr><cNvPr id="${pic}" name="Image ${pic}" descr="Picture"/><cNvPicPr/></nvPicPr><blipFill><a:blip xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" cstate="print" r:embed="rId${rid}"/><a:stretch xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:fillRect/></a:stretch></blipFill><spPr><a:prstGeom xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" prst="rect"/><a:ln xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:prstDash val="solid"/></a:ln></spPr></pic><clientData/></oneCellAnchor>`);
    rid++; pic++;
  });
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i], r = 8 + i;
    let row = renumber(proto, 8, r);
    row = setCell(row, `A${r}`, num(`A${r}`, styleOf(proto, 'A8'), i + 1));
    row = setCell(row, `B${r}`, istr(`B${r}`, styleOf(proto, 'B8'), findingText(f)));
    row = setCell(row, `E${r}`, f.a ? istr(`E${r}`, styleOf(proto, 'E8'), f.a) : empty(`E${r}`, styleOf(proto, 'E8')));
    const ph = await photoParts(f.ph, media); media += ph.length;
    const cph = await photoParts(f.cph, media); media += cph.length;
    row = setCell(row, `H${r}`, ph.length ? empty(`H${r}`, styleOf(proto, 'H8')) : istr(`H${r}`, styleOf(proto, 'H8'), 'NO PHOTO'));
    row = setCell(row, `T${r}`, istr(`T${r}`, styleOf(proto, 'T8'), f.d || 'Warehouse'));
    const sev = findingSev(list, f);
    row = setCell(row, `U${r}`, istr(`U${r}`, WH_SEV_STYLE[sev] || 6, sev));
    out.push(row);
    merges.push(`B${r}:D${r}`, `E${r}:G${r}`, `H${r}:O${r}`, `P${r}:S${r}`);
    place(ph, 7, 5150000, r);
    place(cph, 15, 2350000, r);
  }
  const last = 7 + Math.max(fs.length, 1);
  if (!fs.length) { out.push(renumber(proto, 8, 8).replace(/<c r="([A-Z]+)8"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g, (m, col) => empty(`${col}8`, styleOf(proto, col + '8')))); merges.push('B8:D8', 'E8:G8', 'H8:O8', 'P8:S8'); }
  s = s.replace(/<sheetData>[\s\S]*<\/sheetData>/, `<sheetData>${out.join('')}</sheetData>`)
    .replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:V${last}"/>`)
    .replace(/<mergeCells count="\d+">[\s\S]*?<\/mergeCells>/, `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`);
  zip.file('xl/worksheets/sheet1.xml', s);
  zip.file('xl/drawings/drawing1.xml', dr.replace('</wsDr>', anchors.join('') + '</wsDr>'));
  zip.file('xl/drawings/_rels/drawing1.xml.rels', rels);
  const ct = await zip.file('[Content_Types].xml').async('string');
  if (!/Extension="jpeg"/i.test(ct)) zip.file('[Content_Types].xml', ct.replace('<Default ', '<Default Extension="jpeg" ContentType="image/jpeg"/><Default '));
  const base = String(loc.name || 'Warehouse').trim().replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, '_');
  const file = `${base}_inspection_${dd(date)}-${mm(date)}-${yy(date)}.xlsx`;
  return {file, blob: await zip.generateAsync({type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE'})};
}

function inspectionFile(list, loc, c, weekStart) {
  return list.scope === 'warehouse' ? buildWarehouseInspection(list, loc, c, weekStart) : buildBranchInspection(list, loc, c, weekStart);
}
function saveBlob(blob, file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
async function downloadInspection(list, loc, c, weekStart) {
  const {file, blob} = await inspectionFile(list, loc, c, weekStart);
  saveBlob(blob, file); return file;
}
/* every location of one week → one .zip with one Excel per branch / warehouse */
async function downloadInspectionWeek(list, rep, onProgress) {
  await loadJSZip();
  const outer = new JSZip();
  const entries = Object.entries(rep.checks).map(([no, c]) => ({loc: locByNo(list, no), c})).filter(x => x.loc);
  let i = 0;
  for (const x of entries) {
    const {file, blob} = await inspectionFile(list, x.loc, x.c, rep.weekStart);
    outer.file(file, blob); i++; if (onProgress) onProgress(i, entries.length);
  }
  const safe = String(list.name || 'Inspection').replace(/[^\w-]+/g, '_').replace(/^_|_$/g, '');
  saveBlob(await outer.generateAsync({type: 'blob'}), `${safe}_W${weekInfo(rep.weekStart).no}_${rep.weekStart}.zip`);
  return entries.length;
}
