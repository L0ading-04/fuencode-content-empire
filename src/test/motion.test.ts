import { describe, expect, it } from "vitest";
import { isEmbedded, tiltAngles } from "../lib/motion";

describe("relieve 3D", () => {
  it("en el centro no inclina y en las esquinas llega al máximo", () => {
    expect(tiltAngles(0.5, 0.5, 8)).toEqual({ rx: -0, ry: 0 });
    expect(tiltAngles(1, 0, 8)).toEqual({ rx: 8, ry: 8 });
  });
  it("fuera de la tarjeta no pasa del máximo", () => {
    expect(tiltAngles(3, -2, 5)).toEqual({ rx: 5, ry: 5 });
  });
  it("sin marco no se considera dentro del panel", () => {
    expect(isEmbedded()).toBe(false);
  });
});
