import { describe, expect, it } from "vitest";
import { furnitureGlowSources, glowPaint } from "./render";
import { BUILTIN_SYMBOLS } from "./symbols";
import type { Furniture, HassEntity } from "./types";

const st = (state: string): HassEntity => ({ entity_id: "x", state, attributes: {} }) as unknown as HassEntity;
const tv = (over: Partial<Furniture> = {}): Furniture => ({
  id: "tv1", type: "tv", x: 300, y: 120, w: 100, h: 8, angle: 0, entity: "media_player.tv", glow: true, ...over,
});
const xs = (f: Furniture) => furnitureGlowSources(f, st("on"))!.items.map((i) => i.x);

describe("furnitureGlowSources", () => {
  it("is nothing without glow or without an entity", () => {
    expect(furnitureGlowSources(tv({ glow: false }), st("playing"))).toBeUndefined();
    expect(furnitureGlowSources(tv({ entity: undefined }), st("playing"))).toBeUndefined();
  });

  it("is lit for any active state of the entity, not only 'on'", () => {
    for (const s of ["on", "playing"]) {
      const src = furnitureGlowSources(tv(), st(s))!;
      expect(glowPaint(src.items[0]!, src.state)).toBeDefined();
    }
    for (const s of ["off", "unavailable", "unknown"]) {
      const src = furnitureGlowSources(tv(), st(s))!;
      expect(glowPaint(src.items[0]!, src.state)).toBeUndefined();
    }
    const none = furnitureGlowSources(tv(), undefined)!;
    expect(glowPaint(none.items[0]!, none.state)).toBeUndefined();
  });

  it("spreads the light along the whole face, centred on the piece", () => {
    const sources = xs(tv());
    expect(sources.length).toBeGreaterThan(2);
    expect(Math.min(...sources)).toBeCloseTo(250);
    expect(Math.max(...sources)).toBeCloseTo(350);
    expect(sources.reduce((a, b) => a + b, 0) / sources.length).toBeCloseTo(300);
  });

  it("takes glowWidth as a share of the piece's width", () => {
    const half = xs(tv({ glowWidth: 50 }));
    expect(Math.min(...half)).toBeCloseTo(275);
    expect(Math.max(...half)).toBeCloseTo(325);
    const wider = xs(tv({ glowWidth: 150 }));
    expect(Math.max(...wider) - Math.min(...wider)).toBeCloseTo(150);
    // A wider piece casts a wider glow at the same percentage.
    const big = xs(tv({ w: 200, glowWidth: 50 }));
    expect(Math.max(...big) - Math.min(...big)).toBeCloseTo(100);
  });

  it("runs along the piece's own rotation", () => {
    const items = furnitureGlowSources(tv({ angle: 90 }), st("on"))!.items;
    expect(Math.max(...items.map((i) => i.x)) - Math.min(...items.map((i) => i.x))).toBeCloseTo(0);
    expect(Math.max(...items.map((i) => i.y)) - Math.min(...items.map((i) => i.y))).toBeCloseTo(100);
  });

  it("splits one light's strength between the points, so a wide face is not brighter", () => {
    const narrow = furnitureGlowSources(tv({ w: 30 }), st("on"))!;
    const wide = furnitureGlowSources(tv({ w: 200, glowWidth: 100 }), st("on"))!;
    const strength = (s: typeof narrow) => glowPaint(s.items[0]!, s.state)!.opacity;
    expect(wide.items.length).toBeGreaterThan(narrow.items.length);
    expect(strength(wide)).toBeLessThan(strength(narrow));
    expect(strength(wide) * wide.items.length).toBeLessThan(strength(narrow) * narrow.items.length * 2.5);
  });

  it("takes the symbol's colour and radius, and lets the piece override them", () => {
    const base = furnitureGlowSources(tv(), st("playing"))!;
    const paint = glowPaint(base.items[0]!, base.state)!;
    expect(paint.color).toBe(BUILTIN_SYMBOLS.tv!.glow!.color);
    expect(paint.radius).toBe(BUILTIN_SYMBOLS.tv!.glow!.radius);
    const own = furnitureGlowSources(tv({ glowColor: "#ff0000", glowRadius: 90 }), st("on"))!;
    const op = glowPaint(own.items[0]!, own.state)!;
    expect(op.color).toBe("#ff0000");
    expect(op.radius).toBe(90);
  });

  it("makes each point a cone only when glowAngle is under 360, aimed relative to the piece", () => {
    expect(furnitureGlowSources(tv(), st("on"))!.items.every((i) => i.glowWidth === undefined)).toBe(true);
    const cone = furnitureGlowSources(tv({ angle: 90, glowAngle: 100, glowDirection: 180 }), st("on"))!.items;
    expect(cone.every((i) => i.glowWidth === 100 && i.glowDirection === 270)).toBe(true);
  });

  it("starts the light in front of the piece when asked, along the beam", () => {
    const flat = furnitureGlowSources(tv(), st("on"))!.items;
    expect(flat.every((i) => Math.abs(i.y - 120) < 1e-9)).toBe(true);
    const out = furnitureGlowSources(tv({ glowOffset: 20 }), st("on"))!.items;
    expect(out.every((i) => Math.abs(i.y - 100) < 1e-6)).toBe(true);
    const back = furnitureGlowSources(tv({ glowDirection: 180, glowOffset: 20 }), st("on"))!.items;
    expect(back.every((i) => Math.abs(i.y - 140) < 1e-6)).toBe(true);
  });

  it("keys one stand-in state per piece, shared by its points", () => {
    const a = furnitureGlowSources(tv({ id: "a" }), st("on"))!;
    const b = furnitureGlowSources(tv({ id: "b" }), st("on"))!;
    expect(a.key).not.toBe(b.key);
    expect(new Set(a.items.map((i) => i.entity))).toEqual(new Set([a.key]));
    expect(new Set(a.items.map((i) => i.id)).size).toBe(a.items.length);
  });
});

describe("symbol glow defaults", () => {
  it("ships on the TV", () => {
    expect(BUILTIN_SYMBOLS.tv!.glow).toMatchObject({ color: "#9ecbff" });
  });
  it("is absent on symbols that do not light a room", () => {
    expect(BUILTIN_SYMBOLS.wardrobe!.glow).toBeUndefined();
  });
});
