/* PAGO ONLINE CON SQUARE — preparado, se activa con site.square.live.

   El navegador solo manda las elecciones. El total, la validación y el enlace de pago los resuelve el servidor
   (netlify/functions/), y el token de Square nunca llega aquí. El pedido solo se da por pagado cuando Square lo confirma.
   Configuración y activación: integracion-square/INSTRUCCIONES.md */
import { site } from './data/site.js';
import { getState, cartTotal, clearCart } from './state.js';
import { store } from './util.js';

const KEY = 'nyc.pay.v1';
const POLL_MS = 2500;
const POLL_TRIES = 6;
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;

export const squareLive = () => !!(site.square.live && site.square.checkoutEndpoint);

const newRef = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `NYC-${[...bytes].map((b) => (b % 36).toString(36)).join('').toUpperCase()}`;
};

/** paid | pending | failed. Si no se puede saber, pending: nunca se confirma un pago sin respuesta de Square. */
async function orderStatus(orderId, ref) {
  try {
    const res = await fetch(`${site.square.statusEndpoint}?orderId=${encodeURIComponent(orderId)}&ref=${encodeURIComponent(ref)}`, { cache: 'no-store' });
    if (!res.ok) return 'pending';
    return (await res.json()).status || 'pending';
  } catch {
    return 'pending';
  }
}

function finishPaid() {
  store.set(KEY, null);
  clearCart();
}

/** Lleva a la persona a Square. Devuelve { paid, ref } si ese pedido ya estaba pagado, y lanza un error con `code` si no se pudo. */
export async function startCheckout(lang) {
  const saved = store.get(KEY, null);
  /* Un pago anterior que no llegó a confirmarse: antes de cobrar otra vez, se pregunta */
  const previous = saved && saved.orderId ? await orderStatus(saved.orderId, saved.ref) : '';
  if (previous === 'paid') {
    finishPaid();
    return { paid: true, ref: saved.ref };
  }
  const { cart, form } = getState();
  const order = {
    cart: cart.map(({ type, flavorId, sizeId, picks, qty, gift }) => ({ type, flavorId, sizeId, picks, qty, gift })),
    /* La entrega va como la opción firmada por el servidor: de ahí salen la dirección y el costo */
    form: { name: form.name, contact: form.contact, fulfillment: form.fulfillment, quote: form.fulfillment === 'delivery' && form.quote ? form.quote.token : undefined, date: form.date, gift: form.gift, giftTo: form.giftTo, giftMsg: form.giftMsg, notes: form.notes },
  };
  const expectedCents = Math.round(cartTotal() * 100);
  const fingerprint = JSON.stringify({ order, expectedCents, lang });
  /* Volvió sin pagar y el pedido es el mismo: se usa el mismo enlace, sin pedir otro */
  if (saved && saved.fingerprint === fingerprint && saved.url && previous !== 'failed') {
    location.assign(saved.url);
    return { paid: false, ref: saved.ref };
  }

  /* El pedido cambió: el enlace anterior se anula al crear el nuevo, para que no se puedan pagar los dos */
  const replaces = saved && saved.linkId && previous !== 'failed' ? { linkId: saved.linkId, orderId: saved.orderId, ref: saved.ref } : undefined;
  if (replaces) store.set(KEY, { ...saved, url: null });
  const request = async (ref) => {
    try {
      const res = await fetch(site.square.checkoutEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...order, ref, lang, expectedCents, replaces }) });
      return { res, data: await res.json().catch(() => ({})) };
    } catch {
      throw Object.assign(new Error('Sin conexión con el pago'), { code: 'network' });
    }
  };
  let ref = newRef();
  let { res, data } = await request(ref);
  /* La referencia ya tenía enlace pero no llegó a guardarse aquí: nadie lo abrió, así que se pide uno propio */
  if (data.error === 'already_created') {
    ref = newRef();
    ({ res, data } = await request(ref));
  }
  if (data.error === 'already_paid') {
    finishPaid();
    return { paid: true, ref: saved.ref };
  }
  if (!res.ok || !data.url) throw Object.assign(new Error(`Pago: ${res.status}`), { code: data.error || 'unknown', flavors: data.flavors || [], details: data.details || [] });

  store.set(KEY, { ref, fingerprint, orderId: data.orderId, linkId: data.linkId, url: data.url, at: Date.now() });
  location.assign(data.url);
  return { paid: false, ref };
}

/* ---------- Sabores agotados en Square ---------- */
const stockListeners = new Set();

export async function refreshStock() {
  if (!squareLive()) return;
  try {
    const res = await fetch(site.square.stockEndpoint);
    if (!res.ok) return;
    const { soldOut } = await res.json();
    stockListeners.forEach((fn) => fn(new Set(soldOut || [])));
  } catch { /* se mantiene lo último leído: el servidor vuelve a comprobar el stock al pagar */ }
}

/** onChange recibe los sabores agotados, al cargar y cada 5 minutos. */
export function watchStock(onChange) {
  if (!squareLive()) return;
  stockListeners.add(onChange);
  refreshStock();
  setInterval(() => { if (!document.hidden) refreshStock(); }, 5 * 60000);
}

/** Al cargar la web: al volver de Square, o si quedó un pago sin confirmar. onResult recibe { status, ref }. */
export async function checkPaymentReturn(onResult) {
  if (!squareLive()) return;
  const params = new URLSearchParams(location.search);
  const returned = params.get('pago');
  let saved = store.get(KEY, null);
  if (saved && Date.now() - saved.at > MAX_AGE_MS) { store.set(KEY, null); saved = null; }
  if (returned) {
    params.delete('pago');
    ['orderId', 'transactionId', 'referenceId'].forEach((k) => params.delete(k));
    const rest = params.toString();
    history.replaceState(null, '', `${location.pathname}${rest ? `?${rest}` : ''}${location.hash}`);
  }
  if (!saved || !saved.orderId || (returned && saved.ref !== returned)) {
    if (returned) onResult({ status: 'pending', ref: returned });
    return;
  }
  /* Sin volver de Square se pregunta una sola vez y en silencio, salvo que ya esté pagado */
  const tries = returned ? POLL_TRIES : 1;
  let status = 'pending';
  for (let i = 0; i < tries && status === 'pending'; i++) {
    if (i) await new Promise((done) => setTimeout(done, POLL_MS));
    status = await orderStatus(saved.orderId, saved.ref);
  }
  if (status === 'paid') {
    finishPaid();
    onResult({ status, ref: saved.ref });
  } else if (returned) {
    onResult({ status, ref: saved.ref });
  }
}
