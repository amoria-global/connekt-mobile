/**
 * Referral strings that are not program wording: the sign-up field messages, the Share menu and the add-a-code flow.
 * All program wording (rates, milestones, the 3-step rule, policy) comes from the shared src/content/referralCopy.json
 * so the app, the dashboard, the landing, the Help article and the emails say the same thing.
 * Drafted translations, to be reviewed by a native speaker.
 */
export type ReferralStrings = typeof EN;
const EN = {
  "field": {
    "label": "Referral code or link (optional)",
    "placeholder": "e.g. ABCD2345",
    "checking": "Checking…",
    "applied": "Code applied: referred by {name}",
    "invalid": "This code isn't valid",
    "limit": "This referrer has reached their limit",
    "notEligible": "This referrer can't take new referrals right now",
    "self": "You can't use your own code",
    "mutual": "This code can't be used",
    "already": "Your account already has a referrer",
    "tooMany": "Too many attempts. Please wait a minute.",
    "error": "Couldn't check the code. You can continue without it.",
    "remove": "Remove",
    "policy": "How the referral program works"
  },
  "ui": {
    "menuAlbum": "Share your album",
    "menuProfile": "Share profile",
    "menuReferral": "Share referral link or code",
    "shareTitle": "Share",
    "yourCode": "Your code",
    "yourLink": "Your link",
    "referralsTitle": "Your referrals",
    "addCode": "Add a referral code",
    "addCodeHelp": "Enter the code or link of the photographer who referred you.",
    "confirmTitle": "Confirm your referrer",
    "referredBy": "Referred by {name}",
    "confirmWarning": "This can't be changed later.",
    "confirm": "Confirm",
    "cancel": "Cancel",
    "saved": "Referral code saved",
    "shareMessage": "Join me on Connekyt. Use my referral code {code}: {link}",
    "cardTitle": "Share & invite",
    "chipAlbum": "Album",
    "chipProfile": "Profile",
    "chipReferral": "Referral",
    "subAlbum": "Send an album link to your clients"
  }
} as const;
export const REFERRAL_I18N: Record<string, ReferralStrings> = {
  en: EN,
  fr: {
    "field": {
      "label": "Code ou lien de parrainage (facultatif)",
      "placeholder": "ex. ABCD2345",
      "checking": "Vérification…",
      "applied": "Code appliqué : parrainé par {name}",
      "invalid": "Ce code n'est pas valide",
      "limit": "Ce parrain a atteint sa limite",
      "notEligible": "Ce parrain ne peut pas accepter de nouveaux filleuls pour le moment",
      "self": "Vous ne pouvez pas utiliser votre propre code",
      "mutual": "Ce code ne peut pas être utilisé",
      "already": "Votre compte a déjà un parrain",
      "tooMany": "Trop de tentatives. Veuillez patienter une minute.",
      "error": "Impossible de vérifier le code. Vous pouvez continuer sans.",
      "remove": "Retirer",
      "policy": "Comment fonctionne le programme de parrainage"
    },
    "ui": {
      "menuAlbum": "Partager votre album",
      "menuProfile": "Partager le profil",
      "menuReferral": "Partager le lien ou code de parrainage",
      "shareTitle": "Partager",
      "yourCode": "Votre code",
      "yourLink": "Votre lien",
      "referralsTitle": "Vos filleuls",
      "addCode": "Ajouter un code de parrainage",
      "addCodeHelp": "Saisissez le code ou le lien du photographe qui vous a parrainé.",
      "confirmTitle": "Confirmez votre parrain",
      "referredBy": "Parrainé par {name}",
      "confirmWarning": "Ceci ne pourra plus être modifié.",
      "confirm": "Confirmer",
      "cancel": "Annuler",
      "saved": "Code de parrainage enregistré",
      "shareMessage": "Rejoignez-moi sur Connekyt. Utilisez mon code de parrainage {code} : {link}",
      "cardTitle": "Partager et inviter",
      "chipAlbum": "Album",
      "chipProfile": "Profil",
      "chipReferral": "Parrainage",
      "subAlbum": "Envoyez un lien d’album à vos clients"
    }
  } as unknown as ReferralStrings,
  es: {
    "field": {
      "label": "Código o enlace de referido (opcional)",
      "placeholder": "p. ej. ABCD2345",
      "checking": "Comprobando…",
      "applied": "Código aplicado: referido por {name}",
      "invalid": "Este código no es válido",
      "limit": "Este referidor alcanzó su límite",
      "notEligible": "Este referidor no puede aceptar nuevos referidos ahora",
      "self": "No puedes usar tu propio código",
      "mutual": "Este código no se puede usar",
      "already": "Tu cuenta ya tiene un referidor",
      "tooMany": "Demasiados intentos. Espera un minuto.",
      "error": "No se pudo comprobar el código. Puedes continuar sin él.",
      "remove": "Quitar",
      "policy": "Cómo funciona el programa de referidos"
    },
    "ui": {
      "menuAlbum": "Compartir tu álbum",
      "menuProfile": "Compartir perfil",
      "menuReferral": "Compartir enlace o código de referido",
      "shareTitle": "Compartir",
      "yourCode": "Tu código",
      "yourLink": "Tu enlace",
      "referralsTitle": "Tus referidos",
      "addCode": "Añadir un código de referido",
      "addCodeHelp": "Introduce el código o enlace del fotógrafo que te refirió.",
      "confirmTitle": "Confirma a tu referidor",
      "referredBy": "Referido por {name}",
      "confirmWarning": "Esto no se podrá cambiar después.",
      "confirm": "Confirmar",
      "cancel": "Cancelar",
      "saved": "Código de referido guardado",
      "shareMessage": "Únete a mí en Connekyt. Usa mi código de referido {code}: {link}",
      "cardTitle": "Compartir e invitar",
      "chipAlbum": "Álbum",
      "chipProfile": "Perfil",
      "chipReferral": "Referido",
      "subAlbum": "Envía un enlace de álbum a tus clientes"
    }
  } as unknown as ReferralStrings,
};
