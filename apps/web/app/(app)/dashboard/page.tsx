import { redirect } from "next/navigation";
import { getPageSession } from "@/lib/page-session";

// The dashboard previously read the global applicant dataset (profile,
// applications, documents, assessments). Until applicant ownership exists, no
// account may read that shared dataset, so this page only gates on a real
// session and renders a safe unavailable state. Reading cookies also makes the
// route dynamic: no personal data can be baked into static HTML or an RSC
// snapshot at build time.
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const session = await getPageSession();
  if (!session) redirect("/sign-in");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">ScholarPath</h1>
        <p className="text-sm text-muted-foreground">
          All scholarships in one place — starting with Erasmus Mundus 2027 Application Desk
        </p>
      </div>
      <section className="rounded-lg border p-4 space-y-2">
        <h2 className="font-semibold">Personal dashboard unavailable</h2>
        <p className="text-sm text-muted-foreground">
          Your dashboard is temporarily disabled while per-applicant ownership is implemented.
        </p>
        <p className="text-sm text-muted-foreground">
          Profile, application, document and assessment data are not shown here yet.
        </p>
      </section>
    </div>
  );
}
