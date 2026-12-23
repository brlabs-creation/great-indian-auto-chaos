# Mega Prompt 1: plan and file map

| Milestone | Files | Status |
| --- | --- | --- |
| Deterministic rules and tests | `packages/game-core/src`, `packages/game-core/test` | Done |
| Original models | `tools/build-models.mjs`, `apps/web/public/assets/models` | Done |
| Round state machine | `game-core/src/phase.ts`, `game/director.ts` | Done |
| Pooled road and scenery | `game/scene/road.ts`, `decor.ts`, `frame.ts` | Done |
| Auto, suspension, jelly | `game/scene/auto.ts`, `jelly.ts`, `spring.ts` | Done |
| Hazards, drops, warnings | `game/scene/hazards.ts` | Done |
| Camera, effects | `game/scene/world.ts`, `particles.ts` | Done |
| Role controls and keyboard | `game/controls.ts`, `game/ui/ControlPads.tsx` | Done |
| HUD, route prompt, results | `game/ui` | Done |
| Sound | `game/audio/engine.ts` | Done, needs a listening check by a person |
| Developer harness | `game/ui/DevPanel.tsx`, `/play?dev=1` | Done |
| Real phone testing | | Not done, needs devices |

# Mega Prompt 2: online play

| Milestone | Files | Status |
| --- | --- | --- |
| Contracts and synced state | `packages/shared/src` | Done |
| Room, match, limits, results, metrics | `apps/game-server/src` | Done |
| Room tests with real clients | `apps/game-server/test` | Done |
| Browser room client and prediction | `apps/web/src/game/online`, `session/netSession.ts` | Done |
| Lobby and network screens | `ui/CrewMenu.tsx`, `Lobby.tsx`, `NetStatus.tsx` | Done |
| Four separate browsers | `tools/crew.mjs`, `tools/network.mjs` | Done |
| Hosting | [MULTIPLAYER.md](MULTIPLAYER.md) | Described, not deployed |
| Real phones on real networks | | Not done, needs devices |
