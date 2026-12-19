/* ------------------------------------------------------------------
   TAMAÑOS Y PRECIOS — editar solo aquí.

   Precios oficiales confirmados por la clienta (WhatsApp, 30-oct-2026). Cada tamaño tiene su propio
   precio: una caja nunca se calcula multiplicando el precio de la cookie.

   enabled:      false → existe en el código pero no se muestra.
   giftEligible: true  → habilita el regalo gratis (solo la caja de 4).
   photo:        foto real del packaging que se muestra en el carrito.
------------------------------------------------------------------- */

export const SINGLE = { id: 'single', label: { en: 'Single cookie', es: 'Cookie suelta' }, sizeLabel: { en: '1 cookie', es: '1 cookie' }, count: 1, price: 8.49, cols: 1, rows: 1, enabled: true };

export const boxes = [
  { id: 'box2', label: { en: 'Box of 2', es: 'Box de 2' }, count: 2, price: 15.99, cols: 2, rows: 1, enabled: true },
  { id: 'box3', label: { en: 'Box of 3', es: 'Box de 3' }, count: 3, price: 23.99, cols: 3, rows: 1, enabled: true },
  { id: 'box4', label: { en: 'Box of 4', es: 'Caja de 4' }, count: 4, price: 31.99, cols: 4, rows: 1, enabled: true,
    giftEligible: true, photo: 'box-4.webp' },
];

/* Build Your Box es el único lugar de compra: ofrece también la cookie suelta. */
export const activeBoxes = [SINGLE, ...boxes].filter((b) => b.enabled);
export const boxById = Object.fromEntries([SINGLE, ...boxes].map((b) => [b.id, b]));
