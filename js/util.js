import { site } from './data/site.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
export const isReduced = () => reduceMotion.matches;
export const isTouch = () => window.matchMedia('(hover: none)').matches;

const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: site.currency });
export const money = (n) => fmt.format(n);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Crea un elemento: h('button', {class:'x', onclick}, 'texto' | nodo | [..]) */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(kid));
  }
  return el;
}

export const img = (name) => `assets/img/${name}`;

/** localStorage seguro (puede fallar en ventanas privadas). */
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* sin persistencia */ } },
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export function toast(msg, ms = 2600) {
  let box = $('#toasts');
  if (!box) { box = h('div', { id: 'toasts', class: 'toasts', 'aria-live': 'polite' }); document.body.append(box); }
  const t = h('div', { class: 'toast' }, msg);
  box.append(t);
  requestAnimationFrame(() => t.classList.add('is-in'));
  setTimeout(() => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 400); }, ms);
}
