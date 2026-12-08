import { notFound } from "next/navigation";

import { Card } from "@workspace/ui/components/card";
import ShortlistButton from "@/components/programmes/shortlist-button";
import { getProgramme } from "@/lib/repo";
import { toPublicProgramme, type PublicProgramme } from "@/lib/public-programme";
import { realCountries, verificationLabel } from "@/lib/programme-filters";

function formatDeadline(p: PublicProgramme): string {
  if (!p.applicationDeadline) return "Not available";
  const date = new Date(p.applicationDeadline);
  if (Number.isNaN(date.getTime())) return p.applicationDeadline;
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: p.deadlineTimezone || "UTC",
    }).format(date);
  } catch {
    return `${p.applicationDeadline} (timezone unavailable)`;
  }
}

function InfoList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <p className="font-body-sm text-body-sm text-secondary">Not available.</p>;
  }
  return (
    <ul className="list-inside list-disc space-y-1 font-body-sm text-body-sm text-on-surface">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>{item}</li>
      ))}
    </ul>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-space-sm">
      <h2 className="font-title-lg text-title-lg font-bold text-on-surface">{title}</h2>
      <Card className="p-space-md">{children}</Card>
    </section>
  );
}

export default async function ProgrammeDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!id || id.trim().length === 0) notFound();

  // Reuse existing public projection; never read applicant-owned fields here.
  const stored = getProgramme(id);
  if (!stored) notFound();
  const p = toPublicProgramme(stored);
  const countries = realCountries(p);

  return (
    <div className="space-y-space-lg">
      <div className="flex flex-col gap-space-md sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-space-xs">
          <a href="/programmes" className="inline-flex items-center gap-1 font-label-sm text-label-sm font-semibold text-secondary hover:text-on-surface">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
            Back to Explore Scholarships
          </a>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface">
              {p.acronym || "Programme"}
            </span>
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface">
              {verificationLabel(p.verificationStatus)}
            </span>
          </div>
          <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
            {p.name}
          </h1>
          <p className="font-body-sm text-body-sm text-secondary">
            Current catalogue record. Availability, requirements and deadlines must be confirmed on the official programme site before you apply.
          </p>
        </div>
        <ShortlistButton programmeId={p.id} />
      </div>

      <Section title="Programme overview">
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Countries</p>
            <p className="mt-1 font-body-md text-body-md text-on-surface">
              {countries.length > 0 ? countries.join(", ") : "Not available"}
            </p>
          </div>
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Consortium</p>
            <div className="mt-1">
              <InfoList items={p.consortium ?? []} />
            </div>
          </div>
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Intake year</p>
            <p className="mt-1 font-body-md text-body-md text-on-surface">{p.intakeYear || "Not available"}</p>
          </div>
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Application open</p>
            <p className="mt-1 font-body-md text-body-md text-on-surface">{p.applicationOpen ?? "Not available"}</p>
          </div>
        </div>
      </Section>

      <Section title="Intake and application deadline">
        <p className="font-body-md text-body-md text-on-surface">{formatDeadline(p)}</p>
        <p className="mt-1 font-label-sm text-label-sm text-secondary">
          Timezone: {p.deadlineTimezone || "Not available"}
        </p>
        {(p.courseStart || p.courseEnd) && (
          <p className="mt-2 font-body-sm text-body-sm text-secondary">
            Course: {p.courseStart ?? "Not available"} → {p.courseEnd ?? "Not available"}
          </p>
        )}
      </Section>

      <Section title="Academic requirements">
        <InfoList items={p.requirements ?? []} />
      </Section>

      <Section title="English-language policy">
        <p className="font-body-md text-body-md text-on-surface">
          {p.englishPolicy?.trim() || "Not available"}
        </p>
      </Section>

      <Section title="Funding information">
        <p className="font-body-md text-body-md text-on-surface">
          {p.funding?.trim() || "Not available"}
        </p>
      </Section>

      <Section title="Required documents">
        <InfoList items={p.documents ?? []} />
      </Section>

      <Section title="Selection criteria">
        <InfoList items={p.selectionCriteria ?? []} />
      </Section>

      <Section title="Official links">
        <div className="space-y-2">
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Programme website</p>
            {p.urls?.official ? (
              <a href={p.urls.official} target="_blank" rel="noreferrer" className="font-body-sm text-body-sm font-semibold text-primary hover:underline">
                Open programme website ↗
              </a>
            ) : (
              <p className="font-body-sm text-body-sm text-secondary">Not available</p>
            )}
          </div>
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Application portal</p>
            {p.urls?.application ? (
              <a href={p.urls.application} target="_blank" rel="noreferrer" className="font-body-sm text-body-sm font-semibold text-primary hover:underline">
                Open application portal ↗
              </a>
            ) : (
              <p className="font-body-sm text-body-sm text-secondary">Not available — use the programme website to find the application route.</p>
            )}
          </div>
          {p.contact && (
            <div>
              <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Contact</p>
              <p className="font-body-sm text-body-sm text-on-surface">{p.contact}</p>
            </div>
          )}
        </div>
      </Section>

      <Section title="Source information and verification">
        <p className="font-body-sm text-body-sm text-on-surface">
          Recorded verification status: <span className="font-semibold">{verificationLabel(p.verificationStatus)}</span>
        </p>
        <p className="mt-1 font-body-sm text-body-sm text-secondary">
          Last checked: {p.lastCheckedAt ?? "Not available"}
        </p>
        <div className="mt-3 space-y-2">
          {(p.sources ?? []).length === 0 ? (
            <p className="font-body-sm text-body-sm text-secondary">No source records available.</p>
          ) : (
            (p.sources ?? []).map((source, index) => (
              <div key={`${source.url}-${index}`} className="rounded-lg bg-surface-container-low p-2">
                <a href={source.url} target="_blank" rel="noreferrer" className="font-body-sm text-body-sm font-semibold text-primary hover:underline">
                  {source.title}
                </a>
                <p className="font-label-sm text-label-sm text-secondary">
                  Source origin: {source.origin} · checked {source.checkedAt}
                </p>
              </div>
            ))
          )}
        </div>
        <p className="mt-3 font-label-sm text-label-sm text-secondary italic">
          A catalogue record is not proof that a deadline, funding amount or eligibility rule is current. Confirm everything on the official source.
        </p>
      </Section>
    </div>
  );
}
