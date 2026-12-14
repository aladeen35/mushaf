/* Training Efficiency — departments and areas, taken from "Training_Efficiency_Audit_May_2026.xlsx" (questions only).
   Every area gets two Yes / No questions: "Knowledge Gap" (training gap) and "Negligence", + optional comment and photos.
   Each area is worth 3 points (Allocated Score), as in the file: no gap and no negligence → 3 (Inspection score). */
const TRAINING_DEPTS = [
  {id: 'cleaner', en: 'Cleaner', ar: 'عامل النظافة', icon: '🧽', areas: [
    ['dine-in', 'DINE -IN-AREA CLEANLINESS', 'نظافة منطقة الجلوس'],
    ['bar', 'BAR AREA', 'منطقة البار'],
    ['restrooms', 'RESTROOMS', 'دورات المياه'],
    ['back', 'BACK AREA', 'المنطقة الخلفية']]},
  {id: 'cashier', en: 'Cashier', ar: 'الكاشير', icon: '🧾', areas: [
    ['order-steps', 'TAKING ORDER STEPS', 'خطوات أخذ الطلب'],
    ['sweet', 'S.W.E.E.T. CULTURE', 'ثقافة S.W.E.E.T'],
    ['dispatching', 'DISPATCHING', 'تسليم الطلبات'],
    ['product-awareness', 'PRODUCT AWARENESS', 'معرفة المنتجات'],
    ['mugs', 'HALF MILLION BRANDED MUGS', 'أكواب هاف مليون'],
    ['teamwork', 'TEAM WORK AND COMMUNICATION SKILLS', 'العمل الجماعي ومهارات التواصل'],
    ['policies', 'POLICIES', 'السياسات']]},
  {id: 'barista', en: 'Barista', ar: 'الباريستا', icon: '☕', areas: [
    ['product-knowledge', 'PRODUCT KNOWLEDGE', 'المعرفة بالمنتجات'],
    ['latte-art', 'LATTE ART', 'اللاتيه آرت'],
    ['calibration', 'CALIBRATION', 'المعايرة'],
    ['dispatching', 'DISPATCHING', 'تسليم الطلبات'],
    ['product-awareness', 'PRODUCT AWARENESS', 'معرفة المنتجات'],
    ['mugs', 'HALF MILLION BRANDED MUGS', 'أكواب هاف مليون'],
    ['teamwork', 'TEAM WORK AND COMMUNICATION SKILLS', 'العمل الجماعي ومهارات التواصل'],
    ['policies', 'POLICIES', 'السياسات']]},
  {id: 'sm', en: 'Store In-Charge (SM/TL)', ar: 'مسؤول الفرع (SM/TL)', icon: '🧑‍💼', areas: [
    ['bar-check', 'BAR AREA CHECK', 'فحص منطقة البار'],
    ['doser-grinder', 'DOSER/GRINDER AND EMPLOYEES KNOWLEDGE & PRACTICE ON IT', 'المطحنة والجرعات ومعرفة الموظفين وممارستهم'],
    ['machines', 'ESPRESSO MACHINE HOT AND COLD/NITRO MACHINE/ICE CREAM MACHINE', 'مكينة الإسبريسو الساخن والبارد / النيترو / الآيس كريم'],
    ['menu-prep', 'MENU ITEMS PREPRATION & STAFF PRACTICES', 'تحضير أصناف المنيو وممارسات الموظفين'],
    ['mugs', 'HALF MILLION BRANDED MUGS', 'أكواب هاف مليون'],
    ['allergen', 'ALLERGEN CHART', 'جدول مسببات الحساسية'],
    ['cleaners-knowledge', 'CLEANERS KNOWLEDGE', 'معرفة عمال النظافة'],
    ['manpower', 'STORE MANPOWER AND REFLECTED POINT ON CUSTOMER SRVICE', 'القوى العاملة وأثرها على خدمة العملاء'],
    ['inventory', 'INVENTORY SYSTEM', 'نظام المخزون']]}
].map(d => Object.assign(d, {areas: d.areas.map(([k, en, ar]) => ({id: d.id + '.' + k, en, ar}))}));
const TRAIN_PTS = 3;
const trainDept = id => TRAINING_DEPTS.find(d => d.id === id) || null;
/* score of one visit (or one department of it): only answered areas count */
function trainScore(s, deptId) {
  const r = {alloc: 0, ok: 0, gap: 0, neg: 0, answered: 0, total: 0};
  if (!s || !Array.isArray(s.d)) return r;
  TRAINING_DEPTS.filter(d => s.d.includes(d.id) && (!deptId || d.id === deptId)).forEach(d => d.areas.forEach(a => {
    r.total++;
    const x = (s.a || {})[a.id]; if (!x || !x.kg || !x.ng) return;
    r.answered++; r.alloc += TRAIN_PTS;
    if (x.kg === 'yes') r.gap += TRAIN_PTS;
    if (x.ng === 'yes') r.neg += TRAIN_PTS;
    if (x.kg === 'no' && x.ng === 'no') r.ok += TRAIN_PTS;
  }));
  r.pct = r.alloc ? r.ok / r.alloc * 100 : null;
  r.gapPct = r.alloc ? r.gap / r.alloc * 100 : 0;
  r.negPct = r.alloc ? r.neg / r.alloc * 100 : 0;
  return r;
}
/* pass mark agreed with Quality: 80% and above = Passed */
const TRAIN_PASS = 80;
const trainPassed = pct => (pct == null ? null : pct >= TRAIN_PASS);
/* number of areas with a gap or negligence in a visit */
const trainIssues = c => { const s = c && c.s; if (!s || !s.a) return 0; return Object.entries(s.a).filter(([id, x]) => (s.d || []).includes(id.split('.')[0]) && x && (x.kg === 'yes' || x.ng === 'yes')).length; };
