# دليل بناء HafM.list — 1/2 Million Quality list (الإصدار 2)

هذا الدليل يشرح بناء التطبيق من الصفر بنفس الإمكانيات. الإصدار 2 يعيد بناء النسخة المستقلة الأولى بالكامل:
صفحات منفصلة بدل التبويبات، دخول بإيميل العمل ورمز من 4 أرقام، صلاحيات لإدارة القوائم، وتصميم مستوحى من موقع halfm.sa.

---

## 1. المصادر (لا تخترع بيانات)
| المصدر | المحتوى |
|---|---|
| `Beverage_Tasting_2026-11-14.xlsx` (وقبله `Beverage_Tasting__November_14-20__2026.xlsx`) | قالب فحص المشروبات، ورقة `All_Branches`، A1:S117، 106 فروع بنفس الترتيب |
| `Quality_Audit_Issues___Descriptions.pptx` | 56 مخالفة تدقيق (8 حرجة، 40 كبرى، 8 بسيطة) — 44 كاملة الوصف، 12 بعناوين فقط |
| رسالة واتساب Hot Cookies | 3 بنود: معرفة الموظفين، ورق الزبدة الصغير، حرارة Turbo Chef 280° |
| موقع halfm.sa | الألوان، الخط، الشعار، أسلوب الأزرار والعناوين |

## 2. نظام التصميم (من halfm.sa)
| العنصر | القيمة |
|---|---|
| الخلفيات | Warm `#f5ede3` (الصفحات)، Cream `#fef9ee` (البطاقات الهادئة)، Input `#eee7d9` |
| اللون الذهبي (Havan) | `#d4b38b` — شريط تحت كل عنوان قسم، دوائر زخرفية |
| اللون الأساسي للأفعال (Teal) | `#84c6b2` — الأزرار الرئيسية، دائرة السهم، التبويب النشط، الأرقام الكبيرة (`#2f7a65` للنص) |
| النص | أسود `#141210` |
| الخط | Frutiger LT Arabic (خط الموقع، مرخّص — يُستخدم إن كان مثبتاً على الجهاز) ثم **Almarai** من Google Fonts كبديل مشابه |
| الأزرار | كبسولة (Pill) بحد أسود، أو Teal ممتلئ، وزر «السهم» بدائرة Teal فيها ↖ (مقلوبة في الإنجليزية) |
| العناوين | خط عريض + شريط Havan بعرض 56px تحته |
| الأيقونات | خطية (Line icons) 24px، سمك 1.8، `currentColor` — مجموعة SVG مضمّنة في `core.js` (`ICONS`) |
| البطل (Hero) | تدرج داكن دافئ `#5a534c → #2a2622` بنص أبيض ودوائر Teal / Havan — يحاكي فيديو الموقع |
| الزوايا | 28px للبطاقات الكبيرة، 20px للبطاقات، 14px للصفوف والحقول |
| شريط التنقل السفلي | أبيض بزوايا علوية 26px، التبويب النشط كبسولة Teal خلف الأيقونة |

## 3. البنية
- كل صفحة ملف HTML صغير (`<main id="page">`) + `config.js` + `data.js` + `core.js` + سكربت الصفحة في `assets/js/pages/`.
- `core.js` يرسم الشريط العلوي (الشعار/رجوع، العنوان، مبدّل ع/En، صورة الحساب) والشريط السفلي (5 تبويبات) عبر `renderShell()`.
- كل صفحة محمية بـ `requireAuth()` — بدون جلسة يُحوَّل المستخدم إلى `index.html?next=…` ثم يعود بعد الدخول.
- التنقل بين الصفحات روابط عادية، والحالة داخل الصفحة في الرابط (`list.html?id=1&city=Riyadh`) فيعمل زر الرجوع.

## 4. نموذج البيانات (`localStorage` → `hafmList.v2`)
```js
{ version: 2, lang: 'ar',
  users: { 'name@halfm.sa': { email, name, pinHash, createdAt, lastLogin, fails, lockUntil } },
  perms: { 'other@halfm.sa': 'editor' | 'admin' },          // صلاحيات ممنوحة على هذا الجهاز
  checklists: [ { id, name, nameAr, kind: 'fixed'|'survey', slug, icon, tone, locked, archived,
                  items: [ { id: 'hibiscus', label: 'Hibiscus', labelAr: 'كركديه' } ] } ],
  reports: [ { id, checklistId, weekStart: '2026-11-21', weekEnd: '2026-11-27', date,
               checks: { '18': { s: { hibiscus: 'Okay', … }, remarks, auditor, email, at, history } } } ],
  quiz: { correct, total, streak, best }, nextId, lastEmail }
```
- **الحالات مخزّنة بمعرّف البند** (`s[itemId]`) لا بالترتيب — تعديل/حذف/ترتيب البنود لا يخرب البيانات القديمة.
- `"Not checked "` تُحفظ **بالمسافة الأخيرة** كما في الإكسل (مهم لمعادلات `COUNTIF`)، وتُمرَّر في HTML بالفهرس `data-sidx`.
- الجلسة في `sessionStorage` (`hafmList.session`) — تنتهي بإغلاق المتصفح، فيُطلب الرمز في الزيارة التالية.
- التقرير البذرة (من الإكسل الأصلي): أسبوع 2026-10-31، تاريخ 2026-11-01، 50/106 فرعاً — 425 Okay، 9 أُصلحت، 3 غير مصلحة، 9 لم تُفحص، 4 غير متوفرة، وملاحظتا B08 وB44 حرفياً.
- ترحيل تلقائي من النسخة الأولى (`halfMillionQualityAppV1`) عند أول فتح.

## 5. الدخول (index.html + pages/login.js)
1. **الافتتاحية**: شعار ½M مرسوم بأربعة مسارات SVG تظهر متتابعة + دوائر Teal/Havan (1.9 ثانية أول مرة في الجلسة، 0.7 بعدها).
2. **الترحيب**: بطل داكن + 3 مزايا + زر «ابدأ — تسجيل الدخول».
3. **الإيميل**: يُقبل فقط إن انتهى بنطاق من `ALLOWED_EMAIL_DOMAINS`.
4. **حساب جديد**: الاسم الكامل ← اختيار رمز (يُرفض 1111، 1234…) ← تأكيده.
5. **زيارة لاحقة**: يتذكر الجهاز آخر إيميل (`lastEmail`) ويعرض لوحة الأرقام مباشرة مع «ليس حسابك؟».
6. `pinHash = sha256('hafm-pin|' + email + '|' + pin)` — SHA-256 مكتوب في `core.js` ليعمل حتى على http و file://.
7. «نسيت؟» ← يعيد المشرف تعيين الرمز من «حسابي»، فيختار المستخدم رمزاً جديداً عند دخوله.

**الصلاحيات** — `roleOf(email)`:
`admin` إن كانت `sha256('hafm-admin|' + email)` ضمن `CONFIG.ADMIN_EMAIL_HASHES`، وإلا `state.perms[email]`، وإلا `auditor`.
إن كانت قائمة المشرفين فارغة فأول حساب على الجهاز يصبح مشرفاً.

## 6. التدفق
`home.html` (بطاقة لكل قائمة) → `list.html?id` (المنطقة → الفرع) → `entry.html?list&branch` (التعبئة) → حفظ يعود لصفحة المنطقة، أو «حفظ والفرع التالي» ينتقل لأول فرع لم يُدخل في نفس المنطقة.

صفحة التعبئة: بطاقة فرع داكنة (الكود، الرقم، المدينة، المنطقة الإدارية، المدير، القائمة، التاريخ)، شريط امتلاء X/Y،
«الكل سليم»، «نسخ من آخر تقرير»، «مسح»، بطاقة لكل بند (2 حالة في الصف للثابت، 3 أزرار كبيرة للسيرفي)، تنبيه أحمر فوري عند Not fixed / ❌،
ملاحظات، أزرار حفظ ثابتة أسفل الشاشة، تنقل للفرع السابق/التالي، وتحذير عند مغادرة الصفحة بتعديلات غير محفوظة.

## 7. الأسابيع والتاريخ
السبت → الجمعة بتوقيت `Asia/Riyadh` (`Intl.DateTimeFormat`). `ensureCurrentWeek(listId)` ينشئ تقرير الأسبوع تلقائياً، وتاريخه = السبت (مطابق لقالب 2026-11-14).
**ترقيم الأسابيع**: كل أسبوع يُسمّى برقمه من أول السنة («الأسبوع 47 · 21–27 نوفمبر 2026») عبر `weekInfo()` / `weekLabel()` في `core.js`.
القاعدة المعتمدة `WEEK1_RULE: 'first-full'`: الأسبوع 1 يبدأ من **أول سبت في السنة**، والأيام قبله تتبع آخر أسبوع في السنة السابقة.
مثال 2026: 3–9 يناير = 1، 31 أكتوبر–6 نوفمبر = 44، 14–20 نوفمبر = 46، 21–27 نوفمبر = 47.
البديل `'jan1'` (مثل Excel `WEEKNUM(date,16)`): الأسبوع 1 هو الأسبوع الذي يحوي 1 يناير (21–27 نوفمبر 2026 = 48).
التواريخ داخل الجمل العربية تُعزل بـ `D()` (LRI…PDI + شرطة غير قابلة للكسر) حتى لا تنقلب أرقامها.

## 7.1 الموقع (branch-geo.js)
`BRANCH_GEO[no] = {lat, lng, maps, place, verify?, approx?}` — من روابط Linktree بعد فك الروابط المختصرة والمطابقة بالاسم مع ملف الإكسل.
`getPosition()` (GPS، يُخزَّن 5 دقائق في الجلسة) + `nearestBranches(pos, n)` بمسافة Haversine. يتطلب https.
مطابقات تحتاج تأكيداً (حقل `verify`): Rimal / Rimal 2، Mec Waly Al Ahd 1 / 2، Thumamah 2، Jeddah Prince Sultan (= Salamah)، و Mec Nawariya (الرابط يشير للحي لا الفرع).

## 8. Excel (export.js)
**المشروبات** — مطابق للقالب الأصلي خلية بخلية (تم التحقق آلياً: 0 فروقات في خلايا القالب):
الصف 1 عنوان مدموج A1:S1 بتعبئة `#1F4E78` وخط أبيض 16 عريض وارتفاع 32.1؛ A2 `Date:` وC2 التاريخ بتعبئة `#FFF9E5`، وM2:S2 مدموجة بنص الخيارات رمادي مائل؛
الصف 4 ترويسة (A–M وS كحلي، N–R `#2F75B5`)؛ الصفوف 5–110 الفروع (`=ROW()-4`، E–M كريمي، N–R `=COUNTIF($E5:$M5,N$4)`)؛
قائمة منسدلة واحدة على E5:M110؛ تنسيق شرطي للحالات الأربع + اسم الفرع بالأحمر إن `$P5>0`؛ الصف 112 `SUMMARY BY PRODUCT` والصفوف 113–117 `=COUNTIF(E$5:E$110,$A113)`؛
عروض الأعمدة كالأصل، D مخفي، تجميد عند E5، طباعة أفقية Fit to width وصف الترويسة مكرر.
**باقي القوائم** — نفس الأسلوب بأعمدة ديناميكية: No., Code, Branch, Area Manager (مخفي), City, البنود, عدّ لكل حالة, Auditor, Remarks + ملخص حسب البند.

## 9. القوائم (admin.html)
إنشاء/تعديل: الاسم بالعربية والإنجليزية، النوع (سيرفي ✅/❌/N/A أو ثابت بخمس حالات — لا يتغير بعد وجود إدخالات)، أيقونة من 12، لون (Teal/Havan/داكن)،
بنود قابلة للترتيب والحذف، ولصق دفعة واحدة (`English | العربية`). الأرشفة تخفي القائمة وتبقي تقاريرها؛ الحذف فقط لقائمة بلا إدخالات.
المشروبات و Hot Cookies **مقفلتان** لأنهما مرتبطتان بالقالب الأصلي ورسالة الواتساب.

## 10. PWA
`manifest.webmanifest` (اسم، ألوان، أيقونات 192/512/maskable) + `sw.js` (تخزين ملفات التطبيق مسبقاً، الصفحات Network-first، الملفات Cache-first).
بعد أول زيارة يعمل التطبيق دون إنترنت (ويظهر شريط «أنت غير متصل»)، ما عدا أول تحميل لمكتبة Excel.
عند تعديل الملفات: غيّر `CACHE` في `sw.js` (مثلاً `hafm-list-v2`) ليحصل المستخدمون على النسخة الجديدة.

## 11. قائمة الاختبار
- [x] الافتتاحية ثم الترحيب؛ إيميل غير `@halfm.sa` مرفوض؛ رمز سهل مرفوض؛ عدم تطابق التأكيد مرفوض.
- [x] بعد الدخول: الرئيسية فيها بطاقات المشروبات (9) و Hot Cookies (3) وكل بطاقة تفتح صفحتها.
- [x] المنطقة ← الفرع ← التعبئة ← «حفظ والفرع التالي» ينتقل لفرع لم يُدخل.
- [x] سيرفي: ❌ يُظهر تنبيه الانحراف؛ حفظ ببنود ناقصة يطلب تأكيداً.
- [x] تقرير 2026-10-31: 50/106، 425 سليمة، 3 غير مصلحة، B44 وB85 ضمن المشاكل.
- [x] Excel المشروبات: القالب مطابق، والمعادلات بعد إعادة الحساب في LibreOffice = 425/9/3/9/4.
- [x] Excel لقائمة Hot Cookies يعمل بأعمدتها.
- [x] المراجعة: 56 مخالفة، «Expiry» يجد النتائج، «حرجة» = 8.
- [x] زيارة جديدة تطلب الرمز فقط؛ رمز خاطئ مرفوض.
- [x] فاحص بلا صلاحية: لا تظهر بطاقة «قائمة جديدة» وصفحة الإدارة ترفضه.
- [x] الإنجليزية LTR وأسماء الفروع تبقى كما هي.

## 11.1 قاعدة البيانات المشتركة (Supabase)
- السكربت: `supabase/hafm_schema.sql` (طُبّق على مشروع `fazat-dam`). الجداول: `hafm_users`، `hafm_sessions`، `hafm_admin_hashes`، `hafm_checklists`، `hafm_entries` (مفتاح: القائمة + السبت + رقم الفرع).
- RLS مفعّل بلا سياسات وبلا صلاحيات جداول لـ anon — الوصول فقط عبر دوال SECURITY DEFINER: `hafm_user_status`، `hafm_register`، `hafm_login`، `hafm_pull`، `hafm_save_entry`، `hafm_save_checklist`، `hafm_delete_checklist`، `hafm_list_users`، `hafm_set_role`، `hafm_reset_pin`، `hafm_change_pin`، `hafm_set_name`، `hafm_logout`.
- العميل (`core.js`): `api()` ← `POST /rest/v1/rpc/<fn>` بالمفتاح العام؛ `hafmBoot()` يرسل الإدخالات المعلّقة (`state.outbox`) ثم يسحب الجديد (`hafm_pull` منذ `state.lastSync`) قبل رسم الصفحة.
- الاختبار: جهازان مختلفان — إدخال من الأول يظهر في الثاني باسم الفاحص؛ حفظ دون إنترنت يُرسل عند الاتصال؛ الفاحص لا يدخل إدارة القوائم؛ جلسة مزيفة مرفوضة.

## 12. القيود ونقاط التوسع
- **التحقق من ملكية الإيميل**: التسجيل لا يرسل رمزاً للإيميل؛ أي شخص يعرف إيميلاً غير مسجّل بعد يستطيع تسجيله. التوسعة: رمز تحقق يُرسل لإيميل العمل عند أول تسجيل.
- **الصلاحيات محلية**: الصلاحيات الممنوحة من صفحة الحساب تخص الجهاز؛ المشرفون الدائمون في `config.js`.
- **لا صور/مرفقات** في الإدخال.
- **المدن مستنتجة من أسماء الفروع** (انظر `data.js`) — راجعها قبل الاعتماد.
- **12 مخالفة بعناوين فقط** — لا يُخترع لها شرح، ولا تدخل في بنك أسئلة الاختبار.


## Photo inspections (kind `audit`) — lists 3 and 4
- **3 · Warehouse Inspection (فحص المستودعات)** — warehouses only (list `sites`, numbers 901+; admins edit them in Manage lists). Excel = the original *Riyadh warehouse inspection* file (`assets/templates/warehouse-inspection.xlsx`).
- **4 · Branch Quality Inspection (الفحص الشامل للفروع بالصور)** — every branch. Excel = the original *Quality inspection at NADWA* file (`assets/templates/branch-inspection.xlsx`): logo, title box, legend, hidden lookup sheet and charts kept; only the findings, photos, date/time, person in charge and period change.
- Checkpoints = the review file's Critical / Major / Minor classes (+ Other: maintenance, IT, warehouse, HR) — `assets/js/inspect-data.js` holds the exact strings of the template's lookup, so the Severity VLOOKUP and colours work.
- Page `inspect.html`; findings are saved in the entry's `statuses` as `{hdr, f:[…]}`. Photos are compressed on the phone (≤1280 px JPEG), kept in IndexedDB, and uploaded with `hafm_put_photo` before the entry (read back with `hafm_get_photos`). SQL: `supabase/hafm_inspections.sql`.
- Excel is built in the browser with JSZip on the template XML (`assets/js/export-insp.js`): one file per visit, or a ZIP of the whole week from Reports.

## Hardening & look (Dec 2026)
**Server** (`supabase/hafm_hardening.sql`, applied):
- PIN lockout grows after 5 wrong tries: 1 min → 2 → 4 … up to 24 h. The count resets only on a correct PIN.
- Size caps:
  - entry statuses ≤ 400 KB (`hafm:too_big`)
  - list ≤ 200 KB
  - week_start between 2025-01-01 and today + 7
- Photos: at most 400 per person per day (`hafm:too_many`).
- `hafm_check_email` / `hafm_check_pin` can no longer be called directly, only from inside other functions.

**Client:**
- Every page has a strict CSP meta. Scripts come only from self + cdn.jsdelivr.net; network calls go only to the Supabase project, the CDN and Google Fonts; `object-src 'none'`, `base-uri 'self'`. Every page also sends `strict-origin-when-cross-origin` as its referrer policy.
- ExcelJS and JSZip load with SRI hashes (`CFG.EXCELJS_SRI`, export-insp.js). If you change a library version, change its hash too.
- `api()` uses timeouts: 25 s, or 60 s for photos. Clear messages for locked / too_big / too_many / bad_photo.
- Icon, tone and option values coming from the database pass through whitelists before they reach the HTML.
- A global catcher for unexpected errors shows a short toast instead of a blank page.

**Look** (`assets/css/glass.css`, loaded after app.css on every page):
- Frosted cards over a soft teal/havan background, layered shadows and glossy highlights.
- A floating glass bottom nav and glossy buttons.
- Opaque fallbacks when blur isn't supported or reduced transparency is on; reduced motion is respected.
- Service worker: `hafm-list-v13`.

## Photo tools (assets/js/photo-tools.js)
- **Camera + gallery:** two buttons on each finding.
  - "Camera" uses `capture="environment"`, so the rear camera opens directly on the phone.
  - "Gallery" allows several photos at once.
- **Editor (`editPhoto`):** tap a photo inside the finding.
  - Crop by dragging a box.
  - Light drawing: pen, arrow or circle, 5 colours, thin line ≈ 0.4 % of the photo, with undo.
  - Saving creates a new photo (`storePhotoData`) that goes into the upload queue. The original is not altered.
- **Suggested replies:** shown under "Non conformity" according to the classification.
  - Built-in texts come from `NC_SUGGEST` in inspect-data.js, keyed by review-file code, each with a matching action plan.
  - Texts the team already used for the same classification are added first (green dot).
  - Tapping one fills the description, and fills the action plan if it is empty.
- **Viewer (`openViewer`):** full screen, swipe between photos, pinch / double-tap / mouse wheel to zoom, drag to pan.
  - On the inspection page: tap any photo of a finding.
  - In Reports: the photos button next to each visit opens its findings with their photos.
- Service worker: `hafm-list-v14`.

## Reports: by branch (checklists)
- **Placement:** under the status distribution. Only the branches inspected in the chosen week are listed.
- **Filters:**
  - Auditor.
  - Item / drink. Choosing one item shows a single status per branch.
  - "Only items with problems": Not fixed + Not okay and fixed.
  - Expand / collapse all.
- **Order:** branches with the most "Not fixed" come first.
- **Each row:** opens to show its items, with a link to the entry.
- The filters stay when changing the week, and the item filter resets when changing the list.
- Service worker: `hafm-list-v15`.

## Recipes (learn page → "Recipes" tab)
- **Data:** `assets/js/recipes-data.js`, taken from RECIPES_2026.xlsx, sheet "Recipes 2026", values exactly as written in the file.
  - 53 recipes in 7 groups: hot, iced, mixes, ice cream, bottled, desserts, boxes.
- **Each card shows:** cup code, a table of sizes × ingredients, average preparation time, notes (holding time / shelf life), and the serving standard for boxes.
- Search by name / ingredient / code, and filter by group. `review.html?tab=recipes` opens the tab directly.

## Training Efficiency (built-in list 5, kind `training`)
- **Questions:** `assets/js/training-data.js`, questions only, from Training_Efficiency_Audit_May_2026.xlsx.
  - Cleaner: 4 areas. Cashier: 7. Barista: 8. Store In-Charge (SM/TL): 9.
- **Page:** `training.html`.
  1. Choose the departments (optional, several allowed).
  2. Each department (collapsible): employee ID + name, then for each area Knowledge Gap Yes/No + Negligence Yes/No, with comment and photos (camera / gallery / editor).
- **Scoring (as in the file):** each area = 3 points. No gap and no negligence = 3; otherwise 0, and the 3 points go to Training Gap and/or Negligence.
  - Percentages = points ÷ allocated. Only answered areas count.
- **Excel (export-training.js):**
  - One visit: one table per department (SN, Area, Allocated, Inspections score, Training Gap, Negligence, Deviation Remarks), with SUM and % rows, then the overall Total Score / Gap / Negligence.
  - The week: a summary sheet plus one sheet per branch. The all-lists workbook includes the summary sheet.
- **Reports:** KPIs, by department, areas with most gaps, branches (lowest score first), and branches not audited.
- **Server** (`supabase/hafm_training.sql`, applied): row 5 is seeded, and `hafm_save_checklist` keeps its type. Only an admin can edit it.
- Service worker: `hafm-list-v17`.

## Recipe product photos (v20)
- `assets/img/recipes/<slug>.webp` — transparent product photos cut from the ordering-app menu screenshots (slug = English recipe name, lower-case, dashes).
- The price badge in each photo was painted over with a plain teal disk; `PHOTO` in `recipe-art.js` stores the disk centre/diameter (%), and `recipeBadge()` draws the cup code on it.
- Recipes without a photo fall back to the drawn SVG (`recipeArt`). To add a photo: drop the webp in the folder and add its name + disk position to `PHOTO`.
- Training pass mark: `TRAIN_PASS = 80` in `training-data.js` (Passed / Failed on the page, reports and Excel).

## Products of the week (v22) — information only
- Home page card «منتجات الأسبوع»: this week's products as photo icons; a tap opens the recipe card (`openRecipeCard`, shared with the learn page).
- Admins and list editors pick up to 12 products (`openKnowPicker`, «copy last week»); everyone else only sees them.
- Stored in the hidden built-in record 6 (kind 'knowledge'): `weeks: {'YYYY-MM-DD': [recipe keys]}`. It is not a checklist: hidden from home lists, reports, admin, Excel. SQL: `supabase/hafm_knowledge.sql`.
- Product photos come from the menu page saved by the user (clean transparent images); a few remain cut from app screenshots.

## Product management (v26, admins only)
- `products-admin.js`: «إدارة المنتجات» (pencil next to the recipes search) lists every product; add (photo from camera/gallery with optional light-background removal, category, names, cup code, sizes, ingredients `name | size1 | size2`, time, notes, serving standard), edit, hide/show, delete. The same Edit / Hide / Delete buttons appear on the recipe card for admins.
- Stored in record 6 `products: {id: {r, ph, hidden, deleted}}` (id = slug of the original English name, new ones `p-…`); photos go to the photo store (`hafm_put_photo`) and are filled into `<img data-rph>` by recipe-art.js. `applyProductEdits()` (recipes-data.js) builds `RECIPES` (visible) and `RECIPES_ALL`.
- Server: only admins can change `products` (editors may only change `weeks`) — see `hafm_knowledge.sql`.
- Bottled drinks share `assets/img/recipes/bottles.webp`.

## Back button & product quiz (v27)
- core.js `backLayer()`: every sheet / dialog / photo viewer adds a history step, so the phone's back button closes the popup instead of leaving the page. `installBackGuard()` (called by `renderShell`): on home, back asks «الخروج من التطبيق؟»; a page opened with nothing before it goes to its parent. Recipe categories are a history step too.
- Product quiz (`renderRecipeQuiz` in knowledge-data.js) on the review page: «how much X in product Y (size)?» from the recipes, 4 choices, score on the device (`state.rquiz`).

## Drip coffee temperature test (v28, list 7)
- From Drip_coffee_temp_test.xlsx: per branch → machine serial no., holding temperature °C, remarks (machine location), optional photo. Pass when temp ≥ `holdMin` (default 85 °C, admins change it on the report page), else Fail (red).
- `temp-data.js` (stats + Excel: Summary · Branch Check grouped by area manager · Settings, live formulas), `temp.html` + `pages/temp.js`, report `renderTemp` in reports.js. The serial and location are offered again from the branch's last check.
- SQL `supabase/hafm_drip_temp.sql` (applied): list 7 protected like the other built-ins; Karak Tea Checkup (102) hidden, its 85 entries kept.

## Show / hide lists (v29, admins)
- «إظهار / إخفاء» on the home page (next to the lists) and in the reports: per list, two toggles — Home and Reports. Stored as `hideHome` / `hideReports` in the list (an archived list counts as hidden on Home; turning Home on un-archives it). Hidden lists keep all their entries; Reports-hidden lists are also left out of the all-lists Excel. `onHome` / `onReports` / `openListVisibility` in core.js.
