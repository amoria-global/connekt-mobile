import { useLanguage } from '@/store/language';

const en = {
  hello: 'Good to see {you}', line: 'Your photos, events and messages are waiting.', find: 'Find my photos', findLine: 'With a selfie, without an account',
  mail: 'Email or phone number', wrongMail: 'Write an email address or a phone number.', on: 'Go on', around: 'Look around first', fresh: 'New here? Join',
  key: 'Your {password}', other: 'Somebody else', password: 'Password', noPassword: 'Write your password.', show: 'Show the password', hide: 'Hide the password', enter: 'Log in', forgot: 'I forgot my password', team: 'Team member? Get a code by email',
  post: 'Sign in to post your event', postLine: 'It opens as soon as you are in.', cancel: 'Not now',
  look: 'Look {around}', lookLine: 'You need no account for any of this.', live: 'Events and live shows', liveLine: 'Watch, join with a code, or post your own.', clips: 'Photos and clips', clipsLine: 'The best of what photographers share.',
  help: 'Help', language: 'Language', back: 'Back', close: 'Close',
};
export type DoorWords = typeof en;
const fr: DoorWords = {
  hello: 'Heureux de vous {revoir}', line: 'Vos photos, événements et messages vous attendent.', find: 'Trouver mes photos', findLine: 'Avec un selfie, sans compte',
  mail: 'E-mail ou téléphone', wrongMail: 'Écrivez une adresse e-mail ou un numéro de téléphone.', on: 'Suite', around: 'Regarder d’abord', fresh: 'Nouveau ? Rejoindre',
  key: 'Votre {mot de passe}', other: 'Quelqu’un d’autre', password: 'Mot de passe', noPassword: 'Écrivez votre mot de passe.', show: 'Montrer le mot de passe', hide: 'Cacher le mot de passe', enter: 'Se connecter', forgot: 'Mot de passe oublié', team: 'Membre d’une équipe ? Un code par e-mail',
  post: 'Connectez-vous pour publier votre événement', postLine: 'Il s’ouvre dès que vous êtes entré.', cancel: 'Pas maintenant',
  look: 'Regarder {autour}', lookLine: 'Rien de tout cela ne demande un compte.', live: 'Événements et directs', liveLine: 'Regardez, entrez avec un code ou publiez le vôtre.', clips: 'Photos et clips', clipsLine: 'Le meilleur de ce que les photographes partagent.',
  help: 'Aide', language: 'Langue', back: 'Retour', close: 'Fermer',
};
const es: DoorWords = {
  hello: 'Qué bueno {verte}', line: 'Tus fotos, eventos y mensajes te esperan.', find: 'Encontrar mis fotos', findLine: 'Con un selfi, sin cuenta',
  mail: 'Correo o teléfono', wrongMail: 'Escribe un correo o un número de teléfono.', on: 'Seguir', around: 'Mirar primero', fresh: '¿Primera vez? Únete',
  key: 'Tu {contraseña}', other: 'Otra persona', password: 'Contraseña', noPassword: 'Escribe tu contraseña.', show: 'Mostrar la contraseña', hide: 'Ocultar la contraseña', enter: 'Entrar', forgot: 'Olvidé mi contraseña', team: '¿Eres de un equipo? Un código por correo',
  post: 'Entra para publicar tu evento', postLine: 'Se abre en cuanto estés dentro.', cancel: 'Ahora no',
  look: 'Mirar {alrededor}', lookLine: 'Nada de esto necesita una cuenta.', live: 'Eventos y directos', liveLine: 'Mira, entra con un código o publica el tuyo.', clips: 'Fotos y clips', clipsLine: 'Lo mejor de lo que comparten los fotógrafos.',
  help: 'Ayuda', language: 'Idioma', back: 'Volver', close: 'Cerrar',
};
export const DOOR_WORDS = { en, fr, es };
export const useDoorWords = (): DoorWords => DOOR_WORDS[useLanguage((s) => s.language) as keyof typeof DOOR_WORDS] ?? en;

/** A title says itself which word is written by hand (`*name*`); where none does, the last word is. */
export const penned = (title: string) => (title.includes('*') ? title.replace(/\*([^*]+)\*/g, '{$1}') : title.replace(/([^\s?!.]{4,})(\s*[?!.]?)$/, '{$1}$2'));
