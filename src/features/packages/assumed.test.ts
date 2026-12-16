import { assumedNote, readingStage, withoutAssumed } from './assumed';
import { readAssumedFields, type ExtractedAiPackageDraft } from './api';

describe('guessed numbers from a brochure reading', () => {
  it('names what was guessed in plain words', () => {
    expect(assumedNote(undefined)).toBe('');
    expect(assumedNote([])).toBe('');
    expect(assumedNote(['durationHours'])).toContain('the hours,');
    expect(assumedNote(['durationHours', 'includedPhotos', 'deliveryDays'])).toContain('hours, photos and delivery days');
  });

  it('keeps only field names the app knows', () => {
    expect(readAssumedFields(['includedPhotos', 'bogus', 'includedPhotos', 7])).toEqual(['includedPhotos']);
    expect(readAssumedFields('nope')).toEqual([]);
  });

  it('stops marking a number once the photographer edits it', () => {
    const d = { assumedFields: ['durationHours', 'includedPhotos'] } as ExtractedAiPackageDraft;
    expect(withoutAssumed(d, { includedPhotos: 100 }).assumedFields).toEqual(['durationHours']);
    expect(withoutAssumed(d, { price: 5 })).toEqual({ price: 5 });
  });

  it('moves the progress words along with the wait', () => {
    expect(readingStage(0)).toMatch(/Preparing/);
    expect(readingStage(10)).toMatch(/Reading/);
    expect(readingStage(25)).toMatch(/Still reading/);
    expect(readingStage(60)).toMatch(/Almost/);
  });
});
