import { describe, expect, it } from "vitest";
import { renderOpening, shutterStyleOf } from "./render";
import { openingSolids } from "./projection-openings";
import type { Opening } from "./types";

const win: Opening = { id: "w", type: "window", x: 100, y: 100, length: 60, angle: 0, motion: "fixed" };
const flat = (o: Opening, shutter: Record<string, unknown>) =>
  JSON.stringify(renderOpening(o, { color: "#000", shutter } as never));
const map = (x: number, y: number) => ({ x: (x - y) * 0.866, y: (x + y) * 0.5 });
const panels = (shutter: Record<string, unknown>) =>
  openingSolids(win, { color: "#111", shutter } as never, map, 100).filter((s) => s.kind === "panel");

describe("US window shades", () => {
  it("are shutter styles an opening can ask for", () => {
    expect(shutterStyleOf({ shutterStyle: "cellular" })).toBe("cellular");
    expect(shutterStyleOf({ shutterStyle: "venetian" })).toBe("venetian");
    expect(shutterStyleOf({ shutterEntity: "cover.x" })).toBe("roll");
    expect(shutterStyleOf({ shutterStyle: "nonsense" as never })).toBe("roll");
  });

  it("draw their own symbol in plan", () => {
    expect(flat(win, { amount: 0, style: "cellular" })).toContain("fp-cellular-shade");
    expect(flat(win, { amount: 0, style: "venetian" })).toContain("fp-venetian-blind");
    expect(flat(win, { amount: 0, style: "roll" })).toContain("fp-roll-curtain");
  });

  it("wear a fixed colour whatever their state", () => {
    expect(flat(win, { amount: 0, style: "cellular", color: "#f5ecd7" })).toContain("#f5ecd7");
    expect(flat(win, { amount: 1, active: true, style: "cellular", color: "#f5ecd7" })).toContain("#f5ecd7");
  });

  it("cover the glass in rows from the head rail, fewer as they open", () => {
    const shut = panels({ amount: 0, style: "cellular" });
    const half = panels({ amount: 0.5, style: "cellular" });
    // The window's own pane is one of the panels; the shade adds rows over it.
    expect(shut.length).toBeGreaterThan(half.length);
    expect(half.length).toBeGreaterThan(1);
    expect(panels({ amount: 1, style: "cellular" }).length).toBe(1);
    const slats = panels({ amount: 0, style: "venetian" });
    expect(slats.length).toBeGreaterThan(shut.length - 1);
  });

  it("hang from the head, so an open shade is stacked at the top", () => {
    const rows = panels({ amount: 0.5, style: "cellular" }).slice(1);
    const lowest = Math.min(...rows.map((r) => r.z0));
    const highest = Math.max(...rows.map((r) => r.z1));
    expect(highest).toBeGreaterThan(lowest);
    expect(highest).toBeCloseTo(85); // the glass top: 100 high wall * default share
  });
});
