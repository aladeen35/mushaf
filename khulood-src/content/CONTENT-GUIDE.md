# دليل محتوى «خلود» — الإصدار 3

Modern Standard Arabic, Sunni Islamic perspective, scholarly but readable. All files are UTF-8 JSON
(double quotes, no comments, no trailing commas). Validate every file you write:

```
python3 -I -c "import json,sys;[json.load(open(f)) for f in sys.argv[1:]];print('ok')" FILES
```

## Existing content (read, never edit)

- `chapters/chNN.json` — one chapter: `id, num, title, short, era, intro, sections[], stories[], summary{}, hadiths[], quiz[]`.
- `extra/compare.json`, `extra/tree.json`, `extra/places.json` (place ids you may reference), `extra/hadiths.json`.

Before writing a story, read the chapter file and make sure the event is not already covered.

## STORY (same format as the existing stories)

```json
{
  "id": "ch13-m01",
  "title": "عنوان القصة",
  "cat": "islamic | israiliyat | history | christian | popular",
  "subcat": "quran | hadith | sahaba | arabic | western | archaeology | \"\"",
  "source": "المصدر بدقة: الكتاب والمؤلف (ورقم الحديث إن تيقّنت)",
  "grade": "قطعي الثبوت | صحيح | حسن | ضعيف | لا أصل له | رواية تاريخية | …",
  "body": ["فقرة", "فقرة"],
  "refs": ["2:30-33"],
  "critique": "تعليق المحقق (إلزامي للأحمر والبرتقالي والأسود)"
}
```

Colours: `islamic` green = Quran, sahih/hasan hadith, established reports of the Companions;
`israiliyat` red = Jewish-origin reports in tafsir/qisas (always critiqued); `history` blue = Arabic and
Western historians and archaeology, source named precisely; `christian` black = Gospels and church
tradition (respectful, critiqued from the Quranic view); `popular` orange = popular tales with no basis.

Each story is a COMPLETE narrative of 180–450 words in 2–6 paragraphs (setting → events → outcome → lesson).

### Inline markup inside any string
- `{{q:2:37}}` or `{{q:2:35-38}}` — Quran reference chip. **Never type Quran wording yourself**; paraphrase and attach the chip.
- `{{qt:2:37}}` — inserts the exact verse text from the verified mushaf at build time (keep to 1–2 verses).
- `{{h:bukhari-3331}}` — hadith chip; the id must exist in the file's `hadiths` array (or in the chapter's).

### HADITH
```json
{ "id": "bukhari-3331", "title": "…", "text": "نص الحديث إن تيقّنت لفظه، وإلا: «معنى الحديث: …»",
  "source": "صحيح البخاري، كتاب …", "number": "3331 أو \"\"", "grade": "صحيح", "url": "https://sunnah.com/bukhari:3331 أو \"\"" }
```

### QUIZ
```json
{ "q": "سؤال؟", "options": ["أ","ب","ج","د"], "answer": 1, "explain": "شرح قصير" }
```

## Accuracy rules (non-negotiable)
1. Never invent Quran wording, hadith wording, hadith numbers, page numbers, dates or figures. When unsure: paraphrase, omit the number, or write «وردت أقوال».
2. «لا يُجزم بلا دليل، ولا تُملأ الفجوات بأنساب أو تواريخ لا أصل لها».
3. Respect the infallibility of prophets; anything that defames them appears only in red with explicit refutation.
4. Modern people: facts only, no tazkiya (no «ولي»، «شهيد»، «من أهل الجنة» as a verdict).
5. Respectful tone toward other faiths; critique ideas, not peoples.
6. Use web search where available to verify numbers; if it fails, omit the number.

## New files for version 3 (each agent writes only its own files)

| File | Content |
|---|---|
| `chapters/chNN.more.json` | `{ "stories": [STORY…], "hadiths": [HADITH…], "quiz": [QUIZ…] }` — new stories (ids `chNN-m01`…), any hadiths they cite, and 5 extra quiz questions for that chapter |
| `extra/quiz-more.json` | `{ "ch02": [QUIZ×5], … "ch12": [QUIZ×5] }` |
| `extra/prophets.json` | array of PROFILE (below) |
| `extra/glossary.json` | array of TERM (below) |
| `extra/compare-more.json` | array, same format as `extra/compare.json` |
| `extra/chronology.json` | array of EVENT (below) |

### PROFILE
```json
{
  "id": "ibrahim",
  "name": "إبراهيم",
  "kind": "rasul | nabi | figure",
  "ulul_azm": true,
  "title": "خليل الرحمن، أبو الأنبياء",
  "sent_to": "قومه في أرض الرافدين على المشهور",
  "era": "الأنبياء الأقدمون",
  "chapter": "ch05",
  "places": ["ur", "harran", "khalil", "makkah"],
  "summary": "3–5 جمل محكمة",
  "events": [ { "t": "محاجّة قومه وتحطيم الأصنام", "ref": "21:51-70" } ],
  "signs": [ { "t": "جعل الله النار بردًا وسلامًا", "ref": "21:69" } ],
  "virtues": [ { "t": "اتخذه الله خليلًا", "ref": "4:125" } ],
  "lessons": [ "درس", "درس" ],
  "stories": [ "ch05-s01", "ch05-s05" ]
}
```
`events`/`signs`/`virtues` items may use `"src"` (a hadith source string) instead of `"ref"` when the basis is a sahih hadith.
`stories` = up to 8 ids of the most relevant EXISTING stories (read the chapter file). Quran mention counts are computed by the build — do not write counts.

### TERM
```json
{ "id": "israiliyat", "term": "الإسرائيليات", "group": "علوم الحديث | علوم القرآن والتفسير | العقيدة | التاريخ والسيرة | أهل الكتاب | الجغرافيا والأمم",
  "def": "تعريف محكم في 2–4 جمل", "see": ["ahl-al-kitab"] }
```

### EVENT
```json
{ "id": "badr", "t": "غزوة بدر الكبرى", "y": 624, "date": "17 رمضان 2هـ / مارس 624م", "certainty": "قطعي | راجح | تقريبي | ظني",
  "group": "الأنبياء | البعثة والسيرة | الخلافة الراشدة | الدول | العصر الحديث", "ch": "ch11", "ref": "3:123", "note": "سطر اختياري" }
```
`y` = Gregorian year as a number (negative for BCE), or `null` when no date can be given (keep the relative order with `"order"`: an integer).
