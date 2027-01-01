/** The looks an album or a photobook can have, the same as on the website. */
import { useLanguage } from '@/store/language';

export const DESIGNS = ['own', 'oak', 'black', 'leather', 'magazine', 'instant'] as const;
export type Design = (typeof DESIGNS)[number];
export const isDesign = (x: unknown): x is Design => DESIGNS.includes(x as Design);
/** Framed prints and instant prints are looked at one by one; the others are pages that turn. */
export const isSingle = (d: Design) => d === 'oak' || d === 'black' || d === 'instant';

const en = {
  title: 'Choose a {design}', book: 'Everybody who opens this book sees it this way.', mine: 'Only you see it this way, on every device of yours.', failedMine: 'It could not be saved with your account, so for now it is only on this device.', change: 'Change the design', done: 'Done', saving: 'Saving', failed: 'It could not be saved for everybody, so only you see it this way.', close: 'Close', next: 'Next photo', before: 'Photo before', of: (a: number, b: number) => `${a} of ${b}`, open: (n: string) => `Look at ${n}`, wall: 'Walk along the wall', prints: 'Go through the prints',
  names: { ownBook: ['Wooden box', 'A cloth book in a box of walnut'], ownAlbum: ['Clean wall', 'All photos close together'], oak: ['Oak frames', 'Every photo in its own frame of light wood'], black: ['Black frames', 'Every photo in its own black frame'], leather: ['Leather album', 'Black pages, and corners that hold each photo'], magazine: ['Magazine', 'Large photos to the edge of the page'], instant: ['Instant prints', 'White borders, a little crooked, like from a party'] } as Record<string, [string, string]>,
};
type Words = typeof en;
const fr: Words = {
  title: 'Choisissez un {style}', book: 'Tous ceux qui ouvrent ce livre le voient ainsi.', mine: 'Vous seul le voyez ainsi, sur tous vos appareils.', failedMine: 'Cela n’a pas pu être enregistré avec votre compte, c’est donc seulement sur cet appareil pour l’instant.', change: 'Changer le style', done: 'Terminé', saving: 'Un instant', failed: 'Cela n’a pas pu être enregistré pour tous, vous seul le voyez ainsi.', close: 'Fermer', next: 'Photo suivante', before: 'Photo précédente', of: (a, b) => `${a} sur ${b}`, open: (n) => `Regarder ${n}`, wall: 'Marcher le long du mur', prints: 'Parcourir les tirages',
  names: { ownBook: ['Boîte en bois', 'Un livre en tissu dans une boîte en noyer'], ownAlbum: ['Mur simple', 'Toutes les photos côte à côte'], oak: ['Cadres en chêne', 'Chaque photo dans son propre cadre clair'], black: ['Cadres noirs', 'Chaque photo dans son propre cadre noir'], leather: ['Album en cuir', 'Des pages noires et des coins pour chaque photo'], magazine: ['Magazine', 'De grandes photos jusqu’au bord de la page'], instant: ['Tirages instantanés', 'Bords blancs, un peu de travers, comme à une fête'] },
};
const es: Words = {
  title: 'Elige un {estilo}', book: 'Todos los que abren este libro lo ven así.', mine: 'Solo tú lo ves así, en todos tus dispositivos.', failedMine: 'No se pudo guardar con tu cuenta, así que por ahora solo está en este dispositivo.', change: 'Cambiar el estilo', done: 'Listo', saving: 'Un momento', failed: 'No se pudo guardar para todos, así que solo tú lo ves así.', close: 'Cerrar', next: 'Foto siguiente', before: 'Foto anterior', of: (a, b) => `${a} de ${b}`, open: (n) => `Mirar ${n}`, wall: 'Pasear junto a la pared', prints: 'Ver las copias',
  names: { ownBook: ['Caja de madera', 'Un libro de tela en una caja de nogal'], ownAlbum: ['Pared limpia', 'Todas las fotos juntas'], oak: ['Marcos de roble', 'Cada foto en su propio marco claro'], black: ['Marcos negros', 'Cada foto en su propio marco negro'], leather: ['Álbum de cuero', 'Páginas negras y esquinas que sujetan cada foto'], magazine: ['Revista', 'Fotos grandes hasta el borde de la página'], instant: ['Copias instantáneas', 'Bordes blancos, algo torcidas, como de una fiesta'] },
};
export const DESIGN_WORDS = { en, fr, es };
export const useDesignWords = () => DESIGN_WORDS[useLanguage((s) => s.language)];
