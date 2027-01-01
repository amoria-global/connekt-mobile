import type { WallKind } from '@/theme/walls';

type Four = [string, string, string, string];
const en = {
  back: 'Welcome *back*', who: 'What *brings* you here?', whoLine: 'Take the one that fits. You choose it once.',
  roles: { Photographer: ['I take photos', 'Show your work, get booked and be paid.'], Client: ['I want photos', 'Book photographers, buy your photos and watch events live.'], Coordinator: ['I organize events', 'Plan events, sell tickets and lead your team.'] } as Record<string, [string, string]>,
  name: ['What is your *name*?', { Client: 'It goes under your strip.', Coordinator: 'It goes on your pass.', Photographer: 'It goes under your first print.' }] as [string, Record<string, string>],
  reach: ['Where do we *reach* you?', 'A code comes to your email in a moment.'] as [string, string], key: ['A password only *you* know', 'The picture gets sharper as your password gets stronger.'] as [string, string], step: (n: number, of: number) => `Question ${n} of ${of}`,
  say: { Client: ['Ready?', 'Do not blink', 'Stay sharp', 'Smile!'], Coordinator: ['Who runs it?', 'Stay close', 'Keys, please', 'Doors open'], Photographer: ['Fresh paper', 'Into the light', 'Find the focus', 'There you are'] } as Record<string, Four>,
  almost: 'Almost there', sayKey: 'Back in a minute', sayFace: 'Is it you?', sayBack: 'Good to see you', code: 'Type your *code*', spam: 'Nothing there? Look in the spam folder too.',
  on: { booth: 'Connekyt booth', crew: 'Crew', all: 'All areas', role: 'Organizer', you: 'Your name' },
  taken: 'This email has an account already.', takenGo: 'Log in with it', rules: ['8 characters', 'a letter', 'a number', 'a sign like @ or !', '12 characters, or small and capital letters'], close: 'Close', byHand: 'or fill it in', seen: 'Name for clients (if you like)', seenNote: 'Leave it empty and clients see your own name.',
};
export type StageWords = typeof en;
const fr: StageWords = {
  back: 'Content de vous *revoir*', who: 'Qu’est-ce qui vous *amène*\u00a0?', whoLine: 'Prenez celui qui vous va. On ne choisit qu’une fois.',
  roles: { Photographer: ['Je prends des photos', 'Montrez votre travail, soyez réservé et payé.'], Client: ['Je veux des photos', 'Réservez un photographe, achetez vos photos et suivez les événements en direct.'], Coordinator: ['J’organise des événements', 'Préparez des événements, vendez des billets et menez votre équipe.'] },
  name: ['Quel est votre *nom*\u00a0?', { Client: 'Il va sous votre bande de photos.', Coordinator: 'Il va sur votre badge.', Photographer: 'Il va sous votre premier tirage.' }],
  reach: ['Où vous *joindre*\u00a0?', 'Un code arrive bientôt par e-mail.'], key: ['Un mot de passe rien qu’à *vous*', 'La photo devient nette quand votre mot de passe devient solide.'], step: (n, of) => `Question ${n} sur ${of}`,
  say: { Client: ['Prêt\u00a0?', 'Ne bougez plus', 'Restez net', 'Souriez\u00a0!'], Coordinator: ['Qui dirige\u00a0?', 'Restez proche', 'Les clés, merci', 'On ouvre'], Photographer: ['Papier neuf', 'À la lumière', 'Faites le point', 'Vous voilà'] },
  almost: 'Vous y êtes presque', sayKey: 'De retour bientôt', sayFace: 'C’est vous\u00a0?', sayBack: 'Quel plaisir', code: 'Tapez votre *code*', spam: 'Rien reçu ? Regardez aussi dans les indésirables.',
  on: { booth: 'Cabine Connekyt', crew: 'Équipe', all: 'Accès partout', role: 'Organisation', you: 'Votre nom' },
  taken: 'Cet e-mail a déjà un compte.', takenGo: 'Se connecter avec', rules: ['8 caractères', 'une lettre', 'un chiffre', 'un signe comme @ ou\u00a0!', '12 caractères, ou minuscules et majuscules'], close: 'Fermer', byHand: 'ou remplissez', seen: 'Nom pour les clients (si vous voulez)', seenNote: 'Laissez vide et les clients voient votre propre nom.',
};
const es: StageWords = {
  back: 'Qué bueno *verte*', who: '¿Qué te *trae* aquí?', whoLine: 'Toma lo que te va. Se elige una sola vez.',
  roles: { Photographer: ['Hago fotos', 'Muestra tu trabajo, recibe reservas y cobra.'], Client: ['Quiero fotos', 'Reserva fotógrafos, compra tus fotos y mira eventos en directo.'], Coordinator: ['Organizo eventos', 'Prepara eventos, vende entradas y dirige tu equipo.'] },
  name: ['¿Cómo te *llamas*?', { Client: 'Va debajo de tu tira de fotos.', Coordinator: 'Va en tu pase.', Photographer: 'Va debajo de tu primera copia.' }],
  reach: ['¿Dónde te *encontramos*?', 'En un momento llega un código a tu correo.'], key: ['Una contraseña solo *tuya*', 'La foto se enfoca cuando tu contraseña se hace fuerte.'], step: (n, of) => `Pregunta ${n} de ${of}`,
  say: { Client: ['¿Listo?', 'No parpadees', 'Bien enfocado', '¡Sonríe!'], Coordinator: ['¿Quién manda?', 'Siempre cerca', 'Las llaves', 'Puertas abiertas'], Photographer: ['Papel nuevo', 'Hacia la luz', 'Busca el foco', 'Ahí estás'] },
  almost: 'Ya casi está', sayKey: 'Vuelvo enseguida', sayFace: '¿Eres tú?', sayBack: 'Qué alegría', code: 'Escribe tu *código*', spam: '¿No llegó? Mira también en spam.',
  on: { booth: 'Cabina Connekyt', crew: 'Equipo', all: 'Todas las zonas', role: 'Organización', you: 'Tu nombre' },
  taken: 'Este correo ya tiene una cuenta.', takenGo: 'Entrar con él', rules: ['8 caracteres', 'una letra', 'un número', 'un signo como @ o !', '12 caracteres, o minúsculas y mayúsculas'], close: 'Cerrar', byHand: 'o escríbelo', seen: 'Nombre para clientes (si quieres)', seenNote: 'Déjalo vacío y los clientes ven tu propio nombre.',
};
export const STAGE_WORDS: Record<string, StageWords> = { en, fr, es };
export const stageWords = (language: string): StageWords => STAGE_WORDS[language] ?? en;
/** Which of the things on the wire belongs to an account. */
export const kindOf = (role?: string | null): WallKind => { const r = (role ?? '').toLowerCase(); return r.includes('coordinator') ? 'Coordinator' : r === 'photographer' ? 'Photographer' : r === 'client' || r === 'user' ? 'Client' : 'face'; };
