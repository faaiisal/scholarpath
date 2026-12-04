"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  listReferences,
  createReference,
  updateReference,
  deleteReference,
  type ReferenceRecordDTO,
} from "@/lib/applicant-client";
import { FormCard } from "./form-card";
import { SectionHeader } from "./section-header";

export interface ReferenceFormData {
  refereeName: string;
  relationship: string;
  institution: string;
  email: string;
  phone: string;
  status: "not_requested" | "requested" | "agreed" | "received" | "attached";
  documentId: string;
  applicationIds: string[];
}

export interface ReferenceManagerProps {
  initialData: ReferenceRecordDTO[];
  onSave: (data: ReferenceRecordDTO[]) => Promise<void>;
}

export function ReferenceManager({
  initialData,
  onSave,
}: ReferenceManagerProps) {
  const [items, setItems] = useState<ReferenceRecordDTO[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ReferenceFormData | null>(null);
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
      setSuccess("Reference records saved successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save reference records."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setFormData({
      refereeName: "",
      relationship: "",
      institution: "",
      email: "",
      phone: "",
      status: "not_requested",
      documentId: "",
      applicationIds: [],
    });
  };

  const handleEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setEditingId(id);
    setIsAdding(false);
    setFormData({
      refereeName: item.refereeName,
      relationship: item.relationship,
      institution: item.institution ?? "",
      email: item.email,
      phone: item.phone ?? "",
      status: item.status,
      documentId: item.documentId ?? "",
      applicationIds: item.applicationIds ?? [],
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this reference record?")) return;
    try {
      await deleteReference(id);
      setItems(items.filter((i) => i.id !== id));
      setSuccess("Reference record deleted.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to delete reference record."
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
    if (!formData.refereeName.trim() || !formData.relationship.trim()) {
      setError("Referee name and relationship are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError("Please enter a valid referee email address.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (editingId) {
        const updated = await updateReference(editingId, formData);
        setItems(items.map((i) => (i.id === editingId ? updated : i)));
      } else {
        const created = await createReference(formData);
        setItems([...items, created]);
      }
      setEditingId(null);
      setFormData(null);
      setIsAdding(false);
      setSuccess("Reference record saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save reference record."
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
        title="References"
        subtitle="Add referee details. Referee contact information is redacted from administrative views."
        status={items.length > 0 ? "in_progress" : "not_started"}
        href="/references"
        actionLabel={isAdding || editingId ? "Cancel" : "Add reference"}
      />

      {isAdding || editingId ? (
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="refereeName" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Referee name
            </label>
            <input
              id="refereeName"
              name="refereeName"
              type="text"
              value={formData?.refereeName ?? ""}
              onChange={(e) => handleFormChange("refereeName", e.target.value)}
              placeholder="e.g. Dr. Ahmed Rahman"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="relationship" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Relationship
            </label>
            <input
              id="relationship"
              name="relationship"
              type="text"
              value={formData?.relationship ?? ""}
              onChange={(e) => handleFormChange("relationship", e.target.value)}
              placeholder="e.g. Professor, Thesis Supervisor"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="institution" className="font-body-sm text-body-sm font-semibold text-on-source block">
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
              <label htmlFor="email" className="font-body-sm text-body-sm font-semibold text-on-source block">
                Referee email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData?.email ?? ""}
                onChange={(e) => handleFormChange("email", e.target.value)}
                placeholder="e.g. professor@university.edu"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="phone" className="font-body-sm text-body-sm font-semibold text-on-source block">
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData?.phone ?? ""}
                onChange={(e) => handleFormChange("phone", e.target.value)}
                placeholder="+880 1xxx xxxxxx"
                className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="status" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Reference status
            </label>
            <select
              id="status"
              name="status"
              value={formData?.status ?? "not_requested"}
              onChange={(e) =>
                handleFormChange(
                  "status",
                  e.target.value as ReferenceFormData["status"]
                )
              }
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            >
              <option value="not_requested">Not requested</option>
              <option value="requested">Requested</option>
              <option value="agreed">Agreed</option>
              <option value="received">Received</option>
              <option value="attached">Attached</option>
            </select>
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
          <div className="space-y-2">
            <label htmlFor="applicationIds" className="font-body-sm text-body-sm font-semibold text-on-source block">
              Related application IDs (comma-separated)
            </label>
            <input
              id="applicationIds"
              name="applicationIds"
              type="text"
              value={formData?.applicationIds.join(", ") ?? ""}
              onChange={(e) =>
                handleFormChange(
                  "applicationIds",
                  e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                )
              }
              placeholder="e.g. app_1, app_2"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
            >
              {editingId ? "Update reference" : "Add reference"}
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
              <span className="material-symbols-outlined text-2xl text-on-surface-variant">person</span>
              <p className="mt-2 font-body-md text-body-sm text-on-surface-variant">
                No reference records yet. Add your first referee to begin.
              </p>
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
              >
                Add reference record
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
                      {item.refereeName}
                    </h4>
                    <p className="text-xs text-on-surface-variant">
                      {item.relationship} · {item.institution}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {item.email} · {item.phone || "No phone"}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Status: {item.status}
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
