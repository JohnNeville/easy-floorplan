import { describe, expect, it } from "vitest";
import { wallSolids } from "./projection";

const wall = { id: "w", x1: 0, y1: 0, x2: 200, y2: 0, thickness: 8 };
const win = (extra: Record<string, unknown> = {}) =>
  ({ x: 100, y: 0, length: 60, angle: 0, type: "window", sill: 0.3, ...extra }) as never;
// Where the wall above the opening starts: the lowest base of any solid spanning the opening's width.
const headerBottom = (openings: unknown[]) => {
  const solids = wallSolids([wall] as never, openings as never, 100, false);
  const over = solids.filter((s) => s.kind === "wall" && s.z0 > 0);
  return Math.min(...over.map((s) => s.z0));
};

describe("window cut-out height", () => {
  it("stops at the default share of the wall without an explicit glass height", () => {
    expect(headerBottom([win()])).toBeCloseTo(85);
  });

  it("follows the glass height, so the glass reaches the top of the cut-out", () => {
    expect(headerBottom([win({ openingHeight: 50 })])).toBeCloseTo(80); // sill 30 + 50
    expect(headerBottom([win({ openingHeight: 30 })])).toBeCloseTo(60);
  });

  it("follows a door's own height from the floor", () => {
    expect(headerBottom([win({ type: "door", sill: undefined, openingHeight: 70 })])).toBeCloseTo(70);
  });
});
