import { requirePageSession } from "@/lib/page-session";

// Applicant profile page. It used to render the global applicant profile,
// degrees, courses and verification notes. Until per-applicant ownership exists,
// no account may read that shared dataset, so the page only enforces a session
// and shows a safe unavailable state.
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  await requirePageSession();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Profile & transcript match</h1>
      <section className="rounded-lg border p-4 space-y-2">
        <h2 className="font-semibold">Profile unavailable</h2>
        <p className="text-sm text-muted-foreground">
          Applicant profile, degree, course and transcript data are disabled until per-applicant
          ownership is implemented.
        </p>
      </section>
    </div>
  );
}
