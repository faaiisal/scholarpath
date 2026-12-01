import { requirePageSession } from "@/lib/page-session";

// Application checklist page. It used to render applications, private statuses,
// personal checklists and update controls. Until per-applicant ownership exists,
// no account may read or mutate that shared dataset.
export const dynamic = "force-dynamic";

export default async function ChecklistPage() {
  await requirePageSession();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Application checklist & documents</h1>
      <section className="rounded-lg border p-4 space-y-2">
        <h2 className="font-semibold">Checklist unavailable</h2>
        <p className="text-sm text-muted-foreground">
          Application tracking, checklists, documents and updates are disabled until per-applicant
          ownership is implemented.
        </p>
      </section>
    </div>
  );
}
