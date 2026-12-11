// Pure consent helpers shared by the profile form and the profile page.
//
// Data-processing consent is the only consent that carries an acceptance
// timestamp. Marketing/deadline-alert consent is a separate preference and
// never implies that the applicant accepted data processing.

export interface ConsentState {
  dataProcessing: boolean;
  marketingDeadlineAlerts: boolean;
  version: string;
  acceptedAt: string;
}

export type ConsentField = "dataProcessing" | "marketingDeadlineAlerts";

export interface ConsentPayload {
  dataProcessing: boolean;
  marketingDeadlineAlerts: boolean;
  version: string;
  acceptedAt: string;
}

export interface ExistingConsent {
  acceptedAt?: string;
}

export function updateProfileConsentField<T extends { consents: ConsentState }>(
  profile: T,
  field: ConsentField,
  checked: boolean,
  now: Date = new Date()
): Omit<T, "consents"> & { consents: ConsentState } {
  return {
    ...profile,
    consents: updateConsentField(profile.consents, field, checked, now),
  };
}

// The consent input is a datetime-local control, so keep the generated value
// in that format. It still satisfies the server's ISO-date validation.
export function toDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function updateConsentField(
  consents: ConsentState,
  field: ConsentField,
  checked: boolean,
  now: Date = new Date()
): ConsentState {
  const next: ConsentState = { ...consents, [field]: checked };

  if (field === "dataProcessing") {
    if (checked && !consents.dataProcessing) {
      // Explicit false -> true transition: record when the applicant accepted.
      next.acceptedAt = toDateTimeLocal(now);
    } else if (!checked) {
      // Withdrawal: never keep or create an acceptance timestamp.
      next.acceptedAt = "";
    }
  }

  return next;
}

// Build the strict API payload. Returning undefined means "omit consents
// entirely" — an ordinary save must never manufacture an acceptance timestamp.
export function buildConsentPayload(
  data: ConsentState,
  existing?: ExistingConsent | null
): ConsentPayload | undefined {
  const existingAt = existing?.acceptedAt?.trim() ?? "";
  if (!data.dataProcessing) {
    // Record a withdrawal using the historical timestamp only. If no consent
    // was ever accepted, omit the field entirely — never invent one.
    if (!existingAt) return undefined;
    return {
      dataProcessing: false,
      marketingDeadlineAlerts: data.marketingDeadlineAlerts,
      version: data.version.trim() || "1.0",
      acceptedAt: existingAt,
    };
  }

  const acceptedAt = data.acceptedAt.trim() || existingAt;
  if (!acceptedAt) return undefined;

  return {
    dataProcessing: true,
    marketingDeadlineAlerts: data.marketingDeadlineAlerts,
    version: data.version.trim() || "1.0",
    acceptedAt,
  };
}
