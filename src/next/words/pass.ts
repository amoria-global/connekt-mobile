import { useLanguage } from '@/store/language';

const en = {
  title: 'Choose your {seats}.', back: 'Back to the event', how: 'How many are coming?', less: 'One less', more: 'One more', only: 'Just me', of: (n: number) => (n === 1 ? '1 seat' : `${n} seats`),
  off: (d: number) => `From two people on, everybody pays ${d}% less.`, each: 'Everybody watches on their own phone, computer or TV.', one: (p: string) => `${p} for each person`, saved: (p: string) => `You save ${p} together`, total: 'Total',
  name: 'Your name', mail: 'Your email', mailWhy: 'We send your pass there. Paid before? Write the same email and you go straight to your seat.', pay: (p: string) => `Pay ${p}`, going: 'One moment', safe: 'Mobile Money, Visa or Mastercard. You see everything again before you confirm.',
  needName: 'Please write your name.', badMail: 'That does not look like an email address.', fail: 'That did not work. Please try again in a moment.', offline: 'We could not reach the server. Check your connection and try again.',
  expired: 'Your session ended. Write your name and email and carry on as a guest.', whoGroup: 'For a group we need your name and email. The code for your people goes there.', codeGone: 'This invitation code does not work any more. You can still take a pass here.',
  taken: { title: 'Somebody is in your {seat}', line: 'Your pass is being used on another device. About a minute after that one stops, your seat is free again.', retry: 'Try again', still: 'It is still being used there.', close: 'Close' },
  code: { title: 'Your payment {arrived}', line: 'Only the code for your group is not ready yet. Ask for it again in a moment.', go: 'Get my code', ref: 'Your payment', still: 'Not ready yet. Try again shortly, or write to us with the number below.' },
  payTitle: (t: string) => `A seat for ${t}`, group: (n: number) => (n === 1 ? '1 person' : `${n} people`),
  door: { title: 'Your {code}, please.', line: 'This one is free. The host gives a code to everybody who is invited.', label: 'The code from your host', go: 'Go in', bad: 'This code does not open the door. Check it letter by letter, or ask the host again.', lost: 'I have no code' },
  find: { title: 'Where are you {going}?', line: 'Paste the link you were sent, or write the name of the event.', label: 'Link or name of the event', go: 'Take me there', none: 'We know no event like that. Check the link, or look at all events.', all: 'All events', live: 'Live now' }, terms: 'By going in you accept our', termsA: 'terms', and: 'and', termsB: 'privacy policy',
};
type Copy = typeof en;
const fr: Copy = {
  title: 'Choisissez vos {places}.', back: 'Retour à l’événement', how: 'Combien venez-vous ?', less: 'Une de moins', more: 'Une de plus', only: 'Juste moi', of: (n) => (n === 1 ? '1 place' : `${n} places`),
  off: (d) => `Dès deux personnes, chacun paie ${d} % de moins.`, each: 'Chacun regarde sur son téléphone, son ordinateur ou sa télé.', one: (p) => `${p} par personne`, saved: (p) => `Ensemble, vous économisez ${p}`, total: 'Total',
  name: 'Votre nom', mail: 'Votre e-mail', mailWhy: 'Nous y envoyons votre pass. Déjà payé ? Écrivez le même e-mail et vous allez droit à votre place.', pay: (p) => `Payer ${p}`, going: 'Un instant', safe: 'Mobile Money, Visa ou Mastercard. Vous revoyez tout avant de confirmer.',
  needName: 'Écrivez votre nom.', badMail: 'Cette adresse ne semble pas correcte.', fail: 'Cela n’a pas marché. Réessayez dans un instant.', offline: 'Le serveur ne répond pas. Vérifiez votre connexion et réessayez.',
  expired: 'Votre session est terminée. Écrivez votre nom et votre e-mail et continuez en invité.', whoGroup: 'Pour un groupe, il nous faut votre nom et votre e-mail. Le code de vos proches y arrive.', codeGone: 'Ce code d’invitation ne marche plus. Vous pouvez quand même prendre un pass ici.',
  taken: { title: 'Quelqu’un est à {votre place}', line: 'Votre pass sert sur un autre appareil. Environ une minute après son arrêt, votre place est de nouveau libre.', retry: 'Réessayer', still: 'Il sert encore là-bas.', close: 'Fermer' },
  code: { title: 'Votre paiement est {arrivé}', line: 'Seul le code de votre groupe n’est pas encore prêt. Redemandez-le dans un instant.', go: 'Obtenir mon code', ref: 'Votre paiement', still: 'Pas encore prêt. Réessayez bientôt, ou écrivez-nous avec le numéro ci-dessous.' },
  payTitle: (t) => `Une place pour ${t}`, group: (n) => (n === 1 ? '1 personne' : `${n} personnes`),
  door: { title: 'Votre {code}, s’il vous plaît.', line: 'Celui-ci est gratuit. L’organisateur donne un code à chaque invité.', label: 'Le code de l’organisateur', go: 'Entrer', bad: 'Ce code n’ouvre pas la porte. Vérifiez chaque lettre, ou redemandez-le.', lost: 'Je n’ai pas de code' },
  find: { title: 'Où {allez-vous} ?', line: 'Collez le lien reçu, ou écrivez le nom de l’événement.', label: 'Lien ou nom de l’événement', go: 'M’y emmener', none: 'Nous ne connaissons pas cet événement. Vérifiez le lien, ou regardez tous les événements.', all: 'Tous les événements', live: 'En direct' }, terms: 'En entrant, vous acceptez nos', termsA: 'conditions', and: 'et notre', termsB: 'politique de confidentialité',
};
const es: Copy = {
  title: 'Elige tus {asientos}.', back: 'Volver al evento', how: '¿Cuántos venís?', less: 'Uno menos', more: 'Uno más', only: 'Solo yo', of: (n) => (n === 1 ? '1 asiento' : `${n} asientos`),
  off: (d) => `Desde dos personas, cada una paga un ${d} % menos.`, each: 'Cada uno lo ve en su móvil, ordenador o tele.', one: (p) => `${p} por persona`, saved: (p) => `Juntos ahorráis ${p}`, total: 'Total',
  name: 'Tu nombre', mail: 'Tu correo', mailWhy: 'Ahí enviamos tu pase. ¿Ya pagaste? Escribe el mismo correo y vas directo a tu asiento.', pay: (p) => `Pagar ${p}`, going: 'Un momento', safe: 'Mobile Money, Visa o Mastercard. Lo ves todo otra vez antes de confirmar.',
  needName: 'Escribe tu nombre.', badMail: 'Eso no parece un correo.', fail: 'No funcionó. Inténtalo en un momento.', offline: 'El servidor no responde. Revisa tu conexión e inténtalo otra vez.',
  expired: 'Tu sesión terminó. Escribe tu nombre y tu correo y sigue como invitado.', whoGroup: 'Para un grupo necesitamos tu nombre y tu correo. Ahí llega el código para los tuyos.', codeGone: 'Este código de invitación ya no funciona. Aun así puedes tomar un pase aquí.',
  taken: { title: 'Hay alguien en {tu asiento}', line: 'Tu pase se está usando en otro dispositivo. Más o menos un minuto después de que pare, tu asiento queda libre.', retry: 'Intentar otra vez', still: 'Allí todavía se está usando.', close: 'Cerrar' },
  code: { title: 'Tu pago {llegó}', line: 'Solo falta el código de tu grupo. Pídelo otra vez en un momento.', go: 'Obtener mi código', ref: 'Tu pago', still: 'Aún no está listo. Prueba en un rato o escríbenos con el número de abajo.' },
  payTitle: (t) => `Un asiento para ${t}`, group: (n) => (n === 1 ? '1 persona' : `${n} personas`),
  door: { title: 'Tu {código}, por favor.', line: 'Este es gratis. El anfitrión da un código a cada invitado.', label: 'El código de tu anfitrión', go: 'Entrar', bad: 'Este código no abre la puerta. Revísalo letra por letra o pídelo otra vez.', lost: 'No tengo código' },
  find: { title: '¿Adónde {vas}?', line: 'Pega el enlace que te enviaron o escribe el nombre del evento.', label: 'Enlace o nombre del evento', go: 'Llévame', none: 'No conocemos ese evento. Revisa el enlace o mira todos los eventos.', all: 'Todos los eventos', live: 'En directo' }, terms: 'Al entrar aceptas nuestros', termsA: 'términos', and: 'y la', termsB: 'política de privacidad',
};
const ALL = { en, fr, es };
export const usePassWords = () => ALL[useLanguage((s) => s.language)];
