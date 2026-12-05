"use client";

import { useEffect, useState } from "react";

import {
  createCourse,
  deleteCourse,
  getEducation,
  listCourses,
  updateCourse,
  type EducationCourseDTO,
  type EducationRecordDTO,
} from "@/lib/applicant-client";
import { FormCard } from "./form-card";

interface CourseFormData {
  name: string;
  code: string;
  credits: string;
  grade: string;
  gradeScale: string;
  description: string;
}

const emptyForm: CourseFormData = {
  name: "",
  code: "",
  credits: "",
  grade: "",
  gradeScale: "",
  description: "",
};

export default function CourseManager({ educationId }: { educationId: string }) {
  const [education, setEducation] = useState<EducationRecordDTO | null>(null);
  const [courses, setCourses] = useState<EducationCourseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CourseFormData>(emptyForm);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [record, items] = await Promise.all([
          getEducation(educationId),
          listCourses(educationId),
        ]);
        if (!cancelled) {
          setEducation(record);
          setCourses(items);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load courses.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [educationId]);

  const updateField = (field: keyof CourseFormData, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEdit = (course: EducationCourseDTO) => {
    setEditingId(course.id);
    setForm({
      name: course.name,
      code: course.code ?? "",
      credits: course.credits === undefined ? "" : String(course.credits),
      grade: course.grade ?? "",
      gradeScale: course.gradeScale ?? "",
      description: course.description ?? "",
    });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("A course name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const input = {
        name: form.name.trim(),
        code: form.code.trim() || undefined,
        credits: form.credits === "" ? undefined : Number(form.credits),
        grade: form.grade.trim() || undefined,
        gradeScale: form.gradeScale.trim() || undefined,
        description: form.description.trim() || undefined,
      };
      if (editingId) {
        const updated = await updateCourse(educationId, editingId, input);
        setCourses((items) => items.map((item) => (item.id === editingId ? updated : item)));
        setSuccess("Course updated.");
      } else {
        const created = await createCourse({ educationRecordId: educationId, ...input });
        setCourses((items) => [...items, created]);
        setSuccess("Course added.");
      }
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save course.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this course?")) return;
    try {
      await deleteCourse(educationId, id);
      setCourses((items) => items.filter((item) => item.id !== id));
      setSuccess("Course deleted.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete course.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <p className="font-body-md text-body-md text-on-surface">Loading courses…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface">
          Courses · {education?.degreeTitle ?? "Education record"}
        </h1>
        <p className="font-body-sm text-body-sm text-secondary">
          {education?.institution ?? ""} — add the courses that belong to this qualification.
        </p>
      </div>

      <FormCard loading={saving} error={error} success={success}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-title-md text-title-md font-bold text-on-surface">Course details</h2>
            <p className="font-body-sm text-body-sm text-secondary">
              Grades and grading scales are stored exactly as entered. No automatic ECTS conversion is performed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowForm((value) => !value);
              if (showForm) {
                setForm(emptyForm);
                setEditingId(null);
              }
            }}
            className="shrink-0 rounded-lg bg-primary-container px-3 py-1.5 text-[10px] font-bold text-on-surface"
          >
            {showForm ? "Cancel" : "Add course"}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="course-name" className="font-body-sm text-body-sm font-semibold text-on-surface block">Course name</label>
                <input id="course-name" value={form.name} onChange={(e) => updateField("name", e.target.value)} className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none" placeholder="e.g. Discrete Mathematics" />
              </div>
              <div className="space-y-2">
                <label htmlFor="course-code" className="font-body-sm text-body-sm font-semibold text-on-surface block">Code (optional)</label>
                <input id="course-code" value={form.code} onChange={(e) => updateField("code", e.target.value)} className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none" placeholder="e.g. PMSCS 603P" />
              </div>
              <div className="space-y-2">
                <label htmlFor="course-credits" className="font-body-sm text-body-sm font-semibold text-on-surface block">Local credits (optional)</label>
                <input id="course-credits" type="number" min="0" step="0.5" value={form.credits} onChange={(e) => updateField("credits", e.target.value)} className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none" />
              </div>
              <div className="space-y-2">
                <label htmlFor="course-grade" className="font-body-sm text-body-sm font-semibold text-on-surface block">Grade (optional)</label>
                <input id="course-grade" value={form.grade} onChange={(e) => updateField("grade", e.target.value)} className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none" placeholder="e.g. A-" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="course-scale" className="font-body-sm text-body-sm font-semibold text-on-surface block">Grade scale (optional)</label>
                <input id="course-scale" value={form.gradeScale} onChange={(e) => updateField("gradeScale", e.target.value)} className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none" placeholder="e.g. 4.0 scale, letter grade" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="course-description" className="font-body-sm text-body-sm font-semibold text-on-surface block">Description (optional)</label>
                <textarea id="course-description" rows={3} value={form.description} onChange={(e) => updateField("description", e.target.value)} className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none" />
              </div>
            </div>
            <button type="submit" disabled={saving} className="w-full rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface disabled:opacity-60">
              {editingId ? "Update course" : "Add course"}
            </button>
          </form>
        )}

        <div className="space-y-3">
          {courses.length === 0 ? (
            <p className="font-body-md text-body-md text-secondary">No courses added for this qualification yet.</p>
          ) : (
            courses.map((course) => (
              <div key={course.id} className="rounded-xl border border-surface-container-high bg-surface-container-low p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-title-md text-title-md font-bold text-on-surface">{course.name}</p>
                    <p className="font-body-sm text-body-sm text-secondary">
                      {[course.code, course.credits !== undefined ? `${course.credits} credits` : null, course.grade].filter(Boolean).join(" · ") || "No details"}
                    </p>
                    {course.gradeScale && <p className="font-label-sm text-label-sm text-secondary">{course.gradeScale}</p>}
                  </div>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => openEdit(course)} className="text-[10px] font-bold uppercase text-[#6c5e00]">Edit</button>
                    <button type="button" onClick={() => handleDelete(course.id)} className="text-[10px] font-bold uppercase text-[#b85e00]">Delete</button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </FormCard>
    </div>
  );
}
