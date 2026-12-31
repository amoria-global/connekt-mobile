
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { asMoments, isWedding, lookOf, type Look, type Named } from './naming';

const Moments = createContext(false);
const Style = createContext<Look>('love');
/** Everything inside speaks of wishes at a wedding and of moments at any other event. Outside of one, the word is wishes. */
export function Naming({ event, children }: { event?: Named | null; children: ReactNode }) {
  return <Moments.Provider value={!!event && !isWedding(event)}><Style.Provider value={lookOf(event)}>{children}</Style.Provider></Moments.Provider>;
}
export const useMoments = () => useContext(Moments);
/** With hearts, light, or calm (naming.ts). */
export const useLook = () => useContext(Style);
/** Turns one of our own sentences into the words of this event. Never give it something a guest wrote. */
export function useSay() {
  const m = useContext(Moments);
  return useCallback((text: string) => (m ? asMoments(text) : text), [m]);
}
