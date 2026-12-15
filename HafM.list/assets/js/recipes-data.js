/* Half Million recipes — from RECIPES_2026.xlsx, sheet "Recipes 2026" (values exactly as in the file).
   Each recipe: cat, n (name), ar, code (cup code), sizes (column headers), rows [[ingredient, value per size…]], time (avg preparation), notes. */
const RECIPE_CATS = [
  {id: 'hot', en: 'Hot drinks', ar: 'المشروبات الساخنة', icon: '☕'},
  {id: 'iced', en: 'Iced drinks', ar: 'المشروبات الباردة', icon: '🧊'},
  {id: 'mix', en: 'Mixes & batches', ar: 'الخلطات والتحضير', icon: '🥛'},
  {id: 'ice', en: 'Ice cream', ar: 'الآيس كريم', icon: '🍨'},
  {id: 'bottle', en: 'Bottled drinks', ar: 'المشروبات المعبأة', icon: '🍾'},
  {id: 'dessert', en: 'Desserts', ar: 'الحلويات', icon: '🍰'},
  {id: 'box', en: 'Boxes (to share)', ar: 'البوكسات', icon: '📦'}
];
const SHOT2 = '34G-36G (2 shot)', SHOT3 = '49-51G (3 shot)', ICE5 = '100G (5 Pcs)', ICE8 = '160G (8 Pcs)';
const RECIPES = [
  // ---------- hot ----------
  {cat: 'hot', n: 'Drip Coffee', ar: 'قهوة مقطرة', sizes: ['1 L', '2 L', '3 L'], rows: [['Ground Coffee', '70G', '140 G', '210g'], ['Water', '1 Liter', '2 Liter', '3 liter']], time: '8 min', notes: ['Serving 12 oz: 340g (45 sec)', 'Serving 16 oz: 450g (45 sec)']},
  {cat: 'hot', n: 'Cortado', ar: 'كورتادو', code: 'C', sizes: ['4 oz'], rows: [['Milk', '55G'], ['Espresso', SHOT2]], time: '1.30 min'},
  {cat: 'hot', n: 'Piccolo', ar: 'بيكولو', code: 'P', sizes: ['4 oz'], rows: [['Milk', '72G'], ['Espresso', '17G']], time: '1.30 min'},
  {cat: 'hot', n: 'Flat White', ar: 'فلات وايت', code: 'FW', sizes: ['9 oz'], rows: [['Milk', '125 G'], ['Espresso', SHOT2]], time: '1.30 min'},
  {cat: 'hot', n: 'Hot Latte', ar: 'لاتيه ساخن', code: 'L', sizes: ['9 oz', '12 oz'], rows: [['Milk', '200G', '270G'], ['Espresso', SHOT2, SHOT3]], time: '1.30 min / 2 min'},
  {cat: 'hot', n: 'Hot Cappuccino', ar: 'كابتشينو ساخن', code: 'C', sizes: ['9 oz', '12 oz'], rows: [['Milk', '160G', '200G'], ['Espresso', SHOT2, SHOT3]], time: '1.30 min / 2 min'},
  {cat: 'hot', n: 'Hot Signature', ar: 'سيجنتشر ساخن', code: 'S', sizes: ['9 oz', '12 oz'], rows: [['Milk', '180G', '250G'], ['Sweet Sauce', '18G', '30G'], ['Espresso', SHOT2, SHOT3]], time: '2 min / 2.30 min'},
  {cat: 'hot', n: 'Hot Chocolate', ar: 'هوت شوكليت', code: 'HC', sizes: ['9 oz', '12 oz'], rows: [['Chocolate Mixture', 'In 200G / Out 230G', 'In 300G / Out 340G'], ['Chocolate Topping', '3 G', '5 G']], time: '1 min'},
  {cat: 'hot', n: 'Dark Hot Chocolate', ar: 'هوت شوكليت داكن', code: 'HC', sizes: ['9 oz', '12 oz'], rows: [['Chocolate Mixture', 'In 200G / Out 230G', 'In 300G / Out 340G'], ['Chocolate Topping', '3 G', '5 G']], time: '1 min'},
  {cat: 'hot', n: 'Americano', ar: 'أمريكانو', code: 'A', sizes: ['9 oz', '12 oz'], rows: [['Espresso', SHOT2, SHOT3], ['Water', '180G', '270G']], time: '45 sec / 1 min'},
  {cat: 'hot', n: 'HM Karak', ar: 'كرك هاف مليون', code: 'K', sizes: ['9 oz', '12 oz'], rows: [['Karak Mixture', 'In 200G / Out 230G', '—']], time: '1 min'},
  {cat: 'hot', n: 'Hot Tea', ar: 'شاي ساخن', code: 'HT', sizes: ['12 oz'], rows: [['Water', '300G'], ['Tea Stick', '1 PC']], time: '30 sec'},
  {cat: 'hot', n: 'HM Hot Tea', ar: 'شاي هاف مليون', sizes: ['—'], rows: [['Tea Sachet', '1pc'], ['Hot Water (90°C)', '300g']], time: '30 sec'},
  // ---------- iced ----------
  {cat: 'iced', n: 'Iced Signature', ar: 'سيجنتشر بارد', code: 'S', sizes: ['12 oz', '16 oz'], rows: [['Signature Mixture', '200G', '310G'], ['Ice', ICE5, ICE8], ['Espresso', SHOT2, SHOT3]], time: '1.30 min / 2 min'},
  {cat: 'iced', n: 'Iced Hibiscus', ar: 'كركديه بارد', code: 'H', sizes: ['9 oz paper cup', '12 oz paper cup'], rows: [['Ice', '60G (3 Pcs)', '100G (5 Pcs)'], ['Hibiscus Mixture', '180 G', '230 G']], time: '1 min'},
  {cat: 'iced', n: 'Iced Cereal Latte', ar: 'لاتيه سيريال بارد', code: 'CL', sizes: ['12 oz', '16 oz'], rows: [['Cereal Milk', '220G', '335G'], ['Ice', ICE5, ICE8], ['Espresso', '17G (1 shot / Dose 1)', '25G (1 shot / Dose 2)']], time: '1.30 min / 2 min'},
  {cat: 'iced', n: 'Iced Latte', ar: 'لاتيه بارد', code: 'L', sizes: ['12 oz', '16 oz'], rows: [['Milk', '200G', '310G'], ['Ice', ICE5, ICE8], ['Espresso', SHOT2, SHOT3]], time: '1.30 min / 2 min'},
  {cat: 'iced', n: 'Iced Americano', ar: 'أمريكانو بارد', code: 'A', sizes: ['12 oz', '16 oz'], rows: [['Water', '200G', '310G'], ['Ice', ICE5, ICE8], ['Espresso', SHOT2, SHOT3]], time: '1.30 min / 2 min'},
  {cat: 'iced', n: 'Passion Fruit Iced Tea', ar: 'شاي مثلج باشن فروت', code: 'PT', sizes: ['9 oz paper cup', '12 oz paper cup'], rows: [['Ice', '60G (3 Pcs)', '100G (5 Pcs)'], ['Peach Tea', '180 G', '230 G']], time: '1 min'},
  {cat: 'iced', n: 'Iced Matcha Latte', ar: 'ماتشا لاتيه بارد', code: 'M', sizes: ['12 oz', '16 oz'], rows: [['Ice', ICE5, ICE8], ['Matcha Mix', '250G', '340G']], time: '1 min'},
  {cat: 'iced', n: 'Iced Chocolate', ar: 'شوكليت بارد', code: 'IC', sizes: ['12 oz', '16 oz'], rows: [['Ice', ICE5, ICE8], ['Chocolate Mix', '250G', '340G']], time: '1 min'},
  {cat: 'iced', n: 'Iced Drip Coffee (Brazilian)', ar: 'قهوة مقطرة باردة (برازيلي)', code: 'ID', sizes: ['12 oz', '16 oz'], rows: [['Ice', '180G (9 Pcs)', '220G (11 Pcs)'], ['Coffee', '220G', '250G']], time: '1 min'},
  {cat: 'iced', n: 'Iced Drip Coffee (Ethiopian)', ar: 'قهوة مقطرة باردة (إثيوبي)', code: 'IE', sizes: ['12 oz', '16 oz'], rows: [['Ice', '180G (9 Pcs)', '220G (11 Pcs)'], ['Coffee', '220G', '250G']], time: '1 min'},
  {cat: 'iced', n: 'Strawberry Matcha', ar: 'ماتشا فراولة', code: 'SM', sizes: ['12 oz', '16 oz'], rows: [['Ice', ICE5, ICE8], ['Matcha Mix', '150G', '180G'], ['Strawberry Foam', '60G', '80G']], time: '1.30 min / 2 min'},
  {cat: 'iced', n: 'Espresso Freddo', ar: 'إسبريسو فريدو', code: 'EF', sizes: ['12 oz'], rows: [['Espresso', '49-51G (3 shot)'], ['Ice', ICE5]], time: '1.30 min / 2 min'},
  // ---------- mixes & batches ----------
  {cat: 'mix', n: 'Signature Mix', ar: 'خلطة السيجنتشر', sizes: ['Batch'], rows: [['Sweet Sauce', '180G'], ['Milk', '1080G']], time: '1 min', notes: ['Preparation: press button 1', 'Holding time 24 hours']},
  {cat: 'mix', n: 'Matcha Mix', ar: 'خلطة الماتشا', sizes: ['Batch'], rows: [['Milk', '1300G'], ['Matcha Powder', '150G']], time: '1.30 min', notes: ['Preparation: press button 1 (3 times)', 'Holding time 24 hours']},
  {cat: 'mix', n: 'Hibiscus Mix', ar: 'خلطة الكركديه', sizes: ['Batch'], rows: [['Water', '10 ltr'], ['Hibiscus Concentrate', '5 ltr']], time: '1 min', notes: ['Shake for 60 seconds', 'Holding time 24 hours']},
  {cat: 'mix', n: 'Passion Fruit Iced Tea Mix', ar: 'خلطة شاي الباشن فروت', sizes: ['Batch'], rows: [['Water', '4 ltr'], ['Passion Fruit Concentrate', '2 ltr']], time: '1.30 min', notes: ['Shake for 30 seconds', 'Holding time 24 hours']},
  {cat: 'mix', n: 'Strawberry Foam', ar: 'رغوة الفراولة', sizes: ['Batch'], rows: [['Pre-Prepared Strawberry Powder', '100g'], ['Full Fat Milk', '500g']], time: '1:30 min', notes: ['Press Button 1 for # time', 'Holding Time 6 hrs']},
  {cat: 'mix', n: 'Iced Drip Coffee 3L Preparation', ar: 'تحضير القهوة المقطرة الباردة 3 لتر', sizes: ['3 L'], rows: [['Ground Coffee', '280G'], ['Water', '3 ltr'], ['Ice Cubes for Brew Tank', '900g']], time: '8 min', notes: ['Shelf Life 1 hr']},
  {cat: 'mix', n: 'Iced Drip Coffee 5L Preparation', ar: 'تحضير القهوة المقطرة الباردة 5 لتر', sizes: ['5 L'], rows: [['Ground Coffee', '360G'], ['Water', '3.8L'], ['Ice Cubes for Brew Tank', '1200G']], time: '8 min', notes: ['Shelf Life 1 hr']},
  {cat: 'mix', n: 'Iced Drip Coffee Preparation (Temporary)', ar: 'تحضير القهوة المقطرة الباردة (مؤقت)', sizes: ['Batch'], rows: [['Ground Coffee', '215G'], ['Water', '2.2ltr'], ['Ice Cubes for Brew Tank', '800G']], time: '8 min', notes: ['Shelf Life 1 hr']},
  // ---------- ice cream ----------
  {cat: 'ice', n: 'Affogato', ar: 'أفوقاتو', code: 'AF', sizes: ['Portion'], rows: [['Vanilla Ice Cream', '2 scoop - 100G'], ['Espresso', '34G-36G (2 shots)'], ['Topping Coffee Powder', '1G (optional)']], time: '1.30 min'},
  {cat: 'ice', n: 'Coffee Crunch', ar: 'كوفي كرنش', code: 'CC', sizes: ['Portion'], rows: [['Vanilla Ice Cream', '2 scoop - 100G'], ['Espresso', '17G (1 shot)'], ['Lotus Sauce', '30G'], ['Nutella Sauce', '30G'], ['Lotus Crumble', '13G']], time: '2 min'},
  {cat: 'ice', n: 'Chocolate', ar: 'آيس كريم شوكولاتة', code: 'CI', sizes: ['Portion'], rows: [['Ice Cream', '130G (+/- 5G)'], ['Pretzel Sauce', '10 G'], ['Cocoa Nibs', '1G'], ['Pretzel Biscuit', '1 piece']], time: '2 min'},
  {cat: 'ice', n: 'Vanilla Cookies', ar: 'فانيلا كوكيز', code: 'VI', sizes: ['Portion'], rows: [['Ice Cream', '130G (+/- 5G)'], ['Salted Caramel', '7G'], ['Cookies Cubes', '12g'], ['Shaved Pecan Nuts', '3g']], time: '2 min'},
  // ---------- bottled ----------
  {cat: 'bottle', n: 'Signature', ar: 'سيجنتشر معبأ', sizes: ['Bottle'], rows: [['Signature Mix', '220G'], ['Espresso', '34G-36G (2 shots)']], time: '8 min to 10 min'},
  {cat: 'bottle', n: 'Latte', ar: 'لاتيه معبأ', sizes: ['Bottle'], rows: [['Milk', '220G'], ['Espresso', '34G-36G (2 shots)']], time: '8 min to 10 min'},
  {cat: 'bottle', n: 'Cereal', ar: 'سيريال معبأ', sizes: ['Bottle'], rows: [['Cereal Milk', '220G'], ['Espresso', '17G (1 shot)']], time: '8 min to 10 min'},
  {cat: 'bottle', n: 'Matcha', ar: 'ماتشا معبأ', sizes: ['Bottle'], rows: [['Matcha Mix', '250G']], time: '8 min to 10 min'},
  {cat: 'bottle', n: 'Cold Brew', ar: 'كولد برو', sizes: ['Bottle'], rows: [['Cold Brew', '254G']], time: '8 min to 10 min'},
  // ---------- desserts ----------
  {cat: 'dessert', n: 'Tiramisu', ar: 'تيراميسو', sizes: ['Portion'], rows: [['Weight', '165 +/- 10g'], ['Shaved Pecan Nuts', '3g'], ['Whole Pecan Nut', '1g (1pc)']], time: '1 min'},
  {cat: 'dessert', n: 'Chocolate Pudding', ar: 'بودينج الشوكولاتة', sizes: ['Portion'], rows: [['Weight', '125g'], ['Dark Chocolate Topping', '10g']], time: '1 min'},
  {cat: 'dessert', n: 'Blueberry Cheesecake', ar: 'تشيز كيك التوت', sizes: ['Portion'], rows: [['Cheesecake Cream', '100g'], ['Blueberry Sauce', '25g'], ['Salted Caramel Sauce', '10g'], ['Lotus Biscoff', '25g']], time: '1:30 min'},
  {cat: 'dessert', n: 'Date Pudding', ar: 'بودينج التمر', sizes: ['Portion'], rows: [['Date Cake', '100g'], ['Pecan Nuts', '7g'], ['Caramel Sauce', '8g'], ['Vanilla Ice Cream', '70g']], time: '1:30 min'},
  {cat: 'dessert', n: 'Hot Cookies', ar: 'هوت كوكيز', sizes: ['Portion'], rows: [['Cookies Weight', '60g'], ['Vanilla Ice Cream', '100g'], ['Candied Pecan Nuts', '5g (optional)']], time: '1 min'},
  // ---------- boxes ----------
  {cat: 'box', n: 'Hot Drip Box', ar: 'بوكس القهوة المقطرة الساخنة', sizes: ['Brazilian', 'Ethiopian'], rows: [['Ground Coffee', '140g', '140g'], ['Water', '2ltr', '2ltr'], ['Brewing', '5min 30sec', '5min 30sec'], ['Filling in Bag', '1400g', '1400g'], ['Holding Time', '2hr', '2hr']], time: '8 min to 10 min',
    serve: [['Cups', '6 Cups (9oz)'], ['Lids', '6'], ['Tissue', '6'], ['Stirrers', '6'], ['White Sugar', '6'], ['Stevia Sugar', '6'], ['Bag with Handle', '1']]},
  {cat: 'box', n: 'Iced Drip Box', ar: 'بوكس القهوة المقطرة الباردة', sizes: ['Brazilian', 'Ethiopian'], rows: [['Ice', '800g', '800g'], ['Ground Coffee', '215g', '215g'], ['Water', '2.2ltr', '2.2ltr'], ['Brewing', '5min 30sec', '5min 30sec'], ['Filling in Bag', '1400g', '1400g']],
    serve: [['Cups', '6 Plastic Cups (9oz) / 6 Cups (9oz)'], ['Lids with black stopper', '6'], ['Tissue', '6'], ['Stirrers', '6'], ['White Sugar', '6'], ['Stevia Sugar', '6']]},
  {cat: 'box', n: 'Classic / Dark Hot Chocolate Box', ar: 'بوكس الهوت شوكليت (كلاسيك / داكن)', sizes: ['Box'], rows: [['Hot Chocolate Mixture', '1400g'], ['Steaming Cycle', '2 times'], ['Each Cycle', '700g'], ['Temperature', '75°C – 80°C'], ['Holding Time', 'ASAP']], time: '6 min to 7 min',
    serve: [['Cups', '6 Cups (9oz)'], ['Lids', '6'], ['Tissue', '6'], ['Stirrers', '6']]}
];
/* products as the admins left them: the 2026 file + edits / new products / hidden / deleted (record 6 'products', see products-admin.js).
   RECIPES = what everyone sees (hidden ones left out); RECIPES_ALL = every product, for the admin's list. */
const recipeSlug = n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const RECIPES_BASE = RECIPES.map(r => Object.assign({}, r, {id: recipeSlug(r.n), base: r.n}));
let RECIPES_ALL = RECIPES_BASE.slice();
function applyProductEdits() {
  const l = typeof getList === 'function' ? getList(6) : null, P = (l && l.products) || {};
  const out = [];
  RECIPES_BASE.forEach(r => { const e = P[r.id]; if (e && e.deleted) return;
    out.push(Object.assign({}, r, (e && e.r) || {}, {id: r.id, base: r.base, ph: (e && e.ph) || null, hidden: !!(e && e.hidden), custom: false})); });
  Object.keys(P).filter(k => k.indexOf('p-') === 0 && P[k].r && !P[k].deleted)
    .forEach(k => out.push(Object.assign({sizes: ['—'], rows: [], notes: []}, P[k].r, {id: k, ph: P[k].ph || null, hidden: !!P[k].hidden, custom: true})));
  RECIPES_ALL = out;
  RECIPES.length = 0; out.filter(r => !r.hidden).forEach(r => RECIPES.push(r));
}
applyProductEdits();
