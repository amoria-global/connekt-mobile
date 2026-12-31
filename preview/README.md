# The preview: Connekyt Dev

A second app on the phone, with its own name, icon and ids, that shows the code of this computer live and a sample world instead of real data.

## Every day

1. On the computer: `yarn preview` (phone and computer share a network, a hotspot of the phone counts) or `yarn preview:anywhere` (any network, through Expo's tunnel). Wait for **READY**. For an Android phone put `PHONES=android` before it, for both `PHONES=ios,android`.
2. On the phone: scan the code in the window with the camera, or open Connekyt Dev and tap the computer.
3. Shake the phone and choose who you are: a client, an organizer, a photographer, or a new account of each. Signing in by hand works too: `client@preview.test` with any password; a password with `wrong` in it is refused.

A new app on the phone is needed only when something native changes. Everything else arrives by itself when a file is saved.

## Why nothing real can change

- `src/preview/address.ts`: a bundle of a developer's computer asks the pretend server, never the real one. If it is not there, the calls go nowhere.
- `src/preview/guard.ts`: any request to connekyt.com or our video service is stopped on the phone, whatever asked for it.
- `preview/devApp.js`: no app links, no Firebase files, no advert measuring and no updates of the real app.
- A release has none of this: `__DEV__` is false, and `src/preview/preview.test.ts` proves that its settings are exactly `app.json`.

The real server from a developer's computer needs `EXPO_PUBLIC_PREVIEW=off`, on purpose.

## The sample world

`server.js` answers under `/__pretend` at the same address as the app's code. `app.js` has what the app asks for in its own way, `world.js` the people, events, albums and money shared with the preview of the dashboards, `real/` lists that belong to nobody (currencies, gifts, categories). An edit counts at once. A question without an answer is written to `unanswered.log`.

Payments: a number that ends in 111 is declined, in 222 nobody answers, any other arrives after five seconds. The code `000000` is refused.

## Pictures

`preview/pics` is not in git. The names are the numbers of the photos on Pexels (free licence, commercial use allowed): `https://www.pexels.com/photo/<number>/`. The same pictures are in the preview of the dashboards.

## Building the app for a phone (asks the owner first: it uses the build quota)

`eas device:create` registers an iPhone, then `eas build --profile development --platform ios`. The phone needs Developer Mode (Settings, Privacy & Security).

Not to be proved here: signing in with Google (it is bound to the ids of the real app), app links of the website, updates over the air.
