import { describe, expect, it } from "vitest";

import {
  buildConsentPayload,
  toDateTimeLocal,
  updateConsentField,
  updateProfileConsentField,
  type ConsentState,
} from "@/lib/consent-state";

const base: ConsentState = {
  dataProcessing: false,
  marketingDeadlineAlerts: false,
  version: "1.0",
  acceptedAt: "",
};

const now = new Date(2026, 11, 8, 14, 31);

describe("consent state updates", () => {
  it("updates nested profile consent fields and preserves other profile data", () => {
    const profile = {
      fullLegalName: "Test Applicant",
      countryOfResidence: "Finland",
      consents: base,
    };
    const next = updateProfileConsentField(
      profile,
      "dataProcessing",
      true,
      now
    );

    expect(next.consents.dataProcessing).toBe(true);
    expect(next.consents.acceptedAt).toBe("2026-12-08T14:31");
    expect(next.consents.marketingDeadlineAlerts).toBe(false);
    expect(next.fullLegalName).toBe("Test Applicant");
    expect(next.countryOfResidence).toBe("Finland");
  });

  it("sets a nested consent field to false when unchecked", () => {
    const accepted = updateProfileConsentField(
      { consents: base },
      "dataProcessing",
      true,
      now
    );
    const withdrawn = updateProfileConsentField(
      accepted,
      "dataProcessing",
      false,
      now
    );
    expect(withdrawn.consents.dataProcessing).toBe(false);
    expect(withdrawn.consents.acceptedAt).toBe("");
  });

  it("writes data-processing acceptance into the nested consent field", () => {
    const next = updateConsentField(base, "dataProcessing", true, now);
    expect(next.dataProcessing).toBe(true);
    expect(next.acceptedAt).toBe("2026-12-08T14:31");
    expect(next.version).toBe("1.0");
    expect(next.marketingDeadlineAlerts).toBe(false);
  });

  it("sets the nested value to false and removes the timestamp on uncheck", () => {
    const accepted = updateConsentField(base, "dataProcessing", true, now);
    const withdrawn = updateConsentField(
      accepted,
      "dataProcessing",
      false,
      new Date(2026, 11, 9, 9, 0)
    );
    expect(withdrawn.dataProcessing).toBe(false);
    expect(withdrawn.acceptedAt).toBe("");
  });

  it("updates marketing consent without touching data-processing consent", () => {
    const next = updateConsentField(base, "marketingDeadlineAlerts", true, now);
    expect(next.marketingDeadlineAlerts).toBe(true);
    expect(next.dataProcessing).toBe(false);
    expect(next.acceptedAt).toBe("");
  });

  it("preserves unrelated consent fields", () => {
    const existing: ConsentState = {
      dataProcessing: true,
      marketingDeadlineAlerts: false,
      version: "2.0",
      acceptedAt: "2026-01-01T10:00",
    };
    const next = updateConsentField(existing, "marketingDeadlineAlerts", true, now);
    expect(next.version).toBe("2.0");
    expect(next.acceptedAt).toBe("2026-01-01T10:00");
    expect(next.dataProcessing).toBe(true);
    expect(next.marketingDeadlineAlerts).toBe(true);
  });

  it("does not mutate the previous consent state", () => {
    const before = JSON.stringify(base);
    updateConsentField(base, "dataProcessing", true, now);
    expect(JSON.stringify(base)).toBe(before);
  });

  it("formats generated timestamps for the datetime-local input", () => {
    expect(toDateTimeLocal(now)).toBe("2026-12-08T14:31");
  });
});

describe("consent API payload", () => {
  it("does not create an acceptance timestamp on an ordinary save", () => {
    expect(buildConsentPayload(base)).toBeUndefined();
  });

  it("uses the newly generated timestamp on explicit acceptance", () => {
    const accepted = updateConsentField(base, "dataProcessing", true, now);
    expect(buildConsentPayload(accepted)).toEqual({
      dataProcessing: true,
      marketingDeadlineAlerts: false,
      version: "1.0",
      acceptedAt: "2026-12-08T14:31",
    });
  });

  it("preserves an existing acceptance timestamp when consent remains accepted", () => {
    const payload = buildConsentPayload(
      {
        dataProcessing: true,
        marketingDeadlineAlerts: true,
        version: "1.0",
        acceptedAt: "",
      },
      { acceptedAt: "2026-01-01T10:00" }
    );
    expect(payload?.acceptedAt).toBe("2026-01-01T10:00");
    expect(payload?.marketingDeadlineAlerts).toBe(true);
  });

  it("records withdrawal with the historical timestamp and no new one", () => {
    const accepted = updateConsentField(base, "dataProcessing", true, now);
    const withdrawn = updateConsentField(accepted, "dataProcessing", false, now);
    expect(buildConsentPayload(withdrawn, { acceptedAt: "2026-01-01T10:00" })).toEqual({
      dataProcessing: false,
      marketingDeadlineAlerts: false,
      version: "1.0",
      acceptedAt: "2026-01-01T10:00",
    });
  });

  it("omits consent entirely when withdrawing a never-accepted consent", () => {
    const withdrawn = updateConsentField(base, "dataProcessing", false, now);
    expect(buildConsentPayload(withdrawn)).toBeUndefined();
  });

  it("never treats marketing consent as data-processing consent", () => {
    const marketingOnly = updateConsentField(base, "marketingDeadlineAlerts", true, now);
    expect(buildConsentPayload(marketingOnly)).toBeUndefined();
  });
});
