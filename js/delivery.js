/* ENTREGA CON PAGO ONLINE — comprobar una dirección, mostrar sus opciones y el mapa de cobertura.
   El servidor decide y firma cada opción con su costo final: aquí solo se muestran. El punto de salida nunca llega al navegador. */
import { site } from './data/site.js';
import { coverage } from './data/coverage.js';
import { $, h, money } from './util.js';
import { t, L, onLang } from './i18n.js';
import { cartCount, updateForm } from './state.js';
import { squareLive } from './checkout.js';

/** Cajas de UPS para tantas cookies: la misma regla que el servidor. */
export const parcelsFor = (cookies) => {
  const { cookiesPerParcel, maxParcels } = site.delivery.ups;
  const n = Math.ceil(cookies / cookiesPerParcel);
  return n >= 1 && n <= maxParcels ? n : 0;
};

/** La opción elegida sigue valiendo: no venció y, si es UPS, el pedido sigue ocupando las mismas cajas. */
export const quoteFresh = (q) => !!(q && q.token && q.exp - Date.now() > 60000 && (q.kind !== 'ups' || q.parcels === parcelsFor(cartCount())));
/** Envío por UPS sin tarifa: se pagan las cookies y el costo del envío se coordina después. */
export const shipArrange = (form) => form.fulfillment === 'delivery' && !!form.quote && form.quote.kind === 'arrange';
/** UPS se despacha el día fijo de envío: no se elige fecha. */
export const undated = (form) => form.fulfillment === 'delivery' && ['ups', 'arrange'].includes(form.quote?.kind);

/** { ok, options, matched, address, notices } o un error con `code`.
    Si el servicio de direcciones no responde a tiempo, se reintenta una vez sola antes de avisar. */
export async function checkAddress(address, unit, cookies, retry = true) {
  let res;
  try {
    res = await fetch(site.delivery.quoteEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address, unit, cookies: Math.max(1, cookies) }) });
  } catch {
    if (retry) return new Promise((done) => setTimeout(done, 1200)).then(() => checkAddress(address, unit, cookies, false));
    throw Object.assign(new Error('Sin conexión'), { code: 'network' });
  }
  const data = await res.json().catch(() => ({}));
  if (retry && (data.error === 'geocoder_unavailable' || res.status >= 500)) {
    await new Promise((done) => setTimeout(done, 1200));
    return checkAddress(address, unit, cookies, false);
  }
  if (!res.ok || !data.ok) throw Object.assign(new Error(`Entrega: ${res.status}`), { code: data.error || 'unknown' });
  data.options = data.options.map((o) => ({ ...o, exp: data.expiresAt, address: data.address, matched: data.matched }));
  return data;
}

export function optionName(o) {
  if (o.kind === 'free') return t('ship.free', { mi: site.delivery.freeRadiusMiles });
  if (o.kind === 'local') return t('ship.local', { from: site.delivery.freeRadiusMiles, mi: site.delivery.radiusMiles });
  if (o.kind === 'arrange') return t('ship.arrange');
  const service = site.delivery.ups.services.find((s) => s.code === o.code);
  return service ? L(service.name) : o.name;
}
export const optionPrice = (o) => (o.kind === 'arrange' ? t('ship.arrangePrice') : o.cents ? money(o.cents / 100) : t('ship.freePrice'));
export function optionDetail(o) {
  if (o.kind === 'ups') return [o.days ? t('ship.days', { n: o.days }) : '', t('ship.boxes', { n: o.parcels }), t('ship.upsDays')].filter(Boolean).join(' · ');
  if (o.kind === 'arrange') return `${t('ship.arrangeNote')} ${t('ship.upsDays')}`;
  return t('ship.localNote');
}

/** El aviso de un error de la comprobación. */
export const errorText = (code) => t({ address_not_found: 'ship.errNotFound', invalid_address: 'ship.errInvalid', geocoder_unavailable: 'ship.errDown', network: 'ship.errDown' }[code] || 'ship.errDown');

/** Avisos que explican por qué falta una opción. Si UPS se ofrece con costo a coordinar, sus avisos sobran. */
export function noticeTexts(notices, options = []) {
  const keys = { local_not_ready: 'ship.nLocalOff', ups_not_ready: 'ship.nUpsOff', ups_not_configured: 'ship.nUpsOff', ups_unavailable: 'ship.nUpsDown', ups_none: 'ship.nUpsNone', ups_too_big: 'ship.nUpsBig', ups_out_of_area: 'ship.nUpsArea' };
  const arrange = options.some((o) => o.kind === 'arrange');
  return [...new Set(notices.filter((n) => !(arrange && n.startsWith('ups_'))).map((n) => keys[n]).filter(Boolean))].map((k) => t(k));
}

/* ---------- mapa de cobertura ----------
   Los círculos son geográficamente correctos (tools/build_coverage.py). El centro está redondeado y no se marca. */
export function coverageMap() {
  const r = coverage.ready && coverage.rings;
  const rings = r ? `<path class="cov__ring cov__ring--local" d="${r.local}"/><path class="cov__ring cov__ring--free" d="${r.free}"/>` : '';
  const ringTags = r ? `<text class="cov__tag" x="300" y="${r.localTop + 18}">${r.localMiles} mi</text><text class="cov__tag cov__tag--free" x="300" y="${r.freeTop + 18}">${r.freeMiles} mi</text>` : '';
  const places = coverage.labels.map((l) => `<text class="cov__ref" x="${l.x}" y="${l.y}">${l.name}</text>`).join('');
  const s = coverage.scale;
  const scale = `<g class="cov__scale" transform="translate(20 572)"><path d="M0 0h${s.px}M0 -5v10M${s.px} -5v10"/><text x="${s.px / 2}" y="-9">${s.miles} mi</text></g>`;
  return `<svg class="cov__svg" viewBox="${coverage.viewBox}" role="img" aria-label="${t('cov.mapAria')}"><rect class="cov__land" width="100%" height="100%"/><path class="cov__sea" d="${coverage.water}"/>${rings}${places}${ringTags}${scale}</svg>`;
}

/** Sección pública: mapa + comprobar una dirección. Solo con pagos activos. */
export function initCoverage() {
  const root = $('#coverage');
  if (!root || !squareLive()) return;
  root.hidden = false;
  let address = '', unit = '', result = null, error = '', loading = false;

  function draw() {
    root.textContent = '';
    const input = h('input', { id: 'cov-address', type: 'text', autocomplete: 'street-address', value: address, placeholder: t('cart.fAddressPh'), oninput: (e) => { address = e.target.value; } });
    const aptInput = h('input', { id: 'cov-unit', type: 'text', autocomplete: 'address-line2', value: unit, placeholder: t('cov.unitPh'), oninput: (e) => { unit = e.target.value; } });
    const results = h('div', { class: 'cov__result', 'aria-live': 'polite' });
    if (loading) results.append(h('p', {}, t('ship.checking')));
    else if (error) results.append(h('p', { class: 'cov__err' }, error));
    else if (result) {
      results.append(h('p', { class: 'cov__matched' }, t('ship.matched', { address: result.matched })));
      if (result.options.length) {
        results.append(h('ul', { class: 'cov__opts' }, result.options.map((o) => h('li', {}, h('b', {}, optionName(o)), h('span', {}, optionPrice(o))))));
        results.append(h('button', { class: 'btn btn--choc btn--sm', type: 'button', onclick: useIt }, t('cov.use')));
      } else results.append(h('p', { class: 'cov__err' }, t('ship.none')));
      noticeTexts(result.notices, result.options).forEach((n) => results.append(h('p', { class: 'cov__note' }, n)));
      if (!cartCount() && result.options.some((o) => o.kind === 'ups')) results.append(h('p', { class: 'cov__note' }, t('cov.upsOneBox')));
    }
    root.append(
      h('form', { class: 'cov__check', novalidate: true, onsubmit: (e) => { e.preventDefault(); run(); } },
        h('h3', {}, t('cov.title')),
        h('p', {}, t('cov.lede')),
        h('label', { for: 'cov-address' }, t('cart.fAddress')), input,
        h('label', { for: 'cov-unit' }, t('cart.fUnit')), aptInput,
        h('button', { class: 'btn btn--ghost', type: 'submit', disabled: loading }, t('ship.check')),
        results),
      h('div', { class: 'cov__map' }, h('div', { html: coverageMap() }),
        h('ul', { class: 'cov__legend' },
          coverage.ready ? h('li', {}, h('i', { class: 'is-free' }), t('cov.lFree', { mi: site.delivery.freeRadiusMiles })) : null,
          coverage.ready ? h('li', {}, h('i', { class: 'is-local' }), t('cov.lLocal', { from: site.delivery.freeRadiusMiles, mi: site.delivery.radiusMiles })) : null,
          h('li', {}, h('i', { class: 'is-ups' }), t('cov.lUps'))),
        h('p', { class: 'cov__fine' }, t('cov.fine'))));
  }

  async function run() {
    if (loading) return;
    loading = true; error = ''; result = null; draw();
    try {
      result = await checkAddress(address.trim(), unit.trim(), cartCount() || site.delivery.ups.cookiesPerParcel);
    } catch (err) {
      error = errorText(err.code);
    }
    loading = false;
    draw();
    $('#cov-address')?.focus({ preventScroll: true });
  }

  /* Lleva la dirección al pedido. El costo se vuelve a pedir ahí, con las cookies del carrito */
  function useIt() {
    updateForm({ fulfillment: 'delivery', address: address.trim(), unit: unit.trim(), quote: null });
    window.dispatchEvent(new CustomEvent('nyc:open-cart', { detail: 'details' }));
  }

  draw();
  onLang(draw);
}
