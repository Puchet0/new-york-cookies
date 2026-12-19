/* Idiomas: español por defecto, inglés opcional. La preferencia se guarda en el navegador. */
import { copy, squareCopy } from './data/copy.js';
import { squareLive } from './checkout.js';
import { store } from './util.js';

const KEY = 'nyc.lang.v1';
let lang = store.get(KEY, 'es');
if (!copy[lang]) lang = 'es';

const listeners = new Set();

export const getLang = () => lang;
export const onLang = (fn) => listeners.add(fn);

/** Texto por clave, con variables {x}. */
export function t(key, vars) {
  let s = squareLive() ? squareCopy[lang][key] : null;
  if (s == null) s = copy[lang][key];
  if (s == null) s = copy.en[key];
  if (s == null) return key;
  if (vars && typeof s === 'string') for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
  return s;
}

/** Campo de datos localizado: { en, es } → el valor del idioma activo. */
export function L(value) {
  if (value == null) return '';
  if (typeof value === 'object' && !Array.isArray(value) && ('en' in value || 'es' in value)) return value[lang] ?? value.en;
  return value;
}

export function setLang(next) {
  if (!copy[next] || next === lang) return;
  lang = next;
  store.set(KEY, lang);
  applyStatic();
  listeners.forEach((fn) => fn(lang));
}

/** Traduce el HTML estático y los metadatos. */
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  const setMeta = (sel, val) => { const el = document.querySelector(sel); if (el) el.setAttribute('content', val); };
  setMeta('meta[name="description"]', t('meta.desc'));
  setMeta('meta[property="og:title"]', t('meta.title'));
  setMeta('meta[property="og:description"]', t('meta.desc'));
  setMeta('meta[property="og:locale"]', lang === 'es' ? 'es_US' : 'en_US');

  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-alt]').forEach((el) => { el.setAttribute('alt', t(el.dataset.i18nAlt)); });
  // imágenes con texto propio: cada idioma usa su pose
  root.querySelectorAll('[data-src-en]').forEach((el) => {
    const want = lang === 'es' ? el.dataset.srcEs : el.dataset.srcEn;
    if (el.getAttribute('src') !== want) el.setAttribute('src', want);
  });
  root.querySelectorAll('[data-set-lang]').forEach((b) => {
    const on = b.dataset.setLang === lang;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('is-on', on);
  });
}
