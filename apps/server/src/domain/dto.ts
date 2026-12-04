import type { ApplicantProfile, ReferenceRecord } from "./types.js";

// Applicants receive their complete profile. Administrative DTOs deliberately
// omit sensitive identity fields and direct contact details.
export function toProfileDto(
  profile: ApplicantProfile,
  viewer: "owner" | "admin"
): Record<string, unknown> {
  if (viewer === "owner") return { ...profile };

  const {
    sensitive: _sensitive,
    phone: _phone,
    address: _address,
    dateOfBirth: _dateOfBirth,
    ...redacted
  } = profile;
  return redacted;
}

// Referee contact details must never become a global directory.
export function toReferenceDto(
  reference: ReferenceRecord,
  viewer: "owner" | "admin"
): Record<string, unknown> {
  if (viewer === "owner") return { ...reference };
  const { email: _email, phone: _phone, ...redacted } = reference;
  return redacted;
}
