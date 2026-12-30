import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';

export interface Tone { dark?: boolean; ink?: string; title?: string; script?: string; rule?: string }
export interface Design { id: string; recommended?: boolean; tone?: Tone }
type Catalogue = { suggestions?: unknown; templates?: unknown; defaultTemplate?: string };
const HEX = new RegExp('^#[0-9a-f]{6}$', 'i');
const ink = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? v : undefined);

/** The designs the server offers for this event, the best first, and lines somebody can borrow. Writing works without them. */
export function useCards(eventId: string): { designs: Design[]; lines: string[] } {
  const [got, setGot] = useState<{ designs: Design[]; lines: string[] }>({ designs: [], lines: [] });
  useEffect(() => {
    if (!eventId) return;
    let live = true;
    api
      .get<ApiEnvelope<Catalogue>>(`/public/events/${encodeURIComponent(eventId)}/wish-cards/templates`, { skipAuth: true })
      .then((res) => {
        if (!live || res?.action !== 1) return;
        const all = (Array.isArray(res.data?.templates) ? res.data.templates : []) as (Design & { tone?: Record<string, unknown> })[];
        const designs = all
          .filter((d) => typeof d?.id === 'string')
          .map((d) => ({ id: d.id, recommended: d.recommended === true, tone: d.tone ? { dark: d.tone.dark === true, ink: ink(d.tone.ink), title: ink(d.tone.title), script: ink(d.tone.script), rule: ink(d.tone.rule) } : undefined }))
          .sort((a, b) => Number(b.id === res.data?.defaultTemplate) - Number(a.id === res.data?.defaultTemplate) || Number(b.recommended) - Number(a.recommended));
        const lines = (Array.isArray(res.data?.suggestions) ? res.data.suggestions : []).filter((l): l is string => typeof l === 'string');
        setGot({ designs, lines });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [eventId]);
  return got;
}
