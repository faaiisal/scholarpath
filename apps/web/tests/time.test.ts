import { describe, it, expect } from "vitest";
import { isClosed, countdownMs, formatOfficial, formatInApplicantTz } from "../lib/time";

describe("timezone", () => {
  it("closed when now after deadline", () => {
    const past = "2020-01-01T00:00:00Z";
    expect(isClosed(past, new Date("2026-01-01T00:00:00Z"))).toBe(true);
  });
  it("not closed when future", () => {
    const future = "2030-01-01T00:00:00Z";
    expect(isClosed(future, new Date("2026-01-01T00:00:00Z"))).toBe(false);
  });
  it("countdown positive for future", () => {
    const future = "2030-01-01T00:00:00Z";
    expect(countdownMs(future, new Date("2026-01-01T00:00:00Z"))).toBeGreaterThan(0);
  });
  it("formats official tz", () => {
    const s = formatOfficial("2027-01-04T23:59:00+01:00", "Europe/Brussels");
    expect(s).toContain("2027-01-04");
  });
});