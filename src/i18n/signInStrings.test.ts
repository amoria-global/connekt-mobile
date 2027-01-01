import fs from 'fs';
import path from 'path';
import { translateShared } from './sharedStrings';
import { SIGN_IN_STRINGS } from './signInStrings';

const PAGES = 'src/app/(auth)';
const FILES = [...fs.readdirSync(PAGES).filter((f) => f.endsWith('.tsx') && f !== '_layout.tsx').map((f) => path.join(PAGES, f)), 'src/features/auth/api.ts', 'src/features/auth/twoFactor.ts', 'src/features/auth/hooks/useSignIn.ts', 'src/utils/publicName.ts'];

it('knows every sentence of the sign-in pages in French and Spanish', () => {
  const missing = new Set<string>();
  for (const f of FILES) {
    const code = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of code.matchAll(/'((?:[A-Z][a-z]+|8\+) [^'\n]+)'|"([A-Z][a-z]+ [^"\n]+)"|>([A-Z][a-z]+ [^<>{}\n]+)</g)) {
      const text = m[1] ?? m[2] ?? m[3];
      for (const l of ['fr', 'es'] as const) if (translateShared(text, l) === text) missing.add(`${path.basename(f)}, ${l}: ${text}`);
    }
  }
  expect([...missing]).toEqual([]);
});

it('fills in counts, times and addresses', () => {
  expect(translateShared('1 attempt left', 'fr')).toBe('Il reste 1 essai');
  expect(translateShared('3 attempts left', 'es')).toBe('Quedan 3 intentos');
  expect(translateShared('Too many wrong codes. Try again in 4:59.', 'es')).toContain('4:59');
  expect(translateShared('We sent a 6-digit code to k***@mail.rw.', 'fr')).toBe('Nous avons envoyé un code à 6 chiffres à k***@mail.rw.');
  expect(translateShared('1 attempt left', 'en')).toBe('1 attempt left');
  expect(translateShared('A sentence nobody knows', 'fr')).toBe('A sentence nobody knows');
});

it('uses no long dashes', () => { for (const t of Object.values(SIGN_IN_STRINGS)) expect(t.fr + t.es).not.toMatch(/[\u2013\u2014]/); });
