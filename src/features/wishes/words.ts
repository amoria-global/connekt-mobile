import { useLanguage } from '@/store/language';
import { allAsMoments, isWedding, lookOf, type Look, type Named } from './naming';
import { useLook, useMoments } from './Say';
import { HEARTFELT_LINE } from './wishPage';

export type Way = 'card' | 'video' | 'invite';

/** The words of the wishes table, the same as on the website (knockout, app/wishes/copy.ts). */
const en = {
  title: 'Send your *love*', titleLive: 'They can see it *now*', line: 'Your wish goes up on the big screen during the event, once the host says yes.', heart: HEARTFELT_LINE, hero: 'Send a wish',
  ways: { card: 'Write a card', video: 'Record a video', invite: 'Invite loved ones' } as Record<Way, string>,
  look: 'See my card', open: 'Open the camera', videoNote: 'Crowns, roses, golden light, the event behind you. We sign it with your name.', caption: 'A few words with it (if you like)', show: ['Show it on the event screen', 'Once the host says yes.', 'Only the host will see it.'], again: 'Send it again', kept: 'Your video is still here.', message: 'Your message', count: (n: number) => `${n} of 500`,
  cardNote: 'You see the finished card before anything is sent. You can add your own photo too.', sample: 'Your words appear here', ideas: 'Need words? Take these.', design: (n: number) => `Choose card design ${n}`,
  share: 'Share the link', save: 'Save the QR code', saved: 'The QR code is saved in your photos.', noAccess: 'Allow access to your photos to save the QR code.', noSave: 'We could not save it. Please try again.', inviteNote: 'They open the link or scan the code, see this event, and send their wish. They need no account.', shareText: (t: string) => `${t}: send a wish or a video, wherever you are.`, qr: 'QR code of the wish link',
};
export type WishWords = typeof en;
const fr: WishWords = {
  title: 'Envoyez votre *amour*', titleLive: 'Ils le voient *maintenant*', line: 'Votre vœu s’affiche sur le grand écran pendant l’événement, dès que l’hôte dit oui.', heart: 'Certaines personnes que vous aimez ne peuvent pas être là. Invitez-les à envoyer un vœu ou un souvenir : elles partageront ce moment avec vous, où qu’elles soient.', hero: 'Envoyer un vœu',
  ways: { card: 'Écrire une carte', video: 'Filmer une vidéo', invite: 'Inviter vos proches' },
  look: 'Voir ma carte', open: 'Ouvrir la caméra', videoNote: 'Couronnes, roses, lumière dorée, l’événement derrière vous. Nous signons de votre nom.', caption: 'Quelques mots avec (si vous voulez)', show: ['L’afficher à l’écran de l’événement', 'Dès que l’hôte dit oui.', 'Seul l’hôte la verra.'], again: 'Renvoyer', kept: 'Votre vidéo est toujours ici.', message: 'Votre message', count: (n) => `${n} sur 500`,
  cardNote: 'Vous voyez la carte finie avant l’envoi. Vous pouvez aussi y mettre votre photo.', sample: 'Vos mots apparaissent ici', ideas: 'Besoin de mots ? Prenez ceux-ci.', design: (n) => `Choisir le modèle ${n}`,
  share: 'Partager le lien', save: 'Garder le code QR', saved: 'Le code QR est dans vos photos.', noAccess: 'Autorisez l’accès à vos photos pour garder le code QR.', noSave: 'Impossible de l’enregistrer. Réessayez.', inviteNote: 'Ils ouvrent le lien ou scannent le code, voient l’événement et envoient leur vœu. Aucun compte à créer.', shareText: (t) => `${t} : envoyez un vœu ou une vidéo, où que vous soyez.`, qr: 'Code QR du lien pour les vœux',
};
const es: WishWords = {
  title: 'Envía tu *cariño*', titleLive: 'Lo ven *ahora*', line: 'Tu deseo sale en la gran pantalla durante el evento, cuando el anfitrión dice que sí.', heart: 'Algunas personas que quieres no pueden estar aquí. Invítalas a enviar un deseo o un recuerdo y compartirán este momento contigo desde donde estén.', hero: 'Enviar un deseo',
  ways: { card: 'Escribir una tarjeta', video: 'Grabar un vídeo', invite: 'Invitar a los tuyos' },
  look: 'Ver mi tarjeta', open: 'Abrir la cámara', videoNote: 'Coronas, rosas, luz dorada, el evento detrás de ti. Lo firmamos con tu nombre.', caption: 'Unas palabras con él (si quieres)', show: ['Mostrarlo en la pantalla del evento', 'Cuando el anfitrión diga que sí.', 'Solo lo verá el anfitrión.'], again: 'Enviarlo otra vez', kept: 'Tu vídeo sigue aquí.', message: 'Tu mensaje', count: (n) => `${n} de 500`,
  cardNote: 'Ves la tarjeta terminada antes de enviarla. También puedes poner tu foto.', sample: 'Tus palabras aparecen aquí', ideas: '¿Te faltan palabras? Toma estas.', design: (n) => `Elegir el diseño ${n}`,
  share: 'Compartir el enlace', save: 'Guardar el código QR', saved: 'El código QR está en tus fotos.', noAccess: 'Permite el acceso a tus fotos para guardar el código QR.', noSave: 'No se pudo guardar. Inténtalo otra vez.', inviteNote: 'Abren el enlace o escanean el código, ven el evento y envían su deseo. No necesitan cuenta.', shareText: (t) => `${t}: envía un deseo o un vídeo, estés donde estés.`, qr: 'Código QR del enlace para deseos',
};
export const WISH_WORDS = { en, fr, es };
/** What is said otherwise where no hearts belong: at every event that is no wedding, and more quietly at a farewell. */
const LIGHT: Record<keyof typeof WISH_WORDS, Pick<WishWords, 'title' | 'line' | 'heart' | 'ways' | 'videoNote'>> = {
  en: { title: 'Share your *moment*', line: 'It goes up on the event screen once the host says yes.', heart: 'Not everyone can be there. Send them the link, and they share a moment from wherever they are.', videoNote: 'Good light, a place of your choice behind you, and your name on it.', ways: { card: 'Write a card', video: 'Record a video', invite: 'Invite others' } },
  fr: { title: 'Partagez votre *moment*', line: 'Il passe à l’écran de l’événement dès que l’hôte dit oui.', heart: 'Tout le monde ne peut pas être là. Envoyez-leur le lien : ils partagent un moment, où qu’ils soient.', videoNote: 'Une belle lumière, le décor de votre choix derrière vous, et votre nom dessus.', ways: { card: 'Écrire une carte', video: 'Filmer une vidéo', invite: 'Inviter' } },
  es: { title: 'Comparte tu *momento*', line: 'Sale en la pantalla del evento cuando el anfitrión dice que sí.', heart: 'No todos pueden estar allí. Envíales el enlace y compartirán un momento desde donde estén.', videoNote: 'Buena luz, el lugar que elijas detrás de ti y tu nombre encima.', ways: { card: 'Escribir una tarjeta', video: 'Grabar un vídeo', invite: 'Invitar' } },
};
const CALM: Record<keyof typeof WISH_WORDS, Partial<WishWords>> = {
  en: { title: 'Share a *memory*', hero: 'Share a memory' }, fr: { title: 'Partagez un *souvenir*', hero: 'Partager un souvenir' }, es: { title: 'Comparte un *recuerdo*', hero: 'Compartir un recuerdo' },
};
/** The words of an event: wishes at a wedding, moments elsewhere (naming.ts), and those above. Made once for each. */
const MADE = new Map<string, WishWords>();
export const wishWords = (language?: string, moments = false, look: Look = 'love'): WishWords => {
  const at = (language && language in WISH_WORDS ? language : 'en') as keyof typeof WISH_WORDS, key = `${at}|${moments}|${look}`, kept = MADE.get(key);
  if (kept) return kept;
  const said = moments ? allAsMoments(WISH_WORDS[at]) : WISH_WORDS[at], made = look === 'love' ? said : { ...said, ...LIGHT[at], ...(look === 'calm' ? CALM[at] : {}) };
  MADE.set(key, made);
  return made;
};
/** `own` is for a screen that knows its event but stands outside of its Naming. */
export const useWishWords = (own?: Named | null): WishWords => {
  const around = useMoments(), look = useLook(), language = useLanguage((s) => s.language);
  return own ? wishWords(language, !isWedding(own), lookOf(own)) : wishWords(language, around, look);
};
