/* REGALOS — la galería de la página solo informa; el regalo se elige en el popup, después de agregar la caja de 4.
   Qué artículos hay y cuáles están disponibles se edita en data/site.js (site.gift.items). */
import { site } from './data/site.js';
import { h, img, isReduced } from './util.js';
import { t, L, onLang } from './i18n.js';
import { getItem, boxCanTakeGift, setBoxGift } from './state.js';

const items = site.gift.items;
export const giftById = (id) => items.find((g) => g.id === id);
/** Foto de la invitación a elegir regalo: la del primer artículo disponible. */
export const inviteThumb = () => (items.find((g) => g.available) || items[0]).thumb;
const photosOf = (g) => g.photos || [{ src: g.thumb, w: g.w, h: g.h }];

const CLOSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const ZOOM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Artículo agotado: en grises, con su estado y sin ninguna acción. */
function outOfStock(g, refreshers) {
  const name = h('b');
  const tag = h('span', { class: 'gift-out' });
  const pic = h('img', { src: img(g.thumb), width: g.w, height: g.h, loading: 'lazy' });
  refreshers.push(() => { name.textContent = L(g.name); tag.textContent = t('gift.out'); pic.alt = L(g.alt); });
  return h('li', { class: 'gift-mini', 'data-gift': g.id, 'aria-disabled': 'true' }, h('span', { class: 'gift-mini__img' }, pic), h('span', { class: 'gift-mini__text' }, name, tag));
}

/** Galería de la sección Build Your Box. No selecciona nada. */
export function giftGallery() {
  const on = h('div', { class: 'gift-shelf__on' });
  const off = h('ul', { class: 'gift-shelf__off' });
  let refreshers = [];
  let shown = '';
  /* Se rearma si cambió qué hay disponible (Store Settings); si no, solo cambia el idioma */
  const build = () => {
    const now = items.map((g) => `${g.id}:${g.available}`).join();
    if (now === shown) return;
    shown = now; refreshers = []; on.textContent = ''; off.textContent = '';
  items.forEach((g) => {
    if (!g.available) { off.append(outOfStock(g, refreshers)); return; }
    const name = h('figcaption');
    const pic = h('img', { src: img(g.thumb), width: g.w, height: g.h, loading: 'lazy' });
    refreshers.push(() => { name.textContent = L(g.name); pic.alt = L(g.alt); });
    on.append(h('figure', { class: 'gift-item', 'data-gift': g.id }, h('span', { class: 'gift-item__img' }, pic), name));
  });
  };
  const refresh = () => { build(); refreshers.forEach((fn) => fn()); };
  refresh();
  return { el: h('div', { class: 'gift-shelf' }, on, off), refresh };
}

/* ---------- Vista ampliada de un artículo disponible ---------- */
let view = null;

function buildView() {
  const photo = h('img', { class: 'gift-view__photo', alt: '' });
  const name = h('h3', { id: 'giftViewName' });
  const side = h('p', { class: 'gift-view__note' });
  const pick = h('button', { class: 'btn btn--choc gift-view__pick', type: 'button' });
  const close = h('button', { class: 'cart__close gift-view__close', type: 'button', html: CLOSE_ICON });
  const prev = h('button', { class: 'fl-side gift-view__side gift-view__side--prev', type: 'button', html: arrow('M15 5l-7 7 7 7') });
  const next = h('button', { class: 'fl-side gift-view__side gift-view__side--next', type: 'button', html: arrow('M9 5l7 7-7 7') });
  const card = h('div', { class: 'gift-view__card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'giftViewName' },
    close,
    h('div', { class: 'gift-view__stage' }, photo, prev, next),
    h('div', { class: 'gift-view__body' }, name, side, pick));
  const root = h('div', { class: 'gift-view', hidden: true }, card);
  document.body.append(root);

  const state = { g: null, i: 0, chosen: false, onPick: null, last: null };

  function render() {
    const list = photosOf(state.g);
    const p = list[state.i];
    photo.src = img(p.src); photo.alt = L(state.g.alt); photo.width = p.w; photo.height = p.h;
    name.textContent = L(state.g.name);
    side.textContent = p.label ? t(p.label) : ''; side.hidden = !p.label;
    prev.hidden = next.hidden = list.length < 2;
    pick.textContent = state.chosen ? `✓ ${t('gift.chosen')}` : t('gift.choose');
    pick.classList.toggle('is-on', state.chosen);
    close.setAttribute('aria-label', t('gift.close'));
    prev.setAttribute('aria-label', t('gift.prev')); next.setAttribute('aria-label', t('gift.next'));
  }
  const step = (d) => { const n = photosOf(state.g).length; state.i = (state.i + d + n) % n; render(); };
  function hide() {
    root.hidden = true;
    window.removeEventListener('keydown', onKey, true);
    state.last && state.last.focus && state.last.focus({ preventScroll: true });
  }
  function onKey(e) {
    e.stopPropagation();
    if (e.key === 'Escape') hide();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'Tab') trapTab(e, card);
  }
  close.addEventListener('click', hide);
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  root.addEventListener('click', (e) => { if (e.target === root) hide(); });
  pick.addEventListener('click', () => { state.onPick(state.g.id); hide(); });
  onLang(() => { if (!root.hidden) render(); });

  return {
    isOpen: () => !root.hidden,
    open(g, i, chosen, onPick) {
      Object.assign(state, { g, i, chosen, onPick, last: document.activeElement });
      render();
      root.hidden = false;
      window.addEventListener('keydown', onKey, true);
      close.focus({ preventScroll: true });
      if (window.gsap && !isReduced()) window.gsap.fromTo(card, { y: 40, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .45, ease: 'power3.out', clearProps: 'transform,opacity' });
    },
  };
}

function trapTab(e, scope) {
  const f = [...scope.querySelectorAll('button:not([disabled])')].filter((el) => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !scope.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------- Popup para elegir el regalo ---------- */
let picker = null;

function buildPicker() {
  const refreshers = [];
  const state = { boxId: null, picked: null, onClose: null, last: null, locked: false };

  const eyebrow = h('p', { class: 'gift-card__eyebrow' });
  const title = h('h3', { id: 'giftPopTitle' });
  const copy = h('p', { class: 'gift-pop__copy' });
  const offHead = h('p', { class: 'gift-pop__off-head' });
  const avail = h('p', { class: 'gift-pop__avail' });
  const close = h('button', { class: 'cart__close gift-pop__close', type: 'button', html: CLOSE_ICON });
  const confirm = h('button', { class: 'btn btn--choc gift-pop__confirm', type: 'button', disabled: true });
  const skip = h('button', { class: 'link-btn link-btn--dark gift-pop__skip', type: 'button' });

  const opts = h('div', { class: 'gift-pop__opts', role: 'radiogroup', 'aria-labelledby': 'giftPopTitle' });
  const off = h('ul', { class: 'gift-shelf__off gift-pop__off' });
  const refs = [];
  items.forEach((g) => {
    if (!g.available) { off.append(outOfStock(g, refreshers)); return; }
    const pic = h('img', { src: img(g.thumb), alt: '', width: g.w, height: g.h });
    const name = h('b', { class: 'gift-opt__name' });
    const caption = g.caption ? h('small', { class: 'gift-opt__caption' }) : null;
    const pick = h('button', { class: 'gift-opt__pick', type: 'button', role: 'radio', onclick: () => select(g.id) },
      h('span', { class: 'gift-opt__img' }, pic, h('i', { class: 'gift-opt__check', 'aria-hidden': 'true' }, '✓')), name, caption);
    const zoom = h('button', { class: 'gift-opt__zoom', type: 'button', html: ZOOM_ICON, onclick: () => {
      if (!view) view = buildView();
      view.open(g, 0, state.picked === g.id, select);
    } });
    const el = h('div', { class: 'gift-opt', 'data-gift': g.id }, pick, zoom);
    opts.append(el);
    refs.push({ g, el, pic, name, caption, pick, zoom });
  });
  const card = h('div', { class: 'gift-pop__card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'giftPopTitle', tabindex: '-1' },
    close,
    h('div', { class: 'gift-pop__scroll' },
      h('header', { class: 'gift-pop__head' },
        h('img', { class: 'gift-pop__mascot', src: 'assets/mascot/hug.webp', alt: '', width: 760, height: 760 }),
        h('div', {}, eyebrow, title, copy)),
      opts,
      h('div', { class: 'gift-pop__more' }, offHead, off),
      avail),
    h('footer', { class: 'gift-pop__foot' }, confirm, skip));
  const root = h('div', { class: 'gift-pop', hidden: true }, card);
  document.body.append(root);

  function select(id) {
    if (!giftById(id)?.available) return;
    state.picked = id;
    render();
  }

  function render() {
    const current = getItem(state.boxId)?.gift;
    eyebrow.textContent = t('gift.popEyebrow');
    title.textContent = t('gift.popTitle');
    copy.textContent = t('gift.popCopy');
    offHead.textContent = t('gift.outHead');
    avail.textContent = t('gift.avail');
    confirm.textContent = t('gift.confirm');
    confirm.disabled = !state.picked;
    skip.textContent = current ? t('gift.keep') : t('gift.skip');
    close.setAttribute('aria-label', t('gift.close'));
    refs.forEach(({ g, el, pic, name, caption, pick, zoom }) => {
      const on = state.picked === g.id;
      pic.alt = L(g.alt);
      name.textContent = L(g.name);
      if (caption) caption.textContent = t(g.caption);
      el.classList.toggle('is-on', on);
      pick.setAttribute('aria-checked', String(on));
      zoom.setAttribute('aria-label', t('gift.viewAria', { name: L(g.name) }));
    });
    refreshers.forEach((fn) => fn());
  }

  function hide(chose) {
    root.hidden = true;
    window.removeEventListener('keydown', onKey, true);
    if (!state.locked) document.body.classList.remove('no-scroll');
    state.last && state.last.focus && state.last.focus({ preventScroll: true });
    const cb = state.onClose;
    state.onClose = null;
    cb && cb(chose);
  }
  function onKey(e) {
    e.stopPropagation();   // lo que esté debajo del popup no debe reaccionar a estas teclas
    if (view && view.isOpen()) return;
    if (e.key === 'Escape') hide(false);
    if (e.key === 'Tab') trapTab(e, card);
  }
  close.addEventListener('click', () => hide(false));
  skip.addEventListener('click', () => hide(false));
  root.addEventListener('click', (e) => { if (e.target === root) hide(false); });
  confirm.addEventListener('click', () => {
    if (!state.picked) return;
    hide(setBoxGift(state.boxId, state.picked) === state.picked);
  });
  onLang(() => { if (!root.hidden) render(); });

  return {
    open(boxId, onClose) {
      Object.assign(state, { boxId, onClose, picked: getItem(boxId)?.gift || null, last: document.activeElement, locked: document.body.classList.contains('no-scroll') });
      render();
      root.hidden = false;
      document.body.classList.add('no-scroll');
      window.addEventListener('keydown', onKey, true);
      card.querySelector('.gift-pop__scroll').scrollTop = 0;
      card.focus({ preventScroll: true });
      if (window.gsap && !isReduced()) window.gsap.fromTo(card, { y: 50, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .5, ease: 'back.out(1.5)', clearProps: 'transform,opacity' });
    },
  };
}

/** Abre el selector para una caja del pedido. onClose(eligió) se llama siempre al cerrarlo. Devuelve false si esa caja no admite regalo. */
export function openGiftPicker(boxId, onClose) {
  const it = getItem(boxId);
  if (!it || !(it.gift || boxCanTakeGift(it))) return false;
  if (!picker) picker = buildPicker();
  picker.open(boxId, onClose);
  return true;
}
