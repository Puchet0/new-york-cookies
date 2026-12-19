/* HERO — logo oficial animado por piezas, cookies grandes, parallax con cursor y de scroll. */
import { $, $$, isReduced } from './util.js';

const BASE_ROT = { a: -10, b: 18, c: 14, d: -16 };

export function initHero() {
  const gsap = window.gsap;
  const cookies = $$('.hc');
  cookies.forEach((c) => { const k = c.className.match(/hc--(\w)/)[1]; c.dataset.k = k; });

  if (!gsap || isReduced()) {
    cookies.forEach((c) => gsap && gsap.set(c, { rotation: BASE_ROT[c.dataset.k] }));
    if (!gsap) cookies.forEach((c) => { c.style.transform = `rotate(${BASE_ROT[c.dataset.k]}deg)`; });
    return;
  }

  /* Si la pestaña nace oculta (preview, segundo plano, headless) no hay rAF: GSAP dejaría
     el contenido en opacity 0. Se saltea la intro y el hero queda visible de una. */
  if (document.hidden) {
    cookies.forEach((c) => { c.style.transform = `rotate(${BASE_ROT[c.dataset.k]}deg)`; });
    return;
  }

  const mascot = $('#heroMascot');
  const vh = window.innerHeight;

  gsap.set(cookies, { rotation: (i, el) => BASE_ROT[el.dataset.k] });
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' }, delay: .15, onComplete: afterIntro });
  /* cada letra del logo sube a su lugar; los chips de la cookie y COOKIES entran después */
  tl.from('.hl', { y: 170, rotation: 6, transformOrigin: '50% 100%', opacity: 0, duration: 1.1, stagger: .09 }, 0)
    .from('.hero__esb', { yPercent: 40, opacity: 0, duration: 1.4 }, .1)
    .from('.hero__crown', { scale: .6, rotate: -20, opacity: 0, duration: 1.4, ease: 'back.out(1.4)' }, .2)
    .from(cookies, {
      y: () => -vh * .9, opacity: 0, scale: .6, rotation: (i, el) => BASE_ROT[el.dataset.k] + gsap.utils.random(-120, 120),
      duration: 1.5, stagger: { each: .1, from: 'random' }, ease: 'bounce.out',
    }, .35)
    .from('.hl-chip', { scale: 0, transformOrigin: '50% 50%', duration: .5, stagger: { each: .03, from: 'random' }, ease: 'back.out(2.4)' }, .8)
    .from('.hl-sm', { y: 50, opacity: 0, duration: .7, stagger: .05 }, .95)
    .from(mascot, { yPercent: 110, duration: .9, ease: 'back.out(1.6)' }, 1.3)
    .from('.hero__copy > *', { y: 36, opacity: 0, duration: .9, stagger: .1 }, 1.2)
    .from('.nav', { yPercent: -140, duration: .9, clearProps: 'transform' }, .6);

  /* Red de seguridad: si el entorno no corre rAF (preview embebido, pestaña oculta),
     la intro no puede dejar el hero en opacity 0. */
  setTimeout(() => { if (tl.progress() < 1) tl.progress(1); }, 4000);

  function afterIntro() {
    gsap.set(cookies, { clearProps: 'opacity' });
    // flotación suave
    cookies.forEach((c, i) => {
      gsap.to(c, { rotation: `+=${gsap.utils.random(4, 9) * (i % 2 ? 1 : -1)}`, duration: gsap.utils.random(3, 5), yoyo: true, repeat: -1, ease: 'sine.inOut' });
    });
    gsap.to(mascot, { rotate: 4, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 100%' });

    // parallax con cursor (solo punteros finos)
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const stage = $('.hero');
      const setters = cookies.map((c) => ({ x: gsap.quickTo(c, 'x', { duration: .9, ease: 'power3' }), y: gsap.quickTo(c, 'y', { duration: .9, ease: 'power3' }), d: parseFloat(c.dataset.depth) }));
      stage.addEventListener('pointermove', (e) => {
        const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
        setters.forEach((s) => { s.x(nx * -48 * s.d); s.y(ny * -36 * s.d); });
      });
      stage.addEventListener('pointerleave', () => setters.forEach((s) => { s.x(0); s.y(0); }));
    }
  }

  // parallax de scroll (yPercent para no chocar con x/y del cursor)
  if (window.ScrollTrigger) {
    const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 };
    cookies.forEach((c) => gsap.to(c, { yPercent: -parseFloat(c.dataset.depth) * 14, scrollTrigger: st }));
    gsap.to('.hero__esb', { yPercent: 10, scrollTrigger: st });
    gsap.to('.hero__crown', { yPercent: -30, rotate: 30, scrollTrigger: st });
  }

  // clic en una cookie del héroe: rebote juguetón
  cookies.forEach((c) => { c.style.pointerEvents = 'auto'; c.style.cursor = 'pointer'; c.addEventListener('click', () => gsap.fromTo(c, { scale: 1 }, { scale: 1.18, duration: .22, yoyo: true, repeat: 1, ease: 'power2.out' })); });
}

