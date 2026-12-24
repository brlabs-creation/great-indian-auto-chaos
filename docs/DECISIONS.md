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

## Mega Prompt 3: challenges and campaign

| # | Decision | Reason |
| --- | --- | --- |
| 23 | `vgup.sh` still does not resolve (24 Dec 2026), so it was not used. | The design system and the `game-ui-frontend` rules were followed. |
| 24 | The website owns the database. The game server sends signed results and keeps them on disk until they arrive. | One place decides who won, and an outage loses nothing. |
| 25 | Postgres through `DATABASE_URL`, or PGlite in a folder on your own computer. | Works with Supabase and without any account. All tables have row-level security and no public rules, so only the server reads them. |
| 26 | A challenge fixes the road, the map and the rules version. A tie does not win. | Fair comparison. |
| 27 | Runs where autopilot held a seat for more than 15 s do not count. | A four-person score should come from four people, but one short dropout should not ruin it. |
| 28 | A run with zero points cannot become a challenge. | Every score would beat it. |
| 29 | Admin access uses keys from the server settings, without accounts. | Few admins, no email needed, and removing a line removes the person. |
| 30 | Events show "Demo content" and hide the place until a publisher confirms client approval. | Nothing unapproved can look real. |
| 31 | The leaderboard is off by default and has one list. | City and India lists would need location, which the game does not ask for. |
| 32 | Analytics is stored in the own database. PostHog is optional. | No cookies and no visitor ID, so no consent banner is needed for it. Have this checked by a lawyer. |
| 33 | No shadcn, Radix or Motion components. | The registries were searched again. Nothing fitted the painted-sign look, and native elements cover the rest. |
| 34 | Rules `slice-2`: crashes cost 24 jelly instead of 27, a pinged hazard hurts 40% less, tilting drains slower, a perfect bounce pays 50. | Synthetic first-timers lost 78% of runs and the Navigator did not help safety. Numbers in `docs/audits/2-gameplay.md`. |
| 35 | At most 100 rooms for each server process. | 200 rooms filled a CPU core on the development laptop. |

## Fix Prompt 1: correct, fast, fair

| # | Decision | Reason |
| --- | --- | --- |
| 36 | Phones have a quality tier of their own ("Balanced"): light scenery, no effects, a real shadow for the auto, sharpness from 1.5. | A touch screen does not mean a slow device. The old rule gave every phone the blurriest picture. |
| 37 | Sharpness moves both ways between 0.75 and 2. A step up that fails is tried again later and later. | The picture never flickers between two levels. |
| 38 | A device that cannot hold 45 frames a second gets an even 30. | An even rate looks calmer than one that swings between 25 and 50. |
| 39 | A manual quality choice pins how much is drawn. "Best looking" pins the sharpness too. The lighter choices still adapt sharpness. | People who choose them want a smooth game. |
| 40 | The menu does not wait for the 3D scene. A laptop builds the scene when it has time, a phone from the first touch. | Someone who only looks at the menu pays no data or battery for 3D. If you start early, a bar shows the parts that have really arrived. |
| 41 | "I am ready" waits for the 3D scene. | Nobody should be put on the road before they can see it. |
| 42 | Rules `slice-3`: rows of perfect bounces, a price for hammering bounce, the Navigator's lane map and marks, a safe-road bonus, drops that recharge powers, an easier first quarter. | Four jobs that matter. Numbers and trade-offs in `docs/audits/2-gameplay.md`. |
| 43 | The lane map is drawn from the road every browser already has. | The browser needs the road to react at once. A modified browser could show the map in another seat, which is accepted. |
| 44 | Two or three friends can start with autopilot in the empty seats. The host ticks a box, the server decides. | Four free friends at once are rare. |
| 45 | A seat nobody ever had is marked `empty` in the result, and such a run never counts. | The 15 second rule alone would let a run that ends early slip through. |
| 46 | Phones steer with a slide pad. Left and Right buttons stay as a setting, and are the start value on laptops. | Small corrections need degrees. A mouse and keyboard do not. |
| 47 | One tap on a power fires it. The Fire button and its keys (Space, Enter) are gone. | Two taps for one idea was one too many. |
| 48 | A place is data: 18 kits, 36 states and union territories, 101 cities. Only the chosen place's model files are downloaded. | Adding a city must not need new code, and a phone must not pay for all of India. |
| 49 | The road depends on seed and place. The server builds it, browsers only show it. | A place changes scores, so it belongs to the rules. Rules are now `slice-4`. |
| 50 | Most votes decide the place, the host decides a tie, a change takes back "ready". | Nobody may be driven off to a place they did not see. |
| 51 | The journey shows only start and finish until the brand confirms stops. | Made-up progress would look like news. |
| 52 | The supplied logo is cropped from a phone picture and used in a few places, marked as pending. The line "Not an official product of any brand." stays. | The owner asked for the logo, but there is no written approval yet. One switch in `brand.ts` changes both. |
| 53 | No product, flavour, price or shop link is shown. A production build refuses unapproved products. | We have none, and nothing may be invented. |
| 54 | The passport (visited places, best scores, missions) lives in the browser only. | It needs no account and no personal data. |
| 55 | Seven kinds of missions instead of one per city written by hand. | They can be proven to be possible on every road. |
