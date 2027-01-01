/** Every shared piece on one page, to judge them together. Only on a developer's computer. */
import { useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ask, Btn, Choice, Field, FIXED, Missing, Nothing, Pen, Round, Shape, T, Ticket, useLook } from './kit';
import { ALBUM, pic } from './sample';
import { Card, Countdown, Film, Pile, Request, Ring, Sum, Waiting } from './things';

const day = (n: number) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const UNTIL = new Date(Date.now() + 41.9 * 6e4).toISOString();
export default function Parts({ back }: { back: () => void }) {
  const l = useLook(), safe = useSafeAreaInsets(), { width: W } = useWindowDimensions(), [pick, setPick] = useState('all'), [text, setText] = useState(''), [mail, setMail] = useState('keza@'), [ask, setAsk] = useState(false), nil = () => undefined;
  const part = (title: string, body: ReactNode, bleed?: boolean) => <View style={{ gap: 14, paddingTop: 30 }}><View style={{ paddingHorizontal: 20 }}><Pen text={title} k="h2" /></View><View style={{ paddingHorizontal: bleed ? 0 : 20, gap: 14 }}>{body}</View></View>;
  return (
    <View style={{ flex: 1, backgroundColor: l.page }}>
      <ScrollView contentContainerStyle={{ paddingTop: safe.top + 10, paddingBottom: 60 }}>
        <View style={{ paddingHorizontal: 12 }}><Round icon="arrow-back" label="Back" onPress={back} /></View>
        {part('Waiting for {you}', <View><Waiting icon="calendar-outline" title="Wedding Of Grace And Paul" line="Somebody asks if you are free, January 17" time="42 minutes left" hot deed="Answer" onPress={nil} /><Waiting src={pic(ALBUM[2])} title="Gusaba Of Diane" line="Extra photos to pay before you see the book" deed="Pay" onPress={nil} /></View>)}
        {part('Can you {come}?', <Request date={day(16)} title="Wedding Of Grace And Paul" lines={['Wedding, 10:00', 'Musanze', 'They want to pay 250,000 to 400,000 RWF']} clock={<Countdown until={UNTIL} of={12 * 36e5} />} yes="Yes, I can" no="Not this time" onYes={nil} onNo={nil} />)}
        {part('Your {week}', <Film days={[{ date: day(0), title: 'Diane And Yves', src: pic(ALBUM[0]) }, { date: day(1) }, { date: day(2), title: 'Mugisha Family Portraits', src: pic(ALBUM[7]) }, { date: day(3) }, { date: day(4), title: 'Aline And Eric, The Party', src: pic(ALBUM[4]) }, { date: day(5) }, { date: day(6) }]} onPress={nil} />, true)}
        {part('Your {wallet}', <Card><Sum name="Available to withdraw" value="USD 842.50" big c={FIXED.white} /><Sum name="Pending clearance" value="USD 306.00" c={FIXED.white} /><Btn title="Withdraw" tone="glass" onPress={nil} /></Card>)}
        {part('Your {albums}', <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}><Pile size={(W - 56) / 2} src={[pic(ALBUM[2]), pic(ALBUM[0]), pic(ALBUM[1])]} title="Thousands Of Photos" line="3,000 photos, by Lume Creatives" onPress={nil} /><Pile size={(W - 56) / 2} src={[pic(ALBUM[3]), pic(ALBUM[5]), pic(ALBUM[4])]} title="Aline And Eric" line="412 photos, by Lume Creatives" fresh="New" onPress={nil} /></View>)}
        {part('Still to {pay}', <Ticket tone="owed" stub={<><T k="fine" c={FIXED.paperInk}>Before</T><T k="h3" part c={FIXED.paperInk}>3 Jan</T></>}><View style={{ flex: 1, padding: 16, gap: 10 }}><Sum name="Gusaba Of Diane And Yves" value="USD 20.55" big c={FIXED.paperInk} /><Btn title="Pay now" small onPress={nil} /></View></Ticket>)}
        {part('Still {missing}', <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}><Ring part={0.4} size={92} thick={10}><T b style={{ fontSize: 24, lineHeight: 28 }}>40%</T></Ring><View style={{ flex: 1, gap: 4 }}><T b>Your prices</T><T b>A language</T><T b>A job, in a few words</T></View></View>)}
        {part('Asking and {writing}', <><Choice label="Albums" value={pick} onChange={setPick} options={[['all', 'All', 6], ['come', 'To come', 4], ['done', 'Done', 2]]} /><Field label="" hint="Find a shoot or a client" icon="search" value={text} onChange={setText} /><Field label="Email address" value={mail} onChange={setMail} wrong="The end of the address is missing." keyboardType="email-address" autoCapitalize="none" /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Btn title="The main thing" onPress={nil} /><Btn title="Something else" tone="line" onPress={nil} /><Btn title="Delete an album" tone="text" onPress={() => setAsk(true)} /></View></>)}
        {part('Still on its {way}', <><Shape h={150} /><Shape h={20} w="62%" r={6} /><Shape h={16} w="38%" r={6} /></>)}
        {part('When it goes {wrong}', <><Missing say="Your albums could not be loaded." again="Try again" onAgain={nil} /><Nothing title="No photos {yet}" line="When a photographer shares photos of you, they lie here."><Btn title="Find my photos" onPress={nil} /></Nothing></>)}
      </ScrollView>
      <Ask open={ask} title="Delete this {album}?" line="412 photos go for good. Diane can no longer open them. This cannot be undone." yes="Delete for good" no="Keep it" onYes={() => setAsk(false)} onClose={() => setAsk(false)} />
    </View>
  );
}
