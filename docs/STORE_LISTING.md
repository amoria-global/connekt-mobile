# Store listing and review wording

Mobile only. Web is unchanged. The rule behind all of this is in `docs/PAYMENTS.md`
("Digital purchases are ON in the app").

The wording below must stay true to what the app does. Reviewers compare the
listing, the review notes and the screens, so a claim that the app does not back
up is worse than no claim. Do not describe an event as in person in the listing
unless it has a real venue. Digital purchases are on in the app, so the listing may say
that photos, streams and gifts can be bought in the app, and must not say they cannot.

Build, submission and publishing on EAS and the stores are done by the owner.
Nothing here is submitted automatically.

## In-app copy (already in the app)

| Where | Copy |
|---|---|
| Event screen, button | Buy event ticket |
| Event screen, fee card label | Event ticket (includes live stream) |
| Event screen, stream-only event | Stream ticket, with the price and a Buy button (digital purchases are on) |
| Pay screen, step 1 title | Your Event Ticket |
| Pay screen, step 1 text | Your ticket admits you to the event, and includes the live stream if you cannot attend in person. |
| Pay screen, amount banner | Event ticket |
| Pay screen, success title | Event Ticket Confirmed! |
| Pay screen, success text | Your event ticket for {event} is confirmed. The live stream is included. |
| Event form, checkbox | Guests can attend in person at this venue |
| Event form, checkbox hint | Untick if this is a stream-only event. Viewers then get the live stream as a ticket. |

Stream-only events are sold in the app like any other digital good. If digital
purchases are ever switched off, they are the first thing to disappear: only tickets
to in-person events stay on sale (see `docs/PAYMENTS.md`).

## App Store (Apple) description paragraph

> Connekyt connects event organizers, photographers and guests. Book a
> photographer, host an event, buy tickets and live-stream access, and buy photos from events you attended.
> Each event ticket admits you to the venue, and also includes the live stream so
> you can follow along if you cannot be there. Tickets are for real-world events
> and are used outside the app.

## Google Play description paragraph

> Buy tickets and live-stream access, book photographers for your event, and buy photos from your events. Event tickets admit you to a real venue.
> Photographer bookings and donations are services delivered outside the app.

## What's New (release note)

> Event tickets now show clearly what you are buying: entry to the event, with the
> live stream included.

## App Review notes (paste into App Store Connect and Play Console)

> Connekyt books photographers (a real-world service consumed outside the app)
> and sells tickets to in-person events (Guideline 3.1.3(e), and Google Play's
> policy on physical goods and services). The app also sells digital goods:
> photo and album downloads, paid live-stream access, photobook extras and gifts
> to creators. These are paid with local mobile money (MTN MoMo, Airtel Money) and
> cards through our own gateway. We cannot use in-app purchase or Play Billing
> because our merchant entity is in Rwanda, where store merchant registration is
> not available, and every price is set per album, per event or per gift.
>
> To review the flow: sign in with the demo account below, open the event named
> "{demo in-person event}" (it has a venue), and tap "Buy event ticket". A
> stream-only event shows a stream ticket price and a Buy button, paid with mobile
> money.
>
> Demo account: {email} / {password}. Payments use mobile money and cards through
> our own gateway.

Fill the braces before submitting. Create the demo in-person event on production
or a reviewer-visible account, and keep it available for the whole review.

## Checklist before each store submission

- The demo in-person event exists, has a real venue, and is visible to the demo
  account.
- Screenshots show "Buy event ticket" and the "Event ticket (includes live stream)"
  label, not "Stream entry".
- The listing text matches this file. No claim that the app cannot sell digital goods, and none that it can only sell in-person tickets.
- A lawyer has reviewed the Apple 3.1.3(e) and Google physical-services reading
  for the markets you ship in.
- Releases follow the OTA rules in the repo CLAUDE.md: publish only from a branch
  whose JavaScript matches the installed build's natives.
