import { Platform } from 'react-native';
import {
  digitalPurchasesEnabled,
  giftsEnabled,
  isDigitalDeclaration,
  canPayDeclarationHere,
  canShowDigitalPrice,
  isOwedObligation,
  isInPersonEvent,
  canBuyEventTicket,
} from './policy';

describe('in-person ticket exemption', () => {
  it('treats a real venue as in-person', () => {
    expect(isInPersonEvent({ location: 'Kigali Convention Centre' })).toBe(true);
  });
  it('never treats a missing or online venue as in-person', () => {
    expect(isInPersonEvent({})).toBe(false);
    expect(isInPersonEvent({ location: '  ' })).toBe(false);
    expect(isInPersonEvent({ location: 'Online' })).toBe(false);
    expect(isInPersonEvent({ location: 'Zoom' })).toBe(false);
    expect(isInPersonEvent(undefined)).toBe(false);
  });
  it('allows a native ticket purchase only for in-person events', () => {
    expect(canBuyEventTicket({ location: 'Kigali Arena' })).toBe(true);
    expect(canBuyEventTicket({ location: 'Virtual livestream' })).toBe(digitalPurchasesEnabled);
  });
});

/**
 * The digital-purchases switch.
 *
 * Owner decision (2026-11-28, confirmed 2026-12-16): digital purchases are ON in
 * the app. The switch is `expo.extra.digitalPurchases` in app.json (it travels in
 * every published update's manifest) or the build-time env var. Jest loads no
 * manifest, so these tests load the policy module with and without the switch to
 * pin both branches, and read app.json itself to pin the shipped value.
 */
type Switches = { extra?: boolean; env?: boolean; os?: string };
function loadPolicy({ extra, env, os = 'ios' }: Switches): typeof import('./policy') {
  const flag = process.env.EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES;
  let mod: typeof import('./policy') | undefined;
  try {
    if (env) process.env.EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES = 'true';
    else delete process.env.EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES;
    jest.isolateModules(() => {
      jest.doMock('expo-constants', () => ({
        __esModule: true,
        default: { expoConfig: { extra: extra === undefined ? {} : { digitalPurchases: extra } } },
      }));
      jest.doMock('react-native', () => ({ Platform: { OS: os } }));
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mod = require('./policy') as typeof import('./policy');
    });
  } finally {
    jest.dontMock('expo-constants');
    jest.dontMock('react-native');
    if (flag !== undefined) process.env.EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES = flag;
    else delete process.env.EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES;
  }
  return mod as typeof import('./policy');
}

describe('digitalPurchasesEnabled', () => {
  it('is ON on native when app.json turns it on, which is how the app ships', () => {
    const p = loadPolicy({ extra: true });
    expect(p.digitalPurchasesEnabled).toBe(true);
    expect(p.canShowDigitalPrice(false)).toBe(true);
    expect(p.canBuyEventTicket({ location: 'Virtual livestream' })).toBe(true);
  });

  it('is ON on the web whatever the switches say', () => {
    expect(loadPolicy({ os: 'web' }).digitalPurchasesEnabled).toBe(true);
  });

  it('can still be switched OFF: with no switch on native it is false and the paid surface is absent', () => {
    // The off branch is kept so the app can go back without a rewrite. It must stay
    // coherent: no price, and only in-person tickets.
    const p = loadPolicy({});
    expect(p.digitalPurchasesEnabled).toBe(false);
    expect(p.canShowDigitalPrice(false)).toBe(false);
    expect(p.canShowDigitalPrice(true)).toBe(true);
    expect(p.canBuyEventTicket({ location: 'Kigali Arena' })).toBe(true);
    expect(p.canBuyEventTicket({ location: 'Virtual livestream' })).toBe(false);
  });

  it('is also turned on by the build-time env var', () => {
    expect(loadPolicy({ env: true }).digitalPurchasesEnabled).toBe(true);
  });

  it('ignores anything but a literal true in the manifest', () => {
    const p = loadPolicy({ extra: 'yes' as unknown as boolean });
    expect(p.digitalPurchasesEnabled).toBe(false);
  });
});

describe('isDigitalDeclaration', () => {
  it('treats every digital payment type as digital', () => {
    for (const t of [
      'STREAMING',
      'TIP',
      'GIFT',
      'ARCHIVE',
      'ALBUM_SALE',
      'FACE_RECOGNITION',
      'PHOTOBOOK_EXTRAS',
    ]) {
      expect(isDigitalDeclaration(t)).toBe(true);
    }
  });

  it('does NOT treat a booking as digital', () => {
    // A photographer physically attends and shoots the event. That is a
    // real-world service, which both stores exempt, and gating it would
    // remove the app's main revenue path for no reason.
    expect(isDigitalDeclaration('BOOKING')).toBe(false);
  });

  it('is case-insensitive, because payment types arrive from several clients', () => {
    expect(isDigitalDeclaration('streaming')).toBe(true);
    expect(isDigitalDeclaration('Album_Sale')).toBe(true);
  });

  it('treats a missing type as not digital rather than guessing', () => {
    expect(isDigitalDeclaration(null)).toBe(false);
    expect(isDigitalDeclaration(undefined)).toBe(false);
    expect(isDigitalDeclaration('')).toBe(false);
  });

  it('does not classify an unknown type as digital', () => {
    // A new payment type must be added to the set deliberately. Failing open
    // here would be safe for the store and wrong for the user, who would be
    // blocked from paying for something legitimate.
    expect(isDigitalDeclaration('SOMETHING_NEW')).toBe(false);
  });
});

describe('canPayDeclarationHere', () => {
  it('refuses every digital declaration in the app', () => {
    // The generic pending-payments screen lists every declaration type. This
    // is what stops it offering to complete a digital one through the web
    // checkout, which is the exact anti-steering violation.
    for (const t of ['STREAMING', 'TIP', 'GIFT', 'ARCHIVE', 'ALBUM_SALE']) {
      expect(canPayDeclarationHere(t)).toBe(false);
    }
  });

  it('still allows a booking to be paid', () => {
    expect(canPayDeclarationHere('BOOKING')).toBe(true);
  });

  it('allows an unrecognised type through', () => {
    // Same reasoning as above: a type nobody classified is not assumed
    // digital, so a legitimate payment is never silently blocked.
    expect(canPayDeclarationHere('SOMETHING_NEW')).toBe(true);
    expect(canPayDeclarationHere(null)).toBe(true);
  });
});

describe('canShowDigitalPrice', () => {
  it('shows a paid price wherever digital purchases are on, so a price always comes with a way to pay', () => {
    expect(canShowDigitalPrice(false)).toBe(digitalPurchasesEnabled);
  });

  it('always shows Free, on every platform and in either state of the switch', () => {
    expect(canShowDigitalPrice(true)).toBe(true);
    expect(loadPolicy({}).canShowDigitalPrice(true)).toBe(true);
  });
});

describe('isOwedObligation', () => {
  it('counts only what the declaration handoff accepts as owed', () => {
    // 90 of 91 unsettled declarations in production were viewers' unfinished
    // tickets and gifts. Summing them produced a "$132,642 pending" banner.
    expect(isOwedObligation('BOOKING')).toBe(true);
    expect(isOwedObligation('PHOTOBOOK_EXTRAS')).toBe(true);
    for (const t of ['STREAMING', 'GIFT', 'TIP', 'FACE_RECOGNITION', 'ALBUM_SALE', 'DONATION']) {
      expect(isOwedObligation(t)).toBe(false);
    }
  });

  it('does not depend on the digital-purchases flag, which is on in release builds', () => {
    expect(canPayDeclarationHere('STREAMING')).toBe(false);
    expect(canPayDeclarationHere('photobook_extras')).toBe(true);
  });
});

describe('digitalPurchasesEnabled in a release build', () => {
  it('is not decided by NODE_ENV: a production build with no switch is off, with the switch on', () => {
    // The gate used to read `NODE_ENV !== 'test'`, so it was open in every shipped
    // build and closed only under jest. It must now follow the switch alone.
    const before = process.env.NODE_ENV;
    try {
      (process.env as Record<string, string>).NODE_ENV = 'production';
      expect(loadPolicy({}).digitalPurchasesEnabled).toBe(false);
      expect(loadPolicy({ extra: true }).digitalPurchasesEnabled).toBe(true);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = before;
    }
  });
});

describe('isInPersonEvent with an attendanceMode', () => {
  it('trusts the server attestation over the venue text', () => {
    expect(isInPersonEvent({ location: 'Kigali Arena', attendanceMode: 'STREAM_ONLY' })).toBe(false);
    expect(isInPersonEvent({ location: 'Online', attendanceMode: 'IN_PERSON' })).toBe(true);
    expect(isInPersonEvent({ location: '', attendanceMode: 'HYBRID' })).toBe(true);
  });

  it('falls back to the venue text when no mode is sent', () => {
    expect(isInPersonEvent({ location: 'Kigali Arena' })).toBe(true);
    expect(isInPersonEvent({ location: 'Zoom' })).toBe(false);
    expect(isInPersonEvent({ location: 'Kigali Arena', attendanceMode: null })).toBe(true);
  });
});

describe('giftsEnabled', () => {
  it('is on for native builds even where the digital-purchases switch is off', () => {
    // Owner decision 2026-10-12: gifts are on on iOS and Android. They do not hang
    // off the digital-purchases switch, so switching that off later keeps gifts.
    expect(giftsEnabled).toBe(true);
    expect(loadPolicy({}).giftsEnabled).toBe(true);
  });

  it('is what both viewer screens gate the gift button on', () => {
    const fs = require('fs') as typeof import('fs');
    const path = require('path') as typeof import('path');
    const root = path.resolve(__dirname, '..', '..');
    const files = [
      path.join(root, 'app', '(public)', 'events', 'live-stream.tsx'),
      path.join(root, 'features', 'streams', 'viewer', 'screens', 'LiveViewerScreen.tsx'),
    ];
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src).toMatch(/giftsEnabled/);
      // The gift entry points must not hang off the digital-purchases flag, and
      // an unregistered viewer must still see the button (web hand-off).
      expect(src).not.toMatch(/digitalPurchasesEnabled\s*\?\s*openGift/);
      expect(src).not.toMatch(/canGift=\{digitalPurchasesEnabled\}/);
      expect(src).not.toMatch(/showGift=\{!!viewerId/);
      expect(src).not.toMatch(/viewerId && giftsEnabled/);
    }
  });
});

describe('the app.json switch', () => {
  it('is on in app.json (owner decision 2026-11-28), and the policy turns on when a manifest carries it', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const extra = require('../../../app.json').expo.extra;
    expect(extra.digitalPurchases).toBe(true);
    expect(loadPolicy({ extra: extra.digitalPurchases }).digitalPurchasesEnabled).toBe(true);
  });
});
