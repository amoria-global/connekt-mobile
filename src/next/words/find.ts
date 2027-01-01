/** The words of the photographers' page of the website, so both say the same. */
import { useLanguage } from '@/store/language';

const en = {
  kindName: (k: string) => k, title: 'Who will hold the {camera}?', line: 'Photographers and filmmakers across Rwanda. Meet them, see their work and book the one you like.',
  lineup: 'Photographers on Connekyt', front: (n: string) => `Bring ${n} to the front`, see: 'See the work', go: 'Let them step forward by turns', stop: 'Stop the turns', works: (n: string) => `Photos by ${n}`,
  you: 'And you?', youLine: 'Take photos? Stand in this line.', youGo: 'Join as a photographer',
  /**  The sentence that searches. Each slot is a button; what stands in it comes from the functions below.  */
  need: 'I need a photographer for', kind: { '': 'any event', wedding: 'a wedding', portrait: 'portraits', fashion: 'fashion', product: 'products', commercial: 'a business' } as Record<string, string>,
  where: (c: string) => (c ? `in ${c}` : 'anywhere in Rwanda'), when: (d: string) => (d ? `on ${d}` : 'on any day'),
  pickKind: 'What is it for?', pickCity: 'Where is it?', pickDay: 'When is it?', any: 'Any day', saturday: 'This Saturday', nextSaturday: 'Next Saturday', day: 'Another day',
  show: 'Meet them', nobody: 'Nobody fits yet',
  found: 'Photographers', looking: 'Looking...', search: 'Search by name', wipe: 'Clear the search', filters: 'Filters', saved: 'Saved', grid: 'People', map: 'Map', clear: 'Clear everything', close: 'Close',
  budget: 'Your budget', budgets: { all: 'Any budget', budget: 'Up to RWF 50,000', moderate: 'RWF 50,000 to 150,000', premium: 'RWF 150,000 to 300,000', luxury: 'Above RWF 300,000' },
  rating: 'Rating', ratings: (n: string) => (n ? `${n} stars and more` : 'Any rating'), order: 'Order', orders: { turn: 'Everybody by turns', newest: 'Newest first', most_jobs: 'Most events done', top_rated: 'Best rated', price_asc: 'Lowest price first', price_desc: 'Highest price first' }, apply: 'Show them',
  keep: (n: string) => `Save ${n}`, unkeep: (n: string) => `Remove ${n} from saved`, book: 'Book', bookWho: (n: string) => `Book ${n}`, open: (n: string) => `${n}, see profile`, booked: 'Booked today', free: (d: string) => `Free on ${d}`, verified: 'Verified',
  jobs: (n: number) => (n === 1 ? '1 event done' : `${n} events done`), rated: (r: string, n: number) => `Rated ${r} out of 5, ${n} reviews`,
  more: 'Meet more people', all: 'All of them, {together}.', allLine: 'The order changes every day, so everybody gets a turn at the front. Push the rows to meet the next ones.', rest: 'Stop the movement', move: 'Let it move', at: { events: 'Works at events', studio: 'Works in a studio', both: 'Events and studio' }, noneSaved: 'Nobody saved yet', noneSavedLine: 'Press the heart on a card and they wait for you here.',
  none: 'Nobody fits all of that', noneLine: 'Take one wish away, or tell everybody about your event and let them answer.', broken: 'The list did not load', brokenLine: 'Check your connection and try again.', retry: 'Try again',
  post: 'Rather be {found}?', postLine: 'Describe your event once. Photographers who are free answer you, and you choose.', postGo: 'Post my event',
  mapWords: { looking: 'Looking around you...', near: 'Photographers near', radius: 'How far', here: 'Back to where you are', close: 'Close', you: 'You are here', from: (price: string) => `from ${price}`, ask: 'Price on request', book: 'Book', profile: 'See profile' },
  how: 'From hello to {photos}.', notes: [
    { name: 'Meet', text: 'Open a profile, look through the work and read what each package includes.' },
    { name: 'Agree', text: 'Pick a package and a date and send the booking. The photographer confirms it.' },
    { name: 'Relax', text: 'Part of your payment waits until your photos are delivered.', go: 'How payment works' },
  ], start: 'Start a booking',
};
export type FindWords = typeof en;
const fr: FindWords = {
  kindName: (k) => ({ Wedding: 'Mariage', Portrait: 'Portrait', Fashion: 'Mode', Product: 'Produit', Commercial: 'Entreprise' } as Record<string, string>)[k] ?? k, title: 'Qui tiendra {l’appareil} ?', line: 'Photographes et vidéastes de tout le Rwanda. Rencontrez-les, regardez leur travail et réservez qui vous plaît.',
  lineup: 'Les photographes de Connekyt', front: (n) => `Faire avancer ${n}`, see: 'Voir le travail', go: 'Les faire avancer à tour de rôle', stop: 'Arrêter', works: (n) => `Photos de ${n}`,
  you: 'Et vous ?', youLine: 'Vous faites des photos ? Rejoignez la file.', youGo: 'Devenir photographe',
  need: 'Je cherche un photographe pour', kind: { '': 'un événement', wedding: 'un mariage', portrait: 'des portraits', fashion: 'la mode', product: 'des produits', commercial: 'une entreprise' },
  where: (c) => (c ? `à ${c}` : 'partout au Rwanda'), when: (d) => (d ? `le ${d}` : 'n’importe quel jour'),
  pickKind: 'C’est pour quoi ?', pickCity: 'C’est où ?', pickDay: 'C’est quand ?', any: 'N’importe quel jour', saturday: 'Ce samedi', nextSaturday: 'Samedi prochain', day: 'Un autre jour',
  show: 'Les rencontrer', nobody: 'Personne pour l’instant',
  found: 'Photographes', looking: 'Recherche...', search: 'Chercher un nom', wipe: 'Effacer la recherche', filters: 'Filtres', saved: 'Enregistrés', grid: 'Visages', map: 'Carte', clear: 'Tout effacer', close: 'Fermer',
  budget: 'Votre budget', budgets: { all: 'Tous les budgets', budget: 'Jusqu’à 50 000 RWF', moderate: 'De 50 000 à 150 000 RWF', premium: 'De 150 000 à 300 000 RWF', luxury: 'Plus de 300 000 RWF' },
  rating: 'Note', ratings: (n) => (n ? `${n} étoiles et plus` : 'Toutes les notes'), order: 'Ordre', orders: { turn: 'Chacun son tour', newest: 'Les plus récents', most_jobs: 'Le plus d’événements', top_rated: 'Les mieux notés', price_asc: 'Prix croissant', price_desc: 'Prix décroissant' }, apply: 'Les voir',
  keep: (n) => `Enregistrer ${n}`, unkeep: (n) => `Retirer ${n} des enregistrés`, book: 'Réserver', bookWho: (n) => `Réserver ${n}`, open: (n) => `${n}, voir le profil`, booked: 'Pris aujourd’hui', free: (d) => `Libre le ${d}`, verified: 'Vérifié',
  jobs: (n) => (n === 1 ? '1 événement réalisé' : `${n} événements réalisés`), rated: (r, n) => `Noté ${r} sur 5, ${n} avis`,
  more: 'Rencontrer d’autres personnes', all: 'Tous, {ensemble}.', allLine: 'L’ordre change chaque jour : chacun passe devant à son tour. Poussez les rangées pour rencontrer les suivants.', rest: 'Arrêter le mouvement', move: 'Laisser bouger', at: { events: 'Travaille aux événements', studio: 'Travaille en studio', both: 'Événements et studio' }, noneSaved: 'Personne n’est enregistré', noneSavedLine: 'Touchez le cœur sur une carte et la personne vous attend ici.',
  none: 'Personne ne correspond à tout', noneLine: 'Retirez un souhait, ou annoncez votre événement à tous et laissez-les répondre.', broken: 'La liste ne s’est pas chargée', brokenLine: 'Vérifiez votre connexion et réessayez.', retry: 'Réessayer',
  post: 'Et si on {vous} trouvait ?', postLine: 'Décrivez votre événement une fois. Les photographes libres vous répondent, et vous choisissez.', postGo: 'Publier mon événement',
  mapWords: { looking: 'Recherche autour de vous...', near: 'Photographes près de', radius: 'Distance', here: 'Revenir où vous êtes', close: 'Fermer', you: 'Vous êtes ici', from: (price) => `dès ${price}`, ask: 'Prix sur demande', book: 'Réserver', profile: 'Voir le profil' },
  how: 'Du bonjour aux {photos}.', notes: [
    { name: 'Rencontrer', text: 'Ouvrez un profil, regardez le travail et lisez ce que contient chaque formule.' },
    { name: 'Convenir', text: 'Choisissez une formule et une date, puis envoyez la réservation. Le photographe la confirme.' },
    { name: 'Profiter', text: 'Une partie du paiement attend la livraison de vos photos.', go: 'Comment marche le paiement' },
  ], start: 'Commencer une réservation',
};
const es: FindWords = {
  kindName: (k) => ({ Wedding: 'Boda', Portrait: 'Retrato', Fashion: 'Moda', Product: 'Producto', Commercial: 'Empresa' } as Record<string, string>)[k] ?? k, title: '¿Quién llevará la {cámara}?', line: 'Fotógrafos y cineastas de toda Ruanda. Conócelos, mira su trabajo y reserva a quien te guste.',
  lineup: 'Fotógrafos en Connekyt', front: (n) => `Traer a ${n} al frente`, see: 'Ver su trabajo', go: 'Que se adelanten por turnos', stop: 'Parar los turnos', works: (n) => `Fotos de ${n}`,
  you: '¿Y tú?', youLine: '¿Haces fotos? Ponte en esta fila.', youGo: 'Unirme como fotógrafo',
  need: 'Necesito un fotógrafo para', kind: { '': 'un evento', wedding: 'una boda', portrait: 'retratos', fashion: 'moda', product: 'productos', commercial: 'una empresa' },
  where: (c) => (c ? `en ${c}` : 'en cualquier lugar de Ruanda'), when: (d) => (d ? `el ${d}` : 'cualquier día'),
  pickKind: '¿Para qué es?', pickCity: '¿Dónde es?', pickDay: '¿Cuándo es?', any: 'Cualquier día', saturday: 'Este sábado', nextSaturday: 'El próximo sábado', day: 'Otro día',
  show: 'Conocerlos', nobody: 'Nadie encaja aún',
  found: 'Fotógrafos', looking: 'Buscando...', search: 'Buscar por nombre', wipe: 'Borrar la búsqueda', filters: 'Filtros', saved: 'Guardados', grid: 'Personas', map: 'Mapa', clear: 'Borrar todo', close: 'Cerrar',
  budget: 'Tu presupuesto', budgets: { all: 'Cualquier presupuesto', budget: 'Hasta RWF 50.000', moderate: 'De RWF 50.000 a 150.000', premium: 'De RWF 150.000 a 300.000', luxury: 'Más de RWF 300.000' },
  rating: 'Valoración', ratings: (n) => (n ? `${n} estrellas o más` : 'Cualquier valoración'), order: 'Orden', orders: { turn: 'Todos por turnos', newest: 'Los más nuevos', most_jobs: 'Más eventos hechos', top_rated: 'Mejor valorados', price_asc: 'Precio más bajo', price_desc: 'Precio más alto' }, apply: 'Verlos',
  keep: (n) => `Guardar a ${n}`, unkeep: (n) => `Quitar a ${n} de guardados`, book: 'Reservar', bookWho: (n) => `Reservar a ${n}`, open: (n) => `${n}, ver perfil`, booked: 'Ocupado hoy', free: (d) => `Libre el ${d}`, verified: 'Verificado',
  jobs: (n) => (n === 1 ? '1 evento hecho' : `${n} eventos hechos`), rated: (r, n) => `Valorado ${r} de 5, ${n} reseñas`,
  more: 'Conocer a más personas', all: 'Todos, {juntos}.', allLine: 'El orden cambia cada día, así todos pasan al frente. Empuja las filas para conocer a los siguientes.', rest: 'Parar el movimiento', move: 'Dejar que se mueva', at: { events: 'Trabaja en eventos', studio: 'Trabaja en estudio', both: 'Eventos y estudio' }, noneSaved: 'Aún no has guardado a nadie', noneSavedLine: 'Toca el corazón de una tarjeta y te esperará aquí.',
  none: 'Nadie cumple todo eso', noneLine: 'Quita un deseo, o cuenta tu evento a todos y deja que te respondan.', broken: 'La lista no se cargó', brokenLine: 'Revisa tu conexión e inténtalo otra vez.', retry: 'Intentar otra vez',
  post: '¿Prefieres que {te} encuentren?', postLine: 'Describe tu evento una vez. Los fotógrafos libres te responden, y tú eliges.', postGo: 'Publicar mi evento',
  mapWords: { looking: 'Buscando a tu alrededor...', near: 'Fotógrafos cerca de', radius: 'Distancia', here: 'Volver a donde estás', close: 'Cerrar', you: 'Estás aquí', from: (price) => `desde ${price}`, ask: 'Precio a consultar', book: 'Reservar', profile: 'Ver perfil' },
  how: 'Del hola a las {fotos}.', notes: [
    { name: 'Conocer', text: 'Abre un perfil, mira el trabajo y lee qué incluye cada paquete.' },
    { name: 'Acordar', text: 'Elige un paquete y una fecha y envía la reserva. El fotógrafo la confirma.' },
    { name: 'Disfrutar', text: 'Una parte del pago espera hasta que recibas tus fotos.', go: 'Cómo funciona el pago' },
  ], start: 'Empezar una reserva',
};

export const FIND_WORDS = { en, fr, es };
export const useFindWords = () => FIND_WORDS[useLanguage((s) => s.language)];
