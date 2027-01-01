import { useLanguage } from '@/store/language';
import type { ActKey, GroupKey, RoomKey } from './rooms';

const en = {
  close: 'Close', again: 'Try again', cancel: 'Cancel', menu: 'Main rooms',
  acts: { findMe: 'Find me', addPhotos: 'Add photos', goLive: 'Go live' } as Record<ActKey, string>,
  groups: { work: 'Your {work}', plan: 'See and {plan}', kept: 'Kept for {you}', money: 'Your {money}', account: 'Your {account}', help: 'A helping {hand}' } as Record<GroupKey, string>,
  rooms: {
    home: 'Home', studio: 'Studio', photos: 'Photos', events: 'Events', bookings: 'Bookings', money: 'Money', wallet: 'Wallet', letters: 'Messages', you: 'You',
    requests: 'Requests', calendar: 'Calendar', clients: 'Clients', packages: 'Packages', availability: 'Working hours', area: 'Where you work', sell: 'Sell moments', team: 'Collaborate', invite: 'Invite and earn', figures: 'Figures', hosted: 'My hosted events', streams: 'Past streams',
    photographers: 'Find a photographer', post: 'Post my event', map: 'Photographers near me', whatsOn: 'What is on', books: 'Photobooks', explore: 'Explore', find: 'Find my photos',
    payments: 'Payments', transactions: 'Transactions', movements: 'Every movement', payroll: 'Payroll report', accounts: 'Money accounts', withdraw: 'Withdraw', donate: 'Donate',
    profile: 'Profile', news: 'News', settings: 'Preferences', identity: 'Identity check', lock: 'Second lock', tv: 'Watch on a TV', tvs: 'My TVs', blocked: 'Blocked people', leave: 'Delete my account',
    helpCenter: 'Help', contact: 'Write to us', feedback: 'Tell us what you think', about: 'About Connekyt', terms: 'Terms', privacy: 'Privacy', trust: 'Trust and safety', program: 'Referral program',
  } as Record<RoomKey, string>,
  count: { news: (n: number) => `${n} new`, letters: (n: number) => `${n} unread`, requests: (n: number) => `${n} to answer` },
  you: { roles: { Client: 'Client', Coordinator: 'Event organizer', Photographer: 'Photographer', Viewer: 'Guest' } as Record<string, string>, checked: 'Checked', see: 'Open my profile', day: 'By day', night: 'By night', like: 'Like my phone', look: 'Light or dark', tongue: 'Language', money: 'Show money in', out: 'Log out', outTitle: 'Log {out}?', outLine: 'Your photos and events stay. You need your password or a code to come back.', outYes: 'Log out', version: (v: string) => `Connekyt ${v}` },
  shared: { in: (n: string) => `You work in the studio of ${n}`, change: 'Change' },
  search: { title: 'What are you {looking} for?', hint: 'A page, an event, a client', none: (q: string) => `Nothing for ${q}`, noneLine: 'Try another word.', wait: 'Looking', bad: 'Your events and clients cannot be searched right now. The pages can.', event: 'Event', client: 'Client', package: 'Package', yours: 'Yours', pages: 'Pages' },
};
export type ShellWords = typeof en;
const fr: ShellWords = {
  close: 'Fermer', again: 'Réessayer', cancel: 'Annuler', menu: 'Pièces principales',
  acts: { findMe: 'Me trouver', addPhotos: 'Ajouter', goLive: 'En direct' },
  groups: { work: 'Votre {travail}', plan: 'Voir et {organiser}', kept: 'Gardé pour {vous}', money: 'Votre {argent}', account: 'Votre {compte}', help: 'Un coup de {main}' },
  rooms: {
    home: 'Accueil', studio: 'Studio', photos: 'Photos', events: 'Agenda', bookings: 'Agenda', money: 'Argent', wallet: 'Portefeuille', letters: 'Messages', you: 'Vous',
    requests: 'Demandes', calendar: 'Calendrier', clients: 'Clients', packages: 'Forfaits', availability: 'Heures de travail', area: 'Où vous travaillez', sell: 'Vendre des moments', team: 'Collaborer', invite: 'Inviter et gagner', figures: 'Chiffres', hosted: 'Mes événements en direct', streams: 'Directs passés',
    photographers: 'Trouver un photographe', post: 'Publier mon événement', map: 'Photographes près de moi', whatsOn: 'À l’affiche', books: 'Livres photo', explore: 'Explorer', find: 'Trouver mes photos',
    payments: 'Paiements', transactions: 'Transactions', movements: 'Chaque mouvement', payroll: 'Rapport de paie', accounts: 'Comptes pour l’argent', withdraw: 'Retirer', donate: 'Faire un don',
    profile: 'Profil', news: 'Nouvelles', settings: 'Préférences', identity: 'Contrôle d’identité', lock: 'Second verrou', tv: 'Regarder à la télé', tvs: 'Mes télés', blocked: 'Personnes bloquées', leave: 'Supprimer mon compte',
    helpCenter: 'Aide', contact: 'Nous écrire', feedback: 'Votre avis', about: 'À propos de Connekyt', terms: 'Conditions', privacy: 'Confidentialité', trust: 'Confiance et sécurité', program: 'Programme de parrainage',
  },
  count: { news: (n) => `${n} nouvelles`, letters: (n) => `${n} non lus`, requests: (n) => `${n} à répondre` },
  you: { roles: { Client: 'Client', Coordinator: 'Organisateur', Photographer: 'Photographe', Viewer: 'Invité' }, checked: 'Vérifié', see: 'Ouvrir mon profil', day: 'De jour', night: 'De nuit', like: 'Comme mon téléphone', look: 'Clair ou sombre', tongue: 'Langue', money: 'Montrer l’argent en', out: 'Se déconnecter', outTitle: 'Se {déconnecter} ?', outLine: 'Vos photos et événements restent. Il faut votre mot de passe ou un code pour revenir.', outYes: 'Se déconnecter', version: (v) => `Connekyt ${v}` },
  shared: { in: (n) => `Vous travaillez dans le studio de ${n}`, change: 'Changer' },
  search: { title: 'Que {cherchez}-vous ?', hint: 'Une page, un événement, un client', none: (q) => `Rien pour ${q}`, noneLine: 'Essayez un autre mot.', wait: 'Un instant', bad: 'Impossible de chercher dans vos événements et clients en ce moment. Les pages, oui.', event: 'Événement', client: 'Client', package: 'Forfait', yours: 'À vous', pages: 'Pages' },
};
const es: ShellWords = {
  close: 'Cerrar', again: 'Intentar de nuevo', cancel: 'Cancelar', menu: 'Salas principales',
  acts: { findMe: 'Buscarme', addPhotos: 'Añadir fotos', goLive: 'En vivo' },
  groups: { work: 'Tu {trabajo}', plan: 'Ver y {planear}', kept: 'Guardado para {ti}', money: 'Tu {dinero}', account: 'Tu {cuenta}', help: 'Te echamos una {mano}' },
  rooms: {
    home: 'Inicio', studio: 'Estudio', photos: 'Fotos', events: 'Eventos', bookings: 'Reservas', money: 'Dinero', wallet: 'Cartera', letters: 'Mensajes', you: 'Tú',
    requests: 'Solicitudes', calendar: 'Calendario', clients: 'Clientes', packages: 'Paquetes', availability: 'Horario de trabajo', area: 'Dónde trabajas', sell: 'Vender momentos', team: 'Colaborar', invite: 'Invita y gana', figures: 'Cifras', hosted: 'Mis eventos en vivo', streams: 'Directos pasados',
    photographers: 'Encontrar un fotógrafo', post: 'Publicar mi evento', map: 'Fotógrafos cerca de mí', whatsOn: 'En cartel', books: 'Fotolibros', explore: 'Explorar', find: 'Encontrar mis fotos',
    payments: 'Pagos', transactions: 'Transacciones', movements: 'Cada movimiento', payroll: 'Informe de nómina', accounts: 'Cuentas para el dinero', withdraw: 'Retirar', donate: 'Donar',
    profile: 'Perfil', news: 'Novedades', settings: 'Preferencias', identity: 'Control de identidad', lock: 'Segundo candado', tv: 'Ver en la tele', tvs: 'Mis teles', blocked: 'Personas bloqueadas', leave: 'Borrar mi cuenta',
    helpCenter: 'Ayuda', contact: 'Escríbenos', feedback: 'Cuéntanos qué piensas', about: 'Sobre Connekyt', terms: 'Condiciones', privacy: 'Privacidad', trust: 'Confianza y seguridad', program: 'Programa de referidos',
  },
  count: { news: (n) => `${n} nuevas`, letters: (n) => `${n} sin leer`, requests: (n) => `${n} por responder` },
  you: { roles: { Client: 'Cliente', Coordinator: 'Organizador', Photographer: 'Fotógrafo', Viewer: 'Invitado' }, checked: 'Verificado', see: 'Abrir mi perfil', day: 'De día', night: 'De noche', like: 'Como mi teléfono', look: 'Claro u oscuro', tongue: 'Idioma', money: 'Mostrar el dinero en', out: 'Cerrar sesión', outTitle: '¿Cerrar {sesión}?', outLine: 'Tus fotos y eventos se quedan. Necesitas tu contraseña o un código para volver.', outYes: 'Cerrar sesión', version: (v) => `Connekyt ${v}` },
  shared: { in: (n) => `Trabajas en el estudio de ${n}`, change: 'Cambiar' },
  search: { title: '¿Qué {buscas}?', hint: 'Una página, un evento, un cliente', none: (q) => `Nada para ${q}`, noneLine: 'Prueba otra palabra.', wait: 'Un momento', bad: 'Ahora no se puede buscar en tus eventos y clientes. En las páginas, sí.', event: 'Evento', client: 'Cliente', package: 'Paquete', yours: 'Tuyo', pages: 'Páginas' },
};
export const SHELL_WORDS = { en, fr, es };
export const useShellWords = (): ShellWords => SHELL_WORDS[useLanguage((s) => s.language) as keyof typeof SHELL_WORDS] ?? en;
