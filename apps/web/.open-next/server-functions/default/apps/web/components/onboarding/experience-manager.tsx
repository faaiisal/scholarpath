"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  listExperience,
  createExperience,
  updateExperience,
  deleteExperience,
  type ExperienceRecordDTO,
} from "@/lib/applicant-client";
import { FormCard } from "./form-card";
import { SectionHeader } from "./section-header";

export interface ExperienceFormData {
  type: "employment" | "internship" | "volunteer" | "research" | "training";
  organisation: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
  documentId: string;
}

export interface ExperienceManagerProps {
  initialData: ExperienceRecordDTO[];
  onSave: (data: ExperienceRecordDTO[]) => Promise<void>;
}

export function ExperienceManager({
  initialData,
  onSave,
}: ExperienceManagerProps) {
  const [items, setItems] = useState<ExperienceRecordDTO[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ExperienceFormData | null>(null);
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
      setSuccess("Experience records saved successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save experience records."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormData({
      type: "employment",
      organisation: "",
      role: "",
      location: "",
      startDate: "",
      endDate: "",
      isCurrent: false,
      description: "",
      documentId: "",
    });
  };

  const handleEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setEditingId(id);
    setIsAdding(false);
    setFormData({
      type: item.type,
      organisation: item.organisation,
      role: item.role,
      location: item.location ?? "",
      startDate: item.startDate,
      endDate: item.endDate ?? "",
      isCurrent: item.isCurrent,
      description: item.description ?? "",
      documentId: item.documentId ?? "",
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this experience record?")) return;
    try {
      await deleteExperience(id);
      setItems(items.filter((i) => i.id !== id));
      setSuccess("Experience record deleted.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to delete experience record."
      );
    }
  };

  const handleFormChange = (field: string, value: unknown) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    // Frontend validation (backend re-validates with strict schemas).
    if (!formData.organisation.trim() || !formData.role.trim() || !formData.startDate) {
      setError("Organisation, role, and start date are required.");
      return;
    }
    if (!formData.isCurrent && !formData.endDate) {
      setError("An end date is required unless this is your current position.");
      return;
    }
    if (formData.endDate && formData.endDate < formData.startDate) {
      setError("End date must be on or after the start date.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (editingId) {
        const updated = await updateExperience(editingId, formData);
        setItems(items.map((i) => (i.id === editingId ? updated : i)));
      } else {
        const created = await createExperience(formData);
        setItems([...items, created]);
      }
      setEditingId(null);
      setFormData(null);
      setIsAdding(false);
      setSuccess("Experience record saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save experience record."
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
        title="Professional experience"
        subtitle="Add your employment, internship, volunteer, research, or training records."
        status={items.length > 0 ? "in_progress" : "not_started"}
        href="/experience"
        actionLabel={isAdding || editingId ? "Cancel" : "Add experience"}
      />

      {isAdding || editingId ? (
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="type" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Experience type
            </label>
            <select
              id="type"
              name="type"
              value={formData?.type ?? "employment"}
              onChange={(e) =>
                handleFormChange(
                  "type",
                  e.target.value as ExperienceFormData["type"]
                )
              }
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            >
              <option value="employment">Employment</option>
              <option value="internship">Internship</option>
              <option value="volunteer">Volunteer</option>
              <option value="research">Research</option>
              <option value="training">Training</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="organisation" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Organisation
            </label>
            <input
              id="organisation"
              name="organisation"
              type="text"
              value={formData?.organisation ?? ""}
              onChange={(e) => handleFormChange("organisation", e.target.value)}
              placeholder="e.g. Acme Corporation"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="role" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Role / position
            </label>
            <input
              id="role"
              name="role"
              type="text"
              value={formData?.role ?? ""}
              onChange={(e) => handleFormChange("role", e.target.value)}
              placeholder="e.g. Software Engineer"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="location" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Location
            </label>
            <input
              id="location"
              name="location"
              type="text"
              value={formData?.location ?? ""}
              onChange={(e) => handleFormChange("location", e.target.value)}
              placeholder="e.g. Dhaka, Bangladesh"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div className="space-y-2">
              <label htmlFor="endDate" className="font-body-sm text-body-sm font-semibold text-on-surface block">
                End date (leave blank if current)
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
          </div>
          <div className="space-y-2">
            <label className="flex cursor-pointer select-none items-center gap-2.5 group">
              <input
                type="checkbox"
                checked={formData?.isCurrent ?? false}
                onChange={(e) => handleFormChange("isCurrent", e.target.checked)}
                className="size-4 cursor-pointer rounded accent-[#6c5e00]"
              />
              <span className="font-body-sm text-body-sm text-[#6b6a63] transition-colors group-hover:text-on-surface">
                I currently hold this position
              </span>
            </label>
          </div>
          <div className="space-y-2">
            <label htmlFor="description" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Description / responsibilities
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              value={formData?.description ?? ""}
              onChange={(e) => handleFormChange("description", e.target.value)}
              placeholder="Describe your responsibilities and achievements..."
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="documentId" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Supporting document ID (optional)
            </label>
            <input
              id="documentId"
              name="documentId"
              type="text"
              value={formData?.documentId ?? ""}
              onChange={(e) => handleFormChange("documentId", e.target.value)}
              placeholder="e.g. doc_abc123"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
            >
              {editingId ? "Update experience" : "Add experience"}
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
              <span className="material-symbols-outlined text-2xl text-on-surface-variant">work</span>
              <p className="mt-2 font-body-md text-body-sm text-on-surface-variant">
                No experience records yet. Add your first experience to begin.
              </p>
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
              >
                Add experience record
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
                      {item.role}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      {item.organisation}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.location} ·
                      {new Date(item.startDate).toLocaleDateString(undefined, { year: "numeric" })} —
                      {item.endDate ? new Date(item.endDate).toLocaleDateString(undefined, { year: "numeric" }) : "Present"}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.type}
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
