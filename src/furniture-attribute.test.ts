import { describe, expect, it } from "vitest";
import { furnitureColor, furnitureReading } from "./render";
import { BUILTIN_SYMBOLS, findSymbol } from "./symbols";
import type { Furniture } from "./types";

const f = (extra: Partial<Furniture> = {}): Furniture =>
  ({ id: "ah", type: "airHandler", x: 0, y: 0, w: 30, h: 27, entity: "climate.t", ...extra }) as Furniture;
const states = {
  "climate.t": { entity_id: "climate.t", state: "heat", attributes: { hvac_action: "cooling" } },
} as never;

describe("furniture attribute", () => {
  it("reads the state by default", () => {
    expect(furnitureReading(f(), states)).toBe("heat");
  });
  it("reads the named attribute instead", () => {
    expect(furnitureReading(f({ attribute: "hvac_action" }), states)).toBe("cooling");
  });
  it("is undefined for a missing attribute", () => {
    expect(furnitureReading(f({ attribute: "nope" }), states)).toBeUndefined();
  });
  it("drives stateColor rules", () => {
    const g = f({ attribute: "hvac_action", stateColor: [{ state: "cooling", color: "#2196f3" }, { state: "heating", color: "#e53935" }] });
    expect(furnitureColor(g, furnitureReading(g, states))).toBe("#2196f3");
  });
  it("crib has a sensor per side", () => {
    expect(findSymbol(BUILTIN_SYMBOLS, "crib")?.sides).toBe(true);
  });
});

import { furnitureSides } from "./render";
describe("sideAxis", () => {
  it("splits along the length", () => {
    const g = f({ type: "crib", x: 100, y: 100, w: 50, h: 100, angle: 0, entity: "a", secondaryEntity: "b", activeColor: "#f00", sideAxis: "h" });
    const s = furnitureSides(g, () => "on");
    expect(s.map((x) => [x.entity, x.y, x.h, x.w])).toEqual([["a", 125, 50, 50], ["b", 75, 50, 50]]);
  });
});

import { collectWatchedEntities } from "./render";
describe("watched entities", () => {
  it("includes a two-sensor piece's second entity", () => {
    const cfg = { type: "x", floors: [{ id: "a", name: "a", walls: [], openings: [], items: [], texts: [], trackers: [], areas: [], roofs: [], panels: [],
      furniture: [{ id: "b", type: "bed", x: 0, y: 0, w: 10, h: 10, entity: "binary_sensor.a", secondaryEntity: "binary_sensor.b" }] }] } as never;
    const ids = collectWatchedEntities(cfg);
    expect(ids.has("binary_sensor.a")).toBe(true);
    expect(ids.has("binary_sensor.b")).toBe(true);
  });
});

import { daylightLuxFactor, furnitureGlowSources } from "./render";
describe("lux and glowAbove", () => {
  const h = (v: string) => ({ states: { "sensor.l": { entity_id: "sensor.l", state: v, attributes: {} } } }) as never;
  it("ramps logarithmically", () => {
    expect(daylightLuxFactor("sensor.l", h("0"))).toBe(0);
    expect(daylightLuxFactor("sensor.l", h("30000"))).toBeCloseTo(1, 3);
    expect(daylightLuxFactor("sensor.l", h("1000"))!).toBeGreaterThan(0.5);
    expect(daylightLuxFactor("sensor.l", h("unavailable"))).toBeUndefined();
    expect(daylightLuxFactor(undefined, h("5"))).toBeUndefined();
  });
  it("lights a monitor above a threshold", () => {
    const m = { id: "m", type: "tv", x: 0, y: 0, w: 30, h: 5, entity: "sensor.p", glow: true, glowAbove: 50 } as never;
    const st = (v: string) => ({ entity_id: "sensor.p", state: v, attributes: {} }) as never;
    expect(furnitureGlowSources(m, st("101"))!.state.state).toBe("on");
    expect(furnitureGlowSources(m, st("12"))!.state.state).toBe("off");
  });
});

import { withLiveAngle } from "./render";
describe("withLiveAngle", () => {
  const st = (v: string) => ({ "sensor.pan": { entity_id: "sensor.pan", state: v, attributes: {} } }) as never;
  it("turns by the reading", () => {
    const f = { id: "c", type: "ptzCamera", x: 0, y: 0, w: 1, h: 1, angle: 10, angleEntity: "sensor.pan", angleScale: 180, angleOffset: 0 } as never;
    expect(withLiveAngle(f, st("0.5")).angle).toBeCloseTo(90);
    expect(withLiveAngle(f, st("-0.5")).angle).toBeCloseTo(270);
  });
  it("keeps the angle without a usable reading", () => {
    const f = { id: "c", type: "ptzCamera", x: 0, y: 0, w: 1, h: 1, angle: 10, angleEntity: "sensor.pan" } as never;
    expect(withLiveAngle(f, st("unavailable")).angle).toBe(10);
    expect(withLiveAngle(f, undefined).angle).toBe(10);
  });
});
