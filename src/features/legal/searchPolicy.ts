/**
 * Search over a policy page's sections. Every word the visitor types must appear in the section (any order,
 * ignoring case and accents). Title hits weigh more than body hits so "refund" lists the Refund section first.
 */
export interface PolicySection {
  id?: string;
  title: string;
  content: string;
}


export interface PolicyHit {
  index: number;
  title: string;
  score: number;
  snippet: string;
}

const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function searchTerms(query: string): string[] {
  return fold(query).split(/\s+/).filter((t) => t.length > 0);
}

function countOf(haystack: string, term: string): number {
  let n = 0;
  let from = 0;
  for (;;) {
    const at = haystack.indexOf(term, from);
    if (at < 0) return n;
    n += 1;
    from = at + term.length;
  }
}

function snippetAround(content: string, terms: string[]): string {
  const flat = content.replace(/\s+/g, ' ').trim();
  const folded = fold(flat);
  let first = -1;
  for (const t of terms) {
    const at = folded.indexOf(t);
    if (at >= 0 && (first < 0 || at < first)) first = at;
  }
  if (first < 0) return flat.slice(0, 140);
  const start = Math.max(0, first - 50);
  const end = Math.min(flat.length, first + 110);
  return `${start > 0 ? '...' : ''}${flat.slice(start, end)}${end < flat.length ? '...' : ''}`;
}

export function searchPolicy(sections: PolicySection[], query: string): PolicyHit[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const hits: PolicyHit[] = [];
  sections.forEach((s, index) => {
    const text = s.content;
    const title = fold(s.title);
    const body = fold(text);
    let score = 0;
    for (const t of terms) {
      const inTitle = countOf(title, t);
      const inBody = countOf(body, t);
      if (inTitle + inBody === 0) return;
      score += inTitle * 5 + inBody;
    }
    hits.push({ index, title: s.title, score, snippet: snippetAround(text, terms) });
  });
  return hits.sort((a, b) => b.score - a.score || a.index - b.index);
}

/** Splits text into plain and matching runs so the caller can wrap the matches. Accent-insensitive. */
export function splitByTerms(text: string, terms: string[]): { text: string; match: boolean }[] {
  if (terms.length === 0 || text.length === 0) return [{ text, match: false }];
  const folded = fold(text);
  if (folded.length !== text.length) return [{ text, match: false }];
  const mark = new Array<boolean>(text.length).fill(false);
  for (const t of terms) {
    let from = 0;
    for (;;) {
      const at = folded.indexOf(t, from);
      if (at < 0) break;
      for (let i = at; i < at + t.length; i += 1) mark[i] = true;
      from = at + t.length;
    }
  }
  const out: { text: string; match: boolean }[] = [];
  let start = 0;
  for (let i = 1; i <= text.length; i += 1) {
    if (i === text.length || mark[i] !== mark[start]) {
      out.push({ text: text.slice(start, i), match: mark[start] });
      start = i;
    }
  }
  return out;
}
