import { describe, expect, it } from "vitest";
import { glowSources } from "./render";
import type { FloorItem } from "./types";

const lamp = (over: Partial<FloorItem> = {}): FloorItem =>
  ({ id: "a", entity: "light.a", x: 10, y: 20, kind: "light", glow: true, glowRadius: 80, glowColor: "#ff0", ...over }) as FloorItem;

describe("glowSources (one control, several places it lights)", () => {
  it("is the device itself when it lists no points", () => {
    const l = lamp();
    expect(glowSources([l])).toEqual([l]);
  });

  it("skips devices that do not cast", () => {
    expect(glowSources([lamp({ glow: false }), lamp({ id: "b" })]).map((i) => i.id)).toEqual(["b"]);
  });

  it("casts from each point instead, and not from the badge", () => {
    const out = glowSources([lamp({ glowPoints: [{ x: 100, y: 200 }, { x: 300, y: 400 }] })]);
    expect(out.map((i) => [i.x, i.y])).toEqual([[100, 200], [300, 400]]);
    expect(out.every((i) => i.entity === "light.a" && i.glowRadius === 80 && i.glowColor === "#ff0")).toBe(true);
    expect(new Set(out.map((i) => i.id)).size).toBe(2);
  });

  it("lets a point override the radius, colour and beam", () => {
    const [p] = glowSources([lamp({ glowPoints: [{ x: 1, y: 2, glowRadius: 30, glowColor: "#f00", glowWidth: 90, glowDirection: 180 }] })]);
    expect(p).toMatchObject({ glowRadius: 30, glowColor: "#f00", glowWidth: 90, glowDirection: 180 });
  });

  it("makes a point a strip only when it asks to be", () => {
    const l = lamp({ stripLength: 50, stripAngle: 0, glowPoints: [{ x: 1, y: 2 }, { x: 3, y: 4, stripLength: 80, stripAngle: 90, stripSide: "left" }] });
    const [plain, strip] = glowSources([l]);
    expect(plain!.stripLength).toBeUndefined();
    expect(strip).toMatchObject({ stripLength: 80, stripAngle: 90, stripSide: "left" });
  });

  it("ignores points without usable coordinates", () => {
    expect(glowSources([lamp({ glowPoints: [{ x: NaN, y: 1 }, { x: 5, y: 6 }] as never })]).length).toBe(1);
  });

  it("keeps strip fields on a point so the card can draw its line", () => {
    const [strip] = glowSources([lamp({ glowPoints: [{ x: 1, y: 2, stripLength: 40, stripAngle: 90, stripSide: "left" }] })]);
    expect(strip).toMatchObject({ glow: true, stripLength: 40, stripAngle: 90 });
  });
});
