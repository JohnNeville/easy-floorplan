import { describe, expect, it } from "vitest";
import { isLowWall, isParapet, isRailing, wallsThatBlock } from "./render";
import { PARAPET_HEIGHT_FRACTION, RAILING_HEIGHT_FRACTION, wallStandingHeight } from "./projection";
import type { Wall } from "./types";

const wall = (id: string, kind?: Wall["kind"]): Wall => ({ id, x1: 0, y1: 0, x2: 100, y2: 0, ...(kind ? { kind } : {}) });

describe("parapet walls", () => {
  it("are low walls but not railings", () => {
    expect(isParapet(wall("p", "parapet"))).toBe(true);
    expect(isLowWall(wall("p", "parapet"))).toBe(true);
    expect(isRailing(wall("p", "parapet"))).toBe(false);
    expect(isLowWall(wall("r", "railing"))).toBe(true);
    expect(isLowWall(wall("w"))).toBe(false);
  });

  it("let light carry on over them, as railings do", () => {
    const walls = [wall("w"), wall("p", "parapet"), wall("r", "railing")];
    expect(wallsThatBlock(walls).map((w) => w.id)).toEqual(["w"]);
    const noLow = [wall("a"), wall("b")];
    expect(wallsThatBlock(noLow)).toBe(noLow);
  });

  it("stand lower than a wall, and lower than a railing", () => {
    expect(wallStandingHeight(wall("w"), 160)).toBe(160);
    expect(wallStandingHeight(wall("p", "parapet"), 160)).toBeCloseTo(160 * PARAPET_HEIGHT_FRACTION);
    expect(PARAPET_HEIGHT_FRACTION).toBeLessThan(RAILING_HEIGHT_FRACTION);
  });

  it("follow a wall's own height override", () => {
    expect(wallStandingHeight({ ...wall("p", "parapet"), height: 100 }, 160)).toBeCloseTo(100 * PARAPET_HEIGHT_FRACTION);
  });
});
