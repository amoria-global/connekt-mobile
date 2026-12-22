# Meta (Facebook) App Events in the app

Purpose: tell Meta when the app is installed and opened, so adverts on Facebook and Instagram can be measured and
optimised. The Meta app (CONNEKYT, linked to both stores) is already set up in Meta for Developers. This is the app-code
half.

**This needs a store build.** It adds two native modules (`react-native-fbsdk-next`, `expo-tracking-transparency`), so it
trips the OTA gate on purpose. It lives on branch `feat/meta-sdk`, never on `main` until the store builds are live. See
`docs/RELEASING.md` and `docs/NEXT_STORE_BUILD.md`.

## What was added

| Piece | What it does |
|---|---|
| `react-native-fbsdk-next` | The Meta SDK for iOS and Android. Once started it logs the install and app-open (activate) events itself. |
| `expo-tracking-transparency` | The iPhone "Allow Connekyt to track you" question (App Tracking Transparency). |
| `app.config.js` | Adds both config plugins, but only when `META_APP_ID` and `META_CLIENT_TOKEN` are set in the build environment. Sets `extra.metaAppEvents`. The SDK is not auto-started (`isAutoInitEnabled: false`) and the advertising ID is off in the manifest until consent. |
| `src/features/analytics/meta.ts` | `startMetaAppEvents()`: on iPhone asks the tracking question once, then tells the SDK the answer; on Android just starts it. Both SDKs are loaded lazily inside try/catch, so a build without them never crashes. |
| `src/app/_layout.tsx` | Calls `startMetaAppEvents()` after the preloader, so the question appears over the app. |
| `src/content/privacyPolicy.ts` | New "Advertising Measurement (Meta)" paragraph in the in-app privacy policy. Mirror it on connekyt.com. |

The SDK sends the event name and time, the device advertising ID (iPhone only when tracking is allowed), and app and device
details. It never receives a name, email, phone number, photo, message or payment detail: the app logs no custom events.

## What you need from the Meta app (owner: the person who set it up)

1. **App ID** (Meta for Developers, App settings, Basic).
2. **Client token** (App settings, Advanced, Security, Client token).
3. Both are public in every shipped app, so they are not secrets, but keep them out of the repo: add them as EAS
   environment variables for the project (expo.dev, Project, Environment variables), names `META_APP_ID` and
   `META_CLIENT_TOKEN`, visible to the `production` (and `preview-store`) build profiles.
4. In Meta for Developers, Settings, Advanced, confirm the iOS bundle id `com.connekyt.app` and the Android package
   `com.amoria.connekyt.app`. For Android add the **key hashes** of the upload key and of the Play App Signing key
   (Play Console, App integrity, App signing, SHA-1, converted to base64).

## Store forms (manual, yours to submit)

**App Store Connect, App Privacy**
- Data type: **Identifiers, Device ID** (the advertising identifier). Used for **Third-Party Advertising**. Not linked to
  the user's identity. **Used for tracking: Yes** (it is shared with Meta for ad measurement).
- Data type: **Usage Data, Product Interaction** (app opens and installs). Third-Party Advertising or Analytics, not
  linked, used for tracking: Yes.
- The app already declares crash and other data under its existing answers. Keep those.
- The tracking question text is set in `app.config.js` (`NSUserTrackingUsageDescription`).

**Google Play, Data safety**
- Collected: **Device or other IDs** (advertising ID). Shared with a third party (Meta). Purpose: **Advertising or
  marketing** and **Analytics**. Optional for the user: they can reset or delete the advertising ID in Android settings.
- Android 13 and later need the `com.google.android.gms.permission.AD_ID` permission; the SDK's manifest merges it in.
  If the advertising ID is blocked by the user, the SDK still logs events without it.

## Before the build

1. Set `META_APP_ID` and `META_CLIENT_TOKEN` in the EAS environment.
2. Bump `expo.version` in `app.json` (and `package.json`) above the last version Apple approved. A build cannot be
   resubmitted after a rejection for a closed train.
3. `yarn install --frozen-lockfile`, `yarn typecheck`, `yarn test`.
4. Add a release note for the version if anything else user visible ships with it.
5. `eas build --profile production --platform ios` and `--platform android` from this branch.

## Check it works

- iPhone (TestFlight or development build): first launch, the tracking question appears after the preloader. Choose
  Allow or Ask App Not to Track; the app works either way.
- Meta Events Manager, Test events (use the device's advertising ID): an **App Install** or **Activate App** event
  arrives within a minute or two of opening the app. Install events can take up to a day to show in ad reports.
- Android: same check. On a fresh install the first open is the install.
- Build without the two variables: the app starts normally and nothing is sent.

## After the builds are live

Merge `feat/meta-sdk` into `main` in the same commit that refreshes `.eas/production-baseline.json`, so the gate passes
and the promote workflow carries it to `production` (see `docs/NEXT_STORE_BUILD.md`).
