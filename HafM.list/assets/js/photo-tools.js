/* HafM.list — photo tools for the inspections:
   openViewer(photos, start)  full-screen viewer: swipe between photos, pinch / double-tap / wheel to zoom, drag to pan.
   editPhoto(ph)              crop (drag a box) and light drawing (freehand, arrow, circle) → saves a NEW photo record and returns {id,w,h};
                              the original stays untouched (and is simply no longer referenced by the finding). */
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  function overlay(cls, html, onBack) {
    const w = document.createElement('div'); w.className = 'pt-wrap ' + cls; w.innerHTML = html;
    document.body.appendChild(w); document.body.classList.add('pt-open');
    requestAnimationFrame(() => w.classList.add('in'));
    const release = typeof backLayer === 'function' ? backLayer(() => (w._onBack || onBack || (() => {}))()) : () => {};
    return {el: w, close() { release(); w.classList.remove('in'); document.body.classList.remove('pt-open'); setTimeout(() => w.remove(), 200); }};
  }

  /* ---------------- viewer ---------------- */
  window.openViewer = function (photos, start) {
    photos = (photos || []).filter(p => p && p.id); if (!photos.length) return;
    let i = clamp(start || 0, 0, photos.length - 1), z = 1, tx = 0, ty = 0;
    const o = overlay('pt-viewer', `
      <div class="pt-top"><span class="pt-count ltr"></span><button class="pt-btn" data-x type="button" aria-label="${t('cancel')}">${ic('x')}</button></div>
      <div class="pt-stage"><img class="pt-img" alt=""><div class="pt-spin"></div></div>
      ${photos.length > 1 ? `<button class="pt-btn pt-nav pt-prev" type="button" aria-label="‹">${ic('back', 'flip-ltr')}</button><button class="pt-btn pt-nav pt-next" type="button" aria-label="›">${ic('chevron', 'flip-ltr')}</button>
      <div class="pt-dots">${photos.map(() => '<i></i>').join('')}</div>` : ''}
      <p class="pt-hint">${L('اسحب للتنقل · المس مرتين أو باعد بإصبعين للتكبير', 'Swipe to move · double-tap or pinch to zoom')}</p>`);
    const el = o.el, img = $('.pt-img', el), stage = $('.pt-stage', el);
    const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; };
    const reset = () => { z = 1; tx = 0; ty = 0; apply(); };
    const bound = () => { const r = stage.getBoundingClientRect(), mx = r.width * (z - 1) / 2, my = r.height * (z - 1) / 2; tx = clamp(tx, -mx, mx); ty = clamp(ty, -my, my); };
    async function show(k) {
      i = (k + photos.length) % photos.length; reset();
      $('.pt-count', el).textContent = `${i + 1} / ${photos.length}`;
      $$('.pt-dots i', el).forEach((d, n) => d.classList.toggle('on', n === i));
      el.classList.add('loading'); img.removeAttribute('src');
      try { const r = await getPhoto(photos[i].id); if (r) img.src = r.data; else toast(L('الصورة غير متاحة', 'Photo not available'), 'error'); }
      catch (e) { toast(L('تعذّر تحميل الصورة', 'Could not load the photo'), 'error'); }
      el.classList.remove('loading');
    }
    const close = () => { document.removeEventListener('keydown', onKey); o.close(); };
    o.el._onBack = close;
    const onKey = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(i + (document.dir === 'rtl' ? 1 : -1)); else if (e.key === 'ArrowRight') show(i + (document.dir === 'rtl' ? -1 : 1)); };
    document.addEventListener('keydown', onKey);
    $('[data-x]', el).addEventListener('click', close);
    const rtl = document.dir === 'rtl';
    if (photos.length > 1) { $('.pt-prev', el).addEventListener('click', () => show(i - 1)); $('.pt-next', el).addEventListener('click', () => show(i + 1)); }
    // gestures
    const pts = new Map(); let start0 = null, lastTap = 0;
    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
      const a = [...pts.values()];
      start0 = a.length === 2 ? {d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), z} : {x: e.clientX, y: e.clientY, tx, ty, t: Date.now()}; });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !start0) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
      const a = [...pts.values()];
      if (a.length === 2 && start0.d) { z = clamp(start0.z * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / start0.d, 1, 5); bound(); apply(); }
      else if (a.length === 1 && start0.x != null) { if (z > 1) { tx = start0.tx + e.clientX - start0.x; ty = start0.ty + e.clientY - start0.y; bound(); } else { tx = e.clientX - start0.x; } apply(); }
    });
    const end = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (start0 && start0.x != null && pts.size === 0) {
        const dx = e.clientX - start0.x, dy = e.clientY - start0.y, quick = Date.now() - start0.t < 260;
        if (z === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && photos.length > 1) { show(i + ((dx < 0) !== rtl ? 1 : -1)); return; }
        if (z === 1) { tx = 0; apply(); }
        if (quick && Math.abs(dx) < 8 && Math.abs(dy) < 8) {
          if (Date.now() - lastTap < 320) { if (z > 1) reset(); else { const r = stage.getBoundingClientRect(); z = 2.5; tx = (r.left + r.width / 2 - e.clientX) * 1.5; ty = (r.top + r.height / 2 - e.clientY) * 1.5; bound(); apply(); } lastTap = 0; }
          else lastTap = Date.now();
        }
      }
      start0 = null; if (pts.size === 1) { const p = [...pts.values()][0]; start0 = {x: p.x, y: p.y, tx, ty, t: 0}; }
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', e => { e.preventDefault(); z = clamp(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1, 5); if (z === 1) { tx = 0; ty = 0; } bound(); apply(); }, {passive: false});
    show(i);
  };

  /* ---------------- editor: crop + light drawing ---------------- */
  const COLORS = ['#ff2d2d', '#ffd400', '#20c997', '#ffffff', '#111111'];
  window.editPhoto = function (ph) {
    return new Promise(async resolve => {
      let rec; try { rec = await getPhoto(ph.id); } catch (e) {}
      if (!rec) { toast(L('الصورة غير متاحة', 'Photo not available'), 'error'); resolve(null); return; }
      let base; try { base = await loadImg(rec.data); } catch (e) { resolve(null); return; }
      // working canvas = current image (after crops); strokes are drawn on top of it
      let work = document.createElement('canvas'); work.width = base.naturalWidth; work.height = base.naturalHeight; work.getContext('2d').drawImage(base, 0, 0);
      const undo = [];            // snapshots of `work` (canvas) for undo
      let mode = 'draw', tool = 'pen', color = COLORS[0], crop = null, changed = false;
      const o = overlay('pt-editor', `
        <div class="pt-top"><button class="pt-btn" data-cancel type="button" aria-label="${t('cancel')}">${ic('x')}</button>
          <b class="pt-title">${L('تعديل الصورة', 'Edit photo')}</b>
          <button class="pt-btn pt-ok" data-done type="button">${ic('check')} ${t('save')}</button></div>
        <div class="pt-stage pt-edit-stage"><canvas class="pt-cv"></canvas><div class="pt-crop" hidden><i></i><i></i><i></i><i></i></div></div>
        <div class="pt-tools">
          <div class="pt-row pt-modes">
            <button type="button" data-mode="draw" class="on">${ic('edit')} ${L('رسم', 'Draw')}</button>
            <button type="button" data-mode="crop">${ic('crop')} ${L('قص', 'Crop')}</button>
            <button type="button" data-undo>${ic('back', 'flip-ltr')} ${L('تراجع', 'Undo')}</button>
          </div>
          <div class="pt-row pt-draw">
            <span class="pt-shapes"><button type="button" data-tool="pen" class="on" aria-label="${L('قلم', 'Pen')}">✎</button><button type="button" data-tool="arrow" aria-label="${L('سهم', 'Arrow')}">➜</button><button type="button" data-tool="circle" aria-label="${L('دائرة', 'Circle')}">◯</button></span>
            <span class="pt-colors">${COLORS.map((c, n) => `<button type="button" data-c="${c}" class="${n ? '' : 'on'}" style="background:${c}" aria-label="${c}"></button>`).join('')}</span>
          </div>
          <div class="pt-row pt-cropbar" hidden>
            <span class="small">${L('اسحب على الصورة لتحديد الجزء', 'Drag on the photo to select the area')}</span>
            <button type="button" class="pt-apply" data-apply disabled>${ic('check')} ${L('تطبيق القص', 'Apply crop')}</button>
          </div>
        </div>`);
      const el = o.el, cv = $('.pt-cv', el), ctx = cv.getContext('2d'), box = $('.pt-crop', el), stage = $('.pt-stage', el);
      let scale = 1;
      function fit() {
        const r = stage.getBoundingClientRect(); scale = Math.min(r.width / work.width, r.height / work.height, 1.5);
        cv.style.width = Math.round(work.width * scale) + 'px'; cv.style.height = Math.round(work.height * scale) + 'px';
      }
      function paint() { cv.width = work.width; cv.height = work.height; ctx.drawImage(work, 0, 0); fit(); }
      const snap = () => { const c = document.createElement('canvas'); c.width = work.width; c.height = work.height; c.getContext('2d').drawImage(work, 0, 0); undo.push(c); if (undo.length > 15) undo.shift(); };
      const lw = () => Math.max(3, Math.round(Math.max(work.width, work.height) / 240)); // light line ≈ 0.4 % of the photo
      const toImg = e => { const r = cv.getBoundingClientRect(); return {x: clamp((e.clientX - r.left) / scale, 0, work.width), y: clamp((e.clientY - r.top) / scale, 0, work.height)}; };
      function shape(c, a, b) {
        c.strokeStyle = color; c.lineWidth = lw(); c.lineCap = 'round'; c.lineJoin = 'round';
        if (color === '#ffffff' || color === '#ffd400') { c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = lw(); } else { c.shadowColor = 'rgba(255,255,255,.5)'; c.shadowBlur = lw() / 2; }
        if (tool === 'circle') { c.beginPath(); c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2 || 1, Math.abs(b.y - a.y) / 2 || 1, 0, 0, Math.PI * 2); c.stroke(); }
        if (tool === 'arrow') {
          const ang = Math.atan2(b.y - a.y, b.x - a.x), h = lw() * 4.5;
          c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
          c.moveTo(b.x, b.y); c.lineTo(b.x - h * Math.cos(ang - .45), b.y - h * Math.sin(ang - .45));
          c.moveTo(b.x, b.y); c.lineTo(b.x - h * Math.cos(ang + .45), b.y - h * Math.sin(ang + .45)); c.stroke();
        }
        c.shadowBlur = 0;
      }
      let drag = null;
      cv.addEventListener('pointerdown', e => {
        e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = toImg(e);
        if (mode === 'draw') {
          snap(); drag = {a: p, last: p};
          if (tool === 'pen') { const w = work.getContext('2d'); w.strokeStyle = color; w.lineWidth = lw(); w.lineCap = 'round'; w.lineJoin = 'round'; w.beginPath(); w.moveTo(p.x, p.y); w.lineTo(p.x + .1, p.y + .1); w.stroke(); paint(); }
        } else { drag = {a: p}; crop = {x: p.x, y: p.y, w: 0, h: 0}; drawBox(); }
      });
      cv.addEventListener('pointermove', e => {
        if (!drag) return; const p = toImg(e);
        if (mode === 'draw') {
          if (tool === 'pen') { const w = work.getContext('2d'); w.beginPath(); w.moveTo(drag.last.x, drag.last.y); w.lineTo(p.x, p.y); w.stroke(); drag.last = p; ctx.drawImage(work, 0, 0); }
          else { ctx.drawImage(work, 0, 0); shape(ctx, drag.a, p); drag.last = p; }
        } else { crop = {x: Math.min(drag.a.x, p.x), y: Math.min(drag.a.y, p.y), w: Math.abs(p.x - drag.a.x), h: Math.abs(p.y - drag.a.y)}; drawBox(); }
      });
      const up = () => {
        if (!drag) return;
        if (mode === 'draw') { if (tool !== 'pen') shape(work.getContext('2d'), drag.a, drag.last); paint(); changed = true; }
        else $('[data-apply]', el).disabled = !(crop && crop.w > 20 && crop.h > 20);
        drag = null;
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      function drawBox() {
        if (!crop || mode !== 'crop') { box.hidden = true; return; }
        const r = cv.getBoundingClientRect(), s = stage.getBoundingClientRect();
        box.hidden = false; Object.assign(box.style, {left: (r.left - s.left + crop.x * scale) + 'px', top: (r.top - s.top + crop.y * scale) + 'px', width: crop.w * scale + 'px', height: crop.h * scale + 'px'});
      }
      $$('[data-mode]', el).forEach(b => b.addEventListener('click', () => {
        mode = b.dataset.mode; $$('[data-mode]', el).forEach(x => x.classList.toggle('on', x === b));
        $('.pt-draw', el).hidden = mode !== 'draw'; $('.pt-cropbar', el).hidden = mode !== 'crop'; crop = null; drawBox(); $('[data-apply]', el).disabled = true;
      }));
      $$('[data-tool]', el).forEach(b => b.addEventListener('click', () => { tool = b.dataset.tool; $$('[data-tool]', el).forEach(x => x.classList.toggle('on', x === b)); }));
      $$('[data-c]', el).forEach(b => b.addEventListener('click', () => { color = b.dataset.c; $$('[data-c]', el).forEach(x => x.classList.toggle('on', x === b)); }));
      $('[data-undo]', el).addEventListener('click', () => { const c = undo.pop(); if (!c) return; work = c; crop = null; drawBox(); paint(); changed = undo.length > 0; });
      $('[data-apply]', el).addEventListener('click', () => {
        if (!crop || crop.w < 20 || crop.h < 20) return; snap();
        const c = document.createElement('canvas'); c.width = Math.round(crop.w); c.height = Math.round(crop.h);
        c.getContext('2d').drawImage(work, Math.round(crop.x), Math.round(crop.y), c.width, c.height, 0, 0, c.width, c.height);
        work = c; crop = null; drawBox(); paint(); changed = true; $('[data-apply]', el).disabled = true;
        $('[data-mode="draw"]', el).click();
      });
      const finish = v => { window.removeEventListener('resize', onResize); o.close(); resolve(v); };
      o.el._onBack = () => finish(null);
      const onResize = () => { fit(); drawBox(); };
      window.addEventListener('resize', onResize);
      $('[data-cancel]', el).addEventListener('click', () => finish(null));
      $('[data-done]', el).addEventListener('click', async () => {
        if (!changed) { finish(null); return; }
        try {
          const k = Math.min(1, 1280 / Math.max(work.width, work.height)), out = document.createElement('canvas');
          out.width = Math.round(work.width * k); out.height = Math.round(work.height * k); out.getContext('2d').drawImage(work, 0, 0, out.width, out.height);
          finish(await storePhotoData(out.toDataURL('image/jpeg', 0.8), out.width, out.height));
        } catch (e) { toast(L('تعذّر حفظ الصورة', 'Could not save the photo'), 'error'); }
      });
      requestAnimationFrame(paint);
    });
  };
})();
