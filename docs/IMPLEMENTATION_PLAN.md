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
