/* CARRITO PERSONALIZADO — revisar → datos → mensaje, o → PAY NOW cuando Square está activo. */
import { site } from './data/site.js';
import { boxById } from './data/boxes.js';
import { byId } from './data/flavors.js';
import { $, h, money, img, isReduced, toast } from './util.js';
import { t, L, onLang, getLang } from './i18n.js';
import { getState, subscribe, setQty, removeItem, updateForm, cartTotal, cartCount, itemTotal, giftsOn, hasEligibleBox, boxCanTakeGift, setBoxGift, orderGifts, boxGiftQty, shippingTotal } from './state.js';
import { buildMessage, whatsappUrl, validate, describeItem, fulfillText } from './order.js';
import { checkAddress, quoteFresh, optionName, optionPrice, optionDetail, errorText, noticeTexts, undated } from './delivery.js';
import { boxArtHTML } from './tokens.js';
import { mascotSays } from './fx.js';
import { giftById, inviteThumb, openGiftPicker } from './gift.js';
import { ordersClosed, closedText, closedNotice, onStore, refreshStore } from './storeSettings.js';
import { squareLive, startCheckout, checkPaymentReturn, refreshStock } from './checkout.js';
import { nyNow } from './events.js';

export function initCart() {
  const gsap = window.gsap;
  const cart = $('#cart'), scrim = $('#scrim'), btn = $('#cartBtn'), countEl = $('#cartCount');
  let step = 'review';          // review | details | send
  let errors = {};
  let lastFocus = null;
  let paying = false;
  /* La última comprobación de dirección: { key, loading, options, matched, notices, error } */
  let ship = { key: '' };

  cart.innerHTML = `
    <header class="cart__head">
      <h2 id="cartTitle" data-i18n="cart.title"></h2>
      <button class="cart__close" type="button" data-i18n-aria="cart.close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
    </header>
    <ol class="cart__steps" data-i18n-aria="cart.steps"><li data-s="review" data-i18n="cart.step1"></li><li data-s="details" data-i18n="cart.step2"></li><li data-s="send" data-i18n="cart.step3"></li></ol>
    <div class="cart__body" id="cartBody" tabindex="-1"></div>
    <footer class="cart__foot" id="cartFoot"></footer>`;
  const body = $('#cartBody'), foot = $('#cartFoot');
  $('.cart__close', cart).addEventListener('click', close);
  scrim.addEventListener('click', () => { if (!cart.hidden) close(); });
  btn.addEventListener('click', () => open());
  document.addEventListener('keydown', (e) => {
    if (cart.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') trap(e);
  });
  window.addEventListener('nyc:open-cart', (e) => open(e.detail && cartCount() ? e.detail : undefined));
  // con el teclado virtual abierto, mantener visible el campo que se está escribiendo
  cart.addEventListener('focusin', (e) => {
    if (e.target.matches('input:not([type=radio]):not([type=checkbox]), textarea')) {
      setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: isReduced() ? 'auto' : 'smooth' }), 320);
    }
  });

  function trap(e) {
    const f = [...cart.querySelectorAll('button:not([disabled]),a[href],input,textarea,select,[tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(to) {
    if (to) step = to; else if (step === 'send') step = 'review';
    errors = {};
    lastFocus = document.activeElement;
    render();
    cart.hidden = false; scrim.hidden = false;
    document.body.classList.add('no-scroll'); btn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => { cart.classList.add('is-open'); scrim.classList.add('is-open'); });
    setTimeout(() => $('.cart__close', cart).focus({ preventScroll: true }), 60);
  }
  function close() {
    cart.classList.remove('is-open'); scrim.classList.remove('is-open');
    document.body.classList.remove('no-scroll'); btn.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!cart.classList.contains('is-open')) { cart.hidden = true; if (!$('#proposal')?.classList.contains('is-open')) scrim.hidden = true; } }, isReduced() ? 0 : 480);
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }

  /* ----- miniaturas ----- */
  const flavorThumb = (f) => (f.box ? boxArtHTML(f, 0) : `<img src="${img(f.img)}" alt="" style="border-radius:50%;object-fit:cover">`);
  function itemThumb(it) {
    if (it.type === 'single') return `<span class="ci__thumb">${flavorThumb(byId[it.flavorId])}</span>`;
    const ids = Object.keys(it.picks).slice(0, 3);
    return `<span class="ci__thumb ci__thumb--box">${ids.map((id, i) => `<span style="--i:${i}">${flavorThumb(byId[id])}</span>`).join('')}<b>${boxById[it.sizeId].count}</b></span>`;
  }

  /* ----- render ----- */
  function render() {
    const { cart: items, form } = getState();
    [...cart.querySelectorAll('.cart__steps li')].forEach((li) => li.classList.toggle('is-on', li.dataset.s === step));
    body.textContent = ''; foot.textContent = '';
    countEl.textContent = cartCount();
    if (step === 'review') renderReview(items);
    else if (step === 'details') renderDetails(items, form);
    else renderSend();
    /* Pedidos pausados desde la planilla: el pedido se puede ver y editar, pero no seguir ni pagar */
    if (ordersClosed()) {
      body.prepend(closedNotice());
      foot.querySelectorAll('.btn').forEach((b) => {
        b.setAttribute('aria-disabled', 'true');
        if (b.tagName === 'BUTTON') b.disabled = true; else { b.removeAttribute('href'); b.onclick = (e) => e.preventDefault(); }
      });
    }
  }

  function goTo(hash, sizeId) {
    close();
    if (sizeId) window.dispatchEvent(new CustomEvent('nyc:pick-size', { detail: sizeId }));
    setTimeout(() => $(hash).scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' }), 120);
  }

  function renderReview(items) {
    if (!items.length) {
      body.append(h('div', { class: 'cart__empty' },
        h('img', { src: 'assets/mascot/sleep.webp', alt: '', width: 760, height: 661, loading: 'lazy' }),
        h('h3', {}, t('cart.emptyTitle')),
        h('p', {}, t('cart.emptyText')),
        h('div', { class: 'cart__empty-cta' },
          h('button', { class: 'btn btn--choc btn--sm', type: 'button', onclick: () => goTo('#box') }, t('cart.buildBox')),
          h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: () => goTo('#sabores') }, t('cart.seeFlavors')))));
      return;
    }
    const ul = h('ul', { class: 'cart__list' });
    items.forEach((it) => {
      const d = describeItem(it);
      const size = it.type === 'box' ? boxById[it.sizeId] : null;
      const qty = h('div', { class: 'qty qty--sm' },
        h('button', { type: 'button', 'aria-label': t('cart.less'), onclick: () => change(it.id, it.qty - 1) }, '−'),
        h('output', {}, String(it.qty)),
        h('button', { type: 'button', 'aria-label': t('cart.more'), onclick: () => change(it.id, it.qty + 1) }, '+'));
      ul.append(h('li', { class: 'ci', 'data-id': it.id },
        h('span', { html: itemThumb(it) }),
        h('div', { class: 'ci__main' },
          h('h3', {}, d.title),
          d.lines.length ? h('p', { class: 'ci__lines' }, d.lines.join(' · ')) : null,
          h('div', { class: 'ci__row' }, qty,
            size ? h('button', { class: 'link-btn link-btn--dark', type: 'button', onclick: () => { close(); setTimeout(() => window.dispatchEvent(new CustomEvent('nyc:edit-box', { detail: it.id })), 300); } }, t('cart.modify')) : null)),
        h('div', { class: 'ci__side' },
          h('b', {}, money(itemTotal(it))),
          h('button', { class: 'ci__rm', type: 'button', 'aria-label': t('cart.removeAria', { name: d.title }), onclick: () => remove(it.id) }, t('cart.remove'))),
        size?.photo ? h('figure', { class: 'ci__photo' },
          h('img', { src: img(size.photo), alt: t('bx.realAlt'), width: 768, height: 610, loading: 'lazy' }),
          h('figcaption', {}, t('cart.boxCaption'))) : null,
        boxGiftRow(it)));
    });
    body.append(ul);
    if (!hasEligibleBox() && giftsOn()) body.append(h('div', { class: 'gift-nudge' },
      h('img', { src: img(inviteThumb()), alt: '', width: 64, height: 64, loading: 'lazy' }),
      h('p', {}, t('gift.nudge')),
      h('button', { class: 'link-btn link-btn--dark', type: 'button', onclick: () => goTo('#box', 'box4') }, t('gift.nudgeCta'))));
    body.append(h('p', { class: 'cart__fine' }, t('cart.fine')));
    foot.append(totalsBlock(), h('button', { class: 'btn btn--choc', type: 'button', onclick: () => { step = 'details'; render(); body.scrollTo(0, 0); } }, t('cart.continue')));
  }

  /** El regalo dentro de su caja de 4: el elegido, o la invitación a elegirlo. */
  function boxGiftRow(it) {
    const pickerDone = () => render();
    if (it.gift) {
      const g = giftById(it.gift);
      const n = boxGiftQty(it);
      return h('div', { class: 'ci__gift', 'data-gift': g.id },
        h('span', { class: 'ci__gift-img' }, h('img', { src: img(g.thumb), alt: L(g.alt), width: g.w, height: g.h })),
        h('div', { class: 'ci__gift-text' },
          h('b', {}, `${n > 1 ? `${n} × ` : ''}${t('gift.line', { name: L(g.name) })}`),
          h('small', {}, t('gift.included')),
          h('div', { class: 'ci__gift-btns' },
            h('button', { class: 'link-btn link-btn--dark', type: 'button', onclick: () => openGiftPicker(it.id, pickerDone) }, t('gift.change')),
            h('button', { class: 'link-btn link-btn--dark', type: 'button', onclick: () => { setBoxGift(it.id, false); render(); } }, t('gift.remove')))));
    }
    if (!boxCanTakeGift(it)) return null;
    return h('div', { class: 'ci__gift ci__gift--ask' },
      h('span', { class: 'ci__gift-img' }, h('img', { src: img(inviteThumb()), alt: '', width: 64, height: 64, loading: 'lazy' })),
      h('div', { class: 'ci__gift-text' },
        h('b', {}, t('gift.title')),
        h('small', {}, t('gift.included')),
        h('div', { class: 'ci__gift-btns' },
          h('button', { class: 'btn btn--choc btn--sm', type: 'button', onclick: () => openGiftPicker(it.id, pickerDone) }, t('gift.ask')))));
  }

  function totalsBlock() {
    const n = cartCount();
    return h('div', { class: 'cart__total' }, h('span', {}, `${n} ${n === 1 ? t('cart.cookie') : t('cart.cookies')} · ${t('cart.estimated')}`), h('b', {}, money(cartTotal())));
  }

  function change(id, q) { setQty(id, q); render(); }
  function remove(id) {
    const li = body.querySelector(`[data-id="${id}"]`);
    if (li && gsap && !isReduced()) gsap.to(li, { x: 80, opacity: 0, duration: .3, ease: 'power2.in', onComplete: () => { removeItem(id); render(); } });
    else { removeItem(id); render(); }
  }

  /* ----- dirección de entrega: con pagos activos, completa y comprobada por el servidor, que da las opciones y su costo ----- */
  const shipKey = () => { const { form } = getState(); return JSON.stringify([form.address.trim(), form.unit.trim(), cartCount()]); };

  /** Pide las opciones de la dirección escrita. Si hay una sola, queda elegida. */
  async function runCheck() {
    const { form } = getState();
    const key = shipKey();
    ship = { key, loading: true };
    drawShip();
    try {
      const r = await checkAddress(form.address.trim(), form.unit.trim(), cartCount());
      if (ship.key !== key) return;
      ship = { key, options: r.options, matched: r.matched, notices: r.notices };
      updateForm({ quote: r.options.length === 1 ? r.options[0] : null });
    } catch (err) {
      if (ship.key !== key) return;
      ship = { key, error: errorText(err.code) };
      updateForm({ quote: null });
    }
    delete errors.address;
    /* La opción elegida decide si se pide fecha: se vuelve a dibujar el formulario */
    if (step === 'details') rerender(); else drawShip();
    /* Las opciones aparecen debajo del botón: se traen a la vista */
    body.querySelector('.ship')?.scrollIntoView({ block: 'nearest' });
  }

  /** Vuelve a dibujar sin mover la pantalla: las opciones siguen a la vista */
  function rerender() {
    const y = body.scrollTop;
    render();
    body.scrollTop = y;
  }

  function drawShip() {
    const box = body.querySelector('.ship');
    if (!box) return;
    const { form } = getState();
    box.textContent = '';
    if (ship.loading) { box.append(h('p', { class: 'ship__wait' }, t('ship.checking'))); return; }
    if (ship.error) { box.append(h('p', { class: 'ship__err', role: 'alert' }, ship.error)); return; }
    /* Al volver al carrito sin comprobar de nuevo: se muestra la opción ya elegida, si sigue valiendo */
    const options = ship.key === shipKey() && ship.options ? ship.options : (quoteFresh(form.quote) ? [form.quote] : null);
    if (!options) return;
    const matched = ship.key === shipKey() && ship.matched ? ship.matched : form.quote.matched;
    if (matched) box.append(h('p', { class: 'ship__matched' }, t('ship.matched', { address: matched })));
    if (!options.length) box.append(h('p', { class: 'ship__err' }, t('ship.none')));
    else box.append(h('div', { class: 'ful ship__opts', role: 'radiogroup', 'aria-label': t('ship.choose') },
      options.map((o) => h('label', { class: 'ful__opt ship__opt' + (form.quote?.id === o.id ? ' is-on' : '') },
        h('input', { type: 'radio', name: 'ship', value: o.id, checked: form.quote?.id === o.id, onchange: () => { updateForm({ quote: o }); delete errors.address; rerender(); } }),
        h('b', {}, optionName(o), h('em', {}, optionPrice(o))), h('span', {}, optionDetail(o))))));
    noticeTexts((ship.key === shipKey() && ship.notices) || [], options).forEach((n) => box.append(h('p', { class: 'f__hint' }, n)));
  }

  function addressFields(form, inp, on, clearErr) {
    if (!squareLive()) return field('zone', t('cart.fZone'), inp('zone', 'text', { ac: 'street-address' }), t('cart.fZoneHint'));
    /* Cambiar la dirección anula el costo elegido: hay que volver a comprobarla */
    const edit = (id) => (e) => { on(id)(e); clearErr('address', e.target); if (getState().form.quote) updateForm({ quote: null }); ship = { key: '' }; drawShip(); };
    const input = (id, ac, extra = {}) => h('input', { id: `f-${id}`, type: 'text', value: form[id], autocomplete: ac, oninput: edit(id), ...extra });
    return h('div', { class: 'cart__address' },
      field('address', t('cart.fAddress'), input('address', 'street-address', { placeholder: t('cart.fAddressPh') }), t('cart.fAddressHint')),
      field('unit', t('cart.fUnit'), input('unit', 'address-line2')),
      h('button', { class: 'btn btn--ghost btn--sm ship__check', type: 'button', onclick: runCheck }, t('ship.check')),
      h('div', { class: 'ship', 'aria-live': 'polite' }));
  }

  /* ----- detalles ----- */
  function field(id, label, input, hint) {
    return h('div', { class: 'f' + (errors[id] ? ' has-err' : ''), 'data-f': id },
      h('label', { for: `f-${id}` }, label), input,
      errors[id] ? h('p', { class: 'f__err', role: 'alert' }, errors[id]) : (hint ? h('p', { class: 'f__hint' }, hint) : null));
  }
  function renderDetails(items, form) {
    const on = (k) => (e) => updateForm({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
    /* el aviso se va apenas la persona corrige el campo, sin esperar a volver a enviar */
    const clearErr = (id, el) => {
      if (!errors[id]) return;
      delete errors[id];
      const f = el.closest('.f');
      f.classList.remove('has-err');
      f.querySelector('.f__err')?.remove();
    };
    const inp = (id, type = 'text', extra = {}) => h('input', Object.assign({ id: `f-${id}`, type, value: form[id], autocomplete: extra.ac || 'off', oninput: (e) => { on(id)(e); clearErr(id, e.target); } }, extra.attrs || {}));

    const ful = h('div', { class: 'ful', role: 'radiogroup', 'aria-label': t('cart.fFulfill') },
      site.fulfillment.map((o) => h('label', { class: 'ful__opt' + (form.fulfillment === o.id ? ' is-on' : '') },
        h('input', { type: 'radio', name: 'ful', value: o.id, checked: form.fulfillment === o.id, onchange: () => { updateForm({ fulfillment: o.id }); errors = {}; render(); } }),
        h('b', {}, fulfillText(o, 'label')), h('span', {}, fulfillText(o, 'detail')))));
    const cur = site.fulfillment.find((f) => f.id === form.fulfillment);

    const giftBox = h('div', { class: 'gift' + (form.gift ? ' is-on' : '') },
      h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: form.gift, onchange: (e) => { updateForm({ gift: e.target.checked }); render(); } }), h('span', { class: 'tr' }), h('span', {}, t('cart.isGift'))),
      form.gift ? h('div', { class: 'gift__fields' },
        field('giftTo', t('cart.fGiftTo'), inp('giftTo', 'text')),
        field('giftMsg', t('cart.fGiftMsg'), h('textarea', { id: 'f-giftMsg', rows: 2, maxlength: 140, oninput: on('giftMsg') }, form.giftMsg))) : null);

    body.append(h('form', { class: 'cart__form', novalidate: true, onsubmit: (e) => { e.preventDefault(); toSend(); } },
      field('name', t('cart.fName'), inp('name', 'text', { ac: 'name' })),
      field('contact', t('cart.fContact'), inp('contact', 'text', { ac: 'tel' }), t('cart.fContactHint')),
      h('fieldset', { class: 'f' }, h('legend', {}, t('cart.fFulfill')), ful, h('p', { class: 'f__hint' }, L(cur?.note) || '')),
      form.fulfillment === 'delivery' ? addressFields(form, inp, on, clearErr) : null,
      /* UPS se despacha el día fijo de envío: no se elige fecha */
      squareLive() && undated(form) ? null
        : field('date', form.fulfillment === 'market' ? t('cart.fDateMarket') : t('cart.fDate'), inp('date', 'date', squareLive() ? { attrs: { min: nyNow().date } } : {}), squareLive() && form.fulfillment !== 'market' ? t(`cart.fDateHint_${form.fulfillment}`) : t('cart.fDateHint')),
      giftBox,
      field('notes', t('cart.fNotes'), h('textarea', { id: 'f-notes', rows: 3, oninput: on('notes'), placeholder: t('cart.fNotesPh') }, form.notes))));
    foot.append(h('button', { class: 'link-btn link-btn--dark', type: 'button', onclick: () => { step = 'review'; errors = {}; render(); } }, t('cart.back')),
      h('button', { class: 'btn btn--choc', type: 'button', onclick: toSend }, t('cart.review')));
    drawShip();
  }

  async function toSend() {
    /* Con una dirección escrita pero sin comprobar, se comprueba sola antes de seguir */
    const pending = () => { const { form } = getState(); return squareLive() && form.fulfillment === 'delivery' && form.address.trim() && !quoteFresh(form.quote); };
    if (pending() && ship.key !== shipKey()) await runCheck();
    const { cart: items, form } = getState();
    errors = validate(form, items);
    if (Object.keys(errors).length) {
      render();
      const first = body.querySelector('.has-err input, .has-err textarea, .has-err select');
      first && first.focus();
      if (gsap && !isReduced()) gsap.fromTo(body.querySelectorAll('.has-err'), { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' });
      return;
    }
    step = 'send'; render(); body.scrollTo(0, 0);
  }

  /* ----- enviar ----- */
  function renderSend() {
    const { cart: items } = getState();
    const live = squareLive();
    const msg = buildMessage({ summary: live });
    const wa = whatsappUrl(msg);
    const ig = site.contact.instagram;
    const pre = h('pre', { class: 'msg', tabindex: '0', 'aria-label': t('cart.msgAria') }, msg);
    const copy = async () => {
      try { await navigator.clipboard.writeText(msg); toast(t('cart.copied')); }
      catch { pre.focus(); const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast(t('cart.copyFail')); }
    };
    const boxPhoto = items.map((i) => i.type === 'box' && boxById[i.sizeId].photo).find(Boolean);
    if (boxPhoto) body.append(
      h('figure', { class: 'send__box' },
        h('img', { src: img(boxPhoto), alt: t('bx.realAlt'), width: 768, height: 610, loading: 'lazy' }),
        h('figcaption', {}, t('cart.boxCaption'), ...orderGifts().map(({ gift }) => h('span', { class: 'send__gift' }, `+ ${t('gift.line', { name: L(gift.name) })}`)))));
    body.append(
      h('p', { class: 'send__lead' }, t('cart.sendLead')),
      pre,
      h('p', { class: 'cart__fine' }, t('cart.sendFine')));
    if (live) {
      foot.append(
        h('button', { class: 'link-btn link-btn--dark', type: 'button', disabled: paying, onclick: () => { step = 'details'; render(); } }, t('cart.edit')),
        h('div', { class: 'send__btns' }, h('button', { class: 'btn btn--choc cart__pay', type: 'button', disabled: paying, onclick: pay }, paying ? t('pay.going') : t('bx.pay'))));
      return;
    }
    foot.append(
      h('button', { class: 'link-btn link-btn--dark', type: 'button', onclick: () => { step = 'details'; render(); } }, t('cart.edit')),
      h('div', { class: 'send__btns' },
        wa ? h('a', { class: 'btn btn--choc', href: wa, target: '_blank', rel: 'noopener', onclick: afterOpen }, t('cart.openWa')) : h('a', { class: 'btn btn--choc', href: ig.dm, target: '_blank', rel: 'noopener', onclick: afterOpen }, 'Instagram'),
        h('button', { class: 'btn btn--ghost', type: 'button', onclick: copy }, t('cart.copy'))));
  }
  function afterOpen() {
    mascotSays(t('cart.sent'), 'hug', 4200);
  }

  /* ----- pagar con Square ----- */
  async function pay() {
    if (paying || ordersClosed()) return;
    paying = true;
    render();
    try {
      const result = await startCheckout(getLang());
      /* Va camino a Square: el botón sigue desactivado para que no se pueda tocar dos veces */
      if (!result.paid) return;
      paying = false;
      step = 'review';
      close();
      showPayResult({ status: 'paid', ref: result.ref });
    } catch (err) {
      paying = false;
      render();
      /* El costo de entrega venció o el pedido ya no ocupa las mismas cajas: se vuelve a comprobar, sin cobrar */
      const quoteGone = err.details?.some((d) => d.startsWith('quote_'));
      if (quoteGone) { updateForm({ quote: null }); ship = { key: '' }; }
      if (err.code === 'total_changed' || err.code === 'sold_out') { step = 'review'; render(); }
      if (err.code === 'invalid_order') { step = 'details'; render(); }
      if (err.code === 'sold_out') { refreshStock(); toast(t('pay.errSold', { names: err.flavors.join(', ') }), 6000); return; }
      /* Store Settings cambió mientras pagaban: se vuelve a leer (quita el regalo agotado o pausa la tienda) */
      if (err.code === 'orders_closed') { await refreshStore(); step = 'review'; render(); toast(closedText(), 6000); return; }
      if (err.code === 'gift_unavailable') { await refreshStore(); step = 'review'; render(); return; }
      if (err.code === 'settings_unavailable') { toast(t('pay.errSettings'), 6000); return; }
      toast(t(err.code === 'total_changed' ? 'pay.errTotal' : quoteGone ? 'pay.errQuote' : err.code === 'invalid_order' ? 'pay.errData' : 'pay.err'), 5000);
    }
  }

  /** Confirmación, con el mismo aviso que el popup de regalos. */
  function showPayResult({ status, ref }) {
    const paid = status === 'paid';
    const dismiss = () => { root.remove(); window.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (e.key === 'Escape') dismiss(); };
    const closeBtn = h('button', { class: 'cart__close gift-pop__close', type: 'button', 'aria-label': t('gift.close'), onclick: dismiss, html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' });
    const card = h('div', { class: 'gift-pop__card pay-result', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'payTitle', tabindex: '-1' },
      closeBtn,
      h('div', { class: 'gift-pop__scroll' },
        h('header', { class: 'gift-pop__head' },
          h('img', { class: 'gift-pop__mascot', src: 'assets/mascot/hug.webp', alt: '', width: 760, height: 760 }),
          h('div', {},
            h('p', { class: 'gift-pop__off-head' }, t(paid ? 'pay.doneEyebrow' : 'pay.waitEyebrow')),
            h('h3', { id: 'payTitle' }, t(paid ? 'pay.doneTitle' : 'pay.waitTitle')),
            h('p', { class: 'gift-pop__copy' }, t(paid ? 'pay.doneCopy' : 'pay.waitCopy')),
            h('p', { class: 'gift-pop__avail' }, t('pay.ref', { ref }))))),
      h('footer', { class: 'gift-pop__foot' }, h('button', { class: 'btn btn--choc gift-pop__confirm', type: 'button', onclick: dismiss }, t('pay.close'))));
    const root = h('div', { class: 'gift-pop' }, card);
    document.body.append(root);
    window.addEventListener('keydown', onKey, true);
    card.focus({ preventScroll: true });
  }
  checkPaymentReturn(showPayResult);

  /* ----- suscripción ----- */
  subscribe(() => {
    countEl.textContent = cartCount();
    if (!cart.hidden && step === 'review') render();
  });
  onLang(() => { if (!cart.hidden) render(); });
  window.addEventListener('nyc:toast', (e) => toast(e.detail));
  window.addEventListener('nyc:gift-lost', () => toast(t('gift.toastLost')));
  window.addEventListener('nyc:gift-out', () => toast(t('gift.toastOut'), 5000));
  onStore(() => { if (!cart.hidden) render(); });
}
