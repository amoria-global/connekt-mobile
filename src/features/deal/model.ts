/** The contract of a booking and its cases, as the server gives them (backend docs/CONTRACTS.md and docs/MONEY-RULES.md). Nothing is decided here. */
export type Party = 'CLIENT' | 'PHOTOGRAPHER';
export type Lang = 'en' | 'fr' | 'es';
export type Hand = { party: Party; name: string; signedAt: string };
export type Deal = {
  id: string; number: string; status: 'OPEN' | 'SIGNED' | 'VOID'; required: boolean; party: Party; eventId: string; eventTitle: string; sha256: string;
  text: Record<Lang, string>; signatures: Hand[]; canSign: boolean; portfolioOk?: boolean | null;
};
export type NoDeal = { status: 'NONE' | 'WAITING_FOR_ANSWER'; required: boolean };
export const isDeal = (d: Deal | NoDeal | null | undefined): d is Deal => !!d && 'text' in d;
/** The first payment is still shut: the photographer has not answered, or a signature is missing. */
export const isShut = (d: Deal | NoDeal | null): boolean => !!d && d.required && (isDeal(d) ? d.status === 'OPEN' : d.status === 'WAITING_FOR_ANSWER');

export type Offer = { possible: boolean; why: string | null; percent: number; rule: string; paid: number; back: number; currency: string | null };
export type Case = {
  id: string; number: string; kind: 'CANCEL' | 'COMPLAINT'; status: 'OPEN' | 'DECIDED' | 'CLOSED' | 'WITHDRAWN'; openedBy: string; note?: string | null; answer?: string | null;
  answerDue?: string | null; canAnswer: boolean; canWithdraw: boolean; percent?: number | null; decision?: string | null;
};
export type CaseLook = { on: boolean; party: Party; cancel: Offer; canComplain: boolean; cases: Case[] };

export type Piece = { kind: 'title' | 'part' | 'clause' | 'line'; text: string } | { kind: 'points'; items: string[] } | { kind: 'table'; rows: string[][] };
/** The six signs of the server's ContractText: # part, ## clause, "- " point, | row |, **strong**. Everything else is plain text. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    const last = out[out.length - 1];
    if (!l) continue;
    if (l.startsWith('- ')) {
      if (last?.kind === 'points') last.items.push(l.slice(2));
      else out.push({ kind: 'points', items: [l.slice(2)] });
    } else if (l.startsWith('|')) {
      const row = l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (last?.kind === 'table') last.rows.push(row);
      else out.push({ kind: 'table', rows: [row] });
    } else if (l.startsWith('## ')) out.push({ kind: 'clause', text: l.slice(3) });
    else if (l.startsWith('# ')) out.push({ kind: out.length ? 'part' : 'title', text: l.slice(2) });
    else out.push({ kind: 'line', text: l });
  }
  return out;
}

/** The server asks the same: a first and a last name, at least four letters. Without \p{L}: Hermes knows it, older engines may not. */
export function isFullName(s: string): boolean {
  const n = s.trim().replace(/\s+/g, ' ');
  const letters = [...n].filter((c) => c.toLowerCase() !== c.toUpperCase() || c.charCodeAt(0) > 0x2e80).length;
  return n.length >= 5 && n.length <= 160 && n.includes(' ') && letters >= 4;
}

/** The words of the dashboard mark one word with braces for the pen; here it is one plain sentence. */
export const plain = (s: string): string => s.replace(/[{}]/g, '');

/** A payment the server refused because a contract comes first: which event's contract to open. */
export function contractEvent(e: unknown): string | null {
  const body = (e as { body?: { errorCode?: unknown; eventId?: unknown } } | null)?.body;
  return body?.errorCode === 'CONTRACT_REQUIRED' && typeof body.eventId === 'string' && /^[\w-]+$/.test(body.eventId) ? body.eventId : null;
}
