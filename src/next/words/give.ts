import { useLanguage } from '@/store/language';

export const CAUSES = ['family', 'school', 'food', 'care'] as const;
export type Cause = (typeof CAUSES)[number];
/** What the server and the staff read, always in English, as it always was. */
export const CAUSE_NOTE: Record<Cause, string> = { family: 'Family Support', school: 'Education', food: 'Food Programs', care: 'Disability Support' };

const en = {
  title: 'Give a little {love}', line: 'Drop something in a jar. It goes to families and children who need it.', where: 'Where it goes', much: 'How much', own: (c: string) => `Another amount (${c})`,
  causes: { family: ['Family', 'Healthcare, a roof and daily needs'], school: ['School', 'Books and supplies for children'], food: ['Food', 'Good meals for those without'], care: ['Care', 'Help for people with a disability'] } as Record<Cause, [string, string]>,
  cover: (p: number) => `Add ${p} percent for the costs of the payment`, hide: 'Give without my name', shown: (n: string) => `Given in the name of ${n}`, name: 'Name', email: 'Email', mail: 'Fill in a name and an email address, or give without a name.', note: 'A few words, if you like', give: (m: string) => `Give ${m}`, choose: 'Choose an amount', pay: 'Your donation', noRate: 'The exchange rate is missing right now, so the amounts are in Rwandan francs.',
  thanks: 'Thank {you}', thanksLine: (m: string) => `Your ${m} arrived. It makes a real difference in somebody’s life.`, again: 'Give again', home: 'Back to my dashboard',
};
type Words = typeof en;
const fr: Words = {
  title: 'Donnez un peu d’{amour}', line: 'Glissez quelque chose dans un bocal. Cela va aux familles et aux enfants qui en ont besoin.', where: 'Où va votre don', much: 'Combien', own: (c) => `Un autre montant (${c})`,
  causes: { family: ['Famille', 'Les soins, un toit et le quotidien'], school: ['École', 'Des livres et du matériel pour les enfants'], food: ['Repas', 'De bons repas pour ceux qui n’en ont pas'], care: ['Soutien', 'Une aide pour les personnes handicapées'] },
  cover: (p) => `Ajouter ${p} pour cent pour les frais de paiement`, hide: 'Donner sans mon nom', shown: (n) => `Donné au nom de ${n}`, name: 'Nom', email: 'E-mail', mail: 'Indiquez un nom et une adresse e-mail, ou donnez sans nom.', note: 'Quelques mots, si vous voulez', give: (m) => `Donner ${m}`, choose: 'Choisissez un montant', pay: 'Votre don', noRate: 'Le taux de change manque en ce moment, les montants sont donc en francs rwandais.',
  thanks: 'Merci à {vous}', thanksLine: (m) => `Vos ${m} sont arrivés. Cela change vraiment la vie de quelqu’un.`, again: 'Donner encore', home: 'Retour à mon espace',
};
const es: Words = {
  title: 'Da un poco de {amor}', line: 'Echa algo en un frasco. Llega a familias y niños que lo necesitan.', where: 'A dónde va', much: 'Cuánto', own: (c) => `Otra cantidad (${c})`,
  causes: { family: ['Familia', 'Salud, un techo y el día a día'], school: ['Escuela', 'Libros y material para los niños'], food: ['Comida', 'Buenas comidas para quien no tiene'], care: ['Cuidado', 'Ayuda para personas con discapacidad'] },
  cover: (p) => `Añadir un ${p} por ciento por los costes del pago`, hide: 'Dar sin mi nombre', shown: (n) => `A nombre de ${n}`, name: 'Nombre', email: 'Correo', mail: 'Escribe un nombre y un correo, o da sin nombre.', note: 'Unas palabras, si quieres', give: (m) => `Dar ${m}`, choose: 'Elige una cantidad', pay: 'Tu donación', noRate: 'Ahora falta el tipo de cambio, así que las cantidades están en francos ruandeses.',
  thanks: 'Gracias a {ti}', thanksLine: (m) => `Tus ${m} han llegado. Cambia de verdad la vida de alguien.`, again: 'Dar otra vez', home: 'Volver a mi panel',
};
export const GIVE_WORDS = { en, fr, es };
export const useGiveWords = () => GIVE_WORDS[useLanguage((s) => s.language)];
