# The Great Indian Auto Chaos

One auto. Four friends. Zero coordination. A four-role 3D party game that runs in the browser on laptops and phones.

Four friends join a private room with a code, each from their own laptop or phone, and drive the same auto. You can also practise alone.

![Gameplay](docs/screenshots/gameplay.webp)

## Run it

Needs Node.js 22.9 or newer.

```bash
npm install
npm run build
npm start
```

This starts the website on port 3000 and the game server on port 2567. Local secrets and a small database (in `data`) are made for you. Open <http://localhost:3000>. For development, use `npm run dev`.

To play on phones, connect them to the same Wi-Fi and open `http://<your computer's IP address>:3000`. If Windows asks, allow Node.js on private networks, because phones need both ports.

## Play together

1. One person presses **Make a room** and shares the code or the invite link.
2. Three friends join, everyone picks a different seat and presses **I am ready**.
3. The host presses **Start the auto**.

Two or three friends can play too: the host ticks **Fill empty seats with autopilot**. After a run with all four players, press **Challenge another crew** and send the link. The other crew plays the same road under the same rules, and has to score more.

To try it on one computer, open four separate windows. Browser tabs in the background stop playing, and autopilot takes their seats.

## Controls

| Role | On its own | When playing all four seats |
| --- | --- | --- |
| Driver | ← → steer, ↓ brake | A D steer, S brake |
| Navigator | 1 2 3 mark a lane, ← → choose road, ↑ ping | Q E choose road, W ping |
| Jelly Master | ← → balance, ↑ bounce | ← → balance, ↑ bounce |
| Chaos Manager | 1 shield, 2 turbo, 3 magnet | 1 2 3 |

Esc pauses (online it opens a menu, because the auto keeps moving), M mutes. Phones get on-screen buttons and a slide pad for steering (Left and Right buttons are in the menu).

## Useful addresses

- `/admin` runs campaign events, QR codes and switches. Make a key with `npm run admin:key -- <name> publisher`.
- `/campaign`, `/leaderboard` (off until an admin turns it on) and `/privacy`.
- `/play?road=CHAOS` plays a fixed road. The same code always gives the same road.
- `/play?dev=1` shows frame rate, draw calls, a seat ownership test and a Watch mode where autopilot plays.

## Checks

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, types, unit tests and production build |
| `npm run test:e2e` | Plays the running game in Chrome: controls, layouts, failure screens, a full run |
| `npm run test:crew` | Four separate browsers play one online run: seats, shared steering, reconnect, reload, results, again |
| `npm run test:network` | No server, slow server, full or driving crew, host leaving, lost seat |
| `npm run test:challenge` | Two crews: make a challenge, tie, win, walk out, expiry, old rules, cheating, admin and QR codes |
| `npm run test:failures` | No database, missing files, slow line, hidden tab, game server dies |
| `npm run test:attack` | Tries to cheat and break in. Local copies only |
| `npm run measure:balance`, `measure:load`, `measure:perf`, `measure:phone` | Difficulty, server capacity, speed, a simulated weak phone |
| `npm run audit:assets` | Every shipped file has a credit, every package a known licence |
| `npm run models` | Rebuilds the GLB models from source |

## Where things are

- `packages/game-core`: rules, scoring, road generation. Runs in the browser and on the server.
- `packages/shared`: messages, limits and synced state that browser and server agree on.
- `apps/game-server`: the Colyseus server. It runs the match and decides the score.
- `apps/web/src/game/online`: the browser's end of a room.
- `apps/web/src/game/scene`: the 3D world. `ui`: screens and controls. `director.ts`: runs the round.
- `apps/web/src/server`: database, challenges, campaign and admin. `supabase/migrations`: the tables.
- `docs`: [going online](docs/OPERATIONS.md), [analytics](docs/ANALYTICS.md), [multiplayer and hosting](docs/MULTIPLAYER.md), [Explore India](docs/INDIA.md), [brand assets](docs/BRAND_ASSETS.md), [decisions](docs/DECISIONS.md), [design system](docs/DESIGN_SYSTEM.md), [plan](docs/IMPLEMENTATION_PLAN.md), [test report](docs/TEST_REPORT.md), audits of the [screens](docs/audits/1-ux.md), the [gameplay](docs/audits/2-gameplay.md) and [readiness](docs/audits/3-production.md).
- `licenses`: asset credits and third-party notices.

A BR Labs concept with original placeholder art. It uses no NoKlu logos, packaging or campaign material.
