import { describe, expect, it } from "vitest";
import { glowClearFraction, openingSunFraction, shutterLightFactor } from "./render";
import type { Opening } from "./types";

const win: Opening = { id: "w", type: "window", x: 0, y: 0, length: 60, angle: 0 };

describe("shutterLightFactor", () => {
  it("is undefined with no shade", () => {
    expect(shutterLightFactor({}, undefined)).toBeUndefined();
  });
  it("keeps the old up-or-down reading without shutterTransmit", () => {
    expect(shutterLightFactor({}, 0)).toBe(0);
    expect(shutterLightFactor({}, 0.2)).toBe(1);
    expect(shutterLightFactor({}, 1)).toBe(1);
  });
  it("is proportional with it: blackout blocks what it covers, filtering passes a share", () => {
    expect(shutterLightFactor({ shutterTransmit: 0 }, 0)).toBe(0);
    expect(shutterLightFactor({ shutterTransmit: 0 }, 0.3)).toBeCloseTo(0.3);
    expect(shutterLightFactor({ shutterTransmit: 0.3 }, 0)).toBeCloseTo(0.3);
    expect(shutterLightFactor({ shutterTransmit: 0.3 }, 0.5)).toBeCloseTo(0.65);
    expect(shutterLightFactor({ shutterTransmit: 0.3 }, 1)).toBe(1);
  });
});

describe("sun through a shade", () => {
  it("is unchanged for a plain shutter", () => {
    expect(openingSunFraction(win, 1, 0)).toBe(0);
    expect(openingSunFraction(win, 1, 0.4)).toBe(1);
    expect(openingSunFraction(win, 1, undefined)).toBe(1);
  });
  it("is fully blocked by a closed blackout shade", () => {
    expect(openingSunFraction({ ...win, shutterTransmit: 0 }, 1, 0)).toBe(0);
  });
  it("lets a closed light-filtering shade pass a share, and more as it opens", () => {
    const f = { ...win, shutterTransmit: 0.35 };
    expect(openingSunFraction(f, 1, 0)).toBeCloseTo(0.35);
    expect(openingSunFraction(f, 1, 0.3)).toBeGreaterThan(0.35);
    expect(openingSunFraction(f, 1, 1)).toBe(1);
  });
  it("still honours an opening switched out of the sun", () => {
    expect(openingSunFraction({ ...win, sunlight: false, shutterTransmit: 1 }, 1, 1)).toBe(0);
  });
});

describe("lamp light through a shade", () => {
  it("follows the same rule", () => {
    expect(glowClearFraction({ ...win, shutterTransmit: 0 } as Opening, 1, undefined, 0)).toBe(0);
    expect(glowClearFraction({ ...win, shutterTransmit: 0.4 } as Opening, 1, undefined, 0)).toBeCloseTo(0.4);
    expect(glowClearFraction(win as Opening, 1, undefined, 0)).toBe(0);
  });
});
