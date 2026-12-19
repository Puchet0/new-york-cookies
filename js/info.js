/* Información (alérgenos, conservación, envíos): filas que abren y cierran. Empiezan cerradas; cada una por separado. */
import { $$ } from './util.js';

export function initInfo() {
  $$('.info__btn').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
    });
  });
}
