# Decision log

Deviations from the PRD, Tech Stack and Mega Prompt 1, and why.

| # | Decision | Reason |
| --- | --- | --- |
| 1 | `vgup.sh` was not used. | The domain does not resolve (checked 23 Dec 2026). The `game-ui-frontend` skill was used, which is the PRD's own fallback. |
| 2 | All models are original and built by `tools/build-models.mjs`. No Kenney, Quaternius or Sketchfab files. | One art style, and no licence risk. Output is still optimised GLB, so an artist can replace a file without code changes. |
| 3 | No Rapier. | The Tech Stack asks for lane-based rules, with physics only where it adds value. Springs and pooled particles cover the visible motion without a large WebAssembly download. |
| 4 | No gltfjsx, KTX2 or Draco. | Models use vertex colours, so there are no textures to compress. Meshopt handles geometry. |
| 5 | Autopilot plays empty seats. | One person can play a full run on a phone. It sends normal role inputs through the same seat checks. |
| 6 | Traffic position depends on the auto's distance, not on time. | The meeting point is fixed by the seed, so braking can never create an unavoidable crash, and rivals get the same road. |
| 7 | Stability is the only way to fail. `durability` from the Tech Stack is left out. | Two health bars said the same thing. |
| 8 | "Avoid major obstacle +50" means a pass within 1 m, or any pass if the Navigator pinged it. | Makes pinging worth doing. |
| 9 | The displayed score never drops below zero. | A negative score is discouraging in the first seconds. |
| 10 | Audio is synthesised with Web Audio, without Tone.js. | Nothing to download or license. |
| 11 | Workspaces are `apps/web` and `packages/game-core`. `apps/game-server` and `packages/shared` come with multiplayer. | No empty packages. |
| 12 | shadcn, Radix and Motion are not installed. | The registries had no game controls. Native buttons, radios and CSS cover this slice. `components.json` is ready for the lobby. |
| 13 | TypeScript 5.9 and ESLint 9 instead of the newest majors. | Conservative choice. The newest majors were not evaluated with the Next.js lint presets. |

## Connecting Colyseus later

`GameSession` (`apps/web/src/game/session/session.ts`) is the only contract the scene, HUD and controls use. A network session needs to:

1. send `send(role, input)` as an `InputEnvelope`;
2. run `SeatMap`, `stepSim` and `toResult` from `game-core` on the server;
3. fill `state` from server snapshots and return server events from `advance()`.

`SeatMap(false)` already enforces one role per player.
