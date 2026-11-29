import { describe, it, expect } from "vitest";
import { newId } from "../lib/storage";

describe("ids", () => {
  it("unique", () => {
    const a = new Set(Array.from({ length: 100 }, () => newId("x")));
    expect(a.size).toBe(100);
  });
});