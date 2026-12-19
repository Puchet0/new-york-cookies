/* ------------------------------------------------------------------
   DATOS DEL NEGOCIO — contacto, canal de pedidos, entrega y regalo.
   `verified: false` → falta confirmación del negocio (se muestra una etiqueta).
   Los textos de la web están en data/copy.js (inglés y español).
------------------------------------------------------------------- */

export const site = {
  name: 'New York Cookies',
  byline: 'By Lea & Caro',
  currency: 'USD',

  contact: {
    /* Número oficial de WhatsApp (cliente, 30-oct-2026). Solo dígitos con código de país. */
    whatsapp: '59898195083',
    whatsappDisplay: '+598 98 195 083',
    instagram: { handle: 'cookies.newyorkstyle', url: 'https://www.instagram.com/cookies.newyorkstyle/', dm: 'https://ig.me/m/cookies.newyorkstyle' },
    facebook: { handle: 'NYCookies25', url: 'https://www.facebook.com/NYCookies25/' },
    threads: { handle: 'cookies.newyorkstyle', url: 'https://www.threads.com/@cookies.newyorkstyle' },
    /* TikTok oficial (3-nov-2026) */
    tiktok: { handle: 'cookies.newyorkstyle', url: 'https://www.tiktok.com/@cookies.newyorkstyle' },
  },

  /** Entrega y retiro. Zonas de entrega gratis confirmadas por la clienta (WhatsApp, 30-oct-2026). */
  fulfillment: [
    { id: 'delivery', verified: true, needsZone: true,
      /* Días de entrega local, 0 = domingo (clienta, 2-nov-2026): de martes a viernes. Con UPS no se elige fecha */
      days: [2, 3, 4, 5],
      label: { en: 'Delivery', es: 'Entrega a domicilio' },
      detail: { en: 'Free delivery in Homestead, Princeton, Cutler Bay & Palmetto Bay', es: 'Envío gratis en Homestead, Princeton, Cutler Bay y Palmetto Bay' },
      /* Con pagos activos la entrega incluye UPS y usa estos textos en lugar de label y detail */
      liveLabel: { en: 'Delivery or shipping', es: 'Entrega o envío' },
      liveDetail: { en: 'Tuesday to Friday · free up to 5 miles · $10 up to 10 miles · UPS nationwide', es: 'De martes a viernes · gratis hasta 5 millas · $10 hasta 10 millas · UPS a todo EE. UU.' },
      note: { en: "We'll confirm the delivery date and time with you.", es: 'Confirmamos contigo la fecha y el horario de entrega.' } },
    /* Lugar, fecha y horario a coordinar con Lea & Caro (clienta, 2-nov-2026). No hay dirección fija de retiro.
       Días de retiro: de miércoles a domingo, con horario a coordinar (clienta, 2-nov-2026). */
    { id: 'pickup', verified: true, needsZone: false,
      days: [3, 4, 5, 6, 0],
      label: { en: 'Pickup', es: 'Retiro' },
      detail: { en: 'Place, date and time arranged with Lea & Caro', es: 'Lugar, fecha y horario a coordinar con Lea & Caro' },
      liveDetail: { en: 'Wednesday to Sunday · place and time arranged with Lea & Caro', es: 'De miércoles a domingo · lugar y horario a coordinar con Lea & Caro' },
      note: { en: 'Lea & Caro will contact you to arrange the pickup place, date and time.', es: 'Lea & Caro te contactan para coordinar el lugar, la fecha y el horario de retiro.' } },
    { id: 'market', verified: true, needsZone: false,
      label: { en: 'Pick up at the market', es: 'Recoger en el mercado' },
      detail: { en: 'Cauley Square Market, Sundays', es: 'Mercado de Cauley Square, los domingos' },
      note: { en: 'Subject to availability that day.', es: 'Sujeto a disponibilidad del día.' } },
  ],

  /** Regalo promocional. Es un artículo físico, nunca una cookie, y nunca suma al total: va incluido con la caja de 4.
      Para cambiar el stock alcanza con editar `available` de cada artículo: la galería y el popup se actualizan solos. */
  gift: {
    enabled: true,
    /* Un regalo por cada caja de 4 (clienta, 2-nov-2026): cada caja elige el suyo. */
    perEligibleBox: true,
    items: [
      /* Agotada (clientas, 13-dic-2026): se muestra en gris como "Agotado" y no se puede elegir. */
      { id: 'tote', available: false, thumb: 'gift-tote.webp', w: 1000, h: 937,
        /* Una sola bolsa: son sus dos caras, no dos artículos */
        caption: 'gift.both',
        photos: [
          { src: 'gift-tote.webp', w: 1000, h: 937, label: 'gift.both' },
          { src: 'gift-tote-front.webp', w: 700, h: 1000, label: 'gift.front' },
          { src: 'gift-tote-back.webp', w: 685, h: 779, label: 'gift.back' },
        ],
        name: { en: 'Tote Bag', es: 'Tote Bag' },
        alt: { en: 'New York Cookies tote bag, front and back, with the Statue of Liberty and the New York skyline', es: 'Tote bag de New York Cookies, frente y dorso, con la Estatua de la Libertad y los edificios de Nueva York' } },
      { id: 'pen', available: true, thumb: 'gift-pen.webp', w: 409, h: 1000,
        name: { en: 'Pen', es: 'Lapicera' },
        alt: { en: 'Wooden pen engraved with the New York Cookies logo', es: 'Lapicera de madera grabada con el logo de New York Cookies' } },
      { id: 'mugs-ny', available: false, thumb: 'gift-mugs-ny.webp', w: 1000, h: 709,
        name: { en: 'New York Cookies mugs', es: 'Tazas New York Cookies' },
        alt: { en: 'New York Cookies mugs with Statue of Liberty designs', es: 'Tazas de New York Cookies con diseños de la Estatua de la Libertad' } },
      { id: 'magnets', available: false, thumb: 'gift-magnets.webp', w: 1000, h: 649,
        name: { en: 'Magnets', es: 'Magnetos' },
        alt: { en: 'Star-shaped New York Cookies magnets', es: 'Magnetos con forma de estrella de New York Cookies' } },
      { id: 'mugs-mothers', available: false, thumb: 'gift-mugs-mothers.webp', w: 1000, h: 508,
        name: { en: 'Mother’s Day mugs', es: 'Tazas Mother’s Day' },
        alt: { en: 'Mother’s Day mugs with heart-shaped handles', es: 'Tazas de Mother’s Day con asa de corazón' } },
      { id: 'keychain', available: false, thumb: 'gift-keychain.webp', w: 803, h: 1000,
        name: { en: 'Keychains', es: 'Llaveros' },
        alt: { en: 'Statue of Liberty keychain holding a cookie heart', es: 'Llavero de la Estatua de la Libertad con un corazón de cookie' } },
    ],
  },

  /** Calendario: se lee en vivo de la planilla de Google Sheets. `endpoint` es la URL /exec del Apps Script
      (ver integracion-calendario/INSTRUCCIONES.md). Es de solo lectura y no es una clave. Vacío = calendario sin conectar. */
  events: {
    endpoint: 'https://script.google.com/macros/s/AKfycbwmJCG4w6bRVwBERmtJrsB4PYuCim9y5uc0job-kzc44Fk_XKvmGZG5EJC7bYK3MLNN/exec',
    refreshMinutes: 5,
  },

  /** Store Settings (dic-2026): las clientas pausan los pedidos online y activan cada regalo desde la pestaña
      `Store Settings` de la misma planilla, sin deploys. La web lo lee por la función store-settings, igual que el servidor.
      sheet.production: la planilla real (mismo Apps Script del calendario). sheet.sandbox: la copia de prueba de los borradores.
      gifts: los regalos que maneja la planilla; los demás siguen con su `available` de arriba. */
  store: {
    endpoint: '/.netlify/functions/store-settings',
    refreshSeconds: 60,
    sheet: {
      production: 'https://script.google.com/macros/s/AKfycbwmJCG4w6bRVwBERmtJrsB4PYuCim9y5uc0job-kzc44Fk_XKvmGZG5EJC7bYK3MLNN/exec',
      sandbox: 'https://script.google.com/macros/s/AKfycbzEfGmbwwDc92O8JHFt-8UsuImOYHSEc6isH7iUIMI-Fj3jghswRAfaE5X84tcafGBkiQ/exec',   // copia NYC PRUEBA Store Settings
    },
    gifts: ['tote', 'pen'],
  },

  /** Entregas con pago online (clienta, 2-nov-2026). El servidor decide con la dirección completa: integracion-ups/INSTRUCCIONES.md.
      El punto de salida NO va acá: es privado y vive solo en la variable DELIVERY_ORIGIN de Netlify.
      `approved: false` → borrador. Mientras siga así, el publicador no deja cambiar la web publicada. Aprobado el 2-nov-2026. */
  delivery: {
    approved: true,
    quoteEndpoint: '/.netlify/functions/delivery-quote',
    /* Por distancia en línea recta desde el punto de salida (clienta y su esposo, 3-nov-2026). Reemplaza las 4 ciudades:
       gratis hasta freeRadiusMiles, radiusPrice de más de freeRadiusMiles hasta radiusMiles, y más lejos UPS.
       radiusPrice bajó de $20 a $10 (clienta, 3-nov-2026) */
    freeRadiusMiles: 5,
    radiusMiles: 10,
    radiusPrice: 10,
    ups: {
      /* Sin tarifas verificadas de UPS, se pagan las cookies y el costo del envío lo coordinan Lea & Caro con el cliente (3-nov-2026).
         Se despacha los lunes; los pedidos cierran el viernes a las 11:59 p. m., hora de Miami (Caro, 3-nov-2026) */
      shipDay: 1,
      /* Caja confirmada por la clienta: 11 × 7.5 × 5.5 pulgadas, 3 lb */
      parcel: { length: 11, width: 7.5, height: 5.5, weightLb: 3 },
      /* SIN CONFIRMAR: cuántas cookies entran en una caja. Más cookies, más cajas en la cotización */
      cookiesPerParcel: 4,
      /* Límite técnico de la cotización: un pedido más grande se coordina por mensaje */
      maxParcels: 10,
      /* Servicios de UPS que se ofrecen, si UPS los cotiza para esa dirección */
      services: [
        { code: '03', name: { en: 'UPS Ground', es: 'UPS Ground' } },
        { code: '12', name: { en: 'UPS 3 Day Select', es: 'UPS 3 Day Select' } },
        { code: '02', name: { en: 'UPS 2nd Day Air', es: 'UPS 2nd Day Air' } },
        { code: '01', name: { en: 'UPS Next Day Air', es: 'UPS Next Day Air' } },
      ],
    },
  },

  /** Pago online. Se activa SOLO cuando el checkout de Square esté conectado y probado: ver js/checkout.js. */
  square: {
    live: true,
    /* Funciones del servidor (netlify/functions/). El token de Square nunca va en el frontend. */
    checkoutEndpoint: '/.netlify/functions/create-checkout',
    statusEndpoint: '/.netlify/functions/order-status',
    stockEndpoint: '/.netlify/functions/stock',
    /* Impuesto que suma Square al pagar (clienta, 2-nov-2026: opción A). Si cambia en Square, cambiarlo acá: si no coinciden, el pago se rechaza sin cobrar. */
    taxPercent: 7,
  },
};
