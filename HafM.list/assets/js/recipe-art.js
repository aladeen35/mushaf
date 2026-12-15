/* Small drawings for the recipe cards, in the style of the Half Million cups (white cup, havan band, ½M mark).
   recipeArt(r) → inline SVG; the shape follows the group (hot cup, iced cup, bottle, ice cream, dessert, box, jug)
   and the colour follows the drink's name. No photos are copied. */
(function () {
  const COL = [
    [/strawberry/i, '#ec8fa6'], [/matcha/i, '#8db86a'], [/hibiscus/i, '#b3263d'], [/passion|peach/i, '#f2b632'],
    [/pistachio/i, '#b8c27f'], [/karak/i, '#c9803f'], [/tea/i, '#b86a24'], [/chocolate|cocoa|pudding/i, '#5a3320'],
    [/americano|drip|espresso|cold brew|freddo/i, '#3d2415'], [/cereal/i, '#d8b17c'], [/latte|cappuccino|flat|cortado|piccolo|signature|affogato|coffee/i, '#c4945f'],
    [/cheesecake|blueberry/i, '#6a5bb0'], [/date/i, '#7a4a2a'], [/tiramisu/i, '#b98a5e'], [/vanilla|cookies/i, '#f0dcb4']
  ];
  const colorOf = n => (COL.find(([re]) => re.test(n)) || [0, '#c4945f'])[1];
  const mark = (x, y, s, fill) => `<text x="${x}" y="${y}" font-family="Almarai,Arial" font-weight="800" font-size="${s}" fill="${fill}" text-anchor="middle" direction="ltr">½M</text>`;
  const foam = (r, c) => /americano|drip|tea|karak|freddo/i.test(r.n) ? '' :
    /chocolate/i.test(r.n) ? `<g fill="#3a2013">${[[44, 25], [52, 23], [58, 27], [48, 29], [63, 24], [40, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`
      : `<path d="M52 21c-4-5-11-1-7 4l7 6 7-6c4-5-3-9-7-4z" fill="#f6ead8" opacity=".95"/>`;
  function hot(r) {
    const c = colorOf(r.n);
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="cw" x1="0" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".75" stop-color="#f3eee6"/><stop offset="1" stop-color="#e2d9cc"/></linearGradient>
      <linearGradient id="bd" x1="0" x2="1"><stop offset="0" stop-color="#f0c98e"/><stop offset="1" stop-color="#d9a866"/></linearGradient></defs>
      <ellipse cx="52" cy="95" rx="28" ry="4" fill="rgba(60,40,20,.15)"/>
      <path d="M22 24 L30 92 Q52 98 74 92 L82 24 Z" fill="url(#cw)"/>
      <path d="M27 62 L30 92 Q52 98 74 92 L77 62 Q52 67 27 62Z" fill="url(#bd)"/>
      <path d="M24 38 Q20 60 29 80" stroke="#bfe3d6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
      ${mark(54, 58, 19, '#2b2622')}
      <ellipse cx="52" cy="24" rx="30" ry="7.5" fill="#fbf7f1"/><ellipse cx="52" cy="24.5" rx="26" ry="5.8" fill="${c}"/>${foam(r, c)}
    </svg>`;
  }
  function iced(r) {
    const c = colorOf(r.n), layer = /strawberry/i.test(r.n) ? `<path d="M30 70 L33 92 Q52 97 71 92 L74 70Z" fill="#8db86a"/>` : '';
    const milk = /latte|signature|cereal|pistachio|matcha|chocolate/i.test(r.n) && !/strawberry/i.test(r.n) ? `<path d="M27 40 L29 54 Q52 58 75 54 L77 40Z" fill="#f3e6d3" opacity=".9"/>` : '';
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="52" cy="96" rx="27" ry="4" fill="rgba(60,40,20,.15)"/>
      <rect x="57" y="2" width="5" height="34" rx="2.5" fill="#2b2622" transform="rotate(12 59 20)"/>
      <path d="M24 28 L33 92 Q52 98 71 92 L80 28Z" fill="${c}" opacity=".92"/>${milk}${layer}
      <g fill="#fff" opacity=".55"><rect x="34" y="34" width="11" height="10" rx="2.5" transform="rotate(-12 39 39)"/><rect x="52" y="38" width="11" height="10" rx="2.5" transform="rotate(10 57 43)"/><rect x="42" y="48" width="10" height="9" rx="2.5"/></g>
      <path d="M24 28 L33 92 Q52 98 71 92 L80 28Z" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.5"/>
      <path d="M29 36 L35 84" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <rect x="20" y="22" width="64" height="7" rx="3.5" fill="#f7f2ea" stroke="#e0d5c4"/>
      <rect x="38" y="64" width="28" height="15" rx="4" fill="#fff" opacity=".9"/>${mark(52, 76, 11, '#2b2622')}
    </svg>`;
  }
  function bottle(r) {
    const c = colorOf(r.n);
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="52" cy="97" rx="22" ry="3.5" fill="rgba(60,40,20,.15)"/>
      <rect x="44" y="4" width="16" height="9" rx="2" fill="#2b2622"/>
      <path d="M45 13 h14 v10 q15 8 15 22 v44 q0 7 -7 7 h-30 q-7 0 -7 -7 v-44 q0 -14 15 -22z" fill="${c}"/>
      <path d="M45 13 h14 v10 q15 8 15 22 v44 q0 7 -7 7 h-30 q-7 0 -7 -7 v-44 q0 -14 15 -22z" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2"/>
      <rect x="34" y="52" width="36" height="24" rx="4" fill="#fbf7f1"/>${mark(52, 69, 13, '#2b2622')}
      <path d="M37 40 v44" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>
    </svg>`;
  }
  function cone(r) {
    const c = colorOf(r.n), top = /chocolate/i.test(r.n) ? '#5a3320' : /cookies|vanilla/i.test(r.n) ? '#f6e7c8' : '#f4e3c3';
    const sauce = /crunch|affogato/i.test(r.n) ? '#8a5a2b' : /cookies/i.test(r.n) ? '#c98a3c' : /chocolate/i.test(r.n) ? '#2e170c' : '#b07a45';
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="52" cy="96" rx="24" ry="3.5" fill="rgba(60,40,20,.15)"/>
      <path d="M30 52 L36 92 Q52 97 68 92 L74 52Z" fill="#9fd3c3"/><path d="M30 52 L32 64 Q52 69 72 64 L74 52Z" fill="#84c6b2"/>
      ${mark(52, 84, 13, '#2b2622')}
      <path d="M28 52 q-2 -14 12 -16 q-2 -14 12 -16 q14 2 12 16 q14 2 12 16z" fill="${top}"/>
      <path d="M34 44 q10 -6 18 0 q8 -6 18 0" stroke="${sauce}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M46 26 q6 -4 12 0" stroke="${sauce}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${/chocolate/i.test(r.n) ? '<path d="M62 14 q8 2 6 10 q-6 0 -8 -6z" fill="#b07a45"/>' : ''}
    </svg>`;
  }
  function dessert(r) {
    const c = colorOf(r.n), cookie = /cookies/i.test(r.n);
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="52" cy="80" rx="40" ry="11" fill="#e9e1d6"/><ellipse cx="52" cy="78" rx="34" ry="8" fill="#f8f4ee"/>
      ${cookie ? `<ellipse cx="52" cy="66" rx="26" ry="11" fill="#c98a3c"/><g fill="#5a3320"><circle cx="44" cy="63" r="2.2"/><circle cx="56" cy="67" r="2.2"/><circle cx="60" cy="60" r="2"/></g><ellipse cx="54" cy="52" rx="11" ry="8" fill="#f6ead2"/>`
        : `<path d="M28 74 V48 q24 -10 48 0 V74 q-24 8 -48 0z" fill="${c}"/><path d="M28 48 q24 -10 48 0 q-24 9 -48 0z" fill="${/cheesecake/i.test(r.n) ? '#4b3f8f' : /tiramisu/i.test(r.n) ? '#6a4a2e' : '#3a2013'}"/>
           <path d="M28 60 q24 8 48 0" stroke="rgba(255,255,255,.35)" stroke-width="3" fill="none"/>`}
      <g fill="#9a6a3a"><ellipse cx="46" cy="44" rx="3.5" ry="2"/><ellipse cx="57" cy="42" rx="3.5" ry="2"/></g>
    </svg>`;
  }
  function box(r) {
    const c = colorOf(r.n);
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="52" cy="96" rx="34" ry="4" fill="rgba(60,40,20,.15)"/>
      <path d="M40 22 q12 -14 24 0" stroke="#2b2622" stroke-width="4" fill="none"/>
      <path d="M18 28 h68 l-4 64 h-60z" fill="#d9b382"/><path d="M18 28 h68 l-1 10 h-66z" fill="#c79d68"/>
      <rect x="30" y="48" width="44" height="26" rx="5" fill="#fbf7f1"/>${mark(52, 67, 15, '#2b2622')}
      <circle cx="78" cy="80" r="9" fill="${c}"/><circle cx="78" cy="80" r="9" fill="none" stroke="#fff" stroke-width="2"/>
    </svg>`;
  }
  function jug(r) {
    const c = colorOf(r.n);
    return `<svg viewBox="0 0 104 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="96" rx="26" ry="3.5" fill="rgba(60,40,20,.15)"/>
      <path d="M72 34 q16 2 14 18 q-2 14 -16 14" stroke="#cfc6b8" stroke-width="5" fill="none"/>
      <path d="M26 20 h46 l-3 70 q-20 6 -40 0z" fill="${c}" opacity=".9"/>
      <path d="M26 20 h46 l-3 70 q-20 6 -40 0z" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="2.5"/>
      <path d="M26 20 h46 l-1 16 h-44z" fill="#fff" opacity=".55"/><path d="M22 20 l8 -6 h38 l4 6z" fill="#e8e1d6"/>
      <path d="M33 40 v40" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>
      ${[0, 1, 2].map(i => `<path d="M64 ${44 + i * 12} h5" stroke="#fff" stroke-width="2" opacity=".8"/>`).join('')}
    </svg>`;
  }
  /* real product photos — name → 0 (clean menu photo: badge in the usual corner)
     or [badge centre x %, y %, diameter %] for photos cut from app screenshots, whose price badge was painted over with a plain teal disk. */
  const PHOTO = {"Drip Coffee": 0, "Cortado": 0, "Flat White": 0, "Hot Latte": 0, "Hot Cappuccino": 0, "Hot Signature": 0, "Hot Chocolate": 0, "Dark Hot Chocolate": 0, "Americano": 0, "Iced Signature": 0, "Iced Hibiscus": 0, "Iced Cereal Latte": 0, "Iced Latte": 0, "Iced Americano": 0, "Iced Matcha Latte": 0, "Iced Chocolate": 0, "Iced Drip Coffee (Brazilian)": 0, "Iced Drip Coffee (Ethiopian)": 0, "Strawberry Matcha": 0, "Affogato": 0, "Coffee Crunch": 0, "Chocolate": 0, "Hot Drip Box": 0, "Iced Drip Box": 0, "Chocolate Pudding": 0, "Hot Cookies": 0, "Tiramisu": 0, "Piccolo": [30.0, 75.0, 42.7], "HM Karak": [28.6, 77.4, 38.1], "Passion Fruit Iced Tea": [30.0, 75.4, 40.0], "Espresso Freddo": [31.5, 75.5, 40.0], "Vanilla Cookies": [31.0, 72.8, 47.8], "Cold Brew": [34.4, 76.2, 34.4], "Classic / Dark Hot Chocolate Box": [31.2, 78.4, 36.4], "Blueberry Cheesecake": 0, "Signature Mix": "blender-jug", "Matcha Mix": "blender-jug", "Hibiscus Mix": "blender-jug", "Passion Fruit Iced Tea Mix": "blender-jug", "Strawberry Foam": "blender-jug", "Iced Drip Coffee 3L Preparation": "drip-dispenser", "Iced Drip Coffee 5L Preparation": "drip-dispenser", "Iced Drip Coffee Preparation (Temporary)": "drip-dispenser", "Hot Tea": "empty-cup", "HM Hot Tea": "empty-cup", "Date Pudding": 0, "Signature": "bottles", "Latte": "bottles", "Cereal": "bottles", "Matcha": "bottles"};
  const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  /* value: 0 = clean photo named after the recipe · 'file' = a shared photo (e.g. the blender jug for all mixes) · [x, y, d] = cut photo with a painted badge disk */
  window.recipePhoto = r => { if (r && r.ph && r.ph.id) return {rph: r.ph.id, badge: 0};
    const v = r && PHOTO[r.base || r.n]; if (v == null) return null;
    return typeof v === 'string' ? {src: 'assets/img/recipes/' + v + '.webp', badge: 0} : {src: 'assets/img/recipes/' + slug(r.n) + '.webp', badge: v}; };
  const drawn = r => (r.cat === 'hot' ? hot(r) : r.cat === 'iced' ? iced(r) : r.cat === 'bottle' ? bottle(r) : r.cat === 'ice' ? cone(r)
    : r.cat === 'dessert' ? dessert(r) : r.cat === 'box' ? box(r) : jug(r));
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  window.recipeArt = r => { if (!r) return ''; const p = window.recipePhoto(r);
    if (p && p.rph) return `<img class="r-photo" data-rph="${p.rph}" src="${BLANK}" alt="">`;
    return p ? `<img class="r-photo" src="${p.src}" alt="" loading="lazy" decoding="async">` : drawn(r); };
  /* photos the admins added live in the photo store: fill every <img data-rph> as it appears */
  const fill = el => { if (el.dataset.rphDone) return; el.dataset.rphDone = '1';
    if (typeof getPhoto === 'function') getPhoto(el.dataset.rph).then(rec => { if (rec) el.src = rec.data; }).catch(() => {}); };
  const scan = root => { if (root.querySelectorAll) root.querySelectorAll('img[data-rph]').forEach(fill); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches && n.matches('img[data-rph]')) fill(n); scan(n); } }))).observe(document.documentElement, {childList: true, subtree: true});
  /* code badge: on a photo it sits exactly on the painted disk, otherwise in the usual corner */
  window.recipeBadge = (r, esc) => { const p = window.recipePhoto(r);
    if (p && p.badge) { const [x, y, d] = p.badge; return `<span class="rp-code on-photo ltr" style="left:${x}%;top:${y}%;width:${d}%;height:${d}%">${r.code ? esc(r.code) : ''}</span>`; }
    return r.code ? `<span class="rp-code ltr">${esc(r.code)}</span>` : ''; };
  /* group pictures for the category circles: two drawings side by side, like the app's home tiles */
  window.recipeCatArt = cat => {
    const two = RECIPES.filter(r => r.cat === cat).slice(0, 2);
    if (!two.length) return '';
    return `<span class="rc-art">${two.map(r => `<span>${recipeArt(r)}</span>`).join('')}</span>`;
  };
})();
