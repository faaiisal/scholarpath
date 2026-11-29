import { getProgramme, getApplication } from "@/lib/repo";
import { buildAssessment } from "@/lib/match";

export default async function ProgrammeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = getProgramme(id);
  if (!p) return <div>Not found</div>;
  const app = getApplication(id);
  const asm = buildAssessment(id);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{p.acronym} — {p.name}</h1>
      <div className="rounded-lg border p-4 space-y-2 text-sm">
        <div><strong>Verification:</strong> {p.verificationStatus}</div>
        <div><strong>Countries:</strong> {p.countries.join(", ") || "unknown"}</div>
        <div><strong>Consortium:</strong> {p.consortium.join(", ") || "unknown"}</div>
        <div><strong>Intake:</strong> {p.intakeYear}</div>
        <div><strong>Application open:</strong> {p.applicationOpen ?? "unknown"}</div>
        <div><strong>Deadline:</strong> {p.applicationDeadline ?? "unknown"} ({p.deadlineTimezone})</div>
        <div><strong>Course start/end:</strong> {p.courseStart ?? "unknown"} / {p.courseEnd ?? "unknown"}</div>
        <div><strong>English policy:</strong> {p.englishPolicy || "unknown"}</div>
        <div><strong>Funding:</strong> {p.funding || "unknown"}</div>
        <div><strong>Requirements:</strong> {p.requirements.length ? p.requirements.join("; ") : "unknown"}</div>
        <div><strong>Documents:</strong> {p.documents.length ? p.documents.join("; ") : "unknown"}</div>
        <div><strong>Selection criteria:</strong> {p.selectionCriteria.length ? p.selectionCriteria.join("; ") : "unknown"}</div>
        <div><strong>Contact:</strong> {p.contact ?? "unknown"}</div>
        {p.urls.official && <div><a className="underline" href={p.urls.official} target="_blank" rel="noreferrer">Official page</a></div>}
        {p.urls.application && <div><a className="underline" href={p.urls.application} target="_blank" rel="noreferrer">Application link</a></div>}
      </div>
      <div className="rounded-lg border p-4 space-y-2 text-sm">
        <h2 className="font-semibold">Assessment (not an official decision)</h2>
        <div>Subject fit: {asm.subjectFit}</div>
        <div>Eligibility status: {asm.eligibilityStatus}</div>
        <div>Scholarship competitiveness: {asm.scholarshipCompetitiveness}</div>
        <div>Confidence: {asm.confidence}</div>
        <div className="text-xs">{asm.rationale}</div>
        <div className="text-xs">Gaps: {asm.gaps.join("; ")}</div>
        <div className="text-xs">Matched courses: {asm.matchedCourses.map((m) => m.courseId).join(", ")}</div>
      </div>
      <div className="rounded-lg border p-4 space-y-2 text-sm">
        <h2 className="font-semibold">Application status</h2>
        <div>Status: {app?.status ?? p.status}</div>
        <div>Personal notes: {app?.notes ?? p.personalNotes ?? "none"}</div>
        <div>Checklist items: {app?.checklist?.length ?? 0}</div>
      </div>
      <div className="rounded-lg border p-4 text-xs space-y-1">
        <h2 className="font-semibold text-sm">Sources</h2>
        {p.sources.map((s, i) => (
          <div key={i}>{s.title} — {s.url} — checked {s.checkedAt} — {s.origin}</div>
        ))}
      </div>
    </div>
  );
}