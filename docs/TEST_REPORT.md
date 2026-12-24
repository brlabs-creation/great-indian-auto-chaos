# Test report

> Fix prompt 1 (24 December 2026) changed speed, rules and controls. Its newer numbers are in [FIX_REPORT_1.md](FIX_REPORT_1.md).

## Fix prompt 2, India and brand, 24 December 2026

See [FIX_REPORT_2.md](FIX_REPORT_2.md).

## After the three audits, 24 December 2026

130 of 130 unit and room tests, all browser suites, 13 of 13 attacks and 5 of 5 failure checks pass. Details and limits:

- [Audit 1: screens](audits/1-ux.md)
- [Audit 2: gameplay, balance and netcode](audits/2-gameplay.md)
- [Audit 3: performance, security and readiness](audits/3-production.md)

## Slice 3: challenges, campaign and admin, 24 December 2026

Production build on the development laptop, installed Chrome, website connected to a real Postgres 19 beta.

| Check | Result |
| --- | --- |
| Unit and room tests (`npm test`) | 128 of 128 pass |
| Two crews and a third that walks out (`npm run test:challenge`) | Pass: tie, win, walk-out, expiry, old rules, cheating, admin, QR codes, off switch, take-down |
| Losing a challenge, replayed delivery, assisted runs | Pass in the unit and room tests, not in the browser |
| Practice, four browsers, network trouble | 8 of 8, pass, 4 of 4 |
| Licence audit (`npm run audit:assets`) | All shipped files credited, 233 packages with known licences |

**Found and fixed:** the lobby did not fit on a 667 × 375 phone, the event picture was cropped on phones, the share buttons opened below the visible part, and the "Copy link" button had no name for screen readers.

**Not tested:** real phones, iPhone Safari, Supabase itself, and the native share sheet.

## Slice 2: online play, 24 December 2026

Production build of the website and the bundled game server on the development laptop. Installed Chrome, headless.

| Check | Result |
| --- | --- |
| Lint, types, production build | Pass |
| Unit and room tests (`npm test`) | 68 of 68 pass |
| Four separate browsers (`npm run test:crew`) | Pass, four runs |
| Network trouble (`npm run test:network`) | 4 of 4 pass |
| Practice mode (`npm run test:e2e`) | 8 of 8 pass |

**Four browsers.** Each has its own storage and connection: a laptop, two phone sizes and a tablet size. They join by code, a fifth is refused, seats lock, the host starts. When the Driver steers, all four screens show it. The Chaos Manager's magnet and the Navigator's ping also reach everyone. The Navigator loses the connection, friends are told, and the seat comes back. The Chaos Manager reloads the page and is back in the run. All four screens end on the same score, then the crew goes back to the lobby on a new road.

**Room tests** use real network clients: four players asking for one role at once, inputs for another role, old, malformed and flooding messages, uneven delays, the same events for everyone, reconnecting in time and too late, room expiry, a whole match, a result stored once, and a replay from inputs that gives the same score.

**Found and fixed by these tests**

- The countdown counted as silence, so autopilot marked full crews as assisted.
- Colyseus trusted a visitor's own address header, which let anyone avoid the join limits.
- The camera flew through the bunting on the start gate. It now ducks under it.
- One test assumed the order in which friends join. It failed on GitHub and passes now.

**Not tested:** real phones, mobile data, Safari, Firefox and Edge, and many rooms at once.

On the development laptop, pages opened through its own Wi-Fi address load slowly (1 to 14 s) in Chrome and Edge, even an empty page with no game code. `localhost` is not affected. The cause was not found.

![Online lobby](screenshots/online-lobby.webp)
![Online lobby on a phone](screenshots/online-lobby-phone.webp)
![Lobby on an upright phone](screenshots/lobby-upright.webp)
![Join error](screenshots/join-error.webp)
![A friend dropped out](screenshots/friend-dropped.webp)
![Reconnecting](screenshots/reconnecting.webp)
![Seat lost](screenshots/seat-lost.webp)
![Online results](screenshots/online-results.webp)

## Slice 1

23 December 2026. Production build on the development laptop (Windows 11, Intel UHD 630, installed Chrome, headless).

## Automated checks

| Check | Result |
| --- | --- |
| Lint, no warnings allowed | Pass |
| Types | Pass |
| Unit tests | 32 of 32 pass |
| Production build | Pass |
| Browser checks (`npm run test:e2e`) | 8 of 8 pass, two runs in a row, no console errors or missing files |

The browser checks cover keyboard steering, pausing, two fingers on two touch buttons, seat ownership, the Navigator's choice at a split, losing and regaining graphics, a browser without WebGL 2, and a full run to the results screen and into a second run.

Two checks failed during the final pass, once each. Both failures were timing assumptions in the checks: a 0.7 s wait for the "Turn your phone" screen, and a fixed delay before restoring graphics. In 21 repeated graphics losses, with up to six games open, the game recovered every time. The checks now wait for the real event.

## Layouts

Buttons stay on screen, never overlap, are at least 44 px and leave the road visible at 1440×810, 1024×768, 844×390, 667×375, 390×844 and 360×640.

## Performance

| Setup | Median | Lowest second | Draw calls | Triangles |
| --- | --- | --- | --- | --- |
| 1440×810, high quality | 59 fps | 54 fps | 171 | 338k |
| 844×390 at 2x, CPU slowed 4 times, low quality | 47 fps | 41 fps | 99 | 198k |

An earlier desktop run gave a median of 53 and a lowest second of 47. Single frames sometimes take 60 to 85 ms. The second row imitates a slower phone and is not a phone measurement. It was taken just before the last lint and test fixes.

Opening `/play` transfers about 943 KB: 509 KB scripts, 255 KB models, 166 KB fonts, and small files. The seat screen appeared after about 2.8 s from a local server.

## Balance

Over 60 generated roads, a full autopilot crew arrived every time, in about 71 s. A crew that does nothing always loses the jelly.

## Not tested

- A real Android phone or iPhone.
- Safari, Firefox and Edge.
- How the sound seems to a listener.
- Screen readers.

## Screenshots

![Landing](screenshots/landing.webp)
![Landing on a phone](screenshots/landing-phone.webp)
![Seats](screenshots/seats.webp)
![Gameplay](screenshots/gameplay.webp)
![Risky shortcut](screenshots/risky-shortcut.webp)
![Driver on a phone](screenshots/phone-driver.webp)
![All seats on a phone](screenshots/phone-all-seats.webp)
![Results](screenshots/results.webp)
