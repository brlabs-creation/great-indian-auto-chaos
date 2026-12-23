# The Great Indian Auto Chaos

One auto. Four friends. Zero coordination. A four-role 3D party game that runs in the browser on laptops and phones.

This is the first playable slice: a full local run with all four roles. Online rooms come next.

![Gameplay](docs/screenshots/gameplay.webp)

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run build
npm start
```

Open <http://localhost:3000>. For development, use `npm run dev`.

To play on a phone, connect it to the same Wi-Fi and open `http://<your computer's IP address>:3000`.

## Controls

| Role | On its own | When playing all four seats |
| --- | --- | --- |
| Driver | ← → steer, ↓ brake | A D steer, S brake |
| Navigator | ← → choose road, ↑ ping | Q E choose road, W ping |
| Jelly Master | ← → balance, ↑ bounce | ← → balance, ↑ bounce |
| Chaos Manager | 1 2 3 choose, Space fire | 1 2 3 choose, Enter fire |

Esc pauses, M mutes. Phones get on-screen buttons.

## Useful addresses

- `/play?road=CHAOS` plays a fixed road. The same code always gives the same road.
- `/play?dev=1` shows frame rate, draw calls, a seat ownership test and a Watch mode where autopilot plays.

## Checks

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, types, unit tests and production build |
| `npm run test:e2e` | Plays the running game in Chrome: controls, layouts, failure screens, a full run |
| `npm run models` | Rebuilds the GLB models from source |

## Where things are

- `packages/game-core`: rules, scoring, road generation. No browser code, so a server can run it.
- `apps/web/src/game/scene`: the 3D world. `ui`: screens and controls. `director.ts`: runs the round.
- `docs`: [decisions](docs/DECISIONS.md), [design system](docs/DESIGN_SYSTEM.md), [plan](docs/IMPLEMENTATION_PLAN.md), [test report](docs/TEST_REPORT.md).
- `licenses`: asset credits and third-party notices.

A BR Labs concept with original placeholder art. It uses no NoKlu logos, packaging or campaign material.
