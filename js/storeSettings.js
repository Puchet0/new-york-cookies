/* STORE SETTINGS — pedidos online y regalos desde la pestaña "Store Settings" de la planilla (función store-settings).
   - Pedidos pausados: la web se sigue viendo, pero no se puede agregar al pedido ni pagar. El servidor también lo rechaza.
   - Regalos: los de site.store.gifts toman su disponibilidad de la planilla.
   - Si la planilla no responde: los regalos que maneja quedan agotados y nada se reabre. El servidor no crea pedidos sin una lectura correcta. */
import { site } from './data/site.js';
import { h, store } from './util.js';
import { t, getLang, onLang } from './i18n.js';
import { giftsChanged } from './state.js';

const KEY = 'nyc.store.v1';
const managed = new Set(site.store.gifts);
const listeners = new Set();
const state = { known: false, ordersOpen: true, gifts: null, closedMessage: { en: '', es: '' } };

const giftFrom = (gifts, id) => !!(gifts && gifts[id] === true);

function apply(next) {
  const before = JSON.stringify(state);
  Object.assign(state, next);
  site.gift.items.forEach((g) => { if (managed.has(g.id) && state.gifts) g.available = giftFrom(state.gifts, g.id); });
  if (JSON.stringify(state) === before) return;
  document.documentElement.classList.toggle('store-closed', ordersClosed());
  giftsChanged();
  listeners.forEach((fn) => fn(state));
}

export function ordersClosed() { return state.known && !state.ordersOpen; }
export const onStore = (fn) => { listeners.add(fn); };
export const closedText = () => state.closedMessage[getLang()] || t('store.closed');

/** Lo último que se supo en este navegador: evita mostrar disponible algo que la planilla había desactivado. */
const saved = store.get(KEY, null);
if (saved && typeof saved.ordersOpen === 'boolean' && saved.gifts) apply({ known: true, ordersOpen: saved.ordersOpen, gifts: saved.gifts, closedMessage: saved.closedMessage || { en: '', es: '' } });

export async function refreshStore() {
  try {
    const res = await fetch(site.store.endpoint, { cache: 'no-store' });
    const data = res.ok ? await res.json() : null;
    const s = data && data.ok && data.settings;
    if (!s || typeof s.ordersOpen !== 'boolean' || !s.gifts) throw new Error('settings');
    const next = { known: true, ordersOpen: s.ordersOpen, gifts: s.gifts, closedMessage: s.closedMessage || { en: '', es: '' } };
    store.set(KEY, next);
    apply(next);
  } catch {
    /* Sin respuesta: los regalos de la planilla quedan agotados y los pedidos siguen como estaban. Al pagar decide el servidor. */
    apply({ gifts: Object.fromEntries([...managed].map((id) => [id, false])) });
  }
}

/** Aviso de pedidos pausados, con el estilo de la web. Se muestra y se oculta solo. */
export function closedNotice() {
  const title = h('b');
  const text = h('span');
  const el = h('div', { class: 'closed-note', role: 'status', hidden: true },
    h('img', { src: 'assets/mascot/thanks.webp', alt: '', width: 56, height: 56, loading: 'lazy' }), h('p', {}, title, text));
  const paint = () => { el.hidden = !ordersClosed(); title.textContent = t('store.closedTitle'); text.textContent = closedText(); };
  onStore(paint); onLang(paint); paint();
  return el;
}

export function watchStoreSettings() {
  refreshStore();
  setInterval(() => { if (!document.hidden) refreshStore(); }, site.store.refreshSeconds * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshStore(); });
}
