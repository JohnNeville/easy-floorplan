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
