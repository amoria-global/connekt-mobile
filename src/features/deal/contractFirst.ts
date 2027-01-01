/**
 * The house rules the server publishes (GET /public/platform/config). `contractFirst`: a booking made now is answered and signed before it is
 * paid. No answer means "as usual": the server leaves the payment out by itself when a contract comes first, so nobody can pay too early.
 */
import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';

type Rules = { booking?: { contractFirst?: boolean }; streaming?: { groupSize?: number } };
let asked: Promise<Rules> | null = null;
export function houseRules(): Promise<Rules> {
  asked ??= api.get<ApiEnvelope<Rules>>('/public/platform/config', { skipAuth: true })
    .then((r) => { if (r?.action !== 1) asked = null; return (r?.action === 1 && r.data) || {}; })
    .catch(() => { asked = null; return {}; });
  return asked;
}
export const contractFirst = () => houseRules().then((r) => r.booking?.contractFirst === true);
export function useHouseRules(wanted = true): Rules {
  const [rules, setRules] = useState<Rules>({});
  useEffect(() => { let here = true; if (wanted) void houseRules().then((x) => { if (here) setRules(x); }); return () => { here = false; }; }, [wanted]);
  return rules;
}
export const useContractFirst = (wanted = true) => useHouseRules(wanted).booking?.contractFirst === true;
