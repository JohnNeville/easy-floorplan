import { describe, expect, it } from "vitest";
import { glowIntensityOf, glowPaint } from "./render";
import { GLOW_MAX_OPACITY } from "./types";
import type { HassEntity } from "./types";

const on = (attrs: Record<string, unknown> = {}) => ({ entity_id: "light.x", state: "on", attributes: attrs }) as unknown as HassEntity;

describe("glowIntensity", () => {
  it("is 1 unless set to something usable, and clamped", () => {
    expect(glowIntensityOf({})).toBe(1);
    expect(glowIntensityOf({ glowIntensity: Number.NaN })).toBe(1);
    expect(glowIntensityOf({ glowIntensity: 99 })).toBe(3);
    expect(glowIntensityOf({ glowIntensity: -4 })).toBe(0.1);
  });

  it("leaves the usual pool alone", () => {
    expect(glowPaint({}, on())!.opacity).toBeCloseTo(GLOW_MAX_OPACITY);
    expect(glowPaint({ glowIntensity: 1 }, on())!.opacity).toBeCloseTo(GLOW_MAX_OPACITY);
  });

  it("strengthens it, never past fully opaque", () => {
    const base = glowPaint({}, on())!.opacity;
    expect(glowPaint({ glowIntensity: 1.5 }, on())!.opacity).toBeCloseTo(base * 1.5);
    expect(glowPaint({ glowIntensity: 3 }, on())!.opacity).toBe(1);
  });

  it("softens it for a night-light", () => {
    expect(glowPaint({ glowIntensity: 0.5 }, on())!.opacity).toBeCloseTo(GLOW_MAX_OPACITY * 0.5);
  });

  it("still follows the light's own brightness", () => {
    const dim = glowPaint({ glowIntensity: 1.5 }, on({ brightness: 64 }))!.opacity;
    const full = glowPaint({ glowIntensity: 1.5 }, on({ brightness: 255 }))!.opacity;
    expect(dim).toBeLessThan(full);
  });

  it("casts nothing while off, whatever the intensity", () => {
    expect(glowPaint({ glowIntensity: 3 }, { ...on(), state: "off" } as HassEntity)).toBeUndefined();
  });
});
