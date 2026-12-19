/* ------------------------------------------------------------------
   CATÁLOGO DE SABORES — única fuente de datos.

   Para activar o desactivar un sabor: cambiar  available: true / false.
   Todo lo demás (carrusel, contador, caja, chips) se actualiza solo.

   Fuente: menú definitivo enviado por el cliente (WhatsApp, 30-oct-2026).
   Ferrero se agregó por pedido de la clienta (WhatsApp, 30-oct-2026). Lemon y Reese's tienen foto
   pero NO están en ese menú: quedan cargados con available: false hasta que el cliente los confirme.

   img:     foto fija de la cookie abierta (catálogo de Flavors)
   tagline: descripción breve
   seen:    ingredientes o características. Solo datos confirmados o visibles en la foto.
   box:     recorte de Build Your Box y de la caja; { vector } solo como último recurso
------------------------------------------------------------------- */

export const flavors = [
  {
    id: 'choco-chip', name: 'Choco Chip', available: true,
    tagline: { en: 'The classic, with a New York accent.', es: 'La clásica, con acento de Nueva York.' },
    seen: { en: ['Melted chocolate chunks', 'Golden edges', 'Thick center'], es: ['Trozos de chocolate derretido', 'Borde dorado', 'Centro grueso'] },
    accent: '#F4D56B', ink: '#4A2B12', bg: '#F8EFC6',
    img: 'fl-choco-chip.webp',
    imgAlt: { en: 'Chocolate chip cookie broken open, with melted chocolate inside', es: 'Cookie de chispas de chocolate partida, con chocolate derretido por dentro' },
    box: { photo: ['box-choco-chip.webp'] },
  },
  {
    id: 'red-velvet', name: 'Red Velvet', available: true,
    tagline: { en: 'Red on the outside, creamy on the inside.', es: 'Roja por fuera, cremosa por dentro.' },
    seen: { en: ['Deep red dough', 'Creamy white filling', 'Dark cookie on top'], es: ['Masa roja intensa', 'Relleno cremoso blanco', 'Galleta oscura encima'] },
    accent: '#E86A73', ink: '#4A0F1A', bg: '#F6C9C4',
    img: 'fl-red-velvet.webp',
    imgAlt: { en: 'Red velvet cookie pulled open with a creamy white filling', es: 'Cookie red velvet abierta con relleno cremoso blanco' },
    box: { photo: ['box-red-velvet.webp'] },
  },
  {
    id: 'mms', name: "M&M's", available: true,
    tagline: { en: 'A party of colors in every bite.', es: 'Una fiesta de colores en cada mordida.' },
    seen: { en: ["M&M's candies", 'Marshmallow filling', 'Golden dough'], es: ["Confites M&M's", 'Relleno de marshmallow', 'Masa dorada'] },
    accent: '#8CCBEA', ink: '#16385A', bg: '#D4EBF7',
    img: 'fl-mms.webp',
    imgAlt: { en: "M&M's cookie broken in half, with a marshmallow filling and M&M's around it", es: "Cookie de M&M's partida al medio, con relleno de marshmallow y M&M's alrededor" },
    box: { photo: ['box-mms.webp'] },
  },
  {
    id: 'nutella', name: 'Nutella', available: true,
    tagline: { en: 'Melty Nutella, chocolate and pecans. You win.', es: 'Nutella derretida, chocolate y nueces pecanas. Ganas tú.' },
    seen: { en: ['Melty Nutella center', 'Chocolate chunks', 'Pecans'], es: ['Centro de Nutella derretido', 'Trozos de chocolate', 'Nueces pecanas'] },
    accent: '#C98B63', ink: '#2A160B', bg: '#EBD3C2',
    img: 'fl-nutella.webp',
    imgAlt: { en: 'Cookie broken open with melted Nutella across the center, next to pecans', es: 'Cookie abierta con Nutella derretida en el centro, junto a nueces pecanas' },
    box: { photo: ['box-nutella.webp'] },
  },
  {
    id: 'pistachio', name: 'Pistachio', available: true,
    tagline: { en: 'Green on the inside, golden on the outside.', es: 'Verde por dentro, dorada por fuera.' },
    seen: { en: ['Creamy pistachio center', 'Golden crust'], es: ['Centro cremoso de pistacho', 'Corteza dorada'] },
    accent: '#B9D37A', ink: '#2E3D0B', bg: '#E4EDC8',
    img: 'fl-pistachio.webp',
    imgAlt: { en: 'Pistachio cookie opened on a paper doily, with creamy filling spilling out', es: 'Cookie de pistacho abierta sobre una blonda, con el relleno cremoso saliendo' },
    box: { photo: ['box-pistachio.webp'] },
  },
  /* Dubai: retirado del menú a pedido de las clientas (dic-2026). Se conserva el registro para los pedidos
     anteriores y sus fotos; con available:false no se muestra ni se puede comprar, tampoco desde un carrito guardado.
     En Square Production el producto sigue existiendo: no se tocó. */
  {
    id: 'dubai', name: 'Chocolate Dubai', available: false,
    tagline: { en: 'Crunchy kataifi and pistachio cream filling.', es: 'Relleno de crema de pistacho con kataifi crujiente.' },
    seen: { en: ['Crunchy kataifi', 'Pistachio cream', 'Dark chocolate dough'], es: ['Kataifi crujiente', 'Crema de pistacho', 'Masa de chocolate oscuro'] },
    accent: '#C9A26B', ink: '#2B1B0C', bg: '#EFE0C4',
    img: 'open-dubai.webp',
    imgAlt: { en: 'Chocolate Dubai cookie pulled apart with both hands, showing the pistachio cream and kataifi filling', es: 'Cookie Chocolate Dubai abierta con las dos manos, con el relleno de crema de pistacho y kataifi a la vista' },
    box: { photo: ['box-dubai.webp'] },
  },
  {
    id: 'guava', name: 'Guava', available: true,
    tagline: { en: 'Sweet, golden and totally tropical.', es: 'Dulce, dorada y bien tropical.' },
    seen: { en: ['Creamy center', 'Golden crust'], es: ['Centro cremoso', 'Corteza dorada'] },
    accent: '#F29A86', ink: '#5A1B10', bg: '#FADAD1',
    img: 'fl-guava.webp',
    imgAlt: { en: 'Guava cookie broken open, with a creamy white center', es: 'Cookie de guava abierta, con el centro blanco y cremoso' },
    box: { photo: ['box-guava.webp'] },
  },
  {
    id: 'passion-fruit', name: 'Passion Fruit', available: true,
    tagline: { en: 'Passion fruit jam: bright, tangy and a little bold.', es: 'Mermelada de maracuyá: intensa y un poco atrevida.' },
    seen: { en: ['Passion fruit jam', 'Golden dough'], es: ['Mermelada de maracuyá', 'Masa dorada'] },
    accent: '#F5C84A', ink: '#5A3A00', bg: '#FBEBB0',
    img: 'open-passion-fruit.webp',
    imgAlt: { en: 'Passion fruit cookie broken in half, held in a black glove', es: 'Cookie de passion fruit partida al medio, en una mano con guante negro' },
    box: { photo: ['box-passion-fruit.webp'] },
  },
  {
    id: 'blueberry-coconut', name: 'Blueberry Coconut', available: true,
    tagline: { en: 'Blueberries, coconut, pecans and zero boring.', es: 'Arándanos, coco, nueces pecanas y cero aburrimiento.' },
    seen: { en: ['Whole blueberries', 'Coconut', 'Pecans'], es: ['Arándanos enteros', 'Coco', 'Nueces pecanas'] },
    accent: '#B8B5EC', ink: '#2B2A6B', bg: '#E1DFF8',
    img: 'fl-blueberry-coconut.webp',
    imgAlt: { en: 'Blueberry coconut cookie broken in half, with whole blueberries inside', es: 'Cookie de blueberry y coco partida al medio, con arándanos enteros por dentro' },
    box: { photo: ['box-blueberry-coconut.webp'] },
  },
  {
    id: 'half-half', name: 'Half & Half', available: true,
    tagline: { en: "Can't decide? Two doughs, one cookie.", es: 'Dos masas, una sola cookie.' },
    seen: { en: ['Half Chocolate Chip', 'Half Triple Chocolate'], es: ['Mitad Chocolate Chip', 'Mitad Triple Chocolate'] },
    accent: '#E9A9B4', ink: '#3A1722', bg: '#F8D9DF',
    img: 'fl-half-half.webp',
    imgAlt: { en: 'Half Chocolate Chip, half Triple Chocolate cookies on a pink tray', es: 'Cookies mitad Chocolate Chip y mitad Triple Chocolate en una bandeja rosa' },
    box: { photo: ['box-half-half.webp'] },
  },
  {
    id: 'cookies-and-cream', name: 'Cookies & Cream', available: true,
    tagline: { en: 'Creamy inside. Guilty outside.', es: 'Cremosa por dentro. Culpable por fuera.' },
    seen: { en: ['Creamy filling', 'Dark cookie chunks'], es: ['Relleno cremoso', 'Trozos de galleta oscura'] },
    accent: '#9ADBC8', ink: '#143F36', bg: '#D3F0E6',
    img: 'fl-cookies-and-cream.webp',
    imgAlt: { en: 'Cookies and cream cookie broken open, with a creamy filling and dark cookie chunks', es: 'Cookie de cookies and cream abierta, con relleno cremoso y trozos de galleta oscura' },
    box: { photo: ['box-cookies-and-cream.webp'] },
  },
  {
    id: 'raspberry-almond', name: 'Raspberry Almond', available: true,
    tagline: { en: 'Red jam, white chocolate, crunchy almonds.', es: 'Mermelada roja, chocolate blanco y almendra.' },
    seen: { en: ['Raspberry jam', 'White chocolate', 'Sliced almonds'], es: ['Mermelada de frambuesa', 'Chocolate blanco', 'Almendra laminada'] },
    accent: '#F08AA0', ink: '#5B0E2B', bg: '#FAD3DC',
    img: 'fl-raspberry-almond.webp',
    imgAlt: { en: 'Raspberry almond cookie broken in two, with red jam inside', es: 'Cookie de frambuesa y almendra partida en dos, con mermelada roja por dentro' },
    box: { photo: ['box-raspberry-almond.webp'] },
  },
  {
    id: 'biscoff', name: 'Biscoff', available: true,
    tagline: { en: 'Liquid caramel-cookie heaven. No plan B.', es: 'Galleta y caramelo líquido. Sin plan B.' },
    seen: { en: ['Melty Biscoff', 'Chocolate chunks', 'White chips'], es: ['Biscoff derretido', 'Trozos de chocolate', 'Chips blancos'] },
    accent: '#F0B24E', ink: '#4A2A07', bg: '#F9DFA9',
    img: 'fl-biscoff.webp',
    imgAlt: { en: 'Biscoff cookie broken open with melted filling', es: 'Cookie de Biscoff abierta con el relleno derretido' },
    box: { photo: ['box-biscoff.webp'] },
  },
  {
    id: 'funfetti', name: 'Funfetti', available: true,
    tagline: { en: "Every day's a birthday.", es: 'Cada día es cumpleaños.' },
    seen: { en: ['Rainbow sprinkles', 'Vanilla dough'], es: ['Sprinkles de colores', 'Masa de vainilla'] },
    accent: '#E4B6E8', ink: '#4B1A57', bg: '#F3DDF5',
    img: 'fl-funfetti.webp',
    imgAlt: { en: 'Funfetti cookie broken in two, full of rainbow sprinkles', es: 'Cookie funfetti partida en dos, llena de sprinkles de colores' },
    box: { photo: ['box-funfetti.webp'] },
  },

  {
    id: 'ferrero', name: 'Ferrero', available: true,
    tagline: { en: 'Triple chocolate, hazelnut and a Ferrero bonbon.', es: 'Triple chocolate, avellana y bombón Ferrero.' },
    seen: { en: ['Triple Chocolate', 'Hazelnut', 'Ferrero bonbon'], es: ['Triple Chocolate', 'Avellana', 'Bombón Ferrero'] },
    accent: '#C9945A', ink: '#33200E', bg: '#EBD6BD',
    img: 'fl-ferrero.webp',
    imgAlt: { en: 'Triple chocolate Ferrero cookie broken open, with hazelnut and chocolate inside', es: 'Cookie Ferrero de triple chocolate abierta, con avellana y chocolate por dentro' },
    box: { photo: ['cut-ferrero.webp'] },
  },

  /* Strawberry: preparada pero OCULTA (dic-2026) hasta tener su foto definitiva y confirmar disponibilidad.
     Ya está vinculada al producto "Strawberry" de Square (Production y Sandbox, en square-ids.js).
     Para activarla: 1) cargar img y box con sus fotos; 2) available: true; 3) agregar 'strawberry' a MENU_ORDER.
     En Square tiene que llevar control de stock con unidades y no estar marcada "sold out": si no, la web no la vende. */
  {
    id: 'strawberry', name: 'Strawberry', available: false,
    tagline: { en: 'Strawberry Jam with White Chocolate Chips.', es: 'Mermelada de frutilla con chips de chocolate blanco.' },
    seen: { en: ['Strawberry jam', 'White chocolate chips'], es: ['Mermelada de frutilla', 'Chips de chocolate blanco'] },
    accent: '#F29BB0', ink: '#5A1426', bg: '#FBDCE4',
    img: null,
    imgAlt: { en: 'Strawberry cookie with strawberry jam and white chocolate chips', es: 'Cookie de frutilla con mermelada de frutilla y chips de chocolate blanco' },
    box: null,
  },

  /* ---- Con foto, pero fuera del menú definitivo: activar solo si el cliente lo confirma ---- */
  {
    id: 'lemon', name: 'Lemon', available: false,
    tagline: { en: 'Bright, buttery and sunny.', es: 'Luminosa y mantecosa.' },
    seen: { en: ['White chips', 'Golden dough'], es: ['Chips blancos', 'Masa dorada'] },
    accent: '#F4E27A', ink: '#4A3F07', bg: '#FAF3C2',
    img: 'f-lemon.webp',
    imgAlt: { en: 'Lemon cookie cut in half', es: 'Cookie de limón partida' },
    box: { vector: { base: '#E8C46A', edge: '#B48A2C', chips: '#FFF7D6', bits: ['#FFF7D6', '#F4E27A'] } },
  },
  {
    id: 'reeses', name: "Reese's Peanut Butter", available: false,
    tagline: { en: 'Peanut butter, chocolate, zero regrets.', es: 'Maní, chocolate y cero culpa.' },
    seen: { en: ['Peanut butter cups', 'Chocolate chunks'], es: ['Copas de mantequilla de maní', 'Trozos de chocolate'] },
    accent: '#EDB660', ink: '#4A2A07', bg: '#F7E2B4',
    img: 'p-reeses.webp',
    imgAlt: { en: "Cookie topped with Reese's peanut butter cups", es: "Cookie con copas de mantequilla de maní Reese's" },
    box: { photo: ['cut-reeses.webp'] },
  },
];

/* Orden del menú definitivo. Lo que no esté aquí o tenga available:false no aparece. */
export const MENU_ORDER = [
  'choco-chip', 'red-velvet', 'mms', 'nutella', 'pistachio', 'guava',
  'passion-fruit', 'blueberry-coconut', 'half-half', 'ferrero', 'cookies-and-cream', 'raspberry-almond', 'biscoff', 'funfetti',
];

export const byId = Object.fromEntries(flavors.map((f) => [f.id, f]));
export const menuFlavors = MENU_ORDER.map((id) => byId[id]).filter((f) => f && f.available);
export const showcaseFlavors = menuFlavors;
