/**
 * The light of the gifts on a live stream, the same as on the website (landing: app/components/gifting/gifts.ts). `a` is the light
 * colour of a gift, `b` the deep one that words stand on. They sit on video and on the dark viewer, so they do not follow the scheme.
 */
export const giftLight = {
  FLOWER: { a: '#ff8fb8', b: '#c2316f' }, HEART: { a: '#ff4d6d', b: '#b3003a' }, APPLAUSE: { a: '#ffc93c', b: '#a85b00' }, ROSE: { a: '#ff5a5f', b: '#8f0f24' }, CONFETTI: { a: '#ff5fc4', b: '#3f5bd8' },
  RING: { a: '#8fd8ff', b: '#5a4fcf' }, CAKE: { a: '#ffc27a', b: '#b0481a' }, CAMERA: { a: '#b9c6dc', b: '#3d4d6b' }, DIAMOND: { a: '#5fd4ff', b: '#1454c9' }, CROWN: { a: '#ffd23f', b: '#9a5b00' },
  ROCKET: { a: '#ff7a59', b: '#5b2bd1' }, LION: { a: '#ffae34', b: '#8a3b12' }, UNICORN: { a: '#f59bff', b: '#4a5bea' }, FIREWORKS: { a: '#ff5fa2', b: '#5a1fd1' }, GIFT: { a: '#ffcf4a', b: '#b8123f' },
} as const;

/** What flies around them. */
export const giftBits = {
  party: ['#ff4fa3', '#ffd23f', '#4dc9ff', '#7b61ff', '#4be08a', '#ffffff'],
  gold: ['#ffd23f', '#ffb300', '#fff3b0', '#ffffff'],
  pink: ['#ffc2d9', '#ff8fb8', '#ffe3ee'],
  red: ['#d11a35', '#ff5a5f', '#ff9aa2'],
  hearts: ['#ff4d6d', '#ff8fa3', '#ffffff'],
  ice: ['#ffffff', '#a8ecff', '#d9ccff'],
  fire: ['#ffd23f', '#ff7a2f', '#ff3d2e', '#fff3b0'],
  smoke: ['#c9d2e2'],
  photo: ['#ffb3d1', '#ffd98a', '#9fd8ff', '#b9f0c8'],
  rainbow: ['#ff5a7a', '#ffae34', '#ffe14d', '#4be08a', '#4dc9ff', '#9b7bff'],
  bursts: [['#ff4fa3', '#ffc2e0'], ['#ffd23f', '#fff3b0'], ['#4dc9ff', '#d2f2ff'], ['#7b61ff', '#d9ccff'], ['#4be08a', '#d3ffe5'], ['#ff7a2f', '#ffe0c2']],
  white: '#ffffff',
} as const;

/** Rings of the three who gave most. */
export const giftPlaces = ['#ffd23f', '#cdd8e8', '#e09a5b'] as const;
/** Circles behind the first letter of a name. */
export const giftFaces = ['#c2316f', '#5a3fd1', '#0b7a8a', '#b3560b', '#1f7a3f', '#3f5bd8'] as const;
/** The room behind a gift that fills the screen. */
export const giftRoom = 'rgba(4,9,20,0.8)';
