import { lightUri } from './pic';

it('makes our own pictures light and leaves every other address alone', () => {
  const own = 'https://backend.connekyt.com/uploads/events/a b.JPG'.replace(' ', '%20');
  expect(lightUri(own, 828)).toBe(`https://connekyt.com/_next/image?url=${encodeURIComponent(own)}&w=828&q=75`);
  for (const other of ['https://lh3.googleusercontent.com/a.jpg', 'file:///x.jpg', 'https://backend.connekyt.com/uploads/a.mp4', '']) expect(lightUri(other, 256)).toBe(other);
});
