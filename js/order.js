/* Genera el mensaje del pedido. NUNCA envía nada por sí solo. */
import { site } from './data/site.js';
import { boxById } from './data/boxes.js';
import { byId } from './data/flavors.js';
import { getState, itemTotal, cartTotal, cartCount, boxGiftQty, shippingTotal } from './state.js';
import { money } from './util.js';
import { t, L, getLang } from './i18n.js';
import { squareLive } from './checkout.js';
import { quoteFresh, optionName, shipArrange, undated } from './delivery.js';

/** Con pagos activos, la entrega incluye el envío por UPS y lleva su propio nombre. */
export const fulfillText = (o, key) => L((squareLive() && o[`live${key[0].toUpperCase()}${key.slice(1)}`]) || o[key]);
const fulfillLabel = (id) => { const o = site.fulfillment.find((f) => f.id === id); return o ? fulfillText(o, 'label') : id; };

/** La dirección cotizada en una línea, tal como la guarda Square. */
export function fullAddress(form) {
  const a = form.quote && form.quote.address;
  return a ? [a.street, a.unit, `${a.city}, ${a.state} ${a.zip}`].filter(Boolean).join(', ') : form.address.trim();
}

/** Con pagos activos, la entrega necesita una dirección comprobada por el servidor y una opción elegida. */
function addressErrors(form) {
  const address = form.address.trim();
  if (!/\d/.test(address) || !/[a-z]/i.test(address) || address.length < 8) return { address: t('err.address') };
  if (!quoteFresh(form.quote)) return { address: t('err.quote') };
  return {};
}

export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const loc = getLang() === 'es' ? 'es' : 'en-US';
  return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d));
}

export function describeItem(it) {
  if (it.type === 'single') return { title: `${t('msg.single')} — ${byId[it.flavorId].name}`, lines: [] };
  const lines = Object.entries(it.picks).filter(([, n]) => n > 0).map(([id, n]) => `${n} × ${byId[id].name}`);
  return { title: L(boxById[it.sizeId].label), lines };
}

/** Valida el formulario. Devuelve { campo: mensaje }. */
export function validate(form, cart) {
  const err = {};
  if (!cart.length) err.cart = t('err.cart');
  if (!form.name.trim()) err.name = t('err.name');
  if (!form.contact.trim()) err.contact = t('err.contact');
  if (form.fulfillment === 'delivery') {
    if (squareLive()) Object.assign(err, addressErrors(form));
    else if (!form.zone.trim()) err.zone = t('err.zone');
  }
  if (form.fulfillment === 'market' && !form.date) err.date = t('err.date');
  /* Retiro y entrega local solo en sus días; el servidor aplica la misma regla */
  const days = site.fulfillment.find((f) => f.id === form.fulfillment)?.days;
  if (squareLive() && !undated(form) && form.date && days && !days.includes(new Date(`${form.date}T12:00:00Z`).getUTCDay())) err.date = t(`err.day_${form.fulfillment}`);
  if (form.gift && !form.giftTo.trim()) err.giftTo = t('err.giftTo');
  return err;
}

/** El mensaje para WhatsApp o, con summary, el resumen del pedido antes de pagar. */
export function buildMessage({ summary = false } = {}) {
  const { cart, form } = getState();
  const L1 = [];
  if (!summary) {
    L1.push(t('msg.hello'));
    L1.push('');
  }
  L1.push(`${t('msg.name')}: ${form.name.trim()}`);
  L1.push(`${t('msg.contact')}: ${form.contact.trim()}`);
  L1.push(`${t('msg.delivery')}: ${fulfillLabel(form.fulfillment)}${form.fulfillment === 'delivery' ? (squareLive() ? ` — ${fullAddress(form)}` : (form.zone ? ` — ${form.zone.trim()}` : '')) : ''}`);
  if (summary && form.fulfillment === 'pickup') L1.push(t('msg.pickupTbd'));
  if (summary && form.fulfillment === 'delivery' && form.quote) L1.push(`${t('msg.shipping')}: ${optionName(form.quote)}`);
  const arrange = squareLive() && shipArrange(form);
  if (summary && arrange) L1.push(t('msg.arrangeNote'));
  if (form.date && !(squareLive() && undated(form))) L1.push(`${t('msg.date')}: ${formatDate(form.date)}`);
  if (form.gift) {
    L1.push(`${t('msg.giftFor')}: ${form.giftTo.trim()}`);
    if (form.giftMsg.trim()) L1.push(`${t('msg.giftCard')}: "${form.giftMsg.trim()}"`);
  }
  L1.push('');
  L1.push(t('msg.order'));
  cart.forEach((it, i) => {
    const d = describeItem(it);
    L1.push(`${i + 1}) ${it.qty > 1 ? `${it.qty} × ` : ''}${d.title} — ${money(itemTotal(it))}`);
    d.lines.forEach((l) => L1.push(`    · ${l}`));
    const gifts = boxGiftQty(it);
    if (gifts) L1.push(`    + ${gifts > 1 ? `${gifts} × ` : ''}${t('msg.gift')}: ${L(site.gift.items.find((g) => g.id === it.gift).name)} (${t('msg.giftNote')})`);
  });
  L1.push('');
  L1.push(`${t('msg.cookies')}: ${cartCount()}`);
  L1.push(`${t('msg.total')}: ${money(cartTotal())} ${t('msg.totalNote')}`.trim());
  if (summary) {
    /* El impuesto va solo sobre las cookies: la entrega se suma aparte, con el costo cotizado */
    const tax = Math.round(cartTotal() * site.square.taxPercent) / 100;
    if (form.fulfillment === 'delivery') L1.push(`${t('msg.shipCost')}: ${arrange ? t('msg.shipArrange') : form.quote && form.quote.cents ? money(shippingTotal()) : t('ship.freePrice')}`);
    L1.push(`${t('msg.tax', { pct: site.square.taxPercent })}: ${money(tax)}`);
    L1.push(`${t('msg.grand')}: ${money(cartTotal() + shippingTotal() + tax)}`);
  }
  if (form.notes.trim()) { L1.push(''); L1.push(`${t('msg.notes')}: ${form.notes.trim()}`); }
  if (!summary) {
    L1.push('');
    L1.push(t('msg.bye'));
  }
  return L1.join('\n');
}

const waNumber = () => (site.contact.whatsapp || '').replace(/\D/g, '');

/** Enlace del PEDIDO (con el mensaje completo). */
export function whatsappUrl(msg) {
  const n = waNumber();
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(msg)}` : null;
}

/** Enlace de CONTACTO general, independiente del pedido. */
export function contactUrl() {
  const n = waNumber();
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(t('contact.prefill'))}` : site.contact.instagram.url;
}
