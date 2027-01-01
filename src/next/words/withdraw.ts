import { useLanguage } from '@/store/language';

const en = {
  late: 'Ticket money that waits for its event', off: 'This event was cancelled. The buyers get their money back first.', fromDay: (d: string) => `You can take it out from ${d}`,
  title: 'Withdraw {money}', line: 'From your wallet to your phone or your bank.', have: 'In your wallet', lost: 'Your balance could not be loaded.', again: 'Try again',
  amount: 'How much?', inMoney: 'Show in', all: 'All of it', half: 'Half', from: 'From which part?', to: 'Where should it go?', noTo: 'Tell us first where your money should go.', add: 'Add an account', other: 'Change my accounts', toLost: 'Your accounts could not be loaded. They are safe.', love: 'Give a little of it?', loveLine: 'It helps families with medical bills, school and food for children.', own: (c: string) => `Another amount, in ${c}`, learn: 'What we do with it',
  goOn: 'Continue', next: 'Next we email you a code. Nothing leaves your wallet before you type it.', wait: 'One moment, please', check: 'Checking your account',
  two: 'First, a second {lock}', twoLine: 'Your wallet holds real money, so withdrawing needs two-step login: a code from an app on your phone or from your email. It takes about a minute. Your money stays safe until then.', twoGo: 'Turn it on', later: 'Not now',
  rates: 'No exchange rate right now', ratesLine: 'We need the rate of today to work out your sum, and it did not load. Nothing was sent and your money is untouched.', usd: 'Show in USD',
  code: 'Type the {code}', codeLine: (d: string) => `We sent six digits to ${d}.`, mail: 'your email', slip: 'Your slip', fee: 'Fee', gift: 'Donation', get: 'You receive', resend: 'Send a new code', resendIn: (t: string) => `New code in ${t}`, sending: 'Sending', left: (n: number) => (n === 1 ? 'One try left' : `${n} tries left`), confirm: 'Withdraw now', checking: 'Checking', back: 'Back',
  done: 'It is on its {way}', doneLine: 'The sum is set aside in your wallet. Our team looks at every withdrawal before it is paid out, and we tell you as soon as it is sent.', ok: 'Done',
  kyc: 'First, show it is {you}', kycLine: 'We check who you are once, so that nobody else can take your money.', kycGo: 'Check my identity', no: 'It did not work', close: 'Close',
};
type Words = typeof en;
const fr: Words = {
  late: 'L’argent des billets qui attend son événement', off: 'Cet événement a été annulé. Les acheteurs sont remboursés d’abord.', fromDay: (d) => `Vous pourrez le retirer à partir du ${d}`,
  title: 'Retirer de l’{argent}', line: 'De votre portefeuille à votre téléphone ou votre banque.', have: 'Dans votre portefeuille', lost: 'Votre solde n’a pas pu être chargé.', again: 'Réessayer',
  amount: 'Combien ?', inMoney: 'Afficher en', all: 'Tout', half: 'La moitié', from: 'De quelle partie ?', to: 'Où l’envoyer ?', noTo: 'Dites-nous d’abord où envoyer votre argent.', add: 'Ajouter un compte', other: 'Changer mes comptes', toLost: 'Vos comptes n’ont pas pu être chargés. Ils sont en sécurité.', love: 'En donner un peu ?', loveLine: 'Cela aide des familles pour les soins, l’école et la nourriture des enfants.', own: (c) => `Un autre montant, en ${c}`, learn: 'Ce que nous en faisons',
  goOn: 'Continuer', next: 'Nous vous envoyons ensuite un code par e-mail. Rien ne quitte votre portefeuille avant que vous l’ayez saisi.', wait: 'Un instant', check: 'Vérification de votre compte',
  two: 'D’abord, un second {verrou}', twoLine: 'Votre portefeuille contient de l’argent réel. Pour retirer, il faut la connexion en deux étapes : un code d’une application ou de votre e-mail. Cela prend une minute. Votre argent reste en sécurité.', twoGo: 'L’activer', later: 'Pas maintenant',
  rates: 'Pas de taux de change pour le moment', ratesLine: 'Il nous faut le taux du jour pour calculer votre somme, et il ne s’est pas chargé. Rien n’a été envoyé, votre argent n’a pas bougé.', usd: 'Afficher en USD',
  code: 'Saisissez le {code}', codeLine: (d) => `Nous avons envoyé six chiffres à ${d}.`, mail: 'votre e-mail', slip: 'Votre bordereau', fee: 'Frais', gift: 'Don', get: 'Vous recevez', resend: 'Envoyer un nouveau code', resendIn: (t) => `Nouveau code dans ${t}`, sending: 'Envoi', left: (n) => (n === 1 ? 'Encore un essai' : `Encore ${n} essais`), confirm: 'Retirer maintenant', checking: 'Vérification', back: 'Retour',
  done: 'C’est en {route}', doneLine: 'La somme est mise de côté dans votre portefeuille. Notre équipe regarde chaque retrait avant de le payer, et nous vous prévenons dès qu’il est envoyé.', ok: 'Terminé',
  kyc: 'D’abord, montrez que c’est {vous}', kycLine: 'Nous vérifions une fois qui vous êtes, pour que personne d’autre ne prenne votre argent.', kycGo: 'Vérifier mon identité', no: 'Cela n’a pas marché', close: 'Fermer',
};
const es: Words = {
  late: 'Dinero de entradas que espera su evento', off: 'Este evento se canceló. Primero se devuelve el dinero a los compradores.', fromDay: (d) => `Podrás retirarlo desde el ${d}`,
  title: 'Retirar {dinero}', line: 'De tu billetera a tu teléfono o a tu banco.', have: 'En tu billetera', lost: 'No se pudo cargar tu saldo.', again: 'Intentar de nuevo',
  amount: '¿Cuánto?', inMoney: 'Mostrar en', all: 'Todo', half: 'La mitad', from: '¿De qué parte?', to: '¿Adónde lo enviamos?', noTo: 'Primero dinos adónde debe ir tu dinero.', add: 'Añadir una cuenta', other: 'Cambiar mis cuentas', toLost: 'No se pudieron cargar tus cuentas. Están a salvo.', love: '¿Dar un poco?', loveLine: 'Ayuda a familias con gastos médicos, escuela y comida para los niños.', own: (c) => `Otra cantidad, en ${c}`, learn: 'Qué hacemos con ello',
  goOn: 'Continuar', next: 'Después te enviamos un código por correo. Nada sale de tu billetera hasta que lo escribas.', wait: 'Un momento', check: 'Comprobando tu cuenta',
  two: 'Primero, un segundo {candado}', twoLine: 'Tu billetera guarda dinero real, por eso para retirar hace falta el acceso en dos pasos: un código de una aplicación o de tu correo. Lleva un minuto. Tu dinero sigue a salvo.', twoGo: 'Activarlo', later: 'Ahora no',
  rates: 'Sin tipo de cambio ahora', ratesLine: 'Necesitamos el cambio de hoy para calcular tu suma y no se cargó. No se envió nada y tu dinero sigue igual.', usd: 'Mostrar en USD',
  code: 'Escribe el {código}', codeLine: (d) => `Enviamos seis cifras a ${d}.`, mail: 'tu correo', slip: 'Tu comprobante', fee: 'Comisión', gift: 'Donación', get: 'Recibes', resend: 'Enviar otro código', resendIn: (t) => `Otro código en ${t}`, sending: 'Enviando', left: (n) => (n === 1 ? 'Queda un intento' : `Quedan ${n} intentos`), confirm: 'Retirar ahora', checking: 'Comprobando', back: 'Atrás',
  done: 'Ya está en {camino}', doneLine: 'La suma queda apartada en tu billetera. Nuestro equipo mira cada retiro antes de pagarlo y te avisamos en cuanto se envíe.', ok: 'Listo',
  kyc: 'Primero, demuestra que eres {tú}', kycLine: 'Comprobamos una vez quién eres, para que nadie más se lleve tu dinero.', kycGo: 'Comprobar mi identidad', no: 'No funcionó', close: 'Cerrar',
};
export const WITHDRAW_WORDS = { en, fr, es };
export const useWithdrawWords = () => WITHDRAW_WORDS[useLanguage((s) => s.language)];
