import * as fs from 'fs';
import * as path from 'path';
import { giftLight } from '@/theme/gifts';
import { ACT_SECONDS, planAct, poseAt } from './giftActs';
import { GIFT_ART, giftName, giftSize, kindOf, topGivers, type GiftKind } from './giftLooks';
import { parseGiftMeta } from './giftMeta';

const kinds = Object.keys(giftLight) as GiftKind[];

describe('the gifts of a live stream', () => {
  it.each(kinds)('%s has a picture, a name in five languages and a show a small phone can play', (kind) => {
    expect(GIFT_ART[kind]).toBeDefined();
    expect(fs.existsSync(path.join(__dirname, '../../../../assets/images/gifts', `${kind.toLowerCase()}.webp`))).toBe(true);
    for (const l of ['en', 'fr', 'es', 'rw', 'sw']) expect(giftName(kind, undefined, l)).toBeTruthy();
    const act = planAct(kind, 390, 760, 220);
    expect(act.bits.length).toBeLessThanOrEqual(64);
    expect(act.bits.length + act.bursts.length + act.rings.length).toBeGreaterThan(10);
    // Nothing starts after the act, and the picture itself is gone at the end.
    for (const b of [...act.bits, ...act.bursts, ...act.rings]) expect(b.at).toBeLessThan(act.len);
    expect(poseAt(kind, ACT_SECONDS[kind], 390, 760, act.cy, 220).o).toBeLessThanOrEqual(0.01);
  });
  it('shows a gift it does not know wrapped, under its own name', () => {
    expect(kindOf('ELEPHANT')).toBe('GIFT');
    expect(giftName('ELEPHANT', 'Elephant', 'fr')).toBe('Elephant');
  });
  it('gives each the room its price asks for', () => {
    expect([1, 12, 75].map((amountUsd) => giftSize({ amountUsd, bigAnimation: false }))).toEqual(['small', 'middle', 'big']);
    expect(giftSize({ amountUsd: 5, bigAnimation: true })).toBe('big');
  });
  it('reads a free amount from the website as the wrapped gift, with the words sent along', () => {
    expect(parseGiftMeta(JSON.stringify({ code: null, name: 'Gift', emoji: '🎁', amountUsd: 3.4, senderName: 'Aline', message: ' Bravo ' }))).toMatchObject({ code: 'GIFT', senderName: 'Aline', message: 'Bravo', amountUsd: 3.4 });
    expect(parseGiftMeta('{broken')).toBeNull();
    expect(parseGiftMeta('{}')).toBeNull();
  });
  it('puts the most generous first and leaves out who gave no name', () => {
    const g = (senderName: string, amountUsd: number) => ({ senderName, amountUsd });
    expect(topGivers([g('Eric', 2), g('Aline', 50), g('Eric', 5), g('A viewer', 100), g('Someone', 90)]).map((x) => [x.name, x.gifts])).toEqual([['Aline', 1], ['Eric', 2]]);
  });
});
