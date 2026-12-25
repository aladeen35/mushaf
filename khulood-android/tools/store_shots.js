// Renders Google Play listing graphics from the real app.
// Usage: node tools/store_shots.js <base-url-of-khulood> <out-dir>
//   e.g. node tools/store_shots.js http://localhost:8766/khulood store/graphics
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = process.argv[2];
const OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const FONTS = path.join(__dirname, "../../khulood/fonts");
const font = (f) => "data:font/woff2;base64," + fs.readFileSync(path.join(FONTS, f)).toString("base64");

// Make the page behave as it does inside the Android app (status/nav bar insets, no web-only links).
const inApp = `window.AndroidTTS = { available: () => true, speak() {}, stop() {} };
  addEventListener('DOMContentLoaded', () => { const r = document.documentElement.style;
    r.setProperty('--safe-t', '24px'); r.setProperty('--safe-b', '16px'); document.documentElement.classList.add('in-app'); });`;

const SHOTS = [
  { id: "01-home", hash: "#home", ar: "موسوعة الأنبياء والصالحين", sub: "١٨ تبويبًا وأكثر من ٧٠٠ قصة من بداية الخلق إلى العصر الحاضر" },
  { id: "02-colors", hash: "#read-ch05", scroll: ".story:nth-of-type(2)", ar: "كل قصة بلون مصدرها", sub: "القرآن والسنة بالأخضر، والإسرائيليات بالأحمر، والتاريخ بالأزرق" },
  { id: "03-book", hash: "#book-ch07-p3", wait: 1600, ar: "كتاب تُقلَّب صفحاته", sub: "اقرأ كأنك تمسك كتابًا حقيقيًا، أو كمقالات بسيطة" },
  { id: "03b-chapters", hash: "#chapters", ar: "١٨ تبويبًا مرتبة زمنيًا", sub: "من بداية الخلق إلى العصر الحاضر، مع مصادر كل تبويب" },
  // (Play allows 8 phone shots)   { id: "04-verse", hash: "#read-ch03", click: ".sec .ref", ar: "الآيات بالرسم العثماني", sub: "اضغط على أي آية لتقرأها وتستمع إلى تلاوتها" },
  { id: "05-compare", hash: "#compare-dhabih", ar: "المقارنة بين الروايات", sub: "الحدث الواحد في القرآن والإسرائيليات والتاريخ والتراث المسيحي" },
  { id: "06-tree", hash: "#tree", wait: 1500, click: ".tnode.seal", ar: "شجرة الأنساب والتسلسل", sub: "الثابت بخط متصل، والمختلف فيه بخط متقطع" },
  { id: "07-prophets", hash: "#prophet-musa", ar: "الأنبياء في القرآن", sub: "ملف لكل نبي، وكم مرة ورد اسمه، وكل آية ذُكر فيها" },
  { id: "09-journeys", hash: "#atlas-hijra", wait: 1800, ar: "رحلات الأنبياء على الخريطة", sub: "من رحلة إبراهيم إلى الهجرة النبوية، بمحطات موثقة" },
];

async function raw(browser, s, w, h, scale) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: true, hasTouch: true,
    colorScheme: s.dark ? "dark" : "light" });
  await ctx.addInitScript(inApp);
  const p = await ctx.newPage();
  // a bookmark so the home screen shows "continue reading"
  await p.goto(BASE + "/index.html#home");
  await p.evaluate(() => localStorage.setItem("mws.user", JSON.stringify({ favorites: {}, bookmarks: {}, quiz: { ch01: 3 }, progress: { lastChapter: "ch05", lastStory: "ch05-s51", mode: "read", ts: 1 } })));
  await p.goto(BASE + "/index.html" + s.hash);
  await p.waitForTimeout(s.wait || 900);
  if (s.scroll) await p.evaluate((sel) => { const e = document.querySelector(sel); if (e) { e.scrollIntoView({ block: "start" }); scrollBy(0, -70); } }, s.scroll);
  if (s.click) { await p.locator(s.click).first().dispatchEvent("click"); await p.waitForTimeout(700); }
  const buf = await p.screenshot();
  await ctx.close();
  return buf;
}

async function frame(browser, s, img, W, H, phoneW) {
  const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const b64 = img.toString("base64");
  await p.setContent(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>
    @font-face{font-family:T;src:url(${font("readex-pro-arabic-wght-normal.woff2")})}
    @font-face{font-family:T2;src:url(${font("readex-pro-arabic-wght-normal.woff2")})}
    @font-face{font-family:A;src:url(${font("amiri-arabic-700-normal.woff2")})}
    body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(900px 500px at 80% 0,#4b7bc0,transparent 60%),linear-gradient(165deg,#1b3a6b,#10234a);display:flex;flex-direction:column;align-items:center}
    h1{font-family:A;color:#fff;font-size:${W * 0.072}px;margin:${H * 0.045}px 40px 0;text-align:center;line-height:1.35}
    p{font-family:T2;color:#f6e7bf;font-size:${W * 0.036}px;margin:${H * 0.012}px 60px 0;text-align:center;line-height:1.6}
    .ph{margin-top:${H * 0.035}px;width:${phoneW}px;border-radius:${phoneW * 0.08}px;padding:${phoneW * 0.025}px;background:#0c1a33;box-shadow:0 30px 80px rgba(0,0,0,.45),0 0 0 3px #f2b740}
    .ph img{display:block;width:100%;border-radius:${phoneW * 0.06}px}
  </style></head><body><h1>${s.ar}</h1><p>${s.sub}</p><div class="ph"><img src="data:image/png;base64,${b64}"></div></body></html>`);
  await p.waitForTimeout(400);
  const out = await p.screenshot();
  await p.close();
  return out;
}

async function feature(browser) {
  const p = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  const logo = fs.readFileSync(path.join(__dirname, "../store/graphics/icon-512.png")).toString("base64");
  await p.setContent(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>
    @font-face{font-family:A;src:url(${font("amiri-arabic-700-normal.woff2")})}
    @font-face{font-family:T;src:url(${font("readex-pro-arabic-wght-normal.woff2")})}
    body{margin:0;width:1024px;height:500px;overflow:hidden;display:flex;align-items:center;gap:56px;padding:0 70px;box-sizing:border-box;
      background:radial-gradient(700px 420px at 85% 10%,#4b7bc0,transparent 60%),linear-gradient(160deg,#1b3a6b,#10234a);border-bottom:10px solid #f2b740}
    img{width:300px;height:300px;border-radius:44px;box-shadow:0 20px 50px rgba(0,0,0,.4),0 0 0 4px #f2b740}
    h1{font-family:A;color:#fff;font-size:58px;margin:0;line-height:1.3}
    p{font-family:T;color:#f6e7bf;font-size:25px;margin:14px 0 0;line-height:1.6;white-space:nowrap}
    .k{display:flex;gap:10px;margin-top:22px}.k i{width:46px;height:10px;border-radius:5px}
  </style></head><body><img src="data:image/png;base64,${logo}"><div><h1>موسوعة الأنبياء<br>والرسل والصالحين</h1>
  <p>كل قصة بلون مصدرها، مع كتاب تُقلَّب صفحاته</p>
  <div class="k"><i style="background:#3fbf7f"></i><i style="background:#ff6b5f"></i><i style="background:#6aa8ff"></i><i style="background:#e6e6e6"></i><i style="background:#ffab5c"></i></div></div></body></html>`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, "feature-graphic-1024x500.png") });
  await p.close();
}

(async () => {
  const browser = await chromium.launch();
  await feature(browser);
  for (const s of SHOTS) {
    const phone = await raw(browser, s, 360, 740, 3);
    fs.writeFileSync(path.join(OUT, `raw-phone-${s.id}.png`), phone);
    fs.writeFileSync(path.join(OUT, `phone-${s.id}.png`), await frame(browser, s, phone, 1080, 1920, 690));
  }
  for (const s of SHOTS.filter((x) => ["02-colors", "03b-chapters", "05-compare"].includes(x.id))) {
    const tab = await raw(browser, s, 800, 1280, 2);
    fs.writeFileSync(path.join(OUT, `tablet10-${s.id}.png`), await frame(browser, s, tab, 1600, 2560, 1180));
    const tab7 = await raw(browser, s, 600, 960, 2);
    fs.writeFileSync(path.join(OUT, `tablet7-${s.id}.png`), await frame(browser, s, tab7, 1200, 1920, 860));
  }
  await browser.close();
  console.log("store graphics written to", OUT);
})();
