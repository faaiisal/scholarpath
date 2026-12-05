import { describe, it, expect } from "vitest";
import {
  ProgrammeCreateSchema,
  ProgrammeSchema,
  ProgrammeUpdateSchema,
} from "../lib/schemas";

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

describe("programme write schemas", () => {
  const valid = {
    acronym: "X",
    name: "X",
    intakeYear: 2027,
    deadlineTimezone: "UTC",
    verificationStatus: "user_supplied",
  };

  it("create rejects unknown fields instead of stripping them", () => {
    expect(ProgrammeCreateSchema.safeParse(valid).success).toBe(true);
    expect(ProgrammeCreateSchema.safeParse({ ...valid, sources: [] }).success).toBe(false);
    expect(ProgrammeCreateSchema.safeParse({ ...valid, id: "injected" }).success).toBe(false);
  });

  it("update rejects id, sources and wrong types", () => {
    for (const body of [{ id: "injected" }, { sources: [] }, { intakeYear: "2027" }, { status: "not-a-status" }]) {
      expect(ProgrammeUpdateSchema.safeParse(body).success).toBe(false);
    }
  });

  it("update applies no defaults to omitted fields", () => {
    const r = ProgrammeUpdateSchema.safeParse({ notes: "checked" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(Object.keys(r.data)).toEqual(["notes"]);
    }
  });
});
