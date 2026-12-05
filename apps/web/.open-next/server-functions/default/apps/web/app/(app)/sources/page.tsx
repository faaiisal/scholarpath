import { requirePageSession } from "@/lib/page-session";

// Sources page. It used to render applicant documents and audit history, so it
// is applicant-specific rather than general public scholarship-source content.
// Public scholarship sources remain available on each programme page.
export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  await requirePageSession();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Sources, documents & audit</h1>
      <section className="rounded-lg border p-4 space-y-2">
        <h2 className="font-semibold">Sources unavailable</h2>
        <p className="text-sm text-muted-foreground">
          Applicant documents and audit history are disabled until per-applicant ownership is
          implemented. Public scholarship sources are shown on each programme page.
        </p>
      </section>
    </div>
  );
}
