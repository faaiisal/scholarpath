export class DomainError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function invalidRequest(message = "Invalid request."): DomainError {
  return new DomainError("invalid_request", 400, message);
}

export function invalidId(): DomainError {
  return new DomainError("invalid_id", 400, "Invalid record id.");
}

export function notFound(): DomainError {
  return new DomainError("not_found", 404, "Record not found.");
}

export function conflict(message: string): DomainError {
  return new DomainError("conflict", 409, message);
}

export function forbidden(message = "Access denied."): DomainError {
  return new DomainError("forbidden", 403, message);
}
