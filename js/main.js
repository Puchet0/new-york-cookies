import { $, $$, isReduced } from './util.js';
import { subscribe, cartCount } from './state.js';
import { applyStatic, setLang } from './i18n.js';
import { initHero } from './hero.js';
import { initShowcase } from './showcase.js';
import { initBuilder } from './builder.js';
import { initWhere } from './where.js';
import { initCart } from './cart.js';
import { initProposal } from './proposal.js';
import { squareLive } from './checkout.js';
import { initCoverage } from './delivery.js';
import { watchStoreSettings } from './storeSettings.js';
import { initInfo } from './info.js';

const gsap = window.gsap;
if (gsap && window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

function initNav() {
  const nav = $('#nav'), menu = $('#menuSheet'), mb = $('#menuBtn');
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (y < 220 || y < last - 4) nav.classList.remove('is-hidden');
    else if (y > last + 4 && !menu.classList.contains('is-open') && cartCount() === 0) nav.classList.add('is-hidden');
    last = y;
  }, { passive: true });
  // con algo en el pedido, "Mi pedido" siempre queda a mano
  subscribe(() => { if (cartCount() > 0) nav.classList.remove('is-hidden'); });
  const setMenu = (open) => {
    mb.setAttribute('aria-expanded', String(open)); menu.hidden = false;
    requestAnimationFrame(() => menu.classList.toggle('is-open', open));
    document.body.classList.toggle('no-scroll', open);
    if (!open) setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 650);
  };
  mb.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  // enlace activo
  const links = $$('.nav__links a');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
  }), { rootMargin: '-45% 0px -50% 0px' });
  const bx = document.getElementById('box');
  new IntersectionObserver((es) => es.forEach((e) => document.body.classList.toggle('in-builder', e.isIntersecting)), { rootMargin: '-20% 0px -10% 0px' }).observe(bx);
  ['sabores', 'box', 'donde', 'historia'].forEach((id) => { const s = document.getElementById(id); s && io.observe(s); });

  // selector de idioma
  $$('[data-set-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.setLang)));
}

function initReveals() {
  if (!gsap || !window.ScrollTrigger || isReduced() || document.hidden) return;
  const ST = window.ScrollTrigger;
  /* Las entradas se crean al dispararse: si el disparador no llega a ejecutarse, el contenido sigue visible. */
  const once = (selector, { duration = .9, stagger = 0, ease = 'power3.out', ...from }) => {
    const els = $$(selector);
    if (!els.length) return;
    ST.create({ trigger: els[0], start: 'top 97%', once: true,
      onEnter: () => gsap.fromTo(els, from, { x: 0, y: 0, xPercent: 0, yPercent: 0, rotate: 0, opacity: 1, duration, stagger, ease, clearProps: 'transform,opacity' }) });
  };
  const small = window.innerWidth < 700;
  once('.flavors__head h2', { yPercent: 30, opacity: 0, duration: .9 });
  once('.builder__head > *', { x: small ? -24 : -50, opacity: 0, stagger: .1, duration: .8 });
  once('.where__head > *', { y: 40, opacity: 0, stagger: .1, duration: .8 });
  once('.step', { x: small ? -24 : -50, opacity: 0, stagger: .12, duration: .7, ease: 'back.out(1.2)' });
  once('#calendar', { y: 60, opacity: 0, duration: .9 });
  once('.bx-size', { y: 20, opacity: 0, stagger: .06, duration: .5 });
  once('.story__photo', { y: 50, rotate: -3, opacity: 0, duration: .9 });
  once('.story__text > *', { y: 30, opacity: 0, stagger: .1, duration: .7 });
  once('.reviews__head > *', { y: 30, opacity: 0, stagger: .1, duration: .7 });
  once('.rv-ticket', { y: 50, rotate: 2, opacity: 0, duration: .9 });
  once('.closing__inner > .closing__logo, .closing__by, .closing__inner > .btn', { y: 30, opacity: 0, stagger: .1, duration: .8 });

  // el builder "sube" sobre los sabores
  gsap.fromTo('.builder', { borderTopLeftRadius: small ? 60 : 120, borderTopRightRadius: small ? 60 : 120 }, { borderTopLeftRadius: small ? 28 : 40, borderTopRightRadius: small ? 28 : 40, ease: 'none', scrollTrigger: { trigger: '.builder', start: 'top bottom', end: 'top 40%', scrub: true } });
  ['.cc--1', '.cc--2', '.cc--3'].forEach((s, i) => gsap.fromTo(s, { y: 14 * (i + 1) }, { y: -10 * (i + 1), ease: 'none', scrollTrigger: { trigger: '.closing', start: 'top bottom', end: 'bottom bottom', scrub: .6 } }));
}

/* Mascota: entradas suaves al llegar a cada sección. Nunca bloquean contenido (pointer-events: none). */
function initMascots() {
  if (!gsap || !window.ScrollTrigger || isReduced() || document.hidden) return;
  const ST = window.ScrollTrigger;
  // taxi: entra desde la derecha acompañando el scroll
  gsap.fromTo('.sep__taxi', { xPercent: 100 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.sep--taxi', start: 'top 95%', end: 'top 45%', scrub: .5 } });
  // moto: llega desde la izquierda una sola vez
  ST.create({ trigger: '.where__scooter', start: 'top 97%', once: true,
    onEnter: () => gsap.fromTo('.where__scooter', { x: () => -window.innerWidth * .45, rotate: -4 }, { x: 0, rotate: 0, duration: 1.3, ease: 'power3.out', clearProps: 'transform' }) });
  // el resto asoma desde abajo
  $$('[data-mascot-in]').forEach((el) => {
    ST.create({ trigger: el, start: 'top 97%', once: true,
      onEnter: () => gsap.fromTo(el, { yPercent: 35, rotate: -6, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: .9, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }) });
  });
}

function boot() {
  applyStatic();
  initNav();
  initHero();
  initShowcase();
  watchStoreSettings();
  initInfo();
  initBuilder();
  initWhere();
  initCoverage();
  initCart();
  /* La etiqueta de revisión solo existe mientras no haya pagos: la versión definitiva no la muestra */
  if (squareLive()) $('#proposalBtn')?.remove(); else initProposal();
  applyStatic();   // traduce también lo que los módulos acaban de crear
  initReveals();
  initMascots();
  subscribe(() => { $('#cartCount').textContent = cartCount(); });
  if (window.ScrollTrigger) addEventListener('load', () => window.ScrollTrigger.refresh());
}

if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
