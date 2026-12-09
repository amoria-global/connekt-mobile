import type { ExploreItem } from './api';

/** "Kigali Convention Centre (KCC)" reads "KCC" on a card; an album with no short form keeps its name. */
export function shortAlbum(title: string | null | undefined): string {
  const t = (title || '').trim();
  const m = /\(([^)]{2,12})\)\s*$/.exec(t);
  return m ? m[1].trim() : t;
}

const norm = (s: string) => s.trim().toLowerCase();

/**
 * The text under each card, the same rule as the website. An item's own title is shown as it is. An item with none
 * falls back to its album name with its place in the album ("KCC · 3/8"). Whatever still repeats another card gets its
 * album position, then its creator, then a running number, so no two cards in a list say the same thing.
 */
export function cardTitles(items: ExploreItem[], fallback: (it: ExploreItem) => string): Map<string, string> {
  const out = new Map<string, string>();
  for (const it of items) {
    const a = it.album;
    const own = it.titleIsOwn !== false && !!it.title && !(a && norm(it.title) === norm(a.title || ''));
    if (own) { out.set(it.id, it.title); continue; }
    const name = shortAlbum(a?.title || it.title) || fallback(it);
    out.set(it.id, a && a.count > 1 ? `${name} · ${a.position}/${a.count}` : name);
  }
  const count = () => {
    const m = new Map<string, number>();
    for (const v of out.values()) m.set(norm(v), (m.get(norm(v)) || 0) + 1);
    return m;
  };
  const seen = count();
  for (const it of items) {
    const v = out.get(it.id) as string;
    if ((seen.get(norm(v)) || 0) < 2) continue;
    const a = it.album;
    if (a && a.count > 1 && !v.endsWith(`${a.position}/${a.count}`)) out.set(it.id, `${v} · ${a.position}/${a.count}`);
    else if (it.creatorName) out.set(it.id, `${v} · ${it.creatorName}`);
  }
  const left = count();
  const again = new Map<string, number>();
  for (const it of items) {
    const v = out.get(it.id) as string;
    if ((left.get(norm(v)) || 0) < 2) continue;
    const n = (again.get(norm(v)) || 0) + 1;
    again.set(norm(v), n);
    if (n > 1) out.set(it.id, `${v} (${n})`);
  }
  return out;
}

/** "6000 × 4000 px" and "24 MP" for the ORIGINAL file (what the buyer receives), or null when it was not measured. */
export function originalSpec(it: ExploreItem): { dims: string; mp: string; format: string | null } | null {
  const o = it.original;
  if (!o || !(o.width > 0) || !(o.height > 0)) return null;
  const mp = o.megapixels >= 10 ? Math.round(o.megapixels) : Math.round(o.megapixels * 10) / 10;
  return { dims: `${o.width} × ${o.height} px`, mp: `${mp} MP`, format: o.format };
}

/** A creator name stored in capitals reads as "Sky Edition Visual Arts"; a name with any lower case letter is left alone. */
export function niceName(name: string): string {
  const t = (name || '').trim();
  if (!t || t !== t.toUpperCase() || t === t.toLowerCase()) return t;
  return t.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
}

/** "2d 4h", "5h 12m", "9m 30s": the time left before a link stops working. Empty once it has passed. */
export function timeLeft(ms: number): string {
  if (!(ms > 0)) return '';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(s % 60).padStart(2, '0')}s`;
}
