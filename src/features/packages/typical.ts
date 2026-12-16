import type { ServiceType } from './api';

/**
 * Typical package contents by session and tier, so a photographer creating a package by hand only has to
 * enter a price. Every number stays editable; these are starting points, never a promise to a client.
 */
export type TypicalPackage = {
  durationHours: number;
  includedPhotos: number;
  includedVideos: number;
  deliveryDays: number;
  items: string[];
};

type Numbers = Omit<TypicalPackage, 'items'>;

const OUTDOOR: Record<string, Numbers> = {
  Diamond: { durationHours: 10, includedPhotos: 500, includedVideos: 2, deliveryDays: 10 },
  Gold: { durationHours: 8, includedPhotos: 350, includedVideos: 1, deliveryDays: 7 },
  Silver: { durationHours: 6, includedPhotos: 250, includedVideos: 1, deliveryDays: 7 },
  Premium: { durationHours: 5, includedPhotos: 200, includedVideos: 0, deliveryDays: 5 },
  Basic: { durationHours: 4, includedPhotos: 120, includedVideos: 0, deliveryDays: 5 },
};

const STUDIO: Record<string, Numbers> = {
  Diamond: { durationHours: 3, includedPhotos: 80, includedVideos: 1, deliveryDays: 3 },
  Gold: { durationHours: 2, includedPhotos: 50, includedVideos: 0, deliveryDays: 3 },
  Silver: { durationHours: 1, includedPhotos: 30, includedVideos: 0, deliveryDays: 3 },
  Premium: { durationHours: 1, includedPhotos: 20, includedVideos: 0, deliveryDays: 2 },
  Basic: { durationHours: 1, includedPhotos: 10, includedVideos: 0, deliveryDays: 2 },
};

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The lines shown under "What's included", written from the numbers so they always agree with them. */
export function typicalItems(session: ServiceType, n: Numbers): string[] {
  const items = [
    session === 'STUDIO'
      ? `${plural(n.durationHours, 'hour', 'hours')} indoor studio session`
      : `${plural(n.durationHours, 'hour', 'hours')} outdoor event coverage`,
    `${n.includedPhotos} edited high-resolution photos`,
  ];
  if (n.includedVideos > 0) items.push(plural(n.includedVideos, 'edited video', 'edited videos'));
  items.push(`Delivery within ${plural(n.deliveryDays, 'day', 'days')}`);
  return items;
}

/** A tier that is not one of the five standard names (a custom title) starts from Gold. */
export function typicalPackage(session: ServiceType, tier: string | null | undefined): TypicalPackage {
  const table = session === 'STUDIO' ? STUDIO : OUTDOOR;
  const numbers = (tier && table[tier]) || table.Gold;
  return { ...numbers, items: typicalItems(session, numbers) };
}

export type ManualContents = {
  durationHours: string;
  includedPhotos: string;
  includedVideos: string;
  deliveryDays: string;
  items: string[];
};

export function contentsOf(p: TypicalPackage): ManualContents {
  return {
    durationHours: String(p.durationHours),
    includedPhotos: String(p.includedPhotos),
    includedVideos: String(p.includedVideos),
    deliveryDays: String(p.deliveryDays),
    items: p.items,
  };
}

/**
 * Moves the form from one typical package to another without overwriting anything the photographer typed:
 * a field follows the new preset only while it still equals the old preset's value.
 */
export function retarget(current: ManualContents, from: TypicalPackage, to: TypicalPackage): ManualContents {
  const a = contentsOf(from);
  const b = contentsOf(to);
  const pick = (k: 'durationHours' | 'includedPhotos' | 'includedVideos' | 'deliveryDays') =>
    current[k].trim() === a[k] ? b[k] : current[k];
  const sameItems =
    current.items.length === a.items.length && current.items.every((line, i) => line === a.items[i]);
  return {
    durationHours: pick('durationHours'),
    includedPhotos: pick('includedPhotos'),
    includedVideos: pick('includedVideos'),
    deliveryDays: pick('deliveryDays'),
    items: sameItems ? b.items : current.items,
  };
}
