/* SABORES — catálogo: foto fija de la cookie abierta, nombre, descripción e ingredientes. La compra está en Build Your Box. */
import { showcaseFlavors } from './data/flavors.js';
import { $, h, img, isReduced } from './util.js';
import { L, onLang } from './i18n.js';

const list = showcaseFlavors;

export function initShowcase() {
  const gsap = window.gsap;
  const section = $('#sabores');
  const bg = $('#flBg');
  const root = $('#flStage');
  const nav = $('#flNav');

  let idx = 0, busy = false;

  /* ---------- DOM ---------- */
  const count = h('div', { class: 'fl-count', 'aria-hidden': 'true' });
  const name = h('h3', { class: 'fl-name', 'aria-live': 'polite' });

  const photo = h('img', { alt: '', width: 560, height: 728, draggable: 'false' });
  const arch = h('div', { class: 'fl-arch' }, photo);

  const arrowSvg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const sidePrev = h('button', { class: 'fl-side fl-side--prev', type: 'button', 'data-i18n-aria': 'fl.prev', onclick: () => step(-1), html: arrowSvg('M15 5l-7 7 7 7') });
  const sideNext = h('button', { class: 'fl-side fl-side--next', type: 'button', 'data-i18n-aria': 'fl.next', onclick: () => step(1), html: arrowSvg('M9 5l7 7-7 7') });
  const visual = h('div', { class: 'fl-visual', tabindex: '0', role: 'group', 'data-i18n-aria': 'fl.visual' }, arch, sidePrev, sideNext);

  const tag = h('p', { class: 'fl-tag' });
  const seen = h('ul', { class: 'fl-seen', 'data-i18n-aria': 'fl.seenAria' });
  const info = h('div', { class: 'fl-info' }, tag, seen);

  root.append(count, name, visual, info);

  /* ---------- navegación por bloques de color ---------- */
  const chips = h('div', { class: 'fl-chips', role: 'group', 'data-i18n-aria': 'fl.choose' });
  const chipEls = list.map((f, i) => {
    const b = h('button', { class: 'fl-chip', type: 'button', 'aria-pressed': 'false', style: `--chip-bg:${f.bg};--chip-ink:${f.ink}`, onclick: () => go(i) },
      h('span', { class: 'fl-chip__img' }, h('img', { class: 'round', src: img(f.img), alt: '', loading: 'lazy', width: 66, height: 66 })), h('span', {}, f.name));
    chips.append(b);
    return b;
  });
  const prev = h('button', { class: 'fl-arrow', type: 'button', 'data-i18n-aria': 'fl.prev', onclick: () => step(-1), html: arrowSvg('M15 5l-7 7 7 7') });
  const next = h('button', { class: 'fl-arrow', type: 'button', 'data-i18n-aria': 'fl.next', onclick: () => step(1), html: arrowSvg('M9 5l7 7-7 7') });
  nav.append(h('div', { class: 'fl-nav__bar' }, prev, chips, next));

  /* ---------- helpers ---------- */
  function renderName(text) {
    name.textContent = '';
    text.split(' ').forEach((w) => {
      const word = h('span', { class: 'fl-name__word', 'aria-hidden': 'true' });
      [...w].forEach((c) => word.append(h('span', { class: 'ch' }, c)));
      name.append(word);
    });
    name.setAttribute('aria-label', text);
  }

  function renderTexts(f, i) {
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    tag.textContent = L(f.tagline);
    seen.textContent = '';
    L(f.seen).forEach((s) => seen.append(h('li', {}, s)));
    photo.alt = L(f.imgAlt);
  }

  function fill(f, i) {
    renderName(f.name);
    photo.src = img(f.img);
    renderTexts(f, i);
    chipEls.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
    const c = chipEls[i];
    chips.scrollTo({ left: c.offsetLeft - chips.offsetLeft - (chips.clientWidth - c.offsetWidth) / 2, behavior: isReduced() ? 'auto' : 'smooth' });
    section.style.setProperty('--fl-accent', f.accent);
    preloadAround(i);
  }

  /* precarga solo los vecinos: no gastamos datos en todo el catálogo */
  const preloaded = new Set();
  function preloadAround(i) {
    [i + 1, i - 1].forEach((n) => {
      const { img: src } = list[(n + list.length) % list.length];
      if (preloaded.has(src)) return;
      preloaded.add(src);
      const im = new Image(); im.src = img(src);
    });
  }

  /* ---------- cambio de sabor ---------- */
  function go(i, dir) {
    i = (i + list.length) % list.length;
    if (i === idx && root.dataset.ready) return;
    if (busy) return;
    dir = dir || (i > idx ? 1 : -1);
    const f = list[i];
    if (!gsap || isReduced() || !root.dataset.ready) {
      idx = i; fill(f, i); root.dataset.ready = '1';
      bg.style.backgroundColor = f.bg; section.style.setProperty('--fl-ink', f.ink); section.style.color = f.ink;
      return;
    }
    busy = true;
    const dist = window.innerWidth < 700 ? 70 : 150;
    const tl = gsap.timeline({ onComplete: () => { busy = false; gsap.set([arch, info], { clearProps: 'transform,opacity' }); } });
    tl.to(arch, { x: -dir * dist, rotate: -dir * 16, scale: .86, opacity: 0, duration: .38, ease: 'power2.in' }, 0)
      .to(name.querySelectorAll('.ch'), { yPercent: -115, duration: .28, stagger: .01, ease: 'power2.in' }, 0)
      .to(info, { y: 16, opacity: 0, duration: .3, ease: 'power2.in' }, 0)
      .to(bg, { backgroundColor: f.bg, duration: .9, ease: 'power2.inOut' }, 0)
      .to(section, { '--fl-ink': f.ink, color: f.ink, duration: .9, ease: 'power2.inOut' }, 0)
      .add(() => {
        idx = i; fill(f, i);
        gsap.set(arch, { x: dir * dist, rotate: dir * 18, scale: .84, opacity: 0 });
        gsap.set(name.querySelectorAll('.ch'), { yPercent: 115 });
      }, .4)
      .add(() => {
        gsap.to(arch, { x: 0, rotate: 0, scale: 1, opacity: 1, duration: .8, ease: 'back.out(1.35)' });
        gsap.to(name.querySelectorAll('.ch'), { yPercent: 0, duration: .6, stagger: .02, ease: 'power3.out' });
        gsap.to(info, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' });
      }, .44);
  }
  const step = (d) => go(idx + d, d);

  /* ---------- swipe + teclado ---------- */
  let sx = null;
  visual.addEventListener('pointerdown', (e) => { if (!e.target.closest('.fl-side')) sx = e.clientX; });
  visual.addEventListener('pointerup', (e) => {
    if (sx == null) return; const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 55) step(dx < 0 ? 1 : -1);
  });
  visual.addEventListener('pointercancel', () => { sx = null; });
  visual.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  onLang(() => renderTexts(list[idx], idx));

  /* ---------- arranque ---------- */
  go(0);
  if (gsap && window.ScrollTrigger && !isReduced() && !document.hidden) {
    // sin immediateRender oculto: si el disparador no llega a ejecutarse, la foto sigue visible
    window.ScrollTrigger.create({
      trigger: root, start: 'top 97%', once: true,
      onEnter: () => gsap.fromTo(arch, { scale: .7, rotate: -18, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: .9, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }),
    });
  }
}
