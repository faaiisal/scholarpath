"use client";
import { useEffect, useState } from "react";

export default function ChecklistPage() {
  const [apps, setApps] = useState<any[]>([]);
  const [progs, setProgs] = useState<any[]>([]);

  async function load() {
    const [a, p] = await Promise.all([fetch("/api/applications").then((r) => r.json()), fetch("/api/programmes").then((r) => r.json())]);
    setApps(a);
    setProgs(p);
  }
  useEffect(() => { load(); }, []);

  async function updateItem(app: any, itemId: string, status: string) {
    const checklist = app.checklist.map((c: any) => (c.id === itemId ? { ...c, status } : c));
    await fetch("/api/applications", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ programmeId: app.programmeId, checklist }) });
    await load();
  }

  async function updateStatus(app: any, status: string) {
    await fetch("/api/applications", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ programmeId: app.programmeId, status }) });
    await load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Application checklist & documents</h1>
      {apps.map((app) => {
        const p = progs.find((x) => x.id === app.programmeId);
        return (
          <div key={app.id} className="rounded-lg border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{p?.acronym ?? app.programmeId}</div>
              <select className="rounded border px-2 py-1 text-xs" value={app.status} onChange={(e) => updateStatus(app, e.target.value)}>
                {["none", "interested", "applying", "submitted", "rejected", "archived"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              {app.checklist.map((c: any) => (
                <div key={c.id} className="flex items-center justify-between text-xs">
                  <span>{c.label}</span>
                  <select className="rounded border px-2 py-1 text-xs" value={c.status} onChange={(e) => updateItem(app, c.id, e.target.value)}>
                    {["not_started", "in_progress", "ready", "submitted", "requires_verification"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}