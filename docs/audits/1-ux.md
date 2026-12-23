# Audit 1: screens, art direction and the way to play

24 December 2026. Production build on the development laptop. 63 pictures at six sizes in Chrome, and the same tour in Safari's engine (WebKit 2413), each with a full four-player run. Repeat it with `node tools/screens.mjs`.

`vgup.sh` was checked again. The name does not resolve on the local or on Google's DNS server, so it was **not used**. The `design-qa` skill is not on this machine. `game-ui-frontend` and `web-design-guidelines` were used instead, with axe-core 4 for accessibility rules.

## A. Verdict

The fantasy is clear at once: a pink auto, a jelly on the roof, four faces, one yellow button. The HUD leaves the road free. The way into a room was the weak part. On an upright phone, which is how most people open a link, the lobby was wider than the screen.

## B. Findings

| | Screen and size | Finding | Now |
| --- | --- | --- | --- |
| P1 | Lobby, 390 × 844 | Wider than the phone. Invite, Rename, Start and Leave were cut off | Fixed |
| P1 | Lobby, all sizes | Seats said "Free" but not what the job is | Fixed: each seat names its job |
| P1 | Wrong code, 667 × 375 | The error was below the visible part. The Join button seemed to do nothing | Fixed: it scrolls into view |
| P1 | Results, 667 × 375 | Who won, and the main button, were below the visible part | Fixed: the verdict comes first, awards are shorter |
| P1 | Unknown address | Empty white page | Fixed: own page with a way back |
| P2 | Landing | Never said what the goal is | Fixed: "Get to the dhaba with the jelly still on the roof" |
| P2 | HUD, lobby, results | Text of 11 to 12 px | Fixed: 13 px. Small pads on narrow phones stay at 12 px |
| P2 | Lobby, sideways phones | Rename button 32 px wide | Fixed: 44 px |
| P2 | Practice seats, 844 × 390 | The start button was cut off | Fixed |
| P3 | Results | A yellow focus frame around the whole board | Fixed |
| P3 | Lobby, 667 × 375 | Names over about 11 letters are shortened | Kept. The full name shows in the results |
| P3 | Landing | No real player photos or footage | Kept until there are any |

There were no P0 findings.

![Before and after](ux-before-after.webp)

## C. Where people can get stuck

| Step | Taps | Risk |
| --- | --- | --- |
| Landing → room | 2, plus a name | Low. The name is optional |
| Room → four friends | Share, 3 friends join | **Highest.** Four people must be free at the same time. "Practise alone" and autopilot only help one person |
| Lobby → first control | Seat, ready, start | Low now that seats explain themselves |
| Results → challenge link | 2 | Low. The score is always shown first and nothing is shared without a tap |
| Link → rival run | 1, then a full room again | The same four-friends hurdle |

## D. Accessibility

- **Rules:** axe-core finds no problems on any screen at WCAG 2.2 AA. It cannot judge text on top of the moving 3D view. That text sits on solid chips.
- **Keyboard:** every action works with keys. Focus is visible, dialogs take focus, Escape closes them.
- **Touch:** every button is at least 44 px. Driving controls are 57 to 104 px.
- **Colour:** risky and safe roads also have words, arrows and a side. Jelly and power-ups have text and numbers.
- **Motion:** the system setting and an in-game switch turn off shake, zoom and pulses.
- **Sound:** every sound also has something to see. The game works muted.
- **Limit:** the game needs quick reactions and sight. A screen reader hears the main events, but steering by sound alone is not possible.

## E. Design system

The tokens in [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) hold up. Changes: the smallest text size is now 13 px, boards must never be wider than their frame (checked by `tools/screens.mjs`), and a result shows verdict, facts, awards, actions in that order.

## F. Next, by effect for the effort

1. Let two or three friends start, with autopilot in the empty seats, marked as not counting for challenges. High effect, medium effort. The PRD says four, so this needs the client's decision.
2. Test with five people who have never seen it. High effect, low effort.
3. A short clip on the landing page. Medium effect, low effort once there is footage.

## G. Changed files

`Lobby.tsx`, `CrewMenu.tsx`, `Overlays.tsx`, `RoleSelect.tsx`, `copy.ts`, `globals.css`, `page.tsx`, new `not-found.tsx`, new `tools/screens.mjs`.

**Not covered:** real phones. WebKit on Windows is Safari's engine, but not an iPhone.
