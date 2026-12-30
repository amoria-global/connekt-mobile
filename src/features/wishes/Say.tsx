
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { asMoments, isWedding, type Named } from './naming';

const Moments = createContext(false);
/** Everything inside speaks of wishes at a wedding and of moments at any other event. Outside of one, the word is wishes. */
export function Naming({ event, children }: { event?: Named | null; children: ReactNode }) {
  return <Moments.Provider value={!!event && !isWedding(event)}>{children}</Moments.Provider>;
}
export const useMoments = () => useContext(Moments);
/** Turns one of our own sentences into the words of this event. Never give it something a guest wrote. */
export function useSay() {
  const m = useContext(Moments);
  return useCallback((text: string) => (m ? asMoments(text) : text), [m]);
}
