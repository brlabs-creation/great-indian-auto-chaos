# Fix report 1: correct, fast, fair

Branch `fix/1-correct-fast-fair`, rules `slice-3`. Measured on one laptop (Intel i7-9750H, UHD 630). Players in the balance numbers are **simulated**.

## What changed

| Item | Change | Proof |
| --- | --- | --- |
| Nine audited defects | Fixed one by one, each with a test that failed first | commit `1972e0a`, unit tests |
| Phone picture | "Balanced" tier, sharpness 0.75 to 2 that moves both ways, an even 30 when 45 is out of reach | `governor.test.ts`, `measure:phone` |
| Menu speed | The menu does not wait for the 3D scene. Phones load it from the first touch | `measure:phone`, e2e "starting before the 3D scene is ready" |
| Slow devices online | A short rest after a slow frame, so server messages do not queue behind drawing | message rate measured by hand |
| Rules | Bounce rows and cost, lane map and marks, safe-road bonus, recharging, gentler first quarter | `sim.test.ts`, `course.test.ts`, `test:crew` |
| Two or three friends | The host fills empty seats with autopilot. Never counts as a challenge | `autofill.test.ts`, `test:crew` |
| Phone comfort | Slide steering, one-tap powers, screen stays awake, labels of 14 px or more | `controls.test.ts`, e2e, `test:crew` |
| Memory leak found on the way | Entering the game kept the whole old screen in memory, 137 elements each time. Now level | `measure:perf` fails if it grows again |

## Before and after

| | Before | After |
| --- | --- | --- |
| "Make a room" on a simulated weak phone | 9,414 ms | 3,294 to 3,367 ms |
| "Make a room" on a laptop | 1,855 ms | 605 to 1,059 ms |
| Lighthouse, phone, `/play` | 40 | 91. The 3D scene loads after the first touch, so it is not part of this score. It was 45 when it loaded at once |
| 100 rooms, share of one core | 48% (audit: 47%) | 35%, no errors |
| Simulated first-timers arrive | 48% | 60% |
| Simulated regulars arrive | 96% | 91% |
| Hammering bounce against proper play, median | 4,040 against 3,400 in the audit | 2,725 against 4,445 |

## The checks

Unit tests 165, lint, types, build, `test:e2e`, `test:crew`, `test:network`, `test:challenge`, 13 attacks, 5 failures, `audit:assets` and `npm audit` passed.

`test:network` failed now and then. Cause: Playwright's offline switch halves the message rate of **every** window of that browser. Only the lost player's socket is cut now.

## Not verified

- Real phones, sound by ear, heat, battery, mobile data. Use `PHONE_TEST.md`.
- Whether real people enjoy the four jobs. The balance crews are programs.
- Regulars and first-timers sit near the edge of their targets. See `audits/2-gameplay.md`.
