/* ------------------------------------------------------------------
   RESEÑAS DE GOOGLE — ficha "New York Style Cookies".

   Carga manual (no hay integración automática): copiar de la ficha pública.
   rating / count: valores vistos el 30-oct-2026. Dejarlos en null oculta la calificación.

   items: solo reseñas reales, con el nombre y las estrellas que muestra Google.
   Formato: { author: 'Nombre', stars: 5, text: 'texto original' }
   El texto se muestra igual en inglés y en español: no se traduce ni se retoca.
   NUNCA agregar testimonios inventados.
------------------------------------------------------------------- */

export const reviews = {
  placeName: 'New York Style Cookies',
  url: 'https://maps.app.goo.gl/NQXS1AfPRycGnD6n9',
  rating: 5.0,
  count: 9,
  checkedOn: '2026-10-30',
  items: [
    { author: 'Gilberto Gomez', stars: 5, text: 'I had never tasted such delicious cookies!!!' },
    { author: 'Fiorella Terrazas', stars: 5, text: 'Best cookies in town and amazing service too!!!' },
    { author: 'Sebastian Torres', stars: 5, text: 'Excellent cookies!! Amazing quality' },
  ],
};
