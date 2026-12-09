import { describe, expect, it } from "vitest";
import { BIFOLD_FOLDED, bifoldFold, openingClearFraction, openingHasTwoLeaves, openingSash, renderOpening } from "./render";
import type { Opening } from "./types";

const door = (over: Partial<Opening> = {}): Opening => ({
  id: "d", type: "door", x: 0, y: 0, length: 120, angle: 0, motion: "bifold", ...over,
});

describe("bifoldFold", () => {
  it("lies flat in the wall when shut", () => {
    const f = bifoldFold(100, 0);
    expect(f.end).toBe(100);
    expect(f.hinge.x).toBe(50);
    expect(f.hinge.depth).toBeCloseTo(0);
  });

  it("folds out to just under half the leaf's width", () => {
    const f = bifoldFold(100, 1);
    expect(f.end).toBeCloseTo(100 * BIFOLD_FOLDED);
    expect(f.hinge.depth).toBeLessThan(50);
    expect(f.hinge.depth).toBeGreaterThan(48);
  });

  it("keeps both panels the same length at every position", () => {
    for (const a of [0, 0.25, 0.5, 0.75, 1]) {
      const { end, hinge } = bifoldFold(80, a);
      const outer = Math.hypot(hinge.x, hinge.depth);
      const inner = Math.hypot(end - hinge.x, hinge.depth);
      expect(outer).toBeCloseTo(40);
      expect(inner).toBeCloseTo(40);
    }
  });

  it("clamps the amount", () => {
    expect(bifoldFold(100, 5)).toEqual(bifoldFold(100, 1));
    expect(bifoldFold(100, -1)).toEqual(bifoldFold(100, 0));
  });
});

describe("bifold opening", () => {
  it("reads sash like a swing door, defaulting to one fold", () => {
    expect(openingSash(door())).toBe("single");
    expect(openingSash(door({ sash: "double" }))).toBe("double");
    expect(openingHasTwoLeaves(door({ sash: "double" }))).toBe(true);
    expect(openingHasTwoLeaves(door())).toBe(false);
  });

  it("never clears the whole frame, because the folded stack stays in it", () => {
    expect(openingClearFraction(door(), 0)).toBe(0);
    expect(openingClearFraction(door(), 1)).toBeCloseTo(1 - BIFOLD_FOLDED);
    expect(openingClearFraction(door({ sash: "double" }), 1, 0)).toBeCloseTo((1 - BIFOLD_FOLDED) / 2);
  });

  it("draws one zig-zag per fold: one for a single, two for a double", () => {
    const markup = (o: Opening, amount: number) => JSON.stringify(renderOpening(o, { color: "#000", amount }));
    expect((markup(door(), 1).match(/fp-bifold-leaf/g) ?? []).length).toBe(1);
    expect((markup(door({ sash: "double" }), 1).match(/fp-bifold-leaf/g) ?? []).length).toBe(2);
  });
});
