/* Cookie vectorial demostrativa — para sabores sin foto recortada.
   Es una ilustración propia (no una foto) y se identifica como tal en la web. */
import { img } from './util.js';

const BLOB = 'M50 5 C70 3 91 16 95 39 C99 62 87 90 61 95 C36 99 12 87 6 63 C2 40 21 7 50 5Z';
const CHIPS = [[34, 30, 9, 6, -20], [64, 26, 8, 6, 30], [50, 52, 10, 7, 10], [24, 60, 8, 6, 40], [74, 58, 9, 6, -30], [46, 78, 8, 6, 15], [66, 80, 7, 5, -15], [30, 44, 5, 4, 0], [82, 40, 5, 4, 0]];

export function cookieVector(v, uidKey = 'x') {
  const gid = `ck-${uidKey}`;
  const chips = CHIPS.map(([cx, cy, rx, ry, rot], i) => {
    const c = v.bits[i % v.bits.length];
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="${c}"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <defs><radialGradient id="${gid}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${v.base}"/><stop offset="1" stop-color="${v.edge}"/></radialGradient></defs>
    <path d="${BLOB}" fill="url(#${gid})"/>
    ${chips}
    <path d="M22 26 C32 14 48 10 62 12" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round" fill="none"/>
  </svg>`;
}

let counter = 0;
/** Devuelve HTML (string) de la miniatura de un sabor para el configurador. */
export function boxArtHTML(flavor, variant = 0) {
  const b = flavor.box;
  if (b?.photo) {
    const list = Array.isArray(b.photo) ? b.photo : [b.photo];
    return `<img src="${img(list[variant % list.length])}" alt="" draggable="false">`;
  }
  return cookieVector(b.vector, `${flavor.id}-${counter++}`);
}
