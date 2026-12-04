"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  listAchievements,
  createAchievement,
  updateAchievement,
  deleteAchievement,
  type AchievementRecordDTO,
} from "@/lib/applicant-client";
import { FormCard } from "./form-card";
import { SectionHeader } from "./section-header";

export interface AchievementFormData {
  type:
    | "leadership"
    | "volunteering"
    | "competition"
    | "award"
    | "publication"
    | "conference"
    | "community"
    | "other";
  title: string;
  organisation: string;
  date: string;
  description: string;
  url: string;
  authors: string[];
  venue: string;
  documentId: string;
}

export interface AchievementManagerProps {
  initialData: AchievementRecordDTO[];
  onSave: (data: AchievementRecordDTO[]) => Promise<void>;
}

export function AchievementManager({
  initialData,
  onSave,
}: AchievementManagerProps) {
  const [items, setItems] = useState<AchievementRecordDTO[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AchievementFormData | null>(null);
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
      setSuccess("Achievement records saved successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save achievement records."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormData({
      type: "other",
      title: "",
      organisation: "",
      date: "",
      description: "",
      url: "",
      authors: [],
      venue: "",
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
      title: item.title,
      organisation: item.organisation ?? "",
      date: item.date ?? "",
      description: item.description ?? "",
      url: item.url ?? "",
      authors: item.authors ?? [],
      venue: item.venue ?? "",
      documentId: item.documentId ?? "",
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this achievement record?")) return;
    try {
      await deleteAchievement(id);
      setItems(items.filter((i) => i.id !== id));
      setSuccess("Achievement record deleted.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to delete achievement record."
      );
    }
  };

  const handleFormChange = (field: string, value: unknown) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleAuthorsChange = (value: string) => {
    setFormData((prev) =>
      prev
        ? {
            ...prev,
            authors: value.split(",").map((s) => s.trim()).filter(Boolean),
          }
        : prev
    );
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    // Frontend validation (backend re-validates with strict schemas).
    if (!formData.title.trim()) {
      setError("A title is required.");
      return;
    }
    if (formData.url && !formData.url.startsWith("https://")) {
      setError("URL must start with https://");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (editingId) {
        const updated = await updateAchievement(editingId, formData);
        setItems(items.map((i) => (i.id === editingId ? updated : i)));
      } else {
        const created = await createAchievement(formData);
        setItems([...items, created]);
      }
      setEditingId(null);
      setFormData(null);
      setIsAdding(false);
      setSuccess("Achievement record saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save achievement record."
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
        title="Achievements & extracurricular activities"
        subtitle="Add leadership, volunteering, competitions, awards, publications, and more."
        status={items.length > 0 ? "in_progress" : "not_started"}
        href="/achievements"
        actionLabel={isAdding || editingId ? "Cancel" : "Add achievement"}
      />

      {isAdding || editingId ? (
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="type" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Achievement type
            </label>
            <select
              id="type"
              name="type"
              value={formData?.type ?? "other"}
              onChange={(e) =>
                handleFormChange("type", e.target.value as AchievementFormData["type"])}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            >
              <option value="leadership">Leadership</option>
              <option value="volunteering">Volunteering</option>
              <option value="competition">Competition</option>
              <option value="award">Award</option>
              <option value="publication">Publication</option>
              <option value="conference">Conference</option>
              <option value="community">Community</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="title" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              value={formData?.title ?? ""}
              onChange={(e) => handleFormChange("title", e.target.value)}
              placeholder="e.g. Best Paper Award"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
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
              placeholder="e.g. ACM"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="date" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Date
            </label>
            <input
              id="date"
              name="date"
              type="date"
              value={formData?.date ?? ""}
              onChange={(e) => handleFormChange("date", e.target.value)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="url" className="font-body-sm text-body-sm font-semibold text-on-source block">
              URL (must start with https://)
            </label>
            <input
              id="url"
              name="url"
              type="url"
              value={formData?.url ?? ""}
              onChange={(e) => handleFormChange("url", e.target.value)}
              placeholder="https://example.com/publication"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="description" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={formData?.description ?? ""}
              onChange={(e) => handleFormChange("description", e.target.value)}
              placeholder="Describe your achievement..."
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="authors" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Authors (comma-separated)
            </label>
            <input
              id="authors"
              name="authors"
              type="text"
              value={formData?.authors.join(", ") ?? ""}
              onChange={(e) => handleFormChange("authors", e.target.value)}
              placeholder="e.g. Jane Doe, John Smith"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="venue" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Venue
            </label>
            <input
              id="venue"
              name="venue"
              type="text"
              value={formData?.venue ?? ""}
              onChange={(e) => handleFormChange("venue", e.target.value)}
              placeholder="e.g. International Conference on AI"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="documentId" className="font-body-sm text-body-sm font-semibold text-on-source block">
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
              {editingId ? "Update achievement" : "Add achievement"}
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
              <span className="material-symbols-outlined text-2xl text-on-surface-variant">emoji_events</span>
              <p className="mt-2 font-body-md text-body-sm text-on-surface-variant">
                No achievement records yet. Add your first achievement to begin.
              </p>
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
              >
                Add achievement record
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
                      {item.title}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      {item.organisation} · {item.type}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.date ? new Date(item.date).toLocaleDateString(undefined, { year: "numeric" }) : "Date not specified"}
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
