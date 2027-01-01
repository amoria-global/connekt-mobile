import { useLanguage } from '@/store/language';

const en = {
  title: 'Front row, from {anywhere}.', line: 'Weddings, concerts and celebrations in Rwanda, live on your phone, computer or TV.',
  empty: 'The next show will light up {here}.', emptyLine: 'Nothing is planned right now. What was on is further down, with its photos.',
  watch: 'Watch now', see: 'See this event', photos: 'Find my photos', remind: 'Remind me', reminded: 'We will remind you', watching: (n: string) => `${n} watching`,
  state: { LIVE: 'Live now', UPCOMING: 'Coming up', ENDED: 'Ended', CANCELLED: 'Cancelled' }, soon: 'Starting soon',
  bring: (t: string) => `Put ${t} on the big screen`, move: 'Let the screen change by itself', rest: 'Hold this picture',
  units: { d: ['day', 'days'], h: ['hour', 'hours'], m: ['min', 'min'], s: ['sec', 'sec'] } as Record<'d' | 'h' | 'm' | 's', [string, string]>, startsIn: 'Starts in',
  tabs: { all: 'Everything', live: 'Live now', next: 'Coming up', past: 'Past', kept: 'Saved' }, status: 'Which events',
  search: 'Search by name, place or host', wipe: 'Clear the search', kind: 'Any kind', place: 'Anywhere', whenLabel: 'When', kindLabel: 'Kind of event', placeLabel: 'Place',
  when: { all: 'Any day', today: 'Today', tomorrow: 'Tomorrow', 'this-week': 'This week', 'this-month': 'This month', 'next-month': 'Next month' } as Record<string, string>,
  kindName: (k: string) => k, found: (n: number) => (n === 1 ? '1 event' : `${n} events`), looking: 'Looking for events', clear: 'Clear everything',
  onNow: 'On {right now}', next: 'Coming {up}', past: 'Missed it? {See it}.', pastLine: 'These are over, but their photos are still here. One selfie finds the ones you are in.', kept: 'What you {saved}',
  free: 'Free', closed: 'Not available where you are', from: 'Hosted by', dateOpen: 'Date to be announced', keep: (t: string) => `Save ${t}`, unkeep: (t: string) => `Remove ${t} from saved`, more: (n: number) => `Show ${n} more`,
  none: 'Nothing fits that yet', noneLine: 'Take one wish away, or look at everything.', noneLive: 'Nobody is on air right now', noneLiveLine: (t: string) => `Next on the big screen: ${t}.`, noneKept: 'Nothing saved yet', noneKeptLine: 'Touch the bookmark on an event and it waits for you here, on this device.',
  broken: 'The events did not load', brokenLine: 'Check your connection and try again.', retry: 'Try again',
  yours: 'Now put {yours} up there.', yoursLine: 'Type a name and see it on the big screen. Then find somebody to film it and stream it to everyone who cannot come.', yoursHint: 'For example Aline & Eric', yoursLabel: 'The name of your event', yoursGo: 'Plan my event', yoursTry: 'Your Event Here',
  how: 'Your seat in three {steps}.', notes: [
    { name: 'Pick an event', text: 'You see the price in your own currency first. Some free ones ask for a code from the host.' },
    { name: 'Pay your way', text: 'Mobile Money or card, without an account. One pass can also be for the whole family.' },
    { name: 'Take your seat', text: 'Watch on the phone in your hand or send the picture to the TV, and send wishes and gifts to the stage.' },
  ],
  ask: { title: 'We will {remind} you', line: (t: string) => `One email about 15 minutes before ${t} begins. Nothing else.`, email: 'Your email', bad: 'That does not look like an email address.', go: 'Remind me', busy: 'One moment', off: 'The reminder is off.', on: 'Done. We will tell you before it starts.', onMail: (m: string) => `Done. We will write to ${m} before it starts.`, fail: 'That did not work. Please try again.', close: 'Close' },
};
type Copy = typeof en;
const kindsFr: Record<string, string> = { Wedding: 'Mariage', Concert: 'Concert', Birthday: 'Anniversaire', Conference: 'Conférence', Graduation: 'Remise de diplôme', Festival: 'Festival', Sports: 'Sport', Party: 'Fête' };
const kindsEs: Record<string, string> = { Wedding: 'Boda', Concert: 'Concierto', Birthday: 'Cumpleaños', Conference: 'Conferencia', Graduation: 'Graduación', Festival: 'Festival', Sports: 'Deporte', Party: 'Fiesta' };

const fr: Copy = {
  title: 'Au premier rang, de {partout}.', line: 'Mariages, concerts et fêtes au Rwanda, en direct sur votre téléphone, ordinateur ou télé.',
  empty: 'Le prochain spectacle s’allumera {ici}.', emptyLine: 'Rien n’est prévu pour le moment. Les événements passés sont plus bas, avec leurs photos.',
  watch: 'Regarder', see: 'Voir l’événement', photos: 'Trouver mes photos', remind: 'Me prévenir', reminded: 'Vous serez prévenu', watching: (n) => `${n} regardent`,
  state: { LIVE: 'En direct', UPCOMING: 'À venir', ENDED: 'Terminé', CANCELLED: 'Annulé' }, soon: 'Ça commence bientôt',
  bring: (t) => `Mettre ${t} sur le grand écran`, move: 'Laisser l’écran changer tout seul', rest: 'Garder cette image',
  units: { d: ['jour', 'jours'], h: ['heure', 'heures'], m: ['min', 'min'], s: ['s', 's'] }, startsIn: 'Commence dans',
  tabs: { all: 'Tout', live: 'En direct', next: 'À venir', past: 'Passés', kept: 'Enregistrés' }, status: 'Quels événements',
  search: 'Nom, lieu ou organisateur', wipe: 'Effacer la recherche', kind: 'Tous les genres', place: 'Partout', whenLabel: 'Quand', kindLabel: 'Genre d’événement', placeLabel: 'Lieu',
  when: { all: 'Tous les jours', today: 'Aujourd’hui', tomorrow: 'Demain', 'this-week': 'Cette semaine', 'this-month': 'Ce mois-ci', 'next-month': 'Le mois prochain' },
  kindName: (k) => kindsFr[k] ?? k, found: (n) => (n === 1 ? '1 événement' : `${n} événements`), looking: 'Recherche des événements', clear: 'Tout effacer',
  onNow: 'En ce {moment}', next: 'À {venir}', past: 'Manqué ? {Revoyez-le}.', pastLine: 'C’est fini, mais les photos sont encore là. Un selfie retrouve celles où vous êtes.', kept: 'Vos {favoris}',
  free: 'Gratuit', closed: 'Indisponible là où vous êtes', from: 'Organisé par', dateOpen: 'Date à venir', keep: (t) => `Enregistrer ${t}`, unkeep: (t) => `Retirer ${t} des enregistrés`, more: (n) => `En voir ${n} de plus`,
  none: 'Rien ne correspond encore', noneLine: 'Retirez un critère, ou regardez tout.', noneLive: 'Personne n’est à l’antenne', noneLiveLine: (t) => `Bientôt sur le grand écran : ${t}.`, noneKept: 'Rien d’enregistré', noneKeptLine: 'Touchez le signet d’un événement et il vous attend ici, sur cet appareil.',
  broken: 'Les événements n’ont pas chargé', brokenLine: 'Vérifiez votre connexion et réessayez.', retry: 'Réessayer',
  yours: 'Et si c’était {le vôtre} ?', yoursLine: 'Écrivez un nom et voyez-le sur le grand écran. Puis trouvez quelqu’un pour le filmer et le diffuser à tous ceux qui ne peuvent pas venir.', yoursHint: 'Par exemple Aline & Eric', yoursLabel: 'Le nom de votre événement', yoursGo: 'Préparer mon événement', yoursTry: 'Votre Événement Ici',
  how: 'Votre place en trois {étapes}.', notes: [
    { name: 'Choisir', text: 'Vous voyez d’abord le prix dans votre monnaie. Certains gratuits demandent un code de l’organisateur.' },
    { name: 'Payer à votre façon', text: 'Mobile Money ou carte, sans compte. Un seul pass peut servir à toute la famille.' },
    { name: 'Prendre place', text: 'Regardez sur votre téléphone ou envoyez l’image à la télé, et envoyez des vœux et des cadeaux sur scène.' },
  ],
  ask: { title: 'On vous {prévient}', line: (t) => `Un e-mail environ 15 minutes avant le début de ${t}. Rien d’autre.`, email: 'Votre e-mail', bad: 'Cette adresse ne semble pas correcte.', go: 'Me prévenir', busy: 'Un instant', off: 'Le rappel est désactivé.', on: 'C’est noté. Nous vous préviendrons avant le début.', onMail: (m) => `C’est noté. Nous écrirons à ${m} avant le début.`, fail: 'Cela n’a pas marché. Réessayez.', close: 'Fermer' },
};
const es: Copy = {
  title: 'En primera fila, desde {cualquier lugar}.', line: 'Bodas, conciertos y celebraciones de Ruanda, en directo en tu móvil, ordenador o tele.',
  empty: 'El próximo espectáculo se encenderá {aquí}.', emptyLine: 'Ahora no hay nada previsto. Lo que ya pasó está más abajo, con sus fotos.',
  watch: 'Ver ahora', see: 'Ver el evento', photos: 'Buscar mis fotos', remind: 'Avísame', reminded: 'Te avisaremos', watching: (n) => `${n} mirando`,
  state: { LIVE: 'En directo', UPCOMING: 'Próximamente', ENDED: 'Terminado', CANCELLED: 'Cancelado' }, soon: 'Empieza pronto',
  bring: (t) => `Poner ${t} en la gran pantalla`, move: 'Dejar que la pantalla cambie sola', rest: 'Mantener esta imagen',
  units: { d: ['día', 'días'], h: ['hora', 'horas'], m: ['min', 'min'], s: ['s', 's'] }, startsIn: 'Empieza en',
  tabs: { all: 'Todo', live: 'En directo', next: 'Próximos', past: 'Pasados', kept: 'Guardados' }, status: 'Qué eventos',
  search: 'Nombre, lugar o anfitrión', wipe: 'Borrar la búsqueda', kind: 'Cualquier tipo', place: 'En todas partes', whenLabel: 'Cuándo', kindLabel: 'Tipo de evento', placeLabel: 'Lugar',
  when: { all: 'Cualquier día', today: 'Hoy', tomorrow: 'Mañana', 'this-week': 'Esta semana', 'this-month': 'Este mes', 'next-month': 'El mes que viene' },
  kindName: (k) => kindsEs[k] ?? k, found: (n) => (n === 1 ? '1 evento' : `${n} eventos`), looking: 'Buscando eventos', clear: 'Borrar todo',
  onNow: 'Ahora {mismo}', next: 'Lo que {viene}', past: '¿Te lo perdiste? {Míralo}.', pastLine: 'Ya terminaron, pero sus fotos siguen aquí. Un selfie encuentra las tuyas.', kept: 'Lo que {guardaste}',
  free: 'Gratis', closed: 'No disponible donde estás', from: 'Organiza', dateOpen: 'Fecha por anunciar', keep: (t) => `Guardar ${t}`, unkeep: (t) => `Quitar ${t} de guardados`, more: (n) => `Ver ${n} más`,
  none: 'Nada encaja todavía', noneLine: 'Quita un deseo o míralo todo.', noneLive: 'Ahora no hay nadie en directo', noneLiveLine: (t) => `Lo próximo en la gran pantalla: ${t}.`, noneKept: 'Aún no guardaste nada', noneKeptLine: 'Toca el marcador de un evento y te espera aquí, en este dispositivo.',
  broken: 'Los eventos no se cargaron', brokenLine: 'Revisa tu conexión e inténtalo otra vez.', retry: 'Intentar otra vez',
  yours: 'Ahora pon {el tuyo} ahí.', yoursLine: 'Escribe un nombre y míralo en la gran pantalla. Luego busca a alguien que lo grabe y lo emita para quienes no pueden venir.', yoursHint: 'Por ejemplo Aline & Eric', yoursLabel: 'El nombre de tu evento', yoursGo: 'Preparar mi evento', yoursTry: 'Tu Evento Aquí',
  how: 'Tu asiento en tres {pasos}.', notes: [
    { name: 'Elige', text: 'Primero ves el precio en tu moneda. Algunos gratuitos piden un código del anfitrión.' },
    { name: 'Paga a tu manera', text: 'Mobile Money o tarjeta, sin cuenta. Un pase también puede ser para toda la familia.' },
    { name: 'Toma asiento', text: 'Míralo en el móvil o envía la imagen a la tele, y manda deseos y regalos al escenario.' },
  ],
  ask: { title: 'Te {avisaremos}', line: (t) => `Un correo unos 15 minutos antes de que empiece ${t}. Nada más.`, email: 'Tu correo', bad: 'Eso no parece un correo.', go: 'Avísame', busy: 'Un momento', off: 'El aviso está apagado.', on: 'Listo. Te avisaremos antes de empezar.', onMail: (m) => `Listo. Escribiremos a ${m} antes de empezar.`, fail: 'No funcionó. Inténtalo otra vez.', close: 'Cerrar' },
};
const ALL = { en, fr, es };
export const useHallWords = () => ALL[useLanguage((s) => s.language)];
