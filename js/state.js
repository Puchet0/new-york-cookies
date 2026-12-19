/* Estado global del pedido (carrito + formulario + regalo de la caja de 4). Sin pagos. */
import { store, uid } from './util.js';
import { boxById } from './data/boxes.js';
import { byId } from './data/flavors.js';
import { site } from './data/site.js';

const KEY_CART = 'nyc.cart.v2';
const KEY_FORM = 'nyc.form.v2';

/* address y unit: la dirección completa con pagos activos. quote: la opción de entrega elegida, firmada por el servidor */
const EMPTY_FORM = { name: '', contact: '', fulfillment: 'delivery', zone: '', address: '', unit: '', quote: null, date: '', gift: false, giftTo: '', giftMsg: '', notes: '' };
const giftItem = (id) => site.gift.items.find((g) => g.id === id);

const listeners = new Set();
let cart = store.get(KEY_CART, []).filter(valid);
let form = Object.assign({}, EMPTY_FORM, store.get(KEY_FORM, {}));
delete form.freeGift;   // pedidos guardados cuando el regalo iba en el formulario y no en la caja
['street', 'area', 'zip'].forEach((k) => delete form[k]);   // dirección por zona y código postal, antes de la dirección completa
let giftLost = false;

/** Descarta lo que ya no existe: tamaños desactivados, sabores no disponibles o cajas incompletas. */
function valid(it) {
  if (!it || !Number.isInteger(it.qty) || it.qty < 1) return false;
  if (it.type === 'single') return !!byId[it.flavorId]?.available;
  if (it.type === 'box') {
    const size = boxById[it.sizeId];
    if (!size || !size.enabled || !it.picks) return false;
    const ids = Object.keys(it.picks);
    const total = ids.reduce((s, k) => s + it.picks[k], 0);
    return total === size.count && ids.every((k) => byId[k]?.available);
  }
  return false;
}

/* ---------- Regalo: va guardado en su caja de 4 (it.gift), se va con ella y nunca suma al total ---------- */
const isEligible = (it) => it.type === 'box' && !!boxById[it.sizeId]?.giftEligible;
export const giftsOn = () => !!site.gift.enabled && site.gift.items.some((g) => g.available);
export const hasEligibleBox = () => cart.some(isEligible);
/** Cada caja de 4 va en su propia línea, porque cada una elige su regalo. */
const separateEligible = () => {
  cart = cart.flatMap((it) => (isEligible(it) && it.qty > 1
    ? Array.from({ length: it.qty }, (_, i) => { const copy = { ...it, picks: { ...it.picks }, qty: 1, id: i ? uid() : it.id }; if (i) delete copy.gift; return copy; })
    : [it]));
};
/** Una caja sin regalo puede recibirlo si es de 4 y si la regla de site.gift.perEligibleBox lo permite. */
export const boxCanTakeGift = (it) => giftsOn() && isEligible(it) && !it.gift && (site.gift.perEligibleBox || !cart.some((i) => i.gift));
/** La primera caja del pedido que todavía puede recibir regalo, o undefined. */
export const giftTargetBox = () => cart.find(boxCanTakeGift);
/** Los regalos elegidos: [{ item, gift, qty }]. */
export const orderGifts = () => cart.filter((it) => it.gift).map((it) => ({ item: it, gift: giftItem(it.gift), qty: site.gift.perEligibleBox ? it.qty : 1 }));
export const boxGiftQty = (it) => (it.gift ? (site.gift.perEligibleBox ? it.qty : 1) : 0);

function normalizeGifts() {
  let kept = false;
  cart.forEach((it) => {
    if (!it.gift) return;
    if (!site.gift.enabled || !isEligible(it) || !giftItem(it.gift)?.available || (kept && !site.gift.perEligibleBox)) {
      delete it.gift;
      giftLost = true;
    } else kept = true;
  });
}

/** Asocia el regalo a una caja de 4, o lo quita con false. Devuelve el regalo que queda en esa caja.
    Un artículo agotado, una caja que no es de 4 o un regalo de más no se aceptan. */
export function setBoxGift(itemId, id) {
  const it = cart.find((i) => i.id === itemId);
  if (!it) return false;
  if (id === false) {
    if (it.gift) { delete it.gift; emit(); }
    return false;
  }
  if (!giftItem(id)?.available || !(it.gift || boxCanTakeGift(it))) return it.gift || false;
  it.gift = id;
  emit();
  return id;
}

const emit = () => {
  separateEligible();
  normalizeGifts();
  store.set(KEY_CART, cart);
  store.set(KEY_FORM, form);
  listeners.forEach((fn) => fn(getState()));
  if (giftLost) { giftLost = false; window.dispatchEvent(new CustomEvent('nyc:gift-lost')); }
};

separateEligible();
normalizeGifts();
giftLost = false;

/** Cambió la disponibilidad de los regalos (Store Settings): se quitan los agotados de sus cajas y se avisa. */
export function giftsChanged() {
  normalizeGifts();
  const lost = giftLost;
  giftLost = false;
  store.set(KEY_CART, cart);
  listeners.forEach((fn) => fn(getState()));
  if (lost) window.dispatchEvent(new CustomEvent('nyc:gift-out'));
}

export const getState = () => ({ cart, form });
export const subscribe = (fn) => { listeners.add(fn); fn(getState()); return () => listeners.delete(fn); };

export const itemUnitPrice = (it) => (it.type === 'single' ? boxById.single.price : boxById[it.sizeId].price);
export const itemTotal = (it) => itemUnitPrice(it) * it.qty;
/* El regalo no entra aquí: nunca aumenta el total. */
export const cartTotal = () => cart.reduce((s, it) => s + itemTotal(it), 0);
export const cartCount = () => cart.reduce((s, it) => s + (it.type === 'single' ? it.qty : boxById[it.sizeId].count * it.qty), 0);
/** El costo de la entrega elegida, en dólares. Lo cotiza el servidor; con retiro o mercado es 0. */
export const shippingTotal = () => (form.fulfillment === 'delivery' && form.quote ? form.quote.cents / 100 : 0);

export function addSingle(flavorId, qty = 1) {
  const ex = cart.find((i) => i.type === 'single' && i.flavorId === flavorId);
  if (ex) ex.qty = Math.min(ex.qty + qty, 99); else cart.push({ id: uid(), type: 'single', flavorId, qty });
  emit();
}

export function addBox(sizeId, picks) {
  const id = uid();
  cart.push({ id, type: 'box', sizeId, picks: { ...picks }, qty: 1 });
  emit();
  return id;
}

export function replaceBox(id, sizeId, picks) {
  const it = cart.find((i) => i.id === id);
  if (it) { it.sizeId = sizeId; it.picks = { ...picks }; }
  emit();
}

export function setQty(id, qty) {
  const it = cart.find((i) => i.id === id);
  if (!it) return;
  if (qty <= 0) { if (it.gift) giftLost = true; cart = cart.filter((i) => i.id !== id); } else it.qty = Math.min(qty, 99);
  emit();
}

export function removeItem(id) {
  if (getItem(id)?.gift) giftLost = true;
  cart = cart.filter((i) => i.id !== id);
  emit();
}
export function getItem(id) { return cart.find((i) => i.id === id); }
/** Vacía el pedido cuando Square confirma el pago. Se conservan el nombre y el contacto. */
export function clearCart() {
  cart = [];
  form = Object.assign({}, EMPTY_FORM, { name: form.name, contact: form.contact, fulfillment: form.fulfillment, zone: form.zone, address: form.address, unit: form.unit });
  emit();
}
export function updateForm(patch) { Object.assign(form, patch); emit(); }
