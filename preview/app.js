/* global __dirname, Buffer */
/**
 * What the phone app asks for in its own way: signing in with a token, and the public pages (events, photographers, Explore, live, wishes).
 * Returns undefined for everything else, and then world.js answers.
 */
const w = require('./world');
const { ok, pic, day, people, EV, WED, GRAD, FEST, PORT } = w;

const ROLE = { client: 'Client', organizer: 'Event-Coordinator', photographer: 'Photographer' };
const jwt = (who) => `e30.${Buffer.from(JSON.stringify({ sub: `${who}@preview.test`, who, exp: 4e9 })).toString('base64url')}.preview`;
/** Who is asking, from the token the pretend sign-in gave out. */
exports.whoOf = (header) => {
  try { const who = JSON.parse(Buffer.from((header ?? '').split('.')[1], 'base64url').toString()).who; return people[who] ? who : null; } catch { return null; }
};
const session = (who) => {
  const p = people[who];
  return { action: 1, message: 'Welcome back', token: jwt(who), refreshToken: `refresh-${who}`, customerId: p.id, email: `${who}@preview.test`, firstName: p.firstName, lastName: p.lastName, customerType: ROLE[who.replace('new', '')], profilePicture: p.profilePicture, coverPicture: pic(WED[2]), profileCompletionPercentage: p.completionPercentage ?? 100 };
};
const personIn = (text) => Object.keys(people).sort((a, b) => b.length - a.length).find((k) => String(text ?? '').toLowerCase().includes(k)) ?? 'client';

// The photographers clients see.
const STUDIOS = [
  ['x1', 'Patrick', 'Nshuti', 'Nshuti Frames', '34521459', WED, ['Wedding', 'Traditional'], 4.9, 38, 80000],
  ['x2', 'Grace', 'Mutesi', 'Lume Creatives', '37967337', [...PORT, ...WED.slice(4, 9)], ['Portrait', 'Birthday'], 4.8, 21, 60000],
  ['x3', 'Blaise', 'Hirwa', 'Blaise Hirwa', '20359964', FEST, ['Concert', 'Culture'], 4.7, 44, 120000],
  ['x4', 'Ineza', 'Uwimana', 'Ineza Studio', '20419257', GRAD, ['Graduation', 'Corporate'], 5, 12, 45000],
];
const pack = (id, name, price, hours, photos, o = {}) => ({ id, packageName: name, price, currencyId: 'rwf', currencyAbbreviation: 'RWF', currencySymbol: 'RF', currencyName: 'Rwandan Franc', priceUnit: 'event', durationHours: hours, description: o.d ?? `${hours} hours with one photographer.`, isActive: true, includedPhotos: photos, includedVideos: o.v ?? 0, extraPhotoPrice: 1500, extraVideoPrice: 20000, hasLiveStream: !!o.live, photobookPhotos: o.book ?? 0, deliveryDays: o.days ?? 7, serviceType: 'OUTDOOR', createdAt: day(-90, 9), updatedAt: day(-9, 9), features: [['Edited photos', true], ['Online album', true], ['Second photographer', !!o.v], ['Live stream', !!o.live]].map(([featureName, isIncluded], i) => ({ id: `${id}f${i}`, featureName, isIncluded, displayOrder: i })) });
const packs = (from) => [pack('k1', 'Two Hours', from, 2, 60), pack('k2', 'Half Day', from * 2.5, 5, 180, { v: 1 }), pack('k3', 'The Whole Day', from * 5, 10, 400, { v: 2, live: true, book: 30, days: 14 })];
const card = ([id, , , name, face, pics, kinds, rating, reviewCount, from]) => ({ id, name, avatar: pic(face), cover: pic(pics[0]), pictures: pics.slice(0, 4).map(pic), rating, reviewCount, completedEvents: reviewCount + 9, city: 'Kigali', specialties: kinds, startingPrice: from, currency: 'RWF', priceUnit: 'event', startingPriceUsd: from / 1460, eventPrice: { amount: from, currency: 'RWF', symbol: 'RF', unit: 'event' }, joinedAt: day(-300), currentStatus: 'Available', verified: true });
const profile = (s) => ({ id: s[0], firstName: s[1], lastName: s[2], email: null, phone: null, customerType: 'Photographer', profilePicture: pic(s[4]), coverPicture: pic(s[5][1]), city: 'Kigali', address: 'Kigali, Rwanda', preferredUsername: s[3], displayName: s[3], fullName: `${s[1]} ${s[2]}`, joinedFrom: day(-300), specialties: s[6].map((name, i) => ({ id: `s${i}`, name })), rating: s[7], about: 'I photograph people the way their families remember them: close, warm, and laughing.', spokenLanguages: 'Kinyarwanda, English, French', reviews: reviews(), availabilities: [], professionalSkills: [], equipments: [], educationLevels: [], certifications: [], trainings: [], packages: packs(s[9]), projects: s[5].slice(0, 6).map((x, i) => ({ id: `p${i}`, title: ['Aline And Eric', 'The Garden', 'First Dance', 'Morning Light', 'Two Families', 'Late Evening'][i], description: 'Kigali', year: 2026, projectImage: pic(x) })), workExperiences: [], isVerified: true, twoFactorEnabled: true, completedEvents: s[8] + 9, acceptedBookings: s[8], respondedBookings: s[8] + 2, acceptanceRate: 96, currentStatus: 'Available', nextAvailableDate: null, isTeamMember: false, needsUsername: false, completionPercentage: 100, priority: 0, pendingChangesCount: 0 });
const reviews = () => [['Aline Uwase', 5, 'We forgot there was a camera, and then we saw the photos.', -20], ['Eric Mugisha', 5, 'On time, calm, and kind to my grandmother.', -61], ['Diane Ingabire', 4, 'Beautiful pictures. The album came a day later than we thought.', -120]].map(([reviewerName, rating, comment, ago], i) => ({ id: `r${i}`, reviewerName, clientName: reviewerName, rating, comment, createdAt: day(ago, 12) }));

// The events everybody can see. Real enough for each state: on air now, soon, sold with a ticket, over.
const shown = (e, o = {}) => ({ ...e, eventStatus: 'PUBLISHED', isPublished: true, listingStatus: 'APPROVED', eventVisibility: 'PUBLIC', bookingStatus: 'ACCEPTED', completionStatus: 'NOT_COMPLETED', allowWishInvites: true, attendanceMode: 'IN_PERSON', streamType: 'free', hasInviteCode: false, creator: { id: 'u-org', firstName: 'Eric', lastName: 'Mugisha', displayName: 'Eric Mugisha', profilePicture: pic('37967337'), customerType: 'Event-Coordinator' }, photographer: { id: 'x3', firstName: 'Blaise', lastName: 'Hirwa', displayName: 'Blaise Hirwa', profilePicture: pic('20359964') }, photographerId: 'x3', photographerName: 'Blaise Hirwa', eventCategory: { id: 'cat', name: e.category ?? 'Concert' }, updatedAt: day(-1, 9), ...o });
const events = () => {
  const c = EV.coord(), k = EV.client();
  return [shown(c[0], { eventStatus: 'ONGOING', streamStatus: 'connected', hasLiveStream: true, streamType: 'entry_fee' }), shown(k[0], { eventCategory: { id: 'cat2', name: 'Wedding' } }), shown(c[1]), shown(c[2]), shown(c[3], { eventStatus: 'COMPLETED', completionStatus: 'COMPLETED', albumDelivered: true })];
};

const NATURE = [['41165884', 'Umuganura Dancers', 'CULTURE', 'Culture', 5800], ['30049859', 'Kigali Nights', 'URBAN', 'City Life', 4200], ['20419257', 'Laughing In Colour', 'PORTRAIT', 'Portrait', 3500], ['31733150', 'Gusaba In Rusororo', 'CULTURE', 'Culture', 6400], ['27060723', 'Drums At Noon', 'CULTURE', 'Culture', 5200], ['37967337', 'The Look', 'PORTRAIT', 'Portrait', 3000], ['32005355', 'After The Rain', 'URBAN', 'City Life', 4800], ['31524909', 'Choir Of The Hills', 'CULTURE', 'Culture', 5100]];
const item = ([id, title, category, categoryLabel, amount], i) => ({ id: `ex${id}`, albumId: `al${i % 3}`, mediaType: 'PHOTO', title, titleIsOwn: true, album: { id: `al${i % 3}`, title: categoryLabel, count: 12, position: i + 1 }, category, categoryLabel, creator: { id: STUDIOS[i % 4][0], name: STUDIOS[i % 4][3], logo: null }, thumbnailUrl: pic(id), previewUrl: pic(id), srcset: { 640: pic(id), 1280: pic(id) }, width: 1280, height: 1600, original: { width: 4000, height: 5000, megapixels: 20, format: 'JPG', sizeBytes: 9e6 }, aspectRatio: 0.8, price: { listing: amount, listingCurrency: 'RWF', amount, currency: 'RWF' }, tags: ['kigali'], licence: 'STANDARD' });

/** m: method, p: path after /api/remote or /api, u: the whole address, who: the signed-in person or null. */
exports.answer = (who, m, p, u, body) => {
  if (/^\/auth\//.test(p)) {
    if (/refresh-token/.test(p)) return session(personIn(body));
    if (/login-code\/send|resend-otp|2fa\/email\/send|forgot-password$/.test(p)) return ok({ challengeId: 'preview', customerId: 'u-client', maskedDestination: 'k***@preview.test', resendAvailableAt: new Date(Date.now() + 30000).toISOString(), serverTime: new Date().toISOString(), expiresAt: new Date(Date.now() + 6e5).toISOString() });
    if (/signup/.test(p)) return { action: 1, message: 'A code is on its way', customerId: 'u-new' };
    if (/verify-otp/.test(p)) return /000000/.test(body) ? { action: 0, message: 'That code is not right.' } : session('newclient');
    if (/check-email/.test(p)) return ok({ exists: true });
    if (/login|google|apple|verify/.test(p)) return /wrong/.test(body) ? { action: 0, message: 'Invalid credentials' } : session(personIn(body));
    return { action: 1, message: 'OK', data: {} };
  }
  if (p === '/public/time') return ok({ timezone: 'Africa/Kigali', now: new Date().toISOString() });
  if (p === '/public/money-rules' || p === '/public/platform/config') return undefined;
  if (p === '/public/photographers/cards/options') return ok({ categories: ['Wedding', 'Portrait', 'Concert', 'Graduation', 'Corporate'], locations: ['Kigali', 'Musanze', 'Rubavu', 'Huye'], total: STUDIOS.length });
  if (p === '/public/photographers/cards/packages') return ok(STUDIOS.map((s) => ({ photographerId: s[0], packages: packs(s[9]) })));
  if (/^\/public\/photographers(\/cards)?$/.test(p)) { const c = STUDIOS.map(card); return ok({ content: c, page: 0, size: 50, totalElements: c.length, totalPages: 1, last: true, number: 0 }); }
  const one = /^\/public\/photographers\/([\w-]+)(?:\/(\w[\w-]*))?/.exec(p);
  if (one) {
    const s = STUDIOS.find((x) => x[0] === one[1]) ?? STUDIOS[0];
    if (!one[2]) return ok(profile(s));
    if (one[2] === 'packages') return ok(packs(s[9]));
    if (one[2] === 'reviews') return ok(reviews());
    if (one[2] === 'booked-dates') return ok([[3, true], [8, true], [9, false], [15, true], [16, true], [22, false], [33, true]].map(([d, isFullDay]) => ({ date: day(d).slice(0, 10), isFullDay, bookedCount: 1, capacity: 2 })));
    return ok([]);
  }
  if (p === '/public/events/list' || p === '/public/events') {
    const q = (u.searchParams.get('search') ?? u.searchParams.get('q') ?? '').toLowerCase(), content = events().filter((e) => !q || e.title.toLowerCase().includes(q));
    return ok({ content, totalElements: content.length, totalPages: 1, last: true, number: 0, size: 20, first: true, empty: !content.length });
  }
  const ev = /^\/public\/events\/([\w-]+)$/.exec(p);
  if (ev) { const e = [...events(), ...EV.photo().map((x) => shown(x))].find((x) => x.id === ev[1]); return e ? { ...ok({ ...e, description: 'An evening with friends, music and good food.' }), hasPurchasedAccess: false } : { action: 0, message: 'This event was not found.' }; }
  if (/wish-cards\/templates/.test(p)) return undefined;
  if (/^\/public\/content\/browse/.test(p)) return ok({ content: [], items: [], totalPages: 0 });
  if (/^\/public\/explore\/feed/.test(p)) { const c = u.searchParams.get('category'); return ok({ items: NATURE.map(item).filter((x) => !c || x.category === c), nextCursor: null, sort: 'fresh', viewerCurrency: 'RWF' }); }
  if (/^\/public\/explore\/facets/.test(p)) return ok({ categories: [['CULTURE', 'Culture', 4], ['URBAN', 'City Life', 2], ['PORTRAIT', 'Portrait', 2]].map(([name, label, count]) => ({ name, label, count, clips: 0 })), tags: [], total: 8, clips: 0, viewerCurrency: 'RWF', minPrice: 3000, maxPrice: 6400 });
  const ex = /^\/public\/explore\/items\/ex(\d+)/.exec(p);
  if (ex) return ok(item(NATURE.find((x) => x[0] === ex[1]) ?? NATURE[0], 0));
  if (/^\/public\/face-search/.test(p)) return ok({ matches: WED.slice(0, 6).map((x, i) => ({ id: `f${i}`, imageId: `f${i}`, fileUrl: pic(x), thumbnailUrl: pic(x), similarity: 98 - i, price: 2000, currencyAbbreviation: 'RWF', eventTitle: 'Aline And Eric' })) });
  if (/display-currency$/.test(p)) return ok({ currency: 'RWF' });
  if (/kyc\/status$/.test(p)) return ok(who && !who.startsWith('new') ? { status: 'APPROVED', kycStatus: 'APPROVED' } : { status: 'NOT_SUBMITTED', kycStatus: 'NOT_SUBMITTED' });
  if (/photographers\/bookmarks$/.test(p)) return ok(who?.startsWith('new') ? [] : ['x1', 'x4'].map((photographerId) => ({ photographerId, bookmarkedAt: day(-9, 9) })));
  if (/analytics\/photographers$/.test(p)) return ok(STUDIOS.map((s) => ({ ...profile(s), photographerId: s[0], name: s[3], photographerName: s[3], photographerImage: pic(s[4]) })));
  if (/analytics\/recent-payments$/.test(p)) return ok(who?.startsWith('new') ? [] : [{ id: 'pay1', photographerName: 'Nshuti Frames', photographerImage: pic('34521459'), status: 'PARTIAL', amount: 30000, amountInUsd: 20.55 }]);
  if (p === '/coordinator/analytics') return ok({ totalCustomers: 0, totalPhotographers: 3, totalEvents: 4, totalRevenue: 3180, totalPaid: 2960, totalPending: 220, pendingProfileReviews: 0, activeStreams: 1, totalNotifications: 3, unreadContactMessages: 0 });
  if (/^\/(customer\/)?bookings$/.test(p)) return ok(who?.startsWith('new') ? [] : /customer/.test(p) ? EV.client().map((e) => ({ id: `b${e.id}`, status: e.status === 'completed' ? 'COMPLETED' : 'ACCEPTED', eventId: e.id, eventTitle: e.title, eventType: 'Wedding', eventDate: e.eventDate, startTime: '10:00:00', location: e.location, photographerName: 'Nshuti Frames', photographerId: 'x1', photographerImage: pic('34521459'), packageName: 'The Whole Day', proposedPrice: 600000, currencyAbbreviation: 'RWF', createdAt: day(-12, 9) })) : EV.photo().map((e, i) => ({ id: `b${e.id}`, status: i === 3 ? 'PENDING' : e.status === 'completed' ? 'COMPLETED' : 'ACCEPTED', eventId: e.id, eventTitle: e.title, eventType: e.category ?? 'Wedding', eventDate: e.eventDate, startTime: '10:00:00', location: e.location, clientName: e.clientName, client: { id: 'u-client', firstName: String(e.clientName ?? 'Keza').split(' ')[0], lastName: String(e.clientName ?? 'Keza Uwase').split(' ')[1] }, packageName: e.packageName, proposedPrice: e.totalAmount, currencyAbbreviation: 'RWF', createdAt: day(-3, 9) })));
  if (/^\/bookings\/[\w-]+\/(accept|reject)$/.test(p) || /photographer\/bookings\/[\w-]+\/accept$/.test(p)) return ok({});
  if (p === '/photographer/packages' && m === 'GET') return ok(who?.startsWith('new') ? [] : packs(80000));
  if (/^\/public\/packages\/k\d\/effective-price$/.test(p)) { const x = packs(80000).find((y) => p.includes(`/${y.id}/`)); return ok({ packageId: x.id, price: x.price, currencyId: 'rwf', currencyAbbreviation: 'RWF', currencySymbol: 'RF' }); }
  if (/photographer\/journey$/.test(p)) return ok(who?.startsWith('new') ? { stage: 'UNFINISHED', needs: ['PHOTO', 'SPECIALTY', 'WORK'], better: ['PACKAGES'], comment: null } : { stage: 'SHOWN', needs: [], better: ['COVER'], comment: null, decidedAt: day(-200, 9) });
  if (/photographer\/service-area$/.test(p)) return ok(who?.startsWith('new') ? { set: false } : { set: true, name: 'Kigali', context: 'Rwanda', country: 'RW', setAt: day(-60, 9), latitude: -1.95, longitude: 30.06 });
  if (/photographer\/hybrid-profile$/.test(p)) return ok({ instagramHandle: 'nshuti.frames', instagramStatus: 'CONNECTED', city: 'Kigali', resolvedCity: 'Kigali', needsCity: false, needsInstagram: false });
  if (/moderation\/blocks$/.test(p)) return ok([]);
  if (/collaborator\/workspaces$/.test(p)) return ok({ workspaces: [], invitations: [] });
  if (/workspaces\/received$/.test(p)) return ok([]);
  if (/anonymous-viewer\/[^/]+\/register$/.test(p)) return { action: 1, status: 'PENDING_PAYMENT', needsPayment: true, paymentRequired: true, viewerId: 'v1', name: 'Keza' };
  if (/anonymous-viewer\/[^/]+\/initiate-payment$/.test(p)) return ok({ refid: 'REF-PREVIEW', status: 'PENDING' });
  if (/anonymous-viewer\/[^/]+\/payment-status$/.test(p)) return ok({ status: globalThis.paid ? 'SUCCESS' : 'PENDING' });
  if (/public\/events\/[\w-]+\/chats$/.test(p) && m === 'GET') { if (globalThis.quiet) return ok([]); const gift = JSON.stringify({ code: 'ROSE', name: 'Rose', amountUsd: 5, senderName: 'Diane Umutoni' }); return { ...ok([['Aline Uwase', 'Murakoze! We are watching from Musanze.', '20419257'], ['Eric Mugisha', 'The sound is so clear tonight', null], ['Keza', 'Hello everybody', null], ['Diane Umutoni', '', '37967337', gift], ['Jean Bosco', 'Play the one from last year, please! My mother has been waiting for it since this morning.', null]].map(([viewerName, message, f, giftMeta], i) => ({ id: `m${i}`, viewerName, message, avatar: f ? pic(f) : null, chatType: giftMeta ? 'GIFT' : 'TEXT', giftMeta, createdAt: new Date(Date.now() - (9 - i) * 6e4).toISOString() }))), reactions: [] }; }
  if (/customer\/tv-devices$/.test(p) && m === 'GET') return ok([{ id: 'tv1', deviceLabel: 'Living room', pairedAt: new Date(Date.now() - 40 * 864e5).toISOString(), lastSeenAt: new Date().toISOString() }, { id: 'tv2', deviceLabel: 'Samsung in the office', pairedAt: new Date(Date.now() - 90 * 864e5).toISOString(), lastSeenAt: new Date(Date.now() - 9 * 864e5).toISOString() }]);
  if (/tv\/pairing\/confirm$/.test(p)) return String(body?.pairingCode ?? body?.code ?? '').includes('X') ? { action: 0, message: 'This code is no longer valid.' } : ok({});
  if (/public\/gift-catalog$/.test(p)) return ok({ baseCurrency: 'USD', exchangeRates: {}, gifts: [['FLOWER', 1], ['HEART', 2], ['APPLAUSE', 3], ['ROSE', 5], ['CONFETTI', 10], ['CAKE', 25], ['RING', 75], ['CAMERA', 100]].map(([code, amountUsd], i) => ({ code, name: code, emoji: '', amountUsd, tier: i > 5 ? 'PREMIUM' : 'POPULAR', bigAnimation: amountUsd > 74, sortOrder: i })) });
  if (/anonymous-viewer\/[^/]+\/access-status$/.test(p)) return globalThis.taken ? { action: 1, hasAccess: false, reason: 'DEVICE_MISMATCH' } : { action: 1, hasAccess: true };
  if (/anonymous-viewer\/[^/]+\/(heartbeat|device-check)$/.test(p)) return { action: 1, ok: !globalThis.taken };
  if (/payments\/limits$/.test(p)) return ok({ currency: u.searchParams.get('currency') ?? 'RWF', minimum: '100', decimals: 0, wholeNumbersOnly: true, rateStale: false });
  if (/events\/[\w-]+\/viewers$/.test(p)) return ok({ viewerCount: 214 });
  if (/qr-design$/.test(p)) return ok({ colour: '#083A85', style: 'classic', logoUrl: null });
  if (/seo\/slug-for$/.test(p)) return ok({ slug: null });
  if (/explore\/owned$/.test(p)) return ok({ owned: [] });
  if (/wish-cards\/templates$/.test(p)) return ok({ defaultTemplate: 'letter', templates: ['letter', 'garden', 'gold'].map((id, i) => ({ id, recommended: i === 0 })), suggestions: ['May your home always be full of laughter.', 'So happy for you both!'], colours: { accent: '#8A2352', second: '#C9A15A' } });
  if (/events\/[\w-]+\/wishes$/.test(p)) return m === 'POST' ? ok({}) : ok([['Aline Uwase', 'May your home always be full of laughter.', '20419257'], ['Eric Mugisha', 'We love you both!', null]].map(([name, message, x], i) => ({ id: `w${i}`, name, senderName: name, message, visibility: 'public', status: i ? 'PENDING' : 'APPROVED', photoUrl: x ? pic(x) : null, createdAt: day(0, 8 + i) })));
  if (/devices?\/(register|token)|push-token|notifications\/(register|token)/.test(p)) return ok({});
  return undefined;
};
