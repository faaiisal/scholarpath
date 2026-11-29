import { describe, it, expect } from "vitest";
import { ProgrammeSchema } from "../lib/schemas";

describe("validation", () => {
  it("rejects missing acronym", () => {
    const r = ProgrammeSchema.safeParse({ name: "X", intakeYear: 2027, deadlineTimezone: "UTC", verificationStatus: "user_supplied" });
    expect(r.success).toBe(false);
  });
  it("accepts valid", () => {
    const r = ProgrammeSchema.safeParse({ acronym: "X", name: "X", intakeYear: 2027, deadlineTimezone: "UTC", verificationStatus: "user_supplied" });
    expect(r.success).toBe(true);
  });
});