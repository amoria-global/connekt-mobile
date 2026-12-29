import { statusTone } from '@/features/payments/statusBucket';
import { useLanguage } from '@/store/language';
import { StatusChip, type ChipTone } from './StatusChip';

const STATUS_TRANSLATIONS: Record<string, { fr: string; es: string; }> = {
  COMPLETED: { fr: 'Terminé', es: 'Completado' },
  PAID: { fr: 'Payé', es: 'Pagado' },
  SUCCESS: { fr: 'Réussi', es: 'Exitoso' },
  SUCCESSFUL: { fr: 'Réussi', es: 'Exitoso' },
  APPROVED: { fr: 'Approuvé', es: 'Aprobado' },
  ACCEPTED: { fr: 'Accepté', es: 'Aceptado' },
  CONFIRMED: { fr: 'Confirmé', es: 'Confirmado' },
  ACTIVE: { fr: 'Actif', es: 'Activo' },
  PUBLISHED: { fr: 'Publié', es: 'Publicado' },
  PENDING: { fr: 'En attente', es: 'Pendiente' },
  PROCESSING: { fr: 'En cours', es: 'Procesando' },
  UPCOMING: { fr: 'À venir', es: 'Próximo' },
  ONGOING: { fr: 'En cours', es: 'En curso' },
  DRAFT: { fr: 'Brouillon', es: 'Borrador' },
  FAILED: { fr: 'Échoué', es: 'Fallido' },
  REJECTED: { fr: 'Refusé', es: 'Rechazado' },
  DECLINED: { fr: 'Refusé', es: 'Rechazado' },
  CANCELLED: { fr: 'Annulé', es: 'Cancelado' },
  CANCELED: { fr: 'Annulé', es: 'Cancelado' },
  EXPIRED: { fr: 'Expiré', es: 'Expirado' },
  REFUNDED: { fr: 'Remboursé', es: 'Reembolsado' },
  PARTIALLY_PAID: { fr: 'Partiellement payé', es: 'Parcialmente pagado' },
};

/** On air or ongoing takes the broadcast red; other in-progress work takes the active cyan. */
const LIVE = new Set(['LIVE', 'STREAMING', 'ONGOING']);
const ACTIVE = new Set(['IN_PROGRESS']);

/** Maps a free-form status string to a chip tone (blue action, amber pending, cyan live). */
export function statusChipTone(status?: string): ChipTone {
  const key = (status ?? '').trim().toUpperCase().replace(/\s+/g, '_');
  if (LIVE.has(key)) return 'live';
  if (ACTIVE.has(key)) return 'active';
  switch (statusTone(status)) {
    case 'success': return 'success';
    case 'warning': return 'pending';
    case 'error': return 'error';
    default: return 'primary';
  }
}

export function StatusPill({ status }: { status?: string }) {
  const { language } = useLanguage();
  if (!status) return null;
  const key = status.trim().toUpperCase().replace(/\s+/g, '_');
  const translated =
    language !== 'en' && STATUS_TRANSLATIONS[key]
      ? STATUS_TRANSLATIONS[key][language]
      : status;
  // Capitalised here rather than by textTransform, which StatusChip does not apply.
  const label = translated.charAt(0).toUpperCase() + translated.slice(1).toLowerCase();
  return <StatusChip label={label} tone={statusChipTone(status)} dot />;
}
