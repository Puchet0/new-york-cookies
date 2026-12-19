/* Efectos compartidos: vuelo hacia el carrito, rebotes de contador, mascota. */
import { $, h, isReduced } from './util.js';

const g = () => window.gsap;

/** Clona `source` (elemento o HTML) y lo hace volar desde `fromRect` hasta `toEl`. */
export function flyTo({ html, fromRect, toEl, size = 64, onDone, arc = -90 }) {
  const gsap = g();
  const to = toEl.getBoundingClientRect();
  const dest = { x: to.left + to.width / 2 - size / 2, y: to.top + to.height / 2 - size / 2 };
  const start = { x: fromRect.left + fromRect.width / 2 - size / 2, y: fromRect.top + fromRect.height / 2 - size / 2 };
  if (!gsap || isReduced()) { onDone && onDone(); return; }
  const node = h('div', { class: 'fly', 'aria-hidden': 'true', html });
  Object.assign(node.style, { position: 'fixed', left: 0, top: 0, width: size + 'px', height: size + 'px', zIndex: 400, pointerEvents: 'none' });
  document.body.append(node);
  const tl = gsap.timeline({ onComplete: () => { node.remove(); onDone && onDone(); } });
  gsap.set(node, { x: start.x, y: start.y, scale: 1.1, rotate: gsap.utils.random(-25, 25) });
  tl.to(node, { x: dest.x, duration: .75, ease: 'power2.inOut' }, 0)
    .to(node, { y: Math.min(start.y, dest.y) + arc, duration: .34, ease: 'power2.out' }, 0)
    .to(node, { y: dest.y, duration: .41, ease: 'power2.in' }, .34)
    .to(node, { scale: .35, rotate: '+=200', duration: .75, ease: 'power1.in' }, 0)
    .to(node, { opacity: 0, duration: .12 }, .63);
}

export function bumpCart() {
  const gsap = g(); const el = $('#cartBtn');
  if (!gsap || !el || isReduced()) return;
  gsap.fromTo(el, { scale: 1 }, { scale: 1.14, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out', clearProps: 'transform' });
}

/** Mini-reacciones de la mascota (aparece unos segundos y se va). */
let mascotEl;
export function mascotSays(text, pose = 'box', ms = 2600) {
  const gsap = g();
  if (!mascotEl) {
    mascotEl = h('div', { class: 'mascot-pop', role: 'status' }, h('img', { alt: '', width: 80, height: 120 }), h('span'));
    document.body.append(mascotEl);
  }
  $('img', mascotEl).src = `assets/mascot/${pose}.webp`;
  $('span', mascotEl).textContent = text;
  mascotEl.classList.add('is-on');
  if (gsap && !isReduced()) {
    gsap.fromTo(mascotEl, { yPercent: 120, rotate: 6 }, { yPercent: 0, rotate: 0, duration: .6, ease: 'back.out(1.8)' });
    gsap.fromTo($('img', mascotEl), { rotate: -6 }, { rotate: 6, duration: .4, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 100%' });
  }
  clearTimeout(mascotSays._t);
  mascotSays._t = setTimeout(() => {
    if (gsap && !isReduced()) gsap.to(mascotEl, { yPercent: 130, duration: .45, ease: 'power2.in', onComplete: () => mascotEl.classList.remove('is-on') });
    else mascotEl.classList.remove('is-on');
  }, ms);
}

/** Migas de chocolate que saltan desde un punto (celebración). */
export function crumbs(x, y, n = 18) {
  const gsap = g();
  if (!gsap || isReduced()) return;
  const colors = ['#56361A', '#724A29', '#D98E3F', '#8FD5C0', '#F4B3A7'];
  for (let i = 0; i < n; i++) {
    const s = gsap.utils.random(6, 13);
    const c = h('i', { 'aria-hidden': 'true' });
    Object.assign(c.style, { position: 'fixed', left: x + 'px', top: y + 'px', width: s + 'px', height: s * .8 + 'px', background: gsap.utils.random(colors), borderRadius: '45% 55% 50% 50%', zIndex: 450, pointerEvents: 'none' });
    document.body.append(c);
    const ang = gsap.utils.random(-Math.PI, 0); const dist = gsap.utils.random(70, 190);
    gsap.timeline({ onComplete: () => c.remove() })
      .to(c, { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, rotate: gsap.utils.random(-260, 260), duration: .55, ease: 'power2.out' })
      .to(c, { y: '+=' + gsap.utils.random(120, 260), opacity: 0, duration: .7, ease: 'power1.in' }, .45);
  }
}
