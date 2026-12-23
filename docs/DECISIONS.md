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

## Mega Prompt 2: online play

| # | Decision | Reason |
| --- | --- | --- |
| 14 | `@colyseus/core` and `ws-transport` instead of the `colyseus` package. | The umbrella package pulls `uWebSockets.js` from Git, which npm blocks here. The game uses the `ws` transport, so nothing is lost. |
| 15 | `vgup.sh` was checked again and still does not resolve. | Lobby and network screens follow the existing design system. |
| 16 | The browser repeats the simulation from the newest server state, with its own unconfirmed inputs. | Your own controls react at once. The score, hits and events shown come only from the server. |
| 17 | Autopilot covers a lost or silent player. | The PRD allows an AI or a neutral fallback. With neutral controls one lost phone ends the run for three others. The record marks such runs as `assisted`, so a challenge can exclude them. |
| 18 | An online run cannot be paused. | One player could stop three others, or gain thinking time. |
| 19 | A crew can go again when everyone still there agrees. | The PRD's "REMATCH only when host and required players agree", without rebuilding the room. |
| 20 | Results are files, one per match, written once. | No database is chosen yet. `ResultStore` is the only thing to replace. |
| 21 | Limits count the real connection address. | Colyseus believes a visitor's own `X-Real-IP` header. `TRUSTED_PROXIES` says how many proxies to look behind. |
| 22 | No Rapier on the server either. | The lane rules are deterministic, so a match can be replayed from its inputs to the same score. |
