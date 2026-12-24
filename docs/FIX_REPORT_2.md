# Fix report 2: look, feel, share, India and brand

Branch `fix/2-look-feel-share`, rules `slice-4`. It holds fix prompt 2, Explore India and the NoKlu brand work. Measured on one laptop (Intel i7-9750H, UHD 630). Players in balance and load numbers are **simulated**. Not pushed, merged or deployed.

## What changed

| Part | Change |
| --- | --- |
| Moments | Points and words appear where they happen. Crashes throw planks and leave dents, the crew changes faces |
| Game display | Jelly gauge under the score, road strip on top, painted pause board |
| Endings | The jelly really falls, the crew gets out at the dhaba, awards and a mood for won, lost and tied |
| Front pages | Landing, loading, character choice, lobby with the parked auto, challenge page, leaderboard, 404 |
| Sharing | Card 1200 x 630 and a tall one for stories |
| India | Map, 36 states and territories, 101 cities, missions, crew vote. See `INDIA.md` |
| Brand | One settings file, logo slot, livery, pit stops, neutral product card. See `BRAND_ASSETS.md` |

Pictures: `screenshots/fix-2/`, before on the left and after on the right, plus crash, fall, arrival, challenge win, share card, map and vote.

## Budgets

| | Limit | Before | Now |
| --- | --- | --- | --- |
| `/play` scripts, laptop | +25 KB | 585 KB | 629 KB, **19 KB over** |
| `/play` scripts, phone size | +25 KB | 544 KB | 587 KB, **18 KB over** |
| Drawing calls, phone tier, first road | 120 | 100 | 116 |
| Triangles, phone tier, first road | 260k | 240k | 139k |
| All model files | 1.6 MB | 274 KB | 1.26 MB, a run loads 334 KB on the first road |
| Frames a second, laptop / phone size | 5% worse | 57 / 56 | 60 / 57 |
| Menu, simulated weak phone | 5% worse | 3.3 s | 3.5 s, **about 7% slower** |
| Menu, laptop | 5% worse | 0.6 to 1.06 s | 0.6 s |
| Landing page | none | 340 KB | 431 KB |

Two limits are missed. The extra script is the text and settings of 101 places, which the rules need in the browser, and the new screens.
With the processor 6 times slower: 28 frames a second at the even 30 setting. In 24 places looked at earlier, drawing calls were between 113 and 125, so the fullest places (Varanasi) can pass 120 a little.

## The checks

| Check | Result |
| --- | --- |
| Lint, types, build, unit tests, asset credits | passed |
| `test:e2e` | 11 of 11 |
| `test:explore` (new) | 4 of 4: mouse, touch, keyboard, a crew that votes and drives |
| `test:crew`, `test:network`, `test:challenge` | passed, with a win and a tie |
| `test:attack`, `test:failures` | 13 of 13 stopped, 5 of 5 |
| 63 screens with accessibility rules | no violations |
| 100 rooms, 400 simulated players | no errors, 41% of one core (35% before) |
| Balance, first road | first-timers arrive 88%, regulars 100% |

Found and fixed on the way: missing models crashed three mountain cities; ten missions nobody could finish; a host who chose a city before making the room had no vote; the camera of the results stood inside trucks and stalls; it flew through the signs at a split.

`measure:phone` lost a browser page once while loading the menu. The next run of six passed. Cause unknown.

## Five weakest things

1. Places of the same kit are relatives. Only the landmark, mission, road and texts tell some of them apart.
2. The logo comes from a compressed phone picture. It is fine on screen, not in print.
3. On small phones the place choice in the lobby is below the first view.
4. The menu is slower and the scripts are bigger than the limits above.
5. Several messages at once can cover each other above the auto.

## Not verified

- Real phones, heat, battery, mobile data. Sound by ear, including the new rain, wind and sea.
- Safari and Firefox.
- Local-script signs and place texts by people who know them.
- Whether real people find it fun. Balance crews are programs.
- NoKlu's approval of anything.
