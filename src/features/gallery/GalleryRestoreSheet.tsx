/** In-app checkout for restoring an archived standalone album. See `restore.ts`. */
import { CheckoutSheet, type StartInput } from '@/features/payments/CheckoutSheet';
import { startGalleryRestore } from './restore';

export function GalleryRestoreSheet({
  visible,
  onClose,
  onSettled,
  albumId,
  title,
  amountLabel,
}: {
  visible: boolean;
  onClose: () => void;
  /** Fires once when the payment is confirmed, so the caller can refresh. */
  onSettled?: () => void;
  albumId: string;
  title: string;
  /** Display only. The server decides what is charged. */
  amountLabel?: string;
}) {
  return (
    <CheckoutSheet
      visible={visible}
      onClose={onClose}
      onSettled={onSettled}
      resetKey={`restore:${albumId}`}
      start={(input: StartInput) => startGalleryRestore(albumId, input)}
      title={title}
      subtitle="Restore album"
      amountLabel={amountLabel}
    />
  );
}
