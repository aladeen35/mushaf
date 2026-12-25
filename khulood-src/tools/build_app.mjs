// Builds the web app into ../khulood: JS bundle, CSS, fonts, icon sprite, index.html, service worker.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.resolve(process.env.KHULOOD_OUT || path.join(ROOT, "..", "khulood"));
const VER = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version;
const NM = path.join(ROOT, "node_modules");
const rel = (p) => path.relative(OUT, p);

// 1. JavaScript bundle
await build({ entryPoints: [path.join(ROOT, "app/main.js")], bundle: true, minify: true, format: "iife", target: ["es2019"],
  outfile: path.join(OUT, "js/app.js"), charset: "utf8", legalComments: "none", logLevel: "warning" });
fs.copyFileSync(path.join(ROOT, "static/android-tts.js"), path.join(OUT, "js/android-tts.js"));
for (const f of ["core.js", "audio.js", "reader.js", "book3d.js", "explore.js"]) fs.rmSync(path.join(OUT, "js", f), { force: true });

// 2. CSS: tokens + base + views, minified
const css = ["tokens.css", "base.css", "views.css"].map((f) => fs.readFileSync(path.join(ROOT, "styles", f), "utf8")).join("\n").replace(/@charset[^;]+;/g, "");
const min = await build({ stdin: { contents: css, loader: "css" }, minify: true, write: false, target: ["chrome80", "safari13"], logLevel: "error" });
fs.writeFileSync(path.join(OUT, "css/app.css"), '@charset "utf-8";' + min.outputFiles[0].text);

// 3. fonts referenced by tokens.css
const fontDir = path.join(OUT, "fonts");
fs.rmSync(fontDir, { recursive: true, force: true }); fs.mkdirSync(fontDir, { recursive: true });
const SRC = { "readex-pro": "@fontsource-variable/readex-pro", "noto-naskh-arabic": "@fontsource/noto-naskh-arabic", "amiri-quran": "@fontsource/amiri-quran", "amiri": "@fontsource/amiri" };
const fonts = [...new Set([...css.matchAll(/fonts\/([\w-]+\.woff2)/g)].map((m) => m[1]))];
for (const f of fonts) {
  const pkg = Object.entries(SRC).find(([k]) => f.startsWith(k + "-") && !(k === "amiri" && f.startsWith("amiri-quran")));
  fs.copyFileSync(path.join(NM, pkg[1], "files", f), path.join(fontDir, f));
}

// 4. Lucide icon sprite: every quoted name in the app source that is a Lucide icon
const ICONS = path.join(NM, "lucide-static/icons");
const src = fs.readdirSync(path.join(ROOT, "app"), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(ROOT, "app", f), "utf8")).join("\n")
  + fs.readFileSync(path.join(ROOT, "templates/index.html"), "utf8");
const names = new Set([...src.matchAll(/["'#]i?-?([a-z][a-z0-9-]+)["'"]/g)].map((m) => m[1]).concat([...src.matchAll(/#i-([a-z0-9-]+)/g)].map((m) => m[1])));
const used = [...names].filter((n) => fs.existsSync(path.join(ICONS, n + ".svg"))).sort();
const symbols = used.map((n) => {
  const body = fs.readFileSync(path.join(ICONS, n + ".svg"), "utf8").replace(/<!--[\s\S]*?-->/g, "").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/\s+/g, " ").trim();
  return `<symbol id="i-${n}" viewBox="0 0 24 24">${body}</symbol>`;
}).join("");
const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true"><defs><style>symbol{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}</style></defs>${symbols}</svg>`;

// 5. index.html
fs.writeFileSync(path.join(OUT, "index.html"), fs.readFileSync(path.join(ROOT, "templates/index.html"), "utf8").replace("<!--SPRITE-->", sprite).replaceAll("__VER__", VER));

// 6. emblem image (crisper small avatar)
const emb = path.join(OUT, "img/khulood-emblem.webp");
execFileSync("python3", ["-c", `from PIL import Image; im=Image.open(${JSON.stringify(path.join(OUT, "img/khulood-logo.webp"))}).convert("RGB"); im.resize((216,216), Image.LANCZOS).save(${JSON.stringify(emb)}, "WEBP", quality=92)`]);

// 7. service worker: app shell precache, network-first so updates arrive
const shell = ["./", "index.html", "css/app.css", "js/app.js", "js/android-tts.js", "firebase-config.js", "manifest.webmanifest", "about.html", "privacy.html",
  "data/book.js", "data/quran.js", "data/hadith.js", "data/extra.js", "img/khulood-logo.webp", "img/khulood-emblem.webp", "img/bushra-tech.webp",
  "vendor/d3.min.js", "vendor/topojson-client.min.js", "vendor/countries-50m.json", ...fonts.map((f) => "fonts/" + f)].filter((f) => f === "./" || fs.existsSync(path.join(OUT, f)));
fs.writeFileSync(path.join(OUT, "sw.js"), `/* Khulood ${VER}: offline cache. Network first, so updates arrive; cache when offline. */
const V = "khulood-${VER}";
const SHELL = ${JSON.stringify(shell)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
`);
const kb = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + " KB";
console.log(`built ${VER} → ${rel(OUT) || OUT}: app.js ${kb("js/app.js")}, app.css ${kb("css/app.css")}, ${fonts.length} fonts, ${used.length} icons`);
