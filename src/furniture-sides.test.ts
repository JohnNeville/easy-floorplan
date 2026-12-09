import { describe, expect, it } from "vitest";
import { furnitureSides } from "./render";
import type { Furniture } from "./types";

const bed = (over: Partial<Furniture> = {}): Furniture => ({
  id: "bed", type: "bed", x: 100, y: 200, w: 80, h: 100,
  entity: "binary_sensor.bed_left", secondaryEntity: "binary_sensor.bed_right", activeColor: "#ff9800", ...over,
});
const states = (m: Record<string, string>) => (e: string) => m[e];

describe("furnitureSides (two-sensor furniture)", () => {
  it("has no sides without a secondary entity", () => {
    expect(furnitureSides(bed({ secondaryEntity: undefined }), states({ "binary_sensor.bed_left": "on" }))).toEqual([]);
  });

  it("lights only the half whose sensor is active", () => {
    const left = furnitureSides(bed(), states({ "binary_sensor.bed_left": "on", "binary_sensor.bed_right": "off" }));
    expect(left).toHaveLength(1);
    expect(left[0]).toMatchObject({ entity: "binary_sensor.bed_left", x: 80, y: 200, w: 40, h: 100, color: "#ff9800" });
    const right = furnitureSides(bed(), states({ "binary_sensor.bed_left": "off", "binary_sensor.bed_right": "on" }));
    expect(right[0]).toMatchObject({ entity: "binary_sensor.bed_right", x: 120, y: 200 });
  });

  it("lights both halves, and none when empty", () => {
    expect(furnitureSides(bed(), states({ "binary_sensor.bed_left": "on", "binary_sensor.bed_right": "on" }))).toHaveLength(2);
    expect(furnitureSides(bed(), states({ "binary_sensor.bed_left": "off", "binary_sensor.bed_right": "off" }))).toEqual([]);
  });

  it("follows the piece's rotation", () => {
    const [s] = furnitureSides(bed({ angle: 180 }), states({ "binary_sensor.bed_left": "on" }));
    expect(s!.x).toBeCloseTo(120);
    expect(s!.y).toBeCloseTo(200);
    expect(s!.angle).toBe(180);
    const [q] = furnitureSides(bed({ angle: 90 }), states({ "binary_sensor.bed_left": "on" }));
    expect(q!.x).toBeCloseTo(100);
    expect(q!.y).toBeCloseTo(180);
  });

  it("swaps the sides with hand: left", () => {
    const [s] = furnitureSides(bed({ hand: "left" }), states({ "binary_sensor.bed_left": "on" }));
    expect(s!.x).toBe(120);
  });

  it("uses stateColor rules per side, and a missing entity state lights nothing", () => {
    const f = bed({ activeColor: undefined, stateColor: [{ state: "on", color: "#2196f3" }] });
    const [s] = furnitureSides(f, states({ "binary_sensor.bed_right": "on" }));
    expect(s).toMatchObject({ entity: "binary_sensor.bed_right", color: "#2196f3" });
    expect(furnitureSides(f, states({}))).toEqual([]);
  });
});
