# Payments in the mobile app

Updated 2026-09-30. Read this, and the backend's `docs/PAYMENTS.md`, before
changing anything that touches money. Every rule here cost a buyer real money on
web first.

## What the app does

Payments complete **in the app**. The app collects a mobile-money number or hands
a card to the gateway page, starts the charge, waits, and settles. There is one
shared sheet for the JWT-gated payments and one poller for all of them.

| Flow | Where | Server contract |
|---|---|---|
| Booking balance, photobook extras | `HandoffCheckoutSheet` (PayNowSheet, payment/[id], BookingBottomSheet, event/new, photobook/[id]) | `POST /payments/handoff`, then public `POST /payments/handoff/{token}/initiate` |
| Archive unlock | `HandoffCheckoutSheet` (album/[id]) | same, type `ARCHIVE` |
| Donations | `donate.tsx` | public `initiate-donation` |
| Stream ticket, pay-on-TV | `events/pay.tsx` (`?device=` binds access to the TV) | anonymous-viewer `initiate-payment` / `payment-status` |
| Gift, registered viewer | `GiftCheckoutSheet` | public `anonymous-viewer/{id}/gift` |
| Gift, signed-in account | `GiftCheckoutSheet` | `POST /payments/xentripay/initiate-gift` |
| Photos, free-album extras | `PhotoCheckoutSheet` | public `initiate-multi-album-purchase` |
| Withdrawals | `withdraw.tsx` | `withdraw/initiate` (never the payout endpoint) |

Still on the connekyt.com checkout: group stream packages, and a gift from a
viewer who has not registered yet (the web page registers one).

## Digital purchases are ON in the app

Owner decision 2026-11-28, confirmed 2026-12-16. `digitalPurchasesEnabled`
(`src/features/payments/policy.ts`) is true on web, and on native when
`expo.extra.digitalPurchases` is true in `app.json` (it is) or
`EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES=true`. Photo and album purchases, stream
tickets, archive unlock, photobook extras, pay-on-TV and gifts all take payment in
the app through the XentriPay and PawaPay checkout. Bookings and donations are
never gated.

The store-billing risk is accepted knowingly: Google Play and Apple require their
own billing for digital content consumed in the app (Play policy, App Store 3.1.1),
and either store can ask for a change. Connekyt cannot use store billing today:
Play merchant registration is not supported in Rwanda, every price is dynamic, and
the money is mostly the photographer's or creator's. Because of that, the Play
Console "digital goods" answer, the App Review notes and the listing all say that
the app sells digital goods through local mobile money (`docs/PLAY_CONSOLE_ANSWERS.md`,
`docs/STORE_LISTING.md`). A declared answer that differs from what the app does is
the thing that gets an app pulled, so any change to the flag must change those
three at the same time.

**Gifts** (`giftsEnabled`, owner decision 2026-10-12) are on in every build and do
not depend on the flag, so switching digital purchases off later keeps gifts.

**The off branch still exists** so the app can go back without a rewrite: with the
flag false there is no price, no buy button and no copy pointing elsewhere, and only
tickets to in-person events can be bought (`canBuyEventTicket`, `isInPersonEvent`;
Apple 3.1.3(e) and Google's physical goods and services rule). The server's
`attendanceMode` (`IN_PERSON`, `HYBRID`, `STREAM_ONLY`, set by the organizer's
"Guests can attend in person at this venue" checkbox) decides, with the venue text as
the fallback for old events.

Do not tie the flag to `NODE_ENV`: that once made it true in every shipped build and
false only under jest. `policy.test.ts` pins both states of the switch and the shipped
`app.json` value. If the merchant entity moves to a country both stores support,
revisit the whole model, not just the flag.

## Rules

**One poller.** Use `pollStatus` in `src/features/payments/nativeCheckout.ts`. It is
bounded (150 reads, 2 s apart), keeps going through a failed read, ignores a
card's early FAILED for 180 s, and ends in `unknown`, never `failed`, when it runs
out of time. From `unknown`, never offer a retry: the charge may have landed and a
retry charges again. Tell the buyer to check their phone and their payments.

**Never send an amount from the client** for a declaration or archive handoff; the
server derives it. Gifts are priced by `giftCode`. Photo purchases do send an
amount per album, which the server now checks against photo count times price and
refuses an underpayment (`PaidAlbumPurchaseService.assertAmountCoversPhotos`).

**Status reads are public.** Use `/public/payments/xentripay/status/{refid}`, or the
anonymous-viewer status where access must also unlock. A status read is not
privileged, and an authenticated-only poll is refused for anonymous buyers: the
identical mistake on web left the modal spinning for five minutes while a buyer's
money had already been taken.

**Check `action` on the envelope.** The backend returns HTTP 200 for failures, so a
200 with `action: 0` is a failure.

**Pass the operator id through untouched.** Guessing a provider charges the wrong
network. **Do not change gateway routing**: send no country or redirect the web
receiver does not send.

**Lock the form while a card page is open** so a second tap cannot start a second
charge.

**Only BOOKING and PHOTOBOOK_EXTRAS are owed** (`isOwedObligation`). The handoff
refuses every other declaration type with "This payment can't be completed here."
An unsettled STREAMING, GIFT or FACE_RECOGNITION declaration is a viewer's
unfinished purchase, not a bill. Summing them once produced a "$132,642 pending"
banner. The pending endpoint now filters server-side too.

**The in-app browser is a separate storage jar.** Anything the gateway page writes
to localStorage is invisible here. There is no return deep link, so delivery of
purchased photos relies on the emailed unlock code.

## Dead payment helpers

`features/photos/api.ts` (`initiateAlbumPurchase`, `recordAlbumPurchase`) and the
older helpers in `features/donations/api.ts` and `features/streams/api.ts` are
partly used and partly not. Check for callers before wiring one up, and read the
backend rules first.

## Android policy gate

Check `digitalPurchasesEnabled` before adding any paid surface. See above.
