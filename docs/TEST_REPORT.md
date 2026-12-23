# Test report

Slice 1, 23 December 2026. Production build on the development laptop (Windows 11, Intel UHD 630, installed Chrome, headless).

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
- Online play, which is not built yet.

## Screenshots

![Landing](screenshots/landing.webp)
![Landing on a phone](screenshots/landing-phone.webp)
![Seats](screenshots/seats.webp)
![Gameplay](screenshots/gameplay.webp)
![Risky shortcut](screenshots/risky-shortcut.webp)
![Driver on a phone](screenshots/phone-driver.webp)
![All seats on a phone](screenshots/phone-all-seats.webp)
![Results](screenshots/results.webp)
