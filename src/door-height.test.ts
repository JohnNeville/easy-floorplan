import { describe, expect, it } from "vitest";
import { openingTop } from "./projection";

describe("openingTop for doors", () => {
  it("keeps the wall-relative height without an explicit one", () => {
    expect(openingTop({ type: "door" }, 100)).toBe(openingTop({ type: "door", openingHeight: undefined }, 100));
  });
  it("takes a door's own height from the floor, clamped to the wall", () => {
    expect(openingTop({ type: "door", openingHeight: 80 }, 160)).toBe(80);
    expect(openingTop({ type: "door", openingHeight: 400 }, 160)).toBe(160);
  });
  it("ignores a sill on a door", () => {
    expect(openingTop({ type: "door", sill: 0.5, openingHeight: 80 }, 160)).toBe(80);
  });
  it("leaves windows as they were", () => {
    expect(openingTop({ type: "window", sill: 0.25, openingHeight: 50 }, 160)).toBe(90);
  });
});
