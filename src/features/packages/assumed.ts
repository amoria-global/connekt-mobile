import type { AssumedField, ExtractedAiPackageDraft } from './api';

const LABEL: Record<AssumedField, string> = {
  durationHours: 'hours',
  includedPhotos: 'photos',
  includedVideos: 'videos',
  deliveryDays: 'delivery days',
};

/** "We filled in typical hours and photos. Check them against your brochure." or '' when nothing was guessed. */
export function assumedNote(fields: readonly AssumedField[] | undefined): string {
  const names = (fields ?? []).map((f) => LABEL[f]);
  if (names.length === 0) return '';
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Your brochure did not say the ${list}, so we filled in typical values. Please check them.`;
}

/** How many packages in a reading carry at least one guessed number. */
export function countWithAssumed(drafts: readonly ExtractedAiPackageDraft[]): number {
  return drafts.filter((d) => (d.assumedFields ?? []).length > 0).length;
}

/** Once the photographer edits a guessed number it is theirs, so it stops being marked. */
export function withoutAssumed(
  draft: ExtractedAiPackageDraft,
  patch: Partial<ExtractedAiPackageDraft>,
): Partial<ExtractedAiPackageDraft> {
  const current = draft.assumedFields ?? [];
  if (current.length === 0) return patch;
  const edited = (Object.keys(LABEL) as AssumedField[]).filter((k) => k in patch);
  if (edited.length === 0) return patch;
  return { ...patch, assumedFields: current.filter((f) => !edited.includes(f)) };
}

/** Plain progress words for the wait while the reader works, by seconds elapsed. */
export function readingStage(seconds: number): string {
  if (seconds < 3) return 'Preparing your file';
  if (seconds < 20) return 'Reading your packages';
  if (seconds < 40) return 'Still reading, long price lists take a little longer';
  return 'Almost there, thank you for waiting';
}
