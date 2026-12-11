import { describe, expect, it } from "vitest";

import {
  ProfileCreateSchema,
  ProfileUpdateSchema,
} from "../src/domain/schemas.js";

const validProfile = {
  profileStatus: "in_progress",
  fullLegalName: "Test Applicant",
  nationality: ["FI"],
  countryOfResidence: "Finland",
  intendedFieldOfStudy: "Computer Science",
};

describe("applicant profile validation", () => {
  it("accepts a valid profile with optional sensitive and consent data", () => {
    const result = ProfileCreateSchema.safeParse({
      ...validProfile,
      dateOfBirth: "1998-05-12",
      phone: "+358400000000",
      sensitive: {
        passportNumber: "A123",
        passportIssueDate: "2021-06-15",
        passportExpiryDate: "2031-06-14",
        passportCountry: "FI",
      },
      consents: {
        dataProcessing: true,
        marketingDeadlineAlerts: false,
        version: "1.0",
        acceptedAt: "2026-12-08T00:00:00.000Z",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown fields to prevent ownership mass-assignment", () => {
    const result = ProfileCreateSchema.safeParse({
      ...validProfile,
      ownerId: "aaaaaaaaaaaaaaaaaaaaaaaa",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid enum values and invalid dates", () => {
    expect(
      ProfileCreateSchema.safeParse({ ...validProfile, profileStatus: "done" }).success
    ).toBe(false);
    expect(
      ProfileCreateSchema.safeParse({ ...validProfile, dateOfBirth: "not-a-date" }).success
    ).toBe(false);
    expect(
      ProfileCreateSchema.safeParse({
        ...validProfile,
        sensitive: { passportExpiryDate: "yesterday" },
      }).success
    ).toBe(false);
  });

  it("validates consent structure and nationality limits", () => {
    expect(
      ProfileCreateSchema.safeParse({
        ...validProfile,
        consents: { dataProcessing: true },
      }).success
    ).toBe(false);
    expect(
      ProfileCreateSchema.safeParse({
        ...validProfile,
        nationality: Array.from({ length: 21 }, () => "FI"),
      }).success
    ).toBe(false);
  });

  it("update schema allows omitted fields but still rejects unknown fields", () => {
    expect(ProfileUpdateSchema.safeParse({ phone: "+358400000000" }).success).toBe(true);
    expect(ProfileUpdateSchema.safeParse({ ownerId: "someone-else" }).success).toBe(false);
    expect(ProfileUpdateSchema.safeParse({ nationality: "FI" }).success).toBe(false);
  });
});
