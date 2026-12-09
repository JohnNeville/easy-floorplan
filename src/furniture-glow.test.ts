import { describe, expect, it } from "vitest";
import { furnitureGlowSource, glowPaint } from "./render";
import { BUILTIN_SYMBOLS } from "./symbols";
import type { Furniture } from "./types";
import type { HassEntity } from "./types";

const st = (state: string): HassEntity => ({ entity_id: "x", state, attributes: {} }) as unknown as HassEntity;
const tv = (over: Partial<Furniture> = {}): Furniture => ({
  id: "tv1", type: "tv", x: 300, y: 120, w: 90, h: 8, angle: 90, entity: "media_player.tv", glow: true, ...over,
});

describe("furnitureGlowSource", () => {
  it("is nothing without glow or without an entity", () => {
    expect(furnitureGlowSource(tv({ glow: false }), st("playing"))).toBeUndefined();
    expect(furnitureGlowSource(tv({ entity: undefined }), st("playing"))).toBeUndefined();
  });

  it("is lit for any active state of the entity, not only 'on'", () => {
    for (const s of ["on", "playing"]) {
      const src = furnitureGlowSource(tv(), st(s))!;
      expect(glowPaint(src.item, src.state)).toBeDefined();
    }
    for (const s of ["off", "unavailable", "unknown"]) {
      const src = furnitureGlowSource(tv(), st(s))!;
      expect(glowPaint(src.item, src.state)).toBeUndefined();
    }
    expect(glowPaint(furnitureGlowSource(tv(), undefined)!.item, furnitureGlowSource(tv(), undefined)!.state)).toBeUndefined();
  });

  it("casts from the piece's centre and takes the symbol's colour and radius", () => {
    const { item, state } = furnitureGlowSource(tv(), st("playing"))!;
    expect(item).toMatchObject({ x: 300, y: 120, glow: true });
    const paint = glowPaint(item, state)!;
    expect(paint.color).toBe(BUILTIN_SYMBOLS.tv!.glow!.color);
    expect(paint.radius).toBe(BUILTIN_SYMBOLS.tv!.glow!.radius);
  });

  it("lets the piece override the symbol's colour and radius", () => {
    const { item, state } = furnitureGlowSource(tv({ glowColor: "#ff0000", glowRadius: 90 }), st("on"))!;
    const paint = glowPaint(item, state)!;
    expect(paint.color).toBe("#ff0000");
    expect(paint.radius).toBe(90);
  });

  it("aims a cone relative to the piece's own rotation", () => {
    const { item } = furnitureGlowSource(tv({ angle: 90, glowWidth: 100, glowDirection: 180 }), st("on"))!;
    expect(item.glowWidth).toBe(100);
    expect(item.glowDirection).toBe(270);
    expect(furnitureGlowSource(tv(), st("on"))!.item.glowWidth).toBeUndefined();
  });

  it("starts the light in front of the piece when asked, along the beam", () => {
    const flat = furnitureGlowSource(tv({ angle: 0 }), st("on"))!.item;
    expect(flat).toMatchObject({ x: 300, y: 120 });
    const out = furnitureGlowSource(tv({ angle: 0, glowOffset: 20 }), st("on"))!.item;
    expect(out.x).toBeCloseTo(300);
    expect(out.y).toBeCloseTo(100);
    const turned = furnitureGlowSource(tv({ angle: 90, glowOffset: 20 }), st("on"))!.item;
    expect(turned.x).toBeCloseTo(320);
    expect(turned.y).toBeCloseTo(120);
    const back = furnitureGlowSource(tv({ angle: 0, glowDirection: 180, glowOffset: 20 }), st("on"))!.item;
    expect(back.y).toBeCloseTo(140);
  });

  it("keys the stand-in state by piece, so two pieces never share one", () => {
    expect(furnitureGlowSource(tv({ id: "a" }), st("on"))!.key).not.toBe(furnitureGlowSource(tv({ id: "b" }), st("on"))!.key);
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
