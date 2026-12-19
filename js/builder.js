/* ARMA TU BOX — configurador de cajas conectado al pedido. */
import { menuFlavors, byId } from './data/flavors.js';
import { activeBoxes as boxes, boxById } from './data/boxes.js';
import { site } from './data/site.js';
import { $, h, img, money, isReduced } from './util.js';
import { t, L, onLang } from './i18n.js';
import { boxArtHTML } from './tokens.js';
import { watchStock } from './checkout.js';
import { addBox, addSingle, replaceBox, removeItem, getItem, getState, boxCanTakeGift, giftTargetBox, giftsOn, subscribe } from './state.js';
import { flyTo, bumpCart, mascotSays, crumbs } from './fx.js';
import { giftGallery, openGiftPicker } from './gift.js';
import { ordersClosed, closedText, closedNotice, onStore } from './storeSettings.js';

const toast = (detail) => window.dispatchEvent(new CustomEvent('nyc:toast', { detail }));

export function initBuilder() {
  const gsap = window.gsap;
  const root = $('#builder');

  let sizeId = boxes.find((b) => b.giftEligible)?.id || boxes[boxes.length - 1].id;
  let slots = [];          // [{ fid, v }]
  let editingId = null;    // id del item del carrito que se está editando
  let variant = 0;

  /* ---------- estructura ---------- */
  const sizeBar = h('div', { class: 'bx-sizes', role: 'radiogroup', 'data-i18n-aria': 'bx.sizes', style: `--n:${boxes.length}` });
  const sizeBtns = boxes.map((b) => {
    const name = h('b');
    const btn = h('button', { class: 'bx-size', type: 'button', role: 'radio', 'aria-checked': 'false', onclick: () => setSize(b.id) },
      name, h('span', {}, money(b.price)));
    btn._name = name;
    sizeBar.append(btn);
    return btn;
  });

  const slotsEl = h('div', { class: 'slots', role: 'list', 'data-i18n-aria': 'bx.slots' });
  /* La tapa reproduce la impresión real de la caja: mascota chef + "A bite of New York in your mouth" (va siempre en inglés, como la caja) */
  const lid = h('div', { class: 'box__lid', role: 'button', tabindex: '-1', 'data-i18n-aria': 'bx.lidAria', onclick: () => openLid(),
    onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLid(); } } },
    h('img', { class: 'box__lid-chef', src: 'assets/mascot/chef.webp', alt: '', width: 566, height: 760, loading: 'lazy' }),
    h('p', { class: 'box__lid-text', html: 'A bite of <b>New York</b> in your <strong>Mouth</strong>' }),
    h('small', { class: 'lid-hint', 'data-i18n': 'bx.lid' }));
  const box = h('div', { class: 'box' }, h('div', { class: 'box__tray' }, slotsEl), lid);
  const counterN = h('div', { class: 'bx-counter__n', 'aria-live': 'polite' });
  const barFill = h('i');
  const summary = h('div', { class: 'bx-summary', 'data-i18n-aria': 'bx.selection' });
  const resetBtn = h('button', { class: 'link-btn', type: 'button', 'data-i18n': 'bx.clear', onclick: () => clearSlots() });
  const randomBtn = h('button', { class: 'link-btn', type: 'button', 'data-i18n': 'bx.surprise', onclick: () => surprise() });

  const visual = h('div', { class: 'bx-visual' },
    h('div', { class: 'box-stage' }, box),
    h('div', { class: 'bx-counter' }, counterN, h('div', { class: 'bx-bar', role: 'presentation' }, barFill)),
    summary,
    h('div', { class: 'bx-tools' }, randomBtn, resetBtn));

  /* Caja real + galería de regalos: aparecen solo con el tamaño elegible. La galería informa: se elige en el popup. */
  const gallery = giftGallery();
  const giftAsk = h('button', { class: 'btn btn--choc btn--sm gift-card__ask', type: 'button', 'data-i18n': 'gift.ask', onclick: () => askGift(giftTargetBox()?.id) });
  const giftHow = h('p', { class: 'gift-card__how', 'data-i18n': 'gift.how' });
  const giftAllOut = h('p', { class: 'gift-card__how', 'data-i18n': 'gift.allOut', hidden: true });
  const real = h('figure', { class: 'bx-real' },
    h('img', { src: img('box-4.webp'), 'data-i18n-alt': 'bx.realAlt', width: 768, height: 610, loading: 'lazy' }),
    h('figcaption', {}, h('b', { 'data-i18n': 'bx.realTitle' }), h('span', { 'data-i18n': 'bx.realText' })));
  const perks = h('div', { class: 'bx-perks' },
    h('section', { class: 'gift-card', 'aria-labelledby': 'bxGiftTitle' },
      h('div', { class: 'gift-card__body' },
        h('p', { class: 'gift-card__eyebrow', 'data-i18n': 'gift.eyebrow' }),
        h('h3', { id: 'bxGiftTitle', 'data-i18n': 'gift.title' }),
        h('p', { 'data-i18n': 'gift.copy' }),
        giftHow, giftAllOut, giftAsk),
      gallery.el));

  const tiles = h('div', { class: 'bx-tiles' });
  const tileRefs = {};
  let soldOut = new Set();
  menuFlavors.forEach((f) => {
    const art = h('span', { class: 'bx-tile__art', html: boxArtHTML(f, 0) });
    const add = h('button', { class: 'bx-tile__add', type: 'button', onclick: () => addCookie(f.id, art) }, art, h('span', {}, f.name));
    const out = h('output', {}, '0');
    const minus = h('button', { type: 'button', onclick: () => removeFlavor(f.id) }, '−');
    const plus = h('button', { type: 'button', onclick: () => addCookie(f.id, art) }, '+');
    const badge = h('span', { class: 'bx-tile__badge', 'aria-hidden': 'true' }, '0');
    const outTag = h('span', { class: 'gift-out bx-tile__out', hidden: true });
    const tile = h('div', { class: 'bx-tile', style: `--tile-bg:${f.bg};--tile-ink:${f.ink}` }, outTag, badge, add, h('div', { class: 'bx-tile__qty' }, minus, out, plus));
    tiles.append(tile);
    tileRefs[f.id] = { tile, add, out, minus, plus, badge, art, outTag, name: f.name };
  });

  const totalEl = h('b');
  const doneBtn = h('button', { class: 'btn', type: 'button', onclick: () => finish() });
  const foot = h('div', { class: 'bx-foot' }, h('div', { class: 'bx-foot__total' }, h('small', { 'data-i18n': 'bx.total' }), totalEl), doneBtn);

  const picker = h('div', { class: 'bx-picker' },
    h('div', { class: 'bx-picker__title' }, h('span', { 'data-i18n': 'bx.pick' })),
    tiles, real);

  root.append(sizeBar, perks, h('div', { class: 'bx-grid' }, visual, picker), foot);

  /* ---------- lógica ---------- */
  const size = () => boxById[sizeId];
  const counts = () => slots.reduce((m, s) => ((m[s.fid] = (m[s.fid] || 0) + 1), m), {});
  const isFull = () => slots.length >= size().count;

  function setSize(id, silent) {
    sizeId = id;
    const n = size().count;
    if (slots.length > n) { slots = slots.slice(0, n); if (!silent) toast(t('bx.adjusted', { n })); }
    box.classList.remove('is-closed');
    gsap && gsap.set(lid, { clearProps: 'all' });
    render();
    if (gsap && !isReduced()) gsap.fromTo(box, { scale: .94 }, { scale: 1, duration: .6, ease: 'back.out(1.8)', clearProps: 'transform' });
    if (isFull()) complete(true);
  }

  function render(newIndex = -1) {
    const b = size();
    box.style.setProperty('--cols', b.cols); box.style.setProperty('--rows', b.rows);
    box.classList.toggle('box--single', b.id === 'single');
    sizeBtns.forEach((btn, i) => { btn.setAttribute('aria-checked', String(boxes[i].id === sizeId)); btn._name.textContent = L(boxes[i].sizeLabel || boxes[i].label); });
    slotsEl.textContent = '';
    for (let i = 0; i < b.count; i++) {
      const s = slots[i];
      const el = h('div', { class: 'slot' + (s ? ' is-filled' : ''), role: 'listitem', 'data-n': i + 1, 'aria-label': s ? byId[s.fid].name : t('bx.slotEmpty', { n: i + 1 }) });
      if (s) el.append(h('div', { class: 'ck', html: boxArtHTML(byId[s.fid], s.v) }));
      slotsEl.append(el);
    }
    const c = counts();
    menuFlavors.forEach((f) => {
      const r = tileRefs[f.id]; const n = c[f.id] || 0;
      r.out.textContent = n; r.badge.textContent = n; r.tile.classList.toggle('has-qty', n > 0);
      const gone = soldOut.has(f.id);
      r.tile.classList.toggle('is-out', gone); r.add.disabled = gone; r.outTag.hidden = !gone; r.outTag.textContent = t('gift.out');
      r.minus.disabled = n === 0; r.plus.disabled = isFull() || gone;
      r.add.setAttribute('aria-label', t('bx.addAria', { name: f.name }));
      r.minus.setAttribute('aria-label', t('bx.removeAria', { name: f.name }));
      r.plus.setAttribute('aria-label', t('bx.addAnother', { name: f.name }));
      r.out.setAttribute('aria-label', t('bx.qtyAria', { name: f.name }));
    });
    summary.textContent = '';
    const entries = Object.entries(c);
    if (!entries.length) summary.append(h('p', { class: 'bx-empty' }, t('bx.emptyHint')));
    entries.forEach(([fid, n]) => summary.append(h('span', { class: 'bx-sum-chip' }, `${n} × ${byId[fid].name}`,
      h('button', { type: 'button', 'aria-label': t('bx.removeAria', { name: byId[fid].name }), onclick: () => removeFlavor(fid) }, '×'))));
    counterN.innerHTML = `${slots.length} / ${b.count}<small>${t('bx.cookies')}</small>`;
    barFill.style.width = `${(slots.length / b.count) * 100}%`;
    totalEl.textContent = money(b.price);
    const left = b.count - slots.length;
    doneBtn.className = 'btn';
    doneBtn.setAttribute('aria-disabled', String(left > 0));
    /* PAY NOW solo existe con el checkout de Square activo: nunca abre WhatsApp */
    doneBtn.textContent = left > 0 ? (left === 1 ? t('bx.leftOne') : t('bx.left', { n: left })) : (editingId ? t('bx.save') : t('bx.add'));
    renderPerks();
    if (newIndex >= 0) return slotsEl.children[newIndex];
  }

  function renderPerks() {
    const eligible = !!size().giftEligible;
    perks.hidden = !eligible || !site.gift.enabled;
    real.hidden = !size().photo;
    gallery.refresh();
    /* Si ya hay una caja de 4 en el pedido sin regalo, se puede volver a abrir el selector */
    const pending = !!giftTargetBox();
    giftAsk.hidden = !pending;
    giftHow.hidden = pending || !giftsOn();
    giftAllOut.hidden = giftsOn();
  }

  /** Abre el selector de regalos para una caja del pedido. Con regalo confirmado muestra el pedido. */
  function askGift(boxId, onClose) {
    return openGiftPicker(boxId, onClose || ((chose) => {
      if (chose) window.dispatchEvent(new CustomEvent('nyc:open-cart'));
      else toast(t('gift.toastLater'));
    }));
  }

  function addCookie(fid, srcEl) {
    if (soldOut.has(fid)) return;
    if (isFull()) { toast(t('bx.fullToast')); return; }
    if (box.classList.contains('is-closed')) openLid();
    variant++;
    slots.push({ fid, v: variant });
    const idx = slots.length - 1;
    const slotEl = render(idx);
    const ck = $('.ck', slotEl);
    const fin = () => { if (isFull()) complete(); };
    if (!gsap || isReduced() || !srcEl) { fin(); return; }
    gsap.set(ck, { opacity: 0 });
    const from = srcEl.getBoundingClientRect(); const to = slotEl.getBoundingClientRect();
    flyTo({
      html: boxArtHTML(byId[fid], slots[idx].v), fromRect: from, size: Math.max(60, to.width * 1.1),
      toEl: slotEl, arc: -120,
      onDone: () => {
        // el slot pudo haberse redibujado mientras la cookie volaba
        const live = slotsEl.children[idx]; const liveCk = live && $('.ck', live);
        if (!liveCk) { fin(); return; }
        gsap.set(liveCk, { opacity: 1 });
        gsap.fromTo(liveCk, { scale: 1.25, rotate: gsap.utils.random(-30, 30) }, { scale: 1, rotate: gsap.utils.random(-8, 8), duration: .6, ease: 'elastic.out(1, .5)' });
        fin();
      },
    });
  }

  function removeFlavor(fid) {
    const i = slots.map((s) => s.fid).lastIndexOf(fid);
    if (i < 0) return;
    if (box.classList.contains('is-closed')) openLid();
    slots.splice(i, 1);
    render();
  }

  function clearSlots() { if (!slots.length) return; slots = []; if (box.classList.contains('is-closed')) openLid(); render(); }

  function surprise() {
    if (box.classList.contains('is-closed')) openLid();
    const pool = menuFlavors.map((f) => f.id).filter((id) => !soldOut.has(id));
    if (!pool.length) return;
    let k = 0;
    const left = size().count - slots.length;
    if (left <= 0) { toast(t('bx.alreadyFull')); return; }
    const tick = () => {
      if (isFull()) return;
      const fid = pool[Math.floor(Math.random() * pool.length)];
      addCookie(fid, tileRefs[fid].art);
      if (++k < left) setTimeout(tick, isReduced() ? 0 : 260);
    };
    tick();
  }

  /* ---------- tapa ---------- */
  function complete(quiet) {
    if (box.classList.contains('is-closed')) return;
    box.classList.add('is-closed'); lid.tabIndex = 0;
    if (gsap && !isReduced() && !quiet) {
      gsap.fromTo(lid, { y: '-120%', rotate: -4, opacity: 1 }, { y: '0%', rotate: 0, opacity: 1, duration: .8, ease: 'bounce.out', delay: .12,
        onComplete: () => { const r = box.getBoundingClientRect(); crumbs(r.left + r.width / 2, r.top + r.height / 2, 20); } });
      setTimeout(() => mascotSays(t('bx.ready'), 'box', 2800), 600);
    }
  }
  function openLid() {
    box.classList.remove('is-closed'); lid.tabIndex = -1;
    if (gsap && !isReduced()) gsap.to(lid, { y: '-120%', rotate: -4, opacity: 0, duration: .45, ease: 'power3.in', onComplete: () => gsap.set(lid, { clearProps: 'all' }) });
  }

  /* ---------- agregar al pedido ---------- */
  function finish() {
    /* Pedidos pausados desde la planilla: se puede armar y mirar, no agregar */
    if (ordersClosed()) { toast(closedText(), 5000); return; }
    if (!isFull()) { toast(t('bx.leftToast', { n: size().count - slots.length })); return; }
    const picks = counts();
    const wasEditing = editingId;
    const label = L(size().label);
    const single = sizeId === 'single';
    const firstFid = slots[0].fid;
    const wasEligible = wasEditing && !!boxById[getItem(wasEditing)?.sizeId]?.giftEligible;
    let itemId = null;
    if (editingId && !single) { replaceBox(editingId, sizeId, picks); itemId = editingId; }
    else {
      if (editingId) removeItem(editingId);
      if (single) addSingle(firstFid, 1); else itemId = addBox(sizeId, picks);
    }
    editingId = null;
    /* El selector se abre recién acá: la caja ya está completa y en el pedido. Editar una caja de 4 no lo vuelve a abrir. */
    const item = itemId && !wasEligible ? getItem(itemId) : null;
    const giftBoxId = item && boxCanTakeGift(item) ? itemId : null;
    const from = box.getBoundingClientRect();
    const done = () => {
      if (!giftBoxId) toast(wasEditing ? t('bx.saved') : t('bx.added', { name: label }));
      slots = []; box.classList.remove('is-closed'); gsap && gsap.set(lid, { clearProps: 'all' }); render();
      if (wasEditing) window.dispatchEvent(new CustomEvent('nyc:open-cart'));
      if (giftBoxId) askGift(giftBoxId);
    };
    if (gsap && !isReduced()) {
      flyTo({ html: single ? boxArtHTML(byId[firstFid], 0) : `<img src="${img('box-4-closed.webp')}" alt="" style="width:100%;height:100%;object-fit:contain">`, fromRect: from, toEl: $('#cartBtn'), size: 110, onDone: () => { bumpCart(); done(); } });
      gsap.fromTo(box, { scale: 1 }, { scale: .86, opacity: .35, duration: .45, ease: 'power2.in', yoyo: true, repeat: 1, clearProps: 'transform,opacity' });
    } else done();
  }

  /* editar una caja desde el carrito */
  window.addEventListener('nyc:edit-box', (e) => {
    const it = getItem(e.detail);
    if (!it || it.type !== 'box') return;
    editingId = it.id; sizeId = it.sizeId; slots = [];
    Object.entries(it.picks).forEach(([fid, n]) => { for (let i = 0; i < n; i++) slots.push({ fid, v: ++variant }); });
    box.classList.toggle('is-closed', slots.length >= size().count);
    lid.tabIndex = box.classList.contains('is-closed') ? 0 : -1;
    gsap && gsap.set(lid, { clearProps: 'all' });
    render();
    $('#box').scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
    toast(t('bx.editing'));
  });

  /* elegir una caja concreta desde otras partes (ej.: "Build a box of 4" en el carrito) */
  window.addEventListener('nyc:pick-size', (e) => { if (boxById[e.detail]?.enabled) setSize(e.detail, true); });

  onLang(() => render());
  watchStock((list) => {
    soldOut = list;
    /* Lo que se agotó mientras armaban la caja sale de la caja */
    const kept = slots.filter((s) => !soldOut.has(s.fid));
    if (kept.length !== slots.length) { slots = kept; if (box.classList.contains('is-closed')) openLid(); }
    render();
  });
  subscribe(() => renderPerks());
  $('#builder').before(closedNotice());
  onStore(() => render());
  render();
}
