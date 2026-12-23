import type { ObjectiveKind, Role } from "@auto-chaos/game-core";

export const ROLE_COPY: Record<Role, { name: string; job: string; brief: string; keys: string; color: string }> = {
  driver: { name: "Driver", job: "Steer around trouble. Brake for bumps.", brief: "Steers and brakes", keys: "← → to steer, ↓ to brake", color: "var(--color-driver)" },
  navigator: { name: "Navigator", job: "Pick the road at every split. Ping trouble so the crew holds on.", brief: "Picks the road", keys: "← → to pick a road, ↑ to ping", color: "var(--color-navigator)" },
  jelly_master: { name: "Jelly Master", job: "Keep the roof jelly upright. Bounce it over bumps.", brief: "Balances the jelly", keys: "← → to balance, ↑ to bounce", color: "var(--color-jelly)" },
  chaos_manager: { name: "Chaos Manager", job: "Fire the shield, turbo and magnet at the right moment.", brief: "Fires power-ups", keys: "1 2 3 to choose, Space to fire", color: "var(--color-chaos)" },
};

export const OBJECTIVE_COPY: Record<ObjectiveKind, string> = {
  drops: "jelly drops",
  bounces: "perfect bounces",
  close_calls: "close calls",
};
