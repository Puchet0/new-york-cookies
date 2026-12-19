/* Eventos en vivo desde Google Sheets, a través del Apps Script de integracion-calendario/Code.gs.
   Nunca hay eventos escritos en el código: si no se pueden leer, el calendario lo dice y no muestra ninguno. */
import { site } from './data/site.js';

const TIME_ZONE = 'America/New_York';
const TIMEOUT_MS = 20000;
const RETRY_MS = 30000;
/* Si una actualización falla se mantiene lo último leído, pero solo hasta este tiempo: después podría estar mal. */
const MAX_STALE_MS = 30 * 60000;

const nyParts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Fecha y hora actuales en Nueva York, sin importar dónde esté quien mira la web. */
export function nyNow() {
  const p = Object.fromEntries(nyParts.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

const nextDay = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

/** Un evento terminó cuando pasó su hora de fin; sin hora de fin, cuando termina el día. */
export function hasEnded(ev, now = nyNow()) {
  if (!ev.end) return ev.date < now.date;
  /* Si termina "antes" de empezar, cruza la medianoche */
  const endDate = ev.end < ev.start ? nextDay(ev.date) : ev.date;
  return endDate < now.date || (endDate === now.date && ev.end <= now.time);
}

/** Hora de la planilla (16:00) como se muestra en la web (4:00 pm). */
export function formatTime(time) {
  const [hh, mm] = time.split(':').map(Number);
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
}

const https = (url) => (typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : '');
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/** Solo pasa lo que el calendario sabe mostrar; una fila rara se descarta sin romper el resto. */
function clean(raw) {
  const date = text(raw && raw.date);
  const start = text(raw && raw.start);
  const name = text(raw && raw.name);
  const place = text(raw && raw.location);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(start) || !name || !place) return null;
  const end = text(raw.end);
  const order = text(raw.orderUrl);
  return {
    id: text(raw.id), name, date, start, place,
    end: /^\d{2}:\d{2}$/.test(end) ? end : '',
    address: text(raw.address),
    mapUrl: https(raw.mapUrl),
    note: { en: text(raw.noteEn), es: text(raw.noteEs) },
    image: https(raw.image),
    /* 'cart' abre el carrito de la web para esa fecha; un enlace abre afuera; sin nada no hay botón */
    order: order === 'cart' ? 'cart' : https(order),
  };
}

async function fetchEvents() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(site.events.endpoint, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || data.ok !== true || !Array.isArray(data.events)) throw new Error('Respuesta no válida');
    return data.events.map(clean).filter(Boolean)
      .sort((a, b) => (a.date + a.start + a.name).localeCompare(b.date + b.start + b.name));
  } finally {
    clearTimeout(timer);
  }
}

/** Lee al cargar y cada `refreshMinutes` mientras la pestaña esté visible.
    onUpdate recibe { status: 'loading' | 'ready' | 'error', events }. */
export function watchEvents(onUpdate) {
  const every = site.events.refreshMinutes * 60000;
  let lastOk = 0, lastTry = 0, busy = false, retry = null;

  async function load() {
    if (busy) return;
    busy = true;
    lastTry = Date.now();
    clearTimeout(retry);
    try {
      const events = await fetchEvents();
      lastOk = Date.now();
      onUpdate({ status: 'ready', events });
    } catch (err) {
      console.warn('[calendario] No se pudieron leer los eventos:', err.message);
      /* Sin datos recientes no se muestra nada: un evento cancelado no puede seguir apareciendo */
      if (Date.now() - lastOk >= MAX_STALE_MS) onUpdate({ status: 'error', events: [] });
      else onUpdate(null);
      if (!lastOk) retry = setTimeout(load, RETRY_MS);
    } finally {
      busy = false;
    }
  }

  if (!site.events.endpoint) {
    onUpdate({ status: 'error', events: [] });
    return;
  }
  onUpdate({ status: 'loading', events: [] });
  load();
  setInterval(() => { if (!document.hidden) load(); }, every);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastTry >= every) load(); });
}
