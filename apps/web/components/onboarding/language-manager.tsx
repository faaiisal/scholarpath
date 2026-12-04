"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  listLanguages,
  createLanguage,
  updateLanguage,
  deleteLanguage,
  type LanguageRecordDTO,
} from "@/lib/applicant-client";
import { FormCard } from "./form-card";
import { SectionHeader } from "./section-header";

export interface LanguageFormData {
  testType: "ielts" | "toefl" | "other" | "moi";
  overallScore: number;
  subscores: Record<string, number>;
  testDate: string;
  expiryDate: string;
  certificateDocumentId: string;
}

export interface LanguageManagerProps {
  initialData: LanguageRecordDTO[];
  onSave: (data: LanguageRecordDTO[]) => Promise<void>;
}

export function LanguageManager({
  initialData,
  onSave,
}: LanguageManagerProps) {
  const [items, setItems] = useState<LanguageRecordDTO[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<LanguageFormData | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    setItems(initialData);
  }, [initialData]);

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await onSave(items);
      setSuccess("Language records saved successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save language records."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormData({
      testType: "ielts",
      overallScore: 0,
      subscores: {},
      testDate: "",
      expiryDate: "",
      certificateDocumentId: "",
    });
  };

  const handleEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setEditingId(id);
    setIsAdding(false);
    setFormData({
      testType: item.testType,
      overallScore: item.overallScore ?? 0,
      subscores: item.subscores ?? {},
      testDate: item.testDate ?? "",
      expiryDate: item.expiryDate ?? "",
      certificateDocumentId: item.certificateDocumentId ?? "",
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this language record?")) return;
    try {
      await deleteLanguage(id);
      setItems(items.filter((i) => i.id !== id));
      setSuccess("Language record deleted.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to delete language record."
      );
    }
  };

  const handleFormChange = (field: string, value: unknown) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSubscoreChange = (key: string, value: string) => {
    setFormData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subscores: { ...prev.subscores, [key]: parseFloat(value) || 0 },
      };
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    // Frontend validation (backend re-validates with strict schemas).
    if (formData.overallScore < 0) {
      setError("Overall score cannot be negative.");
      return;
    }
    if (
      formData.testDate &&
      formData.expiryDate &&
      formData.expiryDate < formData.testDate
    ) {
      setError("Expiry date must be on or after the test date.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (editingId) {
        const updated = await updateLanguage(editingId, formData);
        setItems(items.map((i) => (i.id === editingId ? updated : i)));
      } else {
        const created = await createLanguage(formData);
        setItems([...items, created]);
      }
      setEditingId(null);
      setFormData(null);
      setIsAdding(false);
      setSuccess("Language record saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save language record."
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
        title="Language proficiency"
        subtitle="Add your language test results (IELTS, TOEFL, MOI, or other)."
        status={items.length > 0 ? "in_progress" : "not_started"}
        href="/languages"
        actionLabel={isAdding || editingId ? "Cancel" : "Add language"}
      />

      {isAdding || editingId ? (
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="testType" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Test type
            </label>
            <select
              id="testType"
              name="testType"
              value={formData?.testType ?? "ielts"}
              onChange={(e) => handleFormChange("testType", e.target.value as LanguageFormData["testType"])}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            >
              <option value="ielts">IELTS</option>
              <option value="toefl">TOEFL</option>
              <option value="other">Other</option>
              <option value="moi">Medium of Instruction</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="overallScore" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Overall score
            </label>
            <input
              id="overallScore"
              name="overallScore"
              type="number"
              step="0.5"
              min="0"
              value={formData?.overallScore ?? ""}
              onChange={(e) => handleFormChange("overallScore", parseFloat(e.target.value) || 0)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="testDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Test date
            </label>
            <input
              id="testDate"
              name="testDate"
              type="date"
              value={formData?.testDate ?? ""}
              onChange={(e) => handleFormChange("testDate", e.target.value)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="expiryDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Expiry date (optional)
            </label>
            <input
              id="expiryDate"
              name="expiryDate"
              type="date"
              value={formData?.expiryDate ?? ""}
              onChange={(e) => handleFormChange("expiryDate", e.target.value)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="certificateDocumentId" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Certificate document ID (optional)
            </label>
            <input
              id="certificateDocumentId"
              name="certificateDocumentId"
              type="text"
              value={formData?.certificateDocumentId ?? ""}
              onChange={(e) => handleFormChange("certificateDocumentId", e.target.value)}
              placeholder="e.g. doc_abc123"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="subscores" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Subscores (optional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(formData?.subscores ?? {}).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="text-xs font-medium text-on-surface-variant">{key}</span>
                  <input
                    type="number"
                    step="0.5"
                    value={value}
                    onChange={(e) => handleSubscoreChange(key, e.target.value)}
                    className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2 text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const newKey = `Subscore ${Object.keys(formData?.subscores ?? {}).length + 1}`;
                  handleFormChange("subscores", {
                    ...formData?.subscores,
                    [newKey]: 0,
                  });
                }}
                className="text-xs font-bold uppercase text-[#6c5e00] hover:text-[#8a5a00]"
              >
                + Add subscore
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
            >
              {editingId ? "Update language" : "Add language"}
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
              <span className="material-symbols-outlined text-2xl text-on-surface-variant">translate</span>
              <p className="mt-2 font-body-md text-body-sm text-on-surface-variant">
                No language records yet. Add your first language test to begin.
              </p>
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
              >
                Add language record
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
                      {item.testType.toUpperCase()}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      Overall score: {item.overallScore ?? "N/A"}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Test date:
                      {item.testDate ? new Date(item.testDate).toLocaleDateString() : "Not provided"} ·
                      Expiry:
                      {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : "Not provided"}
                    </p>
                  </div>
                  <div className="flex gap-2">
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
