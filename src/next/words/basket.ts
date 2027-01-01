import { useLanguage } from '@/store/language';

interface Cause { name: string; line: string; /** What the pattern in the basket shows. */ woven: string }
interface Copy {
  title: string; line: string; eventTitle: string; eventLine: (n: string) => string; basket: (rounds: number) => string; hand: string;
  much: string; own: (c: string) => string; currency: string; what: string; causes: Cause[]; /** What the team reads next to the gift. */ note: (cause: string) => string; on: (money: string) => string; once: string;
  who: string; back: string; anon: string; anonLine: string; first: string; last: string; email: string; receipt: string; words: string; wordsHint: string; pay: (money: string) => string; busy: string; miss: { amount: string; first: string; last: string; email: string }; failed: string; failedHint: string; again: string; payTitle: string; paySub: (money: string, to: string) => string;
  done: string; doneLine: string; doneMore: string;
  story: string; storyText: string[]; proverb: string; proverbSays: string; offerAlt: string; weaveAlt: string; weaveBy: string;
  facts: string; list: { q: string; a: string }[]; ask: string; askLine: string; askGo: string; askNote: string;
}
const ALL: Record<'en' | 'fr' | 'es', Copy> = {
  en: {
    title: 'Weave a {gift}.', line: 'In Rwanda, a gift travels in an agaseke, a basket with a lid. Choose what you give, and yours is woven while you watch.',
    eventTitle: 'Thank the one {behind} the camera.', eventLine: (n) => `Your gift goes to the photographer of ${n}. Choose an amount, and the basket is woven while you watch.`, basket: (r) => (r === 1 ? '1 round woven' : `${r} rounds woven`), hand: 'Turn it with your finger.',
    much: 'How much do you give?', own: (c) => `Another amount in ${c}`, currency: 'Currency', what: 'What is it for?',
    causes: [{ name: 'Family support', line: 'For families in a hard time.', woven: 'Two lines that rise and fall together' }, { name: 'Education', line: 'For children who want to learn.', woven: 'Steps that climb' }, { name: 'Food programs', line: 'For a meal on the table.', woven: 'Fields in rows, and the sun' }, { name: 'Disability support', line: 'For people who live with a disability.', woven: 'Diamonds that hold one another' }],
    note: (c) => `For: ${c}.`, on: (m) => `Close the basket with ${m}`, once: 'You give once. Nothing is taken again later.',
    who: 'Who is it from?', back: 'Change the gift', anon: 'Give without my name', anonLine: 'We will not know who gave, so no receipt can be sent.', first: 'First name', last: 'Last name', email: 'Email', receipt: 'The receipt goes here.', words: 'A few words, if you like', wordsHint: 'Our team reads them.', pay: (m) => `Give ${m}`, busy: 'One moment…',
    miss: { amount: 'Choose an amount first.', first: 'Please write your first name.', last: 'Please write your last name.', email: 'We need an email that works, for the receipt.' }, failed: 'That did not go through', failedHint: 'Nothing was charged. You can try again.', again: 'Try again', payTitle: 'Your gift', paySub: (m, to) => `${m}, ${to}`,
    done: 'Murakoze. {Thank} you.', doneLine: 'Your basket is on its way.', doneMore: 'Weave another one',
    story: 'The basket of {peace}.', storyText: ['An agaseke begins with a knot of grass. The weaver wraps it in sisal, stitch by stitch, and lays one round on the next. A big one takes weeks.', 'It carries the gifts of a wedding, food for a neighbour, and secrets. After 1994, women from both sides of the genocide sat down and wove together. Since then it is called the basket of peace.'],
    proverb: 'Akebo kajya iwa Mugarura.', proverbSays: 'The basket goes to the home of the one who returns it. Kindness comes back.', offerAlt: 'A dancer in Rwanda holds out an agaseke with a pointed lid', weaveAlt: 'A hand winds sisal around a coil of grass, in yellow, white, teal and purple', weaveBy: 'Photo:',
    facts: 'Before you {give}.',
    list: [
      { q: 'Who receives my gift?', a: 'Amoria Global Tech, the company in Kigali that runs Connekyt. Your choice of purpose is written next to the gift. If you came here from an event, the whole gift goes to the photographer of that event instead.' },
      { q: 'When does my gift reach people?', a: 'Once a year. Connekyt then gives everything that was donated to these four areas: family support, education, food programs and disability support.' },
      { q: 'How can I pay?', a: 'With mobile money or with a card. The payment window shows what works in your country, and asks nothing before you agree.' },
      { q: 'Will you take money every month?', a: 'No. You give once. If you want to give again, you come back.' },
      { q: 'Do I get a receipt?', a: 'Yes, by email, as soon as the payment is complete. If you give without your name we have no address to send it to.' },
      { q: 'I gave the wrong amount. What now?', a: 'Write to us the same day with the amount and the number you paid from. We look at it with you.' },
    ],
    ask: 'Want to know what became of it?', askLine: 'Ask us how gifts are used, or propose a cause you know. Somebody of the team answers.', askGo: 'Ask about a donation', askNote: 'How donations are used',
  },
  fr: {
    title: 'Tissez un {cadeau}.', line: 'Au Rwanda, un cadeau voyage dans un agaseke, un panier à couvercle. Choisissez ce que vous donnez, et le vôtre se tisse sous vos yeux.',
    eventTitle: 'Merci à celui ou celle {derrière} l’appareil.', eventLine: (n) => `Votre don va au photographe de ${n}. Choisissez un montant, et le panier se tisse sous vos yeux.`, basket: (r) => (r === 1 ? '1 rang tissé' : `${r} rangs tissés`), hand: 'Tournez-le du doigt.',
    much: 'Combien donnez-vous ?', own: (c) => `Un autre montant en ${c}`, currency: 'Monnaie', what: 'Pour quoi ?',
    causes: [{ name: 'Aide aux familles', line: 'Pour des familles dans un moment difficile.', woven: 'Deux lignes qui montent et descendent ensemble' }, { name: 'Éducation', line: 'Pour des enfants qui veulent apprendre.', woven: 'Des marches qui montent' }, { name: 'Aide alimentaire', line: 'Pour un repas sur la table.', woven: 'Des champs en rangs, et le soleil' }, { name: 'Soutien au handicap', line: 'Pour des personnes qui vivent avec un handicap.', woven: 'Des losanges qui se tiennent' }],
    note: (c) => `Pour : ${c}.`, on: (m) => `Fermer le panier avec ${m}`, once: 'Vous donnez une seule fois. Rien n’est prélevé ensuite.',
    who: 'De la part de qui ?', back: 'Changer le don', anon: 'Donner sans mon nom', anonLine: 'Nous ne saurons pas qui a donné, donc aucun reçu ne peut partir.', first: 'Prénom', last: 'Nom', email: 'E-mail', receipt: 'Le reçu arrive ici.', words: 'Quelques mots, si vous voulez', wordsHint: 'Notre équipe les lit.', pay: (m) => `Donner ${m}`, busy: 'Un instant…',
    miss: { amount: 'Choisissez d’abord un montant.', first: 'Écrivez votre prénom.', last: 'Écrivez votre nom.', email: 'Il nous faut un e-mail valable, pour le reçu.' }, failed: 'Cela n’a pas marché', failedHint: 'Rien n’a été débité. Vous pouvez réessayer.', again: 'Réessayer', payTitle: 'Votre don', paySub: (m, to) => `${m}, ${to}`,
    done: 'Murakoze. {Merci}.', doneLine: 'Votre panier est en route.', doneMore: 'En tisser un autre',
    story: 'Le panier de la {paix}.', storyText: ['Un agaseke commence par un nœud d’herbe. La tisseuse l’entoure de sisal, point par point, et pose un rang sur l’autre. Un grand panier demande des semaines.', 'Il porte les cadeaux d’un mariage, un repas pour un voisin, et des secrets. Après 1994, des femmes des deux côtés du génocide se sont assises et ont tissé ensemble. Depuis, on l’appelle le panier de la paix.'],
    proverb: 'Akebo kajya iwa Mugarura.', proverbSays: 'Le panier va chez celui qui le rend. La bonté revient.', offerAlt: 'Au Rwanda, une danseuse tend un agaseke au couvercle pointu', weaveAlt: 'Une main enroule du sisal autour d’un cordon d’herbe, en jaune, blanc, turquoise et violet', weaveBy: 'Photo :',
    facts: 'Avant de {donner}.',
    list: [
      { q: 'Qui reçoit mon don ?', a: 'Amoria Global Tech, la société de Kigali qui gère Connekyt. Votre choix est noté à côté du don. Si vous venez d’un événement, tout le don va au photographe de cet événement.' },
      { q: 'Quand mon don arrive-t-il ?', a: 'Une fois par an. Connekyt remet alors tout ce qui a été donné à ces quatre domaines : aide aux familles, éducation, aide alimentaire et soutien au handicap.' },
      { q: 'Comment puis-je payer ?', a: 'Par mobile money ou par carte. La fenêtre de paiement montre ce qui marche dans votre pays, et ne prend rien avant votre accord.' },
      { q: 'Serai-je prélevé chaque mois ?', a: 'Non. Vous donnez une seule fois. Pour donner encore, vous revenez.' },
      { q: 'Aurai-je un reçu ?', a: 'Oui, par e-mail, dès que le paiement est terminé. Si vous donnez sans votre nom, nous n’avons pas d’adresse où l’envoyer.' },
      { q: 'Je me suis trompé de montant. Que faire ?', a: 'Écrivez-nous le jour même, avec le montant et le numéro qui a payé. Nous regardons cela avec vous.' },
    ],
    ask: 'Envie de savoir ce que le don est devenu ?', askLine: 'Demandez-nous comment les dons sont utilisés, ou proposez une cause. Une personne de l’équipe répond.', askGo: 'Poser une question', askNote: 'L’utilisation des dons',
  },
  es: {
    title: 'Teje un {regalo}.', line: 'En Ruanda, un regalo viaja en un agaseke, una cesta con tapa. Elige lo que das, y la tuya se teje ante tus ojos.',
    eventTitle: 'Gracias a quien está {detrás} de la cámara.', eventLine: (n) => `Tu regalo es para el fotógrafo de ${n}. Elige una cantidad, y la cesta se teje ante tus ojos.`, basket: (r) => (r === 1 ? '1 vuelta tejida' : `${r} vueltas tejidas`), hand: 'Gírala con el dedo.',
    much: '¿Cuánto das?', own: (c) => `Otra cantidad en ${c}`, currency: 'Moneda', what: '¿Para qué es?',
    causes: [{ name: 'Apoyo a familias', line: 'Para familias en un mal momento.', woven: 'Dos líneas que suben y bajan juntas' }, { name: 'Educación', line: 'Para niños que quieren aprender.', woven: 'Escalones que suben' }, { name: 'Programas de comida', line: 'Para un plato en la mesa.', woven: 'Campos en hileras, y el sol' }, { name: 'Apoyo a la discapacidad', line: 'Para personas que viven con una discapacidad.', woven: 'Rombos que se sostienen' }],
    note: (c) => `Para: ${c}.`, on: (m) => `Cerrar la cesta con ${m}`, once: 'Das una sola vez. Después no se cobra nada más.',
    who: '¿De parte de quién?', back: 'Cambiar el regalo', anon: 'Dar sin mi nombre', anonLine: 'No sabremos quién lo dio, así que no podemos mandar un recibo.', first: 'Nombre', last: 'Apellido', email: 'Correo', receipt: 'Aquí llega el recibo.', words: 'Unas palabras, si quieres', wordsHint: 'Nuestro equipo las lee.', pay: (m) => `Dar ${m}`, busy: 'Un momento…',
    miss: { amount: 'Elige primero una cantidad.', first: 'Escribe tu nombre.', last: 'Escribe tu apellido.', email: 'Necesitamos un correo que funcione, para el recibo.' }, failed: 'No ha funcionado', failedHint: 'No se ha cobrado nada. Puedes intentarlo de nuevo.', again: 'Intentar de nuevo', payTitle: 'Tu regalo', paySub: (m, to) => `${m}, ${to}`,
    done: 'Murakoze. {Gracias}.', doneLine: 'Tu cesta va de camino.', doneMore: 'Tejer otra',
    story: 'La cesta de la {paz}.', storyText: ['Un agaseke empieza con un nudo de hierba. La tejedora lo envuelve en sisal, puntada a puntada, y pone una vuelta sobre otra. Una grande lleva semanas.', 'Lleva los regalos de una boda, comida para un vecino, y secretos. Después de 1994, mujeres de los dos lados del genocidio se sentaron y tejieron juntas. Desde entonces se llama la cesta de la paz.'],
    proverb: 'Akebo kajya iwa Mugarura.', proverbSays: 'La cesta va a casa de quien la devuelve. La bondad vuelve.', offerAlt: 'En Ruanda, una bailarina ofrece un agaseke con tapa en punta', weaveAlt: 'Una mano enrolla sisal en un cordón de hierba, en amarillo, blanco, turquesa y morado', weaveBy: 'Foto:',
    facts: 'Antes de {dar}.',
    list: [
      { q: '¿Quién recibe mi regalo?', a: 'Amoria Global Tech, la empresa de Kigali que lleva Connekyt. Lo que elegiste se anota junto al regalo. Si vienes de un evento, todo el regalo es para el fotógrafo de ese evento.' },
      { q: '¿Cuándo llega mi regalo?', a: 'Una vez al año. Entonces Connekyt entrega todo lo donado a estas cuatro áreas: apoyo a familias, educación, programas de comida y apoyo a la discapacidad.' },
      { q: '¿Cómo puedo pagar?', a: 'Con dinero móvil o con tarjeta. La ventana de pago muestra lo que funciona en tu país, y no cobra nada antes de que aceptes.' },
      { q: '¿Me cobrarán cada mes?', a: 'No. Das una sola vez. Si quieres dar otra vez, vuelves.' },
      { q: '¿Recibo un comprobante?', a: 'Sí, por correo, en cuanto el pago termina. Si das sin tu nombre, no tenemos dirección para mandarlo.' },
      { q: 'Me equivoqué de cantidad. ¿Qué hago?', a: 'Escríbenos el mismo día con la cantidad y el número desde el que pagaste. Lo vemos contigo.' },
    ],
    ask: '¿Quieres saber qué fue de él?', askLine: 'Pregúntanos cómo se usan los regalos, o propón una causa. Alguien del equipo responde.', askGo: 'Preguntar por una donación', askNote: 'Cómo se usan las donaciones',
  },
};
/** The words of giving, woven around an agaseke as on the website. */
export const useBasketWords = () => ALL[useLanguage((s) => s.language)];
