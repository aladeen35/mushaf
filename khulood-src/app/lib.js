// Small shared helpers: DOM, escaping, icons, geometric pattern, Arabic numbers, dates.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Lucide icons are compiled into an inline <symbol> sprite by the build (tools/build_app.mjs).
export const icon = (name, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// RTL direction helpers: "back" points right, "forward" points left.
export const BACK = "arrow-right";
export const NEXT = "chevron-left";
export const PREV = "chevron-right";

export function readJSON(k, d) {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; }
}
export function writeJSON(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory only */ }
}

export const fmt = (n) => Number(n).toLocaleString("en-US");
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return today(d); }

// Seeded pick, stable for one calendar day.
export function dayHash(key = today()) {
  let h = 2166136261;
  for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function shuffle(arr, seed = Math.random() * 1e9) {
  const a = arr.slice();
  let s = seed >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// An eight-point star lattice drawn as an SVG tile: sharp at any screen density.
export function patternURI(color = "#ffffff", opacity = 0.09, size = 56) {
  const c = size / 2, r = size * 0.3, r2 = r * 0.42;
  const pt = (a, rad) => `${(c + rad * Math.cos(a)).toFixed(2)},${(c + rad * Math.sin(a)).toFixed(2)}`;
  const square = (rot) => [0, 1, 2, 3].map((i) => pt(rot + i * Math.PI / 2 + Math.PI / 4, r)).join(" ");
  const star = Array.from({ length: 16 }, (_, i) => pt(i * Math.PI / 8 - Math.PI / 2, i % 2 ? r * 0.62 : r)).join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<g fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1">` +
    `<polygon points="${square(0)}"/><polygon points="${square(Math.PI / 4)}"/><polygon points="${star}"/>` +
    `<circle cx="${c}" cy="${c}" r="${r2.toFixed(2)}"/>` +
    `<path d="M0 0L${(c - r * .7).toFixed(1)} ${(c - r * .7).toFixed(1)}M${size} 0L${(c + r * .7).toFixed(1)} ${(c - r * .7).toFixed(1)}M0 ${size}L${(c - r * .7).toFixed(1)} ${(c + r * .7).toFixed(1)}M${size} ${size}L${(c + r * .7).toFixed(1)} ${(c + r * .7).toFixed(1)}"/>` +
    `</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Progress ring as inline SVG.
export function ring(pct, size = 92, stroke = 9, label = "") {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<svg class="ringsvg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8cf68"/><stop offset="1" stop-color="#e2a32a"/></linearGradient></defs>
    <circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
    <circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-size="${Math.round(size / 4.6)}">${esc(label)}</text></svg>`;
}

// Load a vendor script once (d3/topojson are only needed by the tree and the map).
const loaded = {};
export function loadScript(src) {
  if (!loaded[src]) loaded[src] = new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });
  return loaded[src];
}
export const loadD3 = () => loadScript("vendor/d3.min.js").then(() => loadScript("vendor/topojson-client.min.js"));
