/* DÓNDE Y CÓMO PEDIR — pasos + calendario + reseñas + enlaces del pie. */
import { site } from './data/site.js';
import { watchEvents, nyNow, hasEnded, formatTime } from './events.js';
import { reviews } from './data/reviews.js';
import { $, h, isReduced, img } from './util.js';
import { t, L, getLang, onLang } from './i18n.js';
import { updateForm } from './state.js';
import { formatDate, contactUrl } from './order.js';

const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function initWhere() {
  renderSteps();
  buildCalendar();
  renderReviews();
  renderContactLinks();
  renderFooter();
  onLang(() => { renderSteps(); renderReviews(); renderContactLinks(); renderFooter(); });
}

function renderSteps() {
  const ol = $('#steps');
  ol.textContent = '';
  const steps = [
    { t: 'wh.s1', p: 'wh.s1p', tags: ['wh.s1a', 'wh.s1b', 'wh.s1c'] },
    { t: 'wh.s2', p: 'wh.s2p', tags: ['wh.s2a', 'wh.s2b'] },
    { t: 'wh.s3', p: 'wh.s3p', tags: ['wh.s3a', 'wh.s3b'] },
  ];
  steps.forEach((s) => ol.append(h('li', { class: 'step' },
    h('h3', {}, t(s.t)), h('p', {}, t(s.p)), h('div', { class: 'tags' }, s.tags.map((k) => h('span', {}, t(k)))))));
}

function buildCalendar() {
  const root = $('#calendar');
  const gsap = window.gsap;
  let feed = { status: 'loading', events: [] };
  let now = nyNow();
  let signature = '';
  let placed = false;
  let [year, month] = now.date.split('-').map(Number);
  month -= 1;
  let selected = null;

  /** Eventos del mes por fecha; un mismo día puede tener varios. */
  function monthEvents(y, m) {
    const out = {};
    feed.events.forEach((e) => { if (e.date.startsWith(`${y}-${pad(m + 1)}`)) (out[e.date] = out[e.date] || []).push(e); });
    return out;
  }

  const upcomingEvents = () => feed.events.filter((e) => !hasEnded(e, now));

  /** Lleva el calendario a una fecha. */
  function goTo(date) {
    const [y, m] = date.split('-').map(Number);
    year = y;
    month = m - 1;
    selected = date;
  }

  const monthEl = h('div', { class: 'cal__month', 'aria-live': 'polite' });
  const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const prev = h('button', { type: 'button', 'data-i18n-aria': 'cal.prev', onclick: () => shift(-1), html: arrow('M15 5l-7 7 7 7') });
  const next = h('button', { type: 'button', 'data-i18n-aria': 'cal.next', onclick: () => shift(1), html: arrow('M9 5l7 7-7 7') });
  const dow = h('div', { class: 'cal__dow', 'aria-hidden': 'true' });
  const grid = h('div', { class: 'cal__grid', role: 'grid', 'data-i18n-aria': 'cal.aria' });
  const info = h('div', { class: 'cal__info', 'aria-live': 'polite' });
  const upcomingEl = h('div', { class: 'cal__up' });
  root.append(h('div', { class: 'cal__top' }, monthEl, h('div', { class: 'cal__nav' }, prev, next)), dow, grid, info, upcomingEl);

  function shift(d) {
    const out = d > 0 ? -1 : 1;
    const run = () => { month += d; if (month < 0) { month = 11; year--; } if (month > 11) { month = 0; year++; } draw(); };
    if (!gsap || isReduced()) { run(); return; }
    gsap.timeline()
      .to([monthEl.firstChild, grid], { yPercent: out * -30, opacity: 0, duration: .2, ease: 'power2.in' })
      .add(run)
      .fromTo(() => [monthEl.firstChild, grid], { yPercent: out * 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .4, ease: 'power3.out', clearProps: 'transform,opacity' });
  }

  function draw() {
    const loc = getLang() === 'es' ? 'es' : 'en-US';
    const label = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(new Date(year, month, 1)).replace(' de ', ' ');
    monthEl.textContent = '';
    monthEl.append(h('span', {}, label.charAt(0).toUpperCase() + label.slice(1)));
    dow.textContent = '';
    t('cal.days').split(',').forEach((d) => dow.append(h('span', {}, d)));
    grid.textContent = '';
    const first = new Date(year, month, 1).getDay();
    const dim = new Date(year, month + 1, 0).getDate();
    const evs = monthEvents(year, month);
    const cells = Math.ceil((first + dim) / 7) * 7;
    const monthFmt = new Intl.DateTimeFormat(loc, { month: 'long' });
    for (let i = 0; i < cells; i++) {
      const dnum = i - first + 1;
      const inMonth = dnum >= 1 && dnum <= dim;
      const dt = new Date(year, month, dnum);
      const key = iso(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const ev = inMonth ? evs[key] : null;
      const past = ev && ev.every((e) => hasEnded(e, now));
      const cls = 'day' + (inMonth ? '' : ' is-out') + (ev ? ' has-ev' : '') + (past ? ' is-past' : '') + (key === now.date ? ' is-today' : '') + (key === selected ? ' is-sel' : '');
      const dayLabel = `${dt.getDate()} ${monthFmt.format(dt)}${ev ? `: ${ev.map((e) => e.name).join(', ')}` : ''}`;
      const cell = ev
        ? h('button', { class: cls, type: 'button', role: 'gridcell', 'aria-label': dayLabel, 'aria-pressed': String(key === selected), onclick: () => { selected = key; draw(); showInfo(true); } }, String(dt.getDate()))
        : h('div', { class: cls, role: 'gridcell', 'aria-label': inMonth ? dayLabel : null, 'aria-hidden': inMonth ? null : 'true' }, String(dt.getDate()));
      grid.append(cell);
    }
    showInfo();
    showUpcoming();
  }

  function showInfo(animate) {
    info.textContent = '';
    const empty = (title, hint) => info.append(h('div', { class: 'cal__empty' }, h('b', {}, title), hint ? h('span', {}, hint) : null));
    if (feed.status === 'loading') return empty(t('cal.loading'));
    if (feed.status === 'error') return empty(t('cal.errTitle'), t('cal.errHint'));
    const evs = monthEvents(year, month);
    const dayEvents = selected && evs[selected];
    if (!dayEvents) {
      if (Object.keys(evs).length) return empty(t('cal.tapDay'), t('cal.dotHint'));
      return upcomingEvents().length ? empty(t('cal.none'), t('cal.noneHint')) : empty(t('cal.noUpcoming'), t('cal.noneHint'));
    }
    const cards = dayEvents.map(eventCard);
    info.append(h('div', { class: 'cal__cards' }, cards));
    if (animate && gsap && !isReduced()) gsap.from(cards, { y: 20, opacity: 0, rotate: -1.5, duration: .5, stagger: .08, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
  }

  /** Próximos eventos en orden cronológico; los que terminaron salen solos. */
  function showUpcoming() {
    upcomingEl.textContent = '';
    if (feed.status !== 'ready') return;
    const list = upcomingEvents();
    if (!list.length) {
      /* Si el recuadro de arriba ya lo dice, no se repite */
      if (selected || Object.keys(monthEvents(year, month)).length) upcomingEl.append(h('p', {}, t('cal.noUpcoming')));
      return;
    }
    const loc = getLang() === 'es' ? 'es' : 'en-US';
    const dayFmt = new Intl.DateTimeFormat(loc, { month: 'short', day: 'numeric', timeZone: 'UTC' });
    upcomingEl.append(h('h3', {}, t('cal.upcoming')), h('ul', {}, list.slice(0, 4).map((e) => {
      const [y, m, d] = e.date.split('-').map(Number);
      return h('li', {}, h('button', { type: 'button', onclick: () => { goTo(e.date); draw(); showInfo(true); info.scrollIntoView({ block: 'nearest', behavior: isReduced() ? 'auto' : 'smooth' }); } },
        h('b', {}, dayFmt.format(new Date(Date.UTC(y, m - 1, d)))),
        h('strong', {}, e.name),
        h('small', {}, `${timeRange(e)} · ${e.place}`)));
    })));
  }

  const timeRange = (ev) => (ev.end ? `${formatTime(ev.start)} – ${formatTime(ev.end)}` : formatTime(ev.start));

  function eventCard(ev) {
    const past = hasEnded(ev, now);
    return h('article', { class: 'ev' },
      ev.image ? h('img', { class: 'ev__img', src: ev.image, alt: ev.name, loading: 'lazy', onerror: (e) => e.target.remove() }) : null,
      h('div', { class: 'ev__kind' }, h('i', {}, t('cal.kind'))),
      h('h3', {}, ev.name),
      h('div', { class: 'ev__meta' },
        h('span', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' }, formatDate(ev.date)),
        h('span', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>' }, timeRange(ev)),
        h('span', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9.5" r="2.5" fill="currentColor"/></svg>' }, ev.address ? `${ev.place} · ${ev.address}` : ev.place)),
      L(ev.note) ? h('p', {}, L(ev.note)) : null,
      h('div', { class: 'ev__actions' },
        ev.mapUrl ? h('a', { class: 'btn btn--ghost btn--sm', href: ev.mapUrl, target: '_blank', rel: 'noopener' }, t('cal.map')) : null,
        ev.order === 'cart' && !past ? h('button', { class: 'btn btn--choc btn--sm', type: 'button', onclick: () => orderForDate(ev) }, t('cal.order')) : null,
        ev.order && ev.order !== 'cart' && !past ? h('a', { class: 'btn btn--choc btn--sm', href: ev.order, target: '_blank', rel: 'noopener noreferrer' }, t('cal.order')) : null));
  }

  function orderForDate(ev) {
    updateForm({ fulfillment: 'market', date: ev.date });
    window.dispatchEvent(new CustomEvent('nyc:open-cart'));
  }

  /** Cada lectura: solo se redibuja si cambió algo visible, para no mover nada mientras alguien mira. */
  function onFeed(next) {
    if (next) feed = next;
    now = nyNow();
    const ended = feed.events.filter((e) => hasEnded(e, now)).map((e) => e.id).join();
    const sig = JSON.stringify([feed.status, feed.events, now.date, ended]);
    if (sig === signature) return;
    signature = sig;
    if (feed.status === 'ready' && !placed) {
      placed = true;
      const first = upcomingEvents()[0];
      if (first) goTo(first.date);
    }
    if (selected && !feed.events.some((e) => e.date === selected)) selected = null;
    draw();
    /* La sección cambió de alto: los efectos de abajo recalculan su posición */
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  onLang(draw);
  draw();
  watchEvents(onFeed);
}

/* Reseñas: enlace oficial + calificación verificada a mano. Nunca testimonios inventados. */
function renderReviews() {
  const box = $('#reviewsBody');
  if (!box) return;
  box.textContent = '';
  const hasRating = reviews.rating != null && reviews.count != null;
  const score = hasRating ? h('div', { class: 'rv-score' },
    h('b', {}, reviews.rating.toFixed(1)),
    h('span', { class: 'rv-stars', 'aria-hidden': 'true' }, '★★★★★'),
    h('small', {}, `${t('rv.count', { n: reviews.count })} ${t('rv.on')}`)) : null;
  box.append(
    h('article', { class: 'rv-ticket' },
      h('p', { class: 'rv-ticket__top' }, t('rv.ticketTop')),
      h('p', { class: 'rv-ticket__mid' }, t('rv.ticketMid')),
      score,
      h('p', { class: 'rv-ticket__low' }, t('rv.ticketLow')),
      h('a', { class: 'btn btn--choc', href: reviews.url, target: '_blank', rel: 'noopener' }, t('rv.read'))));

  /* Citas textuales: se muestran en su idioma original, sin traducir ni retocar. */
  const quotes = $('#reviewsQuotes');
  quotes.textContent = '';
  if (!reviews.items.length) return;
  quotes.append(
    h('ul', { class: 'rv-cards' }, reviews.items.map((r) => h('li', { class: 'rv-card' },
      h('span', { class: 'rv-stars', role: 'img', 'aria-label': t('rv.starsAria', { n: r.stars }) }, '★'.repeat(r.stars)),
      h('blockquote', {}, `“${r.text}”`),
      h('p', { class: 'rv-card__who' }, h('b', {}, r.author), h('small', {}, t('rv.source')))))),
    h('p', { class: 'rv-note' }, t('rv.note')));
}

/* Todos los botones de contacto general usan el mismo enlace, separado del pedido. */
function renderContactLinks() {
  document.querySelectorAll('[data-contact]').forEach((a) => { a.href = contactUrl(); });
}

function renderFooter() {
  const ul = $('#footLinks');
  ul.textContent = '';
  const c = site.contact;
  ul.append(h('li', {}, h('a', { href: contactUrl(), target: '_blank', rel: 'noopener' }, `WhatsApp · ${c.whatsappDisplay}`)));
  [
    ['Instagram', c.instagram.url, `@${c.instagram.handle}`],
    ['Facebook', c.facebook.url, c.facebook.handle],
    ['Threads', c.threads.url, `@${c.threads.handle}`],
    ['TikTok', c.tiktok.url, `@${c.tiktok.handle}`],
  ].forEach(([n, url, handle]) => ul.append(h('li', {}, h('a', { href: url, target: '_blank', rel: 'noopener' }, `${n} · ${handle}`))));
}
