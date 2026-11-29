"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function ProgrammesPage() {
  const [list, setList] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  async function load() {
    const res = await fetch(`/api/programmes?q=${encodeURIComponent(q)}&status=${status}`);
    setList(await res.json());
  }
  useEffect(() => { load(); }, [q, status]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Programme explorer</h1>
      <div className="flex flex-wrap gap-2">
        <input className="rounded border px-3 py-1.5 text-sm" placeholder="Search name/acronym/country" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="rounded border px-3 py-1.5 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="interested">Interested</option>
          <option value="applying">Applying</option>
          <option value="submitted">Submitted</option>
          <option value="archived">Archived</option>
          <option value="none">None</option>
        </select>
        <a className="rounded border px-3 py-1.5 text-sm" href="/api/export" target="_blank">Export JSON</a>
      </div>
      <div className="space-y-3">
        {list.map((p) => (
          <div key={p.id} className="rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Link href={`/programmes/${p.id}`} className="font-semibold underline">{p.acronym} — {p.name}</Link>
                <div className="text-xs text-muted-foreground">{p.verificationStatus} · {p.countries?.join(", ")}</div>
              </div>
              <div className="text-sm">{p.applicationDeadline ?? "no deadline"}</div>
            </div>
            {p.urls?.official && <a className="text-xs underline" href={p.urls.official} target="_blank" rel="noreferrer">Official page</a>}
          </div>
        ))}
        {list.length === 0 && <p className="text-sm text-muted-foreground">No programmes. Seed first via POST /api/seed.</p>}
      </div>
    </div>
  );
}