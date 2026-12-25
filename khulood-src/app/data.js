// Content access: chapters, stories, Quran text, hadith, extras and the inline markup renderer.
import { esc } from "./lib.js";

const BOOK = window.BOOK || { chapters: [] };
export const QURAN = window.QURAN || { ayat: {}, surahs: {}, lengths: {} };
export const HADITH = window.HADITH || {};
export const X = window.EXTRA || {};

export const chapters = BOOK.chapters;
export const chapterById = Object.fromEntries(chapters.map((c) => [c.id, c]));
export const storyIndex = {};
export const allStories = [];
chapters.forEach((c) => (c.stories || []).forEach((s) => { storyIndex[s.id] = { story: s, chapter: c }; allStories.push(s); }));

export const CATS = {
  islamic: { name: "مصادر إسلامية", color: "أخضر", short: "القرآن والسنة الصحيحة وآثار الصحابة", badge: "green" },
  israiliyat: { name: "إسرائيليات", color: "أحمر", short: "منقول عن أهل الكتاب، يُعرض مع نقده", badge: "red" },
  history: { name: "كتب التاريخ", color: "أزرق", short: "مؤرخون عرب وغربيون وعلم الآثار", badge: "blue" },
  christian: { name: "التراث المسيحي", color: "أسود", short: "الأناجيل وتقاليد الكنيسة", badge: "navy" },
  popular: { name: "قصص شعبية", color: "برتقالي", short: "متداولة بلا أصل صحيح", badge: "orange" },
};
export const SUBCAT = { quran: "القرآن الكريم", hadith: "السنة النبوية", sahaba: "آثار الصحابة", arabic: "تاريخ عربي", western: "تاريخ غربي", archaeology: "آثار وحفريات" };

// one colour family per era so lists read like a timeline
export const eraTint = (n) => n <= 4 ? ["#e0a43a", "#c27a12"] : n <= 6 ? ["#e57f4a", "#b8501f"] : n <= 9 ? ["#4f86d6", "#2a5ea8"]
  : n <= 11 ? ["#38a873", "#17784a"] : n <= 14 ? ["#3aa6b4", "#1d7783"] : ["#8b6fd6", "#5b45a8"];
export const eraGrad = (n) => `linear-gradient(145deg,${eraTint(n).join(",")})`;

/* ---------- Quran ---------- */
export function parseRef(ref) {
  const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(String(ref).replace(/\s/g, "").replace("–", "-"));
  return m ? { s: +m[1], a: +m[2], b: +(m[3] || m[2]) } : null;
}
export const surahName = (s) => (QURAN.surahs && QURAN.surahs[s]) || "سورة " + s;
export function refLabel(ref) {
  const r = parseRef(ref);
  return r ? `${surahName(r.s)}: ${r.a}${r.b !== r.a ? "–" + r.b : ""}` : String(ref);
}
export function ayatOf(ref) {
  const r = parseRef(ref);
  if (!r) return [];
  const out = [];
  for (let i = r.a; i <= r.b; i++) { const t = QURAN.ayat[`${r.s}:${i}`]; if (t) out.push({ s: r.s, a: i, t }); }
  return out;
}

/* ---------- inline markup: {{q:…}} {{qt:…}} {{h:…}} ---------- */
const MARK = /\{\{(qt|q|h):([^}]+)\}\}/g;
export function rich(text) {
  return esc(text).replace(MARK, (m, kind, val) => {
    val = val.trim();
    if (kind === "h") {
      const h = HADITH[val];
      return h ? `<button class="ref h" data-h="${esc(val)}">${esc(h.title || "حديث")}</button>` : "";
    }
    if (kind === "qt") {
      const txt = ayatOf(val).map((x) => x.t).join(" ۝ ");
      return `<span class="ayah-inline" data-q="${esc(val)}">${esc(txt)}</span> <button class="ref" data-q="${esc(val)}">${esc(refLabel(val))}</button>`;
    }
    return `<button class="ref" data-q="${esc(val)}">${esc(refLabel(val))}</button>`;
  });
}
export const plain = (text) => String(text || "").replace(MARK, (m, k, v) => (k === "qt" ? ayatOf(v.trim()).map((x) => x.t).join(" ") : ""));
export const refChip = (r) => `<button class="ref" data-q="${esc(r)}">${esc(refLabel(r))}</button>`;

/* ---------- stories ---------- */
export const storyWords = (s) => plain([...(s.body || []), s.critique || ""].join(" ")).split(/\s+/).filter(Boolean).length;
export const readingMinutes = (words) => Math.max(1, Math.round(words / 170));
export function excerpt(s, n = 40) {
  const w = plain((s.body || [])[0] || "").split(/\s+/);
  return w.slice(0, n).join(" ") + (w.length > n ? "…" : "");
}
export function countCats(ch) {
  const c = {};
  (ch.stories || []).forEach((s) => (c[s.cat] = (c[s.cat] || 0) + 1));
  return c;
}
export const catBar = (ch, cls = "mini") => {
  const cnt = countCats(ch), tot = (ch.stories || []).length || 1;
  return `<span class="${cls}">${Object.keys(CATS).map((k) => cnt[k] ? `<i style="flex:${cnt[k] / tot};background:var(--c-${k})"></i>` : "").join("")}</span>`;
};

/* ---------- extras ---------- */
export const compare = X.compare || [];
export const tree = X.tree || { nodes: [], edges: [], timeline: [] };
export const places = X.places || [];
export const journeys = X.journeys || [];
export const prophets = X.prophets || [];
export const mentions = X.mentions || {};
export const glossary = X.glossary || [];
export const chronology = X.chronology || [];
export const INDEX = X.index || { verses: {}, hadith: {}, sources: {} };
export const prophetById = Object.fromEntries(prophets.map((p) => [p.id, p]));

export function gradeClass(g = "") {
  if (/موضوع|لا أصل|باطل|مكذوب/.test(g)) return "fabricated";
  if (/ضعيف|منكر|واه/.test(g)) return "weak";
  if (/حسن/.test(g)) return "hasan";
  if (/صحيح|متفق|قطعي/.test(g)) return "sahih";
  return "other";
}
export const GRADES = { sahih: "صحيح", hasan: "حسن", weak: "ضعيف", fabricated: "موضوع أو لا أصل له", other: "أخرى" };
export function collectionOf(id = "") {
  const k = id.split("-")[0];
  return { bukhari: "البخاري", muslim: "مسلم", abudawud: "أبو داود", tirmidhi: "الترمذي", nasai: "النسائي", ibnmajah: "ابن ماجه", ahmad: "أحمد", malik: "مالك" }[k] || "أخرى";
}
