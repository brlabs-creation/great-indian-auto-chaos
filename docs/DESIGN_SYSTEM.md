# Design system

The look comes from painted Indian trucks and roadside signs: solid colour, thick edges, hand-painted lettering. Tokens live in `apps/web/src/app/globals.css`.

## Palette

| Token | Value | Use |
| --- | --- | --- |
| `ink` | `#241547` | Text, dark buttons, message chips |
| `cream` | `#fff4df` | Boards and neutral buttons |
| `pink` / `pink-deep` | `#ff3d8b` / `#c2145c` | The auto and progress / headings |
| `marigold` | `#ffb21a` | The one main action on a screen |
| `teal` | `#0b7f7c` | Safe road |
| `danger` | `#d3222b` | Risky road, low jelly |
| `driver` `navigator` `jelly` `chaos` | blue, green, violet, orange | One colour per role: 3D jelly, icon and buttons |

## Type

Baloo 2 (700–800) for headings, numbers and buttons. Mukta (400–700) for reading text. Both cover Latin and Devanagari. Scores use tabular figures.

## Spacing and surfaces

Steps of 4 px. Boards have a 22 px radius and buttons 14 px. Depth is a solid lower edge, never a blur. Touch targets are at least 44 px and role buttons are 57–104 px.

## Control states

| State | Look |
| --- | --- |
| Ready | Full role colour |
| Pressed | Drops 4 px, edge shrinks. Key presses light the same button |
| Recharging | Dark shade drains downwards |
| Chosen | White inner outline |
| Active or needed now | Gentle brightness pulse |

Every state also has text or an `aria-label`. Colour is never the only signal.

## Layout

- The middle of the road stays clear. `npm run test:e2e` checks this at six screen sizes.
- One HUD cluster at top left. Sound and Pause at top right. Controls in the lower corners.
- Route signs appear only while the Navigator can decide.
- Upright phones see a turn prompt and can still choose to play upright.

## Motion

- UI enters in 240–260 ms and never loops, except controls that need attention.
- Jelly motion comes from damped springs (`scene/spring.ts`), driven by real acceleration.
- "Less motion", or the system setting, turns off camera shake, speed zoom, menu orbit and UI motion.
