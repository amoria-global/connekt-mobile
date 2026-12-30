import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import '@/test/autoUnmount';
import { useLanguage } from '@/store/language';
import { HostedByCard } from './HostedByCard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const words = async (language: 'en' | 'fr' | 'es') => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { useLanguage.setState({ language }); r = TestRenderer.create(<HostedByCard rows={[{ key: 'host', name: 'Aline', roles: ['ORGANIZER', 'PHOTOGRAPHER'], photographerId: 'p1' }]} />); });
  const out: string[] = [];
  r.root.findAll((n) => typeof n.children[0] === 'string').forEach((n) => out.push(n.children.filter((c) => typeof c === 'string').join('')));
  return { text: out.join(' | '), label: r.root.findAll((n) => n.props?.accessibilityRole === 'button')[0].props.accessibilityLabel as string };
};
afterAll(() => useLanguage.setState({ language: 'en' }));

it('names the hosts in the language of the reader', async () => {
  const fr = await words('fr'), es = await words('es'), en = await words('en');
  for (const w of ['Organisé par', 'ORGANISATEUR', 'PHOTOGRAPHE']) expect(fr.text).toContain(w);
  for (const w of ['Organizado por', 'ORGANIZADOR', 'FOTÓGRAFO']) expect(es.text).toContain(w);
  for (const w of ['Hosted by', 'ORGANIZER', 'PHOTOGRAPHER']) expect(en.text).toContain(w);
  expect(fr.label).toBe('Aline, organisateur, photographe. Ouvrir le profil');
});
