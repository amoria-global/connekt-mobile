/**
 * The livestream guide, in one place. The OBS sheet on the host page and the Help Center articles
 * both read it, so the two can never say different things.
 */
export const OBS_STEPS: string[] = [
  'Open OBS Studio → Settings → Stream.',
  'Set Service to "WHIP".',
  'Paste the WHIP URL below into Server.',
  'Leave Bearer Token empty (URL is self-authenticating).',
  'Click Apply, then Start Streaming in OBS.',
  'Once connected, tap GO LIVE to broadcast.',
];

export const QUALITY_ROWS: Array<{ speed: string; bitrate: string; res: string }> = [
  { speed: '5 to 10 Mbps', bitrate: '1500 Kbps', res: '854×480' },
  { speed: '10 to 25 Mbps', bitrate: '2500 Kbps', res: '1280×720' },
  { speed: '25 to 50 Mbps', bitrate: '4000 Kbps', res: '1280×720' },
  { speed: '50+ Mbps', bitrate: '6000 Kbps', res: '1920×1080' },
];

/** One line per row, for places that show a list rather than a table. */
export const qualityLines = (): string[] =>
  QUALITY_ROWS.map((r) => `Upload speed ${r.speed}: set the bitrate to ${r.bitrate} and the resolution to ${r.res}.`);

/** The same steps for an article, where "below" has no URL box under it. */
export const obsStepsForArticle = (): string[] =>
  OBS_STEPS.map((s) =>
    s.startsWith('Paste the WHIP URL below')
      ? 'Open the OBS option on the host page, copy the WHIP URL and paste it into Server.'
      : s,
  );
