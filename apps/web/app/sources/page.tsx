"use client";
import { useEffect, useState } from "react";

export default function SourcesPage() {
  const [audit, setAudit] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([fetch("/api/audit").then((r) => r.json()), fetch("/api/documents").then((r) => r.json())]).then(([a, d]) => {
      setAudit(a); setDocs(d);
    });
  }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Sources, documents & audit</h1>
      <div className="rounded-lg border p-4">
        <h2 className="font-semibold mb-2">Documents</h2>
        {docs.map((d) => (
          <div key={d.id} className="text-xs border-b py-1">
            {d.kind} · {d.filename || "missing"} · {d.verificationState} · {d.sourceNote}
          </div>
        ))}
      </div>
      <div className="rounded-lg border p-4">
        <h2 className="font-semibold mb-2">Audit log</h2>
        {audit.length === 0 && <p className="text-xs text-muted-foreground">No events yet.</p>}
        {audit.map((e) => (
          <div key={e.id} className="text-xs border-b py-1">
            {e.timestamp} · {e.actor} · {e.action} · {e.entity} {e.entityId}
          </div>
        ))}
      </div>
    </div>
  );
}