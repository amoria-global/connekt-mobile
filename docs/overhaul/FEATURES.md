# Stage 1: every function on the website, the dashboards and the app

Read on 31 December 2026 from the code: website `1a1946f`, dashboards `84a1b3f`, app `8005c88`, server `df160531`. 96 functions: 51 are the same or better in the app, 34 have a plan that needs no decision, 7 wait for the owner, 4 stay where they are.

How it was read: 1,154 addresses of the server against every call in the three clients, twice with different methods, then the screens by hand. Not checked by using it: that is ticked off part by part in Stage 3.

## Decisions

1. **Time to pay.** The terms say 48 hours, the server allows 24 after the last signature. It is live since today. *Proposal:* 48 hours on the server. It is a small change and I can show it at once.
2. **Tips, and the 3 percent for costs.** Tips exist only in the dashboards. The offer to add 3 percent for the costs is missing on the website and in the app. *Proposal:* Yes to both. No price or fee changes, only the same choice in more places.
3. **Group tickets in the app.** The website sells them, the app only redeems the code. A group purchase was never tested with a sandbox payment. *Proposal:* Yes, after one sandbox test on the server.
4. **Selling video clips from the phone.** Up to 1 GB for one clip, often on mobile data. *Proposal:* Yes, on Wi-Fi unless the person says otherwise.
5. **Checking tickets at the door.** Nobody has it today. It needs a new code for each ticket on the server, then a scanner that also works without a signal. *Proposal:* Yes, but after 3.0.0 is designed, so that it does not hold it up.
6. **Links that open the app on iPhone.** Today only wish links do. It is one small file on our two websites and one line in the app. *Proposal:* Yes. The part in the app comes with 3.0.0.

## 1. Booking, contract and money

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Time to pay after both have signed | says "within a day" | not needed | says nothing | different | The terms promise 48 hours. The server ends the booking after 24. A client who trusts the terms can lose the date. | **Decision 1.** One time everywhere: 48 hours. Change the server, then the words. |
| Told before booking that nothing is paid today | yes | not needed | only after sending | different | In the app a client expects to pay at once and is surprised by the contract. | Ask the server as the website does and say it in the first step. |
| Answered, signed, then paid | yes | yes | yes | same |   | Keep. |
| Read and sign the contract, save it as PDF | not needed | yes | yes | same |   | Keep. In the app: sign with the finger as well as typing the name. |
| Cancel a booking, complain, answer a complaint | not needed | yes | yes | same |   | Keep. |
| Words about the money that is held | the trust page contradicts itself | still "money safe until delivery" in five places | still "escrow, released on completion" in seven places | different | People are told that all their money is held. Half goes to the photographer when it arrives. | One true sentence everywhere: half when it arrives, 20 percent with the photos, 30 percent 7 days later. |
| Words about refunds | help page is right, trust page says 7 to 14 days | yes | help centre says "depends on the photographer" | different | Two different promises about the same money. The terms say 3 working days. | Use the rule of the terms everywhere. |
| Trust page: "the app does not collect your payment details" | wrong since the app takes payments | not needed | not needed | different | A false sentence on a page about trust. | Correct it. |
| Second payment: due 3 days after the photos, downloads open with it | not needed | yes | yes | same |   | Keep. |
| Give a tip to a photographer | no | yes | no | missing in the app | A client on the phone cannot say thank you with money. | **Decision 2.** Add it after a review and on the page of the photographer. |
| Add 3 percent so a tip or gift of money arrives whole | not on the donation page | yes | no | missing | The person who receives gets less than was meant. | **Decision 2.** Offer it on the website and in the app, never switched on beforehand. |
| Buy tickets for a group, each pays less | yes | sets the discount | only redeems a code | missing in the app | A family pays the full price for each person, or leaves the app. | **Decision 3.** Build it into the ticket window of the app. |
| Set the group discount when making an event | yes | yes | no | missing in the app | An organizer on the phone cannot sell cheaper for groups. | Add the question to the event form. |
| Ticket money: when it can be taken out | not needed | yes | yes | same |   | Keep. |
| Spending month by month, gifts received and from whom | not needed | yes | sums only | partly missing in the app | A client cannot see who gave a gift. | Add "who gave" to the wallet. |
| First bonus for photographers, with progress | not needed | yes | shows the sum only | partly missing in the app | A new photographer does not see how close the bonus is. | Show the progress on the studio home. |
| Payroll report | not needed | with print | yes | different | No paper for the accountant from the phone. | Share it as a PDF. |
| Receipts, withdrawals, accounts, identity check | not needed | yes | yes | same |   | Keep every gate. |

## 2. Finding and booking a photographer

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Order of the booking | day, package, event, account, overview | not needed | event, package, details, payment | different | Two ways to do the same thing. The website asks for the day first, which is easier. | The order of the website, one question on a screen. |
| Free Saturdays offered, booking kept for later, added to the calendar | yes | not needed | no | missing in the app | A half filled booking is lost, and the date is not in the phone. | Add all three. The phone can write into its own calendar. |
| Studio session or a place of your choice | yes | yes | yes | same |   | Keep. |
| Ask for a package of your own | yes | no | no | missing | Somebody who needs something special has to write a letter. | Add it to the profile in the app. |
| Search, filter, map, nearest first | yes | opens the website | yes | same |   | Keep. The app can use the real place of the phone, after asking. |
| Post an event and let photographers answer | yes | yes | yes | same |   | Keep. |
| Go on with an offer that was begun | yes | yes | yes | same |   | Keep. |
| Book somebody again, also after a refusal | not needed | yes | yes | same |   | Keep. |
| Invite a photographer by email | not needed | yes | yes | same |   | Keep. Add the share window of the phone. |
| Keep, sort and report photographers | not needed | yes | no sorting | partly missing in the app | Hard to find somebody among many. | Add the five orders of the dashboards. |
| Review a photographer | not needed | yes | yes | same |   | Keep. |
| All money of one photographer: paid, still open, what they did for you | not needed | yes | no | missing in the app | No overview of the work together. | Add the page of the dashboards. |

## 3. Photos and albums

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Find yourself with a selfie | yes | opens the website | yes | same |   | Keep. It is the first thing on the phone. |
| Buy photos of several albums at once | yes | not needed | yes | same |   | Keep. |
| Choose how an album looks: oak or black frames, leather, magazine, instant prints | not needed | yes | no | missing in the app | The album somebody made beautiful on the computer is a plain grid on the phone. | The same six designs. The choice already follows the account. |
| Open an album with a code, unlock extra photos, ask for access | yes | not needed | yes | same |   | Keep. |
| Choose many photos and download, all at once | yes | yes | yes | same |   | Keep, and go on in the background. |
| Bring an album back from the archive | not needed | yes | yes | same |   | Keep. |
| Ask for changes to an album | not needed | yes | yes | same |   | Keep. |
| Photographer: change an album that was delivered (title, cover, photos) | not needed | yes | photos only | partly missing in the app | A wrong cover needs a computer. | Add title and cover, with the days left. |
| Photographer: put a delivered album out of the list | not needed | yes | no | missing in the app | The list grows for ever. | Add it. |
| Upload that goes on when the app is closed | not needed | not needed | no | missing | A long upload stops when the phone locks. | New native part, a reason people feel. |
| Work on an album with other photographers | not needed | yes | yes | same |   | Keep. |

## 4. Photobooks

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Make, send, change, accept, pay for extra photos | not needed | yes | yes | same |   | Keep. |
| Six designs, the book in its wooden box, pages that turn | not needed | yes | an older set of layouts | different | A book looks like another product on the phone. | The same designs, and the book opens under the finger. |
| Choose the cover | not needed | yes | no | missing in the app | The first photo is always the cover. | Add it. |

## 5. Explore

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Look, search, buy photos and clips | yes | not needed | yes | same |   | Keep. |
| Saved and bought | not needed | yes | yes | same |   | Keep. |
| Get a purchase back by email | yes | not needed | yes | same |   | Keep. |
| Sell: send an album for review | not needed | yes | yes | same |   | Keep. |
| Sell: price of one photo, words to find it, off sale and on again, how often sold | not needed | yes | no | missing in the app | A photographer cannot see or steer what sells. | Add the shelf of the dashboards. |
| Sell video clips | not needed | up to 2 minutes and 1 GB | no | missing in the app | Most clips are filmed on a phone and cannot be sold from it. | **Decision 4.** Add it, together with the upload in the background. |

## 6. Live, wishes and moments

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Watch, chat, react, gifts, video message, rate, report, block | yes | not needed | yes | same |   | Keep. |
| Send it to the television | yes | not needed | yes | same |   | Keep. |
| Cinema view and the light of the room | yes | not needed | no | missing in the app | Watching at home feels poorer. | The phone turned sideways is the cinema. |
| Go live with the phone, pause, two cameras, end for good | not needed | yes | yes | same |   | Keep. See yourself first, then a countdown, as on the web. |
| Go live with a studio program | not needed | with a guide and what suits your internet | address only | different | Somebody with cameras needs the computer for help. | Show and share the address, with the short guide. |
| Your own events: host, hide, show again, stop taking wishes | not needed | yes | yes | same |   | Keep. |
| Past streams: which videos are new | not needed | yes | no | missing in the app | Nobody knows what they have not watched yet. | Mark them, as on the web. |
| Save a video from a guest | not needed | yes | yes | same |   | Keep. |
| Wishes for weddings, moments for everything else, cards, photo studio | yes | yes | yes | same |   | Keep. |
| Design of the codes for guests | not needed | yes | yes | same |   | Keep. |
| Remind me before an event | yes | not needed | yes | same |   | Keep. |
| Check tickets at the door | no | no | no | nobody has it | An organizer cannot see who has paid. | **Decision 5.** New for everybody. The server has to give each ticket a code first. Your brief asks for it. |

## 7. Events and organizers

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Make, change, publish, pause, delete an event | yes | yes | yes | same |   | Keep. One question on a screen, with the poster growing beside it. |
| Prices for some countries | not needed | yes | yes | same |   | Keep. |
| Choose among those who answered | not needed | yes | yes | same | Its words still say "book and pay". | Say: book, sign, then pay. |
| Search over events, people, albums and payments | not needed | yes | photographers and events | partly missing in the app | An album or a payment has to be looked for by hand. | One search for all. |
| Figures, goals, trends | not needed | yes | yes | same |   | Keep, after what waits for the person. |
| Calendar by month, week, agenda | not needed | yes | yes | same |   | Keep. |

## 8. Photographers and their studio

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Requests that ring, accept, decline, suggest a price | not needed | rings while the page is open | rings on a locked phone | app is better |   | Keep. It is a reason to have the app. |
| Close one day, or open it again | not needed | yes | no | missing in the app | Somebody ill or away can still be booked for that day. Only whole weekdays can be switched off. | Press a day in the calendar. |
| Packages, also read from a leaflet, with prices for countries | not needed | yes | yes | same |   | Keep. |
| Profile, best work, jobs, languages, sent to our team | yes | yes | yes | same |   | Keep. |
| Clients: sort, tips and reviews from each, take out of the list | not needed | yes | list, keep, one page | partly missing in the app | No way to see who came back or paid most. | Add sorting, sums and removing. |
| Where clients find you on the map | not needed | yes | yes | same |   | Keep. |
| Invite photographers and earn more | yes | yes | yes | same |   | Keep. |
| Shared workspace, rights and what was done | not needed | yes | yes | same |   | Keep. |

## 9. Messages and news

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Write, share albums | not needed | yes | yes | same |   | Keep. |
| Change or take back a message | not needed | yes | no | missing in the app | A wrong message stays for ever on the phone. | Press and hold a message. |
| Only the unread messages | not needed | yes | yes | same |   | Keep. |
| Mark all news as read | not needed | yes | yes | same |   | Keep. |
| Remove news: what I have read, or everything | not needed | yes | one by one | partly missing in the app | Old news cannot be cleared. | Add both. |
| Told at once, also when nothing is open | not needed | only while the page is open | yes | app is better |   | Leave it to the app. The website can say so. |
| Links in our emails open the app on iPhone | only wishes | no | the app knows 14 kinds of links | different | "Contract to sign" opens a browser and asks for a password, though the app is on the phone. | **Decision 6.** Let our links open the app on iPhone as on Android, and teach the app the links to contracts and events. |

## 10. Account and safety

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Sign in: password, code, Google, Apple, second lock | yes | yes | yes | same |   | Keep. Add the face or finger of the phone to come back in. |
| Language, light or dark, currency | yes | yes | yes | same |   | Keep. |
| What we tell you, accounts for money, delete the account | yes | yes | yes | same |   | Keep. |
| A code by email for every withdrawal: see that it is on | not needed | yes | no | missing in the app | Nobody is told why a code comes. | Say it in the settings. |
| Data of a business: name, kind, tax number | not needed | yes | yes | same |   | Keep. |
| See and unblock people you blocked | blocks only | no | yes | missing on the web | Whoever blocks somebody on the website cannot take it back there. | Add the list to the preferences of the dashboards. |
| Report an album or an event | yes | not needed | yes | same |   | Keep. |

## 11. When something is empty, slow or broken

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Empty, loading, error with "try again" | yes | yes | yes | same |   | Every new screen gets all of them. |
| Without a connection | no | no | an error per screen | nobody has it | A ticket, a contract or an album cannot be opened in a hall without a signal. | The app keeps tickets, contracts, today and the last albums on the phone. |
| French and Spanish complete | yes | yes | older messages are English | different | Alerts on albums, events and errors are still English on the phone. | Every sentence in three languages, with a test. |

## 12. Only on the website, and that is right

| Function | Website | Dashboards | App | State | What a person loses | Proposal |
|---|---|---|---|---|---|---|
| Home, features, about, city pages, for search engines | yes | not needed | not needed | web only |   | Not in the app: it is for people who do not know us yet. |
| Newsletter, votes on questions, developer pages, sign in with Connekyt | yes | not needed | not needed | web only |   | Not in the app. |
| Staff pages | not needed | separate site | not needed | web only |   | Not in the app. |
