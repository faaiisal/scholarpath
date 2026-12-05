import { getProgramme } from "@/lib/repo";
import { toPublicProgramme } from "@/lib/public-programme";

// Public programme page: scholarship content only. The stored record also holds
// applicant-owned tracking fields, so it is projected to the public field set;
// application status, personal notes, checklists and assessments are not read or
// rendered here and must wait for a protected, applicant-owned implementation.
export default async function ProgrammeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = getProgramme(id);
  if (!stored) return <div>Not found</div>;
  const p = toPublicProgramme(stored);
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
      <div className="rounded-lg border p-4 text-xs space-y-1">
        <h2 className="font-semibold text-sm">Sources</h2>
        {p.sources.map((s, i) => (
          <div key={i}>{s.title} — {s.url} — checked {s.checkedAt} — {s.origin}</div>
        ))}
      </div>
    </div>
  );
}
