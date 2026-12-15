import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The guest join screen asked "is this event paid?" from the event's default fee. The server answers per viewer
 * (needsPayment), so a country rule that differs from the default fee sent a viewer down the wrong path. The gate now
 * follows the server's answer alone.
 */
describe('guest join payment gate', () => {
  const src = readFileSync(join(process.cwd(), 'src/app/(public)/events/live-stream.tsx'), 'utf8');

  it('blocks on the server answer, not on the default fee', () => {
    expect(src).toMatch(/if \(reg\.needsPayment\) \{/);
    expect(src).not.toMatch(/reg\.needsPayment && status\.isPaid/);
  });
});
