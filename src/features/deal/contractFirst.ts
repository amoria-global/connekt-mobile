/**
 * Whether a booking made now is answered and signed before it is paid (GET /public/platform/config). No answer means "as usual":
 * the server leaves the payment out by itself when a contract comes first, so nobody can pay too early.
 */
import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';

let asked: Promise<boolean> | null = null;
export function contractFirst(): Promise<boolean> {
  asked ??= api.get<ApiEnvelope<{ booking?: { contractFirst?: boolean } }>>('/public/platform/config', { skipAuth: true })
    .then((r) => { if (r?.action !== 1) asked = null; return r?.action === 1 && r.data?.booking?.contractFirst === true; })
    .catch(() => { asked = null; return false; });
  return asked;
}
export function useContractFirst(wanted = true): boolean {
  const [first, setFirst] = useState(false);
  useEffect(() => { let here = true; if (wanted) void contractFirst().then((x) => { if (here) setFirst(x); }); return () => { here = false; }; }, [wanted]);
  return first;
}
