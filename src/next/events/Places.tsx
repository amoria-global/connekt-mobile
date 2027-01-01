/** Other prices for other places, for an event that is out already or for a package. What is sent is decided in event/geo-pricing.tsx. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useLanguage } from '@/store/language';
import { named } from '../home/parts';
import { Btn, Choice, Missing, Pen, Shape, T, useLook } from '../kit';
import { Page } from '../page';

const W = {
  en: { title: 'A price for every {place}', line: 'Somebody in Kigali and somebody in Paris need not pay the same.', pack: 'What this package costs, country by country.', which: 'Which event', base: (p: string) => `Everybody else pays ${p}.`, save: 'Save', saved: 'All saved', missing: 'What you set before could not be loaded.', again: 'Try again', none: 'You have no event yet. Make one first, then come back here.' },
  fr: { title: 'Un prix pour chaque {lieu}', line: 'Quelqu’un à Kigali et quelqu’un à Paris ne paient pas forcément pareil.', pack: 'Ce que coûte ce forfait, pays par pays.', which: 'Quel événement', base: (p: string) => `Tous les autres paient ${p}.`, save: 'Enregistrer', saved: 'Tout est enregistré', missing: 'Vos réglages n’ont pas pu être chargés.', again: 'Réessayer', none: 'Vous n’avez pas encore d’événement. Créez-en un, puis revenez ici.' },
  es: { title: 'Un precio para cada {lugar}', line: 'Alguien en Kigali y alguien en París no tienen que pagar lo mismo.', pack: 'Lo que cuesta este paquete, país por país.', which: 'Qué evento', base: (p: string) => `Todos los demás pagan ${p}.`, save: 'Guardar', saved: 'Todo guardado', missing: 'No se pudo cargar lo que habías puesto.', again: 'Intentar otra vez', none: 'Aún no tienes ningún evento. Crea uno y vuelve aquí.' },
};

export default function Places({ events, now, pick, price, loading, lost, again, field, bad, dirty, saving, save, pack, none }: { events: { id: string; name: string }[]; now: string; pick: (id: string) => void; price: string | null; loading: boolean; lost: boolean; again: () => Promise<unknown> | void; field: ReactNode; bad: string | null; dirty: boolean; saving: boolean; save: () => void; pack: boolean; none: boolean }) {
  const w = W[useLanguage((s) => s.language)], l = useLook();
  return (
    <Page onRefresh={dirty ? undefined : again} foot={none || lost ? undefined : <Btn wide busy={saving} title={dirty ? w.save : w.saved} onPress={dirty ? save : undefined} style={{ opacity: dirty ? 1 : 0.55 }} />}>
      <View style={{ gap: 6, paddingBottom: 20 }}><Pen text={w.title} /><T c={l.soft} style={{ fontSize: 17, lineHeight: 24 }}>{pack ? w.pack : w.line}</T></View>
      {none ? <T style={{ fontSize: 18, lineHeight: 26 }}>{w.none}</T> : <View style={{ gap: 18 }}>
        {events.length > 1 && <Choice label={w.which} value={now} onChange={pick} options={events.map((e) => [e.id, named(e.name)] as [string, string])} />}
        {loading ? <><Shape h={60} /><Shape h={120} /></> : lost ? <Missing say={w.missing} again={w.again} onAgain={() => void again()} /> : <>{!!price && <T b style={{ fontSize: 18, lineHeight: 25 }}>{w.base(price)}</T>}{field}</>}
        {!!bad && <T accessibilityRole="alert" c={l.red}>{bad}</T>}
      </View>}
    </Page>
  );
}
