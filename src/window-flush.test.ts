import { describe, expect, it } from "vitest";
import { openingSolids } from "./projection-openings";
import type { Opening } from "./types";

const win: Opening = { id: "w", type: "window", x: 100, y: 100, length: 60, angle: 0, motion: "fixed" };
// A plain isometric map: plan +x goes right and down the screen, plan +y left and down.
const map = (x: number, y: number) => ({ x: (x - y) * 0.866, y: (x + y) * 0.5 });
const glass = (style: Record<string, unknown>, o: Opening = win) =>
  openingSolids(o, { color: "#000", ...style } as never, map, 100).find((s) => s.kind === "panel")!;

describe("windowGlass: flush", () => {
  it("leaves the glass in the middle of the wall by default", () => {
    const [a] = glass({}).base;
    expect(a!.x).toBeCloseTo(map(70, 100).x);
    expect(a!.y).toBeCloseTo(map(70, 100).y);
  });

  it("stands it on the face toward the viewer when asked", () => {
    const [a] = glass({ flush: true }).base;
    const centre = map(70, 100);
    expect(a!.y).toBeGreaterThan(centre.y); // nearer the viewer: further down the screen
    const mid = glass({}).base[0]!;
    expect(Math.hypot(a!.x - mid.x, a!.y - mid.y)).toBeGreaterThan(1);
  });

  it("picks the same near face whichever way the window faces", () => {
    const flipped = glass({ flush: true }, { ...win, flipV: true }).base[0]!;
    const plain = glass({ flush: true }).base[0]!;
    expect(flipped.y).toBeCloseTo(plain.y);
    expect(flipped.x).toBeCloseTo(plain.x);
  });

  it("does not move doors", () => {
    const door: Opening = { ...win, type: "door" };
    expect(glass({ flush: true }, door).base[0]).toEqual(glass({}, door).base[0]);
  });
});
