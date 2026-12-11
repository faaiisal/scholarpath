"use client";

import { useState } from "react";
import { upsertProfile } from "@/lib/applicant-client";
import type { ApplicantProfileDTO } from "@/lib/applicant-client";
import {
  updateProfileConsentField,
  type ConsentField,
} from "@/lib/consent-state";
import { FormCard } from "./form-card";

export interface ProfileFormData {
  profileStatus: "not_started" | "in_progress" | "completed";
  fullLegalName: string;
  dateOfBirth: string;
  nationality: string[];
  countryOfResidence: string;
  phone: string;
  address: string;
  intendedStudyLevel: string;
  intendedFieldOfStudy: string;
  sensitive: {
    passportNumber: string;
    passportIssueDate: string;
    passportExpiryDate: string;
    passportCountry: string;
  };
  consents: {
    dataProcessing: boolean;
    marketingDeadlineAlerts: boolean;
    version: string;
    acceptedAt: string;
  };
}

const defaultData: ProfileFormData = {
  profileStatus: "not_started",
  fullLegalName: "",
  dateOfBirth: "",
  nationality: [],
  countryOfResidence: "",
  phone: "",
  address: "",
  intendedStudyLevel: "",
  intendedFieldOfStudy: "",
  sensitive: {
    passportNumber: "",
    passportIssueDate: "",
    passportExpiryDate: "",
    passportCountry: "",
  },
  consents: {
    dataProcessing: false,
    marketingDeadlineAlerts: false,
    version: "1.0",
    acceptedAt: "",
  },
};

export function ProfileForm({
  initialData,
  onSave,
}: {
  initialData: ApplicantProfileDTO | null;
  onSave?: (data: ProfileFormData) => Promise<void>;
}) {
  const [data, setData] = useState<ProfileFormData>(() => {
    if (!initialData) return { ...defaultData };
    return {
      profileStatus: initialData.profileStatus,
      fullLegalName: initialData.fullLegalName ?? "",
      dateOfBirth: initialData.dateOfBirth ?? "",
      nationality: initialData.nationality ?? [],
      countryOfResidence: initialData.countryOfResidence ?? "",
      phone: initialData.phone ?? "",
      address: initialData.address ?? "",
      intendedStudyLevel: initialData.intendedStudyLevel ?? "",
      intendedFieldOfStudy: initialData.intendedFieldOfStudy ?? "",
      sensitive: {
        passportNumber: initialData.sensitive?.passportNumber ?? "",
        passportIssueDate: initialData.sensitive?.passportIssueDate ?? "",
        passportExpiryDate: initialData.sensitive?.passportExpiryDate ?? "",
        passportCountry: initialData.sensitive?.passportCountry ?? "",
      },
      consents: {
        dataProcessing: initialData.consents?.dataProcessing ?? false,
        marketingDeadlineAlerts:
          initialData.consents?.marketingDeadlineAlerts ?? false,
        version: initialData.consents?.version ?? "1.0",
        acceptedAt: initialData.consents?.acceptedAt ?? "",
      },
    };
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Frontend validation (backend re-validates with strict schemas).
    if (data.profileStatus === "completed") {
      if (!data.fullLegalName.trim() || !data.countryOfResidence.trim()) {
        setError(
          "Full legal name and country of residence are required to complete your profile."
        );
        return;
      }
      if (!data.consents.dataProcessing) {
        setError("Data processing consent is required to complete your profile.");
        return;
      }
    }
    if (data.dateOfBirth && Number.isNaN(Date.parse(data.dateOfBirth))) {
      setError("Please enter a valid date of birth.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await onSave?.(data);
      setSuccess("Profile saved successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: unknown) => {
    setData((prev) => ({ ...prev, [field]: value }));
  };

  const handleConsentChange = (field: ConsentField, checked: boolean) => {
    setData((prev) => updateProfileConsentField(prev, field, checked));
  };

  const handleNationalityChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const val = event.target.value;
    if (!val) return;
    setData((prev) => ({
      ...prev,
      nationality: prev.nationality.includes(val) ? prev.nationality : [...prev.nationality, val],
    }));
  };

  const handleNationalityRemove = (val: string) => {
    setData((prev) => ({
      ...prev,
      nationality: prev.nationality.filter((n) => n !== val),
    }));
  };

  return (
    <FormCard loading={loading} error={error} success={success}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="fullLegalName" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Full legal name
            </label>
            <input
              id="fullLegalName"
              name="fullLegalName"
              type="text"
              autoComplete="name"
              value={data.fullLegalName}
              onChange={(e) => handleChange("fullLegalName", e.target.value)}
              placeholder="e.g. Faisal Ahmed"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="dateOfBirth" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Date of birth
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              value={data.dateOfBirth}
              onChange={(e) => handleChange("dateOfBirth", e.target.value)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="countryOfResidence" className="font-body-sm text-body-sm font-semibold text-on-surface block">
            Country of residence
          </label>
            <input
              id="countryOfResidence"
              name="countryOfResidence"
              type="text"
              autoComplete="country"
              value={data.countryOfResidence}
              onChange={(e) => handleChange("countryOfResidence", e.target.value)}
              placeholder="e.g. Bangladesh"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
        </div>

        <div className="space-y-2">
          <label className="font-body-sm text-body-sm font-semibold text-on-surface block">
            Nationality
          </label>
          <div className="flex flex-wrap gap-2">
            {data.nationality.map((n, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dcdad4] bg-surface-container-low px-2 py-1 text-xs text-on-surface"
              >
                {n}
                <button
                  type="button"
                  onClick={() => handleNationalityRemove(n)}
                  className="text-[10px] text-on-surface-variant hover:text-on-surface"
                >
                  ×
                </button>
              </span>
            ))}
            <input
              id="nationalityInput"
              type="text"
              placeholder="Add nationality"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const val = (e.target as HTMLInputElement).value.trim();
                  if (val && !data.nationality.includes(val)) {
                    handleChange("nationality", [...data.nationality, val]);
                    (e.target as HTMLInputElement).value = "";
                  }
                }
              }}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="phone" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={data.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              placeholder="+880 1xxx xxxxxx"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="address" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Address
            </label>
            <input
              id="address"
              name="address"
              type="text"
              autoComplete="street-address"
              value={data.address}
              onChange={(e) => handleChange("address", e.target.value)}
              placeholder="e.g. House 12, Road 4, Block D"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="intendedStudyLevel" className="font-body-sm text-body-sm font-semibold text-on-surface block">
            Intended study level
          </label>
            <input
              id="intendedStudyLevel"
              name="intendedStudyLevel"
              type="text"
              autoComplete="off"
              value={data.intendedStudyLevel}
              onChange={(e) => handleChange("intendedStudyLevel", e.target.value)}
              placeholder="e.g. Master's"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
        </div>

        <div className="space-y-2">
          <label htmlFor="intendedFieldOfStudy" className="font-body-sm text-body-sm font-semibold text-on-surface block">
            Intended field of study
          </label>
            <input
              id="intendedFieldOfStudy"
              name="intendedFieldOfStudy"
              type="text"
              autoComplete="off"
              value={data.intendedFieldOfStudy}
              onChange={(e) => handleChange("intendedFieldOfStudy", e.target.value)}
              placeholder="e.g. Computer Science"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
        </div>

        <div className="space-y-2">
          <label htmlFor="profileStatus" className="font-body-sm text-body-sm font-semibold text-on-surface block">
            Profile status
          </label>
            <select
              id="profileStatus"
              name="profileStatus"
              value={data.profileStatus}
              onChange={(e) => handleChange("profileStatus", e.target.value as ProfileFormData["profileStatus"])}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            >
              <option value="not_started">Not started</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
        </div>

        <div className="border-t border-surface-container-high pt-4">
          <h3 className="font-title-sm text-title-sm font-semibold text-on-surface mb-3">Sensitive information</h3>
          <p className="font-body-sm text-body-sm text-[#6b6a63] mb-3">
            Sensitive identity data is redacted from administrative views and is never shown in list screens.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="passportNumber" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Passport number
              </label>
              <input
                id="passportNumber"
                name="passportNumber"
                type="text"
                value={data.sensitive.passportNumber}
                onChange={(e) => handleChange("sensitive", { ...data.sensitive, passportNumber: e.target.value })}
                placeholder="e.g. AB1234567"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="passportCountry" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Passport country
              </label>
              <input
                id="passportCountry"
                name="passportCountry"
                type="text"
                value={data.sensitive.passportCountry}
                onChange={(e) => handleChange("sensitive", { ...data.sensitive, passportCountry: e.target.value })}
                placeholder="e.g. Bangladesh"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="passportIssueDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Issue date
              </label>
              <input
                id="passportIssueDate"
                name="passportIssueDate"
                type="date"
                value={data.sensitive.passportIssueDate}
                onChange={(e) => handleChange("sensitive", { ...data.sensitive, passportIssueDate: e.target.value })}
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="passportExpiryDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Expiry date
              </label>
              <input
                id="passportExpiryDate"
                name="passportExpiryDate"
                type="date"
                value={data.sensitive.passportExpiryDate}
                onChange={(e) => handleChange("sensitive", { ...data.sensitive, passportExpiryDate: e.target.value })}
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-surface-container-high pt-4">
          <h3 className="font-title-sm text-title-sm font-semibold text-on-surface mb-3">Consents</h3>
          <div className="space-y-3">
            <label className="flex cursor-pointer select-none items-center gap-2.5 group">
              <input
                type="checkbox"
                checked={data.consents.dataProcessing}
                onChange={(e) => handleConsentChange("dataProcessing", e.target.checked)}
                className="size-4 cursor-pointer rounded accent-[#6c5e00]"
              />
              <span className="font-body-sm text-body-sm text-[#6b6a63] transition-colors group-hover:text-on-surface">
                I agree to the processing of my personal data for scholarship matching and application support.
              </span>
            </label>
            <label className="flex cursor-pointer select-none items-center gap-2.5 group">
              <input
                type="checkbox"
                checked={data.consents.marketingDeadlineAlerts}
                onChange={(e) => handleConsentChange("marketingDeadlineAlerts", e.target.checked)}
                className="size-4 cursor-pointer rounded accent-[#6c5e00]"
              />
              <span className="font-body-sm text-body-sm text-[#6b6a63] transition-colors group-hover:text-on-surface">
                Send me verified deadline alerts for scholarships I may be eligible for.
              </span>
            </label>
          </div>
          <div className="space-y-2">
            <label htmlFor="consentsVersion" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Consent version
            </label>
            <input
              id="consentsVersion"
              name="consentsVersion"
              type="text"
              value={data.consents.version}
              onChange={(e) => handleChange("consents", { ...data.consents, version: e.target.value })}
              placeholder="e.g. 1.0"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
            <label htmlFor="consentsAcceptedAt" className="font-body-sm text-body-sm font-semibold text-on-source block mt-2">
              Accepted at
            </label>
            <input
              id="consentsAcceptedAt"
              name="consentsAcceptedAt"
              type="text"
              value={data.consents.acceptedAt}
              readOnly
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
          >
            {loading ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>
    </FormCard>
  );
}
