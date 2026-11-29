import { getProfile, getProgrammes, getApplications, getDocuments } from "@/lib/repo";
import { getAllAssessments } from "@/lib/match";
import { isClosed, countdownMs } from "@/lib/time";

export default function Dashboard() {
  const profile = getProfile();
  const programmes = getProgrammes().filter((p) => p.verificationStatus !== "demo");
  const apps = getApplications();
  const docs = getDocuments();
  const assessments = getAllAssessments();
  const now = new Date();
  const sorted = [...programmes].sort((a, b) => {
    const da = a.personalDeadlineOverride || a.applicationDeadline;
    const db = b.personalDeadlineOverride || b.applicationDeadline;
    if (!da) return 1;
    if (!db) return -1;
    return new Date(da).getTime() - new Date(db).getTime();
  });
  const urgentDocs = docs.filter((d) => d.verificationState !== "verified");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">ScholarPath</h1>
        <p className="text-sm text-muted-foreground">
          All scholarships in one place — starting with Erasmus Mundus 2027 Application Desk
        </p>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border p-4">
          <h2 className="font-semibold">Profile</h2>
          <p className="text-sm">{profile.name}</p>
          <p className="text-sm text-muted-foreground">BSc CGPA {profile.degrees[0]?.cgpa}/{profile.degrees[0]?.scale} · MSc CGPA {profile.degrees[1]?.cgpa}/{profile.degrees[1]?.scale}</p>
          <p className="text-xs text-muted-foreground mt-2">{profile.graduationDateDiscrepancy}</p>
        </div>
        <div className="rounded-lg border p-4">
          <h2 className="font-semibold">Documents</h2>
          <p className="text-sm">{docs.filter((d) => d.verificationState === "provided_verify").length} provided-verify · {docs.filter((d) => d.verificationState === "missing").length} missing</p>
          <ul className="mt-2 text-xs">{urgentDocs.map((d) => <li key={d.id}>{d.kind}: {d.verificationState}</li>)}</ul>
        </div>
        <div className="rounded-lg border p-4">
          <h2 className="font-semibold">Programmes</h2>
          <p className="text-sm">{programmes.length} leads · {apps.filter((a) => a.status === "submitted").length} submitted</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Nearest deadlines</h2>
        <div className="space-y-3">
          {sorted.map((p) => {
            const iso = p.personalDeadlineOverride || p.applicationDeadline;
            const closed = isClosed(iso);
            const ms = iso ? countdownMs(iso) : 0;
            const asm = assessments.find((a) => a.programmeId === p.id);
            return (
              <div key={p.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{p.acronym} — {p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.verificationStatus} · {p.deadlineTimezone}</div>
                  </div>
                  <div className="text-sm">
                    {iso ? (closed ? <span className="text-red-600">Closed</span> : <span>{Math.ceil(ms / 86400000)} days left</span>) : "no deadline"}
                  </div>
                </div>
                {iso && <div className="mt-1 text-xs">Official: {iso} ({p.deadlineTimezone}) · Your time (Asia/Dhaka): {new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</div>}
                {asm && <div className="mt-1 text-xs">Subject fit: {asm.subjectFit} · Eligibility: {asm.eligibilityStatus} · Scholarship: {asm.scholarshipCompetitiveness}</div>}
                <div className="mt-2 flex gap-2">
                  {p.urls.official && <a className="text-xs underline" href={p.urls.official} target="_blank" rel="noreferrer">Official page</a>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}