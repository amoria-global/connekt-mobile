/**
 * Everything the sign-in pages can answer, in French and Spanish. The server answers in English only, so its own
 * sentences are here as well, word for word. An unknown sentence is shown as it came.
 */
type Two = { fr: string; es: string };
export const SIGN_IN_STRINGS: Record<string, Two> = {
  'All fields are required.': { fr: 'Remplissez tous les champs.', es: 'Completa todos los campos.' },
  'Use at least 8 characters, including a letter, a number and one of @!#$%^&*=+': { fr: 'Au moins 8 caractères, dont une lettre, un chiffre et un signe parmi @!#$%^&*=+', es: 'Al menos 8 caracteres, con una letra, un número y uno de estos signos: @!#$%^&*=+' },
  '8+ chars, a letter, a number and a symbol': { fr: '8 caractères, une lettre, un chiffre, un signe', es: '8 caracteres, una letra, un número y un signo' },
  'Paste the link from your email, or the SMS code': { fr: 'Le lien de l’e-mail ou le code reçu par SMS', es: 'El enlace del correo o el código del SMS' },
  'Something went wrong. Please try again.': { fr: 'Un problème est survenu. Réessayez.', es: 'Algo salió mal. Inténtalo de nuevo.' },
  'That code did not work.': { fr: 'Ce code ne marche pas.', es: 'Ese código no funciona.' },
  'Sign in with an email code': { fr: 'Se connecter avec un code', es: 'Entrar con un código' },
  'For invited team members. We will send a six-digit code to your email. It expires in 5 minutes.': { fr: 'Pour les membres invités d’une équipe. Nous envoyons un code à six chiffres à votre e-mail. Il expire au bout de 5 minutes.', es: 'Para miembros invitados de un equipo. Enviamos un código de seis cifras a tu correo. Caduca a los 5 minutos.' },
  'Send code': { fr: 'Envoyer le code', es: 'Enviar el código' },
  'Six-digit code': { fr: 'Code à six chiffres', es: 'Código de seis cifras' },
  'This is only for invited team members. If you forgot your password, reset it instead.': { fr: 'Réservé aux membres invités d’une équipe. Mot de passe oublié ? Réinitialisez-le.', es: 'Solo para miembros invitados de un equipo. Si olvidaste tu contraseña, restablécela.' },
  'Forgot your password?': { fr: 'Mot de passe oublié ?', es: '¿Olvidaste tu contraseña?' },
  'Use my password instead': { fr: 'Utiliser mon mot de passe', es: 'Usar mi contraseña' },
  'Send a new code': { fr: 'Envoyer un nouveau code', es: 'Enviar un código nuevo' },
  'Email is required': { fr: 'Écrivez votre e-mail', es: 'Escribe tu correo' },
  'Enter a valid email address': { fr: 'Cette adresse e-mail n’est pas valide', es: 'Este correo no es válido' },
  'Password is required': { fr: 'Écrivez votre mot de passe', es: 'Escribe tu contraseña' },
  'Cancel posting my event': { fr: 'Ne plus publier mon événement', es: 'Cancelar la publicación de mi evento' },
  'Team member? Sign in with an email code': { fr: 'Membre d’une équipe ? Connectez-vous avec un code', es: '¿Eres de un equipo? Entra con un código' },
  'First name is required': { fr: 'Écrivez votre prénom', es: 'Escribe tu nombre' },
  'Last name is required': { fr: 'Écrivez votre nom', es: 'Escribe tu apellido' },
  'Use at least 8 characters': { fr: 'Au moins 8 caractères', es: 'Al menos 8 caracteres' },
  'Enter a valid phone number': { fr: 'Ce numéro de téléphone n’est pas valide', es: 'Este número de teléfono no es válido' },
  'e.g. Lume Creatives': { fr: 'par exemple Lume Creatives', es: 'por ejemplo Lume Creatives' },
  'This verification session has expired. Go back and sign in again to get a new code.': { fr: 'Cette vérification a expiré. Revenez en arrière et reconnectez-vous pour recevoir un nouveau code.', es: 'Esta verificación ha caducado. Vuelve atrás y entra de nuevo para recibir otro código.' },
  'Verification failed. Try again.': { fr: 'La vérification a échoué. Réessayez.', es: 'La verificación falló. Inténtalo de nuevo.' },
  'Could not resend the code. Please try again.': { fr: 'Le code n’a pas pu être renvoyé. Réessayez.', es: 'No se pudo reenviar el código. Inténtalo de nuevo.' },
  'Resend code in': { fr: 'Nouveau code dans', es: 'Nuevo código en' },
  'We sent a 6-digit code to your email.': { fr: 'Nous avons envoyé un code à 6 chiffres à votre e-mail.', es: 'Enviamos un código de 6 cifras a tu correo.' },
  'Authenticator app': { fr: 'Application d’authentification', es: 'App de autenticación' },
  'Email code': { fr: 'Code par e-mail', es: 'Código por correo' },
  'Please verify your email to continue.': { fr: 'Vérifiez votre e-mail pour continuer.', es: 'Verifica tu correo para continuar.' },
  'Login failed. Check your email and password.': { fr: 'Connexion refusée. Vérifiez votre e-mail et votre mot de passe.', es: 'No pudimos entrar. Revisa tu correo y tu contraseña.' },
  'You must change your password to continue.': { fr: 'Changez votre mot de passe pour continuer.', es: 'Cambia tu contraseña para continuar.' },
  'Could not create your account. Please try again.': { fr: 'Votre compte n’a pas pu être créé. Réessayez.', es: 'No se pudo crear tu cuenta. Inténtalo de nuevo.' },
  'That code is invalid or expired.': { fr: 'Ce code est faux ou a expiré.', es: 'Ese código es incorrecto o ha caducado.' },
  'That code is invalid or has expired.': { fr: 'Ce code est faux ou a expiré.', es: 'Ese código es incorrecto o ha caducado.' },
  'That code is invalid.': { fr: 'Ce code est faux.', es: 'Ese código es incorrecto.' },
  'We could not send a new code. Please try again.': { fr: 'Nous n’avons pas pu envoyer un nouveau code. Réessayez.', es: 'No pudimos enviar otro código. Inténtalo de nuevo.' },
  'We could not send a reset link. Check the email and try again.': { fr: 'Nous n’avons pas pu envoyer le lien. Vérifiez l’e-mail et réessayez.', es: 'No pudimos enviar el enlace. Revisa el correo e inténtalo de nuevo.' },
  'That code is invalid or has expired. Please request a new one.': { fr: 'Ce code est faux ou a expiré. Demandez-en un nouveau.', es: 'Ese código es incorrecto o ha caducado. Pide otro.' },
  'Password reset failed. Please try again.': { fr: 'Le mot de passe n’a pas pu être changé. Réessayez.', es: 'No se pudo cambiar la contraseña. Inténtalo de nuevo.' },
  'Could not read your Google profile.': { fr: 'Votre profil Google n’a pas pu être lu.', es: 'No se pudo leer tu perfil de Google.' },
  'Google sign-in failed. Please try again.': { fr: 'La connexion avec Google a échoué. Réessayez.', es: 'No se pudo entrar con Google. Inténtalo de nuevo.' },
  'Apple sign-in failed. Please try again.': { fr: 'La connexion avec Apple a échoué. Réessayez.', es: 'No se pudo entrar con Apple. Inténtalo de nuevo.' },
  'Choose how you will use Connekyt to continue.': { fr: 'Choisissez comment vous utiliserez Connekyt pour continuer.', es: 'Elige cómo usarás Connekyt para continuar.' },
  'Could not set up your access. Please try again.': { fr: 'Votre accès n’a pas pu être préparé. Réessayez.', es: 'No se pudo preparar tu acceso. Inténtalo de nuevo.' },
  'Please try again in a few minutes.': { fr: 'Réessayez dans quelques minutes.', es: 'Inténtalo de nuevo en unos minutos.' },
  'We could not send a code. Try again.': { fr: 'Nous n’avons pas pu envoyer de code. Réessayez.', es: 'No pudimos enviar un código. Inténtalo de nuevo.' },
  'Choose a username.': { fr: 'Choisissez un nom pour les clients.', es: 'Elige un nombre para los clientes.' },
  'Use letters, numbers, spaces and . _ - \' & only, and start with a letter or number.': { fr: 'Seulement des lettres, des chiffres, des espaces et . _ - \' &, en commençant par une lettre ou un chiffre.', es: 'Solo letras, números, espacios y . _ - \' &, y empieza con una letra o un número.' },
  'A username cannot be an email address or a link.': { fr: 'Ce nom ne peut pas être un e-mail ou un lien.', es: 'Este nombre no puede ser un correo ni un enlace.' },
  'Two-factor authentication is required.': { fr: 'Une deuxième vérification est nécessaire.', es: 'Hace falta una segunda verificación.' },

  // The server's own sentences.
  'Invalid credentials': { fr: 'E-mail ou mot de passe incorrect.', es: 'Correo o contraseña incorrectos.' },
  'Account is locked due to multiple failed login attempts': { fr: 'Ce compte est bloqué après plusieurs essais manqués.', es: 'Esta cuenta está bloqueada por varios intentos fallidos.' },
  'Account is locked due to multiple failed login attempts.': { fr: 'Ce compte est bloqué après plusieurs essais manqués.', es: 'Esta cuenta está bloqueada por varios intentos fallidos.' },
  'Account is locked. Please contact support.': { fr: 'Ce compte est bloqué. Écrivez à l’assistance.', es: 'Esta cuenta está bloqueada. Escribe a soporte.' },
  'Too many login attempts. Please try again later.': { fr: 'Trop d’essais. Réessayez plus tard.', es: 'Demasiados intentos. Inténtalo más tarde.' },
  'Too many attempts. Please try again later.': { fr: 'Trop d’essais. Réessayez plus tard.', es: 'Demasiados intentos. Inténtalo más tarde.' },
  'This account has been deactivated. Contact the account owner or Connekyt support.': { fr: 'Ce compte a été désactivé. Écrivez au propriétaire du compte ou à l’assistance de Connekyt.', es: 'Esta cuenta está desactivada. Escribe al dueño de la cuenta o al soporte de Connekyt.' },
  'An account with this email already exists. Sign in with your password to continue.': { fr: 'Cet e-mail a déjà un compte. Connectez-vous avec votre mot de passe.', es: 'Este correo ya tiene una cuenta. Entra con tu contraseña.' },
  'This email already exists. Please log in to use your account.': { fr: 'Cet e-mail a déjà un compte. Connectez-vous.', es: 'Este correo ya tiene una cuenta. Entra con ella.' },
  'This phone number already exists. Please log in to use your account.': { fr: 'Ce numéro a déjà un compte. Connectez-vous.', es: 'Este número ya tiene una cuenta. Entra con ella.' },
  'This username already exists. Please log in to use your account.': { fr: 'Ce nom est déjà pris. Choisissez-en un autre ou connectez-vous.', es: 'Ese nombre ya está en uso. Elige otro o entra en tu cuenta.' },
  'The two passwords do not match.': { fr: 'Les deux mots de passe sont différents.', es: 'Las dos contraseñas no coinciden.' },
  'Your session has expired. Sign in again, or use Forgot password to reset by email.': { fr: 'Votre session a expiré. Reconnectez-vous ou réinitialisez votre mot de passe.', es: 'Tu sesión ha caducado. Entra de nuevo o restablece tu contraseña.' },
  'Please wait before asking for another code.': { fr: 'Attendez un peu avant de demander un autre code.', es: 'Espera un poco antes de pedir otro código.' },
  'That code has expired. Ask for a new one.': { fr: 'Ce code a expiré. Demandez-en un nouveau.', es: 'Ese código ha caducado. Pide otro.' },
  'We could not send a code for this account.': { fr: 'Nous n’avons pas pu envoyer de code pour ce compte.', es: 'No pudimos enviar un código a esta cuenta.' },
  'Your account is saved, but we cannot send another code just now. Try again later.': { fr: 'Votre compte est enregistré, mais nous ne pouvons pas envoyer un autre code maintenant. Réessayez plus tard.', es: 'Tu cuenta está guardada, pero ahora no podemos enviar otro código. Inténtalo más tarde.' },
};

const PATTERNS: [RegExp, (m: RegExpExecArray) => Two][] = [
  [/^Too many wrong codes\. Try again in (.+)\.$/, (m) => ({ fr: `Trop de codes faux. Réessayez dans ${m[1]}.`, es: `Demasiados códigos incorrectos. Inténtalo en ${m[1]}.` })],
  [/^(\d+) attempts? left$/, (m) => ({ fr: m[1] === '1' ? 'Il reste 1 essai' : `Il reste ${m[1]} essais`, es: m[1] === '1' ? 'Queda 1 intento' : `Quedan ${m[1]} intentos` })],
  [/^We sent a 6-digit code to (.+?)\.?$/, (m) => ({ fr: `Nous avons envoyé un code à 6 chiffres à ${m[1]}.`, es: `Enviamos un código de 6 cifras a ${m[1]}.` })],
  [/^If (.+) can sign in with a code, we sent one\. Check your inbox\.$/, (m) => ({ fr: `Si ${m[1]} peut se connecter avec un code, il vient de partir. Regardez votre boîte de réception.`, es: `Si ${m[1]} puede entrar con un código, ya lo enviamos. Mira tu correo.` })],
  [/^Send a new code in (.+)$/, (m) => ({ fr: `Nouveau code dans ${m[1]}`, es: `Nuevo código en ${m[1]}` })],
  [/^A new code has been sent to your (email|phone)\. Use the newest code/, (m) => ({ fr: `Un nouveau code est parti vers votre ${m[1] === 'email' ? 'e-mail. Utilisez le plus récent, les anciens ne marchent plus. Regardez aussi dans les indésirables.' : 'téléphone. Utilisez le plus récent, les anciens ne marchent plus.'}`, es: `Enviamos un código nuevo a tu ${m[1] === 'email' ? 'correo. Usa el más reciente, los anteriores ya no sirven. Mira también en spam.' : 'teléfono. Usa el más reciente, los anteriores ya no sirven.'}` })],
  [/^Your username needs at least (\d+) characters\.$/, (m) => ({ fr: `Ce nom doit avoir au moins ${m[1]} caractères.`, es: `Este nombre necesita al menos ${m[1]} caracteres.` })],
  [/^Your username can be at most (\d+) characters\.$/, (m) => ({ fr: `Ce nom peut avoir ${m[1]} caractères au plus.`, es: `Este nombre puede tener ${m[1]} caracteres como máximo.` })],
];

export function signInString(text: string, language: 'fr' | 'es'): string | undefined {
  const known = SIGN_IN_STRINGS[text];
  if (known) return known[language];
  for (const [shape, say] of PATTERNS) { const m = shape.exec(text); if (m) return say(m)[language]; }
  return undefined;
}
