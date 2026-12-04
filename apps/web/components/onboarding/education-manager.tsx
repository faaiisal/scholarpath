"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  listEducation,
  createEducation,
  updateEducation,
  deleteEducation,
  type EducationRecordDTO,
} from "@/lib/applicant-client";
import { FormCard } from "./form-card";
import { SectionHeader } from "./section-header";

export interface EducationFormData {
  institution: string;
  degreeTitle: string;
  fieldOfStudy: string;
  country: string;
  startDate: string;
  endDate: string;
  studyStatus: "ongoing" | "completed" | "incomplete";
  result: {
    value: number;
    scale: number;
    gradeClass: string;
  };
  gradingScaleExplanation: string;
  credits: {
    localCredits: number;
    ectsEquivalent: number;
    basis: string;
  };
}

export interface EducationManagerProps {
  initialData: EducationRecordDTO[];
  onSave: (data: EducationRecordDTO[]) => Promise<void>;
}

export function EducationManager({
  initialData,
  onSave,
}: EducationManagerProps) {
  const [items, setItems] = useState<EducationRecordDTO[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<EducationFormData | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [courseData, setCourseData] = useState<{
    name: string;
    code: string;
    credits: string;
    grade: string;
    gradeScale: string;
    description: string;
  }>({
    name: "",
    code: "",
    credits: "",
    grade: "",
    gradeScale: "",
    description: "",
  });

  useEffect(() => {
    setItems(initialData);
  }, [initialData]);

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await onSave(items);
      setSuccess("Education records saved successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save education records."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormData({
      institution: "",
      degreeTitle: "",
      fieldOfStudy: "",
      country: "",
      startDate: "",
      endDate: "",
      studyStatus: "ongoing",
      result: { value: 0, scale: 4, gradeClass: "" },
      gradingScaleExplanation: "",
      credits: { localCredits: 0, ectsEquivalent: 0, basis: "" },
    });
  };

  const handleEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setEditingId(id);
    setIsAdding(false);
    setFormData({
      institution: item.institution,
      degreeTitle: item.degreeTitle,
      fieldOfStudy: item.fieldOfStudy,
      country: item.country,
      startDate: item.startDate,
      endDate: item.endDate ?? "",
      studyStatus: item.studyStatus,
      result: item.result
        ? {
            value: item.result.value,
            scale: item.result.scale,
            gradeClass: item.result.gradeClass ?? "",
          }
        : { value: 0, scale: 4, gradeClass: "" },
      gradingScaleExplanation: item.gradingScaleExplanation ?? "",
      credits: item.credits
        ? {
            localCredits: item.credits.localCredits ?? 0,
            ectsEquivalent: item.credits.ectsEquivalent ?? 0,
            basis: item.credits.basis ?? "",
          }
        : { localCredits: 0, ectsEquivalent: 0, basis: "" },
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this education record?")) return;
    try {
      await deleteEducation(id);
      setItems(items.filter((i) => i.id !== id));
      setSuccess("Education record deleted.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to delete education record."
      );
    }
  };

  const handleFormChange = (field: string, value: unknown) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleNestedChange = (
    section: "result" | "credits",
    field: string,
    value: unknown
  ) => {
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            [section]: { ...prev[section], [field]: value },
          }
        : prev
    );
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    // Frontend validation (backend re-validates with strict schemas).
    if (
      !formData.institution.trim() ||
      !formData.degreeTitle.trim() ||
      !formData.fieldOfStudy.trim() ||
      !formData.country.trim() ||
      !formData.startDate
    ) {
      setError(
        "Institution, degree title, field of study, country, and start date are required."
      );
      return;
    }
    if (formData.endDate && formData.endDate < formData.startDate) {
      setError("End date must be on or after the start date.");
      return;
    }
    if (formData.result.value < 0 || formData.result.scale <= 0) {
      setError("Result value must be 0 or more and the scale must be greater than 0.");
      return;
    }
    if (formData.credits.localCredits < 0 || formData.credits.ectsEquivalent < 0) {
      setError("Credits cannot be negative.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (editingId) {
        const item = items.find((i) => i.id === editingId);
        if (!item) return;
        const updated = await updateEducation(editingId, {
          institution: formData.institution,
          degreeTitle: formData.degreeTitle,
          fieldOfStudy: formData.fieldOfStudy,
          country: formData.country,
          startDate: formData.startDate,
          endDate: formData.endDate || undefined,
          studyStatus: formData.studyStatus,
          result: formData.result,
          gradingScaleExplanation: formData.gradingScaleExplanation,
          credits: formData.credits,
        });
        setItems(items.map((i) => (i.id === editingId ? updated : i)));
      } else {
        const created = await createEducation(formData);
        setItems([...items, created]);
      }
      setEditingId(null);
      setFormData(null);
      setIsAdding(false);
      setSuccess("Education record saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save education record."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setFormData(null);
    setIsAdding(false);
  };

  return (
    <FormCard loading={loading} error={error} success={success}>
      <SectionHeader
        title="Education history"
        subtitle="Add your degrees and qualifications. Local credits and ECTS are stored separately — no conversion is performed."
        status={items.length > 0 ? "in_progress" : "not_started"}
        href="/education"
        actionLabel={isAdding || editingId ? "Cancel" : "Add education"}
      />

      {isAdding || editingId ? (
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="institution" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Institution
            </label>
            <input
              id="institution"
              name="institution"
              type="text"
              value={formData?.institution ?? ""}
              onChange={(e) => handleFormChange("institution", e.target.value)}
              placeholder="e.g. University of Dhaka"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="degreeTitle" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Degree title
              </label>
              <input
                id="degreeTitle"
                name="degreeTitle"
                type="text"
                value={formData?.degreeTitle ?? ""}
                onChange={(e) => handleFormChange("degreeTitle", e.target.value)}
                placeholder="e.g. Bachelor of Science"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="fieldOfStudy" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Field of study
              </label>
              <input
                id="fieldOfStudy"
                name="fieldOfStudy"
                type="text"
                value={formData?.fieldOfStudy ?? ""}
                onChange={(e) => handleFormChange("fieldOfStudy", e.target.value)}
                placeholder="e.g. Computer Science"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="country" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Country
              </label>
              <input
                id="country"
                name="country"
                type="text"
                value={formData?.country ?? ""}
                onChange={(e) => handleFormChange("country", e.target.value)}
                placeholder="e.g. Bangladesh"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="startDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                Start date
              </label>
              <input
                id="startDate"
                name="startDate"
                type="date"
                value={formData?.startDate ?? ""}
                onChange={(e) => handleFormChange("startDate", e.target.value)}
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="endDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              End date (optional for ongoing)
            </label>
            <input
              id="endDate"
              name="endDate"
              type="date"
              value={formData?.endDate ?? ""}
              onChange={(e) => handleFormChange("endDate", e.target.value)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="studyStatus" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Study status
            </label>
            <select
              id="studyStatus"
              name="studyStatus"
              value={formData?.studyStatus ?? "ongoing"}
              onChange={(e) =>
                handleFormChange(
                  "studyStatus",
                  e.target.value as "ongoing" | "completed" | "incomplete"
                )
              }
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            >
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="incomplete">Incomplete</option>
            </select>
          </div>
          <div className="border-t border-surface-container-high pt-4 space-y-2">
            <label className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Result
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label htmlFor="resultValue" className="font-label-sm text-label-sm text-[#6b6a63] uppercase text-[10px]">
                  Result value
                </label>
                <input
                  id="resultValue"
                  name="resultValue"
                  type="number"
                  step="0.01"
                  value={formData?.result.value ?? ""}
                  onChange={(e) =>
                    handleNestedChange("result", "value", parseFloat(e.target.value) || 0)
                  }
                  className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="resultScale" className="font-label-sm text-label-sm text-[#6b6a63] uppercase text-[10px]">
                  Result scale
                </label>
                <input
                  id="resultScale"
                  name="resultScale"
                  type="number"
                  step="0.01"
                  value={formData?.result.scale ?? ""}
                  onChange={(e) =>
                    handleNestedChange("result", "scale", parseFloat(e.target.value) || 0)
                  }
                  className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="gradeClass" className="font-label-sm text-label-sm text-[#6b6a63] uppercase text-[10px]">
                  Grade class (optional)
                </label>
                <input
                  id="gradeClass"
                  name="gradeClass"
                  type="text"
                  value={formData?.result.gradeClass ?? ""}
                  onChange={(e) => handleNestedChange("result", "gradeClass", e.target.value)}
                  placeholder="e.g. First Class"
                  className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="gradingScaleExplanation" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Grading scale explanation
            </label>
            <textarea
              id="gradingScaleExplanation"
              name="gradingScaleExplanation"
              rows={3}
              value={formData?.gradingScaleExplanation ?? ""}
              onChange={(e) =>
                handleFormChange("gradingScaleExplanation", e.target.value)
              }
              placeholder="Describe your institution's grading scale..."
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="border-t border-surface-container-high pt-4 space-y-2">
            <label className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Credits
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label htmlFor="localCredits" className="font-label-sm text-label-sm text-[#6b6a63] uppercase text-[10px]">
                  Local credits
                </label>
                <input
                  id="localCredits"
                  name="localCredits"
                  type="number"
                  min="0"
                  value={formData?.credits.localCredits ?? ""}
                  onChange={(e) =>
                    handleNestedChange("credits", "localCredits", parseFloat(e.target.value) || 0)
                  }
                  className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="ectsEquivalent" className="font-label-sm text-label-sm text-[#6b6a63] uppercase text-[10px]">
                  ECTS equivalent
                </label>
                <input
                  id="ectsEquivalent"
                  name="ectsEquivalent"
                  type="number"
                  min="0"
                  value={formData?.credits.ectsEquivalent ?? ""}
                  onChange={(e) =>
                    handleNestedChange("credits", "ectsEquivalent", parseFloat(e.target.value) || 0)
                  }
                  className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="creditsBasis" className="font-label-sm text-label-sm text-[#6b6a63] uppercase text-[10px]">
                  Conversion basis
                </label>
                <input
                  id="creditsBasis"
                  name="creditsBasis"
                  type="text"
                  value={formData?.credits.basis ?? ""}
                  onChange={(e) => handleNestedChange("credits", "basis", e.target.value)}
                  placeholder="e.g. Official conversion table"
                  className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
                />
              </div>
            </div>
            <p className="font-label-sm text-label-sm text-[#6b6a63] mt-1">
              Local credits and ECTS are stored separately. No conversion is performed automatically.
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
            >
              {editingId ? "Update education" : "Add education"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 rounded-lg border border-[#dcdad4] bg-white px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-surface-container-low disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-8">
              <span className="material-symbols-outlined text-2xl text-on-surface-variant">school</span>
              <p className="mt-2 font-body-md text-body-sm text-on-surface-variant">
                No education records yet. Add your first degree to begin your academic profile.
              </p>
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
              >
                Add education record
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#dcdad4] bg-white p-4 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <h4 className="font-body-md text-body-md font-semibold text-on-surface">
                      {item.degreeTitle}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      {item.fieldOfStudy} — {item.institution}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.country} · {new Date(item.startDate).toLocaleDateString(undefined, { year: "numeric" })} —
                      {item.endDate ? new Date(item.endDate).toLocaleDateString(undefined, { year: "numeric" }) : "Present"}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.studyStatus} ·
                      {item.result ? `${item.result.value}/${item.result.scale}` : "No result"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/education/${item.id}`}
                      className="text-[10px] font-bold uppercase text-tertiary hover:underline"
                    >
                      Courses
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleEdit(item.id)}
                      className="text-[10px] font-bold uppercase text-[#6c5e00] hover:text-[#8a5a00]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-[10px] font-bold uppercase text-[#b85e00] hover:text-[#8a4a00]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </FormCard>
  );
}
