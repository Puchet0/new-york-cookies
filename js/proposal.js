/* Panel "Versión de revisión" — para que el cliente revise la web y liste cambios.
   Se puede quitar sin afectar nada: borrar #proposal, #proposalBtn y la llamada en main.js. */
import { $, isReduced } from './util.js';
import { t, onLang } from './i18n.js';

const li = ([a, b]) => `<li><div><b>${a}</b><span>${b}</span></div></li>`;

export function initProposal() {
  const el = $('#proposal'), btn = $('#proposalBtn'), scrim = $('#scrim');
  let last = null;

  function render() {
    el.innerHTML = `
      <header class="proposal__head">
        <h2 id="propTitle">${t('rp.title')}</h2>
        <button class="cart__close" type="button" aria-label="${t('rp.close')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
      </header>
      <div class="proposal__body">
        <section><h3>${t('rp.howTitle')}</h3><ul class="prop-list">${t('rp.how').map(li).join('')}</ul></section>
        <section><h3>${t('rp.todoTitle')}</h3><ul class="prop-list prop-list--todo">${t('rp.todo').map(li).join('')}</ul></section>
      </div>`;
    $('.cart__close', el).addEventListener('click', close);
  }

  const open = () => {
    last = document.activeElement; el.hidden = false; scrim.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => { el.classList.add('is-open'); scrim.classList.add('is-open'); });
    setTimeout(() => $('.cart__close', el).focus({ preventScroll: true }), 60);
  };
  const close = () => {
    el.classList.remove('is-open'); scrim.classList.remove('is-open'); document.body.classList.remove('no-scroll');
    setTimeout(() => { if (!el.classList.contains('is-open')) { el.hidden = true; if (!$('#cart').classList.contains('is-open')) scrim.hidden = true; } }, isReduced() ? 0 : 480);
    last && last.focus && last.focus({ preventScroll: true });
  };
  btn.addEventListener('click', open);
  scrim.addEventListener('click', () => { if (!el.hidden) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) close(); });
  onLang(render);
  render();
}
