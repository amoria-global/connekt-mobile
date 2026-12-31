import { allAsMoments, asMoments, isWedding, lookOf } from './naming';
import { wishWords } from './words';

jest.mock('@/store/language', () => ({ useLanguage: () => 'en' }));

describe('only weddings have wishes', () => {
  // The same cases stand in WishWordsTest.java.
  it.each([
    ['Aline & Eric', 'Wedding', null, true], ['Aline & Eric at St Michel Church', 'Wedding', null, true], ['Gusaba no Gukwa', 'Cultural', null, true], ['Ben & Raya Wedding Wishes', null, null, true],
    ['A big day', 'Gathering', 'marriage;love', true], ['Easter Jubilee', 'Concert', 'live', false], ['Grace turns 30', 'Birthday', null, false], ['Memorial of a wedding singer', 'Religious', null, false], ['Untitled', null, null, false],
  ])('%s, %s', (title, category, tags, yes) => expect(isWedding({ title, category, tags })).toBe(yes));
});

describe('flowers and hearts are for weddings', () => {
  it.each([
    ['Aline & Eric', 'Wedding', null, 'love'], ['Ben & Raya Wedding Wishes', null, null, 'love'], ['Ten years', 'Anniversary', null, 'love'], ['Share moments with a brand', null, null, 'light'],
    ['Annual meeting', 'Corporate', null, 'light'], ['Grace turns 30', 'Birthday', null, 'light'], ['Burial of Mama', 'Other', null, 'calm'], ['Memorial of a wedding singer', 'Wedding', null, 'calm'],
  ])('%s, %s', (title, category, tags, look) => expect(lookOf({ title, category, tags })).toBe(look));
  it('says nothing of love, crowns and roses elsewhere, in every language', () => {
    for (const l of ['en', 'fr', 'es']) for (const look of ['light', 'calm'] as const) expect(JSON.stringify(Object.values(wishWords(l, true, look)))).not.toMatch(/\blove|heart\b|crown|rose|amour|cœur|couronne|cariño|corazón|corona|\bwish/i);
    expect(wishWords('en', false, 'love').title).toBe('Send your *love*');
  });
});

describe('the same sentence with the other word', () => {
  it.each([
    ['Send a wish', 'Share a moment'], ['Wishes & Memories', 'Moments & Memories'], ['Your wish goes up on the big screen during the event, once the host says yes.', 'Your moment goes up on the big screen during the event, once the host says yes.'],
    ['You are sending wishes too quickly. Please wait a moment.', 'You are sharing moments too quickly. Please wait a moment.'], ['Send your wishes', 'Share your moments'], ['Wish card', 'Moment card'],
    ['Envoyez un vœu', 'Partagez un moment'], ['Les vœux sont clos pour cet événement.', 'Les moments sont clos pour cet événement.'], ['Ils voient l’événement et envoient leur vœu.', 'Ils voient l’événement et partagent leur moment.'],
    ['Enviar un deseo', 'Compartir un momento'], ['Envía un deseo', 'Comparte un momento'], ['ven el evento y envían su deseo.', 'ven el evento y comparten su momento.'], ['Los deseos están cerrados para este evento.', 'Los momentos están cerrados para este evento.'],
    ['Send this card', 'Send this card'],
  ])('%s', (from, to) => expect(asMoments(from)).toBe(to));
  it('never touches what somebody wrote', () => {
    const w = allAsMoments({ share: (t: string) => `${t}: send a wish`, tabs: ['Wishes'], n: 3 });
    expect(w.share('Best wishes, Grandma')).toBe('Best wishes, Grandma: share a moment'); expect(w.tabs).toEqual(['Moments']); expect(w.n).toBe(3);
  });
});
