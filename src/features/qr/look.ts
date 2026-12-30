import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import { env } from '@/config/env';
import { lightPalette } from '@/theme';
import type { ApiEnvelope } from '@/types';
import type { QrShape } from './brandedQr';

/**
 * The look a host gave to the QR codes of an event: their logo, a colour, a shape, a few words. The server decides what is allowed, so every code
 * still scans, and no look can change what a code opens. Anything that goes wrong means the Connekyt look, never no code. Same as on the web
 * (knockout, lib/qr/look.ts).
 */
export interface QrLook { custom: boolean; forAll: boolean; logo: string | null; colour: string; shape: QrShape; caption: string | null }
export const PLAIN: QrLook = { custom: false, forAll: false, logo: null, colour: lightPalette.primary, shape: 'SQUARE', caption: null };
const HEX = new RegExp('^#[0-9a-f]{6}$', 'i');
const LOGO = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

export function readLook(d: unknown): QrLook {
  const o = (d ?? {}) as Record<string, unknown>;
  return {
    custom: o.custom === true,
    forAll: o.forAll === true,
    logo: typeof o.logo === 'string' && LOGO.test(o.logo) ? o.logo : null,
    colour: typeof o.colour === 'string' && HEX.test(o.colour) ? o.colour : PLAIN.colour,
    shape: o.shape === 'SOFT' || o.shape === 'DOTS' ? o.shape : 'SQUARE',
    caption: typeof o.caption === 'string' && o.caption.trim() ? o.caption.trim().slice(0, 28) : null,
  };
}

const kept = new Map<string, Promise<QrLook>>();
const watchers = new Set<() => void>();
/** After a host saved a look: every code on the screen asks again. */
export function forgetLooks() {
  kept.clear();
  watchers.forEach((w) => w());
}

export function lookOf(eventId: string): Promise<QrLook> {
  let k = kept.get(eventId);
  if (!k) {
    k = api
      .get<ApiEnvelope<unknown>>(`/public/events/${encodeURIComponent(eventId)}/qr-design`, { skipAuth: true })
      .then((r) => (r?.action === 1 ? readLook(r.data) : PLAIN))
      .catch(() => {
        kept.delete(eventId);
        return PLAIN;
      });
    kept.set(eventId, k);
  }
  return k;
}

export function useQrLook(eventId?: string): QrLook {
  const [look, setLook] = useState(PLAIN);
  useEffect(() => {
    if (!eventId) return;
    let on = true;
    const ask = () => void lookOf(eventId).then((l) => on && setLook(l));
    ask();
    watchers.add(ask);
    return () => {
      on = false;
      watchers.delete(ask);
    };
  }, [eventId]);
  return eventId ? look : PLAIN;
}

/** The finished code as the server prints it, with the words under it. Null for a link that is neither the event page nor its wish page. */
export function printedCodeUrl(eventId: string, link: string): string | null {
  const wish = link.includes('/wish/');
  if (!wish && !link.includes('/events/view-event?id=')) return null;
  const from = wish ? /[?&]from=([^&]+)/.exec(link)?.[1] : undefined;
  return `${env.apiBaseUrl}/public/events/${encodeURIComponent(eventId)}/qr-design/code?page=${wish ? 'wish' : 'event'}&w=1200${from ? `&from=${from}` : ''}`;
}
