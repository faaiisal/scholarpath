import { ObjectId } from "mongodb";

import { DomainError } from "./errors.js";

// Applicant-owned records use ObjectId _id values, exposed to clients as hex
// strings. Better Auth's Mongo adapter also exposes user ids as hex strings,
// so ownerId is stored and compared as a string. No conversion is needed for
// ownerId; only record ids need conversion at the repository boundary.
export function isObjectIdString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-fA-F0-9]{24}$/.test(value) &&
    ObjectId.isValid(value)
  );
}

export function toObjectId(value: string): ObjectId {
  if (!isObjectIdString(value)) {
    throw new DomainError("invalid_id", 400, "Invalid record id.");
  }
  return new ObjectId(value);
}

export function toIdString(value: ObjectId | string): string {
  return typeof value === "string" ? value : value.toHexString();
}
