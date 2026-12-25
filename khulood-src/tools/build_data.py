#!/usr/bin/env python3
"""Builds ../khulood/data/*.js from content/ and the verified Quran text.

- merges chapters/chNN.json with chapters/chNN.more.json and extra/quiz-more.json
- checks every story, Quran reference, hadith chip, quiz and cross-reference
- injects nothing into the text: {{q:…}}/{{qt:…}}/{{h:…}} stay as markup, the app renders them
- computes indexes straight from the data: prophet-name counts in the Quran (from the mushaf text),
  verse index, hadith usage, sources index
Usage: python3 tools/build_data.py
"""
import glob, json, os, re, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, "content")
OUT = os.environ.get("KHULOOD_DATA_OUT") or os.path.join(ROOT, "..", "khulood", "data")
QURAN = os.path.join(ROOT, "node_modules", "quran-json", "dist", "quran.json")

CATS = {"islamic", "israiliyat", "history", "christian", "popular"}
MARK = re.compile(r"\{\{(qt|q|h):([^}]+)\}\}")
problems, notes = [], []


def load(p, default=None):
    if not os.path.exists(p):
        return default
    with open(p, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------- Quran
quran = load(QURAN)
SURAH = {s["id"]: s for s in quran}
TEXT = {(s["id"], v["id"]): v["text"] for s in quran for v in s["verses"]}
SURAH_NAMES = {s["id"]: s["name"] for s in quran}


def parse_ref(ref):
    m = re.fullmatch(r"\s*(\d+)\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*", str(ref))
    if not m:
        return None
    s, a, b = int(m[1]), int(m[2]), int(m[3] or m[2])
    if s not in SURAH or a < 1 or b > SURAH[s]["total_verses"] or b < a:
        return None
    return s, a, b


used = set()


def use_ref(ref, where):
    r = parse_ref(ref)
    if not r:
        problems.append(f"bad Quran ref '{ref}' in {where}")
        return None
    for i in range(r[1], r[2] + 1):
        used.add((r[0], i))
    return r


# ---------------------------------------------------------------- content
chapters = []
for path in sorted(glob.glob(os.path.join(C, "chapters", "ch[0-9][0-9].json"))):
    ch = load(path)
    more = load(path[:-5] + ".more.json", {}) or {}
    if isinstance(more, list):
        more = {"stories": more}
    ch["stories"] = ch.get("stories", []) + more.get("stories", [])
    ch["hadiths"] = ch.get("hadiths", []) + more.get("hadiths", [])
    ch["quiz"] = ch.get("quiz", []) + more.get("quiz", [])
    chapters.append(ch)

quiz_more = load(os.path.join(C, "extra", "quiz-more.json"), {}) or {}
for ch in chapters:
    ch["quiz"] += quiz_more.get(ch["id"], [])

hadith = {}
for h in load(os.path.join(C, "extra", "hadiths.json"), []):
    hadith[h["id"]] = h
for ch in chapters:
    for h in ch["hadiths"]:
        hadith.setdefault(h["id"], h)

story_ids = {}
for ch in chapters:
    for i, st in enumerate(ch["stories"]):
        sid = st.get("id")
        if not sid or sid in story_ids:
            problems.append(f"duplicate or missing story id {sid!r} in {ch['id']} (renamed)")
            sid = st["id"] = f"{ch['id']}-z{i + 1:02d}"
        story_ids[sid] = ch["id"]
        if st.get("cat") not in CATS:
            problems.append(f"bad cat {st.get('cat')!r} in {sid}")
            st["cat"] = "history"
        if isinstance(st.get("body"), str):
            st["body"] = [st["body"]]
        if st["cat"] in ("israiliyat", "popular", "christian") and not st.get("critique"):
            notes.append(f"no critique on {st['cat']} story {sid}")


def strings(obj):
    if isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, str):
        yield obj


def scan(obj, where, on_q=None, on_h=None):
    for s in strings(obj):
        for kind, val in MARK.findall(s):
            val = val.strip()
            if kind in ("q", "qt"):
                r = use_ref(val, where)
                if r and on_q:
                    on_q(r)
            elif val not in hadith:
                problems.append(f"unknown hadith chip '{val}' in {where}")
            elif on_h:
                on_h(val)


verse_use = defaultdict(set)     # "s:a" -> story ids / chapter ids
hadith_use = defaultdict(set)    # hadith id -> story ids


def add_verses(r, owner):
    for i in range(r[1], r[2] + 1):
        verse_use[f"{r[0]}:{i}"].add(owner)


for ch in chapters:
    for sec in ch.get("sections", []):
        for ref in sec.get("refs", []):
            r = use_ref(ref, ch["id"])
            if r:
                add_verses(r, ch["id"])
    scan({k: v for k, v in ch.items() if k != "stories"}, ch["id"], lambda r, o=ch["id"]: add_verses(r, o))
    for st in ch["stories"]:
        for ref in st.get("refs", []):
            r = use_ref(ref, st["id"])
            if r:
                add_verses(r, st["id"])
        scan(st, st["id"], lambda r, o=st["id"]: add_verses(r, o), lambda h, o=st["id"]: hadith_use[h].add(o))
    for k, q in enumerate(ch["quiz"]):
        if not (isinstance(q.get("options"), list) and 0 <= q.get("answer", -1) < len(q["options"])):
            problems.append(f"bad quiz {ch['id']}#{k}")

# ---------------------------------------------------------------- extras
compare = load(os.path.join(C, "extra", "compare.json"), []) + (load(os.path.join(C, "extra", "compare-more.json"), []) or [])
seen = set()
for c in compare:
    if c["id"] in seen:
        problems.append(f"duplicate compare id {c['id']}")
    seen.add(c["id"])
    scan(c, "compare:" + c["id"])
tree = load(os.path.join(C, "extra", "tree.json"))
places = load(os.path.join(C, "extra", "places.json"))
place_ids = {p["id"] for p in places}
journeys = load(os.path.join(C, "extra", "journeys.json"), [])
for j in journeys:
    for r in j.get("refs", []):
        use_ref(r, "journey:" + j["id"])
    scan(j, "journey:" + j["id"])
glossary = load(os.path.join(C, "extra", "glossary.json"), []) or []
gids = {g["id"] for g in glossary}
for g in glossary:
    for s in g.get("see", []):
        if s not in gids:
            notes.append(f"glossary {g['id']}: see '{s}' not found (dropped)")
    g["see"] = [s for s in g.get("see", []) if s in gids]
chronology = load(os.path.join(C, "extra", "chronology.json"), []) or []
for e in chronology:
    if e.get("ref"):
        if not use_ref(e["ref"], "chronology:" + e.get("id", "?")):
            e.pop("ref")
    if e.get("ch") and e["ch"] not in {c["id"] for c in chapters}:
        e.pop("ch")

# ---------------------------------------------------------------- prophets: profiles + counts from the mushaf
DIAC = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")


def norm(t):
    return DIAC.sub("", t.replace("\u0671", "\u0627"))


TOK = {k: norm(v).split() for k, v in TEXT.items()}
P = "[وفبلكي]{0,2}"
NAMES = {
    "adam": (f"^{P}(?:ء?ا|أ)دم$", 25), "idris": (f"^{P}إدريس$", 2), "nuh": (f"^{P}نوحا?$", 43),
    "hud": (f"^{P}هودا?$", 7), "salih": (f"^{P}صا?لحا?$", 9), "ibrahim": (f"^{P}إبره(?:ي)?م$", 69),
    "lut": (f"^{P}لوطا?$", 27), "ismail": (f"^{P}إسمعيل$", 12), "ishaq": (f"^{P}إسحق$", 17),
    "yaqub": (f"^{P}يعقوب$", 16), "yusuf": (f"^{P}يوسف$", 27), "shuayb": (f"^{P}شعيبا?$", 11),
    "ayyub": (f"^{P}أيوب$", 4), "musa": (f"^{P}موسى$", 136), "harun": (f"^{P}هرون$", 20),
    "dawud": (f"^{P}داود$", 16), "sulayman": (f"^{P}سليمن$", 17), "ilyas": (f"^{P}إلياس$", 2),
    "alyasa": ("^و?اليسع$", 2), "yunus": (f"^{P}يونس$", 4), "zakariya": (f"^{P}زكريا$", 7),
    "yahya": (f"^{P}يحيى$", 5), "isa": (f"^{P}عيسى$", 25), "muhammad": (f"^{P}محمد$", 4),
    "maryam": (f"^{P}مريم$", 34), "luqman": (f"^{P}لقمن$", 2), "uzayr": (f"^{P}عزير$", 1), "talut": (f"^{P}طالوت$", 2),
}
BIGRAM = {"dhulkifl": (("ذا", "وذا", "ذو", "وذو", "ذي", "يذا"), "الكفل", 2), "dhulqarnayn": (("ذا", "وذا", "ذو", "ذي", "يذا"), "القرنين", 3)}
# homographs that are not the prophet's name
EXCLUDE = {"hud": {(2, 111), (2, 135), (2, 140)}, "yahya": {(8, 42), (20, 74), (87, 13)}}
ONLY = {"salih": {(7, 73), (7, 75), (7, 77), (11, 61), (11, 62), (11, 66), (11, 89), (26, 142), (27, 45)}}

mentions = {}
for pid, (pat, expect) in NAMES.items():
    rx = re.compile(pat)
    hits = []
    for key, toks in TOK.items():
        if key in EXCLUDE.get(pid, ()) or (pid in ONLY and key not in ONLY[pid]):
            continue
        n = sum(1 for t in toks if rx.match(t))
        if n:
            hits.append((key, n))
    mentions[pid] = (hits, expect)
for pid, (pre, word, expect) in BIGRAM.items():
    hits = []
    for key, toks in TOK.items():
        n = sum(1 for i, t in enumerate(toks) if t == word and i and toks[i - 1] in pre)
        if n:
            hits.append((key, n))
    mentions[pid] = (hits, expect)

counts = {}
for pid, (hits, expect) in mentions.items():
    total = sum(n for _, n in hits)
    keys = sorted(k for k, _ in hits)
    for k in keys:
        used.add(k)
    counts[pid] = {"count": total, "verses": [f"{s}:{a}" for s, a in keys],
                   "surahs": len({s for s, _ in keys}), "top": [s for s, _ in Counter(s for s, _ in keys).most_common(3)]}
    if total != expect:
        notes.append(f"mention count {pid}: computed {total}, commonly cited {expect}")

prophets = load(os.path.join(C, "extra", "prophets.json"), []) or []
for p in prophets:
    where = "prophet:" + p.get("id", "?")
    for k in ("events", "signs", "virtues"):
        for it in p.get(k, []):
            if it.get("ref") and not use_ref(it["ref"], where):
                it.pop("ref")
    p["places"] = [x for x in p.get("places", []) if x in place_ids]
    bad = [s for s in p.get("stories", []) if s not in story_ids]
    if bad:
        notes.append(f"{where}: unknown story ids {bad} (dropped)")
    p["stories"] = [s for s in p.get("stories", []) if s in story_ids]
    if p.get("id") in counts:
        p["quran"] = counts[p["id"]]

# ---------------------------------------------------------------- sources index
SOURCES = [
    ("القرآن الكريم", r"^سورة|القرآن الكريم|سور "), ("صحيح البخاري", r"البخاري"), ("صحيح مسلم", r"(^|[\s،,(و])مسلم($|[\s،,)\d])|صحيح مسلم"),
    ("سنن أبي داود", r"أبي داود|أبو داود"), ("جامع الترمذي", r"الترمذي"), ("سنن النسائي", r"النسائي"), ("سنن ابن ماجه", r"ابن ماجه"),
    ("مسند أحمد", r"مسند أحمد|المسند|رواه أحمد|(^|[\s،,(و])أحمد($|[\s،,)\d])"), ("موطأ مالك", r"الموطأ|موطأ"),
    ("تفسير الطبري", r"تفسير الطبري|جامع البيان"), ("تاريخ الطبري", r"تاريخ الطبري|تاريخ الرسل والملوك|الطبري في تاريخه"),
    ("البداية والنهاية", r"البداية والنهاية"), ("تفسير ابن كثير", r"تفسير ابن كثير|تفسير القرآن العظيم"), ("قصص الأنبياء لابن كثير", r"قصص الأنبياء"),
    ("سيرة ابن هشام", r"ابن هشام"), ("ابن إسحاق", r"ابن إسحاق"), ("طبقات ابن سعد", r"ابن سعد|الطبقات الكبرى"), ("الواقدي", r"الواقدي"),
    ("سير أعلام النبلاء", r"سير أعلام النبلاء"), ("مقدمة ابن خلدون", r"ابن خلدون"), ("ابن تيمية", r"ابن تيمية"), ("ابن القيم", r"ابن القيم"),
    ("عرائس المجالس (الثعلبي)", r"الثعلبي|عرائس المجالس"), ("قصص الكسائي", r"الكسائي"), ("مروج الذهب (المسعودي)", r"المسعودي|مروج الذهب"),
    ("معجم البلدان (ياقوت)", r"ياقوت|معجم البلدان"), ("أخبار مكة (الأزرقي)", r"الأزرقي|أخبار مكة"), ("حلية الأولياء", r"حلية الأولياء|أبو نعيم"),
    ("تاريخ دمشق (ابن عساكر)", r"ابن عساكر"), ("تفسير القرطبي", r"القرطبي"), ("ابن حجر العسقلاني", r"ابن حجر|فتح الباري"),
    ("الألباني", r"الألباني"), ("يوسيفوس", r"يوسيفوس"), ("هيرودوت", r"هيرودوت"),
    ("سفر التكوين", r"سفر التكوين|التكوين \d|التكوين:"), ("سفر الخروج", r"سفر الخروج|الخروج \d"), ("أسفار صموئيل والملوك", r"صموئيل|سفر الملوك|الملوك الأول|الملوك الثاني"),
    ("الأناجيل", r"إنجيل|متى \d|لوقا|مرقس|يوحنا \d"), ("رسائل العهد الجديد", r"رسالة|أعمال الرسل|العبرانيين|رومية|كورنثوس|غلاطية"),
    ("المدراش والتلمود", r"مدراش|المدراش|التلمود|المشناه"), ("الآثار والنقوش", r"نقش|نقوش|حفريات|اليونسكو|الآثار|ألواح|لوح"),
]
SRC_RX = [(name, re.compile(rx)) for name, rx in SOURCES]
sources = defaultdict(list)
for ch in chapters:
    for st in ch["stories"]:
        src = st.get("source", "")
        hit = False
        for name, rx in SRC_RX:
            if rx.search(src):
                sources[name].append(st["id"])
                hit = True
        if not hit:
            sources["مصادر أخرى"].append(st["id"])

# ---------------------------------------------------------------- write
os.makedirs(OUT, exist_ok=True)


def dump(var, obj, fname):
    with open(os.path.join(OUT, fname), "w", encoding="utf-8") as f:
        f.write(f"window.{var}=")
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")


ayat = {f"{s}:{a}": TEXT[(s, a)] for (s, a) in sorted(used)}
dump("BOOK", {"chapters": chapters}, "book.js")
dump("QURAN", {"ayat": ayat, "surahs": SURAH_NAMES, "lengths": {s: SURAH[s]["total_verses"] for s in SURAH}}, "quran.js")
dump("HADITH", hadith, "hadith.js")
dump("EXTRA", {
    "compare": compare, "tree": tree, "places": places, "journeys": journeys,
    "prophets": prophets, "mentions": counts, "glossary": glossary, "chronology": chronology,
    "index": {
        "verses": {k: sorted(v) for k, v in sorted(verse_use.items(), key=lambda kv: tuple(map(int, kv[0].split(":"))))},
        "hadith": {k: sorted(v) for k, v in hadith_use.items()},
        "sources": dict(sorted(sources.items(), key=lambda kv: -len(kv[1]))),
    },
}, "extra.js")

words = sum(len(s.split()) for ch in chapters for s in strings(ch))
nst = sum(len(c["stories"]) for c in chapters)
cats = Counter(s["cat"] for c in chapters for s in c["stories"])
print(f"chapters={len(chapters)} stories={nst} words≈{words} pages≈{words // 250} quiz={sum(len(c['quiz']) for c in chapters)}")
print(f"ayat in file={len(ayat)} hadith={len(hadith)} compare={len(compare)} prophets={len(prophets)} glossary={len(glossary)} chronology={len(chronology)} journeys={len(journeys)}")
print("by category:", dict(cats))
print("mentions:", {k: v["count"] for k, v in counts.items()})
for x in notes:
    print("  note:", x)
if problems:
    print(f"\n{len(problems)} problem(s):")
    for x in problems[:60]:
        print("  -", x)
    sys.exit(1 if "--strict" in sys.argv else 0)
