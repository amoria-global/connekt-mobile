import { useLanguage } from '@/store/language';

/** The same sentences as the dashboard (app/look/deal). A word in braces is written by hand there; here `plain` takes the braces away. */

const en = {
  cancel: 'Cancel the booking', complain: 'Something went wrong', title: 'Cancel the {booking}?', keep: 'Keep the booking', yes: 'Yes, cancel it', busy: 'One moment',
  all: (sum: string) => `You get ${sum} back, everything you paid. We send it to the number that paid, within 3 working days.`,
  half: (sum: string) => `The event is less than 7 days away, so half goes back: ${sum}. We send it to the number that paid, within 3 working days. The other half goes to the photographer, who kept the day free.`,
  nothing: 'The event is less than 3 days away, so nothing goes back. What you paid goes to the photographer, who kept the day free.', free: 'Nothing has been paid yet, so nobody owes anything.',
  photographer: (sum: string) => `The client gets everything back: ${sum}. Cancelling often or late has effects on your account.`, after: 'This cannot be undone. The day is free again for others.',
  why: 'Why?', reasons: { DATE_CHANGED: 'The date has changed', FOUND_ANOTHER: 'I found somebody else', TOO_EXPENSIVE: 'It costs too much', EVENT_OFF: 'The event is not happening', ILLNESS: 'Somebody is ill', OTHER: 'Another reason' }, say: 'Do you want to add something?',
  wrong: 'What went {wrong}?', wrongLine: 'The other side has 5 days to answer. Then we decide, normally within 14 days. Until then the money that is still held stays where it is.', what: 'What is it about?',
  about: { NOBODY_CAME: 'Nobody came', CAME_LATE: 'They came late', PHOTOS_MISSING: 'Photos are missing', PHOTOS_BAD: 'The photos are not good', NOT_DELIVERED: 'Nothing was delivered', NOT_PAID: 'I was not paid', BEHAVIOUR: 'How somebody behaved', OTHER: 'Something else' },
  tell: 'Tell us what happened', tellHint: 'What was agreed, what happened, and what would put it right. Both of us read it.', send: 'Send', short: 'Write a little more, so we can help.', bad: 'It could not be saved. Nothing has changed. Try again.', unsure: 'We cannot see yet whether it arrived. Load the page again to check.', close: 'Close',
  case: { CANCEL: 'The booking is {cancelled}', COMPLAINT: 'A {complaint}' }, number: (n: string) => `Number ${n}`,
  back: (p: number) => (p >= 100 ? 'Everything that was paid goes back to the client.' : p > 0 ? `${p} percent of what was paid goes back to the client.` : 'Nothing goes back.'), coming: 'We are sending the money. It arrives on the number that paid.', settled: 'This is settled.', taken: 'It was taken back. Everything goes on as agreed.',
  waits: (d: string) => `The other side can answer until ${d}. Then we decide.`, answered: 'Both sides have been heard. We decide now.', yourTurn: (d: string) => `Answer by ${d}. Then we decide.`, theySay: 'They say', youSay: 'You say', answer: 'Your answer', decision: 'We decided', withdraw: 'Take the complaint back',
};
type Words = typeof en;
const fr: Words = {
  cancel: 'Annuler la réservation', complain: 'Quelque chose s’est mal passé', title: 'Annuler la {réservation} ?', keep: 'Garder la réservation', yes: 'Oui, l’annuler', busy: 'Un instant',
  all: (sum) => `Vous récupérez ${sum}, tout ce que vous avez payé. Nous l’envoyons au numéro qui a payé, dans les 3 jours ouvrables.`,
  half: (sum) => `L’événement a lieu dans moins de 7 jours : la moitié vous revient, ${sum}. Nous l’envoyons au numéro qui a payé, dans les 3 jours ouvrables. L’autre moitié va au photographe, qui a gardé la date libre.`,
  nothing: 'L’événement a lieu dans moins de 3 jours : rien n’est rendu. Ce que vous avez payé va au photographe, qui a gardé la date libre.', free: 'Rien n’a encore été payé, personne ne doit donc rien.',
  photographer: (sum) => `Le client récupère tout : ${sum}. Annuler souvent ou tard a des effets sur votre compte.`, after: 'C’est définitif. La date redevient libre pour d’autres.',
  why: 'Pourquoi ?', reasons: { DATE_CHANGED: 'La date a changé', FOUND_ANOTHER: 'J’ai trouvé quelqu’un d’autre', TOO_EXPENSIVE: 'C’est trop cher', EVENT_OFF: 'L’événement n’a pas lieu', ILLNESS: 'Quelqu’un est malade', OTHER: 'Une autre raison' }, say: 'Voulez-vous ajouter quelque chose ?',
  wrong: 'Qu’est-ce qui s’est {mal passé} ?', wrongLine: 'L’autre partie a 5 jours pour répondre. Nous décidons ensuite, normalement dans les 14 jours. D’ici là, l’argent encore gardé ne bouge pas.', what: 'De quoi s’agit-il ?',
  about: { NOBODY_CAME: 'Personne n’est venu', CAME_LATE: 'Arrivée en retard', PHOTOS_MISSING: 'Il manque des photos', PHOTOS_BAD: 'Les photos ne sont pas bonnes', NOT_DELIVERED: 'Rien n’a été livré', NOT_PAID: 'Je n’ai pas été payé', BEHAVIOUR: 'Le comportement de quelqu’un', OTHER: 'Autre chose' },
  tell: 'Racontez-nous ce qui s’est passé', tellHint: 'Ce qui était convenu, ce qui s’est passé et ce qui arrangerait les choses. Les deux parties le lisent.', send: 'Envoyer', short: 'Écrivez un peu plus, pour que nous puissions aider.', bad: 'Impossible d’enregistrer. Rien n’a changé. Réessayez.', unsure: 'Nous ne voyons pas encore si c’est arrivé. Rechargez la page pour vérifier.', close: 'Fermer',
  case: { CANCEL: 'La réservation est {annulée}', COMPLAINT: 'Une {réclamation}' }, number: (n) => `Numéro ${n}`,
  back: (p) => (p >= 100 ? 'Tout ce qui a été payé revient au client.' : p > 0 ? `${p} pour cent de ce qui a été payé revient au client.` : 'Rien n’est rendu.'), coming: 'Nous envoyons l’argent. Il arrive sur le numéro qui a payé.', settled: 'C’est réglé.', taken: 'Elle a été retirée. Tout continue comme convenu.',
  waits: (d) => `L’autre partie peut répondre jusqu’au ${d}. Nous décidons ensuite.`, answered: 'Les deux parties ont été entendues. Nous décidons maintenant.', yourTurn: (d) => `Répondez avant le ${d}. Nous décidons ensuite.`, theySay: 'L’autre partie dit', youSay: 'Vous dites', answer: 'Votre réponse', decision: 'Nous avons décidé', withdraw: 'Retirer la réclamation',
};
const es: Words = {
  cancel: 'Cancelar la reserva', complain: 'Algo salió mal', title: '¿Cancelar la {reserva}?', keep: 'Mantener la reserva', yes: 'Sí, cancelarla', busy: 'Un momento',
  all: (sum) => `Recuperas ${sum}, todo lo que pagaste. Lo enviamos al número que pagó, en 3 días laborables.`,
  half: (sum) => `Faltan menos de 7 días para el evento, así que se devuelve la mitad: ${sum}. La enviamos al número que pagó, en 3 días laborables. La otra mitad es para el fotógrafo, que guardó el día.`,
  nothing: 'Faltan menos de 3 días para el evento, así que no se devuelve nada. Lo que pagaste es para el fotógrafo, que guardó el día.', free: 'Todavía no se ha pagado nada, así que nadie debe nada.',
  photographer: (sum) => `El cliente recupera todo: ${sum}. Cancelar a menudo o tarde tiene efectos en tu cuenta.`, after: 'No se puede deshacer. El día vuelve a quedar libre para otros.',
  why: '¿Por qué?', reasons: { DATE_CHANGED: 'La fecha ha cambiado', FOUND_ANOTHER: 'Encontré a otra persona', TOO_EXPENSIVE: 'Cuesta demasiado', EVENT_OFF: 'El evento no se hace', ILLNESS: 'Alguien está enfermo', OTHER: 'Otra razón' }, say: '¿Quieres añadir algo?',
  wrong: '¿Qué salió {mal}?', wrongLine: 'La otra parte tiene 5 días para responder. Después decidimos, normalmente en 14 días. Hasta entonces, el dinero que aún guardamos no se mueve.', what: '¿De qué se trata?',
  about: { NOBODY_CAME: 'No vino nadie', CAME_LATE: 'Llegaron tarde', PHOTOS_MISSING: 'Faltan fotos', PHOTOS_BAD: 'Las fotos no son buenas', NOT_DELIVERED: 'No se entregó nada', NOT_PAID: 'No me pagaron', BEHAVIOUR: 'Cómo se portó alguien', OTHER: 'Otra cosa' },
  tell: 'Cuéntanos qué pasó', tellHint: 'Qué se acordó, qué pasó y qué lo arreglaría. Lo leen las dos partes.', send: 'Enviar', short: 'Escribe un poco más, para que podamos ayudar.', bad: 'No se pudo guardar. Nada ha cambiado. Inténtalo otra vez.', unsure: 'Todavía no vemos si llegó. Carga la página otra vez para comprobarlo.', close: 'Cerrar',
  case: { CANCEL: 'La reserva está {cancelada}', COMPLAINT: 'Una {reclamación}' }, number: (n) => `Número ${n}`,
  back: (p) => (p >= 100 ? 'Todo lo pagado vuelve al cliente.' : p > 0 ? `El ${p} por ciento de lo pagado vuelve al cliente.` : 'No se devuelve nada.'), coming: 'Estamos enviando el dinero. Llega al número que pagó.', settled: 'Está resuelto.', taken: 'Se retiró. Todo sigue como se acordó.',
  waits: (d) => `La otra parte puede responder hasta el ${d}. Después decidimos.`, answered: 'Hemos escuchado a las dos partes. Ahora decidimos.', yourTurn: (d) => `Responde antes del ${d}. Después decidimos.`, theySay: 'La otra parte dice', youSay: 'Tú dices', answer: 'Tu respuesta', decision: 'Decidimos', withdraw: 'Retirar la reclamación',
};
export const CASE_WORDS = { en, fr, es };
export const useCaseWords = () => CASE_WORDS[useLanguage((s) => s.language) as 'en' | 'fr' | 'es'] ?? CASE_WORDS.en;
