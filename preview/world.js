/* global __dirname, Buffer */
/**
 * The sample world of the preview: invented people, events, albums and money, the same as in the dashboards' preview, so the app and the web
 * tell one story. Nothing here is a real person or a real sum. What the app asks for in its own way is in app.js, and is asked first.
 */
const fs = require('fs');
const path = require('path');
const day = (n, h) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  if (h !== undefined) d.setHours(h, 0, 0, 0);
  return h === undefined ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : d.toISOString();
};
const PIC = (i) => `/uploads/gallery/images/${i}.jpg`;
const pic = (i) => `/uploads/gallery/images/${i}.jpg`;
const WED = [
    '34060932',
    '36405505',
    '19579986',
    '31733150',
    '31775411',
    '30049859',
    '6450169',
    '19643238',
    '21674913',
    '37967337',
    '11544207',
    '20359964',
    '34521459',
    '28792978',
  ],
  GRAD = ['13618970', '40036471', '29713178', '20447732'],
  FEST = ['27060723', '41165884', '2074911', '31524909', '32005355', '32268384'],
  PORT = ['11544207', '19387982', '20419257', '6569952'];
const media = (ids, o = {}) =>
  ids.map((i, n) => ({
    id: `m-${i}-${n}`,
    fileUrl: o.sold ? undefined : pic(i),
    thumbUrl: pic(i),
    caption: n === 0 ? 'First look' : undefined,
    sourceType: 'event',
    original: !o.wm,
    watermarked: !!o.wm,
  }));
const P = [['Lume Creatives'], ['Ineza Studio'], ['Blaise Hirwa']];
const book = (id, name, status, ids, o = {}) => ({
  id,
  name,
  status,
  description: o.d,
  coverImage: pic(ids[0]),
  photographerName: o.by ?? 'Lume Creatives',
  senderName: o.from,
  mediaCount: ids.length,
  createdAt: day(-40, 9),
  sentAt: status === 'DRAFT' ? null : day(-30, 9),
  editedAt: ['RESUBMITTED', 'COMPLETED', 'PENDING_PAYMENT'].includes(status) ? day(-12, 9) : null,
  resubmittedAt: ['RESUBMITTED', 'COMPLETED'].includes(status) ? day(-3, 9) : null,
  completedAt: status === 'COMPLETED' ? day(-2, 9) : null,
  closedByPhotographer: !!o.closed,
  layout: o.layout ?? 'gallery-wall',
  eventId: o.ev ?? 'e1',
  sources: o.src ?? ['event'],
  mediaItems: media(ids, o),
  freePhotosLimit: o.free,
  extraPhotosCount: o.extra,
  extraPhotosAmount: o.amount,
  pricePerExtraPhoto: o.each,
  paymentRequired: status === 'PENDING_PAYMENT',
  paymentDeclarationId: status === 'PENDING_PAYMENT' ? 'pay1' : undefined,
  currencyId: 'c-rwf',
  changeRequestNote: o.note,
  changeRequestedAt: o.note ? day(-1, 9) : null,
});
const books = () => [
  book('b1', 'Aline And Eric', 'COMPLETED', [...WED, ...FEST.slice(0, 4)], { layout: 'oak', d: 'Our day in Nyamata, 14 November 2026' }),
  book('b2', 'Graduation Day', 'COMPLETED', GRAD, { by: 'Ineza Studio', src: ['purchased'], ev: null, layout: 'instant' }),
  book('b3', 'Umuganura 2026', 'RESUBMITTED', [...FEST, ...PORT], { layout: 'leather', by: 'Blaise Hirwa' }),
  book('b4', 'Gusaba Of Diane', 'PENDING_PAYMENT', WED.slice(3, 11), { free: 5, extra: 3, amount: 15000, each: 5000 }),
  book('b5', 'Keza At Thirty', 'PHOTOGRAPHER_EDITING', [...PORT, ...WED.slice(8, 11)], { by: 'Ineza Studio' }),
  book('b6', 'For My Mother', 'DRAFT', PORT, { src: ['free'], ev: null }),
];
const received = () => [
  book('r1', 'Aline And Eric', 'SENT_TO_PHOTOGRAPHER', WED, { from: 'Keza Uwase', note: 'Please put the dance before the cake.' }),
  book('r2', 'Umuganura 2026', 'PHOTOGRAPHER_EDITING', FEST, { from: 'Diane Ingabire' }),
  book('r3', 'Graduation Day', 'RESUBMITTED', GRAD, { from: 'Yves Habimana' }),
];
const album = (id, title, ids, o = {}) => ({
  id,
  title,
  photographer: o.by ?? 'Lume Creatives',
  photographerAvatar: pic('37967337'),
  category: o.cat ?? 'Wedding',
  date: day(o.ago ?? -20),
  receivedDate: day((o.ago ?? -20) + 3, 10),
  thumbnail: pic(ids[0]),
  photoCount: o.n ?? ids.length * 17,
  downloadedCount: 0,
  favoriteCount: o.fav ?? 0,
  images: Array.from({ length: o.real ?? ids.length }, (_, n) => ({ id: id + n, fileUrl: pic(ids[n % ids.length]) })),
  isLocked: !!o.locked,
  lockedAt: o.locked ? day(-9, 9) : null,
  archiveFee: o.locked ? 2 : null,
  archiveCurrency: o.locked ? 'USD' : null,
  eventId: o.ev ?? null,
  shareCode: o.locked ? null : 'KEZA' + id.toUpperCase(),
});
const albums = () => [
  album('big', 'Thousands Of Photos', FEST, { n: 3000, real: 3000, ago: -90 }),
  album('a1', 'Aline And Eric', WED, { n: 412, fav: 38, ago: -6 }),
  album('a2', 'Graduation Day', GRAD, { n: 86, cat: 'Graduation', by: 'Ineza Studio', ago: -31 }),
  album('a3', 'Umuganura 2026', FEST, { n: 240, cat: 'Culture', by: 'Blaise Hirwa', ago: -64 }),
  album('a4', 'Keza At Thirty', PORT, { n: 58, cat: 'Birthday', by: 'Ineza Studio', ago: -210, locked: true }),
];
const ev = (id, title, d, t, o = {}) => ({
  id,
  title,
  eventDate: day(d),
  date: day(d),
  startTime: t,
  endTime: '23:00',
  location: o.place ?? 'Kigali Convention Centre, Kigali',
  eventPhoto: o.pic ? pic(o.pic) : null,
  coverImage: o.pic ? pic(o.pic) : '',
  eventStatus: o.st ?? 'APPROVED',
  status: o.s ?? 'upcoming',
  isPublished: o.pub ?? true,
  listingStatus: 'APPROVED',
  maxGuests: o.max ?? 0,
  price: o.price ?? 0,
  isEventFree: o.price ? 'false' : 'true',
  streamFee: o.fee ?? 0,
  streamFeeCurrencyAbbreviation: 'RWF',
  hasLiveStream: !!o.live,
  streamStatus: o.stream ?? null,
  albumDelivered: !!o.delivered,
  photographer: o.ph ? { id: 'p1', firstName: o.ph, lastName: '' } : null,
  clientName: o.client,
  packageName: o.pack,
  totalAmount: o.sum ?? 0,
  currency: 'RWF',
  totalAmountUsd: (o.sum ?? 0) / 1460,
  bookingStatus: o.b ?? 'CONFIRMED',
  eventCategory: { name: o.cat ?? 'Wedding' },
  eventType: o.cat ?? 'Wedding',
});
const EV = {
  client: () => [
    ev('e2', 'Gusaba Of Diane And Yves', 12, '10:00', { pic: '31733150', place: 'Rusororo, Kigali', ph: 'Lume Creatives', live: true }),
    ev('e3', 'Keza Turns Thirty One', 47, '18:00', { pic: '20419257', place: 'Rebero, Kigali', st: 'PENDING', s: 'pending', cat: 'Birthday' }),
    ev('e1', 'Aline And Eric', -46, '11:00', { pic: '34060932', s: 'completed', ph: 'Lume Creatives', delivered: true }),
  ],
  coord: () => [
    ev('o1', 'Kigali Jazz Night', 0, '19:00', {
      pic: '30049859',
      place: 'BK Arena, Kigali',
      live: true,
      fee: 3000,
      price: 10000,
      max: 1800,
      cat: 'Concert',
      ph: 'Blaise Hirwa',
    }),
    ev('o2', 'Umuganura Family Festival', 9, '14:00', { pic: '41165884', place: 'Car Free Zone, Kigali', live: true, max: 600, cat: 'Culture' }),
    ev('o3', 'Women In Tech Rwanda 2027', 23, '08:30', {
      pic: '20447732',
      place: 'Kigali Convention Centre',
      price: 25000,
      max: 900,
      cat: 'Conference',
      pub: false,
    }),
    ev('o4', 'Choir Of The Hills', -5, '16:00', { s: 'completed', cat: 'Choir', delivered: true }),
  ],
  photo: () => [
    ev('q1', 'Diane And Yves', 0, '10:00', { pic: '31733150', client: 'Diane Ingabire', pack: 'Full Day', sum: 350000, place: 'Rusororo, Kigali' }),
    ev('q2', 'Mugisha Family Portraits', 2, '15:30', {
      pic: '11544207',
      client: 'Eric Mugisha',
      pack: 'Two Hours',
      sum: 80000,
      cat: 'Portrait',
      place: 'Kimihurura, Kigali',
    }),
    ev('q3', 'Aline And Eric, The Party', 4, '17:00', { pic: '30049859', client: 'Aline Uwase', pack: 'Evening', sum: 220000, place: 'Nyamata' }),
    ev('q4', 'Baptism Of Ineza', 18, '09:00', { client: 'Solange Mukamana', pack: 'Two Hours', sum: 90000, st: 'PENDING', s: 'pending', cat: 'Baptism' }),
    ev('q5', 'Graduation Of Yves', -3, '09:00', { pic: '13618970', client: 'Yves Habimana', s: 'completed', sum: 120000, cat: 'Graduation' }),
    ev('q6', 'Umuganura 2026', -9, '09:00', { pic: '27060723', client: 'City Of Kigali', s: 'completed', sum: 600000, delivered: true, cat: 'Culture' }),
  ],
};
const trend = (value, changePercent) => ({ value, changePercent, trend: changePercent < 0 ? 'down' : 'up', currency: 'USD' });
const perf = (q) => {
  const n = /month/.test(q) ? 30 : /today/.test(q) ? 8 : 7;
  return Array.from({ length: n }, (_, i) => ({
    day: new Date(Date.now() - (n - 1 - i) * 864e5).toLocaleDateString('en', { weekday: 'short' }),
    date: day(i - n + 1),
    value1: [0, 48, 120, 35, 0, 210, 86, 60, 140][i % 9],
    value2: [0, 1, 2, 1, 0, 3, 1][i % 7],
  }));
};
const people = {
  client: {
    id: 'u-client',
    firstName: 'Keza',
    lastName: 'Uwase',
    email: 'keza@example.com',
    customerType: 'Client',
    profilePicture: pic('20419257'),
    kycStatus: 'APPROVED',
  },
  organizer: {
    id: 'u-org',
    firstName: 'Eric',
    lastName: 'Mugisha',
    email: 'eric@example.com',
    customerType: 'Event-Coordinator',
    profilePicture: pic('37967337'),
    kycStatus: 'APPROVED',
  },
  photographer: {
    id: 'u-pho',
    firstName: 'Patrick',
    lastName: 'Nshuti',
    preferredUsername: 'Nshuti Frames',
    displayName: 'Nshuti Frames',
    email: 'patrick@example.com',
    customerType: 'Photographer',
    profilePicture: pic('34521459'),
    address: 'Kigali, Rwanda',
    specialties: [{ id: 's', name: 'Wedding' }],
    projects: [
      { id: 'p', title: 'Aline And Eric', projectImage: pic('34060932') },
      { id: 'p2', title: 'Portrait', projectImage: pic('11544207') },
    ],
    packages: [],
    completionPercentage: 100,
    profileReviewStatus: 'ACCEPTED',
    kycStatus: 'APPROVED',
    twoFactorEnabled: true,
    isTeamMember: false,
  },
};
people.newclient = { ...people.client, id: 'u-new', firstName: 'Solange', lastName: 'Mukamana', profilePicture: undefined };
people.neworganizer = { ...people.organizer, id: 'u-newo', firstName: 'Yves', lastName: 'Habimana', profilePicture: undefined };
people.newphotographer = { ...people.photographer, id: 'u-newp', firstName: 'Diane', lastName: 'Ingabire', preferredUsername: 'Diane Frames' };
const blocked = new Set([day(1), day(6)]);
let done = {};
const ok = (data, message) => ({ action: 1, message: message ?? 'OK', data });
const paid = new Map();
const deals = new Map();
const cs = new Map();
const FACTS = {
  en: '- **Event:** Gusaba Of Diane And Yves\n- **When:** 11 January 2027, from 10:00 to 23:00\n- **Where:** Rusororo, Kigali\n- **Time on site:** 8 hours\n- **Edited photos:** 300\n- **Price:** RWF 600,000\n- **First payment:** RWF 300,000, which is 50 percent, after both have signed\n- **The rest:** RWF 300,000, within 3 days after the photos are delivered',
  fr: '- **Événement :** Gusaba Of Diane And Yves\n- **Prix :** RWF 600 000',
  es: '- **Evento:** Gusaba Of Diane And Yves\n- **Precio:** RWF 600.000',
};
const dealText = (l) => {
  const F = {
    number: 'CK-2027-001001',
    date: '30 December 2026',
    client: 'Keza Uwase',
    clientRef: 'CK-21AED57B',
    photographer: 'Patrick Nshuti',
    studio: 'Nshuti Frames',
    photographerRef: 'CK-986F399A',
    facts: FACTS[l],
    delivery: 'within 7 days after the date',
    usage: 'private use, for the Client, their family and guests',
    release:
      'Of each payment, Connekyt passes 50 percent on to the Photographer when it has arrived, 20 percent when the photos are delivered in Connekyt, and 30 percent after the Client has confirmed at the end or accepted the photobook.',
  };
  return fs.readFileSync(path.join(__dirname, 'contract', l + '.txt'), 'utf8').replace(/\{\{(\w+)}}/g, (_, k) => F[k]);
};
function answer(who, m, u, body = '') {
  const p = u.pathname.replace('/api/remote', ''),
    q = u.search,
    fresh = who.startsWith('new'),
    role = who.replace('new', '');
  // Booking somebody. With `?pay` in the name of the event the older order is played: paid at once, before anybody signs.
  if (/public\/platform\/config/.test(p)) return ok({ booking: { contractFirst: true } });
  if (/public\/event-types/.test(p)) return ok(['Anniversary', 'Baby Shower', 'Birthday', 'Concert', 'Conference', 'Engagement', 'Graduation', 'Sports', 'Wedding', 'Workshop'].map((name, i) => ({ id: 't' + i, name })));
  if (/events\/book$/.test(p) && m === 'POST') return /offline/.test(body) ? undefined : ok(/\?pay/.test(body) ? { event: { id: 'e1' }, declarationId: 'dec1', paymentAmount: 40000, currencyAbbreviation: 'RWF' } : { event: { id: 'e1' }, payAfterContract: true });
  if (/events\/categories$/.test(p)) return ok(['Wedding', 'Birthday', 'Graduation', 'Concert', 'Conference', 'Baby Shower', 'Entertainment', 'Sports']);
  if (/geo\/locations$|geo-pricing\/locations$/.test(p)) return ok({ countries: [['RW', 'Rwanda'], ['UG', 'Uganda'], ['KE', 'Kenya'], ['BE', 'Belgium'], ['FR', 'France'], ['US', 'United States'], ['CA', 'Canada']].map(([code, name]) => ({ code, name, scopeType: 'COUNTRY' })), continents: [['EU', 'Europe'], ['AF', 'Africa'], ['NA', 'North America']].map(([code, name]) => ({ code, name, scopeType: 'CONTINENT' })) });
  if (/hosted-events\/earnings-preview/.test(p)) { const fee = Number(u.searchParams.get('fee')); return ok({ streamFee: fee, hostPercent: '85', platformPercent: '15', hostEarnsPerTicket: fee * 0.85 }); }
  if (/custom-package-request/.test(p)) return ok({});
  // The directory of photographers: cards, their filters and the free days.
  if (/public\/photographers\/cards\/options/.test(p)) return ok({ categories: ['Wedding', 'Portrait', 'Fashion', 'Graduation'], locations: ['Kigali', 'Musanze', 'rubavu', 'Huye'] });
  if (/public\/photographers\/cards/.test(p)) {
    const q = u.searchParams;
    const all = [['x1', 'Nshuti Frames', '34521459', 'Kigali', ['Wedding', 'Portrait'], 4.9, 38, 80000, true, WED.slice(2, 6)], ['x2', 'Grace Mutesi', '37967337', 'Musanze', ['Portrait', 'Fashion'], 4.6, 12, 60000, true, WED.slice(4, 8)], ['x3', 'Emmanuel Habyarimana Of The Very Long Named Studio', null, 'rubavu', ['Graduation'], 0, 0, 0, false, FEST.slice(0, 2)], ['x4', 'Lume Creatives', '6450169', 'Kigali', ['Wedding', 'Fashion', 'Portrait', 'Graduation'], 4.2, 5, 350000, true, FEST.slice(1, 5)], ['x5', 'aline uwase', '34060932', 'Huye', ['Wedding'], 0, 0, 120000, false, []]];
    const hit = all.filter(([, n, , city, k]) => (!q.get('search') || n.toLowerCase().includes(q.get('search').toLowerCase())) && (!q.get('category') || k.includes(q.get('category'))) && (!q.get('location') || city === q.get('location')));
    return ok({ content: fresh ? [] : hit.map(([id, name, face, city, specialties, rating, reviewCount, startingPrice, verified, pictures]) => ({ id, name, avatar: face && pic(face), cover: pic(pictures[0] ?? '32005355'), pictures: pictures.map(pic), city, specialties, rating, reviewCount, completedEvents: reviewCount, startingPrice, currency: 'RWF', verified, currentStatus: 'available' })), totalElements: hit.length, totalPages: 1 });
  }
  if (/customer\/photographers\/bookmarks/.test(p)) return ok([{ photographerId: 'x2' }]);
  if (/photographers\/bookmark\//.test(p)) return ok({});
  if (/public\/specialties/.test(p)) return ok(['Wedding', 'Portraits', 'Baby Shower', 'Drone'].map((name) => ({ name })));
  if (/public\/photographers\/x\d\/booked-dates/.test(p)) return ok([[3, true], [8, true], [9, false], [15, true], [16, true], [22, false], [33, true]].map(([d, full]) => ({ date: day(d).slice(0, 10), isFullDay: full, bookedCount: 1, capacity: 2 })));
  if (/public\/photographers\/x\d\/reviews/.test(p)) return ok(/x3/.test(p) ? [] : [['We forgot there was a camera, and then we saw the photos.', 'Aline', 'Uwase', 5, -30], ['On time, kind with our grandparents, and the album came two days early.', 'Eric', 'Mugisha', 5, -64], ['Good photos. The video took a little longer than we hoped.', 'Diane', 'Ingabire', 4, -120], ['', 'Yves', 'Habimana', 5, -150]].map(([comment, firstName, lastName, rating, d], i) => ({ id: 'rv' + i, comment, rating, createdAt: day(d), reviewer: { firstName, lastName } })));
  if (/public\/photographers\/x\d$/.test(p)) {
    const n = p.match(/x\d/)[0];
    return ok({ id: n, name: n === 'x3' ? 'Emmanuel Habyarimana Of The Very Long Named Studio' : n === 'x2' ? 'Grace Mutesi' : 'Nshuti Frames', firstName: 'Patrick', lastName: 'Nshuti', bio: n === 'x3' ? null : 'I photograph people the way their friends see them. I have worked at weddings, gusaba and graduations all over Rwanda since 2019, mostly with natural light.\n\nI speak Kinyarwanda, English and French.', profilePicture: n === 'x3' ? null : pic(n === 'x1' ? '34521459' : '37967337'), coverPicture: n === 'x3' ? null : pic(WED[3]), specialties: [{ name: 'Wedding' }, { name: 'Portrait' }, { name: 'Gusaba' }], projects: n === 'x3' ? [] : [...WED.slice(0, 8), ...FEST.slice(0, 3)].map((i) => ({ imageUrl: pic(i) })), rating: n === 'x3' ? null : 4.9, reviewCount: n === 'x3' ? 0 : 38, completedEvents: n === 'x3' ? 0 : 41, city: 'Kigali', currentStatus: 'available', isVerified: n !== 'x3' });
  }
  const me = people[who];
  if (role === 'slow') return null;
  if (/public\/money-rules/.test(p)) return ok({ on: true, coverCosts: 0.03, hoursToPay: 48, confirmDays: 7, daysForTheRest: 3, ticketDays: 3 });
  if (/\/booking-cases\//.test(p)) {
    const eid = (p.match(/event\/([^/]+)/) ?? [])[1],
      K = cs.get('k') ?? [];
    const pho = role === 'photographer';
    if (m === 'POST') {
      const b = JSON.parse(body || '{}');
      if (/cancel$/.test(p))
        K.unshift({
          id: 'k1',
          number: 'BC-2027-001001',
          kind: 'CANCEL',
          status: 'DECIDED',
          openedBy: pho ? 'PHOTOGRAPHER' : 'CLIENT',
          canAnswer: false,
          canWithdraw: false,
          percent: b.percent,
        });
      else if (/complaint$/.test(p))
        K.unshift({
          id: 'k2',
          number: 'BC-2027-001002',
          kind: 'COMPLAINT',
          status: 'OPEN',
          openedBy: pho ? 'PHOTOGRAPHER' : 'CLIENT',
          note: b.note,
          answerDue: day(5, 10),
        });
      else if (/answer$/.test(p)) K[0].answer = b.text;
      else if (/withdraw$/.test(p)) K[0].status = 'WITHDRAWN';
      cs.set('k', K);
    }
    const me2 = pho ? 'PHOTOGRAPHER' : 'CLIENT';
    return ok({
      on: true,
      party: me2,
      cancel: { possible: !K.length, why: null, percent: pho ? 100 : 50, rule: '', paid: 300000, back: pho ? 300000 : 150000, currency: 'RWF' },
      canComplain: !K.length,
      cases: K.map((c) => ({
        ...c,
        canAnswer: c.kind === 'COMPLAINT' && c.status === 'OPEN' && !c.answer && c.openedBy !== me2,
        canWithdraw: c.kind === 'COMPLAINT' && c.status === 'OPEN' && c.openedBy === me2,
      })),
    });
  }
  if (/\/contracts\//.test(p)) {
    const eid = (p.match(/event\/([^/]+)/) ?? [])[1] ?? 'e2',
      key = eid + '|',
      mineIs = role === 'photographer' ? 'PHOTOGRAPHER' : 'CLIENT';
    const S =
      deals.get(key) ??
      (process.env.OTHER
        ? [
            {
              party: mineIs === 'CLIENT' ? 'PHOTOGRAPHER' : 'CLIENT',
              name: mineIs === 'CLIENT' ? 'Patrick Nshuti' : 'Keza Uwase',
              signedAt: day(0, 9),
              portfolioOk: true,
            },
          ]
        : []);
    if (eid === 'wait') return ok({ status: 'WAITING_FOR_ANSWER', required: true });
    if (eid === 'none') return ok({ status: 'NONE', required: false });
    if (m === 'PUT') S.ok = JSON.parse(body).ok;
    if (m === 'POST') {
      const b = JSON.parse(body);
      if (mineIs === 'CLIENT') S.ok = b.portfolio;
      S.push({ party: mineIs, name: b.name, signedAt: new Date().toISOString(), portfolioOk: b.portfolio });
      deals.set(key, S);
    }
    const text = Object.fromEntries(['en', 'fr', 'es'].map((l) => [l, dealText(l)]));
    return ok({
      id: 'c1',
      number: 'CK-2027-001001',
      status: S.length > 1 ? 'SIGNED' : 'OPEN',
      required: true,
      party: mineIs,
      myName: me.firstName + ' ' + me.lastName,
      eventId: eid,
      eventTitle: 'Gusaba Of Diane And Yves',
      sha256: '7b1df47e',
      text,
      portfolioOk: S.ok ?? null,
      signatures: S,
      canSign: !S.some((s) => s.party === mineIs),
    });
  }
  {
    const f = path.join(__dirname, 'real', p.replace(/^\//, '').replace(/\//g, '_') + '.json');
    if (m === 'GET' && /^\/public\/(hybrid\/options|events\/categories|geo\/locations)$/.test(p) && fs.existsSync(f))
      return JSON.parse(fs.readFileSync(f, 'utf8'));
  }
  const own = m === 'GET' && p.match(/photographer\/albums\/(\w+)$/);
  if (own && albums().some((x) => x.id === own[1])) return answer(who, 'GET', u.replace('/photographer/albums/', '/customer/albums/'));
  if (/photographer\/albums$/.test(p) && m === 'GET' && !fresh && !u.search.includes('plain')) {
    const C = (id, title, st, o = {}) => ({
      id,
      title,
      contentApprovalStatus: st,
      contentCategory: o.k ?? 'CULTURE',
      contentCategoryLabel: o.l ?? 'Culture',
      pricePerImage: o.p ?? 4,
      currencyAbbreviation: o.c ?? 'USD',
      imageCount: o.n ?? 24,
      coverImage: o.i ? PIC(o.i) : undefined,
      isPublished: !!o.live,
      shareSlug: o.live ? 'x-' + id : undefined,
      contentApprovalComment: o.why,
      images:
        o.n === 0
          ? []
          : [
              ['i1', '41165884'],
              ['i2', '30049859'],
            ].map(([a, b]) => ({ id: a, fileUrl: PIC(b) })),
    });
    const more = [
      C('c1', 'Umuganura Dancers', 'APPROVED', { live: true, i: '41165884', n: 48 }),
      C('c2', 'Kigali Nights', 'PENDING_APPROVAL', { i: '30049859', k: 'URBAN', l: 'City life', p: 5800, c: 'RWF' }),
      C('c3', 'Lake Kivu At Sunrise', 'REJECTED', { i: '31733150', k: 'NATURE', l: 'Nature', why: 'Three photos are blurred. Please take them out.' }),
      C('c4', 'Intore', 'DRAFT', { n: 0 }),
    ];
    const old = answer(who, m, new URL(u.href + '?plain'), body);
    return ok([...(Array.isArray(old?.data) ? old.data : []), ...more]);
  }
  if (/content\/categories$/.test(p))
    return ok({
      categories: [
        ['CULTURE', 'Culture'],
        ['URBAN', 'City life'],
        ['NATURE', 'Nature'],
        ['SPORTS', 'Sports'],
      ].map(([name, label]) => ({ name, label })),
    });
  if (/albums\/content$/.test(p) && m === 'POST') {
    console.log('CONTENT', body.length);
    return ok({ id: 'c9' });
  }
  if (/content\/[a-z0-9]+\/submit$/.test(p)) return ok(null);
  if (/explore\/albums\/[a-z0-9]+\/items$/.test(p))
    return ok({
      items: [
        {
          id: 'i1',
          mediaType: 'PHOTO',
          status: 'LIVE',
          title: 'Dancers in the sun',
          priceOverride: null,
          albumPrice: 4,
          thumbnailUrl: PIC('41165884'),
          sales: 3,
          tags: ['umuganura', 'dance'],
        },
        {
          id: 'i2',
          mediaType: 'VIDEO',
          status: 'PENDING_REVIEW',
          title: 'The drums',
          priceOverride: 12,
          albumPrice: 4,
          durationSeconds: 48,
          thumbnailUrl: PIC('30049859'),
          sales: 0,
          tags: [],
        },
        {
          id: 'i3',
          mediaType: 'PHOTO',
          status: 'FAILED',
          message: 'This photo is too small. Upload one of at least 2 megapixels.',
          title: '',
          priceOverride: null,
          albumPrice: 4,
          thumbnailUrl: null,
          sales: 0,
          tags: [],
        },
      ],
    });
  if (/profile-summary$/.test(p)) return role === 'photographer' ? ok(me) : { action: 0, message: 'no' };
  if (p === '/coordinator/profile') return role === 'organizer' ? ok(me) : { action: 0, message: 'no' };
  if (p === '/customer/profile') return role === 'client' ? ok(me) : { action: 0, message: 'no' };
  if (/me\/permissions/.test(p)) return ok({ isOwner: true, owner: true, permissions: [] });
  if (/currencies\/rates/.test(p))
    return ok({
      RWF: { rateToUsd: 1460, symbol: 'RF', name: 'Rwandan Franc' },
      EUR: { rateToUsd: 0.92, symbol: '€', name: 'Euro' },
      KES: { rateToUsd: 129, symbol: 'KSh', name: 'Kenyan Shilling' },
    });
  if (/public\/currencies/.test(p))
    return ok(
      [
        ['USD', '$', 1, 'c-usd'],
        ['RWF', 'RWF', 1460, 'c-rwf'],
        ['EUR', '€', 0.92, 'c-eur'],
        ['KES', 'KSh', 129, 'c-kes'],
      ].map(([c, s, r, id]) => ({
        id,
        code: c,
        currencyAbbreviation: c,
        abbreviation: c,
        symbol: s,
        currencySymbol: s,
        name: c,
        rate: r,
        exchangeRate: r,
        rateToUsd: r,
      })),
    );
  if (/preferences/.test(p)) return ok({ language: null, displayCurrency: 'RWF' });
  if (/unread-count/.test(p)) return ok(fresh ? 0 : 3);
  if (/notifications/.test(p) && m === 'GET')
    return ok(
      fresh
        ? []
        : [
            {
              id: 'n1',
              type: 'photobook',
              title: 'Your Photobook Is Ready To Look At',
              message: 'Blaise Hirwa sent Umuganura 2026 back to you.',
              createdAt: day(0, 7),
              isRead: false,
            },
            { id: 'n2', type: 'payment', title: 'Payment Received', message: 'RWF 20,000 for Gusaba Of Diane.', createdAt: day(-1, 9), isRead: false },
            { id: 'n3', type: 'album', title: 'New Album', message: 'Aline And Eric, 412 photos.', createdAt: day(-6, 9), isRead: true },
          ],
    );
  if (/chat\/conversations/.test(p))
    return ok(
      fresh
        ? []
        : [
            ['x1', 'Patrick Nshuti', 2, 'I will be there at nine, see you at the gate!', 0, '34521459'],
            ['x2', 'Grace Mutesi', 0, 'Murakoze cyane!', -1, '37967337'],
            ['x3', 'The Very Long Named Studio Of Emmanuel Habyarimana', 0, 'Here are the photos of the garden.', -6, null],
          ].map(([id, n, u, l, d, f]) => ({
            id,
            partnerId: id,
            partnerName: n,
            partnerImage: f && pic(f),
            unreadCount: u,
            isPinned: id === 'x2',
            lastMessage: { content: l, senderId: u ? id : me.id, createdAt: day(d, 8) },
          })),
    );
  if (/chat\/messages\/x\d$/.test(p) && m === 'GET')
    return ok(
      [
        ['Hello! Shall we start in the garden?', 1, -1, 9],
        ['Yes please. My grandmother arrives at ten, she must be in the first picture.', 0, -1, 10],
        ['Of course. I will look for her first.', 1, -1, 11],
        ['It may rain a little.', 1, 0, 7],
        ['We have a tent ready 😊', 0, 0, 8],
        ['I will be there at nine, see you at the gate!', 1, 0, 8],
      ].map(([c, o, d, h], i) => ({ id: 'm' + i, content: c, type: 'text', senderId: o ? p.match(/x\d/)[0] : me.id, isRead: i < 4, createdAt: day(d, h) })),
    );
  if (/chat\/send/.test(p))
    return ok({
      id: 'sent' + Date.now(),
      content: (body.match(/"content"\s*:\s*"([^"]*)"/) ?? [])[1] ?? '',
      senderId: me.id,
      createdAt: new Date().toISOString(),
      isRead: false,
      type: 'text',
    });
  if (/(customer|coordinator)\/photographers$/.test(p) && m === 'GET')
    return ok(
      fresh
        ? []
        : [
            [
              'x1',
              'Patrick',
              'Nshuti',
              4.9,
              38,
              true,
              WED[1],
              [
                ['b1', 'Gusaba Of Diane And Yves', 'Wedding', -9, 50000, 20000, 34.25, 13.7, 'partially_paid', 'upcoming', 'pay1'],
                ['b2', 'Aline And Eric', 'Wedding', -60, 350000, 350000, 239.7, 239.7, 'paid', 'completed', 'pay0'],
              ],
            ],
            [
              'x2',
              'Grace',
              'Mutesi',
              4.6,
              12,
              true,
              FEST[1],
              [['b3', 'Umuganura 2026', 'Community', -120, 90000, 90000, 61.6, 61.6, 'paid', 'completed', 'pay2']],
            ],
            [
              'x3',
              'Emmanuel',
              'Habyarimana Of The Very Long Named Studio',
              0,
              0,
              false,
              null,
              [['b4', 'Baby Shower For Grace', 'Baby Shower', -90, 40000, 40000, 27.4, 27.4, 'paid', 'completed', 'pay3']],
            ],
          ].map(([id, f, l, r, n, v, cov, b]) => ({
            id,
            firstName: f,
            lastName: l,
            profileImage: id === 'x3' ? null : pic(id === 'x1' ? '34521459' : '37967337'),
            coverImage: cov && pic(cov),
            portfolioImages: id === 'x3' ? [] : WED.slice(2, 8).map(pic),
            bio: 'I photograph people the way their friends see them.',
            specializations: ['Wedding', 'Birthday'],
            experience: 7,
            location: { city: 'Kigali', country: 'Rwanda' },
            rating: r,
            reviewCount: n,
            completedBookings: n,
            verified: v,
            startingPrice: 80000,
            startingCurrency: 'RWF',
            isFavorite: id === 'x2',
            lastBookingDate: day(b[0][3]),
            lastEventType: b[0][2],
            lastEventName: b[0][1],
            totalBookingsWithClient: b.length,
            totalSpent: b.reduce((a, x) => a + x[7], 0),
            bookings: b.map(([id, n, k, d, t, p, tu, pu, ps, st, dec]) => ({
              id,
              declarationId: dec,
              eventName: n,
              eventType: k,
              eventDate: day(d),
              totalAmount: t,
              paidAmount: p,
              totalAmountUsd: tu,
              paidAmountUsd: pu,
              currency: 'RWF',
              billed: true,
              paymentStatus: ps,
              status: st,
            })),
          })),
    );
  if (/public\/photographers\/x\d\/packages/.test(p))
    return ok(
      /x3/.test(p)
        ? []
        : [
            { id: 'pk1', name: 'Two Hours', price: 80000, currencyAbbreviation: 'RWF' },
            { id: 'pk2', name: 'The Whole Day', price: 350000, currencyAbbreviation: 'RWF' },
          ],
    );
  if (/\/rebook$|photographer-reviews$|\/report$|photographers\/invite/.test(p) && m === 'POST') return ok({});
  if (/photographer\/bookings$/.test(p) && m === 'GET')
    return ok(
      fresh
        ? []
        : [
            {
              id: 'q1',
              status: 'PENDING',
              clientName: 'Diane Ingabire',
              eventType: 'Wedding',
              eventDate: day(20),
              eventTime: '09:00:00',
              location: 'Musanze',
              packageName: 'The Whole Day',
              totalAmount: 350000,
              currency: 'RWF',
              notes: 'My grandmother must be in the first picture.',
            },
            {
              id: 'q2',
              status: 'ACCEPTED',
              clientName: 'Eric Mugisha',
              eventType: 'Birthday',
              eventDate: day(9),
              location: 'Kigali',
              packageName: 'Two Hours',
              totalAmount: 80000,
              currency: 'RWF',
            },
          ],
    );
  if (/photographer\/bookings\/q\d\/reject/.test(p)) return { action: 0, message: 'This booking can no longer be declined.' };
  if (/photographer\/clients$/.test(p) && m === 'GET')
    return ok(
      fresh
        ? []
        : [
            ['x1', 'Diane', 'Ingabire', 2, 274, -9, 'Gusaba Of Diane And Yves'],
            ['x2', 'Eric', 'Mugisha', 1, 55, -41, 'Birthday Of Eric'],
            ['x4', 'Aline', 'Uwase', 3, 540, -60, 'Aline And Eric'],
            ['x5', 'Yves', 'Habimana', 0, 0, null, ''],
            ['x6', 'Jean Baptiste', 'Ndayishimiye Of Nyamata', 1, 82, -80, 'Graduation'],
          ].map(([id, f, l, n, sp, d, e], i) => ({
            id,
            name: f + ' ' + l,
            firstName: f,
            lastName: l,
            email: f.toLowerCase().replace(' ', '.') + '@example.com',
            phone: '+250 788 000 00' + i,
            profileImage: i < 2 ? pic(WED[i + 4]) : null,
            location: { city: 'Kigali', country: 'Rwanda' },
            totalBookings: n,
            totalSpent: sp,
            joinDate: day(-200),
            lastActive: day(-i),
            lastBookingDate: d && day(d),
            lastEventType: 'Wedding',
            lastEventName: e,
            status: 'active',
            isFavorite: i === 2,
            review: i === 0 ? { rating: 5, reviewText: 'He saw my grandmother before he saw anybody else.', reviewDate: day(-30) } : undefined,
            bookings: n
              ? [
                  {
                    id: 'z' + i,
                    eventName: e,
                    eventType: 'Wedding',
                    eventDate: day(d),
                    totalAmount: sp,
                    paidAmount: i === 0 ? 120 : sp,
                    paymentStatus: i === 0 ? 'partially_paid' : 'paid',
                    status: 'completed',
                  },
                ]
              : [],
            tipsAndBonuses: i === 0 ? [{ id: 'tp', type: 'tip', amount: 12, date: day(-8), eventName: e, message: 'Murakoze!' }] : [],
          })),
    );
  if (/opportunities\/count/.test(p)) return ok({ pending: fresh ? 0 : 2 });
  if (/photographer\/opportunities/.test(p))
    return ok(
      fresh
        ? []
        : [
            {
              candidateId: 'k1',
              eventId: 'x',
              eventTitle: 'Wedding Of Grace And Paul',
              eventType: 'Wedding',
              eventDate: day(16),
              startTime: '10:00',
              city: 'Musanze',
              venue: 'Musanze',
              minBudget: 250000,
              maxBudget: 400000,
              currency: 'RWF',
              status: 'INVITED',
              serverNow: new Date().toISOString(),
              responseDeadlineAt: new Date(Date.now() + 42 * 6e4).toISOString(),
              expiresAt: new Date(Date.now() + 42 * 6e4).toISOString(),
            },
            {
              candidateId: 'k2',
              eventId: 'y',
              eventTitle: 'Company Anniversary',
              eventType: 'Corporate',
              eventDate: day(30),
              startTime: '14:00',
              city: 'Kigali',
              minBudget: 150000,
              maxBudget: 200000,
              currency: 'RWF',
              status: 'INVITED',
              serverNow: new Date().toISOString(),
              responseDeadlineAt: new Date(Date.now() + 190 * 6e4).toISOString(),
            },
          ],
    );
  if (/wallet\/me$/.test(p))
    return ok(
      fresh
        ? {
            balanceAvailable: 0,
            pendingAmount: 0,
            heldForDelivery: 0,
            totalWithdrawn: 0,
            totalRefunded: 0,
            clientSpent: 0,
            balanceBooking: 0,
            balanceTips: 0,
            balanceBonuses: 0,
            balanceGifts: 0,
            balanceStreamFees: 0,
            balanceDonations: 0,
            balanceAdRevenue: 0,
            balancePhotoPurchase: 0,
            status: 'ACTIVE',
          }
        : {
            balanceAvailable: role === 'photographer' ? 842.5 : role === 'organizer' ? 1265 : 36,
            pendingAmount: role === 'photographer' ? 210 : 0,
            balanceBonuses: 12,
            balanceTips: 34,
            balanceGifts: 36,
            balanceStreamFees: 640,
            balanceBooking: 320,
            balanceDonations: 0,
            balanceAdRevenue: 0,
            balancePhotoPurchase: 140.5,
            heldForDelivery: role === 'photographer' ? 96 : 0,
            blockedAmount: 0,
            totalWithdrawn: 300,
            totalRefunded: 0,
            clientSpent: role === 'client' ? 267.1 : 0,
            status: 'ACTIVE',
          },
    );
  if (/payments\/pending$/.test(p))
    return ok(
      fresh || role !== 'client'
        ? []
        : [
            {
              id: 'pay1',
              amount: 50000,
              amountInUsd: 34.25,
              paidAmount: 20000,
              paidAmountInUsd: 13.7,
              currencyAbbreviation: 'RWF',
              eventTitle: 'Gusaba Of Diane And Yves',
              eventId: 'e2',
              paymentType: 'BOOKING',
              dueDate: day(5),
            },
          ],
    );
  if (/pending-declarations/.test(p))
    return ok(
      fresh || role !== 'client'
        ? []
        : [
            {
              id: 'pay1',
              eventName: 'Gusaba Of Diane And Yves',
              amount: 30000,
              currency: 'RWF',
              dueDate: day(5),
              escrowPercentage: 60,
              milestoneSequence: 2,
              isOverdue: false,
              paymentType: 'BOOKING',
            },
          ],
    );
  if (/customer\/payments\/pay1$/.test(p))
    return ok({
      id: 'pay1',
      amount: 50000,
      amountInUsd: 34.25,
      paidAmount: 20000,
      paidAmountInUsd: 13.7,
      currencyAbbreviation: 'RWF',
      eventTitle: 'Gusaba Of Diane And Yves',
      eventId: 'e2',
      paymentType: 'BOOKING',
      status: 'PENDING',
      photographerName: 'Lume Creatives',
      createdAt: day(-9, 9),
    });
  if (/customer\/payments\/pay0$/.test(p))
    return ok({
      id: 'pay0a1b2c',
      amount: 350000,
      amountInUsd: 239.7,
      paidAmount: 350000,
      paidAmountInUsd: 239.7,
      currencyAbbreviation: 'RWF',
      eventTitle: 'Aline And Eric',
      eventId: 'e3',
      paymentType: 'BOOKING',
      status: 'COMPLETED',
      photographerName: 'Lume Creatives',
      createdAt: day(-60),
      dueDate: day(-50),
      escrowStatus: 'HELD',
      escrowPercentage: 40,
      heldAmountInUsd: 95.88,
      releasedAmountInUsd: 143.82,
      withdrawableAmountInUsd: 143.82,
      deliveryHeldAmountInUsd: 95.88,
      deliveryHeldReleased: false,
      eventCompletionStatus: 'COMPLETED',
    });
  if (/analytics\/trends/.test(p))
    return ok(
      fresh
        ? {}
        : role === 'photographer'
          ? { totalEarnings: trend(1240, 18), pendingPayouts: trend(210, -4), clients: trend(9, 12) }
          : role === 'organizer'
            ? { totalRevenue: trend(3180, 24), pending: trend(120, 0), events: trend(4, 33), streamFees: trend(640, 41), photographers: trend(3, 0) }
            : { totalSpent: trend(214, 8), pending: trend(20.5, 0), bookings: trend(3, 50), gifts: trend(36, 12), favorites: trend(5, 0) },
    );
  if (/performance/.test(p)) return ok(fresh ? [] : perf(q));
  if (/analytics$/.test(p)) return ok({ averageRating: 4.8, totalClients: 42, pendingPayments: 210, bookmarkedPhotographers: 5 });
  if (/recent-activities|photographer\/activities/.test(p))
    return ok(
      fresh
        ? []
        : [
            {
              id: 'x1',
              type: 'payment',
              label: 'Aline And Eric',
              title: 'Payment For Gusaba Of Diane',
              status: 'COMPLETED',
              amount: 20000,
              currency: 'RWF',
              date: day(-1, 9),
              createdAt: day(-1, 9),
            },
            {
              id: 'x2',
              type: 'event',
              label: 'Diane And Yves',
              title: 'New Album: Aline And Eric',
              value: 'upcoming',
              date: day(-6, 9),
              createdAt: day(-6, 9),
            },
          ],
    );
  const sm = p.match(/events\/[a-z0-9]+\/stream\/(\w+)$/);
  if (sm) {
    globalThis.AIR ??= { connectionStatus: 'disconnected', isPublished: true, viewerCount: 0, peakViewers: 0 };
    const A = globalThis.AIR,
      k = sm[1];
    if (k !== 'config') console.log('STREAM', k);
    if (k === 'start')
      Object.assign(A, {
        whipUrl: 'https://customer.live.test/whip/abc123secretaddress',
        whepUrl: 'https://customer.live.test/whep/abc',
        inviteToken: 'KGL-4821',
      });
    if (k === 'resume') Object.assign(A, { connectionStatus: 'connected', viewerCount: 37, peakViewers: 52, streamHealth: 'good', uploadSpeed: '4.2 Mbps' });
    if (k === 'pause') A.connectionStatus = 'paused';
    if (k === 'stop') A.connectionStatus = 'ended';
    if (k === 'reset') globalThis.AIR = null;
    return ok({ ...A });
  }
  if (/hosted-events\/eligibility/.test(p)) return ok({ canHostFree: true, canHost: true, canHostPaid: true, hostingEnabled: true, enabled: true });
  if (/hosted-events$/.test(p) && m === 'GET')
    return ok(
      fresh
        ? []
        : [
            {
              id: 'o1',
              title: 'Kigali Jazz Night',
              eventDate: day(0),
              startTime: '19:00:00',
              endTime: '23:59:00',
              isPublished: true,
              published: true,
              eventStatus: 'APPROVED',
              streamStatus: 'LIVE',
              isLive: true,
              allowWishInvites: true,
            },
            {
              id: 'o2',
              title: 'Umuganura Open Stage With Every Friend Of The House',
              eventDate: day(6),
              startTime: '18:00:00',
              published: true,
              isPublished: true,
              streamFee: 5000,
              allowWishInvites: false,
            },
            { id: 'o3', title: 'New Year Set', eventDate: day(2), startTime: '20:00:00', published: false, isPublished: false },
            { id: 'o4', title: 'Christmas Choir', eventDate: day(-5), startTime: '17:00:00', endTime: '19:00:00', published: true, isPublished: true },
          ],
    );
  if (/unpublish-impact/.test(p)) return ok({ ticketsSold: 3, pendingWishes: 2 });
  if (/(customer|coordinator)\/(streams|completed-streams)/.test(p) && m === 'GET' && !/chats/.test(p))
    return ok(
      fresh
        ? []
        : [
            ['s1', 'e3', 'Aline And Eric, The Wedding', 'Wedding', -60, '2h 14m', 214, 2],
            ['s2', 'e5', 'Baby Shower For Grace', 'Baby Shower', -90, '58m', 36, 1],
            ['s3', 'e6', 'Umuganura 2026', 'Community', -120, '3h 02m', 980, 0],
          ].map(([id, e, n, k, d, l, v, c]) => ({
            id,
            eventId: e,
            eventTitle: n,
            streamTitle: n,
            eventType: k,
            photographerName: 'Lume Creatives',
            streamDate: day(d),
            streamTime: '14:00:00',
            duration: l,
            totalViewers: v,
            peakViewers: v,
            totalMessages: c ? 3 : 0,
            totalVideoMessages: c,
            coverImage: pic(id === 's1' ? WED[0] : id === 's2' ? WED[4] : FEST[0]),
            messages: [],
          })),
    );
  if (/chats/.test(p))
    return ok(
      /e6/.test(p)
        ? []
        : [
            { id: 'c1', viewerUsername: 'aline_k', message: 'Murakoze! What a beautiful day, we are watching from Musanze.', time: '14:22' },
            { id: 'c2', viewerUsername: '', message: 'So happy for you both.', time: '14:30' },
            { id: 'c3', viewerUsername: 'uncle_jean', message: 'The dance! Play it again!', time: '15:02' },
            { id: 'v1', viewerUsername: 'grace', videoUrl: '/uploads/clip.mp4', duration: '0:24', time: '14:40', viewed: false },
            ...(/e3/.test(p) ? [{ id: 'v2', viewerUsername: 'patrick', videoUrl: '/uploads/clip.mp4', duration: '0:41', time: '15:10', viewed: true }] : []),
          ],
    );
  const all = [...books(), ...received()];
  const one = p.match(/photobooks\/([a-z0-9]+)$/);
  if (one && m === 'GET') {
    const b = all.find((x) => x.id === one[1]);
    if (b && done[b.id]) Object.assign(b, done[b.id]);
    return b ? ok(b) : { action: 0, message: 'This photobook was not found.' };
  }
  if (m === 'PUT' && /photobook\/[a-z0-9]+$/.test(p)) {
    const k = p.split('/').at(-1);
    let v = {};
    try {
      v = JSON.parse(typeof body === 'string' ? body : '{}');
    } catch {}
    done[k] = { ...done[k], layout: v.layout };
    return ok(null);
  }
  if (/photobook\/[a-z0-9]+\/accept/.test(p)) {
    done[p.split('/').at(-2)] = { status: 'COMPLETED', completedAt: new Date().toISOString() };
    return ok(null);
  }
  if (/photobook\/[a-z0-9]+\/(send|request-changes)/.test(p)) {
    done[p.split('/').at(-2)] = { status: 'SENT_TO_PHOTOGRAPHER', sentAt: new Date().toISOString() };
    return ok(null);
  }
  if (/photobooks\/[a-z0-9]+\/resubmit/.test(p)) {
    done[p.split('/').at(-2)] = { status: 'RESUBMITTED', resubmittedAt: new Date().toISOString() };
    return ok(null);
  }
  if (/photobook\/sources$/.test(p))
    return ok(
      albums()
        .filter((a) => !a.isLocked)
        .map((a) => ({
          id: a.id,
          title: a.title,
          sourceType: 'event',
          priced: false,
          photoCount: a.images.length,
          usableCount: a.images.length,
          ownerId: a.photographer,
          ownerName: a.photographer,
          coverUrl: a.thumbnail,
        })),
    );
  const src = p.match(/sources\/(\w+)\/photos/);
  if (src) {
    const a = albums().find((a) => a.id === src[1]);
    return ok({ items: a.images.map((i) => ({ id: i.id, thumbUrl: i.fileUrl, sourceType: 'event' })) });
  }
  if (/photographer\/photobooks$/.test(p)) return ok(fresh ? [] : received().map((b) => ({ ...b, ...done[b.id] })));
  if (/photobooks$/.test(p)) return ok(fresh ? [] : books().map((b) => ({ ...b, ...done[b.id] })));
  const al = p.match(/(?:customer\/albums|coordinator\/galleries)\/(\w+)$/);
  if (al) {
    const a = albums().find((x) => x.id === al[1]);
    if (!a) return { action: 0, message: 'Album not found.' };
    if (m === 'DELETE') return ok(null);
    const many = a.isLocked
      ? []
      : Array.from({ length: a.photoCount }, (_, i) => {
          const s = [...WED, ...FEST, ...GRAD, ...PORT];
          return { id: a.id + '-' + i, fileUrl: i < a.images.length ? a.images[i].fileUrl : pic(s[(i * 7 + 3) % s.length]), caption: null, sortOrder: i };
        });
    return ok({
      ...a,
      eventLocation: 'Nyamata, Bugesera',
      isCompleted: true,
      expiresAt: day(a.isLocked ? -9 : 174, 9),
      downloadedCount: 12,
      images: many,
      payment: null,
    });
  }
  if (p === '/customer/albums') return ok(fresh ? [] : albums());
  if (p === '/photographer/albums') return ok(fresh ? [] : albums());
  const oe = p.match(/customer\/events\/(\w+)$/);
  if (oe && m === 'GET') {
    const e = [...EV.client(), ...EV.coord(), ...EV.photo()].find((x) => x.id === oe[1]);
    if (!e) return { action: 0, message: 'Event not found' };
    const st = [
      ['created', 'Created'],
      ['booked', 'Photographer booked'],
      ['paid', 'First payment'],
      ['live', 'The day'],
      ['album', 'Album delivered'],
      ['done', 'Completed'],
    ];
    const n = e.status === 'completed' ? 6 : e.eventStatus === 'PENDING' ? 1 : 3;
    return ok({
      ...e,
      description: 'A traditional introduction ceremony with both families, dancing and a dinner in the garden.',
      eventTags: 'gusaba, family, dance',
      eventOrganizer: 'Uwase Family',
      latitude: -1.95,
      longitude: 30.11,
      packageName: e.packageName ?? 'Full Day',
      packagePrice: 50000,
      packageCurrencyAbbreviation: 'RWF',
      packageDurationHours: 8,
      packageIncludedPhotos: 300,
      packageIncludedVideos: 1,
      packageDescription: 'Two photographers, a private album and one short film.',
      eventVisibility: 'PUBLIC',
      photographer: { id: 'p1', firstName: 'Lume', lastName: 'Creatives', displayName: 'Lume Creatives', profilePicture: pic('34521459') },
      bookingStatus: role === 'photographer' && e.eventStatus === 'PENDING' ? 'PENDING' : 'ACCEPTED',
      createdAt: day(-20, 9),
      bookingProgress: st.map(([key, label], i) => ({ key, label, done: i < n })),
    });
  }
  if (/customer\/payments\/balance/.test(p)) return ok({ totalPaid: 267.1, totalPending: 20.55, totalFailed: 0, totalGifts: 36 });
  if (/(customer|coordinator)\/payments$/.test(p))
    return ok({
      content: [
        {
          id: 'pay0',
          eventId: 'e2',
          eventTitle: 'Gusaba Of Diane And Yves',
          photographerName: 'Lume Creatives',
          amount: 20000,
          amountInUsd: 13.7,
          paidAmount: 20000,
          paidAmountInUsd: 13.7,
          status: 'COMPLETED',
          escrowStatus: 'HELD',
          escrowPercentage: 40,
          heldAmount: 8000,
          heldAmountInUsd: 5.48,
          paymentType: 'BOOKING',
          createdAt: day(-19, 9),
          currencyAbbreviation: 'RWF',
        },
        {
          id: 'pay1',
          eventId: 'e2',
          eventTitle: 'Gusaba Of Diane And Yves',
          photographerName: 'Lume Creatives',
          amount: 50000,
          amountInUsd: 34.25,
          paidAmount: 20000,
          paidAmountInUsd: 13.7,
          status: 'PARTIAL',
          paymentType: 'BOOKING',
          createdAt: day(-9, 9),
          currencyAbbreviation: 'RWF',
        },
        {
          id: 'pay2',
          eventId: 'e1',
          eventTitle: 'Aline And Eric',
          photographerName: 'Lume Creatives',
          amount: 350000,
          amountInUsd: 239.7,
          paidAmount: 350000,
          paidAmountInUsd: 239.7,
          status: 'COMPLETED',
          escrowStatus: 'RELEASED',
          escrowPercentage: 50,
          releasedAmountInUsd: 119.8,
          eventCompletionStatus: 'COMPLETED',
          paymentType: 'BOOKING',
          createdAt: day(-60, 9),
          currencyAbbreviation: 'RWF',
        },
      ],
      totalElements: 3,
      totalPages: 1,
    });
  if (/customer\/events$/.test(p) && u.searchParams.get('size') === '100' && !fresh)
    return ok([
      ...EV.client(),
      { id: 'e9', title: 'Umuganura 2026', eventDate: day(-120), status: 'COMPLETED', eventStatus: 'COMPLETED', photographerId: 'x2' },
    ]);
  if (/customer\/events(\?|$)/.test(p)) return ok(fresh ? [] : EV.client());
  if (/coordinator\/events$/.test(p)) return ok(fresh ? [] : EV.coord());
  if (/photographer\/events$/.test(p)) return ok(fresh ? [] : EV.photo());
  if (/blocked-dates/.test(p)) {
    const d = u.searchParams.get('date');
    if (m === 'DELETE' && d) blocked.delete(d);
    return ok([...blocked]);
  }
  if (/photographer-categories/.test(p))
    return ok(
      ['Wedding', 'Birthday', 'Graduation', 'Baby Shower', 'Corporate', 'Portrait', 'Fashion', 'Food'].map((n, i) => ({
        id: 'cat' + i,
        name: n,
        isActive: true,
      })),
    );
  if (/(add|update|delete)-availability/.test(p)) {
    console.log(m, p, body);
    return ok({});
  }
  if (/referral\/me/.test(p))
    return ok(
      fresh
        ? {
            code: 'NEWONE',
            link: 'http://localhost:3210/r/NEWONE',
            qualifying: 0,
            cap: 40,
            sharePercent: 70,
            nextMilestone: 10,
            nextSharePercent: 75,
            maxRate: false,
            complete: false,
            pending: 0,
            underReview: 0,
            minQualifyingUsd: 10,
            referrals: [],
            hasReferrer: false,
            referrerName: null,
            myReferral: null,
            unlocked: null,
          }
        : {
            code: 'NSHUTI',
            link: 'http://localhost:3210/r/NSHUTI',
            qualifying: 13,
            cap: 40,
            sharePercent: 75,
            nextMilestone: 20,
            nextSharePercent: 80,
            maxRate: false,
            complete: false,
            pending: 2,
            underReview: 1,
            minQualifyingUsd: 10,
            referrals: [
              { name: 'Grace Mutesi', status: 'QUALIFIED', date: day(-20), signedUp: true, verifiedPublished: true, firstSale: true, hint: null },
              { name: 'Eric Mugisha', status: 'PENDING', date: day(-4), signedUp: true, verifiedPublished: false, firstSale: false, hint: null },
            ],
            hasReferrer: false,
            referrerName: null,
            myReferral: null,
            unlocked: null,
          },
    );
  if (/collab\/albums\/ca1$/.test(p) && m === 'GET')
    return ok({
      album: { id: 'ca1', title: 'Gusaba Of Diane And Yves', coverImage: PIC(WED[0]), imageCount: 412 },
      collaborators: [{ id: 'x2', name: 'Grace Mutesi', avatar: PIC('37967337'), membershipId: 'mm1', joinedAt: day(-5) }],
      invites: [
        {
          id: 'iv1',
          token: 'tok',
          link: 'http://localhost:3201/user/photographer/collaborate/join/tok',
          note: 'For the reception',
          expiresAt: day(10),
          createdAt: day(-6),
          joinedCount: 1,
        },
      ],
      submissions: WED.slice(3, 9).map((x, i) => ({
        id: 's' + i,
        albumId: 'ca1',
        imageUrl: PIC(x),
        thumbnailUrl: PIC(x),
        status: i < 4 ? 'PENDING' : i === 4 ? 'APPROVED' : 'REJECTED',
        reviewNote: i === 5 ? 'A little out of focus' : null,
        submittedAt: day(-1, 10),
        collaborator: { id: 'x2', name: 'Grace Mutesi', avatar: PIC('37967337') },
      })),
    });
  if (/collab\/(joined|memberships)[^/]*\/cj1$|collab\/joined\/cj1/.test(p) && m === 'GET')
    return ok({
      album: { id: 'cj1', title: 'Umuganura 2026', coverImage: PIC(FEST[0]), imageCount: 88 },
      owner: { id: 'x9', name: 'Blaise Hirwa' },
      submissions: FEST.slice(0, 4).map((x, i) => ({
        id: 'j' + i,
        albumId: 'cj1',
        imageUrl: PIC(x),
        thumbnailUrl: PIC(x),
        status: ['PENDING', 'APPROVED', 'APPROVED', 'REJECTED'][i],
        submittedAt: day(-3, 9),
        collaborator: { id: 'me', name: 'Patrick Nshuti' },
      })),
    });
  if (/collab\/(invites?|join|public)/.test(p) && m === 'GET')
    return ok({
      album: { id: 'cj1', title: 'Umuganura 2026', coverImage: PIC(FEST[0]), imageCount: 88 },
      owner: { id: 'x9', name: 'Blaise Hirwa' },
      state: 'OPEN',
      expiresAt: day(4),
    });
  if (/collab\/albums$|collab\/owned/.test(p))
    return ok(
      fresh
        ? []
        : [
            { id: 'ca1', title: 'Gusaba Of Diane And Yves', coverImage: PIC(WED[0]), imageCount: 412, collaboratorCount: 1, pendingCount: 4 },
            { id: 'ca2', title: 'Graduation Of Eric', coverImage: PIC(GRAD[0]), imageCount: 96, collaboratorCount: 0, pendingCount: 0 },
          ],
    );
  if (/collab\/joined/.test(p))
    return ok(
      fresh
        ? []
        : [
            {
              id: 'cj1',
              title: 'Umuganura 2026',
              coverImage: PIC(FEST[0]),
              imageCount: 88,
              owner: { id: 'x9', name: 'Blaise Hirwa' },
              counts: { pending: 1, approved: 2, rejected: 1 },
            },
          ],
    );
  if (/workspaces\/sent/.test(p))
    return ok(
      fresh
        ? []
        : [
            {
              id: 'w1',
              status: 'ACCEPTED',
              owner: { id: me.id, name: 'Patrick Nshuti' },
              invitee: { id: 'x7', name: 'Solange Uwera', email: 'solange@example.com', registered: true },
              inviteeEmail: 'solange@example.com',
              createdAt: day(-30),
              respondedAt: day(-29),
            },
            {
              id: 'w2',
              status: 'PENDING',
              owner: { id: me.id, name: 'Patrick Nshuti' },
              invitee: { id: null, name: 'jean@example.com', email: 'jean@example.com', registered: false },
              inviteeEmail: 'jean@example.com',
              createdAt: day(-2),
              expiresAt: day(5),
              delivery: 'email',
            },
          ],
    );
  if (/workspaces\/activity/.test(p))
    return ok(
      fresh
        ? []
        : [
            {
              id: 'a1',
              at: day(-1, 14),
              actor: 'Solange Uwera',
              outcome: 'done',
              method: 'POST',
              what: 'bookings',
              status: 200,
              summary: 'Accepted a booking',
            },
          ],
    );
  if (/plans/.test(p)) return ok(fresh ? [] : []);
  if (/payments\/options/.test(p)) {
    const cc = u.searchParams.get('country') ?? 'RW';
    return ok({
      country: cc,
      currency: cc === 'KE' ? 'KES' : cc === 'TZ' ? 'TZS' : 'RWF',
      supported: true,
      operators:
        cc === 'KE'
          ? [{ id: 'MPESA', name: 'M-Pesa', iconKey: 'mpesa', type: 'MOBILE_MONEY' }]
          : [
              { id: 'MTN', name: 'MTN MoMo', iconKey: 'mtn', type: 'MOBILE_MONEY' },
              { id: 'AIRTEL', name: 'Airtel Money', iconKey: 'airtel', type: 'MOBILE_MONEY' },
            ],
      supportsCard: true,
      supportsMobileMoney: true,
    });
  }
  if (/payments\/country/.test(p)) return ok({ country: 'RW', source: 'IP', supported: true });
  // Pretend payments. The number decides: it ends in 111 and is declined, in 222 and nobody answers, otherwise it arrives after five seconds.
  if (/\/(photographer|customer|coordinator)\/search$/.test(p)) {
    const n = (u.searchParams.get('q') ?? '').toLowerCase();
    if (n === 'down') return null;
    return ok({
      events: [
        { id: 'e2', title: 'gusaba of Diane and Yves', date: day(12).slice(0, 10) },
        { id: 'e3', title: 'Keza turns thirty one', date: day(47).slice(0, 10) },
      ].filter((x) => x.title.toLowerCase().includes(n)),
      clients: role === 'photographer' ? [{ id: 'x1', title: 'Diane Ingabire' }].filter((x) => x.title.toLowerCase().includes(n)) : [],
      packages: [],
    });
  }
  if (/events\/[a-z0-9]+\/candidates$/.test(p)) {
    const c = (id, n, pic1, t, o = {}) => ({
      candidateId: 'cand' + id,
      photographerId: 'ph' + id,
      photographerName: n,
      name: n,
      profilePicture: PIC(pic1),
      avatar: PIC(pic1),
      photographerType: o.studio ? 'STUDIO' : 'FREELANCER',
      rating: o.r ?? 4.8,
      reviewCount: o.rc ?? 31,
      distanceLabel: o.d ?? '3 km away',
      city: 'Kigali',
      recommendationTier: t,
      smartTier: t,
      matchScore: o.m ?? 92,
      primarySpecialty: o.s ?? 'Wedding',
      specialties: ['Wedding'],
      about: 'I tell the story of a day in quiet pictures, and I stay until the last dance.',
      deliveryPolicy: o.pk ? 'PHOTOGRAPHER_PACKAGE' : 'CLIENT',
      packageDeliveryDays: o.pk ? 14 : undefined,
      matchedPackageId: o.pk ? 'k1' : undefined,
      matchedPackageName: o.pk ? 'Full Day' : undefined,
      matchedPackagePrice: o.pk ? 450 : undefined,
      matchedPackageCurrency: o.pk ? 'USD' : undefined,
      pricingMode: o.pk ? 'PHOTOGRAPHER_PACKAGE' : 'CLIENT_OFFER',
      instagramFollowers: 12400,
    });
    return ok({
      eventId: 'e2',
      status: 'MATCHES_AWAITING_SELECTION',
      bookingMode: 'HYBRID',
      eventTitle: 'Gusaba of Diane and Yves',
      eventDate: day(12).slice(0, 10),
      startTime: '10:00:00',
      endTime: '18:00:00',
      city: 'Kigali',
      minBudget: 350000,
      maxBudget: 600000,
      matchStatus: 'ACTIVE',
      windowExpiresAt: new Date(Date.now() + 9.3 * 36e5).toISOString(),
      invitedCount: 9,
      pendingCount: 4,
      declinedCount: 1,
      expiredCount: 0,
      noLongerAvailableCount: 0,
      canRepost: true,
      canConvertToDirect: true,
      serverNow: new Date().toISOString(),
      candidates: [
        c(1, 'Grace Umutoni', '20419257', 'PREMIUM'),
        c(2, 'Ineza Studio', '37967337', 'PREMIUM', { studio: 1, pk: 1, m: 88, d: '8 km away' }),
        c(3, 'Blaise Hirwa', '19579986', 'PREFERRED', { m: 81, r: 4.6 }),
      ],
    });
  }
  if (/photographers\/ph\d\/packages$/.test(p))
    return ok([
      {
        id: 'k1',
        packageName: 'Full Day',
        price: 450,
        currencyAbbreviation: 'USD',
        durationHours: 10,
        includedPhotos: 400,
        includedVideos: 1,
        deliveryDays: 14,
        isActive: true,
      },
      {
        id: 'k2',
        packageName: 'Half Day',
        price: 380000,
        currencyAbbreviation: 'RWF',
        durationHours: 5,
        includedPhotos: 200,
        deliveryDays: 10,
        isActive: true,
      },
    ]);
  if (/select-photographer$/.test(p)) {
    console.log('SELECT', body);
    const b = JSON.parse(body || '{}');
    return ok(
      b.packageId
        ? {
            bookingId: 'bk',
            declarationId: 'pay1',
            depositAmount: b.packageId === 'k1' ? (450 * b.escrowPercentage) / 100 : (380000 * b.escrowPercentage) / 100,
            currency: b.packageId === 'k1' ? 'USD' : 'RWF',
            escrowPercentage: b.escrowPercentage,
          }
        : { bookingId: 'bk', declarationId: 'pay1', depositAmount: 190000, currency: 'RWF', escrowPercentage: b.escrowPercentage },
    );
  }
  if (/explore\/saves$/.test(p))
    return ok({
      items: fresh
        ? []
        : [
            ['41165884', 'Umuganura Dancers', 0.71],
            ['20419257', 'Laughing In Colour', 0.72, 34],
            ['30049859', 'Kigali Nights', 1.5],
            ['37967337', '', 0.8],
            ['31733150', 'Gusaba In Rusororo', 1.3],
          ].map(([i, t, r, s], k) => ({
            id: 's' + k,
            mediaType: s ? 'VIDEO' : 'PHOTO',
            title: t,
            creator: { name: 'Blaise Hirwa' },
            thumbnailUrl: PIC(i),
            aspectRatio: r,
            durationSeconds: s ?? null,
            price: { amount: k === 2 ? 4.5 : 4, currency: 'USD' },
          })),
    });
  if (/explore\/purchases$/.test(p))
    return ok({
      purchases: fresh
        ? []
        : [
            { refid: 'r1', paidAt: day(-4), amount: 5800, currency: 'RWF', title: 'Umuganura Dancers', unlockCode: 'ABC' },
            { refid: 'r2', paidAt: day(-40), amount: 12, currency: 'USD', title: 'Kigali Nights And Three More', unlockCode: null },
          ],
    });
  if (/content\/unlock/.test(p))
    return ok({
      refid: 'r1',
      zipUrl: '/zip',
      items: ['41165884', '30049859', '31733150'].map((i, k) => ({
        id: 'u' + k,
        mediaType: 'PHOTO',
        title: 'Umuganura ' + (k + 1),
        thumbnailUrl: PIC(i),
        downloadUrl: '/x',
      })),
    });
  if (/donation-tiers/.test(p)) return ok({ baseCurrency: 'RWF', tiers: [1000, 2000, 5000, 10000].map((amount) => ({ amount, currency: 'RWF' })) });
  if (/public\/donations$/.test(p) && m === 'POST') {
    console.log('DONATION', u.search, body);
    return ok({ id: 'don' + Date.now() });
  }
  if (/xentripay\/initiate|restore-payment/.test(p) && m === 'POST') {
    const n = (body.match(/"(?:phone|phoneNumber|payerPhone|cnumber|msisdn)"\s*:\s*"([^"]*)"/) ?? [])[1] ?? body;
    const id = 'PREVIEW-' + (1000 + paid.size);
    paid.set(id, { at: Date.now(), end: /111"?/.test(n.slice(-4)) ? 'no' : /222"?/.test(n.slice(-4)) ? 'silent' : 'yes' });
    return ok({ refid: id, status: 'PENDING' });
  }
  const st = p.match(/xentripay\/status\/(\S+)/);
  if (st) {
    const x = paid.get(st[1]);
    const old = Date.now() - (x?.at ?? 0) > 5000;
    return ok({ refid: st[1], status: !x || !old || x.end === 'silent' ? 'PENDING' : x.end === 'no' ? 'FAILED' : 'SUCCESS' });
  }
  if (/wallet\/me\/movements/.test(p))
    return ok({
      content: fresh
        ? []
        : (role === 'photographer'
            ? [
                ['BALANCE', 'Full Day, Diane And Yves', 240, 'CREDIT', -1],
                ['WITHDRAWAL', 'To MTN MoMo', 300, 'DEBIT', -3],
                ['TIPS', 'Mugisha Family Portraits', 12, 'CREDIT', -4],
                ['PHOTO_PURCHASE', 'Umuganura 2026', 18.5, 'CREDIT', -8],
              ]
            : [
                ['CLIENT_SPEND', 'Gusaba Of Diane And Yves', 13.7, 'DEBIT', -1],
                ['TIPS', 'Lume Creatives', 10, 'DEBIT', -3],
                ['REFUND', 'Aline And Eric', 36, 'CREDIT', -20],
              ]
          ).map(([c, d, a, k, n], i) => ({
            id: 'mv' + i,
            walletId: 'w',
            category: c,
            direction: k,
            amountUsd: a,
            originalAmount: a * 1460,
            originalCurrency: 'RWF',
            sourceType: 'PAYMENT_DECLARATION',
            description: d,
            createdAt: day(n, 10),
          })),
      totalElements: 4,
      totalPages: 1,
      number: 0,
      size: 50,
    });
  if (/withdrawable-sources/.test(p) && role === 'organizer' && !fresh)
    return {
      ...ok([
        { source: 'STREAM_FEES', label: 'Stream revenue', availableBalance: 210, availableRwf: 306600, isGiftWithdrawal: false },
        { source: 'BALANCE', label: 'Booking earnings', availableBalance: 0, isGiftWithdrawal: false },
      ]),
      waiting: [
        { eventId: 'o1', event: 'Kigali Jazz Night', amount: 640, from: day(4, 2), cancelled: false },
        { eventId: 'o9', event: 'Lake Kivu Picnic', amount: 30, from: null, cancelled: true },
      ],
      withdrawalFree: true,
    };
  if (/withdrawable-sources/.test(p))
    return ok(
      fresh
        ? []
        : role === 'photographer'
          ? [
              { source: 'BALANCE', label: 'Booking earnings', availableBalance: 320, isGiftWithdrawal: false },
              { source: 'TIPS', label: 'Tips', availableBalance: 34, isGiftWithdrawal: false },
              { source: 'BONUSES', label: 'Bonuses', availableBalance: 0, isGiftWithdrawal: false },
            ]
          : [{ source: 'BALANCE', label: 'Balance', availableBalance: 36, isGiftWithdrawal: false }],
    );
  if (/withdrawal-methods/.test(p) && m === 'GET')
    return ok(
      fresh
        ? []
        : [
            {
              id: 'wm1',
              methodType: 'MOBILE_MONEY',
              bankName: 'MTN Mobile Money',
              accountNumber: '0788000123',
              accountName: 'Preview Person',
              isDefault: true,
            },
            {
              id: 'wm2',
              methodType: 'BANK_TRANSFER',
              bankName: 'Bank Of Kigali',
              accountNumber: '0001234567',
              accountName: 'Preview Person',
              isDefault: false,
            },
          ],
    );
  if (/totp\/status/.test(p)) return { action: 1, twoFactorEnabled: !fresh };
  if (/withdraw\/initiate/.test(p))
    return ok({
      verificationId: 'v1',
      method: 'EMAIL',
      maskedDestination: 'p***@example.com',
      requiresOtp: true,
      retryAfterSeconds: 45,
      feePreview: ((a) => ({ totalFee: a * 0.03, percentageFee: a * 0.03, additionalCharge: 0, netAmount: a * 0.97, feePercentage: 3 }))(
        JSON.parse(body || '{}').amount ?? 100,
      ),
    });
  if (/withdraw\/verify/.test(p)) return /111111/.test(body) ? { action: 0, message: 'That code is not right.', remainingAttempts: 2 } : ok({});
  if (/withdraw\/resend-otp/.test(p)) return ok({ maskedDestination: 'p***@example.com', retryAfterSeconds: 45 });
  if (/photographer\/transactions/.test(p)) {
    const rows = fresh
      ? []
      : [
          ['Booking earnings', 'Full Day, Diane And Yves', 240, -1],
          ['Withdrawal', 'Withdrawal to MTN MoMo', -300, -3],
          ['Tip', 'Tip from a guest at Mugisha Family Portraits', 12, -4],
          ['Album & photo sales', 'Umuganura 2026', 18.5, -8],
          ['Booking earnings', 'Two Hours, Eric Mugisha', 55, -41],
        ];
    return ok({
      content: rows.map(([l, s, a, n], i) => ({
        id: 'a' + i + 'b2c3d4-0000-4000-8000-000000000000',
        createdAt: day(n, 10),
        amount: a,
        amountInUsd: a,
        paidAmount: a,
        currencyAbbreviation: 'USD',
        status: 'COMPLETED',
        paymentType: l,
        serviceType: l,
        service: s,
        eventTitle: s,
        description: s,
        paymentMethod: '-',
        transactionId: 'a' + i + 'b2c3d4',
        reference: 'r' + i,
        direction: a < 0 ? 'DEBIT' : 'CREDIT',
      })),
      totalElements: rows.length,
      totalPages: 1,
      number: 0,
      size: 20,
    });
  }
  if (/payroll-report/.test(p))
    return ok({
      period: 'From 2026-12-01 - 2026-12-31',
      generatedDate: day(0),
      total: 389,
      paid: 334,
      pending: 55,
      initial: 0,
      transactions: [
        { id: 't0', date: day(-1), description: 'Diane And Yves', type: 'Booking', amount: 240, status: 'Paid' },
        { id: 't1', date: day(-3), description: 'Mugisha Family Portraits', type: 'Booking', amount: 55, status: 'Pending' },
      ],
    });
  return undefined;
}
module.exports = { answer, people, EV, albums, books, received, WED, GRAD, FEST, PORT, day, pic, PIC, ok };
