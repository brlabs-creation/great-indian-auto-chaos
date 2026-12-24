import { ROLES } from "@auto-chaos/game-core";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { JELLY_SHAPES } from "@/game/ui/jellyShapes";
import { face } from "../card";

describe("the faces on the share card", () => {
  it("draws each role with its own shape and colour, the same as in the game", async () => {
    const css = await readFile("apps/web/src/app/globals.css", "utf8");
    const pictures = ROLES.map((role) => Buffer.from(face(role).split(",")[1]!, "base64").toString());
    for (const [i, role] of ROLES.entries()) {
      expect(pictures[i]).toContain(JELLY_SHAPES[role].d);
      expect(pictures[i]).toContain(JELLY_SHAPES[role].color);
      expect(css).toContain(JELLY_SHAPES[role].color);
    }
    expect(new Set(pictures.map((p) => /<path d="([^"]+)"/.exec(p)![1])).size).toBe(4);
  });
});
