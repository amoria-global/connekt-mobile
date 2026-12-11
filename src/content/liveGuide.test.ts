import { HELP_CATEGORIES } from './helpCenter';
import { OBS_STEPS, QUALITY_ROWS, obsStepsForArticle, qualityLines } from './liveGuide';

const article = (id: string) => HELP_CATEGORIES.flatMap((c) => c.articles).find((a) => a.id === id);
const text = (id: string) => JSON.stringify(article(id)?.blocks);
const lines = (id: string): string[] =>
  (article(id)?.blocks ?? []).flatMap((b) => ('items' in b ? b.items : 'text' in b ? [b.text] : []));

describe('livestream guide in the Help Center', () => {
  it('shows every OBS step and every recommended output row in the Go live article', () => {
    const body = lines('go-live');
    for (const s of obsStepsForArticle()) expect(body).toContain(s);
    for (const l of qualityLines()) expect(body).toContain(l);
  });
  it('has one article line per output row and one article step per sheet step', () => {
    expect(qualityLines()).toHaveLength(QUALITY_ROWS.length);
    expect(obsStepsForArticle()).toHaveLength(OBS_STEPS.length);
  });
  it('never points at a URL box that is not on the article page', () => {
    expect(obsStepsForArticle().join(' ')).not.toContain('below');
  });
  it('tells people with a stream problem about the WHIP settings and the bitrate rows', () => {
    const body = text('stream-problems');
    expect(body).toContain('Service is WHIP');
    expect(body).toContain('lower the bitrate');
  });
});
