import { useLanguage } from '@/store/language';

const en = {
  saved: 'Photos you {kept}', savedLine: 'Photos and clips you gave a heart on Explore.', bought: 'Photos you {bought}', boughtLine: 'What you bought on Explore. Open one to download it.', explore: 'Open Explore', again: 'Try again',
  photo: 'Photo', clip: 'Clip', by: (n: string) => `By ${n}`, drop: (n: string) => `Take ${n} out of what you kept`, dropped: 'It is no longer kept.', notDropped: 'It could not be taken out. Try again.', loadBad: 'This could not be loaded.',
  noneSaved: 'Nothing {kept} yet', noneSavedLine: 'Tap the heart on a photo or a clip in Explore and it waits for you here.', noneBought: 'Nothing {bought} yet', noneBoughtLine: 'What you buy on Explore with this email address shows up here, also when you were not signed in.',
  open: 'Open', opening: 'Opening', purchase: 'Photos from Explore', noCode: 'This purchase has no code yet. Try again in a minute.', many: 'Too many tries. Wait a few minutes and try again.', cannot: 'This purchase could not be opened. Try again.',
  files: 'Your {photos}', links: 'These links work for 7 days or 5 downloads. Open the purchase again for new ones.', zip: 'Download all photos', get: 'Download', close: 'Close',
};
type Words = typeof en;
const fr: Words = {
  saved: 'Vos photos {gardées}', savedLine: 'Les photos et clips que vous avez aimés sur Explore.', bought: 'Vos photos {achetées}', boughtLine: 'Ce que vous avez acheté sur Explore. Ouvrez pour télécharger.', explore: 'Ouvrir Explore', again: 'Réessayer',
  photo: 'Photo', clip: 'Clip vidéo', by: (n) => `Par ${n}`, drop: (n) => `Retirer ${n} de vos photos gardées`, dropped: 'Ce n’est plus gardé.', notDropped: 'Impossible de le retirer. Réessayez.', loadBad: 'Impossible de charger cette page.',
  noneSaved: 'Rien de {gardé} encore', noneSavedLine: 'Touchez le cœur d’une photo ou d’un clip dans Explore, et il vous attend ici.', noneBought: 'Rien d’{acheté} encore', noneBoughtLine: 'Ce que vous achetez sur Explore avec cette adresse e-mail apparaît ici, même sans être connecté.',
  open: 'Ouvrir', opening: 'Un instant', purchase: 'Photos d’Explore', noCode: 'Cet achat n’a pas encore de code. Réessayez dans une minute.', many: 'Trop d’essais. Attendez quelques minutes et réessayez.', cannot: 'Impossible d’ouvrir cet achat. Réessayez.',
  files: 'Vos {photos}', links: 'Ces liens marchent pendant 7 jours ou 5 téléchargements. Rouvrez l’achat pour en avoir de nouveaux.', zip: 'Télécharger toutes les photos', get: 'Télécharger', close: 'Fermer',
};
const es: Words = {
  saved: 'Fotos que {guardaste}', savedLine: 'Las fotos y clips que marcaste con un corazón en Explore.', bought: 'Fotos que {compraste}', boughtLine: 'Lo que compraste en Explore. Ábrelo para descargar.', explore: 'Abrir Explore', again: 'Intentar otra vez',
  photo: 'Foto', clip: 'Clip de vídeo', by: (n) => `De ${n}`, drop: (n) => `Quitar ${n} de lo guardado`, dropped: 'Ya no está guardado.', notDropped: 'No se pudo quitar. Inténtalo otra vez.', loadBad: 'No se pudo cargar esta página.',
  noneSaved: 'Nada {guardado} todavía', noneSavedLine: 'Toca el corazón de una foto o un clip en Explore y te espera aquí.', noneBought: 'Nada {comprado} todavía', noneBoughtLine: 'Lo que compras en Explore con este correo aparece aquí, también si no habías iniciado sesión.',
  open: 'Abrir', opening: 'Un momento', purchase: 'Fotos de Explore', noCode: 'Esta compra todavía no tiene código. Inténtalo en un minuto.', many: 'Demasiados intentos. Espera unos minutos e inténtalo otra vez.', cannot: 'No se pudo abrir esta compra. Inténtalo otra vez.',
  files: 'Tus {fotos}', links: 'Estos enlaces sirven 7 días o 5 descargas. Abre la compra otra vez para tener nuevos.', zip: 'Descargar todas las fotos', get: 'Descargar', close: 'Cerrar',
};
export const KEPT_WORDS = { en, fr, es };
export const useKeptWords = () => KEPT_WORDS[useLanguage((s) => s.language)];
