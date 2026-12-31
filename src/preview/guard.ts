/**
 * The preview must not be able to change anything real. The addresses already lead to the pretend server; this is the lock behind it:
 * whatever the code asks for, a request to one of our real servers never leaves the phone.
 */
const REAL = /(^|\.)(connekyt\.com|cloudflarestream\.com|videodelivery\.net)$/i;

export function isReal(url: unknown): boolean {
  const text = typeof url === 'string' ? url : ((url as { url?: string; href?: string } | null)?.url ?? (url as { href?: string } | null)?.href ?? '');
  const host = /^(?:https?|wss?):\/\/(?:[^/?#@]*@)?([^/?#:]+)/i.exec(text)?.[1];
  return !!host && REAL.test(host);
}

const no = (url: unknown) => {
  const text = `The preview does not talk to the real Connekyt: ${String((url as { url?: string })?.url ?? url).split('?')[0]}`;
  console.warn(text);
  return new Error(text);
};

type Place = { fetch: typeof fetch; XMLHttpRequest?: { prototype: { open: (...a: unknown[]) => unknown } }; WebSocket?: unknown };
export function guard(place: Place = globalThis as unknown as Place): void {
  const ask = place.fetch;
  place.fetch = ((input: RequestInfo | URL, init?: RequestInit) => (isReal(input) ? Promise.reject(no(input)) : ask(input, init))) as typeof fetch;
  const proto = place.XMLHttpRequest?.prototype;
  if (proto) {
    const open = proto.open;
    proto.open = function guarded(this: unknown, ...a: unknown[]) { if (isReal(a[1])) throw no(a[1]); return open.apply(this, a); };
  }
}
